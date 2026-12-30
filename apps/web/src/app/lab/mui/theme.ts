import { createTheme } from "@mui/material/styles";

/** MUI wants four values for each color. We have two: the color and its text. */
function color(name: string) {
  const main = `var(--${name})`;
  return { main, light: main, dark: main, contrastText: `var(--${name}-foreground)` };
}

/**
 * MUI theme with the project colors (globals.css). `nativeColor` lets the
 * browser mix the colors, so the palette can use our CSS variables. They change
 * with the `.dark` class of <html>, so dark mode needs no second palette.
 */
export const theme = createTheme({
  cssVariables: { nativeColor: true },
  palette: {
    primary: color("primary"),
    error: color("destructive"),
    warning: color("warning"),
    success: color("success"),
    info: color("primary"),
    background: { default: "var(--background)", paper: "var(--card)" },
    text: { primary: "var(--foreground)", secondary: "var(--muted-foreground)" },
    divider: "var(--border)",
  },
  shape: { borderRadius: 8 },
  typography: { fontFamily: "inherit", button: { textTransform: "none" } },
  components: {
    MuiTableCell: {
      styleOverrides: {
        // MUI makes the divider almost white, which is wrong in dark mode.
        root: { borderColor: "var(--border)" },
        head: { backgroundColor: "var(--muted)", color: "var(--muted-foreground)" },
      },
    },
    MuiAlert: {
      styleOverrides: {
        // Same reason: the default background is a light tint of the color.
        root: { backgroundColor: "var(--muted)", color: "var(--foreground)" },
      },
    },
  },
});
