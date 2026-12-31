/** How long one holds Pyro until the game opens, in milliseconds. */
const HOLD = 900;

/** So many clicks open the terminal. */
const CLICKS = 10;

/** The home page has a mode for it, and the others lead to its own page. A run is not left for it. */
function enterTerminal() {
  const { pathname } = location;

  // Terminal Mode answers this event where the page has it.
  const isFree = dispatchEvent(new Event("terminal", { cancelable: true }));

  if (!isFree || pathname === "/terminal/" || pathname === "/game/") return;

  location.assign("/terminal/");
}

/** The same keys that open a terminal in an editor work here. */
export function startShortcut() {
  addEventListener("keydown", (event) => {
    const isKey = event.key === "`" || event.code === "Backquote";

    if (!event.ctrlKey || event.altKey || event.metaKey || !isKey) return;

    event.preventDefault();
    enterTerminal();
  });
}

/** Whoever does not leave Pyro alone finds the game, by holding, or the terminal, by clicking. */
export function openDoors(pyro: HTMLElement, say: (text: string) => void) {
  let clicks = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let isLeaving = false;

  const letGo = () => clearTimeout(timer);

  pyro.addEventListener("pointerdown", ({ button }) => {
    letGo();
    if (button !== 0) return;

    timer = setTimeout(() => {
      isLeaving = true;
      say("Let's run!");
      setTimeout(() => location.assign("/game/"), 700);
    }, HOLD);
  });

  for (const end of ["pointerup", "pointercancel", "pointerleave"]) {
    pyro.addEventListener(end, letGo);
  }

  // Holding a finger on a phone would open a menu instead.
  pyro.addEventListener("contextmenu", (event) => event.preventDefault());

  // Letting go is a click as well, which must not answer over the goodbye.
  pyro.addEventListener(
    "click",
    (event) => {
      if (isLeaving) event.stopImmediatePropagation();
    },
    { capture: true },
  );

  addEventListener("pageshow", () => (isLeaving = false));

  pyro.addEventListener("click", () => {
    clicks += 1;

    if (clicks === CLICKS - 3) say("You really like clicking.");
    if (clicks < CLICKS) return;

    clicks = 0;
    say("Fine. Follow me.");
    setTimeout(enterTerminal, 900);
  });
}
