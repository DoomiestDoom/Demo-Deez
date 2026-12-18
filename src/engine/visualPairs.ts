import type { Component, Elements, Multiple } from './multipleTypes.ts';

// Source conventions, epoch details and validation in docs/visualPairs.md.
const year = 365.25;
const jYear = (y: number) => 2451545 + (y - 2000) * year;
const bYear = (y: number) => 2415020.31352 + (y - 1900) * 365.242198781;
const gaia = {
  label: 'Gaia Collaboration (2026), Tables A.6–7',
  url: 'https://arxiv.org/pdf/2612.03619#page=34',
};
const archive = { label: 'NASA Exoplanet Archive', url: 'https://doi.org/10.26133/NEA12' };

function star(
  name: string,
  mass: number,
  spectral: string,
  radius: number | null = null,
  temperature: number | null = null,
): Component {
  return { name, mass, spectral, radius, temperature };
}

// Visual Ω is north through east at the receding node. Orbitona uses west
// through north at the approaching node, reversing both Ω and the origin
// of ω. The semimajor axis is always the full secondary-minus-primary orbit.
function visual(
  arcsec: number,
  parallaxMas: number,
  years: number,
  periYear: number,
  ecc: number,
  inc: number,
  node: number,
  omega: number,
  besselian = false,
): Elements {
  return {
    axis: (arcsec * 1000) / parallaxMas,
    period: years * (besselian ? 365.242198781 : year),
    epoch: besselian ? bYear(periYear) : jYear(periYear),
    mean: 0,
    ecc,
    inc,
    node: (node + 270) % 360,
    omega: (omega + 180) % 360,
  };
}

// Akeson et al. Table 10 is in Galactic Cartesian axes. Rotate the orbit
// pole and pericenter into the tangent basis at Alpha Centauri A (J2000).
// These rounded fit parameters describe an uncertain half-million-year orbit.
const outer: Elements = {
  axis: 8200,
  period: 511000 * year,
  ecc: 0.497,
  inc: 66.78849738,
  node: 285.00816999,
  omega: 222.64531047,
  epoch: jYear(2019.5),
  mean: 360 * (1 - 278 / 511),
};

const alpha: Multiple = {
  name: 'Alpha Centauri',
  anchor: 'Alpha Centauri A',
  aliases: ['Rigil Kentaurus', 'Toliman', 'Alpha Centauri C', 'Alpha Cen', 'Proxima', 'Gl 559', 'Gl 551'],
  stars: [
    star('Alpha Centauri A', 1.0788, 'G2 V', 1.2175, 5795),
    star('Alpha Centauri B', 0.9092, 'K1 V', 0.8591, 5232),
    star('Proxima Centauri', 0.1221, 'M5.5 V', 0.141, 2900),
  ],
  pairs: [
    {
      name: 'Alpha Centauri AB',
      primary: 'Alpha Centauri A',
      secondary: 'Alpha Centauri B',
      orbit: visual(17.493, 750.81, 79.762, 1955.564, 0.51947, 79.243, 205.073, 231.519),
    },
    { name: 'AB and Proxima', primary: 'Alpha Centauri AB', secondary: 'Proxima Centauri', orbit: outer },
  ],
  hosts: { 'Proxima Cen': 'Proxima Centauri' },
  notes: [
    'A and B orbit each other in about 80 years. Proxima and its planets orbit their combined center of mass on a much wider path.',
    'The outer period is estimated at 511,000 years, with an uncertainty of tens of thousands of years.',
  ],
  sources: [
    { label: 'Akeson et al. (2021), Tables 8 and 10', url: 'https://doi.org/10.3847/1538-3881/abfaff' },
    { label: 'Kervella et al. (2017)', url: 'https://arxiv.org/abs/1611.03495' },
    archive,
  ],
};

type Binary = {
  name: string;
  anchor: string;
  aliases: string[];
  stars: [Component, Component];
  orbit: Elements;
  hosts?: Record<string, string>;
  notes?: string[];
  sources?: Multiple['sources'];
};

function binary({
  name,
  anchor,
  aliases,
  stars,
  orbit,
  hosts = {},
  notes = [],
  sources = [gaia],
}: Binary): Multiple {
  return {
    name,
    anchor,
    aliases,
    stars,
    hosts,
    sources,
    pairs: [{ name: name + ' AB', primary: stars[0].name, secondary: stars[1].name, orbit }],
    notes: [
      ...notes,
      'The projected orbit follows the measured positions. For visual orbits alone, the near and far sides can be ambiguous.',
    ],
  };
}

export const visualPairs: Multiple[] = [
  alpha,
  binary({
    name: 'Sirius',
    anchor: 'Sirius',
    aliases: ['Alpha Canis Majoris', 'Dog Star', 'Gl 244'],
    stars: [star('Sirius A', 2.063, 'A1 V', 1.7144, 9845), star('Sirius B', 1.018, 'DA', 0.008098, 25369)],
    orbit: visual(7.4957, 378.9, 50.1284, 1994.5715, 0.59142, 136.336, 45.4, 149.161, true),
    notes: ['Sirius B is a white dwarf with about the mass of the Sun and roughly the size of Earth.'],
    sources: [{ label: 'Bond et al. (2017), Tables 4–6', url: 'https://doi.org/10.3847/1538-4357/aa6af8' }],
  }),
  binary({
    name: 'Procyon',
    anchor: 'Procyon',
    aliases: ['Alpha Canis Minoris', 'Gl 280'],
    stars: [star('Procyon A', 1.478, 'F5 IV–V', 2.048, 6530), star('Procyon B', 0.592, 'DQZ', 0.01232, 7740)],
    orbit: visual(4.3075, 285, 40.84, 1968.076, 0.39785, 31.408, 100.683, 89.23, true),
    notes: ['Procyon B is a white dwarf with a helium-rich atmosphere.'],
    sources: [
      { label: 'Bond et al. (2015), Tables 8–10', url: 'https://doi.org/10.1088/0004-637X/813/2/106' },
      { label: 'Procyon A stellar properties', url: 'https://arxiv.org/pdf/astro-ph/0501270#page=5' },
    ],
  }),
  binary({
    name: 'GJ 65',
    anchor: 'BL Ceti',
    aliases: ['Luyten 726-8', 'Gl 65', 'GJ 65 A', 'GJ 65 B'],
    stars: [star('BL Ceti', 0.1229, 'M5', 0.165, 2784), star('UV Ceti', 0.1175, 'M6', 0.159, 2728)],
    orbit: visual(2.04231, 370.771, 26.366, 1972.0717, 0.61771, 128.535, 325.837, 103.201),
    notes: ['BL Ceti and UV Ceti are active red dwarfs. Both stars can flare.'],
    sources: [
      gaia,
      { label: 'GRAVITY Collaboration (2024)', url: 'https://arxiv.org/abs/2404.08746' },
      { label: 'MacDonald et al. (2017)', url: 'https://arxiv.org/abs/1711.09434' },
    ],
  }),
  // Orient the B-minus-A vector using independently resolved J2016 positions.
  // The same reversal applies to Wolf 424 and p Eridani below.
  binary({
    name: '61 Cygni',
    anchor: '61 Cygni A',
    aliases: ['Gl 820', '61 Cyg'],
    stars: [star('61 Cygni A', 0.685, 'K5 V', 0.667, 4398), star('61 Cygni B', 0.623, 'K7 V', 0.594, 4174)],
    orbit: visual(24.84, 286.156, 707.1, 2396.9, 0.436, 52.31, 355.9 + 180, 150.9),
    sources: [gaia, { label: '61 Cygni stellar properties', url: 'https://arxiv.org/pdf/2609.32893#page=4' }],
  }),
  binary({
    name: 'Groombridge 34',
    anchor: 'GJ 15 A',
    aliases: ['Gl 15', 'GX Andromedae', 'GQ Andromedae'],
    stars: [star('Groombridge 34 A', 0.424, 'M1', 0.38, 3607), star('Groombridge 34 B', 0.168, 'M3.5e')],
    orbit: visual(24.58, 280.766, 1065, 2279, 0.734, 36.3, 255.3, 324.2),
    hosts: { 'GJ 15 A': 'Groombridge 34 A' },
    sources: [gaia, archive],
  }),
  binary({
    name: 'Struve 2398',
    anchor: 'Gl 725 A',
    aliases: ['Gl 725', 'GJ 725 A', 'GJ 725 B'],
    stars: [star('Struve 2398 A', 0.326, 'M3', 0.351, 3433), star('Struve 2398 B', 0.278, 'M4', 0.28, 3379)],
    orbit: visual(26.6, 283.832, 1166, 1837, 0.4, 73, 145.36, 325.1),
    hosts: { 'Gl 725 A': 'Struve 2398 A', 'Gl 725 B': 'Struve 2398 B' },
    sources: [gaia, archive],
  }),
  binary({
    name: 'Kruger 60',
    anchor: 'Kruger 60 A',
    aliases: ['HD 239960', 'Gl 860', 'GJ 860'],
    stars: [star('Kruger 60 A', 0.2914, 'M3'), star('Kruger 60 B', 0.1924, 'M4')],
    orbit: visual(2.391, 247.136, 43.275, 2014.779, 0.4003, 165.71, 149.29, 204.7),
  }),
  binary({
    name: 'Wolf 424',
    anchor: 'Gl 473A',
    aliases: ['Gl 473A', 'Gl 473B', 'GJ 473 A', 'GJ 473 B'],
    stars: [star('Wolf 424 A', 0.1295, 'M5.5'), star('Wolf 424 B', 0.134, 'M7')],
    orbit: visual(1.063, 228.897, 19.51, 2004.59, 0.1567, 101.67, 141.997 + 180, 321.7),
  }),
  binary({
    name: '70 Ophiuchi',
    anchor: '70 Ophiuchi',
    aliases: ['Gl 702A', 'Gl 702B', '70 Oph', 'GJ 702'],
    stars: [star('70 Ophiuchi A', 0.928, 'K0'), star('70 Ophiuchi B', 0.711, 'K4')],
    orbit: visual(4.57, 195.693, 88.126, 2072.169, 0.4951, 120.74, 121.49, 192.85),
  }),
  binary({
    name: 'Eta Cassiopeiae',
    anchor: 'Achird',
    aliases: ['Achird', 'Eta Cas', 'Gl 34A', 'Gl 34B'],
    stars: [star('Eta Cassiopeiae A', 0.935, 'F9'), star('Eta Cassiopeiae B', 0.647, 'K7e')],
    orbit: visual(11.92, 168.784, 472, 1889.6, 0.492, 35.2, 99.2, 87.8),
  }),
  binary({
    name: 'Xi Boötis',
    anchor: 'Xi Boötis',
    aliases: ['Xi Bootis', 'Xi Boo', 'Gl 566A', 'Gl 566B'],
    stars: [star('Xi Boötis A', 0.91, 'G7'), star('Xi Boötis B', 0.673, 'K5')],
    orbit: visual(4.933, 148.31, 152.46, 2061.9, 0.509, 140.06, 166.78, 22.8),
  }),
  binary({
    name: 'p Eridani',
    anchor: 'p Eridani A',
    aliases: ['Gl 66', 'GJ 66'],
    stars: [star('p Eridani A', 0.77, 'K2'), star('p Eridani B', 0.78, 'K2')],
    orbit: visual(8.51, 122.116, 468, 1807, 0.36, 126.2, 12.5 + 180, 19),
  }),
];
