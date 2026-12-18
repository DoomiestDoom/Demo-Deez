import test from 'node:test';
import assert from 'node:assert/strict';
import grids from '../src/engine/stellarGrid.json' with { type: 'json' };
import { minTrackMass, maxTrackMass, stellarTrack, stellarAt } from '../src/engine/stellarTracks.ts';

function near(value, reference, fraction) {
  assert.ok(Math.abs(value / reference - 1) < fraction, `${value} vs ${reference}`);
}

test('all MIST masses, intermediate masses and ultracool models have physical, ordered samples', () => {
  assert.equal(Object.keys(grids.MIST).length, 171);
  assert.equal(Object.keys(grids.BHAC15).length, 3);
  const masses = [...Object.keys(grids.BHAC15).slice(0, 2), ...Object.keys(grids.MIST)].map((m) => m / 100);
  const midpoints = masses.slice(1).map((m, i) => Math.sqrt(m * masses[i]));
  for (const m of [...masses, ...midpoints]) {
    const track = stellarTrack(m);
    let age = 0;
    let mass = m;
    for (const p of track.points) {
      assert.ok(p.stage && p.age > age && p.mass > 0 && p.mass <= mass);
      assert.ok(p.radius > 0 && p.temperature > 0 && p.luminosity > 0);
      near(p.luminosity, p.radius ** 2 * (p.temperature / 5772) ** 4, 1e-12);
      assert.equal(stellarAt(track, p.age).stage, p.stage);
      age = p.age;
      mass = p.mass;
    }
  }
});

test('offline tracks recover independent samples from the original MIST v2.5 solar grid', () => {
  // Mass, age in Gyr, remaining mass, solar radii, bolometric L/Lsun, Teff.
  // Includes intermediate EEPs between the compact table's retained knots.
  const references = [
    [0.15, 11.2786082, 0.1499983216, 0.1748592013, 0.002729761263, 3157.303563],
    [1, 4.318989494, 0.9998557029, 1.003269026, 1.043527804, 5828.364743],
    [1, 11.5435789, 0.9615504182, 145.83352, 2277.96447, 3304.360907],
    [1, 15.39324189, 0.5437964845, 0.01310372602, 0.00009386642958, 4963.142597],
    [2, 1.29804913135, 1.99222416657, 12.6749014783, 79.4645, 4843.96],
    [15, 0.008442208172, 14.93577033, 7.316923812, 31429.23234, 28431.42289],
  ];
  for (const [initialMass, age, mass, radius, luminosity, temperature] of references) {
    const p = stellarAt(stellarTrack(initialMass), age);
    near(p.mass, mass, 0.0012);
    near(p.radius, radius, 0.007);
    near(p.luminosity, luminosity, 0.014);
    near(p.temperature, temperature, 0.01);
  }
});

test('the solar anchor preserves giant expansion, mass loss and white dwarf cooling', () => {
  const track = stellarTrack(1, true);
  assert.deepEqual(stellarAt(track, 4.57), {
    age: 4.57,
    mass: 1,
    radius: 1,
    luminosity: 1,
    temperature: 5772,
    stage: 'Main sequence',
  });
  const peak = track.points.reduce((a, b) => (a.radius > b.radius ? a : b));
  assert.equal(peak.stage, 'Thermal pulses');
  near(peak.radius, 269.6460672, 0.0001);
  near(peak.age, 11.6682091, 1e-7);
  const dwarf = track.points.find((p) => p.stage === 'White dwarf');
  near(dwarf.age, 11.66841005, 1e-7);
  near(dwarf.mass, 0.54388, 0.0001);
  assert.ok(dwarf.temperature > 100000);
  assert.ok(stellarAt(track, 15).temperature < 5500);
  assert.ok(stellarAt(track, 25).luminosity < stellarAt(track, 15).luminosity);
  assert.ok(stellarAt(stellarTrack(1), 4.57).luminosity > 1.06);
});

test('mass interpolation aligns the main sequence turnoff before interpolating elapsed time', () => {
  const turnoff = (m) => stellarTrack(m).points.find((p) => p.stage === 'Red giant');
  const a = turnoff(1),
    b = turnoff(1.01);
  const t = stellarTrack(Math.sqrt(1.01)),
    mid = turnoff(t.initialMass);
  near(mid.age, Math.sqrt(a.age * b.age), 1e-12);
  near(mid.radius, Math.sqrt(a.radius * b.radius), 1e-12);
  assert.equal(stellarAt(t, mid.age - 1e-5).stage, 'Main sequence');
  assert.equal(stellarAt(t, mid.age).stage, 'Red giant');
});

test('ultracool dwarfs and massive stars stop at the limits of the source models', () => {
  const small = stellarTrack(0.089);
  assert.equal(small.source, 'BHAC15');
  const low = stellarAt(small, 8);
  assert.equal(low.stage, 'Main sequence');
  near(low.temperature, 2610, 0.01);
  assert.equal(stellarAt(small, 20), small.points.at(-1));
  assert.equal(stellarAt(small, -1), small.points[0]);
  assert.equal(stellarTrack(0.12).points.at(-1).stage, 'Main sequence');
  assert.equal(stellarTrack(0.64).points.at(-1).stage, 'Main sequence');
  assert.equal(stellarTrack(0.65).points.at(-1).stage, 'White dwarf');
  assert.equal(stellarTrack(6.5).points.at(-1).stage, 'White dwarf');
  assert.equal(stellarTrack(6.8).points.at(-1).stage, 'Late burning');
  assert.equal(stellarTrack(15).points.at(-1).stage, 'Late burning');
  assert.equal(stellarTrack(50).points.at(-1).stage, 'Wolf–Rayet');
  for (const mass of [NaN, minTrackMass - 0.001, maxTrackMass + 0.001]) {
    assert.throws(() => stellarTrack(mass), RangeError);
  }
  assert.throws(() => stellarTrack(1.25, true), RangeError);
  assert.throws(() => stellarAt(small, NaN), RangeError);
});
