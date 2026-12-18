import type { Component, Elements, Multiple } from './multipleTypes.ts';

const rad = Math.PI / 180;
const angle = (y: number, x: number) => Math.atan2(y, x) / rad;

// AU, days, eccentricity, inclination, argument of periapsis, relative node,
// BJD, mean anomaly. All angles are in degrees. When only a barycentric
// conjunction is given, use f + omega = 90° there (see docs/circumbinaries.md).
function orbit(
  axis: number,
  period: number,
  ecc: number,
  inc: number,
  omega: number,
  node: number,
  epoch: number,
  mean?: number,
): Elements {
  if (mean === undefined) {
    const f = (90 - omega) * rad;
    const E = Math.atan2(Math.sqrt(1 - ecc * ecc) * Math.sin(f), ecc + Math.cos(f));
    mean = (E - ecc * Math.sin(E)) / rad;
  }
  return { axis, period, ecc, inc, omega, node, epoch, mean };
}

function star(name: string, mass: number, radius: number | null, temperature: number | null): Component {
  return { name, mass, radius, temperature };
}

function binary(
  name: string,
  primary: Component,
  secondary: Component,
  elements: Elements,
  planets: Record<string, Elements>,
  label: string,
  paper: string,
  notes: string[] = [],
  anchor = name,
  aliases: string[] = [],
): Multiple {
  const pair = name + (primary.name.endsWith('Aa') ? ' Aa+Ab' : ' AB');
  return {
    name,
    anchor,
    aliases,
    stars: [primary, secondary],
    pairs: [{ name: pair, primary: primary.name, secondary: secondary.name, orbit: elements }],
    hosts: { [anchor]: pair },
    planets,
    notes: [
      'The planets orbit both stars. These fixed ellipses approximate the published solution near its epoch.',
      ...notes,
    ],
    sources: [{ label, url: paper.startsWith('https:') ? paper : 'https://arxiv.org/pdf/' + paper }],
  };
}

// Welsh et al. use λ = M + ω and tabulate separate posterior medians of
// eccentricity and its vector components. Preserve e and recover ω by atan2.
function welsh(
  axis: number,
  period: number,
  ecc: number,
  inc: number,
  y: number,
  x: number,
  node: number,
  epoch: number,
  lambda: number,
) {
  const w = angle(y, x);
  return orbit(axis, period, ecc, inc, w, node, epoch, lambda - w);
}

export const circumbinaries: Multiple[] = [
  binary(
    'Kepler-16',
    star('Kepler-16 A', 0.6897, 0.6489, 4450),
    star('Kepler-16 B', 0.20255, 0.22623, null),
    orbit(0.22431, 41.07922, 0.15944, 90.3401, 263.464, 0, 2455212.12316, 92.352 - 263.464),
    {
      'Kepler-16 b': orbit(0.7048, 228.776, 0.0069, 90.0322, 318, 0.003, 2455212.12316, 106.51 - 318 - 0.003),
    },
    'Doyle et al. (2011), Table 1',
    '1109.3432#page=13',
  ),
  binary(
    'Kepler-34',
    star('Kepler-34 A', 1.0479, 1.1618, 5913),
    star('Kepler-34 B', 1.0208, 1.0927, 5867),
    welsh(0.22882, 27.7958103, 0.52087, 89.8584, 0.49377, 0.165828, 0, 2454969.2, 300.197),
    { 'Kepler-34 b': welsh(1.0896, 288.822, 0.182, 90.355, 0.025, 0.18, -1.74, 2454969.2, 106.5) },
    'Welsh et al. (2012), Supplementary Tables 1–2',
    '1204.3955#page=50',
  ),
  binary(
    'Kepler-35',
    star('Kepler-35 A', 0.8877, 1.0284, 5606),
    star('Kepler-35 B', 0.8094, 0.7861, 5202),
    welsh(0.17617, 20.733666, 0.1421, 90.4238, 0.1418, 0.0086413, 0, 2454965.85, 89.1784),
    { 'Kepler-35 b': welsh(0.60347, 131.458, 0.042, 90.76, 0.035, 0.017, -1.24, 2454965.85, 136.4) },
    'Welsh et al. (2012), Supplementary Tables 1–2',
    '1204.3955#page=50',
  ),
  binary(
    'Kepler-38',
    star('Kepler-38 A', 0.941, 1.752, 5623),
    star('Kepler-38 B', 0.248, 0.2717, 3315),
    orbit(0.1466, 18.79535, 0.1042, 89.256, 268.695, 0, 2454970 - 17.127462),
    { 'Kepler-38 b': orbit(0.4632, 105.599, 0, 89.442, 0, -0.005, 2454970 - 37.896) },
    'Orosz et al. (2012), Tables 4–7',
    '1208.3712#page=21',
    ['The fit limits the planet’s eccentricity to below 0.032 at 95% confidence. A circle is shown.'],
  ),
  binary(
    'Kepler-47',
    star('Kepler-47 A', 0.957, 0.936, 5636),
    star('Kepler-47 B', 0.342, 0.338, 3455),
    orbit(0.081442432, 7.4483648, 0.02877194, 89.6132108, 226.2537368, 0, 2454965, 310.8188472),
    {
      'Kepler-47 b': orbit(
        0.28774345,
        49.4643,
        0.02095515,
        89.752359,
        48.594966,
        -0.087647,
        2454965,
        13.323898,
      ),
      'Kepler-47 d': orbit(
        0.69921549,
        187.366,
        0.02416232,
        90.394773,
        351.724334,
        -0.86595,
        2454965,
        300.997,
      ),
      'Kepler-47 c': orbit(
        0.96382188,
        303.227,
        0.04371716,
        90.192499,
        305.9358,
        -1.28058,
        2454965,
        165.546369,
      ),
    },
    'Orosz et al. (2019), Tables 5, 6 and 8',
    '1904.07255#page=54',
    ['From the stars outward the planets are b, d and c. Their mutual interactions change transit timing.'],
  ),
  binary(
    'PH1',
    star('PH1 Aa', 1.528, 1.734, 6407),
    star('PH1 Ab', 0.408, 0.378, 3561),
    orbit(0.1797, 20.00024678, 0.2179, 87.58, 219.7504, 0, 2454900 + 67.81798),
    { 'PH1 b': orbit(0.652, 138.317, 0.0702, 90.05, 341.88, 0.89, 2454900 + 174.49) },
    'Schwamb et al. (2013), Tables 7–8',
    '1210.3612#page=36',
    ['Only the eclipsing pair is shown. A distant second binary also belongs to this system.'],
    'PH1',
    ['Kepler-64', 'KIC 4862625'],
  ),
  binary(
    'Kepler-413',
    star('Kepler-413 A', 0.82, 0.7761, 4700),
    star('Kepler-413 B', 0.5423, 0.484, 3460),
    orbit(0.10148, 10.1161114, 0.0365, 87.332, 279.74, 0, 2455008.34898),
    { 'Kepler-413 b': orbit(0.3553, 66.262, 0.1181, 89.929, 94.6, 3.139, 2455096.64) },
    'Kostov et al. (2014), Tables 3–4',
    '1401.7275#page=46',
  ),
  binary(
    'Kepler-453',
    star('Kepler-453 A', 0.944, 0.833, 5527),
    star('Kepler-453 B', 0.1951, 0.215, 3226),
    orbit(0.18539, 27.322037, 0.0524, 90.266, 263.05, 0, 2455000 - 34.574012),
    { 'Kepler-453 b': orbit(0.7903, 240.503, 0.0359, 89.4429, 185.1, 2.103, 2455069.02) },
    'Welsh et al. (2015), Table 3',
    'https://authors.library.caltech.edu/records/bsdy9-em515/files/Welsh_2015.pdf#page=7',
  ),
  binary(
    'Kepler-1647',
    star('Kepler-1647 A', 1.2207, 1.7903, 6210),
    star('Kepler-1647 B', 0.9678, 0.9663, 5770),
    orbit(
      0.12763642607906,
      11.2588179,
      0.16022073112714,
      1.53443053940587 / rad,
      -1.03769914810282 / rad,
      0,
      2455000,
      1.581592306154 / rad,
    ),
    {
      'Kepler-1647 b': orbit(
        2.72058352472999,
        1107.5923,
        0.05807789749374,
        1.57249365140452 / rad,
        2.70607009751131 / rad,
        -0.03559283766606 / rad,
        2455000,
        -1.02338780466 / rad,
      ),
    },
    'Kostov et al. (2016), Tables 4–6',
    '1512.00189#page=60',
  ),
  binary(
    'Kepler-1660',
    star('Kepler-1660 A', 1.145, 1.491, 6050),
    star('Kepler-1660 B', 1.098, 1.299, 6040),
    orbit(0.17991, 18.610869, 0.4973, 84.399, 109.09, 0, 2454900 + 66.861694),
    { 'Kepler-1660 AB b': orbit(0.98869, 239.5044, 0.05541, 86.31, -46.17, -0.437, 2454900 + 95.73, 0) },
    'Goldberg et al. (2023), Table 2',
    '2308.09255#page=7',
    ['The orbital sizes follow from the fitted periods and masses. The planet is non-transiting.'],
    'Kepler-1660 A',
  ),
  binary(
    'Kepler-1661',
    star('Kepler-1661 A', 0.841, 0.762, 5100),
    star('Kepler-1661 B', 0.262, 0.276, 3585),
    orbit(0.187, 28.162539, 0.112, 88.76, 36.4, 0, 2455000 - 23.2818),
    { 'Kepler-1661 b': orbit(0.633, 175.06, 0.057, 89.46, 67.1, 0.61, 2456007.1) },
    'Socia et al. (2020), Table 3',
    '2001.02840#page=36',
  ),
  binary(
    'TIC 172900988',
    star('TIC 172900988 Aa', 1.2384, 1.3842, 6050),
    star('TIC 172900988 Ab', 1.2019, 1.3124, 5983),
    orbit(0.191915, 19.658173, 0.4479, 90.5762, 69.605, 0, 2453250, 254.492),
    { 'TIC 172900988 b': orbit(0.90281, 200.452, 0.0271, 91.79, 159.4, 0.32, 2453250, 159.1) },
    'Kostov et al. (2021), Table 6',
    '2105.08614#page=44',
    ['The archive adopts family 5 of six competing solutions. The period and present phase are uncertain.'],
    'TIC 172900988 Aa',
  ),
  binary(
    'TOI-1338',
    star('TOI-1338 A', 1.0936, 1.313, 5723.2),
    star('TOI-1338 B', 0.3069, 0.30582, null),
    orbit(0.130848, 14.6085659, 0.155489, 90.403, 117.7638, 0, 2458300, 270.0958 - 117.7638),
    {
      'TOI-1338 b': orbit(0.457156, 95.4001, 0.0331, 90.494, 71.9, -0.076, 2458300, 103.28 - 71.9 + 0.076),
      'TOI-1338 c': orbit(0.787789, 215.79, 0.037, 97, 344.64, 3.4, 2458300, 142.8 - 344.64 - 3.4),
    },
    'Wang & Liu (2024), Table 2',
    '2404.18415#page=8',
    [
      'The outer planet’s orientation is weakly constrained. Orbital sizes follow from the fitted periods and masses.',
    ],
    'TOI-1338 A',
    ['BEBOP-1'],
  ),
  // The published angles are for the primary's receding RV. The reversal
  // to the companion and the reversal to the near-side node cancel here.
  binary(
    'BEBOP-3',
    star('BEBOP-3 A', 1.083, 1.414, 6033),
    star('BEBOP-3 B', 0.2615, 0.2811, null),
    orbit(0.0234853 + 0.09728, 13.2176657, 0.063255, 88.7488, 4.90226 / rad, 0, 2459756.1098, 0),
    { 'BEBOP-3 b': orbit(1.444, 547, 0.247, 88.7488, 0.86 / rad, 0, 2459633, 0) },
    'Baycroft et al. (2025), Tables 1–3',
    '2506.14615#page=5',
    ['The planet is assumed to share the binary plane. Its periapsis time is uncertain by about a month.'],
  ),
  binary(
    'BEBOP-4',
    star('BEBOP-4 A', 1.507, 2.75645, 5701.43),
    star('BEBOP-4 B', 0.459, null, null),
    orbit(0.099063 + 0.325, 71.96857, 0.26887, 90, 4.81629 / rad, 0, 2459736.088894, 1.00142 / rad),
    { 'BEBOP-4 AB b': orbit(3.634, 1823.5, 0.428, 90, 3.134 / rad, 0, 2459736.088894, 2.162 / rad) },
    'Triaud et al. (2025), Table 1',
    '2510.25329#page=5',
    [
      'The discovery paper classifies the outer companion as a brown dwarf. Both orbits are shown edge-on and coplanar within the allowed ranges.',
    ],
    'BEBOP-4 A',
  ),
];
