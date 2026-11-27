// Collection search (name + affiliation only) and HCIrti type filters.
// Cards are set up through the RPCs, then the collection page is driven in a browser.
// Usage: set -a; . ./.env.local; set +a; node scripts/e2e/collection-search.cjs
const { chromium, devices } = require('playwright');
const { execFileSync } = require('child_process');
const base = 'http://localhost:3100';
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL, KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const rpc = (fn, body) => { const out = execFileSync('curl', ['-s', '-X', 'POST', `${URL_}/rest/v1/rpc/${fn}`, '-H', `apikey: ${KEY}`, '-H', `Authorization: Bearer ${KEY}`, '-H', 'Content-Type: application/json', '-d', JSON.stringify(body)]).toString(); return out ? JSON.parse(out) : null; };
const check = (label, ok, detail = '') => { console.log(ok ? 'PASS' : 'FAIL', label, detail); if (!ok) process.exitCode = 1; };
const stamp = Date.now().toString(36);
const FRIENDS = [
  ['Minji Park', 'KAIST DxD Lab', 'TSVX'], ['Daniel Ortiz', 'Carnegie Mellon HCII', 'PQIN'], ['Sora Lee', 'KAIST HCI Lab', 'PQIN'],
  ['Hannah Weber', 'TU Berlin', 'TSIX'], ['Yuki Tanaka', 'University of Tokyo', 'PSVN'], ['Kim Seoyeon', 'Naver Labs', 'TSVX'],
];

(async () => {
  for (const [name, aff, type] of FRIENDS) {
    const acc = rpc('login', { p_name: `${name} ${stamp}`, p_password: 'search-123' })[0];
    const slug = rpc('save_card', { p_token: acc.token, p_card: { name, affiliation: aff, contact: `${name.split(' ')[0].toLowerCase()}@kaist.ac.kr`, about: 'hi', personality: 'Calm', collaboration: 'Warm but frank', type } });
    FRIENDS[FRIENDS.indexOf(FRIENDS.find((f) => f[0] === name))].push(slug);
  }
  const me = rpc('login', { p_name: `Collector ${stamp}`, p_password: 'search-123' })[0];
  for (const f of FRIENDS) rpc('collect_card', { p_token: me.token, p_slug: f[3] });

  const browser = await chromium.launch();
  const page = await (await browser.newContext({ ...devices['iPhone 14'], deviceScaleFactor: 2 })).newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.locator('input[aria-label="Your name"]').pressSequentially(`Collector ${stamp}`);
  await page.locator('input[aria-label="Your password"]').pressSequentially('search-123');
  await page.click('button[type=submit]'); await page.waitForTimeout(2500);
  await page.goto(base + '/cards', { waitUntil: 'networkidle' }); await page.waitForTimeout(2000);
  const shown = async () => (await page.getByRole('button', { name: /'s card$/ }).allInnerTexts()).length;
  const names = async () => (await page.getByRole('button', { name: /'s card$/ }).evaluateAll((els) => els.map((e) => e.getAttribute('aria-label').replace("'s card", '')))).sort();
  const search = page.getByLabel('Search by name or affiliation');

  check('all six collected cards', (await shown()) === 6);
  await page.screenshot({ path: 'scripts/e2e/out/search-all.png', fullPage: true });
  const chips = await page.getByRole('group', { name: 'Filter by HCIrti type' }).getByRole('button').allInnerTexts();
  check('filters: All + only the types collected, with counts', chips.map((c) => c.replace(/\s+/g, ' ')).join(',') === 'All 6,TSVX 2,TSIX 1,PSVN 1,PQIN 2', chips.join(','));

  await search.fill('kaist');
  check('search "kaist" → both KAIST labs (affiliation), not KAIST e-mails', JSON.stringify(await names()) === JSON.stringify(['Minji Park', 'Sora Lee']), (await names()).join(', '));
  await page.screenshot({ path: 'scripts/e2e/out/search-kaist.png', fullPage: true });
  await search.fill('YUKI');
  check('search a name, any case', JSON.stringify(await names()) === JSON.stringify(['Yuki Tanaka']));
  await search.fill('ac.kr');
  check('contact is not searched', (await shown()) === 0 && (await page.locator('body').innerText()).includes('No cards match'));
  await page.getByRole('button', { name: 'Clear search' }).click();
  check('clear search → all again', (await shown()) === 6);

  await page.getByRole('button', { name: /^PQIN/ }).click();
  check('filter PQIN', JSON.stringify(await names()) === JSON.stringify(['Daniel Ortiz', 'Sora Lee']), (await names()).join(', '));
  await search.fill('kaist');
  check('filter PQIN + search "kaist"', JSON.stringify(await names()) === JSON.stringify(['Sora Lee']));
  check('subtitle counts', (await page.locator('body').innerText()).includes('Showing 1 of 6'));
  await page.screenshot({ path: 'scripts/e2e/out/search-pqin-kaist.png', fullPage: true });
  await page.getByRole('button', { name: /^PQIN/ }).click();
  check('tap the active filter again → off', JSON.stringify(await names()) === JSON.stringify(['Minji Park', 'Sora Lee']));
  await browser.close();
})();
