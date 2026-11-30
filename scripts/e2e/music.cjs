// Background music: nothing plays before the first tap; then the start track,
// the play track during the story, the result track from the result on; it
// pauses while the page is hidden. Offline. Usage: node scripts/e2e/music.cjs
const { chromium, devices } = require('playwright');
const base = process.env.BASE || 'http://localhost:3100';
const check = (label, ok, detail = '') => { console.log(ok ? 'PASS' : 'FAIL', label, detail); if (!ok) process.exitCode = 1; };
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ ...devices['iPhone 14'] })).newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  const music = () => page.evaluate(() => { const a = window.__hcirtiMusic; return a ? { src: a.src.split('/').pop(), paused: a.paused, t: a.currentTime, loop: a.loop, volume: a.volume } : null; });
  const playing = async (file) => { const a = await music(); await page.waitForTimeout(600); const b = await music(); return b && b.src === file && !b.paused && b.t > a.t; };
  await page.goto(base + '/', { waitUntil: 'networkidle' }); await page.waitForTimeout(1000);
  let m = await music();
  check('silent until the first tap', m && (m.paused || !m.src), JSON.stringify(m));
  await page.getByLabel('Your name').tap(); await page.waitForTimeout(800);
  check('start screen: start.mp3 plays, looping, after the first tap', (await playing('start.mp3')) && (await music()).loop, JSON.stringify(await music()));
  await page.getByLabel('Your name').fill('Tester'); await page.getByLabel('Your password').fill('e2e-1234');
  await page.click('button[type=submit]'); await page.waitForURL('**/play', { timeout: 20000 }); await page.waitForTimeout(1500);
  check('story: play.mp3', await playing('play.mp3'), JSON.stringify(await music()));
  const t1 = (await music()).t;
  await page.getByRole('button', { name: /next/i }).click(); await page.waitForTimeout(700);
  check('…keeps going from screen to screen (no restart)', (await music()).t > t1 && (await music()).src === 'play.mp3');
  // hidden page pauses, visible resumes
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(300);
  check('pauses while the page is hidden', (await music()).paused);
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(500);
  check('resumes when it shows again', await playing('play.mp3'));
  // to the result with the test shortcut state: finish the game quickly by tapping through
  for (let guard = 0; guard < 400 && !page.url().includes('/result'); guard++) {
    const pills = page.locator('button[aria-pressed]'); const next = page.getByRole('button', { name: /next/i });
    if (await pills.count()) { const b = await pills.first().boundingBox(); if (b) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(1200); }
    else if (await next.count()) { const b = await next.boundingBox(); if (b) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(350); }
    else await page.waitForTimeout(250);
  }
  await page.waitForTimeout(1500);
  check('result: result.mp3', page.url().endsWith('/result') && (await playing('result.mp3')), `${page.url()} ${JSON.stringify(await music())}`);
  await page.getByRole('button', { name: /result explanation/i }).click(); await page.waitForTimeout(1200);
  const before = (await music()).t; await page.waitForTimeout(500);
  check('…and stays on the pages after it', (await music()).src === 'result.mp3' && (await music()).t > before);
  check('full volume (the files carry the level)', (await music()).volume === 1);
  // the mute button (top right): off, stays off across pages and a reload, on again
  const mute = () => page.getByRole('switch', { name: 'Music' }).first();
  const mb = await mute().boundingBox(); const vw = page.viewportSize().width;
  check('a small button at the top right', mb && mb.x > vw * 0.75 && mb.y < 80 && mb.width <= 50, JSON.stringify(mb));
  await mute().tap(); await page.waitForTimeout(400);
  check('tapping it stops the music', (await music()).paused && (await mute().getAttribute('aria-checked')) === 'false');
  await page.goBack(); await page.waitForTimeout(1200);
  await page.getByRole('button', { name: /share test link|test again/i }).first().scrollIntoViewIfNeeded().catch(() => {});
  await page.mouse.click(10, 300); await page.waitForTimeout(600);
  check('…and it stays off on other pages and taps', (await music()).paused);
  await page.reload({ waitUntil: 'networkidle' }); await page.waitForTimeout(1200);
  await page.mouse.click(10, 300); await page.waitForTimeout(600);
  check('…and after a reload', (await music()).paused && (await mute().getAttribute('aria-checked')) === 'false');
  await page.evaluate(() => window.scrollTo(0, 0)); await mute().tap(); await page.waitForTimeout(900);
  check('tapping it again brings the music back', await playing('result.mp3'), JSON.stringify(await music()));
  check('no page errors', errors.length === 0, errors.join(' | '));
  await browser.close();
})();
