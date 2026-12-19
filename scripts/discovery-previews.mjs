// Run from the project root with Node 24 and Chrome. The gallery uses the
// actual flyby renderer so its colors, textures and star fields stay in sync.
// Pass --postcards to render the public JPEG chat previews instead.
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { basename, delimiter, join } from 'node:path';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const postcards = process.argv.includes('--postcards');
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
        import { discoveryIds, getTourCatalog, destinationLabel } from '/src/engine/tourCatalog.ts';
        import { DiscoveryScene } from '/src/engine/tourScene.ts';
        import { credit } from '/src/engine/postcard.ts';
        import { postcardPath } from '/src/engine/postcardShare.ts';
        import '@fontsource-variable/plus-jakarta-sans';
        import '@fontsource-variable/space-grotesk';
        const renderer = new WebGLRenderer({ antialias: true });
        renderer.toneMapping = ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.15;
        const stops = discoveryIds.map((id) => getTourCatalog().find((d) => d.id === id));
        window.flybys = { scene: new DiscoveryScene(renderer), stops, credit, postcardPath, destinationLabel };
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
  const images = await page.evaluate(async (postcards) => {
    const { scene, stops, credit, postcardPath, destinationLabel } = window.flybys;
    async function capture(stop, width, height, seconds = 0) {
      scene.show(stop, seconds);
      const start = performance.now();
      let frame;
      while (!(frame = scene.capture(width, height))) {
        if (performance.now() - start > 30000) throw Error('Textures unavailable for ' + stop.title);
        await new Promise(requestAnimationFrame);
      }
      return createImageBitmap(frame);
    }

    if (postcards) {
      const logo = new Image();
      logo.src = '/orbitona.svg';
      await Promise.all([
        logo.decode(),
        document.fonts.load('600 84px "Space Grotesk Variable"'),
        document.fonts.load('500 20px "Plus Jakarta Sans Variable"', 'Orbitona · Artist’s impression'),
      ]);
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 630;
      const { width: w, height: h } = canvas;
      const ctx = canvas.getContext('2d', { alpha: false });
      ctx.imageSmoothingQuality = 'high';
      const images = [];
      for (const stop of stops) {
        // Shift the optical axis right to leave room for the title. Moon
        // and twin-sun flybys look over a horizon near the middle instead.
        const twin = stop.planet?.circumbinary;
        const width = twin ? 1640 : stop.kind === 'moon' ? 1530 : 1290;
        const height = twin ? 740 : h;
        // Supersample so thin rings and bright limbs stay smooth.
        const image = await capture(stop, width * 2, height * 2, twin ? 58 : 0);
        ctx.drawImage(image, 0, h - height, width, height);
        if (twin) {
          // Lift the planet's night side without clipping either star.
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          ctx.globalAlpha = 0.8;
          ctx.drawImage(image, 0, h - height, width, height);
          ctx.restore();
        }
        image.close();
        const corner = ctx.createRadialGradient(0, h, 0, 0, h, 840);
        corner.addColorStop(0, '#020611ed');
        corner.addColorStop(0.5, '#020611aa');
        corner.addColorStop(1, '#02061100');
        ctx.fillStyle = corner;
        ctx.fillRect(0, 0, w, h);
        const footer = ctx.createLinearGradient(0, h - 100, 0, h);
        footer.addColorStop(0, '#0000');
        footer.addColorStop(1, '#000e');
        ctx.fillStyle = footer;
        ctx.fillRect(0, h - 100, w, 100);
        ctx.fillStyle = '#f7f9ff';
        ctx.drawImage(logo, 54, 44, 58, 58);
        ctx.font = '650 30px "Space Grotesk Variable"';
        ctx.letterSpacing = '4px';
        ctx.fillText('ORBITONA', 130, 84);
        ctx.letterSpacing = '0px';
        ctx.fillStyle = '#ffc17e';
        ctx.font = '600 20px "Plus Jakarta Sans Variable"';
        ctx.fillText(destinationLabel(stop), 56, 428);
        ctx.fillStyle = '#fcfcff';
        ctx.font = '600 84px "Space Grotesk Variable"';
        const size = 84 * Math.min(1, 580 / ctx.measureText(stop.title).width);
        ctx.font = '600 ' + size + 'px "Space Grotesk Variable"';
        ctx.fillText(stop.title, 52, 521);
        ctx.fillStyle = '#ced6e4';
        ctx.font = '500 14px "Plus Jakarta Sans Variable"';
        ctx.textAlign = 'right';
        ctx.fillText(credit(stop), w - 40, h - 30);
        ctx.textAlign = 'left';
        images.push([postcardPath(stop.id), canvas.toDataURL('image/jpeg', 0.88)]);
      }
      scene.dispose();
      return images;
    }

    const width = 320;
    const height = 200;
    const columns = 4;
    const sheet = new OffscreenCanvas(width * columns, height * Math.ceil(stops.length / columns));
    const ctx = sheet.getContext('2d', { alpha: false });
    ctx.imageSmoothingQuality = 'high';
    for (const [i, stop] of stops.entries()) {
      // The landscape flyby leaves room on the left for its caption.
      // Render a wider field, then crop around the optical axis instead.
      const image = await capture(stop, 1040, height * 2);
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
  }, postcards);
  if (errors.length) throw Error(errors.join('\n'));
  if (postcards) {
    await mkdir('public/postcards', { recursive: true });
    for (const [path, data] of images) {
      if (!data.startsWith('data:image/jpeg;base64,')) throw Error('This browser cannot export JPEG');
      const file = 'public/postcards/' + basename(path) + '.jpg';
      const jpeg = Buffer.from(data.split(',')[1], 'base64');
      await writeFile(file, jpeg);
      console.log('Rendered ' + file + ' (' + jpeg.length + ' bytes)');
    }
  } else {
    await writeFile('src/maps/discoveries.webp', Buffer.from(images));
    console.log('Rendered src/maps/discoveries.webp (' + images.length + ' bytes)');
  }
} finally {
  await Promise.all([browser?.close(), server.close()]);
}
