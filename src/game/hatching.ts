/** So many taps break the shell, or holding for as many seconds. Whoever only holds still makes it,
 * so nobody has to be quick with their fingers. */
const TAPS = 9;
const HOLDING = 2;

/** How long it takes the lava to reach the first egg, in seconds. It comes sooner for each one after
 * that, but never too soon for whoever holds. */
const LAVA = { first: 4, less: 0.4, least: 2.8 };

/** Pyro fell, and the egg on its back opens or the lava comes. */
export class Hatching {
  /** From 0, whole, to 1, open. */
  crack = 0;
  private readonly total: number;
  left: number;

  /** So many eggs hatched BEFORE this one. */
  constructor(before = 0) {
    this.total = Math.max(LAVA.least, LAVA.first - LAVA.less * before);
    this.left = this.total;
  }

  get isOpen() {
    return this.crack >= 1;
  }

  get isLost() {
    return this.left <= 0;
  }

  /** From 1 to 0: how much time is left. */
  get hope() {
    return Math.max(0, this.left / this.total);
  }

  /** Lets SECONDS pass and tells whether a tap broke off some shell. */
  step(seconds: number, held: boolean, pressed: boolean): boolean {
    this.left -= seconds;
    if (held) this.crack += seconds / HOLDING;
    if (pressed) this.crack += 1 / TAPS;

    return pressed;
  }
}

/** How many feathers warm the next egg, after so many that were WARMED this way. Each takes three
 * times as many as the one before, so no run goes on forever from egg to egg. */
export const feathersFor = (warmed: number) => 120 * 3 ** warmed;
