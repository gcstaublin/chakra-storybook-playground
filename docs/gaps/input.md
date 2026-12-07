# Input: Figma parity and gap report

- **Date:** 2026-12-06
- **Source:** `src/components/Input/recipe.ts`
- **Figma:** Chakra <> Github Sync → page "Input v2" → Input (16 variants)
- **Status:** SF Pro Text; 36px; matches Storybook

The Figma Input is bound to variables throughout and now renders in SF Pro Text at a fixed 36px bound to `control-height/md`, the same height as Button md. Closed by the global CSS reset (PR #38) and the Figma sync on 2026-12-06: B1 overflow (border-box: 320px in a 320px container), B3 font family, B4 line height (`line-height-set-solid`), B5 letter spacing (replaced by F5) and F1 the half-pixel height (36 in both now). Still open: long text is cut off with no ellipsis, there is no icon support, focus is shown only by box-shadow, and the placeholder alias drift.

**16 gaps.** By where the fix lives: Code 9 · Figma 6 · Both 1 · Browser 0. By severity: High 0 · Med 8 · Low 8.

_Kind_ says where the fix lives: **Code** (recipe or tokens), **Figma** (file or sync), **Both**, or **Browser** (nothing in code decides it today).

## Token coverage

Values in the recipe that are literals.

| ID | Item | Current | Opportunity | Kind | Severity |
|---|---|---|---|---|---|
| T1 | Border width | `border: 1px solid …` is a literal. Figma stroke weight is set to 1 by hand. (Button has the same gap at 2px.) | Add a `border-width-1` base token and an `input-border-width` component token. Figma can bind stroke weight. | Code | Med |
| T2 | Focus ring width | `boxShadow: 0 0 0 3px …` is a literal, in both the focus and invalid-focus rules. The Figma ring radius (9 = 6 + 3) is derived by hand. | Use the shared `focus-ring-width` token proposed for Button (T4 there), so Button and Input rings come from one place. | Code | Med |
| T3 | Disabled opacity | `opacity: 0.5` is a literal. It fades the whole input, including the placeholder, which is already low contrast (see questions). | Add a semantic `opacity-disabled` token shared by all components, or replace opacity with disabled color tokens (`input-bg-disabled`, `input-color-disabled`) so text keeps a known contrast. | Both | Med |
| T4 | Transition | `150ms ease` is a literal. | Add motion tokens (`duration-fast`, `easing-standard`), shared with Button. There is nothing to bind in Figma. | Code | Low |
| T5 | Height and line height skip the component layer | `height: control-height-md` and `lineHeight: line-height-set-solid` are base tokens used directly, with no `input-*` token. Input has one size. | Settle the control sizing scale and Input sizes in #37, shared with Button T9. | Code | Low |

## Decided by the browser or Chakra

Things nothing in code sets, so the browser fills them in. Measured in Storybook.

| ID | Item | Current | Opportunity | Kind | Severity |
|---|---|---|---|---|---|
| B2 | Long text is cut off hard | A native input keeps one line and clips overflow with no ellipsis (`text-overflow: clip`). Figma mirrors this: the text sits in a clipping frame, so the height never changes. | Add `textOverflow: "ellipsis"` to the recipe (browsers show it while the input isn't focused). Then set `layout.overflow` to `ellipsis` in `docs/figma/input.spec.json` and rebuild. See the overflow options. | Code | Med |

## Component API

What the component can and can't do, found while mapping it to Figma props.

| ID | Item | Current | Opportunity | Kind | Severity |
|---|---|---|---|---|---|
| A1 | No icon slots | `Input` renders a bare `chakra.input`. The recipe has no slots and nothing in the repo uses Chakra's `InputGroup`, so there is no leading or trailing icon (search, clear, password toggle). Figma has no icon props, to match. | Add icon support in code (see the icon options), with `input-icon-size` and `input-icon-gap` tokens, then add `Icon start` and `Icon end` props in Figma. | Code | Med |
| A2 | Focus is shown only by box-shadow | The recipe sets `outline: none` and draws focus with `box-shadow`. Forced-colors mode (Windows High Contrast) removes box-shadows, so focus becomes invisible there. | Keep the box-shadow but set `outline: 2px solid transparent` instead of `none`: invisible normally, drawn in forced colors. Or switch to an outline ring like Button. | Code | Med |
| A3 | Disabled inputs still react to hover | `&:hover` isn't narrowed with `:not(:disabled)`, so a hovered disabled input gets the strong border. Figma doesn't draw this combination. | Use `&:hover:not(:disabled)`, as Button does. | Code | Low |

## Figma limits

Places where Figma can't represent what code does one-to-one.

| ID | Item | Current | Opportunity | Kind | Severity |
|---|---|---|---|---|---|
| F2 | Width: 100% | Figma components need a size, so every variant is 320px (the AllStates story container). Code fills its parent. | In layouts, set instances to Fill container. Nothing to change in code. | Figma | Low |
| F3 | Focus ring frame | `box-shadow: 0 0 0 3px` is drawn as an absolutely positioned ring frame with a hand-set radius (9). | Accept. Bind the stroke width once T2 exists. | Figma | Low |
| F4 | Placeholder vs. value | Code shows the placeholder only while the input is empty. Figma uses a `Content` variant (placeholder \| value), each with its own text property, which doubles the variants (8 → 16). | Accepted on purpose: designers keep a custom placeholder and value through any variant swap. | Figma | Low |
| F5 | SF tracking makes Figma text wider | Storybook renders `system-ui`, and macOS adjusts SF's letter spacing by size; Figma names SF Pro Text/Display and applies no adjustment. Measured on a 51-character line, browser vs Figma: about −0.31px per character at 16px (−1.95%). "With value" is 79px in Figma. A long value reaches the clip edge a few characters sooner in Figma. | Decided 2026-12-06: leave letter spacing at 0 and log it (see Button F4). If exact widths matter, set −1.95% in the `Input` text style. The `Input` style names SF Pro Text rather than binding `font-family/body`; see Button F5 for why. | Figma | Low |

## Repo and sync

Findings outside the Input recipe that affect parity.

| ID | Item | Current | Opportunity | Kind | Severity |
|---|---|---|---|---|---|
| R1 | Placeholder alias drift (still open) | Figma `input/placeholder` still aliases `color/text/disabled`; code uses `color-text-placeholder`. Both resolve to the same gray today, so nothing looks wrong yet. First reported as Button R3. | Re-point `input/placeholder` to `color/text/placeholder` and add an alias-parity check to token sync. | Figma | Med |
| R2 | Variable scopes (still open) | All `input/*` variables are "all scopes". First reported as Button F3. | Scope them as proposed in the Button report. | Figma | Low |
| R3 | Builder has no height rule | `plan.mjs` reports `height: var(--ds-control-height-md)` as unmapped, so a rebuild would drop the fixed 36px (it would hug at 34px). The height and its binding were set by hand on 2026-12-06. | Same fix as Button R5: add a height rule to `plan.mjs` and `build-component.js`. | Code | Med |

## Design questions

- **Invalid inputs give no hover feedback.** `[data-invalid]` comes after `:hover` in the recipe, so the red border wins and hovering an invalid input changes nothing. Intentional?
- **Disabled and invalid at once.** A disabled invalid input shows the red border at 50% opacity. Keep the error visible when disabled, or drop it?
- **Two focus-ring styles.** Button uses a 2px outline with a 2px offset; Input uses a 3px box-shadow with no offset. Pick one focus style for the system?
- **Placeholder contrast.** `color-text-placeholder` on white is roughly 2.7:1, and about half that when disabled. Placeholders aren't required to meet 4.5:1, but should carry no essential information at this contrast.

## Long text: from hard cut-off to ellipsis

Text longer than the input is cut off mid-letter at the padding edge (B2). Readers can't tell the value continues.

1. **Ellipsis when not focused** _(recommended)_: Add `textOverflow: "ellipsis"` (with `whiteSpace: "nowrap"` and `overflow: "hidden"`) to the recipe. Browsers show "…" while the input isn't focused and scroll normally while editing. One recipe line; Figma switches `layout.overflow` to `ellipsis`.
2. **Fade at the edge**: A mask gradient over the last 16px hints that text continues without hiding characters. More CSS, and Figma would need a gradient layer.
3. **Keep the hard cut-off**: Native behavior. No change, but long values look broken in read-only and disabled states.

## Icons: how to add leading and trailing icons

Input has no slots (A1), so search, clear and password-visibility icons can't be built from the system.

1. **Wrap with Chakra InputGroup** _(recommended)_: Use Chakra's `InputGroup` with `startElement` / `endElement`, which pads the input for the icon. Smallest change, follows Chakra. Needs `input-icon-size` and padding tokens.
2. **Own slot recipe**: Turn Input into a slot recipe (root, field, start, end). Full control, but the skill's builder and the manifest need slot support first.
3. **Keep Input bare**: Let product teams position icons themselves. No work now, but every team solves padding and alignment again.

## Next steps

1. Fix B2: add `textOverflow: "ellipsis"` to the recipe, then set `layout.overflow` to `ellipsis` in the spec and rebuild.
2. Fix A2 and A3 in the recipe: a transparent outline for forced colors, and `:hover:not(:disabled)`.
3. Add a height rule to the builder (R3) before the next rebuild.
4. Re-point `input/placeholder` in Figma (R1).
5. Add `border-width-1`, `focus-ring-width` and `opacity-disabled` tokens (T1–T3), shared with Button, and bind them in Figma.
6. Settle Input sizes with the control sizing scale (#37, T5).
7. Decide on icon support (A1) and build it in code before adding `Icon start` / `Icon end` in Figma.

_Generated from `docs/gaps/input.gaps.json`. Edit the JSON and regenerate; the Figma report is built from the same file._
