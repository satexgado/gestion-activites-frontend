/**
 * Separable box blur over a single-channel buffer using a sliding-window running sum — O(n)
 * total, independent of `radius` (unlike a naive per-pixel O(r²) box blur). Two passes
 * (horizontal then vertical), edge-clamped boundary (same convention as `sampleBilinear`'s
 * clamp-to-edge in perspective-transform.util.ts).
 */
export function boxBlur1Channel(src: Float32Array, width: number, height: number, radius: number): Float32Array {
  const horizontal = boxBlurPass(src, width, height, radius, true);
  return boxBlurPass(horizontal, width, height, radius, false);
}

function boxBlurPass(src: Float32Array, width: number, height: number, radius: number, isHorizontal: boolean): Float32Array {
  const out = new Float32Array(width * height);
  const lineLength = isHorizontal ? width : height;
  const lineCount = isHorizontal ? height : width;
  const windowSize = radius * 2 + 1;

  const at = (line: number, pos: number): number => (isHorizontal ? line * width + pos : pos * width + line);

  for (let line = 0; line < lineCount; line++) {
    let sum = 0;
    for (let k = -radius; k <= radius; k++) {
      const clamped = Math.min(Math.max(k, 0), lineLength - 1);
      sum += src[at(line, clamped)];
    }
    out[at(line, 0)] = sum / windowSize;

    for (let pos = 1; pos < lineLength; pos++) {
      const addIdx = Math.min(pos + radius, lineLength - 1);
      const removeIdx = Math.max(pos - radius - 1, 0);
      sum += src[at(line, addIdx)] - src[at(line, removeIdx)];
      out[at(line, pos)] = sum / windowSize;
    }
  }

  return out;
}
