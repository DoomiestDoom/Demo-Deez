import test from 'node:test';
import assert from 'node:assert/strict';
import { evolutionFor, orbitAt, solarAU, stellarCurve, stellarTimeline } from '../src/engine/stellarEvolution.ts';
import { stellarAt, stellarTrack } from '../src/engine/stellarTracks.ts';
import { assembleVisit } from '../src/engine/multipleSystems.ts';
import { HOSTS } from '../src/engine/exoplanets.ts';
import { STARS } from '../src/engine/stars.ts';
import { fromStar } from '../src/engine/stellarTravel.ts';

const system = (name) =>
  assembleVisit(HOSTS.find((h) => h.name === name) ?? fromStar(STARS.find((s) => s.name === name)).host);
const close = (actual, expected, tolerance = 1e-9) =>
  assert.ok(Math.abs(actual - expected) < tolerance, actual + ' vs ' + expected);

test('solar reference reproduces the Earth-Moon barycenter orbit and present irradiation', () => {
  const { reference, planets, selected } = evolutionFor({});
  assert.equal(planets.length, 8);
  assert.equal(selected.name, 'Earth');
  const current = orbitAt(selected, reference, reference);
  close(current.axis, 1, 0.0001);
  close(current.period, 365.256, 0.01);
  close(selected.ecc, 0.0167, 0.0001);
  close(current.flux, 1, 0.0002);
  close(orbitAt(planets[0], reference, reference).period, 87.97, 0.01);
});

test('winds preserve a times total mass and change the period by the square of the axis ratio', () => {
  const { reference, track, planets } = evolutionFor({});
  const dwarf = track.points.at(-1);
  for (const p of planets) {
    const future = orbitAt(p, reference, dwarf);
    close(future.axis * (dwarf.mass + p.mass), p.axis * (reference.mass + p.mass));
    close(future.period / p.period, (future.axis / p.axis) ** 2);
    close(future.peri / future.axis, 1 - p.ecc);
    assert.ok(future.flux < 0.001 && future.period > 3 * p.period);
    assert.equal(p.limit, Infinity);
  }
  close(orbitAt(planets[4], reference, dwarf).axis, 9.56, 0.02);
});

test('first giant encounters survive contraction, white dwarf cooling and reverse scrubbing', () => {
  const { track, reference, planets, peak } = evolutionFor({});
  for (const p of planets.slice(0, 2)) {
    const hit = stellarAt(track, p.engulfed);
    assert.ok(hit.age > 11 && hit.age < peak.age);
    close(hit.radius * solarAU, orbitAt(p, reference, hit).peri, 1e-7);
    assert.ok(track.points.at(-1).radius * solarAU < p.axis);
  }
  assert.ok(planets[0].engulfed < planets[1].engulfed);
  assert.equal(planets[2].engulfed, Infinity);
  const earth = orbitAt(planets[2], reference, peak);
  assert.ok(earth.peri > peak.radius * solarAU && earth.peri < 1.05 * peak.radius * solarAU);
  assert.ok(earth.flux > 2500);
});

test('nonlinear time conversion preserves short evolutionary phases and is reversible', () => {
  for (const mass of [0.0898, 0.1221, 1, 1.234, 6.5, 18, 100]) {
    const t = stellarTrack(mass);
    const timeline = stellarTimeline(t);
    for (const [i, p] of t.points.entries()) {
      if (i) assert.ok(timeline.u[i] > timeline.u[i - 1]);
      close(timeline.ageAt(timeline.position(p.age)), p.age);
    }
    for (let i = 0; i <= 100; i++) {
      const age = timeline.ageAt(i / 100);
      close(timeline.position(age), i / 100, 1e-6);
    }
    assert.equal(timeline.ageAt(1), t.points.at(-1).age);
  }
});

test('the hottest Sun follows maximum radius and luminosity, before the end of cooling', () => {
  const { track, peak } = evolutionFor({});
  assert.equal(stellarCurve(track, 'radius').high, peak);
  assert.equal(stellarCurve(track, 'luminosity').high, peak);
  assert.equal(peak.stage, 'Thermal pulses');
  assert.equal(Math.round(peak.temperature), 2960);
  const { low, high } = stellarCurve(track, 'temperature');
  assert.equal(high.stage, 'White dwarf');
  assert.equal(Math.round(high.temperature), 106663);
  assert.ok(high.age > peak.age && high.age < low.age);
  assert.equal(low, track.points.at(-1));
});

test('stellar curves mark the first extreme and center a constant track', () => {
  const { track } = evolutionFor({});
  const { low, high } = stellarCurve(track, 'mass');
  assert.equal(high, track.points[0]);
  assert.equal(low, track.points.find((p) => p.mass === track.points.at(-1).mass));
  assert.notEqual(low, track.points.at(-1));
  const dwarf = stellarTrack(0.0898);
  const mass = stellarCurve(dwarf, 'mass');
  assert.equal(mass.low, mass.high);
  assert.ok(dwarf.points.every((p) => mass.height(p) === 0.5));
});

test('log graph heights match the stellar sampler between each pair of timeline points', () => {
  for (const mass of [0.08, 0.1, 0.544, 1, 1.234, 6.5, 18, 300]) {
    const track = stellarTrack(mass, mass === 1);
    for (const quantity of ['luminosity', 'temperature', 'mass', 'radius']) {
      const { low, high, height } = stellarCurve(track, quantity);
      if (low !== high) {
        assert.equal(height(low), 0);
        assert.equal(height(high), 1);
      }
      for (const [i, point] of track.points.entries()) {
        assert.ok(point[quantity] >= low[quantity] && point[quantity] <= high[quantity]);
        if (!i) continue;
        const prev = track.points[i - 1];
        const age = prev.age + 0.3 * (point.age - prev.age);
        const f = (age - prev.age) / (point.age - prev.age);
        close(height(stellarAt(track, age)), height(prev) * (1 - f) + height(point) * f);
      }
    }
  }
});

test('stellar and planetary lookup respects the host or orbiting pair and avoids remnant fits', () => {
  const trappist = system('TRAPPIST-1');
  const model = evolutionFor({
    system: trappist,
    focus: trappist.host.planets.find((p) => p.name === 'TRAPPIST-1 e'),
  });
  assert.equal(model.selected.name, 'TRAPPIST-1 e');
  assert.equal(model.reference.age, 7.6);
  assert.equal(model.planets.length, 7);
  const binary = evolutionFor({ system: system('Kepler-16') });
  assert.ok(binary.selected.companion.mass > 0);
  assert.ok(binary.interaction > binary.reference.age && Number.isFinite(binary.interaction));
  assert.equal(binary.selected.limit, binary.interaction);
  const m = system('Alpha Centauri A');
  assert.equal(evolutionFor({ system: m, focus: 'Alpha Centauri B' }).planets.length, 0);
  assert.ok(
    evolutionFor({ system: m, focus: 'Proxima Centauri' }).planets.some((p) => p.name === 'Proxima Cen b'),
  );
  assert.equal(evolutionFor({ system: system('Sirius'), focus: 'Sirius B' }), null);
});

test('model reference ages cannot exceed cosmic time, even for long-lived dwarf matches', () => {
  const model = evolutionFor({ system: system('HIP 57274') });
  assert.ok(model.reference.age <= 13.8);
  assert.equal(model.ageKnown, false);
  assert.ok(model.mismatch);
});
