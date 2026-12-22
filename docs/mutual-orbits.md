# Relative orbits beyond Pluto

The [companion inventory](tno-sources.md) includes 54 companions with enough information for an approximate position. Each entry in `src/engine/tnoOrbits.json` describes one relative ellipse. The semimajor axis in kilometres is the separation scale of the pair. Angles are in radians relative to the J2000 ecliptic. Phase is the mean anomaly propagated to JD 2461041.5, the start of 2026. The period is positive in days, with the direction encoded by the inclination. Equatorial measurements require rotating the pole and the direction of periapsis by the J2000 obliquity of 84381.448 arcseconds.

These are fixed two-body approximations. Period uncertainty accumulates on each revolution. Precession and perturbations can move the real satellite well off the displayed path. The digits in the file preserve the source calculation and do not imply corresponding accuracy. Eleven fits carry an ambiguity flag.

## Sources

- **44 binaries** use [Proudfoot et al. (2024)](https://arxiv.org/abs/2403.12783) and their [MultiMoon archive](https://doi.org/10.5281/zenodo.10620251). The input table in `scripts/mutual-orbits.py` retains a single maximum-likelihood sample per system to preserve correlations among the parameters. In each `classProjectPaper/keplerian` run, read `epoch_SJD` from `runprops.txt` and select the highest first column in `best_likelihoods.csv`. The seven orbital inputs are the sum of columns 7 and 8, followed by columns 9, 10, 12, 13, 11 and 14, counting from one. The CSV header omits fields present in the rows. The period uses the same gravitational constant as MultiMoon v1.0. In the eight systems with mirror solutions, the higher likelihood selects one possibility and the app marks it ambiguous.
- **Dysnomia** uses the combined solution in [Holler et al., Table 2](https://arxiv.org/abs/2009.13733). The observations show departures from strictly Keplerian motion.
- **Hiisi and Paha** use the double-Keplerian solutions in [Benecchi et al., Table 4](https://arxiv.org/abs/0912.2074). Paha is relative to the inner pair’s barycenter.
- **Hiʻiaka and Namaka** use the HST-only solution in [Proudfoot et al., Table 2](https://arxiv.org/abs/2403.12782). **Weywot** uses the constrained solution in [Proudfoot et al., Table 2](https://arxiv.org/abs/2511.07351). Their effective periods are described below.
- **Huya’s companion** follows [Rommel et al., Table 6](https://doi.org/10.3847/PSJ/adabc1).
- **2014 LQ28 and 2013 RJ124** use [Bernardinelli et al., Table 1](https://arxiv.org/abs/2304.03017). Both have uncertain orientations, especially 2013 RJ124.
- **2003 QA91** uses the [Grundy et al. solution](https://doi.org/10.1016/j.icarus.2019.03.035) as tabulated by [Johnston](https://www.johnstonsarchive.net/astro/astmoons/am-469514.html). The two angles 290° and 217° are interpreted as longitude of periapsis and mean longitude, following the [Grundy convention](https://arxiv.org/abs/1103.2751). The archive’s Keplerian fit was excluded from the associated paper because the astrometry is inconsistent. Exchanging component identities reverses the sign of a measured offset. Allowing this reversal at three of eleven observations brings all residuals within 3.9 standard deviations. The app flags this ambiguity.

When measured mass estimates are available, `massFraction` gives the companion's share of the pair's total mass. Vanth uses the [ALMA mass ratio](https://arxiv.org/abs/2307.04848) of 0.16 relative to Orcus. Hiisi uses the [dynamical fit for Lempo](https://arxiv.org/abs/2403.12785), and the Haumea satellites use the HST solution above. A fixed secondary mass adopted by a binary fitter supplies no independent evidence for a mass ratio.

The **Nearest** and **Farthest** marks in TNO moons show the limits of
each fitted relative ellipse, *a*(1 − *e*) and *a*(1 + *e*). The moving
dot uses the full three-dimensional separation, so rotating the camera
leaves the reading unchanged. For Paha the distance starts at the center
of mass of Lempo and Hiisi. The five moons of Pluto use a separate
position series and have no fixed ellipse scale.

## Mean periods for three precessing moons

A period derived from an instantaneous osculating orbit can drift rapidly when used with a fixed ellipse. We keep the fitted shapes, orientations and epoch phases and adjust only the period to minimize the root mean square error in the projected position. The reference data are daily samples of the published [Haumea ephemeris](https://content.cld.iop.org/journals/2632-3338/5/3/69/revision1/psjad26e9t3_mrt.txt) and [Quaoar ephemeris](https://content.cld.iop.org/journals/2632-3338/6/12/285/revision2/psjae18dat3_mrt.txt). Projection uses geocentric [JPL Horizons](https://ssd-api.jpl.nasa.gov/doc/horizons.html) vectors and light travel time.

| Moon | Reference years | Effective period, days | RMS sky offset |
| --- | --- | ---: | ---: |
| Hiʻiaka | 2005–2036 | 49.030285 | 0.024″ |
| Namaka | 2005–2036 | 18.3177715 | 0.291″ |
| Weywot | 2005–2035 | 12.431112 | 0.009″ |

Namaka's strong precession especially limits this approximation. These values measure agreement with published predictions. Direct observational accuracy remains uncertain.

## Reproduction

Run `python3 scripts/mutual-orbits.py` to rebuild the JSON offline. The following checks are optional.

- `python3 scripts/mutual-periods.py` uses NumPy and internet access to reproduce the three mean periods and projected errors. The source tables have pinned SHA-256 hashes. Small differences are possible as JPL updates its orbits.
- `python3 scripts/mutual-validate.py /path/to/Proudfoot23_TNBFits.zip` uses Python 3.10+ and the original 14.2 GB archive. It projects the generated states at all 769 archived observation epochs for the 44 binaries. The largest absolute difference from the archived system χ² is below 0.000007. It also checks component-independent residuals for 2003 QA91.
