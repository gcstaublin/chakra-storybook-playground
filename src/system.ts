import { createSystem, defineConfig } from "@chakra-ui/react";
import { buttonRecipe } from "./components/Button/recipe";
import { cardRecipe } from "./components/Card/recipe";
import { inputRecipe } from "./components/Input/recipe";
import { gridRecipe } from "./components/Grid/recipe";
import { dialogRecipe } from "./components/Dialog/recipe";

const config = defineConfig({
  cssVarsPrefix: "ds",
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
