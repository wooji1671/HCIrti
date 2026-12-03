// /card ("3-card setting"): the two questions a card answers, and "my CHI’27 submission".
//  - two slots: an HCI research question (list of 7) and one from "beyond conference" (list of 5),
//    each under a line naming its list; there is no third (the owner took "add one more question" out)
//    and no line under "get to know me" (the owner took "Pick a question from each list…" out too)
//  - both lists are the owner's, word for word and in the owner's order
//  - picking a question puts the cursor in that slot's answer; every question fits its slot in two lines
//  - a card needs both answered (the button is inactive until then; no line under it says so, the owner took it out)
//  - the answers and the submission's title are typed in English: anything else is dropped as it is typed,
//    without a note (the owner took "Please type in English." out too)
//  - the submission: its box opens a search at the top of the screen; while the title is typed the
//    programme (public/data/chi-submissions.json, CHI 2026 as a demo) is searched by title and by author,
//    a suggestion that is tapped becomes the title, and what was typed stays the title otherwise (one
//    line of text, however it was typed). The licence's credit is under the suggestions. Without the
//    programme file the title is simply typed.
//  - "create my card" publishes the two answers in the order of the screen
//  - older saves: from before the questions (two empty slots), with questions of the first lists (kept and
//    shown, not in the list any more) and a third answer (left out), and from the day of "2 truths and a lie"
// Offline (test shortcut). Usage: node scripts/e2e/card-prompts.cjs [outDir]
const { chromium } = require('playwright');
const fs = require('fs');
const { SAMPLE, SAMPLE_PAPER, pickQuestion, typeSubmission, fillPrompts, decodeCardLink } = require('./prompts.cjs');
const base = process.env.BASE || 'http://localhost:3100';
const OUT = process.argv[2] || 'scripts/e2e/out/card-prompts';
fs.mkdirSync(OUT, { recursive: true });
const KEY = 'hcirti.game.v4';
const check = (label, ok, detail = '') => { console.log(ok ? 'PASS' : 'FAIL', label, detail); if (!ok) process.exitCode = 1; };
const RESEARCH = ['What’s your favorite HCI paper / who’s your favorite HCI researcher?', 'Which of your papers got rejected the most times before it finally got accepted?', 'What’s the most desperate thing you’ve ever done to recruit participants?', 'Which CHI ’27 session are you most excited about?', 'What’s your go-to routine when you’re stuck on your research?', 'What was the first thing you did after submitting to CHI ’27?', 'What did you major in before getting into HCI?'];
const CREDIT = 'Programme data © ACM CHI 2027, licensed under CC BY-NC-SA 4.0.';
/** The page is 1287 tall and the screen 874: scrolled to its end. */
const END = 413;
const BEYOND = ['I geek out about / I go crazy for…', 'The thing I’m most excited to do in Pittsburgh is…', 'Teach me something about…', 'I’d love to find a research buddy who…', 'The app or service I’m having the most fun with lately is…'];

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(base + '/', { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
  const box = await page.getByRole('button', { name: 'START' }).boundingBox();
  for (let i = 0; i < 5; i++) { await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); await page.waitForTimeout(100); }
  await page.waitForURL('**/result'); await page.waitForTimeout(800);
  await page.getByRole('button', { name: /create shareable card/i }).click(); await page.waitForURL('**/card'); await page.waitForTimeout(800);

  const create = page.getByRole('button', { name: /create my card/i });
  const dialog = page.getByRole('dialog', { name: 'Pick a question' });
  const slot = (n) => page.locator(`[data-prompt-slot="${n}"]`);
  const add = page.getByRole('button', { name: /add one more question/i });
  /** The lines that used to explain the inactive button, and the page ending PAGE_END (40) under the button. */
  const noLine = async () => !/answer one hci research question|answer your third question/.test(await body());
  const endsUnderButton = () => create.evaluate((b) => Math.round(document.documentElement.scrollHeight - (b.getBoundingClientRect().bottom + scrollY)));
  /** Nothing on the page tells the player to type in English, and nothing on it moved. */
  const noNote = async () => !/please type/.test(await body()) && (await page.locator('[role=status]').count()) === 0;
  const body = async () => (await page.locator('body').innerText()).toLowerCase();
  const pageHeight = () => page.evaluate(() => document.documentElement.scrollHeight);
  const focused = () => page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
  const blur = () => page.evaluate(() => document.activeElement && document.activeElement.blur());

  // 1. the empty screen
  let t = await body();
  check('2 truths and a lie and the chips are gone; the new sections are there', !t.includes('truth') && !/\blie\b/.test(t) && !t.includes('my personality') && t.includes('get to know me') && t.includes('my chi’27 submission') && !t.includes('my chi’27 paper'));
  check('two slots, "HCI research" and "beyond conference", both saying "pick a question", and no way to add a third', (await page.locator('[data-prompt-slot]').count()) === 2 && (await page.locator('[data-prompt-slot] input').count()) === 2 && /pick a question/.test(await slot(1).innerText()) && !/research question/.test(await slot(1).innerText()) && /pick a question/.test(await slot(2).innerText()) && (await add.count()) === 0 && t.includes('hci research') && t.includes('beyond conference') && !t.includes('icebreaker') && !t.includes('one more'));
  const underTitle = await page.evaluate(() => { const top = (el) => el.getBoundingClientRect().top; const title = [...document.querySelectorAll('.stage *')].find((el) => el.childElementCount === 0 && el.textContent.trim() === 'get to know me'); const slot = document.querySelector('[data-prompt-slot="1"]'); return Math.round(top(slot) - title.getBoundingClientRect().bottom); });
  check('"get to know me" has no line under it: the first slot follows with its "HCI research"', !t.includes('pick a question from each list') && !t.includes('you can add') && underTitle === 30, `${underTitle}px from the title to the slot`);
  check('answers cannot be typed before a question is picked', (await page.locator('[data-prompt-slot] input:disabled').count()) === 2);
  check('a card needs its two answers: the button is inactive, and no line under it', (await create.isDisabled()) && (await noLine()));
  const height = await pageHeight();
  check('the page is 1287 tall: it ends 40 under the button', height === 1287 && (await endsUnderButton()) === 40, `${height}, ${await endsUnderButton()}`);
  await page.screenshot({ path: `${OUT}/1-empty.png`, fullPage: true });

  // 2. the two lists
  await slot(1).locator('button').click(); await dialog.waitFor();
  const research = (await dialog.locator('li button').allInnerTexts()).map((q) => q.trim());
  check('the first slot lists the owner’s 7 research questions, word for word and in order', JSON.stringify(research) === JSON.stringify(RESEARCH), research.join(' | '));
  check('…and nothing but the questions under the title (no line about the slot)', (await dialog.locator('p').count()) === 0 && !/something about your hci research/i.test(await dialog.innerText()));
  check('…all of them can be picked, no headings, no "remove"', (await dialog.locator('li button:disabled').count()) === 0 && (await dialog.locator('h3').count()) === 0 && (await dialog.getByRole('button', { name: /remove/i }).count()) === 0);
  const fits = () => dialog.evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; });
  check('…and fits the screen', await fits());
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/2-research-list.png` });
  await page.keyboard.press('Escape'); await dialog.waitFor({ state: 'detached' });
  check('Escape closes it without picking', (await page.locator('[data-prompt-slot] input:disabled').count()) === 2);
  await slot(2).locator('button').click(); await dialog.waitFor();
  const beyond = (await dialog.locator('li button').allInnerTexts()).map((q) => q.trim());
  check('the second slot lists the owner’s 5 "beyond conference" sentences, word for word and in order', JSON.stringify(beyond) === JSON.stringify(BEYOND), beyond.join(' | '));
  check('…with no line about the slot either, and fits the screen', (await dialog.locator('p').count()) === 0 && !/finish the sentence/i.test(await dialog.innerText()) && (await fits()));
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/3-beyond-list.png` });
  await page.mouse.click(8, 8); await dialog.waitFor({ state: 'detached' });

  // 3. every question fits its slot's question row in two lines
  const tall = [];
  for (const [n, list] of [[1, research], [2, beyond]]) {
    for (const q of list) {
      await pickQuestion(page, n, q);
      const m = await slot(n).locator('button').evaluate((b) => { const span = b.querySelector('span'); return { text: span.getBoundingClientRect().height, line: parseFloat(getComputedStyle(span).lineHeight), row: b.getBoundingClientRect().height }; });
      if (m.text > 2 * m.line + 1 || m.text > m.row) tall.push(`${q} (${Math.round(m.text)}px)`);
    }
  }
  check('each of the 12 questions fits its slot in two lines', research.length + beyond.length === 12 && tall.length === 0, tall.join(' | '));
  await page.evaluate((k) => { const st = JSON.parse(localStorage.getItem(k)); st.state.card.prompts = []; localStorage.setItem(k, JSON.stringify(st)); }, KEY);
  await page.goto(base + '/card', { waitUntil: 'networkidle' }); await page.waitForTimeout(800);

  // 4. the two a card needs
  await pickQuestion(page, 1, SAMPLE[0][0]);
  check('picking a question puts the cursor in its answer', (await focused()) === 'Answer 1');
  await page.keyboard.type(SAMPLE[0][1]);
  check('one answer is not enough', await create.isDisabled());
  await pickQuestion(page, 2, SAMPLE[1][0]);
  check('the second question picked and not answered is not enough either', (await focused()) === 'Answer 2' && (await create.isDisabled()));
  await page.keyboard.type(SAMPLE[1][1]);
  check('both answered: the card can be made', !(await create.isDisabled()));
  await slot(1).locator('button').click(); await dialog.waitFor();
  check("a filled slot's list marks its own question; there is nothing to remove", (await dialog.locator('li button[aria-current="true"]').innerText()).includes('favorite HCI paper') && (await dialog.getByRole('button', { name: /remove/i }).count()) === 0 && (await page.getByRole('button', { name: /remove/i }).count()) === 0);
  await page.mouse.click(8, 8); await dialog.waitFor({ state: 'detached' });
  check('a tap outside closes it, answers kept', (await page.getByLabel(/^Answer 1/).inputValue()) === SAMPLE[0][1]);
  await pickQuestion(page, 2, BEYOND[2]);
  check('changing the question keeps the answer', (await slot(2).innerText()).includes('Teach me something about') && (await page.getByLabel(/^Answer 2/).inputValue()) === SAMPLE[1][1] && !(await create.isDisabled()));
  await pickQuestion(page, 2, SAMPLE[1][0]);
  check('with both answered there is still no third: two slots, no "add one more question", the page as tall as before', (await page.locator('[data-prompt-slot]').count()) === 2 && (await add.count()) === 0 && (await pageHeight()) === height, String(await pageHeight()));
  await blur(); await page.evaluate((y) => scrollTo(0, y), END); await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/4-two-answers.png` });

  // 5. typed in English: the answers…
  const a1 = page.getByLabel(/^Answer 1/), a2 = page.getByLabel(/^Answer 2/);
  const hint = page.getByText('Presenting? Add your submission and invite people to your session.');
  const lines = () => page.evaluate(() => [...document.querySelectorAll('[data-prompt-slot]')].map((el) => Math.round(el.getBoundingClientRect().top + scrollY)).join());
  const before = await lines();
  await a1.click(); await page.keyboard.press('End'); await page.keyboard.insertText('한글');
  check('Korean is not taken in an answer, and no note appears', (await a1.inputValue()) === SAMPLE[0][1] && (await noNote()) && (await lines()) === before, await a1.inputValue());
  await page.evaluate((y) => scrollTo(0, y), END); await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/5-english-only.png` });
  await page.keyboard.type('!');
  check('English is taken', (await a1.inputValue()) === SAMPLE[0][1] + '!');
  await a1.fill('Eun채 Lee 日本語é😀: 100% "ok"?');
  check('mixed or pasted text keeps only the English part', (await a1.inputValue()) === 'Eun Lee : 100% "ok"?', await a1.inputValue());
  await a1.fill('I’m “sure” – really… ok — yes');
  check('the punctuation a phone types by itself (’ “ ” – — …) stays', (await a1.inputValue()) === 'I’m “sure” – really… ok — yes', await a1.inputValue());
  await a1.fill(SAMPLE[0][1]);
  await a2.click(); await page.keyboard.insertText('두번째');
  check('the second answer too', (await a2.inputValue()) === SAMPLE[1][1] && (await noNote()), await a2.inputValue());
  await blur();
  // 5b. my CHI’27 submission: typed in the search its box opens, and looked up in the programme meanwhile
  const sub = page.locator('[data-submission]');
  const search = page.getByRole('dialog', { name: 'My CHI’27 submission' });
  const title = search.getByLabel('Submission title');
  const hits = search.locator('li button');
  /** The title in the box on the page ('' while it shows what to do). */
  const subValue = async () => { const text = (await sub.innerText()).trim(); return text === 'Type your title or name' ? '' : text; };
  const closeSearch = async () => { await page.keyboard.press('Enter'); await search.waitFor({ state: 'detached' }); };
  check('the box says what to do, under its one hint', (await subValue()) === '' && (await sub.innerText()).trim() === 'Type your title or name' && (await hint.count()) === 1 && (await page.locator('.stage textarea').count()) === 0);
  await sub.click(); await search.waitFor(); await page.waitForTimeout(600);
  check('tapping it opens the search with the cursor in its field', (await focused()) === 'Submission title');
  const panel = await search.boundingBox();
  check('…at the top of the screen (the keyboard takes the bottom), as wide as the screen allows', panel.y <= 20 && panel.x >= 0 && panel.x + panel.width <= 402, JSON.stringify(panel));
  check('…with the credit the programme’s licence asks for, and nothing to pick before a letter is typed', (await search.innerText()).includes(CREDIT) && (await hits.count()) === 0);
  await page.screenshot({ path: `${OUT}/5b-search-open.png` });
  await page.keyboard.insertText('제목');
  check('Korean is not taken in the title; no note', (await title.inputValue()) === '' && (await noNote()));
  await page.keyboard.type('T');
  check('English is taken; one letter is too little to search with', (await title.inputValue()) === 'T' && (await hits.count()) === 0);
  check('the fields say they are English; the title stops at 200 characters, an answer at 80', (await a1.getAttribute('lang')) === 'en' && (await title.getAttribute('lang')) === 'en' && (await title.getAttribute('maxlength')) === '200' && (await a1.getAttribute('maxlength')) === '80');
  await page.keyboard.type('angible'); await page.waitForTimeout(200);
  const found = await hits.allInnerTexts();
  check('typing searches the programme: up to 8 submissions with the word, each with its kind and authors', found.length === 8 && found.every((f) => /tangible/i.test(f) && /\n(Paper|Posters|Workshop|Interactive Demos|Journals|Meet-Ups|Panels|Student [\w ]+) · \S/.test(f)), found.map((f) => f.replace(/\n/g, ' / ')).join(' | ').slice(0, 300));
  check('…and what is typed is already the title, on the page behind', (await subValue()) === 'Tangible');
  await page.screenshot({ path: `${OUT}/5c-search-title.png` });
  await title.fill('dorrenbacher'); await page.waitForTimeout(200);
  const byAuthor = await hits.allInnerTexts();
  check('an author’s name finds their submissions, accents or not', byAuthor.length >= 1 && byAuthor.every((f) => f.includes('Judith Dörrenbächer')), byAuthor.join(' | ').slice(0, 200));
  await title.fill('juho kim'); await page.waitForTimeout(200);
  check('…and an author far down the list is still named in the line', (await hits.count()) === 8 && (await hits.allInnerTexts()).every((f) => f.includes('Juho Kim')));
  await page.screenshot({ path: `${OUT}/5d-search-author.png` });
  await search.locator('ul').dispatchEvent('touchmove');
  check('dragging the list puts the keyboard away (the field loses the cursor), the search stays', (await focused()) !== 'Submission title' && (await search.count()) === 1);
  await title.fill('rethinking ext'); await page.waitForTimeout(200);
  const OFFICIAL = 'Rethinking External Communication of Autonomous Vehicles: Is the Field Converging, Diverging, or Stalling?';
  check('a few words narrow it down to mine', (await hits.count()) === 1 && (await hits.first().innerText()).startsWith(OFFICIAL));
  await hits.first().click(); await search.waitFor({ state: 'detached' });
  check('tapping it closes the search with the programme’s title in the box', (await subValue()) === OFFICIAL, await subValue());
  await page.evaluate((y) => scrollTo(0, y), END); await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/5e-picked.png` });
  await sub.click(); await search.waitFor(); await page.waitForTimeout(300);
  check('opened again: the title is there, selected (typing replaces it), and marked in the list', (await title.inputValue()) === OFFICIAL && (await title.evaluate((el) => el.selectionStart === 0 && el.selectionEnd === el.value.length)) && (await search.locator('li button[aria-current="true"]').innerText()).startsWith(OFFICIAL));
  await page.keyboard.type('meetup mentorship'); await page.waitForTimeout(200);
  check('typing replaced it', (await title.inputValue()) === 'meetup mentorship' && (await hits.first().innerText()).startsWith('Meetup: Mentorship in HCI × Health Research'));
  await hits.first().click(); await search.waitFor({ state: 'detached' });
  check('a title with a sign that is not English is kept in English ("×" as "x")', (await subValue()) === 'Meetup: Mentorship in HCI x Health Research', await subValue());
  // …a submission that is not in the programme: what was typed is the title
  await sub.click(); await search.waitFor();
  await title.fill('  Squishy   Bits:   Tangible Controls   Cast from Kitchen Silicone  '); await page.waitForTimeout(200);
  check('a title the programme does not have is just typed: nothing is suggested', (await hits.count()) === 0 && (await search.innerText()).includes(CREDIT));
  await closeSearch();
  check('Enter ("done") closes the search; the typed title is kept, as one tidy line', (await subValue()) === SAMPLE_PAPER && (await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).state.card.paper, KEY)) === SAMPLE_PAPER, JSON.stringify(await subValue()));
  await sub.click(); await search.waitFor(); await page.keyboard.press('Escape'); await search.waitFor({ state: 'detached' });
  await sub.click(); await search.waitFor(); await page.mouse.click(200, 860); await search.waitFor({ state: 'detached' });
  await sub.click(); await search.waitFor(); await search.getByRole('button', { name: 'Close' }).click(); await search.waitFor({ state: 'detached' });
  check('Escape, a tap outside and the x close it too, the title kept', (await subValue()) === SAMPLE_PAPER);
  // …before anything is typed, the submissions under the card's own name are offered
  await page.evaluate((k) => { const st = JSON.parse(localStorage.getItem(k)); st.state.card.paper = ''; st.state.card.name = 'Juho Kim'; localStorage.setItem(k, JSON.stringify(st)); }, KEY);
  await page.goto(base + '/card', { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
  await sub.click(); await search.waitFor(); await page.waitForTimeout(300);
  const own = await hits.allInnerTexts();
  check('with my name on the card, my submissions are offered before I type', own.length >= 3 && own.every((f) => f.includes('Juho Kim')) && (await title.inputValue()) === '', own.length + ' offered');
  await page.screenshot({ path: `${OUT}/5f-by-my-name.png` });
  await page.keyboard.press('Escape'); await search.waitFor({ state: 'detached' });
  await page.getByLabel('name', { exact: true }).fill('Tester');
  await typeSubmission(page, SAMPLE_PAPER);
  check('the helper of the other scripts types a title', (await subValue()) === SAMPLE_PAPER);
  await page.getByLabel('affiliation').fill('KAIST DxD Lab'); await page.getByLabel('contact').fill('tester@example.org'); await page.getByLabel('a little about me').fill('Nice to meet you!');
  await page.evaluate(() => { document.activeElement?.blur(); scrollTo(0, 0); }); await page.waitForTimeout(300);
  check('nothing overflows sideways', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({ path: `${OUT}/6-filled.png`, fullPage: true });

  // 6. the published card
  const published = async () => { const link = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).state.cardLink, KEY); return link.includes('/c#') ? { link, card: decodeCardLink(link), raw: JSON.parse(Buffer.from(link.split('#')[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'))[7] } : { link, card: null }; };
  await create.click(); await page.waitForURL('**/card/mine', { timeout: 15000 }); await page.waitForTimeout(1200);
  let made = await published();
  if (made.card) {
    check('the card carries the two answers in the order of the screen', made.card.prompts.map((p) => p.q).join(',') === 'favorite,buddy' && made.card.prompts.map((p) => p.a).join('|') === SAMPLE.map((s) => s[1]).join('|'), JSON.stringify(made.card.prompts));
    check('…as [question, answer] and nothing else, and the paper title', made.raw.every((p) => p.length === 2) && made.card.paper === SAMPLE_PAPER, JSON.stringify(made.raw[0]));
  } else console.log('SKIP the link carries a server id, not the card:', made.link);
  await page.screenshot({ path: `${OUT}/7-my-card.png`, fullPage: true });

  // 7. edit my card: everything is still there, and a question can be changed
  await page.getByRole('button', { name: /edit my card/i }).click(); await page.waitForURL('**/card'); await page.waitForTimeout(800);
  check('edit my card shows the answers again', (await page.getByLabel(/^Answer 1/).inputValue()) === SAMPLE[0][1] && (await page.getByLabel(/^Answer 2/).inputValue()) === SAMPLE[1][1] && (await slot(1).locator('button').innerText()).includes('favorite HCI paper') && (await slot(2).locator('button').innerText()).includes('research buddy') && (await subValue()) === SAMPLE_PAPER);
  await pickQuestion(page, 1, RESEARCH[4]);
  await create.click(); await page.waitForURL('**/card/mine', { timeout: 15000 }); await page.waitForTimeout(1200);
  made = await published();
  if (made.card) check('made again with another research question: the card carries it, with the answer', made.card.prompts.map((p) => p.q).join(',') === 'stuck,buddy' && made.card.prompts[0].a === SAMPLE[0][1], JSON.stringify(made.card.prompts));

  // 8. older saves
  const save = (card, extra = '') => page.evaluate(([k, card]) => { const st = JSON.parse(localStorage.getItem(k)); st.state.card = card; st.state.cardLink = null; localStorage.setItem(k, JSON.stringify(st)); }, [KEY, card]);
  // ...from before the questions (personality / collaboration chips), its collected cards in the format of then
  await save({ name: 'Old Save', affiliation: '', contact: '', about: 'hi', personality: ['Dreamy'], collaboration: ['Quietly attentive'] });
  await page.evaluate((k) => { const st = JSON.parse(localStorage.getItem(k)); st.state.collected = st.state.collected.map((c) => ({ ...c, card: { name: c.card.name, affiliation: c.card.affiliation, contact: c.card.contact, about: c.card.about, personality: 'Dreamy', collaboration: 'Quietly attentive', type: c.card.type } })); localStorage.setItem(k, JSON.stringify(st)); }, KEY);
  await page.goto(base + '/card', { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
  check('a save from before the questions opens with two empty slots', (await page.locator('[data-prompt-slot] input:disabled').count()) === 2 && (await add.count()) === 0 && (await subValue()) === '' && (await page.getByLabel('name', { exact: true }).inputValue()) === 'Old Save' && (await create.isDisabled()));
  await page.goto(base + '/cards', { waitUntil: 'networkidle' }); await page.waitForTimeout(1000);
  check('…and its collected cards still show', (await page.getByRole('button', { name: /'s card$/ }).count()) === 8);
  // ...with questions of the first lists and a third answer (there could be three for a few days)
  await save({ name: 'First Lists', affiliation: '', contact: '', about: '', prompts: [{ q: 'goat', a: 'My advisor' }, { q: 'together', a: 'write a paper' }, { q: 'material', a: 'A third answer' }], paper: 'Kept Title' });
  await page.goto(base + '/card', { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
  check('a save with questions of the first lists keeps them and their answers', (await slot(1).innerText()).includes('GOAT HCI researcher') && (await page.getByLabel(/^Answer 1/).inputValue()) === 'My advisor' && (await slot(2).innerText()).includes('Together we could') && (await page.getByLabel(/^Answer 2/).inputValue()) === 'write a paper' && (await subValue()) === 'Kept Title' && !(await create.isDisabled()));
  check('…its third answer is left out', (await page.locator('[data-prompt-slot]').count()) === 2 && !(await page.content()).includes('A third answer') && (await pageHeight()) === height);
  await slot(1).locator('button').click(); await dialog.waitFor();
  check('…and the list offers only the 7 of now, none marked', (await dialog.locator('li button').count()) === 7 && (await dialog.locator('li button[aria-current="true"]').count()) === 0 && !/GOAT/.test(await dialog.innerText()));
  await dialog.getByRole('button', { name: RESEARCH[0] }).click(); await dialog.waitFor({ state: 'detached' });
  check('picking one of them replaces the old question and keeps the answer', (await slot(1).innerText()).includes('favorite HCI paper') && (await page.getByLabel(/^Answer 1/).inputValue()) === 'My advisor' && !(await create.isDisabled()));
  // ...from the day of "2 truths and a lie": three research questions, the third answer made up
  await save({ name: 'Truths', affiliation: '', contact: '', about: '', prompts: [{ q: 'goat', a: 'My advisor' }, { q: 'recruit', a: 'Night-shift nurses' }, { q: 'material', a: 'A made-up answer' }], paper: 'Kept Title' });
  await page.goto(base + '/card', { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
  check('a save from 2 truths and a lie: the first truth is the research answer', (await page.getByLabel(/^Answer 1/).inputValue()) === 'My advisor' && (await slot(1).innerText()).includes('GOAT HCI researcher') && (await subValue()) === 'Kept Title');
  check('…the other two answers are gone, and the second question is still to do', !(await page.content()).includes('A made-up answer') && !(await page.content()).includes('Night-shift nurses') && (await slot(2).innerText()).includes('pick a question') && (await create.isDisabled()));

  // 9. the shared helper the other scripts use
  await save({ name: 'Helper', affiliation: '', contact: '', about: '', prompts: [], paper: '' });
  await page.goto(base + '/card', { waitUntil: 'networkidle' }); await page.waitForTimeout(600);
  await fillPrompts(page);
  check('fillPrompts fills the two slots and the submission', !(await create.isDisabled()) && (await page.locator('[data-prompt-slot] input').count()) === 2 && (await page.locator('[data-prompt-slot] input:disabled').count()) === 0 && (await subValue()) === SAMPLE_PAPER);

  check('no page errors', errors.length === 0, errors.join(' | '));

  // 10. without the programme (offline, a failed request): the title is typed by hand, and nothing breaks
  const state = await page.evaluate((k) => localStorage.getItem(k), KEY);
  const offline = await browser.newContext({ viewport: { width: 402, height: 874 }, hasTouch: true, isMobile: true });
  await offline.route('**/data/chi-submissions.json', (route) => route.abort());
  await offline.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, [KEY, state]);
  const alone = await offline.newPage();
  const thrown = []; alone.on('pageerror', (e) => thrown.push(e.message));
  await alone.goto(base + '/card', { waitUntil: 'networkidle' }); await alone.waitForTimeout(800);
  await alone.locator('[data-submission]').click();
  const lone = alone.getByRole('dialog', { name: 'My CHI’27 submission' });
  await lone.getByLabel('Submission title').fill('Tangible Things Without a Programme'); await alone.waitForTimeout(400);
  check('without the programme file nothing is suggested, and nothing breaks', (await lone.locator('li').count()) === 0 && thrown.length === 0, thrown.join(' | '));
  await alone.keyboard.press('Enter'); await lone.waitFor({ state: 'detached' });
  check('…the title is the one typed', (await alone.locator('[data-submission]').innerText()).trim() === 'Tangible Things Without a Programme');
  await offline.close();
  await browser.close();
})();
