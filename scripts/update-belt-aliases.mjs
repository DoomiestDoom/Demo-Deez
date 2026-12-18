// Refresh after update-belts.mjs. Only the identifiers for the current
// sample are saved. The offline app never calls JPL.
// https://ssd-api.jpl.nasa.gov/doc/sbdb_query.html
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { MAIN_BELT, KUIPER_BELT, DISTANT_TNOS, SATELLITE_HOSTS } from '../src/engine/beltData.ts';

const identifiers = new Map();
const fields = 'pdes,name,full_name';
async function query(filters) {
  const url = new URL('https://ssd-api.jpl.nasa.gov/sbdb_query.api');
  url.search = new URLSearchParams({ fields, 'sb-kind': 'a', ...filters });
  const response = await fetch(url, { signal: AbortSignal.timeout(90000) });
  if (!response.ok) throw new Error('SBDB HTTP ' + response.status);
  const result = await response.json();
  assert.equal(result.fields.join(','), fields);
  for (const [number, name, full] of result.data) {
    const provisional = full.match(/\(([^()]+)\)$/)?.[1];
    const labels = [...new Set([number, name, provisional].filter(Boolean))];
    for (const label of labels) identifiers.set(label, labels);
  }
}

await query({ 'sb-cdata': JSON.stringify({ AND: ['name|DF'] }) });
await query({ 'sb-class': 'TNO,CEN', 'sb-ns': 'n' });
// The main-belt sample consists of groups of contiguous numbers. Fetch
// them sequentially, joining only by identifiers, never by row position.
const numbers = MAIN_BELT.map(([name]) => Number(name))
  .filter(Number.isInteger)
  .sort((a, b) => a - b);
for (let i = 0; i < numbers.length;) {
  const start = numbers[i++];
  while (i < numbers.length && numbers[i] - start < 1024) i++;
  await query({ 'sb-ns': 'n', 'limit-from': String(start - 1), limit: String(numbers[i - 1] - start + 1) });
}

const aliases = {};
for (const [key] of [...MAIN_BELT, ...KUIPER_BELT, ...DISTANT_TNOS, ...SATELLITE_HOSTS]) {
  const row = identifiers.get(key);
  // Unnumbered, unnamed objects already use their provisional designation.
  if (!row && /^\d{4} /.test(key)) continue;
  assert.ok(row, 'No SBDB match for ' + key);
  aliases[key] = row.filter((label) => label !== key);
}
await writeFile(new URL('../src/engine/beltAliases.json', import.meta.url), JSON.stringify(aliases) + '\n');
console.log(Object.keys(aliases).length, 'minor planets with alternate identifiers');
