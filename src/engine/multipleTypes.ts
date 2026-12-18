// Sky tangent frame +X west, +Y north, +Z toward the observer.
// Node in degrees CCW from +X toward +Y, for motion toward observer.
// omega refers to secondary relative to primary (or planet relative to parent).
export type Elements = {
  axis: number; // AU, relative semimajor axis
  period: number; // days
  ecc: number;
  inc: number;
  omega: number;
  node: number;
  epoch: number; // full Julian Date
  mean: number; // mean anomaly in degrees at epoch
  illustrative?: boolean; // only if orbital phase unmeasured
};
export type Component = {
  name: string;
  mass: number; // solar masses
  radius: number | null; // solar radii
  temperature: number | null;
  spectral?: string;
};
export type Pair = {
  name: string;
  primary: string; // Component or inner Pair name
  secondary: string;
  orbit: Elements;
};
export type Multiple = {
  name: string; // system display name
  anchor: string; // exact existing host name or Star.name for a star-only system
  aliases?: string[]; // additional names, including linked star catalog Star.name
  stars: Component[];
  pairs: Pair[]; // children first, root pair LAST
  hosts: Record<string, string>; // exact Host.name -> Component or Pair name for its planets, {} for none
  planets?: Record<string, Partial<Elements>>; // exact Planet.name -> overrides; for timing override include BOTH epoch and mean
  notes: string[];
  sources: { label: string; url: string }[];
};
