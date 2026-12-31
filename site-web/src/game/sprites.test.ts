import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Order, Painted, Painter } from "./painter";
import { Sprites } from "./sprites";

const paintSubject = vi.hoisted(() => vi.fn());

vi.mock("./subjects", async (original) => ({
  ...(await original<typeof import("./subjects")>()),
  paintSubject,
}));

/** Another thread that delivers only when the test says so. */
class Slow {
  isWorking = true;
  hasTime = true;
  orders: Order[] = [];
  private deliver: (painted: Painted) => void = () => {};

  onPainted(deliver: (painted: Painted) => void) {
    this.deliver = deliver;
  }

  has({ name }: Pick<Order, "name">) {
    return this.orders.some((order) => order.name === name);
  }

  order(order: Order) {
    this.orders.push(order);
  }

  finish(isWanted: (order: Order) => boolean = () => true) {
    const done = this.orders.filter(isWanted);

    this.orders = this.orders.filter((order) => !done.includes(order));

    return done.map(({ name, scale }) => {
      const picture = { from: "thread", name, close: vi.fn() };

      this.deliver({ name, scale, picture: picture as unknown as ImageBitmap });

      return picture;
    });
  }
}

/** Shows a rolling stone at TIME, and tells the names of the pictures that were copied. */
function roll(sprites: Sprites, time: number, night: number) {
  const copied: { name: string; alpha: number }[] = [];

  const context = {
    globalAlpha: 1,

    drawImage({ name }: { name: string }) {
      copied.push({ name, alpha: this.globalAlpha });
    },
  };

  sprites.hazard(context as unknown as CanvasRenderingContext2D, 0, 0, "roller", {
    night,
    time,
    zone: "meadow",
  });

  return copied;
}

const FRAME = 1 / 11;

describe("the pictures of what moves", () => {
  let painter: Slow;
  let sprites: Sprites;

  beforeEach(() => {
    paintSubject.mockReset();

    paintSubject.mockImplementation((subject: { frame: number }, _: number, night: number) => ({
      name: `here ${subject.frame} at ${night}`,
    }));

    painter = new Slow();
    sprites = new Sprites(painter as unknown as Painter);
    sprites.fit(1);

    // One delivery shows that the thread works.
    sprites.prepare([{ kind: "egg", crack: 0, tilt: 0, size: 1 }], 0);
    painter.finish();
  });

  it("shows the last one until the next one is there", () => {
    const [first] = roll(sprites, 0, 0);

    expect(roll(sprites, FRAME * 1.5, 0)).toEqual([first]);
    expect(paintSubject).toHaveBeenCalledTimes(1);

    const [next] = painter.finish();

    expect(roll(sprites, FRAME * 1.5, 0)).toEqual([{ name: next!.name, alpha: 1 }]);
  });

  it("goes on with whatever has arrived, so that nothing stands still for long", () => {
    roll(sprites, 0, 0);
    roll(sprites, FRAME * 1.5, 0);
    roll(sprites, FRAME * 2.5, 0);

    const [second, third] = painter.finish();

    // The one of now is still missing, but both of the moments before it are there.
    expect(roll(sprites, FRAME * 3.5, 0)).toEqual([{ name: third!.name, alpha: 1 }]);
    expect(second!.name).not.toBe(third!.name);
  });

  it("never flashes into daylight while one of both lights is missing", () => {
    const dusk = roll(sprites, 0, 0.8);

    expect(dusk.map(({ alpha }) => alpha)).toEqual([1, 0.8]);

    roll(sprites, FRAME * 1.5, 0.8);
    painter.finish(({ night }) => night === 0);

    expect(roll(sprites, FRAME * 1.5, 0.8)).toEqual(dusk);
  });

  it("paints at once rather than show the light of day in the dark", () => {
    roll(sprites, 0, 0);

    const copied = roll(sprites, FRAME * 1.5, 0.6);

    expect(copied.map(({ alpha }) => alpha)).toEqual([1, 0.6]);
    expect(copied[1]!.name).toContain("at 1");
  });

  it("throws a picture away that was made for another size", () => {
    roll(sprites, 0, 0);
    roll(sprites, FRAME * 1.5, 0);
    sprites.fit(2);

    const [late] = painter.finish();

    expect(late!.close).toHaveBeenCalled();
    expect(roll(sprites, FRAME * 1.5, 0)[0]!.name).toContain("here");
  });

  it("paints by itself once the thread has failed", () => {
    roll(sprites, 0, 0);
    painter.isWorking = false;

    expect(roll(sprites, FRAME * 1.5, 0)[0]!.name).toContain("here 1");
  });
});
