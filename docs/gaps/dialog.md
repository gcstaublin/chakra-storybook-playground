# Dialog: Figma parity and gap report

- **Date:** 2026-12-05
- **Source:** `src/components/Dialog/recipe.ts`
- **Figma:** Chakra <> Github Sync → page "Dialog" → Dialog (4 variants)
- **Status:** Built: 4 sizes, 2 slots; 4 literals; within 1px of Storybook

The Figma Dialog is a container that matches code: a locked header (`Show header`, `title`), a `children` body slot defaulting to `_Dialog/Body`, a `footer` slot defaulting to two Buttons (`Show footer`), and an always-shown close button. Sizes use a max width bound to new `dialog/max-width-*` variables, so instances shrink but never grow past code's cap. The biggest gaps: text renders in the browser's default Times, body text runs under the close button when there's no title, Figma's `dialog/overlay` still points at white, and spacing inside the body needs a code-side decision.

**25 gaps.** By where the fix lives: Code 9 · Figma 10 · Both 3 · Browser 3. By severity: High 2 · Med 10 · Low 13.

_Kind_ says where the fix lives: **Code** (recipe or tokens), **Figma** (file or sync), **Both**, or **Browser** (nothing in code decides it today).

## Token coverage

Values in the recipe that are literals, or that skip the component token layer.

| ID | Item | Current | Opportunity | Kind | Severity |
|---|---|---|---|---|---|
| T1 | Shadow | `dialog-shadow` has no Figma variable, `shadow/lg` is a STRING variable and the file has no effect styles. Figma can't bind effects to variables, so the two drop shadows (0 10 15 −3 and 0 4 6 −4, black 10%) are literal effects. | Have token sync create effect styles from shadow tokens. `build-dialog.js` already uses an effect style named `shadow/lg` when one exists. | Both | Med |
| T2 | Backdrop opacity | `opacity: 0.5` on the backdrop is a literal. | Add `dialog-overlay-opacity` (or a semantic `opacity-overlay`), or bake the alpha into an overlay color token. Figma can bind layer opacity to a number variable. | Code | Med |
| T3 | Motion | Durations (200ms in, 150ms out) and easings (`cubic-bezier(0.2, 0, 0, 1)`, `cubic-bezier(0.3, 0, 1, 1)`) are literals. | Add motion tokens, shared with Button and Input T4. Nothing to bind in Figma components. | Code | Low |
| T4 | Parts skip the component layer | Only content uses `dialog-*` tokens. Title (`font-size-xl`, `font-weight-semibold`, `color-text-primary`), body color (`color-text-secondary`), header and footer spacing (`space-4`, `space-6`, `space-8`, `space-3`) and the positioner margin (`space-4`) use base or semantic tokens directly. | Add component tokens where the dialog should be able to diverge, at least `dialog-title-font-size`, `dialog-title-color`, `dialog-body-color`, `dialog-footer-gap`. | Code | Low |
| T5 | Close button tokens | Size (`space-8`), position (`space-3`), radius, hover fill and icon colors are base or semantic. The 16px icon and 1.75 stroke are literals in Dialog.tsx. | Leave until the close button becomes an IconButton (A3). | Code | Low |
| T6 | z-index | `dialog-z-index` has no Figma variable. It isn't visual. | None needed. | Code | Low |

## Decided by the browser or Chakra

Things nothing in code sets, so the browser fills them in. Measured in Storybook (all five Dialog stories, 1024 × 768).

| ID | Item | Current | Opportunity | Kind | Severity |
|---|---|---|---|---|---|
| B1 | Font family | Nothing sets a font on the dialog or page, so the title and body render in the browser default serif (Times; the 600 title as Times Bold) while footer buttons render in Arial. Figma mirrors it with Times New Roman in `Dialog/Title` and `Dialog/Body`. | Same fix as Button B1 and Input B3: add `font-family-body`, apply it globally or on the dialog content, then switch both text styles. | Browser | High |
| B2 | Line height | Not set, so `normal`: 23px for the 20px title, 18.5px per body line. Figma Auto rounds body lines to 18px: sm is 199 vs 200, md and lg 181 vs 181.5, no-title md 142 vs 142.5. | Add title and body line-height tokens (or a global body line height), then use percentage line heights in the text styles. | Browser | Med |
| B3 | Body text size and weight | The body inherits 16px / 400 from the page; the recipe sets neither. `Dialog/Body` is bound to `font-size-md` and `font-weight-normal` because they match what renders. | Set them on the body part so Figma's binding reflects code, not a coincidence. | Browser | Low |

## Component API

What the component can and can't do, found while mapping it to Figma props and slots.

| ID | Item | Current | Opportunity | Kind | Severity |
|---|---|---|---|---|---|
| A1 | No-title body runs under the close button | The header reserves `space-8` on the right for the ×, but with no title there's no header. In the NoTitle story the text line ends at x 524 and the close button starts at x 516 (8px overlap, rows y 32–44). Figma shows the same with `Show header` off. | See the no-title options. Not changed in this PR. | Code | Med |
| A2 | Spacing inside the body | The body sets no spacing. Only the description has a margin: 16px (`space-4`) when content follows it, 0 when it's last. Other content brings its own (8px label margin in Form, 16px paragraph margins in LongContent). Figma's `children` slot has no gap, so content added under the default message sits flush against it. | Decide in code who owns spacing between body content (the body as a gap, the description, or the content), then mirror it in the slot. Deliberately not solved in Figma until then. | Code | Med |
| A3 | Bespoke close button | The × is a styled `Dialog.CloseTrigger` with an inline SVG, always rendered, with no prop to hide or replace it. Figma has a private `_Dialog/Close` set (Default, Hover, Focus) instanced in every size. | Build IconButton, use it for the close trigger, build it in Figma, then swap the `_Dialog/Close` instance and delete the private set. | Both | Med |
| A4 | Input overflows the body | In the Form story the Input is 522px wide in a 496px body (Input B1: content-box with width 100%). The body scrolls sideways (`overflow-y: auto` makes overflow-x auto too) and the input's right edge is cut off. | Fix Input B1 (`boxSizing: border-box`); the Dialog needs no change. | Code | Med |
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

## Repo and sync

Drift, tooling and anything else found along the way.

| ID | Item | Current | Opportunity | Kind | Severity |
|---|---|---|---|---|---|
| R1 | dialog/overlay alias drift | Still open from Button R3: Figma `dialog/overlay` aliases `color/surface/default` (white), but code's `dialog-overlay-bg` is `{color-surface-overlay}` (near-black). Nothing in the Dialog set uses it yet, so it only bites once the backdrop is drawn (F2). | Re-point `dialog/overlay` to `color/surface/overlay` (VariableID:1:81) and add an alias-parity check to token sync. | Figma | High |
| R2 | Planner and builder don't handle containers | `extract-manifest.mjs` now reads slot recipes, but `plan.mjs` and `build-component.js` are one-box only. Dialog uses Dialog-specific scripts (`figma/build-dialog.js`, `figma/dialog-add-sizes.js`) driven by the spec. | Design a container builder (a structure tree in the spec) from two real examples: this Dialog and Card once it's rebuilt on Chakra's Card parts. | Code | Med |
| R3 | Builder doesn't create slots yet | The `children` and `footer` slots were made by hand on md. The plugin API can create them (tested 2026-12-05: `addComponentProperty(name, "SLOT", "")`, then `componentPropertyReferences = { slotContentId }` on the frame, and `editComponentProperty` for preferred values), but `build-dialog.js` doesn't yet, so a full rebuild would lose them. Adding variants keeps them: Figma copies property links; the plugin's `clone()` doesn't, and `dialog-add-sizes.js` re-links them. | Have `build-dialog.js` create both slots, with `_Dialog/Body` as the body slot's preferred value, so a full rebuild needs no hand work. Inside one plugin script the raw API above does it; figma-console's components toolset also has `figma_add_slot_property` (frame → slot), `figma_create_slot` and `figma_get_slots`, which suit a builder that runs as separate steps. Carry it into the container builder (R2). | Figma | Low |
| R4 | Duplicate Button sets | The file has two sets named `Button`: the old one on page Button (`Variant`, `Size`) and the rebuilt one on Button v2 (`variant`, `size`). The builder picks the rebuilt one by its prop names. | Rename or archive the old set (and the `Cool dude` test set) so search and instance swap find one Button. | Figma | Low |
| R5 | New max-width variables | Created `dialog/max-width-sm\|md\|lg` (400, 560, 800) in the Component collection and wrote their IDs into `src/tokens/component.json`. | None; listed so the token change is visible in review. | Both | Low |

## Design questions

- **Is Times intended?.** Almost certainly not: no font is set anywhere, so dialogs mix Times text with Arial buttons. Figma mirrors it so the gap stays visible (B1).
- **Who owns spacing in the body?.** Today only the description has a margin, and everything else spaces itself. A body gap would be simpler to mirror in Figma, but changes how existing content is spaced (A2).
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
2. Code: decide who owns spacing in the body (A2), then mirror it in the `children` slot.
3. Code: pad the body when there's no header (A1, first option).
4. Code: add a body font-family token and apply it (B1), then switch the Dialog text styles.
5. Code: fix Input B1 (border-box), which also fixes the Form dialog (A4).
6. Tokens: overlay opacity (T2), motion (T3); token sync: effect styles from shadow tokens (T1).
7. Later: IconButton for the close button (A3); container builder from Dialog and the rebuilt Card (R2).

_Generated from `docs/gaps/dialog.gaps.json`. Edit the JSON and regenerate; the Figma report is built from the same file._
