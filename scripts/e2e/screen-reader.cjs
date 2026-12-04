// What a screen reader is given (HANDOVER §22). No screen reader runs here: these are the things it works from,
// the accessibility tree, the focus and the live regions.
//  - play: every screen is told in one paragraph (place, picture, who says what; content/story.ts `spoken`),
//    once: announced while the focus stays on NEXT>>, or read because the focus moved to it; the paragraph
//    lies unseen over the picture and never over a button; the pictures' own texts are not read twice
//  - the music switch is the first thing on a page; "1/11" reads "Question 1 of 11"
//  - every page has its own title, and that is what is announced when it opens
//  - START says what it waits for; a card that turns says so, with what its back says
//  - my card and the scanner say how cards change hands
// Offline build:  node scripts/e2e/screen-reader.cjs
const { chromium } = require('playwright');
const { fillPrompts } = require('./prompts.cjs');
const base = process.env.BASE || 'http://localhost:3100';
const KEY = 'hcirti.game.v4';
const check = (label, ok, detail = '') => { console.log(ok ? 'PASS' : 'FAIL', label, ok ? '' : detail); if (!ok) process.exitCode = 1; };
const tree = (page) => page.locator('body').ariaSnapshot();

(async () => {
  const browser = await chromium.launch();
  const phone = { viewport: { width: 402, height: 874 }, hasTouch: true, isMobile: true };
  const errors = [];
  const open = async (state, path, options = phone) => {
    const ctx = await browser.newContext(options);
    if (state) await ctx.addInitScript(([k, s]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ state: s, version: 0 })); }, [KEY, state]);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(base + path, { waitUntil: 'networkidle' }); await page.waitForTimeout(700);
    return page;
  };
  const at = (id) => ({ name: 'Jane', accountId: null, token: null, currentSceneId: id, answers: {}, typeCode: null, startedAt: 1 });
  /** The told paragraph, the announcement and where the focus is. */
  const told = (page) => page.evaluate(() => {
    const p = document.querySelector('[data-told]'), live = document.querySelector('[data-told-live]'), a = document.activeElement;
    const k = document.querySelector('[data-stage-frame]').getBoundingClientRect().width / 402, f = document.querySelector('[data-stage-frame]').getBoundingClientRect(), r = p.getBoundingClientRect();
    const hit = (x, y) => { const el = document.elementFromPoint(f.left + x * k, f.top + y * k); return el ? (el.closest('button') ? 'button:' + (el.closest('button').getAttribute('aria-label') || el.closest('button').innerText.trim().slice(0, 20)) : el.matches('[data-told]') ? 'told' : el.tagName) : 'none'; };
    return { text: p.textContent, live: live.textContent, focus: a === p ? 'told' : a && a !== document.body ? 'button:' + (a.getAttribute('aria-label') || a.textContent.trim().slice(0, 20)) : 'body', box: [Math.round((r.left - f.left) / k), Math.round((r.top - f.top) / k), Math.round(r.width / k), Math.round(r.height / k)], color: getComputedStyle(p).color, liveMode: live.getAttribute('aria-live'), picture: hit(201, 400), next: hit(312, 818), music: hit(366, 45), pill: hit(201, 600) };
  });

  // --- play -------------------------------------------------------------------------------------
  let page = await open(at('0'), '/play?direct=1');
  let t = await told(page);
  const first = 'A bright corridor, outside the glass wall of the HCI Lab. A researcher with wavy brown hair and a cream hoodie walks along, phone in hand. Jane, an HCI researcher, heads to the lab for another day of research.';
  check('the first screen is told: the place, the picture, the caption', t.text === first, t.text);
  check('…and read at once: the focus is on it (nothing is announced on top of that)', t.focus === 'told' && t.live === '', JSON.stringify([t.focus, t.live]));
  let snap = await tree(page);
  check('the music switch comes first, then the story, then NEXT>>', /^- switch "Music" \[checked\]\n- paragraph: A bright corridor[^\n]*\n- button "Next"/.test(snap), snap.slice(0, 400));
  check('the caption on the picture is not read a second time', snap.split('heads to the lab').length === 2, snap);
  check('the paragraph lies unseen over the picture, down to NEXT>>', t.box.join() === '0,0,402,790' && t.color === 'rgba(0, 0, 0, 0)' && t.picture === 'told', JSON.stringify(t));
  check('…and over no button: NEXT>> and the music switch are still what a finger finds there', t.next === 'button:Next' && t.music === 'button:Music', JSON.stringify([t.next, t.music]));

  // NEXT>> from the keyboard: the focus stays on the button, the new screen is announced
  const next = page.getByRole('button', { name: 'Next' });
  await next.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(700);
  t = await told(page);
  const second = 'Question 1 of 11. A lab member with round glasses, headphones around the neck and a mug in hand stops you in the corridor. Hmm... Something tells you today’s going to be busy day...';
  check('NEXT>> with the focus on it: the focus stays, the new screen is announced (polite)', t.focus === 'button:Next' && t.live === second && t.text === second && t.liveMode === 'polite', JSON.stringify(t));
  snap = await tree(page);
  check('the counter reads "Question 1 of 11", not "1/11"', snap.includes('- text: Question 1 of 11') && !snap.includes('1/11'), snap.slice(0, 300));
  await page.keyboard.press('Enter'); await page.waitForTimeout(700);
  t = await told(page);
  check('a bubble is told with who says it', t.live === 'The lab member says: We got a project with a senior center. They received 10 tablets, but no one uses them. What should we do?', t.live);

  // on to the question: NEXT>> is gone, so the focus goes to the story
  await page.keyboard.press('Enter'); await page.waitForTimeout(900);
  t = await told(page);
  check('a question: NEXT>> is gone, the focus goes to the story, which ends with the number of answers', t.focus === 'told' && t.live === '' && /What should we do\? Choose one of 4 answers\.$/.test(t.text), JSON.stringify(t));
  check('…the paragraph ends above the first answer, which a finger still finds', t.box.join() === '0,0,402,583' && t.pill.startsWith('button:Build a senior'), JSON.stringify([t.box, t.pill]));
  snap = await tree(page);
  check('…after it come the four answers, as buttons', /Choose one of 4 answers\."?\n- button "Build a senior-friendly version and compare"\n- button "Tinker with[^\n]*\n- button "Match tablet logs[^\n]*\n- button "Read seniors/.test(snap), snap);

  // an answer, then the screen that passes by itself, then the next one
  await page.locator('button[aria-pressed]').first().focus(); await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.querySelector('[data-told]')?.textContent.startsWith('Question 2'), null, { timeout: 6000 });
  await page.waitForTimeout(300);
  t = await told(page);
  check('after an answer: what passed by itself is told with the next screen, and the focus is on it', t.focus === 'told' && t.live === '' && t.text.startsWith('Question 2 of 11. You walk on down the corridor. Two people come toward you'), JSON.stringify(t));

  // Back: the question again, with where the player is
  await page.goBack(); await page.waitForTimeout(900);
  t = await told(page);
  check('Back to the question: it is told from the place on', t.text.startsWith('Question 1 of 11. A bright corridor, outside the glass wall of the HCI Lab. A lab member with round glasses') && t.text.endsWith('Choose one of 4 answers.'), t.text);
  await page.context().close();

  // a tap (no focus on the button, as on a phone): told once, one way or the other
  page = await open(at('1-1'), '/play?direct=1');
  const b = await page.getByRole('button', { name: 'Next' }).boundingBox();
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(800);
  t = await told(page);
  check('NEXT>> tapped on a phone: the new screen is told once (announced, or the focus moved to it)', t.text.startsWith('The lab member says') && ((t.focus === 'told' && t.live === '') || (t.focus !== 'told' && t.live === t.text)), JSON.stringify(t));
  await page.context().close();

  // --- start ------------------------------------------------------------------------------------
  page = await open(null, '/');
  snap = await tree(page);
  const how = await page.evaluate(() => { const s = document.querySelector('button[type=submit]'); return document.getElementById(s.getAttribute('aria-describedby'))?.textContent.replace(/\s+/g, ' ').trim(); });
  check('start: the music switch first; START says what it waits for', snap.startsWith('- switch "Music"') && how === 'Type a name and a password of at least 4 characters, then press START. The same name and password continue your game later.', how);

  // --- titles, and what is announced when a page opens ------------------------------------------------
  const box = await page.getByRole('button', { name: 'START' }).boundingBox();
  for (let i = 0; i < 5; i++) { await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(120); }
  await page.waitForURL('**/result', { timeout: 10000 }); await page.waitForTimeout(900);
  // Next's own announcer stays silent here (it reads the title before it has changed): <PageAnnouncer> says it.
  const announced = () => page.evaluate(() => document.querySelector('[data-page-told]').textContent + (document.querySelector('next-route-announcer')?.shadowRoot?.textContent ?? ''));
  check('the result has its own title, and it is what is announced', (await page.title()) === 'My result — HCIrti' && (await announced()) === 'My result — HCIrti', `${await page.title()} | ${await announced()}`);
  await page.getByRole('button', { name: 'Result Explanation' }).click(); await page.waitForURL('**/result/explain'); await page.waitForTimeout(900);
  check('…so has the explanation', (await page.title()) === 'Result explanation — HCIrti' && (await announced()) === 'Result explanation — HCIrti', `${await page.title()} | ${await announced()}`);
  check('explanation: the four dots are given once, not once a card', (await page.getByRole('button', { name: 'Where to Start' }).count()) === 1 && (await page.getByRole('button', { name: 'How to Argue' }).count()) === 1, String(await page.getByRole('button', { name: 'Where to Start' }).count()));
  const titles = [];
  for (const [path, title] of [['/card', 'Card settings — HCIrti'], ['/cards', 'My card collection — HCIrti'], ['/scan', "Scan a friend's QR — HCIrti"], ['/play?hold=1', 'The story — HCIrti'], ['/', "HCIrti — What's your HCI researcher type?"]]) {
    await page.goto(base + path, { waitUntil: 'domcontentloaded' });
    if ((await page.title()) !== title) titles.push(`${path}: ${await page.title()}`);
  }
  check('…and the card settings, the collection, the scanner, the story; the start keeps the game\'s name', titles.length === 0, titles.join(' | '));
  // the story is not announced by its title: it takes the focus and is read
  const fresh = await open(null, '/');
  await fresh.getByLabel('Your name').fill('Jane'); await fresh.getByLabel('Your password').fill('1234');
  await fresh.getByRole('button', { name: 'START' }).click();
  await fresh.waitForURL('**/play', { timeout: 20000 }); await fresh.waitForTimeout(1200);
  const entered = await fresh.evaluate(() => ({ title: document.title, said: document.querySelector('[data-page-told]').textContent, focus: document.activeElement?.matches('[data-told]'), text: document.querySelector('[data-told]')?.textContent.slice(0, 18) }));
  await fresh.context().close();
  check('START → the story: not announced by its title, the first screen has the focus and is read', entered.title === 'The story — HCIrti' && entered.said === '' && entered.focus === true && entered.text === 'A bright corridor,', JSON.stringify(entered));

  // --- the card -----------------------------------------------------------------------------------
  await page.goto(base + '/card', { waitUntil: 'networkidle' }); await page.waitForTimeout(500);
  await page.getByPlaceholder('University HCI Lab').fill('Next Interface Lab');
  await page.getByPlaceholder('jane@university.edu').fill('tester@example.org');
  await fillPrompts(page);
  await page.getByRole('button', { name: /create my card/i }).click();
  await page.waitForURL('**/card/mine', { timeout: 10000 }); await page.waitForTimeout(1500);
  snap = await tree(page);
  check('my card: its own title; how cards change hands is said, before the card', (await page.title()) === 'My card — HCIrti' && /To give someone your card, show them this screen: they scan the QR code on your card[^\n]*\n[\s\S]*- img "QR code of this card"/.test(snap), snap.slice(0, 700));
  const flip = page.getByRole('button', { name: /Tap to flip/ });
  await flip.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(900);
  let said = await page.locator('[data-card-told]').textContent();
  // The answers as the back shows them (its text is upper case only through CSS, which is not what is said).
  const shownBack = await page.evaluate(() => [...document.querySelectorAll('.flip-back .font-jersey25')].map((el) => el.textContent.trim()));
  check('the card turned: said, with what the back says (each question with its answer, then the submission)', /^Back of the card\. \S.* Come to my session: .+\.$/.test(said) && shownBack.length === 3 && shownBack.every((line) => said.includes(line)) && said !== said.toUpperCase() && (await page.locator('[data-card-told]').getAttribute('aria-live')) === 'polite', said);
  await page.keyboard.press('Enter'); await page.waitForTimeout(900);
  said = await page.locator('[data-card-told]').textContent();
  check('…and turned back', said === 'Front of the card.', said);

  // a card opened from its link
  const link = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).state.cardLink, KEY);
  const other = await open(null, link.replace(/^https?:\/\/[^/]+/, ''));
  check('a card opened from its link: titled as a card of the game', (await other.title()) === "HCIrti card — What's your HCI researcher type?", await other.title());
  await other.context().close();

  // --- the scanner ----------------------------------------------------------------------------------
  await page.goto(base + '/scan', { waitUntil: 'networkidle' }); await page.waitForTimeout(900);
  snap = await tree(page);
  const status = await page.evaluate(() => { const el = document.querySelector('[aria-live="polite"]:not(.sr-only)'); return el ? el.textContent : null; });
  check('scanner: how to scan without seeing the picture is said; what the camera finds is announced', /Hold this phone about 15 centimetres, 6 inches, above their screen and move it slowly: you hear “Found a card!”/.test(snap) && !!status, snap.slice(0, 600));
  check('no page errors', errors.length === 0, errors.join(' | '));
  await browser.close();
})();
