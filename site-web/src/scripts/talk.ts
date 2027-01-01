import type { Post } from "../lib/posts";
import { type Action, type Answer, answer, complete, type Row } from "../terminal/answers";
import { Riddles } from "../terminal/riddles";
import { isSecret, SECRET_COUNT } from "../terminal/secrets";
import { linksPage } from "../data/links";
import { clamp } from "../world/math";
import { drawRaptor } from "../world/raptor";
import { paintSign, type Sign } from "../world/signs";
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

/** In less than this, in pixels, an answer needs all the room, and its question gives way. */
const ROOM = 240;

/** Pyro walks on the edge of the text field, and runs across the screen on command. */
class Runner {
  private readonly view: View;
  private x = 0;
  private phase = 0;
  private isRunning = false;
  private cameBack = false;

  constructor(canvas: HTMLCanvasElement) {
    this.view = new View(canvas, 1);
  }

  run() {
    if (!isCalm()) this.isRunning = true;
  }

  draw({ time, step }: Frame) {
    const { view } = this;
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
      this.cameBack = true;
    }

    if (this.cameBack && this.x >= rest) {
      this.isRunning = false;
      this.cameBack = false;
    }
  }
}

export interface Talk {
  suggest: (names: readonly string[]) => void;
  focus: () => void;
}

/** A conversation: you ask or type a command, and the site answers. Lists are rows to tap, so it
 * works with one thumb as well as with a keyboard. */
export function startTalk(terminal: HTMLElement): Talk | undefined {
  const find = <T extends HTMLElement>(query: string) => terminal.querySelector<T>(query);

  const log = find(".log");
  const talk = find(".log .talk");
  const suggestions = find(".suggestions");
  const form = find<HTMLFormElement>("form");
  const input = find<HTMLInputElement>("input");
  const canvas = find<HTMLCanvasElement>("canvas");

  if (!log || !talk || !suggestions || !form || !input || !canvas) return undefined;

  const posts = JSON.parse(terminal.dataset.posts ?? "[]") as Post[];
  const runner = new Runner(canvas);
  const past: string[] = [];
  const found = recall();
  const riddles = new Riddles(found);

  let at = 0;
  let queue: Promise<unknown> = Promise.resolve();

  /** The end of what was said, or where the last answer begins, when all of it has no room. */
  const scrollDown = () => {
    const questions = talk.querySelectorAll(".ask");
    const question = questions.item(questions.length - 1);
    const hasRoom = log.clientHeight > ROOM;
    const first = hasRoom ? question : (question?.nextElementSibling ?? question);
    const end = log.scrollHeight - log.clientHeight;

    const start = first
      ? log.scrollTop + first.getBoundingClientRect().top - log.getBoundingClientRect().top - 12
      : end;

    log.scrollTo({ top: Math.min(end, start), behavior: isCalm() ? "instant" : "smooth" });
  };

  const light = (picture: HTMLCanvasElement) => {
    paintSign(picture, picture.dataset.sign as Sign, currentTheme() === "night" ? 1 : 0);
  };

  const makeSign = (sign: Sign) => {
    const picture = element("canvas", "sign");

    picture.setAttribute("aria-hidden", "true");
    picture.dataset.sign = sign;
    light(picture);

    return picture;
  };

  const codeNow = () => linksPage.pictures[currentTheme()];

  /** The code to scan, and the address of its page to tap. */
  const makeCode = () => {
    const link = element("a", "code");
    const picture = element("img");

    // The size comes first, so that the answer does not grow once it has loaded.
    picture.width = picture.height = 145;
    picture.alt = "QR code";
    picture.src = codeNow();

    link.href = linksPage.url;
    link.target = "_blank";
    link.rel = "noopener";
    link.setAttribute("aria-describedby", "away");
    link.append(picture, " ", linksPage.url.replace("https://", ""));

    return link;
  };

  const makeRow = ({ title, text, url, command, note, sign, lead }: Row) => {
    const row = element(url ? "a" : command ? "button" : "div", "row");

    if (sign) row.append(makeSign(sign));
    if (lead) row.append(element("i", "lead", lead), " ");

    row.append(element("b", "", title));

    if (text) row.append(" ", element("span", "", text));
    if (note) row.append(" ", element("small", "", note));

    if (row instanceof HTMLAnchorElement) {
      row.href = url!;

      // As in Away.astro. The mail app and the pages of this site need no tab of their own.
      if (url!.startsWith("https:")) {
        row.target = "_blank";
        row.rel = "noopener";
        row.setAttribute("aria-describedby", "away");
      }
    }

    if (row instanceof HTMLButtonElement) {
      row.type = "button";
      row.addEventListener("click", () => ask(command!));
    }

    const item = element("li");

    item.append(row);

    return item;
  };

  const makePart = (part: string | readonly Row[], look = "lines") => {
    if (typeof part === "string") return element("p", "", part);

    const list = element("ul", `rows ${look}`);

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
    else {
      await wait(900);
      location.assign(action.goTo);
    }
  };

  /** Three dots for a moment, and then each part of the answer, one after the other. */
  const reply = async ({ head, look, hasCode, parts, next, action, secret }: Answer) => {
    if (action === "clear") await act(action);

    if (parts.length > 0 || hasCode) {
      const box = element("div", "reply");
      const dots = element("div", "dots");

      dots.setAttribute("aria-hidden", "true");
      dots.append(element("i"), element("i"), element("i"));
      talk.append(dots);
      scrollDown();
      await wait(420);
      dots.replaceWith(box);

      if (head) {
        const title = element("p", "title", head.title);

        title.prepend(makeSign(head.sign));
        box.append(title);
      }

      if (hasCode) box.append(makeCode());

      for (const part of parts) {
        box.append(makePart(part, look));
        scrollDown();
        await wait(130);
      }

      if (secret) {
        // Another tab may have found some meanwhile.
        for (const name of recall()) found.add(name);
        found.add(secret);
        remember(found);
        riddles.solve(secret);

        const track = element("div", "track");

        track.setAttribute("aria-hidden", "true");
        track.append(
          ...Array.from({ length: SECRET_COUNT }, (_, index) =>
            element("i", index < found.size ? "full" : ""),
          ),
        );

        box.append(track, ...riddles.progress.map((line) => element("p", "found", line)));

        scrollDown();
      }
    }

    if (secret) suggest([riddles.isOver ? "play" : "riddle", "help", "projects"]);
    else if (next) suggest(next);

    if (action && action !== "clear") await act(action);
  };

  onThemeChange(() => {
    talk.querySelectorAll<HTMLCanvasElement>(".sign").forEach(light);

    for (const picture of talk.querySelectorAll<HTMLImageElement>(".code img")) {
      picture.src = codeNow();
    }
  });

  // Pyro stands where the end of the talk leaves room, and steps aside while one reads above it.
  log.addEventListener(
    "scroll",
    () => {
      const rest = log.scrollHeight - log.clientHeight - log.scrollTop;

      canvas.toggleAttribute("data-aside", rest > 40);
    },
    { passive: true },
  );

  const enqueue = (answer: Answer) => {
    // One answer that fails must not silence those after it.
    queue = queue.then(() => reply(answer)).catch(reportError);
  };

  function ask(raw: string) {
    const text = raw.trim();

    if (!text) return;

    past.push(text);
    at = past.length;
    talk!.append(element("p", "ask", text));
    scrollDown();
    enqueue(answer(text, posts, riddles));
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
    const completed = event.key === "Tab" && !event.shiftKey && complete(input.value);

    if (completed && completed !== input.value) {
      event.preventDefault();
      input.value = completed;
    }
  });

  onThemeChange(startClock((frame) => runner.draw(frame)));

  return {
    suggest,

    focus: () => {
      // A phone would open its keyboard over the greeting.
      if (matchMedia("(hover: hover)").matches) input.focus({ preventScroll: true });
    },
  };
}
