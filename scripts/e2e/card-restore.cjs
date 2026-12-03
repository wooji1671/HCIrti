// The card follows the account: made on one device, it shows on every device the player logs in on.
//  - "PC": log in, finish the game, make a card (the server keeps it on the account)
//  - "phone" (another browser, the same name + password): the result offers "share my card" instead of
//    "Create Shareable Card", /card/mine shows the same card with the same QR link, "edit my card" has its settings
//  - logging in again brings the server's card, even over a draft half-edited on this device
//  - a phone that logged in before the card existed finds it the next time it shows the result
//  - another account gets nothing of it; a server without get_my_card (migration 20261203000000_my_card.sql
//    not applied) behaves as before: the game works, the card is just not there
// The script plays the server (no network, nothing is written anywhere), so it needs a build with a
// placeholder Supabase URL, like capture-card-flow.cjs (README):
//   NEXT_PUBLIC_SUPABASE_URL=http://supabase.mock NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=mock pnpm build && pnpm start -p 3100
// Usage: node scripts/e2e/card-restore.cjs [outDir]
const { chromium } = require('playwright');
const fs = require('fs');
const { SAMPLE, SAMPLE_PAPER, fillPrompts } = require('./prompts.cjs');
const base = process.env.BASE || 'http://localhost:3100';
const OUT = process.argv[2] || 'scripts/e2e/out/card-restore';
fs.mkdirSync(OUT, { recursive: true });
const KEY = 'hcirti.game.v4';
const check = (label, ok, detail = '') => { console.log(ok ? 'PASS' : 'FAIL', label, detail); if (!ok) process.exitCode = 1; };
const Q = { 'q-tablets': { tv:'TV', ti:'TI', pv:'PV', pi:'PI' }, 'q-coauthor': { i:'I', v:'V' }, 'q-reading-group': { n:'N', x:'X' }, 'q-next-topic': { t:'T', p:'P' }, 'q-ai': { s:'S', q:'Q' }, 'q-call': { sv:'SV', si:'SI', qv:'QV', qi:'QI' }, 'q-dinner': { nv:'NV', xv:'XV', ni:'NI', xi:'XI' }, 'q-poster': { ts:'TS', tq:'TQ', ps:'PS', pq:'PQ' }, 'q-bad-paper': { s:'S', q:'Q' }, 'q-dinner-table': { tn:'TN', tx:'TX', pn:'PN', px:'PX' }, 'q-good-paper': { x:'X', n:'N' } };
const answersFor = (code) => Object.fromEntries(Object.entries(Q).map(([q, ch]) => [q, Object.entries(ch).find(([, p]) => [...p].every((x) => code.includes(x)))[0]]));

/**
 * The server, as the migrations define it, for every browser of this script: accounts by name + password,
 * each with its progress and its card. `calls` counts the RPCs; `myCard: false` is a server without get_my_card.
 */
function server() {
  const db = { accounts: [], calls: {}, myCard: true };
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS' };
  const byToken = (token) => db.accounts.find((a) => a.token === token);
  db.attach = (ctx) => ctx.route('**/rest/v1/rpc/*', (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const fn = new URL(req.url()).pathname.split('/').pop();
    const p = req.postDataJSON() || {};
    db.calls[fn] = (db.calls[fn] || 0) + 1;
    const answers = {
      login: () => {
        let a = db.accounts.find((x) => x.name.toLowerCase() === p.p_name.trim().toLowerCase() && x.password === p.p_password);
        const isNew = !a;
        if (!a) db.accounts.push((a = { id: `account-${db.accounts.length + 1}`, token: `token-${db.accounts.length + 1}`, name: p.p_name.trim(), password: p.p_password, scene: null, answers: {}, card: null, slug: null }));
        return [{ account_id: a.id, token: a.token, name: a.name, current_scene_id: a.scene, answers: a.answers, is_new: isNew }];
      },
      save_progress: () => { const a = byToken(p.p_token); if (a) { a.scene = p.p_scene; a.answers = p.p_answers; } return null; },
      save_result: () => null,
      get_type_stats: () => [],
      save_card: () => { const a = byToken(p.p_token); a.card = p.p_card; a.slug = a.slug || `slug${a.id.slice(-1)}x7k2`; return a.slug; },
      get_my_card: () => { const a = byToken(p.p_token); return a && a.card ? [{ card: a.card, card_slug: a.slug }] : []; },
      get_card: () => (db.accounts.find((a) => a.slug === p.p_slug) || {}).card ?? null,
      collect_card: () => (db.accounts.find((a) => a.slug === p.p_slug) || {}).card ?? null,
      get_collection: () => [],
    };
    if (!answers[fn] || (fn === 'get_my_card' && !db.myCard)) return route.fulfill({ status: 404, headers: cors, contentType: 'application/json', body: JSON.stringify({ code: 'PGRST202', message: `Could not find the function public.${fn} in the schema cache` }) });
    return route.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify(answers[fn]()) });
  });
  return db;
}

(async () => {
  const browser = await chromium.launch();
  const db = server();
  const errors = [];
  /** A device: its own storage, the same server. */
  const device = async (viewport) => {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, hasTouch: true, isMobile: viewport.width < 600 });
    await db.attach(ctx);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    return page;
  };
  const state = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)).state, KEY);
  /** The start screen: name + password, START, into the game. */
  const logIn = async (page, name, password) => {
    await page.goto(base + '/', { waitUntil: 'networkidle' }); await page.waitForTimeout(600);
    await page.getByLabel('Your name').fill(name); await page.getByLabel('Your password').fill(password);
    await page.click('button[type=submit]'); await page.waitForURL('**/play', { timeout: 20000 });
  };
  const createButton = (page) => page.getByRole('button', { name: /create shareable card/i });
  const shareButton = (page) => page.getByRole('button', { name: /share my card/i });

  // --- the PC: play, then make the card -------------------------------------------------------
  const pc = await device({ width: 1280, height: 800 });
  await logIn(pc, 'Eunchae Lee', 'pw-1234');
  check('a new account has no card to bring: the server is asked, nothing comes', db.calls.get_my_card === 1 && (await state(pc)).cardLink === null);
  // The game as played to its end: every answer, and the loading screen next (what save_progress stores after the last choice).
  const answers = answersFor('TSVX');
  await pc.evaluate(([k, a]) => { const s = JSON.parse(localStorage.getItem(k)); s.state.answers = a; s.state.currentSceneId = '14-loading'; localStorage.setItem(k, JSON.stringify(s)); }, [KEY, answers]);
  Object.assign(db.accounts[0], { scene: '14-loading', answers });
  await pc.goto(base + '/play?direct=1', { waitUntil: 'networkidle' });
  await pc.waitForURL('**/result', { timeout: 20000 }); await pc.waitForTimeout(800);
  await createButton(pc).click(); await pc.waitForURL('**/card'); await pc.waitForTimeout(600);
  await pc.getByLabel('affiliation').fill('KAIST DxD Lab'); await pc.getByLabel('contact').fill('eunchae@example.org'); await pc.getByLabel('a little about me').fill('Nice to meet you!');
  await fillPrompts(pc);
  await pc.getByRole('button', { name: /create my card/i }).click(); await pc.waitForURL('**/card/mine', { timeout: 15000 }); await pc.waitForTimeout(800);
  const made = await state(pc);
  check('PC: the card is made and the server has it under a short id', !!db.accounts[0].card && /\/c\?id=slug1x7k2$/.test(made.cardLink), made.cardLink);

  // --- the phone: the same account, a browser that never made a card ------------------------------
  const phone = await device({ width: 402, height: 874 });
  await logIn(phone, 'Eunchae Lee', 'pw-1234');
  let s = await state(phone);
  check('phone: logging in brings the card with the account', s.cardLink === made.cardLink && s.card.name === 'Eunchae Lee' && s.card.affiliation === 'KAIST DxD Lab', `${s.cardLink} ${s.card.name}`);
  await phone.waitForURL('**/result', { timeout: 30000 }); await phone.waitForTimeout(1000);
  check('phone: the game is played, and the result offers "share my card", not "create"', (await shareButton(phone).count()) === 1 && (await createButton(phone).count()) === 0 && (await phone.locator('[data-attention]').count()) === 0);
  await phone.screenshot({ path: `${OUT}/phone-result.png` });
  await shareButton(phone).click(); await phone.waitForURL('**/card/mine'); await phone.waitForTimeout(1200);
  const front = (await phone.locator('.flip-front').innerText()).replace(/\s+/g, ' ');
  const back = (await phone.locator('.flip-back').innerText()).replace(/\s+/g, ' ');
  check('phone: my card is the one made on the PC, front and back', /Eunchae Lee/i.test(front) && /KAIST DXD LAB/i.test(front) && /TSVX/.test(front) && SAMPLE.every(([, a]) => back.includes(a)) && back.includes(SAMPLE_PAPER), front.slice(0, 80));
  const qr = await phone.evaluate(() => !!document.querySelector('.flip-front svg title'));
  check('phone: …with its QR (the same link as on the PC)', qr && (await state(phone)).cardLink === made.cardLink);
  await phone.screenshot({ path: `${OUT}/phone-my-card.png` });
  await phone.getByRole('button', { name: /edit my card/i }).click(); await phone.waitForURL('**/card'); await phone.waitForTimeout(600);
  check('phone: "edit my card" has the settings of the PC', (await phone.getByLabel('name', { exact: true }).inputValue()) === 'Eunchae Lee' && (await phone.getByLabel(/^Answer 1/).inputValue()) === SAMPLE[0][1] && (await phone.getByLabel(/^Answer 2/).inputValue()) === SAMPLE[1][1] && (await phone.getByLabel(/^Answer 3/).inputValue()) === SAMPLE[2][1] && (await phone.getByLabel('Paper title').inputValue()) === SAMPLE_PAPER && !(await phone.getByRole('button', { name: /create my card/i }).isDisabled()));

  // --- edited on the phone: the PC gets it at its next login, even over a draft --------------------
  await phone.getByLabel('a little about me').fill('Edited on my phone'); await phone.getByRole('button', { name: /create my card/i }).click();
  await phone.waitForURL('**/card/mine', { timeout: 15000 }); await phone.waitForTimeout(600);
  check('phone: an edit is saved under the same short id', db.accounts[0].card.about === 'Edited on my phone' && (await state(phone)).cardLink === made.cardLink);
  await pc.getByRole('button', { name: /edit my card/i }).click(); await pc.waitForURL('**/card'); await pc.waitForTimeout(500);
  await pc.getByLabel('a little about me').fill('a draft never saved'); await pc.waitForTimeout(200);
  await logIn(pc, 'Eunchae Lee', 'pw-1234');
  s = await state(pc);
  check('PC: logging in again shows the card as the server has it now', s.card.about === 'Edited on my phone' && s.cardLink === made.cardLink, s.card.about);

  // --- a device that logged in before the card existed ------------------------------------------------
  const tablet = await device({ width: 402, height: 874 });
  db.accounts.push({ id: 'account-2', token: 'token-2', name: 'Late Card', password: 'pw-1234', scene: '14-loading', answers: answersFor('PQIN'), card: null, slug: null });
  await logIn(tablet, 'Late Card', 'pw-1234');
  await tablet.waitForURL('**/result', { timeout: 30000 }); await tablet.waitForTimeout(1000);
  check('no card yet: the result asks to create one', (await createButton(tablet).count()) === 1 && (await shareButton(tablet).count()) === 0 && (await state(tablet)).cardLink === null);
  check('…and it has nothing of the other account', (await state(tablet)).card.name !== 'Eunchae Lee');
  // The card is made elsewhere meanwhile; this device shows the result again.
  Object.assign(db.accounts[1], { card: { name: 'Late Card', affiliation: '', contact: '', about: 'made elsewhere', prompts: [{ q: 'goat', a: 'my advisor' }, { q: 'together', a: 'write a paper' }], paper: '', type: 'PQIN' }, slug: 'late9q2m' });
  await tablet.reload({ waitUntil: 'networkidle' }); await tablet.waitForTimeout(1200);
  check('made on another device since: the result finds it and offers "share my card"', new URL(tablet.url()).pathname === '/result' && (await shareButton(tablet).count()) === 1 && /\/c\?id=late9q2m$/.test((await state(tablet)).cardLink), `${tablet.url()} ${(await state(tablet)).cardLink}`);
  // A card this device already shows is not fetched again on the result (its settings may be half-edited).
  const asked = db.calls.get_my_card;
  await tablet.reload({ waitUntil: 'networkidle' }); await tablet.waitForTimeout(800);
  check('…and once it has the card, the result does not ask again', db.calls.get_my_card === asked, `${asked} → ${db.calls.get_my_card}`);

  // --- a server without get_my_card (the migration is not applied) ------------------------------------
  const legacy = server(); legacy.accounts.push(...db.accounts); legacy.myCard = false;
  const other = await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  await legacy.attach(other);
  const page = await other.newPage(); page.on('pageerror', (e) => errors.push(e.message));
  await logIn(page, 'Eunchae Lee', 'pw-1234');
  await page.waitForURL('**/result', { timeout: 30000 }); await page.waitForTimeout(1000);
  check('a server without get_my_card: the game still opens, the card is just not there (as before)', legacy.calls.get_my_card >= 1 && (await createButton(page).count()) === 1 && (await state(page)).cardLink === null, `asked ${legacy.calls.get_my_card}×`);

  check('no page errors', errors.length === 0, errors.join(' | '));
  await browser.close();
})();
