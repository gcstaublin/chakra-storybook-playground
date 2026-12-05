# Spec format: `docs/figma/<name>.spec.json`

The spec holds the decisions the recipe can't express. Example: `docs/figma/button.spec.json`.

| Field | Meaning |
|---|---|
| `component` | Display name, e.g. `"Button"` |
| `code` | Path to the component `.tsx`, for reference |
| `figma.page` / `figma.section` / `figma.componentSet` | Where to build and what to call the set. Use a new page for a fresh pass. |
| `figma.description` | Component set description |
| `font.family` / `font.style` / `font.why` | Font for the text styles. Until a font-family token exists, use what Storybook renders, and say why. |
| `textStyles.axis` / `textStyles.name` | Which recipe axis gets its own text style, and the name pattern, e.g. `"Button/{size}"` |
| `props[]` | Figma props **in order**. `kind`: `axis` (a recipe variant axis; `axis` names it), `boolean` (a code prop; give `default`), `figma-only` (e.g. `State`). Follow the naming rule: code casing for 1:1 props, Capitalized for Figma-only ones. |
| `textProps[]` | Component text properties: `{ name, default }`, e.g. `Label`, `loadingText` |
| `states[]` | One column per entry. `manifest`: the manifest state to draw (`default`, `hover`, `active+hover`, `focus`, `disabled`, …). `set`: prop values for this column (unset props use their default). `text`: which text prop the label shows. `why`: optional note for non-obvious mappings. |
| `grid.rows` | Axes that make up a row, e.g. `["variant", "size"]` |
| `grid.columnLabels` | Labels drawn above the columns, same order as `states` |

Every axis combination is built for every state, so the variant count is (product of axis sizes) × `states.length`.
