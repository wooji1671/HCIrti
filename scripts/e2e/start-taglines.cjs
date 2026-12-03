// The start screen's line under the logo (Figma 시작화면-1 … -3, src/content/start.ts):
//  - the three lines one after the other, 4.5 s each, in the frames' place, font and colours
//  - the second and third with the server's numbers (get_start_stats), asked for again once a round
//  - the change is a short fade and rise; with reduced motion the line just changes
//  - no answer from the server: the first line stays and the server is not asked again
// The server is played by this script. Like capture-card-flow.cjs it needs a build that has *a* Supabase URL:
//   NEXT_PUBLIC_SUPABASE_URL=http://supabase.mock NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=mock pnpm build && pnpm start -p 3100
//   node scripts/e2e/start-taglines.cjs [out dir]      (then build again without the two, for the offline scripts)
const fs = require('fs');
const { chromium } = require('playwright');
const base = process.env.BASE || 'http://localhost:3100';
const OUT = process.argv[2] || 'scripts/e2e/out/start-taglines';
fs.mkdirSync(OUT, { recursive: true });
const check = (label, ok, detail = '') => { console.log(ok ? 'PASS' : 'FAIL', label, detail); if (!ok) process.exitCode = 1; };
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS' };
const LINES = { lenses: 'One field, many lenses. Find yours and connect!', players: (n) => `${n} people at CHI’27 have discovered their type!`, cards: (n) => `${n} cards have been exchanged at CHI’27!` };

(async () => {
  const browser = await chromium.launch();
  /** A phone on the start screen; `answer(n)` is what the server says to the n-th request (null: an error). */
  const open = async (answer, options = {}) => {
    const context = await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, ...options });
    const asked = [];
    await context.route('**/rest/v1/rpc/*', (route) => {
      const req = route.request();
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      if (!req.url().endsWith('/get_start_stats')) return route.fulfill({ status: 404, headers: cors, contentType: 'application/json', body: '{"message":"no mock"}' });
      asked.push(Date.now());
      const row = answer(asked.length);
      return route.fulfill(row ? { status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify([row]) } : { status: 404, headers: cors, contentType: 'application/json', body: '{"message":"function not found"}' });
    });
    const page = await context.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    return { page, asked, errors, t0: Date.now() };
  };
  const shown = (page) => page.evaluate(() => { const box = document.querySelector('[data-tagline]'); const p = box.querySelector('.tagline[data-state="in"]'); return { id: box.dataset.tagline, text: p.innerText.replace(/\s+/g, ' ').trim(), up: [...box.querySelectorAll('.tagline')].filter((el) => Number(getComputedStyle(el).opacity) > 0.99).length }; });
  /** Waits for the line `id` and says when it came (ms). */
  const until = async (page, id) => { await page.waitForFunction((id) => document.querySelector('[data-tagline]')?.dataset.tagline === id, id, { timeout: 12000, polling: 50 }); return Date.now(); };
  const settle = (page) => page.waitForTimeout(900);

  // --- the three lines, with the numbers of the moment -------------------------------------------
  let { page, asked, errors } = await open((n) => (n === 1 ? { players: 140, cards: 1318 } : { players: 141, cards: 1320 }));
  await page.waitForTimeout(600);
  let s = await shown(page);
  check('the screen opens on the first line', s.id === 'lenses' && s.text === LINES.lenses && s.up === 1, s.text);
  const look = await page.evaluate(() => {
    const k = document.querySelector('.stage-frame').getBoundingClientRect().width / 402; const f = document.querySelector('.stage-frame').getBoundingClientRect();
    const box = (el) => { const r = el.getBoundingClientRect(); return { x: Math.round(((r.left - f.left) / k) * 10) / 10, y: Math.round(((r.top - f.top) / k) * 10) / 10, w: Math.round(r.width / k), h: Math.round(r.height / k) }; };
    const p = document.querySelector('.tagline[data-state="in"]'); const cs = getComputedStyle(p);
    const range = document.createRange(); range.selectNodeContents(p); const ink = range.getBoundingClientRect();
    return { line: box(document.querySelector('[data-tagline]')), logo: box(document.querySelector('img[alt^="HCI"]')), hero: box(document.querySelector('img[src*="start-hero"]')), font: cs.fontFamily.split(',')[0], weight: cs.fontWeight, size: parseFloat(cs.fontSize), lh: parseFloat(cs.lineHeight), color: cs.color, align: cs.textAlign, centre: Math.round((ink.left + ink.width / 2 - f.left) / k), loaded: document.fonts.check('400 24px ' + cs.fontFamily.split(',')[0]) };
  });
  check('…where the frames have it: 219 from the top, two lines of 36, centred, under the logo (y 91.5) and over the hero (y 264)', look.line.y === 219 && look.line.h === 72 && Math.abs(look.centre - 201) <= 1 && look.logo.y === 91.5 && look.hero.y === 264 && look.align === 'center', JSON.stringify(look));
  check('…in Pixelify Sans Regular 24, #a595ca', /pixelify/i.test(look.font) && look.weight === '400' && look.size === 24 && look.lh === 36 && look.color === 'rgb(165, 149, 202)' && look.loaded, `${look.font} ${look.weight} ${look.size}/${look.lh} ${look.color}`);
  await page.screenshot({ path: `${OUT}/1-lenses.png` });

  const t1 = await until(page, 'players');
  // half-way through the change both lines are part-seen: it is a fade, not a cut
  await page.waitForTimeout(260);
  const mid = await page.evaluate(() => [...document.querySelectorAll('.tagline')].map((el) => ({ state: el.dataset.state || 'wait', opacity: Math.round(Number(getComputedStyle(el).opacity) * 100) / 100, moved: getComputedStyle(el).transform !== 'none' })));
  const coming = mid.find((m) => m.state === 'in'), going = mid.find((m) => m.state === 'out');
  check('the change is a short fade and rise: the new line on its way in, the old one on its way out upwards', !!coming && !!going && coming.opacity < 1 && coming.moved && going.opacity < 1, JSON.stringify(mid));
  await settle(page); s = await shown(page);
  const strong = await page.evaluate(() => { const el = document.querySelector('.tagline[data-state="in"] span'); return el ? { text: el.textContent, color: getComputedStyle(el).color } : null; });
  check('the second line: the players who have their result, counted by the server', s.text === LINES.players(140) && s.up === 1, s.text);
  check('…the number and "people" in the brighter purple (#8f5ffd)', !!strong && strong.text === '140 people' && strong.color === 'rgb(143, 95, 253)', JSON.stringify(strong));
  await page.screenshot({ path: `${OUT}/2-players.png` });

  const t2 = await until(page, 'cards'); await settle(page); s = await shown(page);
  check('the third line: the cards in everybody\'s collections, with a comma in the thousands', s.text === LINES.cards('1,318') && s.up === 1, s.text);
  await page.screenshot({ path: `${OUT}/3-cards.png` });
  const t3 = await until(page, 'lenses');
  const t4 = await until(page, 'players'); await settle(page); s = await shown(page);
  const gaps = [t2 - t1, t3 - t2, t4 - t3];
  check('a line every 4.5 seconds, round and round', gaps.every((g) => Math.abs(g - 4500) < 400), gaps.join(', ') + ' ms');
  check('the numbers are asked for again once a round, and the line shows the new ones', asked.length === 2 && Math.abs(asked[1] - asked[0] - 13500) < 1500 && s.text === LINES.players(141), `${asked.length} requests, ${asked[1] - asked[0]} ms apart; ${s.text}`);
  // typing does not disturb it
  await page.locator('input[aria-label="Your name"]').pressSequentially('Jane');
  s = await shown(page);
  check('typing a name leaves the line alone', s.id === 'players' && s.up === 1, s.id);
  check('no page errors', errors.length === 0, errors.join(' | '));
  await page.context().close();

  // --- reduced motion: the line changes without moving ---------------------------------------------
  ({ page } = await open(() => ({ players: 2, cards: 0 }), { reducedMotion: 'reduce' }));
  await until(page, 'players');
  const calm = await page.evaluate(() => [...document.querySelectorAll('.tagline')].map((el) => ({ state: el.dataset.state || 'wait', opacity: Number(getComputedStyle(el).opacity), moved: getComputedStyle(el).transform !== 'none' })));
  s = await shown(page);
  check('reduced motion: the line just changes', calm.find((m) => m.state === 'in').opacity === 1 && calm.every((m) => !m.moved) && calm.filter((m) => m.opacity > 0).length === 1, JSON.stringify(calm));
  check('a number that is zero has no line (no cards yet: two lines go round)', s.text === LINES.players(2) && calm.length === 2, `${s.text}; ${calm.length} lines`);
  await page.context().close();

  // --- the server has no answer: the first line stays ----------------------------------------------
  ({ page, asked } = await open(() => null));
  await page.waitForTimeout(5600);
  s = await shown(page);
  const lines = await page.locator('.tagline').count();
  await page.waitForTimeout(13500);
  check('without an answer the first line stays, alone', s.id === 'lenses' && lines === 1 && (await shown(page)).id === 'lenses', `${s.id}, ${lines} line(s)`);
  check('…and the server is not asked again', asked.length === 1, `${asked.length} request(s) in 19 s`);
  await browser.close();
})();
