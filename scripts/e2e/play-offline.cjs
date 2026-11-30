// Plays the whole game with real taps, offline, at a phone-in-browser size, and
// checks: every screen is reached in order, auto screens move on by themselves,
// the result opens, and nothing covers the choices. Also saves mid-transition
// shots (camera pan, plane, dip). Usage: node scripts/e2e/play-offline.cjs [width] [height]
const { chromium } = require('playwright');
const fs = require('fs');
const base = process.env.BASE || 'http://localhost:3100';
const W = Number(process.argv[2] || 393), H = Number(process.argv[3] || 698);
const out = 'scripts/e2e/out/play';
const check = (label, ok, detail = '') => { console.log(ok ? 'PASS' : 'FAIL', label, detail); if (!ok) process.exitCode = 1; };
const ORDER = ['0', '1-1', '1-2', '1-3', '2-1', '2-2', '2-3', '2-4', '3-2', '3-3', '4-1', '4-2', '4-3', '5-2', '5-3', '6-1', '6-2', '6-3', '7-1', '7-2', '8-1a', '8-1b', '8-2', '9-1a', '9-1b', '9-1c', '10-1', '10-2', '11-1', '11-2', '12-1', '12-2', '14-loading'];
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  await page.goto(base + '/', { waitUntil: 'networkidle' }); await page.waitForTimeout(1200);
  await page.locator('input[aria-label="Your name"]').pressSequentially('Tester');
  await page.locator('input[aria-label="Your password"]').pressSequentially('e2e-1234');
  await page.screenshot({ path: `${out}/start.png` });
  await page.click('button[type=submit]');
  await page.waitForURL('**/play', { timeout: 20000 });
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('hcirti.game.v4') || '{}').state);
  // Record every screen the game passes through (auto screens last ~0.25–2.6 s).
  await page.evaluate(() => {
    window.__seen = [];
    setInterval(() => { const id = JSON.parse(localStorage.getItem('hcirti.game.v4') || '{}').state?.currentSceneId; if (id && window.__seen[window.__seen.length - 1] !== id) window.__seen.push(id); }, 30);
  });
  const tapCentre = async (locator) => { const b = await locator.boundingBox(); if (b) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); return !!b; };
  const t0 = Date.now(); let n = 0; let last = null; const shot = new Set();
  while (Date.now() - t0 < 240000 && !page.url().includes('/result')) {
    const id = (await state()).currentSceneId;
    if (id !== last) {
      last = id;
      // while things move (camera pan, plane, dip clearing)
      if (['1-1', '2-2', '3-2', '8-1a', '8-1b', '9-1a'].includes(id)) await page.screenshot({ path: `${out}/${id}-arriving.png` });
    }
    const choices = page.locator('button[aria-pressed]');
    const next = page.getByRole('button', { name: /next/i });
    if (await choices.count() > 0) {
      await page.waitForTimeout(700);
      if (!shot.has(id)) { shot.add(id); await page.screenshot({ path: `${out}/${id}.png` }); }
      // An auto screen may have turned into its choice screen since `id` was read: use the screen we are on now,
      // or the wait below ends at once and the next round taps the same choices again while they are fading out.
      const at = (await state()).currentSceneId;
      const before = Object.keys((await state()).answers).length;
      // Next keeps a page it has left mounted but hidden: no box means we are already past /play.
      if (!(await tapCentre(choices.nth(n++ % 2)))) continue;
      // the answer is recorded at once; the screen changes after the tap's 180 ms (and a dip, on some)
      await page.waitForTimeout(150);
      if (Object.keys((await state()).answers).length === before) {
        const b = await choices.nth((n - 1) % 2).boundingBox().catch(() => null);
        const under = b ? await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? `${e.tagName}.${String(e.className).slice(0, 60)}` : 'nothing'; }, [b.x + b.width / 2, b.y + b.height / 2]) : 'no box';
        await page.screenshot({ path: `${out}/FAILED-${id}.png` });
        errors.push(`tap on a choice did nothing on ${at} (now on ${(await state()).currentSceneId}; under the finger: ${under})`);
      }
      for (let i = 0; i < 40 && !page.url().includes('/result') && (await state()).currentSceneId === at; i++) await page.waitForTimeout(100);
    } else if (await next.count() > 0) {
      await page.waitForTimeout(350);
      if (['0', '8-1b', '11-1'].includes(id) && !shot.has(id)) { shot.add(id); await page.screenshot({ path: `${out}/${id}.png` }); }
      await tapCentre(next);
    }
    await page.waitForTimeout(120);
  }
  const seen = await page.evaluate(() => window.__seen).catch(() => []);
  await page.waitForTimeout(1500);
  const st = await state();
  // The result page sets the place back to the last question (for phone Back), so that may follow the loading screen.
  const upTo = seen.indexOf('14-loading') >= 0 ? seen.slice(0, seen.indexOf('14-loading') + 1) : seen.concat('14-loading');
  check('every screen in order', JSON.stringify(upTo) === JSON.stringify(ORDER), seen.join(' '));
  check('result opened with a type', page.url().endsWith('/result') && /^[TP][SQ][VI][XN]$/.test(st.typeCode || ''), `${st.typeCode} ${page.url()}`);
  check('11 answers', Object.keys(st.answers).length === 11);
  check('no errors', errors.length === 0, errors.join(' | '));
  await browser.close();
})();
