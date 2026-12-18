import type { Component, Elements, Multiple } from './multipleTypes.ts';

const year = 365.25;
const jd = (julianYear: number) => 2451545 + (julianYear - 2000) * year;
const source = (label: string, id: string) => ({ label, url: 'https://arxiv.org/abs/' + id });
const star = (
  name: string,
  mass: number,
  radius: number | null,
  temperature: number | null,
  spectral: string,
): Component => ({ name, mass, radius, temperature, spectral });

// Visual position angles run from north through east. Orbitona measures from
// west and uses the node crossing toward us. Switching nodes also shifts ω.
function relative(
  axis: number,
  period: number,
  ecc: number,
  inc: number,
  pa: number,
  argument: number,
  epoch: number,
  mean = 0,
  receding = false,
): Elements {
  const flip = receding ? 180 : 0;
  return {
    axis,
    period,
    ecc,
    inc,
    node: (pa + 90 + flip) % 360,
    omega: (argument + flip) % 360,
    epoch,
    mean,
  };
}

// Stellar masses come from the orbital solutions. See docs/planetPairs.md
// for conventions, limitations and the two reconstructed GJ 86 angles.
export const planetPairs: Multiple[] = [
  {
    name: 'Gamma Cephei',
    anchor: 'gam Cep',
    aliases: ['Errai', 'Gamma Cep', 'γ Cephei'],
    stars: [
      star('Gamma Cephei A', 1.26, 4.74, 4775, 'K1 III-IV'),
      star('Gamma Cephei B', 0.396, null, null, 'M4'),
    ],
    pairs: [
      {
        name: 'Gamma Cephei AB',
        primary: 'Gamma Cephei A',
        secondary: 'Gamma Cephei B',
        orbit: relative(20.07, 69.9 * year, 0.422, 119.8, 17.2, 341.9, 2473832, 0, true),
      },
    ],
    hosts: { 'gam Cep': 'Gamma Cephei A' },
    planets: { 'gam Cep b': { omega: 115, epoch: 2455980, mean: 0 } },
    notes: ['The stellar orbit is well measured. The planet’s orbital plane is poorly constrained.'],
    sources: [
      source('Van Zandt et al. 2026 · Table 4', '2608.30030'),
      source('Neuhäuser et al. 2007', 'astro-ph/0611427'),
    ],
  },
  {
    name: 'GJ 896',
    anchor: 'GJ 896 A',
    aliases: ['EQ Pegasi', 'EQ Peg', 'Gl 896A', 'Gl 896B'],
    stars: [
      star('GJ 896 A', 0.43599, 0.394682, 3345, 'M3.5 V'),
      star('GJ 896 B', 0.16527, 0.28, null, 'M4e'),
    ],
    pairs: [
      {
        name: 'GJ 896 AB',
        primary: 'GJ 896 A',
        secondary: 'GJ 896 B',
        orbit: relative(31.635, 83664.63, 0.108047, 130.065, 255.0919, 307.1416, 2401891.34),
      },
    ],
    hosts: { 'GJ 896 A': 'GJ 896 A' },
    // Table 3 gives the reflex argument of A and both barycentric radii.
    planets: { 'GJ 896 A b': relative(0.64282, 284.39, 0.35, 69.2, 45.62, 353.11 - 180, 2455702.65) },
    notes: [
      'The planet uses the more stable of two possible orbital orientations, tilted about 148° to the binary. Its node is ambiguous by 180°.',
    ],
    sources: [
      source('Curiel et al. 2022 · Table 3', '2208.14553'),
      {
        label: 'NASA Exoplanet Archive · GJ 896',
        url: 'https://exoplanetarchive.ipac.caltech.edu/overview/GJ-896',
      },
    ],
  },
  {
    name: 'GJ 86',
    anchor: 'GJ 86',
    aliases: ['Gl 86', 'Gliese 86', 'WD 0208−510'],
    stars: [star('GJ 86 A', 0.87, 0.77, 5182, 'K1 V'), star('GJ 86 B', 0.5425, 0.01245, 8180, 'DQ')],
    pairs: [
      {
        name: 'GJ 86 AB',
        primary: 'GJ 86 A',
        secondary: 'GJ 86 B',
        orbit: relative(23.7, 96.94 * year, 0.429, 126.44, 234.2, 329.86, jd(2010), 128.91),
      },
    ],
    hosts: { 'GJ 86': 'GJ 86 A' },
    planets: {
      'GJ 86 b': { axis: 0.1177, period: 15.76486, ecc: 0.0498, omega: 270, epoch: 2455198.25, mean: 0 },
    },
    notes: [
      'B is a white dwarf. Its orbital phase and periastron direction are estimated from eight imaging measurements.',
    ],
    sources: [
      source('Zeng et al. 2022 · Tables 1 and 3', '2112.06394'),
      source('Farihi et al. 2013', '1212.5601'),
      source('Brandt et al. 2019 · Table 6', '1811.07285'),
    ],
  },
  {
    name: 'HD 196885',
    anchor: 'HD 196885 A',
    aliases: ['HIP 101966'],
    stars: [star('HD 196885 A', 1.111, 1.31, 6340, 'F8 V'), star('HD 196885 B', 0.508, null, null, 'M1')],
    pairs: [
      {
        name: 'HD 196885 AB',
        primary: 'HD 196885 A',
        secondary: 'HD 196885 B',
        orbit: relative(19.778, 69.045 * year, 0.417, 120.427, 79.15, 231.464, jd(1982.886)),
      },
    ],
    hosts: { 'HD 196885 A': 'HD 196885 A' },
    planets: { 'HD 196885 A b': relative(2.383, 3.485 * year, 0.444, 143.041, 91.57, 150.166, jd(1982.517)) },
    notes: [
      'The joint fit to the planet and stellar companion has several solutions. This view uses the preferred fit with a mutual tilt of about 24°.',
    ],
    sources: [source('Chauvin et al. · Table 4', '2211.00994')],
  },
  {
    name: 'Tau Boötis',
    anchor: 'tau Boo',
    aliases: ['Tau Bootis', 'τ Boötis'],
    stars: [
      star('Tau Boötis A', 1.35, 1.42588, 6466.27, 'F7 V'),
      star('Tau Boötis B', 0.49, 0.48, 3580, 'M'),
    ],
    pairs: [
      {
        name: 'Tau Boötis AB',
        primary: 'Tau Boötis A',
        secondary: 'Tau Boötis B',
        orbit: relative(221, 2420 * year, 0.87, 47.2, 191.82, 290.7, 2400000.5 + 61366),
      },
    ],
    hosts: { 'tau Boo': 'Tau Boötis A' },
    notes: [
      'Only a short arc of the stellar orbit has been observed. Its estimated period ranges from about 1,500 to 5,000 years.',
    ],
    sources: [source('Justesen & Albrecht 2019 · Table 2', '1812.05885')],
  },
  {
    name: 'LTT 1445',
    anchor: 'LTT 1445 A',
    aliases: ['HIP 14101', 'LTT 1445 BC'],
    stars: [
      star('LTT 1445 A', 0.25, 0.265, 3340, 'M3'),
      star('LTT 1445 B', 0.215, 0.236, null, 'M'),
      star('LTT 1445 C', 0.161, 0.197, null, 'M'),
    ],
    pairs: [
      {
        name: 'LTT 1445 BC',
        primary: 'LTT 1445 B',
        secondary: 'LTT 1445 C',
        orbit: relative(
          1.159 / 0.14569,
          36.2 * year,
          0.5,
          89.64,
          137.63,
          209,
          2415020.31352 + (2019.2 - 1900) * 365.242198781,
        ),
      },
      {
        name: 'LTT 1445 ABC',
        primary: 'LTT 1445 A',
        secondary: 'LTT 1445 BC',
        orbit: relative(63.45, 629.54 * year, 0.4, 88.82, 135.1, 247.52, 2478401.65),
      },
    ],
    hosts: { 'LTT 1445 A': 'LTT 1445 A' },
    notes: [
      'B and C orbit each other while their center of mass orbits A. The inner orbit is preliminary and the outer period is uncertain by centuries.',
    ],
    sources: [
      source('Winters et al. 2019 · Tables 1 and 3', '1906.10147'),
      source('Zhang et al. 2024 · Table 4', '2310.03299'),
    ],
  },
];
