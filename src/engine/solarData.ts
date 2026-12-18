// JPL Horizons DE441, geometric vectors in the J2000 ecliptic frame.
// X/Y/Z in AU and VX/VY/VZ in AU/day relative to the Solar System barycenter.
// https://ssd.jpl.nasa.gov/api/horizons.api (one query per COMMAND)
// COMMAND values in order: 10, 1, 2, 399, 4, 5, 6, 7, 8, 301.
// CENTER='500@0', EPHEM_TYPE='VECTORS',
// TLIST='2461041.5', TIME_TYPE='TDB', REF_SYSTEM='ICRF', REF_PLANE='ECLIPTIC',
// OUT_UNITS='AU-D', VEC_CORR='NONE', VEC_TABLE='2', CSV_FORMAT='YES'.
//
// GM (km³/s²) and states describe Earth and the Moon individually. For Mars
// and the giant planets they include satellites at the system barycenter.
// Radii (km) are mean radii of the named bodies.
// https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/gm_de440.tpc
// https://ssd.jpl.nasa.gov/planets/phys_par.html (Sun from Horizons, COMMAND=10)
// https://ssd.jpl.nasa.gov/sats/phys_par/ (Moon)
// https://ssd.jpl.nasa.gov/astro_par.html (IAU astronomical unit)

export const SOLAR_EPOCH = '2026-01-01'; // 00:00 TDB
export const AU_KM = 149_597_870.7;

export const SOLAR_DATA = [
  {
    name: 'Sun',
    gm: 132712440041.27942,
    radiusKm: 695700,
    position: [-0.003067316167378726, -0.005533329071575707, 0.00013168419397952],
    velocity: [7.176071432730415e-6, 1.778134123198417e-7, -1.358857619127603e-7],
  },
  {
    name: 'Mercury',
    gm: 22031.868551400003,
    radiusKm: 2439.4,
    position: [-0.2182686205450464, -0.4147409447718479, -0.01357158539794414],
    velocity: [0.01923902835424443, -0.01173744846416334, -0.002723291810929642],
  },
  {
    name: 'Venus',
    gm: 324858.592,
    radiusKm: 6051.8,
    position: [0.08580993344897782, -0.7272957113886563, -0.01491237238108241],
    velocity: [0.01994573625940069, 0.002400543706150917, -0.001117607682227194],
  },
  {
    name: 'Earth',
    gm: 398600.43550702266,
    radiusKm: 6371.0084,
    position: [-0.1773487970879621, 0.9622255911830275, 7.223908380425527e-5],
    velocity: [-0.01719737129724856, -0.003116429209131983, 1.012925163112427e-7],
  },
  {
    name: 'Mars',
    gm: 42828.3758157561,
    radiusKm: 3389.5,
    position: [0.3375123606947087, -1.392535345017499, -0.03728554259370234],
    velocity: [0.01412658804156271, 0.004540381003546958, -0.0002512212534152572],
  },
  {
    name: 'Jupiter',
    gm: 126712764.09999998,
    radiusKm: 69911,
    position: [-1.697070346353225, 4.923349385564657, 0.01755792409730332],
    velocity: [-0.00722343982789003, -0.00210136204696616, 0.0001703650410958014],
  },
  {
    name: 'Saturn',
    gm: 37940584.8418,
    radiusKm: 58232,
    position: [9.504276049054493, 0.2522051287305764, -0.3828038443137736],
    velocity: [-0.0004559084781779595, 0.005564849965275845, -7.862514484979138e-5],
  },
  {
    name: 'Uranus',
    gm: 5794556.3999999985,
    radiusKm: 25362,
    position: [9.877250659026895, 16.79448208074637, -0.0655881149433342],
    velocity: [-0.003419224980854433, 0.001810555427714117, 5.101817757255198e-5],
  },
  {
    name: 'Neptune',
    gm: 6836527.100580399,
    radiusKm: 24622,
    position: [29.8690527247216, 0.5134061341695503, -0.6989354910096494],
    velocity: [-7.462115765231789e-5, 0.003157285164825036, -6.32992143360024e-5],
  },
  {
    name: 'Moon',
    gm: 4902.80011845755,
    radiusKm: 1737.4,
    position: [-0.1763840391885575, 0.9644274663123614, 0.0002844946205616522],
    velocity: [-0.01777741124760916, -0.002873359211769047, 3.327021959334017e-6],
  },
] as const;

// Keep every reset tied to the original epoch even when running as plain JS.
for (const body of SOLAR_DATA) {
  Object.freeze(body.position);
  Object.freeze(body.velocity);
  Object.freeze(body);
}
Object.freeze(SOLAR_DATA);
