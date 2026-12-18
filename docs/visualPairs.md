# Nearby visual binaries

The [visual orbit catalog](../src/engine/visualPairs.ts) contains 13 nearby stellar systems with 27 stars. It includes the wide orbit of Proxima around Alpha Centauri AB. These are selected, measured systems. A star missing from this list may still have companions.

## Orbit conventions

Each orbit describes the secondary relative to the primary. A subsystem such as Alpha Centauri AB can itself be the primary of a wider pair. Each child moves about the pair's center of mass in inverse proportion to its mass. Planets remain with their assigned star, including those of Proxima Centauri, Groombridge 34 A and both members of Struve 2398.

For a visual orbit, dividing the relative semimajor axis in arcseconds by the parallax in arcseconds gives the relative semimajor axis in AU. The epoch is periastron, with mean anomaly zero. The Hubble fits use Besselian years. The other fits use Julian years of 365.25 days.

Position angle on the sky increases from north through east. Orbitona has west to the right, north up and the observer on positive Z. To express a visual orbit with a receding node in these axes, add 270° to the node angle and 180° to the argument of periastron. Inclination is unchanged. Astrometry alone can leave the choice of which node is approaching ambiguous.

## Measurements

- **Alpha Centauri.** [Akeson et al. (2021), Tables 6, 8 and 10](https://arxiv.org/pdf/2104.10086#page=15) give the relative astrometry, inner orbit, masses, radii and outer orbit. Effective temperatures for A and B follow from the tabulated luminosities and radii using a nominal solar temperature of 5,772 K. Proxima's stellar properties come from the [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/overview/Proxima%20Cen).
- **Sirius.** [Bond et al. (2017), Tables 2 and 4–6](https://arxiv.org/pdf/1703.10625#page=45) supply the Hubble positions, orbit, adopted weighted parallax and dynamical masses. The same study gives the stellar radii and temperatures.
- **Procyon.** [Bond et al. (2015), Tables 3 and 8–10](https://arxiv.org/pdf/1510.00485#page=63) give the Hubble positions, orbit, adopted parallax and masses. Section 8 gives the white dwarf's radius and temperature. The primary uses [interferometric measurements and spectroscopy](https://arxiv.org/pdf/astro-ph/0501270#page=5).
- **Ten more pairs.** [Gaia Collaboration (2026), Tables A.6 and A.7](https://arxiv.org/pdf/2612.03619#page=33) give barycentric parallaxes, orbital elements and dynamical masses for GJ 65, 61 Cygni, Groombridge 34, Struve 2398, Kruger 60, Wolf 424, 70 Ophiuchi, Eta Cassiopeiae, Xi Boötis and p Eridani. These measurements use ESA's Gaia mission and Gaia Data Processing and Analysis Consortium data. For the longer orbits the Gaia study fixes periods and periastron epochs from previous observations. They remain uncertain even when the star positions are well measured.
- **Stellar properties.** GJ 65 uses the Kervella radii and corrected temperatures in [MacDonald et al., section 2](https://arxiv.org/pdf/1711.09434#page=7). Its orbital convention follows the [GRAVITY Collaboration, appendix B](https://arxiv.org/pdf/2404.08746#page=8). The 61 Cygni radii and temperatures follow [Table 1 of the 2026 stellar analysis](https://arxiv.org/pdf/2609.32893#page=4). For the other planetary hosts see the [exoplanet catalog](exoplanets.md). Spectral types also use the [stellar catalog](stars.md). The data leave unverified radii and temperatures blank.

## The wide orbit of Proxima

Akeson et al. estimate an outer semimajor axis of 8,200 AU and a period of 511,000 years, with a period uncertainty of roughly −30,000 to +41,000 years. The reference time for the next periastron is about 278,000 years after the present. Orbitona uses the paper's J2019.5 reference epoch and the corresponding mean anomaly of 164.15°.

The wide orbit requires a different orientation conversion. The [earlier analysis by Kervella et al.](https://arxiv.org/pdf/1611.03495#page=6) describes the Galactic Cartesian frame. Taking the published inclination, node and periastron argument of 124.9°, 165° and 151° in this frame reproduces the measured present displacement. For reproducibility, rotate the orbit pole and periastron direction by the transpose of the ICRS-to-Galactic rotation, then project onto west, north and observer at the catalog direction of Alpha Centauri A. The resulting local angles are about 66.7885°, 285.0082° and 222.6453°. The extra digits preserve the rotation of the rounded model.

Proxima appears west and south of the inner pair and is closer to the Sun. The observed three-dimensional displacement and the projected wide orbit agree within 400 AU. The simulation uses nested two-body orbits and fixed viewing axes. It omits light propagation changes, perspective changes, Galactic tides and gravitational perturbations between orbits. Positions far from the observed epochs are extrapolations.

## Validation

The [tests](../tests/visualPairs.test.mjs) compare the inner Alpha Centauri, Sirius and Procyon orbits with ALMA and Hubble measurements. For all ten Gaia pairs they compare the east and north offsets of B from A to independently tabulated J2016 positions in the [10 parsec sample, version 2](https://dc.g-vo.org/10pcsample/q/cone/info). For 61 Cygni, Wolf 424 and p Eridani the tabulated angles give the opposite projected vector. Rotating the node by 180° gives the observed B relative to A. Both coordinates of all ten pairs then agree within 0.08 arcseconds. The tests also check Kepler's third law, component masses and the hierarchy of each system.

```sh
node --test tests/visualPairs.test.mjs
```
