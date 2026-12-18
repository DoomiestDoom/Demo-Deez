// Refresh the checked-in catalog with "node scripts/update-belts.mjs".
// Use "node scripts/update-belts.mjs --distant" to refresh only the three
// distant TNOs. They are outside the main Kuiper sample's 50 AU axis limit.
// All JPL requests run sequentially. Builds and the simulation stay offline.
// Query fields and selection criteria follow the JPL docs:
// https://ssd-api.jpl.nasa.gov/doc/sbdb_query.html
// https://ssd-api.jpl.nasa.gov/doc/sbdb_filter.html
// https://ssd-api.jpl.nasa.gov/doc/horizons.html
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { SOLAR_EPOCH } from '../src/engine/solarData.ts';

const epoch = Date.parse(SOLAR_EPOCH + 'T00:00:00Z') / 86_400_000 + 2440587.5;
const rad = Math.PI / 180;
const fields = 'pdes,name,class,a,e,i,om,w,ma,epoch,n,diameter,equinox,data_arc,condition_code,sigma_a';

async function query(endpoint, parameters) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams(parameters);
  const response = await fetch(url, { signal: AbortSignal.timeout(90_000) });
  if (!response.ok) throw new Error(url + ' returned HTTP ' + response.status);
  return response.json();
}

async function sbdb(parameters) {
  const result = await query('https://ssd-api.jpl.nasa.gov/sbdb_query.api', {
    fields,
    'sb-kind': 'a',
    'full-prec': 'true',
    ...parameters,
  });
  assert.equal(result.fields.join(','), fields);
  return result.data.map((row) => Object.fromEntries(result.fields.map((field, i) => [field, row[i]])));
}

// Use osculating elements at the exact reference epoch for the landmarks.
// Pluto uses the system barycenter so Charon's short-period wobble is excluded.
async function horizons(body) {
  const command = body.name === 'Pluto' ? '9' : body.pdes + ';';
  const { result } = await query('https://ssd.jpl.nasa.gov/api/horizons.api', {
    format: 'json',
    COMMAND: "'" + command + "'",
    CENTER: "'500@10'",
    EPHEM_TYPE: 'ELEMENTS',
    TLIST: String(epoch),
    OUT_UNITS: 'AU-D',
    REF_PLANE: 'ECLIPTIC',
    REF_SYSTEM: 'ICRF',
    CSV_FORMAT: 'YES',
    OBJ_DATA: 'NO',
  });
  assert.ok(result.match(/Target body name:.*/)?.[0].includes(body.name));
  assert.match(result, /Reference frame : Ecliptic of J2000\.0/);
  const csv = result.split('$$SOE')[1].split('$$EOE')[0].trim();
  const [jd, , e, , i, om, w, , n, ma, , a] = csv.split(',').map(Number);
  assert.equal(jd, epoch);
  return { ...body, epoch: jd, a, e, i, om, w, n, ma };
}

// SBDB omits diameters for these bodies. Use the measured or estimated
// equivalent diameter in km. An unknown diameter elsewhere remains null.
const diameters = {
  Pluto: 2376.6, // https://ssd.jpl.nasa.gov/planets/phys_par.html
  Haumea: 1595, // Ortiz et al. https://doi.org/10.1038/nature24051
  Makemake: 1430, // https://science.nasa.gov/dwarf-planets/makemake/
  Quaoar: 1094.4, // https://doi.org/10.3847/1538-4357/ae907e
};

function orbit(b, precision) {
  assert.equal(b.equinox, 'J2000');
  const name = b.name || b.pdes;
  const diameter = b.diameter === null ? (diameters[name] ?? null) : Number(b.diameter);
  const m = +b.ma + b.n * (epoch - b.epoch);
  const elements = [+b.a, +b.e, b.i * rad, b.om * rad, b.w * rad, (((m % 360) + 360) % 360) * rad, b.n * rad];
  assert.ok(elements.every(Number.isFinite) && b.e >= 0 && b.e < 1 && b.n > 0);
  // Check Kepler's third law in AU and days to catch field or unit changes.
  assert.ok(Math.abs((elements[6] ** 2 * b.a ** 3) / 0.0002959122083 - 1) < 1e-6);
  assert.ok(diameter === null || diameter > 0);
  return [name, diameter, ...elements.map((x) => Number(x.toPrecision(precision)))];
}

async function catalog(rows, landmarks) {
  const data = [];
  for (const name of landmarks) {
    const body = rows.find((row) => row.name === name);
    assert.ok(body, 'Missing ' + name);
    data.push(orbit(await horizons(body), 16));
  }
  for (const row of rows) {
    if (!landmarks.includes(row.name)) data.push(orbit(row, 9));
  }
  assert.equal(new Set(data.map(([name]) => name)).size, rows.length);
  return '[\n' + data.map((row) => JSON.stringify(row)).join(',\n') + '\n]';
}

// A companion can have a published orbit even if its host is outside the
// Kuiper sample. Keep the extra heliocentric rows separate for easy refresh.
if (process.argv[2] === '--satellite-hosts' && process.argv.length === 3) {
  const base = new URL('../src/engine/', import.meta.url);
  const read = async (name) => JSON.parse(await readFile(new URL(name + '.json', base), 'utf8'));
  const existing = [...(await read('beltCatalog')).kuiper, ...(await read('distantTnos'))];
  const hosts = new Set((await read('tnoSatellites')).map((r) => r.host));
  for (const [name] of existing) hosts.delete(name);
  hosts.delete('[hst5]'); // HST candidate with no MPC designation
  const data = [];
  for (const row of await sbdb({ 'sb-class': 'TNO,CEN' })) {
    if (hosts.delete(row.name || row.pdes)) data.push(orbit(row, 15));
  }
  assert.equal(hosts.size, 0, 'Unmatched hosts ' + [...hosts].join(', '));
  const json = '[\n' + data.map((row) => JSON.stringify(row)).join(',\n') + '\n]\n';
  await writeFile(new URL('satelliteHosts.json', base), json);
  console.log(data.length, 'additional satellite hosts');
  process.exit(0);
}

if (process.argv[2] === '--distant' && process.argv.length === 3) {
  // Equivalent diameters in km. These are estimates, not resolved shapes.
  const bodies = [
    { name: 'Eris', pdes: '136199', diameter: 2326 }, // https://doi.org/10.1038/nature10550
    { name: 'Sedna', pdes: '90377', diameter: 995 }, // https://arxiv.org/abs/1204.0899
    { name: 'Gonggong', pdes: '225088', diameter: 1230 }, // https://doi.org/10.1016/j.icarus.2019.03.013
  ];
  const rows = bodies.map((body) => ({ ...body, equinox: 'J2000' }));
  const data = await catalog(
    rows,
    rows.map(({ name }) => name),
  );
  const file = new URL('../src/engine/distantTnos.json', import.meta.url);
  await writeFile(file, data + '\n');
  console.log(bodies.length, 'distant trans-Neptunian objects');
  process.exit(0);
}
assert.equal(process.argv.length, 2, 'Usage: node scripts/update-belts.mjs [--distant|--satellite-hosts]');

// Sample multiple parts of the numbered catalog to include smaller, later
// discoveries. Keep well-observed inner, main and outer belt orbits up to
// 3.5 AU, excluding Mars crossers and the more distant Hildas and Trojans.
const main = [];
for (let start = 0; start < 800_000; start += 100_000) {
  const batch = await sbdb({
    'sb-class': 'IMB,MBA,OMB',
    'sb-ns': 'n',
    'sb-cdata': JSON.stringify({ AND: ['a|LE|3.5', 'q|GT|1.666', 'data_arc|GE|365', 'condition_code|LE|3'] }),
    limit: '512',
    'limit-from': String(start),
  });
  assert.equal(batch.length, 512);
  main.push(...batch);
}

// This is a geometric sample of the main Kuiper region, including resonant
// orbits such as Pluto's. It does not attempt a dynamical classification.
// https://science.nasa.gov/solar-system/kuiper-belt/facts/
const kuiper = (await sbdb({ 'sb-class': 'TNO' })).filter(
  (b) =>
    b.name === 'Pluto' ||
    (b.a > 30.1 &&
      b.a <= 50 &&
      b.a * (1 - b.e) >= 29 &&
      b.data_arc >= 365 &&
      b.sigma_a !== null &&
      b.sigma_a <= 0.1),
);
const asteroids = await catalog(main, ['Ceres', 'Pallas', 'Vesta', 'Hygiea']);
const transNeptunians = await catalog(kuiper, ['Pluto', 'Haumea', 'Makemake', 'Quaoar']);
const file = new URL('../src/engine/beltCatalog.json', import.meta.url);
await writeFile(file, '{"main":' + asteroids + ',\n"kuiper":' + transNeptunians + '}\n');
console.log(main.length, 'main belt objects and', kuiper.length, 'Kuiper belt objects');
