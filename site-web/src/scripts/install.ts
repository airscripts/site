/** What browsers send when the site can be installed. TypeScript does not know it, because only some do. */
interface InstallEvent extends Event {
  prompt(): Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** Shows the button that installs the site, only where the browser can do that and has not done it
 * yet. The banner of the browser is left alone. */
export function startInstall() {
  const button = document.querySelector<HTMLButtonElement>("[data-install]");

  if (!button) return;

  let offer: InstallEvent | undefined;

  addEventListener("beforeinstallprompt", (event) => {
    offer = event as InstallEvent;
    button.hidden = false;
  });

  addEventListener("appinstalled", () => (button.hidden = true));

  button.addEventListener("click", async () => {
    // Each offer can be used once. Whoever says no gets the button back with the next one.
    await offer?.prompt();
    offer = undefined;
    button.hidden = true;
  });
}
