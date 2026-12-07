import { defineSlotRecipe } from "@chakra-ui/react";
import { dialogAnatomy } from "@chakra-ui/react/anatomy";

// Registered under Chakra's own "dialog" key (see system.ts) so Chakra's
// Dialog parts pick it up. Chakra's defaultConfig isn't loaded, so this
// recipe is the only styling those parts receive.
//
// --layer-index is set by Chakra/Zag on stacked dialogs, so a dialog opened
// from another dialog sits above it.
//
// Animations: Chakra keeps the dialog mounted until its closing animation
// ends, so every animationName used here must exist in system.ts keyframes,
// or closing would never finish. Reduced motion keeps the fade but drops
// the movement.
const enter = { animationDuration: "200ms", animationTimingFunction: "cubic-bezier(0.2, 0, 0, 1)" };
const exit = { animationDuration: "150ms", animationTimingFunction: "cubic-bezier(0.3, 0, 1, 1)" };

export const dialogRecipe = defineSlotRecipe({
  slots: dialogAnatomy.keys(),
  className: "ds-dialog",
  base: {
    backdrop: {
      position: "fixed",
      inset: "0",
      backgroundColor: "var(--ds-dialog-overlay-bg)",
      opacity: 0.5,
      zIndex: "calc(var(--ds-dialog-z-index) + var(--layer-index, 0))",
      "&[data-state=open]": { animationName: "ds-fade-in", ...enter },
      "&[data-state=closed]": { animationName: "ds-fade-out", ...exit },
    },
    positioner: {
      position: "fixed",
      inset: "0",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "var(--ds-space-4)",
      overscrollBehaviorY: "none",
      zIndex: "calc(var(--ds-dialog-z-index) + var(--layer-index, 0))",
    },
    content: {
      position: "relative",
      display: "flex",
      flexDirection: "column",
      width: "100%",
      maxHeight: "100%",
      backgroundColor: "var(--ds-dialog-bg)",
      borderRadius: "var(--ds-dialog-border-radius)",
      padding: "var(--ds-dialog-padding)",
      boxShadow: "var(--ds-dialog-shadow)",
      outline: "none",
      "&[data-state=open]": { animationName: "ds-dialog-in", ...enter },
      "&[data-state=closed]": { animationName: "ds-dialog-out", ...exit },
      "@media (prefers-reduced-motion: reduce)": {
        "&[data-state=open]": { animationName: "ds-fade-in" },
        "&[data-state=closed]": { animationName: "ds-fade-out" },
      },
    },
    header: {
      flexShrink: 0,
      marginBottom: "var(--ds-space-4)",
      // Keep the title clear of the close button.
      paddingRight: "var(--ds-space-8)",
    },
    title: {
      margin: 0,
      fontSize: "var(--ds-font-size-xl)",
      lineHeight: "var(--ds-line-height-heading)",
      fontWeight: "var(--ds-font-weight-semibold)",
      color: "var(--ds-color-text-primary)",
      // Focused programmatically (initialFocus="heading") to orient the
      // user; it isn't interactive, so no focus ring.
      "&:focus": { outline: "none" },
    },
    closeTrigger: {
      position: "absolute",
      top: "var(--ds-space-3)",
      right: "var(--ds-space-3)",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: "var(--ds-space-8)",
      height: "var(--ds-space-8)",
      padding: 0,
      border: "none",
      borderRadius: "var(--ds-border-radius-md)",
      backgroundColor: "transparent",
      color: "var(--ds-color-text-secondary)",
      cursor: "pointer",
      "&:hover": {
        backgroundColor: "var(--ds-color-surface-muted)",
        color: "var(--ds-color-text-primary)",
      },
      "&:focus-visible": {
        outline: "2px solid var(--ds-color-border-focus)",
        outlineOffset: "2px",
      },
    },
    body: {
      flex: "1",
      minHeight: 0,
      overflowY: "auto",
      // The body owns spacing between its content (Dialog gap A2).
      display: "flex",
      flexDirection: "column",
      gap: "var(--ds-dialog-body-gap)",
      fontSize: "var(--ds-font-size-body)",
      lineHeight: "var(--ds-line-height-body)",
      color: "var(--ds-color-text-secondary)",
    },
    footer: {
      flexShrink: 0,
      display: "flex",
      alignItems: "center",
      justifyContent: "flex-end",
      gap: "var(--ds-space-3)",
      paddingTop: "var(--ds-space-6)",
    },
  },
  variants: {
    // sm/md/lg cap the width and shrink to fit small screens (the
    // positioner keeps a margin). full covers the whole viewport.
    size: {
      sm: { content: { maxWidth: "var(--ds-dialog-max-width-sm)" } },
      md: { content: { maxWidth: "var(--ds-dialog-max-width-md)" } },
      lg: { content: { maxWidth: "var(--ds-dialog-max-width-lg)" } },
      full: {
        positioner: { padding: 0 },
        content: {
          maxWidth: "100%",
          height: "100%",
          borderRadius: 0,
          boxShadow: "none",
        },
      },
    },
  },
  defaultVariants: {
    size: "md",
  },
});
