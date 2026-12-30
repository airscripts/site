/** How long one holds Pyro until the game opens, in milliseconds. */
const HOLD = 900;

/** So many clicks open the terminal. */
const CLICKS = 10;

/** The same keys that open a terminal in an editor work on every page. */
export function startShortcut() {
  addEventListener("keydown", (event) => {
    const isKey = event.key === "`" || event.code === "Backquote";

    if (!event.ctrlKey || event.altKey || event.metaKey || !isKey) return;

    event.preventDefault();
    location.assign("/terminal/");
  });
}

/** Whoever does not leave Pyro alone finds the game, by holding, or the terminal, by clicking. */
export function openDoors(pyro: HTMLElement, say: (text: string) => void) {
  let clicks = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const letGo = () => clearTimeout(timer);

  pyro.addEventListener("pointerdown", () => {
    letGo();

    timer = setTimeout(() => {
      say("Let's run!");
      setTimeout(() => location.assign("/game/"), 700);
    }, HOLD);
  });

  for (const end of ["pointerup", "pointercancel", "pointerleave"]) {
    pyro.addEventListener(end, letGo);
  }

  // Holding a finger on a phone would open a menu instead.
  pyro.addEventListener("contextmenu", (event) => event.preventDefault());

  pyro.addEventListener("click", () => {
    clicks += 1;

    if (clicks === CLICKS - 3) say("You really like clicking.");
    if (clicks < CLICKS) return;

    clicks = 0;
    say("Fine. Follow me.");
    setTimeout(() => location.assign("/terminal/"), 900);
  });
}
