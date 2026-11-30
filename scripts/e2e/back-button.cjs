// Phone Back: each Back returns to the previous question (repeatable), and
// answers changed after going back are what the result and the server get.
const { chromium, devices } = require('playwright');
const base = 'http://localhost:3100';
// question id → choice id → poles (mirrors src/content/story.ts); weights as in src/lib/scoring.ts
const Q = { 'q-tablets': { tv:'TV', ti:'TI', pv:'PV', pi:'PI' }, 'q-coauthor': { i:'I', v:'V' }, 'q-reading-group': { n:'N', x:'X' }, 'q-next-topic': { t:'T', p:'P' }, 'q-ai': { s:'S', q:'Q' }, 'q-call': { sv:'SV', si:'SI', qv:'QV', qi:'QI' }, 'q-dinner': { nv:'NV', xv:'XV', ni:'NI', xi:'XI' }, 'q-poster': { ts:'TS', tq:'TQ', ps:'PS', pq:'PQ' }, 'q-bad-paper': { s:'S', q:'Q' }, 'q-dinner-table': { tn:'TN', tx:'TX', pn:'PN', px:'PX' }, 'q-good-paper': { x:'X', n:'N' } };
const W = { 'q-tablets': 2, 'q-reading-group': 2, 'q-ai': 2 };
function expectedType(answers) {
  const v = {};
  for (const [q, c] of Object.entries(answers)) for (const p of Q[q][c]) v[p] = (v[p] || 0) + (W[q] || 1);
  return ['TP', 'SQ', 'VI', 'XN'].map(([a, b]) => ((v[a] || 0) > (v[b] || 0) ? a : b)).join('');
}

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 14'], deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  const st = () => page.evaluate(() => JSON.parse(localStorage.getItem('hcirti.game.v4')).state);
  const scene = async () => (await st()).currentSceneId;
  const histLen = () => page.evaluate(() => history.length);
  const back = async () => { await page.goBack({ waitUntil: 'commit' }).catch(() => {}); await page.waitForTimeout(400); };
  const check = (label, ok, detail = '') => { console.log(ok ? 'PASS' : 'FAIL', label, detail); if (!ok) process.exitCode = 1; };
  // Tap through the story; at each question pick plan[questionId] (index), until `stop` is the current screen or /result opens.
  async function playUntil(stop, plan) {
    for (let guard = 0; guard < 400; guard++) {
      if (page.url().includes('/result')) return;
      const id = await scene();
      if (id === stop) return;
      const pills = page.locator('button[aria-pressed]');
      const next = page.getByRole('button', { name: /^next$/i });
      if (await pills.count()) {
        const idx = plan[id] ?? 0;
        await pills.nth(idx).click();
        await page.waitForTimeout(1300);
      } else if (await next.count()) {
        await next.click(); await page.waitForTimeout(250);
      } else {
        await page.waitForTimeout(250);
      }
    }
  }

  const name = 'Back ' + Date.now().toString(36);
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.locator('input[aria-label="Your name"]').pressSequentially(name);
  await page.locator('input[aria-label="Your password"]').pressSequentially('back-1234');
  await page.click('button[type=submit]'); await page.waitForURL('**/play'); await page.waitForTimeout(1200);

  // 0. before the first question, Back returns to the opening screen (not out of the game)
  await playUntil('1-2', {});
  await back();
  check('Back before the first question: 1-2 → 0, still in the game', (await scene()) === '0' && page.url().endsWith('/play'), `${await scene()} ${page.url()}`);

  // 1. play with real taps to 4-1 (answered 1-3, 2-4, 3-3), then Back three times in a row
  await playUntil('4-1', {});
  const h0 = await histLen();
  const seen = [];
  for (let i = 0; i < 3; i++) { await back(); seen.push(await scene()); }
  check('Back ×3 in a row: 4-1 → 3-3 → 2-4 → 1-3', seen.join(',') === '3-3,2-4,1-3', seen.join(' → '));
  check('still on /play', page.url().endsWith('/play'), page.url());
  check('Back never adds history entries', (await histLen()) === h0, `before ${h0}, after ${await histLen()}`);
  check('earlier answer highlighted on 1-3', (await page.locator('button[aria-pressed="true"]').count()) === 1);
  await back();
  check('one more Back from the first question → the opening screen', (await scene()) === '0' && page.url().endsWith('/play'), `${await scene()} ${page.url()}`);

  // 2. play to the result with plan A (first choice everywhere)
  await playUntil('__end__', {});
  await page.waitForURL('**/result', { timeout: 30000 }); await page.waitForTimeout(1500);
  const a = await st();
  const shownA = (await page.locator('.font-press').first().innerText()).trim();
  check('plan A result = computed from answers', shownA === expectedType(a.answers) && a.typeCode === shownA, `${shownA} / ${expectedType(a.answers)} / ${a.typeCode}`);

  // 3. Back from the result → 12-2, then Back again ×6 → 11-2, 10-2, 9-1c, 7-2, 6-3, 5-3
  await back(); await page.waitForTimeout(800);
  const chain = [await scene()];
  for (let i = 0; i < 6; i++) { await back(); chain.push(await scene()); }
  check('Back from result, then ×6: 12-2 → … → 5-3', chain.join(',') === '12-2,11-2,10-2,9-1c,7-2,6-3,5-3', chain.join(' → '));

  // 4. re-answer from 5-3 onward with the opposite choices (plan B) and finish
  const planB = { '5-3': 1, '6-3': 3, '7-2': 3, '9-1c': 3, '10-2': 1, '11-2': 3, '12-2': 1 };
  await playUntil('__end__', planB);
  await page.waitForURL('**/result', { timeout: 30000 }); await page.waitForTimeout(1500);
  const b = await st();
  const shownB = (await page.locator('.font-press').first().innerText()).trim();
  const redone = ['q-ai', 'q-call', 'q-dinner', 'q-poster', 'q-bad-paper', 'q-dinner-table', 'q-good-paper'];
  check('re-chosen answers replaced the old ones', redone.every((q) => a.answers[q] !== b.answers[q]), JSON.stringify(b.answers));
  check('earlier answers kept', ['q-tablets', 'q-coauthor', 'q-reading-group', 'q-next-topic'].every((q) => a.answers[q] === b.answers[q]));
  check('the result changed with the answers', shownA !== shownB, `${shownA} → ${shownB}`);
  check('plan B result = computed from the new answers', shownB === expectedType(b.answers) && b.typeCode === shownB, `A=${shownA} B=${shownB} expected ${expectedType(b.answers)}`);
  await page.screenshot({ path: 'scripts/e2e/out/back-result-b.png' });

  // 5. the server has the new answers: log in again on a fresh device (skipped offline)
  const offline = !process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (offline) { console.log('SKIP server checks (no Supabase configured)'); console.log('types: plan A', shownA, '→ plan B', shownB); console.log('errors', errors); await browser.close(); return; }
  const other = await (await browser.newContext({ ...devices['iPhone 14'] })).newPage();
  await other.goto(base + '/', { waitUntil: 'networkidle' });
  await other.locator('input[aria-label="Your name"]').pressSequentially(name);
  await other.locator('input[aria-label="Your password"]').pressSequentially('back-1234');
  await other.click('button[type=submit]'); await other.waitForURL('**/result', { timeout: 20000 }).catch(() => {}); await other.waitForTimeout(1500);
  const server = await other.evaluate(() => JSON.parse(localStorage.getItem('hcirti.game.v4')).state);
  const sorted = (o) => JSON.stringify(Object.fromEntries(Object.entries(o).sort()));
  check('server saved the new answers', sorted(server.answers) === sorted(b.answers), JSON.stringify(server.answers));
  check('fresh device opens the new result', other.url().endsWith('/result') && (await other.locator('.font-press').first().innerText()).trim() === shownB, other.url());

  console.log('types: plan A', shownA, '→ plan B', shownB);
  console.log('errors', errors);
  await browser.close();
})();
