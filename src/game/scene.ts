import { Landscape } from "../world/landscape";
import { clamp } from "../world/math";
import type { Plumage } from "../world/raptor/skins";
import { FLIES } from "./bodies";
import { METER, type Obstacle } from "./course";
import { pixelFont } from "./font";
import { feather, GUEST_FRAMES, guestParts, token } from "./hazards";
import { moodAt } from "./moods";
import type { Event, Run } from "./run";
import { drawRoof, Scenery } from "./scenery";
import { Sprites, STRIDES } from "./sprites";
import { drawWeather } from "./weather";
import { zoneAt } from "./zones";

/** How many units one wants to see at least, across and upwards. */
const WIDE = 430;
const HIGH = 158;

/** Larger pictures take longer to paint than one frame lasts. */
const LARGEST = 1.5;

/** How far one turn of the legs carries, in units. */
const TURN = 92;

/** How far the tail reaches behind Pyro, in units. */
const TAIL = 88;

/** From how far away a stone of the volcano is seen to fall. */
const FALL = 185;

interface Look {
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

/** Draws a run in the landscape of the site. */
export class Scene {
  readonly landscape: Landscape;

  private readonly sprites = new Sprites();
  private readonly scenery = new Scenery();
  private scale = 1;
  private shaken = 0;
  private flashes: { x: number; y: number; text: string; age: number; sum: number }[] = [];

  constructor(
    canvas: HTMLCanvasElement,
    /** The size of the picture, unless it fills what is around the canvas. */
    private readonly size?: { clientWidth: number; clientHeight: number },
  ) {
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

    const { scale, landscape } = this;

    return Math.round(clamp(landscape.view.width * 0.2, 60 * scale, TAIL * scale));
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

  /** Sparks and dust for what just happened. */
  show(event: Event, run: Run, calm: boolean) {
    const { particles, view } = this.landscape;
    const at = (x: number, above: number) => this.place(run, x, above);
    const say = (x: number, y: number, text: string) =>
      this.flashes.push({ x, y, text, age: 0, sum: 0 });
    const middle = view.ground - (run.height + 26) * this.scale;

    switch (event.kind) {
      case "jump":
      case "land":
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
      case "revived":
        particles.burst(this.stand, middle, 60);
        if (!calm) this.shaken = 0.3;
        break;
      case "end":
        particles.burst(this.stand + 10 * this.scale, middle, 26);
        if (!calm) this.shaken = 0.35;
        break;
    }
  }

  draw(run: Run, step: number, { time, plumage, dark, calm, waiting, posing = false }: Look) {
    this.fit();

    const { landscape, sprites, scale, stand } = this;
    const { view, volcano, particles } = landscape;
    const { context, ground } = view;
    const mood = moodAt(run.x / METER, dark);
    const { night, trees, grass, sky, roof } = mood;
    const { happening, strength } = run;
    const zone = zoneAt(run.x / METER).name;

    view.night = night;
    view.mood = mood;
    view.pace = step * 30;
    landscape.toNight = mood.toNight;
    volcano.heat = happening === "eruption" ? strength : 0;

    landscape.land = {
      trees,
      grass,
      sky,

      drawProps: (palms) => {
        drawRoof(view, roof);
        this.scenery.draw(view, scale, palms);
      },
    };

    view.offset = calm ? 0 : run.x * scale;

    this.shake(step, calm);
    landscape.drawBehind(time, !calm);

    if (volcano.heat > 0.3 && sky > 0.5 && !calm && Math.random() < step * 7) {
      particles.throwStone(landscape.crater);
    }

    for (const thing of run.things) {
      const x = stand + (thing.x - run.x) * scale;

      if (x < -60 * scale || x > view.width + 60 * scale) continue;

      if (thing.kind === "hazard") this.drawHazard(thing, x, run, time, night);
      else {
        const sway = calm ? 0 : Math.sin(time * 4 + thing.x) * 1.5;
        const y = ground - (thing.above - 10 + sway) * scale;

        if (thing.kind === "feather") sprites.sign(context, x, y, "feather", feather);
        else if (thing.kind === "gift") {
          sprites.sign(context, x, y, thing.power, () => token(thing.power));
        } else {
          const { guest } = thing;
          const frame = Math.floor(time * 9) % GUEST_FRAMES[guest];
          const feet = guest === "chicken" ? ground + 1 : y;

          sprites.sign(context, x, feet, `${guest} ${frame}`, () => guestParts(guest, frame));
        }
      }
    }

    this.drawPyro(run, { time, plumage, dark, calm, waiting, posing });
    landscape.drawInFront(stand, 26 * scale, time);

    if (!calm || happening === "fog") {
      drawWeather(view, zone, { time, strength, ...(happening ? { happening } : {}) });
    }

    this.drawFlashes(step);
  }

  private place(run: Run, x: number, above: number) {
    return {
      x: this.stand + (x - run.x) * this.scale,
      y: this.landscape.view.ground - above * this.scale,
    };
  }

  private drawHazard(thing: Obstacle, x: number, run: Run, time: number, night: number) {
    const { sprites, scale } = this;
    const { context, ground } = this.landscape.view;
    const zone = zoneAt(thing.x / METER).name;

    if (thing.hazard === "meteor") {
      // It lands long before Pyro is there, and a glowing spot shows where.
      const left = clamp((thing.x - run.x - FALL) / FALL);

      if (left > 0) {
        this.drawSpot(x, 1 - left, time);

        const y = ground - left * ground * 1.1;

        sprites.hazard(context, x + left * 60 * scale, y, "meteor", { night, time, zone });

        return;
      }
    }

    const above = FLIES[thing.hazard] ?? 0;

    sprites.hazard(context, x, ground + 1 - above * scale, thing.hazard, { night, time, zone });
  }

  /** Where something will land: the ground glows, more and more. */
  private drawSpot(x: number, near: number, time: number) {
    const { scale } = this;
    const { brush, ground } = this.landscape.view;
    const isBright = Math.sin(time * (8 + near * 16)) > 0;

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

  private drawPyro(run: Run, { time, plumage, calm, waiting, posing }: Look) {
    const { sprites, scale, stand } = this;
    const { context, ground, brush } = this.landscape.view;
    const feet = ground + 1 - (posing ? 0 : run.height * scale);
    const look = { night: this.landscape.view.night, plumage };

    const isBlinking = run.isSafe && !run.powers.has("dash") && !calm && time % 0.16 < 0.06;

    if (run.powers.has("dash")) this.drawFlames(feet, time);
    if (isBlinking) return;

    if (posing) {
      const pose = { phase: 1.1, stride: 1, jaw: 0.5, look: 0.3 };

      sprites.raptor(context, stand, feet, "pose", pose, look);
    } else if (run.over) {
      const pose = { stride: 0, jaw: 0.8, look: -0.4, flap: 0.5, blink: true, crouch: 0.2 };

      sprites.raptor(context, stand, feet, "over", pose, look);
    } else if (waiting) {
      const breath = Math.floor(time * 5) % 20;
      const pose = { stride: 0, sway: (breath / 20) * Math.PI * 2, look: 0.4, blink: breath === 3 };

      sprites.raptor(context, stand, feet, `rest ${breath}`, pose, look);
    } else if (run.grounded) {
      const frame = Math.floor(((run.x / TURN) % 1) * STRIDES);
      const pose = {
        phase: (frame / STRIDES) * Math.PI * 2,
        stride: 1,
        crouch: run.ducking ? 1 : 0,
        look: run.ducking ? 0.2 : 0,
      };

      sprites.raptor(context, stand, feet, `run ${frame} ${run.ducking}`, pose, look);
    } else {
      const isRising = run.rise > 0;
      const wing = run.gliding || isRising ? Math.floor(time * 14) % 4 : 4;
      const pose = {
        phase: isRising ? 0.8 : 2.2,
        stride: 0.7,
        flap: run.gliding ? 0.75 + (wing % 2) * 0.25 : [0.2, 0.55, 0.9, 0.55, 0.3][wing]!,
        jaw: run.gliding ? 0.3 : 0,
      };

      const name = `air ${isRising} ${run.gliding} ${wing}`;

      sprites.raptor(context, stand, feet, name, pose, look);
    }

    if (run.powers.has("egg")) this.drawShield(feet, time);

    if (run.powers.has("magnet")) {
      const radius = ((time * 1.4) % 1) * 46;

      brush.color = "#ffe57e";

      for (let angle = 0; angle < Math.PI * 2; angle += 0.3) {
        const x = stand + Math.cos(angle) * (58 - radius) * scale;

        brush.dot(x, feet - (28 + Math.sin(angle) * (46 - radius)) * scale);
      }
    }
  }

  private drawShield(feet: number, time: number) {
    const { scale, stand } = this;
    const { brush } = this.landscape.view;

    for (let part = 0; part < 44; part += 1) {
      const angle = (part / 44) * Math.PI * 2 + time * 0.8;

      brush.color = part % 4 < 2 ? "#ffffff" : "#ffd447";

      brush.dot(
        stand + (8 + Math.cos(angle) * 48) * scale,
        feet - (31 + Math.sin(angle) * 39) * scale,
        Math.max(1, 1.6 * scale),
        Math.max(1, 1.6 * scale),
      );
    }
  }

  private drawFlames(feet: number, time: number) {
    const { scale, stand } = this;
    const { brush } = this.landscape.view;

    ["#ffffff", "#ffd447", "#ff9a2e", "#e8503a"].forEach((color, index) => {
      brush.color = color;

      for (let lick = 0; lick < 4; lick += 1) {
        const wave = Math.sin(time * 26 + lick * 1.9 + index);
        const x = stand - (14 + index * 13 + wave * 5) * scale;

        brush.dot(x, feet - (14 + lick * 9 + wave * 3) * scale, 14 * scale, (6 - index) * scale);
      }
    });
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

    const by = () => Math.round((Math.random() * 2 - 1) * 1.4) * cell;

    canvas.style.translate = `${by()}px ${by()}px`;
  }
}
