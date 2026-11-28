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
    const marks = await note.locator('mark').allInnerTexts();
    check(`${code}: key phrases are emphasised`, marks.length >= 1 && marks.every((m) => m.trim().length > 3), marks.join(' | '));
    // Code and name share a base line: lowest inked pixel row of each (2px slack for descenders and anti-aliasing).
    const base = await page.evaluate(async () => {
      const [codeEl, nameEl] = document.querySelectorAll('[role=note] p:first-child span');
      const ink = (el) => { const r = document.createRange(); r.selectNodeContents(el); const b = r.getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; };
      return { code: ink(codeEl), name: ink(nameEl) };
    });
    const shot = await page.screenshot({ clip: { x: 0, y: base.code[1] - 10, width: 402, height: 60 } });
    const bottoms = await page.evaluate(async ([b64, base]) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const k = img.width / 402; const bg = g.getImageData(Math.round((base.code[0] + base.code[2] + 4) * k), 4, 1, 1).data;
      const lowest = (x0, x1) => { let low = -1; const d = g.getImageData(Math.round(x0 * k), 0, Math.round((x1 - x0) * k), img.height); for (let y = 0; y < d.height; y++) for (let x = 0; x < d.width; x++) { const i = (y * d.width + x) * 4; if (Math.abs(d.data[i] - bg[0]) + Math.abs(d.data[i + 1] - bg[1]) + Math.abs(d.data[i + 2] - bg[2]) > 90) low = Math.max(low, y); } return low / k; };
      return [lowest(base.code[0], base.code[0] + base.code[2]), lowest(base.name[0], base.name[0] + base.name[2])];
    }, [shot.toString('base64'), base]);
    check(`${code}: code and name sit on one base line`, Math.abs(bottoms[0] - bottoms[1]) <= 2, `code ${bottoms[0].toFixed(1)} / name ${bottoms[1].toFixed(1)}`);
    const sizes = await note.locator('p:first-child span, p:last-child, mark').evaluateAll((els) => els.map((e) => parseFloat(getComputedStyle(e).fontSize)));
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
