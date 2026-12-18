# Stellar evolution tracks

Orbitona estimates the history of a single star with the selected mass and solar composition. Its [present-day inputs](stellar-parameters.md) may describe a star whose rotation, chemistry or past interactions differ considerably from this model. The uncertainty grows when a star loses mass rapidly, exchanges material with a companion or changes evolutionary stage. An age here is time since the star formed, in billions of years (Gyr).

## Models and coverage

The offline grid uses all 171 initial masses from the [MIST v2.5 evolutionary tracks](https://mist.science/model_grids.html#eeps) at [Fe/H] = 0, [α/Fe] = 0 and zero rotation. MIST is based on the MESA stellar evolution code. The relevant publications describe [equivalent evolutionary points](https://arxiv.org/abs/1601.05144) (Dotter 2016), [solar-scaled models](https://arxiv.org/abs/1604.08592) (Choi et al. 2016), [composition and updated physics](https://doi.org/10.3847/1538-4365/ae48f3) (Dotter et al. 2026) and [white dwarf cooling](https://arxiv.org/abs/2509.21717) (Bauer et al.).

For lower masses we use [Baraffe et al. (2015)](https://arxiv.org/abs/1503.04107), abbreviated BHAC15, with the [published tracks](https://perso.ens-lyon.fr/isabelle.baraffe/BHAC15dir/BHAC15_tracks+structure) at 0.08, 0.09 and 0.10 solar masses. They give mass, effective temperature, radius and luminosity but lack phase flags. We label the main sequence approximately where the contracting star's luminosity first falls within 1% of its late minimum.

| Initial solar masses | Coverage in Orbitona |
| --- | --- |
| 0.08 to below 0.10 | BHAC15, from early contraction to about 10 Gyr, constant mass |
| 0.10 to below 0.65 | MIST, through core hydrogen exhaustion |
| 0.65 to 6.5 | MIST, including red giants, helium burning, late giant pulses, envelope loss and white dwarf cooling |
| Above 6.5 through 300 | MIST, through late burning, with a Wolf–Rayet phase where modeled |

The cutoffs describe these tables. They are not universal boundaries between stellar fates. The calculation stops at the last common point of the two bracketing tracks. A 0.1-solar-mass model consequently extends much farther in time than one just below the MIST minimum. We exclude supernova explosions, kicks, neutron stars and black-hole formation.

## Interpolation and solar calibration

The sampler aligns stars of different birth masses at equivalent evolutionary points (EEPs). It interpolates log age, log remaining mass fraction, log radius and log bolometric luminosity against log initial mass. BHAC15 uses separate normalized sample indices for contraction and the luminosity plateau. Between recorded ages we interpolate log properties against elapsed time. The effective temperature follows the Stefan–Boltzmann relation with the [IAU nominal solar temperature](https://arxiv.org/abs/1510.07674) of 5,772 K.

The red giant label includes the preceding subgiant transition in MIST phase 2. We distinguish white dwarf cooling from the rest of phase 6 using the v2.5 cooling landmark at EEP 1420. Late giant pulses vary between tracks, so features can be smoothed between masses.

At age 4.57 Gyr the one-solar-mass model gives approximately 1.068 solar luminosities and 1.013 solar radii. For the Sun alone, we divide the mass, radius and luminosity by their modeled present values to recover today's Sun exactly. The mass factor stays constant, preserving fractional wind loss. The radius and luminosity corrections taper smoothly in log space from today to core hydrogen exhaustion. This leaves the model's giant and white dwarf radii unchanged.

The resulting Sun reaches about 270 solar radii during the thermal pulses and ends as a roughly 0.54-solar-mass white dwarf. The fate of a near-grazing planet such as Earth depends strongly on [tidal dissipation and uncertain stellar winds](https://arxiv.org/abs/2606.19575). A modeled orbit that narrowly avoids the stellar surface can still be unsafe.

## Rebuild and check

The generator verifies the source files against SHA-256 digests, retains phase transitions and extreme radii, and adaptively samples the curves. It checks reconstruction at every original age before solar calibration. Tolerances are 0.12% for mass, 0.7% for radius, 1.4% for luminosity and 1% for temperature. These describe compact-table precision only. They exclude errors in the stellar physics, catalog inputs and interpolation between birth masses.

The tables contain 52,715 MIST samples and 114 BHAC15 samples. Each initial mass is stored separately and decoded on demand. Rebuild from the project root with Python 3 and Node.js 24.

```sh
curl -fsSL 'https://mist.science/data/tarballs_v2.5/eeps/MIST_v2.5_feh_p000_afe_p0_vvcrit0.0_EEPS.txz' -o mist.txz
curl -fsSL 'https://perso.ens-lyon.fr/isabelle.baraffe/BHAC15dir/BHAC15_tracks+structure' -o bhac.txt
python3 scripts/stellar-tracks.py mist.txz bhac.txt
node --test tests/stellarTracks.test.mjs
```
