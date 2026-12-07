# Button: Figma parity and gap report

- **Date:** 2026-12-06
- **Source:** `src/components/Button/recipe.ts`
- **Figma:** Chakra <> Github Sync → page "Button v2" → Button (72 variants)
- **Status:** SF Pro Text; md 36px; heights match Storybook

The Figma Button is bound to variables throughout and now renders in SF Pro Text, like Storybook on macOS. Size md is a fixed 36px bound to `control-height/md`, shared with Input. Closed by the global CSS reset (PR #38) and the Figma sync on 2026-12-06: B1 font family, B2 font weight (a real Semibold now), B3 Chakra defaults (decided: our own reset in `globalCss`), B4 letter spacing (replaced by F4), T3 line-height literal (now `line-height-set-solid`) and R2 the 18px root font (starter `index.css` deleted). Still open: border, focus-ring and active-state tokens, variable scopes, alias drift, and the builder's missing height rule.

**17 gaps.** By where the fix lives: Code 9 · Figma 6 · Both 2 · Browser 0. By severity: High 0 · Med 9 · Low 8.

_Kind_ says where the fix lives: **Code** (recipe or tokens), **Figma** (file or sync), **Both**, or **Browser** (nothing in code decides it today).

## Token coverage

Values in the recipe that are literals, or that skip the component token layer.

| ID | Item | Current | Opportunity | Kind | Severity |
|---|---|---|---|---|---|
| T1 | Border width | `border: 2px solid transparent` is a literal. Figma stroke weight is set to 2 by hand. | Add a `border-width-2` base token and a `button-border-width` component token. Figma can bind stroke weight. | Code | Med |
| T2 | Gap | `gap: var(--ds-space-2)` uses a base token directly, skipping the component layer. | Add `button-gap`. Needed once icons exist. | Code | Low |
| T4 | Focus ring width and offset | `outline: 2px` and `outlineOffset: 2px` are literals. The Figma ring radius (10) is derived by hand. | Add semantic `focus-ring-width` and `focus-ring-offset` tokens, shared with Input. | Code | Low |
| T5 | Secondary and Ghost hover | Both use the semantic `color-action-primary-subtle` directly. There is no button token. | Add `button-bg-secondary-hover` and `button-bg-ghost-hover`, so the variants can diverge later. | Code | Med |
| T6 | Active state | Primary uses a color token. Danger uses the hover color at 90% opacity. Secondary and Ghost use the subtle color at 80%. Opacity also fades the label and border. | Add `color-danger-active` and `button-bg-*-active` tokens, and drop the opacity. One pattern for all variants, and labels keep their contrast. | Both | Med |
| T7 | Transparent fills | `transparent` is a literal for Secondary and Ghost backgrounds and for every unused border. | Fine as-is. Optionally add a `color-transparent` token so audits read as fully tokenized. | Code | Low |
| T8 | Transition | `150ms ease` is a literal. | Add motion tokens (`duration-fast`, `easing-standard`). There is nothing to bind in Figma. | Code | Low |
| T9 | Height and line height skip the component layer | md uses `control-height-md` and every size uses `line-height-set-solid`, both base tokens, with no `button-*` token in between. sm and lg have no height token and hug their padding (26px, 46px). | Settle the control sizing scale in #37 (sm and lg heights, base or semantic layer), then decide whether Button needs its own `button-height-*` tokens. | Code | Low |

## Figma limits

Places where Figma can't represent what code does one-to-one.

| ID | Item | Current | Opportunity | Kind | Severity |
|---|---|---|---|---|---|
| F1 | Unitless line-height variables | `line-height/*` are number variables (1, 1.25, 1.5…). Figma reads a bound number as pixels, so they can't be bound. `line-height/set-solid` was added on 2026-12-06 as a reference variable; the `Button/*` text styles carry it as 100%. | Sync rule, now followed: unitless line-height tokens are synced as reference variables and reach text styles as percentages. | Figma | Med |
| F2 | Focus outline | Figma has no outline-offset. The ring is an absolutely positioned frame with a hand-set radius. | Accept as an approximation. Bind its width and offset once T4 exists. | Figma | Low |
| F3 | Variable scopes | All 149 variables are set to "all scopes" (the 12 added for the reset too), so padding variables show up in color pickers, and so on. | Scope them: padding and gap to Gap, radius to Corner radius, font size to Font size, background colors to Fill, text colors to Text fill, border colors to Stroke. | Figma | Med |
| F4 | SF tracking makes Figma labels wider | Storybook renders `system-ui`, and macOS adjusts SF's letter spacing by size; Figma names SF Pro Text/Display and applies no adjustment. Measured on a 51-character line, browser vs Figma: Small 37.2 vs 38, Medium 60.9 vs 63, Large 47.8 vs 51px. The text styles would need −0.97% (sm), −1.85% (md) and −2.59% (lg). Heights are unaffected. | Decided 2026-12-06: leave letter spacing at 0 and log it. Not a code token: the browser applies it automatically, so a CSS letter-spacing would apply it twice. If exact widths matter, set the measured percentages in the `Button/*` text styles. | Figma | Med |
| F5 | Font family is named, not bound to a variable | Figma can bind a text style's font family to a STRING variable, and `font-family/sans` ("SF Pro"), `font-family/body` and `font-family/heading` exist, but the text styles name SF Pro Text (below 20px) or SF Pro Display (20px and above) directly. A bound style takes the variable's family name, so binding would replace Text/Display with the variable "SF Pro" family. Splitting the variables (body = Text, heading = Display) wouldn't match code: both alias `font-family-sans`, nothing uses `font-family-heading`, and the Dialog title inherits the body font. Measured on one sentence, "SF Pro" equals Text at 14 and 16px and moves towards Display as size grows (20px Semibold: Text 535, SF Pro 521, Display 476, browser `system-ui` 498), which is closer to macOS's continuous optical sizing than the hard switch at 20px. | Decided 2026-12-06: keep SF Pro Text/Display, unbound. Revisit if the product font changes or one variable should drive every style: bind all text styles to `font-family/body`, accept "SF Pro" in the font picker, and remeasure F4. | Figma | Low |

## Repo and sync

Findings outside the Button recipe that affect parity.

| ID | Item | Current | Opportunity | Kind | Severity |
|---|---|---|---|---|---|
| R1 | App doesn't load tokens | `src/main.tsx` never imports `build/css/tokens.css`. Only Storybook does, so in the app every `var(--ds-*)` is undefined. | Import the tokens in `main.tsx`. | Code | Med |
| R3 | Alias drift | `dialog/overlay` points to `surface/default` (white), but code uses `surface/overlay` (near-black). `input/placeholder` points to `text/disabled`, but code uses `text/placeholder`. | Re-point both in Figma and add an alias-parity check to token sync. | Figma | Med |
| R4 | Name mismatches | Code `button-focus-ring-color` is Figma `button/focus-ring`, and `card-border-color` is `card/border`. | Sync matches by ID, so this is safe. Align the names so they can be mapped mechanically. | Both | Low |
| R5 | Builder has no height rule | `plan.mjs` reports `height: var(--ds-control-height-md)` as unmapped, so a rebuild would drop md's fixed 36px. The height and its `control-height/md` binding were set by hand on 2026-12-06. | Add a height rule to `plan.mjs` and `build-component.js` (fixed height, bound to the token's variable) and to `reference/css-to-figma.md`, then run the rebuild check. | Code | Med |

## Design questions

- **Danger focus ring is blue.** The recipe has one focus-ring color, so a red Danger button gets a blue ring. Intentional, or should Danger get its own ring color?
- **Disabled looks the same for every variant.** Secondary loses its border and Ghost gains a gray background it never has when enabled. Keep one disabled look, or make it per variant?
- **Secondary focus ring hugs its border.** The 2px offset ring sits close to Secondary's 2px blue border and reads as one thick border. Consider a larger offset or a contrasting ring.
- **Active fades the label.** The opacity-based active states (Secondary, Ghost, Danger) lower label contrast while pressed. See T6.

## Loading state: avoiding the width jump

When loading starts the button drops its children and shows `loadingText` (default "Loading…"), so its width changes. A "dude" button is 74px wide and "Loading…" is 114px (measured in Storybook), a 40px jump that shifts anything beside it.

1. **Overlay a spinner, keep the label** _(recommended)_: Hide the label's text but keep its space, and put a spinner centered on top. Width never changes. `loadingText` becomes an accessible label for screen readers. Chakra's built-in Button works this way. Needs a spinner and a `button-spinner-size` token.
2. **Spinner next to the label**: Show a spinner before the label and keep the text. The button grows by the icon width plus the gap, a small and predictable jump. Builds on icon sizing.
3. **Keep loadingText, lock the width**: Measure the width before loading starts and set it as a minimum. That stops the jump, but long loading text gets cramped and short text leaves empty space.

## Next steps

1. Add the missing button tokens (T1, T2, T4–T6), sync them, and re-run the builder to bind them.
2. Add a height rule to the builder (R5) before the next rebuild, so md keeps its 36px.
3. Settle the control sizing scale (#37, T9).
4. Scope all Figma variables (F3).
5. Fix the alias drift in Figma (R3).
6. Import the tokens in the app (R1).
7. Redesign the loading state (recommended: overlay spinner).
8. Add icon support in code: size `& svg` per button size with `button-icon-size-*` tokens, then add the `Icon start` and `Icon end` props in Figma.

_Generated from `docs/gaps/button.gaps.json`. Edit the JSON and regenerate; the Figma report is built from the same file._
