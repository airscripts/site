import type { Event } from "./run";

type Note = readonly [frequency: number, at: number, seconds: number];

/** Short tunes, made of notes instead of files. */
const JINGLES = {
  jump: [
    [330, 0, 0.06],
    [494, 0.05, 0.08],
  ],
  flap: [
    [494, 0, 0.05],
    [659, 0.04, 0.09],
  ],
  feather: [[988, 0, 0.05]],
  near: [
    [784, 0, 0.05],
    [1175, 0.05, 0.08],
  ],
  power: [
    [523, 0, 0.07],
    [659, 0.07, 0.07],
    [784, 0.14, 0.07],
    [1047, 0.21, 0.14],
  ],
  smash: [
    [196, 0, 0.06],
    [131, 0.05, 0.1],
  ],
  saved: [
    [392, 0, 0.08],
    [262, 0.08, 0.14],
  ],
  fallen: [
    [392, 0, 0.1],
    [294, 0.1, 0.1],
    [220, 0.2, 0.2],
  ],
  crack: [
    [1568, 0, 0.03],
    [880, 0.03, 0.04],
  ],
  gild: [
    [1319, 0, 0.05],
    [1760, 0.05, 0.08],
  ],
  hatched: [
    [262, 0, 0.08],
    [392, 0.08, 0.08],
    [523, 0.16, 0.08],
    [784, 0.24, 0.24],
  ],
  grown: [
    [523, 0, 0.09],
    [659, 0.09, 0.09],
    [784, 0.18, 0.09],
    [1047, 0.27, 0.2],
  ],
  boss: [
    [82, 0, 0.22],
    [78, 0.22, 0.22],
    [62, 0.44, 0.5],
  ],
  ember: [
    [440, 0, 0.05],
    [659, 0.05, 0.05],
    [165, 0.3, 0.14],
  ],
  attack: [
    [98, 0, 0.09],
    [65, 0.07, 0.16],
  ],
  rage: [
    [110, 0, 0.16],
    [104, 0.12, 0.16],
    [92, 0.24, 0.16],
    [78, 0.36, 0.18],
    [62, 0.5, 0.6],
  ],
  beaten: [
    [82, 0, 0.14],
    [62, 0.14, 0.22],
    [523, 0.3, 0.09],
    [523, 0.4, 0.09],
    [784, 0.5, 0.09],
    [1047, 0.6, 0.12],
    [784, 0.74, 0.09],
    [1047, 0.84, 0.45],
    [659, 0.84, 0.45],
  ],
  guest: [
    [1047, 0, 0.06],
    [1319, 0.06, 0.06],
    [1568, 0.12, 0.06],
    [2093, 0.18, 0.2],
  ],
  spell: [
    [98, 0, 0.3],
    [147, 0.25, 0.4],
  ],
  legend: [
    [784, 0, 0.07],
    [1175, 0.07, 0.07],
    [1568, 0.14, 0.07],
    [2349, 0.21, 0.4],
    [1175, 0.21, 0.4],
  ],
  keepsake: [
    [587, 0, 0.12],
    [880, 0.12, 0.12],
    [1175, 0.24, 0.5],
    [1480, 0.24, 0.5],
  ],
  worth: [
    [659, 0, 0.07],
    [880, 0.07, 0.12],
  ],
  chapter: [
    [262, 0, 0.12],
    [330, 0.12, 0.12],
    [392, 0.24, 0.3],
  ],
  back: [
    [262, 0, 0.08],
    [523, 0.08, 0.08],
    [784, 0.16, 0.08],
    [1568, 0.24, 0.3],
  ],
  // The last egg has hatched.
  rescued: [
    [523, 0, 0.16],
    [659, 0.16, 0.16],
    [784, 0.32, 0.16],
    [1047, 0.48, 0.3],
    [784, 0.8, 0.14],
    [1047, 0.96, 1.4],
    [659, 0.96, 1.4],
    [523, 0.96, 1.4],
  ],
  end: [
    [392, 0, 0.12],
    [330, 0.12, 0.12],
    [262, 0.24, 0.26],
  ],
  award: [
    [784, 0, 0.08],
    [988, 0.08, 0.08],
    [1319, 0.16, 0.2],
  ],
  // Only the last trophy of all has this one: a run upwards, a fanfare, and a chord that stays.
  platinum: [
    [392, 0, 0.1],
    [523, 0.09, 0.1],
    [659, 0.18, 0.1],
    [784, 0.27, 0.1],
    [1047, 0.36, 0.3],
    [659, 0.36, 0.3],
    [932, 0.72, 0.14],
    [587, 0.72, 0.14],
    [932, 0.88, 0.14],
    [587, 0.88, 0.14],
    [1175, 1.04, 0.3],
    [698, 1.04, 0.3],
    [1047, 1.4, 1.8],
    [784, 1.4, 1.8],
    [659, 1.4, 1.8],
    [262, 1.4, 1.8],
    [1568, 1.7, 0.12],
    [2093, 1.84, 0.12],
    [2637, 1.98, 0.12],
    [3136, 2.12, 0.7],
  ],
} satisfies Record<string, readonly Note[]>;

type Jingle = keyof typeof JINGLES;

const LOUDNESS = 0.05;

export const jingleOf = ({ kind }: Event): Jingle | undefined =>
  kind in JINGLES ? (kind as Jingle) : undefined;

export class Sounds {
  on = false;

  private context: AudioContext | undefined;

  /** A browser allows sound only from within a touch or a key, so each run begins with a call. */
  open(): AudioContext {
    this.context ??= new AudioContext();

    if (this.context.state !== "running") void this.context.resume();

    return this.context;
  }

  play(jingle: Jingle) {
    if (!this.on) return;

    const context = this.open();

    for (const [frequency, at, seconds] of JINGLES[jingle]) {
      const start = context.currentTime + at;
      const voice = context.createOscillator();
      const volume = context.createGain();

      voice.type = "square";
      voice.frequency.value = frequency;
      volume.gain.setValueAtTime(LOUDNESS, start);
      volume.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
      voice.connect(volume).connect(context.destination);
      voice.start(start);
      voice.stop(start + seconds);
    }
  }
}
