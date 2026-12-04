// The app's icons (HANDOVER §24): every page links favicon.ico, icon.png and apple-icon.png, the web
// manifest lists the home-screen icons in the sizes it says (one of them maskable), and each of them
// is the owner's logo (public/icons/app-logo.png: orange, pink, green and purple on white). Offline.
const { chromium } = require('playwright');
const base = 'http://localhost:3100';
const check = (label, ok, detail = '') => { console.log(ok ? 'PASS' : 'FAIL', label, detail); if (!ok) process.exitCode = 1; };
// The logo's four shapes: where to look (fractions of the picture) and the colour there.
const SHAPES = [[0.17, 0.27, [253, 153, 95]], [0.75, 0.27, [232, 95, 253]], [0.26, 0.72, [104, 237, 126]], [0.72, 0.72, [143, 95, 253]]];
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  // A picture's size, its colour at the four shapes and in the corner (the background), read in the browser that will show it.
  const look = (src, zoom = 1) => page.evaluate(async ({ src, zoom, spots }) => {
    const res = await fetch(src);
    const bitmap = await createImageBitmap(await res.blob()).catch(() => null);
    if (!bitmap) return { status: res.status, w: 0, h: 0, colours: [], corner: [] };
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height); const ctx = canvas.getContext('2d'); ctx.drawImage(bitmap, 0, 0);
    // zoom: the maskable icon has the logo smaller around the centre.
    const at = (f) => Math.round(bitmap.width * (0.5 + (f - 0.5) * zoom));
    const colour = (x, y) => Array.from(ctx.getImageData(x, y, 1, 1).data.slice(0, 3));
    return { status: res.status, w: bitmap.width, h: bitmap.height, colours: spots.map(([x, y]) => colour(at(x), at(y))), corner: colour(0, 0) };
  }, { src, zoom, spots: SHAPES });
  // The logo: its four colours in their places, on white (the first one the owner sent was on black).
  const isLogo = (seen) => seen.colours.length === 4 && seen.colours.every((c, i) => c.every((v, k) => Math.abs(v - SHAPES[i][2][k]) <= 12)) && seen.corner.every((v) => v >= 243);

  for (const path of ['/', '/play?hold=1', '/result', '/result/explain', '/card', '/card/mine', '/scan', '/cards', '/c']) {
    await page.goto(base + path, { waitUntil: 'domcontentloaded' });
    // The <head> is read once it has settled: a page that sends the player on (no result yet → start) swaps its tags on the way.
    const read = () => page.evaluate(() => Array.from(document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"], link[rel="manifest"]'), (l) => ({ rel: l.rel, href: l.getAttribute('href'), sizes: l.getAttribute('sizes') }))).catch(() => []);
    let all = [];
    for (let i = 0, same = 0; i < 40 && same < 4; i++) {
      const now = await read();
      same = now.length === 4 && JSON.stringify(now) === JSON.stringify(all) ? same + 1 : 0;
      all = now; await page.waitForTimeout(100);
    }
    const links = all.filter((l) => l.rel !== 'manifest');
    const names = links.map((l) => `${l.rel} ${l.href.split('?')[0]} ${l.sizes}`).sort().join(' · ');
    check(`${path}: tab icons and the iOS home-screen icon are linked`, names === 'apple-touch-icon /apple-icon.png 180x180 · icon /favicon.ico 48x48 · icon /icon.png 96x96', names);
    check(`${path}: the manifest is linked`, all.filter((l) => l.rel === 'manifest' && l.href.startsWith('/manifest.webmanifest')).length === 1);
    if (path !== '/') continue;
    for (const l of links) {
      const seen = await look(l.href);
      check(`${l.href.split('?')[0]} is the logo, ${l.sizes}`, seen.status === 200 && `${seen.w}x${seen.h}` === l.sizes && isLogo(seen), `${seen.w}×${seen.h} ${JSON.stringify(seen.colours)} on ${JSON.stringify(seen.corner)}`);
    }
  }

  await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
  const manifest = await page.evaluate(async () => (await fetch('/manifest.webmanifest')).json());
  check('the manifest has 192 and 512 icons and a maskable one', ['192x192 any', '512x512 any', '512x512 maskable'].every((want) => manifest.icons.some((i) => `${i.sizes} ${i.purpose}` === want)), JSON.stringify(manifest.icons.map((i) => `${i.sizes} ${i.purpose}`)));
  let inner = 1;
  for (const icon of manifest.icons) {
    if (icon.purpose === 'maskable') {
      // How far from the centre something is drawn in it (anything that is not the colour of the corner, the logo's background).
      inner = await page.evaluate(async (src) => {
        const bitmap = await createImageBitmap(await (await fetch(src)).blob());
        const canvas = new OffscreenCanvas(bitmap.width, bitmap.height); const ctx = canvas.getContext('2d'); ctx.drawImage(bitmap, 0, 0);
        const { data, width, height } = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
        let far = 0;
        for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
          const i = (y * width + x) * 4;
          if (Math.max(Math.abs(data[i] - data[0]), Math.abs(data[i + 1] - data[1]), Math.abs(data[i + 2] - data[2])) > 24) far = Math.max(far, Math.hypot(x - (width - 1) / 2, y - (height - 1) / 2));
        }
        return far / width;
      }, icon.src);
      check(`${icon.src}: everything drawn is inside the circle no mask cuts (40 % of the icon)`, inner > 0.3 && inner <= 0.4, inner.toFixed(3));
    }
    // The logo itself reaches 0.575 of its width from the centre (build-icons.py prints it).
    const seen = await look(icon.src, icon.purpose === 'maskable' ? inner / 0.575 : 1);
    check(`${icon.src} is the logo, ${icon.sizes} (${icon.purpose})`, seen.status === 200 && `${seen.w}x${seen.h}` === icon.sizes && isLogo(seen), `${seen.w}×${seen.h} ${JSON.stringify(seen.colours)} on ${JSON.stringify(seen.corner)}`);
  }
  const source = await look('/icons/app-logo.png');
  check('the logo the icons are made from is served as it was handed over (684×684)', source.status === 200 && source.w === 684 && source.h === 684 && isLogo(source), `${source.w}×${source.h} on ${JSON.stringify(source.corner)}`);
  await browser.close();
})();
