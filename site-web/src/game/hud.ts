import { type Boss, BOSSES } from "./bosses";
import { paintIcon } from "./icons";
import { type Notice, Notices, WARM } from "./notices";
import { find, put, show } from "./page";
import { POWER_NAMES } from "./powers";
import { type Entry, nextRival } from "./rivals";
import type { Run } from "./run";
import { CHAPTERS } from "./saga";
import { paintTrophy } from "./trophies";

/** What one reads while Pyro runs. */
export class Hud {
  readonly notices = new Notices();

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
  private shown: Notice | undefined;
  private isWarm = false;
  private boss: Boss | undefined;
  /** The chapter that is shown, in the story. */
  private chapter: number | undefined;

  constructor() {
    for (const canvas of document.querySelectorAll<HTMLCanvasElement>("[data-icon]")) {
      paintIcon(canvas, { kind: canvas.dataset.icon as "feather" | "egg" | "legend" });
    }
  }

  begin(others: readonly Entry[], chapter?: number) {
    this.others = others;
    this.ahead = nextRival(others, 0);
    this.passedAt = 0;
    this.boss = undefined;
    this.chapter = chapter;
    this.showRival();
    this.isWarm = false;
    this.hideNotice();
  }

  /** Shows NUMBER large, or nothing any more. What the pause interrupted is told again. */
  countDown(number: number) {
    this.notices.interrupt();
    this.display(number > 0 ? { look: "call", title: String(number) } : undefined);
  }

  hideNotice() {
    this.notices.clear();
    this.display(undefined);
  }

  show(run: Run, step: number) {
    put(this.score, show(run.score));
    put(this.feathers, show(run.feathers));

    // In the story nobody else runs.
    if (this.chapter === undefined && this.ahead && run.score >= this.ahead.score) {
      this.passedAt = this.ahead.score;
      this.ahead = nextRival(this.others, run.score);
      this.showRival();
      if (!this.boss) replay(this.rival);
    }

    const { ahead, passedAt } = this;
    const done =
      this.chapter !== undefined
        ? run.homecoming || run.approach
        : ahead
          ? (run.score - passedAt) / (ahead.score - passedAt)
          : 1;

    // A fight takes the place of the chase, and what is left of the boss that of its bar.
    if (run.boss !== this.boss || run.reached !== this.chapter) {
      this.boss = run.boss;
      this.chapter = run.reached;
      this.showRival();
      replay(this.rival);
    }

    this.chase.style.scale = `${(run.boss ? run.health : Math.min(1, done)).toFixed(3)} 1`;

    // The egg fills with color from below.
    this.warmth.style.clipPath = `inset(${((1 - run.warmth) * 100).toFixed(0)}% 0 0)`;

    if (run.warmth === 1 && !this.isWarm) this.notices.tell(WARM);
    this.isWarm = run.warmth === 1;

    this.combo.hidden = run.multiplier === 1;
    put(this.multiplier, `x${run.multiplier}`);
    this.comboTime.style.scale = `${run.comboTime.toFixed(2)} 1`;

    this.showPowers(run);
    this.display(this.notices.pass(step));
  }

  private showRival() {
    const { ahead, others } = this;
    const rank = ahead ? others.filter(({ score }) => score > ahead.score).length + 1 : 1;

    this.rival.classList.toggle("fight", this.boss !== undefined);

    if (this.boss) {
      put(this.rank, "VS");
      put(this.rivalName, BOSSES[this.boss].title);
    } else if (this.chapter !== undefined) {
      const { length } = CHAPTERS;

      put(this.rank, `${Math.min(this.chapter + 1, length)}/${length}`);
      put(this.rivalName, CHAPTERS[this.chapter]?.title ?? "Home");
    } else {
      put(this.rank, `#${rank}`);
      put(this.rivalName, ahead ? ahead.name : "All yours");
    }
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

  private display(notice: Notice | undefined) {
    if (notice === this.shown || (notice && notice.title === this.shown?.title)) return;

    this.shown = notice;

    if (!notice) {
      this.toast.hidden = true;

      return;
    }

    this.toast.dataset.look = notice.look;
    this.toast.dataset.tier = notice.trophy?.tier ?? "";
    put(this.title, notice.title);
    put(this.text, notice.text ?? "");
    this.text.hidden = !notice.text;
    this.icon.hidden = !notice.icon && !notice.trophy;
    if (notice.icon) paintIcon(this.icon, notice.icon);
    if (notice.trophy) paintTrophy(this.icon, notice.trophy);

    replay(this.toast);
  }
}

/** Lets ELEMENT come in anew, also right after the last time: what was hidden moves again. */
function replay(element: HTMLElement) {
  element.hidden = true;
  void element.offsetWidth;
  element.hidden = false;
}
