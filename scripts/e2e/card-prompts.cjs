// /card ("3-card setting"): "2 truths and a lie" and the paper title.
//  - three slots (TRUTH, TRUTH, LIE); a slot opens the list of 12 questions; a question can be used once
//  - picking a question puts the cursor in that slot's answer; every question fits its slot in two lines
//  - all or nothing: with one or two answers the create button is inactive and a line says why
//  - the paper title is one line of text, however it is typed
//  - "create my card" publishes the three answers in the question list's order, the third slot marked as the lie
//  - a save from before this section (personality / collaboration chips) opens with three empty slots
// Offline (test shortcut). Usage: node scripts/e2e/card-prompts.cjs [outDir]
const { chromium } = require('playwright');
const fs = require('fs');
const { SAMPLE, SAMPLE_PAPER, pickQuestion, fillPrompts, decodeCardLink } = require('./prompts.cjs');
const base = process.env.BASE || 'http://localhost:3100';
const OUT = process.argv[2] || 'scripts/e2e/out/card-prompts';
fs.mkdirSync(OUT, { recursive: true });
const KEY = 'hcirti.game.v4';
const check = (label, ok, detail = '') => { console.log(ok ? 'PASS' : 'FAIL', label, detail); if (!ok) process.exitCode = 1; };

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
  const note = page.getByText(/needs all 3 answers/);
  const body = async () => (await page.locator('body').innerText()).toLowerCase();

  // 1. the empty screen
  let t = await body();
  check('the chips are gone; the new sections are there', !t.includes('my personality') && !t.includes('my collaboration style') && t.includes('2 truths and a lie') && t.includes('my chi’27 paper'));
  check('three slots: truth, truth, lie', (await page.locator('[data-prompt-slot]').count()) === 3 && (await page.locator('[data-prompt-slot] button').allInnerTexts()).map((x) => x.split('\n')[0].trim().toLowerCase()).join(',') === 'truth,truth,lie');
  check('answers cannot be typed before a question is picked', (await page.locator('[data-prompt-slot] input:disabled').count()) === 3);
  check('with nothing picked the card can be made (name only)', !(await create.isDisabled()) && (await note.count()) === 0);
  await page.screenshot({ path: `${OUT}/1-empty.png`, fullPage: true });

  // 2. the question list
  await slot(1).locator('button').click(); await dialog.waitFor();
  const questions = await dialog.locator('li button').allInnerTexts();
  check('the list has the 12 questions', questions.length === 12 && questions.every((q) => q.trim().endsWith('?')), String(questions.length));
  check('…none taken yet, no "remove"', (await dialog.locator('li button:disabled').count()) === 0 && (await dialog.getByRole('button', { name: /remove this question/i }).count()) === 0);
  const fits = await dialog.evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; });
  check('…and fits the screen', fits);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/2-question-list.png` });
  await page.keyboard.press('Escape'); await dialog.waitFor({ state: 'detached' });
  check('Escape closes it without picking', (await page.locator('[data-prompt-slot] input:disabled').count()) === 3);

  // 3. every question fits a slot's question row in two lines
  const tall = [];
  for (const q of questions) {
    await pickQuestion(page, 1, q.trim());
    const m = await slot(1).locator('button').evaluate((b) => { const span = b.querySelectorAll('span')[1]; return { text: span.getBoundingClientRect().height, line: parseFloat(getComputedStyle(span).lineHeight), row: b.getBoundingClientRect().height }; });
    if (m.text > 2 * m.line + 1 || m.text > m.row) tall.push(`${q.trim()} (${Math.round(m.text)}px)`);
  }
  check('each of the 12 questions fits its slot in two lines', tall.length === 0, tall.join(' | '));
  await page.locator('[data-prompt-slot="1"] button').click(); await dialog.getByRole('button', { name: /remove this question/i }).click(); await dialog.waitFor({ state: 'detached' });
  check('"remove this question" empties the slot', (await page.locator('[data-prompt-slot] input:disabled').count()) === 3 && !(await create.isDisabled()));

  // 4. pick the first question: cursor in its answer; one answer alone is not enough
  await pickQuestion(page, 1, SAMPLE[0][0]);
  check('picking a question puts the cursor in its answer', (await page.evaluate(() => document.activeElement?.getAttribute('aria-label'))) === 'Answer 1');
  await page.keyboard.type(SAMPLE[0][1]);
  check('one answer of three: the button is inactive and a line says why', (await create.isDisabled()) && (await note.isVisible()));
  await slot(2).locator('button').click(); await dialog.waitFor();
  check('a question used in another slot cannot be picked again', (await dialog.locator('li button:disabled').allInnerTexts()).join('|').includes('GOAT') && (await dialog.locator('li button:disabled').count()) === 1);
  await dialog.getByRole('button', { name: SAMPLE[1][0] }).click(); await dialog.waitFor({ state: 'detached' });
  await page.keyboard.type(SAMPLE[1][1]);
  await pickQuestion(page, 3, SAMPLE[2][0]);
  check('a question without an answer still counts as unfinished', (await create.isDisabled()) && (await note.isVisible()));
  await page.evaluate(() => scrollTo(0, 560)); await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/3-unfinished.png` });
  await page.keyboard.type(SAMPLE[2][1]);
  check('three answers: the card can be made, the line is gone', !(await create.isDisabled()) && (await note.count()) === 0);
  await slot(1).locator('button').click(); await dialog.waitFor();
  check("a filled slot's list marks its own question and offers to remove it", (await dialog.locator('li button[aria-current="true"]').innerText()).includes('GOAT') && (await dialog.locator('li button:disabled').count()) === 2 && (await dialog.getByRole('button', { name: /remove this question/i }).count()) === 1);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/4-question-list-filled.png` });
  await page.mouse.click(8, 8); await dialog.waitFor({ state: 'detached' });
  check('a tap outside closes it, answers kept', (await page.getByLabel(/^Answer 1/).inputValue()) === SAMPLE[0][1]);

  // 5. the paper title: one line, 200 characters at most
  const paper = page.getByLabel('Paper title');
  await paper.click(); await page.keyboard.type('Squishy Bits:'); await page.keyboard.press('Enter');
  check('Enter in the title leaves the field instead of breaking the line', (await paper.inputValue()) === 'Squishy Bits:' && (await page.evaluate(() => document.activeElement?.getAttribute('aria-label'))) !== 'Paper title');
  await paper.fill('  Squishy   Bits:\nTangible Controls\n\nCast from Kitchen Silicone  '); await paper.blur();
  check('a pasted title with line breaks becomes one line', (await paper.inputValue()) === SAMPLE_PAPER, JSON.stringify(await paper.inputValue()));
  check('the title stops at 200 characters', (await paper.getAttribute('maxlength')) === '200' && (await page.getByLabel(/^Answer 1/).getAttribute('maxlength')) === '80');
  await page.getByLabel('affiliation').fill('KAIST DxD Lab'); await page.getByLabel('contact').fill('tester@example.org'); await page.getByLabel('a little about me').fill('Nice to meet you!');
  await page.evaluate(() => { document.activeElement?.blur(); scrollTo(0, 0); }); await page.waitForTimeout(300);
  check('nothing overflows sideways', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({ path: `${OUT}/5-filled.png`, fullPage: true });

  // 6. the published card
  await create.click(); await page.waitForURL('**/card/mine', { timeout: 15000 }); await page.waitForTimeout(1200);
  const link = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).state.cardLink, KEY);
  if (link.includes('/c#')) {
    const card = decodeCardLink(link);
    check('the card carries the three answers in the question list’s order', card.prompts.map((p) => p.q).join(',') === 'goat,recruit,material', JSON.stringify(card.prompts));
    check('…with the third slot (and only it) marked as the lie', card.prompts.filter((p) => p.lie).map((p) => p.q).join(',') === 'material');
    check('…their answers, and the paper title', card.prompts.map((p) => p.a).join('|') === SAMPLE.map((s) => s[1]).join('|') && card.paper === SAMPLE_PAPER);
  } else console.log('SKIP the link carries a server id, not the card:', link);
  await page.screenshot({ path: `${OUT}/6-my-card.png`, fullPage: true });

  // 7. edit my card: everything is still there; the lie stays in the LIE slot
  await page.getByRole('button', { name: /edit my card/i }).click(); await page.waitForURL('**/card'); await page.waitForTimeout(800);
  check('edit my card shows the answers again', (await page.getByLabel(/^Answer 3/).inputValue()) === SAMPLE[2][1] && (await slot(3).locator('button').innerText()).includes('weirdest material') && (await paper.inputValue()) === SAMPLE_PAPER);

  // 8. a save from before this section
  await page.evaluate((k) => { const st = JSON.parse(localStorage.getItem(k)); st.state.card = { name: 'Old Save', affiliation: '', contact: '', about: 'hi', personality: ['Dreamy'], collaboration: ['Quietly attentive'] }; st.state.cardLink = null; st.state.collected = st.state.collected.map((c) => ({ ...c, card: { name: c.card.name, affiliation: c.card.affiliation, contact: c.card.contact, about: c.card.about, personality: 'Calm', collaboration: 'Warm but frank', type: c.card.type } })); localStorage.setItem(k, JSON.stringify(st)); }, KEY);
  await page.goto(base + '/card', { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
  check('an older save opens with three empty slots and can make a card', (await page.locator('[data-prompt-slot] input:disabled').count()) === 3 && (await paper.inputValue()) === '' && (await page.getByLabel('name', { exact: true }).inputValue()) === 'Old Save' && !(await create.isDisabled()));
  await page.goto(base + '/cards', { waitUntil: 'networkidle' }); await page.waitForTimeout(1000);
  check('…and its collected cards still show', (await page.getByRole('button', { name: /'s card$/ }).count()) === 8);

  // 9. the shared helper the other scripts use
  await page.goto(base + '/card', { waitUntil: 'networkidle' }); await page.waitForTimeout(600);
  await fillPrompts(page);
  check('fillPrompts fills the three slots and the paper', !(await create.isDisabled()) && (await page.locator('[data-prompt-slot] input:disabled').count()) === 0 && (await paper.inputValue()) === SAMPLE_PAPER);

  check('no page errors', errors.length === 0, errors.join(' | '));
  await browser.close();
})();
