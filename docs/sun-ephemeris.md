# Sun relative to the Solar System barycenter

Orbitona reads the Sun's geometric position and velocity from [JPL DE440s](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de440s.bsp) for dates from 1850 through 2149. The kernel gives the Sun (NAIF 10) directly relative to the Solar System barycenter (NAIF 0). That origin includes the contributions in [JPL's dynamical model](https://ssd.jpl.nasa.gov/planets/eph_export.html). The app does not have to estimate a mass for each object in the visual catalog.

## Calculation

The [generator](../scripts/sun-ephemeris.py) retains all 6,850 [Type 2 SPK records](https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/C/req/spk.html#Type%202). Each contains three degree-10 Chebyshev polynomials covering 16 TDB days. The generator rotates the coefficients from equatorial J2000 into the [J2000 ecliptic](https://ssd.jpl.nasa.gov/horizons/manual.html) using the same fixed obliquity of 84,381.448 arcseconds as the planetary calendar. It stores triples in scene axis order (X, Z, −Y), rounded to integer micrometers. The resulting file is about 0.85 MB gzipped.

At runtime, [sunState](../src/engine/sunEphemeris.ts) evaluates the record containing the requested instant and analytically differentiates it for velocity. It accepts TDB days since January 1, 2026 at 00:00, returns scene units and declines to extrapolate beyond 2149. The calculation works offline.

The Sun's 10, 30 and 60-year paths sample the [future model](../src/engine/solarFuture.ts) for dates after 2149, including the future portions of tracks drawn before the transition. The surface crossing finder only reports crossings within the DE440s interval.

## Checks

- Comparing the bundled representation at every TDB midnight from 1850 through 2149 with the original DE440s file gave a largest position difference below 5 micrometers over 109,573 samples. The reference calculation used `ecliptic(10, day)` in [planet-epochs.py](../scripts/planet-epochs.py).
- The [tests](../tests/sunEphemeris.test.mjs) compare 15 geometric vectors from [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/) (DE441) including both calendar limits. All differed by less than 0.2 mm in position and 10⁻¹² km/s in velocity. Rounding fractional Julian dates in the query can shift the requested time by several microseconds.
- Tests also check every 64-day planetary calendar anchor and continuity at all 6,848 polynomial boundaries within the calendar.

These comparisons measure how closely the app reproduces JPL's predictions. They do not establish how precisely the Sun's actual position is known.

## Rebuild

Download the DE440s file linked above. From the repository root, use Python 3 with the standard library. The shared kernel reader checks the SHA-256 digest before extracting coefficients.

```sh
python3 scripts/sun-ephemeris.py /path/to/de440s.bsp
node --test tests/sunEphemeris.test.mjs
```
