import assert from 'node:assert/strict';
import { offlineTest } from './offline.mjs';

async function checkSunPassages(page, button, activate) {
  const date = page.locator('.date-button span');
  const offset = page.locator('.catalog [data-offset="sun"]');
  const passages = page.getByRole('combobox', { name: 'Passage inside the Sun' });
  const header = await page.locator('header').boundingBox();
  await button('Passages').tap();
  assert.deepEqual(await page.locator('header').boundingBox(), header);
  assert.ok(await passages.evaluate((el) => el === document.activeElement));
  assert.equal(await passages.locator('option').count(), 18);
  assert.equal(await passages.inputValue(), '6'); // July 1969 falls inside the 1964–69 passage.
  await passages.selectOption('1');
  await activate('Previous passage');
  assert.ok(await button('Previous passage').isDisabled());
  assert.ok(await button('Previous passage').evaluate((el) => el === document.activeElement));
  await page.keyboard.press('Enter');
  assert.equal(await passages.inputValue(), '0');
  assert.equal(await button('Data start 01 Jan 1850').count(), 1);
  await passages.selectOption('10');
  await activate('Next passage');
  assert.match(await page.locator('.passage-summary').textContent(), /2,165 days.*93,279 km/);
  assert.equal(await date.textContent(), '20 Jul 1969');
  assert.equal(await offset.textContent(), '686,449 km');
  await button('Entry 08 Mar 2027').tap();
  await date.filter({ hasText: '08 Mar 2027' }).waitFor();
  assert.equal(await offset.textContent(), '695,700 km');
  await activate('Closest 25 Jan 2030');
  await date.filter({ hasText: '25 Jan 2030' }).waitFor();
  assert.equal(await page.locator('.date-button time').textContent(), '17:44:31');
  assert.equal(await offset.textContent(), '93,279 km');
  await page.locator('.passage-now').waitFor();
  await page.locator('.crossing').press('Enter');
  await date.filter({ hasText: '09 Feb 2033' }).waitFor();
  assert.equal(await button('Exit 09 Feb 2033').getAttribute('aria-current'), 'date');
  await activate('Exit 09 Feb 2033'); // Already paused here. Don't add a duplicate checkpoint.
  await activate('Rewind one checkpoint');
  await date.filter({ hasText: '25 Jan 2030' }).waitFor();
  await activate('Solar barycenter');
  await offset.filter({ hasText: '93,279 km' }).waitFor();
}

offlineTest(
  'offline lunar distance, apparent size and jumps to a perigee',
  async ({ page, button, activate, count }) => {
    await button('Skip tour').tap();
    await count(10);
    await activate('Reset system');
    await page.getByText('01 Jan 2026', { exact: true }).waitFor();
    await activate('Simulation date');
    assert.match(await button('Simulation date').getAttribute('data-guide'), /Moon phases.*Distance/);
    await page.locator('.moon-link').tap();
    await button('Distance').tap();
    const graph = page.getByRole('slider', { name: 'Moon distance through the month' });
    const passes = page.locator('.moon-passes button');
    const preview = page.locator('.moon-preview');
    assert.equal(await passes.count(), 3);
    await passes.nth(1).tap();
    assert.match(await graph.getAttribute('aria-valuetext'), /13 Jan 2026 · 20:48:00 TDB · 405,438 km · 29.46 arcminutes/);
    const widths = await passes.locator('.moon-surface').evaluateAll((disks) =>
      disks.map((disk) => disk.getBoundingClientRect().width));
    assert.ok(Math.abs(widths[0] / widths[1] - 1.1251) < 0.001);
    await graph.press('ArrowRight');
    assert.match(await preview.textContent(), /21:48:00 TDB/);
    assert.equal(await page.locator('.moon-passes [aria-pressed=true]').count(), 0);
    await graph.press('ArrowLeft');
    assert.equal(await passes.nth(1).getAttribute('aria-pressed'), 'true');
    await graph.press('End');
    assert.match(await preview.textContent(), /31 Jan 2026 · 23:59:59 TDB/);
    await passes.first().press('Enter');
    assert.match(await preview.textContent(), /01 Jan 2026 · 21:46 TDB.*360,348 km/);
    assert.equal(await page.locator('.date-button time').textContent(), '00:00:00');
    await activate('Distance');
    assert.equal(await page.locator('.moon-days [aria-current=date]').textContent(), '1');
    await activate('Go to date');
    await page.locator('.date-button time', { hasText: '21:46:00' }).waitFor();
    await button('Play').waitFor();
    await activate('Rewind one checkpoint');
    await page.locator('.date-button time', { hasText: '00:00:00' }).waitFor();
  },
);

offlineTest(
  'offline solar and lunar calendars',
  async ({ page, button, activate, count }) => {
    await button('Skip tour').tap();
    await count(10);
    await activate('Reset system');
    await page.getByText('01 Jan 2026', { exact: true }).waitFor();
    await activate('Simulation date');
    const moonLink = page.locator('.moon-link');
    await moonLink.filter({ hasText: 'Waxing gibbous · 91.4% lit' }).tap();
    const moonDays = page.locator('.moon-days button');
    const moonPreview = page.locator('.moon-preview');
    assert.equal(await moonDays.count(), 31);
    const phases = page.getByRole('group', { name: 'Estimated phase times in TDB' });
    assert.equal(await phases.getByRole('button').count(), 4);
    await phases.getByRole('button', { name: /Full Moon · 03 Jan 2026/ }).press('Enter');
    assert.equal(await moonPreview.locator('time').textContent(), '03 Jan 2026 · 10:05 TDB');
    assert.equal(await moonPreview.locator('strong').textContent(), 'Full Moon');
    assert.match(await moonPreview.textContent(), /99\.9% lit/);
    assert.equal(await page.locator('.moon-days [aria-current=date]').textContent(), '3');
    assert.equal(await page.locator('.date-button span').textContent(), '01 Jan 2026');
    await moonDays.nth(2).tap();
    await moonPreview.filter({ hasText: 'Near full Moon' }).waitFor();
    assert.match(await moonPreview.textContent(), /00:00 TDB/);
    assert.equal(await phases.locator('[aria-pressed=true]').count(), 0);
    assert.match(await moonPreview.textContent(), /99\.6% lit/);
    await moonDays.nth(2).press('ArrowDown');
    await page.locator('.moon-days button:focus', { hasText: /^10$/ }).waitFor();
    await activate('Next month');
    assert.equal(await moonDays.count(), 28);
    assert.equal(await page.locator('.date-button span').textContent(), '01 Jan 2026');
    await activate('Date entry');
    assert.equal(await page.locator('input[type=date]').inputValue(), '2026-02-10');
    await page.locator('input[type=date]').fill('2026-05-01');
    await moonLink.tap();
    assert.equal(await phases.getByRole('button', { name: /Full Moon/ }).count(), 2);
    await phases.getByRole('button', { name: /Full Moon · 31 May 2026/ }).tap();
    assert.match(await moonPreview.textContent(), /31 May 2026 · 08:47 TDB/);
    await activate('Go to date');
    await page.locator('.date-button span', { hasText: '31 May 2026' }).waitFor();
    assert.ok(await button('Simulation date').evaluate((el) => el === document.activeElement));
    assert.equal(await page.locator('.date-button time').textContent(), '08:47:00');
    await button('Play').waitFor();
    await activate('Rewind one checkpoint');
    await page.locator('.date-button span', { hasText: '01 Jan 2026' }).waitFor();
    await activate('Simulation date');
    await page.locator('input[type=date]').fill('2026-01-19');
    await moonLink.tap();
    await activate('Go to date');
    await page.locator('.date-button span', { hasText: '19 Jan 2026' }).waitFor();
    assert.match(await button('Simulation date').getAttribute('title'), /Near new Moon · 0\.1% lit/);
    await activate('Simulation date');
    await page.locator('input[type=date]').fill('1969-07-20');
    await activate('Go to date');
    await page.getByText('20 Jul 1969', { exact: true }).waitFor();
    await button('Play').waitFor();
    await activate('Moons & belts');
    await page.locator('.catalog .choice').filter({ hasText: 'Solar barycenter' }).press('Enter');
    await page.getByRole('heading', { name: 'Solar barycenter', exact: true }).waitFor();
    await page.locator('.center-markers .pair-center').waitFor();
    await page.locator('.center-markers .sun-center').waitFor();
    // Horizons geometric Sun (10) relative to 500@0 at 1969-07-20 00:00 TDB.
    assert.equal(await page.locator('.catalog [data-offset="sun"]').textContent(), '686,449 km');
    await checkSunPassages(page, button, activate);
    await page.locator('.catalog-back').press('Enter');
    await page.locator('.catalog .choice').filter({ hasText: 'Jupiter' }).press('Enter');
    await activate('Shared center of mass');
    await page.getByRole('heading', { name: 'Jupiter system', exact: true }).waitFor();
    await page.getByText('9 of 115', { exact: true }).waitFor();
    // Still paused at the previous Sun passage, 25 Jan 2030 at 17:44:31 TDB.
    const offset = page.locator('.catalog [data-offset="planet"]');
    const beforeBalance = await offset.textContent();
    assert.match(beforeBalance, /^86\.32\d km$/);
    await button('Moon balance').tap();
    const balance = page.locator('.moon-balance');
    assert.equal(await balance.locator('[data-moon]').count(), 9);
    assert.deepEqual(await balance.locator('dd').allTextContents(), [beforeBalance, '226.81 km']);
    const io = button('Io · View pair with Jupiter');
    assert.match(await io.locator('.catalog-stat').textContent(), /^−8\.41\d+ km$/);
    assert.equal(await io.getAttribute('data-negative'), 'true');
    await io.press('Enter');
    await page.getByRole('heading', { name: 'Jupiter & Io', exact: true }).waitFor();
    await activate('Whole system');
    await balance.locator('[data-moon="Io"]:focus').waitFor();
    assert.equal(await offset.textContent(), beforeBalance);
    await activate('Moon balance');
    await page.locator('.catalog .choice').filter({ hasText: 'Jupiter & Europa' }).press('Enter');
    await page.getByRole('heading', { name: 'Jupiter & Europa', exact: true }).waitFor();
    await activate('Whole system');
    await activate('Jupiter moons');
    await page.getByRole('searchbox').fill('euro');
    await page.locator('.catalog .choice').filter({ hasText: 'Europa' }).press('Enter');
    await activate('Focus camera');
    await button('Show orbit').waitFor();
    await activate('Close panel');
    await activate('Full system');
    await activate('Playback speed');
    await activate('Real time');
    await page.waitForFunction(() => {
      const value = document.querySelector('.date-button time')?.textContent;
      return value && value !== '00:00:00';
    });
    await activate('Pause');
    await activate('Simulation date');
    await page.locator('input[type=date]').fill('2149-12-31');
    await activate('Go to date');
    await activate('Playback speed');
    await activate('10 yr/s');
    await page.getByText('JPL + gravity', { exact: true }).waitFor();
    await activate('Pause');
    assert.ok(Number((await page.locator('.date-button span').textContent()).split(' ').at(-1)) >= 2150);
    await activate('Simulation date');
    await activate('Enter year');
    await page.locator('input[name=year]').fill('1000000');
    await activate('Go to date');
    await page.getByText('Kepler estimate', { exact: true }).waitFor();
    assert.equal(await page.locator('.date-button span').textContent(), '01 Jan 1000000');
    // Exercise both the regular date jump and the watch speed in the real
    // solar scene. The two planet losses persist through the contraction.
    await activate('Simulation date');
    await page.locator('input[name=year]').fill('8000000000');
    await activate('Go to date');
    const solarStage = page.locator('.sun-readout strong');
    await solarStage.filter({ hasText: 'White dwarf' }).waitFor();
    await page.getByText('Mercury and Venus engulfed', { exact: true }).waitFor();
    await activate('Playback speed');
    await activate('Watch Sun evolve');
    await activate('Peak solar radius');
    await solarStage.filter({ hasText: 'Thermal pulses' }).waitFor();
    await button('Play').waitFor();
    await page.getByText('1.254 AU', { exact: true }).waitFor();
    const gap = page.locator('.earth-gap');
    const timeline = page.getByRole('slider', { name: 'Solar evolution timeline' });
    await gap.getByText('5.14 million km').waitFor();
    await page.setViewportSize({ width: 480, height: 320 });
    await gap.getByRole('button', { name: /Min gap/ }).tap();
    await gap.getByText('3.14 million km').waitFor();
    await page.getByText('234,000 yr before peak').waitFor();
    assert.match(await timeline.getAttribute('aria-valuetext'), /radius 1.077 AU, Earth perihelion 1.098 AU/);
    await page.setViewportSize({ width: 390, height: 844 });
    await timeline.press('Home');
    await solarStage.filter({ hasText: 'Main sequence' }).waitFor();
    await activate('Rewind one checkpoint');
    await gap.getByText('3.14 million km').waitFor();
    await activate('Rewind one checkpoint');
    await gap.getByText('5.14 million km').waitFor();
    await activate('Red giant');
    await solarStage.filter({ hasText: 'Red giant' }).waitFor();
    assert.equal(
      await page
        .locator('.sun-note')
        .getByText(/engulfed/)
        .count(),
      0,
    );
    await activate('Rewind one checkpoint');
    await page.getByText('Mercury and Venus engulfed', { exact: true }).waitFor();
    await activate('Now');
    await count(10);
    await activate('Pause');
    await button('Play').waitFor();
  },
);
