import assert from 'node:assert/strict';
import test from 'node:test';
import { dayOf } from '../src/engine/calendar.ts';
import { checkpointView } from '../src/engine/checkpointView.ts';
import { ageDay } from '../src/engine/liveSun.ts';
import { DAYS_PER_UNIT } from '../src/engine/solar.ts';

const body = (id, pos, bodyClass = 'star') => ({
  id, pos, bodyClass, name: 'Body ' + id, color: '#eda349',
});
const solar = {
  preset: 'solar',
  simTime: dayOf('2028-02-29T12:34:56Z') / DAYS_PER_UNIT,
  selectedBodyId: null,
  bodies: [],
};

test('checkpoint clocks match the calendar and the distinct sandbox playback rates', () => {
  assert.equal(checkpointView(solar).time, '29 Feb 2028 12:34:56 TDB');
  for (const [preset, rate] of [['orrery', 0.045], ['galaxy', 0.18], ['figure8', 0.38]]) {
    const view = checkpointView({ ...solar, preset, simTime: (360000 + 123.5) * rate });
    assert.equal(view.time, '100:02:03 elapsed');
  }
  for (const [catalog, focus] of [
    [{ group: 0, center: true }, 'Solar barycenter'],
    [{ group: 3, center: true }, 'Earth & Moon'],
    [{ group: 5, center: true, name: 'Io' }, 'Jupiter & Io'],
    [{ group: 'main' }, 'Asteroid belt'],
    [{ group: 'kuiper', system: true, name: 'Pluto', satellite: 'Charon', closeUp: true }, 'Charon'],
  ]) assert.equal(checkpointView({ ...solar, catalog }).focus, focus);
});

test('top views fit the XZ plane uniformly and draw the selection last without changing history', () => {
  const state = {
    ...solar,
    selectedBodyId: 2,
    bodies: [body(2, [12, 99, 10], 'moon'), body(5, [16, -400, 12]), body(4, [12, 0, 10])],
  };
  const before = structuredClone(state);
  const { dots, focus } = checkpointView(state);
  assert.equal(focus, 'Body 2');
  assert.deepEqual(dots.map((d) => [d.x, d.y]), [[149, 114.5], [11, 45.5], [11, 45.5]]);
  assert.equal(dots.at(-1).selected, true);
  assert.equal(dots.at(-1).id, 2);
  assert.deepEqual(state, before);
  assert.deepEqual(checkpointView(solar).dots, []);
  const single = checkpointView({ ...state, bodies: state.bodies.slice(-1) });
  assert.deepEqual(single.dots.map((d) => [d.x, d.y]), [[80, 80]]);
  assert.equal(single.focus, undefined);
});

test('only reference checkpoints omit engulfed planets and deep time omits the clock', () => {
  const bodies = [0, 1, 2, 3].map((solarIndex) => ({
    ...body(solarIndex + 1, [solarIndex, 0, 0]), solarIndex,
  }));
  const state = { ...solar, simTime: ageDay(14) / DAYS_PER_UNIT, bodies };
  const view = checkpointView({ ...state, reference: true });
  assert.doesNotMatch(view.time, /:/);
  assert.deepEqual(view.dots.map((d) => d.id), [1, 4]);
  assert.equal(checkpointView(state).dots.length, 4);
});
