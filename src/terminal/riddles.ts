import type { Answer } from "./answers";
import { nameOf, riddleOf, secret, SECRET_COUNT, SECRET_NAMES } from "./secrets";

/** What asks for a riddle, also in a whole sentence. */
const ASKS = /\briddles?\b|^(another( one)?|secrets?)$/;

/** The longest guess, so that a real question gets a real answer. */
const GUESS = 3;

const say = (text: string, next: readonly string[]): Answer => ({ parts: [text], next });

/** A game that leads to the commands on no list: each riddle stands for one that nobody has FOUND
 * here yet. */
export class Riddles {
  private asked: string | undefined;

  constructor(private readonly found: ReadonlySet<string>) {}

  /** What the game says to TEXT, or nothing when that is not about it. */
  answer(text: string): Answer | undefined {
    if (/\bhints?\b/.test(text)) return this.hint();
    if (ASKS.test(text)) return this.ask();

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

  /** The next one after the last, so that "another" never repeats it at once. */
  private ask(): Answer {
    const from = this.asked ? SECRET_NAMES.indexOf(this.asked) + 1 : 0;
    const around = [...SECRET_NAMES.slice(from), ...SECRET_NAMES.slice(0, from)];

    this.asked = around.find((name) => !this.found.has(name));

    if (!this.asked) return say("No riddle is left. You know this place too well.", ["play"]);

    return say(riddleOf(this.asked), ["hint", "another", "help"]);
  }

  private hint(): Answer {
    if (!this.asked) return say("Ask me a riddle first.", ["riddle", "help"]);

    const { length, [0]: first } = this.asked;

    return say(`It starts with "${first}" and is ${length} characters long.`, ["another", "help"]);
  }

  /** "A turtle" is as right as "turtle". */
  private guess(text: string): Answer | undefined {
    const words = text.split(/\s+/).map(nameOf);
    const { asked } = this;

    // A line that begins with the word is the command itself, with all that belongs to it.
    if (!asked || words[0] === asked) return undefined;

    return words.length <= GUESS && words.includes(asked) ? secret(asked, "", false) : undefined;
  }
}
