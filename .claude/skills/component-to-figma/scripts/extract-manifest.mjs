#!/usr/bin/env node
// Recipe → manifest.
// Reads a Chakra recipe, resolves every style for every variant combination and
// interaction state, and records for each CSS property either the design token
// it uses (with its Figma variable ID) or the literal it uses. Literals and
// layer-skips are listed as findings, which seed the gap report.
//
// Slot recipes (defineSlotRecipe): each styled slot is extracted like a
// single-box recipe; its entries carry `slot`, and `slots` lists them.
//
// Usage:
//   node extract-manifest.mjs --recipe src/components/Button/recipe.ts \
//     [--export buttonRecipe] [--tokens src/tokens] [--prefix ds] [--out docs/figma/button.manifest.json]
//
// Deterministic: same recipe + tokens → same manifest. Commit the output so
// recipe drift shows up as a diff.

import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, basename, dirname, relative } from "node:path";
import { createRequire } from "node:module";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith("--") ? [...acc, [a.slice(2), all[i + 1]]] : acc), [])
);
if (!args.recipe) {
  console.error("Usage: extract-manifest.mjs --recipe <path> [--export name] [--tokens dir] [--prefix ds] [--out file]");
  process.exit(1);
}
const cwd = process.cwd();
const recipePath = resolve(cwd, args.recipe);
const tokensDir = resolve(cwd, args.tokens ?? "src/tokens");
const prefix = args.prefix ?? "ds";

// ── 1. Load the recipe (bundle with esbuild, stub Chakra's define* helpers) ──
const require = createRequire(resolve(cwd, "package.json"));
const esbuild = require("esbuild");
const built = await esbuild.build({
  entryPoints: [recipePath],
  bundle: true,
  format: "esm",
  platform: "node",
  write: false,
  logLevel: "silent",
  plugins: [
    {
      name: "stub-chakra",
      setup(b) {
        b.onResolve({ filter: /^@chakra-ui\/react$/ }, () => ({ path: "chakra-stub", namespace: "stub" }));
        b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({
          contents: "export const defineRecipe = (r) => r; export const defineSlotRecipe = (r) => r; export const defineStyle = (s) => s;",
          loader: "js",
        }));
      },
    },
  ],
});
const mod = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
const exportName = args.export ?? Object.keys(mod).find((k) => mod[k] && typeof mod[k] === "object" && ("base" in mod[k] || "variants" in mod[k]));
const recipe = mod[exportName];
if (!recipe) throw new Error(`No recipe export found in ${args.recipe}`);
// Slots with any style in base or a variant, deduped (Chakra anatomies can repeat
// a part); [null] for a single-box recipe.
const slots = recipe.slots
  ? [...new Set(recipe.slots)].filter((s) => recipe.base?.[s] || Object.values(recipe.variants ?? {}).some((ax) => Object.values(ax).some((v) => v?.[s])))
  : [null];

// ── 2. Load tokens (flat or nested DTCG), keep layer + Figma IDs ──
const tokens = {};
function walkTokens(obj, path, file) {
  for (const [k, v] of Object.entries(obj)) {
    if (k.startsWith("$")) continue;
    if (v && typeof v === "object" && "$value" in v) {
      const name = [...path, k].join("-");
      tokens[name] = {
        value: v.$value,
        type: v.$type,
        layer: basename(file, ".json"),
        variableId: v.$extensions?.figma?.variableId ?? null,
        collectionId: v.$extensions?.figma?.collectionId ?? null,
      };
    } else if (v && typeof v === "object") walkTokens(v, [...path, k], file);
  }
}
for (const f of readdirSync(tokensDir).filter((f) => f.endsWith(".json"))) walkTokens(JSON.parse(readFileSync(resolve(tokensDir, f), "utf8")), [], f);

function resolveToken(name, seen = new Set()) {
  const t = tokens[name];
  if (!t || seen.has(name)) return null;
  seen.add(name);
  const m = typeof t.value === "string" && t.value.match(/^\{(.+)\}$/);
  return m ? resolveToken(m[1].replace(/\./g, "-"), seen) : t.value;
}
const toPx = (v) => {
  if (typeof v === "number") return v;
  const m = String(v).match(/^(-?[\d.]+)(rem|px)?$/);
  if (!m) return null;
  return m[2] === "rem" ? parseFloat(m[1]) * 16 : parseFloat(m[1]);
};

// ── 3. Flatten recipe styles into declarations with conditions ──
const CHAKRA_CONDITIONS = { _hover: "&:hover", _active: "&:active", _focus: "&:focus", _focusVisible: "&:focus-visible", _disabled: "&:disabled", _invalid: "&[data-invalid]", _placeholder: "&::placeholder", _icon: "& :where(svg)" };
const CONDITION_RULES = [
  ["disabled", /:disabled|\[aria-disabled=true\]|\[data-disabled\]/],
  ["focus", /:focus-visible|:focus\b/],
  ["active", /:active/],
  ["hover", /:hover/],
  ["invalid", /\[data-invalid\]|\[aria-invalid=true\]|:invalid/],
  ["placeholder", /::placeholder/],
  ["icon", /svg/],
  ["open", /\[data-state=open\]/],
  ["closed", /\[data-state=closed\]/],
  ["reducedMotion", /prefers-reduced-motion/],
  ["lastChild", /:last-child/],
];
const unclassified = new Set();
function conditionsOf(selector) {
  // :not(...) only narrows a rule (e.g. hover but not when disabled); it never adds a state.
  const cleaned = selector.replace(/:not\([^)]*\)/g, "");
  // "a, b" selector lists: each alternative maps to the same state; take the union of the first alternative.
  const first = cleaned.split(",")[0];
  const found = CONDITION_RULES.filter(([, re]) => re.test(first)).map(([c]) => c);
  // A disabled rule that also mentions hover is still the disabled look.
  const set = found.includes("disabled") ? found.filter((c) => c !== "hover") : found;
  if (!set.length) unclassified.add(selector);
  return set.length ? set : [`selector:${selector}`];
}
let order = 0;
function flatten(style, conds, source) {
  const out = [];
  for (const [k, v] of Object.entries(style ?? {})) {
    const sel = CHAKRA_CONDITIONS[k] ?? (k.includes("&") || k.startsWith(":") || k.startsWith("@") ? k : null);
    if (sel && v && typeof v === "object") out.push(...flatten(v, [...new Set([...conds, ...conditionsOf(sel)])], source));
    else out.push({ prop: k, raw: v, conditions: conds, source, order: order++ });
  }
  return out;
}

// ── 4. Value analysis: token refs vs literals ──
const VAR_RE = new RegExp(`var\\(--${prefix}-([a-z0-9-]+)\\)`, "g");
function analyze(raw) {
  const s = String(raw);
  const refs = [...s.matchAll(VAR_RE)].map((m) => {
    const t = tokens[m[1]];
    const resolved = resolveToken(m[1]);
    return { token: m[1], layer: t?.layer ?? null, variableId: t?.variableId ?? null, resolved, px: toPx(resolved) };
  });
  const literal = s.replace(VAR_RE, "").replace(/\s+/g, " ").trim();
  return { raw, refs, literal: literal || null };
}

// ── 5. Combinations × states ──
const axes = Object.fromEntries(Object.entries(recipe.variants ?? {}).map(([k, v]) => [k, Object.keys(v)]));
const combos = Object.entries(axes).reduce((acc, [axis, values]) => acc.flatMap((c) => values.map((v) => ({ ...c, [axis]: v }))), [{}]);
const IMPLIES = { active: ["hover"] }; // pressing implies hovering, so hover rules still apply while active
const PERSISTENT = new Set(["invalid", "placeholder"]); // states that combine with any interaction state

const entries = [];
const stateKeys = new Map();
for (const slot of slots) {
const pick = (style) => (slot ? style?.[slot] : style);
const tag = (src) => (slot ? `${slot}.${src}` : src);
const baseDecls = flatten(pick(recipe.base), [], tag("base"));
for (const combo of combos) {
  const decls = [...baseDecls, ...Object.entries(combo).flatMap(([axis, val]) => flatten(pick(recipe.variants[axis][val]), [], tag(`${axis}.${val}`)))];
  const sets = [[], ...decls.map((d) => d.conditions).filter((c) => c.length)];
  const uniq = new Map();
  const addSet = (s) => {
    const full = [...new Set(s.flatMap((c) => [c, ...(IMPLIES[c] ?? [])]))].sort();
    if (!uniq.has(full.join("+"))) uniq.set(full.join("+"), full);
  };
  for (const s of sets) addSet(s);
  // Persistent conditions (invalid, placeholder showing) coexist with every interaction
  // state, even when no selector names the pair (an invalid input can still be hovered).
  // Cross each subset of them with each interaction set seen, so the spec can draw
  // e.g. hover+invalid. Recipes without persistent conditions get no extra states.
  const persistent = [...new Set(sets.flat().filter((c) => PERSISTENT.has(c)))];
  if (persistent.length) {
    const interactions = [...new Map([...uniq.values()].map((s) => s.filter((c) => !PERSISTENT.has(c))).map((s) => [s.join("+"), s])).values()];
    const subsets = persistent.reduce((acc, c) => acc.flatMap((x) => [x, [...x, c]]), [[]]);
    for (const p of subsets) for (const i of interactions) addSet([...i, ...p]);
  }
  for (const [key, set] of uniq) {
    const stateName = key || "default";
    stateKeys.set(stateName, set);
    const applicable = decls
      .filter((d) => d.conditions.every((c) => set.includes(c)))
      .sort((a, b) => a.conditions.length - b.conditions.length || a.order - b.order);
    const styles = {};
    for (const d of applicable) styles[d.prop] = { ...analyze(d.raw), from: d.source, when: d.conditions };
    entries.push({ ...(slot ? { slot } : {}), axes: combo, state: stateName, styles });
  }
}
}

// ── 6. Findings (seed the gap report) ──
const NON_VISUAL = new Set(["display", "alignItems", "justifyContent", "cursor", "textDecoration", "transition", "outlineStyle"]);
const findings = [];
const seen = new Set();
for (const e of entries)
  for (const [prop, v] of Object.entries(e.styles)) {
    const keyL = `literal|${prop}|${v.literal}`;
    if (v.literal && !seen.has(keyL)) {
      seen.add(keyL);
      const transparentOnly = /^(transparent|solid|none|\s)*$/.test(v.literal);
      findings.push({ type: NON_VISUAL.has(prop) ? "literal-nonvisual" : transparentOnly ? "literal-keyword" : "literal", prop, raw: v.raw, literal: v.literal, from: v.from });
    }
    for (const r of v.refs) {
      const keyR = `ref|${r.token}`;
      if (seen.has(keyR)) continue;
      seen.add(keyR);
      if (!tokens[r.token]) findings.push({ type: "unknown-token", prop, token: r.token, from: v.from });
      else if (!r.variableId) findings.push({ type: "no-figma-variable", prop, token: r.token, from: v.from });
      if (tokens[r.token] && tokens[r.token].layer !== "component") findings.push({ type: "skips-component-layer", prop, token: r.token, layer: tokens[r.token].layer, from: v.from });
    }
  }
for (const s of unclassified) findings.push({ type: "unclassified-selector", selector: s });

const manifest = {
  generatedBy: "component-to-figma/extract-manifest.mjs",
  recipe: relative(cwd, recipePath),
  export: exportName,
  prefix,
  ...(recipe.slots ? { slots } : {}),
  axes,
  defaultVariants: recipe.defaultVariants ?? {},
  states: Object.fromEntries(stateKeys),
  findings,
  entries,
};
const json = JSON.stringify(manifest, null, 2) + "\n";
if (args.out) {
  mkdirSync(dirname(resolve(cwd, args.out)), { recursive: true });
  writeFileSync(resolve(cwd, args.out), json);
  console.log(`wrote ${args.out}: ${entries.length} entries (${combos.length} combos × states ${[...stateKeys.keys()].join(", ")}), ${findings.length} findings`);
} else process.stdout.write(json);
