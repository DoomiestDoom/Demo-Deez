# Planetary samples for the Milky Way view

[PlanetPaths](../src/engine/planetPaths.ts) evaluates each track sample at its own TDB date. From 1850 through 2149 it uses the [DE440s anchors](../scripts/planet-epochs.py) and [Sun series](sun-ephemeris.md). Later samples use the same [future model](../src/engine/solarFuture.ts) as the live bodies. A trail crossing 2150 can contain samples from both models. All data are available offline.

## Reference frame

Each point is a geometric position at its own date relative to the Solar System barycenter. The coordinates follow Orbitona’s J2000 ecliptic axes (X, Z, −Y). The renderer adds the [Galactic displacement](galactic.md) of the barycenter between the observation date and that sample. The line joins the sampled positions in time order.

The Sun, Mercury, Venus and Earth use body centers. Earth and the Moon have separate states, so Earth's track includes the Moon’s pull. For Mars and the four giant planets, the history follows each planet–moon system’s center of mass, matching the [JPL planetary ephemeris](https://ssd.jpl.nasa.gov/planets/eph_export.html). These positions differ slightly from the displayed planets’ centers.

## Evaluation through 2149

- The Sun uses its DE440s position directly.
- For Jupiter through Neptune, a degree-seven Hermite polynomial uses four adjacent 64-day position and velocity samples. At the edges of the calendar the numerical solver covers dates outside the first or last anchor.
- For the inner planets and Moon, the solver starts with a fresh copy of the ten-body system at each end of a 64-day interval. It advances toward the midpoint from each side, averaging the two midpoint estimates. This gives adjacent daily segments a common position, velocity and acceleration. At the calendar limits it propagates from the single available anchor.
- Each daily step uses seven applications of [the existing Solar System integrator](../src/engine/physics.ts). Six steps have weight *w* = 1 / (6 − 6¹ᐟ⁵) and the middle step has weight 1 − 6*w*. This [symmetric composition](https://math.berkeley.edu/~linlin/qasc/live_notes_0315.pdf#page=239) cancels the leading fifth-order local error of the Newtonian update. The smaller velocity-dependent relativistic kicks retain their own approximation.
- Quintic Hermite interpolation uses the daily positions, velocities and accelerations for fractional dates. Up to 48 intervals remain cached, about 2 MB of numerical data. Sampling leaves the live bodies unchanged.

## Verification

[Regression tests](../tests/planetPaths.test.mjs) use independent ecliptic vectors computed with the original [JPL DE440s kernel](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de440s.bsp) and the Python kernel reader in `scripts/planet-epochs.py`. Run them with `node --test tests/planetPaths.test.mjs`.

A separate comparison evaluated every six hours from January 1, 1850 through December 31, 2149 and the last supported second, 438,293 samples per body. The largest sampled position differences from the source kernel were below 23 m for all eight planetary tracks, including below 10 m for Earth. The separate Moon sampler agreed within 420 m. These figures measure the barycentric positions at the sampled times. The straight segments between plotted points, the Galactic velocity estimate and observational uncertainties introduce other errors.
