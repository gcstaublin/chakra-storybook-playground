# Input: Figma parity and gap report

- **Date:** 2026-12-05
- **Source:** `src/components/Input/recipe.ts`
- **Figma:** Chakra <> Github Sync → page "Input v2" → Input (16 variants)
- **Status:** Built: all values bound; height 36 vs 36.5 (Figma rounds text to whole px)

The Figma Input is rebuilt from the recipe with every color, padding, radius and font size bound to a variable. The biggest gaps are in code, not Figma: `width: 100%` with content-box sizing makes the input 26px wider than its container, long text is cut off with no ellipsis, and there is no way to add an icon.

**18 gaps.** By where the fix lives: Code 8 · Figma 6 · Both 1 · Browser 3. By severity: High 2 · Med 8 · Low 8.

_Kind_ says where the fix lives: **Code** (recipe or tokens), **Figma** (file or sync), **Both**, or **Browser** (nothing in code decides it today).

## Token coverage

Values in the recipe that are literals.

| ID | Item | Current | Opportunity | Kind | Severity |
|---|---|---|---|---|---|
| T1 | Border width | `border: 1px solid …` is a literal. Figma stroke weight is set to 1 by hand. (Button has the same gap at 2px.) | Add a `border-width-1` base token and an `input-border-width` component token. Figma can bind stroke weight. | Code | Med |
| T2 | Focus ring width | `boxShadow: 0 0 0 3px …` is a literal, in both the focus and invalid-focus rules. The Figma ring radius (9 = 6 + 3) is derived by hand. | Use the shared `focus-ring-width` token proposed for Button (T4 there), so Button and Input rings come from one place. | Code | Med |
| T3 | Disabled opacity | `opacity: 0.5` is a literal. It fades the whole input, including the placeholder, which is already low contrast (see questions). | Add a semantic `opacity-disabled` token shared by all components, or replace opacity with disabled color tokens (`input-bg-disabled`, `input-color-disabled`) so text keeps a known contrast. | Both | Med |
| T4 | Transition | `150ms ease` is a literal. | Add motion tokens (`duration-fast`, `easing-standard`), shared with Button. There is nothing to bind in Figma. | Code | Low |

## Decided by the browser or Chakra

Things nothing in code sets, so the browser fills them in. Measured in Storybook.

| ID | Item | Current | Opportunity | Kind | Severity |
|---|---|---|---|---|---|
| B1 | Input overflows its container | The input has `box-sizing: content-box` (no reset, see Button B3), so `width: 100%` plus 24px padding and 2px border makes it 346px wide in a 320px container. In the Default story the page scrolls sideways (1018px input in a 992px column). | Add `boxSizing: "border-box"` to the recipe now, and a global border-box reset when the Chakra-defaults decision (Button B3) is made. | Code | High |
| B2 | Long text is cut off hard | A native input keeps one line and clips overflow with no ellipsis (`text-overflow: clip`). Figma mirrors this: the text sits in a clipping frame, so the height never changes. | Add `textOverflow: "ellipsis"` to the recipe (browsers show it while the input isn't focused). Then set `layout.overflow` to `ellipsis` in `docs/figma/input.spec.json` and rebuild. See the overflow options. | Code | Med |
| B3 | Font family | No font-family token exists. Inputs render in Arial 400, the browser default, and other browsers may differ. | Same fix as Button B1: add `font-family-body` and `input-font-family`, then switch the `Input` text style. | Browser | High |
| B4 | Line height | Not set, so the browser uses `normal`, which comes from the font's metrics: 18.5px for Arial 16px, so the input is 36.5px tall. A different font changes the height. | Add `input-line-height` (e.g. `line-height-normal`). Height then follows the token, not the font. Figma needs a percentage in the `Input` text style. | Browser | Med |
| B5 | Letter spacing | Not set (`normal`). The Figma text style uses 0%. | Add a `letter-spacing` token if the chosen font needs one. | Browser | Low |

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
| F1 | Half-pixel height | Figma rounds the height of text that grows to fit to whole pixels: 18.5px becomes 18 (Auto) or 19. The input is 36px in Figma and 36.5px in the browser. | Accept. Fixed by B4 if the line-height token gives a whole-pixel line. | Figma | Low |
| F2 | Width: 100% | Figma components need a size, so every variant is 320px (the AllStates story container). Code fills its parent. | In layouts, set instances to Fill container. Nothing to change in code. | Figma | Low |
| F3 | Focus ring frame | `box-shadow: 0 0 0 3px` is drawn as an absolutely positioned ring frame with a hand-set radius (9). | Accept. Bind the stroke width once T2 exists. | Figma | Low |
| F4 | Placeholder vs. value | Code shows the placeholder only while the input is empty. Figma uses a `Content` variant (placeholder \| value), each with its own text property, which doubles the variants (8 → 16). | Accepted on purpose: designers keep a custom placeholder and value through any variant swap. | Figma | Low |

## Repo and sync

Findings outside the Input recipe that affect parity.

| ID | Item | Current | Opportunity | Kind | Severity |
|---|---|---|---|---|---|
| R1 | Placeholder alias drift (still open) | Figma `input/placeholder` still aliases `color/text/disabled`; code uses `color-text-placeholder`. Both resolve to the same gray today, so nothing looks wrong yet. First reported as Button R3. | Re-point `input/placeholder` to `color/text/placeholder` and add an alias-parity check to token sync. | Figma | Med |
| R2 | Variable scopes (still open) | All `input/*` variables are "all scopes". First reported as Button F3. | Scope them as proposed in the Button report. | Figma | Low |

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

1. Fix B1: add `boxSizing: "border-box"` to the recipe so the input fits its container.
2. Fix B2: add `textOverflow: "ellipsis"` to the recipe, then set `layout.overflow` to `ellipsis` in the spec and rebuild.
3. Fix A2 and A3 in the recipe: a transparent outline for forced colors, and `:hover:not(:disabled)`.
4. Re-point `input/placeholder` in Figma (R1).
5. Add `border-width-1`, `focus-ring-width` and `opacity-disabled` tokens (T1–T3), shared with Button, and bind them in Figma.
6. Decide on a font family and line height (B3, B4) for Button and Input together.
7. Decide on icon support (A1) and build it in code before adding `Icon start` / `Icon end` in Figma.

_Generated from `docs/gaps/input.gaps.json`. Edit the JSON and regenerate; the Figma report is built from the same file._
