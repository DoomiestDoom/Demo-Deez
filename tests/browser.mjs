// Run against the same standalone artifact a player can open offline.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import { chromium } from 'playwright-core';

const candidates = ['google-chrome', 'chromium', 'chromium-browser'];
const chrome =
  process.env.CHROME_BIN ??
  process.env.PATH.split(delimiter)
    .flatMap((dir) => candidates.map((name) => join(dir, name)))
    .find(existsSync);

test(
  'offline touch controls, solar calendar, moon catalog, orbit challenge and persistence',
  { timeout: 150000 },
  async (t) => {
    const browser = await chromium.launch({
      ...(chrome ? { executablePath: chrome } : { channel: 'chrome' }),
      args: ['--enable-unsafe-swiftshader'],
    });
    t.after(() => browser.close());
    const page = await browser.newPage({
      offline: true,
      hasTouch: true,
      isMobile: true,
      reducedMotion: 'reduce',
      viewport: { width: 390, height: 844 },
    });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.setDefaultTimeout(10000);
    const button = (name) => page.getByRole('button', { name, exact: true });
    const tap = (name) => button(name).tap();
    const count = (n) => page.getByText(n === 1 ? '1 body' : n + ' bodies', { exact: true }).waitFor();
    await page.goto(new URL('../dist/Orbita.html', import.meta.url).href);
    await count(10);
    await button('Play').waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.evaluate(() => document.querySelector('canvas').getContext('webgl2') !== null));
    assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').length), 0);
    await page.getByText('01 Jan 2026', { exact: true }).waitFor();
    await tap('Inspect Saturn');
    await button('Focus camera').waitFor();
    await tap('Close panel');
    await tap('Inner planets');
    await tap('Inspect Earth');
    await page.getByText('6,371 km', { exact: true }).waitFor();
    await page.getByText('0.98333 AU', { exact: true }).waitFor();
    await tap('Close panel');
    await tap('True sizes');
    await tap('View options');
    await tap('Earth & Moon');
    await tap('Inspect Moon');
    await page.getByText('361,026 km', { exact: true }).waitFor();
    await tap('Focus camera');
    await tap('Close panel');
    await tap('Full system');
    await button('Inspect Saturn').waitFor();
    await tap('Simulation date');
    await page.locator('input[type=date]').fill('1969-07-20');
    await tap('Go to date');
    await page.getByText('20 Jul 1969', { exact: true }).waitFor();
    await button('Play').waitFor();
    await tap('Moons & belts');
    await page.locator('.catalog .choice').filter({ hasText: 'Jupiter' }).tap();
    await page.getByRole('searchbox').fill('euro');
    await page.locator('.catalog .choice').filter({ hasText: 'Europa' }).tap();
    await tap('Focus camera');
    await button('Show orbit').waitFor();
    await tap('Close panel');
    await tap('Full system');
    await tap('Playback speed');
    await tap('Real time');
    await page.waitForFunction(() =>
      document.querySelector('.date-button time')?.textContent?.match(/^00:00:0[1-9]$/),
    );
    await tap('Pause');
    await tap('Playback speed');
    await tap('10 yr/s');
    await page.waitForFunction(
      () => !document.querySelector('.date-button span')?.textContent?.includes('1969'),
    );
    await tap('Pause');
    await tap('Solar System');
    await page.locator('.scenes .choice').filter({ hasText: 'Orbit Challenge' }).tap();
    await count(1);
    await page.touchscreen.tap(265, 422);
    await count(2);
    await tap('Rewind one checkpoint');
    await count(1);
    await page.touchscreen.tap(265, 422);
    await count(2);
    await tap('Playback speed');
    await page.locator('.speeds .choice').last().tap();
    await page.getByText('Orbit complete', { exact: true }).first().waitFor();
    await tap('Pause');
    await tap('Save and load');
    await tap('Save snapshot');
    await page.locator('.saved .choice').waitFor();
    await page.reload();
    await count(10);
    await tap('Save and load');
    await page.locator('.saved .choice').tap();
    await count(2);
    await button('Try again').waitFor();
    await tap('Share');
    await page.waitForFunction(() => document.querySelector('[aria-label="Simulation link"]')?.value);
    const code = await page.getByLabel('Simulation link').inputValue();
    assert.ok(code.startsWith('#orbita='));
    await tap('Close panel');
    await tap('Reset system');
    await count(1);
    await tap('Save and load');
    await page.locator('summary').tap();
    await page.getByLabel('Snapshot code').fill(code);
    await tap('Open snapshot');
    await count(2);
    await button('Play').waitFor();
    assert.deepEqual(errors, []);
  },
);
