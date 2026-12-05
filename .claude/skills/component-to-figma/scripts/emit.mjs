#!/usr/bin/env node
// Template + JSON data → runnable figma_execute code.
// Templates in ../figma/ contain `/*__DATA__*/ null`, replaced here with the data.
//
// Usage:
//   node emit.mjs --template figma/build-component.js --data plan.json [--set figma.page="Skill test"] [--strip-code] [--out file]
//
//   --set path=value   override a field (repeatable), e.g. to build into a scratch page
//   --strip-code       remove markdown backticks from all strings (for report text)
//   --data -           no data file; use with --set to build a small object, e.g. for audit/compare

import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const argv = process.argv.slice(2);
const opt = (k) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : undefined; };
const sets = argv.flatMap((a, i) => (a === "--set" ? [argv[i + 1]] : []));
const skillDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const templatePath = resolve(skillDir, opt("template"));
const dataArg = opt("data");
let data = dataArg && dataArg !== "-" ? JSON.parse(readFileSync(resolve(process.cwd(), dataArg), "utf8")) : {};

for (const s of sets) {
  const [path, ...rest] = s.split("=");
  let value = rest.join("=");
  try { value = JSON.parse(value); } catch { /* keep as string */ }
  const keys = path.split(".");
  let o = data;
  for (const k of keys.slice(0, -1)) o = o[k] ??= {};
  o[keys.at(-1)] = value;
}
if (argv.includes("--strip-code")) data = JSON.parse(JSON.stringify(data).replace(/`/g, ""));

const template = readFileSync(templatePath, "utf8");
if (!template.includes("/*__DATA__*/ null")) throw new Error(`${opt("template")} has no /*__DATA__*/ placeholder`);
// Drop the template's leading comment block; it's for humans reading the file.
const body = template.replace(/^(\/\/.*\n)+/, "").replace("/*__DATA__*/ null", JSON.stringify(data));
const out = opt("out");
if (out) {
  writeFileSync(resolve(process.cwd(), out), body);
  console.log(`wrote ${out} (${body.length} chars) from ${opt("template")}`);
} else process.stdout.write(body);
