// Run against the same standalone artifact a player can open offline.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import { chromium } from 'playwright-core';

const candidates = ['google-chrome', 'chromium', 'chromium-browser'];
const chrome =
  process.env.CHROME_BIN ??
  process.env.PATH.split(delimiter)
    .flatMap((dir) => candidates.map((name) => join(dir, name)))
    .find(existsSync);

test('the installed app requests fullscreen within its GitHub Pages scope', () => {
  const dist = new URL('../dist/', import.meta.url);
  const html = readFileSync(new URL('index.html', dist), 'utf8');
  assert.match(html, /rel="manifest" href="\.\/manifest\.webmanifest"/);
  const manifest = JSON.parse(readFileSync(new URL('manifest.webmanifest', dist), 'utf8'));
  assert.equal(manifest.display, 'fullscreen');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.start_url, './');
});

test(
  'offline touch controls, solar calendar, moon catalog, orbit challenge and persistence',
  { timeout: 480000 },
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
      // Keep the same CSS viewport and hit targets on software-rendered CI runners.
      deviceScaleFactor: 0.5,
      reducedMotion: 'reduce',
      viewport: { width: 390, height: 844 },
    });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.setDefaultTimeout(60000);
    const button = (name) => page.getByRole('button', { name, exact: true });
    const wake = page.locator('.wake-controls');
    const tap = (name) => button(name).tap();
    const count = (n) => page.getByText(n === 1 ? '1 body' : n + ' bodies', { exact: true }).waitFor();
    // A WebGL frame on a software renderer can take longer than the idle
    // delay. Simulate pointer activity while navigating, including during
    // visibility checks. Stop it for the two real idle and wake cycles below.
    await page.addInitScript(() => {
      setInterval(() => {
        if (!window.testingIdle) {
          window.dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse', pointerId: -1 }));
        }
      }, 1000);
    });
    // Present-day TDB falls on the next day for this UTC instant.
    await page.clock.setFixedTime(new Date('2028-02-28T23:59:30Z'));
    await page.goto(new URL('../dist/Orbita.html', import.meta.url).href);
    await count(10);
    await button('Play').waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.evaluate(() => document.querySelector('canvas').getContext('webgl2') !== null));
    assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').length), 0);
    assert.equal(await page.locator('.date-button span').textContent(), '29 Feb 2028');
    assert.equal(await page.locator('.date-button time').textContent(), '00:00:39');
    assert.equal(await button('Playback speed').textContent(), 'Real time');
    assert.ok(await button('Rewind one checkpoint').isDisabled());
    await tap('Fullscreen');
    await button('Exit fullscreen').waitFor();
    assert.ok(await page.evaluate(() => document.fullscreenElement === document.documentElement));
    await tap('Exit fullscreen');
    await button('Fullscreen').waitFor();
    assert.ok(await page.evaluate(() => !document.fullscreenElement));
    await tap('Reset system');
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
    await tap('View options');
    await tap('Pluto');
    await button('Show orbit').waitFor();
    await page.getByRole('heading', { name: 'Pluto', exact: true }).waitFor();
    await tap('Show orbit');
    await tap('Kuiper belt & TNOs');
    await page.getByRole('searchbox').fill('sedna');
    await page.locator('.catalog .choice').filter({ hasText: 'Sedna' }).tap();
    await button('Focus camera').waitFor();
    await tap('Close panel');
    await tap('Full system');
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
    await page.waitForFunction(() => {
      const value = document.querySelector('.date-button time')?.textContent;
      return value && value !== '00:00:00';
    });
    await tap('Pause');
    await tap('Playback speed');
    await tap('10 yr/s');
    // The full range takes 18 seconds at this speed. A busy renderer can
    // reach the automatic stop before the next tap. Check that stop directly.
    await page.locator('.date-button span', { hasText: '31 Dec 2149' }).waitFor({
      state: 'attached',
      timeout: 120000,
    });
    await page.locator('button[aria-label="Play"]').waitFor({ state: 'attached' });
    await tap('Solar System');
    await page.locator('.scenes .choice').filter({ hasText: 'Orbit Challenge' }).tap();
    await count(1);
    // Chrome can synthesize a click over a button revealed by the wake tap.
    const play = await button('Play').boundingBox();
    await page.evaluate(() => {
      window.testingIdle = true;
    });
    await wake.waitFor();
    await page.touchscreen.tap(play.x + play.width / 2, play.y + play.height / 2);
    await button('Play').waitFor();
    // A wake tap must never activate the selected sandbox tool.
    await wake.waitFor();
    assert.ok(await page.locator('.hud').isHidden());
    await page.touchscreen.tap(265, 422);
    await count(1);
    assert.equal(await wake.count(), 0);
    await page.touchscreen.tap(265, 422);
    await count(2);
    await page.evaluate(() => {
      window.testingIdle = false;
    });
    await tap('Rewind one checkpoint');
    await count(1);
    await page.touchscreen.tap(265, 422);
    await count(2);
    await tap('Playback speed');
    await page.locator('.speeds .choice').last().tap();
    await page.locator('.mission strong', { hasText: 'Orbit complete' }).waitFor({ state: 'attached' });
    await tap('Pause');
    await tap('Save and load');
    await tap('Save snapshot');
    await page.locator('.saved .choice').waitFor();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.clock.setFixedTime(new Date('2030-06-15T10:20:30Z'));
    await page.reload();
    await count(10);
    await button('Pause').waitFor();
    assert.equal(await page.locator('.date-button span').textContent(), '15 Jun 2030');
    assert.equal(await button('Playback speed').textContent(), 'Real time');
    const launchClock = await page.locator('.date-button time').textContent();
    await page.waitForFunction(
      (t) => document.querySelector('.date-button time').textContent !== t,
      launchClock,
    );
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
