const { chromium, devices } = require('playwright');
const CODES = ['TSVN','TSVX','TSIN','TSIX','TQVN','TQVX','TQIN','TQIX','PSVN','PSVX','PSIN','PSIX','PQVN','PQVX','PQIN','PQIX'];
const Q = { 'q-tablets': { tv:'TV', ti:'TI', pv:'PV', pi:'PI' }, 'q-coauthor': { i:'I', v:'V' }, 'q-reading-group': { n:'N', x:'X' }, 'q-next-topic': { t:'T', p:'P' }, 'q-ai': { s:'S', q:'Q' }, 'q-call': { sv:'SV', si:'SI', qv:'QV', qi:'QI' }, 'q-dinner': { nv:'NV', xv:'XV', ni:'NI', xi:'XI' }, 'q-poster': { ts:'TS', tq:'TQ', ps:'PS', pq:'PQ' }, 'q-bad-paper': { s:'S', q:'Q' }, 'q-dinner-table': { tn:'TN', tx:'TX', pn:'PN', px:'PX' }, 'q-good-paper': { x:'X', n:'N' } };
const answersFor = (code) => Object.fromEntries(Object.entries(Q).map(([q, ch]) => [q, Object.entries(ch).find(([, p]) => [...p].every((x) => code.includes(x)))[0]]));
(async () => {
  const browser = await chromium.launch();
  const fs = require('fs'); fs.mkdirSync('scripts/e2e/out/both', { recursive: true });
  let ok = true;
  for (const code of CODES) {
    const page = await (await browser.newContext({ ...devices['iPhone 14'], deviceScaleFactor: 2 })).newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
    await page.goto('http://localhost:3100/', { waitUntil: 'networkidle' });
    await page.locator('input[aria-label="Your name"]').pressSequentially('Type ' + code);
    await page.locator('input[aria-label="Your password"]').pressSequentially('type-' + code.toLowerCase());
    await page.click('button[type=submit]'); await page.waitForURL('**/play'); await page.waitForTimeout(1200);
    await page.evaluate((a) => { const k='hcirti.game.v4'; const st=JSON.parse(localStorage.getItem(k)); st.state.answers=a; st.state.currentSceneId='14-loading'; st.state.card={name:'',contact:'',about:'',personality:[],collaboration:[]}; localStorage.setItem(k, JSON.stringify(st)); }, answersFor(code));
    await page.goto('http://localhost:3100/play?direct=1', { waitUntil: 'networkidle' });
    await page.waitForURL('**/result', { timeout: 20000 }); await page.waitForTimeout(1500);
    const shown = (await page.locator('.font-press').first().innerText()).trim();
    await page.screenshot({ path: `scripts/e2e/out/both/${code}-15.png`, fullPage: true });
    await page.getByRole('button', { name: /create shareable card/i }).click(); await page.waitForURL('**/card'); await page.waitForTimeout(800);
    await page.getByRole('button', { name: 'Dreamy', exact: true }).click();
    await page.getByRole('button', { name: 'Quietly attentive', exact: true }).click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: `scripts/e2e/out/both/${code}-16.png`, fullPage: true });
    const good = shown === code && errors.length === 0; ok = ok && good;
    console.log(code, good ? 'OK' : 'PROBLEM', shown, errors);
    await page.context().close();
  }
  console.log('all ok:', ok);
  await browser.close();
})();
