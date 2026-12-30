export type Theme = "day" | "night";

const KEY = "theme";
const root = document.documentElement;

export function currentTheme(): Theme {
  return root.dataset.theme === "night" ? "night" : "day";
}

function remember(theme: Theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Without storage the choice lasts until the next page.
  }
}

function saved(): boolean {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}

/** Changes the theme and tells the page, so that the landscape can move its sun and moon. */
export function setTheme(theme: Theme) {
  root.dataset.theme = theme;
  document.dispatchEvent(new CustomEvent("themechange", { detail: theme }));
}

export function toggleTheme() {
  const theme = currentTheme() === "night" ? "day" : "night";

  remember(theme);
  setTheme(theme);
}

export function startTheme() {
  const button = document.querySelector<HTMLButtonElement>("#theme");
  const system = matchMedia("(prefers-color-scheme: dark)");

  if (!button) return;

  const label = () => {
    button.setAttribute(
      "aria-label",
      currentTheme() === "night" ? "Switch To Day" : "Switch To Night",
    );
  };

  label();
  button.hidden = false;

  button.addEventListener("click", toggleTheme);
  document.addEventListener("themechange", label);

  // The system still decides until the visitor does.
  system.addEventListener("change", () => {
    if (!saved()) setTheme(system.matches ? "night" : "day");
  });
}
