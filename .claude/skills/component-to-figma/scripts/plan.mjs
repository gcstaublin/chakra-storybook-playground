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
const tsAxis = spec.textStyles.axis;
const textStyles = [];
for (const value of manifest.axes[tsAxis] ?? [null]) {
  const e = manifest.entries.find((x) => x.state === "default" && (value === null || x.axes[tsAxis] === value));
  const s = e.styles;
  const lh = s.lineHeight ? (s.lineHeight.refs.length ? null : parseFloat(s.lineHeight.raw)) : null;
  if (s.lineHeight?.refs.length) note("textStyle", "lineHeight", s.lineHeight, "line-height token: Figma can't bind unitless line height; using the resolved value as a percentage");
  textStyles.push({
    key: value,
    name: spec.textStyles.name.replace(`{${tsAxis}}`, value),
    fontSize: varOf(s.fontSize),
    fontWeight: varOf(s.fontWeight),
    lineHeightPercent: lh != null ? lh * 100 : s.lineHeight?.refs.length ? parseFloat(s.lineHeight.refs[0].resolved) * 100 : null,
  });
}

// Variants: every axis combination × every spec state.
const combos = Object.entries(manifest.axes).reduce((acc, [axis, values]) => acc.flatMap((c) => values.map((v) => ({ ...c, [axis]: v }))), [{}]);
const rowKey = (c) => spec.grid.rows.map((r) => c[r]).join(" / ");
const rows = [...new Set(combos.map(rowKey))];
const variants = [];
for (const combo of combos) {
  spec.states.forEach((st, col) => {
    const entry = manifest.entries.find((e) => e.state === st.manifest && Object.entries(combo).every(([k, v]) => e.axes[k] === v));
    if (!entry) throw new Error(`Manifest has no state "${st.manifest}" for ${JSON.stringify(combo)}`);
    const where = `${rowKey(combo)} / ${JSON.stringify(st.set)}`;
    const props = spec.props.map((p) => {
      const value = p.kind === "axis" ? combo[p.axis] : st.set[p.name] ?? p.default ?? "Default";
      return `${p.name}=${value}`;
    });
    variants.push({
      name: props.join(", "),
      row: rows.indexOf(rowKey(combo)),
      col,
      textStyle: textStyles.find((t) => t.key === (combo[tsAxis] ?? null)).name,
      textProp: st.text,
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
