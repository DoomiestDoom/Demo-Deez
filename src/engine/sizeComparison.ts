import { catalogSize, sizeBody, type SizeBody } from './sizeCatalog.ts';
import type { CatalogFocus } from '../types.ts';
export { searchSizes, sizeBody, sizeCatalog, type SizeBody } from './sizeCatalog.ts';

const ratio = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 4 });
const largeRatio = new Intl.NumberFormat('en-US', {
  notation: 'compact', compactDisplay: 'long', maximumSignificantDigits: 4,
});
const km = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const smallKm = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 3 });

export function formatRatio(value: number) {
  // Compact English units stop at trillions. A star and a tiny moon can
  // have a volume ratio above 10²⁸.
  if (value >= 1e15) {
    const [mantissa, exponent] = value.toExponential(3).split('e+');
    const power = exponent.replace(/\d/g, (digit) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(digit)]);
    return Number(mantissa) + ' × 10' + power + ' times';
  }
  return (value >= 1e9 ? largeRatio : ratio).format(value) + '×';
}

export function formatDiameter(index: number) {
  const diameter = 2 * sizeBody(index).radiusKm;
  if (diameter < 1) return km.format(diameter * 1000) + ' m';
  return (diameter < 100 ? smallKm : km).format(diameter) + ' km';
}

// The factor of two cancels when ordering by absolute diameter difference.
// Filter first so the stable sort keeps search priority on ties and never
// reorders the shared catalog or its highlights.
export function closestSizes(matches: readonly SizeBody[], reference: number) {
  const { radiusKm } = sizeBody(reference);
  const gap = (body: SizeBody) => Math.abs(body.radiusKm - radiusKm);
  return matches.filter((body) => body.index !== reference).sort((a, b) => gap(a) - gap(b));
}

const percent = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 2 });

export function formatPercentGap(ratio: number) {
  return ratio > 0.9999 && ratio < 1.0001 && ratio !== 1 ? '<0.01%' : percent.format(Math.abs(ratio - 1));
}

export function formatSizeDifference(ratio: number) {
  if (ratio === 1) return 'Same diameter';
  if (ratio >= 10) return formatRatio(ratio) + ' as wide';
  if (ratio < 0.0001) return '<0.01% as wide';
  return formatPercentGap(ratio) + (ratio < 1 ? ' smaller' : ' larger');
}

// Use the flyby identity, including the host of an unnamed companion.
// A bare search for Europa would silently select the wrong object.
export function comparisonSubject(focus: CatalogFocus | null, detail?: { host: string; moon: { name: string } }) {
  if (!focus) return detail && catalogSize('moon/' + detail.host + '/' + detail.moon.name);
  if (!focus.name || focus.center || (focus.system && !focus.closeUp)) return;
  if (focus.satellite) return catalogSize('moon/' + focus.name + '/' + focus.satellite);
  return catalogSize((typeof focus.group === 'number' ? 'moon/' : 'belt/') + focus.name);
}

export function initialSizePair(index: number): [number, number] {
  const body = sizeBody(index);
  if (body.kind === 'moon') {
    // These two flyby subjects are larger than Mercury.
    if (body.rawName === 'Ganymede' || body.rawName === 'Titan') return [1, index];
    const host = body.parentName && catalogSize('belt/' + body.parentName);
    return [host ? host.index : 9, index];
  }
  if (body.kind === 'main') {
    const other = body.rawName === 'Ceres' ? 'Vesta' : 'Ceres';
    return [catalogSize('belt/' + other)?.index ?? 9, index];
  }
  if (body.kind === 'kuiper') {
    if (body.rawName === 'Pluto') return [index, catalogSize('moon/Pluto/Charon')?.index ?? 9];
    return [catalogSize('belt/Pluto')?.index ?? 9, index];
  }
  return index === 3 ? [3, 4] : [3, index];
}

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
