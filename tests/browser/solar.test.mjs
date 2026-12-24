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
  'offline solar barycenter, Jupiter moons and solar evolution',
  async ({ page, button, activate, count }) => {
    await button('Skip tour').tap();
    await count(10);
    await activate('Reset system');
    await page.getByText('01 Jan 2026', { exact: true }).waitFor();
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
