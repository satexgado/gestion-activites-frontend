import { Corners, Point } from '../models/scanner.types';

/** Scales all 4 corners by a uniform factor — used to move a `Corners` between a downscaled
 * proxy's pixel space and the full-resolution source canvas's pixel space (and back). */
export function scaleCorners(corners: Corners, scale: number): Corners {
  const s = (p: Point): Point => ({ x: p.x * scale, y: p.y * scale });
  return { tl: s(corners.tl), tr: s(corners.tr), br: s(corners.br), bl: s(corners.bl) };
}
