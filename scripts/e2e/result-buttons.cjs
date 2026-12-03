// Result page buttons around the card, and the hint line under my card ("tap to flip", "long-press to save"):
//  - before a card: "Create Shareable Card", "Result Explanation" (no collection button)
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
