// Test shortcut: five quick taps on the inactive START open the result as if
// the game had been played (TSVX), with cards already in the collection.
// Usage: node scripts/e2e/demo-shortcut.cjs   (server on :3100; works offline)
const { chromium, devices } = require('playwright');
const base = process.env.BASE || 'http://localhost:3100';
const check = (label, ok, detail = '') => { console.log(ok ? 'PASS' : 'FAIL', label, detail); if (!ok) process.exitCode = 1; };
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ ...devices['iPhone 14'] })).newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  const writes = []; page.on('request', (r) => { if (r.method() === 'POST' && /\/rpc\/(save_|collect_|login)/.test(r.url())) writes.push(r.url()); });
  await page.goto(base + '/', { waitUntil: 'networkidle' }); await page.waitForTimeout(1200);
  const start = page.getByRole('button', { name: 'START' });
  const box = await start.boundingBox();
  const tap = () => page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);

  for (let i = 0; i < 4; i++) { await tap(); await page.waitForTimeout(120); }
  await page.waitForTimeout(1300);
  check('four taps do nothing', new URL(page.url()).pathname === '/');
  for (let i = 0; i < 5; i++) { await tap(); await page.waitForTimeout(1150); }
  check('five slow taps do nothing', new URL(page.url()).pathname === '/');
  await page.waitForTimeout(1200);
  for (let i = 0; i < 5; i++) { await tap(); await page.waitForTimeout(120); }
  await page.waitForURL('**/result', { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(1500);
  check('five quick taps open the result', new URL(page.url()).pathname === '/result', page.url());
  check('the result is TSVX for "Tester"', (await page.locator('.font-press').first().innerText()).trim() === 'TSVX' && (await page.locator('body').innerText()).toUpperCase().includes("TESTER'S HCIRTI TYPE"));
  await page.screenshot({ path: 'scripts/e2e/out/demo-result.png' });

  await page.goto(base + '/cards', { waitUntil: 'networkidle' }); await page.waitForTimeout(1200);
  const cards = page.getByRole('button', { name: /'s card$/ });
  check('the collection already holds cards', (await cards.count()) === 8, String(await cards.count()));
  await page.screenshot({ path: 'scripts/e2e/out/demo-collection.png', fullPage: true });
  await cards.first().click(); await page.waitForTimeout(1500);
  check('a collected card opens', new URL(page.url()).pathname === '/c' && (await page.locator('body').innerText()).includes('Minji Park'), page.url().slice(0, 60));
  await page.goBack(); await page.waitForTimeout(800);
  // the normal flow from the result still works: create a card, reach the collection through the hub
  await page.goto(base + '/result', { waitUntil: 'networkidle' }); await page.waitForTimeout(1000);
  check('the card is not made yet (the card flow can be tested)', (await page.getByRole('button', { name: /create shareable card/i }).count()) === 1);
  check('nothing was written to the server', writes.length === 0, writes.join(' '));
  check('no page errors', errors.length === 0, errors.join(' | '));
  await browser.close();
})();
