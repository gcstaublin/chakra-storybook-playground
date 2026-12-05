// Figma check: do two component sets match variant for variant?
// Used to prove a rebuild reproduces an existing set (e.g. build into a scratch page, compare, delete).
// Generate with:
//   node scripts/emit.mjs --template figma/compare-sets.js --data - \
//     --set a.page="Button v2" --set a.componentSet=Button --set b.page="Skill test" --set b.componentSet=Button
// Compares names, size, opacity, bound variables, paints, stroke weight, text style,
// characters and focus ring. An empty `diffs` list means identical.
const DATA = /*__DATA__*/ null;

await figma.loadAllPagesAsync();
const find = ({ page, componentSet }) => {
  const p = figma.root.children.find((x) => x.name === page);
  const s = p && p.findOne((n) => n.type === "COMPONENT_SET" && n.name === componentSet);
  if (!s) throw new Error(`No component set "${componentSet}" on page "${page}"`);
  return s;
};
const paintSig = (ps) => (ps || []).map((p) => (p.boundVariables && p.boundVariables.color ? p.boundVariables.color.id : `${p.type}:${p.opacity}`)).join(",");
const sig = (c) => {
  const t = c.findOne((n) => n.type === "TEXT");
  const ring = c.findOne((n) => n.name === "focus-ring");
  const bv = Object.fromEntries(Object.entries(c.boundVariables || {}).map(([k, v]) => [k, v.id]));
  return {
    size: `${Math.round(c.width)}x${Math.round(c.height)}`,
    opacity: c.opacity,
    bound: JSON.stringify(bv, Object.keys(bv).sort()),
    fills: paintSig(c.fills),
    strokes: paintSig(c.strokes),
    strokeWeight: c.strokeWeight,
    textStyle: t && t.textStyleId,
    text: t && t.characters,
    textFill: t && paintSig(t.fills),
    ring: ring ? `${paintSig(ring.strokes)} w${ring.strokeWeight} r${ring.cornerRadius}` : null,
  };
};
const A = find(DATA.a), B = find(DATA.b);
const diffs = [];
const bByName = new Map(B.children.map((c) => [c.name, c]));
for (const a of A.children) {
  const b = bByName.get(a.name);
  if (!b) { diffs.push(`missing in B: ${a.name}`); continue; }
  const sa = sig(a), sb = sig(b);
  for (const k of Object.keys(sa)) if (sa[k] !== sb[k]) diffs.push(`${a.name}: ${k} ${sa[k]} ≠ ${sb[k]}`);
  bByName.delete(a.name);
}
for (const name of bByName.keys()) diffs.push(`missing in A: ${name}`);
const props = (s) => JSON.stringify(Object.entries(s.componentPropertyDefinitions).map(([k, d]) => [k.split("#")[0], d.type, d.defaultValue, (d.variantOptions || []).join("|")]));
if (props(A) !== props(B)) diffs.push(`component properties differ: ${props(A)} ≠ ${props(B)}`);
return { a: A.children.length, b: B.children.length, diffs: diffs.slice(0, 50), diffCount: diffs.length };
