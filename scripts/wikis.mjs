#!/usr/bin/env node
// Uploads and deploys every wiki in data/. Each folder in data/ that holds an
// index.yml is one dataset, and each dataset gets its own Worker:
//
//   data/<slug>/index.yml   ->  R2 <bucket>/<slug>/...  ->  Worker "<slug>-wiki"
//
//   node scripts/wikis.mjs list   [slug...]
//   node scripts/wikis.mjs upload [slug...] [--local]
//   node scripts/wikis.mjs deploy [slug...] [--skip-upload] [--dry-run]
//   node scripts/wikis.mjs dev    <slug>
//
// No slugs means every dataset. Upload mirrors the folder: files removed from
// a dataset since its last upload are deleted from R2 too (tracked in
// `_manifests/<slug>.json` in the bucket, outside every dataset's prefix).
//
// Deploy writes a config per dataset to .wrangler/wikis/<slug>/wrangler.json,
// built from wrangler.jsonc with the dataset's name, vars, AI Search instance
// and routes, so wrangler.jsonc needs no per-dataset `env` blocks.
//
// Works from whichever project it's run in: this repository, or a project
// that depends on this package and runs it as `wiki <command>`. data/,
// wrangler.jsonc, .env and public/ are read from the current directory. A
// project without its own wrangler.jsonc or Worker entry point uses this
// package's. Static files are this package's public/ with the project's
// public/ copied over the top, so a project can replace the logo, favicon or
// theme.css without forking.
//
// Optional per-dataset settings live in data/<slug>/wiki.yml (never uploaded):
//
//   worker: my-wiki            # Worker name             (default "<slug>-wiki")
//   site_name: My Wiki         # header and MCP name     (default index.yml title)
//   logo_url: https://...      # header logo             (default: the folder's
//                              #   logo.svg/png/webp/jpg, uploaded to R2 and served
//                              #   at /content-logo.<ext>; else /logo.svg)
//   home_url: https://...      # sidebar "Home" link     (default none)
//   home_logo_url: /home.svg   # image for that link     (default: the text "Home")
//   home_logo_dark_url: /home-dark.svg  # that image in OS dark mode (default: same)
//   search: my-search          # AI Search instance      (default "<slug>-wiki")
//   routes: [docs.example.com] # custom domains          (default workers.dev only)
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";

// `pkg` is this package; `root` is the project being deployed. They're the
// same directory when run from this repository.
const pkg = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const root = process.cwd();
const standalone = root === pkg;
let assets; // merged public/ directory, built once by assetsDir()
if (existsSync(join(root, ".env"))) process.loadEnvFile(join(root, ".env"));

// ---------- arguments ----------

const [command, ...rest] = process.argv.slice(2);
const flags = new Set(rest.filter((a) => a.startsWith("--")));
const slugs = rest.filter((a) => !a.startsWith("--"));
const dataDir = resolve(root, "data");

const usage = `usage: wiki <list|upload|deploy|dev> [slug...] [--local] [--skip-upload] [--dry-run]`;
if (!["list", "upload", "deploy", "dev"].includes(command)) fail(usage);

// ---------- base config ----------

const pkgBase = readJsonc(join(pkg, "wrangler.jsonc"));
const projectConfig = join(root, "wrangler.jsonc");
const base = standalone || !existsSync(projectConfig) ? pkgBase : readJsonc(projectConfig);
const contentBinding = (base.r2_buckets ?? pkgBase.r2_buckets ?? []).find((b) => b.binding === "CONTENT");
if (!contentBinding) fail("wrangler.jsonc has no r2_buckets entry with binding CONTENT");
const bucket = contentBinding.bucket_name;

// ---------- datasets ----------

const types = {
  ".md": "text/markdown; charset=utf-8",
  ".yml": "text/yaml; charset=utf-8",
  ".yaml": "text/yaml; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".pdf": "application/pdf",
};


const datasets = findDatasets();
const selected = slugs.length ? slugs.map(pick) : datasets;
if (!selected.length) fail(`No datasets in ${relative(process.cwd(), dataDir) || "."}/. Add a folder with an index.yml.`);

switch (command) {
  case "list":
    for (const d of selected) {
      console.log(`${d.slug}\n  worker  ${d.worker}\n  site    ${d.siteName}\n  search  ${d.search}\n  routes  ${d.routes.join(", ") || "(workers.dev)"}\n  files   ${files(d).length}`);
    }
    break;

  case "upload":
    for (const d of selected) upload(d, { local: flags.has("--local") });
    break;

  case "deploy":
    if (!flags.has("--dry-run")) buildCss();
    for (const d of selected) {
      if (!flags.has("--skip-upload") && !flags.has("--dry-run")) upload(d, { local: false });
      const config = writeConfig(d);
      if (flags.has("--dry-run")) {
        console.log(`\n# ${relative(root, config)}\n${readFileSync(config, "utf8")}`);
        continue;
      }
      console.log(`\n== Deploying ${d.slug} as ${d.worker} ==`);
      run("npx", ["wrangler", "deploy", "--config", config]);
    }
    break;

  case "dev": {
    if (selected.length !== 1) fail("dev takes exactly one slug");
    const [d] = selected;
    buildCss();
    upload(d, { local: true });
    const config = writeConfig(d);
    // Same local R2 state that `wrangler r2 ... --local` wrote to above.
    run("npx", ["wrangler", "dev", "--config", config, "--persist-to", join(root, ".wrangler", "state")]);
    break;
  }
}

// ---------- helpers ----------

function findDatasets() {
  if (!existsSync(dataDir)) return [];
  const found = [];
  for (const name of readdirSync(dataDir).sort()) {
    const dir = join(dataDir, name);
    if (name.startsWith(".") || name.startsWith("_") || !statSync(dir).isDirectory()) continue;
    if (!existsSync(join(dir, "index.yml"))) {
      console.warn(`skipping data/${name}: no index.yml`);
      continue;
    }
    if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) fail(`data/${name}: folder names must be lowercase letters, digits and hyphens`);
    const nav = parseYaml(readFileSync(join(dir, "index.yml"), "utf8")) ?? {};
    const settingsFile = join(dir, "wiki.yml");
    const settings = existsSync(settingsFile) ? parseYaml(readFileSync(settingsFile, "utf8")) ?? {} : {};
    found.push({
      slug: name,
      dir,
      worker: settings.worker ?? `${name}-wiki`,
      siteName: settings.site_name ?? nav.title ?? name,
      logoUrl: settings.logo_url ?? contentLogo(dir),
      homeUrl: settings.home_url ?? "",
      homeLogoUrl: settings.home_logo_url ?? "",
      homeLogoDarkUrl: settings.home_logo_dark_url ?? "",
      search: settings.search ?? `${name}-wiki`,
      routes: [settings.routes ?? []].flat(),
    });
  }
  return found;
}

// "/content-logo.<ext>" when the dataset folder has a logo.<ext> at its top
// level (uploaded to R2 with the content, served by the Worker), else "".
function contentLogo(dir) {
  const ext = ["svg", "png", "webp", "jpg", "jpeg"].find((e) => existsSync(join(dir, `logo.${e}`)));
  return ext ? `/content-logo.${ext}` : "";
}

function pick(slug) {
  const d = datasets.find((x) => x.slug === slug);
  if (!d) fail(`No dataset "${slug}". Found: ${datasets.map((x) => x.slug).join(", ") || "none"}`);
  return d;
}

// Every file to upload as { key, file, type }. Skips dotfiles and wiki.yml,
// and stores a top-level LICENSE/LICENCE(.txt|.md) under the key LICENSE,
// which is the name the Worker serves at /LICENSE.
function files(d) {
  const out = [];
  const walk = (path) => {
    for (const name of readdirSync(path)) {
      if (name.startsWith(".")) continue;
      const full = join(path, name);
      if (statSync(full).isDirectory()) walk(full);
      else out.push(full);
    }
  };
  walk(d.dir);
  return out
    .map((file) => {
      let rel = relative(d.dir, file).split(sep).join("/");
      if (rel === "wiki.yml") return null;
      if (/^licen[cs]e(\.(txt|md))?$/i.test(rel)) rel = "LICENSE";
      const type = rel === "LICENSE" ? "text/plain; charset=utf-8" : types[extname(file).toLowerCase()] ?? "text/plain; charset=utf-8";
      return { key: `${d.slug}/${rel}`, file, type };
    })
    .filter(Boolean);
}

function upload(d, { local }) {
  const where = local ? "--local" : "--remote";
  const entries = files(d);
  console.log(`\n== Uploading ${entries.length} files from data/${d.slug} to ${local ? "local" : "remote"} ${bucket}/${d.slug}/ ==`);

  // `r2 bulk put` takes one content type per call, so group by type.
  const tmp = mkdtempSync(join(tmpdir(), "wiki-upload-"));
  try {
    const byType = Map.groupBy(entries, (e) => e.type);
    let i = 0;
    for (const [type, group] of byType) {
      const list = join(tmp, `${i++}.json`);
      writeFileSync(list, JSON.stringify(group.map(({ key, file }) => ({ key, file }))));
      console.log(`  ${group.length} × ${type}`);
      wrangler(["r2", "bulk", "put", bucket, "--filename", list, "--content-type", type, "--force", where]);
    }

    // Delete what the previous upload had and this one doesn't.
    const manifestKey = `_manifests/${d.slug}.json`;
    const previous = readManifest(manifestKey, where);
    const current = new Set(entries.map((e) => e.key));
    const stale = previous.filter((k) => !current.has(k) && k.startsWith(`${d.slug}/`));
    for (const key of stale) {
      console.log(`  delete ${key}`);
      wrangler(["r2", "object", "delete", `${bucket}/${key}`, where]);
    }

    const manifest = join(tmp, "manifest.json");
    writeFileSync(manifest, JSON.stringify([...current].sort(), null, 2));
    wrangler(["r2", "object", "put", `${bucket}/${manifestKey}`, "--file", manifest, "--content-type", "application/json", where]);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

function readManifest(key, where) {
  try {
    const out = execFileSync("npx", ["wrangler", "r2", "object", "get", `${bucket}/${key}`, "--pipe", where], {
      cwd: root,
      stdio: ["ignore", "pipe", "ignore"],
    });
    const list = JSON.parse(out.toString());
    return Array.isArray(list) ? list : [];
  } catch {
    return []; // first upload, or no manifest yet
  }
}

// Rebuilds public/style.css when developing this repository. A project that
// depends on the package uses the style.css shipped in each release.
function buildCss() {
  if (standalone) run("npm", ["run", "css:build"]);
}

// The static files to serve: this package's public/, then the project's
// public/ over the top. In this repository that's just public/.
function assetsDir() {
  if (standalone) return join(pkg, "public");
  if (assets) return assets;
  const dir = join(root, ".wrangler", "wikis", "_assets");
  rmSync(dir, { recursive: true, force: true });
  cpSync(join(pkg, "public"), dir, { recursive: true });
  if (existsSync(join(root, "public"))) cpSync(join(root, "public"), dir, { recursive: true });
  return (assets = dir);
}

// A wrangler config for one dataset, derived from wrangler.jsonc. Paths are
// rewritten to be relative to the generated file, which is where wrangler
// resolves them from. Anything the project's config leaves out that the
// Worker needs (entry point, the *.md rule, compatibility settings) comes
// from this package's wrangler.jsonc.
function writeConfig(d) {
  const dir = join(root, ".wrangler", "wikis", d.slug);
  mkdirSync(dir, { recursive: true });
  const rel = (p) => relative(dir, resolve(root, p)).split(sep).join("/");

  const { $schema, env, routes, route, ...config } = base;
  config.name = d.worker;
  config.main = base.main ? rel(base.main) : rel(join(pkg, pkgBase.main));
  config.compatibility_date ??= pkgBase.compatibility_date;
  config.compatibility_flags ??= pkgBase.compatibility_flags;
  config.rules ??= pkgBase.rules;
  config.observability ??= pkgBase.observability;
  config.r2_buckets ??= pkgBase.r2_buckets;
  config.ai_search ??= pkgBase.ai_search;
  config.assets = { ...pkgBase.assets, ...base.assets, directory: rel(assetsDir()) };
  config.vars = { ...base.vars, CONTENT_PREFIX: d.slug, SITE_NAME: d.siteName, LOGO_URL: d.logoUrl, HOME_URL: d.homeUrl, HOME_LOGO_URL: d.homeLogoUrl, HOME_LOGO_DARK_URL: d.homeLogoDarkUrl };
  config.ai_search = (base.ai_search ?? []).map((b) => (b.binding === "AI_SEARCH" ? { ...b, instance_name: d.search } : b));
  if (d.routes.length) config.routes = d.routes.map((pattern) => ({ pattern, custom_domain: true }));

  const file = join(dir, "wrangler.json");
  writeFileSync(file, JSON.stringify(config, null, 2) + "\n");
  return file;
}

function wrangler(args) {
  try {
    execFileSync("npx", ["wrangler", ...args], { cwd: root, stdio: ["ignore", "ignore", "inherit"] });
  } catch (e) {
    fail(`wrangler ${args.join(" ")} failed${e.status ? ` (exit ${e.status})` : ""}`);
  }
}

function run(cmd, args) {
  try {
    execFileSync(cmd, args, { cwd: root, stdio: "inherit" });
  } catch (e) {
    fail(`${cmd} ${args.join(" ")} failed${e.status ? ` (exit ${e.status})` : ""}`);
  }
}

// JSON with comments and trailing commas, as wrangler.jsonc allows.
function readJsonc(path) {
  const text = readFileSync(path, "utf8");
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      let j = i + 1;
      while (j < text.length && text[j] !== '"') j += text[j] === "\\" ? 2 : 1;
      out += text.slice(i, j + 1);
      i = j;
    } else if (c === "/" && text[i + 1] === "/") {
      while (i < text.length && text[i] !== "\n") i++;
      out += "\n";
    } else if (c === "/" && text[i + 1] === "*") {
      i = text.indexOf("*/", i + 2) + 1;
    } else out += c;
  }
  return JSON.parse(out.replace(/,(\s*[}\]])/g, "$1"));
}

function fail(message) {
  console.error(message);
  process.exit(1);
}
