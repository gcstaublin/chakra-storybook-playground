# Button: Figma parity and gap report

- **Date:** 2026-12-05
- **Source:** `src/components/Button/recipe.ts`
- **Figma:** Chakra <> Github Sync → page "Button v2" → Button (72 variants)
- **Status:** Built: all values bound, sizes match Storybook

The Figma Button is rebuilt from the recipe and every value is bound to a variable. The gaps below are where the recipe uses a literal, where the browser decides because nothing in code does, or where Figma can't represent what code does.

**19 gaps.** By where the fix lives: Code 8 · Figma 4 · Both 3 · Browser 4. By severity: High 2 · Med 9 · Low 8.

_Kind_ says where the fix lives: **Code** (recipe or tokens), **Figma** (file or sync), **Both**, or **Browser** (nothing in code decides it today).

## Token coverage

Values in the recipe that are literals, or that skip the component token layer.

| ID | Item | Current | Opportunity | Kind | Severity |
|---|---|---|---|---|---|
| T1 | Border width | `border: 2px solid transparent` is a literal. Figma stroke weight is set to 2 by hand. | Add a `border-width-2` base token and a `button-border-width` component token. Figma can bind stroke weight. | Code | Med |
| T2 | Gap | `gap: var(--ds-space-2)` uses a base token directly, skipping the component layer. | Add `button-gap`. Needed once icons exist. | Code | Low |
| T3 | Line height | `lineHeight: 1` is a literal. The `line-height-*` tokens are never used. | Add `line-height-none: 1` and `button-line-height`. Figma represents it in the `Button/*` text styles as a percentage. | Both | Med |
| T4 | Focus ring width and offset | `outline: 2px` and `outlineOffset: 2px` are literals. The Figma ring radius (10) is derived by hand. | Add semantic `focus-ring-width` and `focus-ring-offset` tokens, shared with Input. | Code | Low |
| T5 | Secondary and Ghost hover | Both use the semantic `color-action-primary-subtle` directly. There is no button token. | Add `button-bg-secondary-hover` and `button-bg-ghost-hover`, so the variants can diverge later. | Code | Med |
| T6 | Active state | Primary uses a color token. Danger uses the hover color at 90% opacity. Secondary and Ghost use the subtle color at 80%. Opacity also fades the label and border. | Add `color-danger-active` and `button-bg-*-active` tokens, and drop the opacity. One pattern for all variants, and labels keep their contrast. | Both | Med |
| T7 | Transparent fills | `transparent` is a literal for Secondary and Ghost backgrounds and for every unused border. | Fine as-is. Optionally add a `color-transparent` token so audits read as fully tokenized. | Code | Low |
| T8 | Transition | `150ms ease` is a literal. | Add motion tokens (`duration-fast`, `easing-standard`). There is nothing to bind in Figma. | Code | Low |

## Decided by the browser or Chakra

Things nothing in code sets, so the browser or Chakra fills them in.

| ID | Item | Current | Opportunity | Kind | Severity |
|---|---|---|---|---|---|
| B1 | Font family | No font-family token exists. Buttons render in Arial, the browser's default button font, and other browsers may differ. | Add `font-family-body` and `button-font-family`. In Figma, switch the three `Button/*` text styles to that family. | Browser | High |
| B2 | Font weight | Code asks for 600. Arial has no 600, so the browser and Figma both fall back to Arial Bold (700). The weight variable is bound in the `Button/*` text styles, but what renders is 700. | Fixed by B1: pick a family with a real 600 weight. The binding is already in place, so the text styles pick it up. | Browser | High |
| B3 | Chakra defaults are off | `createSystem(config)` doesn't load Chakra's `defaultConfig`: no reset CSS, no global styles, no Chakra tokens, no `_icon`/`_hover` shorthands. | Decide on purpose: stay lean and add our own reset and global styles, or adopt `defaultConfig`. Document the choice. | Browser | Med |
| B4 | Letter spacing | Not set, so the browser uses its default (`normal`). Figma text styles use 0%. | Add a `letter-spacing` token if the chosen font needs one. | Browser | Low |

## Figma limits

Places where Figma can't represent what code does one-to-one.

| ID | Item | Current | Opportunity | Kind | Severity |
|---|---|---|---|---|---|
| F1 | Unitless line-height variables | `line-height/*` are number variables (1.25, 1.5…). Figma reads a bound number as pixels, so they can't be bound. | Sync rule: unitless line-height tokens become text styles (percentage), not variables, or are kept as reference only. | Figma | Med |
| F2 | Focus outline | Figma has no outline-offset. The ring is an absolutely positioned frame with a hand-set radius. | Accept as an approximation. Bind its width and offset once T4 exists. | Figma | Low |
| F3 | Variable scopes | All 138 variables are set to "all scopes", so padding variables show up in color pickers, and so on. | Scope them: padding and gap to Gap, radius to Corner radius, font size to Font size, background colors to Fill, text colors to Text fill, border colors to Stroke. | Figma | Med |

## Repo and sync

Findings outside the Button recipe that affect parity.

| ID | Item | Current | Opportunity | Kind | Severity |
|---|---|---|---|---|---|
| R1 | App doesn't load tokens | `src/main.tsx` never imports `build/css/tokens.css`. Only Storybook does, so in the app every `var(--ds-*)` is undefined. | Import the tokens in `main.tsx`. | Code | Med |
| R2 | 18px root font size | `src/index.css` is leftover Vite starter styling (`font: 18px/145%`). Token px values assume 16px. Only affects the app. | Remove the starter styles from `index.css`. | Code | Low |
| R3 | Alias drift | `dialog/overlay` points to `surface/default` (white), but code uses `surface/overlay` (near-black). `input/placeholder` points to `text/disabled`, but code uses `text/placeholder`. | Re-point both in Figma and add an alias-parity check to token sync. | Figma | Med |
| R4 | Name mismatches | Code `button-focus-ring-color` is Figma `button/focus-ring`, and `card-border-color` is `card/border`. | Sync matches by ID, so this is safe. Align the names so they can be mapped mechanically. | Both | Low |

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

1. Choose the product font family (B1, B2), then update the `Button/*` text styles.
2. Add the missing button tokens (T1–T6), sync them, and re-run the builder to bind them.
3. Scope all Figma variables (F3).
4. Fix the alias drift in Figma (R3).
5. Redesign the loading state (recommended: overlay spinner).
6. Add icon support in code: size `& svg` per button size with `button-icon-size-*` tokens, then add the `Icon start` and `Icon end` props in Figma.
7. Turn this process into a reusable skill (recipe → manifest → Figma build → report).

_Generated from `docs/gaps/button.gaps.json`. Edit the JSON and regenerate; the Figma report is built from the same file._
