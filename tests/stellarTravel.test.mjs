import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { STARS } from '../src/engine/stars.ts';
import { HOSTS, searchHosts } from '../src/engine/exoplanets.ts';
import {
  coordinates,
  destination,
  fromStar,
  travelFrame,
  AU_PER_LY,
  SYSTEM_EPOCH_JD,
} from '../src/engine/stellarTravel.ts';
import { SOLAR_EPOCH } from '../src/engine/solarData.ts';

test('the arrival frame puts the Sun on the observer axis for every located system', () => {
  assert.equal(Date.parse(SOLAR_EPOCH) / 86400000 + 2440587.5, SYSTEM_EPOCH_JD);
  assert.ok(Math.abs(AU_PER_LY - 63241.077) < 0.001);
  let missing = 0;
  for (const h of HOSTS) {
    const d = destination(h);
    const pos = coordinates(d);
    if (!pos) {
      missing++;
      assert.equal(h.distanceLy, null);
      continue;
    }
    const basis = travelFrame(pos);
    const sun = pos.clone().negate().applyMatrix4(basis);
    assert.ok(Math.abs(basis.determinant() - 1) < 1e-10);
    assert.ok(sun.distanceTo(new Vector3(0, 0, pos.length())) < 1e-8);
    if (d.star) assert.equal(fromStar(d.star).host, h);
  }
  assert.equal(missing, 26);
});
test('trips between stars use 3D separation and preserve catalog coordinates', () => {
  const proxima = destination(searchHosts('Proxima Centauri')[0]);
  const alpha = fromStar(STARS.find((s) => s.name === 'Alpha Centauri A'));
  const p = coordinates(proxima);
  const a = coordinates(alpha);
  assert.ok(p.length() > 4.2 && p.length() < 4.3);
  assert.ok(a.distanceTo(p) > 0.12 && a.distanceTo(p) < 0.3);
  assert.ok(Math.abs(proxima.star.direction.length() - 1) < 1e-8);
  const star = fromStar(STARS.find((s) => s.distanceLy === null));
  assert.equal(coordinates(star), null);
  assert.deepEqual(star.host.planets, []);
});
