# CSS → Figma translation rules

`scripts/plan.mjs` applies these rules. When you add a rule there, add a row here.

| CSS (recipe) | Figma | Why / notes |
|---|---|---|
| `backgroundColor: var(--x)` | Component fill bound to the variable | `transparent` → no fill |
| `color: var(--x)` | Label text fill bound to the variable | |
| `border: Npx solid var(--x)` | Inside stroke, weight N, color bound, `strokesIncludedInLayout = true` | Matches the CSS box. A transparent border → a transparent stroke, so sizes stay equal across variants. The width is a literal unless `borderWidth` uses a token. |
| `borderColor` | Overrides the stroke color | `transparent` → transparent stroke |
| `borderRadius: var(--x)` | All four corner radii bound | |
| `paddingInline` / `paddingBlock` / `padding*` | Auto-layout padding bound | |
| `gap` | Auto-layout item spacing bound | |
| `fontSize`, `fontWeight` | Bound on the per-size **text style** | Figma accepts any weight and falls back to the nearest style the family has, as browsers do (Arial 600 → Bold). The builder warns when that happens. |
| `lineHeight: 1` (unitless) | Text style line height `100%` | Figma reads a bound number variable as px, so unitless line-height tokens can't be bound |
| `outline: Npx solid var(--x)` + `outlineOffset: Mpx` | Absolute "focus-ring" frame, inside stroke N bound to the color, grown by (M + N) on each side, radius = border radius + M + N | Figma has no outline-offset. Browsers round the outline's corners the same way. |
| `boxShadow: 0 0 0 Npx var(--x)` | Same ring frame, offset 0 | Other shadows are not translated (logged as unmapped) |
| `opacity: n` | Component layer opacity | Fades the label and border too |
| `display`, `alignItems`, `justifyContent` | Auto layout, centered | Not tracked as gaps |
| `width`, `minWidth`, `maxWidth` | Fixed component width from `spec.layout.width`; text fills it | Figma components need a size. Logged as unmapped if the spec has no `layout.width`. |
| no `lineHeight` | Text style line height `AUTO` (or `spec.textStyles.lineHeight`) | The browser uses `normal` from the font metrics (Arial 16px → 18.5px). Figma Auto rounds the text height to whole px (18), so heights can be 0.5px off. |
| text wider than the box (`<input>`) | `layout.overflow: "clip"`: a no-wrap text inside a `text-clip` frame that clips; `"ellipsis"`: Figma truncation, 1 line | Matches `text-overflow: clip` / `ellipsis`. The component's own clipping stays off so the focus ring outside it shows. |
| `cursor`, `transition`, `textDecoration` | Not represented | Logged as non-visual literals |

## State resolution

- `:not(...)` is stripped before classifying a selector. It narrows a rule (hover except when disabled) but never adds a state.
- A rule with `:disabled` (or `[aria-disabled=true]`) is the disabled state even if it also says `:hover`.
- Active implies Hover: while pressed, the pointer is over the element, so hover rules still apply and active rules win where both set a property.
- Within a state, rules apply in order of how many conditions they have, then source order, which approximates CSS specificity for recipes.
- Persistent conditions (`invalid`, `placeholder`) combine with every interaction state, including combinations no selector names (`hover+invalid`). Resolution is the same ordering, so `[data-invalid]` written after `:hover` wins over it.
- Component-level states the recipe can't see (e.g. `isLoading` → disabled look + `loadingText`) are declared in the spec's `states`, pointing at a manifest state.
