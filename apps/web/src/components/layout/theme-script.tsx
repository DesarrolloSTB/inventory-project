import { UI_STORE_KEY } from "@/stores/ui-store";

/**
 * Runs before React hydrates and sets the `.dark` class from the saved
 * preference (or the OS setting), so a reload never flashes the wrong theme.
 */
const script = `(function(){try{var t="system";var s=localStorage.getItem(${JSON.stringify(
  UI_STORE_KEY,
)});if(s){var p=JSON.parse(s);if(p&&p.state&&p.state.theme)t=p.state.theme}var d=t==="dark"||(t==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light"}catch(e){}})();`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
