// Screenshots every play screen (1 … 13-2) in both scene variants at the
// 402×874 frame size, settled (animations done). Offline: injects the store.
// Usage: node scripts/e2e/variants.cjs [outDir]   (server on :3100)
const { chromium } = require('playwright');
const fs = require('fs');
const base = process.env.BASE || 'http://localhost:3100';
const out = process.argv[2] || 'scripts/e2e/out/variants';
const ids = ['1','2-1a','2-1b','2-2','3-0','3-1','3-2','3-3','4-1','4-2','5-0','5-1','5-2','6-0a','6-1','6-2','7-0','7-1','7-2','7-3','8-1','8-2','8-3','9-1','9-2','10-0','10-1','10-2','11-1','11-2','12-0a','12-0b','12-1','12-2','13-0','13-1a','13-1b','13-2'];
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  for (const variant of ['original', 'simple']) {
    for (const id of ids) {
      await page.evaluate(([id, variant]) => {
        const state = { name: 'Alex', accountId: null, token: null, currentSceneId: id, answers: {}, typeCode: null, startedAt: Date.now(), sceneVariant: variant };
        localStorage.setItem('hcirti.game.v4', JSON.stringify({ state, version: 0 }));
      }, [id, variant]);
      await page.goto(base + '/play', { waitUntil: 'networkidle' });
      await page.waitForTimeout(1300);
      await page.screenshot({ path: `${out}/${variant}_${id}.png` });
    }
  }
  console.log('errors', errors);
  await browser.close();
})();
