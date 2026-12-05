---
name: component-to-figma
description: Build a Figma component set from a Chakra recipe in this repo, bound to the file's Figma variables, then produce a gap report (markdown + a Figma report frame) of everything tokens don't cover. Use when the user asks to build, rebuild, mirror or sync a code component into Figma ("make the Input in Figma from code", "rebuild Card from the recipe"), to check a Figma component against its recipe, or to produce a token-coverage/gap report for a component. Not for syncing tokens themselves (use figma-token-sync) and not for designing new UI from scratch.
---

# Component → Figma

Turns `src/components/<Name>/recipe.ts` into a Figma component set whose every value is bound to a variable, and records what tokens don't cover. The work is split so the repeatable parts are scripts and the judgment calls live in one small spec file per component.

```
recipe.ts + src/tokens/*.json ──extract-manifest──▶ docs/figma/<name>.manifest.json   (deterministic)
<Name>.tsx + your decisions  ──(you write)───────▶ docs/figma/<name>.spec.json       (judgment)
manifest + spec ──plan──▶ plan.json ──emit + build-component.js──▶ Figma component set
manifest findings + checks ──(you write)──▶ docs/gaps/<name>.gaps.json ──▶ <name>.md + Figma report
```

All paths below are relative to the repo root; `$SKILL` is `.claude/skills/component-to-figma`. Write intermediate files (plan, emitted code) to the scratchpad, not the repo.

## Prerequisites

- Figma Desktop open on the target file with the figma-console Desktop Bridge connected (`figma_get_status` with `probe: true`). If more than one file is connected, confirm the target by name before any write.
- Tokens already synced to Figma, with `$extensions.figma.variableId` in `src/tokens/*.json` (the figma-token-sync skill does this). The builder binds by those IDs.
- Storybook running for comparison (`npm run storybook`, port 6006).

## Checkpoints

Stop at each checkpoint and wait for the user before going on. Say what you found, what you propose, and the one decision you need.

### 1. Analyze

1. Extract the manifest:
   `node $SKILL/scripts/extract-manifest.mjs --recipe src/components/<Name>/recipe.ts --out docs/figma/<name>.manifest.json`
2. Read the component's `.tsx`. Look for props the recipe doesn't show: booleans that change appearance (`disabled`, `isLoading`, `isInvalid`), text props (`loadingText`, `placeholder`), and what each does to rendering. Use the prop names the code actually has (Input's is `isInvalid`, not `invalid`). Also check what it can hold: slots, icons, `InputGroup`-style wrappers. Don't propose Figma props (`Icon start`…) for things code can't render; log them as gaps.
3. Read `manifest.findings`: literals, tokens that skip the component layer, unknown tokens, tokens with no Figma variable, unclassified selectors. These seed the gap list.
4. Check the Figma side: run `figma_get_variables` (or a `figma_execute` that lists collections) and confirm every referenced `variableId` exists. Compare alias targets with the token JSON, because alias drift is common (see The More You Know).
5. Measure the real thing in Storybook (`iframe.html?id=components-<name>--…`) with `getComputedStyle` and `getBoundingClientRect`: font family, weight, size, line height, padding, border, `box-sizing`, width and height per size, and the parent's width. Anything set by nothing in code (font family, `line-height: normal`, `content-box`) shows up here as a browser default. Then put a long value in it: does it wrap, grow, clip or show an ellipsis? That decides `layout.overflow`.
6. Propose the Figma props (see Naming below), the state list, the font, and the gap highlights. **Checkpoint.**

### 2. Spec and small test

1. Write `docs/figma/<name>.spec.json` (format: `reference/spec-format.md`; example: `docs/figma/button.spec.json`).
2. Plan: `node $SKILL/scripts/plan.mjs --manifest docs/figma/<name>.manifest.json --spec docs/figma/<name>.spec.json --out <scratch>/plan.json`. Read `plan.unmapped`: each entry is a CSS property with no translation rule. Fix the spec, extend `plan.mjs` (and `reference/css-to-figma.md`), or log it as a gap.
3. For a small test, filter the plan's `variants` to one row (e.g. one variant × one size) before emitting.
4. Emit and build: `node $SKILL/scripts/emit.mjs --template figma/build-component.js --data <scratch>/plan.json --out <scratch>/build.js`, then pass the file's contents to `figma_execute` with `timeout: 120000`.
5. Verify (see Verification). **Checkpoint.**

### 3. Full build

Re-emit from the unfiltered plan and run it. The builder replaces the set by name, and refuses if the set has instances. Verify again. **Checkpoint.**

### 4. Gap report

1. Write `docs/gaps/<name>.gaps.json` (format: `reference/gaps-format.md`; example: `docs/gaps/button.gaps.json`). Start from `manifest.findings` and `plan.unmapped`, then add what the checks found: browser defaults, Figma limits, drift, repo issues, design questions, option sets for open problems, next steps.
2. Markdown: `node $SKILL/scripts/render-gaps-md.mjs docs/gaps/<name>.gaps.json docs/gaps/<name>.md`
3. Figma: if the file has no "Documentation Components" page, build it once:
   `node $SKILL/scripts/emit.mjs --template figma/build-doc-components.js --data - --out <scratch>/doc.js`
   Then build the report:
   `node $SKILL/scripts/emit.mjs --template figma/build-report.js --data docs/gaps/<name>.gaps.json --strip-code --out <scratch>/report.js`
4. Screenshot the report and check that nothing is clipped. **Checkpoint.**

Commit the spec, the manifest, the gaps JSON and the markdown. The manifest is derived, but committing it makes recipe drift show up as a diff.

## Verification (after every build)

- **Bindings:** `emit.mjs --template figma/audit-component.js --data - --set page="<page>" --set componentSet=<set>` → `problems` must be empty. `acceptedLiterals` lists the values that have no token yet; each needs a gap entry.
- **Screenshot:** `figma_capture_screenshot` on the set and look at it: alignment, clipped text, focus rings, opacity states.
- **Size against Storybook:** compare width and height per size with the measurements from step 1. Expect a match within Figma's rounding (±0.5px). A mismatch usually means a line-height, border or font difference. Figma rounds the height of text that grows to fit to whole pixels, so a browser height ending in .5 (`line-height: normal` often gives one) comes out 0.5px off; that's expected, log it.
- **Long text (fixed-width components):** override the text on a test instance with a long string: the height must not change, and it must overflow the way code does. Delete the instance.
- **Rebuild check (when changing the scripts):** build into a scratch page with `--set figma.page="Skill test"`, compare with `figma/compare-sets.js` (`--set a.page=… --set a.componentSet=… --set b.page="Skill test" --set b.componentSet=…`), expect `diffCount: 0`, then delete the scratch page.

## Naming

- A Figma prop that maps 1:1 to a code prop uses the code name and casing: `variant`, `size`, `disabled`, `isLoading`, `loadingText`.
- A prop that exists only in Figma to show what code does is Capitalized: `State` (Default, Hover, Active, Focus), `Label` (the label text: in code it's `children`, which can hold anything, so Figma names the specific thing), `Content` (`placeholder` | `value` for inputs: which text shows. Each value has its own text layer bound to its own text property, `placeholder` and `value`, so both custom strings survive any variant swap).
- Leave out combinations code can't produce (a disabled button can't be hovered). Figma handles sparse sets.

## Translation rules (summary)

Full table with reasons: `reference/css-to-figma.md`.

- Unitless line height → a text style per size with a percentage line height. Font size and weight are bound to variables; if the family lacks the weight, Figma falls back to the nearest style (as browsers do) and the builder warns. Number line-height variables can't be bound, because Figma reads them as px.
- `border` → an inside stroke with "include strokes in layout", so heights match the CSS box. Transparent borders stay as a transparent stroke, so every variant has the same size.
- `outline` + `outlineOffset` → an absolutely positioned ring frame, radius = border radius + offset + width. `box-shadow: 0 0 0 Npx` → the same ring with offset 0.
- State resolution follows the cascade: Active includes Hover's rules (pressing implies hovering), `:not(:disabled)` is ignored for classification, and disabled rules win over hover.
- `opacity` → layer opacity on the whole component, which also fades the label. Flag it if it hurts contrast.
- Persistent conditions (`[data-invalid]`, `::placeholder` showing) combine with every interaction state, so the manifest has `hover+invalid`, `disabled+invalid+placeholder`… even when no selector names the pair.
- `width: 100%` (and min/max width) → `spec.layout.width`, a fixed component width with the text filling it. No `lineHeight` in the recipe → the browser's `normal`; the text style uses Figma Auto unless `textStyles.lineHeight` says otherwise.
- Text that doesn't fit: `layout.overflow` `clip` (a native `<input>`: one line, cut off, no ellipsis) or `ellipsis` (`text-overflow: ellipsis`).

## Limits

- The builder handles single-box components with one text layer per variant (Button, Badge, Tag, Input). `extract-manifest.mjs` reads slot recipes (each styled part becomes entries tagged `slot`), but `plan.mjs` and `build-component.js` don't handle containers yet. Dialog uses Dialog-specific scripts driven by its spec: `figma/build-dialog.js` (builds the set; with `only` it builds a small test) and `figma/dialog-add-sizes.js` (adds sizes by copying a variant, so slots carry over). See `docs/gaps/dialog.gaps.json` R2 and R3.
- Figma slots: the plugin API can create them (`addComponentProperty(name, "SLOT", "")`, then `componentPropertyReferences = { slotContentId }` on the frame); `build-dialog.js` doesn't yet, so Dialog's were made by hand. The plugin's `clone()` drops component-property links (text, booleans, slots): copy them from the source.
- `::placeholder` is a manifest state, and every declaration inside it is applied to the whole box. That's right for `color` (the text fill) but would misdraw a border or background put inside `::placeholder`.
- Combinations code can produce but probably shouldn't (a disabled input still matches `:hover` when the recipe doesn't use `:not(:disabled)`) aren't drawn; log them as gaps.
- The ring radius (border radius + offset + width) is a literal: Figma can't bind an expression.
- No font-family token exists yet, so the spec's `font` must come from what Storybook measured.
