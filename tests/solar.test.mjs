import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { describeOrbit, gravity, integrateSolar, SOLAR_STEP, touching } from '../src/engine/physics.ts';
import { pace, populate } from '../src/engine/presets.ts';
import {
  BASE_G,
  DAYS_PER_UNIT,
  KM_PER_UNIT,
  UNITS_PER_AU,
  solarDate,
  solarRadius,
} from '../src/engine/solar.ts';
import { solarFrame, solarSpin } from '../src/engine/solarRotation.ts';

// Independent JPL Horizons query for 2027-01-01 00:00 TDB, 365 days later.
// Same target IDs as solarData.ts but CENTER='500@10' (Sun), TLIST='2461406.5'.
// Geometric J2000 ecliptic coordinates in AU.
const reference = {
  Mercury: [0.06864169760500659, -0.4513173755755742, -0.0431791200681535],
  Venus: [-0.5613590637336355, 0.4468537489122199, 0.03853130012758718],
  Earth: [-0.1698296285976292, 0.9685670008781251, -5.717119717126204e-5],
  Mars: [-1.02437695826165, 1.28821868449014, 0.05211339359019931],
  Jupiter: [-3.991350126604693, 3.540350312725012, 0.07459471817826221],
  Saturn: [9.120719959429772, 2.266634782946377, -0.4025362771525189],
  Uranus: [8.604630194873007, 17.41469181323617, -0.04689073583760936],
  Neptune: [29.82043182655337, 1.670023624202873, -0.721599956137728],
  Moon: [-0.1722084492138716, 0.9674967113130337, -0.0002676556146203523],
};

function system() {
  const bodies = [];
  populate('solar', BASE_G, (bodyClass, pos, vel, options) => {
    const body = { ...options, pos, vel, acc: new Vector3(), bodyClass };
    bodies.push(body);
    return body;
  });
  return bodies;
}

test('solar preset uses physical dimensions, prograde orbits and a single AU scale', () => {
  const bodies = system();
  const [sun, mercury, , earth, , , , , neptune, moon] = bodies;
  assert.deepEqual(
    bodies.map((b) => b.name),
    ['Sun', ...Object.keys(reference)],
  );
  const distances = [0.46255, 0.72737, 0.98333, 1.42869, 5.21189, 9.51854, 19.49014, 29.8848];
  for (const [index, au] of distances.entries()) {
    const b = bodies[index + 1];
    const r = b.pos.clone().sub(sun.pos);
    assert.ok(Math.abs(r.length() / UNITS_PER_AU - au) < 0.00001, b.name);
    assert.ok(r.cross(b.vel.clone().sub(sun.vel)).y > 0);
  }
  assert.ok(Math.abs(earth.radius * KM_PER_UNIT - 6371.0084) < 0.001);
  assert.ok(Math.abs(moon.pos.distanceTo(earth.pos) * KM_PER_UNIT - 361026) < 1);
  assert.ok(Math.abs(neptune.mass / earth.mass - 17.15) < 0.01);
  assert.ok(Math.abs(sun.mass / earth.mass - 332946) < 1);
  const orbit = describeOrbit(mercury.pos, mercury.vel, mercury.mass, sun, BASE_G);
  assert.ok(Math.abs(orbit.eccentricity - 0.20564) < 0.00001);
  assert.ok(Math.abs(orbit.period * DAYS_PER_UNIT - 87.969) < 0.001);
  assert.ok(Math.abs(orbit.inclination - 7.0034) < 0.001);
  assert.equal(solarDate(0), '01 Jan 2026');
  assert.equal(solarDate(2 * pace('solar')), '09 Jan 2026');
});

test('solar system matches JPL heliocentric positions one year later', () => {
  const bodies = system();
  const refresh = () => gravity(bodies, BASE_G);
  refresh();
  const duration = 365 / DAYS_PER_UNIT;
  const steps = Math.ceil(duration / SOLAR_STEP);
  for (let i = 0; i < steps; i++) integrateSolar(bodies, duration / steps, refresh, BASE_G);
  const [sun, ...targets] = bodies;
  for (const b of targets) {
    const [x, y, z] = reference[b.name];
    const expected = new Vector3(x, z, -y).multiplyScalar(UNITS_PER_AU);
    const errorKm = b.pos.clone().sub(sun.pos).distanceTo(expected) * KM_PER_UNIT;
    assert.ok(errorKm < (b.name === 'Moon' ? 5 : 1), b.name + ' drifted ' + errorKm + ' km');
  }
});

test('solar disks, rotation and physical contact are independent', () => {
  const bodies = system();
  const earth = bodies[3],
    moon = bodies[9];
  assert.ok(solarRadius(3, earth.radius, 100) > earth.pos.distanceTo(moon.pos));
  assert.equal(touching(earth, moon), false);
  moon.pos.copy(earth.pos);
  moon.pos.x += (earth.radius + moon.radius) * 0.99;
  assert.equal(touching(earth, moon), true);
  assert.ok(Math.abs((Math.acos(solarFrame(3).axis.y) * 180) / Math.PI - 23.44) < 0.01);
  assert.ok(solarSpin(2) < 0 && solarSpin(7) < 0);
  assert.ok(Math.abs((2 * Math.PI) / solarSpin(9) - 27.32166) < 0.0001);
});

test('solar corrections switch off with gravity', () => {
  const bodies = system();
  const before = bodies.map((b) => b.vel.clone());
  const refresh = () => gravity(bodies, 0);
  refresh();
  integrateSolar(bodies, SOLAR_STEP, refresh, 0);
  bodies.forEach((b, i) => assert.deepEqual(b.vel, before[i]));
});
