/** The menu on small screens. As a modal dialog it keeps the focus, and Escape closes it. */
export function startMenu() {
  const menu = document.querySelector<HTMLDialogElement>("#menu");
  const burger = document.querySelector<HTMLButtonElement>("#burger");

  if (!menu || !burger) return;

  let isPainted = false;

  // Most visitors never open it, so its pictures load with the first time.
  const paint = async () => {
    if (isPainted) return;

    isPainted = true;

    try {
      const { startScenes } = await import("./scenes");

      startScenes(menu);
    } catch {
      // Every link works without pictures, and the next time may have a better connection.
      isPainted = false;
    }
  };

  burger.addEventListener("click", () => {
    menu.showModal();
    void paint();
  });

  menu.querySelector("#close")?.addEventListener("click", () => menu.close());

  // A link to a section of this page loads nothing, so the menu has to close by itself.
  menu.addEventListener("click", (event) => {
    if ((event.target as Element).closest("a")) menu.close();
  });

  // On a wide screen the bar shows the links, so nothing may stay open over the page.
  matchMedia("(min-width: 68.75em)").addEventListener("change", ({ matches }) => {
    if (matches) menu.close();
  });
}
