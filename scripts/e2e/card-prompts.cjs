// /card ("3-card setting"): the questions a card answers, and the paper title.
//  - two slots to begin with: an HCI research question (list of 12) and an icebreaker (list of 8),
//    each under a line naming its list; "+ add one more question" opens a third, from either list
//  - picking a question puts the cursor in that slot's answer; every question fits its slot in two lines
//  - a card needs the first two answered; a third question, once added, must be answered or removed
//  - the paper title is one line of text, however it is typed
//  - "create my card" publishes the answers in the order of the screen (two or three)
//  - older saves: from before the questions (two empty slots), and from the day of "2 truths and a lie"
//    (the two truths are kept, the made-up answer is not)
// Offline (test shortcut). Usage: node scripts/e2e/card-prompts.cjs [outDir]
const { chromium } = require('playwright');
const fs = require('fs');
const { SAMPLE, SAMPLE_PAPER, pickQuestion, fillPrompts, decodeCardLink } = require('./prompts.cjs');
const base = process.env.BASE || 'http://localhost:3100';
const OUT = process.argv[2] || 'scripts/e2e/out/card-prompts';
fs.mkdirSync(OUT, { recursive: true });
const KEY = 'hcirti.game.v4';
const check = (label, ok, detail = '') => { console.log(ok ? 'PASS' : 'FAIL', label, detail); if (!ok) process.exitCode = 1; };
const ICEBREAKERS = ['I geek out on / I go crazy for', 'My simple pleasures are', 'Together we could', 'This year, I really want to', 'What I’m looking forward to in Pittsburgh is', 'Teach me something about', 'We’ll get along if', 'Biggest risk I’ve taken'];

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
  const needTwo = page.getByText('Answer one HCI research question and one icebreaker to create your card.');
  const needThird = page.getByText('Answer your third question, or remove it.');
  const body = async () => (await page.locator('body').innerText()).toLowerCase();
  const pageHeight = () => page.evaluate(() => document.documentElement.scrollHeight);
  const focused = () => page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
  const blur = () => page.evaluate(() => document.activeElement && document.activeElement.blur());

  // 1. the empty screen
  let t = await body();
  check('2 truths and a lie and the chips are gone; the new sections are there', !t.includes('truth') && !/\blie\b/.test(t) && !t.includes('my personality') && t.includes('get to know me') && t.includes('my chi’27 paper'));
  check('two slots, "HCI research" and "icebreaker", and a button to add one more', (await page.locator('[data-prompt-slot] input').count()) === 2 && (await slot(1).innerText()).includes('pick a research question') && (await slot(2).innerText()).includes('pick an icebreaker') && (await add.count()) === 1 && t.includes('hci research') && t.includes('icebreaker'));
  check('answers cannot be typed before a question is picked', (await page.locator('[data-prompt-slot] input:disabled').count()) === 2);
  check('a card needs its two answers: the button is inactive and a line says why', (await create.isDisabled()) && (await needTwo.isVisible()));
  const short = await pageHeight();
  check('the page without a third question is 1407 tall', short === 1407, String(short));
  await page.screenshot({ path: `${OUT}/1-empty.png`, fullPage: true });

  // 2. the two lists
  await slot(1).locator('button').click(); await dialog.waitFor();
  const research = (await dialog.locator('li button').allInnerTexts()).map((q) => q.trim());
  check('the first slot lists the 12 research questions', research.length === 12 && research.every((q) => q.endsWith('?')), String(research.length));
  check('…none taken yet, no headings, no "remove"', (await dialog.locator('li button:disabled').count()) === 0 && (await dialog.locator('h3').count()) === 0 && (await dialog.getByRole('button', { name: /remove this question/i }).count()) === 0);
  const fits = () => dialog.evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; });
  check('…and fits the screen', await fits());
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/2-research-list.png` });
  await page.keyboard.press('Escape'); await dialog.waitFor({ state: 'detached' });
  check('Escape closes it without picking', (await page.locator('[data-prompt-slot] input:disabled').count()) === 2);
  await slot(2).locator('button').click(); await dialog.waitFor();
  const ice = (await dialog.locator('li button').allInnerTexts()).map((q) => q.trim());
  check('the second slot lists the owner’s 8 icebreakers, in the owner’s order', JSON.stringify(ice) === JSON.stringify(ICEBREAKERS), ice.join(' | '));
  check('…and fits the screen', await fits());
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/3-icebreaker-list.png` });
  await page.mouse.click(8, 8); await dialog.waitFor({ state: 'detached' });

  // 3. every question fits its slot's question row in two lines
  const tall = [];
  for (const [n, list] of [[1, research], [2, ice]]) {
    for (const q of list) {
      await pickQuestion(page, n, q);
      const m = await slot(n).locator('button').evaluate((b) => { const span = b.querySelector('span'); return { text: span.getBoundingClientRect().height, line: parseFloat(getComputedStyle(span).lineHeight), row: b.getBoundingClientRect().height }; });
      if (m.text > 2 * m.line + 1 || m.text > m.row) tall.push(`${q} (${Math.round(m.text)}px)`);
    }
  }
  check('each of the 20 questions fits its slot in two lines', tall.length === 0, tall.join(' | '));
  await page.evaluate((k) => { const st = JSON.parse(localStorage.getItem(k)); st.state.card.prompts = []; localStorage.setItem(k, JSON.stringify(st)); }, KEY);
  await page.goto(base + '/card', { waitUntil: 'networkidle' }); await page.waitForTimeout(800);

  // 4. the two a card needs
  await pickQuestion(page, 1, SAMPLE[0][0]);
  check('picking a question puts the cursor in its answer', (await focused()) === 'Answer 1');
  await page.keyboard.type(SAMPLE[0][1]);
  check('one answer is not enough', (await create.isDisabled()) && (await needTwo.isVisible()));
  await pickQuestion(page, 2, SAMPLE[1][0]);
  check('an icebreaker picked and not answered is not enough either', (await focused()) === 'Answer 2' && (await create.isDisabled()));
  await page.keyboard.type(SAMPLE[1][1]);
  check('a research answer and an icebreaker: the card can be made, the line is gone', !(await create.isDisabled()) && (await needTwo.count()) === 0 && (await needThird.count()) === 0);
  await slot(1).locator('button').click(); await dialog.waitFor();
  check("a filled slot's list marks its own question; the two a card needs cannot be removed", (await dialog.locator('li button[aria-current="true"]').innerText()).includes('GOAT') && (await dialog.getByRole('button', { name: /remove this question/i }).count()) === 0 && (await page.getByRole('button', { name: 'Remove this question' }).count()) === 0);
  await page.mouse.click(8, 8); await dialog.waitFor({ state: 'detached' });
  check('a tap outside closes it, answers kept', (await page.getByLabel(/^Answer 1/).inputValue()) === SAMPLE[0][1]);
  await blur(); await page.evaluate(() => scrollTo(0, 560)); await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/4-two-answers.png` });

  // 5. one more
  await add.click(); await dialog.waitFor();
  const both = await dialog.evaluate((el) => ({ headings: [...el.querySelectorAll('h3')].map((h) => h.textContent.trim().toLowerCase()), questions: el.querySelectorAll('li button').length, taken: [...el.querySelectorAll('li button:disabled')].map((b) => b.textContent.trim()) }));
  check('"add one more question" lists both lists under their names', both.headings.join('|') === 'hci research|icebreaker' && both.questions === 20, JSON.stringify(both.headings));
  check('…without the two questions already used', both.taken.length === 2 && /GOAT/.test(both.taken[0]) && both.taken[1] === 'Together we could', both.taken.join(' | '));
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/5-one-more-list.png` });
  await page.keyboard.press('Escape'); await dialog.waitFor({ state: 'detached' });
  check('closing the list adds nothing', (await add.count()) === 1 && (await pageHeight()) === short && !(await create.isDisabled()));
  await pickQuestion(page, 3, SAMPLE[2][0]);
  check('a third question: its slot appears with the cursor in the answer, the page 85 taller', (await focused()) === 'Answer 3' && (await add.count()) === 0 && (await page.locator('[data-prompt-slot] input').count()) === 3 && (await pageHeight()) === short + 85, String(await pageHeight()));
  check('…and it must be answered or removed', (await create.isDisabled()) && (await needThird.isVisible()));
  await blur(); await page.evaluate(() => scrollTo(0, 620)); await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/6-third-unanswered.png` });
  await page.getByLabel(/^Answer 3/).fill(SAMPLE[2][1]);
  check('three answers: the card can be made', !(await create.isDisabled()) && (await needThird.count()) === 0);
  await pickQuestion(page, 3, 'Biggest risk I’ve taken');
  check('the third can be an icebreaker too (changing the question keeps the answer)', (await slot(3).innerText()).includes('Biggest risk') && (await page.getByLabel(/^Answer 3/).inputValue()) === SAMPLE[2][1] && !(await create.isDisabled()));
  await slot(3).locator('button').click(); await dialog.waitFor();
  check("its list offers to remove it", (await dialog.getByRole('button', { name: /remove this question/i }).count()) === 1 && (await dialog.locator('li button:disabled').count()) === 2);
  await dialog.getByRole('button', { name: /remove this question/i }).click(); await dialog.waitFor({ state: 'detached' });
  check('removed: the button is back, the page short again, the card can still be made', (await add.count()) === 1 && (await pageHeight()) === short && !(await create.isDisabled()));
  await pickQuestion(page, 3, SAMPLE[2][0]);
  check('added again it starts empty', (await page.getByLabel(/^Answer 3/).inputValue()) === '');
  await page.getByRole('button', { name: 'Remove this question' }).click();
  check('"remove" on its line does the same', (await add.count()) === 1 && (await page.locator('[data-prompt-slot] input').count()) === 2);
  await pickQuestion(page, 3, SAMPLE[2][0]); await page.getByLabel(/^Answer 3/).fill(SAMPLE[2][1]);

  // 6. the paper title: one line, 200 characters at most
  const paper = page.getByLabel('Paper title');
  await paper.click(); await page.keyboard.type('Squishy Bits:'); await page.keyboard.press('Enter');
  check('Enter in the title leaves the field instead of breaking the line', (await paper.inputValue()) === 'Squishy Bits:' && (await focused()) !== 'Paper title');
  await paper.fill('  Squishy   Bits:\nTangible Controls\n\nCast from Kitchen Silicone  '); await paper.blur();
  check('a pasted title with line breaks becomes one line', (await paper.inputValue()) === SAMPLE_PAPER, JSON.stringify(await paper.inputValue()));
  check('the title stops at 200 characters, an answer at 80', (await paper.getAttribute('maxlength')) === '200' && (await page.getByLabel(/^Answer 1/).getAttribute('maxlength')) === '80');
  await page.getByLabel('affiliation').fill('KAIST DxD Lab'); await page.getByLabel('contact').fill('tester@example.org'); await page.getByLabel('a little about me').fill('Nice to meet you!');
  await page.evaluate(() => { document.activeElement?.blur(); scrollTo(0, 0); }); await page.waitForTimeout(300);
  check('nothing overflows sideways', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({ path: `${OUT}/7-filled.png`, fullPage: true });

  // 7. the published card
  const published = async () => { const link = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).state.cardLink, KEY); return link.includes('/c#') ? { link, card: decodeCardLink(link), raw: JSON.parse(Buffer.from(link.split('#')[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'))[7] } : { link, card: null }; };
  await create.click(); await page.waitForURL('**/card/mine', { timeout: 15000 }); await page.waitForTimeout(1200);
  let made = await published();
  if (made.card) {
    check('the card carries the three answers in the order of the screen', made.card.prompts.map((p) => p.q).join(',') === 'goat,together,material' && made.card.prompts.map((p) => p.a).join('|') === SAMPLE.map((s) => s[1]).join('|'), JSON.stringify(made.card.prompts));
    check('…as [question, answer] and nothing else, and the paper title', made.raw.every((p) => p.length === 2) && made.card.paper === SAMPLE_PAPER, JSON.stringify(made.raw[0]));
  } else console.log('SKIP the link carries a server id, not the card:', made.link);
  await page.screenshot({ path: `${OUT}/8-my-card.png`, fullPage: true });

  // 8. edit my card: everything is still there; without the third it is a card of two
  await page.getByRole('button', { name: /edit my card/i }).click(); await page.waitForURL('**/card'); await page.waitForTimeout(800);
  check('edit my card shows the answers again', (await page.getByLabel(/^Answer 3/).inputValue()) === SAMPLE[2][1] && (await slot(3).locator('button').innerText()).includes('weirdest material') && (await slot(2).locator('button').innerText()).includes('Together we could') && (await paper.inputValue()) === SAMPLE_PAPER);
  await page.getByRole('button', { name: 'Remove this question' }).click();
  await create.click(); await page.waitForURL('**/card/mine', { timeout: 15000 }); await page.waitForTimeout(1200);
  made = await published();
  if (made.card) check('made again without the third: the card carries two answers', made.card.prompts.map((p) => p.q).join(',') === 'goat,together', JSON.stringify(made.card.prompts));

  // 9. older saves
  const save = (card, extra = '') => page.evaluate(([k, card]) => { const st = JSON.parse(localStorage.getItem(k)); st.state.card = card; st.state.cardLink = null; localStorage.setItem(k, JSON.stringify(st)); }, [KEY, card]);
  // ...from before the questions (personality / collaboration chips), its collected cards in the format of then
  await save({ name: 'Old Save', affiliation: '', contact: '', about: 'hi', personality: ['Dreamy'], collaboration: ['Quietly attentive'] });
  await page.evaluate((k) => { const st = JSON.parse(localStorage.getItem(k)); st.state.collected = st.state.collected.map((c) => ({ ...c, card: { name: c.card.name, affiliation: c.card.affiliation, contact: c.card.contact, about: c.card.about, personality: 'Dreamy', collaboration: 'Quietly attentive', type: c.card.type } })); localStorage.setItem(k, JSON.stringify(st)); }, KEY);
  await page.goto(base + '/card', { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
  check('a save from before the questions opens with two empty slots', (await page.locator('[data-prompt-slot] input:disabled').count()) === 2 && (await add.count()) === 1 && (await paper.inputValue()) === '' && (await page.getByLabel('name', { exact: true }).inputValue()) === 'Old Save' && (await create.isDisabled()));
  await page.goto(base + '/cards', { waitUntil: 'networkidle' }); await page.waitForTimeout(1000);
  check('…and its collected cards still show', (await page.getByRole('button', { name: /'s card$/ }).count()) === 8);
  // ...from the day of "2 truths and a lie": three research questions, the third answer made up
  await save({ name: 'Truths', affiliation: '', contact: '', about: '', prompts: [{ q: 'goat', a: 'My advisor' }, { q: 'recruit', a: 'Night-shift nurses' }, { q: 'material', a: 'A made-up answer' }], paper: 'Kept Title' });
  await page.goto(base + '/card', { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
  t = await page.locator('body').innerText();
  check('a save from 2 truths and a lie: the two truths are the research answer and the "one more"', (await page.getByLabel(/^Answer 1/).inputValue()) === 'My advisor' && (await page.getByLabel(/^Answer 3/).inputValue()) === 'Night-shift nurses' && (await slot(3).innerText()).includes('hardest to recruit') && (await paper.inputValue()) === 'Kept Title');
  check('…the made-up answer is gone, and the icebreaker is still to do', !(await page.content()).includes('A made-up answer') && (await slot(2).innerText()).includes('pick an icebreaker') && (await create.isDisabled()) && (await needTwo.isVisible()));

  // 10. the shared helper the other scripts use
  await save({ name: 'Helper', affiliation: '', contact: '', about: '', prompts: [], paper: '' });
  await page.goto(base + '/card', { waitUntil: 'networkidle' }); await page.waitForTimeout(600);
  await fillPrompts(page);
  check('fillPrompts fills the three slots and the paper', !(await create.isDisabled()) && (await page.locator('[data-prompt-slot] input').count()) === 3 && (await page.locator('[data-prompt-slot] input:disabled').count()) === 0 && (await paper.inputValue()) === SAMPLE_PAPER);

  check('no page errors', errors.length === 0, errors.join(' | '));
  await browser.close();
})();
