import { defineSlotRecipe } from "@chakra-ui/react";
import { dialogAnatomy } from "@chakra-ui/react/anatomy";

// Registered under Chakra's own "dialog" key (see system.ts) so Chakra's
// Dialog parts pick it up. Chakra's defaultConfig isn't loaded, so this
// recipe is the only styling those parts receive.
//
// --layer-index is set by Chakra/Zag on stacked dialogs, so a dialog opened
// from another dialog sits above it.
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
      // No global reset is loaded, so include padding in maxHeight explicitly.
      boxSizing: "border-box",
      width: "100%",
      maxWidth: "560px",
      maxHeight: "100%",
      backgroundColor: "var(--ds-dialog-bg)",
      borderRadius: "var(--ds-dialog-border-radius)",
      padding: "var(--ds-dialog-padding)",
      boxShadow: "var(--ds-dialog-shadow)",
      outline: "none",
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
      fontWeight: "var(--ds-font-weight-semibold)",
      color: "var(--ds-color-text-primary)",
      // Focused programmatically (initialFocus="heading") to orient the
      // user; it isn't interactive, so no focus ring.
      "&:focus": { outline: "none" },
    },
    description: {
      margin: "0 0 var(--ds-space-4)",
      "&:last-child": { marginBottom: 0 },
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
});
