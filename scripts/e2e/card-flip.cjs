// The two-sided card (<FlipCard>): the answered questions and the submission's title are on the back.
//  - /c, a card with a back: the line "tap the card to flip it", the front "tries to turn" by itself
//    (flip-peek) until the first flip, a tap turns it over and back, the line is a button too (keyboard)
//  - the back: each answer under its question in the order of the settings screen, then the submission
//    ("come to my session!", nothing before it); two answers; only a title; every field at its limit still fits
//  - a card without a back: no line, no peek, no flip, the buttons where they were
//  - reduced motion: no animation, the faces just swap
//  - /card/mine: both faces become long-pressable PNGs, the one in view is the one on top; a new visit starts on the front
//  - a submission that is in the conference programme is a link on the back: a tap opens it in the ACM Digital
//    Library in a new tab and does not turn the card; on my own card too, over the image a long-press saves
// Offline (test shortcut); doi.org is answered here, nothing leaves the machine. Usage: node scripts/e2e/card-flip.cjs [out dir]
const fs = require('fs');
const { chromium, devices } = require('playwright');
const { fillPrompts, SAMPLE, SAMPLE_PAPER } = require('./prompts.cjs');
const base = process.env.BASE || 'http://localhost:3100';
const OUT = process.argv[2] || 'scripts/e2e/out/card-flip';
fs.mkdirSync(OUT, { recursive: true });
const check = (label, ok, detail = '') => { console.log(ok ? 'PASS' : 'FAIL', label, detail); if (!ok) process.exitCode = 1; };
const enc = (c) => Buffer.from(JSON.stringify([c.name, c.contact, c.about, '', '', c.type, c.affiliation, (c.prompts || []).map((p) => [p.q, p.a]), c.paper || '']), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fill = (text, n) => (text + ' ').repeat(20).slice(0, n).trim().padEnd(n, 'm');
const person = { name: 'Minji Park', contact: 'minji@example.org', about: 'I prototype with whatever is in the kitchen. Say hi!', type: 'TSVX', affiliation: 'Seoul National University' };
// As a card is published: a research question, then one from "beyond conference".
const BOTH = { ...person, prompts: [{ q: 'desperate', a: 'Handed out flyers in a moving subway car' }, { q: 'buddy', a: 'wants to build a synth out of tofu' }], paper: 'Squishy Bits: Tangible Controls Cast from Kitchen Silicone' };
const TWO = { ...person, name: 'Daniel Ortiz', type: 'PQIN', prompts: [{ q: 'stuck', a: 'A long walk, then a diary study' }, { q: 'geek', a: 'mechanical keyboards and bad sci-fi' }] };
// A card made with the first lists, when there could be three answers: its questions are still shown, the first two of them.
const OLD = { ...person, name: 'Hannah Weber', type: 'TQIX', prompts: [{ q: 'place', a: 'In a moving subway car' }, { q: 'together', a: 'build a synth out of tofu' }, { q: 'food', a: 'Tteokbokki, extra spicy' }] };
const PAPER = { ...person, name: 'Sora Lee', type: 'PSIN', paper: 'Who Waters the Plants? Shared Care Routines in Hybrid Research Labs' };
const PLAIN = { ...person, name: 'Yuki Tanaka', type: 'TQVN' };
// A paper of the programme, with a title that a card keeps letter for letter (plain English characters).
const programme = JSON.parse(fs.readFileSync('public/data/chi-submissions.json', 'utf8'));
const listed = programme.items.find((r) => programme.kinds[r[1]] === 'Paper' && r[3] && /^[\x20-\x7e]+$/.test(r[0]) && r[0].length > 60 && r[0].length < 110);
const LISTED = { title: listed[0], href: `https://doi.org/${listed[3]}` };
const LINKED = { ...BOTH, name: 'Jin Ahn', paper: LISTED.title };
/** The link never leaves the machine: the new tab gets this page. */
const stubDoi = (context) => context.route(/^https:\/\/doi\.org\//, (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<title>ACM Digital Library</title>' }));
/** A tap on the link: the tab it opens. */
const opened = async (page, tap) => { const [tab] = await Promise.all([page.context().waitForEvent('page', { timeout: 5000 }).catch(() => null), tap()]); if (tab) await tab.waitForLoadState().catch(() => {}); return tab; };
/** The middle of the link's first line. */
const linkPoint = (page) => page.locator('.flip-back a[data-submission-link]').evaluate((el) => { const r = el.getClientRects()[0]; return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
const FULL = { ...person, name: 'Maximilian von Hohenzollern-Si', type: 'TQIN', prompts: [{ q: 'rejected', a: fill('A year-long diary study with long-haul truck drivers who had no phones', 80) }, { q: 'app', a: fill('WWWW MMMM', 80) }], paper: fill('A Very Long Paper Title That Keeps Going: Understanding How Researchers in Human-Computer Interaction Write Extremely Long Titles for Their Conference Papers, and Why Reviewers Read Them Anyway', 200) };

/** What the flip looks like right now: the side, each face's opacity, and the animations on the turning plane. */
const flipState = (page) => page.evaluate(() => {
  const flip = document.querySelector('.flip'); const plane = flip.querySelector('.flip-card');
  const op = (sel) => { const el = flip.querySelector(sel); return el ? Number(getComputedStyle(el).opacity) : null; };
  return { side: flip.dataset.side, front: op('.flip-front'), back: op('.flip-back'), animations: plane.getAnimations().map((a) => a.animationName), peek: flip.hasAttribute('data-peek') };
});
/** Let the turn finish (it is 560ms). */
const settle = (page) => page.waitForTimeout(800);
const squash = (s) => s.replace(/\s+/g, ' ').trim();

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const visit = async (card, options = {}) => {
    const context = await browser.newContext({ ...devices['iPhone 14'], ...options });
    await stubDoi(context);
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${base}/c#${enc(card)}`, { waitUntil: 'networkidle' }); await page.waitForSelector('.flip');
    return page;
  };
  const scale = (page) => page.evaluate(() => document.querySelector('.flip').getBoundingClientRect().width / 369);

  // --- a card with a back, opened by a visitor ---------------------------------------------
  let page = await visit(BOTH);
  let s = await flipState(page);
  check('a card with a back opens on its front', s.side === 'front' && s.front === 1 && s.back === 0, JSON.stringify(s));
  const hint = page.locator('[data-card-hint]');
  const k = await scale(page);
  const cardBox = await page.locator('.flip').boundingBox(), hintBox = await hint.boundingBox(), firstButton = await page.getByRole('button', { name: /hcirti type/i }).boundingBox();
  check('the line under it: "Tap the card to flip it", 20px', squash(await hint.innerText()) === 'Tap the card to flip it' && (await hint.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))) === 20, squash(await hint.innerText()));
  check('…between the card and the buttons', hintBox.y >= cardBox.y + cardBox.height - 1 && hintBox.y + hintBox.height <= firstButton.y + 1, `card ends ${Math.round(cardBox.y + cardBox.height)}, line ${Math.round(hintBox.y)}–${Math.round(hintBox.y + hintBox.height)}, button from ${Math.round(firstButton.y)}`);

  // the peek: runs by itself before any tap, three times, and really turns the card
  check('before the first flip the front "tries to turn" (flip-peek)', s.peek && s.animations.join() === 'flip-peek', s.animations.join());
  const peek = await page.evaluate(() => {
    const plane = document.querySelector('.flip-card'); const a = plane.getAnimations()[0]; const t = a.effect.getTiming();
    a.pause(); a.currentTime = t.delay + 0.07 * t.duration;
    const m = new DOMMatrix(getComputedStyle(plane).transform);
    return { iterations: t.iterations, delay: t.delay, cycle: t.duration, degrees: Math.round((Math.atan2(m.m13, m.m11) * 180) / Math.PI) };
  });
  check('…three times, starting after the card has been seen', peek.iterations === 3 && peek.delay >= 500, JSON.stringify(peek));
  check('…lifting the right edge about a quarter of the way', Math.abs(peek.degrees) >= 20 && Math.abs(peek.degrees) <= 35, `${peek.degrees}°`);
  await page.screenshot({ path: `${OUT}/shared-peek.png`, fullPage: true });
  const rest = await page.evaluate(() => { const plane = document.querySelector('.flip-card'); const a = plane.getAnimations()[0]; a.currentTime = a.effect.getTiming().delay + 0.5 * a.effect.getTiming().duration; return getComputedStyle(plane).transform; });
  check('…and lying flat between tries', rest === 'none' || new DOMMatrixLike(rest).flat, rest);
  await page.evaluate(() => document.querySelector('.flip-card').getAnimations()[0].play());
  await page.screenshot({ path: `${OUT}/shared-front.png`, fullPage: true });

  // tap: the back
  await page.locator('.flip-card').tap();
  const mid = await page.evaluate(() => { const plane = document.querySelector('.flip-card'); const a = plane.getAnimations()[0]; a.pause(); a.currentTime = 150; return { name: a.animationName, transform: getComputedStyle(plane).transform }; });
  check('a tap turns it: an animation in 3D, not a swap', mid.name === 'flip-to-back' && mid.transform.startsWith('matrix3d'), `${mid.name} ${mid.transform.slice(0, 40)}…`);
  await page.screenshot({ path: `${OUT}/shared-turning.png`, fullPage: true });
  await page.evaluate(() => document.querySelector('.flip-card').getAnimations()[0].play());
  await settle(page);
  s = await flipState(page);
  check('…to the back', s.side === 'back' && s.front === 0 && s.back === 1, JSON.stringify(s));
  check('…and the peek is over for good', !s.peek && !s.animations.includes('flip-peek'), s.animations.join());
  const back = squash(await page.locator('.flip-back').innerText());
  const order = ['done to recruit participants?', 'Handed out flyers in a moving subway car', 'research buddy who...', 'wants to build a synth out of tofu', 'come to my session!', 'Squishy Bits'].map((t) => back.toLowerCase().indexOf(t.toLowerCase()));
  check('the back: "get to know me", each answer under its question in the order of the settings screen, then the paper', /^get to know me what’s the most desperate thing you’ve ever done/i.test(back) && order.every((i, n) => i >= 0 && (n === 0 || i > order[n - 1])), back.slice(0, 110));
  check('…and nothing else: no line under the title, no name or type at the bottom', !/ask me about these/i.test(back) && !/minji park|tsvx/i.test(back) && /Cast from Kitchen Silicone$/.test(back), back.slice(-40));
  check('…and nothing left of 2 truths and a lie', !/truth|\blie\b/i.test(back), back.slice(0, 60));
  check('the title is under "come to my session!" alone: no "my CHI’27 submission" before it', !/submission/i.test(back) && /tofu come to my session! squishy bits/i.test(back), back.slice(-120));
  check('a title that is not in the programme is plain text: no link', (await page.locator('.flip-back a').count()) === 0);
  const front = await page.evaluate(() => { const f = document.querySelector('.flip-front'); return { hidden: f.getAttribute('aria-hidden'), inert: f.inert, on: document.elementFromPoint(innerWidth / 2, document.querySelector('.flip').getBoundingClientRect().top + 200).closest('.flip-face').className }; });
  check('the front is out of reach while the back is up', front.hidden === 'true' && front.inert && front.on.includes('flip-back'), JSON.stringify(front));
  await page.screenshot({ path: `${OUT}/shared-back.png`, fullPage: true });

  // tap again: the front, the other way round
  await page.locator('.flip-card').tap();
  const names = await page.evaluate(() => document.querySelector('.flip-card').getAnimations().map((a) => a.animationName));
  await settle(page); s = await flipState(page);
  check('a second tap turns it back to the front', s.side === 'front' && s.front === 1 && s.back === 0 && names.join() === 'flip-to-front', `${JSON.stringify(s)} ${names.join()}`);
  // the line is a real button
  const button = page.getByRole('button', { name: 'Tap the card to flip it (shows the back)' });
  await button.focus(); await page.keyboard.press('Enter'); await settle(page); s = await flipState(page);
  check('the line under the card is a button: Enter flips it', s.side === 'back' && (await page.getByRole('button', { name: 'Tap the card to flip it (shows the front)' }).count()) === 1, JSON.stringify(s));
  await page.context().close();

  // --- a submission that is in the conference programme: the title is a link ------------------
  page = await visit(LINKED);
  const link = page.locator('.flip-back a[data-submission-link]');
  await link.waitFor({ state: 'attached', timeout: 10000 }).catch(() => {});
  const away = await page.evaluate(() => { const b = document.querySelector('.flip-back'); return { inert: b.inert, focusable: [...document.querySelectorAll('a[data-submission-link]')].some((a) => { a.focus(); return document.activeElement === a; }) }; });
  check('a title from the programme is a link on the back, out of reach while the front is up', (await link.count()) === 1 && away.inert && !away.focusable, JSON.stringify(away));
  await page.locator('.flip-card').tap(); await settle(page);
  const a = await link.evaluate((el) => { const cs = getComputedStyle(el); const band = getComputedStyle(el.closest('.flip-back').querySelector('.font-silk[style*="color"]')).color; return { href: el.href, target: el.target, rel: el.rel, title: el.title, text: el.textContent, line: cs.textDecorationLine, lineColor: cs.textDecorationColor, heading: band, color: cs.color, lines: el.getClientRects().length }; });
  check('…to the submission in the ACM Digital Library (its DOI), in a new tab', a.href === LISTED.href && a.target === '_blank' && /noopener/.test(a.rel) && /noreferrer/.test(a.rel) && a.title === 'Open in ACM DL', `${a.href} ${a.target} ${a.rel}`);
  check('…the title as it was, underlined in the colour of the type', a.text === LISTED.title && a.line === 'underline' && a.lineColor === a.heading && a.color !== a.lineColor, `${a.line} ${a.lineColor} (heading ${a.heading}), text ${a.color}, ${a.lines} lines`);
  const linkedBack = squash(await page.locator('.flip-back').innerText());
  check('…and the back reads as before: the answers, "come to my session!", the title', linkedBack.toLowerCase().endsWith(`come to my session! ${LISTED.title.toLowerCase()}`), linkedBack.slice(-100));
  await page.screenshot({ path: `${OUT}/shared-back-link.png`, fullPage: true });
  let at = await linkPoint(page);
  let tab = await opened(page, () => page.touchscreen.tap(at.x, at.y));
  s = await flipState(page);
  check('a tap on the title opens the submission in a new tab', !!tab && tab.url() === LISTED.href && (await tab.evaluate(() => window.opener === null)) && page.context().pages().length === 2, tab ? tab.url() : 'no tab');
  check('…and does not turn the card, which is still there', s.side === 'back' && s.back === 1 && !s.animations.includes('flip-to-front') && page.url().includes('/c#'), JSON.stringify(s));
  if (tab) await tab.close();
  await link.focus();
  tab = await opened(page, () => page.keyboard.press('Enter'));
  check('…Enter on it too', !!tab && tab.url() === LISTED.href, tab ? tab.url() : 'no tab');
  if (tab) await tab.close();
  // beside the title the card turns as before
  const band = await page.locator('.flip').boundingBox();
  await page.touchscreen.tap(band.x + band.width / 2, band.y + 20 * (band.width / 369)); await settle(page); s = await flipState(page);
  check('…a tap anywhere else on the back turns the card', s.side === 'front' && page.context().pages().length === 1, JSON.stringify(s));
  await page.context().close();

  page = await visit({ ...PAPER, paper: LISTED.title.toLowerCase() });
  await page.locator('.flip-card').tap(); await settle(page);
  const only = page.locator('.flip-back a[data-submission-link]');
  await only.waitFor({ timeout: 10000 }).catch(() => {});
  check('a back with only the title: the same link (and the title may have been typed, in any case)', (await only.count()) === 1 && (await only.getAttribute('href')) === LISTED.href && squash(await page.locator('.flip-back').innerText()).toLowerCase() === `come to my session! ${LISTED.title.toLowerCase()}`, await only.getAttribute('href').catch(() => ''));
  await page.screenshot({ path: `${OUT}/shared-back-paper-link.png`, fullPage: true });
  await page.context().close();

  // --- the card's minimum: two answers, no paper --------------------------------------------
  page = await visit(TWO);
  await page.locator('.flip-card').tap(); await settle(page);
  const two = squash(await page.locator('.flip-back').innerText());
  check('a card with two answers and no paper: just the two', /stuck on your research\? A long walk, then a diary study I geek out about \/ I go crazy for\.\.\. mechanical keyboards and bad sci-fi$/i.test(two) && /^get to know me what’s your go-to routine/i.test(two) && !/paper|daniel|pqin/i.test(two), two.slice(0, 120));
  await page.screenshot({ path: `${OUT}/shared-back-two.png`, fullPage: true });
  await page.context().close();

  // --- a card made with the first lists, with three answers ---------------------------------------
  page = await visit(OLD);
  await page.locator('.flip-card').tap(); await settle(page);
  const old = squash(await page.locator('.flip-back').innerText());
  check('a card from the first lists still shows its questions, the first two of three', /^get to know me where’s the most unexpected place i’ve done research\? In a moving subway car Together we could build a synth out of tofu$/i.test(old), old.slice(0, 140));
  await page.context().close();

  // --- only a paper title -------------------------------------------------------------------
  page = await visit(PAPER);
  await page.locator('.flip-card').tap(); await settle(page);
  const paper = squash(await page.locator('.flip-back').innerText());
  check('a card with only a title (made before the questions): the back is the invitation, "come to my session!" on its band', /^come to my session! who waters the plants\? shared care routines in hybrid research labs$/i.test(paper) && !/get to know me|submission/i.test(paper), paper.slice(0, 90));
  await page.screenshot({ path: `${OUT}/shared-back-paper.png`, fullPage: true });
  await page.context().close();

  // --- everything at its limit ---------------------------------------------------------------
  page = await visit(FULL);
  await page.locator('.flip-card').tap(); await settle(page);
  const fit = await page.evaluate(() => {
    const flip = document.querySelector('.flip'); const k = flip.getBoundingClientRect().width / 369;
    const block = [...flip.querySelectorAll('.flip-back div')].find((el) => el.style.fontSize && el.style.height);
    const text = block.firstElementChild; const card = flip.getBoundingClientRect();
    const out = [...flip.querySelectorAll('.flip-back *')].filter((el) => { const r = el.getBoundingClientRect(); return r.width && (r.left < card.left - 1 || r.right > card.right + 1 || r.top < card.top - 1 || r.bottom > card.bottom + 1); }).length;
    return { font: parseFloat(block.style.fontSize), box: block.clientHeight, text: text.offsetHeight, wide: text.scrollWidth - text.clientWidth, out, answer: Math.round(parseFloat(getComputedStyle(block.querySelector('.font-jersey25')).fontSize) * k * 10) / 10 };
  });
  check('80-character answers and a 200-character title still fit the back', fit.text <= fit.box && fit.wide <= 0 && fit.out === 0, JSON.stringify(fit));
  check('…which is the card under its one-line band, down to the frame (359 of 431)', fit.box === 359, String(fit.box));
  check('…at a size that can be read (answers at least 12px on the phone)', fit.answer >= 12, `${fit.answer}px`);
  const whole = squash(await page.locator('.flip-back').innerText());
  check('…with nothing cut off', FULL.prompts.every((p) => whole.includes(p.a)) && whole.includes(FULL.paper));
  await page.screenshot({ path: `${OUT}/shared-back-full.png`, fullPage: true });
  await page.context().close();

  // --- no back --------------------------------------------------------------------------------
  page = await visit(PLAIN);
  s = await flipState(page);
  const plainButton = await page.getByRole('button', { name: /hcirti type/i }).boundingBox(); const plainCard = await page.locator('.flip').boundingBox(); const kp = await scale(page);
  check('a card without a back: no line, no peek', (await page.locator('[data-card-hint]').count()) === 0 && s.back === null && !s.peek && s.animations.length === 0, JSON.stringify(s));
  await page.locator('.flip-card').tap(); await settle(page); s = await flipState(page);
  check('…and a tap does nothing', s.side === 'front' && s.animations.length === 0, JSON.stringify(s));
  check('…its button 16px under the card, as before', Math.abs((plainButton.y - plainCard.y - plainCard.height) / kp - 16) < 0.6, `${((plainButton.y - plainCard.y - plainCard.height) / kp).toFixed(1)}`);
  await page.screenshot({ path: `${OUT}/shared-no-back.png`, fullPage: true });
  await page.context().close();

  // --- reduced motion ---------------------------------------------------------------------------
  page = await visit(BOTH, { reducedMotion: 'reduce' });
  s = await flipState(page);
  check('reduced motion: no peek (the line is the hint)', s.animations.length === 0 && (await page.locator('[data-card-hint]').count()) === 1, s.animations.join());
  await page.locator('.flip-card').tap(); s = await flipState(page);
  check('…and the faces just swap', s.side === 'back' && s.back === 1 && s.front === 0 && s.animations.length === 0, JSON.stringify(s));
  await page.context().close();

  // --- my own card ------------------------------------------------------------------------------
  const mineContext = await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, hasTouch: true });
  await stubDoi(mineContext);
  page = await mineContext.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '/', { waitUntil: 'networkidle' }); await page.waitForTimeout(1000);
  const start = await page.getByRole('button', { name: 'START' }).boundingBox();
  for (let i = 0; i < 5; i++) { await page.touchscreen.tap(start.x + start.width / 2, start.y + start.height / 2); await page.waitForTimeout(100); }
  await page.waitForURL('**/result'); await page.waitForTimeout(1000);
  await page.getByRole('button', { name: /create shareable card/i }).click(); await page.waitForURL('**/card'); await page.waitForTimeout(800);
  await fillPrompts(page);
  await page.getByRole('button', { name: /create my card/i }).click(); await page.waitForURL('**/card/mine', { timeout: 15000 });
  await page.locator('.flip-back img').waitFor({ timeout: 20000 }).catch(() => {});
  // One long-press saves both sides: the image over each face is the same PNG, the front above the back
  // (369×431 each at 3×, 16 card px apart), and each face shows its own end of it.
  const pngs = await page.evaluate(() => Promise.all([...document.querySelectorAll('.flip-face img[alt*="HCIrti card"]')].map(async (img) => { await img.decode().catch(() => {}); const cs = getComputedStyle(img); return { alt: img.alt, face: img.closest('.flip-face').className.replace('flip-face flip-', ''), src: img.src, w: img.naturalWidth, h: img.naturalHeight, fit: cs.objectFit, at: cs.objectPosition, box: img.getBoundingClientRect().width / img.getBoundingClientRect().height }; })));
  const saved = pngs[0] && pngs[0].src.startsWith('data:image/png;base64,') ? Buffer.from(pngs[0].src.split(',')[1], 'base64') : null;
  if (saved) fs.writeFileSync(`${OUT}/saved-both.png`, saved);
  for (const old of ['saved-front.png', 'saved-back.png']) fs.rmSync(`${OUT}/${old}`, { force: true });
  check('my card: the image a long-press saves holds both sides, the front above the back', pngs.length === 2 && !!saved && saved.length > 40000 && pngs[0].src === pngs[1].src && pngs[0].w === 369 * 3 && pngs[0].h === (431 * 2 + 16) * 3, pngs.map((p) => `${p.face} ${p.w}×${p.h} ${Math.round(p.src.length / 1024)} KB`).join(', '));
  const part = Object.fromEntries(pngs.map((p) => [p.face, p]));
  check('…and each face shows its own side of it, at the card\'s size', !!part.front && !!part.back && part.front.fit === 'cover' && part.back.fit === 'cover' && part.front.at === '50% 0%' && part.back.at === '50% 100%' && Math.abs(part.front.box - 369 / 431) < 0.002, pngs.map((p) => `${p.face} ${p.fit} ${p.at}`).join(', '));
  // What is drawn there is the face itself: the top of the image is the front (its QR), the bottom the back (its band).
  const halves = await page.evaluate(async (src) => {
    const img = new Image(); img.src = src; await img.decode();
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const px = (x, y) => [...g.getImageData(x, y, 1, 1).data];
    const dark = (x0, y0, w, h) => { const d = g.getImageData(x0, y0, w, h).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i] + d[i + 1] + d[i + 2] < 200) n++; return n; };
    const H = 431 * 3, GAP = 16 * 3;
    return { gap: px(550, H + GAP / 2)[3], frontQr: dark(710, 780, 300, 290), backQr: dark(710, H + GAP + 780, 300, 290), backBand: px(550, H + GAP + 36), frontTop: px(550, 36) };
  }, pngs[0] ? pngs[0].src : '');
  check('…the front with its QR on top, nothing in the gap, the back with its band below', halves.gap === 0 && halves.frontQr > 20000 && halves.backQr < halves.frontQr / 4 && halves.backBand[3] === 255 && halves.backBand.join() !== halves.frontTop.join(), JSON.stringify(halves));
  check('…the line: "Tap to flip · Long-press to save"', squash(await page.locator('[data-card-hint]').innerText()) === 'Tap to flip · Long-press to save', squash(await page.locator('[data-card-hint]').innerText()));
  const top = () => page.evaluate(() => { const r = document.querySelector('.flip').getBoundingClientRect(); const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return el.tagName === 'IMG' ? el.alt : el.tagName; });
  check('…a long-press lands on the front', /HCIrti card$/.test(await top()), await top());
  await page.screenshot({ path: `${OUT}/mine-front.png` });
  await page.locator('.flip-card').tap(); await settle(page);
  check('…and after a flip on the back', /the back$/.test(await top()), await top());
  const mine = squash(await page.locator('.flip-back').innerText());
  check('…which has my two answers under their questions and my paper', SAMPLE.every(([, a]) => mine.includes(a)) && /FAVORITE HCI RESEARCHER\? Douglas.*RESEARCH BUDDY WHO\.\.\. builds/i.test(mine) && mine.includes(SAMPLE_PAPER), mine.slice(0, 80));
  await page.screenshot({ path: `${OUT}/mine-back.png` });
  await page.getByRole('button', { name: /my card collection/i }).click(); await page.waitForURL('**/cards'); await page.waitForTimeout(600);
  await page.goBack(); await page.waitForURL('**/card/mine'); await page.waitForTimeout(600);
  s = await flipState(page);
  check('…coming back to the page it is on its front again, peeking', s.side === 'front' && s.front === 1 && s.peek, JSON.stringify(s));
  check('…and its title, which is not in the programme, is no link', (await page.locator('.flip-back a').count()) === 0);

  // my submission picked from the programme: the title is a link on my own card too, over the image a long-press saves
  const before = pngs[0] ? pngs[0].src : '';
  await page.getByRole('button', { name: /edit my card/i }).click(); await page.waitForURL('**/card'); await page.waitForTimeout(800);
  await page.locator('[data-submission]').click();
  const search = page.getByRole('dialog', { name: 'My CHI’27 submission' });
  await search.getByLabel('Submission title').fill(LISTED.title.split(' ').slice(0, 6).join(' '));
  await search.getByRole('button').filter({ hasText: LISTED.title }).first().click();
  await search.waitFor({ state: 'detached' });
  await page.getByRole('button', { name: /create my card/i }).click(); await page.waitForURL('**/card/mine', { timeout: 15000 });
  const mineLink = page.locator('.flip-back a[data-submission-link]');
  await mineLink.waitFor({ state: 'attached', timeout: 10000 }).catch(() => {});
  await page.waitForFunction((old) => { const img = document.querySelector('.flip-back img'); const a = document.querySelector('.flip-back a[data-submission-link]'); return img && img.src !== old && a && getComputedStyle(a).color === 'rgba(0, 0, 0, 0)'; }, before, { timeout: 20000 }).catch(() => {});
  await page.locator('.flip-card').tap(); await settle(page);
  const over = await mineLink.evaluate((el) => { const cs = getComputedStyle(el); const r = el.getClientRects()[0]; const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { href: el.href, onTop: top === el, color: cs.color, line: cs.textDecorationColor }; });
  check('my card: a submission picked from the programme is the same link', over.href === LISTED.href, over.href);
  check('…lying over the saved image, see-through (the image under it shows the title)', over.onTop && over.color === 'rgba(0, 0, 0, 0)' && over.line === 'rgba(0, 0, 0, 0)', JSON.stringify(over));
  // The saved image is of the back with the link: under each line of the title a line in the colour of the band.
  const drawn = await page.evaluate(async () => {
    const face = document.querySelector('.flip-back'); const a = face.querySelector('a[data-submission-link]'); const f = face.getBoundingClientRect(); const k = f.width / 369;
    const img = new Image(); img.src = face.querySelector('img').src; await img.decode();
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const top = (431 + 16) * 3; const band = [...g.getImageData(550, top + 36, 1, 1).data];
    const like = (d, i) => Math.abs(d[i] - band[0]) + Math.abs(d[i + 1] - band[1]) + Math.abs(d[i + 2] - band[2]) < 40 && d[i + 3] > 200;
    const lines = [...a.getClientRects()].map((r) => {
      const x = Math.round(((r.left - f.left) / k) * 3), y = Math.round(((r.top - f.top) / k) * 3) + top, w = Math.round((r.width / k) * 3), h = Math.round((r.height / k) * 3) + 9;
      const d = g.getImageData(x, y, w, h).data; let rows = 0;
      for (let row = 0; row < h; row++) { let n = 0; for (let col = 0; col < w; col++) if (like(d, (row * w + col) * 4)) n++; if (n > w * 0.9) rows++; }
      return rows;
    });
    return { changed: img.naturalHeight === (431 * 2 + 16) * 3, lines };
  });
  check('…and that image was made again, with the title underlined', pngs[0] && (await page.evaluate(() => document.querySelector('.flip-back img').src)) !== before && drawn.changed && drawn.lines.length >= 2 && drawn.lines.every((n) => n >= 2), `underline rows per line of the title: ${drawn.lines.join(', ')}`);
  await page.screenshot({ path: `${OUT}/mine-back-link.png` });
  at = await linkPoint(page);
  tab = await opened(page, () => page.touchscreen.tap(at.x, at.y));
  s = await flipState(page);
  check('…a tap on it opens the submission in a new tab, the card does not turn', !!tab && tab.url() === LISTED.href && s.side === 'back', tab ? tab.url() : 'no tab');
  if (tab) await tab.close();
  check('…everywhere else on the back a long-press still lands on the image', /the back$/.test(await top()), await top());
  check('no page errors', errors.length === 0, errors.join(' | '));
  await browser.close();
})();

/** A computed transform that is no rotation ("none", or the identity matrix). */
function DOMMatrixLike(text) {
  const n = (text.match(/-?[\d.e-]+/g) || []).map(Number);
  this.flat = text.startsWith('matrix3d') ? Math.abs(n[0] - 1) < 1e-6 && Math.abs(n[2]) < 1e-6 : Math.abs(n[0] - 1) < 1e-6;
}
