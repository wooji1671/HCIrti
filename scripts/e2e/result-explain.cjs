// 15 → "Result Explanation" → /result/explain: a strip of four cards, one per axis (the title,
// description and picture of the Figma section "결과 설명", the votes of the two poles), swiped
// sideways; under it the questions that voted on the axis whose card is shown, each choice with
// its pole of that axis and the player's pick outlined (not labelled). A finger swipes the strip,
// a dot, a drag of the mouse or an arrow key turns it too; "<<" and the button at the end go back.
//
//   node scripts/e2e/result-explain.cjs      (server on :3100; screenshots in scripts/e2e/out/explain-*.png)
const { chromium, devices } = require("playwright");
const base = "http://localhost:3100";
const out = "scripts/e2e/out";
const check = (label, ok, detail = "") => {
  console.log(ok ? "PASS" : "FAIL", label, detail);
  if (!ok) process.exitCode = 1;
};
const ANSWERS = {
  "q-tablets": "pi",
  "q-coauthor": "v",
  "q-reading-group": "x",
  "q-next-topic": "p",
  "q-ai": "q",
  "q-call": "qi",
  "q-dinner": "xi",
  "q-poster": "pq",
  "q-bad-paper": "q",
  "q-dinner-table": "tx",
  "q-good-paper": "n",
};
/** Per axis: its card, the votes those answers give it, and its questions (their number in the story). */
const AXES = [
  { id: "approach", title: "Where to Start", text: "from a new capability,\nor a human need.", picture: "start", votes: "Tech 1 vs 4 People", tags: ["TECH", "PEOPLE"], questions: { "q-tablets": 1, "q-next-topic": 4, "q-poster": 8, "q-dinner-table": 10 } },
  { id: "outcome", title: "What to Aim for", text: "a solution,\nor a deeper question.", picture: "aim", votes: "Solution 0 vs 5 Question", tags: ["SOLUTION", "QUESTION"], questions: { "q-ai": 5, "q-call": 6, "q-poster": 8, "q-bad-paper": 9 } },
  { id: "argument", title: "How to Argue", text: "through evidence,\nor interpretation.", picture: "argue", votes: "Validate 1 vs 4 Interpret", tags: ["VALIDATE", "INTERPRET"], questions: { "q-tablets": 1, "q-coauthor": 2, "q-call": 6, "q-dinner": 7 } },
  { id: "community", title: "Where to Contribute", text: "across other fields,\nor HCI itself.", picture: "goal", votes: "eXternal 4 vs 1 iNternal", tags: ["EXTERNAL", "INTERNAL"], questions: { "q-reading-group": 3, "q-dinner": 7, "q-dinner-table": 10, "q-good-paper": 11 } },
];
const near = (a, b, by = 0.6) => Math.abs(a - b) <= by;
const oneLine = (s) => s.replace(/\s+/g, " ").trim();

/** What is on the page now: the card in the middle of the strip, and the list under it. */
const read = (page) =>
  page.evaluate(() => {
    const strip = document.querySelector('[aria-roledescription="carousel"]');
    const box = (el) => { const r = el.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height, cx: r.left + r.width / 2 }; };
    const mid = box(strip).cx;
    const slides = [...strip.querySelectorAll("[data-axis]")];
    const slide = slides.reduce((a, b) => (Math.abs(box(a).cx - mid) <= Math.abs(box(b).cx - mid) ? a : b));
    const card = slide.querySelector("article");
    const img = card.querySelector("img");
    const dots = [...card.querySelectorAll("button")];
    const questions = [...document.querySelectorAll("section[data-question]")].map((s) => {
      const picks = [...s.querySelectorAll('li[aria-current="true"]')];
      const first = s.querySelector("li");
      return {
        id: s.dataset.question,
        text: s.innerText,
        number: s.querySelector("span").innerText,
        picks: picks.length,
        pick: picks[0] ? picks[0].innerText : "",
        pickBox: picks[0] ? box(picks[0]) : null,
        tags: [...s.querySelectorAll("[data-pole]")].map((t) => t.innerText),
        choices: s.querySelectorAll("li").length,
        prompt: box(s.querySelector("p")),
        choiceText: box(first.querySelector("span")),
        choiceBox: box(first),
      };
    });
    return {
      scale: strip.getBoundingClientRect().width / strip.offsetWidth,
      scrollLeft: strip.scrollLeft,
      screen: document.documentElement.clientWidth,
      pageWidth: document.documentElement.scrollWidth,
      axis: slide.dataset.axis,
      offCentre: box(slide).cx - mid,
      title: card.querySelector("h2").innerText,
      votes: card.querySelector("[data-votes]").innerText,
      won: card.querySelector("[data-won]").innerText,
      text: card.querySelector("[data-description]").innerText,
      picture: { src: img.currentSrc, drawn: img.complete && img.naturalWidth > 0, ...box(img) },
      dot: dots.findIndex((d) => d.getAttribute("aria-current") === "true"),
      dotsCx: (box(dots[0]).l + box(dots[dots.length - 1]).r) / 2,
      vsCx: box([...card.querySelectorAll("[data-votes] > span")][1]).cx,
      titleCx: box(card.querySelector("h2")).cx,
      description: box(card.querySelector("[data-description]")),
      card: box(card),
      cards: slides.map((s) => box(s.querySelector("article"))),
      label: document.querySelector('[role="region"]').getAttribute("aria-label"),
      questions,
      body: document.body.innerText,
    };
  });

/** One axis's card and list, as they should be for ANSWERS. */
function checkAxis(v, at, how) {
  const want = AXES[at];
  const id = `${how}: ${want.title}`;
  check(`${id}: the card is in the middle of the strip`, v.axis === want.id && near(v.offCentre, 0, 1), `${v.axis}, ${v.offCentre.toFixed(1)}px off`);
  check(`${id}: title, votes and description`, v.title === want.title && oneLine(v.votes) === want.votes && v.text === want.text, `${v.title} | ${oneLine(v.votes)} | ${JSON.stringify(v.text)}`);
  check(`${id}: its picture is drawn`, v.picture.drawn && v.picture.src.includes(want.picture), v.picture.src);
  check(`${id}: dot ${at + 1} of 4 is the lit one`, v.dot === at, String(v.dot));
  const ids = v.questions.map((q) => q.id);
  check(`${id}: only its questions, in story order`, ids.join() === Object.keys(want.questions).join(), ids.join());
  check(`${id}: numbered as in the story`, v.questions.every((q) => q.number === `Q${want.questions[q.id]}`), v.questions.map((q) => q.number).join());
  check(`${id}: one pick outlined per question, the one that was chosen`, v.questions.every((q) => q.picks === 1), v.questions.map((q) => q.picks).join());
  const tags = v.questions.flatMap((q) => q.tags);
  check(`${id}: every choice has its pole of this axis and no other`, tags.every((t) => want.tags.includes(t)) && v.questions.every((q) => q.tags.length === q.choices), [...new Set(tags)].join());
  check(`${id}: the list is named for it`, v.label === `Questions for ${want.title}`, v.label);
}

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices["iPhone 14"] });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const cdp = await ctx.newCDPSession(page);
  const path = () => new URL(page.url()).pathname;
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.locator('input[aria-label="Your name"]').pressSequentially("Explain " + Date.now().toString(36));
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

  // --- the first card and its list
  let v = await read(page);
  checkAxis(v, 0, "opened");
  check("four cards in the strip", v.cards.length === 4, String(v.cards.length));
  check("the four cards are one height (the list does not move when the card changes)", v.cards.every((c) => near(c.h, v.cards[0].h, 0.2)), v.cards.map((c) => c.h.toFixed(1)).join());
  check("the next card is out of sight", v.cards[1].l >= v.screen - 0.5, `${v.cards[1].l.toFixed(1)} of ${v.screen}`);
  check("the page is no wider than the screen", v.pageWidth <= v.screen, `${v.pageWidth} of ${v.screen}`);
  check("the winner of the first axis is People", /People/.test(v.won) && /4/.test(v.won), oneLine(v.won));
  const q1 = v.questions[0];
  check("Q1 counts twice (×2), the others once", /×2/.test(q1.text) && v.questions.slice(1).every((q) => !/×/.test(q.text)));
  check("Q1's pick is the seniors' sketches", /^Read seniors' sketches of their dream tablet\.\s*PEOPLE$/.test(q1.pick), JSON.stringify(q1.pick));
  check('no "my pick" label anywhere', !/my pick/i.test(v.body));
  check("no summary of the four axes, no second tag: the page says nothing of the other axes", !/How each of your answers counted|Questions marked/.test(v.body) && !/VALIDATE|INTERPRET|SOLUTION|EXTERNAL/.test(v.questions.map((q) => q.text).join(" ")));

  // --- one column: the card, the outlined pick and what is written in them
  const s = v.scale;
  check("the card and the outline of a pick have the same edges", near(q1.pickBox.l, v.card.l) && near(q1.pickBox.r, v.card.r), `${(q1.pickBox.l / s).toFixed(1)}…${(q1.pickBox.r / s).toFixed(1)} and ${(v.card.l / s).toFixed(1)}…${(v.card.r / s).toFixed(1)}`);
  check("card: 25 from the frame's edges", near(v.card.l / s, 25) && near(v.card.r / s, 377), `${(v.card.l / s).toFixed(1)}…${(v.card.r / s).toFixed(1)}`);
  check("the description starts where the choices do", near(v.description.l, q1.choiceText.l), `${(v.description.l / s).toFixed(1)} and ${(q1.choiceText.l / s).toFixed(1)}`);
  check("the picture ends where the choices' column does", near(v.picture.r, q1.choiceBox.r - 15 * s), `${(v.picture.r / s).toFixed(1)} and ${(q1.choiceBox.r / s - 15).toFixed(1)}`);
  check("the question starts at the card's edge", near(q1.prompt.l, v.card.l), `${(q1.prompt.l / s).toFixed(1)}`);
  check('title, "vs" and the dots are on the card\'s middle', near(v.titleCx, v.card.cx) && near(v.vsCx, v.card.cx) && near(v.dotsCx, v.card.cx), `${(v.titleCx / s).toFixed(1)}, ${(v.vsCx / s).toFixed(1)}, ${(v.dotsCx / s).toFixed(1)} of ${(v.card.cx / s).toFixed(1)}`);
  check("the picture stands on the description's last line", near(v.picture.b, v.description.b, 8 * s) && v.picture.b <= v.description.b + 0.6, `${(v.picture.b / s).toFixed(1)} and ${(v.description.b / s).toFixed(1)}`);
  check("every choice of a question starts on one line", v.questions.every((q) => near(q.choiceText.l, q1.choiceText.l)));
  await page.screenshot({ path: `${out}/explain-top.png` });
  await page.screenshot({ path: `${out}/explain-1-start.png`, fullPage: true });

  // --- a finger swipes to the next card, and back
  const y = v.card.t + v.card.h / 2;
  // A finger on the card, moved sideways and lifted (`hold`: it rests before it is lifted, so the strip gets no push).
  const swipe = async (dx, hold = 0) => {
    const from = v.screen / 2 - dx / 2;
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: from, y }] });
    for (let i = 1; i <= 10; i++) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: from + (dx * i) / 10, y }] });
      await page.waitForTimeout(16);
    }
    if (hold) await page.waitForTimeout(hold);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForTimeout(900);
  };
  await swipe(-250);
  v = await read(page);
  checkAxis(v, 1, "swiped left");
  await page.screenshot({ path: `${out}/explain-2-aim.png`, fullPage: true });
  await swipe(-250);
  v = await read(page);
  checkAxis(v, 2, "swiped left again");
  await page.screenshot({ path: `${out}/explain-3-argue.png`, fullPage: true });
  await swipe(250);
  v = await read(page);
  checkAxis(v, 1, "swiped right");
  await swipe(-70, 400);
  v = await read(page);
  checkAxis(v, 1, "a short drag of the finger falls back");
  await swipe(-70);
  v = await read(page);
  checkAxis(v, 2, "a short flick turns the card");
  await swipe(70);
  v = await read(page);
  checkAxis(v, 1, "and back");

  // --- the dots
  const dot = (title) => page.locator(`[data-axis="${v.axis}"]`).getByRole("button", { name: title, exact: true });
  await dot("Where to Contribute").click();
  await page.waitForTimeout(900);
  v = await read(page);
  checkAxis(v, 3, "dot 4");
  check("Q3 counts twice here", /×2/.test(v.questions[0].text) && v.questions[0].id === "q-reading-group");
  await page.screenshot({ path: `${out}/explain-4-goal.png`, fullPage: true });
  await swipe(-250);
  v = await read(page);
  checkAxis(v, 3, "swiped past the last card");

  // --- back, and in again: the first card
  await page.getByRole("button", { name: "Back to my result", exact: true }).click();
  await page.waitForTimeout(1200);
  check("<< → result", path() === "/result", path());
  await page.getByRole("button", { name: /result explanation/i }).click();
  await page.waitForURL("**/result/explain");
  await page.waitForTimeout(1000);
  v = await read(page);
  checkAxis(v, 0, "opened again");
  check("the strip is at its start again", v.scrollLeft === 0, String(v.scrollLeft));
  await page.getByRole("button", { name: "back to my result", exact: true }).scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: "back to my result", exact: true }).click();
  await page.waitForTimeout(1200);
  check("the button at the end → result", path() === "/result", path());
  check("no page errors (phone)", errors.length === 0, errors.join(" | "));

  // --- a desktop: the mouse drags the strip, the keyboard reaches the dots
  const saved = await page.evaluate(() => localStorage.getItem("hcirti.game.v4"));
  const wide = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await wide.addInitScript((value) => localStorage.setItem("hcirti.game.v4", value), saved);
  const desk = await wide.newPage();
  const deskErrors = [];
  desk.on("pageerror", (e) => deskErrors.push(e.message));
  await desk.goto(base + "/result/explain", { waitUntil: "networkidle" });
  await desk.waitForTimeout(1000);
  v = await read(desk);
  checkAxis(v, 0, "desktop");
  const dragBy = async (dx) => {
    const now = await read(desk);
    const cy = now.card.t + 40;
    await desk.mouse.move(now.card.cx, cy);
    await desk.mouse.down();
    await desk.mouse.move(now.card.cx + dx, cy, { steps: 8 });
    await desk.mouse.up();
    await desk.waitForTimeout(1100);
    return read(desk);
  };
  checkAxis(await dragBy(-160), 1, "mouse dragged left");
  checkAxis(await dragBy(-160), 2, "mouse dragged left again");
  checkAxis(await dragBy(25), 2, "a short drag falls back");
  checkAxis(await dragBy(200), 1, "mouse dragged right");
  await desk.locator('[data-axis="outcome"]').getByRole("button", { name: "What to Aim for", exact: true }).focus();
  await desk.keyboard.press("Tab");
  await desk.keyboard.press("Enter");
  await desk.waitForTimeout(900);
  checkAxis(await read(desk), 2, "keyboard: the next dot");
  await desk.keyboard.press("ArrowRight");
  await desk.waitForTimeout(900);
  checkAxis(await read(desk), 3, "keyboard: arrow right");
  await desk.keyboard.press("ArrowRight");
  await desk.waitForTimeout(600);
  checkAxis(await read(desk), 3, "keyboard: arrow right on the last card");
  await desk.keyboard.press("ArrowLeft");
  await desk.waitForTimeout(900);
  checkAxis(await read(desk), 2, "keyboard: arrow left");
  await desk.screenshot({ path: `${out}/explain-desktop.png` });
  check("no page errors (desktop)", deskErrors.length === 0, deskErrors.join(" | "));
  await browser.close();
})();
