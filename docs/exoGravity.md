# Mutual gravity outside the Solar System

Enabling gravity starts a numerical experiment at the selected date. The [integrator](../src/engine/exoGravity.ts) takes the current positions **and velocities** from the [fitted orbital model](exoDynamics.md) and then lets the bodies interact. Starting at a different date generally gives a different solution. Observations constrain only part of the initial state. An apparent collision, escape or change in transit timing can result from uncertain masses, assumed orientations, illustrative phases or inconsistent fitted periods and semimajor axes. This simulation cannot establish the stability of an observed system.

## Initial conditions

Distances are in AU, velocities in AU/day and masses in Earth masses. The conversion uses the [DE440 gravitational parameters](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/gm_de440.tpc) and [IAU astronomical unit](https://ssd.jpl.nasa.gov/astro_par.html) already in the app. For eccentric anomaly *E*, the two ellipse basis vectors **P** and **Q** include the semiaxes. The velocity at the selected position is

```text
v = (Q cos E − P sin E) × 2π / [period × (1 − e cos E)]
```

Each [stellar pair](circumbinaries.md) separates the relative state between its children in inverse proportion to their total masses. Each group also includes the position and velocity recoil from its planets. This initializes the entire modeled system in its barycentric rest frame. The solver computes this directly, leaving the fitted scene untouched. During playback, `placeGravityCenters` explicitly reconstructs group anchors and mass centers from the integrated states for rendering.

Stars and planets with usable masses exert Newtonian gravity. Planets with unknown masses or only radial-velocity minimum masses move as test particles. They feel the stars and measured planets without perturbing them. Catalog entries lacking fitted orbits stay out of the calculation. Gravity is unavailable for an unresolved circumbinary orbit, a missing central mass or a lone star with no drawable planets. Unmodeled stellar companions, tides, relativity, stellar evolution and external forces are omitted.

## Integration and safeguards

Each force calculation evaluates every interacting pair once, applying equal and opposite forces without softening. The integrator uses an eighth-order symmetric composition of 15 leapfrog steps with the coefficients in [Hairer, Lubich and Wanner, section V.3, equation 3.13](https://link.springer.com/book/10.1007/3-540-30666-8). See also [McLachlan (1995)](https://epubs.siam.org/doi/10.1137/0916010). Packed Float64 arrays and compensated additions retain small changes in systems spanning thousands of AU.

A full step is capped at 1/64 of the shortest fitted period and at 10% of the shortest pair crossing time. The gravitational timescale √(distance³ / combined GM) provides another cap of 4%, relaxed to 10% near circular motion. Within 15% of contact, the pair’s step limit shrinks by another factor of 20. State-dependent limits and shortened final steps mean the overall trajectory lacks the strict symmetry and symplectic guarantees of a fixed-step composition. See [Boekholt, Vaillant and Correia on time-step adaptation](https://arxiv.org/abs/2212.09745).

At each full step the model checks physical radii, treating unknown sizes as zero. It stops at the last valid state before detected overlap, a required step below 10⁻¹⁰ day or numerical failure. Extremely grazing contacts may go undetected. The model does not predict the impact outcome. Each advance call returns the actual Julian date reached, with a default budget of 2 ms and a hard limit of 8,192 steps. An optional sampler receives the packed state after every accepted step. It must copy any required data before the buffer is reused.

## Verification

Run `node --test tests/exoGravity.test.mjs`. The [tests](../tests/exoGravity.test.mjs) compare the fitted and numerical start states across all supported hosts at JD 2461041.5 and JD 366963559.5. The latter is year 1000000 in the proleptic Gregorian calendar and tests numerical range only. A two-body case runs for 1,000 Julian years. Independent three-body and eight-body fixtures use SciPy 1.18.1 [DOP853](https://docs.scipy.org/doc/scipy/reference/generated/scipy.integrate.DOP853.html), starting from the same JD 2461041.5 state with relative tolerance 3 × 10⁻¹⁴ and absolute tolerance 10⁻¹⁷. The reference integrations computed all Cartesian accelerations directly with a separate NumPy implementation.

These local benchmarks used Node 24.22.3 on an Intel Core Ultra 9 285K. Times are medians of three warm runs with no rendering or sampling. Energy differences refer to the modeled point masses. Test particles contribute zero mass.

| System | Julian years | Solver time | Relative energy change |
| --- | ---: | ---: | ---: |
| TRAPPIST-1 | 1 | 54 ms | 5.6 × 10⁻¹⁵ |
| Kepler-47 | 10 | 51 ms | 5.6 × 10⁻¹³ |
| Alpha Centauri | 10 | 65 ms | 1.3 × 10⁻¹⁵ |
| Kepler-16 | 100 | 103 ms | 1.4 × 10⁻¹⁴ |
| HD 80606 | 100 | 36 ms | 1.3 × 10⁻¹¹ |
| Sirius | 10,000 | 17 ms | 7.6 × 10⁻¹³ |
