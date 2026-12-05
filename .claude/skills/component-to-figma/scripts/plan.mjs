#!/usr/bin/env node
// Manifest + spec → build plan.
// Translates resolved CSS (from extract-manifest.mjs) into Figma operations,
// using the per-component spec for the decisions code can't express: Figma
// prop names, Figma-only props, extra states (e.g. isLoading), text props, font.
//
// Usage:
//   node plan.mjs --manifest docs/figma/button.manifest.json --spec docs/figma/button.spec.json [--out plan.json]
//
// The translation rules are documented in ../reference/css-to-figma.md.

import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith("--") ? [...acc, [a.slice(2), all[i + 1]]] : acc), [])
);
const read = (p) => JSON.parse(readFileSync(resolve(process.cwd(), p), "utf8"));
const manifest = read(args.manifest);
const spec = read(args.spec);

const NON_VISUAL = new Set(["display", "alignItems", "justifyContent", "cursor", "textDecoration", "transition"]);
// Sizing that the spec's `layout` decides (Figma components need a concrete size).
const LAYOUT_PROPS = new Set(["width", "minWidth", "maxWidth"]);
const TEXT_PROPS = new Set(["fontSize", "fontWeight", "lineHeight", "letterSpacing", "fontFamily"]);
const px = (s) => {
  const m = String(s ?? "").match(/(-?[\d.]+)px/);
  return m ? parseFloat(m[1]) : null;
};
const ref = (v) => v?.refs?.[0] ?? null;
const varOf = (v) => ref(v)?.variableId ?? null;
const isTransparent = (v) => v && !v.refs.length && /^transparent$/.test(String(v.raw).trim());

const unmapped = [];
function note(where, prop, v, why) {
  const key = `${prop}|${v?.raw}|${why}`;
  if (!unmapped.some((u) => u.key === key)) unmapped.push({ key, where, prop, raw: v?.raw ?? null, why });
}

function mapBox(styles, where) {
  const out = { fill: null, stroke: { variableId: null, weight: 0 }, padding: {}, gap: null, radius: null, radiusPx: null, opacity: 1, ring: null, textFill: null };
  for (const [prop, v] of Object.entries(styles)) {
    if (NON_VISUAL.has(prop) || TEXT_PROPS.has(prop)) continue;
    if (LAYOUT_PROPS.has(prop)) {
      if (!spec.layout?.width) note(where, prop, v, "sizing needs a concrete Figma width: set spec.layout.width");
      continue;
    }
    switch (prop) {
      case "backgroundColor":
      case "background":
        if (isTransparent(v)) out.fill = null;
        else if (varOf(v)) out.fill = varOf(v);
        else note(where, prop, v, "background is not a bound token");
        break;
      case "color":
        if (varOf(v)) out.textFill = varOf(v);
        else note(where, prop, v, "text color is not a bound token");
        break;
      case "border": {
        out.stroke.weight = px(v.literal) ?? out.stroke.weight;
        out.stroke.variableId = varOf(v);
        break;
      }
      case "borderWidth":
        out.stroke.weight = varOf(v) ? { variableId: varOf(v), px: ref(v).px } : px(v.raw);
        break;
      case "borderColor":
        out.stroke.variableId = isTransparent(v) ? null : varOf(v);
        break;
      case "borderRadius":
        out.radius = varOf(v);
        out.radiusPx = ref(v)?.px ?? px(v.raw);
        break;
      case "padding":
        for (const k of ["top", "right", "bottom", "left"]) out.padding[k] = varOf(v);
        break;
      case "paddingInline":
        out.padding.left = out.padding.right = varOf(v);
        break;
      case "paddingBlock":
        out.padding.top = out.padding.bottom = varOf(v);
        break;
      case "paddingTop": case "paddingRight": case "paddingBottom": case "paddingLeft":
        out.padding[prop.slice(7).toLowerCase()] = varOf(v);
        break;
      case "gap":
        out.gap = varOf(v);
        break;
      case "opacity":
        out.opacity = Number(v.raw);
        break;
      case "outline":
        if (String(v.raw).trim() === "none") break;
        out.ring = { ...(out.ring ?? { offset: 0 }), variableId: varOf(v), width: px(v.literal) ?? 2 };
        break;
      case "outlineOffset":
        out.ring = { ...(out.ring ?? {}), offset: px(v.raw) ?? 0 };
        break;
      case "boxShadow": {
        const m = String(v.raw).match(/^0 0 0 ([\d.]+)px/);
        if (m) out.ring = { variableId: varOf(v), width: parseFloat(m[1]), offset: 0 };
        else note(where, prop, v, "only spread rings (0 0 0 Npx color) are translated");
        break;
      }
      default:
        note(where, prop, v, "no Figma translation rule");
    }
  }
  if (out.ring) out.ring.radius = (out.radiusPx ?? 0) + (out.ring.offset ?? 0) + (out.ring.width ?? 0);
  return out;
}

// Text styles: one per value of spec.textStyles.axis, from the default state.
// With no axis (a component without variants), one style named spec.textStyles.name.
// No line-height in the recipe → the browser's `normal`, which Figma's AUTO matches
// (both come from the font's metrics); spec.textStyles.lineHeight can override.
const tsAxis = spec.textStyles.axis ?? null;
const textStyles = [];
for (const value of (tsAxis && manifest.axes[tsAxis]) || [null]) {
  const e = manifest.entries.find((x) => x.state === "default" && (value === null || x.axes[tsAxis] === value));
  const s = e.styles;
  const lh = s.lineHeight ? (s.lineHeight.refs.length ? null : parseFloat(s.lineHeight.raw)) : null;
  if (s.lineHeight?.refs.length) note("textStyle", "lineHeight", s.lineHeight, "line-height token: Figma can't bind unitless line height; using the resolved value as a percentage");
  let lineHeightPercent = lh != null ? lh * 100 : s.lineHeight?.refs.length ? parseFloat(s.lineHeight.refs[0].resolved) * 100 : null;
  let lineHeightAuto = false;
  if (lineHeightPercent == null) {
    const o = spec.textStyles.lineHeight ?? "AUTO";
    if (o === "AUTO") lineHeightAuto = true; else lineHeightPercent = Number(o);
    note("textStyle", "lineHeight", { raw: null }, `no line-height in the recipe: the browser uses \`normal\`; text style uses ${o === "AUTO" ? "Figma Auto" : o + "%"}`);
  }
  textStyles.push({
    key: value,
    name: tsAxis ? spec.textStyles.name.replace(`{${tsAxis}}`, value) : spec.textStyles.name,
    fontSize: varOf(s.fontSize),
    fontWeight: varOf(s.fontWeight),
    lineHeightPercent,
    lineHeightAuto,
  });
}

// Variants: every axis combination × every spec state.
const combos = Object.entries(manifest.axes).reduce((acc, [axis, values]) => acc.flatMap((c) => values.map((v) => ({ ...c, [axis]: v }))), [{}]);
// grid.rows may name recipe axes or spec props set per state (e.g. isInvalid, Content).
// A row label shows axis values bare ("solid / md") and other props as "name=value".
// Columns are each row's variants in spec.states order.
const propValue = (name, combo, st) => {
  const p = spec.props.find((x) => x.name === name);
  if (p?.kind === "axis" || (!p && name in combo)) return combo[p?.axis ?? name];
  return st.set[name] ?? p?.default ?? "Default";
};
const rowKey = (combo, st) =>
  spec.grid.rows.map((r) => (spec.props.find((x) => x.name === r)?.kind === "axis" || r in combo ? propValue(r, combo, st) : `${r}=${propValue(r, combo, st)}`)).join(" / ");
const rows = [];
const colCount = {};
const variants = [];
for (const combo of combos) {
  spec.states.forEach((st) => {
    const rk = rowKey(combo, st);
    if (!rows.includes(rk)) rows.push(rk);
    const col = (colCount[rk] = (colCount[rk] ?? -1) + 1);
    const entry = manifest.entries.find((e) => e.state === st.manifest && Object.entries(combo).every(([k, v]) => e.axes[k] === v));
    if (!entry) throw new Error(`Manifest has no state "${st.manifest}" for ${JSON.stringify(combo)}`);
    const where = `${rk} / ${JSON.stringify(st.set)}`;
    const props = spec.props.map((p) => {
      const value = p.kind === "axis" ? combo[p.axis] : st.set[p.name] ?? p.default ?? "Default";
      return `${p.name}=${value}`;
    });
    variants.push({
      name: props.join(", "),
      row: rows.indexOf(rk),
      col,
      textStyle: textStyles.find((t) => t.key === (combo[tsAxis] ?? null)).name,
      textProp: st.text,
      textLayer: spec.textProps.find((t) => t.name === st.text).layer ?? "label",
      text: spec.textProps.find((t) => t.name === st.text).default,
      ...mapBox(entry.styles, where),
    });
  });
}

const plan = {
  generatedBy: "component-to-figma/plan.mjs",
  component: spec.component,
  figma: spec.figma,
  font: spec.font,
  layout: spec.layout ?? {},
  textStyles,
  textProps: spec.textProps,
  grid: { rows, columnLabels: spec.grid.columnLabels },
  variants,
  unmapped: unmapped.map(({ key, ...u }) => u),
};
const json = JSON.stringify(plan, null, 2) + "\n";
if (args.out) {
  writeFileSync(resolve(process.cwd(), args.out), json);
  console.log(`wrote ${args.out}: ${variants.length} variants, ${textStyles.length} text styles, ${plan.unmapped.length} unmapped`);
} else process.stdout.write(json);
