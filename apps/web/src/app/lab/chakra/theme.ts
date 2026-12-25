import { createSystem, defaultConfig, defineConfig } from "@chakra-ui/react";

/** A Chakra semantic token that reads one of our CSS variables (globals.css). */
function token(name: string) {
  return { value: `var(--${name})` };
}

/** Chakra wants these names for each color that a component can use as `colorPalette`. */
function palette(name: string) {
  return {
    solid: token(name),
    contrast: token(`${name}-foreground`),
    fg: token(name),
    subtle: token("muted"),
    muted: token("muted"),
    emphasized: token("border"),
    focusRing: token("ring"),
  };
}

const config = defineConfig({
  // Isolation: no reset and no global styles, because Tailwind already has them.
  preflight: false,
  theme: {
    tokens: {
      fonts: { heading: { value: "inherit" }, body: { value: "inherit" } },
    },
    // Our variables change with the `.dark` class of <html>, so dark mode needs no extra code.
    semanticTokens: {
      radii: { l1: { value: "4px" }, l2: { value: "8px" }, l3: { value: "12px" } },
      colors: {
        bg: { panel: token("card"), emphasized: token("muted") },
        fg: { DEFAULT: token("foreground"), muted: token("muted-foreground") },
        border: { DEFAULT: token("border") },
        brand: palette("primary"),
        warning: palette("warning"),
        error: palette("destructive"),
      },
    },
  },
});

export const system = createSystem({ ...defaultConfig, globalCss: {} }, config);
