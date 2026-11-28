// Screenshots the start screen and every play screen (0 … 12-2), settled
// (animations done), at a given viewport. Offline: injects the store.
// Usage: node scripts/e2e/screens.cjs [outDir] [width] [height]   (server on :3100)
//   default 402×874 = the Figma frame, so pixels line up 1:1 with frame renders;
//   try 393 698 (iPhone Safari with its bars) to see the background bleed.
const { chromium } = require('playwright');
const fs = require('fs');
const base = process.env.BASE || 'http://localhost:3100';
const out = process.argv[2] || 'scripts/e2e/out/screens';
const W = Number(process.argv[3] || 402), H = Number(process.argv[4] || 874);
const ids = ['0', '1-1', '1-2', '1-3', '2-1', '2-2', '2-3', '2-4', '3-2', '3-3', '4-1', '4-2', '4-3', '5-2', '5-3', '6-1', '6-2', '6-3', '7-1', '7-2', '8-1a', '8-1b', '9-1a', '9-1b', '9-1c', '10-1', '10-2', '11-1', '11-2', '12-1', '12-2'];
// Answers up to (not including) each chapter, so resuming there is valid.
const Q = [['1', 'q-tablets', 'tv'], ['2', 'q-coauthor', 'i'], ['3', 'q-reading-group', 'n'], ['4', 'q-next-topic', 't'], ['5', 'q-ai', 's'], ['6', 'q-call', 'sv'], ['7', 'q-dinner', 'nv'], ['9', 'q-poster', 'ts'], ['10', 'q-bad-paper', 's'], ['11', 'q-dinner-table', 'tn'], ['12', 'q-good-paper', 'x']];
// 4-3 comes after chapter 4's question, so that one is answered too.
const answersBefore = (id) => Object.fromEntries(Q.filter(([ch]) => Number(ch) < Number(id.split('-')[0]) + (id === '4-3' ? 1 : 0)).map(([, q, a]) => [q, a]));
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })).newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  await page.goto(base + '/', { waitUntil: 'networkidle' }); await page.waitForTimeout(800);
  await page.screenshot({ path: `${out}/start.png` });
  for (const id of ids) {
    await page.evaluate(([id, answers]) => {
      const state = { name: '(Name)', accountId: null, token: null, currentSceneId: id, answers, typeCode: null, startedAt: Date.now() };
      localStorage.setItem('hcirti.game.v4', JSON.stringify({ state, version: 0 }));
    }, [id, answersBefore(id)]);
    // Stop auto screens from moving on, and freeze the walk GIF's timing differences out of the picture.
    await page.goto(base + '/play?hold=1', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1300);
    const at = await page.evaluate(() => JSON.parse(localStorage.getItem('hcirti.game.v4')).state.currentSceneId);
    if (at !== id) errors.push(`asked for ${id}, page is on ${at}`);
    await page.screenshot({ path: `${out}/${id}.png` });
  }
  console.log('errors', errors);
  await browser.close();
})();
