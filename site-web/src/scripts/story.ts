import { Speech } from "../hero/speech";
import { Growth } from "../story/growth";
import { stages } from "../story/stages";
import { Turns } from "../story/turns";
import { clamp } from "../world/math";
import { isCalm, startClock } from "./clock";
import { cellSize } from "./hero";
import { Typing } from "./typing";

/** How long a gesture has no effect after a step, in milliseconds, so that one swipe is one step. */
const PAUSE = 700;

const SWIPE = 36;
const LEAVING = 260;

/** The least room, in screen pixels, that the raptor needs below the card. */
const PICTURE = 180;

const KEYS: Record<string, number> = {
  ArrowDown: 1,
  ArrowRight: 1,
  PageDown: 1,
  ArrowUp: -1,
  ArrowLeft: -1,
  PageUp: -1,
};

/** Whether the page was opened, rather than loaded again or reached with Back. */
function isFresh(): boolean {
  const [entry] = performance.getEntriesByType("navigation");

  return !entry || (entry as PerformanceNavigationTiming).type === "navigate";
}

function loaded(): Promise<void> {
  return new Promise((resolve) => {
    if (document.readyState === "complete") resolve();
    else addEventListener("load", () => resolve(), { once: true });
  });
}

/** Turns the list of chapters into a story in which each gesture is one step. */
export function startStory() {
  const story = document.querySelector<HTMLElement>("#story");
  const find = <T extends HTMLElement>(query: string) => story?.querySelector<T>(query);

  const canvas = find<HTMLCanvasElement>("canvas");
  const bubble = find(".bubble");
  const status = find("[role=status]");
  const list = find(".cards");
  const steps = find(".steps");
  const back = find<HTMLButtonElement>(".back");
  const next = find<HTMLButtonElement>(".next");

  if (!story || !canvas || !bubble || !status || !list || !steps || !back || !next) return;

  const cards = [...list.querySelectorAll<HTMLElement>(".card")];
  const dots = [...steps.querySelectorAll<HTMLButtonElement>("ol button")];
  const speech = new Speech(bubble, status);
  const growth = new Growth(canvas, speech);
  const typing = new Typing();

  let current = -1;
  let lockedUntil = 0;
  let isLocked = false;
  /** The chapter that was at the top when the visitor last scrolled the list. */
  let reading = 0;
  let width = innerWidth;
  let leaving: ReturnType<typeof setTimeout> | undefined;
  let talking: ReturnType<typeof setTimeout> | undefined;

  const drawStill = startClock((frame) => {
    if (isLocked) growth.draw(frame, cellSize(), list.offsetTop + list.offsetHeight);
  });

  const show = (step: number, isForward: boolean, arrives = true) => {
    cards.forEach((card, index) => {
      card.classList.remove("leave", "enter", "up");
      card.classList.toggle("shown", index === step);
    });

    cards[step]!.classList.toggle("up", !isForward);
    cards[step]!.classList.toggle("enter", arrives);

    if (arrives && isLocked && !isCalm()) typing.start(cards[step]!.querySelector(".aside span")!);
  };

  const goTo = (wanted: number, atOnce = isCalm()) => {
    const step = clamp(wanted, 0, cards.length - 1);

    if (step === current) return;

    const isForward = step > current;
    const old = cards[current];
    const { growth: goal, says } = stages[step]!;

    current = step;
    lockedUntil = performance.now() + (atOnce ? 0 : PAUSE);
    growth.growTo(goal, atOnce);

    clearTimeout(leaving);
    clearTimeout(talking);
    speech.stop();
    typing.finish();

    // The first card is there to be read already, so it does not come in again.
    if (!old || atOnce) show(step, isForward, old !== undefined);
    else {
      old.classList.toggle("up", !isForward);
      old.classList.add("leave");
      leaving = setTimeout(() => show(step, isForward), LEAVING);
    }

    if (says) talking = setTimeout(() => speech.say(says, 2.6), atOnce ? 0 : 1300);

    dots.forEach((dot, index) => {
      dot.classList.toggle("done", index <= step);

      if (index === step) dot.setAttribute("aria-current", "step");
      else dot.removeAttribute("aria-current");
    });

    back.disabled = step === 0;
    next.disabled = step === cards.length - 1;
    next.textContent = step === 0 ? "Hatch" : "Next";

    if (isLocked) history.replaceState(null, "", `#${cards[step]!.id}`);
    if (atOnce) drawStill();
  };

  /** A step that the visitor took, which a screen reader reads out. */
  const take = (step: number) => {
    const held = document.activeElement;

    goTo(step);

    // A button that just ran out of steps cannot keep the focus.
    if (held === next && next.disabled) back.focus();
    if (held === back && back.disabled) next.focus();

    const words = [...cards[current]!.querySelectorAll("h2, p:not(.count, .actions)")];

    status.textContent = words.map((element) => element.textContent?.trim()).join(" ");
  };

  /** Takes a step, unless the last one is still on its way. */
  const nudge = (by: number): boolean => {
    const isFree = performance.now() > lockedUntil;

    if (isFree) take(current + by);

    return isFree;
  };

  const named = cards.findIndex((card) => `#${card.id}` === location.hash);

  /** The chapter that a link opened, until the page stands still or the visitor moves it. A page
   * that is loaded again keeps the place it had instead. */
  let linked = isFresh() ? named : -1;

  /** The chapter at the top of the screen while the story is a list. */
  const nearest = () => {
    const away = cards.map((card) => Math.abs(card.getBoundingClientRect().top - story.offsetTop));

    return away.indexOf(Math.min(...away));
  };

  /** Where the card leaves no room for the picture, the chapters stay a list to scroll. */
  const fit = () => {
    const wasLocked = isLocked;
    const top = scrollY;

    // Measuring makes the page short for a moment, which also loses the place in the list.
    story.classList.add("locked");

    const needed = list.offsetTop + list.offsetHeight + PICTURE;

    isLocked = needed <= story.clientHeight;
    story.classList.toggle("locked", isLocked);
    steps.hidden = !isLocked;

    if (!isLocked) {
      if (wasLocked) reading = current;

      if (linked >= 0) reading = linked;

      if (linked >= 0 || wasLocked || innerWidth !== width)
        cards[reading]!.scrollIntoView({ behavior: "instant" });
      else scrollTo({ top, behavior: "instant" });

      width = innerWidth;

      return;
    }

    width = innerWidth;

    if (!wasLocked && current >= 0) goTo(reading, true);

    drawStill();
  };

  fit();
  goTo(Math.max(0, named), true);
  reading = current;
  addEventListener("resize", fit);

  // By the time of a rotation the cards have moved, so the place has to be known before. The
  // scroll that a rotation causes by itself comes with a new width and does not count.
  addEventListener(
    "scroll",
    () => {
      if (!isLocked && innerWidth === width) reading = nearest();
    },
    { passive: true },
  );

  const letGo = () => {
    linked = -1;
  };

  for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) {
    addEventListener(type, letGo, { once: true, passive: true });
  }

  // Fonts change how tall the cards are, and the browser jumps to a linked chapter by itself.
  void Promise.all([document.fonts.ready, loaded()]).then(() => {
    fit();
    letGo();

    // A page that is loaded again may have its place back before anything listened to it.
    if (!isLocked) reading = nearest();
  });

  addEventListener("hashchange", () => {
    const step = cards.findIndex((card) => `#${card.id}` === location.hash);

    if (step >= 0) goTo(step);
  });

  next.addEventListener("click", () => take(current + 1));
  back.addEventListener("click", () => take(current - 1));
  dots.forEach((dot, index) => dot.addEventListener("click", () => take(index)));

  const turns = new Turns();

  /** Until then the wheel rests, also for whoever sees the steps at once. */
  let restsUntil = 0;

  let touch: number | undefined;

  story.addEventListener(
    "wheel",
    (event) => {
      // With Control pressed it zooms the page.
      if (!isLocked || event.ctrlKey) return;

      // Sideways it belongs to the browser, such as going back on a trackpad. The turn still goes on.
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
        turns.read(0, event.timeStamp);

        return;
      }

      event.preventDefault();

      // The time of the event itself, because a busy page hears of it late.
      const step = turns.read(event.deltaY, event.timeStamp);

      if (step === 0 || event.timeStamp < restsUntil || !nudge(step)) return;

      turns.spend();
      restsUntil = event.timeStamp + PAUSE;
    },
    { passive: false },
  );

  story.addEventListener(
    "touchstart",
    ({ touches }) => {
      touch = touches.length === 1 ? touches[0]!.clientY : undefined;
    },
    { passive: true },
  );

  story.addEventListener(
    "touchend",
    ({ changedTouches }) => {
      if (!isLocked || touch === undefined) return;

      const by = touch - changedTouches[0]!.clientY;

      touch = undefined;

      if (Math.abs(by) > SWIPE) nudge(Math.sign(by));
    },
    { passive: true },
  );

  addEventListener("keydown", (event) => {
    const by = KEYS[event.key];
    const isShortcut = event.ctrlKey || event.metaKey || event.altKey || event.shiftKey;
    const isMenuOpen = document.querySelector("dialog[open]") !== null;

    if (!by || !isLocked || isShortcut || isMenuOpen) return;

    event.preventDefault();
    nudge(by);
  });
}
