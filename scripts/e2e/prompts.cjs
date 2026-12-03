// Shared by the check scripts: answer the card's questions and fill in the paper title on /card.
// The page must be showing /card. Each entry is [text of the question to pick, the answer], one per
// slot: a research question, then one from "beyond conference".
const SAMPLE = [
  [/favorite HCI paper/, 'Douglas Engelbart, obviously'],
  [/research buddy/, 'builds synths out of tofu'],
];
/** The same: a card has exactly these two (the name is from when a third could be added). */
const SAMPLE_MIN = SAMPLE;
const SAMPLE_PAPER = 'Squishy Bits: Tangible Controls Cast from Kitchen Silicone';

/** Opens slot `n` (1 or 2), picks the question matching `question`, and leaves the cursor in its answer. */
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
  return { name, contact, about, type, affiliation, prompts: prompts.map(([q, a]) => ({ q, a })), paper };
}

module.exports = { SAMPLE, SAMPLE_MIN, SAMPLE_PAPER, pickQuestion, fillPrompts, decodeCardLink };
