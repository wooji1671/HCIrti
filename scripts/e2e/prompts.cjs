// Shared by the check scripts: fill in "2 truths and a lie" and the paper title on /card.
// The page must be showing /card. Each entry is [text of the question to pick, the answer];
// the third one goes into the LIE slot.
const SAMPLE = [
  [/GOAT HCI researcher/, 'Douglas Engelbart, obviously'],
  [/hardest to recruit/, 'Night-shift nurses, in flu season'],
  [/weirdest material/, 'Tofu. It did not survive the demo.'],
];
const SAMPLE_PAPER = 'Squishy Bits: Tangible Controls Cast from Kitchen Silicone';

/** Opens slot `n` (1 … 3), picks the question matching `question`, and leaves the cursor in its answer. */
async function pickQuestion(page, n, question) {
  await page.locator(`[data-prompt-slot="${n}"] button`).click();
  await page.getByRole('dialog', { name: 'Pick a question' }).getByRole('button', { name: question }).click();
  await page.getByRole('dialog').waitFor({ state: 'detached' });
}

async function fillPrompts(page, answers = SAMPLE, paper = SAMPLE_PAPER) {
  for (const [i, [question, answer]] of answers.entries()) {
    await pickQuestion(page, i + 1, question);
    await page.getByLabel(new RegExp(`^Answer ${i + 1}`)).fill(answer);
  }
  if (paper) await page.getByLabel('Paper title').fill(paper);
  // Leave no field focused: screenshots without a cursor, and the paper title tidied on blur.
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
}

/** A self-contained card link (/c#…) → the card it carries, as content/card.ts encodes it. */
function decodeCardLink(link) {
  const hash = link.split('#')[1];
  const [name, contact, about, , , type, affiliation, prompts = [], paper = ''] = JSON.parse(Buffer.from(hash.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
  return { name, contact, about, type, affiliation, prompts: prompts.map(([q, a, lie]) => ({ q, a, lie: lie === 1 })), paper };
}

module.exports = { SAMPLE, SAMPLE_PAPER, pickQuestion, fillPrompts, decodeCardLink };
