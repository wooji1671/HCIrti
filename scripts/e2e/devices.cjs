// Every page on a matrix of phone, foldable, tablet and desktop viewports:
// layout checks (the frame is centred, nothing overflows sideways, the stage
// survives the on-screen keyboard and a pinch-zoom). Offline: the store is
// injected. Devices are checked side by side, and no pictures are taken unless
// asked for, so the whole matrix takes a couple of minutes.
// Usage: node scripts/e2e/devices.cjs [outDir] [--pages=card,my-card] [--quick] [--only=<device substring>] [--shots] [--jobs=N]
//   (server on :3100)
//   --pages=a,b  only these pages (names in PAGES below): what to run after changing a page
//   --quick      six devices that span the extremes instead of all sixteen
//   --shots      also save a screenshot of every page and one contact sheet per page (slow)
//   --jobs=N     devices checked at the same time (default: the cores, 4 at most)
//
// The sizes are CSS px of the page area. "browser" rows are a tab with the
// browser's bars showing (the squattest the page gets); "app" rows are the
// whole screen (home-screen app, in-app browsers that hide their bars) with
// the notch / home-indicator insets the OS reports.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { fillPrompts } = require('./prompts.cjs');
const base = process.env.BASE || 'http://localhost:3100';
const args = process.argv.slice(2);
const out = args.find((a) => !a.startsWith('--')) || 'scripts/e2e/out/devices';
const flag = (name) => (args.find((a) => a.startsWith(`--${name}=`)) || '').slice(name.length + 3);
const only = flag('only').toLowerCase();
const onlyPages = flag('pages').split(',').map((p) => p.trim()).filter(Boolean);
const quick = args.includes('--quick');
const shots = args.includes('--shots');
const jobs = Math.max(1, Number(flag('jobs')) || Math.min(4, require('os').cpus().length));

const FRAME = { w: 402, h: 874 };
/** [name, width, height, safe-area insets (top, right, bottom, left)] */
const DEVICES = [
  ['iPhone 17 · Safari', 402, 681],
  ['iPhone 17 Pro Max · Safari', 440, 763],
  ['iPhone 16 · Chrome', 393, 659],
  ['iPhone X · Safari', 375, 635],
  ['iPhone SE · Safari', 375, 553],
  ['Galaxy S26 · Chrome', 360, 704],
  ['Galaxy S26 Ultra · Chrome', 412, 815],
  ['Galaxy Z Flip 7 · Chrome', 360, 764],
  ['Galaxy Z Flip 7 cover', 474, 448],
  ['Galaxy Z Fold 7 open', 984, 1016],
  ['iPhone 17 · app', 402, 874, [62, 0, 34, 0]],
  ['iPhone X · app', 375, 812, [44, 0, 34, 0]],
  ['Galaxy Z Flip 6 · app', 360, 880, [32, 0, 24, 0]],
  ['iPhone 17 · landscape', 874, 340, [0, 62, 21, 62]],
  ['iPad Mini', 768, 1024],
  ['Desktop', 1440, 900],
].map(([name, w, h, safe]) => ({ name, w, h, safe: safe || [0, 0, 0, 0], slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-') }));
/** --quick: the reference phone, the squattest and the narrowest ones, one with insets, the cover screen (under the 0.55 floor) and a wide screen. */
const QUICK = ['iPhone 17 · Safari', 'iPhone SE · Safari', 'Galaxy S26 · Chrome', 'iPhone 17 · app', 'Galaxy Z Flip 7 cover', 'Desktop'];

// Answers up to (not including) each chapter, so resuming there is valid (as in screens.cjs).
const Q = [['1', 'q-tablets', 'tv'], ['2', 'q-coauthor', 'i'], ['3', 'q-reading-group', 'n'], ['4', 'q-next-topic', 't'], ['5', 'q-ai', 's'], ['6', 'q-call', 'sv'], ['7', 'q-dinner', 'nv'], ['9', 'q-poster', 'ts'], ['10', 'q-bad-paper', 's'], ['11', 'q-dinner-table', 'tn'], ['12', 'q-good-paper', 'x']];
const answersBefore = (id) => Object.fromEntries(Q.filter(([ch]) => Number(ch) < Number(id.split('-')[0])).map(([, q, a]) => [q, a]));
const playState = (id) => ({ name: '(Name)', accountId: null, token: null, currentSceneId: id, answers: answersBefore(id), typeCode: null, startedAt: 1 });

const KEY = 'hcirti.game.v4';
const results = [];
const check = (label, ok, detail = '') => { results.push({ label, ok, detail }); if (!ok) { console.log('FAIL', label, detail); process.exitCode = 1; } };
const near = (a, b, tol = 1.5) => Math.abs(a - b) <= tol;

/** The finished game with a card and eight collected cards: made once through the app itself. */
async function seed(browser) {
  const ctx = await browser.newContext({ viewport: { width: FRAME.w, height: FRAME.h }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' }); await page.waitForTimeout(600);
  const box = await page.getByRole('button', { name: 'START' }).boundingBox();
  for (let i = 0; i < 5; i++) { await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(120); }
  await page.waitForURL('**/result', { timeout: 10000 });
  await page.goto(base + '/card', { waitUntil: 'networkidle' }); await page.waitForTimeout(500);
  await page.getByPlaceholder('University HCI Lab').fill('Next Interface Lab');
  await page.getByPlaceholder('jane@university.edu').fill('tester@example.org');
  // Two answers and a submission: a full back for /card/mine.
  await fillPrompts(page);
  await page.getByRole('button', { name: /create my card/i }).click();
  await page.waitForURL('**/card/mine', { timeout: 10000 }); await page.waitForTimeout(400);
  const state = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).state, KEY);
  await ctx.close();
  return state;
}

/** Where the 402-wide frame and the page ended up. */
const measure = (page) => page.evaluate(() => {
  const frame = document.querySelector('[data-stage-frame]') || document.querySelector('.pixel.absolute');
  const r = frame ? frame.getBoundingClientRect() : null;
  const root = document.documentElement;
  const bg = (el) => getComputedStyle(el).backgroundColor;
  const stage = frame ? frame.closest('[data-stage]') || frame.parentElement.parentElement : null;
  const win = document.querySelector('.stage-window');
  const wr = win ? win.getBoundingClientRect() : null;
  return {
    vw: root.clientWidth, vh: root.clientHeight, iw: innerWidth, ih: innerHeight,
    scrollW: root.scrollWidth, scrollH: root.scrollHeight, scrollY,
    frame: r && { x: r.left, y: r.top + scrollY, w: r.width, h: r.height, scale: r.width / 402 },
    scene: wr && { x: wr.left, w: wr.width },
    bodyBg: bg(document.body), htmlBg: bg(root), stageBg: stage ? bg(stage) : null,
  };
});

async function open(browser, device, state, route, quirk) {
  const ctx = await browser.newContext({ viewport: { width: device.w, height: device.h }, deviceScaleFactor: 2, hasTouch: true, isMobile: device.w < 1200 });
  if (quirk) await ctx.addInitScript(quirk.script, quirk.arg);
  if (state) await ctx.addInitScript(([k, s]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ state: s, version: 0 })); }, [KEY, state]);
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  const cdp = await ctx.newCDPSession(page);
  const [top, right, bottom, left] = device.safe;
  if (top || right || bottom || left) await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, right, bottom, left } }).catch(() => {});
  await page.goto(base + route, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  return { ctx, page, cdp, errors };
}

/**
 * What <Stage> should do with a screen (independent of the CSS that does it, globals.css `.stage`):
 * "screen" shows the whole frame, "bleed" fits the height and may lose 16 frame px per side,
 * "page" fills a phone's width (wider screens: a 1:1 column, or the screen's height if larger).
 * Nothing shrinks below 0.55 (it scrolls instead).
 */
function expectedScale(kind, device) {
  const w = device.w - device.safe[1] - device.safe[3], h = device.h - device.safe[0] - device.safe[2];
  const byW = w / FRAME.w, byH = h / FRAME.h, floor = Math.min(byW, 0.55);
  if (kind === 'page') return device.w <= 520 ? byW : Math.min(byW, Math.max(1, byH));
  if (kind === 'bleed') return Math.max(Math.min(byH, w / (FRAME.w - 32)), floor);
  return Math.max(Math.min(byW, byH), floor);
}

/** [page name, route, state for the store, stage kind] */
const PAGES = (full) => [
  ['start', '/', null, 'screen'],
  ['play-1-3', '/play?hold=1', playState('1-3'), 'bleed'],
  ['play-6-2', '/play?hold=1', playState('6-2'), 'bleed'],
  ['result', '/result', full, 'page'],
  ['explain', '/result/explain', full, 'page'],
  ['card', '/card', full, 'page'],
  ['my-card', '/card/mine', full, 'page'],
  ['collection', '/cards', full, 'page'],
  ['collection-empty', '/cards', { ...full, collected: [] }, 'page'],
  ['scan', '/scan', full, 'page'],
  ['shared-card', null, full, 'page'],
];

(async () => {
  const started = Date.now();
  const known = PAGES({}).map((p) => p[0]);
  const unknown = onlyPages.filter((p) => !known.includes(p));
  if (unknown.length) { console.error(`unknown page ${unknown.join(', ')}; the pages are: ${known.join(', ')}`); process.exit(2); }
  /** Whether a page is part of this run (all of them without --pages). */
  const wanted = (name) => !onlyPages.length || onlyPages.includes(name);
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const full = await seed(browser);
  const firstCard = full.collected[0];
  const sharedRoute = firstCard.ref.kind === 'id' ? `/c?id=${firstCard.ref.id}` : `/c#${firstCard.ref.hash}`;
  const pages = PAGES(full).map(([name, route, state, kind]) => [name, route || sharedRoute, state, kind]).filter((p) => wanted(p[0]));
  const devices = DEVICES.filter((d) => (!quick || QUICK.includes(d.name)) && (!only || d.name.toLowerCase().includes(only)));
  const report = [];

  /** Every page on one device. */
  async function eachPage(device) {
    const [top, right, bottom, left] = device.safe;
    for (const [name, route, state, kind] of pages) {
      const { ctx, page, errors } = await open(browser, device, state, route);
      const m = await measure(page);
      report.push({ device: device.name, page: name, ...m });
      const id = `${device.name} / ${name}`;
      check(`${id}: no page errors`, errors.length === 0, errors.join(' | '));
      check(`${id}: a stage is drawn`, !!m.frame);
      if (m.frame) {
        // The measured width, so a desktop scrollbar counts as it does for the page.
        const safeW = m.vw - right - left, safeH = device.h - top - bottom;
        const want = expectedScale(kind, device);
        check(`${id}: scale`, near(m.frame.scale, want, 0.004), `${m.frame.scale.toFixed(3)}, expected ${want.toFixed(3)}`);
        check(`${id}: no sideways overflow`, m.scrollW <= m.vw, `scrollWidth ${m.scrollW} > ${m.vw}`);
        const centre = m.frame.x + m.frame.w / 2, safeCentre = left + safeW / 2;
        check(`${id}: frame centred in the safe area`, near(centre, safeCentre), `centre ${centre.toFixed(1)} vs ${safeCentre}`);
        check(`${id}: page colour reaches the screen edges`, m.bodyBg === m.stageBg && m.htmlBg === m.stageBg, `stage ${m.stageBg}, body ${m.bodyBg}, html ${m.htmlBg}`);
        // Play screens may lose BLEED_MAX_CROP (16) frame px at each side; every other page shows the whole width.
        check(`${id}: frame fits the safe width`, m.frame.w <= safeW + (kind === 'bleed' ? 32 * m.frame.scale : 0) + 1, `frame ${m.frame.w.toFixed(1)} in ${safeW}`);
        check(`${id}: frame starts inside the safe area`, m.frame.y >= top - 1, `top ${m.frame.y.toFixed(1)} < ${top}`);
        if (kind === 'page') check(`${id}: a page starts at the top`, near(m.frame.y, top), `top ${m.frame.y.toFixed(1)}, safe area from ${top}`);
        // A screen is all there at once, unless the device is so squat that the 0.55 floor makes it scroll.
        else if (want * FRAME.h <= safeH + 0.5) check(`${id}: one screen, no scrolling`, m.scrollH <= m.vh + 1 && m.frame.y + m.frame.h <= device.h - bottom + 1, `page ${m.scrollH} / ${m.vh}, frame ends ${(m.frame.y + m.frame.h).toFixed(1)}`);
        else check(`${id}: too squat for one screen, so it scrolls`, m.scrollH > m.vh, `page ${m.scrollH} / ${m.vh}`);
        if (kind === 'bleed' && want === safeH / FRAME.h) check(`${id}: the scene is as tall as the screen`, near(m.frame.h, safeH), `${m.frame.h.toFixed(1)} of ${safeH}`);
        // A phone shows the scene from edge to edge (no strips beside it); wider screens a phone-shaped column of 540 frame px.
        if (kind === 'bleed' && m.scene) {
          const column = Math.min(safeW, (device.w <= 520 ? 890 : 540) * want);
          check(`${id}: the scene is ${device.w <= 520 ? 'as wide as the phone' : 'a phone-shaped column'}`, near(m.scene.w, column) && near(m.scene.x + m.scene.w / 2, safeCentre), `${m.scene.w.toFixed(1)} wide at ${m.scene.x.toFixed(1)}, expected ${column.toFixed(1)}`);
        }
      }
      if (shots) {
        await page.screenshot({ path: path.join(out, `${name}__${device.slug}.png`) });
        if (!m.frame || m.scrollH > m.vh + 1) await page.screenshot({ path: path.join(out, `${name}__${device.slug}__full.png`), fullPage: true });
      }
      await ctx.close();
    }
  }

  // The first paint: with the app's own JavaScript held back (a slow connection), the server's HTML
  // and the inline script in <head> must already draw the start screen at the right scale.
  async function firstPaint(device) {
    if (!wanted('start')) return;
    const ctx = await browser.newContext({ viewport: { width: device.w, height: device.h }, deviceScaleFactor: 2, hasTouch: true, isMobile: device.w < 1200 });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    const [top, right, bottom, left] = device.safe;
    if (top || right || bottom || left) await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, right, bottom, left } }).catch(() => {});
    await page.route('**/_next/static/chunks/*.js', (route) => route.abort());
    await page.goto(base + '/', { waitUntil: 'load' });
    await page.waitForTimeout(300);
    const m = await measure(page);
    const want = expectedScale('screen', device);
    check(`${device.name} / start, before the app's JavaScript: scale`, !!m.frame && near(m.frame.scale, want, 0.004), m.frame ? `${m.frame.scale.toFixed(3)}, expected ${want.toFixed(3)}` : 'no stage in the HTML');
    if (m.frame) check(`${device.name} / start, before the app's JavaScript: frame centred`, near(m.frame.x + m.frame.w / 2, left + (m.vw - left - right) / 2), `centre ${(m.frame.x + m.frame.w / 2).toFixed(1)}`);
    await ctx.close();
  }

  // The search of "my CHI’27 submission" on /card: a popup at the top of the
  // screen, so that its field and the first suggestion are above the keyboard.
  async function submissionSearch(device, page, before) {
    const id = `${device.name} / card, submission search + keyboard`;
    await page.locator('[data-submission]').tap();
    const search = page.getByRole('dialog', { name: 'My CHI’27 submission' });
    const field = search.getByLabel('Submission title');
    await page.setViewportSize({ width: device.w, height: device.h - KEYBOARD });
    await field.fill('tangible'); await page.waitForTimeout(500);
    const above = (box) => !!box && box.y >= 0 && box.y + box.height <= device.h - KEYBOARD + 1;
    const [panel, input, first] = [await search.boundingBox(), await field.boundingBox(), await search.locator('li button').first().boundingBox()];
    const during = await measure(page);
    check(`${id}: the popup is inside the screen's width`, !!panel && panel.x >= 0 && panel.x + panel.width <= device.w + 0.5, panel ? `x ${panel.x.toFixed(0)}…${(panel.x + panel.width).toFixed(0)} of ${device.w}` : 'no popup');
    check(`${id}: the field and the first suggestion are above the keyboard`, above(input) && above(first), first ? `suggestion y ${first.y.toFixed(0)}…${(first.y + first.height).toFixed(0)} of ${device.h - KEYBOARD}` : 'no suggestion');
    check(`${id}: the stage keeps its size`, near(during.frame.scale, before.frame.scale, 0.005), `${before.frame.scale.toFixed(3)} → ${during.frame.scale.toFixed(3)}`);
    if (shots) await page.screenshot({ path: path.join(out, `card-search-keyboard__${device.slug}.png`) });
    await page.setViewportSize({ width: device.w, height: device.h });
    await page.keyboard.press('Escape'); await search.waitFor({ state: 'detached' });
    await page.waitForTimeout(500);
    const after = await measure(page);
    check(`${id}: back to the same layout once it closes`, near(after.frame.scale, before.frame.scale, 0.005) && near(after.frame.x, before.frame.x), `${before.frame.scale.toFixed(3)} → ${after.frame.scale.toFixed(3)}`);
  }

  // The on-screen keyboard, on browsers that shrink the page for it (Chrome on
  // iPhone, in-app browsers, Firefox): the stage must keep its size, and the
  // field being typed in must still be reachable above the keyboard.
  const KEYBOARD = 336;
  async function keyboard(device) {
    if (!(device.h - KEYBOARD > 200 && device.w < 500)) return;
    for (const [name, route, state, field] of [['start', '/', null, 'Your password'], ['card', '/card', full, null]].filter((p) => wanted(p[0]))) {
      const { ctx, page } = await open(browser, device, state, route);
      const before = await measure(page);
      const input = field ? page.getByLabel(field) : page.getByPlaceholder('nice to meet you!');
      await input.tap();
      await page.setViewportSize({ width: device.w, height: device.h - KEYBOARD });
      await page.waitForTimeout(500);
      await input.scrollIntoViewIfNeeded();
      await page.waitForTimeout(200);
      const during = await measure(page);
      const box = await input.boundingBox();
      const id = `${device.name} / ${name} + keyboard`;
      check(`${id}: the stage keeps its size`, near(during.frame.scale, before.frame.scale, 0.005), `${before.frame.scale.toFixed(3)} → ${during.frame.scale.toFixed(3)}`);
      check(`${id}: the field is visible above the keyboard`, !!box && box.y >= 0 && box.y + box.height <= device.h - KEYBOARD + 1, box ? `y ${box.y.toFixed(0)}…${(box.y + box.height).toFixed(0)} of ${device.h - KEYBOARD}` : 'no box');
      check(`${id}: page colour reaches the keyboard`, during.bodyBg === during.stageBg, `stage ${during.stageBg}, body ${during.bodyBg}`);
      if (shots) await page.screenshot({ path: path.join(out, `${name}-keyboard__${device.slug}.png`) });
      await page.setViewportSize({ width: device.w, height: device.h });
      await input.evaluate((el) => el.blur());
      await page.waitForTimeout(500);
      const after = await measure(page);
      check(`${id}: back to the same layout once it closes`, near(after.frame.scale, before.frame.scale, 0.005) && near(after.frame.x, before.frame.x), `${before.frame.scale.toFixed(3)} → ${after.frame.scale.toFixed(3)}`);
      if (name === 'card') await submissionSearch(device, page, before);
      await ctx.close();
    }
  }

  // A pinch-zoom, as an iPhone reports it: innerWidth / innerHeight and the visual
  // viewport shrink to the zoomed view, the layout does not change. (Chromium will
  // not zoom a page with maximum-scale=1, so the numbers are imitated.) The stage
  // must not re-fit itself to the zoomed view.
  const phones = devices.filter((d) => d.w < 500 && d.h > 500);
  async function pinchZoom(device) {
    if (!phones.slice(0, 4).includes(device) || !wanted('collection-empty')) return;
    const { ctx, page } = await open(browser, device, { ...full, collected: [] }, '/cards');
    const before = await measure(page);
    const ZOOM = 1.1;
    await page.evaluate((z) => {
      const vv = window.visualViewport, w = document.documentElement.clientWidth, h = vv.height;
      Object.defineProperty(vv, 'scale', { configurable: true, get: () => z });
      Object.defineProperty(vv, 'width', { configurable: true, get: () => w / z });
      Object.defineProperty(vv, 'height', { configurable: true, get: () => h / z });
      Object.defineProperty(window, 'innerWidth', { configurable: true, get: () => w / z });
      Object.defineProperty(window, 'innerHeight', { configurable: true, get: () => h / z });
      window.dispatchEvent(new Event('resize'));
      vv.dispatchEvent(new Event('resize'));
    }, ZOOM);
    await page.waitForTimeout(400);
    const after = await measure(page);
    const id = `${device.name} / collection, pinch-zoomed ${ZOOM}×`;
    check(`${id}: the stage does not re-fit to the zoomed view`, near(after.frame.scale, before.frame.scale, 0.005) && near(after.frame.x, before.frame.x) && near(after.frame.y, before.frame.y), `scale ${before.frame.scale.toFixed(3)} → ${after.frame.scale.toFixed(3)}, x ${before.frame.x.toFixed(1)} → ${after.frame.x.toFixed(1)}, y ${before.frame.y.toFixed(1)} → ${after.frame.y.toFixed(1)}`);
    if (shots) await page.screenshot({ path: path.join(out, `collection-zoomed__${device.slug}.png`) });
    await ctx.close();
  }

  // Chrome on iPhone lays the page out under its own bars: the layout viewport
  // (and with it 100dvh) is the whole screen, taller than what is visible. The
  // frame must be fitted to, and centred in, the visible part: nothing under the bars.
  const BARS = 154;
  const underBars = {
    arg: BARS,
    script: (bars) => {
      const height = Object.getOwnPropertyDescriptor(VisualViewport.prototype, 'height').get;
      Object.defineProperty(window.visualViewport, 'height', { configurable: true, get() { return height.call(this) - bars; } });
      Object.defineProperty(window, 'innerHeight', { configurable: true, get: () => document.documentElement.clientHeight - bars });
    },
  };
  async function underTheBars(device) {
    if (!phones.includes(device)) return;
    for (const [name, route, state, kind] of pages.filter((p) => ['start', 'play-1-3', 'collection-empty'].includes(p[0]))) {
      const { ctx, page } = await open(browser, device, state, route, underBars);
      const m = await measure(page);
      const visible = { ...device, h: device.h - BARS };
      const want = expectedScale(kind, visible);
      const id = `${device.name} / ${name}, page laid out ${BARS}px under the browser's bars`;
      check(`${id}: fitted to the visible part`, !!m.frame && near(m.frame.scale, want, 0.004), m.frame ? `${m.frame.scale.toFixed(3)}, expected ${want.toFixed(3)}` : 'no stage');
      // (Unless the visible part is so squat that the 0.55 floor makes the screen scroll.)
      if (m.frame && kind !== 'page' && want * FRAME.h <= visible.h - device.safe[0] - device.safe[2] + 0.5) check(`${id}: nothing under the bars`, m.frame.y >= device.safe[0] - 1 && m.frame.y + m.frame.h <= visible.h - device.safe[2] + 1, `frame ${m.frame.y.toFixed(1)}…${(m.frame.y + m.frame.h).toFixed(1)} of ${visible.h}`);
      if (m.frame && kind === 'page') check(`${id}: starts at the top`, near(m.frame.y, device.safe[0]), `top ${m.frame.y.toFixed(1)}`);
      if (shots && name === 'start') await page.screenshot({ path: path.join(out, `start-under-bars__${device.slug}.png`), clip: { x: 0, y: 0, width: device.w, height: visible.h } });
      await ctx.close();
    }
  }

  // Devices side by side: each worker takes the next device and runs all of its checks.
  const queue = [...devices];
  await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, async () => {
    for (let device; (device = queue.shift()); ) {
      try {
        await eachPage(device); await firstPaint(device); await keyboard(device); await pinchZoom(device); await underTheBars(device);
      } catch (e) {
        check(`${device.name}: its checks ran to the end`, false, String(e && e.message).split('\n')[0]);
      }
      console.log('done', device.name);
    }
  }));
  const order = (r) => devices.findIndex((d) => d.name === r.device) * 100 + pages.findIndex((p) => p[0] === r.page);
  report.sort((a, b) => order(a) - order(b));
  fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 1));

  // One contact sheet per page: every device side by side at the same physical scale.
  if (shots) {
    const sheet = await (await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 })).newPage();
    const names = [...pages.map((p) => p[0]), 'start-keyboard', 'card-keyboard', 'card-search-keyboard', 'collection-zoomed', 'start-under-bars'];
    for (const name of names) {
      const cells = devices.map((d) => {
        const file = path.join(out, `${name}__${d.slug}.png`);
        if (!fs.existsSync(file)) return '';
        const src = 'data:image/png;base64,' + fs.readFileSync(file).toString('base64');
        const k = d.w > 600 ? 0.3 : 0.55;
        return `<figure><img src="${src}" style="width:${Math.round(d.w * k)}px"><figcaption>${d.name}<br>${d.w}×${d.h}${d.safe.some(Boolean) ? ' · insets ' + d.safe.join('/') : ''}</figcaption></figure>`;
      }).join('');
      if (!cells) continue;
      await sheet.setContent(`<style>body{margin:16px;background:#2b2b33;font:12px/1.3 system-ui;color:#ddd}h1{font-size:16px;margin:0 0 12px}div{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-end}figure{margin:0}img{display:block;outline:1px solid #777}figcaption{padding-top:4px;max-width:260px}</style><h1>${name}</h1><div>${cells}</div>`);
      await sheet.waitForTimeout(200);
      await sheet.screenshot({ path: path.join(out, `sheet-${name}.png`), fullPage: true });
    }
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length} passed, ${failed.length} failed (${devices.length} devices${onlyPages.length ? `, pages: ${onlyPages.join(', ')}` : ''}, ${Math.round((Date.now() - started) / 1000)}s)`);
  const byLabel = {};
  for (const f of failed) { const k = f.label.split(': ')[1]; byLabel[k] = (byLabel[k] || 0) + 1; }
  if (failed.length) console.log(byLabel);
  await browser.close();
})();
