import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { ExoGravity, placeGravityCenters } from '../src/engine/exoGravity.ts';
import { GravityTrails } from '../src/engine/gravityTrails.ts';
import { HOSTS } from '../src/engine/exoplanets.ts';
import { assembleVisit } from '../src/engine/multipleSystems.ts';

const start = 2461041.5;
for (const [host, kind, days] of [
  ['Kepler-16', 'pair', 1000],
  ['Proxima Cen', 'planets', 90],
  ['TRAPPIST-1', undefined, 80],
]) {
  test(host + ' substep trails end at the latest integrated state after wrapping', () => {
    const system = assembleVisit(HOSTS.find((h) => h.name === host));
    const gravity = new ExoGravity(system, start);
    const scope = system.hierarchy?.scopes.find((s) => s.kind === kind);
    assert.equal(scope?.kind, kind);
    const colors = new Map(gravity.bodies.map((b) => [b.key, '#ffffff']));
    const history = new GravityTrails(gravity, system, scope, colors);
    const end = start + days;
    for (let i = 0; i < 50 && gravity.jd < end; i++) gravity.advance(end, Infinity, history.sample);
    assert.equal(gravity.failure, null);
    assert.equal(gravity.jd, end);
    placeGravityCenters(system, gravity);
    const center = kind === 'pair' ? scope.group.anchor : (scope?.group.center ?? new Vector3());
    let max = 0;
    for (const [key, trail] of history.trails) {
      trail.draw(center);
      const { geometry, position } = trail.line;
      const { start, count } = geometry.drawRange;
      const attr = geometry.getAttribute('position');
      assert.ok(start >= 0 && count > 1 && count <= attr.count / 2 && start + count <= attr.count);
      max = Math.max(max, count / (attr.count / 2));
      const last = new Vector3().fromBufferAttribute(attr, start + count - 1).add(position);
      assert.ok(last.distanceTo(gravity.byKey.get(key).position) < 1e-6);
    }
    assert.equal(max, 1);
    history.dispose();
  });
}
