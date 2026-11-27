// Phone Back: returns to the previous question (answer highlighted) instead of leaving /play.
const { chromium, devices } = require('playwright');
const base = 'http://localhost:3100';
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ ...devices['iPhone 14'], deviceScaleFactor: 2 })).newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  const st = () => page.evaluate(() => JSON.parse(localStorage.getItem('hcirti.game.v4')).state);
  const scene = async () => (await st()).currentSceneId;
  const jump = async (id, extra = {}) => {
    await page.evaluate(([id, extra]) => { const k = 'hcirti.game.v4'; const s = JSON.parse(localStorage.getItem(k)); s.state.currentSceneId = id; Object.assign(s.state, extra); localStorage.setItem(k, JSON.stringify(s)); }, [id, extra]);
    await page.goto(base + '/play', { waitUntil: 'networkidle' }); await page.waitForTimeout(900);
  };
  const back = async () => { await page.goBack({ waitUntil: 'commit' }).catch(() => {}); await page.waitForTimeout(900); };
  const check = (label, ok, detail = '') => { console.log(ok ? 'PASS' : 'FAIL', label, detail); if (!ok) process.exitCode = 1; };

  await page.goto(base + '/', { waitUntil: 'networkidle' });
  await page.locator('input[aria-label="Your name"]').pressSequentially('Back ' + Date.now().toString(36));
  await page.locator('input[aria-label="Your password"]').pressSequentially('back-1234');
  await page.click('button[type=submit]'); await page.waitForURL('**/play'); await page.waitForTimeout(1200);

  // 1. answer 2-2, move on to 3-1, Back → 2-2 with the answer highlighted
  await jump('2-2');
  await page.locator('button[aria-pressed]').first().click(); await page.waitForTimeout(2500);
  await page.getByRole('button', { name: /next/i }).click().catch(() => {}); await page.waitForTimeout(700);
  const before = await scene();
  await back();
  check('Back from ' + before + ' → 2-2', (await scene()) === '2-2' && page.url().endsWith('/play'), `scene=${await scene()} url=${page.url()}`);
  check('previous answer highlighted', (await page.locator('button[aria-pressed="true"]').count()) === 1);
  await page.screenshot({ path: 'scripts/e2e/out/back-2-2.png' });

  // 2. answer differently → it replaces the old answer and the story moves on
  await page.locator('button[aria-pressed]').nth(3).click(); await page.waitForTimeout(1500);
  check('re-answer replaces the answer', (await st()).answers['q-tablets'] === 'pi', JSON.stringify((await st()).answers));
  check('story moves on after re-answering', (await scene()) !== '2-2', await scene());

  // 3. two Backs in a row: 4-1 → 3-3 → 2-2
  await jump('4-1', { answers: { 'q-tablets': 'pi', 'q-coauthor': 'v' } });
  await back(); const a = await scene();
  await back(); const b = await scene();
  check('Back twice: 4-1 → 3-3 → 2-2', a === '3-3' && b === '2-2', `${a}, ${b}`);

  // 4. Back during the loading bar → 13-2, and it does not jump to /result afterwards
  const all = { 'q-tablets':'tv','q-coauthor':'v','q-reading-group':'x','q-next-topic':'t','q-ai':'s','q-call':'sv','q-dinner':'xv','q-poster':'ts','q-bad-paper':'s','q-dinner-table':'tx','q-good-paper':'x' };
  await jump('14-loading', { answers: all });
  await back(); await page.waitForTimeout(3500);
  check('Back during loading → 13-2, stays', (await scene()) === '13-2' && page.url().endsWith('/play'), `scene=${await scene()} url=${page.url()}`);

  // 5. finish, then Back from /result → 13-2 (not the loading screen)
  await page.locator('button[aria-pressed]').first().click();
  await page.waitForURL('**/result', { timeout: 20000 }); await page.waitForTimeout(1200);
  await back(); await page.waitForTimeout(2500);
  check('Back from /result → 13-2', page.url().endsWith('/play') && (await scene()) === '13-2', `scene=${await scene()} url=${page.url()}`);
  await page.screenshot({ path: 'scripts/e2e/out/back-13-2.png' });

  // 6. at the first question there is nothing earlier: Back → opening screen 1, then → account screen
  await jump('2-2');
  await back();
  check('Back on 2-2 → screen 1', (await scene()) === '1' && page.url().endsWith('/play'), `scene=${await scene()} url=${page.url()}`);
  await back(); await page.waitForTimeout(600);
  check('Back on screen 1 → account screen', new URL(page.url()).pathname === '/', page.url());

  console.log('errors', errors);
  await browser.close();
})();
