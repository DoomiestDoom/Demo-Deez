# The Solar System after 2149

Playback and jumps use the same [time-based state calculation](../src/engine/solarFuture.ts). Times are dynamical days (TDB) from 2026-01-01. Vector axes are the J2000 ecliptic in Orbitona’s order `[X, Z, −Y]`. Mars and the four giant planets use their planetary-system barycenters. The Sun, Mercury, Venus, Earth and the Moon have separate center positions.

## JPL + gravity

The original DE440s calendar still ends at 2149-12-31 23:59:59. The first new record copies that frame after the common alignment to the Sun. The next 115 records are from [JPL DE440](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de440.bsp), ending in September 2648. The remaining 3,353 records are from [DE441 part 2](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/de441_part-2.bsp), with the final anchor at 17190-03-06 23:59:59. [Park et al. (2021)](https://ssd.jpl.nasa.gov/doc/de440_de441.html) explain the models, their coverage and the different lunar treatments.

The data keep one ten-body state every 1,584 days. A jump loads just the two enclosing states. The solver advances from each endpoint toward the middle in two-day steps. It includes mutual Newtonian gravity, the leading solar Schwarzschild correction and the quadrupole fields of the Sun and Earth. The DE kernel constants GMSDOT and J2SUN supply the solar mass trend and oblateness. The lunar force uses an approximate [25,772-year precession](https://science.nasa.gov/science-research/earth-science/milankovitch-orbital-cycles-and-their-role-in-earths-climate/) of Earth's quadrupole axis. Those slow parameters are evaluated at the interval midpoint. The remaining forces and evolving lunar orientation in JPL’s full numerical model are omitted.

The Newtonian integrator uses a [symmetric 15-stage composition](https://ediss.sub.uni-hamburg.de/bitstream/ediss/12012/1/Dissertation_Maseizik.pdf#page=200). The separate relativistic half-kicks have lower order. A smooth cubic weight combines the two trajectories over an 80-day overlap and contributes its derivative to velocity. Four neighboring positions and velocities define each degree-seven Hermite interpolant. This keeps position and velocity continuous across record boundaries. A bounded cache of 42 intervals holds about 15.3 MiB of numerical states, enough to cover a Neptune orbit. Playback speed does not change the integration step.

## Kepler estimate

Beyond the final anchor, the app constructs instantaneous bound ellipses from that record. Earth and the Moon orbit their shared center. Each planetary system orbits the center of the bodies interior to it using Jacobi coordinates. The reconstruction preserves each pair’s mass-weighted motion, including the Sun’s recoil. The small difference between the complete JPL barycenter and the ten-body center fades smoothly to zero over one year, matching the incoming position and velocity.

The [stellar history](../src/engine/liveSun.ts) holds the present solar mass and radius through the final JPL anchor, then joins the calibrated [stellar track](stellar-tracks.md) at its next sample. Its clock uses 365.25 days per year and solar age 4.57 Gyr at 1 January 2026. Each Jacobi orbit widens as the enclosed gravitating mass decreases. The Earth–Moon pair retains its own internal orbit. The [phase integral](stellar-orbits.md) is evaluated directly on a date jump. Eccentricity and orbital orientation remain fixed. This extrapolation omits subsequent mutual perturbations and close encounters.

Mercury and Venus leave the active roster at the same modeled contact times used in the Evolution view. Those dates use present-day heliocentric perihelia. The ellipses initialized at the last JPL anchor differ slightly, so contact on the rendered limb is approximate. The surviving particles define the new barycenter. A lost planet no longer contributes independent reflex motion. We neglect the effect of its tiny accreted mass on the stellar track. Sun-centered asteroid and Kuiper belt orbits expand as test particles. The separate moon and belt catalogs keep their original accuracy limits.

The regular clock integrates the changing orbital frequency. **Watch Sun evolve** instead uses the variable-speed stellar timeline, with extra time around both contacts and the peak radius. Its illustrative phase advances by 40 reference orbital days per unadjusted playback second, with the same wind correction to the period. Mercury and Venus pass perihelion at their respective encounters. Spin is compressed for visibility. Switching to a numerical speed or choosing a calendar date restores the integrated phase. Snapshots retain all ten reference particles so an earlier date restores the lost planets. Edits switch to the sandbox with only surviving bodies.

### The gap to Earth’s orbit

The timeline compares the Sun’s radius with the [contact model’s perihelion](stellar-orbits.md)
for the Earth–Moon barycenter. The gap measures from the solar surface to
the closest point of that ellipse. As in the Evolution view, this model
starts from the 2026 orbit. The animated Earth follows the ellipse from
the final JPL anchor in 17190, with a different eccentricity and orbital
phase. The chart therefore measures the model gap independently of
the planet’s position on screen. Both curves use a linear scale from
0 to 2 AU. Time stretches brief evolutionary stages.

**Min gap** and **Peak** fall on different thermal pulses. The gap stays
positive in this calculation. Tidal drag could pull the orbit inward,
so the result leaves Earth’s fate open.

## Reproduction and checks

From the repository root, use Python 3.9+ and Node 24 with project dependencies installed and the two original kernels linked above.

```sh
python3 scripts/solar-future.py /path/to/de440.bsp /path/to/de441_part-2.bsp
python3 scripts/solar-future.py /path/to/de440.bsp /path/to/de441_part-2.bsp --verify
node --test tests/solarFuture.test.mjs
```

[The sampler](../scripts/solar-future.py) verifies both SHA-256 hashes, evaluates type-2 SPK Chebyshev positions and analytic derivatives and resolves each body’s parent. The initial state uses full precision. The other states use signed 40-bit fixed-point values with separate binary scales per body for position and velocity. The Moon is packed relative to Earth to preserve precision. The [offline data](../src/engine/futureAnchors.json) occupy about 1.39 MB including base64.

During development, direct kernel comparisons at 8,246 intermediate times gave maximum position differences of approximately 1.1 km for the Sun, 4.1 km across the planets and 38 km for the Moon. Sampling covered every 16th interval, including 10 fixed offsets near the ends and central blend and 28 pseudorandom offsets per interval. These are sampled differences from JPL predictions, not bounds on real-world positions thousands of years from now. [Regression tests](../tests/solarFuture.test.mjs) include off-anchor kernel samples, both handoffs, intermediate seams and jumps out to the clock's precision limit.
