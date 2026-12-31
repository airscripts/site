import { FORESTS, Landscape } from "../world/landscape";
import { clamp, noise } from "../world/math";
import { FLIES, liftOf, tallOf, widthOf } from "./bodies";
import { type Arrival, Foe } from "./foe";
import { SPOILS } from "./bosses";
import type { Obstacle, Thing } from "./course";
import { canopyRow, drawIslands, hillsRow } from "./hills";
import { METER } from "./pace";
import { pixelFont } from "./font";
import { moodAt, nextAt } from "./moods";
import { Lava } from "./lava";
import type { Event, Run } from "./run";
import { type Look, Pyro, SIGNALS, TAIL } from "./pyro";
import { drawRoof, Scenery } from "./scenery";
import { DOOM_FRAMES, EMBER_FRAMES, GUEST_FRAMES } from "./signs";
import type { Painter } from "./painter";
import { hazardSubjects, Sprites } from "./sprites";
import type { Subject } from "./subjects";
import { drawWeather } from "./weather";
import { zoneAt } from "./zones";

/** How many units one wants to see at least, across and upwards. */
const WIDE = 430;
const HIGH = 158;

/** From this width on, in units, there is room enough for a boss. */
const ROOMY = 560;

/** Larger pictures take longer to paint than one frame lasts. */
const LARGEST = 1.5;

/** From how far away a stone of the volcano is seen to fall. */
const FALL = 185;

/** How often dust rises in a usual step where something breaks out of the ground. */
const DUST = 0.4;

/** So many times in a second a hit moves the picture. */
const JOLTS = 30;

/** One picture ahead of time for so many that are shown. */
const PREPARES = 4;

/** Where nothing was missing, one looks again after so many pictures. */
const LOOKS = 6;

const HILLS = Object.values(FORESTS);

/** What one sees of something that Pyro can meet. */
function subjectOf(thing: Exclude<Thing, Obstacle>, run: Run, time: number): Subject {
  switch (thing.kind) {
    case "feather":
      return {
        kind: "feather",
        material: thing.isGold ? "gold" : run.worthOf(thing.x).material,
      };
    case "ember":
      return { kind: "ember", frame: Math.floor(time * 12) % EMBER_FRAMES };
    case "guest":
      return {
        kind: "guest",
        guest: thing.guest,
        frame: Math.floor(time * 9) % GUEST_FRAMES[thing.guest],
      };
    case "gift":
      return { kind: "gift", power: thing.power };
    case "keepsake":
      return { kind: "keepsake", keepsake: thing.keepsake };
    default:
      return { kind: "legend" };
  }
}

/** All pictures of THING, whatever it does. */
function allOf(thing: Thing, run: Run): Subject[] {
  if (thing.kind === "hazard") {
    return hazardSubjects(thing.hazard, zoneAt(thing.x / METER, run.road).name);
  }

  const subject = subjectOf(thing, run, 0);

  if (subject.kind !== "guest" && subject.kind !== "ember") return [subject];

  const count = subject.kind === "guest" ? GUEST_FRAMES[subject.guest] : EMBER_FRAMES;

  return Array.from({ length: count }, (_, frame) => ({ ...subject, frame }));
}

/** What decides how something looks right now. */
interface Light {
  time: number;
  night: number;
  calm: boolean;
}

/** Draws a run in the landscape of the site. */
export class Scene {
  readonly landscape: Landscape;

  private readonly sprites: Sprites;
  private readonly scenery = new Scenery();
  private readonly lava = new Lava();
  private readonly pyro: Pyro;
  private readonly foe: Foe;
  private scale = 1;
  private drawn = 0;
  /** The picture with which one looks again for something to paint. */
  private nextLook = 0;
  private shaken = 0;
  private flashes: { x: number; y: number; text: string; age: number; sum: number }[] = [];

  constructor(
    canvas: HTMLCanvasElement,
    /** The size of the picture, unless it fills what is around the canvas. */
    private readonly size?: { clientWidth: number; clientHeight: number },
    /** Who paints ahead of time, unless there is only one picture. */
    painter?: Painter,
  ) {
    this.sprites = new Sprites(painter);
    this.pyro = new Pyro(this.sprites);
    this.foe = new Foe(this.sprites);

    this.landscape = new Landscape(canvas, {
      lights: { wide: 0.3, narrow: 0.4 },
      volcano: { wide: 0.68, narrow: 0.62 },
      bare: true,
    });
  }

  /** Pixels are as large as they can be while one still sees far enough. */
  private fit() {
    const frame = this.size ?? this.landscape.view.canvas.parentElement!;
    const { clientWidth, clientHeight } = frame;
    const cell = Math.floor(Math.min(clientWidth / WIDE, clientHeight / (HIGH * 1.1)));

    const unit = (width: number, height: number) =>
      clamp(Math.min(width / WIDE, (height * 0.9) / HIGH) * 1.15, 1, 2.2);

    this.landscape.fit(Math.max(1, cell), unit, frame);

    const { width, ground } = this.landscape.view;

    // Steps keep the pictures from being painted again for each pixel of a resize.
    const scale = Math.min(width / WIDE, ground / HIGH, LARGEST);

    this.scale = Math.max(0.3, Math.round(scale * 20) / 20);
    this.sprites.fit(this.scale);
  }

  /** Where Pyro stands: with the whole tail in sight where there is room, and most of the way ahead. */
  get stand() {
    if (this.size) return Math.round(TAIL * 1.15 * this.scale);

    const { scale, landscape, foe } = this;
    const { width } = landscape.view;
    const usual = clamp(width * 0.2, 60 * scale, TAIL * scale);

    if (width > ROOMY * scale) return Math.round(usual);

    // A step back before a boss, so one sees longer what it throws.
    return Math.round(usual - (usual - 60 * scale) * foe.presence);
  }

  /** Feathers that come together show one sum, because many small numbers hide each other. */
  private addPoints(points: number) {
    const last = this.flashes.find(({ sum, age }) => sum > 0 && age < 0.45);

    if (last) {
      last.sum += points;
      last.text = `+${last.sum}`;
      last.age = Math.min(last.age, 0.1);
    } else {
      const { ground } = this.landscape.view;
      const x = this.stand + 34 * this.scale;

      this.flashes.push({
        x,
        y: ground - 74 * this.scale,
        text: `+${points}`,
        age: 0,
        sum: points,
      });
    }
  }

  /** For the greatest moment there is: sparks over the whole land. */
  celebrate() {
    const { particles, view } = this.landscape;

    for (let part = 0.1; part < 1; part += 0.1) {
      particles.burst(
        view.width * part,
        view.ground * (0.3 + (Math.round(part * 10) % 3) * 0.14),
        26,
      );
    }
  }

  /** Sparks and dust for what just happened. */
  show(event: Event, run: Run, calm: boolean) {
    const { particles, view } = this.landscape;
    const at = (x: number, above: number) => this.place(run, x, above);
    const say = (x: number, y: number, text: string) =>
      this.flashes.push({ x, y, text, age: 0, sum: 0 });
    const middle = view.ground - (run.height + 26) * this.scale;

    switch (event.kind) {
      case "land":
        if (run.powers.has("rex")) {
          if (!calm) this.shaken = 0.22;

          for (const away of [60, 130, 200, 270, 340]) {
            particles.kick(this.stand + away * this.scale, view.ground - 1);
          }
        }

        particles.kick(this.stand, view.ground - 1);
        break;
      case "jump":
        particles.kick(this.stand, view.ground - 1);
        break;
      case "flap":
        particles.burst(this.stand, middle, 7);
        break;
      case "feather": {
        const { x, y } = at(event.x, event.above);

        particles.burst(x, y, 4);
        this.addPoints(event.points);
        break;
      }
      case "near":
        say(this.stand + 14 * this.scale, middle - 34 * this.scale, "Close!");
        break;
      case "smash": {
        const { x, y } = at(event.x, event.above);

        particles.burst(x, y, 24);
        if (!calm) this.shaken = 0.18;
        break;
      }
      case "saved":
        particles.burst(this.stand, middle, 34);
        if (!calm) this.shaken = 0.25;
        break;
      case "power":
        particles.burst(this.stand, middle, 18);
        break;
      case "guest": {
        const { x, y } = at(event.x, event.above);

        particles.burst(x, y, 40);
        break;
      }
      case "fallen":
        particles.burst(this.stand, middle, 30);
        if (!calm) this.shaken = 0.35;
        break;
      case "grown":
        particles.burst(this.stand, middle, 40);
        break;
      case "boss":
        if (!calm) this.shaken = 0.4;
        break;
      case "ember": {
        const { x, y } = at(event.x, event.above);

        particles.burst(x, y, 14);
        this.foe.throw(event.above);
        break;
      }
      case "rage":
        this.foe.act("rage");
        if (!calm) this.shaken = 0.8;
        break;
      case "beaten":
        say(view.width * 0.62, view.ground - 92 * this.scale, `+${SPOILS.points}`);
        if (!calm) this.shaken = 0.8;
        break;
      case "crack":
        particles.burst(this.stand, middle, 6);
        break;
      case "hatched":
        particles.burst(this.stand, middle, 70);
        if (!calm) this.shaken = 0.2;
        break;
      case "keepsake":
      case "legend": {
        const { x, y } = at(event.x, event.above);

        particles.burst(x, y, 60);
        break;
      }
      case "back":
        particles.burst(this.stand, middle, 70);
        break;
      case "gild": {
        const { x, y } = at(event.x, event.above);

        particles.burst(x, y, 14);
        break;
      }
      case "end":
        particles.burst(this.stand + 10 * this.scale, middle, 26);
        if (!calm) this.shaken = 0.35;
        break;
    }
  }

  /** Paints one picture of the first land, and tells whether there was one to paint. */
  warm(run: Run, dark: boolean): boolean {
    this.fit();

    return this.landscape.prepare(moodAt(run.x / METER, dark, run.road).to);
  }

  draw(
    run: Run,
    step: number,
    { time, plumage, dark, calm, waiting, since = 0, posing = false }: Omit<Look, "night">,
  ) {
    this.fit();

    const { landscape, sprites, scale, stand } = this;
    const { view, volcano, particles, strips } = landscape;
    const { context, ground } = view;
    const mood = moodAt(run.x / METER, dark, run.road);
    const { night, grass, sky, roof } = mood;
    const { happening, strength } = run;
    const zone = zoneAt(run.x / METER, run.road).name;

    // Where nothing moves by, one sees one land at a time.
    const still = calm ? zone : undefined;

    view.night = night;
    view.mood = mood;
    view.follow(step);
    landscape.toNight = mood.toNight;
    volcano.heat = happening === "eruption" ? strength : run.boss === "magma" ? 0.7 : 0;

    landscape.land = {
      grass,
      sky,

      drawRow: (forest) => {
        if (forest.layer === "hill") drawIslands(view, scale, calm ? 0 : time, run.road, still);

        strips.draw(view, hillsRow(forest, scale, run.road, still));
      },

      drawProps: (palms) => {
        drawRoof(view, strips, roof);
        strips.draw(view, canopyRow(scale, run.road, still));
        this.scenery.draw(view, scale, palms, still, run.road);
      },
    };

    view.offset = calm ? 0 : run.x * scale;

    this.shake(step, calm);
    landscape.drawBehind(time, !calm);

    if (volcano.heat > 0.3 && sky > 0.5 && !calm && Math.random() < step * 7) {
      particles.throwStone(landscape.crater);
    }

    if (!posing) this.drawMeteor(run, calm ? 0 : time);

    const place = { view, scale, stand };
    const look = { time, plumage, dark, night, calm, waiting, since, posing };

    if (!posing) {
      this.foe.follow(run, step, calm);
      if (!calm) this.foe.glow(place, particles, step);
    }

    if (!posing) {
      this.pyro.follow(run, step);
      this.prepareLand(run, dark);
    }

    const light = { time, night, calm };

    // What comes from behind the boss is drawn before it.
    if (!posing) {
      this.drawHazards(run, light, true);
      this.foe.draw(place, time, calm);
    }

    this.drawHazards(run, light, false);

    for (const thing of run.things) {
      const x = stand + (thing.x - run.x) * scale;

      if (x < -60 * scale || x > view.width + 60 * scale) continue;
      if (thing.kind !== "hazard") {
        const sway = calm ? 0 : Math.sin(time * 4 + thing.x) * 1.5;
        const y = ground - (thing.above - 10 + sway) * scale;

        const subject = subjectOf(thing, run, calm ? 0 : time);
        const isWalking = thing.kind === "guest" && thing.guest === "chicken";

        sprites.sign(context, x, isWalking ? ground + 1 : y, subject);
      }
    }

    if (!waiting && !posing) {
      this.lava.follow(run, step, stand / scale);
      if (!run.over) this.lava.draw(view, scale, calm ? 0 : time);
    }

    this.pyro.draw(run, look, place);

    // At the end it flows over whoever lost.
    if (run.over && !posing) this.lava.draw(view, scale, calm ? 0 : time);

    landscape.drawInFront(stand, 26 * scale, time);

    if (!calm || happening === "fog") {
      drawWeather(
        view,
        { before: mood.before, now: zone },
        { time, strength, ...(happening ? { happening } : {}) },
      );
    }

    this.drawFlashes(step);

    if (posing || this.drawn < this.nextLook) return;

    while (sprites.takeTurn()) {
      if (this.prepareSprites(run, look)) continue;

      this.nextLook = this.drawn + LOOKS;
      break;
    }
  }

  /** What will be needed first is painted first: a boss, Pyro, and whatever is on the way. Tells
   * whether there was something to paint. */
  private prepareSprites(run: Run, look: Look): boolean {
    const { sprites } = this;
    const { view } = this.landscape;

    if (this.foe.prepare(run, view) || this.pyro.prepare(run, look)) return true;

    for (const thing of run.things) {
      if (thing.x > run.x && sprites.prepare(allOf(thing, run), view.night)) return true;
    }

    const next = nextAt(run.x / METER, look.dark, run.road);

    return next !== undefined && sprites.anticipate(next.shade.night);
  }

  /** While Pyro runs through the valley, what ends the age of the dinosaurs comes down behind. */
  private drawMeteor(run: Run, time: number) {
    const part = run.homecoming;

    if (part === 0 || run.isHome) return;

    const { sprites } = this;
    const { context, width, ground } = this.landscape.view;
    const frame = Math.floor(time * 11) % DOOM_FRAMES;

    sprites.sign(context, width * (0.62 - part * 0.5), ground * part * 0.66, {
      kind: "doom",
      frame,
    });
  }

  /** What the next place shows is painted before Pyro gets there, one picture now and then. */
  private prepareLand(run: Run, dark: boolean) {
    this.drawn += 1;

    const next = nextAt(run.x / METER, dark, run.road);

    if (!next || this.drawn % PREPARES !== 0) return;

    const { landscape, scenery } = this;
    const { zone, shade, now } = next;
    const { view, strips } = landscape;
    const forest = HILLS[(this.drawn / PREPARES) % HILLS.length]!;

    // The hills move on, so they are brought up to date until they are seen.
    strips.prepare(view, hillsRow(forest, this.scale, run.road), shade);

    if (!landscape.prepare(shade)) {
      scenery.prepare(view, [zone, now.zone], [now.shade, shade]);
    }
  }

  private place(run: Run, x: number, above: number) {
    return {
      x: this.stand + (x - run.x) * this.scale,
      y: this.landscape.view.ground - above * this.scale,
    };
  }

  /** Draws everything in the way that the boss stands before, or all the rest. */
  private drawHazards(run: Run, light: Light, isBehind: boolean) {
    const { scale, stand } = this;
    const { view } = this.landscape;

    for (const thing of run.things) {
      if (thing.kind !== "hazard") continue;

      const across = thing.x - run.x;
      const x = stand + across * scale;

      // The boss begins to throw before one would see anything.
      const arrival = thing.isThrown
        ? this.foe.arrival(thing, across, run, { view, scale, stand })
        : { above: 0, part: 1 };

      if (!arrival || (arrival.isBehind ?? false) !== isBehind) continue;
      if (x < -60 * scale || x > view.width + 60 * scale) continue;

      this.drawHazard(thing, x, run, light, arrival);
    }
  }

  private drawHazard(
    thing: Obstacle,
    x: number,
    run: Run,
    { time, night, calm }: Light,
    { above: more, part, isFlat = false, mouth }: Arrival,
  ) {
    const { sprites, scale } = this;
    const { context, ground } = this.landscape.view;
    const zone = zoneAt(thing.x / METER, run.road).name;

    if (thing.hazard === "meteor") {
      // It lands long before Pyro is there, and a glowing spot shows where.
      const left = clamp((thing.x - run.x - FALL) / FALL);

      if (left > 0) {
        this.drawSpot(x, 1 - left, time, calm);

        const y = ground - left * ground * 1.1;

        sprites.hazard(context, x + left * 60 * scale, y, "meteor", { night, time, zone });

        return;
      }
    }

    const across = thing.x - run.x;
    const above = (FLIES[thing.hazard] ?? 0) + liftOf(thing.hazard, across);
    const look = { night, time, zone };

    if (part === 1) {
      context.save();

      if (mouth !== undefined) {
        context.beginPath();
        context.rect(0, 0, Math.round(this.stand + mouth * scale), ground + 2);
        context.clip();
      }

      sprites.hazard(context, x, ground + 1 - (above + more) * scale, thing.hazard, look);
      context.restore();

      return;
    }

    // It comes out of the ground, or the ground opens from its middle to both sides.
    const half = (widthOf(thing.hazard) / 2 + 14) * scale * (isFlat ? part : 1);
    const depth = isFlat ? 0 : (1 - part) * tallOf(thing.hazard) * scale;

    context.save();
    context.beginPath();
    context.rect(Math.round(x - half), 0, Math.round(half * 2), ground + (isFlat ? 6 * scale : 2));
    context.clip();
    sprites.hazard(context, x, ground + 1 + depth - above * scale, thing.hazard, look);
    context.restore();

    if (!isFlat && Math.random() < DUST * this.landscape.view.pace) {
      this.landscape.particles.kick(x, ground - 1);
    }
  }

  /** Where something will land: the ground glows, more and more. */
  private drawSpot(x: number, near: number, time: number, calm: boolean) {
    const { scale } = this;
    const { brush, ground } = this.landscape.view;
    const isBright = calm || (time * SIGNALS) % 1 < 0.5;

    for (const [half, high, color] of [
      [17, 5, "#7a1f1f"],
      [13, 4, "#e8503a"],
      [8, 2.6, isBright ? "#fff3a0" : "#ff9a2e"],
    ] as const) {
      const wide = Math.round(half * (0.6 + near * 0.4) * scale);
      const tall = Math.max(1, Math.round(high * scale));

      brush.color = color;
      brush.dot(x - wide, ground - Math.round(tall / 2) + 1, wide * 2, tall);
    }
  }

  private drawFlashes(step: number) {
    const { context, cell } = this.landscape.view;
    const size = Math.max(10, Math.round(30 / cell));

    context.font = pixelFont(size);
    context.textAlign = "center";

    for (const flash of this.flashes) {
      flash.age += step;

      const y = Math.round(flash.y - flash.age * 34);

      context.fillStyle = "#1d1238";

      for (const [x, down] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ] as const) {
        context.fillText(flash.text, Math.round(flash.x) + x, y + down);
      }

      context.fillStyle = flash.text === "Close!" ? "#ffd447" : "#ffffff";
      context.fillText(flash.text, Math.round(flash.x), y);
    }

    this.flashes = this.flashes.filter(({ age }) => age < 0.7);
  }

  private shake(step: number, calm: boolean) {
    const { canvas, cell } = this.landscape.view;

    this.shaken = Math.max(0, this.shaken - step);

    // A picture that waits does not shake, however long it waits.
    if (calm || step === 0 || this.shaken === 0) {
      canvas.style.translate = "";
      return;
    }

    // It jumps as often on a fast screen as on a slow one.
    const beat = Math.floor(this.shaken * JOLTS);
    const by = (way: number) => Math.round((noise(beat * 2 + way) * 2 - 1) * 1.4) * cell;

    canvas.style.translate = `${by(0)}px ${by(1)}px`;
  }
}
