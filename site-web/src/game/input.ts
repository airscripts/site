import type { Input } from "./run";

const JUMP = new Set(["Space", "ArrowUp", "KeyW"]);
const DUCK = new Set(["ArrowDown", "KeyS"]);

/** Letters steer only while the game has the focus, because voice input types them by accident. */
const LETTERS = new Set(["KeyW", "KeyS"]);

/** How far down a finger has to move, in pixels, until it means to duck. */
const SWIPE = 18;

interface Options {
  stage: HTMLElement;
  jump: HTMLElement;
  duck: HTMLElement;
  /** Whether keys and fingers steer Pyro now. */
  isPlaying: () => boolean;
}

/** Turns keys, fingers, and the mouse into what the rules understand. */
export class Controls {
  private readonly held = new Map<string | number, keyof Input>();
  private readonly from = new Map<number, number>();

  /** Presses that nobody has read yet: a quick tap may end before the next picture. */
  private readonly fresh = new Set<keyof Input>();

  /** What was read last. */
  private last: Input = { jump: false, duck: false };

  constructor({ stage, jump, duck, isPlaying }: Options) {
    addEventListener("keydown", (event) => {
      if (!isPlaying() || event.ctrlKey || event.metaKey || event.altKey) return;

      const does = JUMP.has(event.code) ? "jump" : DUCK.has(event.code) ? "duck" : undefined;

      // The pause button keeps its own keys.
      if (LETTERS.has(event.code) && document.activeElement !== stage) return;
      if (!does || (event.code === "Space" && event.target instanceof HTMLButtonElement)) return;

      event.preventDefault();
      if (!event.repeat) this.press(event.code, does);
    });

    addEventListener("keyup", ({ code }) => this.held.delete(code));

    const listen = (area: HTMLElement, does: keyof Input) => {
      area.addEventListener("pointerdown", (event) => {
        if (!isPlaying() || event.button !== 0) return;

        event.preventDefault();
        area.setPointerCapture(event.pointerId);
        this.press(event.pointerId, does);
        this.from.set(event.pointerId, event.clientY);
      });

      // A switch or a screen reader sends only a click, which is a short press.
      area.addEventListener("click", ({ detail }) => {
        if (detail !== 0 || !isPlaying()) return;

        this.press("click", does);
        setTimeout(() => this.held.delete("click"), does === "duck" ? 600 : 180);
      });
    };

    listen(stage, "jump");
    listen(jump, "jump");
    listen(duck, "duck");

    stage.addEventListener("pointermove", ({ pointerId, clientY }) => {
      const from = this.from.get(pointerId);

      if (from !== undefined && clientY - from > SWIPE) this.held.set(pointerId, "duck");
    });

    for (const end of ["pointerup", "pointercancel"] as const) {
      addEventListener(end, ({ pointerId }) => {
        this.held.delete(pointerId);
        this.from.delete(pointerId);
      });
    }
  }

  private press(by: string | number, does: keyof Input) {
    this.held.set(by, does);
    this.fresh.add(does);
  }

  read(): Input {
    const all = [...this.held.values(), ...this.fresh];

    const isDown = (does: keyof Input) => {
      // A new press while the last one still counts as held: let go for a moment, or quick taps
      // would run together into one.
      if (this.fresh.has(does) && this.last[does]) return false;

      this.fresh.delete(does);

      return all.includes(does);
    };

    this.last = { jump: isDown("jump"), duck: isDown("duck") };

    return this.last;
  }

  release() {
    this.held.clear();
    this.fresh.clear();
    this.from.clear();
  }
}
