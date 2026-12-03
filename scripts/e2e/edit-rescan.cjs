// "edit my card" keeps the same QR link and re-enables the button; scanning a
// second card after a first shows the second (pages kept alive by Next 16
// must not show stale state).
const { chromium, devices } = require('playwright');
const { fillPrompts, SAMPLE_MIN } = require('./prompts.cjs');
const { execFileSync } = require('child_process');
const fs = require('fs');
const base = 'http://localhost:3100';
const OUT = 'scripts/e2e/out/edit';
fs.mkdirSync(OUT, { recursive: true });
const ANS = {'q-tablets':'tv','q-coauthor':'v','q-reading-group':'x','q-next-topic':'t','q-ai':'s','q-call':'sv','q-dinner':'xv','q-poster':'ts','q-bad-paper':'s','q-dinner-table':'tx','q-good-paper':'x'};
const check = (label, ok, detail = '') => { console.log(ok ? 'PASS' : 'FAIL', label, detail); if (!ok) process.exitCode = 1; };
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
  await fillPrompts(page, SAMPLE_MIN, ''); // a card needs its two answers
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
  await a.getByRole('button', { name: /edit my card/i }).click(); await a.waitForURL('**/card'); await a.waitForTimeout(800);
  const btn = createBtn(a);
  check('after edit my card: button says create my card and is enabled', /create my card/i.test(await btn.innerText()) && !(await btn.isDisabled()), `${await btn.innerText()} disabled=${await btn.isDisabled()}`);
  await a.getByLabel('a little about me').fill('second version, edited');
  await btn.click(); await a.waitForURL('**/card/mine'); await a.waitForTimeout(1200);
  const link2 = await linkOf(a);
  check('QR link unchanged after editing', link1 === link2 && /\/c\?id=/.test(link1), `${link1} → ${link2}`);
  check('my card shows the edit', (await a.locator('body').innerText()).toLowerCase().includes('second version'));
  const viewer = await (await browser.newContext({ ...devices['Pixel 7'] })).newPage();
  await viewer.goto(link1, { waitUntil: 'networkidle' }); await viewer.waitForTimeout(1500);
  check('the same QR now opens the edited card', (await viewer.locator('body').innerText()).toLowerCase().includes('second version'));
  // edit twice more in a row: still usable and stable
  for (const v of ['third', 'fourth']) {
    await a.getByRole('button', { name: /edit my card/i }).click(); await a.waitForURL('**/card'); await a.waitForTimeout(600);
    await a.getByLabel('a little about me').fill(`${v} version`);
    await createBtn(a).click(); await a.waitForURL('**/card/mine'); await a.waitForTimeout(1000);
  }
  check('after more edits: still the same link', (await linkOf(a)) === link1);
  const photoA = await photoOfQr(a, 'a');

  // 2. scan two different cards one after the other
  const d = await player(browser, 'Dana', 'hello from Dana');
  const photoD = await photoOfQr(d, 'd');
  const s = await player(browser, 'Sol', 'scanner');
  for (const [photo, who] of [[photoA, 'Ari'], [photoD, 'Dana']]) {
    await s.goto(base + '/card/mine', { waitUntil: 'networkidle' }); await s.waitForTimeout(600);
    await s.getByRole('button', { name: /scan a friend's qr/i }).click(); await s.waitForURL('**/scan'); await s.waitForTimeout(800);
    await s.setInputFiles('input[aria-label="QR photo"]', photo);
    await s.waitForURL('**/c?**', { timeout: 15000 }).catch(() => {});
    await s.waitForTimeout(1500);
    const text = await s.locator('body').innerText();
    check(`scan ${who}: shows ${who}'s card`, text.includes(`Added ${who}'s card`) && text.includes(who), s.url());
  }
  await s.getByRole('button', { name: /my card collection/i }).click(); await s.waitForURL('**/cards'); await s.waitForTimeout(1200);
  check('collection has both', (await s.getByRole('button', { name: /'s card$/ }).count()) === 2);
  await s.screenshot({ path: `${OUT}/cards-two.png`, fullPage: true });
  await browser.close();
})();
