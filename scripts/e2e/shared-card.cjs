// /c (what a card's QR opens): opening a card saves it, there is no "add" button.
//  - from my collection: just the card, "my card collection" + "back to result"
//  - a card I do not have yet (link / phone camera): saved, "saved to my collection"
//  - after the in-app scanner (?from=scan): "saved to my collection"
//  - my own card: "this is your card", not saved
//  - visitor who has not played: the card and "what's my HCIrti type?" only
// The line under a card with a back ("tap the card to flip it") is a button too: card-flip.cjs checks it, `labels` leaves it out.
// Offline: uses the test shortcut (5 taps on START). Usage: node scripts/e2e/shared-card.cjs
const { chromium, devices } = require('playwright');
const base = process.env.BASE || 'http://localhost:3100';
const check = (label, ok, detail = '') => { console.log(ok ? 'PASS' : 'FAIL', label, detail); if (!ok) process.exitCode = 1; };
const enc = (c) => Buffer.from(JSON.stringify([c.name, c.contact, c.about, '', '', c.type, c.affiliation, [], ''])).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const NEW = enc({ name: 'Noor Haddad', affiliation: 'UCL Interaction Centre', contact: 'noor@example.org', about: 'Hello!', type: 'TQIX' });
const NEW2 = enc({ name: 'Ines Costa', affiliation: 'ITI Lisbon', contact: 'ines@example.org', about: 'Hi!', type: 'PQVX' });
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ ...devices['iPhone 14'] })).newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  const text = async () => (await page.locator('body').innerText()).replace(/\s+/g, ' ').toLowerCase();
  const FLIP = 'tap the card to flip it';
  const labels = async () => (await page.getByRole('button').allInnerTexts()).map((t) => t.trim().toLowerCase()).filter((t) => t !== FLIP);
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('hcirti.game.v4')).state.collected.map((c) => c.card.name));
  const open = async (url) => { await page.goto(base + '/', { waitUntil: 'networkidle' }); await page.goto(base + url, { waitUntil: 'networkidle' }); await page.waitForTimeout(1500); };

  await page.goto(base + '/', { waitUntil: 'networkidle' }); await page.waitForTimeout(1200);
  const box = await page.getByRole('button', { name: 'START' }).boundingBox();
  for (let i = 0; i < 5; i++) { await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(100); }
  await page.waitForURL('**/result'); await page.waitForTimeout(1000);

  await page.goto(base + '/cards', { waitUntil: 'networkidle' }); await page.waitForTimeout(1000);
  await page.getByRole('button', { name: "Minji Park's card" }).click(); await page.waitForTimeout(1500);
  let t = await text();
  check('from my collection: just the card', t.includes('minji park') && !/saved to my collection|nice to meet you|shared their|add to my collection|in my collection/.test(t));
  check('…buttons: my card collection, back to result', JSON.stringify(await labels()) === JSON.stringify(['my card collection', 'back to result']), (await labels()).join(' | '));
  check('…and the line that says the card flips (this one has a back)', (await text()).includes(FLIP));
  await page.screenshot({ path: 'scripts/e2e/out/shared-from-collection.png' });
  await page.getByRole('button', { name: /back to result/i }).click(); await page.waitForTimeout(1200);
  check('…back to result opens the result', new URL(page.url()).pathname === '/result');

  await open('/c#' + NEW); t = await text();
  check('a card I do not have: saved on opening', t.includes('noor haddad') && t.includes('saved to my collection') && (await stored()).includes('Noor Haddad'));
  check('…no "add" button, same two buttons', JSON.stringify(await labels()) === JSON.stringify(['my card collection', 'back to result']) && !/nice to meet you|add to my collection/.test(t));
  check('…no flip line: this card has nothing on its back', !t.includes(FLIP));
  await page.screenshot({ path: 'scripts/e2e/out/shared-saved.png' });
  await page.getByRole('button', { name: /my card collection/i }).click(); await page.waitForTimeout(1200);
  check('…and it is in the collection page', new URL(page.url()).pathname === '/cards' && (await page.getByRole('button', { name: "Noor Haddad's card" }).count()) === 1);
  await open('/c#' + NEW); t = await text();
  check('opened again later: no "saved" line', t.includes('noor haddad') && !t.includes('saved to my collection'));

  // what the in-app scanner does: collect, then open with ?from=scan
  await page.evaluate((hash) => { const k = 'hcirti.game.v4'; const st = JSON.parse(localStorage.getItem(k)); st.state.collected.unshift({ key: 'hash:' + hash, ref: { kind: 'hash', hash }, at: Date.now(), card: { name: 'Ines Costa', affiliation: 'ITI Lisbon', contact: 'ines@example.org', about: 'Hi!', type: 'PQVX' } }); localStorage.setItem(k, JSON.stringify(st)); }, NEW2);
  await open('/c?from=scan#' + NEW2); t = await text();
  check('after the scanner: "saved to my collection"', t.includes('ines costa') && t.includes('saved to my collection'));

  // my own card
  await page.evaluate(([origin, hash]) => { const k = 'hcirti.game.v4'; const st = JSON.parse(localStorage.getItem(k)); st.state.cardLink = origin + '/c#' + hash; localStorage.setItem(k, JSON.stringify(st)); }, [base, enc({ name: 'Tester', affiliation: '', contact: '', about: 'me', type: 'TSVX' })]);
  const mine = await page.evaluate(() => new URL(JSON.parse(localStorage.getItem('hcirti.game.v4')).state.cardLink).hash);
  await open('/c' + mine); t = await text();
  check('my own card: "this is your card", not saved', t.includes('this is your card') && !t.includes('saved to my collection') && !(await stored()).includes('Tester'));

  // visitor who has not played
  const visitor = await (await browser.newContext({ ...devices['Pixel 7'] })).newPage();
  await visitor.goto(base + '/c#' + NEW, { waitUntil: 'networkidle' }); await visitor.waitForTimeout(1500);
  const vt = (await visitor.locator('body').innerText()).toLowerCase();
  const vb = (await visitor.getByRole('button').allInnerTexts()).map((x) => x.trim().toLowerCase());
  check('visitor: the card and "what\'s my HCIrti type?" only', vt.includes('noor haddad') && !vt.includes('saved to my collection') && JSON.stringify(vb) === JSON.stringify(["what's my hcirti type?"]), vb.join(' | '));
  await visitor.getByRole('button').click(); await visitor.waitForTimeout(1200);
  check('…which opens the start screen', new URL(visitor.url()).pathname === '/');
  check('no page errors', errors.length === 0, errors.join(' | '));
  await browser.close();
})();
