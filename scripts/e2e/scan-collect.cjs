// Social loop: A makes a card; B makes one, scans A's QR with the (fake) camera,
// lands on A's card "added to your collection", sees it in /cards; photo scan,
// own-card scan, and "what's my type?" for a player and a visitor.
// Usage: set -a; . ./.env.local; set +a; node scripts/e2e/scan-collect.cjs   (server on :3100, Python 3 + Pillow)
const { chromium, devices } = require('playwright');
const { fillPrompts, SAMPLE_MIN } = require('./prompts.cjs');
const { execFileSync } = require('child_process');
const fs = require('fs');
const base = 'http://localhost:3100';
const OUT = 'scripts/e2e/out/scan';
fs.mkdirSync(OUT, { recursive: true });
const Q = { 'q-tablets': { tv:'TV', ti:'TI', pv:'PV', pi:'PI' }, 'q-coauthor': { i:'I', v:'V' }, 'q-reading-group': { n:'N', x:'X' }, 'q-next-topic': { t:'T', p:'P' }, 'q-ai': { s:'S', q:'Q' }, 'q-call': { sv:'SV', si:'SI', qv:'QV', qi:'QI' }, 'q-dinner': { nv:'NV', xv:'XV', ni:'NI', xi:'XI' }, 'q-poster': { ts:'TS', tq:'TQ', ps:'PS', pq:'PQ' }, 'q-bad-paper': { s:'S', q:'Q' }, 'q-dinner-table': { tn:'TN', tx:'TX', pn:'PN', px:'PX' }, 'q-good-paper': { x:'X', n:'N' } };
const answersFor = (code) => Object.fromEntries(Object.entries(Q).map(([q, ch]) => [q, Object.entries(ch).find(([, p]) => [...p].every((x) => code.includes(x)))[0]]));
const check = (label, ok, detail = '') => { console.log(ok ? 'PASS' : 'FAIL', label, detail); if (!ok) process.exitCode = 1; };
const stamp = Date.now().toString(36);

/** Log in, finish as `code`, fill the card and press create; returns { page, link }. */
async function makeCard(browser, who, code, name, contextOpts = {}) {
  const ctx = await browser.newContext({ ...devices['iPhone 14'], deviceScaleFactor: 2, ...contextOpts });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('pageerror', who, e.message));
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.locator('input[aria-label="Your name"]').pressSequentially(`${who} ${stamp}`);
  await page.locator('input[aria-label="Your password"]').pressSequentially('scan-1234');
  await page.click('button[type=submit]'); await page.waitForURL('**/play'); await page.waitForTimeout(1200);
  await page.evaluate((a) => { const k='hcirti.game.v4'; const s=JSON.parse(localStorage.getItem(k)); s.state.answers=a; s.state.currentSceneId='14-loading'; localStorage.setItem(k, JSON.stringify(s)); }, answersFor(code));
  await page.goto(base + '/play?direct=1', { waitUntil: 'networkidle' }); await page.waitForURL('**/result', { timeout: 20000 }); await page.waitForTimeout(600);
  await page.getByRole('button', { name: /create shareable card/i }).click(); await page.waitForURL('**/card'); await page.waitForTimeout(700);
  await page.getByLabel('name').fill(name);
  await page.getByLabel('contact').fill(`${who.toLowerCase()}@chi2027.org`);
  await page.getByLabel('a little about me').fill(`Hi, I'm ${name}!`);
  await fillPrompts(page, SAMPLE_MIN, ''); // a card needs its two answers
  await page.getByRole('button', { name: /create my card/i }).click(); await page.waitForURL('**/card/mine', { timeout: 15000 }); await page.waitForTimeout(1200);
  const link = await page.evaluate(() => JSON.parse(localStorage.getItem('hcirti.game.v4')).state.cardLink);
  return { ctx, page, link };
}

(async () => {
  // A: makes a card; its QR becomes the fake camera feed and a photo
  let browser = await chromium.launch();
  const a = await makeCard(browser, 'Alice', 'TSVX', 'Alice Kim');
  await a.page.screenshot({ path: `${OUT}/a-mine.png`, fullPage: true });
  await a.page.locator('svg:has(title)').screenshot({ path: `${OUT}/a-qr.png` });
  check('A has a short server link', /\/c\?id=/.test(a.link), a.link);
  await browser.close();
  execFileSync('python3', ['-I', '-c', `
from PIL import Image
q=Image.open('${OUT}/a-qr.png').convert('L'); q=q.resize((300,300), Image.NEAREST)
f=Image.new('L',(640,480),235); f.paste(Image.new('L',(340,340),255),(150,70)); f.paste(q,(170,90))
f.convert('RGB').save('${OUT}/a-photo.png')
with open('${OUT}/a-qr.y4m','wb') as o:
    o.write(b'YUV4MPEG2 W640 H480 F10:1 Ip A1:1 C420jpeg\\n')
    for _ in range(10): o.write(b'FRAME\\n'+f.tobytes()+bytes([128])*(320*240*2))
`]);

  // B: fake camera shows A's QR
  browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${OUT}/a-qr.y4m`] });
  const b = await makeCard(browser, 'Bora', 'PQIN', 'Bora Park', { permissions: ['camera'] });
  await b.page.getByRole('button', { name: /scan a friend's qr/i }).click(); await b.page.waitForURL('**/scan');
  await b.page.waitForTimeout(800); await b.page.screenshot({ path: `${OUT}/b-scan.png`, fullPage: true });
  await b.page.waitForURL('**/c?**', { timeout: 20000 }).catch(() => {});
  await b.page.waitForTimeout(1500);
  const bText = (await b.page.locator('body').innerText()).replace(/\s+/g, ' ');
  check('camera scan opens A\'s card', b.page.url().includes(a.link.split('/c?')[1]) && bText.includes('Alice Kim') && bText.includes('TSVX'), b.page.url());
  check('…says it was saved, with no "add" button', /saved to my collection/i.test(bText) && !/add to my collection|nice to meet you/i.test(bText), bText.slice(0, 120));
  await b.page.screenshot({ path: `${OUT}/b-after-scan.png`, fullPage: true });
  await b.page.getByRole('button', { name: /my card collection/i }).click(); await b.page.waitForURL('**/cards'); await b.page.waitForTimeout(1500);
  const list = (await b.page.locator('body').innerText()).replace(/\s+/g, ' ');
  check('collection lists A\'s card', /1 card collected/i.test(list) && (await b.page.getByRole('button', { name: "Alice Kim's card" }).count()) === 1, list.slice(0, 80));
  await b.page.screenshot({ path: `${OUT}/b-cards.png`, fullPage: true });

  await b.ctx.close();
  await browser.close();

  // C: a phone without a camera → photos. First its own QR (refused), then A's (collected).
  browser = await chromium.launch();
  const c = await makeCard(browser, 'Chen', 'PSIX', 'Chen Wu');
  await c.page.locator('svg:has(title)').screenshot({ path: `${OUT}/c-qr.png` });
  execFileSync('python3', ['-I', '-c', `
from PIL import Image
q=Image.open('${OUT}/c-qr.png').convert('L').resize((300,300), Image.NEAREST)
f=Image.new('L',(480,480),255); f.paste(q,(90,90)); f.save('${OUT}/c-photo.png')`]);
  await c.page.goto(base + '/scan', { waitUntil: 'networkidle' }); await c.page.waitForTimeout(1200);
  const noCam = await c.page.locator('[aria-live="polite"]').innerText();
  check('no camera → says so and offers photos', /no camera access/i.test(noCam), noCam);
  await c.page.setInputFiles('input[aria-label="QR photo"]', `${OUT}/c-photo.png`);
  await c.page.waitForFunction(() => !/Reading the photo/.test(document.querySelector('[aria-live="polite"]').textContent), null, { timeout: 15000 }).catch(() => {});
  const own = await c.page.locator('[aria-live="polite"]').innerText();
  check('scanning your own card is refused', /your own card/i.test(own), own);
  await c.page.screenshot({ path: `${OUT}/c-own.png`, fullPage: true });
  await c.page.setInputFiles('input[aria-label="QR photo"]', `${OUT}/a-photo.png`);
  await c.page.waitForURL('**/c?**', { timeout: 15000 }).catch(() => {});
  await c.page.waitForTimeout(1500);
  check('photo scan opens and collects A\'s card', /saved to my collection/i.test(await c.page.locator('body').innerText()), c.page.url());
  await c.page.getByRole('button', { name: /back to result/i }).click(); await c.page.waitForTimeout(1500);
  check("player's 'back to result' → their result", c.page.url().endsWith('/result'), c.page.url());

  // server copy: C on a fresh device sees A in the collection (needs the collections migration)
  const fresh = await (await browser.newContext({ ...devices['iPhone 14'] })).newPage();
  await fresh.goto(base + '/', { waitUntil: 'networkidle' });
  await fresh.locator('input[aria-label="Your name"]').pressSequentially(`Chen ${stamp}`);
  await fresh.locator('input[aria-label="Your password"]').pressSequentially('scan-1234');
  await fresh.click('button[type=submit]'); await fresh.waitForTimeout(3000);
  await fresh.goto(base + '/cards', { waitUntil: 'networkidle' }); await fresh.waitForTimeout(2000);
  const synced = (await fresh.getByRole('button', { name: "Alice Kim's card" }).count()) === 1;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const probe = execFileSync('curl', ['-s', '-o', '/dev/null', '-w', '%{http_code}', '-X', 'POST', process.env.NEXT_PUBLIC_SUPABASE_URL + '/rest/v1/rpc/get_collection', '-H', 'apikey: ' + key, '-H', 'Authorization: Bearer ' + key, '-H', 'Content-Type: application/json', '-d', '{"p_token":"00000000-0000-0000-0000-000000000000"}']).toString();
  if (probe === '404') console.log('SKIP collection follows the account to another device (run supabase/migrations/20261130000000_card_collections.sql first)');
  else check('collection follows the account to another device', synced);

  // visitor without an account: no collect button; "what's my type?" → start
  const visitor = await (await browser.newContext({ ...devices['Pixel 7'] })).newPage();
  await visitor.goto(a.link, { waitUntil: 'networkidle' }); await visitor.waitForTimeout(1500);
  check('visitor sees no collect button', (await visitor.getByRole('button', { name: /add to my collection/i }).count()) === 0);
  await visitor.screenshot({ path: `${OUT}/visitor.png`, fullPage: true });
  await visitor.getByRole('button', { name: /what's my hcirti type/i }).click(); await visitor.waitForTimeout(1500);
  check("visitor's 'what's my type?' → start screen", new URL(visitor.url()).pathname === '/', visitor.url());
  await browser.close();
})();
