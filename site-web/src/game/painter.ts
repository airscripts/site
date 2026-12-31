import type { Subject } from "./subjects";

/** What the other thread shall paint. */
export interface Order {
  name: string;
  subject: Subject;
  scale: number;
  night: number;
}

/** What it has painted. */
export interface Painted {
  name: string;
  scale: number;
  picture: ImageBitmap;
}

/** So many orders wait at most, unless something is needed at once, which then never waits long. */
const WAITING = 4;

const canPaint = () => typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined";

/** Paints in another thread, so that the run never stops for a picture. */
export class Painter {
  private worker: Worker | undefined;
  private readonly ordered = new Set<string>();
  private deliver: (painted: Painted) => void = () => {};

  constructor() {
    if (!canPaint()) return;

    try {
      this.worker = new Worker(new URL("./painter.worker.ts", import.meta.url), { type: "module" });
    } catch {
      return;
    }

    this.worker.addEventListener("message", ({ data }: MessageEvent<Painted>) => {
      this.ordered.delete(keyOf(data));
      this.deliver(data);
    });

    // An old browser may have no canvas there, and then whoever asks paints without it.
    this.worker.addEventListener("error", () => this.stop());
  }

  /** Whether orders are carried out. */
  get isWorking() {
    return this.worker !== undefined;
  }

  get hasTime() {
    return this.isWorking && this.ordered.size < WAITING;
  }

  onPainted(deliver: (painted: Painted) => void) {
    this.deliver = deliver;
  }

  has(order: Pick<Order, "name" | "scale">) {
    return this.ordered.has(keyOf(order));
  }

  order(order: Order) {
    if (!this.worker || this.has(order)) return;

    this.ordered.add(keyOf(order));
    this.worker.postMessage(order);
  }

  private stop() {
    this.worker?.terminate();
    this.worker = undefined;
    this.ordered.clear();
  }
}

const keyOf = ({ name, scale }: Pick<Order, "name" | "scale">) => `${name} ${scale}`;
