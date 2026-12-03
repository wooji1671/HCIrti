// 15 → "Result Explanation" → /result/explain: 11 questions in order, the
// player's pick marked on each, pole tags on every choice; "<<" goes back.
const { chromium, devices } = require("playwright");
const base = "http://localhost:3100";
const check = (label, ok, detail = "") => {
  console.log(ok ? "PASS" : "FAIL", label, detail);
  if (!ok) process.exitCode = 1;
};
const ANSWERS = {
  "q-tablets": "pi",
  "q-coauthor": "i",
  "q-reading-group": "x",
  "q-next-topic": "p",
  "q-ai": "q",
  "q-call": "qi",
  "q-dinner": "xi",
  "q-poster": "pq",
  "q-bad-paper": "q",
  "q-dinner-table": "px",
  "q-good-paper": "x",
};
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ ...devices["iPhone 14"] })).newPage();
  const path = () => new URL(page.url()).pathname;
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page
    .locator('input[aria-label="Your name"]')
    .pressSequentially("Explain " + Date.now().toString(36));
  await page.locator('input[aria-label="Your password"]').pressSequentially("explain-12345");
  await page.click("button[type=submit]");
  await page.waitForURL("**/play");
  await page.waitForTimeout(1000);
  await page.evaluate((a) => {
    const k = "hcirti.game.v4";
    const s = JSON.parse(localStorage.getItem(k));
    s.state.answers = a;
    s.state.currentSceneId = "14-loading";
    localStorage.setItem(k, JSON.stringify(s));
  }, ANSWERS);
  await page.goto(base + "/play?direct=1", { waitUntil: "networkidle" }); // only START enters /play; direct=1 is the test door
  await page.waitForURL("**/result", { timeout: 20000 });
  await page.waitForTimeout(800);
  await page.getByRole("button", { name: /result explanation/i }).click();
  await page.waitForURL("**/result/explain");
  await page.waitForTimeout(1000);
  const sections = page.locator("section[data-question]");
  check("11 questions", (await sections.count()) === 11, String(await sections.count()));
  const ids = await sections.evaluateAll((els) => els.map((e) => e.dataset.question));
  check("in story order", ids.join() === Object.keys(ANSWERS).join(), ids.join());
  let ok = true;
  for (let i = 0; i < 11; i++) {
    const marked = sections.nth(i).locator('li[aria-current="true"]');
    if ((await marked.count()) !== 1) {
      ok = false;
      console.log("  no single pick on", ids[i]);
    }
  }
  check("exactly one pick marked per question", ok);
  check(
    "Q1 pick is the month with seniors",
    /Spend a month chatting with seniors/.test(
      await sections.nth(0).locator('li[aria-current="true"]').innerText(),
    ),
  );
  check(
    "Q1 is ×2, tags without +2",
    /×2/.test(await sections.nth(0).innerText()) && !/\+2/.test(await sections.nth(0).innerText()),
  );
  check(
    "summary shows type code PQIX",
    /PQIX/.test(await page.locator('section[aria-label="Votes per axis"]').innerText()),
  );
  await page.screenshot({ path: "scripts/e2e/out/explain-top.png" });
  await page.getByRole("button", { name: "What the axes mean" }).click();
  await page.waitForTimeout(500);
  const dialog = page.getByRole("dialog", { name: "The four axes" });
  const text = (await dialog.count()) ? await dialog.innerText() : "";
  check(
    "i opens the axes popup",
    /Where do you start\?/.test(text) && /Starts from what people need/.test(text),
  );
  await page.screenshot({ path: "scripts/e2e/out/explain-axes.png" });
  await page.getByRole("button", { name: "Close" }).click();
  await page.waitForTimeout(300);
  check("× closes the popup", (await dialog.count()) === 0);
  await page.getByRole("button", { name: "What the axes mean" }).click();
  await page.waitForTimeout(300);
  await page.mouse.click(5, 5);
  await page.waitForTimeout(300);
  check("tapping outside closes the popup", (await dialog.count()) === 0);
  await page.screenshot({ path: "scripts/e2e/out/explain-full.png", fullPage: true });
  await page.getByRole("button", { name: "Back to my result", exact: true }).click();
  await page.waitForTimeout(1200);
  check("<< → result", path() === "/result", path());
  await browser.close();
})();
