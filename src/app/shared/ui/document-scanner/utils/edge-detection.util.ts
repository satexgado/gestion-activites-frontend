import { boxBlur1Channel } from './box-blur.util';
import { computeOtsuThreshold } from './histogram.util';
import { downscaleCanvas } from './canvas.util';
import { scaleCorners } from './corners.util';
import { toGrayscale } from './image-filters.util';
import { Corners, Point } from '../models/scanner.types';

const PROXY_MAX_DIM = 700;
const DENOISE_RADIUS = 1;
const MARGIN_RATIO = 0.02;
const MIN_COMPONENT_AREA_RATIO = 0.005;
const MIN_QUAD_AREA_RATIO = 0.1;
const MAX_QUAD_AREA_RATIO = 0.98;
const MIN_CORNER_DISTANCE_RATIO = 0.05;
const BOUNDARY_DISTANCE_RATIO = 0.025;
const MIN_BOUNDARY_ADHERENCE_RATIO = 0.6;

/**
 * Finds the document's 4 corners automatically by looking for the largest connected edge ring in
 * the photo. Pure TypeScript (no OpenCV/WASM — see plan's CSP constraint), runs synchronously on
 * a small proxy. Returns `null` when no confident quadrilateral is found — the caller (
 * scanner-crop-step) falls back to its existing fixed inset default.
 *
 * Pipeline: grayscale -> denoise blur -> Sobel gradient magnitude -> Otsu threshold -> exclude a
 * thin border margin (so the photo's own frame is never mistaken for the document edge) ->
 * largest 8-connected component -> corner extraction via diagonal extrema -> confidence checks
 * (area / degeneracy / convexity) -> scale back up to `source`'s pixel space.
 */
export function detectDocumentCorners(source: HTMLCanvasElement): Corners | null {
  const proxy = downscaleCanvas(source, PROXY_MAX_DIM);
  const width = proxy.width;
  const height = proxy.height;
  const ctx = proxy.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  const imageData = ctx.getImageData(0, 0, width, height);
  toGrayscale(imageData);

  const gray = new Float32Array(width * height);
  for (let i = 0, p = 0; i < gray.length; i++, p += 4) gray[i] = imageData.data[p];

  const blurred = boxBlur1Channel(gray, width, height, DENOISE_RADIUS);
  const gradMag = sobelMagnitude(blurred, width, height);

  const edgeMask = binarizeGradient(gradMag, width, height);
  excludeMargin(edgeMask, width, height, Math.round(MARGIN_RATIO * Math.min(width, height)));

  const largest = findLargestComponentQuad(edgeMask, width, height);
  if (!largest) return null;

  const minComponentArea = MIN_COMPONENT_AREA_RATIO * width * height;
  if (largest.count < minComponentArea) return null;

  const corners: Corners = { tl: largest.tl, tr: largest.tr, br: largest.br, bl: largest.bl };
  if (!isConfidentQuad(corners, width, height)) return null;

  const { xs, ys } = collectComponentPixels(edgeMask, width, height, largest.startIndex, largest.count);
  const maxBoundaryDistance = BOUNDARY_DISTANCE_RATIO * Math.min(width, height);
  if (boundaryAdherenceRatio(xs, ys, corners, maxBoundaryDistance) < MIN_BOUNDARY_ADHERENCE_RATIO) return null;

  const scale = source.width / width;
  return scaleCorners(corners, scale);
}

function sobelMagnitude(gray: Float32Array, width: number, height: number): Float32Array {
  const mag = new Float32Array(width * height);
  const at = (x: number, y: number): number => {
    const cx = Math.min(Math.max(x, 0), width - 1);
    const cy = Math.min(Math.max(y, 0), height - 1);
    return gray[cy * width + cx];
  };

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const gx =
        -at(x - 1, y - 1) + at(x + 1, y - 1) - 2 * at(x - 1, y) + 2 * at(x + 1, y) - at(x - 1, y + 1) + at(x + 1, y + 1);
      const gy =
        -at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1) + at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1);
      mag[y * width + x] = Math.sqrt(gx * gx + gy * gy);
    }
  }
  return mag;
}

function binarizeGradient(gradMag: Float32Array, width: number, height: number): Uint8Array {
  let maxMag = 0;
  for (let i = 0; i < gradMag.length; i++) if (gradMag[i] > maxMag) maxMag = gradMag[i];
  if (maxMag === 0) return new Uint8Array(width * height);

  const normalized = new Uint8Array(gradMag.length);
  const histogram = new Uint32Array(256);
  for (let i = 0; i < gradMag.length; i++) {
    const v = Math.min(255, Math.round((gradMag[i] / maxMag) * 255));
    normalized[i] = v;
    histogram[v]++;
  }

  const threshold = computeOtsuThreshold(histogram);
  const mask = new Uint8Array(width * height);
  for (let i = 0; i < normalized.length; i++) mask[i] = normalized[i] > threshold ? 1 : 0;
  return mask;
}

function excludeMargin(mask: Uint8Array, width: number, height: number, marginPx: number): void {
  if (marginPx <= 0) return;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (x < marginPx || x >= width - marginPx || y < marginPx || y >= height - marginPx) {
        mask[y * width + x] = 0;
      }
    }
  }
}

interface ComponentQuad {
  count: number;
  startIndex: number;
  tl: Point;
  tr: Point;
  br: Point;
  bl: Point;
}

/** Iterative (stack-based, no recursion) 8-connected flood fill — tracks the diagonal-extrema
 * corners of each component incrementally as pixels are discovered, so only the winning
 * component's extrema need to be kept (no per-component pixel lists). */
function findLargestComponentQuad(mask: Uint8Array, width: number, height: number): ComponentQuad | null {
  const visited = new Uint8Array(width * height);
  const stack: number[] = [];
  let best: ComponentQuad | null = null;

  for (let start = 0; start < mask.length; start++) {
    if (mask[start] === 0 || visited[start]) continue;

    let count = 0;
    let minSum = Infinity;
    let maxSum = -Infinity;
    let minDiff = Infinity;
    let maxDiff = -Infinity;
    let tl: Point = { x: 0, y: 0 };
    let br: Point = { x: 0, y: 0 };
    let tr: Point = { x: 0, y: 0 };
    let bl: Point = { x: 0, y: 0 };

    visited[start] = 1;
    stack.push(start);

    while (stack.length > 0) {
      const idx = stack.pop()!;
      const x = idx % width;
      const y = (idx - x) / width;
      count++;

      const sum = x + y;
      const diff = x - y;
      if (sum < minSum) { minSum = sum; tl = { x, y }; }
      if (sum > maxSum) { maxSum = sum; br = { x, y }; }
      if (diff > maxDiff) { maxDiff = diff; tr = { x, y }; }
      if (diff < minDiff) { minDiff = diff; bl = { x, y }; }

      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
          const nIdx = ny * width + nx;
          if (mask[nIdx] === 1 && !visited[nIdx]) {
            visited[nIdx] = 1;
            stack.push(nIdx);
          }
        }
      }
    }

    if (!best || count > best.count) {
      best = { count, startIndex: start, tl, tr, br, bl };
    }
  }

  return best;
}

/** Re-floods a single, already-identified component to collect its actual pixel coordinates.
 * Bounded cost = that component's own size (`count`), not the whole mask — flood fill on an
 * unchanged mask is deterministic, so re-seeding from the same start index retraces exactly the
 * same connected component `findLargestComponentQuad` already found. */
function collectComponentPixels(
  mask: Uint8Array,
  width: number,
  height: number,
  startIndex: number,
  count: number
): { xs: Int32Array; ys: Int32Array } {
  const visited = new Uint8Array(width * height);
  const xs = new Int32Array(count);
  const ys = new Int32Array(count);
  const stack: number[] = [startIndex];
  visited[startIndex] = 1;
  let n = 0;

  while (stack.length > 0) {
    const idx = stack.pop()!;
    const x = idx % width;
    const y = (idx - x) / width;
    xs[n] = x;
    ys[n] = y;
    n++;

    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
        const nIdx = ny * width + nx;
        if (mask[nIdx] === 1 && !visited[nIdx]) {
          visited[nIdx] = 1;
          stack.push(nIdx);
        }
      }
    }
  }

  return { xs, ys };
}

function pointToSegmentDistance(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  let t = lenSq > 0 ? ((px - ax) * abx + (py - ay) * aby) / lenSq : 0;
  t = Math.min(1, Math.max(0, t));
  const cx = ax + t * abx;
  const cy = ay + t * aby;
  return Math.hypot(px - cx, py - cy);
}

/** Fraction of the component's pixels lying within `maxDistance` of one of the quad's 4 boundary
 * segments (tl-tr, tr-br, br-bl, bl-tl). A genuine document-edge ring is almost entirely made of
 * such pixels; a busy background texture (e.g. a tiled floor's grout lines) that happened to win
 * "largest component" has most of its mass scattered in the interior, far from all 4 sides — this
 * catches that false positive and lets the caller fall back to the manual-crop default instead of
 * confidently returning a wrong quad. */
function boundaryAdherenceRatio(xs: Int32Array, ys: Int32Array, corners: Corners, maxDistance: number): number {
  const { tl, tr, br, bl } = corners;
  const segments: [Point, Point][] = [
    [tl, tr],
    [tr, br],
    [br, bl],
    [bl, tl],
  ];
  let onBoundary = 0;

  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    const y = ys[i];
    let minDist = Infinity;
    for (const [a, b] of segments) {
      const d = pointToSegmentDistance(x, y, a.x, a.y, b.x, b.y);
      if (d < minDist) minDist = d;
      if (minDist <= maxDistance) break;
    }
    if (minDist <= maxDistance) onBoundary++;
  }

  return onBoundary / xs.length;
}

function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function crossSign(o: Point, a: Point, b: Point): number {
  const cross = (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  return Math.sign(cross);
}

function isConfidentQuad(corners: Corners, proxyWidth: number, proxyHeight: number): boolean {
  const { tl, tr, br, bl } = corners;
  const proxyArea = proxyWidth * proxyHeight;

  // Shoelace formula.
  const quadArea =
    Math.abs(tl.x * tr.y - tr.x * tl.y + tr.x * br.y - br.x * tr.y + br.x * bl.y - bl.x * br.y + bl.x * tl.y - tl.x * bl.y) / 2;
  const areaRatio = quadArea / proxyArea;
  if (areaRatio < MIN_QUAD_AREA_RATIO || areaRatio > MAX_QUAD_AREA_RATIO) return false;

  const diagonal = Math.hypot(proxyWidth, proxyHeight);
  const minAllowedDistance = MIN_CORNER_DISTANCE_RATIO * diagonal;
  const points = [tl, tr, br, bl];
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      if (distance(points[i], points[j]) < minAllowedDistance) return false;
    }
  }

  const signs = [
    crossSign(tl, tr, br),
    crossSign(tr, br, bl),
    crossSign(br, bl, tl),
    crossSign(bl, tl, tr),
  ];
  const allPositive = signs.every((s) => s > 0);
  const allNegative = signs.every((s) => s < 0);
  if (!allPositive && !allNegative) return false;

  return true;
}
