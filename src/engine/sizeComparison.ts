import { sizeBody } from './sizeCatalog.ts';
export { searchSizes, sizeBody, sizeCatalog, type SizeBody } from './sizeCatalog.ts';

const ratio = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 4 });
const largeRatio = new Intl.NumberFormat('en-US', {
  notation: 'compact', compactDisplay: 'long', maximumSignificantDigits: 4,
});
const km = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export const formatRatio = (value: number) => (value >= 1e9 ? largeRatio : ratio).format(value) + '×';
export const formatDiameter = (index: number) => km.format(2 * sizeBody(index).radiusKm) + ' km';

export function compareSizes(a: number, b: number) {
  const [larger, smaller] = sizeBody(a).radiusKm >= sizeBody(b).radiusKm ? [a, b] : [b, a];
  const diameterRatio = sizeBody(larger).radiusKm / sizeBody(smaller).radiusKm;
  return { larger, smaller, diameterRatio, volumeRatio: diameterRatio ** 3 };
}

export type Disk = { x: number; y: number; radius: number };

// Both modes project spheres of the catalog mean radii onto the same plane.
// Keep fractional pixels even for a Moon smaller than one screen pixel.
export function sizeLayout(a: number, b: number, width: number, height: number, overlay = false) {
  const r1 = sizeBody(a).radiusKm;
  const r2 = sizeBody(b).radiusKm;
  const vertical = !overlay && height > width;
  const short = Math.min(width, height);
  const long = Math.max(width, height);
  const margin = Math.min(short * 0.1, Math.max(16, short * 0.06));
  const gap = 2 * margin;
  const kmPerPixel = Math.max(
    (2 * Math.max(r1, r2)) / (short - 2 * margin),
    overlay ? 0 : (2 * (r1 + r2)) / (long - 2 * margin - gap),
  );

  // Center the entire pair, preserving the input order from left to right
  // (top to bottom in portrait). An overlay shares a single center.
  const disk = (radius: number, offset: number): Disk => ({
    x: width / 2 + (vertical || overlay ? 0 : offset),
    y: height / 2 + (vertical ? offset : 0),
    radius: radius / kmPerPixel,
  });
  const disks: [Disk, Disk] = [
    disk(r1, -r2 / kmPerPixel - gap / 2),
    disk(r2, r1 / kmPerPixel + gap / 2),
  ];
  return { disks, vertical, kmPerPixel };
}
