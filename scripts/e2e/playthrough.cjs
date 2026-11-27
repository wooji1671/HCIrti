const { chromium, devices } = require('playwright');
const base = 'http://localhost:3100';
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ ...devices['iPhone 14'], deviceScaleFactor: 2 })).newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  const name = 'E2E ' + Date.now().toString(36);
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.locator('input[aria-label="Your name"]').pressSequentially(name);
  await page.locator('input[aria-label="Your password"]').pressSequentially('e2e-1234');
  await page.click('button[type=submit]');
  await page.waitForURL('**/play', { timeout: 20000 });
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('hcirti.game.v4') || '{}').state);
  const seen = []; const t0 = Date.now(); let n = 0;
  while (Date.now() - t0 < 300000 && !page.url().includes('/result')) {
    const id = (await state()).currentSceneId;
    if (id && !seen.includes(id)) seen.push(id);
    if (id === '14-loading') { await page.waitForTimeout(700); await page.screenshot({ path: 'scripts/e2e/out/e2e-loading.png' }); }
    const choices = page.locator('button[aria-pressed]');
    const next = page.getByRole('button', { name: /next/i });
    if (await choices.count() > 0) await choices.nth(n++ % 2).click();
    else if (await next.count() > 0) await next.click();
    await page.waitForTimeout(350);
  }
  await page.waitForTimeout(2500);
  const st = await state();
  console.log('screens', seen.length, seen.join(' '));
  console.log('answers', JSON.stringify(st.answers));
  console.log('typeCode', st.typeCode, 'url', page.url());
  await page.screenshot({ path: 'scripts/e2e/out/e2e-result.png', fullPage: true });
  const statsTxt = await page.locator('text=CHI 2027 HCIrti Stats').locator('..').innerText().catch(() => '');
  console.log('stats block:', statsTxt.replace(/\n/g, ' | ').slice(0, 300));
  // resume: reload /result keeps result; sign in again with same pair must land on result
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  console.log('after revisit /:', page.url());
  console.log('errors', errors);
  console.log('NAME', name);
  await browser.close();
})();
