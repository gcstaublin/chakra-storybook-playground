// Figma build: component set from a plan (scripts/plan.mjs).
// Do not paste by hand; generate the runnable code with:
//   node scripts/emit.mjs --template figma/build-component.js --data <plan.json> --out <file>
// then pass the file's contents to figma_execute (timeout ~120000).
//
// Creates or updates: the page, the section, one text style per plan.textStyles,
// and the component set (replaced if it exists and has no instances).
const PLAN = /*__DATA__*/ null;

await figma.loadAllPagesAsync();
const report = { warnings: [] };
const V = async (id) => {
  const v = await figma.variables.getVariableByIdAsync(id);
  if (!v) throw new Error(`Variable ${id} not found in this file. Check the token JSON's $extensions.figma IDs.`);
  return v;
};
const paint = async (id) => figma.variables.setBoundVariableForPaint({ type: "SOLID", color: { r: 0, g: 0, b: 0 } }, "color", await V(id));
const clear = { type: "SOLID", color: { r: 0, g: 0, b: 0 }, opacity: 0 };
const WEIGHT_NAMES = { 100: "Thin", 200: "Extra Light", 300: "Light", 400: "Regular", 500: "Medium", 600: "Semi Bold", 700: "Bold", 800: "Extra Bold", 900: "Black" };
async function resolveNumber(id) {
  let v = await V(id);
  for (let i = 0; i < 10; i++) {
    const val = Object.values(v.valuesByMode)[0];
    if (val && val.type === "VARIABLE_ALIAS") v = await V(val.id); else return val;
  }
}
const fontName = { family: PLAN.font.family, style: PLAN.font.style };
const LAYOUT = PLAN.layout ?? {};
await figma.loadFontAsync(fontName);

// Page and section
let page = figma.root.children.find((p) => p.name === PLAN.figma.page);
if (!page) { page = figma.createPage(); page.name = PLAN.figma.page; }
let section = page.findOne((n) => n.type === "SECTION" && n.name === PLAN.figma.section);

// Text styles
const styles = await figma.getLocalTextStylesAsync();
const styleIds = {};
for (const ts of PLAN.textStyles) {
  let st = styles.find((s) => s.name === ts.name);
  if (!st) { st = figma.createTextStyle(); st.name = ts.name; }
  st.fontName = fontName;
  if (ts.lineHeightPercent != null) st.lineHeight = { unit: "PERCENT", value: ts.lineHeightPercent };
  else if (ts.lineHeightAuto) st.lineHeight = { unit: "AUTO" };
  st.letterSpacing = { unit: "PERCENT", value: 0 };
  if (ts.fontSize) st.setBoundVariable("fontSize", await V(ts.fontSize));
  let weightNote = "font weight bound";
  if (ts.fontWeight) {
    try {
      st.setBoundVariable("fontWeight", await V(ts.fontWeight));
      // Figma accepts any weight and falls back to the nearest style the family has (like browsers do). Say so when it does.
      const want = await resolveNumber(ts.fontWeight);
      const expected = WEIGHT_NAMES[want];
      if (expected && !st.fontName.style.replace(" Italic", "").split(" / ").includes(expected)) {
        weightNote = `font weight bound to ${want}, but ${PLAN.font.family} has no ${expected}; renders as ${st.fontName.style}`;
        report.warnings.push(`${ts.name}: ${weightNote}`);
      }
    } catch (e) { weightNote = `font weight NOT bound: ${String(e).slice(0, 80)}`; report.warnings.push(`${ts.name}: ${weightNote}`); }
  }
  st.description = `${PLAN.component} text. Built from code by component-to-figma. ${weightNote}. Font: ${PLAN.font.why ?? ""}`;
  styleIds[ts.name] = st.id;
}

// Refuse to replace a set that has instances (they would lose their main component)
const existing = (section ?? page).findOne((n) => n.type === "COMPONENT_SET" && n.name === PLAN.figma.componentSet);
if (existing) {
  for (const c of existing.children) {
    if ((await c.getInstancesAsync()).length) throw new Error(`"${PLAN.figma.componentSet}" has instances in use. Rebuilding would orphan them; update it in place or rename the old set first.`);
  }
}

// Variants
const comps = [];
for (const v of PLAN.variants) {
  const comp = figma.createComponent();
  comp.name = v.name;
  comp.layoutMode = "HORIZONTAL";
  comp.primaryAxisSizingMode = "AUTO"; comp.counterAxisSizingMode = "AUTO";
  comp.primaryAxisAlignItems = LAYOUT.align === "start" ? "MIN" : "CENTER"; comp.counterAxisAlignItems = "CENTER";
  comp.clipsContent = false;
  const pad = { top: "paddingTop", right: "paddingRight", bottom: "paddingBottom", left: "paddingLeft" };
  for (const [k, field] of Object.entries(pad)) if (v.padding[k]) comp.setBoundVariable(field, await V(v.padding[k]));
  if (v.gap) comp.setBoundVariable("itemSpacing", await V(v.gap));
  if (v.radius) for (const k of ["topLeftRadius", "topRightRadius", "bottomLeftRadius", "bottomRightRadius"]) comp.setBoundVariable(k, await V(v.radius));
  else if (v.radiusPx) comp.cornerRadius = v.radiusPx;
  comp.fills = v.fill ? [await paint(v.fill)] : [];
  const weight = typeof v.stroke.weight === "object" ? v.stroke.weight.px : v.stroke.weight;
  if (weight) {
    comp.strokes = v.stroke.variableId ? [await paint(v.stroke.variableId)] : [clear];
    comp.strokeWeight = weight; comp.strokeAlign = "INSIDE"; comp.strokesIncludedInLayout = true;
    if (typeof v.stroke.weight === "object") comp.setBoundVariable("strokeWeight", await V(v.stroke.weight.variableId));
  }
  if (v.opacity !== 1) comp.opacity = v.opacity;

  const t = figma.createText();
  t.name = v.textLayer ?? "label";
  await t.setTextStyleIdAsync(styleIds[v.textStyle]);
  t.characters = v.text;
  if (v.textFill) t.fills = [await paint(v.textFill)];
  // spec.layout.width: fixed-width component (CSS width: 100% etc.); the text fills it.
  // spec.layout.overflow: "clip" (default; what <input> does: one line, cut off, no ellipsis)
  // or "ellipsis" (text-overflow: ellipsis). Clip = a no-wrap text inside a clipping frame,
  // so the component never grows taller and the focus ring (outside the box) isn't clipped.
  if (LAYOUT.width) {
    comp.primaryAxisSizingMode = "FIXED";
    comp.resize(LAYOUT.width, comp.height);
    t.textAlignHorizontal = LAYOUT.align === "start" ? "LEFT" : "CENTER";
    if ((LAYOUT.overflow ?? "clip") === "clip") {
      const box = figma.createFrame();
      box.name = "text-clip";
      box.layoutMode = "HORIZONTAL";
      box.primaryAxisSizingMode = "FIXED"; box.counterAxisSizingMode = "AUTO";
      box.primaryAxisAlignItems = LAYOUT.align === "start" ? "MIN" : "CENTER";
      box.fills = []; box.clipsContent = true;
      comp.appendChild(box);
      box.layoutGrow = 1;
      box.appendChild(t);
      t.textAutoResize = "WIDTH_AND_HEIGHT";
    } else {
      comp.appendChild(t);
      t.layoutGrow = 1;
      t.textAutoResize = "HEIGHT";
      t.textTruncation = "ENDING"; t.maxLines = 1;
    }
  } else comp.appendChild(t);

  if (v.ring) {
    const ring = figma.createFrame();
    ring.name = "focus-ring";
    comp.appendChild(ring);
    ring.layoutPositioning = "ABSOLUTE";
    ring.fills = [];
    ring.strokes = v.ring.variableId ? [await paint(v.ring.variableId)] : [clear];
    ring.strokeWeight = v.ring.width; ring.strokeAlign = "INSIDE";
    ring.cornerRadius = v.ring.radius;
    const grow = (v.ring.offset + v.ring.width) * 2;
    ring.resize(comp.width + grow, comp.height + grow);
    ring.x = -grow / 2; ring.y = -grow / 2;
    ring.constraints = { horizontal: "STRETCH", vertical: "STRETCH" };
  }
  page.appendChild(comp);
  comps.push(comp);
}

if (existing) existing.remove();
const set = figma.combineAsVariants(comps, page);
set.name = PLAN.figma.componentSet;
set.description = PLAN.figma.description ?? "";
const keys = {};
for (const tp of PLAN.textProps) keys[tp.name] = set.addComponentProperty(tp.name, "TEXT", tp.default);
for (const comp of set.children) {
  const v = PLAN.variants.find((x) => x.name === comp.name);
  comp.findOne((n) => n.type === "TEXT" && n.name === (v.textLayer ?? "label")).componentPropertyReferences = { characters: keys[v.textProp] };
}

// Grid layout + axis labels
// Cells fit the largest variant (Button-sized components keep the 160 × 80 grid).
const maxW = Math.max(...set.children.map((c) => c.width)), maxH = Math.max(...set.children.map((c) => c.height));
const COL_W = Math.max(160, Math.ceil(maxW + 40)), ROW_H = Math.max(80, Math.ceil(maxH + 44)), PAD = 40;
for (const comp of set.children) {
  const v = PLAN.variants.find((x) => x.name === comp.name);
  comp.x = PAD + v.col * COL_W; comp.y = PAD + v.row * ROW_H;
}
set.resizeWithoutConstraints(PAD + PLAN.grid.columnLabels.length * COL_W, PAD + PLAN.grid.rows.length * ROW_H);
set.fills = [{ type: "SOLID", color: { r: 1, g: 1, b: 1 } }];

await figma.loadFontAsync({ family: "Inter", style: "Medium" });
const labelName = `${PLAN.figma.componentSet} / axis labels`;
const oldLabels = (section ?? page).findOne((n) => n.name === labelName);
if (oldLabels) oldLabels.remove();
const texts = [];
const mk = (s, x, y) => { const t = figma.createText(); t.fontName = { family: "Inter", style: "Medium" }; t.fontSize = 12; t.characters = s; t.fills = [{ type: "SOLID", color: { r: 0.4, g: 0.42, b: 0.45 } }]; t.x = x; t.y = y; page.appendChild(t); texts.push(t); return t; };
const LEFT = 200; // room for row labels
set.x = LEFT; set.y = 60;
PLAN.grid.columnLabels.forEach((s, i) => mk(s, set.x + PAD + i * COL_W, set.y - 24));
PLAN.grid.rows.forEach((r, i) => { const t = mk(r, 0, set.y + PAD + i * ROW_H + 8); t.x = set.x - t.width - 24; });
const labels = figma.group(texts, page); labels.name = labelName;

// Section wraps set + labels
if (!section) { section = figma.createSection(); section.name = PLAN.figma.section; page.appendChild(section); section.x = 0; section.y = 0; }
const M = 80;
const minX = Math.min(set.x, labels.x), minY = Math.min(set.y, labels.y);
const maxX = Math.max(set.x + set.width, labels.x + labels.width), maxY = Math.max(set.y + set.height, labels.y + labels.height);
const ox = section.x + M - minX, oy = section.y + M - minY;
for (const n of [set, labels]) { const ax = n.x + ox - section.x, ay = n.y + oy - section.y; section.appendChild(n); n.x = ax; n.y = ay; }
labels.locked = true;
section.resizeWithoutConstraints(maxX - minX + 2 * M, maxY - minY + 2 * M);

await figma.setCurrentPageAsync(page);
figma.viewport.scrollAndZoomIntoView([section]);
return { page: page.name, section: section.id, componentSet: set.id, variants: set.children.length, props: Object.keys(set.componentPropertyDefinitions), ...report };
