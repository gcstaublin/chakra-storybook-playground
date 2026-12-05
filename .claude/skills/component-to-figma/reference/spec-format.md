# Spec format: `docs/figma/<name>.spec.json`

The spec holds the decisions the recipe can't express. Example: `docs/figma/button.spec.json`.

| Field | Meaning |
|---|---|
| `component` | Display name, e.g. `"Button"` |
| `code` | Path to the component `.tsx`, for reference |
| `figma.page` / `figma.section` / `figma.componentSet` | Where to build and what to call the set. Use a new page for a fresh pass. |
| `figma.description` | Component set description |
| `font.family` / `font.style` / `font.why` | Font for the text styles. Until a font-family token exists, use what Storybook renders, and say why. |
| `textStyles.axis` / `textStyles.name` | Which recipe axis gets its own text style, and the name pattern, e.g. `"Button/{size}"`. `axis: null` (a component with no variants) → one style named `name`, e.g. `"Input"`. |
| `textStyles.lineHeight` | Used only when the recipe sets no line height: `"AUTO"` (default; matches the browser's `normal`, rounded to whole px) or a percentage number. |
| `layout` | Optional. `width`: a fixed component width in px, for `width: 100%` and other fill-the-parent sizing (without it, components hug). `align`: `"center"` (default) or `"start"` (left-aligned text that fills the width). `overflow`: `"clip"` (default; one line, cut off, as a native `<input>`) or `"ellipsis"`. `why`: the reason for the width. |
| `props[]` | Figma props **in order**. `kind`: `axis` (a recipe variant axis; `axis` names it), `boolean` (a code prop; give `default`), `figma-only` (e.g. `State`). Follow the naming rule: code casing for 1:1 props, Capitalized for Figma-only ones. |
| `textProps[]` | Component text properties: `{ name, default, layer? }`, e.g. `Label`, `loadingText`. `layer` names the text layer for variants showing this property (default `label`), e.g. `placeholder` and `value`. |
| `states[]` | One entry per variant per axis combination. `manifest`: the manifest state to draw (`default`, `hover`, `active+hover`, `focus`, `disabled`, `hover+invalid+placeholder`, …; names are the conditions sorted and joined with `+`). `set`: prop values for this variant (unset props use their default). `text`: which text prop it shows. `why`: optional note for non-obvious mappings. |
| `grid.rows` | What makes up a row: recipe axes (`["variant", "size"]`) and/or spec props set per state (`["Content", "isInvalid"]`). Axis values label rows bare (`primary / sm`), other props as `name=value`. |
| `grid.columnLabels` | Labels drawn above the columns. A row's variants fill its columns in `states` order, so list states row by row. |

Every axis combination is built for every state, so the variant count is (product of axis sizes) × `states.length`. Example with no axes and props in the rows: `docs/figma/input.spec.json`.
