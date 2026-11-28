// Collection (16-4): choosing a type filter shows that type's description
// (text 20px or larger) between the filters and the cards; "All" or tapping
// the chip again hides it. Offline: the collection is injected into the store.
// Usage: node scripts/e2e/collection-type-info.cjs   (server on :3100)
const { chromium } = require('playwright');
const base = process.env.BASE || 'http://localhost:3100';
const check = (label, ok, detail = '') => { console.log(ok ? 'PASS' : 'FAIL', label, detail); if (!ok) process.exitCode = 1; };
const FRIENDS = [['Minji Park', 'KAIST DxD Lab', 'TSVX'], ['Daniel Ortiz', 'Carnegie Mellon HCII', 'PQIN'], ['Sora Lee', 'KAIST HCI Lab', 'PQIN'], ['Hannah Weber', 'TU Berlin', 'TSIX'], ['Yuki Tanaka', 'University of Tokyo', 'PSIX']];
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2 })).newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.evaluate((friends) => {
    const collected = friends.map(([name, affiliation, type], i) => ({ key: `id:t${i}`, ref: { kind: 'id', id: `t${i}` }, at: Date.now() - i, card: { name, affiliation, contact: '', about: 'hi', personality: 'Calm', collaboration: 'Warm but frank', type } }));
    const state = { name: 'Alex', accountId: null, token: null, currentSceneId: '13-2', answers: {}, typeCode: 'TSVX', startedAt: Date.now(), sceneVariant: 'original', card: { name: 'Alex', affiliation: '', contact: '', about: '', personality: [], collaboration: [] }, cardLink: null, collected };
    localStorage.setItem('hcirti.game.v4', JSON.stringify({ state, version: 0 }));
  }, FRIENDS);
  await page.goto(base + '/cards', { waitUntil: 'networkidle' }); await page.waitForTimeout(1200);
  const cards = page.getByRole('button', { name: /'s card$/ });
  const note = page.getByRole('note');
  const firstTop = async () => Math.round((await cards.first().boundingBox()).y + (await page.evaluate(() => scrollY)));
  const chip = (code) => page.getByRole('group', { name: 'Filter by HCIrti type' }).getByRole('button', { name: new RegExp('^' + code) });

  check('no description while "All" is selected', (await note.count()) === 0);
  const top0 = await firstTop();
  await page.screenshot({ path: 'scripts/e2e/out/type-info-all.png', fullPage: true });

  for (const code of ['PQIN', 'PSIX', 'TSVX']) {
    await chip(code).click(); await page.waitForTimeout(400);
    const text = (await note.innerText()).replace(/\s+/g, ' ');
    check(`${code}: its code, name and description show`, text.startsWith(code) && text.includes('An HCI researcher'), text.slice(0, 60) + '…');
    const sizes = await note.locator('span, p:last-child').evaluateAll((els) => els.map((e) => parseFloat(getComputedStyle(e).fontSize)));
    check(`${code}: every text is 20px or larger`, sizes.length >= 3 && sizes.every((s) => s >= 20), sizes.join(', '));
    const nb = await note.boundingBox(); const top = await firstTop();
    check(`${code}: cards start under the description`, top >= Math.round(nb.y + nb.height) + 8 && top > top0, `panel ends ${Math.round(nb.y + nb.height)}, cards start ${top}`);
    check(`${code}: only that type's cards`, (await cards.count()) === FRIENDS.filter((f) => f[2] === code).length);
    await page.screenshot({ path: `scripts/e2e/out/type-info-${code}.png`, fullPage: true });
  }
  await chip('TSVX').click(); await page.waitForTimeout(400);
  check('tapping the chip again hides it and the cards move back', (await note.count()) === 0 && (await firstTop()) === top0);
  await chip('TSIX').click(); await page.waitForTimeout(300);
  await page.getByRole('button', { name: /^All/ }).click(); await page.waitForTimeout(400);
  check('"All" hides it', (await note.count()) === 0 && (await cards.count()) === FRIENDS.length);
  check('no page errors', errors.length === 0, errors.join(' | '));
  await browser.close();
})();
