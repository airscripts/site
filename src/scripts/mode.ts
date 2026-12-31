import { WELCOME } from "../terminal/answers";
import { IDS, pathOf, type Place, placeOf } from "../terminal/places";
import { isCalm } from "./clock";
import { type Page, startTalk, type Talk } from "./talk";

const KEY = "mode";

/** No way across the page takes longer than this, in milliseconds. Not every browser says when it ends. */
const LONGEST = 1_500;

/** The keys that scroll a page. */
const SCROLLERS = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];

const root = document.documentElement;

const isOn = () => root.dataset.mode === "terminal";

/** The mode lasts as long as the tab, so whoever comes back from a page finds it again. */
function remember(on: boolean) {
  try {
    if (on) sessionStorage.setItem(KEY, "terminal");
    else sessionStorage.removeItem(KEY);
  } catch {
    // Without storage it lasts until the next page.
  }
}

/** Marks WORDS wherever the page has them, or nothing. */
function mark(words: string) {
  if (!("highlights" in CSS)) return;

  CSS.highlights.delete("found");
  if (!words) return;

  const wanted = words.toLowerCase();
  const found = new Highlight();
  const texts = document.createTreeWalker(document.querySelector("#main")!, NodeFilter.SHOW_TEXT);

  while (texts.nextNode()) {
    const { currentNode: node } = texts;
    const text = node.textContent!.toLowerCase();

    // A few letters grow in lower case, and then the places do not fit any more.
    if (text.length !== node.textContent!.length) continue;

    // What the terminal itself says is no find.
    if (node.parentElement?.closest("#console, script")) continue;

    for (let at = text.indexOf(wanted); at >= 0; at = text.indexOf(wanted, at + wanted.length)) {
      const range = new Range();

      range.setStart(node, at);
      range.setEnd(node, at + wanted.length);
      found.add(range);
    }
  }

  CSS.highlights.set("found", found);
}

/** Terminal Mode: the page turns into what a terminal would print, and a prompt below moves it. */
export function startMode() {
  const console = document.querySelector<HTMLElement>("#console");
  const terminal = document.querySelector<HTMLElement>("#terminal");
  const log = terminal?.querySelector<HTMLElement>(".log");
  const prompt = terminal?.querySelector<HTMLElement>(".prompt");
  const fold = document.querySelector<HTMLButtonElement>("#fold");
  const link = document.querySelector<HTMLAnchorElement>("#mode");

  if (!console || !terminal || !log || !prompt || !fold || !link) return;

  // It is a link to the terminal until this page can switch by itself.
  const button = document.createElement("button");

  button.type = "button";
  button.id = link.id;
  button.className = link.className;
  button.setAttribute("aria-label", "Terminal Mode");
  button.append(...link.childNodes);
  link.replaceWith(button);

  let here: Place = "home";

  /** The section at the line where one reads, and the one a command leads to until the page is there. */
  let line: Place = "home";
  let aim: Place | undefined;
  let arrival = 0;

  /** Whether somebody scrolled since. Until then a command knows better than the line where one is. */
  let isByHand = true;
  let talk: Talk | undefined;

  const find = (place: Place) => document.getElementById(IDS[place])!;

  const settleOn = (place: Place) => {
    here = place;
    prompt.textContent = `${pathOf(place)} $`;
  };

  /** Tells where somebody is who scrolls. On a tall screen the first and the last section miss the line. */
  const look = () => {
    const isAtEnd = scrollY + innerHeight >= root.scrollHeight - 2;

    settleOn(scrollY < 2 ? "home" : isAtEnd ? "contact" : line);
  };

  const arrive = () => {
    clearTimeout(arrival);
    aim = undefined;
  };

  const show = (place: Place, behavior: ScrollBehavior = "auto") => {
    arrive();
    aim = place;
    isByHand = false;
    arrival = window.setTimeout(arrive, LONGEST);
    settleOn(place);

    if (place === "home") scrollTo({ top: 0, behavior });
    else find(place).scrollIntoView({ behavior });
  };

  /** The answers stand over the page only as long as somebody reads them. */
  const open = (isOpen: boolean) => {
    log.hidden = !isOpen;
    fold.hidden = !isOpen;
  };

  const page: Page = {
    here: () => here,

    act: (action) => {
      // Somebody may have left while the answer was still being typed.
      if (!isOn()) return;

      if (action === "leave") set(false);
      else if ("mark" in action) mark(action.mark);
      else if ("show" in action) {
        open(false);
        show(action.show);
      } else if (action.goTo === "/#volcano") {
        open(false);
        show("home");
        document.querySelector<HTMLButtonElement>(".hero > .volcano")?.click();
      } else location.assign(action.goTo);
    },

    onAsk: () => {
      mark("");
      open(true);
    },
  };

  const apply = (on: boolean) => {
    const place = here;

    if (on) root.dataset.mode = "terminal";
    else delete root.dataset.mode;

    console.hidden = !on;
    button.setAttribute("aria-pressed", String(on));
    if (!on) mark("");

    // Everything has another height now, and one goes on reading where one was.
    if (place !== "home") show(place, "instant");
    if (!on) return;

    if (!talk) {
      talk = startTalk(terminal, page);
      open(true);
      talk?.say(WELCOME);
    }
  };

  function set(on: boolean) {
    remember(on);

    const settle = () => (on ? talk?.focus() : button.focus({ preventScroll: true }));

    if (isCalm() || !document.startViewTransition) {
      apply(on);
      settle();
    } else {
      void document.startViewTransition(() => apply(on)).updateCallbackDone.then(settle);
    }
  }

  button.addEventListener("click", () => set(!isOn()));

  // Pyro and a shortcut ask for it, too.
  addEventListener("terminal", (event) => {
    event.preventDefault();
    set(!isOn());
  });

  fold.addEventListener("click", () => {
    open(false);
    terminal.querySelector("input")!.focus({ preventScroll: true });
  });

  // Whichever section crosses the upper part of the screen is the one somebody reads.
  const watcher = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        const place = isIntersecting ? placeOf(target.id) : undefined;

        if (!place) continue;

        line = place;
      }

      if (isByHand) look();
    },
    { rootMargin: "-35% 0px -64% 0px" },
  );

  for (const id of Object.values(IDS)) watcher.observe(document.getElementById(id)!);

  addEventListener(
    "scroll",
    () => {
      if (aim) return;

      isByHand = true;
      look();
    },
    { passive: true },
  );

  addEventListener("scrollend", arrive);

  // Whoever scrolls by hand no longer follows the command.
  for (const kind of ["wheel", "touchmove"]) addEventListener(kind, arrive, { passive: true });

  addEventListener("keydown", ({ key, target }) => {
    if (SCROLLERS.includes(key) && !(target instanceof HTMLInputElement)) arrive();
  });

  // The keyboard of some phones lies over the page, and the prompt has to stand on top of it.
  const view = window.visualViewport;

  view?.addEventListener("resize", () => {
    const covered = view.scale > 1.01 ? 0 : innerHeight - view.height - view.offsetTop;

    console.style.setProperty("--covered", `${Math.max(0, covered)}px`);
    console.classList.toggle("covered", covered > 0);
  });

  addEventListener("keydown", ({ key }) => {
    if (key === "Escape" && isOn() && !log.hidden && !document.querySelector("dialog[open]")) {
      fold.click();
    }
  });

  apply(isOn());
}
