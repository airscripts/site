import type { Answer } from "./answers";
import { hintsOf, nameOf, riddleOf, secret, SECRET_COUNT, SECRET_NAMES } from "./secrets";

/** What asks for a riddle, also in a whole sentence. */
const ASKS = /\briddles?\b|^(another( one)?|secrets?|skip|(i )?give up)$/;

/** What may stand before a guess: "a turtle" is as right as "turtle". */
const LEAD = /^((it is|it's|is it) )?((a|an|the) )?/;

/** The longest request for a riddle or a hint, so that a real question gets a real answer. */
const REQUEST = 5;

const say = (text: string, next: readonly string[]): Answer => ({ parts: [text], next });

/** A game that leads to the commands on no list: each riddle stands for one that nobody has FOUND
 * here yet. They come in the order of a shuffled pack, so none comes back before all others did. */
export class Riddles {
  private asked: string | undefined;
  private pack: string[] = [];
  private hinted = 0;

  constructor(
    private readonly found: ReadonlySet<string>,
    private readonly random: () => number = Math.random,
  ) {}

  /** What the game says to TEXT, or nothing when that is not about it. */
  answer(text: string): Answer | undefined {
    if (text.split(/\s+/).length <= REQUEST) {
      if (/\bhints?\b/.test(text)) return this.hint();
      if (ASKS.test(text)) return this.ask();
    }

    return this.guess(text);
  }

  solve(name: string) {
    if (this.asked === name) this.asked = undefined;
  }

  get isOver(): boolean {
    return this.found.size >= SECRET_COUNT;
  }

  /** What stands below a secret that was found. */
  get progress(): string[] {
    const count = `Secret ${this.found.size} of ${SECRET_COUNT}`;

    return this.isOver ? [count, "You found them all. The egg is safe with you."] : [count];
  }

  private ask(): Answer {
    const last = this.asked;

    this.asked = this.draw() ?? this.shuffle(last) ?? last;
    this.hinted = 0;

    if (!this.asked || this.isOver) {
      return say("No riddle is left. You know this place too well.", ["play"]);
    }

    return {
      head: { title: "Riddle", sign: "egg" },
      ...say(riddleOf(this.asked), ["hint", "another", "help"]),
    };
  }

  /** The next one in the pack that is still to find. */
  private draw(): string | undefined {
    while (this.pack.length > 0) {
      const name = this.pack.pop()!;

      if (!this.found.has(name)) return name;
    }

    return undefined;
  }

  /** Mixes a new pack of all that are left, where LAST does not come first, and draws from it. */
  private shuffle(last: string | undefined): string | undefined {
    const left = SECRET_NAMES.filter((name) => !this.found.has(name) && name !== last);

    for (let end = left.length - 1; end > 0; end -= 1) {
      const other = Math.floor(this.random() * (end + 1));

      [left[end], left[other]] = [left[other]!, left[end]!];
    }

    this.pack = last && !this.found.has(last) ? [last, ...left] : left;

    return this.draw();
  }

  /** Each time a little more: two clues, and then how the answer begins. */
  private hint(): Answer {
    const { asked } = this;

    if (!asked) return say("Ask me a riddle first.", ["riddle", "help"]);

    const { length, [0]: first } = asked;

    const hints = [
      ...hintsOf(asked),
      `It starts with "${first}" and is ${length} characters long.`,
    ];

    const text = hints[Math.min(this.hinted, hints.length - 1)]!;

    this.hinted += 1;

    const isLast = this.hinted >= hints.length;

    return {
      head: {
        title: `Hint ${Math.min(this.hinted, hints.length)} Of ${hints.length}`,
        sign: "compass",
      },
      ...say(text, isLast ? ["another", "help"] : ["hint", "another", "help"]),
    };
  }

  private guess(text: string): Answer | undefined {
    const { asked } = this;

    return asked && nameOf(text.replace(LEAD, "")) === asked ? secret(asked, "", false) : undefined;
  }
}
