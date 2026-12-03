// "edit my card" re-enables the button and the card shows the edit; scanning a
// second card after a first shows the second, each under /c's line "saved to
// my collection" (pages kept alive by Next 16 must not show stale state).
// All of that runs offline.
//
// Needs the server: the three checks that the QR link is the same after an
// edit, that this same QR then opens the edited card, and that it is still the
// same after two more edits. A link can only stay the same when it is the short
// card id `save_card` gives (/c?id=…). Without Supabase the link carries the
// card itself (/c#…) and is a new one after every edit, so those three print
// "SKIP (needs the server)" instead of failing. With the Supabase keys in the
// environment they are never skipped: a card without a short id fails them.
//
// Usage: node scripts/e2e/edit-rescan.cjs   (server on :3100, Python 3 + Pillow; offline)
//        set -a; . ./.env.local; set +a; node scripts/e2e/edit-rescan.cjs   (all checks; creates the accounts "Ari …", "Dana …", "Sol …")
const { chromium, devices } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const base = 'http://localhost:3100';
const OUT = 'scripts/e2e/out/edit';
fs.mkdirSync(OUT, { recursive: true });
const ANS = {'q-tablets':'tv','q-coauthor':'v','q-reading-group':'x','q-next-topic':'t','q-ai':'s','q-call':'sv','q-dinner':'xv','q-poster':'ts','q-bad-paper':'s','q-dinner-table':'tx','q-good-paper':'x'};
const check = (label, ok, detail = '') => { console.log(ok ? 'PASS' : 'FAIL', label, detail); if (!ok) process.exitCode = 1; };
/** The keys the app was built with are in the environment (`set -a; . ./.env.local; set +a`): the run is meant to reach the server. */
const serverExpected = !!process.env.NEXT_PUBLIC_SUPABASE_URL;
/** A link that carries the card itself, not the server's short id for it. */
const selfContained = (link) => /\/c#/.test(link ?? '');
const stamp = Date.now().toString(36);
const linkOf = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('hcirti.game.v4')).state.cardLink);
const createBtn = (page) => page.locator('button:not(.pixel-chip)', { hasText: /create my card|making/i });

async function player(browser, who, about) {
  const page = await (await browser.newContext({ ...devices['iPhone 14'], deviceScaleFactor: 2 })).newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.locator('input[aria-label="Your name"]').pressSequentially(`${who} ${stamp}`);
  await page.locator('input[aria-label="Your password"]').pressSequentially('edit-1234');
  await page.click('button[type=submit]'); await page.waitForURL('**/play'); await page.waitForTimeout(1200);
  await page.evaluate((a) => { const k='hcirti.game.v4'; const s=JSON.parse(localStorage.getItem(k)); s.state.answers=a; s.state.currentSceneId='14-loading'; localStorage.setItem(k, JSON.stringify(s)); }, ANS);
  await page.goto(base + '/play?direct=1', { waitUntil: 'networkidle' }); await page.waitForURL('**/result', { timeout: 20000 }); await page.waitForTimeout(600);
  await page.getByRole('button', { name: /create shareable card/i }).click(); await page.waitForURL('**/card'); await page.waitForTimeout(600);
  await page.getByLabel('name').fill(who);
  await page.getByLabel('a little about me').fill(about);
  await createBtn(page).click(); await page.waitForURL('**/card/mine'); await page.waitForTimeout(1200);
  return page;
}
async function photoOfQr(page, file) {
  await page.locator('svg:has(title)').screenshot({ path: `${OUT}/${file}-raw.png` });
  execFileSync('python3', ['-I', '-c', `
from PIL import Image
q=Image.open('${OUT}/${file}-raw.png').convert('L').resize((300,300), Image.NEAREST)
f=Image.new('L',(480,480),255); f.paste(q,(90,90)); f.save('${OUT}/${file}.png')`]);
  return `${OUT}/${file}.png`;
}

(async () => {
  const browser = await chromium.launch();
  // 1. edit my card → button usable → same QR link, new text everywhere
  const a = await player(browser, 'Ari', 'first version');
  const link1 = await linkOf(a);
  // The link checks compare the server's short id; with the card in the link there is nothing that could stay the same.
  const skipLinks = selfContained(link1) && !serverExpected;
  const linkCheck = async (label, test) => (skipLinks ? console.log('SKIP (needs the server)', label) : check(label, ...(await test())));
  await a.getByRole('button', { name: /edit my card/i }).click(); await a.waitForURL('**/card'); await a.waitForTimeout(800);
  const btn = createBtn(a);
  check('after edit my card: button says create my card and is enabled', /create my card/i.test(await btn.innerText()) && !(await btn.isDisabled()), `${await btn.innerText()} disabled=${await btn.isDisabled()}`);
  await a.getByLabel('a little about me').fill('second version, edited');
  await btn.click(); await a.waitForURL('**/card/mine'); await a.waitForTimeout(1200);
  const link2 = await linkOf(a);
  await linkCheck('QR link unchanged after editing', () => [link1 === link2 && /\/c\?id=/.test(link1), `${link1} → ${link2}`]);
  check('my card shows the edit', (await a.locator('body').innerText()).toLowerCase().includes('second version'));
  await linkCheck('the same QR now opens the edited card', async () => {
    const viewer = await (await browser.newContext({ ...devices['Pixel 7'] })).newPage();
    await viewer.goto(link1, { waitUntil: 'networkidle' }); await viewer.waitForTimeout(1500);
    return [(await viewer.locator('body').innerText()).toLowerCase().includes('second version')];
  });
  // edit twice more in a row: still usable and stable
  for (const v of ['third', 'fourth']) {
    await a.getByRole('button', { name: /edit my card/i }).click(); await a.waitForURL('**/card'); await a.waitForTimeout(600);
    await a.getByLabel('a little about me').fill(`${v} version`);
    await createBtn(a).click(); await a.waitForURL('**/card/mine'); await a.waitForTimeout(1000);
  }
  await linkCheck('after more edits: still the same link', async () => { const now = await linkOf(a); return [now === link1, `${link1} → ${now}`]; });
  const photoA = await photoOfQr(a, 'a');

  // 2. scan two different cards one after the other: each opens on /c as that card, under "saved to my collection"
  const d = await player(browser, 'Dana', 'hello from Dana');
  const photoD = await photoOfQr(d, 'd');
  const s = await player(browser, 'Sol', 'scanner');
  for (const [photo, who, about] of [[photoA, 'Ari', 'fourth version'], [photoD, 'Dana', 'hello from Dana']]) {
    await s.goto(base + '/card/mine', { waitUntil: 'networkidle' }); await s.waitForTimeout(600);
    await s.getByRole('button', { name: /scan a friend's qr/i }).click(); await s.waitForURL('**/scan'); await s.waitForTimeout(800);
    await s.setInputFiles('input[aria-label="QR photo"]', photo);
    await s.waitForURL('**/c?**', { timeout: 15000 }).catch(() => {});
    await s.waitForTimeout(1500);
    // The line is set in capitals by CSS, which innerText follows: compare in lower case, as shared-card.cjs does.
    const text = (await s.locator('body').innerText()).replace(/\s+/g, ' ').toLowerCase();
    check(`scan ${who}: shows ${who}'s card`, text.includes('saved to my collection') && text.includes(who.toLowerCase()) && text.includes(about.toLowerCase()), s.url());
  }
  await s.getByRole('button', { name: /my card collection/i }).click(); await s.waitForURL('**/cards'); await s.waitForTimeout(1200);
  check('collection has both', (await s.getByRole('button', { name: /'s card$/ }).count()) === 2);
  await s.screenshot({ path: `${OUT}/cards-two.png`, fullPage: true });
  await browser.close();
})();
