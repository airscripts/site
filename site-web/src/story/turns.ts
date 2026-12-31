/** Without an event for this many milliseconds, the next one begins a new turn. */
const SILENCE = 140;

/** How far one has to scroll for a step, in pixels. */
const FAR = 8;

/** What is left of a swipe only gets slower. This many events that do not, and are not tiny, are a
 * hand that pushes on. */
const PUSHES = 3;
const TINY = 12;

/** Tells the turns of a wheel or a trackpad apart, of which each one is a step. A trackpad begins with
 * the smallest movements, and goes on for a while after the fingers left it. */
export class Turns {
  private last = -Infinity;
  private moved = 0;
  private speed = 0;
  private pushes = 0;
  private isSpent = false;

  /** The step that BY pixels at TIME ask for: 1, -1, or 0 for none. */
  read(by: number, time: number): number {
    const isNew = time - this.last > SILENCE || this.moved * by < 0;

    this.last = time;

    if (isNew) {
      this.moved = 0;
      this.pushes = 0;
      this.isSpent = false;
    }

    const speed = Math.abs(by);

    this.pushes = speed >= this.speed && speed >= TINY ? this.pushes + 1 : 0;
    this.speed = speed;
    this.moved += by;

    const asks = this.isSpent ? this.pushes >= PUSHES : Math.abs(this.moved) >= FAR;

    return asks ? Math.sign(by) : 0;
  }

  /** The step was taken, so the rest of this turn asks for nothing. */
  spend() {
    this.isSpent = true;
    this.pushes = 0;
  }
}
