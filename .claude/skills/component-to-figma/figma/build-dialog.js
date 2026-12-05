// Figma build: Dialog from docs/figma/dialog.spec.json.
// Dialog-specific until plan.mjs/build-component.js handle containers (see the
// Dialog gap report). Data = { spec, vars, only? }: vars maps token name → Figma
// variable ID (from src/tokens/*.json); only = list of sizes to build (small test).
//   node scripts/emit.mjs --template figma/build-dialog.js --data <scratch>/dialog-data.json --out <scratch>/build-dialog.js
// then pass the file's contents to figma_execute (timeout ~120000).
//
// Creates or updates on spec.figma.page, inside spec.figma.section:
//   text styles Dialog/Title and Dialog/Body,
//   _Dialog/Close (State = Default | Hover | Focus), _Dialog/Body (description text),
//   the Dialog set (size; Show header, title, Show footer). The body and footer are
//   plain frames named "children" and "footer": convert them to Figma slots by hand.
const DATA = /*__DATA__*/ null;
const S = DATA.spec;

await figma.loadAllPagesAsync();
const report = { warnings: [], literals: [] };
const V = async (token) => {
  const id = DATA.vars[token];
  if (!id) throw new Error(`Token ${token} has no Figma variable ID in src/tokens/*.json`);
  const v = await figma.variables.getVariableByIdAsync(id);
  if (!v) throw new Error(`Variable ${id} (${token}) not found in this file`);
  return v;
};
const paint = async (token) => figma.variables.setBoundVariableForPaint({ type: "SOLID", color: { r: 0, g: 0, b: 0 } }, "color", await V(token));
const bind = async (node, field, token) => node.setBoundVariable(field, await V(token));
const bindRadius = async (node, token) => { for (const k of ["topLeftRadius", "topRightRadius", "bottomLeftRadius", "bottomRightRadius"]) await bind(node, k, token); };
const bindPadding = async (node, token) => { for (const k of ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft"]) await bind(node, k, token); };
const autoFrame = (name, dir) => { const f = figma.createFrame(); f.name = name; f.fills = []; f.clipsContent = false; f.layoutMode = dir; f.primaryAxisSizingMode = "AUTO"; f.counterAxisSizingMode = "AUTO"; return f; };

const regular = { family: S.font.family, style: S.font.style };
const bold = { family: S.font.family, style: S.font.titleStyle };
for (const f of [regular, bold, { family: "Inter", style: "Medium" }]) await figma.loadFontAsync(f);

// Page and section
let page = figma.root.children.find((p) => p.name === S.figma.page);
if (!page) { page = figma.createPage(); page.name = S.figma.page; }
let section = page.findOne((n) => n.type === "SECTION" && n.name === S.figma.section);
if (!section) { section = figma.createSection(); section.name = S.figma.section; page.appendChild(section); }

// Text styles
const styles = await figma.getLocalTextStylesAsync();
const styleIds = {};
for (const ts of S.textStyles) {
  let st = styles.find((s) => s.name === ts.name);
  if (!st) { st = figma.createTextStyle(); st.name = ts.name; }
  st.fontName = ts.name.endsWith("Title") ? bold : regular;
  st.lineHeight = { unit: "AUTO" };
  st.letterSpacing = { unit: "PERCENT", value: 0 };
  st.setBoundVariable("fontSize", await V(ts.fontSize));
  try { st.setBoundVariable("fontWeight", await V(ts.fontWeight)); }
  catch (e) { report.warnings.push(`${ts.name}: font weight not bound (${String(e).slice(0, 80)})`); }
  st.description = `Dialog text. Built from code by component-to-figma. Font: ${S.font.why}`;
  styleIds[ts.name] = st.id;
  report.warnings.push(`${ts.name} renders as ${st.fontName.family} ${st.fontName.style}`);
}

// Replace only what this script owns; refuse if the Dialog set has instances.
const owned = (name) => section.findOne((n) => (n.type === "COMPONENT_SET" || n.type === "COMPONENT") && n.name === name);
const old = { dialog: owned(S.figma.componentSet), close: owned("_Dialog/Close"), body: owned("_Dialog/Body") };
if (old.dialog) for (const c of old.dialog.children) if ((await c.getInstancesAsync()).length) throw new Error(`"${S.figma.componentSet}" has instances in use; rename the old set first.`);
for (const n of section.findAll((n) => n.name === `${S.figma.componentSet} / labels`)) n.remove();
if (old.dialog) old.dialog.remove();
if (old.close) old.close.remove();
if (old.body) old.body.remove();

// Shadow: an effect style named shadow/lg if the file has one, else literal effects.
const shadowStyle = (await figma.getLocalEffectStylesAsync()).find((s) => /shadow[\/-]?lg$/i.test(s.name));
const shadowEffects = [
  { type: "DROP_SHADOW", color: { r: 0, g: 0, b: 0, a: 0.1 }, offset: { x: 0, y: 10 }, radius: 15, spread: -3, visible: true, blendMode: "NORMAL" },
  { type: "DROP_SHADOW", color: { r: 0, g: 0, b: 0, a: 0.1 }, offset: { x: 0, y: 4 }, radius: 6, spread: -4, visible: true, blendMode: "NORMAL" },
];

// ── _Dialog/Close ──
const CL = S.components["_Dialog/Close"];
const closeComps = [];
for (const state of CL.props[0].values) {
  const comp = figma.createComponent();
  comp.name = `State=${state}`;
  comp.layoutMode = "HORIZONTAL";
  comp.primaryAxisAlignItems = "CENTER"; comp.counterAxisAlignItems = "CENTER";
  comp.primaryAxisSizingMode = "FIXED"; comp.counterAxisSizingMode = "FIXED";
  comp.resize(32, 32);
  await bind(comp, "width", CL.box.size); await bind(comp, "height", CL.box.size);
  await bindRadius(comp, CL.box.radius);
  comp.clipsContent = false;
  comp.fills = CL.box.fill[state] ? [await paint(CL.box.fill[state])] : [];
  const icon = figma.createNodeFromSvg('<svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M4 4l8 8M12 4l-8 8" stroke="black" stroke-width="1.75" stroke-linecap="round"/></svg>');
  icon.name = "icon";
  const iconPaint = await paint(CL.icon.color[state]);
  for (const v of icon.findAll((n) => n.type === "VECTOR")) { v.name = "x"; v.strokes = [iconPaint]; }
  comp.appendChild(icon);
  if (CL.ring.state === state) {
    const ring = figma.createFrame();
    ring.name = "focus-ring"; ring.fills = [];
    comp.appendChild(ring);
    ring.layoutPositioning = "ABSOLUTE";
    ring.strokes = [await paint(CL.ring.color)];
    ring.strokeWeight = CL.ring.width; ring.strokeAlign = "INSIDE";
    ring.cornerRadius = CL.ring.radiusPx;
    const grow = CL.ring.offset + CL.ring.width;
    ring.resize(32 + 2 * grow, 32 + 2 * grow); ring.x = -grow; ring.y = -grow;
    ring.constraints = { horizontal: "STRETCH", vertical: "STRETCH" };
    report.literals.push(`_Dialog/Close focus ring: width ${CL.ring.width}, radius ${CL.ring.radiusPx}`);
  }
  section.appendChild(comp);
  closeComps.push(comp);
}
const closeSet = figma.combineAsVariants(closeComps, section);
closeSet.name = "_Dialog/Close";
closeSet.description = CL.why;
closeSet.layoutMode = "HORIZONTAL"; closeSet.itemSpacing = 24;
closeSet.paddingLeft = closeSet.paddingRight = closeSet.paddingTop = closeSet.paddingBottom = 24;
closeSet.primaryAxisSizingMode = "AUTO"; closeSet.counterAxisSizingMode = "AUTO";
closeSet.fills = [{ type: "SOLID", color: { r: 1, g: 1, b: 1 } }];

// ── _Dialog/Body: default body content ──
const BD = S.components["_Dialog/Body"];
const bodyComp = figma.createComponent();
bodyComp.name = "_Dialog/Body";
bodyComp.description = BD.why;
bodyComp.layoutMode = "VERTICAL";
// resize() fixes both axes, so set the sizing modes after it.
bodyComp.resize(496, 10);
bodyComp.primaryAxisSizingMode = "AUTO"; bodyComp.counterAxisSizingMode = "FIXED";
bodyComp.fills = [];
const desc = figma.createText();
desc.name = BD.textProps[0].layer;
await desc.setTextStyleIdAsync(styleIds[BD.text.textStyle]);
desc.characters = BD.textProps[0].default;
desc.fills = [await paint(BD.text.fill)];
bodyComp.appendChild(desc);
desc.layoutSizingHorizontal = "FILL"; desc.textAutoResize = "HEIGHT";
const descKey = bodyComp.addComponentProperty(BD.textProps[0].name, "TEXT", BD.textProps[0].default);
desc.componentPropertyReferences = { characters: descKey };
section.appendChild(bodyComp);

// Footer buttons: the rebuilt Button set (code-cased props).
const buttonSet = figma.root.findOne((n) => n.type === "COMPONENT_SET" && n.name === "Button" && "variant" in n.componentPropertyDefinitions);
if (!buttonSet) throw new Error("No rebuilt Button set (with a `variant` prop) in the file.");
const pickButton = (variant) => buttonSet.children.find((c) => { const p = c.variantProperties || {}; return p.variant === variant && p.size === "md" && p.State === "Default" && p.disabled !== "true" && p.isLoading !== "true"; });
const labelKey = Object.keys(buttonSet.componentPropertyDefinitions).find((k) => k.split("#")[0] === "Label");

// ── Dialog variants ──
const SL = S.slots;
const sizes = Object.keys(S.layout.sizes).filter((s) => !DATA.only || DATA.only.includes(s));
const comps = [];
for (const size of sizes) {
  const L = S.layout.sizes[size];
  const comp = figma.createComponent();
  comp.name = `size=${size}`;
  comp.layoutMode = "VERTICAL";
  comp.clipsContent = true;
  comp.resize(L.widthPx, L.heightPx ?? 100);
  comp.primaryAxisSizingMode = L.heightPx ? "FIXED" : "AUTO";
  comp.counterAxisSizingMode = "FIXED";
  if (L.maxWidth) { comp.maxWidth = L.widthPx; await bind(comp, "maxWidth", L.maxWidth); }
  await bindPadding(comp, SL.content.padding);
  comp.fills = [await paint(SL.content.fill)];
  if (L.radiusPx != null) { comp.cornerRadius = L.radiusPx; report.literals.push(`size=${size}: radius ${L.radiusPx}`); }
  else await bindRadius(comp, SL.content.radius);
  if (L.shadow !== false) {
    if (shadowStyle) await comp.setEffectStyleIdAsync(shadowStyle.id);
    else { comp.effects = shadowEffects; report.literals.push(`size=${size}: shadow-lg as literal drop shadows`); }
  }
  if (L.heightPx) report.literals.push(`size=${size}: ${L.widthPx} × ${L.heightPx} (viewport)`);

  const header = autoFrame("header", "HORIZONTAL");
  comp.appendChild(header);
  header.layoutSizingHorizontal = "FILL";
  await bind(header, "paddingRight", SL.header.paddingRight);
  await bind(header, "paddingBottom", SL.header.paddingBottom);
  const title = figma.createText();
  title.name = "title";
  await title.setTextStyleIdAsync(styleIds[SL.title.textStyle]);
  title.characters = S.props.find((p) => p.name === "title").default;
  title.fills = [await paint(SL.title.fill)];
  header.appendChild(title);
  title.layoutSizingHorizontal = "FILL"; title.textAutoResize = "HEIGHT";

  const body = autoFrame(S.props.find((p) => p.layer === "body").name, "VERTICAL");
  comp.appendChild(body);
  body.layoutSizingHorizontal = "FILL";
  if (L.heightPx) body.layoutSizingVertical = "FILL";
  const bodyInst = bodyComp.createInstance();
  body.appendChild(bodyInst);
  bodyInst.layoutSizingHorizontal = "FILL";

  const footer = autoFrame(S.props.find((p) => p.layer === "footer").name, "HORIZONTAL");
  comp.appendChild(footer);
  footer.layoutSizingHorizontal = "FILL";
  footer.primaryAxisAlignItems = "MAX"; footer.counterAxisAlignItems = "CENTER";
  await bind(footer, "itemSpacing", SL.footer.gap);
  await bind(footer, "paddingTop", SL.footer.paddingTop);
  for (const [variant, label] of [["ghost", "Cancel"], ["primary", "Confirm"]]) {
    const main = pickButton(variant);
    if (!main) { report.warnings.push(`No Button variant=${variant} size=md Default`); continue; }
    const inst = main.createInstance();
    inst.name = label;
    footer.appendChild(inst);
    if (labelKey) inst.setProperties({ [labelKey]: label });
  }

  const close = closeSet.defaultVariant.createInstance();
  close.name = "closeTrigger";
  comp.appendChild(close);
  close.layoutPositioning = "ABSOLUTE";
  close.x = comp.width - 12 - 32; close.y = 12;
  close.constraints = { horizontal: "MAX", vertical: "MIN" };
  section.appendChild(comp);
  comps.push(comp);
}
report.literals.push("closeTrigger position: top 12, right 12 (space-3; Figma can't bind x/y)");

const set = figma.combineAsVariants(comps, section);
set.name = S.figma.componentSet;
set.description = S.figma.description;
const prop = (n) => S.props.find((p) => p.name === n);
const keys = {
  header: set.addComponentProperty("Show header", "BOOLEAN", prop("Show header").default),
  title: set.addComponentProperty("title", "TEXT", prop("title").default),
  footer: set.addComponentProperty("Show footer", "BOOLEAN", prop("Show footer").default),
};
for (const comp of set.children) {
  comp.findOne((n) => n.name === "header").componentPropertyReferences = { visible: keys.header };
  comp.findOne((n) => n.name === "title" && n.type === "TEXT").componentPropertyReferences = { characters: keys.title };
  comp.findOne((n) => n.name === "footer" && n.type === "FRAME").componentPropertyReferences = { visible: keys.footer };
}
set.layoutMode = "VERTICAL"; set.itemSpacing = 40;
set.paddingLeft = set.paddingRight = set.paddingTop = set.paddingBottom = 40;
set.primaryAxisSizingMode = "AUTO"; set.counterAxisSizingMode = "AUTO";
set.counterAxisAlignItems = "MIN";
set.fills = [{ type: "SOLID", color: { r: 0.96, g: 0.96, b: 0.97 } }];

// Layout inside the section: set, then the helper components below it.
const M = 80;
set.x = M; set.y = M;
closeSet.x = M; closeSet.y = set.y + set.height + 60;
bodyComp.x = closeSet.x + closeSet.width + 60; bodyComp.y = closeSet.y;
section.resizeWithoutConstraints(Math.max(set.width, bodyComp.x + bodyComp.width) + 2 * M, bodyComp.y + Math.max(closeSet.height, bodyComp.height) + M);

await figma.setCurrentPageAsync(page);
figma.viewport.scrollAndZoomIntoView([section]);
const sizesOut = Object.fromEntries(set.children.map((c) => [c.name, `${Math.round(c.width * 10) / 10} × ${Math.round(c.height * 10) / 10}`]));
return { page: page.name, section: section.id, componentSet: set.id, closeSet: closeSet.id, bodyComponent: bodyComp.id, variants: sizesOut, props: Object.keys(set.componentPropertyDefinitions), slotFrames: set.children.map((c) => ({ variant: c.name, children: c.findOne((n) => n.name === "children").id, footer: c.findOne((n) => n.name === "footer" && n.type === "FRAME").id })), shadowStyle: shadowStyle ? shadowStyle.name : null, ...report };
