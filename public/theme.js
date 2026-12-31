// Runs before the first paint: the saved choice of a theme wins, and the system decides without one.
(() => {
  let saved = null;
  let mode = null;

  try {
    saved = localStorage.getItem("theme");
    mode = sessionStorage.getItem("mode");
  } catch {
    // A browser that blocks storage follows the system.
  }

  const dark = matchMedia("(prefers-color-scheme: dark)").matches;

  document.documentElement.dataset.theme =
    saved === "day" || saved === "night" ? saved : dark ? "night" : "day";

  // Only the home page can turn into a terminal.
  if (mode === "terminal" && location.pathname === "/") {
    document.documentElement.dataset.mode = "terminal";
  }
})();
