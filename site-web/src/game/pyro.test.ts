import { beforeEach, expect, it, vi } from "vitest";

import type { View } from "../world/view";
import { moodAt } from "./moods";
import { METER } from "./pace";
import type { Order, Painted, Painter } from "./painter";
import { type Look, Pyro } from "./pyro";
import { Run, TICK } from "./run";
import { Sprites } from "./sprites";

const paintSubject = vi.hoisted(() => vi.fn());

vi.mock("./subjects", async (original) => ({
  ...(await original<typeof import("./subjects")>()),
  paintSubject,
}));

const FRAME = 1 / 30;

/** Longer than this nobody takes for one step. */
const STILL = 0.25;

/** Longer than this nobody should wait for the shell that already protects Pyro. */
const LATE = 1;

/** The seconds that an old phone needs for each picture. */
const SLOW = 0.09;

/** Another thread that paints one picture after the other, and needs SLOW for each. */
class SlowPainter {
  isWorking = true;
  private orders: Order[] = [];
  private ready = 0;
  private now = 0;
  private deliver: (painted: Painted) => void = () => {};

  get hasTime() {
    return this.orders.length < 4;
  }

  onPainted(deliver: (painted: Painted) => void) {
    this.deliver = deliver;
  }

  has({ name }: Pick<Order, "name">) {
    return this.orders.some((order) => order.name === name);
  }

  order(order: Order) {
    if (this.has(order)) return;
    if (this.orders.length === 0) this.ready = this.now + SLOW;

    this.orders.push(order);
  }

  pass(seconds: number) {
    this.now += seconds;

    while (this.orders.length > 0 && this.ready <= this.now) {
      const { name, scale } = this.orders.shift()!;

      this.deliver({ name, scale, picture: { name, close() {} } as unknown as ImageBitmap });
      this.ready += SLOW;
    }
  }
}

const nothing = () => {};

/** Takes every call and every color, and keeps what was seen last of Pyro. */
function watch() {
  const seen = { name: "", hasShell: false };

  const drawImage = ({ name }: { name: string }) => {
    if (name.startsWith("raptor")) seen.name = name;
    if (name.startsWith("shell")) seen.hasShell = true;
  };

  const context = new Proxy(
    {},
    {
      get: (_, key) => (key === "drawImage" ? drawImage : nothing),
      set: () => true,
    },
  );

  return { seen, context };
}

beforeEach(() => {
  paintSubject.mockImplementation(({ kind, name }: { kind: string; name: string }) => ({
    name: `${kind} ${name}`,
  }));
});

it.each([3, 8])(
  "keeps the legs going on a slow phone, and shows soon what Pyro turns into: run %i",
  (seed) => {
    const painter = new SlowPainter();
    const sprites = new Sprites(painter as unknown as Painter);
    const pyro = new Pyro(sprites);
    const run = new Run(seed);
    const { seen, context } = watch();

    const look: Look = {
      time: 0,
      plumage: "dawn",
      dark: false,
      night: 0,
      calm: true,
      waiting: false,
    };

    let shown = "";
    let still = 0;
    let longest = 0;
    let bare = 0;
    let barest = 0;

    sprites.fit(1.5);

    while (run.meters < 6_000) {
      for (let tick = 0; tick < FRAME / TICK; tick += 1) {
        // Nothing hurts, so the run goes on.
        Object.assign(run, { mercy: 5 });

        const beat = run.seconds % 2.2;

        run.step({ jump: beat > 1 && beat < 1.25, duck: false });
      }

      look.time += FRAME;
      look.night = moodAt(run.x / METER, false, run.road).night;
      painter.pass(FRAME);

      const view = { context, brush: context, ground: 200, width: 900, night: look.night };

      seen.hasShell = false;
      pyro.follow(run, FRAME);
      pyro.draw(run, look, { view: view as unknown as View, scale: 1.5, stand: 100 });
      while (sprites.takeTurn() && pyro.prepare(run, look));

      const isRunning = run.grounded && !run.riding && run.meters > 50;

      still = isRunning && seen.name === shown ? still + FRAME : 0;
      longest = Math.max(longest, still);
      shown = seen.name;

      const isBare = isRunning && run.powers.has("egg") && !seen.hasShell;

      bare = isBare ? bare + FRAME : 0;
      barest = Math.max(barest, bare);
    }

    expect(longest).toBeLessThan(STILL);
    expect(barest).toBeLessThan(LATE);
  },
);
