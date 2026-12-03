// Screenshots of the result scenario for Figma (Flow → 시나리오_게임결과), one per screen, TSVX sample:
//   1 loading · 2 result · 2-1 result explanation · 3 card setting (empty, the two question lists, the
//   submission search, filled)
//   4-1 my card (front, back) · 4-2 scanner · 4-3 scanned card (front, back; the back of one whose
//   submission is in the conference programme, its title a link) · 4-4 collection
// 402 wide at 2x, into scripts/e2e/out/flow/ (or the folder given).
//
// The server is played by this script: every Supabase RPC the pages make is answered here (mockServer), so
// the pages look as they do in production (the stats block, short card links and their sparse QR codes) and
// no test account reaches the real project. It needs a build that has *a* Supabase URL, any will do:
//   NEXT_PUBLIC_SUPABASE_URL=http://supabase.mock NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=mock pnpm build && pnpm start -p 3100
//   node scripts/e2e/capture-card-flow.cjs [outDir]
// (Build again without those two afterwards: the offline check scripts expect a build without a server.)
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const { fillPrompts } = require('./prompts.cjs');
const base = process.env.BASE || 'http://localhost:3100';
const OUT = process.argv[2] || 'scripts/e2e/out/flow';
fs.mkdirSync(OUT, { recursive: true });
const VIEW = { viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const TSVX = { 'q-tablets': 'tv', 'q-coauthor': 'v', 'q-reading-group': 'x', 'q-next-topic': 't', 'q-ai': 's', 'q-call': 'sv', 'q-dinner': 'xv', 'q-poster': 'ts', 'q-bad-paper': 's', 'q-dinner-table': 'tx', 'q-good-paper': 'x' };
const ME = { name: 'Eunchae Lee', affiliation: 'KAIST DxD Lab', contact: 'leeeunchae@kaist.ac.kr', about: "Hi I'm Eunchae from DxD lab, nice to meet you!!" };
const MY_SLUG = 'k7m2x9qa';
// Three of the sample collection's people (src/content/demo.ts), under the short ids a server would give them.
const DANIEL = 'dn4k2m8q';
const FRIENDS = {
  [DANIEL]: { name: 'Daniel Ortiz', affiliation: 'Carnegie Mellon HCII', contact: 'daniel@example.org', about: 'Speculative design, coffee, repeat.', prompts: [{ q: 'rejected', a: 'The diary study: four tries in 14 months' }, { q: 'geek', a: 'mechanical keyboards and bad sci-fi' }], paper: '', type: 'PQIN' },
  hw7x3p5t: { name: 'Hannah Weber', affiliation: 'TU Berlin', contact: 'hannah@example.org', about: 'I build odd tools for odd jobs.', prompts: [{ q: 'stuck', a: 'Rebuild the prototype out of bicycle inner tubes' }, { q: 'teach-me', a: 'sourdough. Mine keeps dying.' }], paper: '', type: 'TSIX' },
  yt9c6r2v: { name: 'Yuki Tanaka', affiliation: 'University of Tokyo', contact: 'yuki@example.org', about: 'Fieldwork is my happy place.', prompts: [], paper: '', type: 'PSIX' },
};
// A card whose submission is in the conference programme (a paper with a title a card keeps letter for letter): on its
// back the title is a link to the ACM Digital Library. Not in the collection: it is opened after that is shot.
const programme = JSON.parse(fs.readFileSync('public/data/chi-submissions.json', 'utf8'));
const listed = programme.items.find((r) => programme.kinds[r[1]] === 'Paper' && r[3] && /^[\x20-\x7e]+$/.test(r[0]) && r[0].length > 60 && r[0].length < 110);
const LINKED = 'jn6w3t9k';
FRIENDS[LINKED] = { name: 'Jin Ahn', affiliation: 'Yonsei University', contact: 'jin@example.org', about: 'Tutorials, tooltips and other small kindnesses.', prompts: [{ q: 'desperate', a: 'Handed out flyers in a moving subway car' }, { q: 'buddy', a: 'reads the appendix first' }], paper: listed[0], type: 'TQVX' };
// Made-up numbers for "CHI 2027 HCIrti stats" (140 players).
const STATS = { TSVX: 21, PQIN: 17, TSIX: 15, PSVN: 13, TQVX: 11, PSIX: 10, TSVN: 9, PQVX: 8, TQIN: 7, PSIN: 6, TSIN: 5, PQIX: 5, TQVN: 4, PSVX: 4, PQVN: 3, TQIX: 2 };
const TOTAL = Object.values(STATS).reduce((a, b) => a + b, 0);

/** The server, played here: the answer to every RPC in src/lib/sync.ts. `db` is shared by the browsers of one run. */
function mockServer(ctx, db) {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS' };
  return ctx.route('**/rest/v1/rpc/*', (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const fn = new URL(req.url()).pathname.split('/').pop();
    const p = req.postDataJSON() || {};
    const answers = {
      login: () => [{ account_id: 'mock-account', token: 'mock-token', name: p.p_name, current_scene_id: null, answers: {}, is_new: true }],
      save_progress: () => null,
      save_result: () => null,
      get_type_stats: () => Object.entries(STATS).map(([type_code, player_count]) => ({ type_code, player_count, share: player_count / TOTAL })),
      save_card: () => { db.cards[MY_SLUG] = p.p_card; return MY_SLUG; },
      get_my_card: () => (db.cards[MY_SLUG] && !FRIENDS[MY_SLUG] ? [{ card: db.cards[MY_SLUG], card_slug: MY_SLUG }] : []),
      get_card: () => db.cards[p.p_slug] ?? null,
      collect_card: () => {
        const card = db.cards[p.p_slug] ?? null;
        if (card && !db.collection.some((c) => c.card_slug === p.p_slug)) db.collection.push({ card_slug: p.p_slug, card, collected_at: new Date().toISOString() });
        return card;
      },
      get_collection: () => db.collection,
    };
    if (!answers[fn]) return route.fulfill({ status: 404, headers: cors, contentType: 'application/json', body: JSON.stringify({ message: `no mock for ${fn}` }) });
    return route.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify(answers[fn]()) });
  });
}

/** Pauses the CSS animations whose name starts with `prefix` at `ms`, so a still shows a chosen moment. */
const freeze = (page, prefix, ms) => page.evaluate(([prefix, ms]) => { for (const a of document.getAnimations()) if ((a.animationName || '').startsWith(prefix)) { a.pause(); a.currentTime = ms; } }, [prefix, ms]);
const settle = (page) => page.evaluate(() => { document.activeElement?.blur(); scrollTo(0, 0); });

(async () => {
  const day = 24 * 3600 * 1000;
  const db = { cards: { ...FRIENDS }, collection: ['hw7x3p5t', 'yt9c6r2v'].map((slug, i) => ({ card_slug: slug, card: FRIENDS[slug], collected_at: new Date(Date.now() - (i + 1) * day).toISOString() })) };
  const shot = async (page, name, opts = { fullPage: true }) => { await page.screenshot({ path: `${OUT}/${name}.png`, ...opts }); console.log('saved', name); };

  // The scanner's camera: a friend's card held in front of it. Its QR is blurred, so the scanner keeps looking
  // and the screen stays for its screenshot.
  let browser = await chromium.launch();
  {
    const ctx = await browser.newContext(VIEW); await mockServer(ctx, db);
    const page = await ctx.newPage();
    await page.goto(`${base}/c?id=${DANIEL}`, { waitUntil: 'networkidle' }); await page.locator('.flip svg:has(title)').waitFor(); await page.waitForTimeout(800);
    await freeze(page, 'flip-', 0);
    const card = await page.locator('.flip').boundingBox(), qr = await page.locator('.flip svg:has(title)').boundingBox();
    await page.locator('.flip').screenshot({ path: `${OUT}/camera-card.png` });
    const box = [qr.x - card.x - 4, qr.y - card.y - 4, qr.x - card.x + qr.width + 4, qr.y - card.y + qr.height + 4].map((v) => Math.round((v * 2 * 520) / (card.height * 2)));
    execFileSync('python3', ['-I', '-c', `
from PIL import Image, ImageFilter
card = Image.open('${OUT}/camera-card.png').convert('RGB')
card = card.resize((round(card.width * 520 / card.height), 520), Image.LANCZOS)
box = (${box.join(',')})
card.paste(card.crop(box).filter(ImageFilter.GaussianBlur(5)), box)
desk = Image.new('RGB', (720, 720), (229, 221, 208))
tilted = card.convert('RGBA').rotate(-7, expand=True, resample=Image.BICUBIC)
desk.paste(tilted, ((720 - tilted.width) // 2, (720 - tilted.height) // 2), tilted)
desk.filter(ImageFilter.GaussianBlur(0.9)).save('${OUT}/camera.png')
`]);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-loop', '1', '-i', `${OUT}/camera.png`, '-t', '1', '-r', '10', '-pix_fmt', 'yuv420p', `${OUT}/camera.y4m`]);
    await browser.close();
  }

  browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${OUT}/camera.y4m`] });
  const ctx = await browser.newContext({ ...VIEW, permissions: ['camera'] }); await mockServer(ctx, db);
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));

  // start → the story's answers → 1 loading
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.locator('input[aria-label="Your name"]').pressSequentially(ME.name);
  await page.locator('input[aria-label="Your password"]').pressSequentially('capture-flow');
  await page.click('button[type=submit]'); await page.waitForURL('**/play'); await page.waitForTimeout(1200);
  await page.evaluate((a) => { const k = 'hcirti.game.v4'; const s = JSON.parse(localStorage.getItem(k)); s.state.answers = a; s.state.currentSceneId = '14-loading'; localStorage.setItem(k, JSON.stringify(s)); }, TSVX);
  await page.goto(base + '/play?hold=1', { waitUntil: 'networkidle' }); await page.waitForTimeout(1500);
  await shot(page, '1-loading', {});

  // 2 result: the card button stands straight, its glint half-way across, three of its sparkles lit
  await page.goto(base + '/play?direct=1', { waitUntil: 'networkidle' }); await page.waitForURL('**/result', { timeout: 20000 });
  await page.getByText(`${TOTAL} people`, { exact: false }).first().waitFor({ timeout: 10000 }); await page.waitForTimeout(1500);
  await freeze(page, 'cta-', 3200);
  await shot(page, '2-result');

  // 2-1 result explanation: the first axis's card with its questions, then the other three (their dots)
  await page.getByRole('button', { name: /result explanation/i }).click(); await page.waitForURL('**/result/explain'); await page.waitForTimeout(1000);
  await shot(page, '2-1-result-explanation');
  let shown = 'approach';
  for (const [axis, title, name] of [['outcome', 'What to Aim for', 'aim'], ['argument', 'How to Argue', 'argue'], ['community', 'Where to Contribute', 'contribute']]) {
    await page.locator(`[data-axis="${shown}"]`).getByRole('button', { name: title, exact: true }).click(); await page.waitForTimeout(1000);
    await shot(page, `2-1-result-explanation-${name}`);
    shown = axis;
  }
  await page.goBack(); await page.waitForURL('**/result'); await page.waitForTimeout(800);

  // 3 card setting: as it opens, the list of questions, and filled in
  await page.getByRole('button', { name: /create shareable card/i }).click(); await page.waitForURL('**/card'); await page.waitForTimeout(800);
  await page.getByLabel('affiliation').fill(ME.affiliation);
  await page.getByLabel('contact').fill(ME.contact);
  await page.getByLabel('a little about me').fill(ME.about);
  await settle(page); await page.waitForTimeout(400);
  await shot(page, '3-card-setting-empty');
  // The two question lists, each over the part of the page its slot is on.
  const dialog = page.getByRole('dialog', { name: 'Pick a question' });
  for (const [n, name] of [[1, '3-card-setting-question-list'], [2, '3-card-setting-question-list-2']]) {
    await page.locator(`[data-prompt-slot="${n}"] button`).click(); await dialog.waitFor(); await page.waitForTimeout(700);
    await shot(page, name, {});
    await page.keyboard.press('Escape'); await dialog.waitFor({ state: 'detached' });
  }
  // The search of "my CHI’27 submission", over the end of the page (the title typed here is replaced just below).
  const search = page.getByRole('dialog', { name: 'My CHI’27 submission' });
  await page.locator('[data-submission]').click(); await search.waitFor();
  await search.getByLabel('Submission title').pressSequentially('tangible'); await page.waitForTimeout(700);
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await shot(page, '3-card-setting-submission-search', {});
  await page.keyboard.press('Escape'); await search.waitFor({ state: 'detached' });
  await fillPrompts(page);
  await settle(page); await page.waitForTimeout(400);
  await shot(page, '3-card-setting');

  // 4-1 my card, front and back (after a look at the collection, so its button counts the two cards already there)
  await page.getByRole('button', { name: /create my card/i }).click(); await page.waitForURL('**/card/mine', { timeout: 15000 }); await page.waitForTimeout(1200);
  await page.goto(base + '/cards', { waitUntil: 'networkidle' }); await page.waitForTimeout(1500);
  await page.goto(base + '/card/mine', { waitUntil: 'networkidle' }); await page.locator('.flip-back img').waitFor({ timeout: 20000 }); await page.waitForTimeout(600);
  await freeze(page, 'flip-peek', 0);
  await shot(page, '4-1-my-card');
  await page.locator('.flip-card').tap(); await page.waitForTimeout(1000);
  await shot(page, '4-1-my-card-back');

  // 4-2 scanner
  await page.locator('.flip-card').tap(); await page.waitForTimeout(800);
  await page.getByRole('button', { name: /scan a friend's qr/i }).click(); await page.waitForURL('**/scan'); await page.waitForTimeout(3000);
  if (new URL(page.url()).pathname !== '/scan') throw new Error('the scanner read the blurred QR and left: ' + page.url());
  await shot(page, '4-2-scan-qr');

  // 4-3 the card the scan opens, front and back
  await page.goto(`${base}/c?id=${DANIEL}`, { waitUntil: 'networkidle' }); await page.getByText('saved to my collection').waitFor({ timeout: 10000 }); await page.waitForTimeout(1200);
  await freeze(page, 'flip-peek', 0);
  await shot(page, '4-3-scanned-card');
  await page.locator('.flip-card').tap(); await page.waitForTimeout(1000);
  await shot(page, '4-3-scanned-card-back');

  // 4-4 collection
  await page.goto(base + '/cards', { waitUntil: 'networkidle' }); await page.waitForTimeout(1500);
  await shot(page, '4-4-collection');

  // 4-3 once more: the back of a card whose submission is in the programme, the title a link
  await page.goto(`${base}/c?id=${LINKED}`, { waitUntil: 'networkidle' }); await page.getByText('saved to my collection').waitFor({ timeout: 10000 }); await page.waitForTimeout(1200);
  await page.locator('.flip-card').tap(); await page.locator('.flip-back a[data-submission-link]').waitFor({ timeout: 10000 }); await page.waitForTimeout(1000);
  await shot(page, '4-3-scanned-card-back-link');

  const link = await page.evaluate(() => JSON.parse(localStorage.getItem('hcirti.game.v4')).state.cardLink);
  console.log(JSON.stringify({ myLink: link, collected: db.collection.map((c) => c.card.name), errors }));
  if (errors.length || !/\/c\?id=/.test(link)) process.exitCode = 1;
  await browser.close();
})();
