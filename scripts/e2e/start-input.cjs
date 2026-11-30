// Start screen: the name takes English only (letters, digits, space . ' -), other
// alphabets are dropped as they are typed with a note; name and password stop at 20;
// a short password gets a note on START; a reload during play returns to the start screen.
// Usage: node scripts/e2e/start-input.cjs   (server on :3100; offline)
const { chromium, devices } = require('playwright');
const base = process.env.BASE || 'http://localhost:3100';
const check = (label, ok, detail = '') => { console.log(ok ? 'PASS' : 'FAIL', label, detail); if (!ok) process.exitCode = 1; };
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ ...devices['iPhone 14'] })).newPage();
  await page.goto(base + '/', { waitUntil: 'networkidle' }); await page.waitForTimeout(1000);
  const name = page.getByLabel('Your name'), pw = page.getByLabel('Your password');
  const note = page.getByText('Please type your name in English.');

  await name.click(); await page.keyboard.insertText('홍길동');
  check('Korean is not taken', (await name.inputValue()) === '', await name.inputValue());
  check('…and a note says why', (await note.count()) === 1);
  await page.screenshot({ path: 'scripts/e2e/out/start-rejected.png' });
  await page.keyboard.type('Eun');
  check('English is taken, the note goes', (await name.inputValue()) === 'Eun' && (await note.count()) === 0);
  await page.keyboard.insertText('채 Lee'); await page.keyboard.insertText('日本語é😀');
  check('mixed input keeps only the English part', (await name.inputValue()) === 'Eun Lee', await name.inputValue());
  await name.fill(''); await page.keyboard.type("Mary-Jane O'Neil Jr. 2nd and more");
  const long = await name.inputValue();
  check("letters, digits, space . ' - are allowed, 20 at most", long === "Mary-Jane O'Neil Jr.".slice(0, 20) && long.length === 20, `"${long}" (${long.length})`);
  await name.fill(''); await name.evaluate((el, v) => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }, 'Pasted 한글 name that is far too long to keep');
  check('pasted text is cleaned and cut too', (await name.inputValue()) === 'Pasted  name that is', `"${await name.inputValue()}"`);
  await pw.click(); await page.keyboard.type('abcdefghij0123456789EXTRA');
  check('password stops at 20', (await pw.inputValue()).length === 20, String((await pw.inputValue()).length));
  // a password under 4 characters: START says why, for a moment
  await name.fill('Tester'); await pw.fill('abc');
  const short = page.getByText('Password must be at least 4 characters.');
  const start = await page.getByRole('button', { name: 'START' }).boundingBox();
  await page.touchscreen.tap(start.x + start.width / 2, start.y + start.height / 2); await page.waitForTimeout(200);
  check('short password: a note appears on START', (await short.count()) === 1 && new URL(page.url()).pathname === '/');
  await page.screenshot({ path: 'scripts/e2e/out/start-short-password.png' });
  await page.waitForTimeout(2600);
  check('…and goes away by itself', (await short.count()) === 0);
  await pw.fill('abcdefghij0123456789');
  await page.click('button[type=submit]'); await page.waitForURL('**/play', { timeout: 15000 }).catch(() => {});
  check('START still works', new URL(page.url()).pathname === '/play', page.url());
  // a reload during play goes back to the start screen
  await page.waitForTimeout(800); await page.getByRole('button', { name: /next/i }).click(); await page.waitForTimeout(600);
  await page.reload({ waitUntil: 'networkidle' }); await page.waitForTimeout(1200);
  check('reload during play → start screen', new URL(page.url()).pathname === '/' && (await page.getByRole('button', { name: 'START' }).count()) === 1, page.url());
  await page.goto(base + '/play', { waitUntil: 'networkidle' }); await page.waitForTimeout(1200);
  check('opening /play directly → start screen', new URL(page.url()).pathname === '/', page.url());
  await browser.close();
})();
