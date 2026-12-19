// Run from the project root with Node 24 and Chrome. The gallery uses the
// actual flyby renderer so its colors, textures and star fields stay in sync.
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { delimiter, join } from 'node:path';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const chrome = process.env.CHROME_BIN ?? process.env.PATH.split(delimiter)
  .flatMap((dir) => ['google-chrome', 'chromium', 'chromium-browser'].map((name) => join(dir, name)))
  .find(existsSync);

// Serve only the flyby dependencies, without mounting the simulator.
const server = await createServer({
  configFile: false,
  server: { hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  plugins: [{
    name: 'discovery-previews',
    transformIndexHtml: {
      order: 'pre',
      handler: () => `<link rel="icon" href="data:,"><script type="module">
        import { WebGLRenderer, ACESFilmicToneMapping } from 'three';
        import { discoveryIds, getTourCatalog } from '/src/engine/tourCatalog.ts';
        import { DiscoveryScene } from '/src/engine/tourScene.ts';
        const renderer = new WebGLRenderer({ antialias: true });
        renderer.toneMapping = ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.15;
        const stops = discoveryIds.map((id) => getTourCatalog().find((d) => d.id === id));
        window.flybys = { scene: new DiscoveryScene(renderer), stops };
      </script>`,
    },
  }],
});

let browser;
try {
  // Let the OS assign an unused loopback port alongside any running dev server.
  const listening = once(server.httpServer, 'listening');
  server.httpServer.listen(0, '127.0.0.1');
  await listening;
  browser = await chromium.launch({
    ...(chrome ? { executablePath: chrome } : { channel: 'chrome' }),
    args: ['--enable-unsafe-swiftshader'],
  });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (event) => {
    if (event.type() === 'error') errors.push(event.text());
  });
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port);
  const webp = await page.evaluate(async () => {
    const { scene, stops } = window.flybys;
    const width = 320;
    const height = 200;
    const columns = 4;
    const sheet = new OffscreenCanvas(width * columns, height * Math.ceil(stops.length / columns));
    const ctx = sheet.getContext('2d', { alpha: false });
    ctx.imageSmoothingQuality = 'high';
    for (const [i, stop] of stops.entries()) {
      scene.show(stop);
      const start = performance.now();
      let frame;
      // The landscape flyby leaves room on the left for its caption.
      // Render a wider field, then crop around the optical axis instead.
      while (!(frame = scene.capture(1040, height * 2))) {
        if (performance.now() - start > 30000) throw Error('Textures unavailable for ' + stop.title);
        await new Promise(requestAnimationFrame);
      }
      const image = await createImageBitmap(frame);
      const horizon = stop.kind === 'moon' || stop.planet?.circumbinary;
      const center = horizon ? 0.56 : stop.solarIndex === 6 ? 0.61 : 0.66;
      const x = Math.round(center * image.width - width);
      ctx.drawImage(
        image, x, 0, width * 2, height * 2,
        i % columns * width, Math.floor(i / columns) * height, width, height,
      );
      image.close();
    }
    scene.dispose();
    const blob = await sheet.convertToBlob({ type: 'image/webp', quality: 0.83 });
    if (blob.type !== 'image/webp') throw Error('This browser cannot export WebP');
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  });
  if (errors.length) throw Error(errors.join('\n'));
  await writeFile('src/maps/discoveries.webp', Buffer.from(webp));
  console.log('Rendered src/maps/discoveries.webp (' + webp.length + ' bytes)');
} finally {
  await Promise.all([browser?.close(), server.close()]);
}
