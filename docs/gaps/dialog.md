# Dialog: Figma parity and gap report

- **Date:** 2026-12-06
- **Source:** `src/components/Dialog/recipe.ts`
- **Figma:** Chakra <> Github Sync → page "Dialog" → Dialog (4 variants)
- **Status:** 4 sizes, 2 slots; SF Pro; matches Storybook

The Figma Dialog is a container that matches code: a locked header (`Show header`, `title`), a `children` body slot defaulting to `_Dialog/Body`, a `footer` slot defaulting to two Buttons (`Show footer`), and an always-shown close button. Text is SF Pro (Display for the 20px title, Text for the body) with code's line heights, and the body slot spaces its content with a 16px gap bound to `dialog/body-gap`. Closed by the global CSS reset (PR #38) and the Figma sync on 2026-12-06: B1 font family, B2 line height (title 25px, body lines 24px; sm 400 × 213 matches exactly), B3 body text size (now `font-size-body`), A2 spacing inside the body (the body owns it with a gap) and A4 the Form dialog's Input overflow (496px in a 496px body). Still open: body text can run under the close button when there's no title, Figma's `dialog/overlay` still points at white, and the shadow, opacity and motion tokens.

**23 gaps.** By where the fix lives: Code 7 · Figma 11 · Both 4 · Browser 1. By severity: High 1 · Med 7 · Low 15.

_Kind_ says where the fix lives: **Code** (recipe or tokens), **Figma** (file or sync), **Both**, or **Browser** (nothing in code decides it today).

## Token coverage

Values in the recipe that are literals, or that skip the component token layer.

| ID | Item | Current | Opportunity | Kind | Severity |
|---|---|---|---|---|---|
| T1 | Shadow | `dialog-shadow` has no Figma variable, `shadow/lg` is a STRING variable and the file has no effect styles. Figma can't bind effects to variables, so the two drop shadows (0 10 15 −3 and 0 4 6 −4, black 10%) are literal effects. | Have token sync create effect styles from shadow tokens. `build-dialog.js` already uses an effect style named `shadow/lg` when one exists. | Both | Med |
| T2 | Backdrop opacity | `opacity: 0.5` on the backdrop is a literal. | Add `dialog-overlay-opacity` (or a semantic `opacity-overlay`), or bake the alpha into an overlay color token. Figma can bind layer opacity to a number variable. | Code | Med |
| T3 | Motion | Durations (200ms in, 150ms out) and easings (`cubic-bezier(0.2, 0, 0, 1)`, `cubic-bezier(0.3, 0, 1, 1)`) are literals. | Add motion tokens, shared with Button and Input T4. Nothing to bind in Figma components. | Code | Low |
| T4 | Parts skip the component layer | Content and body spacing (`dialog-body-gap`) use `dialog-*` tokens. Title (`font-size-xl`, `font-weight-semibold`, `line-height-heading`, `color-text-primary`), body text (`font-size-body`, `line-height-body`, `color-text-secondary`), header and footer spacing (`space-4`, `space-6`, `space-8`, `space-3`) and the positioner margin (`space-4`) use base or semantic tokens directly. | Add component tokens where the dialog should be able to diverge, at least `dialog-title-font-size`, `dialog-title-color`, `dialog-body-color`, `dialog-footer-gap`. | Code | Low |
| T5 | Close button tokens | Size (`space-8`), position (`space-3`), radius, hover fill and icon colors are base or semantic. The 16px icon and 1.75 stroke are literals in Dialog.tsx. | Leave until the close button becomes an IconButton (A3). | Code | Low |
| T6 | z-index | `dialog-z-index` has no Figma variable. It isn't visual. | None needed. | Code | Low |

## Decided by the browser or Chakra

Things nothing in code sets, so the browser fills them in. Measured in Storybook (1024 × 768).

| ID | Item | Current | Opportunity | Kind | Severity |
|---|---|---|---|---|---|
| B4 | Body weight is inherited | The body part now sets its size and line height, but not its weight: 400 comes from the page. `Dialog/Body` binds `font-weight-normal` because it matches what renders. | Accept, or set `fontWeight: var(--ds-font-weight-normal)` on the body so the binding reflects code. | Browser | Low |

## Component API

What the component can and can't do, found while mapping it to Figma props and slots.

| ID | Item | Current | Opportunity | Kind | Severity |
|---|---|---|---|---|---|
| A1 | No-title body runs under the close button | The header reserves `space-8` on the right for the ×, but with no title there's no header, so the body runs the full width, under the close button. In the NoTitle story (md, positions relative to the dialog) the body reaches x 528 and the × covers x 516–548, y 12–44; the first text line (y 35–54) happens to wrap at x 502, 14px short of it. A longer first word would run under it. Figma shows the same with `Show header` off. | See the no-title options. | Code | Med |
| A3 | Bespoke close button | The × is a styled `Dialog.CloseTrigger` with an inline SVG, always rendered, with no prop to hide or replace it. Figma has a private `_Dialog/Close` set (Default, Hover, Focus) instanced in every size. | Build IconButton, use it for the close trigger, build it in Figma, then swap the `_Dialog/Close` instance and delete the private set. | Both | Med |
| A5 | Focus behaviour | `initialFocus` (`first` skips the close button; `heading` focuses the title, which has no ring; `dialog` focuses the container) and `initialFocusRef` (the safe action in confirmations) can't be shown in a static component. | Add a Dev Mode annotation per pattern (confirm: Cancel; form: first field; long content: heading). Keep the rules in the Storybook docs. | Figma | Med |
| A6 | alertdialog needs a description | Code's types require `description` when `role="alertdialog"`. Figma can't enforce it: the body slot can hold anything, and role isn't a Figma prop. | Say it in the usage docs. A `role` prop would add variants without changing the look. | Figma | Low |

## Figma limits

Things Figma components can't express.

| ID | Item | Current | Opportunity | Kind | Severity |
|---|---|---|---|---|---|
| F1 | Open and close animation | Content uses `ds-dialog-in` (200ms) and `ds-dialog-out` (150ms); the backdrop fades with `ds-fade-in`/`ds-fade-out`. Reduced motion keeps the fade but drops the movement. Only the open state is drawn. | Leave motion to code and Storybook, or a Smart Animate prototype quoting the motion tokens (T3). | Figma | Med |
| F2 | Backdrop and positioner aren't drawn | Both are viewport-sized layers behind the dialog (near-black at 50%, 16px margin around the dialog), so they're not in the set. | Add a `Dialog/Overlay` component once `dialog/overlay` is fixed (R1), so screens can show the dialog in context. | Figma | Low |
| F3 | Narrow screens | Code shrinks the dialog on screens narrower than max-width + 32px. Figma instances can be resized narrower (max width stops them growing), but nothing does it automatically. | Resize instances in small-screen mockups. | Figma | Low |
| F4 | Literal positions and ring | The close button sits at top 12, right 12 (`space-3`) as absolute x/y, which Figma can't bind. The focus ring radius (10 = 6 + 2 + 2) is an expression. full is a literal 1024 × 768 with radius 0. | Accept; the scripts recompute them. | Figma | Low |
| F5 | Body scrolling | In code the dialog caps at the viewport height minus 32px and the body scrolls with header and footer pinned (LongContent: 1060px of content in a 573px body). Figma components grow instead. | For tall content, fix the instance height and turn on vertical scrolling for the body in prototypes. | Figma | Low |
| F6 | SF tracking changes text widths | Storybook renders `system-ui`, and macOS adjusts SF's letter spacing by size; Figma names SF Pro Text/Display and applies no adjustment. Measured on a 51-character line, browser vs Figma: the 16px body is about 2% wider in Figma and the 20px title about 2.2% narrower (macOS spaces it more loosely than static SF Pro Display). Footer buttons are 2–3px wider (Cancel 90 vs 88.1, Confirm 100 vs 97.1). Heights match, and the default description wraps the same in every size, but text near a line break can wrap differently. | Decided 2026-12-06: leave letter spacing at 0 and log it (see Button F4). `Dialog/Title` (SF Pro Display) and `Dialog/Body` (SF Pro Text) name their families rather than binding `font-family/body`; see Button F5 for why. | Figma | Low |

## Repo and sync

Drift, tooling and anything else found along the way.

| ID | Item | Current | Opportunity | Kind | Severity |
|---|---|---|---|---|---|
| R1 | dialog/overlay alias drift | Still open from Button R3: Figma `dialog/overlay` aliases `color/surface/default` (white), but code's `dialog-overlay-bg` is `{color-surface-overlay}` (near-black). Nothing in the Dialog set uses it yet, so it only bites once the backdrop is drawn (F2). | Re-point `dialog/overlay` to `color/surface/overlay` (VariableID:1:81) and add an alias-parity check to token sync. | Figma | High |
| R2 | Planner and builder don't handle containers | `extract-manifest.mjs` now reads slot recipes, but `plan.mjs` and `build-component.js` are one-box only. Dialog uses Dialog-specific scripts (`figma/build-dialog.js`, `figma/dialog-add-sizes.js`) driven by the spec. | Design a container builder (a structure tree in the spec) from two real examples: this Dialog and Card once it's rebuilt on Chakra's Card parts. | Code | Med |
| R3 | Builder doesn't create slots yet | The `children` and `footer` slots were made by hand on md. The plugin API can create them (tested 2026-12-05: `addComponentProperty(name, "SLOT", "")`, then `componentPropertyReferences = { slotContentId }` on the frame, and `editComponentProperty` for preferred values), but `build-dialog.js` doesn't yet, so a full rebuild would lose them. Adding variants keeps them: Figma copies property links; the plugin's `clone()` doesn't, and `dialog-add-sizes.js` re-links them. | Have `build-dialog.js` create both slots, with `_Dialog/Body` as the body slot's preferred value, so a full rebuild needs no hand work. Inside one plugin script the raw API above does it; figma-console's components toolset also has `figma_add_slot_property` (frame → slot), `figma_create_slot` and `figma_get_slots`, which suit a builder that runs as separate steps. Carry it into the container builder (R2). | Figma | Low |
| R4 | Duplicate Button sets | The file has two sets named `Button`: the old one on page Button (`Variant`, `Size`) and the rebuilt one on Button v2 (`variant`, `size`). The builder picks the rebuilt one by its prop names. | Rename or archive the old set (and the `Cool dude` test set) so search and instance swap find one Button. | Figma | Low |
| R5 | New max-width variables | Created `dialog/max-width-sm\|md\|lg` (400, 560, 800) in the Component collection and wrote their IDs into `src/tokens/component.json`. | None; listed so the token change is visible in review. | Both | Low |
| R6 | New reset variables | Added `dialog/body-gap` (Component, aliases `space/4`) and the semantic `font-size/body` and `line-height/*` variables, and wrote their IDs into `src/tokens/*.json`. `Dialog/Body` now binds `font-size/body`. | None; listed so the token change is visible in review. | Both | Low |

## Design questions

- **Should no-title dialogs keep the close button?.** With no title, the × sits over the first body line (A1). Either reserve room for it, or let callers hide it when the footer has a Cancel action.

## No-title overlap

Without a header, nothing keeps body text clear of the close button (A1).

1. **Pad the body when it follows the close button** _(recommended)_: In the recipe's body part: `"[data-part=close-trigger] + &": { paddingRight: "var(--ds-space-8)" }`. CSS only; the close trigger is first in the DOM, so it matches only when there's no header. Figma: add `space-8` right padding to the body when `Show header` is off.
2. **Always render the header**: Render an empty header so its padding applies. Adds 16px of empty space above the body.
3. **Pad the whole content top-right**: Reserve the corner on the content. Simple, but narrows everything below it too.

## Close button

The × is bespoke in code and a private set in Figma (A3).

1. **IconButton first, then swap** _(recommended)_: Build IconButton in code, use it in Dialog, build it in Figma, swap the instance in all four sizes.
2. **Keep it bespoke**: Keep `_Dialog/Close` in step with the recipe by hand. Cheap now; drifts once other components need icon buttons.

## Next steps

1. Figma: re-point `dialog/overlay` to `color/surface/overlay` (R1).
2. Code: pad the body when there's no header (A1, first option).
3. Tokens: overlay opacity (T2), motion (T3); token sync: effect styles from shadow tokens (T1).
4. Later: IconButton for the close button (A3); container builder from Dialog and the rebuilt Card (R2).

_Generated from `docs/gaps/dialog.gaps.json`. Edit the JSON and regenerate; the Figma report is built from the same file._
