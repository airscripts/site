import type { Event } from "./run";

type Note = readonly [frequency: number, at: number, seconds: number];

/** Short tunes, made of notes instead of files. */
const TUNES = {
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
  eruption: [
    [98, 0, 0.3],
    [82, 0.25, 0.4],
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
} satisfies Record<string, readonly Note[]>;

export type Tune = keyof typeof TUNES;

const LOUDNESS = 0.05;

export const tuneOf = ({ kind }: Event): Tune | undefined =>
  kind in TUNES ? (kind as Tune) : undefined;

export class Sounds {
  on = false;

  private context: AudioContext | undefined;

  play(tune: Tune) {
    if (!this.on) return;

    // A browser allows sound only after a touch or a key, and by now there was one.
    this.context ??= new AudioContext();

    const { context } = this;

    if (context.state === "suspended") void context.resume();

    for (const [frequency, at, seconds] of TUNES[tune]) {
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
