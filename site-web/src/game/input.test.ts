import { beforeEach, describe, expect, it, vi } from "vitest";

import { Controls } from "./input";

const REST = { jump: false, duck: false };

/** Just enough of a page: a window, and three places that take a finger. */
class Area extends EventTarget {
  setPointerCapture() {}
}

let page: EventTarget;
let stage: Area;
let jump: Area;
let duck: Area;
let isPlaying: boolean;
let controls: Controls;

const send = (target: EventTarget, type: string, values: object = {}) =>
  target.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), values));

const finger = (target: EventTarget, type: string, clientY = 100, pointerId = 1) =>
  send(target, type, { pointerId, clientY, button: 0 });

beforeEach(() => {
  page = new EventTarget();
  [stage, jump, duck] = [new Area(), new Area(), new Area()];
  isPlaying = true;

  vi.stubGlobal("addEventListener", page.addEventListener.bind(page));
  vi.stubGlobal("HTMLButtonElement", class {});
  vi.stubGlobal("document", { activeElement: stage });

  controls = new Controls({
    stage: stage as unknown as HTMLElement,
    jump: jump as unknown as HTMLElement,
    duck: duck as unknown as HTMLElement,
    isPlaying: () => isPlaying,
  });
});

describe("the controls", () => {
  it("hold a key for as long as it is down", () => {
    send(page, "keydown", { code: "Space" });
    expect([controls.read(), controls.read()]).toEqual([
      { jump: true, duck: false },
      { jump: true, duck: false },
    ]);

    send(page, "keyup", { code: "Space" });
    expect(controls.read()).toEqual(REST);
  });

  it("never lose a tap that ends before anybody looks", () => {
    finger(jump, "pointerdown");
    finger(page, "pointerup");

    expect([controls.read().jump, controls.read().jump]).toEqual([true, false]);
  });

  it("tell quick taps apart, even when the next begins before anybody looks", () => {
    finger(jump, "pointerdown", 100, 1);
    const first = controls.read().jump;

    finger(page, "pointerup", 100, 1);
    finger(jump, "pointerdown", 100, 2);

    expect([first, controls.read().jump, controls.read().jump]).toEqual([true, false, true]);
  });

  it("duck with the button, or by moving a finger down", () => {
    finger(duck, "pointerdown", 100, 2);
    expect(controls.read()).toEqual({ jump: false, duck: true });
    finger(page, "pointerup", 100, 2);

    finger(stage, "pointerdown", 100);
    controls.read();
    finger(stage, "pointermove", 160);
    expect(controls.read()).toEqual({ jump: false, duck: true });
  });

  it("take letters only while the game has the focus", () => {
    vi.stubGlobal("document", { activeElement: null });
    send(page, "keydown", { code: "KeyW" });
    expect(controls.read()).toEqual(REST);
  });

  it("leave keys alone between the runs, and forget what was held", () => {
    send(page, "keydown", { code: "Space" });
    controls.release();
    expect(controls.read()).toEqual(REST);

    isPlaying = false;
    expect(send(page, "keydown", { code: "Space" })).toBe(true);
    expect(controls.read()).toEqual(REST);
  });
});
