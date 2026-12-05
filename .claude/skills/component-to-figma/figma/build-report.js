// Figma build: the "<Component>: Report" section, from docs/gaps/<component>.gaps.json.
// Needs the Doc/* components (figma/build-doc-components.js) in the file. Generate with:
//   node scripts/emit.mjs --template figma/build-report.js --data docs/gaps/<component>.gaps.json --strip-code --out <file>
// Places the report to the right of the component's section on DATA.figma.page; replaces an older report.
const DATA = /*__DATA__*/ null;
const THEME = Object.assign({
  surface: "color/surface/default", border: "color/border/default", text: "color/text/primary", textMuted: "color/text/secondary",
  s2: "space/2", s3: "space/3", s4: "space/4", s6: "space/6", s10: "space/10", s12: "space/12", rLg: "border-radius/lg", rXl: "border-radius/xl",
}, DATA.theme || {});

await figma.loadAllPagesAsync();
for (const s of ["Regular", "Semi Bold"]) await figma.loadFontAsync({ family: "Inter", style: s });
const allVars = await figma.variables.getLocalVariablesAsync();
const V = (name) => { const v = allVars.find((x) => x.name === name); if (!v) throw new Error(`Variable "${name}" not found`); return v; };
const paint = (k) => figma.variables.setBoundVariableForPaint({ type: "SOLID", color: { r: 0, g: 0, b: 0 } }, "color", V(THEME[k]));
const bind = (n, field, k) => n.setBoundVariable(field, V(THEME[k]));
const radius = (n, k) => { for (const f of ["topLeftRadius", "topRightRadius", "bottomLeftRadius", "bottomRightRadius"]) bind(n, f, k); };
const TS = Object.fromEntries((await figma.getLocalTextStylesAsync()).map((s) => [s.name, s.id]));
const docPage = figma.root.children.find((p) => p.name === (DATA.docPage || "Documentation Components"));
if (!docPage) throw new Error("No Documentation Components page. Run figma/build-doc-components.js first.");
const C = (n) => { const c = docPage.findOne((x) => (x.type === "COMPONENT" || x.type === "COMPONENT_SET") && x.name === n); if (!c) throw new Error(`Missing ${n}`); return c; };
const variant = (set, name) => set.children.find((c) => c.name === name);
const setText = (inst, map) => {
  const props = {};
  for (const [k, v] of Object.entries(map)) { const key = Object.keys(inst.componentProperties).find((p) => p.split("#")[0] === k); if (key) props[key] = v; }
  inst.setProperties(props);
};
const vstack = (name, gap) => { const f = figma.createFrame(); f.name = name; f.layoutMode = "VERTICAL"; f.primaryAxisSizingMode = "AUTO"; f.counterAxisSizingMode = "AUTO"; f.fills = []; if (gap) bind(f, "itemSpacing", gap); return f; };
async function txt(style, color, chars, width) { const t = figma.createText(); await t.setTextStyleIdAsync(TS[style]); t.characters = chars; t.fills = [paint(color)]; if (width) { t.resize(width, t.height); t.textAutoResize = "HEIGHT"; } return t; }
const heading = (title, desc) => { const h = C("Doc/Section heading").createInstance(); setText(h, { Title: title, Description: desc }); return h; };
const W = 1104;

const page = figma.root.children.find((p) => p.name === DATA.figma.page);
if (!page) throw new Error(`No page "${DATA.figma.page}"`);
const compSec = page.findOne((n) => n.type === "SECTION" && n.name === DATA.component);
const secName = `${DATA.component}: Report`;
const old = page.findOne((n) => n.type === "SECTION" && n.name === secName);
if (old) old.remove();
const sec = figma.createSection(); sec.name = secName; page.appendChild(sec);

const report = vstack("Report", "s10");
for (const f of ["paddingTop", "paddingBottom", "paddingLeft", "paddingRight"]) bind(report, f, "s12");
report.fills = [paint("surface")]; radius(report, "rXl");

const hdr = C("Doc/Header").createInstance();
setText(hdr, { Title: `${DATA.component}: Figma parity and gap report`, Source: DATA.source, Figma: `${DATA.figma.page} → ${DATA.figma.componentSet}`, Date: DATA.date, Status: DATA.status, Summary: DATA.summary });
report.appendChild(hdr);

const all = DATA.groups.flatMap((g) => g.gaps);
const cnt = (k, v) => all.filter((g) => g[k] === v).length;
const counts = vstack("Counts", null); counts.itemSpacing = 4;
counts.appendChild(await txt("Doc/Body strong", "text", `${all.length} gaps. By where the fix lives: ${["Code", "Figma", "Both", "Browser"].map((k) => `${k} ${cnt("kind", k)}`).join(" · ")}. By severity: ${["High", "Med", "Low"].map((k) => `${k} ${cnt("severity", k)}`).join(" · ")}.`, W));
counts.appendChild(await txt("Doc/Small", "textMuted", "Kind says where the fix lives: Code (recipe or tokens), Figma (file or sync), Both, or Browser (nothing in code decides it today).", W));
report.appendChild(counts);

const rowSet = C("Doc/Gap row");
for (const g of DATA.groups) {
  const grp = vstack(g.title, "s4");
  grp.appendChild(heading(g.title, g.description));
  const table = vstack("table", null);
  table.strokes = [paint("border")]; table.strokeWeight = 1; table.clipsContent = true; radius(table, "rLg");
  table.appendChild(variant(rowSet, "Row=Header").createInstance());
  for (const x of g.gaps) {
    const r = variant(rowSet, "Row=Body").createInstance(); r.name = x.id;
    setText(r, { ID: x.id, Item: x.item, Current: x.current, Opportunity: x.opportunity });
    r.findOne((n) => n.name === "Kind").setProperties({ Type: x.kind });
    r.findOne((n) => n.name === "Severity").setProperties({ Type: x.severity });
    table.appendChild(r);
  }
  grp.appendChild(table); report.appendChild(grp);
}

if (DATA.questions && DATA.questions.length) {
  const q = vstack("Design questions", "s4");
  q.appendChild(heading("Design questions", "Choices the code makes today that might not be intended."));
  const list = vstack("callouts", "s3");
  for (const x of DATA.questions) { const c = variant(C("Doc/Callout"), "Type=Decision").createInstance(); setText(c, { Title: x.title, Body: x.body }); list.appendChild(c); }
  q.appendChild(list); report.appendChild(q);
}

for (const block of DATA.optionBlocks || (DATA.loadingOptions ? [{ title: "Loading state: avoiding the width jump", ...DATA.loadingOptions }] : [])) {
  const lo = vstack(block.title, "s4");
  lo.appendChild(heading(block.title, block.problem));
  const cards = figma.createFrame(); cards.name = "options"; cards.layoutMode = "HORIZONTAL"; cards.primaryAxisSizingMode = "AUTO"; cards.counterAxisSizingMode = "AUTO"; cards.fills = []; bind(cards, "itemSpacing", "s6");
  for (const o of block.options) { const c = C("Doc/Option card").createInstance(); setText(c, { Title: o.title, Body: o.body, Recommended: !!o.recommended }); cards.appendChild(c); c.layoutSizingVertical = "FILL"; }
  lo.appendChild(cards); report.appendChild(lo);
}

if (DATA.nextSteps && DATA.nextSteps.length) {
  const ns = vstack("Next steps", "s4");
  ns.appendChild(heading("Next steps", "Suggested order. Each item points back to its gap IDs."));
  const list = vstack("list", "s2");
  for (const [i, s] of DATA.nextSteps.entries()) list.appendChild(await txt("Doc/Body", "text", `${i + 1}.  ${s}`, W));
  ns.appendChild(list); report.appendChild(ns);
}

const slug = DATA.component.toLowerCase();
report.appendChild(await txt("Doc/Small", "textMuted", `Generated from docs/gaps/${slug}.gaps.json, the same file that generates docs/gaps/${slug}.md.`, W));

sec.appendChild(report); report.x = 80; report.y = 120;
sec.x = compSec ? compSec.x + compSec.width + 160 : 0; sec.y = compSec ? compSec.y : 0;
sec.resizeWithoutConstraints(report.width + 160, report.height + 200);
await figma.setCurrentPageAsync(page);
figma.viewport.scrollAndZoomIntoView(compSec ? [compSec, sec] : [sec]);
return { section: sec.id, report: report.id, gaps: all.length, size: [report.width, report.height] };
