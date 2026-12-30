import { find, put, show } from "./page";
import { POWER_NAMES } from "./powers";
import { type Entry, nextRival } from "./rivals";
import type { Run } from "./run";

const TOAST_SECONDS = 2.6;

/** What one reads while Pyro runs. */
export class Hud {
  private readonly score = find("score");
  private readonly rival = find("rival");
  private readonly feathers = find("gathered");
  private readonly powers = find("powers");
  private readonly warmth = find("warmth");
  private readonly combo = find("combo");
  private readonly multiplier = find("multiplier");
  private readonly comboTime = find("combo-time");
  private readonly toast = find("toast");

  private others: readonly Entry[] = [];
  private ahead: Entry | undefined;
  private waiting: string[] = [];
  private left = 0;
  private isWarm = false;
  /** What stays until it is done. */
  private urgent: string | undefined;

  begin(others: readonly Entry[]) {
    this.others = others;
    this.ahead = nextRival(others, 0);
    this.waiting = [];
    this.left = 0;
    this.isWarm = false;
    this.urgent = undefined;
    this.toast.hidden = true;
  }

  /** Shows TEXT for a moment, after what came before it, or at once when it is a WARNING. */
  announce(text: string, warning = false) {
    if (!warning) this.waiting.push(text);
    else {
      this.waiting.unshift(text);
      this.left = 0;
    }
  }

  /** Shows TEXT until it is called again, without one. */
  insist(text?: string) {
    this.urgent = text;
    this.left = 0;
  }

  /** Shows NUMBER large, or nothing any more. */
  countDown(number: number) {
    // What the pause interrupted is told again.
    if (this.left > 0) this.waiting.unshift(this.toast.textContent);

    this.left = 0;
    this.toast.hidden = number <= 0;
    put(this.toast, String(number));
  }

  hideToast() {
    this.left = 0;
    this.toast.hidden = true;
  }

  show(run: Run, step: number) {
    put(this.score, show(run.score));
    put(this.feathers, `${show(run.feathers)} ${run.feathers === 1 ? "feather" : "feathers"}`);

    if (this.ahead && run.score >= this.ahead.score) {
      this.announce(`You passed ${this.ahead.name}`);
      this.ahead = nextRival(this.others, run.score);
    }

    const { ahead } = this;

    put(this.rival, ahead ? `Next: ${ahead.name} ${show(ahead.score)}` : "Nobody is ahead");

    this.warmth.style.scale = `${run.warmth.toFixed(2)} 1`;

    if (run.warmth === 1 && !this.isWarm) this.announce("Your egg is warm");
    this.isWarm = run.warmth === 1;

    this.combo.hidden = run.multiplier === 1;
    put(this.multiplier, `x${run.multiplier}`);
    this.comboTime.style.scale = `${run.comboTime.toFixed(2)} 1`;

    this.showPowers(run);
    this.showToast(step);
  }

  private showPowers(run: Run) {
    const { powers } = run;

    const names = [...powers.keys()].join(" ");

    if (this.powers.dataset.names !== names) {
      this.powers.dataset.names = names;

      const lines = [...powers.keys()].map((power) => {
        const line = document.createElement("li");

        line.append(POWER_NAMES[power].name, document.createElement("i"));

        return line;
      });

      this.powers.replaceChildren(...lines);
    }

    [...powers].forEach(([power, left], index) => {
      const bar = this.powers.children[index]?.querySelector("i");
      const part = power === "egg" ? 1 : Math.min(1, left / run.secondsOf(power));

      if (bar) bar.style.scale = `${part.toFixed(2)} 1`;
    });
  }

  private showToast(step: number) {
    if (this.urgent) {
      this.toast.hidden = false;
      put(this.toast, this.urgent);

      return;
    }

    this.left -= step;

    if (this.left > 0) return;

    const next = this.waiting.shift();

    this.toast.hidden = next === undefined;
    this.left = next === undefined ? 0 : TOAST_SECONDS;
    if (next !== undefined) put(this.toast, next);
  }
}
