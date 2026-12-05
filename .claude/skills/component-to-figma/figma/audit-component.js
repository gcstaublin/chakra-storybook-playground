// Figma check: is every visual value in a component set bound to a variable or style?
// Generate with:
//   node scripts/emit.mjs --template figma/audit-component.js --data - --set page="Button v2" --set componentSet=Button
// Reports, per variant: unbound padding/gap/radius, fills/strokes without a variable
// (fully transparent paints are allowed), text without a text style, and text not
// wired to a component text property. An empty `problems` list means fully bound.
const DATA = /*__DATA__*/ null;

await figma.loadAllPagesAsync();
const page = figma.root.children.find((p) => p.name === DATA.page);
const set = page && page.findOne((n) => n.type === "COMPONENT_SET" && n.name === DATA.componentSet);
if (!set) throw new Error(`No component set "${DATA.componentSet}" on page "${DATA.page}"`);
const problems = [];
for (const comp of set.children) {
  const bv = comp.boundVariables || {};
  for (const k of ["paddingLeft", "paddingRight", "paddingTop", "paddingBottom", "itemSpacing"]) if (comp[k] && !bv[k]) problems.push(`${comp.name}: ${k} unbound (${comp[k]})`);
  for (const k of ["topLeftRadius", "topRightRadius", "bottomLeftRadius", "bottomRightRadius"]) if (comp[k] && !bv[k]) problems.push(`${comp.name}: ${k} unbound (${comp[k]})`);
  for (const n of [comp, ...comp.findAll(() => true)]) {
    for (const [kind, paints] of [["fill", n.fills], ["stroke", n.strokes]])
      for (const p of paints || []) if (p.visible !== false && p.opacity !== 0 && !(p.boundVariables && p.boundVariables.color)) problems.push(`${comp.name}: ${n.name} ${kind} unbound`);
    if (n.type === "TEXT") {
      if (!n.textStyleId) problems.push(`${comp.name}: ${n.name} has no text style`);
      if (!(n.componentPropertyReferences && n.componentPropertyReferences.characters)) problems.push(`${comp.name}: ${n.name} not wired to a text property`);
    }
  }
}
// Literals the audit accepts by design (they have no token yet) are listed so they stay visible.
const literals = [];
for (const comp of set.children) {
  if (comp.strokes.length && !(comp.boundVariables || {}).strokeWeight) literals.push(`strokeWeight ${comp.strokeWeight}`);
  if (comp.opacity !== 1) literals.push(`opacity ${Math.round(comp.opacity * 100) / 100}`);
  const ring = comp.findOne((n) => n.name === "focus-ring");
  if (ring) literals.push(`focus-ring width ${ring.strokeWeight}, radius ${ring.cornerRadius}`);
}
return { variants: set.children.length, problems, problemCount: problems.length, acceptedLiterals: [...new Set(literals)] };
