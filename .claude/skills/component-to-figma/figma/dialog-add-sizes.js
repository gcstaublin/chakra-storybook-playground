// Figma: add the remaining sizes to an existing Dialog set by duplicating one
// variant, so hand-made slots (children, footer) carry over. Run after
// build-dialog.js (small test) and after the slots exist. Same data as
// build-dialog.js plus `from` (the variant to copy, e.g. "md"):
//   node scripts/emit.mjs --template figma/dialog-add-sizes.js --data <scratch>/dialog-data.json --set from=md --out <file>
// Replaces existing copies of the target sizes; never touches `from`.
const DATA = /*__DATA__*/ null;
const S = DATA.spec;
const report = { added: [], literals: [], warnings: [] };
const V = async (token) => {
  const v = await figma.variables.getVariableByIdAsync(DATA.vars[token]);
  if (!v) throw new Error(`No Figma variable for ${token}`);
  return v;
};
const RADII = ["topLeftRadius", "topRightRadius", "bottomLeftRadius", "bottomRightRadius"];

await figma.loadAllPagesAsync();
const page = figma.root.children.find((p) => p.name === S.figma.page);
const set = page && page.findOne((n) => n.type === "COMPONENT_SET" && n.name === S.figma.componentSet);
if (!set) throw new Error(`No "${S.figma.componentSet}" set on page "${S.figma.page}". Run build-dialog.js first.`);
const source = set.children.find((c) => c.name === `size=${DATA.from}`);
if (!source) throw new Error(`No size=${DATA.from} variant to copy`);
const slotDefs = Object.entries(set.componentPropertyDefinitions).filter(([, d]) => d.type === "SLOT").map(([k]) => k.split("#")[0]);
if (!slotDefs.length) report.warnings.push("The set has no slot properties yet; copies will have plain frames.");

const order = Object.keys(S.layout.sizes);
for (const size of order) {
  if (size === DATA.from) continue;
  const old = set.children.find((c) => c.name === `size=${size}`);
  if (old) {
    if ((await old.getInstancesAsync()).length) throw new Error(`size=${size} has instances; not replacing it`);
    old.remove();
  }
  const L = S.layout.sizes[size];
  const comp = source.clone();
  set.appendChild(comp);
  comp.name = `size=${size}`;
  const body = comp.findOne((n) => n.name === "children" && n.type === "FRAME");
  if (L.maxWidth) {
    // Max width first: the copy still has the source's cap, which would clamp the resize.
    comp.setBoundVariable("maxWidth", await V(L.maxWidth));
    comp.resize(L.widthPx, comp.height);
    comp.primaryAxisSizingMode = "AUTO";
  } else {
    // full: the viewport. No max width, square corners, no shadow; the body fills the height.
    comp.setBoundVariable("maxWidth", null);
    comp.maxWidth = null;
    comp.resize(L.widthPx, L.heightPx);
    comp.primaryAxisSizingMode = "FIXED";
    for (const k of RADII) comp.setBoundVariable(k, null);
    comp.cornerRadius = L.radiusPx ?? 0;
    if (L.shadow === false) comp.effects = [];
    if (body) body.layoutSizingVertical = "FILL";
    report.literals.push(`size=${size}: ${L.widthPx} × ${L.heightPx}, radius ${comp.cornerRadius}`);
  }
  // clone() drops component-property links (text, booleans, slots); copy them from the source.
  for (const [name, type] of [["header", "FRAME"], ["title", "TEXT"], ["children", "FRAME"], ["footer", "FRAME"]]) {
    const from = source.findOne((n) => n.name === name && n.type === type), to = comp.findOne((n) => n.name === name && n.type === type);
    if (from && to && from.componentPropertyReferences) to.componentPropertyReferences = { ...from.componentPropertyReferences };
  }
  const close = comp.findOne((n) => n.name === "closeTrigger");
  close.x = comp.width - 12 - close.width; close.y = 12;
  report.added.push(`${comp.name}: ${Math.round(comp.width * 10) / 10} × ${Math.round(comp.height * 10) / 10}`);
}
// Variant order follows the spec (sm, md, lg, full).
for (const [i, size] of order.entries()) { const c = set.children.find((x) => x.name === `size=${size}`); if (c) set.insertChild(i, c); }
const section = set.parent;
if (section.type === "SECTION") {
  const helpers = section.children.filter((n) => n !== set);
  let y = set.y + set.height + 60, x = set.x;
  for (const h of helpers) { h.x = x; h.y = y; x += h.width + 60; }
  const right = Math.max(set.x + set.width, ...helpers.map((h) => h.x + h.width)), bottom = Math.max(...helpers.map((h) => h.y + h.height), set.y + set.height);
  section.resizeWithoutConstraints(right + 80, bottom + 80);
}
return { set: set.id, slots: slotDefs, variants: set.children.map((c) => c.name), ...report };
