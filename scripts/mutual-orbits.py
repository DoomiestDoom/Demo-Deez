"""Rebuild src/engine/tnoOrbits.json with Python 3. See docs/mutual-orbits.md."""
import json
from math import acos, atan2, cos, degrees, radians, sin, sqrt, tau
from pathlib import Path

EPOCH = 2461041.5  # 2026-01-01 00:00
MULTIMOON = 'https://doi.org/10.5281/zenodo.10620251'
LEMPO = 'https://arxiv.org/abs/0912.2074'
HAUMEA = 'https://arxiv.org/abs/2403.12782'
DES = 'https://arxiv.org/abs/2304.03017'
orbits = []


def orbit(host, moon, epoch, axis, period, ecc, inc, node, argument, anomaly, source,
          *, ambiguous=False, mass_fraction=None, relative_to_inner_pair=False):
    phase = radians(anomaly) + tau * ((EPOCH - epoch) / period % 1)
    obj = dict(host=host, moon=moon, axisKm=round(axis, 4), periodDays=round(period, 10),
               eccentricity=round(ecc, 9), inclination=round(radians(inc), 10),
               node=round(radians(node) % tau, 10), argument=round(radians(argument) % tau, 10),
               phase=round(phase % tau, 10), source=source, ambiguous=ambiguous)
    if mass_fraction:
        obj['massFraction'] = round(mass_fraction, 9)
    if relative_to_inner_pair:
        obj['relativeToInnerPair'] = True
    assert 0 <= ecc < 1 and 0 <= inc <= 180 and axis > 0 and period > 0
    assert all((host, moon) != (r['host'], r['moon']) for r in orbits)
    orbits.append(obj)


# Proudfoot et al. (2024), classProjectPaper/keplerian. Epoch from runprops.txt.
# Use a single maximum-likelihood sample to preserve the period/phase correlation.
# Fields: host, companion, JD, a (km), M1 + M2 (kg), e, i, Ω, ω, M (degrees), mirror.
fits = [
    ('Logos', 'Zoe', 2452600.0, 8185.42093805, 4.525605466471966e+17, 0.543285103, 72.9706058, 17.0396195, 201.4069957, 35.4823456, False),
    ('Sila-Nunam', 'Nunam', 2454400.0, 2774.906340549, 1.0818935788272114e+19, 0.016933571, 120.8469243, 133.9714459, 174.2068676, 44.0452978, False),
    ('26308', 'S/2001 (26308) 1', 2452700.0, 11372.976237272, 6.880807905908624e+18, 0.473332155, 66.3102811, 52.3531005, 49.3046165, 165.5122955, False),
    ('1998 WW31', 'S/2000 (1998 WW31) 1', 2452300.5, 22636.557626605, 2.665093185519256e+18, 0.818442975, 48.0137747, 117.8169314, 221.7770584, 42.3415135, False),
    ('612095', 'Companion', 2454000.0, 3311.446456793, 4.0665393455474125e+17, 0.3676698, 54.4197548, 259.481871, 82.2921994, 67.9308003, False),
    ('1999 RT214', 'Companion', 2457000.0, 3391.505922522, 1.9321098070597398e+17, 0.290805615, 24.0530548, 73.8528722, 77.5232322, 329.6482407, False),
    ('Borasisi', 'Pabu', 2451900.0, 4527.493749832, 3.432088831465942e+18, 0.469543406, 50.0155319, 88.6335032, 139.2695037, 335.5989562, False),
    ('612147', 'Companion', 2454881.0, 33384.421632808, 1.8684459864677546e+17, 0.297625296, 167.586073, 224.9387833, 297.0897482, 262.3001937, False),
    ('80806', 'Companion', 2457000.0, 2370.842159028, 8.466272850634138e+17, 0.01595272, 61.1996944, 200.9410569, 247.7878991, 282.8173728, False),
    ('60458', 'Companion', 2457000.0, 2502.663762232, 2.0153676757396867e+18, 0.035340682, 70.5945329, 278.2877345, 219.4974937, 354.7900905, False),
    ('508788', 'Companion', 2454100.0, 6936.377860898, 5.4405632694362995e+17, 0.094967038, 44.105753, 132.9341004, 333.2086052, 309.5539458, False),
    ('134860', 'Companion', 2454000.0, 2264.124726049, 1.8921441321541204e+18, 0.039283299, 82.4894114, 258.1886743, 146.1361865, 33.9282981, True),
    ('160091', 'Companion', 2457000.0, 7871.623693391, 3.214658879546743e+17, 0.207646829, 80.1114231, 288.660013, 42.1309095, 83.3719544, True),
    ('612176', 'Companion', 2454200.0, 4990.919022111, 3.091631436542592e+18, 0.489533494, 131.6549995, 89.6574899, 12.2642069, 353.9124132, False),
    ('123509', 'Companion', 2454300.0, 2375.198166097, 1.1109283799026682e+18, 0.012491304, 100.0846987, 151.8996818, 196.1220944, 268.5424585, True),
    ('612239', 'Companion', 2452000.0, 3809.888915485, 1.1851485878309456e+19, 0.334021361, 55.064119, 95.1936145, 209.674661, 353.1135068, False),
    ('Teharonhiawako', 'Sawiskera', 2452000.0, 27644.777663488, 2.436864960371366e+18, 0.248504985, 127.6772051, 36.4017341, 301.81991, 276.0694074, False),
    ('2001 QW322', 'Companion', 2452000.0, 103658.388578423, 2.0322597122313428e+18, 0.459073114, 150.7830285, 241.4986029, 251.2883502, 164.6710149, False),
    ('275809', 'Companion', 2454200.0, 9965.211143437, 4.110925735185972e+18, 0.417689354, 160.9964083, 15.5925327, 316.8718136, 181.4872884, False),
    ('Altjira', 'Companion', 2454300.0, 9889.236824636, 3.9351431843436083e+18, 0.343519805, 25.2303467, 274.5789309, 192.8823915, 122.7879423, False),
    ('524366', 'Companion', 2454300.0, 9304.0441876, 4.046576065169444e+18, 0.555590327, 20.1200356, 321.9528981, 286.9765192, 265.7043305, False),
    ('Typhon', 'Echidna', 2454000.0, 1624.49348702, 9.438432260601e+17, 0.524727399, 49.4062748, 230.826956, 129.3079205, 19.1451449, False),
    ('160256', 'Companion', 2457000.0, 26724.064232677, 5.383557250843551e+17, 0.589564781, 26.785143, 96.4030844, 145.0045316, 171.4189255, False),
    ('Uni', 'Tinia', 2454000.0, 4770.910360465, 1.2462591487348628e+20, 0.17381286, 84.4596453, 203.3037858, 16.4495265, 289.4903926, False),
    ('508869', 'Companion', 2455900.0, 2985.868838257, 2.2284538918609083e+18, 0.018724093, 110.8395618, 191.7623382, 67.2899404, 235.7943215, True),
    ('119979', 'Companion', 2457000.0, 4215.800122427, 8.411018702899013e+19, 0.234051472, 25.4419183, 120.2348188, 138.1543699, 358.3893553, True),
    ('524531', 'Companion', 2457000.0, 22389.887855349, 6.455887584650457e+18, 0.712340985, 33.9125259, 239.1057745, 196.6193186, 203.947979, False),
    ('Ceto', 'Phorcys', 2453880.0, 1845.195399636, 5.448369728040799e+18, 0.005572334, 75.8938635, 112.9434262, 280.6076196, 333.4114939, True),
    ('Varda', 'Ilmarë', 2455300.0, 4804.228807564, 2.6569570350266876e+20, 0.016704488, 77.5471365, 2.7022579, 296.7040611, 154.9085132, True),
    ('Manwe', 'Thorondor', 2454400.0, 6678.621987912, 1.944625347503983e+18, 0.563880775, 48.5213489, 170.5823509, 77.8942119, 236.3971733, False),
    ('2003 QY90', 'Companion', 2453500.0, 8536.194746293, 5.140183972091277e+17, 0.658232082, 54.5264532, 131.5821425, 146.4275444, 25.8461084, False),
    ('2003 TJ58', 'Companion', 2454300.0, 3833.692968233, 2.355240617708034e+17, 0.517190975, 61.5271375, 192.9062007, 254.8680543, 333.0223351, False),
    ('612687', 'Companion', 2452963.8, 53229.722636327, 1.2691823160217828e+18, 0.374445621, 25.6401077, 93.5397412, 168.5171323, 290.9319133, False),
    ('Orcus', 'Vanth', 2454000.0, 8990.227018813, 6.327597789283729e+20, 0.000920406, 90.2777604, 50.9550397, 252.7566011, 223.6380576, False),
    ('2004 PB108', 'Companion', 2454200.0, 10389.177087787, 9.442429112096614e+18, 0.436808365, 101.3112488, 120.0029129, 209.8069546, 176.6083368, False),
    ('Salacia', 'Actaea', 2454300.0, 5718.005028553, 4.908251104736153e+20, 0.004855246, 17.8455177, 110.0683025, 359.5531043, 190.6354569, False),
    ('|=Kagara', 'ǃHãunu', 2455600.0, 7651.081235541, 2.1625144354885985e+18, 0.692243269, 10.162045, 12.9811778, 170.089719, 312.6136664, False),
    ('525462', 'Companion', 2453400.0, 69567.603533269, 2.1278390315811858e+18, 0.2152663, 13.2897065, 258.1207002, 208.2811569, 185.5382608, False),
    ('2006 BR284', 'Companion', 2455000.0, 25473.730583057, 5.813146121756008e+17, 0.274497306, 54.9404632, 42.4311413, 13.4886505, 182.1249898, False),
    ('2006 CH69', 'Companion', 2455000.0, 31596.311203507, 1.2357120169052483e+18, 0.917899503, 132.7555361, 111.2616224, 154.9374788, 234.7452265, False),
    ('364171', 'Companion', 2453400.0, 33256.939657088, 1.322018623623386e+18, 0.849362042, 12.5839518, 80.8288599, 170.5057297, 75.7829165, False),
    ('Gonggong', 'Xiangliu', 2457000.0, 23982.273554218, 1.718018791742994e+21, 0.289599919, 121.0075645, 89.5479529, 66.5953086, 96.1634996, True),
    ('Mors-Somnus', 'Somnus', 2454300.0, 20665.292671859, 7.455897116511104e+17, 0.15602986, 15.5938984, 331.3135071, 319.9849554, 294.8827978, False),
    ("G!kun||'homdima", 'GǃòʼéǃHú', 2457000.0, 6043.640962505, 1.366322403727564e+20, 0.022744757, 55.4454614, 128.0617215, 311.060019, 255.511347, False),
]
for host, moon, epoch, axis, mass, ecc, inc, node, arg, anomaly, mirror in fits:
    # Use MultiMoon v1.0's G in km³ kg⁻¹ s⁻² to reproduce the fitted mean motion.
    period = tau * sqrt(axis**3 / (6.674e-20 * mass)) / 86400
    orbit(host, moon, epoch, axis, period, ecc, inc, node, arg, anomaly, MULTIMOON,
          ambiguous=mirror, mass_fraction=0.16 / 1.16 if host == 'Orcus' else None)


def equatorial(host, moon, epoch, axis, period, ecc, inc, node, peri, longitude, source, **kwargs):
    # Rotate both pole and periapsis, preserving the mean anomaly. The angle
    # between the two ascending nodes is measured in the actual orbital plane.
    eps, i, n = map(radians, (84381.448 / 3600, inc, node))
    x = sin(i) * sin(n)
    y = -sin(i) * cos(n) * cos(eps) + cos(i) * sin(eps)
    z = sin(i) * cos(n) * sin(eps) + cos(i) * cos(eps)
    offset = atan2(-sin(n) * sin(eps), sin(i) * cos(eps) - cos(i) * cos(n) * sin(eps))
    orbit(host, moon, epoch, axis, period, ecc, degrees(acos(z)), degrees(atan2(x, -y)),
          peri - node + degrees(offset), longitude - peri, source, **kwargs)


# Holler et al. (2021), Table 2, combined fit.
equatorial('Eris', 'Dysnomia', 2453979, 37273, 15.785899, 0.0062, 45.49, 126.17,
           307, 125.78, 'https://arxiv.org/abs/2009.13733')

# Benecchi et al. (2010), Table 4. Inner mass ratio from MultiMoon Table 2 (2024).
equatorial('Lempo', 'Hiisi', 2453880, 867, 1.9068, 0.101, 88.9, 330, 47.7, 184.4,
           LEMPO, mass_fraction=7.657 / (5.725 + 7.657))
equatorial('Lempo', 'Paha', 2453880, 7411, 50.302, 0.2949, 79.3, 325.2, 292.1, 281.1,
           LEMPO, relative_to_inner_pair=True)

# Proudfoot et al. (2024), Table 2, HST-only fit. Periods for both moons and
# for Weywot below are mean periods from scripts/mutual-periods.py.
orbit('Haumea', 'Hiʻiaka', 2454615, 49371, 49.030285, 0.0542, 77.394, 13.11, 98.34,
      154.53, HAUMEA, mass_fraction=12.13 / (3952.44 + 12.13))
orbit('Haumea', 'Namaka', 2454615, 25506, 18.3177715, 0.2179, 69.005, 23.725, 118.35,
      185.19, HAUMEA, mass_fraction=1.18 / (3952.44 + 1.18))

# Rommel et al. (2025), Table 6. Proudfoot et al. (2025), Table 2, constrained.
orbit('Huya', 'Companion', 2452400, 1898, 3.46293, 0.036, 65.8, 122.9, 101, 147,
      'https://doi.org/10.3847/PSJ/adabc1')
orbit('Quaoar', 'Weywot', 2454000, 13329, 12.431112, 0.0111, 13.62, 353.3, 97, 79,
      'https://arxiv.org/abs/2511.07351')

# Bernardinelli et al. (2023), Table 1. Both orbit orientations are uncertain.
# The table uses MJD, argument of periapse and mean anomaly, so convert to
# Julian date, longitude of periapse and mean longitude before rotating.
equatorial('671468', 'Companion', 2400000.5 + 57615.258, 32900, 1470, 0.64, 43, 5,
           5 + 256, 5 + 256 + 268, DES, ambiguous=True)
equatorial('2013 RJ124', 'Companion', 2400000.5 + 56545.355, 34900, 1850, 0.14, 90, 103,
           103 + 152, 103 + 152 + 38, DES, ambiguous=True)

# Grundy et al. (2019) via Johnston. Component identification is ambiguous.
equatorial('469514', 'Companion', 2457000, 1594, 10.10891, 0.023, 88, 67.5, 290, 217,
           'https://www.johnstonsarchive.net/astro/astmoons/am-469514.html', ambiguous=True)

target = Path(__file__).resolve().parents[1] / 'src' / 'engine' / 'tnoOrbits.json'
target.write_text(json.dumps(orbits, indent=2, ensure_ascii=False, allow_nan=False) + '\n', encoding='utf-8')
