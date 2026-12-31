/** At most this part of the time goes into pictures, so that a page always has time to answer. */
const SHARE = 0.65;

/** Pictures come more often again only when they would take less than this part. The space between
 * the two keeps the rhythm from changing back and forth. */
const RELAXED = 0.5;

/** How much one measurement counts against all those before it. */
const WEIGHT = 0.1;

/** The longest time between two pictures, in milliseconds: never fewer than 30 in a second. */
const LONGEST = 34;

/** Decides which refreshes of the screen get a picture: all of them, or half as many as long as the
 * machine is too slow. So a screen with 120 Hz shows 120 pictures a second, then 60, then 30. An even
 * rhythm looks smoother than a faster one with gaps. */
export class Rhythm {
  /** Each picture stays for so many refreshes. */
  every = 1;

  private refresh = LONGEST;
  /** What a picture takes on the whole, and what the last one took. */
  private cost = 0;
  private last = 0;
  private waited = 0;
  private before: number | undefined;

  /** Tells whether the refresh at NOW, in milliseconds, gets a picture. */
  isDue(now: number): boolean {
    const gap = now - (this.before ?? now - LONGEST);

    this.before = now;

    // The shortest gap is that of the screen. It may grow again, as on a window that moved to another
    // one, but not when a picture filled the gap: then the machine was late, and not the screen.
    const growth = this.last < RELAXED * gap ? 1.01 : 1;

    if (gap > 0) this.refresh = Math.min(this.refresh * growth, gap, LONGEST);

    this.waited += 1;

    if (this.waited < this.every) return false;

    this.waited = 0;

    return true;
  }

  /** Learns how many milliseconds a picture took. */
  took(cost: number) {
    this.last = cost;
    this.cost += (cost - this.cost) * WEIGHT;

    const time = this.refresh * this.every;

    if (this.cost > SHARE * time && time * 2 <= LONGEST) this.every *= 2;
    else if (this.every > 1 && this.cost < (RELAXED * time) / 2) this.every /= 2;
  }
}
