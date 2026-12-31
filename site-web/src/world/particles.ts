import type { Brush } from "./brush";
import { noise } from "./math";
import { PINK, YELLOW } from "./palette";
import type { Place } from "./sky";
import type { View } from "./view";

interface Speck extends Place {
  speedX: number;
  speedY: number;
  size: number;
  /** From 0 to 1, when it is gone. */
  life: number;
  color: string;
}

interface Stone extends Place {
  speedX: number;
  speedY: number;
  radius: number;
  trail: Place[];
  /** How many usual steps ago the last place of the trail was left. */
  since: number;
}

const EMBER = "#ff7a3c";
const TRAIL = 7;
const FIREFLIES = 22;

/** Everything small that flies: dust, sparks, burning stones, a shooting star, and fireflies. */
export class Particles {
  private specks: Speck[] = [];
  private stones: Stone[] = [];
  private star: (Place & { life: number }) | undefined;

  get hasStar() {
    return this.star !== undefined;
  }

  add(speck: Speck) {
    this.specks.push(speck);
  }

  /** A little dust behind a running foot. */
  kick(x: number, y: number) {
    for (let index = 0; index < 3; index += 1) {
      this.add({
        x,
        y,
        speedX: Math.random() * -1 + 0.1,
        speedY: -Math.random() * 0.7,
        size: 1,
        life: 0,
        color: "#ffb8d5",
      });
    }
  }

  burst(x: number, y: number, count = 26) {
    const colors = [PINK, YELLOW, "#ffffff"];

    for (let index = 0; index < count; index += 1) {
      const angle = Math.random() * 6.3;
      const speed = 0.4 + Math.random() * 1.5;

      this.add({
        x,
        y,
        speedX: Math.cos(angle) * speed,
        speedY: Math.sin(angle) * speed - 0.6,
        size: Math.random() < 0.4 ? 2 : 1,
        life: 0,
        color: colors[index % colors.length]!,
      });
    }
  }

  throwStone({ x, y }: Place) {
    this.stones.push({
      x,
      y,
      speedX: (Math.random() * 2 - 1) * 1.5,
      speedY: -1.9 - Math.random() * 1.7,
      radius: 1 + Math.random() * 1.3,
      trail: [],
      since: 1,
    });
  }

  shootStar({ width, height }: View) {
    this.star = { x: width + 5, y: height * 0.06, life: 0 };
  }

  clearStones() {
    this.stones = [];
  }

  /** Burning stones trail light, and burst in the meadow. */
  drawStones({ brush, unit, ground, pace }: View) {
    for (const stone of this.stones) {
      // As long on a fast screen as on a slow one.
      if (stone.since >= 1) {
        stone.trail.unshift({ x: stone.x, y: stone.y });
        stone.trail.length = Math.min(stone.trail.length, TRAIL);
        stone.since %= 1;
      }

      stone.since += pace;
      stone.x += stone.speedX * unit * pace;
      stone.y += stone.speedY * unit * pace;
      stone.speedY += 0.075 * pace;

      stone.trail.forEach(({ x, y }, index) => {
        if (index % 2 !== 0 && index >= 3) return;

        const size = Math.max(1, stone.radius * unit * (1 - index / 8));

        brush.color = index < 2 ? YELLOW : index < 4 ? EMBER : "#c4488a";
        brush.dot(x - size / 2, y - size / 2, size, size);
      });

      brush.disc(
        Math.round(stone.x),
        Math.round(stone.y),
        Math.max(1, Math.round(stone.radius * unit * 0.6)),
        "#fff3c4",
      );

      if (stone.y > ground) this.shatter(stone.x, ground);
    }

    this.stones = this.stones.filter((stone) => stone.y <= ground);
  }

  /** What flies in front of everything else. */
  draw(view: View, time: number) {
    this.drawSpecks(view);

    if (view.night > 0.6) drawFireflies(view, time);
    if (this.star) this.drawStar(view, this.star);
  }

  private shatter(x: number, y: number) {
    for (let index = 0; index < 7; index += 1) {
      this.add({
        x,
        y,
        speedX: Math.random() * 1.6 - 0.8,
        speedY: -Math.random() * 1.2,
        size: 1,
        life: 0,
        color: index % 2 ? YELLOW : EMBER,
      });
    }
  }

  private drawSpecks({ brush, unit, pace }: View) {
    for (const speck of this.specks) {
      speck.life += 0.045 * pace;
      speck.x += speck.speedX * unit * pace;
      speck.y += speck.speedY * unit * pace;
      speck.speedY += 0.03 * pace;

      const size = Math.max(1, Math.round(speck.size * unit * (1 - speck.life * 0.6)));

      brush.color = speck.color;
      brush.dot(speck.x, speck.y, size, size);
    }

    this.specks = this.specks.filter((speck) => speck.life < 1);
  }

  private drawStar({ brush, unit, pace }: View, star: Place & { life: number }) {
    star.x -= 2.6 * unit * pace;
    star.y += 1.05 * unit * pace;
    star.life += 0.02 * pace;

    for (let index = 0; index < 34; index += 1) {
      const isHead = index < 5;

      brush.color = isHead ? "#ffffff" : index < 16 ? YELLOW : PINK;

      if (index < 20 || index % 2) {
        const x = star.x + index * 1.6;
        const y = star.y - index * 0.65;

        brush.dot(x, y, isHead ? 3 : 1, isHead ? 2 : 1);
      }
    }

    if (star.life > 1 || star.x < -60) this.star = undefined;
  }
}

function drawFirefly(brush: Brush, x: number, y: number) {
  brush.color = "#c98a2e";
  brush.dot(x - 1, y, 3);
  brush.dot(x, y - 1, 1, 3);
  brush.color = "#fff3a0";
  brush.dot(x, y);
}

function drawFireflies({ brush, width, unit, offset, ground }: View, time: number) {
  for (let index = 0; index < FIREFLIES; index += 1) {
    if (Math.sin(time * 2.2 + index * 3) <= 0) continue;

    const wander = Math.sin(time * 0.7 + index) * 8 * unit;
    const x = noise(index + 200) * width + wander - offset * 0.8;
    const y = ground - (4 + noise(index + 300) * 34) * unit + Math.sin(time + index * 2) * 4;

    drawFirefly(brush, ((x % width) + width) % width, y);
  }
}
