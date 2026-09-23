#!/usr/bin/env node
/**
 * check-unused.mjs — CI guard against dead code creeping back in.
 *
 * Exits 1 when any of these is true:
 *   1. a source file under app/, lib/, components/ or hooks/ is not reachable
 *      from an entry point (Next.js page/layout/route file-conventions plus
 *      the root tooling configs the build actually loads),
 *   2. a relative or `@/` import cannot be resolved to a real file,
 *   3. a package in `dependencies` is never imported by a reachable file, or
 *   4. a reachable file imports a package that is not declared in
 *      package.json (catches accidental reliance on transitive deps).
 *
 * devDependencies are intentionally not usage-checked: tools like
 * `typescript`, `tailwindcss` and `eslint` are invoked by scripts/configs
 * rather than imported as modules.
 *
 * Zero dependencies — runs with plain Node (see .github/workflows/ci.yml).
 */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { builtinModules } from "node:module";
import { basename, dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** Directories scanned — every source file in here must be reachable. */
const SRC_DIRS = ["app", "lib", "components", "hooks"];
const CODE_EXT = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"];

/** Files the build/tooling loads directly — extra roots of the graph. */
const ENTRY_FILES = [
  "next.config.js",
  "tailwind.config.ts",
  "postcss.config.mjs",
  "eslint.config.mjs",
  "scripts/check-unused.mjs",
];

/**
 * Next.js file-conventions: exposed as routes/metadata even when nothing
 * imports them, so they always count as entry points.
 */
const NEXT_ENTRY_NAMES = new Set([
  "page",
  "layout",
  "route",
  "loading",
  "error",
  "global-error",
  "not-found",
  "template",
  "default",
  "forbidden",
  "unauthorized",
  "icon",
  "apple-icon",
  "opengraph-image",
  "twitter-image",
  "sitemap",
  "robots",
  "manifest",
]);

/**
 * Legitimately in `dependencies` without a direct import — required as a
 * peer by the framework at runtime.
 */
const DEPS_ALLOWLIST = new Set(["react-dom"]);

// ---------------------------------------------------------------- helpers

const rel = (p) => relative(root, p) || p;

function isSourceFile(p) {
  return CODE_EXT.some((ext) => p.endsWith(ext)) && !p.endsWith(".d.ts");
}

function isFile(p) {
  try {
    return statSync(p).isFile();
  } catch {
    return false;
  }
}

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (isSourceFile(p)) out.push(p);
  }
  return out;
}

/** Strip comments so prose like `// derived from "foo"` is not an import. */
function stripComments(code) {
  return code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
}

const SPEC_PATTERNS = [
  /\bfrom\s*["']([^"'\s]+)["']/g, // import/export ... from "x"
  /\bimport\s*\(?\s*["']([^"'\s]+)["']/g, // import "x" | import("x")
  /\brequire\s*\(\s*["']([^"'\s]+)["']/g, // require("x")
];

function specifiersOf(code) {
  const specs = new Set();
  for (const pattern of SPEC_PATTERNS) {
    for (const match of code.matchAll(pattern)) specs.add(match[1]);
  }
  return specs;
}

/**
 * Returns:
 *   string — resolved local file
 *   null   — looks local (./ or @/) but does not resolve → broken import
 *   undefined — not a local specifier (package, URL, web path, builtin…)
 */
function resolveLocal(spec, fromFile) {
  let base;
  if (spec.startsWith("@/")) base = join(root, spec.slice(2));
  else if (spec.startsWith(".")) base = resolve(dirname(fromFile), spec);
  else return undefined;

  if (isFile(base)) return base;
  for (const ext of [...CODE_EXT, ".css", ".json"]) {
    if (isFile(base + ext)) return base + ext;
  }
  for (const ext of CODE_EXT) {
    const index = join(base, "index" + ext);
    if (isFile(index)) return index;
  }
  return null;
}

function packageName(spec) {
  const parts = spec.split("/");
  return spec.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
}

function isBuiltin(spec) {
  const name = spec.startsWith("node:") ? spec.slice(5) : spec;
  return builtinModules.includes(name) || builtinModules.includes(name.split("/")[0]);
}

// ------------------------------------------------------------------ graph

const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const declared = new Set([
  ...Object.keys(pkg.dependencies ?? {}),
  ...Object.keys(pkg.devDependencies ?? {}),
]);

const files = SRC_DIRS.flatMap((dir) => walk(join(root, dir)));

const entries = [
  ...ENTRY_FILES.map((f) => join(root, f)).filter(isFile),
  ...files.filter((f) => {
    const b = basename(f);
    return NEXT_ENTRY_NAMES.has(b.slice(0, b.length - extname(f).length));
  }),
];

const reachable = new Set();
const usedPackages = new Set();
const errors = [];

const queue = [...entries];
while (queue.length > 0) {
  const file = queue.pop();
  if (reachable.has(file) || !isFile(file)) continue;
  reachable.add(file);
  if (!isSourceFile(file)) continue; // e.g. globals.css — resolved, nothing to parse

  const code = stripComments(readFileSync(file, "utf8"));
  for (const spec of specifiersOf(code)) {
    if (/[`${}]/.test(spec)) continue; // template-literal interpolation, not a path
    if (spec.startsWith("http") || spec.startsWith("/")) continue; // URL / web path

    const local = resolveLocal(spec, file);
    if (local === null) {
      errors.push(`broken import "${spec}" in ${rel(file)}`);
      continue;
    }
    if (local !== undefined) {
      queue.push(local);
      continue;
    }
    if (isBuiltin(spec)) continue;

    const name = packageName(spec);
    usedPackages.add(name);
    if (!declared.has(name)) {
      errors.push(`undeclared dependency "${name}" (imported by ${rel(file)})`);
    }
  }
}

const unreachable = files.filter((f) => !reachable.has(f));
const unusedDeps = Object.keys(pkg.dependencies ?? {}).filter(
  (dep) => !usedPackages.has(dep) && !DEPS_ALLOWLIST.has(dep),
);

// ---------------------------------------------------------------- report

let failed = false;

if (errors.length > 0) {
  failed = true;
  console.error("\n✖ Import problems:");
  for (const error of errors) console.error(`  - ${error}`);
}

if (unreachable.length > 0) {
  failed = true;
  console.error(`\n✖ ${unreachable.length} unreachable source file(s) — nothing imports them:`);
  for (const file of unreachable) console.error(`  - ${rel(file)}`);
  console.error("  (Delete them, or wire them into the app.)");
}

if (unusedDeps.length > 0) {
  failed = true;
  console.error(`\n✖ Unused runtime dependency/dependencies in package.json:`);
  for (const dep of unusedDeps) console.error(`  - ${dep}`);
  console.error("  (Run `npm uninstall <pkg>`, or import it where it belongs.)");
}

if (failed) {
  console.error("");
  process.exit(1);
}

console.log(
  `✓ check-unused: ${reachable.size} files reachable, ` +
    `${Object.keys(pkg.dependencies ?? {}).length} runtime deps all in use`,
);
