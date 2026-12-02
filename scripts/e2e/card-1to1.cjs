// /card at a 402×874 viewport (scale 1), filled in, so its pixels are frame pixels.
const { chromium } = require('playwright');
const { fillPrompts } = require('./prompts.cjs');
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  await page.goto('http://localhost:3100/', { waitUntil: 'networkidle' });
  await page.locator('input[aria-label="Your name"]').pressSequentially('(Name)');
  await page.locator('input[aria-label="Your password"]').pressSequentially('name-1234');
  await page.click('button[type=submit]'); await page.waitForURL('**/play'); await page.waitForTimeout(1500);
  await page.evaluate(() => { const k='hcirti.game.v4'; const st=JSON.parse(localStorage.getItem(k)); st.state.answers={'q-tablets':'tv','q-coauthor':'v','q-reading-group':'x','q-next-topic':'t','q-ai':'s','q-call':'sv','q-dinner':'xv','q-poster':'ts','q-bad-paper':'s','q-dinner-table':'tx','q-good-paper':'x'}; st.state.currentSceneId='14-loading'; st.state.card={name:'',affiliation:'',contact:'',about:'',prompts:[],paper:''}; localStorage.setItem(k, JSON.stringify(st)); });
  await page.goto('http://localhost:3100/play?direct=1', { waitUntil: 'networkidle' });
  await page.waitForURL('**/result', { timeout: 20000 }); await page.waitForTimeout(800);
  await page.getByRole('button', { name: /create shareable card/i }).click(); await page.waitForURL('**/card'); await page.waitForTimeout(800);
  await page.getByLabel('name').fill('');
  await fillPrompts(page);
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'scripts/e2e/out/card-1to1.png', fullPage: true });
  console.log('errors', errors);
  await browser.close();
})();
