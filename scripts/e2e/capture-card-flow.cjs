// Captures the card flow after 15-Result for Figma (TSVX sample): 16 card setting, 17 my card,
// 18 scanner, 19 scanned card, 20 collection, 21 shared card. 402px wide at 2x.
// Usage: set -a; . ./.env.local; set +a; node scripts/e2e/capture-card-flow.cjs
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const base = 'http://localhost:3100', OUT = 'scripts/e2e/out/flow';
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL, KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const rpc = (fn, body) => { const o = execFileSync('curl', ['-s', '-X', 'POST', `${URL_}/rest/v1/rpc/${fn}`, '-H', `apikey: ${KEY}`, '-H', `Authorization: Bearer ${KEY}`, '-H', 'Content-Type: application/json', '-d', JSON.stringify(body)]).toString(); return o ? JSON.parse(o) : null; };
const stamp = Date.now().toString(36);
const VIEW = { viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const TSVX = {'q-tablets':'tv','q-coauthor':'v','q-reading-group':'x','q-next-topic':'t','q-ai':'s','q-call':'sv','q-dinner':'xv','q-poster':'ts','q-bad-paper':'s','q-dinner-table':'tx','q-good-paper':'x'};
const FRIENDS = [
  ['Daniel Ortiz', 'Carnegie Mellon HCII', 'PQIN', 'Delighted by wild ideas', 'Contemplative', 'Speculative design and telescopes. Say hi!', 'daniel@cmu.edu'],
  ['Hannah Weber', 'TU Berlin', 'TSIX', 'Big-picture minded', 'Calm', 'I make odd tools for odd problems.', 'hannah@tu-berlin.de'],
  ['Yuki Tanaka', 'University of Tokyo', 'PSVN', 'Quick to notice the little things', 'Steady', 'Usability nerd. Ask me about ramen!', 'yuki@u-tokyo.ac.jp'],
];
(async () => {
  const slugs = {};
  for (const [name, affiliation, type, collaboration, personality, about, contact] of FRIENDS) {
    const acc = rpc('login', { p_name: `${name} ${stamp}`, p_password: 'flow-12345' })[0];
    slugs[name] = rpc('save_card', { p_token: acc.token, p_card: { name, affiliation, contact, about, personality, collaboration, type } });
  }
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const ctx = await browser.newContext({ ...VIEW, permissions: ['camera'] });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.locator('input[aria-label="Your name"]').pressSequentially('Eunchae Lee');
  await page.locator('input[aria-label="Your password"]').pressSequentially('flow-' + stamp);
  await page.click('button[type=submit]'); await page.waitForURL('**/play'); await page.waitForTimeout(1200);
  await page.evaluate((a) => { const k='hcirti.game.v4'; const s=JSON.parse(localStorage.getItem(k)); s.state.answers=a; s.state.currentSceneId='14-loading'; s.state.card={name:'',affiliation:'',contact:'',about:'',personality:[],collaboration:[]}; s.state.cardLink=null; s.state.collected=[]; localStorage.setItem(k, JSON.stringify(s)); }, TSVX);
  await page.goto(base + '/play?direct=1', { waitUntil: 'networkidle' }); await page.waitForURL('**/result', { timeout: 20000 }); await page.waitForTimeout(800);
  await page.getByRole('button', { name: /create shareable card/i }).click(); await page.waitForURL('**/card'); await page.waitForTimeout(800);
  await page.getByLabel('affiliation').fill('KAIST DxD Lab');
  await page.getByLabel('contact').fill('leeeunchae@kaist.ac.kr');
  await page.getByLabel('a little about me').fill("Hi I'm Eunchae from DxD lab, nice to meet you!!");
  for (const w of ['Dreamy', 'Quietly attentive']) await page.getByRole('button', { name: w, exact: true }).click();
  await page.evaluate(() => document.querySelectorAll('.chip-strip').forEach((e) => (e.scrollLeft = 0)));
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/16-card setting.png`, fullPage: true });
  await page.locator('button:not(.pixel-chip)', { hasText: /create my card/i }).click(); await page.waitForURL('**/card/mine'); await page.waitForTimeout(1500);
  const token = await page.evaluate(() => JSON.parse(localStorage.getItem('hcirti.game.v4')).state.token);
  const myLink = await page.evaluate(() => JSON.parse(localStorage.getItem('hcirti.game.v4')).state.cardLink);
  // a few cards already collected, so the hub and collection look lived-in
  for (const n of ['Hannah Weber', 'Yuki Tanaka']) rpc('collect_card', { p_token: token, p_slug: slugs[n] });
  await page.goto(base + '/cards', { waitUntil: 'networkidle' }); await page.waitForTimeout(1500);
  await page.goto(base + '/card/mine', { waitUntil: 'networkidle' }); await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/17-my card.png` });
  await page.getByRole('button', { name: /scan a friend's qr/i }).click(); await page.waitForURL('**/scan'); await page.waitForTimeout(2500);
  await page.screenshot({ path: `${OUT}/18-scan qr.png` });
  // "scan" Daniel's QR: same path as the scanner after it decodes
  rpc('collect_card', { p_token: token, p_slug: slugs['Daniel Ortiz'] });
  await page.goto(`${base}/c?id=${slugs['Daniel Ortiz']}&from=scan`, { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
  await page.goto(base + '/cards', { waitUntil: 'networkidle' }); await page.waitForTimeout(1500);
  await page.goto(`${base}/c?id=${slugs['Daniel Ortiz']}&from=scan`, { waitUntil: 'networkidle' }); await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/19-scanned card.png` });
  await page.goto(base + '/cards', { waitUntil: 'networkidle' }); await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/20-card collection.png`, fullPage: true });
  const visitor = await (await browser.newContext(VIEW)).newPage();
  await visitor.goto(myLink, { waitUntil: 'networkidle' }); await visitor.waitForTimeout(1500);
  await visitor.screenshot({ path: `${OUT}/21-shared card.png` });
  console.log(JSON.stringify({ myLink }));
  await browser.close();
})();
