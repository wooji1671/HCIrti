// "<<" arrows: my card → result, scanner → my card, collection → where it was opened from (my card's
// button → my card, the result's button → the result, also after looking at a card of it); the
// result's card button reads "share my card" once a card exists (plus a "my card collection" button under it).
const { chromium, devices } = require('playwright');
const { fillPrompts, SAMPLE_MIN } = require('./prompts.cjs');
const base = 'http://localhost:3100';
const check = (label, ok, detail = '') => { console.log(ok ? 'PASS' : 'FAIL', label, detail); if (!ok) process.exitCode = 1; };
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ ...devices['iPhone 14'] })).newPage();
  const path = () => new URL(page.url()).pathname;
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.locator('input[aria-label="Your name"]').pressSequentially('Nav ' + Date.now().toString(36));
  await page.locator('input[aria-label="Your password"]').pressSequentially('nav-12345');
  await page.click('button[type=submit]'); await page.waitForURL('**/play'); await page.waitForTimeout(1000);
  await page.evaluate(() => { const k='hcirti.game.v4'; const s=JSON.parse(localStorage.getItem(k)); s.state.answers={'q-tablets':'tv','q-coauthor':'v','q-reading-group':'x','q-next-topic':'t','q-ai':'s','q-call':'sv','q-dinner':'xv','q-poster':'ts','q-bad-paper':'s','q-dinner-table':'tx','q-good-paper':'x'}; s.state.currentSceneId='14-loading'; localStorage.setItem(k, JSON.stringify(s)); });
  await page.goto(base + '/play?direct=1', { waitUntil: 'networkidle' }); await page.waitForURL('**/result', { timeout: 20000 }); await page.waitForTimeout(800);
  check('result before a card: "Create Shareable Card"', (await page.getByRole('button', { name: /create shareable card/i }).count()) === 1);
  await page.getByRole('button', { name: /create shareable card/i }).click(); await page.waitForURL('**/card');
  await fillPrompts(page, SAMPLE_MIN, ''); // a card needs its two answers
  await page.locator('button:not(.pixel-chip)', { hasText: /create my card/i }).click(); await page.waitForURL('**/card/mine'); await page.waitForTimeout(1200);
  check('my card has no save-image button', (await page.getByRole('button', { name: /save image/i }).count()) === 0);
  await page.getByRole('button', { name: 'Back to my result' }).click(); await page.waitForTimeout(1200);
  check('my card << → result', path() === '/result', path());
  const viewBtn = page.getByRole('button', { name: /share my card/i });
  check('result after a card: "share my card"', (await viewBtn.count()) === 1 && (await page.getByRole('button', { name: /create shareable card/i }).count()) === 0);
  await viewBtn.click(); await page.waitForTimeout(1200);
  check('"share my card" → my card', path() === '/card/mine', path());
  await page.getByRole('button', { name: /scan a friend's qr/i }).click(); await page.waitForURL('**/scan'); await page.waitForTimeout(800);
  check('scanner has no back button', (await page.getByRole('button', { name: /^back to my card$/i }).count()) === 1); // the arrow only
  await page.getByRole('button', { name: 'Back to my card' }).click(); await page.waitForTimeout(1200);
  check('scanner << → my card', path() === '/card/mine', path());
  await page.getByRole('button', { name: /my card collection/i }).click(); await page.waitForURL('**/cards'); await page.waitForTimeout(800);
  await page.getByRole('button', { name: 'Back to my card' }).click(); await page.waitForTimeout(1200);
  check('collection << → my card', path() === '/card/mine', path());
  await page.screenshot({ path: 'scripts/e2e/out/nav-mine.png' });

  // The same collection opened from the result: its "<<" goes back to the result.
  const arrows = async () => [await page.getByRole('button', { name: 'Back to my result', exact: true }).count(), await page.getByRole('button', { name: 'Back to my card', exact: true }).count()].join();
  const collection = () => page.getByRole('button', { name: /^my card collection/i });
  // A friend's card in the collection, to look at on the way.
  const friend = Buffer.from(JSON.stringify(['Noor Haddad', 'noor@example.org', 'Hello!', '', '', 'TQIX', 'UCL Interaction Centre', [], ''])).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  await page.evaluate((hash) => { const k = 'hcirti.game.v4'; const st = JSON.parse(localStorage.getItem(k)); st.state.collected.unshift({ key: 'hash:' + hash, ref: { kind: 'hash', hash }, at: Date.now(), card: { name: 'Noor Haddad', affiliation: 'UCL Interaction Centre', contact: 'noor@example.org', about: 'Hello!', type: 'TQIX' } }); localStorage.setItem(k, JSON.stringify(st)); }, friend);
  await page.goto(base + '/result', { waitUntil: 'networkidle' }); await page.waitForTimeout(1000);
  await collection().click(); await page.waitForURL('**/cards'); await page.waitForTimeout(800);
  check('collection opened from the result: its arrow is "back to my result"', (await arrows()) === '1,0', await arrows());
  await page.screenshot({ path: 'scripts/e2e/out/nav-collection-from-result.png' });
  await page.getByRole('button', { name: 'Back to my result', exact: true }).click(); await page.waitForTimeout(1200);
  check('result → collection << → result', path() === '/result', path());
  // ...also after a card of it was opened and "my card collection" brought the player back
  await collection().click(); await page.waitForURL('**/cards'); await page.waitForTimeout(800);
  await page.getByRole('button', { name: "Noor Haddad's card" }).click(); await page.waitForURL('**/c**'); await page.waitForTimeout(1200);
  await collection().click(); await page.waitForURL('**/cards'); await page.waitForTimeout(800);
  check('result → collection → a card → collection: still "back to my result"', (await arrows()) === '1,0', await arrows());
  await page.getByRole('button', { name: 'Back to my result', exact: true }).click(); await page.waitForTimeout(1200);
  check('…and << → result', path() === '/result', path());
  // ...and after a reload of the collection
  await collection().click(); await page.waitForURL('**/cards'); await page.waitForTimeout(800);
  await page.reload({ waitUntil: 'networkidle' }); await page.waitForTimeout(1000);
  check('reloaded: still "back to my result"', (await arrows()) === '1,0', await arrows());
  await page.getByRole('button', { name: 'Back to my result', exact: true }).click(); await page.waitForTimeout(1200);
  check('…and << → result', path() === '/result', path());
  // The last door decides: opened from my card again it goes back to my card, and so from the scanner.
  await page.getByRole('button', { name: /share my card/i }).click(); await page.waitForURL('**/card/mine'); await page.waitForTimeout(1000);
  await collection().click(); await page.waitForURL('**/cards'); await page.waitForTimeout(800);
  check('opened from my card again: "back to my card"', (await arrows()) === '0,1', await arrows());
  await page.getByRole('button', { name: 'Back to my card', exact: true }).click(); await page.waitForTimeout(1200);
  check('my card → collection << → my card', path() === '/card/mine', path());
  await page.getByRole('button', { name: 'Back to my result' }).click(); await page.waitForTimeout(1200);
  await collection().click(); await page.waitForURL('**/cards'); await page.waitForTimeout(800);
  await page.getByRole('button', { name: /scan a friend's qr/i }).click(); await page.waitForURL('**/scan'); await page.waitForTimeout(800);
  await collection().click(); await page.waitForURL('**/cards'); await page.waitForTimeout(800);
  check('result → collection → scanner → collection: "back to my card", like the scanner\'s own arrow', (await arrows()) === '0,1', await arrows());
  await browser.close();
})();
