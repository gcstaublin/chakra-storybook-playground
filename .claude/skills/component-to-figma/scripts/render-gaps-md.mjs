#!/usr/bin/env node
// Gaps JSON → markdown report. Usage: node render-gaps-md.mjs docs/gaps/<component>.gaps.json docs/gaps/<component>.md
// The Figma report (figma/build-report.js) renders the same JSON, so edit the JSON and regenerate both.

import { readFileSync, writeFileSync } from "node:fs";
const [, , input, output] = process.argv;
const d = JSON.parse(readFileSync(input, "utf8"));
const esc = (s) => s.replace(/\|/g, "\\|");
const all = d.groups.flatMap((g) => g.gaps);
const count = (k, v) => all.filter((g) => g[k] === v).length;
const L = [];
L.push(`# ${d.component}: Figma parity and gap report`, "");
L.push(`- **Date:** ${d.date}`, `- **Source:** \`${d.source}\``, `- **Figma:** ${d.figma.file} → page "${d.figma.page}" → ${d.figma.componentSet}`, `- **Status:** ${d.status}`, "");
L.push(d.summary, "");
L.push(`**${all.length} gaps.** By where the fix lives: ${["Code", "Figma", "Both", "Browser"].map((k) => `${k} ${count("kind", k)}`).join(" · ")}. By severity: ${["High", "Med", "Low"].map((k) => `${k} ${count("severity", k)}`).join(" · ")}.`, "");
L.push("_Kind_ says where the fix lives: **Code** (recipe or tokens), **Figma** (file or sync), **Both**, or **Browser** (nothing in code decides it today).", "");
for (const g of d.groups) {
  L.push(`## ${g.title}`, "", g.description, "");
  L.push("| ID | Item | Current | Opportunity | Kind | Severity |", "|---|---|---|---|---|---|");
  for (const x of g.gaps) L.push(`| ${x.id} | ${esc(x.item)} | ${esc(x.current)} | ${esc(x.opportunity)} | ${x.kind} | ${x.severity} |`);
  L.push("");
}
if (d.questions?.length) {
  L.push("## Design questions", "");
  for (const q of d.questions) L.push(`- **${q.title}.** ${q.body}`);
  L.push("");
}
// Same rule as figma/build-report.js: optionBlocks, or the older single loadingOptions block.
const blocks = d.optionBlocks || (d.loadingOptions ? [{ title: "Loading state: avoiding the width jump", ...d.loadingOptions }] : []);
for (const b of blocks) {
  L.push(`## ${b.title}`, "", b.problem, "");
  b.options.forEach((o, i) => L.push(`${i + 1}. **${o.title}**${o.recommended ? " _(recommended)_" : ""}: ${o.body}`));
  L.push("");
}
if (d.nextSteps?.length) {
  L.push("## Next steps", "");
  d.nextSteps.forEach((s, i) => L.push(`${i + 1}. ${s}`));
}
L.push("", `_Generated from \`${input.split("/").slice(-3).join("/")}\`. Edit the JSON and regenerate; the Figma report is built from the same file._`, "");
writeFileSync(output, L.join("\n"));
console.log(`wrote ${output} (${all.length} gaps)`);
