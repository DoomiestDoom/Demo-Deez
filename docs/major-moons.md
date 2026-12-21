# Planet-relative moon ephemerides

Orbitona evaluates 37 moon orbits from compact fits to [JPL's satellite ephemerides](https://ssd.jpl.nasa.gov/sats/ephem/). These fits cover 1850–2149 and work offline. Each state is relative to the **center of its planet**. The catalog uses the same positions for the visible moons and for the mass-weighted displacement of the planet from its system barycenter.

The fits include 33 of the 40 moons with positive gravitational parameters in the Mars through Neptune catalog. Janus, Epimetheus, Atlas, Prometheus, Pandora, Pan and Puck still contribute to the calculation through their catalog orbits. Their JPL solutions cover only part of the calendar. Moons without a known mass contribute no assumed mass. The Earth–Moon and Pluto systems have separate models.

## Moon balance

For Mars through Neptune, let **r** be a moon’s current position relative
to the planet. Multiply **r** by the moon’s fraction of the whole system’s
mass. The sum of these vectors points from the planet to the shared center
of mass. Its length gives the distance in the panel.

The top bar compares this distance with the sum of the vector lengths.
That second value holds every moon at its current distance and puts them
all in the same direction. It is a comparison at one instant, with no
claim that the moons can reach this arrangement in their orbits.

Each moon’s signed reading is the projection of its weighted vector onto
the direction of the sum. The components perpendicular to that direction
cancel. All moon bars use the same scale, with half a bar representing
the longest weighted vector at that instant. Selecting a pair changes
the calculation to use only the planet and the selected moon for both
the mass and the direction.

## Sources and checks

The generator reads [JPL's SPK files](https://ssd.jpl.nasa.gov/ftp/eph/satellites/bsp/). Each row reports the largest distance between a fitted position and the original SPK position among 109,573 test dates per moon, one between fitting samples on each day. The last column compares the fit with the original vector at 2026-01-01 00:00 TDB. Values are rounded up to the next meter.

| Moons                                                           | JPL solution                    | Largest sampled error (km) | Epoch error (km) |
| --------------------------------------------------------------- | ------------------------------- | -------------------------: | ---------------: |
| Phobos, Deimos                                                  | MAR099                          |                      0.013 |            0.005 |
| Io, Europa, Ganymede, Callisto                                  | JUP365                          |                      0.058 |            0.018 |
| Amalthea, Thebe, Adrastea, Metis                                | JUP365                          |                      0.781 |            0.072 |
| Himalia                                                         | JUP347 with Jupiter from JUP365 |                      6.812 |            1.376 |
| Titan                                                           | SAT441                          |                      0.043 |            0.007 |
| Mimas, Enceladus, Tethys, Dione, Rhea, Iapetus                  | SAT441                          |                      0.244 |            0.030 |
| Hyperion, Phoebe, Helene, Telesto, Calypso, Methone, Polydeuces | SAT441                          |                      4.721 |            1.301 |
| Ariel, Umbriel, Titania, Oberon, Miranda                        | URA184                          |                      0.118 |            0.025 |
| Triton                                                          | NEP098                          |                      0.032 |            0.002 |
| Naiad, Thalassa, Despina, Galatea, Larissa, Proteus             | NEP098                          |                      0.435 |            0.068 |

These numbers measure how closely the compressed model reproduces JPL's predictions. True orbital uncertainty depends on the observations, solution and date. The sample maxima do not bound errors at every instant. The automated tests also compare positions and velocities against separate [Horizons](https://ssd.jpl.nasa.gov/horizons/) vector queries with no light-time correction.

## Rebuild

From the repository root, use Python 3.10+ with NumPy. The first run caches about 5.5 GB of SPK byte ranges in the directory supplied on the command line. The app ships only the generated JSON, about 876 KB gzipped.

```sh
python3 scripts/major-moons.py /tmp/orbitona-moon-kernels
node --test tests/majorMoons.test.mjs
```

The script checks a SHA-256 digest of the input ranges before writing `src/engine/majorMoonSeries.json`. It evaluates the [Type 2 Chebyshev records](https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/C/req/spk.html#Type%202), subtracts the planet's position and rotates to the J2000 ecliptic. The sampling interval ranges from 45 minutes to six hours. A smooth taper outside the supported dates allows a sparse Fourier fit. One complex series encodes the in-plane coordinates and another gives the height. The generator stores integer frequency differences and quantized complex coefficients.

`majorMoons.ts` evaluates position in kilometers and analytically differentiates the same series for velocity in kilometers per TDB day. The axes map ecliptic XYZ to the renderer’s (X, Z, −Y). An unknown moon or a date outside the fit returns `null`.

## Approximate motion after 2149

For each fitted moon the [catalog](../src/engine/catalog.ts) constructs an ellipse from its final position and velocity and advances the phase using its catalog mean period. This preserves position and orbital plane at the boundary. The mean period can change the instantaneous speed slightly. The same trajectory drives the moon, the planet’s displacement from its barycenter and the orbit guides. Catalog objects without a fitted ephemeris retain their original elements. These orbits omit later precession, encounters and other perturbations.

The [Pluto system](../src/engine/tnoSystems.ts) continues its heliocentric motion on an ellipse derived from the final DE440 position and a three-point backward velocity estimate at half-day intervals. Each local satellite continues from its final position using the common pole and its PLU060 mean period. Pluto's position balances all five satellite masses. Pluto and Charon continue turning together at the adopted 6.38722211-day orbital period. The fixed geometry and phase evolution are illustrative.
