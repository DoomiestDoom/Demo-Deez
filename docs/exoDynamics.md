# Exoplanet motion

The default [orbital model](../src/engine/exoDynamics.ts) uses one independent Kepler ellipse per planet. The [catalog notes](exoplanets.md) explain the sources and selection of each orbital solution. The clock represents the approximate phase **as observed from our Solar System**. The source observations already include the travel time of the light. Advancing the clock by the distance to the star would change the question to the system’s simultaneous physical state, which is generally unknown.

Turn on [mutual gravity](exoGravity.md) to evolve these initial conditions with interacting stars and planets. The fitted mode and preview below remain available for comparison.

## Orbital scale

The model uses semimajor axis *a* in AU, period *P* in days and input angles in degrees. With one of *a* and *P* missing, it solves *a*³ = G(*M* + *m*)(*P*/2π)² using the known stellar mass *M* and an eligible planet mass *m* when available. The [Solar System constants](../src/engine/solarData.ts) provide the AU in kilometers and the solar and terrestrial gravitational parameters. If a supplemental axis comes from a separate fit, a measured period and stellar mass take priority. For directly reported pairs, either scale exceeding the other by a factor of 1.25 triggers a warning. This is a display check, with no statistical significance implied.

The [NASA field definitions](https://exoplanetarchive.ipac.caltech.edu/docs/API_PS_columns.html) warn that imaging and microlensing separations can be projected onto the sky. A separation alone cannot determine an orbit. For these methods the model accepts a reported axis when the same solution supplies both eccentricity and inclination, flagging the limited observational arc. Otherwise it requires a period and usable stellar mass to estimate size. For the six imaging fits without periods, see [AB Aur](https://arxiv.org/abs/2204.00633), [HD 135344 A](https://arxiv.org/abs/2507.06206), [HR 2562 and TYC 8998-760-1](https://arxiv.org/abs/2509.14321), [μ² Sco, Table 7](https://ui.adsabs.harvard.edu/abs/2022A%26A...664A...9S/abstract) and [PDS 70](https://arxiv.org/abs/2101.04187). Recheck this interpretation for new catalog releases.

Only finite, positive scales and bound eccentricities 0 ≤ *e* < 1 enter the scene. Missing eccentricity defaults to zero and missing inclination to 90°. The notes identify assumptions. Records with insufficient data stay available for individual inspection.

## Orientation and timing

The local XY plane is the sky, with +Z toward the observer. Every orbit uses +X as its reference node. Relative node angles are generally unknown, so apparent alignments and crossings need care. The angle ω is the planet’s argument of periapsis. At true anomaly *f*, the direction of the radius is proportional to (cos *u*, sin *u* cos *i*, sin *u* sin *i*), where *u* = ω + *f*. See [Winn, 2010, section 2](https://arxiv.org/pdf/1001.2010#page=2).

1. A transit or inferior conjunction time takes priority. The model finds the local minimum sky separation on the near side closest to *u* = 90°. It uses 90° for the circular, edge-on and degenerate cases. Conjunction alone does not imply an observable transit.
2. Planetary and stellar ω conventions differ by 180°. With both conjunction and periapsis epochs, use the convention that best matches the elapsed phase. Differences exceeding 1% of a cycle are flagged. With both epochs and no ω, estimate ω from the true anomaly at conjunction assuming *u* = 90°. With only one epoch, assume the planetary convention, or ω = 0° if missing.
3. A periapsis time alone fixes the phase of an eccentric orbit. Circular periastra are degenerate. Without a usable clock, a deterministic function of the planet name sets an illustrative mean anomaly at JD 2451545.

Mean anomaly advances at 2π/*P* radians per day. A bracketed Newton solver inverts [Kepler’s equation](https://ssd.jpl.nasa.gov/planets/approx_pos.html) for eccentric anomaly *E*. The track and moving planet use the same focus-relative coordinates (*a*(cos *E* − *e*), *a*√(1 − *e*²) sin *E*) before rotation. Equal steps along the drawn track sample equal increments of *E*. Elapsed time sets the moving planet’s speed.

## Precision and stellar motion

Dates are full Julian dates. Explicit UTC epochs since 1972 use the [USNO leap-second history](https://maia.usno.navy.mil/ser7/tai-utc.dat) plus 32.184 seconds for TT. The [Horizons time scales](https://ssd.jpl.nasa.gov/horizons/manual.html) explain why TT approximates TDB within about two milliseconds. Other time scales are taken as reported. No location-dependent correction is attempted between JD, heliocentric JD and barycentric JD. The phase uncertainty in cycles is √(σₜ² + *N*²σₚ²) / *P* for *N* elapsed periods, when measured period and epoch errors are both available. It assumes independent errors and excludes model uncertainty.

For host-relative planet positions **r**ᵢ, the stellar offset from the modeled barycenter is −Σ(*m*ᵢ **r**ᵢ) / (*M* + Σ*m*ᵢ). All planets share that offset. Only positive masses classified as `Mass` or `Msin(i)/sin(i)` enter the sum. A radial-velocity minimum mass alone cannot set the true reflex amplitude. Outside the resolved sample, stellar companions remain unresolved. A catalog-only circumbinary orbit uses a single central point, omitting reflex and mass-based inferences because the catalog stellar mass may describe just one star.

The approximation omits mutual perturbations, apsidal precession, transit timing variations and orbital evolution. It treats fits in Jacobi coordinates, including TRAPPIST-1, as host-relative. Phase estimates can drift substantially away from the measured epoch. These paths are unsuitable for scheduling observations.

Run `node --test tests/exoDynamics.test.mjs` to check every catalog entry, transit geometry for [HD 80606 b](https://exoplanetarchive.ipac.caltech.edu/overview/HD%2080606%20b), near-parabolic propagation, time conversion and the shared barycenter.

## Multiple stars

The [hierarchy solver](../src/engine/multipleSystems.ts) resolves 36 stellar orbits in 34 systems. It combines [15 circumbinary systems](circumbinaries.md), [six systems with a planet orbiting one component](planetPairs.md) and [13 nearby visual multiples](visualPairs.md). Individual source notes distinguish measured quantities from assumed orientations and reconstructed parameters. The 31 catalog companions include BEBOP-4 AB b, described as a brown dwarf in the discovery paper.

Each binary solution supplies the secondary's displacement **r** from the primary. The primary and secondary subsystem centers lie at −**r** *M₂* / (*M₁* + *M₂*) and +**r** *M₁* / (*M₁* + *M₂*) relative to the pair center. Each mass includes the inner subsystem and its eligible planets. A planet orbiting one star displaces that star within its subsystem. A planet orbiting both stars displaces the pair together. Each local displacement is added once, working from the outer center inward. The system marker stays at the overall center of mass. A close view follows the selected pair or planetary subsystem instead.

The same independent Keplerian fits supply the positions and orbit guides. Guides move with their parent. Published elements for a resolved system take precedence over generic catalog elements. An orbital epoch from one fit is never paired with a timing uncertainty from another. An unresolved node or a poorly constrained orbit can give an uncertain three-dimensional arrangement. For dates far from the observations, especially in a close binary, phase errors can become large. The temporary preview advances all orbits by the same elapsed time, including when this exceeds the normal calendar. Inner motion can be too fast to resolve in an outer-orbit preview.

The [one-orbit preview](../src/engine/orbitPreview.ts) uses the selected pair’s relative ellipse or, in a local planetary view, the shortest-period planet’s host-relative ellipse. Separation is *a*(1 − *e* cos *E*). Relative speed is the magnitude of the derivative of the fitted displacement, (2π*a*/*P*)√((1 + *e* cos *E*)/(1 − *e* cos *E*)). This keeps the preview consistent with the fitted period even if the masses imply a different one. Closest and Farthest pause at mean anomalies 0 and π within the preview, except on circular fits where these points are undefined. The diagram’s twelve dots are equally spaced in mean anomaly. The preview keeps elapsed time separate from the visit date when calculating phase so fractional days survive even at very large epochs.

Enlarged disks use a visibility threshold. At large distances a tight pair can have a single combined label, and planets below the display resolution can be hidden until zoomed in. Unmeasured stellar colors are illustrative. Planet illumination uses the direction and relative inverse-square flux of each star, estimating luminosity from radius and temperature or a rough mass scaling where needed. It does not model eclipses, heating or atmospheric responses.

Run `node --test tests/multipleSystems.test.mjs` for the mass-balance, geometry, illumination and local-view checks.
