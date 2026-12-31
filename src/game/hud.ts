import { paintIcon } from "./icons";
import { type Notice, WARM } from "./notices";
import { find, put, show } from "./page";
import { POWER_NAMES } from "./powers";
import { type Entry, nextRival } from "./rivals";
import type { Run } from "./run";

const TOAST_SECONDS = 2.6;

/** What one reads while Pyro runs. */
export class Hud {
  private readonly score = find("score");
  private readonly rival = find("rival");
  private readonly rank = find("rank");
  private readonly rivalName = find("rival-name");
  private readonly chase = find("chase");
  private readonly feathers = find("gathered");
  private readonly powers = find("powers");
  private readonly warmth = find("warmth");
  private readonly combo = find("combo");
  private readonly multiplier = find("multiplier");
  private readonly comboTime = find("combo-time");
  private readonly toast = find("toast");
  private readonly icon = this.toast.querySelector("canvas")!;
  private readonly title = this.toast.querySelector("b")!;
  private readonly text = this.toast.querySelector("span")!;

  private others: readonly Entry[] = [];
  private ahead: Entry | undefined;
  /** The score of the one who was passed last, where the chase of the next one begins. */
  private passedAt = 0;
  private waiting: Notice[] = [];
  private shown: Notice | undefined;
  private left = 0;
  private isWarm = false;
  /** What stays until it is done. */
  private urgent: Notice | undefined;

  constructor() {
    for (const canvas of document.querySelectorAll<HTMLCanvasElement>("#hud [data-icon]")) {
      paintIcon(canvas, { kind: canvas.dataset.icon as "feather" | "egg" });
    }
  }

  begin(others: readonly Entry[]) {
    this.others = others;
    this.ahead = nextRival(others, 0);
    this.passedAt = 0;
    this.showRival();
    this.waiting = [];
    this.left = 0;
    this.isWarm = false;
    this.urgent = undefined;
    this.display(undefined);
  }

  /** Shows NOTICE for a moment, after what came before it, or at once when it is a WARNING. */
  announce(notice: Notice, warning = false) {
    if (!warning) this.waiting.push(notice);
    else {
      this.waiting.unshift(notice);
      this.left = 0;
    }
  }

  /** Shows NOTICE until it is called again, without one. */
  insist(notice?: Notice) {
    this.urgent = notice;
    this.left = 0;
  }

  /** Shows NUMBER large, or nothing any more. */
  countDown(number: number) {
    // What the pause interrupted is told again.
    if (this.left > 0 && this.shown) this.waiting.unshift(this.shown);

    this.left = 0;
    this.display(number > 0 ? { look: "call", title: String(number) } : undefined);
  }

  hideToast() {
    this.left = 0;
    this.display(undefined);
  }

  show(run: Run, step: number) {
    put(this.score, show(run.score));
    put(this.feathers, show(run.feathers));

    if (this.ahead && run.score >= this.ahead.score) {
      this.passedAt = this.ahead.score;
      this.ahead = nextRival(this.others, run.score);
      this.showRival();
      replay(this.rival);
    }

    const { ahead, passedAt } = this;
    const done = ahead ? (run.score - passedAt) / (ahead.score - passedAt) : 1;

    this.chase.style.scale = `${Math.min(1, done).toFixed(3)} 1`;

    // The egg fills with color from below.
    this.warmth.style.clipPath = `inset(${((1 - run.warmth) * 100).toFixed(0)}% 0 0)`;

    if (run.warmth === 1 && !this.isWarm) this.announce(WARM);
    this.isWarm = run.warmth === 1;

    this.combo.hidden = run.multiplier === 1;
    put(this.multiplier, `x${run.multiplier}`);
    this.comboTime.style.scale = `${run.comboTime.toFixed(2)} 1`;

    this.showPowers(run);
    this.showToast(step);
  }

  private showRival() {
    const { ahead, others } = this;
    const rank = ahead ? others.filter(({ score }) => score > ahead.score).length + 1 : 1;

    put(this.rank, `#${rank}`);
    put(this.rivalName, ahead ? ahead.name : "All yours");
  }

  private showPowers(run: Run) {
    const { powers } = run;

    const names = [...powers.keys()].join(" ");

    if (this.powers.dataset.names !== names) {
      this.powers.dataset.names = names;

      const lines = [...powers.keys()].map((power) => {
        const line = document.createElement("li");
        const icon = document.createElement("canvas");
        const name = document.createElement("span");

        paintIcon(icon, { kind: "power", power });
        name.className = "hide";
        name.textContent = POWER_NAMES[power].name;
        line.append(icon, name, document.createElement("i"));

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
    if (this.urgent) return this.display(this.urgent);

    this.left -= step;

    if (this.left > 0) return;

    const next = this.waiting.shift();

    this.left = next ? TOAST_SECONDS : 0;
    this.display(next);
  }

  private display(notice: Notice | undefined) {
    if (notice === this.shown || (notice && notice.title === this.shown?.title)) return;

    this.shown = notice;
    this.toast.hidden = notice === undefined;

    if (!notice) return;

    this.toast.dataset.look = notice.look;
    put(this.title, notice.title);
    put(this.text, notice.text ?? "");
    this.text.hidden = !notice.text;
    this.icon.hidden = !notice.icon;
    if (notice.icon) paintIcon(this.icon, notice.icon);

    replay(this.toast);
  }
}

/** Lets what moves in ELEMENT come in anew, also right after the last time. */
function replay(element: HTMLElement) {
  for (const motion of element.getAnimations({ subtree: true })) {
    motion.cancel();
    motion.play();
  }
}
