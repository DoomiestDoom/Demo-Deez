// Run against the same standalone artifact a player can open offline.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { delimiter, join } from 'node:path';
import { chromium } from 'playwright-core';
import { postcardPath, readPostcard } from '../src/engine/postcardShare.ts';
import { discoveries, getTourCatalog } from '../src/engine/tourCatalog.ts';
import { galleryPageSize } from '../src/engine/discoveryGallery.ts';

const candidates = ['google-chrome', 'chromium', 'chromium-browser'];
const chrome =
  process.env.CHROME_BIN ??
  process.env.PATH.split(delimiter)
    .flatMap((dir) => candidates.map((name) => join(dir, name)))
    .find(existsSync);

test('Orbitona keeps the install scope, fullscreen setting, icons and old download link', () => {
  const dist = new URL('../dist/', import.meta.url);
  const html = readFileSync(new URL('index.html', dist), 'utf8');
  assert.match(html, /<title>Orbitona · Interactive Gravity Simulator<\/title>/);
  // Preview crawlers read the initial HTML without running the simulator.
  assert.match(html, /property="og:url" content="https:\/\/orbitona\.com\/"/);
  assert.match(html, /name="twitter:card" content="summary_large_image"/);
  for (const tag of ['og:image', 'twitter:image']) {
    assert.ok(html.includes(tag + '" content="https://orbitona.com/orbitona-saturn.jpg"'));
  }
  assert.match(html, /property="og:image:width" content="1200"/);
  assert.match(html, /property="og:image:height" content="630"/);
  assert.ok(existsSync(new URL('orbitona-saturn.jpg', dist)));
  assert.match(html, /name="apple-mobile-web-app-title" content="Orbitona"/);
  assert.match(html, /href="\.\/orbitona\.svg"/);
  assert.ok(existsSync(new URL('orbitona.svg', dist)));
  assert.match(readFileSync(new URL('Orbita.html', dist), 'utf8'), /Orbitona\.html.*location\.hash/);
  assert.match(html, /rel="manifest" href="\.\/manifest\.webmanifest"/);
  const manifest = JSON.parse(readFileSync(new URL('manifest.webmanifest', dist), 'utf8'));
  assert.equal(manifest.short_name, 'Orbitona');
  assert.equal(manifest.name, 'Orbitona · Solar System Simulator');
  for (const { src } of manifest.icons) {
    assert.match(src, /^\.\/icons\/orbitona-/);
    assert.ok(existsSync(new URL(src, dist)));
  }
  assert.equal(manifest.display, 'fullscreen');
  assert.equal(manifest.scope, './');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.background_color, '#000000');
  assert.equal(manifest.theme_color, manifest.background_color);
  assert.ok(html.includes(`name="theme-color" content="${manifest.theme_color}"`));
});

test('postcard previews expose the selected destination and its own image without JavaScript', () => {
  const dist = new URL('../dist/', import.meta.url);
  const worker = readFileSync(new URL('sw.js', dist), 'utf8');
  const images = new Set();
  for (const stop of getTourCatalog().filter((d) => d.featured)) {
    const path = postcardPath(stop.id);
    const entry = path.slice(1) + 'index.html';
    const html = readFileSync(new URL(entry, dist), 'utf8');
    assert.ok(html.includes('<base href="../../"'));
    assert.ok(html.includes('property="og:url" content="https://orbitona.com' + path + '"'));
    assert.ok(html.includes('property="og:title" content="Postcard from ' + stop.title + ' · Orbitona"'));
    assert.ok(html.includes('property="og:description" content="' + stop.fact + '"'));
    const image = html.match(/property="og:image" content="https:\/\/orbitona\.com\/(postcards\/[\w-]+\.jpg)"/)?.[1];
    assert.ok(image && html.includes('name="twitter:image" content="https://orbitona.com/' + image + '"'));
    assert.ok(!images.has(image));
    images.add(image);
    assert.ok(existsSync(new URL(image, dist)), image);
    assert.ok(worker.includes(entry) && !worker.includes(image));
    assert.equal(readPostcard('', path).id, stop.id);
  }
  assert.equal(images.size, 22);
});

test(
  'HDR output preserves black, exceeds standard white and falls back on device loss',
  {
    skip: process.env.ORBITONA_TEST_HDR !== '1' && 'Requires accelerated WebGL and WebGPU',
  },
  async (t) => {
    const browser = await chromium.launch({
      ...(chrome ? { executablePath: chrome } : { channel: 'chrome' }),
      args: [
        '--enable-unsafe-swiftshader',
        '--enable-unsafe-webgpu',
        '--use-gl=angle',
        '--use-angle=gl',
        '--enable-gpu',
      ],
    });
    t.after(() => browser.close());
    const page = await browser.newPage({ offline: true, viewport: { width: 640, height: 384 } });
    await page.addInitScript(() => {
      // Simulate the display and permit the test adapter. The transfer, shader
      // and readback still run through the browser's real WebGPU implementation.
      const match = window.matchMedia.bind(window);
      window.matchMedia = (q) => match(q === '(dynamic-range: high)' ? 'all' : q);
      if (!window.GPUAdapterInfo || !window.GPUCanvasContext) return;
      Object.defineProperty(GPUAdapterInfo.prototype, 'isFallbackAdapter', { get: () => false });
      const configure = GPUCanvasContext.prototype.configure;
      GPUCanvasContext.prototype.configure = function (config) {
        configure.call(this, {
          ...config,
          usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
        });
      };
    });
    await page.goto(new URL('../dist/Orbitona.html', import.meta.url).href);
    const output = page.locator('.hdr-output');
    await output.waitFor();
    const levels = await output.evaluate(async (canvas) => {
      const context = canvas.getContext('webgpu');
      const { device, format, toneMapping } = context.getConfiguration();
      const { width, height } = canvas;
      const stride = Math.ceil((width * 8) / 256) * 256;
      const pixels = device.createBuffer({
        size: stride * height,
        usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
      });
      await new Promise(requestAnimationFrame);
      const encoder = device.createCommandEncoder();
      encoder.copyTextureToBuffer(
        { texture: context.getCurrentTexture() },
        { buffer: pixels, bytesPerRow: stride },
        [width, height],
      );
      device.queue.submit([encoder.finish()]);
      await pixels.mapAsync(GPUMapMode.READ);
      const data = new Float16Array(pixels.getMappedRange());
      let black = 0,
        peak = 0;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const i = (y * stride) / 2 + 4 * x;
          const level = Math.max(data[i], data[i + 1], data[i + 2]);
          if (level === 0) black++;
          peak = Math.max(peak, level);
        }
      }
      pixels.unmap();
      pixels.destroy();
      device.destroy();
      return { black, peak, format, mode: toneMapping.mode };
    });
    t.diagnostic(JSON.stringify(levels));
    assert.equal(levels.format, 'rgba16float');
    assert.equal(levels.mode, 'extended');
    assert.ok(levels.black > 0 && levels.peak > 1 && levels.peak < 1.5, JSON.stringify(levels));
    await output.waitFor({ state: 'detached' });
    await page.locator('.canvas-host canvas').waitFor();
  },
);

async function checkPortrait(page, button) {
  // At this fixed date Uranus and Neptune straddle the Sun in the upright view.
  const neptune = button('Inspect Neptune');
  const uranus = button('Inspect Uranus');
  await neptune.waitFor();
  await uranus.waitFor();
  const outer = await neptune.boundingBox();
  const other = await uranus.boundingBox();
  assert.ok(outer.x - other.x > 90 && Math.abs(outer.y - other.y) < 70);
  const controls = await page.locator('.solar-scale button').evaluateAll((buttons) =>
    buttons.map((el) => {
      const { left, top, right, height } = el.getBoundingClientRect();
      return { left, top, right, height, label: el.innerText };
    }),
  );
  assert.equal(new Set(controls.map((r) => r.top)).size, 2);
  assert.deepEqual(
    controls.slice(0, 3).map((r) => r.label.trim()),
    ['Milky Way', 'Exoplanets', 'Evolution'],
  );
  assert.ok(controls.every((r) => r.left >= 0 && r.right <= 390 && r.height >= 34));
  const zoom = await button('Zoom in').boundingBox();
  assert.ok(zoom.y > 844 / 2 && zoom.y === (await button('Fullscreen').boundingBox()).y);

  // A manual drag and zoom should survive a round trip across the fold breakpoint.
  await button('Zoom in').tap();
  await page.mouse.move(65, 584);
  await page.mouse.down();
  await page.mouse.move(140, 543);
  await page.mouse.up();
  const frame = () =>
    page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
    );
  await frame();
  const moved = await neptune.boundingBox();
  assert.ok(Math.abs(moved.x - outer.x) > 20);
  await page.setViewportSize({ width: 818, height: 880 });
  await frame();
  await page.setViewportSize({ width: 390, height: 844 });
  await frame();
  const returned = await neptune.boundingBox();
  assert.ok(Math.hypot(moved.x - returned.x, moved.y - returned.y) <= 2);
  await button('Reset view').tap();
}

async function checkDiscoveries(page, button) {
  const viewer = page.getByRole('dialog', { name: 'Discoveries' });
  const title = viewer.getByRole('heading');
  const launcher = button('Today’s discovery');
  const progress = () => page.evaluate(() => localStorage.getItem('orbitona.tour.v1'));
  const before = await progress();
  const date = await button('Simulation date').textContent();
  await launcher.tap();
  await viewer.waitFor();
  const first = await title.textContent();
  assert.equal(first, 'Saturn');
  assert.match(await viewer.locator('.tour-fact').textContent(), /Cassini Division/);
  assert.equal(await page.locator('canvas:not(.hdr-output)').count(), 1);
  assert.ok(await page.locator('.hud').isHidden());
  // Reduced motion starts the flyby paused. Browsing doesn't change this preference.
  await button('Play flyby').tap();
  await button('Pause flyby').tap();

  await button('Flyby gallery').tap();
  const gallery = page.getByRole('dialog', { name: 'Flyby gallery' });
  const tiles = gallery.locator('.flyby-open');
  const stops = discoveries(new Date(2026, 11, 19));
  const total = stops.length;
  assert.equal(await tiles.count(), galleryPageSize);
  assert.equal(await gallery.getByRole('status').textContent(), total.toLocaleString() + ' flybys');
  assert.deepEqual(await tiles.first().locator('.flyby-art').evaluate(async (art) => {
    const image = new Image();
    image.src = getComputedStyle(art).backgroundImage.slice(5, -2);
    await image.decode();
    return [image.naturalWidth, image.naturalHeight];
  }), [1280, 1200]);
  await page.keyboard.press('ArrowRight');
  await gallery.locator('.flyby-open:focus').filter({ hasText: stops[1].title }).waitFor();
  const preview = tiles.nth(1).locator('canvas[data-ready=true]');
  await preview.waitFor();
  assert.ok(await preview.evaluate((canvas) => {
    const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    let lit = 0;
    for (let i = 0; i < pixels.length; i += 4) if (pixels[i] > 50) lit++;
    return lit > 500;
  }));
  await button('Next page').tap();
  assert.equal(await tiles.first().locator('strong').textContent(), stops[galleryPageSize].title);
  await button('Previous page').tap();
  assert.equal(await tiles.first().locator('strong').textContent(), first);
  await button('Beyond').press('Enter');
  const beyond = stops.filter((d) => d.system !== 'Solar System');
  assert.equal(await gallery.getByRole('status').textContent(), beyond.length.toLocaleString() + ' flybys');
  const search = gallery.getByRole('searchbox', { name: 'Search flybys' });
  await search.fill('TRAPPIST-1 e');
  assert.equal(await tiles.count(), 1);
  await button('Favorite TRAPPIST-1 e').tap();
  await search.fill('');
  await button('Favorites').press('Enter');
  assert.equal(await tiles.count(), 1);
  await button('View TRAPPIST-1 e flyby').tap();
  assert.equal(await title.textContent(), 'TRAPPIST-1 e');
  await button('Play flyby').waitFor();
  const compare = button('Compare TRAPPIST-1 e with Earth');
  assert.match(await compare.textContent(), /0\.921× Earth’s diameter/);
  await compare.tap();
  await page.getByRole('dialog', { name: 'Compare sizes & spin' }).waitFor();
  assert.ok(await viewer.isHidden());
  assert.match(await button('First body').textContent(), /Earth/);
  assert.match(await button('Second body').textContent(), /TRAPPIST-1 e/);
  assert.ok(await button('Spin').isDisabled());
  await button('Overlay').press('Enter');
  await page.keyboard.press('Escape');
  await viewer.locator('.discovery-scale:focus').waitFor();
  assert.equal(await title.textContent(), 'TRAPPIST-1 e');
  await button('Play flyby').waitFor();
  await button('Flyby gallery').press('Enter');
  assert.equal(await tiles.count(), 1);
  await page.keyboard.press('Escape');
  await viewer.locator('.gallery-trigger:focus').waitFor();
  await button('Back to today').press('Enter');
  await button('Make a postcard').tap();
  const editor = page.getByRole('dialog', { name: 'Make a postcard' });
  const message = editor.getByRole('textbox', { name: 'Message' });
  assert.match(await message.inputValue(), /Cassini Division/);
  const frames = editor.getByRole('radiogroup', { name: 'Flyby frame' });
  const original = frames.getByRole('radio', { name: 'Original frame' });
  const later = frames.getByRole('radio', { name: '17.3 seconds into flyby' });
  assert.equal(await frames.getByRole('radio').count(), 5);
  assert.ok(await original.isChecked());
  await original.press('ArrowRight');
  assert.ok(await later.isChecked());
  const greeting = 'Sending a little starlight from Saturn ✨';
  await message.fill(greeting);
  await message.press('ArrowLeft');
  await button('Square').tap();
  assert.ok(await later.isChecked());
  const link = editor.getByRole('link', { name: 'Download PNG' });
  await link.waitFor();
  // Thumbnails are drawn one per animation frame after the full preview.
  await page.waitForFunction(() => {
    const tiles = [...document.querySelectorAll('.card-frames canvas')];
    return tiles.length === 5 && tiles.every((tile) => tile.getContext('2d').getImageData(0, 0, 1, 1).data[3]);
  });
  assert.equal(await frames.locator('canvas').evaluateAll((tiles) =>
    new Set(tiles.map((tile) => tile.toDataURL())).size), 5);
  const [download] = await Promise.all([page.waitForEvent('download'), link.tap()]);
  assert.equal(download.suggestedFilename(), 'orbitona-saturn-square.png');
  const png = readFileSync(await download.path());
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 1200]);
  assert.ok(png.includes(greeting) && !png.includes('Cassini Division'));
  assert.ok(png.includes('https://creativecommons.org/licenses/by/4.0/'));
  // Intercept only the clipboard. Even the standalone app must give a
  // recipient a public URL without disclosing a local filesystem path.
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (value) => { window.postcardLink = value; } },
    });
  });
  const share = editor.getByRole('button', { name: 'Share', exact: true });
  await share.tap();
  await editor.getByText(/Postcard link copied/).waitFor();
  const shared = await page.evaluate(() => {
    delete navigator.clipboard;
    return window.postcardLink;
  });
  assert.match(shared, /^https:\/\/orbitona\.com\/p\/saturn\/#c1[\w-]+$/);
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined }));
  await share.tap();
  const manual = editor.getByRole('textbox', { name: 'Postcard link' });
  assert.equal(await manual.inputValue(), shared);
  assert.ok(await manual.evaluate((el) => el.selectionStart === 0 && el.selectionEnd === el.value.length));
  await page.evaluate(() => { delete navigator.clipboard; });
  // A successful encoding must include the rings and planet above the text.
  assert.ok(await editor.locator('.card-preview canvas').evaluate((canvas) => {
    const pixels = canvas.getContext('2d').getImageData(200, 210, 800, 490).data;
    let lit = 0;
    for (let i = 0; i < pixels.length; i += 4) if (pixels[i] > 90) lit++;
    return lit > 10000;
  }));
  // A different frame must invalidate the old link and PNG, even with
  // the same format and caption. The paused flyby is still at its start.
  await original.tap();
  assert.ok(await manual.isHidden());
  assert.equal(await message.inputValue(), greeting);
  const [initial] = await Promise.all([page.waitForEvent('download'), link.tap()]);
  assert.ok(!png.equals(readFileSync(await initial.path())));
  await page.keyboard.press('Escape');
  await viewer.locator('.discovery-camera:focus').waitFor();
  assert.equal(await title.textContent(), first);
  await button('Play flyby').waitFor();
  assert.equal(await page.locator('canvas:not(.hdr-output)').count(), 1);

  await button('Next discovery').tap();
  assert.notEqual(await title.textContent(), first);
  await page.keyboard.press('ArrowLeft');
  assert.equal(await title.textContent(), first);
  await page.keyboard.press('ArrowLeft');
  assert.equal(await viewer.locator('nav span').textContent(), total + ' / ' + total);
  await button('Flyby gallery').tap();
  assert.equal(await tiles.count(), total % galleryPageSize || galleryPageSize);
  assert.equal(await tiles.last().getAttribute('aria-current'), 'true');
  await page.keyboard.press('Escape');
  await button('Back to today').tap();
  assert.equal(await title.textContent(), first);
  await page.keyboard.press('Escape');
  await viewer.waitFor({ state: 'detached' });
  await page.locator('.discover:focus').waitFor();
  assert.equal(await button('Simulation date').textContent(), date);
  assert.equal(await progress(), before);
  assert.ok(await button('Rewind one checkpoint').isDisabled());
  await launcher.press('Enter');
  await viewer.waitFor();
  assert.equal(await title.textContent(), first);
  await button('Flyby gallery').press('Enter');
  await button('Favorites').press('Enter');
  assert.equal(await tiles.count(), 1);
  await button('Favorite TRAPPIST-1 e').press('Enter');
  await gallery.locator('.gallery-empty button:focus').waitFor();
  await button('Back to flyby').press('Enter');
  await button('Explore ' + first).tap();
  await viewer.waitFor({ state: 'detached' });
  await page.getByRole('heading', { name: first, exact: true }).waitFor();
  assert.equal(await progress(), before);

  // Reopen tomorrow, still offline. The shared card must be the same PNG
  // despite the daily shuffle, with a direct route into yesterday’s flyby.
  await page.clock.setFixedTime(new Date(2026, 11, 20, 12));
  await launcher.press('Enter');
  assert.equal(await title.textContent(), stops[1].title);
  await button('Close discoveries').tap();
  // Decode the new public route, then test compatibility with an old
  // fragment-only link on this same file:// page.
  const { hash, pathname } = new URL(shared);
  const card = readPostcard(hash, pathname);
  assert.equal(card.seconds, 11 * Math.PI / 2);
  const fields = [card.id, card.format, card.message, card.seconds, card.sky];
  const legacy = '#postcard=1.' + Buffer.from(JSON.stringify(fields)).toString('base64url');
  await page.evaluate((fragment) => { location.hash = fragment; }, legacy);
  const received = page.getByRole('dialog', { name: 'Shared postcard' });
  await received.getByRole('heading', { name: 'Postcard from Saturn' }).waitFor();
  assert.ok((await received.getByRole('img').getAttribute('aria-label')).includes(greeting));
  const [copy] = await Promise.all([
    page.waitForEvent('download'),
    received.getByRole('link', { name: 'Download PNG' }).tap(),
  ]);
  assert.ok(png.equals(readFileSync(await copy.path())), 'The recipient gets the same credited PNG');
  await button('View flyby').tap();
  assert.equal(await title.textContent(), first);
  await button('Play flyby').waitFor();
  const flybyUrl = page.url();
  await button('Compare Saturn with Earth').press('Enter');
  assert.match(await button('Second body').textContent(), /Saturn/);
  await button('Close comparison').tap();
  await viewer.locator('.discovery-scale:focus').waitFor();
  await button('Play flyby').waitFor();
  assert.equal(page.url(), flybyUrl);
  await button('Favorite Saturn').tap();
  await page.keyboard.press('Escape');
  await viewer.waitFor({ state: 'detached' });
  assert.equal(new URL(page.url()).hash, '');
  assert.equal(await progress(), before);
  // The screensaver can loop just this favorite, including after an offline reload.
  // Closing the postcard restores focus on the next frame. Wait for that
  // handoff before sending Enter to Settings.
  await page.locator('.discover:focus').waitFor();
  await button('Settings').press('Enter');
  await button('Preferences').press('Enter');
  const picker = page.getByRole('combobox', { name: 'Destinations' });
  assert.equal(await picker.inputValue(), 'all');
  await picker.selectOption({ label: 'Favorites · 1' });
  await button('Start now').press('Enter');
  const caption = page.locator('.tour-explore');
  assert.equal(await caption.textContent(), 'Saturn');
  await page.keyboard.press('Escape');
  await page.reload();
  await button('Start screensaver').press('Enter');
  assert.equal(await caption.textContent(), 'Saturn');
  await page.keyboard.press('Escape');
  assert.equal(await progress(), before);
}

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

async function checkStarFinder(page, button, activate) {
  await activate('Find a star');
  const finder = page.getByRole('dialog', { name: 'Find a star' });
  const search = finder.getByRole('searchbox', { name: 'Search stars' });
  const rows = finder.locator('.star-result');
  const first = rows.first();
  await search.waitFor();
  assert.equal(await rows.count(), 8);
  await search.fill('---');
  assert.equal(await rows.count(), 0);
  await search.press('Enter');
  assert.ok(await finder.isVisible());
  await search.fill('');
  await button('Nearest').tap();
  assert.equal(await button('Nearest').getAttribute('aria-pressed'), 'true');
  assert.equal(await first.locator('b').textContent(), 'Proxima Centauri');
  assert.match(await first.textContent(), /4\.25 ly/);
  await activate('More results');
  assert.equal(await rows.count(), 80);
  assert.ok(await rows.nth(30).evaluate((el) => document.activeElement === el));
  await activate('Brightest');
  assert.equal(await rows.count(), 30);
  assert.equal(await first.locator('b').textContent(), 'Sirius');
  assert.match(await first.textContent(), /-1\.46 mag/);
  assert.equal(await finder.locator('.star-results').evaluate((el) => el.scrollTop), 0);
  await search.fill('Orion');
  assert.equal(await first.locator('b').textContent(), 'Rigel');
  await activate('Nearest');
  assert.equal(await first.locator('b').textContent(), 'GJ 3379');
  await search.fill('Taurus');
  assert.equal(await first.locator('b').textContent(), 'Gl 176');
  assert.ok((await rows.locator('.star-name small').allTextContents()).every((s) => s.startsWith('Taurus')));
  await search.fill('Beta Phoenicis');
  assert.match(await first.textContent(), /Dist\. unknown/);
  await activate('Best match');
  await search.fill('HIP 91262');
  await search.press('Enter');
  await finder.waitFor({ state: 'detached' });
  assert.ok(await button('Find a star').evaluate((el) => el === document.activeElement));
  await page.locator('.flight-labels span', { hasText: 'Vega' }).waitFor();

  await button('Compare').tap();
  const compare = page.getByRole('dialog', { name: 'Compare with Vega' });
  const match = compare.locator('.star-result').first();
  await activate('Sky angle');
  assert.match(await compare.locator('.star-caption').textContent(), /9,284 matches/);
  assert.equal(await match.locator('b').textContent(), 'HIP 91552');
  assert.match(await match.textContent(), /0\.76°≈452 ly/);
  await match.tap();
  const readings = page.locator('.star-pair dd');
  assert.deepEqual(await readings.allTextContents(), ['25 ly', '477 ly', '0.76°', '≈452 ly']);
  await page.locator('.flight-labels .pair-reference').waitFor();
  await activate('Show in 3D');
  await activate('Change comparison star');
  await activate('3D gap');
  assert.equal(await match.locator('b').textContent(), 'Gl 747A');
  await compare.getByRole('searchbox').press('Enter');
  await compare.waitFor({ state: 'detached' });
  assert.deepEqual(await readings.allTextContents(), ['25 ly', '27.1 ly', '8.83°', '≈4.52 ly']);
  await page.locator('.star-neighborhood [data-reference]', { hasText: 'Vega' }).waitFor();
  await activate('Swap');
  assert.deepEqual(await readings.allTextContents(), ['27.1 ly', '25 ly', '8.83°', '≈4.52 ly']);
  await activate('Swap');
  await activate('Change comparison star');
  await compare.getByRole('searchbox').fill('Beta Phoenicis');
  await compare.getByRole('searchbox').press('Enter');
  await compare.waitFor({ state: 'detached' });
  assert.equal(await button('Our sky').getAttribute('aria-pressed'), 'true');
  assert.equal(await readings.last().textContent(), 'Unknown');
  assert.equal(await button('Show in 3D').count(), 0);
  await activate('End comparison');
  await page.getByRole('heading', { name: 'Vega', exact: true }).waitFor();
}

async function checkGravityDrop(page, button, activate) {
  const date = await button('Simulation date').textContent();
  const drop = page.getByRole('dialog', { name: 'Gravity drop' });
  const world = (side) => drop.getByRole('combobox', { name: side + ' world' });
  const readings = drop.locator('dd');
  await activate('Gravity drop');
  await drop.waitFor();
  assert.equal(await world('Left').inputValue(), 'Earth');
  assert.equal(await world('Right').inputValue(), 'Moon');
  assert.equal(await world('Right').locator('option').count(), 14);
  await button('First landing').tap();
  assert.deepEqual(await readings.allTextContents(), ['1.43 s', '14.01 m/s', '8.35 m', '2.32 m/s']);
  const ballHeights = () => drop.locator('.drop-scale').evaluateAll((scales) => scales.map((scale) => {
    const ball = scale.querySelector('.drop-ball').getBoundingClientRect();
    return (scale.getBoundingClientRect().bottom - ball.bottom - 1) / scale.clientHeight;
  }));
  const heights = await ballHeights();
  assert.ok(Math.abs(heights[0]) < 0.01 && Math.abs(heights[1] - 0.835) < 0.01);
  const clock = drop.getByRole('slider', { name: 'Elapsed time' });
  await clock.press('End');
  assert.match(await drop.getByRole('status').textContent(), /2\.08 s before/);
  await clock.press('Home');
  assert.equal(await readings.first().textContent(), '10.00 m');

  await activate('Toss');
  const speed = drop.getByRole('combobox', { name: 'Launch speed' });
  assert.equal(await speed.inputValue(), '4');
  assert.deepEqual(await readings.allTextContents(), ['0.00 m', '4.00 m/s', '0.00 m', '4.00 m/s']);
  await drop.getByRole('button', { name: /^Peak 0\.81 m on Earth/ }).tap();
  assert.deepEqual(await readings.allTextContents(), ['0.81 m', '0.00 m/s', '1.49 m', '3.34 m/s']);
  assert.match(await clock.getAttribute('aria-valuetext'), /Earth 0\.81 m At peak, Moon 1\.49 m Rising/);
  const [earth, moon] = await ballHeights();
  assert.ok(Math.abs(earth - 0.165) < 0.01 && Math.abs(moon - 0.303) < 0.01);
  await activate('First landing');
  assert.match(await drop.getByRole('status').textContent(), /2\.72 m up and rising/);
  await drop.getByRole('button', { name: /^Peak 4\.93 m on the Moon/ }).press('Enter');
  assert.deepEqual(await readings.allTextContents(), ['0.81 s', '4.00 m/s', '4.93 m', '0.00 m/s']);
  await clock.press('ArrowRight');
  assert.match(await clock.getAttribute('aria-valuetext'), /Falling/);
  await clock.press('End');
  assert.match(await drop.getByRole('status').textContent(), /6\.05× as high on the Moon/);
  await speed.selectOption('2');
  assert.equal(await clock.inputValue(), '0');
  assert.equal(await readings.nth(1).textContent(), '2.00 m/s');
  await activate('Toss both');
  await activate('Drop');
  assert.equal(await readings.first().textContent(), '10.00 m');
  assert.equal(await button('Drop both').count(), 1);

  await world('Right').selectOption('Mars');
  await drop.getByRole('combobox', { name: 'Release height' }).selectOption('1');
  await activate('Drop both');
  await button('Replay').waitFor();
  assert.equal(await readings.nth(2).textContent(), '0.73 s');
  await page.keyboard.press('Escape');
  await page.locator('.inspect .drop-link:focus').waitFor();
  assert.equal(await button('Simulation date').textContent(), date);
}

async function checkSupportLink(container) {
  const support = container.getByRole('link', { name: /^Support / });
  assert.ok(await support.isVisible());
  assert.equal(await support.getAttribute('href'), 'https://ko-fi.com/doomiestdoom');
  assert.equal(await support.getAttribute('target'), '_blank');
  assert.match(await support.getAttribute('rel'), /\bnoreferrer\b/);
}

async function checkGuide(page, button, activate) {
  const guide = page.locator('dialog.guide');
  const title = guide.locator('h2');
  const picker = guide.getByRole('combobox', { name: 'Tour stop' });
  await guide.getByText('Welcome to Orbitona', { exact: true }).waitFor();
  await checkSupportLink(guide);
  await button('Start tour').tap();
  await picker.waitFor();
  await page.evaluate(() => document.fonts.ready);

  // Discover the actual controls independently of the tour. A new control
  // without a hint or a missing stop should fail the same build that adds it.
  const controls = await page.locator('.hud > :is(header, nav, footer) :is(button, a)').evaluateAll((buttons) =>
    buttons.map((el) => ({
      name: (el.getAttribute('aria-label') || el.textContent).trim().replace(/ \(\d+\)$/, ''),
      visible: !!el.getClientRects().length,
      hint: el.dataset.guide?.trim(),
      step: el.dataset.step,
    })),
  );
  const choices = await picker.locator('option').allTextContents();
  assert.match(controls.find((c) => c.name === 'Asteroid belt').hint, /Dots.*Arrows.*Shift/);
  for (const { name, visible, hint, step } of controls) {
    assert.ok(hint, `Missing guide text for ${name}`);
    if (visible) assert.ok(choices.includes(name), `Missing tour stop for ${name}`);
    if (step !== undefined) assert.match(step, /^\d+$/, name);
  }
  const steps = controls.filter((c) => c.visible && c.step !== undefined).sort((a, b) => a.step - b.step);
  assert.equal(new Set(steps.map((c) => Number(c.step))).size, steps.length);
  assert.deepEqual(
    steps.slice(0, 2).map((c) => c.name),
    ['Explore', 'Search objects'],
  );

  // The tool strip moves from the bottom to the left edge on rotation.
  const checkPosition = () =>
    page.waitForFunction(
      (step) => {
        const target = document.querySelector(`.hud [data-step="${step}"]`).getBoundingClientRect();
        const card = document.querySelector('.guide-card')?.getBoundingClientRect();
        const spot = document.querySelector('.guide-spot')?.getBoundingClientRect();
        if (!card || !spot) return false;
        const x = target.left + target.width / 2;
        const y = target.top + target.height / 2;
        if (x < spot.left || x > spot.right || y < spot.top || y > spot.bottom) return false;
        return (
          card.bottom <= spot.top ||
          card.top >= spot.bottom ||
          card.right <= spot.left ||
          card.left >= spot.right
        );
      },
      steps[0].step,
      { timeout: 20000 },
    );
  await checkPosition();
  await page.setViewportSize({ width: 844, height: 390 });
  await checkPosition();
  await page.setViewportSize({ width: 390, height: 844 });
  await checkPosition();
  await page.keyboard.press('/');
  await page.keyboard.press('f');
  assert.equal(await page.locator('.object-finder, .tour-caption').count(), 0);
  // A tap on a destructive tool in the tour should only explain it.
  const nova = await page.locator('.tools button[aria-label^="Supernova"]').boundingBox();
  assert.ok(nova);
  await page.touchscreen.tap(nova.x + nova.width / 2, nova.y + nova.height / 2);
  assert.equal(await title.textContent(), 'Supernova');
  await checkSupportLink(guide);
  assert.equal(await page.locator('.tools button[aria-pressed="true"]').getAttribute('data-step'), '1');
  await activate('Resume');
  await activate('Next');
  assert.equal(await title.textContent(), 'Search objects');
  assert.match(await guide.locator('#guide-description').textContent(), /dwarf planets/i);
  await activate('Back');
  for (const [index, step] of steps.entries()) {
    assert.equal(await title.textContent(), step.name);
    if (step.name === 'Start screensaver') {
      assert.match(await guide.locator('#guide-description').textContent(), /favorite flybys/i);
    }
    if (step.name === 'Save and load') {
      assert.match(await guide.locator('#guide-description').textContent(), /Rewind history/);
    }
    if (step.name === 'Moons & belts') {
      assert.match(await guide.locator('#guide-description').textContent(), /TNO moons.*Orbits.*Longest period.*QW322.*18 seconds/);
      assert.match(await guide.locator('#guide-description').textContent(), /Jupiter.*Moon balance.*Play orbit/);
    }
    if (step.name === 'Exoplanets') {
      assert.match(await guide.locator('#guide-description').textContent(), /Kepler-16.*Closest and Farthest/);
    }
    if (step.name === 'Experiments') {
      assert.match(await guide.locator('#guide-description').textContent(), /Light travel time.*Sun to Earth.*One way.*Round trip/);
    }
    if (step.name === 'Playback speed') {
      assert.match(await guide.locator('#guide-description').textContent(), /Watch Sun evolve.*Min gap.*Peak/);
    }
    await checkSupportLink(guide);
    await activate(index === steps.length - 1 ? 'Finish' : 'Next');
  }
  await guide.waitFor({ state: 'hidden' });
  await page.reload();
  await page.getByText('10 bodies', { exact: true }).waitFor();
  assert.equal(await guide.isVisible(), false);
  await checkSupportLink(page.getByRole('navigation', { name: 'Simulation options' }));
  await activate('Controls');
  assert.equal(await button('What’s new').count(), 0);
  await checkSupportLink(page.getByRole('region', { name: 'Controls' }));
  await activate('Replay tour');
  await picker.waitFor();
  assert.equal(await title.textContent(), 'Explore');
  const extra = controls.find((c) => c.visible && c.step === undefined);
  assert.ok(extra);
  await picker.selectOption({ label: extra.name });
  assert.equal(await title.textContent(), extra.name);
  await picker.selectOption({ label: 'Milky Way' });
  assert.match(await guide.locator('#guide-description').textContent(), /Vega.*Compare.*Sky angle.*3D gap/);
  await picker.selectOption({ label: 'Galaxy Collision scene' });
  assert.match(await guide.locator('#guide-description').textContent(), /Origins.*tidal tails/);
  await picker.selectOption({ label: 'Orbit Challenge scene' });
  assert.match(await guide.locator('#guide-description').textContent(), /dial.*latest planet.*360°/);
  await picker.selectOption({ label: 'Orbit drop' });
  assert.match(await guide.locator('#guide-description').textContent(), /Drag outward.*Prograde.*Shift/);
  await button('Skip tour').tap();
  await guide.waitFor({ state: 'hidden' });

  // Simulate an earlier release with no Search and a different Explore hint.
  // Only the two affected stops should appear in the optional update tour.
  await page.evaluate(() => {
    const key = 'orbitona.guide';
    const history = JSON.parse(localStorage.getItem(key)).map((s) => JSON.parse(s));
    const previous = history.filter(([title]) => title !== 'Search objects');
    previous.find(([title]) => title === 'Explore')[1] = 'Previous hint';
    localStorage.setItem(key, JSON.stringify(previous.map((entry) => JSON.stringify(entry))));
  });
  await page.reload();
  await button('Controls').waitFor();
  assert.equal(await guide.isVisible(), false);
  // The update marker must not push the discovery button into the calendar.
  for (const width of [320, 384, 390]) {
    await page.setViewportSize({ width, height: 844 });
    const support = await page.locator('header a.support-link').boundingBox();
    assert.ok(support.width >= 30 && support.x + support.width <= width, 'Support link at ' + width);
    assert.ok(await page.locator('.scene-select span').evaluate((el) => el.scrollWidth <= el.clientWidth),
      'Clipped scene name at ' + width);
    const date = await button('Simulation date').boundingBox();
    const discover = await button('Today’s discovery').boundingBox();
    assert.ok(date.x + date.width <= discover.x, 'Overlapping shortcuts at ' + width);
  }
  await activate('Controls');
  await activate('What’s new');
  await picker.waitFor();
  await checkSupportLink(guide);
  const changes = [await title.textContent()];
  await activate('Next');
  changes.push(await title.textContent());
  assert.deepEqual(changes.sort(), ['Explore', 'Search objects']);
  await activate('Finish');
  await guide.waitFor({ state: 'hidden' });
}

// Software WebGL on CI can exhaust a single timeout across unrelated journeys.
// Give each one fresh storage, a separate result and the same per-action limits.
function offlineTest(title, run) {
  test(title, { timeout: 900000 }, async (t) => {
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
    const report = (message) => {
      errors.push(message);
      t.diagnostic(message);
    };
    page.on('pageerror', (error) => report(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') report(message.text());
    });
    page.setDefaultTimeout(180000);
    const button = (name) => page.getByRole('button', { name, exact: true });
    const activate = (name) => button(name).press('Enter');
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
    // Read one pixel per frame to keep the software WebGL driver from
    // queuing seconds of work in front of the next input event.
    await page.addInitScript(() => {
      const pixel = new Uint8Array(4);
      function syncFrame() {
        const gl = document.querySelector('canvas')?.getContext('webgl2');
        if (gl) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
        requestAnimationFrame(syncFrame);
      }
      requestAnimationFrame(syncFrame);
    });
    // Present-day TDB falls on the next day for this UTC instant.
    await page.clock.setFixedTime(new Date('2028-02-28T23:59:30Z'));
    await page.goto(new URL('../dist/Orbitona.html', import.meta.url).href);
    await run({ page, button, activate, count });
    assert.deepEqual(errors, []);
  });
}

offlineTest(
  'offline TNO moons sort by period, play at the selected pace and return to the same row',
  async ({ page, button, activate }) => {
    await activate('Skip tour');
    await activate('Reset system');
    await activate('Moons & belts');
    await page.locator('.catalog .choice').filter({ hasText: 'TNO moons' }).press('Enter');
    await activate('Orbits');
    const sort = page.getByRole('combobox', { name: 'Sort orbits' });
    const rows = page.locator('[data-companion]');
    await sort.selectOption('Shortest period');
    assert.match(await rows.first().textContent(), /Hiisi.*45\.763 h/);
    await activate('Show more');
    assert.equal(await rows.count(), 59);
    assert.match(await rows.last().textContent(), /2001 QW322.*18\.043 yr/);
    await rows.last().press('Enter');
    await button('Play orbit · 1 yr/s').waitFor();
    const separation = page.locator('.tno-motion dd');
    assert.equal(await separation.textContent(), '101,744.4 km');
    assert.deepEqual(await page.locator('.tno-range b').allTextContents(), ['56,071.6 km', '151,245.2 km']);
    assert.match(await page.locator('#tno-duration').textContent(), /18 s per orbit at 1 yr\/s/);
    await button('Play orbit · 1 yr/s').tap();
    await page.waitForFunction(() => document.querySelector('.tno-motion dd')?.textContent !== '101,744.4 km');
    await activate('Pause orbit');
    assert.equal(await button('Playback speed').textContent(), '1 yr/s');
    await activate('TNO moons');
    await page.locator('[data-companion="2001 QW322/Companion"]:focus').waitFor();
    assert.ok(await rows.last().evaluate((row) => {
      const box = row.getBoundingClientRect();
      const panel = row.closest('.panel-content').getBoundingClientRect();
      return box.top >= panel.top - 1 && box.bottom <= panel.bottom + 1;
    }));
    assert.equal(await sort.inputValue(), 'Shortest period');
    assert.equal(await rows.count(), 59);
    await sort.selectOption('Longest period');
    assert.equal(await rows.count(), 30);
    assert.match(await rows.first().textContent(), /2001 QW322/);
    await page.getByRole('searchbox').fill('CH69');
    await rows.first().press('Enter');
    await activate('Play orbit · 80 d/s');
    await activate('Pause orbit');
    assert.equal(await button('Playback speed').textContent(), '20×');
  },
);

offlineTest(
  'offline first-use tour, discovery flybys and postcard downloads',
  async ({ page, button, activate, count }) => {
    await checkGuide(page, button, activate);
    // Browse a known local discovery independently of the simulation date.
    await page.clock.setFixedTime(new Date(2026, 11, 19, 12));
    await checkDiscoveries(page, button);
    await page.clock.setFixedTime(new Date('2028-02-28T23:59:30Z'));
    await page.reload();
    await count(10);
    await button('Play').waitFor();
  },
);

offlineTest(
  'offline discovery search keeps namesakes distinct through favorites, postcards and Explore',
  async ({ page, activate }) => {
    await activate('Skip tour');
    await activate('Today’s discovery');
    await activate('Flyby gallery');
    const tiles = page.locator('.flyby-tile');
    await page.getByRole('searchbox', { name: 'Search flybys' }).fill('Europa');
    assert.equal(await tiles.count(), 2);
    const asteroid = tiles.filter({ hasText: 'Asteroid' });
    await asteroid.locator('.flyby-heart').tap();
    await page.reload();
    await activate('Today’s discovery');
    await activate('Flyby gallery');
    await activate('Favorites');
    assert.equal(await tiles.count(), 1);
    await asteroid.locator('.flyby-open').tap();
    await activate('Make a postcard');
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined }));
    await activate('Share');
    const url = new URL(await page.getByRole('textbox', { name: 'Postcard link' }).inputValue());
    assert.equal(readPostcard(url.hash, url.pathname).id, 'belt/Europa');
    await page.keyboard.press('Escape');
    await activate('Close discoveries');
    await page.evaluate((hash) => { location.hash = hash; }, url.hash);
    await activate('View flyby');
    assert.match(await page.locator('.tour-category').textContent(), /Asteroid/);
    await activate('Explore Europa');
    await page.locator('.catalog-back').filter({ hasText: 'Asteroid belt' }).waitFor();
  },
);

offlineTest(
  'offline Star Wars galaxy jumps, globe rotation and return to the original simulation',
  async ({ page, button, activate, count }) => {
    await activate('Skip tour');
    await count(10);
    const date = await button('Simulation date').textContent();
    await activate('Solar System');
    await button('Star Wars galaxy').tap();
    const chart = page.getByRole('dialog', { name: 'Star Wars galaxy' });
    const stops = chart.getByRole('group', { name: 'Choose a destination' }).getByRole('button');
    assert.equal(await stops.count(), 12);
    assert.equal(await button('Coruscant').getAttribute('aria-current'), 'location');
    await button('Tatooine').press('ArrowRight');
    assert.equal(await chart.locator('.sw-stop:focus').textContent(), 'Kamino');
    await activate('Previous world');
    await button('Jump to Tatooine').tap();
    assert.equal(await chart.getAttribute('data-view'), 'orbit', 'Reduced motion skips hyperspace');
    assert.equal(await chart.locator('.sw-suns i').count(), 2);
    const globe = chart.getByRole('img', { name: /Tatooine/ });
    await globe.focus();
    const before = await globe.screenshot();
    await globe.press('ArrowRight');
    assert.ok(!before.equals(await globe.screenshot()), 'The lit globe turns');
    await page.keyboard.press('Escape');
    assert.equal(await button('Tatooine').getAttribute('aria-current'), 'location');
    await button('Endor').tap();
    await activate('Jump to Endor');
    const endor = await page.locator('.sw-globe').screenshot();
    await button('Inspect unidentified object near Endor').tap();
    await chart.getByRole('heading', { name: 'Death Star' }).waitFor();
    assert.equal(await chart.locator('.sw-scanner').count(), 0, 'The bonus signal is still hidden');
    assert.ok(!endor.equals(await page.locator('.sw-globe').screenshot()));
    await activate('Back to Endor');
    await chart.getByRole('heading', { name: 'Endor' }).waitFor();
    await chart.locator('.sw-contact:focus').waitFor();
    await activate('Galaxy map');
    assert.equal(await button('Endor').getAttribute('aria-current'), 'location');
    await page.setViewportSize({ width: 844, height: 390 });
    await button('Hoth').tap();
    await activate('Jump to Hoth');
    await activate('Galaxy map');
    assert.equal(await button('Hoth').getAttribute('aria-current'), 'location');
    await chart.getByRole('img', { name: /Hoth/ }).focus();
    for (const key of ['/', 'f', 'r', ' ']) await page.keyboard.press(key);
    await page.keyboard.press('Escape');
    await page.locator('.scene-select:focus').waitFor();
    assert.equal(await page.locator('dialog[open]').count(), 0);
    assert.equal(await button('Simulation date').textContent(), date);
    await button('Play').waitFor();
    assert.ok(await button('Rewind one checkpoint').isDisabled());
    await activate('Play');
    await activate('Solar System');
    await activate('Star Wars galaxy');
    await activate('Close Star Wars galaxy');
    await button('Pause').waitFor();
    await count(10);
  },
);

offlineTest(
  'offline Star Wars signal hunt, clue trail, saved log and final contact',
  async ({ page, button, activate }) => {
    await activate('Skip tour');
    await activate('Solar System');
    await activate('Star Wars galaxy');
    const chart = page.getByRole('dialog', { name: 'Star Wars galaxy' });
    const log = page.getByRole('dialog', { name: 'Signal log' });
    const scan = async () => {
      const turn = chart.locator('.sw-nudge');
      for (let i = 0; i < 9 && await turn.count(); i++) await turn.press('Enter');
      assert.equal(await chart.locator('.sw-reading span').textContent(), '100%');
      await activate('Decode signal');
      await chart.locator('.sw-info .sw-transmission').waitFor();
    };
    await activate('Jump to Tatooine');
    await activate('Signal scanner');
    assert.equal(await chart.locator('.sw-reticle').count(), 0);
    await activate('Signal scanner');
    const globe = chart.locator('.sw-globe');
    const { x, y, width } = await globe.boundingBox();
    await page.mouse.move(x + width * 0.5, y + width * 0.5);
    await page.mouse.down();
    await page.mouse.move(x + width * 0.29, y + width * 0.66, { steps: 3 });
    await page.mouse.up();
    await button('Decode signal').waitFor();
    await globe.press('ArrowRight');
    assert.equal(await button('Decode signal').count(), 0);
    await globe.press('ArrowLeft');
    await globe.press('Enter');
    assert.match(await chart.locator('.sw-transmission').textContent(), /city on stilts/);
    await activate('Close Star Wars galaxy');
    await page.reload();
    await activate('Solar System');
    await activate('Star Wars galaxy');
    assert.match(await button('Signal log').textContent(), /1\/12/);
    assert.equal(await button('Tatooine').getAttribute('data-decoded'), 'true');
    await activate('Signal log');
    assert.match(await log.textContent(), /Mos Eisley antenna/);
    await page.keyboard.press('Escape');
    await chart.locator('.sw-open-log:focus').waitFor();
    await button('Reveal').tap();
    await button('Jump to Kamino').tap();
    await scan();
    await activate('Galaxy map');
    assert.equal(await chart.locator('.sw-trail').count(), 1);
    const rest = ['Bespin', 'Mustafar', 'Hoth', 'Yavin 4', 'Coruscant', 'Mandalore', 'Kashyyyk', 'Dagobah', 'Naboo', 'Endor'];
    for (const name of rest) {
      await activate('Reveal');
      assert.equal(await button(name).getAttribute('aria-pressed'), 'true');
      await activate('Jump to ' + name);
      await scan();
      if (name !== 'Endor') await activate('Galaxy map');
    }
    assert.match(await chart.locator('.sw-last').textContent(), /grey sphere/);
    await button('Inspect unidentified object near Endor').tap();
    await scan();
    await chart.getByText('Courier found', { exact: true }).waitFor();
    await activate('Signal log');
    assert.equal(await log.locator('.sw-transmission').count(), 13);
    await activate('Start over');
    await log.locator('.sw-log-reset .sw-back:focus').waitFor();
    await activate('Keep log');
    await log.locator('.sw-reset:focus').waitFor();
    assert.equal(await log.locator('.sw-transmission').count(), 13);
    await activate('Start over');
    await activate('Erase and restart');
    assert.equal(await chart.locator('[data-decoded]').count(), 0);
    assert.match(await button('Signal log').textContent(), /0\/12/);
    await button('Jump to Tatooine').waitFor();
    await activate('Close Star Wars galaxy');
  },
);

offlineTest(
  'offline camera and Milky Way',
  async ({ page, button, activate, count }) => {
    await button('Skip tour').tap();
    await count(10);
    assert.match(await page.title(), /^Orbitona ·/);
    assert.equal((await page.locator('.wordmark').textContent()).trim(), 'ORBITONA');
    assert.ok(await page.locator('.wordmark img').evaluate((img) => img.naturalWidth > 0));
    await button('Play').waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.ok(await page.evaluate(() => document.querySelector('canvas').getContext('webgl2') !== null));
    assert.equal(
      await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor),
      'rgb(0, 0, 0)',
    );
    assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').length), 0);
    assert.equal(await page.locator('.date-button span').textContent(), '29 Feb 2028');
    assert.equal(await page.locator('.date-button time').textContent(), '00:00:39');
    assert.equal(await button('Playback speed').textContent(), 'Real time');
    assert.ok(await button('Rewind one checkpoint').isDisabled());
    await checkPortrait(page, button);
    await button('Fullscreen').tap();
    await button('Exit fullscreen').waitFor();
    assert.ok(await page.evaluate(() => document.fullscreenElement === document.documentElement));
    await button('Exit fullscreen').tap();
    await button('Fullscreen').waitFor();
    assert.ok(await page.evaluate(() => !document.fullscreenElement));
    await activate('Reset system');
    await page.getByText('01 Jan 2026', { exact: true }).waitFor();
    await button('Stellar evolution').tap();
    const orbitChoice = page.getByRole('combobox', { name: 'Planet orbit' });
    await orbitChoice.waitFor();
    assert.equal(await orbitChoice.inputValue(), 'Earth');
    const quantity = page.getByRole('combobox', { name: 'Graph quantity' });
    const age = page.getByRole('slider', { name: 'Stellar age' });
    assert.equal(await quantity.inputValue(), 'luminosity');
    await activate('Peak radius');
    await page.getByText(/Earth’s fate depends/).waitFor();
    const peakPosition = await age.inputValue();
    await quantity.selectOption('temperature');
    assert.equal(await age.inputValue(), peakPosition);
    assert.match(await age.getAttribute('aria-valuetext'), /Thermal pulses, Temperature 2,960 K/);
    await orbitChoice.selectOption('Mercury');
    await page.getByText('Engulfed in model').waitFor();
    await page.getByRole('button', { name: /^Maximum temperature/ }).tap();
    assert.match(await age.getAttribute('aria-valuetext'), /White dwarf, Temperature 106,663 K/);
    assert.ok(Number(await age.inputValue()) > Number(peakPosition));
    assert.equal(await orbitChoice.inputValue(), 'Mercury');
    await page.getByRole('button', { name: /^Minimum temperature/ }).press('Enter');
    assert.equal(await age.inputValue(), '1');
    const graph = await page.locator('.ev-track svg').boundingBox();
    await page.touchscreen.tap(graph.x + graph.width / 4, graph.y + graph.height - 4);
    assert.ok(Math.abs(Number(await age.inputValue()) - 0.25) < 0.01);
    await activate('Today');
    await page.getByRole('heading', { name: 'Main sequence' }).waitFor();
    await activate('Exit stellar evolution');
    await page.getByText('01 Jan 2026', { exact: true }).waitFor();
    await page.keyboard.press('/');
    const queryBox = page.getByRole('combobox', { name: 'Object name or catalog ID' });
    await queryBox.fill('Europa');
    await page.getByRole('option').filter({ hasText: 'Jupiter' }).waitFor();
    assert.equal(await page.getByRole('option').filter({ hasText: 'Europa' }).count(), 2);
    const objectType = page.getByRole('combobox', { name: 'Object type' });
    const objects = page.getByRole('listbox', { name: 'Objects' }).getByRole('option');
    await queryBox.fill('dwarf planets');
    assert.equal(await objects.count(), 5);
    await objectType.selectOption('Asteroids');
    assert.match(await objects.textContent(), /^Ceres/);
    await queryBox.fill('');
    await objectType.selectOption('Circumbinary planets');
    assert.match(await objects.first().textContent(), /Both stars modeled/);
    assert.equal(await objects.first().getAttribute('aria-setsize'), '54');
    await queryBox.fill('Kepler-16 b');
    assert.match(await objects.textContent(), /^Kepler-16 b/);
    await queryBox.press('Escape');
    await button('Milky Way').tap();
    await page.locator('.flight-labels span', { hasText: 'Earth' }).waitFor();
    await activate('Side view');
    await activate('Galactic orbit');
    await page.locator('.galaxy-disk img').evaluate((img) => img.decode());
    await page.getByText('Present day', { exact: true }).waitFor();
    const galacticTime = page.getByRole('slider', { name: 'Million years from now' });
    const crossings = page.getByRole('button', { name: /^Disk crossing / });
    assert.equal(await crossings.count(), 5);
    assert.ok(await button('Previous disk crossing').isDisabled());
    assert.match(await galacticTime.getAttribute('aria-valuetext'), /21 pc above the disk plane/);
    await activate('Play Galactic orbit');
    await page.waitForFunction(() => Number(document.querySelector('.galaxy-profile input').value) > 0);
    await crossings.first().tap();
    await button('Play Galactic orbit').waitFor();
    assert.match(
      await galacticTime.getAttribute('aria-valuetext'),
      /37\.2 million years, 0 pc on the disk plane, South/,
    );
    await activate('Next disk crossing');
    assert.equal(await crossings.nth(1).getAttribute('aria-current'), 'step');
    assert.match(
      await galacticTime.getAttribute('aria-valuetext'),
      /85\.8 million years, 0 pc on the disk plane, North/,
    );
    await crossings.last().press('Enter');
    assert.ok(await button('Next disk crossing').isDisabled());
    await activate('Previous disk crossing');
    assert.equal(await crossings.nth(3).getAttribute('aria-current'), 'step');
    const curve = await page.locator('.galaxy-profile svg').boundingBox();
    assert.deepEqual(await galacticTime.boundingBox(), curve);
    await page.touchscreen.tap(curve.x + curve.width / 4, curve.y + curve.height - 3);
    assert.ok(Math.abs(Number(await galacticTime.inputValue()) - 60.3) < 1);
    assert.match(await galacticTime.getAttribute('aria-valuetext'), /128 pc below the disk plane/);
    await galacticTime.press('End');
    assert.equal(await galacticTime.inputValue(), await galacticTime.getAttribute('max'));
    await activate('Return to present');
    assert.equal(await galacticTime.inputValue(), '0');
    await activate('Our sky');
    await checkStarFinder(page, button, activate);
    await activate('Show in 3D');
    await page.locator('.star-neighborhood canvas').waitFor();
    await page.getByRole('heading', { name: 'Vega', exact: true }).waitFor();
    await activate('Back to Solar System');
    await activate('Exoplanets');
    const systemSearch = page.getByRole('searchbox', { name: 'Find a system' });
    await systemSearch.fill('---');
    assert.equal(await page.locator('.exo-result').count(), 0);
    await systemSearch.press('Enter');
    assert.ok(await systemSearch.isVisible());
    await systemSearch.fill('TRAPPIST-1');
    await activate('Travel to TRAPPIST-1');
    await page.locator('.exo-labels span:not([hidden])').first().waitFor();
    await activate('Visit TRAPPIST-1 e');
    await page.getByRole('heading', { name: 'TRAPPIST-1 e', exact: true }).waitFor();
    await activate('Transit');
    const transit = page.getByRole('dialog', { name: 'TRAPPIST-1 e Transit' });
    const position = transit.getByRole('slider', { name: 'Transit position' });
    const readings = transit.locator('.transit-value');
    await position.waitFor();
    assert.deepEqual(await readings.allTextContents(), ['0%', '0.501%']);
    await button('Midpoint').tap();
    assert.match(await position.getAttribute('aria-valuetext'), /50% along path, 0.501% of starlight blocked/);
    await activate('Grazing');
    assert.deepEqual(await readings.allTextContents(), ['0.247%', '0.247%']);
    await activate('Miss');
    assert.deepEqual(await readings.allTextContents(), ['0%', '0%']);
    await position.press('End');
    await button('Replay transit').waitFor();
    await position.press('Escape');
    await transit.waitFor({ state: 'hidden' });
    assert.ok(await button('Transit').evaluate((el) => el.matches(':focus')));
    assert.equal(await button('Simulation date').textContent(), '01 Jan 2026');
    await activate('Stellar evolution');
    await orbitChoice.waitFor();
    assert.equal(await orbitChoice.inputValue(), 'TRAPPIST-1 e');
    await quantity.selectOption('mass');
    await page.getByText('Constant in this model', { exact: true }).waitFor();
    assert.equal(await page.getByRole('button', { name: /^Maximum mass/ }).count(), 0);
    await activate('Search objects');
    await queryBox.fill('TRAPPIST-1 f');
    await queryBox.press('Enter');
    await page.getByRole('heading', { name: 'TRAPPIST-1 f', exact: true }).waitFor();
    await activate('Find a system');
    await activate('Multiple stars');
    await activate('Travel to Kepler-16');
    await page.locator('.mass-center').waitFor();
    await button('Visit Kepler-16 b').waitFor();
    await activate('Binary');
    await button('Focus star Kepler-16 B').waitFor();
    await activate('Preview one orbit');
    const orbitTime = page.getByRole('slider', { name: 'Orbit preview time' });
    const orbitValues = page.locator('.orbit-readings dd');
    await button('Closest').tap();
    await button('Play preview').waitFor();
    assert.deepEqual(await orbitValues.allTextContents(), ['0.1885 AU', '69.77 km/s']);
    assert.equal(await button('Closest').getAttribute('aria-pressed'), 'true');
    assert.match(await orbitTime.getAttribute('aria-valuetext'), /23.4 d elapsed.*69.77 km\/s/);
    await page.setViewportSize({ width: 480, height: 320 });
    const diagram = await page.locator('.relative-orbit').boundingBox();
    assert.ok(diagram.width >= 50 && diagram.y + diagram.height <= 320);
    await activate('Farthest');
    assert.deepEqual(await orbitValues.allTextContents(), ['0.2601 AU', '50.58 km/s']);
    assert.ok(Number(await page.locator('.relative-orbit line').getAttribute('x2')) < 0);
    await page.setViewportSize({ width: 390, height: 844 });
    await orbitTime.press('Home');
    assert.deepEqual(await orbitValues.allTextContents(), ['0.2575 AU', '51.17 km/s']);
    await orbitTime.press('End');
    assert.deepEqual(await orbitValues.allTextContents(), ['0.2575 AU', '51.17 km/s']);
    await activate('Exit orbit preview');
    assert.ok(await button('Preview one orbit').evaluate((el) => el.matches(':focus')));
    assert.equal(await button('Simulation date').textContent(), '01 Jan 2026');
    await activate('Mutual gravity');
    await page.locator('.gravity-status', { hasText: '3 masses' }).waitFor();
    await activate('Pause');
    assert.equal(await button('Mutual gravity').getAttribute('aria-pressed'), 'true');
    await activate('Simulation date');
    await page.getByRole('slider', { name: 'Time of day' }).press('End');
    await activate('Go to date');
    await page.locator('.exo-time', { hasText: '23:59:59 TDB' }).waitFor();
    assert.equal(await button('Mutual gravity').getAttribute('aria-pressed'), 'true');
    await activate('Back to Solar System');
    assert.equal(await page.locator('.exo-labels').count(), 0);
    assert.equal(await page.locator('.date-button span').textContent(), '01 Jan 2026');
  },
);

offlineTest(
  'offline planetary comparisons and moon catalog',
  async ({ page, button, activate, count }) => {
    await button('Skip tour').tap();
    await count(10);
    await activate('Reset system');
    await page.getByText('01 Jan 2026', { exact: true }).waitFor();
    await activate('Inspect Saturn');
    await button('Focus camera').waitFor();
    await button('Compare sizes & spin').tap();
    const sizes = page.getByRole('dialog', { name: 'Compare sizes & spin' });
    const firstBody = button('First body');
    const secondBody = button('Second body');
    const search = page.getByRole('combobox', { name: 'Search comparison bodies' });
    const choose = async (picker, name) => {
      await picker.tap();
      await search.fill(name);
      await search.press('Enter');
      await search.waitFor({ state: 'hidden' });
    };
    assert.match(await secondBody.textContent(), /Saturn/);
    await secondBody.tap();
    const closest = button('Closest size');
    const best = page.getByRole('option').first();
    await search.press('ArrowDown');
    await activate('Closest size');
    assert.equal(await best.getAttribute('aria-selected'), 'true');
    assert.match(await best.textContent(), /EPIC 201833600 c.*0\.11% larger/);
    await activate('Stars');
    assert.match(await best.textContent(), /Sirius B.*11,268 km.*11\.57% smaller/);
    await search.press('Enter');
    await search.waitFor({ state: 'hidden' });
    assert.match(await firstBody.textContent(), /Earth/);
    assert.match(await secondBody.textContent(), /Sirius B/);
    await firstBody.tap();
    assert.equal(await closest.getAttribute('aria-pressed'), 'false');
    await closest.tap();
    assert.match(await page.locator('#size-reference').textContent(), /Sirius B/);
    await search.press('Escape');
    await choose(secondBody, 'Jupiter');
    await sizes.getByText(/Jupiter has 10\.97× the diameter and 1,321× the volume of Earth/).waitFor();
    await activate('Overlay');
    const outlines = sizes.locator('.size-outline');
    const earth = await outlines.first().boundingBox();
    const jupiter = await outlines.last().boundingBox();
    assert.ok(Math.abs(earth.x + earth.width / 2 - jupiter.x - jupiter.width / 2) < 1);
    assert.ok(Math.abs(earth.y + earth.height / 2 - jupiter.y - jupiter.height / 2) < 1);
    assert.ok(Math.abs(jupiter.width / earth.width - 10.97) < 0.05);
    const rotation = sizes.getByRole('slider', { name: 'Rotate both bodies' });
    await rotation.press('ArrowRight');
    assert.equal(await rotation.getAttribute('aria-valuenow'), '15');
    await activate('Spin');
    await firstBody.tap();
    assert.equal(await closest.count(), 0);
    await search.press('Escape');
    const spin = sizes.getByRole('slider', { name: 'Spin time' });
    const latitude = sizes.getByRole('slider', { name: 'Latitude' });
    const speeds = sizes.locator('.spin-latitude span b');
    assert.deepEqual(await speeds.allTextContents(), ['1,672 km/h', '44,259 km/h']);
    assert.equal(await spin.inputValue(), '0');
    await spin.press('End');
    assert.equal(await spin.getAttribute('aria-valuetext'), '9.92 h, Earth 149.28°, Jupiter 360.00°');
    await latitude.press('Home');
    assert.equal(await latitude.getAttribute('aria-valuetext'), 'South pole, Earth 0 km/h, Jupiter 0 km/h');
    assert.equal(await spin.inputValue(), '1000');
    assert.deepEqual(await speeds.allTextContents(), ['0 km/h', '0 km/h']);
    const dots = sizes.locator('.spin-axis circle');
    assert.ok(await dots.evaluateAll((list) => list.every((dot) => dot.cy.baseVal.value > 0 && dot.cx.baseVal.value === 0)));
    await latitude.press('End');
    await choose(firstBody, 'Uranus');
    await sizes.getByText('97.77° tilt · Retrograde').waitFor();
    assert.equal(await latitude.inputValue(), '90');
    assert.ok(await dots.first().evaluate((dot) => dot.cy.baseVal.value > 0));
    assert.ok(await dots.last().evaluate((dot) => dot.cy.baseVal.value < 0));
    await latitude.press('ArrowLeft');
    assert.deepEqual(await speeds.allTextContents(), ['161 km/h', '772 km/h']);
    assert.equal(await spin.inputValue(), '0');
    await activate('Play spin');
    await page.waitForFunction(() => Number(document.querySelector('.spin-controls input')?.value) > 0);
    await spin.press('Home');
    await button('Play spin').waitFor();
    assert.equal(await spin.inputValue(), '0');
    await activate('Overlay');
    assert.equal(await rotation.getAttribute('aria-valuenow'), '15');
    await activate('Swap bodies');
    assert.match(await firstBody.textContent(), /Jupiter/);
    await firstBody.tap();
    await activate('Exoplanets');
    await search.fill('TRAPPIST-1');
    await page.getByRole('option', { name: /^TRAPPIST-1 e / }).tap();
    assert.match(await firstBody.textContent(), /11,736 km/);
    assert.ok(await button('Spin').isDisabled());
    await choose(secondBody, 'Sirius B');
    await sizes.getByText(/TRAPPIST-1 e has 1\.042× the diameter/).waitFor();
    await firstBody.tap();
    await search.press('Escape');
    assert.match(await firstBody.textContent(), /TRAPPIST-1 e/);
    await page.keyboard.press('Escape');
    await sizes.waitFor({ state: 'hidden' });
    await page.locator('.inspect .size-link:focus').waitFor();
    await page.locator('.inspect h2').filter({ hasText: 'Saturn' }).waitFor();
    const delay = page.locator('.inspect .light-link');
    await delay.filter({ hasText: '1 h 20 min 48 s' }).tap();
    const signal = page.locator('.light-panel .signal');
    const times = signal.locator('.signal-jumps b');
    assert.deepEqual(await times.allTextContents(), ['1 h 20 min 48 s', '2 h 41 min 36 s']);
    const pulse = signal.locator('.primary');
    await pulse.press('Enter');
    await signal.getByText('Outbound').waitFor();
    await page.locator('.signal-targets button').filter({ hasText: 'Moon' }).tap();
    assert.deepEqual(await times.allTextContents(), ['1.20 s', '2.41 s']);
    await pulse.filter({ hasText: 'Real time' }).tap();
    await signal.getByText('Echo received').waitFor();
    const from = page.getByRole('combobox', { name: 'Send from' });
    const to = page.getByRole('combobox', { name: 'Send to' });
    const endpoints = () => Promise.all([from.inputValue(), to.inputValue()]);
    assert.deepEqual(await endpoints(), ['3', '9']);
    await from.selectOption({ label: 'Jupiter' });
    await to.selectOption({ label: 'Saturn' });
    await page.getByRole('heading', { name: 'One way from Jupiter' }).waitFor();
    const giantDelays = ['1 h 40 min 59 s', '3 h 21 min 59 s'];
    assert.deepEqual(await times.allTextContents(), giantDelays);
    assert.equal(await to.locator('option[value="5"]').count(), 0);
    await pulse.press('Enter');
    await signal.getByText('Outbound').waitFor();
    await activate('Swap signal endpoints');
    assert.deepEqual(await endpoints(), ['6', '5']);
    assert.deepEqual(await times.allTextContents(), giantDelays);
    assert.equal(await signal.getByRole('status').textContent(), 'Distance');
    // Choosing the destination as the sender reverses the route, too.
    await from.selectOption({ label: 'Jupiter' });
    assert.deepEqual(await endpoints(), ['5', '6']);
    const speedBefore = await button('Playback speed').textContent();
    await from.press('s');
    assert.equal(await from.inputValue(), '6');
    assert.equal(await button('Playback speed').textContent(), speedBefore);

    // Scrub the same launch through the reply and the returning echo.
    await from.selectOption({ label: 'Sun' });
    await to.selectOption({ label: 'Earth' });
    const time = signal.getByRole('slider', { name: 'Pulse elapsed time' });
    await signal.getByRole('button', { name: /^One way/ }).tap();
    assert.equal(await time.inputValue(), '500');
    assert.equal(await time.getAttribute('aria-valuetext'), '8 min 11 s, Instant reply, 3 of 9 reached');
    await button('Moon, 8 min 12 s, in transit').waitFor();
    await time.press('ArrowRight');
    await time.press('ArrowRight');
    await button('Moon, 8 min 12 s, reached').waitFor();
    assert.match(await time.getAttribute('aria-valuetext'), /Returning, 4 of 9 reached/);
    await signal.getByRole('button', { name: /^Round trip/ }).press('Enter');
    assert.equal(await time.getAttribute('aria-valuetext'), '16 min 21 s, Echo received, 5 of 9 reached');
    await time.press('Home');
    assert.equal(await time.getAttribute('aria-valuetext'), '0.00 s, Outbound, 0 of 9 reached');
    await activate('Cancel pulse');
    assert.ok(await pulse.evaluate((el) => el.matches(':focus')));
    assert.equal(await signal.getByRole('status').textContent(), 'Distance');
    await activate('Close panel');
    await page.locator('.inspect h2').filter({ hasText: 'Saturn' }).waitFor();
    await activate('Close panel');
    await activate('Inner planets');
    await activate('Inspect Earth');
    await page.getByText('6,371 km', { exact: true }).waitFor();
    await page.getByText('0.98333 AU', { exact: true }).waitFor();
    await checkGravityDrop(page, button, activate);
    await activate('Close panel');
    await activate('True sizes');
    await activate('Experiments');
    await button('Gravity drop').waitFor();
    await button('Light travel time').waitFor();
    await activate('View options');
    await page.getByRole('switch', { name: 'Orbital paths' }).waitFor();
    assert.equal(await button('Gravity drop').count(), 0);
    await activate('Bodies');
    await page.getByRole('switch', { name: 'Satellite markers' }).waitFor();
    await activate('Sky');
    assert.equal(await button('Steady').getAttribute('aria-pressed'), 'true');
    await activate('Rotating');
    assert.equal(await button('Rotating').getAttribute('aria-pressed'), 'true');
    await activate('Steady');
    await activate('Camera');
    await activate('Earth & Moon');
    await page.locator('.center-markers .pair-center').waitFor();
    await page.locator('.catalog [data-offset="planet"]').filter({ hasText: '4,386.7 km' }).waitFor();
    await activate('Planet motion');
    await page.locator('.planet-center').waitFor();
    await activate('Orbits');
    await activate('Inspect Moon');
    await page.getByText('361,026 km', { exact: true }).waitFor();
    assert.equal(await delay.locator('span').textContent(), '1.20 s');
    // The Sun pulls harder on the Moon, but both the readout and these
    // edits must use Earth's moving frame. Check the result and undo it.
    await button('Speed').tap();
    const change = page.getByRole('group', { name: 'Change speed' });
    const frame = change.locator('#speed-frame');
    assert.match(await frame.innerText(), /Relative to Earth\s+1\.089 km\/s/);
    assert.equal(await change.locator('ellipse').count(), 4);
    for (const [name, speed, period] of [
      ['Brake', '0.980 km/s', '20.39 days'],
      ['Prograde', '1.198 km/s', '40.97 days'],
    ]) {
      assert.ok((await button(name).innerText()).includes(speed));
      assert.ok((await button(name).innerText()).includes(period));
      if (name === 'Brake') await button(name).tap();
      else await activate(name);
      await frame.getByText(speed).waitFor();
      const readings = page.locator('.inspect dl');
      assert.ok((await readings.innerText()).includes(period));
      assert.equal(await page.locator('.inspect .body-type span').textContent(), 'Elliptical');
      await button('Rewind').tap();
      await frame.getByText('1.089 km/s').waitFor();
    }
    await activate('Focus camera');
    await activate('Close panel');
    await activate('Full system');
    await button('Inspect Saturn').waitFor();
    await activate('View options');
    await activate('Camera');
    await activate('Pluto');
    await button('Show orbit').waitFor();
    await page.getByRole('heading', { name: 'Pluto', exact: true }).waitFor();
    await button('Compare sizes').tap();
    assert.match(await firstBody.textContent(), /Pluto.*2,377 km/);
    assert.match(await secondBody.textContent(), /Charon.*1,212 km/);
    await secondBody.tap();
    await activate('Solar System');
    await activate('Moons');
    await search.fill('Europa');
    await search.press('Enter');
    await firstBody.tap();
    await activate('Solar System');
    await activate('Main belt');
    await search.fill('MPC 52');
    await search.press('Enter');
    await sizes.getByText(/Europa has 10\.27× the diameter and 1,084× the volume of \(52\) Europa/).waitFor();
    assert.ok(await button('Spin').isDisabled());
    await page.keyboard.press('Escape');
    await page.locator('.catalog-compare:focus').waitFor();
    assert.equal(await page.locator('.catalog h2').textContent(), 'Pluto');
    await activate('Pluto & Charon');
    await page.locator('.pair-center').waitFor();
    await page.getByText('Shared center of mass', { exact: true }).waitFor();
    await button('Inspect Charon').waitFor();
    await activate('All 5 moons');
    await page.locator('.pair-center').waitFor({ state: 'hidden' });
    await page.locator('.catalog .choice').filter({ hasText: 'Hydra' }).press('Enter');
    await page.getByRole('heading', { name: 'Hydra', exact: true }).waitFor();
    await activate('Show system');
    await activate('Pluto orbit');
    await activate('Focus camera');
    await activate('Show orbit');
    await activate('Kuiper belt & TNOs');
    await activate('Back');
    await page.locator('.catalog .choice').filter({ hasText: 'TNO moons' }).press('Enter');
    await page.getByRole('searchbox').fill('MK2');
    await page.locator('.catalog .choice').filter({ hasText: 'Makemake' }).press('Enter');
    await page.getByText(/No complete orbital solution/).waitFor();
    await activate('TNO moons');
    await page.getByRole('searchbox').fill('Dysnomia');
    await page.locator('.catalog .choice').filter({ hasText: 'Dysnomia' }).press('Enter');
    await page.getByRole('heading', { name: 'Eris · Dysnomia' }).waitFor();
    await activate('Show Eris orbit');
    await activate('Kuiper belt & TNOs');
    const orbitOrder = page.getByRole('combobox', { name: 'Sort orbits' });
    const topOrbit = page.locator('.catalog .choice').first();
    const beltQuery = page.getByRole('searchbox');
    await orbitOrder.waitFor();
    assert.equal(await topOrbit.locator('.catalog-name').textContent(), 'Pluto');
    // The shortest period belongs to an object well beyond the first page.
    await orbitOrder.selectOption({ label: 'Shortest period' });
    assert.equal(await topOrbit.locator('.catalog-name').textContent(), '459865');
    assert.match(await topOrbit.locator('.catalog-stat').textContent(), /48\.879 yr/);
    await orbitOrder.selectOption({ label: 'Most eccentric' });
    assert.equal(await topOrbit.locator('.catalog-name').textContent(), 'Sedna');
    assert.match(await topOrbit.locator('.catalog-stat').textContent(), /0\.8610/);
    assert.ok(await topOrbit.locator('svg.catalog-shape').isVisible());
    await beltQuery.fill('sedna');
    await topOrbit.filter({ hasText: 'Sedna' }).press('Enter');
    await button('Focus camera').waitFor();
    assert.deepEqual(await page.locator('.catalog-limits b').allTextContents(), ['76.215 AU', '1,020.8 AU']);
    await page.setViewportSize({ width: 480, height: 320 });
    await activate('Kuiper belt & TNOs');
    assert.equal(await beltQuery.inputValue(), 'sedna');
    assert.ok(await topOrbit.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return document.activeElement === el && el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    }));
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(await orbitOrder.locator('option:checked').textContent(), 'Most eccentric');
    await beltQuery.fill('');
    await orbitOrder.selectOption({ label: 'Catalog order' });
    assert.equal(await topOrbit.locator('.catalog-name').textContent(), 'Pluto');
    await activate('Close panel');
    await activate('Full system');
    await button('Inspect Saturn').waitFor();
  },
);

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

async function checkOrbitDrop(page, activate, count) {
  await page.keyboard.press('2');
  const drop = page.getByRole('group', { name: 'Orbit drop preview' });
  const ring = page.locator('.drop-ring');
  const arrows = page.locator('.drop-arrows');
  await page.mouse.move(207, 422);
  await page.mouse.down();
  await drop.getByText('Contact · Sun').waitFor();
  assert.equal(await ring.getAttribute('d'), '');
  // Clear of the Sun, but inside the previous minimum ring radius.
  await page.mouse.move(219, 422);
  await drop.getByText('Radius 4.993').waitFor();
  assert.ok((await ring.getAttribute('d')).startsWith('M219.00,422.00'));
  await page.mouse.move(265, 422);
  await drop.getByText('Orbit ≈ 8.07 s').waitFor();
  assert.match(await drop.textContent(), /Prograde · Sun.*Speed 29\.84/);
  const forward = await arrows.getAttribute('d');
  assert.ok(forward.startsWith('M'));
  await page.keyboard.down('Shift');
  await drop.getByText('Retrograde · Sun').waitFor();
  assert.notEqual(await arrows.getAttribute('d'), forward);
  await page.mouse.up();
  await page.keyboard.up('Shift');
  await count(2);
  await drop.waitFor({ state: 'hidden' });
  assert.ok(await page.locator('.drop-guide').isHidden());
  // The newest planet starts a fresh attempt immediately, even while paused.
  const mission = page.locator('.mission');
  const progress = mission.getByRole('progressbar', { name: 'Orbit around the Sun' });
  await mission.getByText('Aurelia').waitFor();
  assert.equal(await progress.getAttribute('aria-valuetext'), '0 of 360 degrees');
  await page.touchscreen.tap(125, 422);
  await mission.getByText('Kepler').waitFor();
  await activate('Rewind one checkpoint');
  await mission.getByText('Aurelia').waitFor();
  await activate('Rewind one checkpoint');
  await count(1);
  await mission.getByText('Launch a planet').waitFor();
  await activate('Settings');
  await page.getByRole('slider', { name: 'Gravity' }).press('Home');
  await activate('Close panel');
  await page.mouse.move(265, 422);
  await page.mouse.down();
  await drop.getByText('Gravity off · Sun').waitFor();
  assert.equal(await ring.getAttribute('d'), '');
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await drop.waitFor({ state: 'hidden' });
  await count(1);
  await activate('Reset system');
}

async function checkBeltPreview(page, activate, count) {
  await page.keyboard.press('5');
  await page.mouse.move(195, 422);
  await page.mouse.down();
  const belt = page.getByRole('group', { name: 'Asteroid belt preview' });
  await belt.getByText('Center · Sun').waitFor();
  assert.match(await belt.textContent(), /26 asteroids.*Prograde.*6\.2–7\.8 units/);
  const band = page.locator('.belt-band');
  const initial = await band.boundingBox();
  await page.mouse.move(265, 422);
  await page.waitForFunction((width) =>
    document.querySelector('.belt-band').getBoundingClientRect().width > width * 2, initial.width);
  const arrows = page.locator('.belt-arrows');
  const forward = await arrows.getAttribute('d');
  assert.ok(forward.startsWith('M'));
  const positions = () => page.locator('.belt-dot:visible').evaluateAll((dots) =>
    dots.map((dot) => dot.getAttribute('transform')));
  const before = await positions();
  assert.equal(before.length, 26);
  await page.keyboard.down('Shift');
  await belt.getByText('Retrograde').waitFor();
  assert.notEqual(await arrows.getAttribute('d'), forward);
  assert.deepEqual(await positions(), before);
  await count(1);
  await page.mouse.up();
  await page.keyboard.up('Shift');
  await count(27);
  await belt.waitFor({ state: 'hidden' });
  assert.ok(await page.locator('.belt-guide').isHidden());
  await activate('Rewind one checkpoint');
  await count(1);
  await page.keyboard.press('1');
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

// Start from a fresh paused Solar System. Software WebGL can exhaust the
// calendar test's time budget before reaching the sandbox on slower runners.
offlineTest(
  'offline galaxy collision, orbit challenge, screensaver and persistence',
  async ({ page, button, activate, count }) => {
    await button('Skip tour').tap();
    await count(10);
    await button('Play').waitFor();
    await activate('Solar System');
    await page.locator('.scenes .choice').filter({ hasText: 'Galaxy Collision' }).press('Enter');
    await count(2);
    assert.equal(await page.locator('.body-labels button:visible').count(), 0);
    // Tap the upper nucleus in the initial portrait framing, before changing the viewport.
    await page.touchscreen.tap(145, 338);
    await page.locator('.inspect').getByText('Approaching').waitFor();
    await activate('Focus camera');
    await activate('Close panel');
    const disks = page.getByRole('navigation', { name: 'Galaxy Collision disks' });
    const activeDisk = (name) => disks.getByRole('button', { name, pressed: true }).waitFor();
    await activeDisk('Starlight');
    await button('Origins').tap();
    await activeDisk('Origins');
    assert.deepEqual(await disks.locator('.disk-counts [data-disk]').allTextContents(), [
      'A 0 / 2,048', 'B 0 / 2,048',
    ]);
    await activate('Disk A');
    await activeDisk('Disk A');
    // The portrait camera toolbar must leave the disk controls reachable.
    await page.setViewportSize({ width: 320, height: 320 });
    await button('Disk B').tap();
    await activeDisk('Disk B');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForFunction(() => document.querySelector('.canvas-host canvas').clientHeight === 844);
    await activate('Reset system');
    await activeDisk('Starlight');
    await activate('Rewind one checkpoint');
    await activeDisk('Disk B');
    await activate('Starlight');
    await disks.locator('.disk-counts').waitFor({ state: 'hidden' });
    await activate('Galaxy Collision');
    await page.locator('.scenes .choice').filter({ hasText: 'Orbit Challenge' }).press('Enter');
    await count(1);
    await checkOrbitDrop(page, activate, count);
    await checkBeltPreview(page, activate, count);
    // Chrome can synthesize a click over a button revealed by the wake tap.
    const wake = page.locator('.wake-controls');
    const play = await button('Play').boundingBox();
    await page.evaluate(() => {
      window.testingIdle = true;
    });
    // The tour uses the existing renderer even in the offline build. It
    // must not edit the sandbox or pass the waking gesture to its tools.
    const info = page.locator('.tour-caption');
    await activate('Settings');
    await page.getByRole('slider', { name: 'Gravity' }).waitFor();
    await activate('Preferences');
    await page.getByRole('switch', { name: 'Sound effects' }).waitFor();
    const emptyFavorites = page.getByRole('option', { name: 'Favorites · 0' });
    assert.ok(await emptyFavorites.evaluate((option) => option.disabled));
    assert.equal(await button('Screensaver off').getAttribute('aria-pressed'), 'true');
    await activate('Start now');
    await info.waitFor();
    const first = await info.locator('h1').textContent();
    assert.ok(first && (await info.locator('.tour-fact').textContent()).length > 12);
    assert.equal(await page.locator('canvas:not(.hdr-output)').count(), 1);
    assert.ok(await page.locator('.hud').isHidden());
    await page.touchscreen.tap(265, 422);
    await count(1);
    await activate('Start screensaver');
    await info.waitFor();
    assert.notEqual(await info.locator('h1').textContent(), first);
    await page.keyboard.press('Space');
    await button('Play').waitFor();
    await page.evaluate(() => document.activeElement?.blur());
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
    await activate('Rewind one checkpoint');
    await count(1);
    // Hold for a circular launch, then change the forecast without spawning.
    // Use the actual projected target for the orbit we fly and save below.
    await page.mouse.move(265, 422);
    await page.mouse.down();
    const launch = page.getByRole('group', { name: 'Launch preview' });
    const forecast = (name) => launch.getByText(name, { exact: true }).waitFor();
    await forecast('Circular orbit');
    await forecast('Relative to Sun');
    await forecast('Circular 29.84');
    await forecast('Escape 42.2');
    const targets = page.locator('.launch-target:visible');
    assert.equal(await targets.count(), 2);
    const target = await targets.last().boundingBox();
    const ring = await page.locator('.escape-ring').boundingBox();
    assert.ok(ring.y < target.y && target.y < 422);
    await page.mouse.move(224, 422);
    await forecast('Collision course');
    await page.mouse.move(259, 333);
    await forecast('Escape trajectory');
    await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2);
    await forecast('Circular orbit');
    await count(1);
    await page.mouse.up();
    await count(2);
    await launch.waitFor({ state: 'hidden' });
    assert.ok(await page.locator('.launch-guide').isHidden());
    const mission = page.locator('.mission');
    await mission.getByText('Near circular').waitFor();
    await activate('Playback speed');
    await page.locator('.speeds .choice').last().press('Enter');
    await mission.getByText('Orbit complete').waitFor();
    assert.equal(await mission.getByRole('progressbar').getAttribute('aria-valuenow'), '360');
    const lap = await mission.locator('b').textContent();
    assert.ok(Math.abs(parseFloat(lap) - 8.07) < 0.1, lap);
    await activate('Pause');
    await activate('Save and load');
    await activate('Save snapshot');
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
    await activate('Save and load');
    await page.locator('.saved .choice').press('Enter');
    await count(2);
    await button('Try again').waitFor();
    assert.equal(await mission.locator('b').textContent(), lap);
    await activate('Share');
    await page.waitForFunction(() => document.querySelector('[aria-label="Simulation link"]')?.value);
    const code = await page.getByLabel('Simulation link').inputValue();
    assert.ok(code.startsWith('#orbitona='));
    await activate('Close panel');
    await activate('Reset system');
    await count(1);
    await activate('Save and load');
    await page.locator('summary').press('Enter');
    // Also accept a full URL from the previous release.
    await page
      .getByLabel('Snapshot code')
      .fill('https://example.test/' + code.replace('#orbitona=', '#orbita='));
    await activate('Open snapshot');
    await count(2);
    await button('Play').waitFor();
    assert.equal(await mission.locator('b').textContent(), lap);
    // In Explore the portrait camera toolbar normally moves to the center.
    // A square screen needs it to stay beside the dial and its retry button.
    await page.keyboard.press('3');
    await page.setViewportSize({ width: 320, height: 320 });
    await page.waitForFunction(() => document.querySelector('.canvas-host canvas').clientHeight === 320);
    const dial = await mission.boundingBox();
    assert.ok(dial.x + dial.width <= (await page.locator('.zoom').boundingBox()).x);
    await button('Try again').tap();
    await count(1);
    await page.setViewportSize({ width: 390, height: 844 });
    // Starting a fresh tour gives us a featured subject with an explorer.
    // Moving the mouse towards its caption must leave the name tappable.
    await page.evaluate(() => localStorage.removeItem('orbitona.tour.v1'));
    await page.reload();
    await count(10);
    await activate('Start screensaver');
    const name = page.locator('.tour-info:not([inert]) .tour-explore');
    await name.waitFor();
    const subject = await name.textContent();
    // Swipe on the name itself. Its synthetic click must not open the
    // explorer. A swipe back on the background must not wake the sandbox.
    const touch = await page.context().newCDPSession(page);
    const swipe = async (x, y, dx) => {
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx, y }] });
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    const label = await name.boundingBox();
    await swipe(label.x + label.width - 12, label.y + label.height / 2, -80);
    await page.waitForFunction((first) => {
      const current = document.querySelector('.tour-info:not([inert]) .tour-explore');
      return current && current.textContent !== first;
    }, subject);
    await swipe(90, 370, 160);
    await name.filter({ hasText: subject }).waitFor();
    assert.equal(await name.textContent(), subject);
    await touch.detach();
    await name.hover();
    await name.tap();
    await info.waitFor({ state: 'detached' });
    await page.getByRole('heading', { name: subject, exact: true }).waitFor();
  },
);
