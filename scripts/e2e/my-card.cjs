// Card flow: settings → "create my card" → finished card with a QR code → the
// QR decodes to a link that opens the same card on another phone; the card is
// shown as a PNG (long-press to save). Usage: node scripts/e2e/my-card.cjs [path/to/jsQR.js]
const { chromium, devices } = require('playwright');
const fs = require('fs');
const base = 'http://localhost:3100';
const JSQR = process.argv[2];
const Q = { 'q-tablets': { tv:'TV', ti:'TI', pv:'PV', pi:'PI' }, 'q-coauthor': { i:'I', v:'V' }, 'q-reading-group': { n:'N', x:'X' }, 'q-next-topic': { t:'T', p:'P' }, 'q-ai': { s:'S', q:'Q' }, 'q-call': { sv:'SV', si:'SI', qv:'QV', qi:'QI' }, 'q-dinner': { nv:'NV', xv:'XV', ni:'NI', xi:'XI' }, 'q-poster': { ts:'TS', tq:'TQ', ps:'PS', pq:'PQ' }, 'q-bad-paper': { s:'S', q:'Q' }, 'q-dinner-table': { tn:'TN', tx:'TX', pn:'PN', px:'PX' }, 'q-good-paper': { x:'X', n:'N' } };
const answersFor = (code) => Object.fromEntries(Object.entries(Q).map(([q, ch]) => [q, Object.entries(ch).find(([, p]) => [...p].every((x) => code.includes(x)))[0]]));
const check = (label, ok, detail = '') => { console.log(ok ? 'PASS' : 'FAIL', label, detail); if (!ok) process.exitCode = 1; };

const CASES = [
  { code: 'TSVX', name: 'Eunchae Lee', aff: 'KAIST DxD Lab', contact: 'leeeunchae@kaist.ac.kr', about: "Hi I'm Eunchae from DxD lab, nice to meet you!!", p: 'Dreamy', c: 'Quietly attentive' },
  { code: 'PSVN', name: 'Alexandria Montgomery-Smith', aff: 'Carnegie Mellon University HCI Institute', contact: '@alex_hci on every platform', about: 'WWW MMM: usability studies, coffee & ramen near the venue!!', p: 'Good-humoured', c: 'Unflappable when plans go sideways' },
  { code: 'TSIX', name: 'Kim', contact: '', about: 'hello!', p: 'Calm', c: 'Big-picture minded' },
  { code: 'PQIN', name: '김은채 Eunchae', aff: '서울대학교 HCC Lab', contact: 'eunchae@snu.ac.kr', about: 'Speculative design 🌙 + telescopes. Say hi!', p: 'Contemplative', c: 'Delighted by wild ideas' },
];

(async () => {
  const browser = await chromium.launch();
  for (const [i, k] of CASES.entries()) {
    const ctx = await browser.newContext({ ...devices['iPhone 14'], deviceScaleFactor: 2, acceptDownloads: true });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(base + '/', { waitUntil: 'networkidle' });
    await page.locator('input[aria-label="Your name"]').pressSequentially('Card ' + k.code + ' ' + Date.now().toString(36));
    await page.locator('input[aria-label="Your password"]').pressSequentially('card-1234');
    await page.click('button[type=submit]'); await page.waitForURL('**/play'); await page.waitForTimeout(1200);
    await page.evaluate((a) => { const key='hcirti.game.v4'; const s=JSON.parse(localStorage.getItem(key)); s.state.answers=a; s.state.currentSceneId='14-loading'; s.state.card={name:'',contact:'',about:'',personality:[],collaboration:[]}; s.state.cardLink=null; localStorage.setItem(key, JSON.stringify(s)); }, answersFor(k.code));
    await page.goto(base + '/play', { waitUntil: 'networkidle' });
    await page.waitForURL('**/result', { timeout: 20000 }); await page.waitForTimeout(800);
    await page.getByRole('button', { name: /create shareable card/i }).click(); await page.waitForURL('**/card'); await page.waitForTimeout(800);
    await page.getByLabel('name').fill(k.name);
    if (k.aff) await page.getByLabel('affiliation').fill(k.aff);
    if (k.contact) await page.getByLabel('contact').fill(k.contact);
    await page.getByLabel('a little about me').fill(k.about.slice(0, 60));
    for (const w of [k.p, k.c]) { const b = page.getByRole('button', { name: w, exact: true }); await b.scrollIntoViewIfNeeded(); await b.click(); }
    if (i === 0) await page.screenshot({ path: 'scripts/e2e/out/card/settings.png', fullPage: true });
    await page.getByRole('button', { name: /create my card/i }).click();
    await page.waitForURL('**/card/mine', { timeout: 15000 }); await page.waitForTimeout(1500);
    await page.screenshot({ path: `scripts/e2e/out/card/mine-${k.code}.png`, fullPage: true });

    // decode the QR exactly as drawn: SVG → canvas → jsQR
    let link = null;
    if (JSQR) {
      await page.addScriptTag({ path: JSQR });
      link = await page.evaluate(async () => {
        const svg = document.querySelector('svg title')?.parentElement;
        const xml = new XMLSerializer().serializeToString(svg);
        const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml); await img.decode();
        const c = document.createElement('canvas'); c.width = c.height = 400; const g = c.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, 400, 400); g.imageSmoothingEnabled = false; g.drawImage(img, 40, 40, 320, 320);
        const d = g.getImageData(0, 0, 400, 400); const r = window.jsQR(d.data, 400, 400); return r ? r.data : null;
      });
    }
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('hcirti.game.v4')).state.cardLink);
    check(`${k.code}: QR decodes to the card link`, !!link && link === stored, `${(link || '').slice(0, 70)}…`);

    // the link opens the same card on another phone, no login
    const other = await (await browser.newContext({ ...devices['Pixel 7'] })).newPage();
    await other.goto(link || stored, { waitUntil: 'networkidle' }); await other.waitForTimeout(1500);
    const body = await other.locator('body').innerText();
    check(`${k.code}: link opens the card elsewhere`, body.includes(k.code) && body.includes(k.about.slice(0, 12)) && body.toLowerCase().includes('nice to meet you'), body.replace(/\s+/g, ' ').slice(0, 90));
    if (i === 0) await other.screenshot({ path: 'scripts/e2e/out/card/shared-TSVX.png', fullPage: true });
    await other.context().close();

    // the card is shown as a real PNG over the live card, so a long-press saves it
    if (i === 0 || i === 3) {
      const img = page.locator('img[alt$="HCIrti card"]');
      await img.waitFor({ timeout: 15000 }).catch(() => {});
      const src = (await img.count()) ? await img.getAttribute('src') : '';
      const out = `scripts/e2e/out/card/saved-${k.code}.png`;
      if (src && src.startsWith('data:image/png;base64,')) fs.writeFileSync(out, Buffer.from(src.split(',')[1], 'base64'));
      const box = (await img.count()) ? await img.boundingBox() : null;
      check(`${k.code}: card is a long-pressable PNG`, fs.existsSync(out) && fs.statSync(out).size > 20000 && box && Math.abs(box.width - 369 * (box.width / 369)) < 1, `${src ? Math.round(src.length / 1024) + ' KB' : 'no image'}`);
    }
    check(`${k.code}: no page errors`, errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  await browser.close();
})();
