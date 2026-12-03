#!/usr/bin/env node
// Builds public/data/chi-submissions.json: the list that "my CHI’27 submission" on the card
// settings (/card) searches as the player types, and in which a card's title is looked up for its
// link to the ACM Digital Library. Titles, kinds, author names and DOIs of one edition of the CHI
// programme, nothing else (the whole programme is 12 MB; this is about 0.6 MB).
//
//   node scripts/data/build-submissions.mjs               the edition below (chi2026, the demo)
//   node scripts/data/build-submissions.mjs chi2027       another edition (from April 2027)
//   node scripts/data/build-submissions.mjs chi2026 --file programme.json   from a downloaded copy
//
// The programme is the feed of the CHI Digital Experience Competition
// (https://chidigitalexperience.org/data/<edition>/latest.json), licensed CC BY-NC-SA 4.0. The
// file written here is a derivative of it and carries the same licence (its `cc_licence` and
// `attribution` fields); the search shows the attribution line. As the feed asks, version.json is
// read first and the programme comes from the immutable revision file it names.
//
// Behind a proxy that Node's fetch does not read by itself: NODE_USE_ENV_PROXY=1 node …
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const BASE = "https://chidigitalexperience.org/data";
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../public/data/chi-submissions.json");
/** The project's attribution line (https://chidigitalexperience.org/data/LICENCE); the same for every edition. */
const ATTRIBUTION = "Programme data © ACM CHI 2027, licensed under CC BY-NC-SA 4.0.";
const LICENCE_URL = "https://creativecommons.org/licenses/by-nc-sa/4.0/";

const args = process.argv.slice(2);
const fileAt = args.indexOf("--file");
const file = fileAt >= 0 ? args[fileAt + 1] : null;
const edition = args.find((a, i) => !a.startsWith("--") && i !== fileAt + 1) ?? "chi2026";

async function getJson(url) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.json();
}

/** One line of text: the feed has tabs, no-break spaces and doubled spaces in a few titles and names. */
const tidy = (s) => String(s ?? "").replace(/[\s\u00A0]+/g, " ").trim();

let version = null;
let programme;
if (file) {
  programme = JSON.parse(await readFile(file, "utf8"));
} else {
  // A new query string each time: the host caches every file for ten minutes.
  version = await getJson(`${BASE}/${edition}/version.json?t=${Date.now()}`);
  programme = await getJson(version.revision_url);
}

const kindName = new Map((programme.contentTypes ?? []).map((t) => [t.id, tidy(t.name)]));
const person = new Map((programme.people ?? []).map((p) => [p.id, tidy([p.firstName, p.middleInitial, p.lastName].filter(Boolean).join(" "))]));

const kinds = [];
const seen = new Set();
const items = [];
for (const c of programme.contents ?? []) {
  // "SYS" entries are made by the conference system, not submitted: keynotes, awards, events, and
  // second copies of posters that are also in the list as submitted.
  if (c.source === "SYS" || c.isBreak) continue;
  // A few titles keep the "\&" of their LaTeX source.
  const title = tidy(c.title).replace(/\\&/g, "&");
  const kind = kindName.get(c.typeId) ?? "";
  if (!title || !kind) continue;
  const key = `${kind}\n${title.toLowerCase()}`;
  if (seen.has(key)) continue;
  seen.add(key);
  if (!kinds.includes(kind)) kinds.push(kind);
  const authors = (c.authors ?? []).map((a) => person.get(a.personId)).filter(Boolean);
  // "Open in ACM DL": the feed gives it as https://doi.org/<DOI>; the DOI is what is kept.
  const doi = /^https:\/\/doi\.org\/(10\.\d{4,9}\/[^\s"<>]+)$/.exec(c.addons?.doi?.url ?? "")?.[1] ?? "";
  items.push([title, kind, authors, doi]);
}
if (items.length < 100) throw new Error(`Only ${items.length} submissions found in ${edition}: has the feed changed? (looked for contents whose source is not "SYS")`);

// By title, so that an updated programme changes few lines of the file.
items.sort((a, b) => a[0].localeCompare(b[0], "en") || a[1].localeCompare(b[1], "en"));
kinds.sort((a, b) => a.localeCompare(b, "en"));

const head = {
  edition,
  conference: tidy(`${programme.conference?.shortName ?? ""} ${programme.conference?.year ?? ""}`),
  revision: version?.revision ?? null,
  generated_at: version?.generated_at ?? null,
  source: version?.revision_url ?? `${BASE}/${edition}/latest.json`,
  attribution: ATTRIBUTION,
  cc_licence: programme.cc_licence ?? `Content of this file is licensed under a CC BY-NC-SA 4.0 license. For details see ${LICENCE_URL}`,
  kinds,
};
// One submission a line: [title, index of its kind, [author, …], DOI] (no DOI: three entries).
const lines = items.map(([title, kind, authors, doi]) => JSON.stringify(doi ? [title, kinds.indexOf(kind), authors, doi] : [title, kinds.indexOf(kind), authors]));
const json = `${JSON.stringify(head, null, 1).replace(/\n}$/, "")},\n "items": [\n${lines.join(",\n")}\n ]\n}\n`;
JSON.parse(json);
await mkdir(path.dirname(OUT), { recursive: true });
await writeFile(OUT, json);

const count = (k) => items.filter((i) => i[1] === k).length;
console.log(`${path.relative(process.cwd(), OUT)}: ${items.length} submissions of ${head.conference} (${edition}${head.revision ? `, revision ${head.revision}` : ""}), ${(json.length / 1024).toFixed(0)} KB`);
console.log(kinds.map((k) => `  ${String(count(k)).padStart(5)}  ${k}`).join("\n"));
console.log(`  ${items.filter((i) => i[3]).length} of them with a DOI`);
