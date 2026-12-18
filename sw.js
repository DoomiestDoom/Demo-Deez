const scope = self.registration.scope;
const prefix = 'orbita:' + scope + ':';
const version = prefix + '48b8c8adf4a5f7ad7e93';
const files = {
  "Orbita.html": "sha256-6T4sriM/6DsGaZ5URKmk04x0X5nDzMiHUk0GvDhZth4=",
  "THIRD-PARTY-NOTICES.txt": "sha256-TmE0Eb3yR858l2yCzpZ3TsY9wqzm1ChibVcFfCv/h9E=",
  "assets/2k_earth_daymap-DKLT2WuX.jpg": "sha256-dn7h3G6zgCaZv8z28mSID4rNC4DeMZHNJJhP4nmwe3w=",
  "assets/2k_jupiter-CEiO5JSj.jpg": "sha256-sPBNAFNQJSY2sOM5b8WSVIy9npEmsmnTLVxqvUsOTys=",
  "assets/2k_mars-BX2JGd6W.jpg": "sha256-LRh/PnepjqqM6l9MxyL2M8Ei7xcLnpSs5rX7bLw/jgE=",
  "assets/2k_mercury-lhhbYhEJ.jpg": "sha256-WlyAYH9kNJa6yaYx5xlX3vNe14iJXxi2eKyEnCs45Io=",
  "assets/2k_neptune-CRPHsRry.jpg": "sha256-y0LqgnCXQdKLCvRNiyg8vG29DFIafw4eHgEK3gCXffY=",
  "assets/2k_saturn-BOztX_Vf.jpg": "sha256-VKkAypv3q2LnD4YoUnWavfNC5tZDapWi/p69trzTu6w=",
  "assets/2k_uranus-QU9XKwEw.jpg": "sha256-0VI51G+C0+oT0rJgtbKbKjgvQvKRba4GlNA4exIEoJ0=",
  "assets/2k_venus_atmosphere-gS8AudbJ.jpg": "sha256-IlASrUkRcwYFxOGJyio79nT85QzEiqtBArk2tH1pkaw=",
  "assets/catalog-data-S6zggUe0.js": "sha256-uvVJdWaWZTzm4dxYVB87KnnQHkXATbqoShGHqjHaDjE=",
  "assets/epochs-G-U1xvQ2.js": "sha256-sic5/q61qWO4JmsaBRj4mOS2ce9CO3pZVSam/4s9/Pw=",
  "assets/index-DSd-Uzpd.js": "sha256-0rKU/7EtGjDMFicINFcR9RS3rwGgc5wvmQGb+1FnuSY=",
  "assets/index-DZ3W91gs.css": "sha256-t1e+fhqHovFPiVzxyuUTL3HkTS30W872KlQX11ihJN8=",
  "assets/jetbrains-mono-cyrillic-wght-normal-D73BlboJ.woff2": "sha256-0nRgTEB1f5jwffYjqLj7UZRQim+k9UE6ehB/CeO3RSo=",
  "assets/jetbrains-mono-greek-wght-normal-Bw9x6K1M.woff2": "sha256-7oYxmAd/MJP/qBwHJYHMS9YIoE5gqKnAuEY5bOTxQQk=",
  "assets/jetbrains-mono-latin-ext-wght-normal-DBQx-q_a.woff2": "sha256-eb/aubpGfibupBIubyVn4YjdigmoxzDVAfxIfEq5nG4=",
  "assets/jetbrains-mono-latin-wght-normal-B9CIFXIH.woff2": "sha256-GL5FJyS/3CNsB0ypSiSaf0GoZ1LH0EqyWM6e1WUfan4=",
  "assets/jetbrains-mono-vietnamese-wght-normal-Bt-aOZkq.woff2": "sha256-Ioh5Xaid2X5kiVS5biK0UBvYXfxFMmRGCyUviItYLKI=",
  "assets/lroc_color_2k-CuNckXFP.jpg": "sha256-9xMKGCJoH6dRLX3P1A24wQubpPBnd5EDSGmCYO16IXA=",
  "assets/plus-jakarta-sans-latin-ext-wght-normal-DmpS2jIq.woff2": "sha256-OOO4/YBFBI6zEdkBcKRCntLI9AWFLcPZG1r4RSdYcD8=",
  "assets/plus-jakarta-sans-latin-wght-normal-eXO_dkmS.woff2": "sha256-FT/IW3Api+6x1hpfcjMxZJ5/I7t3MCpm5hyz4vvbXnk=",
  "assets/plus-jakarta-sans-vietnamese-wght-normal-qRpaaN48.woff2": "sha256-snXRJYYB3aJA/GodSmytVuaR2Jj1zfGw5P1soAItjkA=",
  "assets/space-grotesk-latin-ext-wght-normal-D9tNdqV9.woff2": "sha256-lS3dtF0vlvccvzt/UQskN5r8PInqAvz4nTd7RdYsAWY=",
  "assets/space-grotesk-latin-wght-normal-BhU9QXUp.woff2": "sha256-BkCJBHb8EZirTeVx+2WN5EPE2FtmRm7AlTSoc3qxzp0=",
  "assets/space-grotesk-vietnamese-wght-normal-D0rl6rjA.woff2": "sha256-iJXj1JglEov6UjjkyW6bQy16Pa2+XBfGCBJnOYMF3HE=",
  "assets/three-core-CepxVBhy.js": "sha256-jDU+pdOk3WgP6y7KNybEIRQzsbHX+UVqhXB+lZOMVWs=",
  "assets/three-renderer-Cx9CdcOj.js": "sha256-e4QE7K0aq1y52gSvvZ0idu0c/ZHooMg+O7SZRY8cZM0=",
  "assets/ui-DJZ-Qwaa.css": "sha256-qI2nsiGSxcuYhpNlgCOmq1/510sejUEhVnDsBWVKq5g=",
  "assets/ui-yMFe04K0.js": "sha256-hgZwoKvKp86xbawfI+kIo64NZQsrMT+RwYvQpGFJ/pM=",
  "icons/apple-touch-icon.png": "sha256-iYbIESqIq573OTY2lDk9pxU57CT1d/XogoFnWH99LZ0=",
  "icons/orbita-192.png": "sha256-aIlPa+F0VXZWnLT9gLYoVnUjfhV+vrmUt+gDqVknmLM=",
  "icons/orbita-512-maskable.png": "sha256-ZvAibs7LVpJwcQEjEFTlbnO5kOct66Hxi8WGz7MQwgE=",
  "icons/orbita-512.png": "sha256-928jGLdDkXDRildh0+mduNyFUdy14jWVe5tNjF3MvRo=",
  "index.html": "sha256-7+N4alfCKcWSKHdp/0GUA00LywHY+rrJjBwLREpfL6c=",
  "manifest.webmanifest": "sha256-SmQFPCycy7yYFAQTyLBwA+LJ+HvLPlJHvhYCf9HQ3iM=",
  "orbita.svg": "sha256-ErrcIHr7DoBlalrxfm2Bn5iF+ZrgDfAsGqmxylX+gTo="
};
const assets = new Map(Object.entries(files).map(([path, hash]) => [new URL(path, scope).href, hash]));

self.addEventListener('install', event => {
  const requests = [...assets].map(([url, integrity]) => new Request(url, { cache: 'reload', integrity }));
  event.waitUntil(caches.open(version).then(cache => cache.addAll(requests)));
});

// Wait for older tabs to close before retiring their assets. Other projects
// hosted on the same github.io origin have independent cache namespaces.
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(key => key.startsWith(prefix) && key !== version).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  url.search = url.hash = '';
  if (url.href === scope) url.pathname += 'index.html';
  if (!assets.has(url.href)) return;

  event.respondWith((async () => {
    // Check for a new release on launch. Content-hashed assets are immutable.
    if (!url.href.startsWith(scope + 'assets/')) {
      try {
        const response = await fetch(request, { cache: 'no-cache' });
        if (response.ok) return response;
      } catch { /* The precached response also works without a network. */ }
    }
    const cache = await caches.open(version);
    return (await cache.match(url.href)) || fetch(request);
  })());
});
