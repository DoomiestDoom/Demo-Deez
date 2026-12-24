import assert from 'node:assert/strict';
import { offlineTest } from './offline.mjs';

async function checkTimeEntry(page, button, activate) {
  const time = page.getByRole('slider', { name: 'Time of day' });
  const date = page.locator('.date-button span');
  await activate('Simulation date');
  assert.match(await button('Simulation date').getAttribute('data-guide'), /hour, minute and second in TDB/);
  await page.locator('input[type=date]').fill('2000-02-29');
  assert.equal(await time.getAttribute('aria-valuetext'), '00:00:00 TDB');
  const moon = page.locator('.moon-link');
  assert.match(await moon.textContent(), /33\.1% lit/);
  await time.press('End');
  assert.equal(await time.getAttribute('aria-valuetext'), '23:59:59 TDB');
  assert.match(await moon.textContent(), /24\.6% lit/);
  for (const [name, value] of [['Hour', '12'], ['Minute', '34'], ['Second', '55']]) {
    await page.getByRole('combobox', { name, exact: true }).selectOption(value);
  }
  await time.press('ArrowRight');
  assert.equal(await time.getAttribute('aria-valuetext'), '12:34:56 TDB');
  assert.match(await moon.textContent(), /28\.5% lit/);
  await moon.tap();
  assert.equal(await page.locator('.moon-preview time').textContent(), '29 Feb 2000 · 12:34:56 TDB');
  assert.equal(await page.locator('.moon-days [aria-current=date]').textContent(), '29');
  await activate('Date entry');
  assert.equal(await time.getAttribute('aria-valuetext'), '12:34:56 TDB');
  assert.equal(await date.textContent(), '01 Jan 2026');
  await activate('Go to date');
  await date.filter({ hasText: '29 Feb 2000' }).waitFor();
  assert.equal(await button('Simulation date').getAttribute('aria-description'), '29 Feb 2000 · 12:34:56 TDB');
  assert.ok(await button('Simulation date').evaluate((el) => el.matches(':focus')));
  assert.equal(await page.locator('.date-button time').textContent(), '12:34:56');
  assert.match(await button('Simulation date').getAttribute('title'), /28\.5% lit/);
  await page.setViewportSize({ width: 844, height: 390 });
  assert.ok(await page.locator('.date-button time').isVisible());
  await page.setViewportSize({ width: 390, height: 844 });
  await button('Play').waitFor();
  await activate('Rewind one checkpoint');
  await date.filter({ hasText: '01 Jan 2026' }).waitFor();
}

async function checkApproaches(page, button, activate) {
  const panel = page.getByRole('region', { name: 'Closest approaches' });
  const year = panel.getByRole('combobox', { name: 'Approach year' });
  const chart = panel.getByRole('slider', { name: 'Days from closest approach' });
  const date = page.locator('.date-button span');
  await activate('Simulation date');
  await page.locator('input[type=date]').fill('2026-10-20');
  await page.getByRole('combobox', { name: 'Second', exact: true }).selectOption('17');
  await button('Closest approaches').tap();
  await panel.getByText('40.81 million km', { exact: true }).waitFor();
  assert.equal(await panel.locator('.approach-list button').count(), 8);
  const phases = panel.getByRole('group', { name: 'Planet phases from Earth' });
  const preview = panel.locator('.approach-readout .phase-disk svg');
  const width = async () => (await preview.boundingBox()).width;
  const largest = await width();
  assert.ok(largest > 0);
  assert.equal(await phases.getByRole('button').count(), 5);
  // Probe the rendered shadows on both sides of the pass. The thin
  // sunlit limb moves from right to left, leaving the center dark.
  const shadows = await phases.locator('svg path').evaluateAll((paths) =>
    [paths[0], paths[4]].map((path) => {
      const inverse = path.transform.baseVal.getItem(0).matrix.inverse();
      return [-0.85, 0, 0.85].map((x) => path.isPointInFill(new DOMPoint(x, 0).matrixTransform(inverse)));
    })
  );
  assert.deepEqual(shadows, [[true, true, false], [false, true, true]]);
  assert.match(await panel.getByRole('status').textContent(), /0\.6% lit · 61\.2″ wide/);
  await phases.getByRole('button', { name: /25 Sep 2026 · 20\.3% lit · 43\.6 arcseconds/ }).tap();
  assert.equal(await chart.inputValue(), '-30');
  assert.ok(Math.abs(await width() / largest - 43.6 / 61.2) < 0.01);
  assert.match(await panel.getByRole('status').textContent(), /25 Sep 2026 · 01:43 TDB/);
  assert.equal(await date.textContent(), '01 Jan 2026');
  await phases.getByRole('button', { name: /25 Oct 2026/ }).press('Enter');
  assert.equal(await chart.inputValue(), '0');
  await chart.press('ArrowRight');
  assert.match(await chart.getAttribute('aria-valuetext'), /26 Oct 2026/);
  assert.equal(await phases.locator('[aria-pressed=true]').count(), 0);
  await button('Closest').tap();
  assert.equal(await chart.inputValue(), '0');
  assert.equal(await phases.locator('[aria-pressed=true]').textContent(), '25 Oct');
  await year.selectOption('2149');
  await panel.locator('.approach-list button').filter({ hasText: 'Saturn' }).tap();
  await phases.getByRole('button', { name: /31 Dec 2149/ }).tap();
  assert.equal(await chart.inputValue(), '16');
  assert.equal(await chart.getAttribute('max'), '16');
  await year.selectOption('2003');
  await panel.locator('.approach-list button').filter({ hasText: 'Mars' }).tap();
  assert.match(await panel.getByRole('status').textContent(), /27 Aug 2003 · 09:52 TDB/);
  assert.match(await chart.getAttribute('aria-valuetext'), /99\.8% lit · 25\.1 arcseconds wide/);
  await button('Date entry').tap();
  await page.locator('.approach-link:focus').waitFor();
  assert.equal(await page.locator('input[type=date]').inputValue(), '2026-10-20');
  assert.equal(await page.getByRole('slider', { name: 'Time of day' }).inputValue(), '17');
  assert.equal(await date.textContent(), '01 Jan 2026');
  await activate('Closest approaches');
  await activate('Go to date');
  await date.filter({ hasText: '25 Oct 2026' }).waitFor();
  assert.ok(await button('Simulation date').evaluate((el) => el === document.activeElement));
  assert.equal(await page.locator('.date-button time').textContent(), '01:43:00');
  await button('Play').waitFor();
  await button('Inspect Venus').waitFor();
  await button('Inspect Earth').waitFor();
  await activate('Rewind one checkpoint');
  await date.filter({ hasText: '01 Jan 2026' }).waitFor();
}

async function checkGravityWell(page, button) {
  await button('Play').waitFor();
  const preview = page.getByRole('group', { name: 'Gravity well' });
  const undo = button('Rewind one checkpoint');
  const clock = page.locator('.date-button time');
  const before = await clock.textContent();
  await page.keyboard.press('4');
  await page.mouse.move(265, 422);
  await page.mouse.down();
  await preview.getByText('Attract · Preview').waitFor();
  await page.locator('.well-target').waitFor();
  const reading = await preview.locator('b').textContent();
  assert.match(reading, /m\/s²$/);
  await page.keyboard.down('Shift');
  await preview.getByText('Repel · Preview').waitFor();
  await page.locator('.well-guide.repel').waitFor();
  assert.equal(await preview.locator('b').textContent(), reading);
  await page.keyboard.up('Shift');
  await preview.getByText('Attract · Preview').waitFor();
  await page.mouse.up();
  await preview.waitFor({ state: 'hidden' });
  await page.keyboard.press('Escape');
  await button('Milky Way').waitFor();
  assert.ok(await undo.isDisabled());

  // Starting the clock mid-hold applies the well once and is reversible.
  await page.keyboard.press('4');
  await page.mouse.down();
  await preview.waitFor();
  await page.keyboard.press('Space');
  await preview.getByText('Attract · Active').waitFor();
  await page.keyboard.press('Space');
  await preview.getByText('Attract · Preview').waitFor();
  await page.mouse.up();
  await preview.waitFor({ state: 'hidden' });
  await page.keyboard.press('Escape');
  await page.locator('[data-tool=focus]').waitFor();
  assert.equal(await button('Milky Way').count(), 0);
  assert.ok(await undo.isEnabled());
  await page.keyboard.press('z');
  await page.keyboard.press('Escape');
  await button('Milky Way').waitFor();
  assert.equal(await clock.textContent(), before);
  assert.ok(await undo.isDisabled());
}

async function checkRewindHistory(page, button, activate, count) {
  await activate('Save and load');
  assert.ok(await button('Rewind history').isDisabled());
  await activate('Close panel');
  await activate('Reset system');
  await page.getByText('01 Jan 2026', { exact: true }).waitFor();
  await page.keyboard.press('e');
  await count(20);
  await page.keyboard.press('q');
  await count(21);
  await activate('Save and load');
  await activate('Rewind history');
  const history = page.getByRole('dialog', { name: 'Rewind history' });
  const slider = history.getByRole('slider', { name: 'Checkpoint' });
  const jump = history.getByRole('combobox', { name: 'Jump to action' });
  await slider.waitFor();
  assert.equal(await slider.inputValue(), '2');
  assert.equal(await history.locator('svg g').count(), 20);
  await slider.press('ArrowLeft');
  await activate('Older checkpoint');
  assert.ok(await slider.evaluate((el) => el === document.activeElement));
  await page.keyboard.press('r');
  await history.getByText('29 Feb 2028 00:00:39 TDB').waitFor();
  await slider.press('Escape');
  await history.waitFor({ state: 'hidden' });
  await count(21);
  await page.locator('.rewind-open:focus').press('Enter');
  await jump.selectOption({ label: '2 steps back · Before comet shower' });
  assert.equal(await slider.inputValue(), '1');
  await history.getByText('Before comet shower', { exact: true }).waitFor();
  await button('Rewind and pause').tap();
  await count(10);
  await button('Play').waitFor();
  assert.equal(await page.locator('.date-button span').textContent(), '01 Jan 2026');
  await activate('Rewind one checkpoint');
  await page.getByText('29 Feb 2028', { exact: true }).waitFor();
  assert.ok(await button('Rewind one checkpoint').isDisabled());
}

offlineTest(
  'offline gravity well, rewind and planet approaches',
  async ({ page, button, activate, count }) => {
    await button('Skip tour').tap();
    await checkGravityWell(page, button);
    await checkRewindHistory(page, button, activate, count);
    await activate('Reset system');
    await page.getByText('01 Jan 2026', { exact: true }).waitFor();
    await checkTimeEntry(page, button, activate);
    await checkApproaches(page, button, activate);
  },
);
