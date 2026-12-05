// Figma build: the reusable documentation components every report is made from.
// Run once per file (or again after changing this template). Generate with:
//   node scripts/emit.mjs --template figma/build-doc-components.js --data - --out <file>
// Creates the "Documentation Components" page, Doc/* text styles (Inter), and:
//   Doc/Tag (Type: Code, Figma, Both, Browser, High, Med, Low), Doc/Header,
//   Doc/Section heading, Doc/Gap row (Row: Header, Body), Doc/Option card, Doc/Callout (Type: Note, Decision).
// Styling uses the file's variables by NAME (see THEME), so it works in any file with the same token names.
// Refuses to rebuild if report instances already use the components; edit those in place instead.
const DATA = /*__DATA__*/ null;
const THEME = Object.assign({
  surface: "color/surface/default", surfaceSubtle: "color/surface/subtle", surfaceMuted: "color/surface/muted",
  border: "color/border/default", text: "color/text/primary", textMuted: "color/text/secondary", onAction: "color/text/on-action",
  action: "color/action/primary", actionSubtle: "color/action/primary-subtle", danger: "color/danger", dangerSubtle: "color/danger-subtle",
  dangerText: "color/text/danger", success: "color/success-hover", successSubtle: "color/success-subtle", inverse: "color/neutral/800",
  s1: "space/1", s2: "space/2", s3: "space/3", s4: "space/4", s5: "space/5", s8: "space/8",
  rSm: "border-radius/sm", rLg: "border-radius/lg",
  fsXs: "font-size/xs", fsSm: "font-size/sm", fsMd: "font-size/md", fsXl: "font-size/xl", fs2xl: "font-size/2xl",
  fwRegular: "font-weight/normal", fwSemibold: "font-weight/semibold", fwBold: "font-weight/bold",
}, (DATA && DATA.theme) || {});

await figma.loadAllPagesAsync();
for (const s of ["Regular", "Semi Bold", "Bold"]) await figma.loadFontAsync({ family: "Inter", style: s });
const allVars = await figma.variables.getLocalVariablesAsync();
const V = (name) => { const v = allVars.find((x) => x.name === name); if (!v) throw new Error(`Variable "${name}" not found; pass a theme override`); return v; };
const paint = (name) => figma.variables.setBoundVariableForPaint({ type: "SOLID", color: { r: 0, g: 0, b: 0 } }, "color", V(THEME[name]));
const bind = (node, field, name) => node.setBoundVariable(field, V(THEME[name]));
const radius = (n, name) => { for (const k of ["topLeftRadius", "topRightRadius", "bottomLeftRadius", "bottomRightRadius"]) bind(n, k, name); };

// Text styles
const TEXT = [
  ["Doc/Title", "Bold", "fs2xl", 125, "fwBold"], ["Doc/Heading", "Semi Bold", "fsXl", 125, "fwSemibold"],
  ["Doc/Subheading", "Semi Bold", "fsMd", 137.5, "fwSemibold"], ["Doc/Body", "Regular", "fsSm", 150, "fwRegular"],
  ["Doc/Body strong", "Semi Bold", "fsSm", 150, "fwSemibold"], ["Doc/Label", "Semi Bold", "fsXs", 125, "fwSemibold"],
  ["Doc/Small", "Regular", "fsXs", 150, "fwRegular"],
];
const existingStyles = await figma.getLocalTextStylesAsync();
const TS = {};
for (const [name, style, fs, lh, fw] of TEXT) {
  let st = existingStyles.find((x) => x.name === name);
  if (!st) { st = figma.createTextStyle(); st.name = name; }
  st.fontName = { family: "Inter", style };
  st.lineHeight = { unit: "PERCENT", value: lh };
  st.setBoundVariable("fontSize", V(THEME[fs]));
  try { st.setBoundVariable("fontWeight", V(THEME[fw])); } catch (e) { /* family without that weight */ }
  st.description = "Documentation text style (reports, notes). Not part of the product type scale.";
  TS[name] = st.id;
}

const PAGE_NAME = (DATA && DATA.page) || "Documentation Components";
let page = figma.root.children.find((p) => p.name === PAGE_NAME);
if (page) {
  for (const n of page.findAll((x) => x.type === "COMPONENT"))
    if ((await n.getInstancesAsync()).length) throw new Error(`"${n.parent.name}" is used by existing reports. Edit the components in place instead of rebuilding.`);
  page.children.forEach((n) => n.remove());
} else { page = figma.createPage(); page.name = PAGE_NAME; }
const sec = figma.createSection(); sec.name = "Doc components"; page.appendChild(sec);

async function txt(name, style, color, chars, width) {
  const t = figma.createText(); t.name = name;
  await t.setTextStyleIdAsync(TS[style]);
  t.characters = chars; t.fills = [paint(color)];
  if (width) { t.resize(width, t.height); t.textAutoResize = "HEIGHT"; }
  return t;
}
function auto(node, dir, gap, pads) {
  node.layoutMode = dir; node.primaryAxisSizingMode = "AUTO"; node.counterAxisSizingMode = "AUTO"; node.fills = [];
  if (gap) bind(node, "itemSpacing", gap);
  const [t, r, b, l] = pads || [];
  for (const [field, name] of [["paddingTop", t], ["paddingRight", r], ["paddingBottom", b], ["paddingLeft", l]]) if (name) bind(node, field, name);
  return node;
}
// After a fixed-width resize, let the other axis hug its content again.
const hugHeight = (n) => { if (n.layoutMode === "VERTICAL") n.primaryAxisSizingMode = "AUTO"; else n.counterAxisSizingMode = "AUTO"; };
const bottomRule = (n) => { n.strokes = [paint("border")]; n.strokeTopWeight = 0; n.strokeLeftWeight = 0; n.strokeRightWeight = 0; n.strokeBottomWeight = 1; };
const textProp = (comp, node, name) => { const key = comp.addComponentProperty(name, "TEXT", node.characters); node.componentPropertyReferences = { characters: key }; };
let y = 80; const place = (n) => { sec.appendChild(n); n.x = 80; n.y = y; y += n.height + 80; };
const W = 1104;

// Doc/Tag
const TAGS = { Code: ["actionSubtle", "action"], Figma: ["successSubtle", "success"], Both: ["border", "text"], Browser: ["inverse", "onAction"], High: ["dangerSubtle", "dangerText"], Med: ["surfaceMuted", "text"], Low: ["surfaceSubtle", "textMuted"] };
const tagComps = [];
for (const [k, [bg, fg]] of Object.entries(TAGS)) {
  const c = figma.createComponent(); c.name = `Type=${k}`;
  auto(c, "HORIZONTAL", null, ["s1", "s2", "s1", "s2"]);
  c.fills = [paint(bg)]; radius(c, "rSm");
  c.appendChild(await txt("text", "Doc/Label", fg, k));
  sec.appendChild(c); tagComps.push(c);
}
const tagSet = figma.combineAsVariants(tagComps, sec); tagSet.name = "Doc/Tag";
tagSet.layoutMode = "HORIZONTAL"; tagSet.itemSpacing = 12; tagSet.paddingTop = tagSet.paddingBottom = tagSet.paddingLeft = tagSet.paddingRight = 16;
tagSet.primaryAxisSizingMode = "AUTO"; tagSet.counterAxisSizingMode = "AUTO";
tagSet.description = "Kind (where the fix lives) and Severity labels for gap reports.";
place(tagSet);

// Doc/Header
const hdr = figma.createComponent(); hdr.name = "Doc/Header";
auto(hdr, "VERTICAL", "s4"); hdr.counterAxisSizingMode = "FIXED"; hdr.resize(W, 100); hugHeight(hdr);
const title = await txt("Title", "Doc/Title", "text", "Component: Figma parity and gap report", W); hdr.appendChild(title);
const meta = auto(figma.createFrame(), "HORIZONTAL", "s8"); meta.name = "meta"; hdr.appendChild(meta);
const metaTexts = {};
for (const [lbl, val] of [["Source", "src/components/…/recipe.ts"], ["Figma", "Page → Component set"], ["Date", "YYYY-MM-DD"], ["Status", "Built"]]) {
  const g = auto(figma.createFrame(), "VERTICAL", "s1"); g.name = lbl;
  g.appendChild(await txt("label", "Doc/Label", "textMuted", lbl.toUpperCase()));
  const v = await txt(lbl, "Doc/Body", "text", val); g.appendChild(v); metaTexts[lbl] = v;
  meta.appendChild(g);
}
const summary = await txt("Summary", "Doc/Body", "textMuted", "Summary of the report.", W); hdr.appendChild(summary);
for (const [k, n] of [["Title", title], ["Summary", summary], ...Object.entries(metaTexts)]) textProp(hdr, n, k);
hdr.description = "Top of every component report.";
place(hdr);

// Doc/Section heading
const sh = figma.createComponent(); sh.name = "Doc/Section heading";
auto(sh, "VERTICAL", "s1", [null, null, "s3", null]); sh.counterAxisSizingMode = "FIXED"; sh.resize(W, 40); hugHeight(sh); bottomRule(sh);
const shT = await txt("Title", "Doc/Heading", "text", "Section title", W); sh.appendChild(shT);
const shD = await txt("Description", "Doc/Body", "textMuted", "One-line description of the section.", W); sh.appendChild(shD);
textProp(sh, shT, "Title"); textProp(sh, shD, "Description");
place(sh);

// Doc/Gap row
const COLS = [["ID", 40], ["Item", 168], ["Current", 0], ["Opportunity", 0]];
const rowComps = [];
for (const kind of ["Header", "Body"]) {
  const r = figma.createComponent(); r.name = `Row=${kind}`;
  auto(r, "HORIZONTAL", "s4", ["s3", "s4", "s3", "s4"]); r.primaryAxisSizingMode = "FIXED"; r.resize(W, 40); hugHeight(r);
  r.counterAxisAlignItems = "MIN"; r.fills = [paint(kind === "Header" ? "surfaceSubtle" : "surface")]; bottomRule(r);
  for (const [col, w] of COLS) {
    const style = kind === "Header" ? "Doc/Label" : col === "ID" || col === "Item" ? "Doc/Body strong" : "Doc/Body";
    const color = kind === "Header" || col === "Current" ? "textMuted" : "text";
    const chars = kind === "Header" ? col.toUpperCase() : { ID: "T1", Item: "Gap item", Current: "What code and Figma do today.", Opportunity: "What to change, and where." }[col];
    const t = await txt(col, style, color, chars, w || 200); r.appendChild(t); if (!w) t.layoutGrow = 1;
  }
  const tags = auto(figma.createFrame(), "HORIZONTAL", "s2"); tags.name = "Tags"; tags.primaryAxisSizingMode = "FIXED"; tags.resize(150, 20); hugHeight(tags);
  if (kind === "Header") tags.appendChild(await txt("label", "Doc/Label", "textMuted", "KIND · SEVERITY"));
  else {
    const k = tagSet.children[0].createInstance(); k.name = "Kind"; tags.appendChild(k);
    const s = tagSet.children[0].createInstance(); s.name = "Severity"; tags.appendChild(s); s.setProperties({ Type: "Med" });
  }
  r.appendChild(tags); sec.appendChild(r); rowComps.push(r);
}
const rowSet = figma.combineAsVariants(rowComps, sec); rowSet.name = "Doc/Gap row";
rowSet.layoutMode = "VERTICAL"; rowSet.itemSpacing = 0; rowSet.primaryAxisSizingMode = "AUTO"; rowSet.counterAxisSizingMode = "AUTO";
const body = rowSet.children.find((c) => c.name === "Row=Body");
for (const k of ["ID", "Item", "Current", "Opportunity"]) textProp(rowSet, body.findOne((x) => x.name === k && x.type === "TEXT"), k);
rowSet.description = "One gap per row. Set the nested Kind and Severity tags per row.";
place(rowSet);

// Doc/Option card
const oc = figma.createComponent(); oc.name = "Doc/Option card";
auto(oc, "VERTICAL", "s2", ["s5", "s5", "s5", "s5"]); oc.counterAxisSizingMode = "FIXED"; oc.resize(352, 100); hugHeight(oc);
oc.fills = [paint("surface")]; oc.strokes = [paint("border")]; oc.strokeWeight = 1; radius(oc, "rLg");
const rec = auto(figma.createFrame(), "HORIZONTAL", null, ["s1", "s2", "s1", "s2"]); rec.name = "Recommended";
rec.fills = [paint("successSubtle")]; radius(rec, "rSm"); rec.appendChild(await txt("text", "Doc/Label", "success", "Recommended"));
oc.appendChild(rec);
const ocT = await txt("Title", "Doc/Subheading", "text", "Option title", 312); oc.appendChild(ocT); ocT.layoutAlign = "STRETCH";
const ocB = await txt("Body", "Doc/Body", "textMuted", "What this option does and what it costs.", 312); oc.appendChild(ocB); ocB.layoutAlign = "STRETCH";
textProp(oc, ocT, "Title"); textProp(oc, ocB, "Body");
rec.componentPropertyReferences = { visible: oc.addComponentProperty("Recommended", "BOOLEAN", true) };
place(oc);

// Doc/Callout
const coComps = [];
for (const [type, accent, bg] of [["Note", "action", "surfaceSubtle"], ["Decision", "danger", "dangerSubtle"]]) {
  const c = figma.createComponent(); c.name = `Type=${type}`;
  auto(c, "HORIZONTAL", "s4"); c.primaryAxisSizingMode = "FIXED"; c.resize(W, 60); hugHeight(c); c.counterAxisAlignItems = "MIN";
  c.fills = [paint(bg)]; radius(c, "rLg"); c.clipsContent = true;
  const bar = figma.createRectangle(); bar.name = "accent"; bar.resize(4, 40); bar.fills = [paint(accent)]; c.appendChild(bar); bar.layoutAlign = "STRETCH";
  const content = auto(figma.createFrame(), "VERTICAL", "s1", ["s4", "s5", "s4", null]); content.name = "content"; c.appendChild(content); content.layoutGrow = 1;
  const t = await txt("Title", "Doc/Subheading", "text", type === "Note" ? "Note title" : "Decision needed", 900); content.appendChild(t); t.layoutAlign = "STRETCH";
  const b = await txt("Body", "Doc/Body", "textMuted", "Context and the question to answer.", 900); content.appendChild(b); b.layoutAlign = "STRETCH";
  sec.appendChild(c); coComps.push(c);
}
const coSet = figma.combineAsVariants(coComps, sec); coSet.name = "Doc/Callout";
coSet.layoutMode = "VERTICAL"; coSet.itemSpacing = 16; coSet.paddingTop = coSet.paddingBottom = coSet.paddingLeft = coSet.paddingRight = 16;
coSet.primaryAxisSizingMode = "AUTO"; coSet.counterAxisSizingMode = "AUTO";
for (const k of ["Title", "Body"]) {
  const key = coSet.addComponentProperty(k, "TEXT", k === "Title" ? "Callout title" : "Context and the question to answer.");
  for (const c of coSet.children) c.findOne((n) => n.name === k && n.type === "TEXT").componentPropertyReferences = { characters: key };
}
place(coSet);

sec.resizeWithoutConstraints(W + 200, y);
return { page: page.name, section: sec.id, components: sec.children.map((n) => n.name) };
