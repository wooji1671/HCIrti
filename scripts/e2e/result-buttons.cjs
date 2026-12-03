// Result page buttons around the card, and the hint line under my card ("tap to flip", "long-press to save"):
//  - before a card: "Create Shareable Card", "Result Explanation" (no collection button)
//  - "Create Shareable Card" asks for attention: a wiggle every 3.2s, a glint across it, five pixel sparkles around it;
//    the other buttons do not, nor does it once the card exists; still (sparkles lit) with reduced motion
//  - after: "share my card", "my card collection", "Result Explanation", nothing overlapping below
//  - /card/mine: the hint is 20px and sits between the card and the buttons
// Offline (test shortcut). Usage: node scripts/e2e/result-buttons.cjs
const { chromium } = require('playwright');
const { fillPrompts } = require('./prompts.cjs');
const base = process.env.BASE || 'http://localhost:3100';
const check = (label, ok, detail = '') => { console.log(ok ? 'PASS' : 'FAIL', label, detail); if (!ok) process.exitCode = 1; };
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, hasTouch: true })).newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '/', { waitUntil: 'networkidle' }); await page.waitForTimeout(1000);
  const box = await page.getByRole('button', { name: 'START' }).boundingBox();
  for (let i = 0; i < 5; i++) { await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(100); }
  await page.waitForURL('**/result'); await page.waitForTimeout(1200);
  const top = async (name) => { const b = await page.getByRole('button', { name }).boundingBox(); return b ? Math.round(b.y + (await page.evaluate(() => scrollY))) : null; };
  const names = async () => (await page.getByRole('button').allInnerTexts()).map((t) => t.trim().toLowerCase());
  const h0 = await page.evaluate(() => document.documentElement.scrollHeight);
  check('before a card: create + explanation, no collection button', (await names()).slice(0, 2).join('|') === 'create shareable card|result explanation', (await names()).join(' | '));
  const explain0 = await top(/result explanation/i), title0 = Math.round((await page.getByText('Find Your Complementary HCIrti !').boundingBox()).y + (await page.evaluate(() => scrollY)));

  // "Create Shareable Card" asks for attention
  const attention = (p) => p.evaluate(() => {
    const anim = (el) => { const c = getComputedStyle(el); return { name: c.animationName, ms: parseFloat(c.animationDuration) * 1000, delay: parseFloat(c.animationDelay) * 1000, count: c.animationIterationCount }; };
    const box = (el) => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top + scrollY, r: r.right, b: r.bottom + scrollY }; };
    const buttons = [...document.querySelectorAll('button')];
    const create = buttons.find((b) => /create shareable card|share my card/i.test(b.textContent)), explain = buttons.find((b) => /result explanation/i.test(b.textContent));
    for (const a of document.getAnimations()) if ((a.animationName || '').startsWith('cta-')) a.pause();
    const at = (ms) => { for (const a of document.getAnimations()) if ((a.animationName || '').startsWith('cta-')) a.currentTime = ms; };
    const shine = create.querySelector('.cta-shine');
    at(1200 + 0.35 * 3200); // between the wiggle (0–24% of the cycle) and the glint (46–70%)
    const rest = { transform: getComputedStyle(create).transform, box: box(create), shine: shine && getComputedStyle(shine).backgroundPositionX };
    at(1200 + 0.04 * 3200); const wiggle = getComputedStyle(create).transform;
    at(1200 + 0.58 * 3200); const glint = shine && getComputedStyle(shine).backgroundPositionX;
    // a sparkle's element is its centre pixel; the star reaches three pixels further each way
    const sparkles = [...document.querySelectorAll('.cta-sparkle')].map((el) => { const r = el.getBoundingClientRect(), u = r.width; return { ...anim(el), u, l: r.left - 3 * u, t: r.top + scrollY - 3 * u, r: r.right + 3 * u, b: r.bottom + scrollY + 3 * u, hidden: !!el.closest('[aria-hidden]'), taps: getComputedStyle(el).pointerEvents, color: getComputedStyle(el).color, lit: getComputedStyle(el).opacity + ' ' + (getComputedStyle(el).boxShadow !== 'none') }; });
    for (const a of document.getAnimations()) if ((a.animationName || '').startsWith('cta-')) a.play();
    return { flag: create.dataset.attention ?? null, create: anim(create), explain: anim(explain), explainBox: box(explain), shine: shine && anim(shine), rest, wiggle, glint, sparkles, overflow: document.documentElement.scrollWidth > innerWidth, deep: getComputedStyle(create.querySelector('[aria-hidden]')).backgroundColor };
  });
  const a0 = await attention(page);
  check('"Create Shareable Card" wiggles: 3.2s cycle, for ever, after the page has settled', a0.flag === 'true' && a0.create.name === 'cta-wiggle' && a0.create.ms === 3200 && a0.create.delay === 1200 && a0.create.count === 'infinite', JSON.stringify(a0.create));
  check('…tilted and a little bigger during the wiggle, exactly in place between two', a0.rest.transform === 'none' && /^matrix\(1\.04\d*, -0\.05/.test(a0.wiggle) && Math.round(a0.rest.box.l) === 66 && Math.round(a0.rest.box.t) === 916, `${a0.rest.transform} | ${a0.wiggle}`);
  check('…a glint crosses it in the same cycle (off the button the rest of the time)', a0.shine && a0.shine.name === 'cta-shine' && a0.shine.ms === 3200 && a0.rest.shine === '100%' && parseFloat(a0.glint) > 5 && parseFloat(a0.glint) < 95, `${a0.rest.shine} → ${a0.glint}`);
  check('…five pixel sparkles twinkle around it, in the type colour, at different moments', a0.sparkles.length === 5 && a0.sparkles.every((s) => s.name === 'cta-twinkle' && s.ms === 1800 && s.count === 'infinite' && s.color === a0.deep) && new Set(a0.sparkles.map((s) => s.delay)).size === 5, JSON.stringify(a0.sparkles.map((s) => s.delay)));
  const hits = (s, b) => s.l < b.r && s.r > b.l && s.t < b.b && s.b > b.t;
  check('…beside the button, inside the frame, clear of the next button; they take no taps and are not read out', a0.sparkles.every((s) => !hits(s, a0.rest.box) && !hits(s, a0.explainBox) && s.l >= 0 && s.r <= 402 && s.taps === 'none' && s.hidden) && !a0.overflow, JSON.stringify(a0.sparkles.map((s) => [Math.round(s.l), Math.round(s.t), Math.round(s.r), Math.round(s.b)])));
  check('"Result Explanation" does none of it', a0.explain.name === 'none');
  await page.evaluate(() => scrollTo(0, 560)); await page.waitForTimeout(200);
  await page.screenshot({ path: 'scripts/e2e/out/result-attention.png', clip: { x: 0, y: 300, width: 402, height: 240 } });
  await page.evaluate(() => scrollTo(0, 0));
  {
    // reduced motion: nothing moves; the sparkles are there, lit
    const still = await (await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, hasTouch: true, reducedMotion: 'reduce' })).newPage();
    await still.goto(base + '/', { waitUntil: 'networkidle' }); await still.waitForTimeout(1000);
    const b = await still.getByRole('button', { name: 'START' }).boundingBox();
    for (let i = 0; i < 5; i++) { await still.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await still.waitForTimeout(100); }
    await still.waitForURL('**/result'); await still.waitForTimeout(1200);
    const r = await attention(still);
    check('reduced motion: no wiggle, no glint, the sparkles lit and still', r.create.name === 'none' && r.shine.name === 'none' && r.rest.shine === '100%' && r.sparkles.length === 5 && r.sparkles.every((s) => s.name === 'none' && s.lit === '1 true'), JSON.stringify([r.create.name, r.shine && r.shine.name, r.sparkles.map((s) => s.lit)]));
    await still.context().close();
  }

  await page.getByRole('button', { name: /create shareable card/i }).click(); await page.waitForURL('**/card'); await page.waitForTimeout(800);
  await fillPrompts(page);
  await page.getByRole('button', { name: /create my card/i }).click(); await page.waitForURL('**/card/mine', { timeout: 15000 }); await page.waitForTimeout(1500);
  const hint = page.locator('[data-card-hint]');
  const words = (await hint.innerText()).replace(/\s+/g, ' ').trim();
  check('my card: the hint says it flips and how to save it', words === 'Tap to flip · Long-press to save', words);
  const hb = await hint.boundingBox(); const cardBottom = 86 + 431; const firstBtn = await page.getByRole('button', { name: /scan a friend/i }).boundingBox();
  const size = await hint.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  check('…the hint is 20px', size === 20, String(size));
  check('…between the card and the buttons', hb.y >= cardBottom - 1 && hb.y + hb.height <= firstBtn.y + 1, `card ends ${cardBottom}, hint ${Math.round(hb.y)}–${Math.round(hb.y + hb.height)}, buttons from ${Math.round(firstBtn.y)}`);
  const last = await page.getByRole('button', { name: /edit my card/i }).boundingBox();
  check('…and the three buttons still fit the screen', last.y + last.height <= 874, String(Math.round(last.y + last.height)));
  await page.screenshot({ path: 'scripts/e2e/out/mycard-hint.png' });

  await page.goto(base + '/result', { waitUntil: 'networkidle' }); await page.waitForTimeout(1200);
  const a1 = await attention(page);
  check('once the card exists the button is still: no wiggle, no glint, no sparkles', a1.flag === null && a1.create.name === 'none' && a1.shine === null && a1.sparkles.length === 0, JSON.stringify([a1.flag, a1.create.name, a1.sparkles.length]));
  check('after a card: share my card, my card collection, result explanation', (await names()).slice(0, 3).join('|') === 'share my card|my card collection (8)|result explanation', (await names()).slice(0, 4).join(' | '));
  const share = await top(/share my card/i), coll = await top(/my card collection/i), explain = await top(/result explanation/i);
  check('…81px apart, in that order', coll - share === 81 && explain - coll === 81, `${share} ${coll} ${explain}`);
  const title = Math.round((await page.getByText('Find Your Complementary HCIrti !').boundingBox()).y + (await page.evaluate(() => scrollY)));
  check('…and everything below moved down with it', explain - explain0 === 81 && title - title0 === 81 && (await page.evaluate(() => document.documentElement.scrollHeight)) - h0 === 81, `explanation +${explain - explain0}, title +${title - title0}`);
  await page.screenshot({ path: 'scripts/e2e/out/result-three-buttons.png', clip: { x: 0, y: 880, width: 402, height: 420 }, fullPage: true });
  await page.getByRole('button', { name: /my card collection/i }).click(); await page.waitForTimeout(1000);
  check('the collection button opens the collection', new URL(page.url()).pathname === '/cards');
  check('no page errors', errors.length === 0, errors.join(' | '));
  await browser.close();
})();
