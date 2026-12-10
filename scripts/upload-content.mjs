#!/usr/bin/env node
// Uploads a content folder to the R2 bucket under a `<prefix>/` prefix.
//
//   node scripts/upload-content.mjs [--local] [--bucket wiki] [dir] [prefix]
//
// dir defaults to ./example and prefix to the folder name, matching the
// default CONTENT_PREFIX in wrangler.jsonc. --local writes to the local R2
// simulator used by `wrangler dev` instead of your Cloudflare account.
import { execFileSync } from "node:child_process";
import { readdirSync, statSync } from "node:fs";
import { basename, join, relative, resolve, sep } from "node:path";

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  if (i === -1) return undefined;
  const [value] = args.splice(i, name.startsWith("--local") ? 1 : 2).slice(1);
  return value ?? true;
};
const local = flag("--local") === true;
const bucket = flag("--bucket") ?? "wiki";
const dir = resolve(args[0] ?? "example");
const prefix = args[1] ?? basename(dir);

const types = { ".md": "text/markdown; charset=utf-8", ".yml": "text/yaml; charset=utf-8", ".yaml": "text/yaml; charset=utf-8" };

function* walk(path) {
  for (const name of readdirSync(path)) {
    if (name.startsWith(".")) continue;
    const full = join(path, name);
    if (statSync(full).isDirectory()) yield* walk(full);
    else yield full;
  }
}

for (const file of walk(dir)) {
  const key = `${prefix}/${relative(dir, file).split(sep).join("/")}`;
  const ext = file.slice(file.lastIndexOf("."));
  const type = types[ext] ?? "text/plain; charset=utf-8";
  console.log(`${local ? "local" : "remote"} ${bucket}/${key}`);
  execFileSync(
    "npx",
    ["wrangler", "r2", "object", "put", `${bucket}/${key}`, "--file", file, "--content-type", type, local ? "--local" : "--remote"],
    { stdio: ["ignore", "ignore", "inherit"] }
  );
}
