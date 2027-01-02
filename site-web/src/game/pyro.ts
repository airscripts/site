import type { Pose } from "../world/raptor";
import type { Plumage } from "../world/raptor/skins";
import type { View } from "../world/view";
import { heightSeen, JUMP_FRAMES, jumpFrame, jumpPose, LOADED, LOADS, weightAt } from "./moves";
import { STAGES } from "./growth";
import { LEAP, REX_SIZE, type Run, TINY } from "./run";
import type { Power } from "./course";
import { drawEggHome, drawHaven, drawHearts, isHatched, laidAt } from "./finale";
import { MOUND_FRAMES } from "./signs";
import { lightsOf, type Look as Dress, raptorSubjects, type Sprites } from "./sprites";
import { MOUNT_FRAMES, type Subject } from "./subjects";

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

const CHICK = { size: 0.46, shelled: false };

/** One picture of a turn of the legs of a chick. The second one still wears its shell. */
const chickOf = (frame: number, index: number): Picture => ({
  name: `chick ${frame}`,
  pose: {
    age: 0,
    stride: 1,
    phase: (frame / STRIDES) * Math.PI * 2,
    shell: index === 1,
  },
});

const chicksOf = ({ plumage, night }: Look) =>
  CHICKS_BEHIND.flatMap((_, index) =>
    Array.from({ length: STRIDES }, (_, frame) => chickOf(frame, index)),
  ).flatMap(({ name, pose }) => raptorSubjects(name, pose, { plumage, night, ...CHICK }));

/** How large the picture of a young one is, compared with its body: it is stout. */
const STOUT = 1.2;

/** So many meters ahead Pyro is painted as it will look in its next stage. */
const GROWS_IN = 110;

export interface Look {
  time: number;
  plumage: Plumage;
  /** Whether the run begins at night. */
  dark: boolean;
  /** How dark it is right now, from 0 to 1. */
  night: number;
  /** Whether the visitor asked for less motion: then only what matters moves. */
  calm: boolean;
  /** Whether Pyro waits for the run to begin. */
  waiting: boolean;
  /** The seconds since the run ended. */
  since?: number;
  /** Whether Pyro poses for a picture, whatever just happened. */
  posing?: boolean;
}

/** How Pyro will look, where it is not as now. */
interface Outfit {
  age?: number;
  size?: number;
  shelled?: boolean;
}

/** What Pyro wears, and how large it is while it does. */
interface Worn {
  worn: Pose;
  look: Dress;
  size: number;
}

/** Where the picture of Pyro goes. */
interface Place {
  view: View;
  scale: number;
  stand: number;
}

/** Whether both are shown with the same pictures, those of the day, of the night, or both. */
const isLike = (one: Worn, other: Worn) =>
  one.size === other.size &&
  one.worn.age === other.worn.age &&
  one.look.shelled === other.look.shelled &&
  lightsOf(one.look.night).join() === lightsOf(other.look.night).join();

const stridesOf = (size: number) => (size > 1 ? LARGE_STRIDES : STRIDES);

interface Picture {
  name: string;
  pose: Pose;
}

/** One picture of a turn of the legs. LOW says how far the knees give way. */
const stepOf = (frame: number, strides: number, low: number): Picture => ({
  name: `run ${frame} ${low}`,
  pose: {
    phase: (frame / strides) * Math.PI * 2,
    stride: 1,
    crouch: low,
    look: low === 1 ? 0.2 : 0,
  },
});

/** So many pictures of a turn are enough for a moment, while the others are painted. */
const ROUGH = 5;

/** The picture of a rough turn that is nearest before FRAME. */
function roughOf(frame: number, strides: number) {
  const apart = Math.ceil(strides / ROUGH);

  return frame - (frame % apart);
}

/** All pictures of a turn of the legs, first those of a rough one. */
function turnOf(strides: number): Picture[] {
  const frames = Array.from({ length: strides }, (_, frame) => frame);
  const isRough = (frame: number) => roughOf(frame, strides) === frame;

  return [...frames.filter(isRough), ...frames.filter((frame) => !isRough(frame))].map((frame) =>
    stepOf(frame, strides, 0),
  );
}

const TURN_STEPS = turnOf(STRIDES);
const LARGE_TURN_STEPS = turnOf(LARGE_STRIDES);

const stepsOf = (size: number) => (size > 1 ? LARGE_TURN_STEPS : TURN_STEPS);

const roughStepsOf = (size: number) => {
  const strides = stridesOf(size);

  return stepsOf(size).slice(0, Math.ceil(strides / Math.ceil(strides / ROUGH)));
};

/** A large Pyro takes so long to paint that every second picture of a jump has to do. */
const jumpFrameFor = (frame: number, strides: number) =>
  strides === LARGE_STRIDES ? frame - (frame % 2) : frame;

const jumpOf = (frame: number): Picture => ({ name: `jump ${frame}`, pose: jumpPose(frame) });

/** Crouched on the back of the ptero, with the wind in its tail. */
const RIDING: readonly Picture[] = [0, 1, 2, 3].map((wind) => ({
  name: `ride ${wind}`,
  pose: { stride: 0.2, crouch: 0.8, look: 0.3, sway: (wind / 4) * Math.PI * 2 },
}));

/** What Pyro looks quite different with, so that everything has to be painted anew. */
const isCostly = (power: Power) =>
  power === "rex" || power === "egg" || power === "ride" || power === "tiny" || power === "pack";

const MOUNTS = Array.from({ length: MOUNT_FRAMES }, (_, frame): Subject => ({
  kind: "mount",
  frame,
}));

/** How large the egg is that lies on the ground after a fall, and the first one sees of it. */
const EGG = 1.15;
const FALLEN = [0, 1 / 9].map((crack): Subject => ({ kind: "egg", crack, tilt: 0, size: EGG }));

/** How many pictures one breath has while Pyro waits. */
const BREATHS = 20;

const restOf = (breath: number): Picture => ({
  name: `rest ${breath}`,
  pose: {
    stride: 0,
    sway: (breath / BREATHS) * Math.PI * 2,
    look: 0.4,
    blink: breath === 3,
  },
});

const RESTING = Array.from({ length: BREATHS }, (_, breath) => restOf(breath));

const LOAD: Picture = { name: "load", pose: LOADED };

/** The wings beat once: down, and up again. Meanwhile the legs hang. */
const BEATS = [0.95, 0.6, 0.15, 0.55] as const;

const beatOf = (beat: number): Picture => ({
  name: `beat ${beat}`,
  pose: { ...jumpPose(jumpFrame(0.1)), flap: BEATS[beat]!, jaw: 0.25 },
});

const glideOf = (beat: number): Picture => ({
  name: `glide ${beat}`,
  pose: { ...jumpPose(jumpFrame(-0.3)), pitch: 0, flap: 0.8 + beat * 0.2, jaw: 0.3 },
});

/** Everything that Pyro does at that size: running, a jump, and the first steps after it. */
function movesFor(strides: number): Picture[] {
  const jumps = Array.from({ length: JUMP_FRAMES }, (_, frame) => jumpFrameFor(frame, strides));

  return [
    ...turnOf(strides),
    LOAD,
    ...[...new Set(jumps)].map(jumpOf),
    ...BEATS.map((_, beat) => beatOf(beat)),
    glideOf(0),
    glideOf(1),
    ...Array.from({ length: strides }, (_, frame) =>
      stepOf(frame, strides, weightAt(frame / strides)),
    ),
  ];
}

const MOVES = movesFor(STRIDES);
const LARGE_MOVES = movesFor(LARGE_STRIDES);

const movesOf = (size: number) => (size > 1 ? LARGE_MOVES : MOVES);

/** How fast the body goes from one way it is held to another, in jumps for each second. */
const TURNS = 9;

/** How long one beat of the wings takes, in seconds. */
const BEAT = 0.3;

/** Pyro in every state: running, riding, fallen, small, and very large. */
export class Pyro {
  private place!: Place;
  private way: { x: number; height: number }[] = [];

  /** Where Pyro touched the ground last: its steps begin there. */
  private landed = -Infinity;
  private isUp = false;
  /** The seconds since the feet left the ground, and since the last beat of the wings. */
  private air = 0;
  private beat = BEAT;
  private flaps = 0;
  /** From 1, pushing off, to -1, reaching for the ground. */
  private rise = 1;

  /** The run that Pyro was seen in last, and what it wore there. */
  private seen: { run: Run; dressed: Worn } | undefined;

  constructor(private readonly sprites: Sprites) {}

  /** Follows the jump, so that no picture leaps to the next one. */
  follow(run: Run, step: number) {
    const isUp = !run.grounded && !run.riding;

    if (run.x < this.landed) this.landed = -Infinity;

    if (isUp && !this.isUp) {
      this.air = 0;
      this.rise = 1;
      this.flaps = run.flaps;
    } else if (!isUp && this.isUp) this.landed = run.x;

    this.isUp = isUp;
    this.air += step;
    this.beat += step;

    if (run.flaps !== this.flaps) {
      this.flaps = run.flaps;
      this.beat = 0;
    }

    const wanted = Math.max(-1, Math.min(1, run.rise / LEAP));
    const most = TURNS * step;

    this.rise += Math.max(-most, Math.min(most, wanted - this.rise));
  }

  /** How high the feet are seen: a little less than they are, while the legs still push. */
  private heightOf(run: Run) {
    return this.isUp ? run.height * heightSeen(this.air) : run.height;
  }

  /** How often the legs have turned since the feet touched the ground. */
  private turnsOf(run: Run, size: number) {
    return (run.x - Math.max(0, this.landed)) / (TURN * size);
  }

  /** Which picture of the turn it is. */
  private frameOf(run: Run, size: number) {
    return Math.floor((this.turnsOf(run, size) % 1) * stridesOf(size));
  }

  /** What Pyro does right now, on the ground or in the air. */
  private moving(run: Run, time: number, size: number): Picture {
    if (run.gliding) return glideOf(Math.floor(time * 7) % 2);

    if (!run.grounded) {
      if (this.air < LOADS) return LOAD;

      if (this.beat < BEAT) return beatOf(Math.floor((this.beat / BEAT) * BEATS.length));

      return jumpOf(jumpFrameFor(jumpFrame(this.rise), stridesOf(size)));
    }

    const strides = stridesOf(size);
    const turns = this.turnsOf(run, size);
    const frame = this.frameOf(run, size);

    if (run.ducking) return stepOf(frame, strides, 1);

    return stepOf(frame, strides, turns < 1 && this.landed > 0 ? weightAt(frame / strides) : 0);
  }

  /** The same, with a step of the rough turn for one that is not painted yet. */
  private stepping(run: Run, time: number, dressed: Worn): Picture {
    const { size } = dressed;
    const moving = this.moving(run, time, size);
    const isStep = run.grounded && !run.gliding && !run.ducking;

    if (!isStep || this.isPainted([moving], dressed)) return moving;

    const strides = stridesOf(size);
    const rough = stepOf(roughOf(this.frameOf(run, size), strides), strides, 0);

    return this.isPainted([rough], dressed) ? rough : moving;
  }

  draw(run: Run, look: Look, place: Place) {
    this.place = place;

    const { time, calm, posing = false } = look;
    const { scale, stand } = this.place;
    const { context, ground, brush } = this.place.view;
    const feet = ground + 1 - (posing ? 0 : this.heightOf(run) * scale);

    if (posing) return this.drawRaptor(run, look, feet);
    if (run.hatching) return this.drawFallen(run, time, calm);

    if (run.powers.has("dash")) this.drawFlames(feet, time);
    this.lead(run, look);

    if (run.isSpared && !calm && (time * SIGNALS) % 1 < 0.35) return;

    if (run.riding) {
      const frame = Math.floor(time * 12) % MOUNT_FRAMES;

      this.sprites.sign(context, stand + 6 * scale, feet + 8 * scale, { kind: "mount", frame });
    }

    if (run.isBelow) return this.drawBelow(run, look);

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

    this.sprites.egg(context, stand, ground + 1, { crack, tilt, night, size: EGG });
  }

  /** The chicks run where Pyro was a moment ago, so they jump a moment later. */
  private lead(run: Run, { time, plumage }: Look) {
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
      const { name, pose } = chickOf(frame, index);
      const feet = ground + 1 - then.height * scale;
      const look = { night, plumage, ...CHICK };

      this.sprites.raptor(context, stand - behind * scale, feet, name, pose, look);
    }
  }

  /** The size of the picture, how grown it looks, and what it wears: now, or as told. */
  private dress(
    run: Run,
    { plumage, night }: Look,
    { age = run.growth, size = run.size, shelled = run.powers.has("egg") }: Outfit = {},
  ): Worn {
    return {
      size,
      worn: { age, shell: shelled || age === 0 },
      look: { night, plumage, size: size * (STOUT + (1 - STOUT) * age), shelled },
    };
  }

  /** What Pyro wears while it runs. Another look, or another light, waits until a rough turn of its legs
   * is painted, and Pyro runs on in the last one, because its legs must never stand still. */
  private dressed(run: Run, seen: Look): Worn {
    const wanted = this.dress(run, seen);
    const last = this.seen?.run === run ? this.seen.dressed : undefined;

    if (last && !isLike(last, wanted) && !this.isPainted(roughStepsOf(wanted.size), wanted)) {
      // Nobody runs in daylight through the dark.
      const isFar = Math.abs(seen.night - last.look.night) > 0.5;

      return isFar ? { ...last, look: { ...last.look, night: seen.night } } : last;
    }

    this.seen = { run, dressed: wanted };

    return wanted;
  }

  private isPainted(pictures: readonly Picture[], { worn, look }: Worn) {
    return pictures.every(({ name, pose }) =>
      this.sprites.has(raptorSubjects(name, { ...worn, ...pose }, look), look.night),
    );
  }

  /** Has one picture painted before it is needed, because that takes long, and tells whether there
   * was one. First come those of right now, then those of a power that is just ahead, and then those
   * of the next stage. */
  prepare(run: Run, look: Look): boolean {
    const { waiting, night } = look;
    const dress = this.dress(run, look);

    // Who waits is shown grown up.
    if (waiting && this.paintOne(RESTING, { ...dress, worn: {} }, night)) return true;
    if (!run.hatching && this.paintOne(movesOf(run.size), dress, night)) return true;

    const coming = run.things.find(
      (thing) => thing.kind === "gift" && thing.x > run.x && isCostly(thing.power),
    );

    if (coming?.kind === "gift" && this.preparePower(coming.power, run, look)) return true;

    const { meters, regrown } = run;
    const next = regrown ?? STAGES.find(({ from }) => from > meters && from < meters + GROWS_IN);

    if (next && this.paintOne(movesOf(next.size), this.dress(run, look, next), night)) return true;

    return this.sprites.prepare(FALLEN, Math.round(night));
  }

  private preparePower(power: Power, run: Run, look: Look): boolean {
    if (power === "ride" && this.sprites.prepare(MOUNTS, 0)) return true;
    if (power === "pack") return this.sprites.prepare(chicksOf(look), Math.round(look.night));

    const size = power === "rex" ? REX_SIZE : power === "tiny" ? run.size * TINY : run.size;
    const dress = this.dress(run, look, {
      size,
      shelled: power === "egg" || run.powers.has("egg"),
    });

    return this.paintOne(power === "ride" ? RIDING : stepsOf(size), dress, look.night);
  }

  /** Has the first of PICTURES painted that is not there yet, and tells whether there was one. */
  private paintOne(
    pictures: readonly Picture[],
    { worn, look }: ReturnType<Pyro["dress"]>,
    night: number,
  ) {
    return this.sprites.prepare(
      pictures.flatMap(({ name, pose }) => raptorSubjects(name, { ...worn, ...pose }, look)),
      night,
    );
  }

  private drawRaptor(run: Run, seen: Look, feet: number) {
    const { time, plumage, waiting, posing } = seen;
    const { sprites } = this;
    const { scale, stand } = this.place;
    const { context, night } = this.place.view;
    const isRunning = !posing && !waiting && !run.riding && !run.over && !run.isHome;
    const dressed = isRunning ? this.dressed(run, seen) : this.dress(run, seen);
    const { worn } = dressed;
    const look = posing ? { night, plumage, size: 1, shelled: false } : dressed.look;
    const { size } = look;

    // It rides on the back once it is warm, and in the story all the way: that is what it is about.
    const isCarried = run.warmth === 1 || run.reached !== undefined;

    if ((isCarried && !run.isHome) || posing) {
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
      const { name, pose } = RIDING[Math.floor(time * 6) % RIDING.length]!;

      sprites.raptor(context, stand, feet, name, { ...worn, ...pose }, look);
    } else if (run.isHome) {
      this.drawHome(run, seen, look, feet);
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
      const { name, pose } = restOf(Math.floor(time * 5) % BREATHS);

      sprites.raptor(context, stand, feet, name, pose, look);
    } else {
      const { name, pose } = this.stepping(run, time, dressed);

      sprites.raptor(context, stand, feet, name, { ...worn, ...pose }, look);
    }
  }

  /** The story is over: Pyro lays the last egg into a nest in the valley, and it hatches. */
  private drawHome(
    { size, growth }: Run,
    { time, calm, since = 0 }: Look,
    look: Parameters<Sprites["raptor"]>[5],
    feet: number,
  ) {
    const { place } = this;
    const { scale, stand } = place;
    const { context } = place.view;
    const breath = Math.floor(time * 5) % 20;
    const hop = calm ? 0 : Math.abs(Math.sin(time * 5)) * 9 * scale;
    const isLaying = laidAt(since) < 1;
    const sway = (breath / 20) * Math.PI * 2;

    drawHaven(this.sprites, place, since, { time, calm });

    this.sprites.raptor(
      context,
      stand,
      feet,
      isLaying ? "laying" : `home ${breath}`,
      isLaying
        ? { age: growth, stride: 0, look: 0.7, crouch: 0.35 }
        : { age: growth, stride: 0, sway, look: 0.7, blink: breath === 3 },
      look,
    );

    if (!isHatched(since)) return drawEggHome(this.sprites, place, { since, size, calm });

    this.sprites.raptor(
      context,
      stand + 74 * scale,
      feet - Math.round(5 * scale + hop),
      `hatched ${breath}`,
      { age: 0, stride: 0, sway, jaw: 0.6, shell: true },
      { ...look, size: 0.62, shelled: false },
    );

    drawHearts(place, since, calm);
  }

  /** Below the ground only the crest shows, over the earth that Pyro pushes up. */
  private drawBelow(run: Run, look: Look) {
    const { scale, stand } = this.place;
    const { context, ground, width } = this.place.view;
    const { size } = this.dressed(run, look);

    context.save();
    context.beginPath();
    context.rect(0, 0, width, ground - 2 * scale);
    context.clip();
    this.drawRaptor(run, look, ground + 31 * size * scale);
    context.restore();

    const turn = look.calm ? 0 : Math.floor(look.time * 12) % MOUND_FRAMES;

    // The earth rises out of the ground, so nothing of it lies over the ground.
    context.save();
    context.beginPath();
    context.rect(0, 0, width, ground + 1);
    context.clip();

    this.sprites.sign(context, stand + 16 * scale, ground + 3 * scale, {
      kind: "mound",
      frame: turn,
    });

    context.restore();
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
