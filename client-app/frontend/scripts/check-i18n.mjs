#!/usr/bin/env node
/**
 * Every word a person reads is translated: English, French and Arabic.
 *
 * Runs before every build (`prebuild`), so a deploy stops on a mistake.
 *
 * 1. The three word files (lib/i18n/translations/{en,fr,ar}.json) carry the
 *    same keys, none of them empty, and every key the code names in t("…")
 *    exists.
 * 2. Words typed straight into a screen or a *-words.ts file (JSX text, a
 *    placeholder, a title, a toast, a sentence in quotes) never reach French
 *    or Arabic. Each file may hold no more of them than
 *    scripts/i18n-baseline.json allows, and a new file none: the count only
 *    goes down. Move a sentence into the word files with t("…") instead.
 *
 *   node scripts/check-i18n.mjs            check (exit 1 on a problem)
 *   node scripts/check-i18n.mjs --list     also list every typed string, by file
 *   node scripts/check-i18n.mjs --lower    rewrite the baseline to the counts now,
 *                                          refused where a count went up
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(import.meta.url), "..", "..");
const LANGS = ["en", "fr", "ar"];
const BASELINE = join(ROOT, "scripts", "i18n-baseline.json");
const args = new Set(process.argv.slice(2));
const problems = [];

// ── 1. The word files ─────────────────────────────────────────────────────
const flat = (obj, prefix = "", out = {}) => {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) flat(v, key, out);
    else out[key] = v;
  }
  return out;
};
const words = Object.fromEntries(
  LANGS.map((l) => [l, flat(JSON.parse(readFileSync(join(ROOT, "lib", "i18n", "translations", `${l}.json`), "utf8")))]),
);
for (const lang of ["fr", "ar"]) {
  const missing = Object.keys(words.en).filter((k) => !(k in words[lang]));
  if (missing.length) problems.push(`${lang}.json lacks ${missing.length} key(s): ${missing.slice(0, 15).join(", ")}`);
}
for (const lang of LANGS) {
  const empty = Object.entries(words[lang]).filter(([, v]) => typeof v === "string" && !v.trim());
  if (empty.length) problems.push(`${lang}.json has empty value(s): ${empty.map(([k]) => k).slice(0, 15).join(", ")}`);
}

// ── Source files ──────────────────────────────────────────────────────────
const walk = (dir, out = []) => {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.tsx$/.test(name) || /-words\.ts$/.test(name)) out.push(full);
  }
  return out;
};
const files = ["app", "components", "lib"].flatMap((d) => walk(join(ROOT, d)));
const rel = (f) => relative(ROOT, f).split(sep).join("/");

// t("a.b") with a literal key must name a key that exists.
const unknownKeys = new Set();
for (const f of files) {
  const src = readFileSync(f, "utf8");
  for (const m of src.matchAll(/\bt\(\s*["']([a-zA-Z0-9_]+(?:\.[a-zA-Z0-9_]+)+)["']/g)) {
    if (!(m[1] in words.en)) unknownKeys.add(`${m[1]} (${rel(f)})`);
  }
}
if (unknownKeys.size) problems.push(`t() names keys that do not exist: ${[...unknownKeys].slice(0, 15).join(", ")}`);

// ── 2. Words typed into screens ───────────────────────────────────────────
const stripComments = (src) =>
  src
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1");

const PATTERNS = [
  // JSX text between tags: >Some words<
  /(?<![=\w])>\s*([A-Za-z][^<>{}\n]*?[A-Za-z.!?…:)])\s*</g,
  // props people read
  /\b(?:placeholder|title|label|description|aria-label|hint|emptyText|searchPlaceholder|alt|summary)="([^"]*[A-Za-z]{2,}[^"]*)"/g,
  // toasts
  /toast\.(?:success|error|info|warning|message)\(\s*["'`]([^"'`]*[A-Za-z]{3,}[^"'`]*)/g,
  // a sentence in quotes: Capitalised and at least two words ("Change doctor", "Not in your plan.")
  /(?<![=\w])["'`]([A-Z][a-z’']*(?: [A-Za-z0-9’',.…!?()$%/+&:-]+)+)["'`]/g,
];

function typedStrings(file) {
  const src = stripComments(readFileSync(file, "utf8"));
  const found = [];
  const seen = new Set(); // where each string starts: two patterns may find the same one
  for (const pattern of PATTERNS) {
    for (const m of src.matchAll(pattern)) {
      const at = m.index + m[0].indexOf(m[1]);
      if (seen.has(at)) continue;
      seen.add(at);
      const text = m[1].trim();
      if (!/[A-Za-z]{2,}/.test(text)) continue;
      // Not words a person reads: import paths, CSS, keys, code.
      if (/^(?:use |import |@\/|\.\/|https?:)/.test(text)) continue;
      found.push(text);
    }
  }
  return found;
}

const current = {};
const listing = {};
for (const f of files) {
  const found = typedStrings(f);
  if (found.length) {
    current[rel(f)] = found.length;
    listing[rel(f)] = found;
  }
}
let baseline = {};
try {
  baseline = JSON.parse(readFileSync(BASELINE, "utf8"));
} catch {
  baseline = {};
}

const grew = Object.entries(current).filter(([f, n]) => n > (baseline[f] ?? 0));
for (const [f, n] of grew) {
  problems.push(
    `${f}: ${n} typed string(s), allowed ${baseline[f] ?? 0}. Translate them with t("…") in en, fr and ar:\n      ` +
      listing[f].slice(0, 12).map((s) => JSON.stringify(s)).join("\n      "),
  );
}

if (args.has("--list")) {
  for (const [f, found] of Object.entries(listing).sort()) {
    console.log(`\n${f} (${found.length})`);
    for (const s of found) console.log(`  ${JSON.stringify(s)}`);
  }
}

// The first baseline: the counts as they stand.
if (args.has("--init")) {
  const sorted = Object.fromEntries(Object.entries(current).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(BASELINE, JSON.stringify(sorted, null, 2) + "\n");
  console.log(`Baseline written: ${Object.keys(sorted).length} files.`);
  process.exit(0);
}

if (args.has("--lower")) {
  if (grew.length) {
    console.error("Not rewriting the baseline: these files have more typed strings than allowed.");
  } else {
    const sorted = Object.fromEntries(Object.entries(current).sort(([a], [b]) => a.localeCompare(b)));
    writeFileSync(BASELINE, JSON.stringify(sorted, null, 2) + "\n");
    console.log(`Baseline lowered: ${Object.keys(sorted).length} files, ${Object.values(sorted).reduce((a, b) => a + b, 0)} strings.`);
  }
}

const total = Object.values(current).reduce((a, b) => a + b, 0);
if (problems.length) {
  console.error(`\ni18n check failed (${problems.length}):\n- ${problems.join("\n- ")}\n`);
  process.exit(1);
}
console.log(`i18n check passed: ${Object.keys(words.en).length} keys in en, fr and ar; ${total} typed strings left in ${Object.keys(current).length} files (only ever fewer).`);
