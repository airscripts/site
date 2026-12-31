import type { Plumage } from "../world/raptor/skins";
import type { View } from "../world/view";
import { REX_SIZE, type Run } from "./run";
import type { Sprites } from "./sprites";

/** Pictures for one turn of the legs. A larger Pyro takes slower steps, and fewer pictures. */
const STRIDES = 20;
const LARGE_STRIDES = 12;

/** How far one turn of the legs carries, in units. */
const TURN = 92;

/** How far the tail reaches behind Pyro, in units. */
export const TAIL = 88;

/** How often something flashes in a second: more than three times could hurt somebody. */
export const SIGNALS = 2.5;

/** Where the chicks run: so much of the way from Pyro to the left edge, where the lava waits. */
const CHICKS_BEHIND = [0.36, 0.72];

/** How large the picture of a young one is, compared with its body: it is stout. */
const STOUT = 1.2;

/** One picture ahead of time for so many that are shown. */
const PREPARES = 4;

export interface Look {
  time: number;
  plumage: Plumage;
  /** Whether the run begins at night. */
  dark: boolean;
  /** Whether the visitor asked for less motion: then only what matters moves. */
  calm: boolean;
  /** Whether Pyro waits for the run to begin. */
  waiting: boolean;
  /** Whether Pyro poses for a picture, whatever just happened. */
  posing?: boolean;
}

/** Where the picture of Pyro goes. */
interface Place {
  view: View;
  scale: number;
  stand: number;
}

const stridesOf = (size: number) => (size > 1 ? LARGE_STRIDES : STRIDES);

const stepOf = (frame: number, strides: number, ducking: boolean) => ({
  name: `run ${frame} ${ducking}`,
  pose: {
    phase: (frame / strides) * Math.PI * 2,
    stride: 1,
    crouch: ducking ? 1 : 0,
    look: ducking ? 0.2 : 0,
  },
});

/** The step that Pyro takes where RUN is now. */
function running(run: Run) {
  const strides = stridesOf(run.size);
  const frame = Math.floor(((run.x / (TURN * run.size)) % 1) * strides);

  return stepOf(frame, strides, run.ducking);
}

/** Pyro in every state: running, riding, fallen, small, and very large. */
export class Pyro {
  private place!: Place;
  private way: { x: number; height: number }[] = [];
  private drawn = 0;

  constructor(private readonly sprites: Sprites) {}

  draw(run: Run, look: Look, place: Place) {
    this.place = place;

    const { time, calm, posing = false } = look;
    const { scale, stand } = this.place;
    const { context, ground, brush } = this.place.view;
    const feet = ground + 1 - (posing ? 0 : run.height * scale);

    if (posing) return this.drawRaptor(run, look, feet);
    if (run.hatching) return this.drawFallen(run, time, calm);

    if (run.powers.has("dash")) this.drawFlames(feet, time);
    this.follow(run, look);
    this.prepare(run, look);

    if (run.isSpared && !calm && (time * SIGNALS) % 1 < 0.35) return;

    if (run.riding) {
      this.sprites.mount(context, stand + 6 * scale, feet + 8 * scale, Math.floor(time * 11) % 4);
    }

    this.drawRaptor(run, look, run.riding ? feet - 20 * scale : feet);

    if (run.powers.has("magnet")) {
      const radius = ((time * 1.4) % 1) * 46;

      brush.color = "#ffe57e";

      for (let angle = 0; angle < Math.PI * 2; angle += 0.3) {
        const x = stand + Math.cos(angle) * (58 - radius) * scale;

        brush.dot(x, feet - (28 + Math.sin(angle) * (46 - radius)) * scale);
      }
    }
  }

  /** The egg that Pyro carried. It moves more and more, while the lava comes. */
  private drawFallen(run: Run, time: number, calm: boolean) {
    const { crack } = run.hatching!;
    const { stand } = this.place;
    const { context, ground, night } = this.place.view;
    const isEager = !calm && !run.over;
    const tilt = isEager ? Math.round(Math.sin(time * 9) * (1 + crack * 2)) * 0.06 : 0;

    this.sprites.egg(context, stand, ground + 1, { crack, tilt, night, size: 1.15 });
  }

  /** The chicks run where Pyro was a moment ago, so they jump a moment later. */
  private follow(run: Run, { time, plumage }: Look) {
    const { scale, stand } = this.place;
    const { context, ground, night } = this.place.view;

    const last = this.way.at(-1)?.x ?? -1;

    if (run.x < last) this.way = [];

    // A picture that waits adds nothing, however long it waits.
    if (run.x !== last) {
      this.way.push({ x: run.x, height: run.riding ? 0 : run.height });
      this.way = this.way.filter(({ x }) => x > run.x - 120);
    }

    for (const [index, part] of CHICKS_BEHIND.slice(0, run.chicks).entries()) {
      const behind = (part * stand) / scale;
      const then = this.way.find(({ x }) => x >= run.x - behind)!;
      const frame = Math.floor((time * 26 + index * 7) % STRIDES);
      const pose = {
        age: 0,
        stride: 1,
        phase: (frame / STRIDES) * Math.PI * 2,
        shell: index === 1,
      };
      const feet = ground + 1 - then.height * scale;

      this.sprites.raptor(context, stand - behind * scale, feet, `chick ${frame}`, pose, {
        night,
        plumage,
        size: 0.46,
        shelled: false,
      });
    }
  }

  /** A larger Pyro and a shell take long to paint, so their pictures are made while the token is
   * still ahead: one now and then, and the first steps do not stutter. */
  private prepare(run: Run, { plumage }: Look) {
    const coming = run.things.find(
      (thing) => thing.kind === "gift" && (thing.power === "rex" || thing.power === "egg"),
    );

    if (coming?.kind !== "gift" || coming.x < run.x) return;

    this.drawn += 1;
    if (this.drawn % PREPARES !== 0) return;

    const { power } = coming;
    const { growth } = run;
    const size = (power === "rex" ? REX_SIZE : run.size) * (STOUT + (1 - STOUT) * growth);
    const strides = stridesOf(size);
    const frame = (this.drawn / PREPARES) % strides;
    const { name, pose } = stepOf(frame, strides, false);
    const shelled = power === "egg" || run.powers.has("egg");

    this.sprites.prepare(
      name,
      { age: growth, shell: shelled || growth === 0, ...pose },
      { night: this.place.view.night, plumage, size, shelled },
    );
  }

  private drawRaptor(run: Run, { time, plumage, waiting, posing }: Look, feet: number) {
    const { sprites } = this;
    const { scale, stand } = this.place;
    const { context, night } = this.place.view;
    const { growth } = run;
    const shelled = run.powers.has("egg") && !posing;
    const size = posing ? 1 : run.size * (STOUT + (1 - STOUT) * growth);
    const look = { night, plumage, size, shelled };
    const worn = { age: posing ? 1 : growth, shell: shelled || (growth === 0 && !posing) };

    // It rides on the back, where the feathers keep it warm.
    if (run.warmth === 1 || posing) {
      const low = run.ducking || run.riding ? 30 : 41;

      sprites.egg(context, stand - 8 * size * scale, feet - low * size * scale, {
        crack: 0,
        tilt: -0.24,
        night,
        size: 0.5 * size,
      });
    }

    if (posing) {
      const pose = { phase: 1.1, stride: 1, jaw: 0.5, look: 0.3 };

      sprites.raptor(context, stand, feet, "pose", pose, look);
    } else if (run.riding) {
      const wind = Math.floor(time * 6) % 4;
      const pose = { ...worn, stride: 0.2, crouch: 0.8, look: 0.3, sway: (wind / 4) * Math.PI * 2 };

      sprites.raptor(context, stand, feet, `ride ${wind}`, pose, look);
    } else if (run.over) {
      const pose = {
        ...worn,
        stride: 0,
        jaw: 0.8,
        look: -0.4,
        flap: 0.5,
        blink: true,
        crouch: 0.2,
      };

      sprites.raptor(context, stand, feet, "over", pose, look);
    } else if (waiting) {
      const breath = Math.floor(time * 5) % 20;
      const pose = { stride: 0, sway: (breath / 20) * Math.PI * 2, look: 0.4, blink: breath === 3 };

      sprites.raptor(context, stand, feet, `rest ${breath}`, pose, look);
    } else if (run.grounded) {
      const { name, pose } = running(run);

      sprites.raptor(context, stand, feet, name, { ...worn, ...pose }, look);
    } else {
      const isRising = run.rise > 0;
      const wing = run.gliding || isRising ? Math.floor(time * 14) % 4 : 4;
      const pose = {
        ...worn,
        phase: isRising ? 0.8 : 2.2,
        stride: 0.7,
        flap: run.gliding ? 0.75 + (wing % 2) * 0.25 : [0.2, 0.55, 0.9, 0.55, 0.3][wing]!,
        jaw: run.gliding ? 0.3 : 0,
      };

      const name = `air ${isRising} ${run.gliding} ${wing}`;

      sprites.raptor(context, stand, feet, name, pose, look);
    }
  }

  private drawFlames(feet: number, time: number) {
    const { scale, stand } = this.place;
    const { brush } = this.place.view;

    ["#ffffff", "#ffd447", "#ff9a2e", "#e8503a"].forEach((color, index) => {
      brush.color = color;

      for (let lick = 0; lick < 4; lick += 1) {
        const wave = Math.sin(time * 26 + lick * 1.9 + index);
        const x = stand - (14 + index * 13 + wave * 5) * scale;

        brush.dot(x, feet - (14 + lick * 9 + wave * 3) * scale, 14 * scale, (6 - index) * scale);
      }
    });
  }
}
