#!/usr/bin/env node
// Lists pages in a content folder that are due for review, grouped by owner.
//
//   node scripts/review-due.mjs [dir] [--max-age <days>] [--strict]
//
// A page is due when its frontmatter `review_by` date has passed or, with no
// `review_by`, when its `updated` (else `published`) date is older than
// --max-age days (default 365). Pages with no dates at all are listed
// separately, since nothing says when they were last checked. `owner` in
// frontmatter groups the output; pages without one are listed as
// "(no owner)". --strict exits with status 1 when anything is due, for CI.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";

const args = process.argv.slice(2);
const strict = args.includes("--strict");
const ageIndex = args.indexOf("--max-age");
const maxAgeDays = ageIndex === -1 ? 365 : Number(args[ageIndex + 1]);
if (!Number.isFinite(maxAgeDays)) throw new Error("--max-age needs a number of days");
const positional = args.filter((arg, i) => !arg.startsWith("--") && args[i - 1] !== "--max-age");
const dir = resolve(positional[0] ?? "example");
const today = new Date();

function* walk(path) {
  for (const name of readdirSync(path)) {
    if (name.startsWith(".")) continue;
    const full = join(path, name);
    if (statSync(full).isDirectory()) yield* walk(full);
    else if (name.endsWith(".md")) yield full;
  }
}

// Flat `key: value` frontmatter, the same subset the Worker reads.
function frontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const fields = {};
  for (const line of match?.[1].split("\n") ?? []) {
    const colon = line.indexOf(":");
    if (colon < 1) continue;
    const value = line.slice(colon + 1).trim().replace(/^["']|["']$/g, "");
    if (value) fields[line.slice(0, colon).trim()] = value;
  }
  return fields;
}

const due = new Map();
const undated = [];
for (const file of walk(dir)) {
  const fm = frontmatter(readFileSync(file, "utf8"));
  const path = "/" + relative(dir, file).split(sep).join("/").replace(/\.md$/, "").replace(/^index$/, "");
  const reviewBy = fm.review_by && new Date(fm.review_by);
  const last = fm.updated ?? fm.published;
  let reason;
  if (reviewBy && !Number.isNaN(reviewBy.getTime())) {
    if (reviewBy < today) reason = `review_by ${fm.review_by}`;
  } else if (last) {
    const ageDays = (today - new Date(last)) / 86_400_000;
    if (ageDays > maxAgeDays) reason = `last updated ${last} (${Math.floor(ageDays)} days ago)`;
  } else {
    undated.push(`${path} (${fm.owner ?? "no owner"})`);
    continue;
  }
  if (!reason) continue;
  const owner = fm.owner ?? "(no owner)";
  if (!due.has(owner)) due.set(owner, []);
  due.get(owner).push(`${path}: ${reason}`);
}

if (due.size === 0) console.log("No pages are due for review.");
for (const [owner, pages] of [...due].sort()) {
  console.log(`\n${owner}`);
  for (const page of pages.sort()) console.log(`  ${page}`);
}
if (undated.length) {
  console.log("\nNo review_by, updated or published date:");
  for (const page of undated.sort()) console.log(`  ${page}`);
}
if (strict && due.size > 0) process.exit(1);
