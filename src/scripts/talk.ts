import type { Post } from "../lib/posts";
import { type Action, type Answer, answer, complete, type Row } from "../terminal/answers";
import type { Place } from "../terminal/places";
import { isSecret, SECRET_COUNT } from "../terminal/secrets";
import { clamp } from "../world/math";
import { drawRaptor } from "../world/raptor";
import { View } from "../world/view";
import { type Frame, isCalm, startClock } from "./clock";
import { chooseTheme, currentTheme, onThemeChange } from "./theme";

const wait = (milliseconds: number) =>
  new Promise((done) => setTimeout(done, isCalm() ? 0 : milliseconds));

function element<Name extends keyof HTMLElementTagNameMap>(
  name: Name,
  className = "",
  text = "",
): HTMLElementTagNameMap[Name] {
  const made = document.createElement(name);

  if (className) made.className = className;
  if (text) made.textContent = text;

  return made;
}

const FOUND = "secrets";

/** The secrets that this browser has seen. Without storage they count until the page closes. */
function recall(): Set<string> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(FOUND) ?? "[]");

    return new Set(Array.isArray(saved) ? saved.filter(isSecret) : []);
  } catch {
    return new Set();
  }
}

function remember(found: Set<string>) {
  try {
    localStorage.setItem(FOUND, JSON.stringify([...found]));
  } catch {
    // Private windows may refuse, and the count still works on this page.
  }
}

/** Pyro walks on the edge of the text field, and runs across the screen on command. */
class Runner {
  private readonly view: View;
  private x = 0;
  private phase = 0;
  private isRunning = false;
  private cameBack = false;

  /** Where words stand behind Pyro, it only IS_PASSING, and never rests. */
  constructor(
    canvas: HTMLCanvasElement,
    private readonly isPassing: boolean,
  ) {
    this.view = new View(canvas, 1);
  }

  run() {
    if (isCalm() || this.isRunning) return;

    this.isRunning = true;
    if (this.isPassing) this.x = -60;
  }

  draw({ time, step }: Frame) {
    const { view, isPassing, isRunning } = this;

    if (isPassing && !isRunning) return;

    const cell = innerWidth < 700 ? 1.5 : 2;
    const width = Math.ceil(document.documentElement.clientWidth / cell);
    const rest = Math.max(62, width / 2 - 340 / cell);

    view.resize({ cell, width, height: 62, unit: 1, ground: 62 });
    view.context.clearRect(0, 0, width, view.height);

    if (!this.isRunning) this.x = rest;
    else this.move(step, width, rest);

    const pose = {
      phase: this.phase,
      stride: this.isRunning ? 1 : 0,
      jaw: this.isRunning ? 0.6 : 0,
      look: this.isRunning ? 0 : Math.sin(time * 0.6) * 0.7,
      blink: time % 2.9 < 0.13,
      sway: time * 1.6,
    };

    drawRaptor(view.context, Math.round(this.x), view.ground, 0.82, pose, {
      night: currentTheme() === "night" ? 1 : 0,
    });
  }

  /** It leaves on the right and comes back from the left. */
  private move(step: number, width: number, rest: number) {
    this.x += step * 210;
    this.phase += step * 13;

    if (this.x > width + 60) {
      this.x = -60;
      this.cameBack = !this.isPassing;
      this.isRunning = this.cameBack;
    }

    if (this.cameBack && this.x >= rest) {
      this.isRunning = false;
      this.cameBack = false;
    }
  }
}

/** The page around a terminal that is a mode of it. */
export interface Page {
  /** The section that one looks at. */
  here: () => Place;
  /** Whatever the terminal cannot do by itself. */
  act: (action: Exclude<Action, string> | "leave") => void;
  /** Called before each question. */
  onAsk: () => void;
}

export interface Talk {
  say: (answer: Answer) => void;
  focus: () => void;
}

/** A conversation: you ask or type a command, and the site answers. Lists are rows to tap, so it
 * works with one thumb as well as with a keyboard. */
export function startTalk(terminal: HTMLElement, page?: Page): Talk | undefined {
  const find = <T extends HTMLElement>(query: string) => terminal.querySelector<T>(query);

  const log = find(".log");
  const talk = find(".log .talk");
  const suggestions = find(".suggestions");
  const form = find<HTMLFormElement>("form");
  const input = find<HTMLInputElement>("input");
  const canvas = find<HTMLCanvasElement>("canvas");

  if (!log || !talk || !suggestions || !form || !input || !canvas) return undefined;

  const posts = JSON.parse(terminal.dataset.posts ?? "[]") as Post[];
  const runner = new Runner(canvas, page !== undefined);
  const past: string[] = [];
  const found = recall();

  let at = 0;
  let queue: Promise<unknown> = Promise.resolve();

  /** To the end, or over a page, where the room is small, to the question. */
  const scrollDown = () => {
    const question = page && [...talk.querySelectorAll<HTMLElement>(".ask")].at(-1);
    const top = question ? question.offsetTop - talk.offsetTop - 12 : log.scrollHeight;

    log.scrollTo({ top, behavior: isCalm() ? "instant" : "smooth" });
  };

  const makeRow = ({ title, text, url, command }: Row) => {
    const row = element(url ? "a" : command ? "button" : "div", "row");

    row.append(element("b", "", title));

    if (text) row.append(element("span", "", text));
    if (row instanceof HTMLAnchorElement) row.href = url!;

    if (row instanceof HTMLButtonElement) {
      row.type = "button";
      row.addEventListener("click", () => ask(command!));
    }

    const item = element("li");

    item.append(row);

    return item;
  };

  const makePart = (part: string | readonly Row[]) => {
    if (typeof part === "string") return element("p", "", part);

    const list = element("ul", "rows");

    list.append(...part.map(makeRow));

    return list;
  };

  const suggest = (names: readonly string[]) => {
    const buttons = names.map((name) => {
      const button = element("button", "", name);

      button.type = "button";
      button.addEventListener("click", () => ask(name));

      return button;
    });

    const hadFocus = suggestions.contains(document.activeElement);

    suggestions.replaceChildren(...buttons);
    suggestions.scrollLeft = 0;

    if (hadFocus) buttons[0]?.focus();
  };

  const act = async (action: Action) => {
    if (action === "clear") {
      if (talk.contains(document.activeElement)) log.focus();

      talk.replaceChildren();
    } else if (action === "run") runner.run();
    else if (action === "day" || action === "night") chooseTheme(action);
    else if (page) page.act(action);
    else if (typeof action !== "string" && "goTo" in action) {
      await wait(900);
      location.assign(action.goTo);
    }
  };

  /** Three dots for a moment, and then each part of the answer, one after the other. */
  const reply = async ({ parts, next, action, secret }: Answer) => {
    if (action === "clear") await act(action);

    if (parts.length > 0) {
      const box = element("div", "reply");
      const dots = element("div", "dots");

      dots.setAttribute("aria-hidden", "true");
      dots.append(element("i"), element("i"), element("i"));
      talk.append(dots);
      scrollDown();
      await wait(420);
      dots.replaceWith(box);

      for (const part of parts) {
        box.append(makePart(part));
        scrollDown();
        await wait(130);
      }

      if (secret) {
        // Another tab may have found some meanwhile.
        for (const name of recall()) found.add(name);
        found.add(secret);
        remember(found);
        box.append(element("p", "found", `Secret ${found.size} of ${SECRET_COUNT}`));
        scrollDown();
      }
    }

    if (next) suggest(next);
    if (action && action !== "clear") await act(action);
  };

  const enqueue = (answer: Answer) => {
    // One answer that fails must not silence those after it.
    queue = queue.then(() => reply(answer)).catch(reportError);
  };

  function ask(raw: string) {
    const text = raw.trim();

    if (!text) return;

    page?.onAsk();
    past.push(text);
    at = past.length;
    talk!.append(element("p", "ask", text));
    scrollDown();
    enqueue(answer(text, posts, page?.here()));
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const text = input.value;

    input.value = "";
    ask(text);
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      at = clamp(at + (event.key === "ArrowUp" ? -1 : 1), 0, past.length);
      input.value = past[at] ?? "";
    }

    // Tab completes when it can, and otherwise moves on as everywhere else.
    const completed =
      event.key === "Tab" && !event.shiftKey && complete(input.value, page !== undefined);

    if (completed && completed !== input.value) {
      event.preventDefault();
      input.value = completed;
    }
  });

  onThemeChange(startClock((frame) => runner.draw(frame)));

  return {
    say: enqueue,

    focus: () => {
      // A phone would open its keyboard over the greeting.
      if (matchMedia("(hover: hover)").matches) input.focus({ preventScroll: true });
    },
  };
}
