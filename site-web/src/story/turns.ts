/** Without an event for this many milliseconds, the next one begins a new turn. */
const SILENCE = 140;

/** How far one has to scroll for a step, in pixels. */
const FAR = 8;

/** What is left of a swipe only gets slower. This many events that get faster, and are not tiny, are a
 * hand that pushes on. */
const PUSHES = 3;
const TINY = 12;

/** The notches of a wheel are all the same, and as large as this. */
const NOTCH = 100;

/** Tells the turns of a wheel or a trackpad apart, of which each one is a step. A trackpad begins with
 * the smallest movements, and goes on for a while after the fingers left it. */
export class Turns {
  private last = -Infinity;
  private moved = 0;
  /** How far the other way it went since. A finger that leaves may slip back by a pixel. */
  private slipped = 0;
  private speed = 0;
  private pushes = 0;
  private isSpent = false;

  /** The step that BY pixels at TIME ask for: 1, -1, or 0 for none. */
  read(by: number, time: number): number {
    if (time - this.last > SILENCE) this.begin(0);

    this.last = time;

    if (this.moved * by < 0) {
      this.slipped += by;

      if (Math.abs(this.slipped) < FAR) return 0;

      this.begin(this.slipped);
    } else {
      this.moved += by;
      this.slipped = 0;
    }

    const speed = Math.abs(by);
    const isPush =
      speed >= TINY && (speed > this.speed || (speed === this.speed && speed >= NOTCH));

    this.pushes = isPush ? this.pushes + 1 : 0;
    this.speed = speed;

    const asks = this.isSpent ? this.pushes >= PUSHES : Math.abs(this.moved) >= FAR;

    return asks ? Math.sign(by) : 0;
  }

  /** The step was taken, so the rest of this turn asks for nothing. */
  spend() {
    this.isSpent = true;
    this.pushes = 0;
  }

  private begin(moved: number) {
    this.moved = moved;
    this.slipped = 0;
    this.speed = 0;
    this.pushes = 0;
    this.isSpent = false;
  }
}
