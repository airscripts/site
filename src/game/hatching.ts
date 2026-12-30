/** So many taps break the shell, or holding for as many seconds. Whoever only holds still makes it,
 * so nobody has to be quick with their fingers. */
const TAPS = 9;
const HOLDING = 3;

/** How long it takes the lava to reach the egg, in seconds. */
const WARM = 4;

/** Pyro fell, and the egg on its back opens or the lava comes. */
export class Hatching {
  /** From 0, whole, to 1, open. */
  crack = 0;
  left = WARM;

  get isOpen() {
    return this.crack >= 1;
  }

  get isLost() {
    return this.left <= 0;
  }

  /** From 1 to 0: how much time is left. */
  get hope() {
    return Math.max(0, this.left / WARM);
  }

  /** Lets SECONDS pass and tells whether a tap broke off some shell. */
  step(seconds: number, held: boolean, pressed: boolean): boolean {
    this.left -= seconds;
    if (held) this.crack += seconds / HOLDING;
    if (pressed) this.crack += 1 / TAPS;

    return pressed;
  }
}

/** How many feathers warm the next egg, after so many that hatched. */
export const feathersFor = (hatched: number) => 100 * 2 ** hatched;
