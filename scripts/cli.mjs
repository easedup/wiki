#!/usr/bin/env node
// `wiki` command, for projects that depend on this package:
//
//   wiki list   [slug...]                  datasets in ./data and how each deploys
//   wiki upload [slug...] [--local]        upload content to R2
//   wiki deploy [slug...] [--skip-upload] [--dry-run]
//   wiki dev    <slug>                     local server for one dataset
//   wiki review [dir] [--max-age <days>] [--strict]
//
// Run from the project's root; see scripts/wikis.mjs for what each reads.
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const [command] = process.argv.slice(2);

if (command === "review") {
  process.argv.splice(2, 1);
  await import(join(here, "review-due.mjs"));
} else if (["list", "upload", "deploy", "dev"].includes(command)) {
  await import(join(here, "wikis.mjs"));
} else {
  console.error("usage: wiki <list|upload|deploy|dev|review> [args]");
  process.exit(command ? 1 : 0);
}
