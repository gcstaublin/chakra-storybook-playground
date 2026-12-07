import { createSystem, defineConfig } from "@chakra-ui/react";
import { buttonRecipe } from "./components/Button/recipe";
import { cardRecipe } from "./components/Card/recipe";
import { inputRecipe } from "./components/Input/recipe";
import { gridRecipe } from "./components/Grid/recipe";
import { dialogRecipe } from "./components/Dialog/recipe";

// Chakra's style types leave out the vendor-prefixed font-smoothing
// properties (its own preflight uses them), so they're spread in from
// a separate object, which TypeScript doesn't check property by property.
const fontSmoothing = {
  WebkitFontSmoothing: "antialiased",
  MozOsxFontSmoothing: "grayscale",
};

const config = defineConfig({
  cssVarsPrefix: "ds",
  // Global reset and base styles (issue #30). Chakra puts these in its
  // `base` cascade layer, before `recipes`, so any recipe overrides them.
  // Keys that aren't plain words (spaces, *, :, #, [ ]) must be quoted.
  globalCss: {
    // Width and height include padding and border.
    "*, *::before, *::after": {
      boxSizing: "border-box",
    },
    // Components and layout own spacing. A native <dialog> keeps the
    // margin: auto it centers with (Chakra's Dialog is divs, unaffected).
    "*:not(dialog)": {
      margin: "0",
    },
    // We have no dark tokens: keep scrollbars and native controls light.
    html: {
      colorScheme: "light",
    },
    body: {
      fontFamily: "var(--ds-font-family-body)",
      fontSize: "var(--ds-font-size-body)",
      lineHeight: "var(--ds-line-height-body)",
      color: "var(--ds-color-text-body)",
      backgroundColor: "var(--ds-color-background-page)",
      ...fontSmoothing,
    },
    // Form controls use the surrounding type instead of the browser's.
    "input, button, textarea, select": {
      font: "inherit",
    },
    // Media sits on its own line and never overflows its container.
    "img, picture, video, canvas, svg": {
      display: "block",
      maxInlineSize: "100%",
    },
    // Long words and URLs wrap instead of widening their container.
    "p, h1, h2, h3, h4, h5, h6": {
      overflowWrap: "break-word",
    },
    p: {
      textWrap: "pretty",
    },
    "h1, h2, h3, h4, h5, h6": {
      textWrap: "balance",
    },
    // A component's `display` can't override the hidden attribute.
    "[hidden]": {
      display: "none !important",
    },
    // Portaled layers (Dialog) render in <body>, outside #root, so z-index
    // inside the app can't compete with them.
    "#root": {
      isolation: "isolate",
    },
  },
  theme: {
    // Keyframes with only `from` (or only `to`) animate from/to the
    // element's own resting value, so they work with any final opacity.
    keyframes: {
      "ds-fade-in": { from: { opacity: 0 } },
      "ds-fade-out": { to: { opacity: 0 } },
      "ds-dialog-in": { from: { opacity: 0, transform: "translateY(8px) scale(0.98)" } },
      "ds-dialog-out": { to: { opacity: 0, transform: "scale(0.98)" } },
    },
    recipes: {
      dsButton: buttonRecipe,
      dsCard: cardRecipe,
      dsInput: inputRecipe,
      dsGrid: gridRecipe,
    },
    slotRecipes: {
      // Chakra's own key: its Dialog parts look this recipe up by name.
      dialog: dialogRecipe,
    },
  },
});

export const system = createSystem(config);
