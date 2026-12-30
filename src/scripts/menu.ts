/** The menu on small screens. As a modal dialog it keeps the focus, and Escape closes it. */
export function startMenu() {
  const menu = document.querySelector<HTMLDialogElement>("#menu");
  const burger = document.querySelector<HTMLButtonElement>("#burger");

  if (!menu || !burger) return;

  burger.addEventListener("click", () => menu.showModal());
  menu.querySelector("#close")?.addEventListener("click", () => menu.close());

  // A link to a section of this page loads nothing, so the menu has to close by itself.
  menu.addEventListener("click", (event) => {
    if ((event.target as Element).closest("a")) menu.close();
  });

  // On a wide screen the bar shows the links, so nothing may stay open over the page.
  matchMedia("(min-width: 56.25em)").addEventListener("change", ({ matches }) => {
    if (matches) menu.close();
  });
}
