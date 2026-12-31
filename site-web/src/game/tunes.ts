import type { ZoneName } from "./zones";

/** One tune: eight bars of eight steps, which are numbers of a scale. Zero is its first note, seven
 * the same note higher up, a dot is silence, and a dash holds the note before it. */
export interface Tune {
  /** Beats in a minute, with two steps to each beat. */
  tempo: number;
  /** The first note of the scale, as a MIDI number. */
  root: number;
  scale: readonly number[];
  lead: readonly string[];
  /** The step of the scale on which the chord of each bar stands. */
  chords: readonly number[];
  /** Steps above the chord, for one bar. */
  bass: string;
  /** Kick and snare, for one bar. */
  drums: string;
  voice: OscillatorType;
}

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const LYDIAN = [0, 2, 4, 6, 7, 9, 11];
const DESERT = [0, 1, 4, 5, 7, 8, 10];
const HARMONIC = [0, 2, 3, 5, 7, 8, 11];

export const TUNES: Record<ZoneName, Tune> = {
  meadow: {
    tempo: 148,
    root: 60,
    scale: MAJOR,
    voice: "square",
    chords: [0, 4, 5, 3, 0, 4, 3, 4],
    bass: "0 . 7 . 0 . 7 4",
    drums: "k . s . k k s .",
    lead: [
      "4 4 . 2 4 . 7 .",
      "6 . 4 . 1 . 4 .",
      "5 5 . 4 5 . 7 .",
      "5 . 4 . 3 2 1 .",
      "4 4 . 2 4 . 7 .",
      "8 . 6 . 4 . 6 .",
      "7 . 5 . 3 . 5 .",
      "8 - - . 4 5 6 .",
    ],
  },

  jungle: {
    tempo: 138,
    root: 62,
    scale: DORIAN,
    voice: "square",
    chords: [0, 3, 0, 6, 0, 3, 0, 4],
    bass: "0 . 0 4 . 0 . 7",
    drums: "k . k s . k s .",
    lead: [
      "0 . 2 3 . 4 . 2",
      "3 . 5 . 4 . 3 .",
      "0 . 2 3 . 4 . 6",
      "6 . 4 . 2 . 1 .",
      "7 . 6 4 . 6 . 4",
      "5 . 3 . 5 . 7 .",
      "4 . 2 3 . 4 . 2",
      "1 . 1 . 0 - - .",
    ],
  },

  desert: {
    tempo: 134,
    root: 64,
    scale: DESERT,
    voice: "sawtooth",
    chords: [0, 1, 0, 6, 0, 1, 3, 0],
    bass: "0 . 0 7 0 . 4 .",
    drums: "k . s k . k s .",
    lead: [
      "0 1 2 . 2 1 0 .",
      "1 2 3 . 3 2 1 .",
      "4 . 3 2 . 1 2 .",
      "1 0 1 . 0 - - .",
      "7 . 6 5 . 4 5 .",
      "5 . 4 3 . 2 3 .",
      "4 5 4 3 2 . 1 .",
      "2 1 0 1 0 - - .",
    ],
  },

  pass: {
    tempo: 126,
    root: 66,
    scale: LYDIAN,
    voice: "triangle",
    chords: [0, 1, 4, 5, 0, 1, 4, 5],
    bass: "0 . . 4 . . 7 .",
    drums: "k . . s . k . s",
    lead: [
      "4 . . 7 . . 8 .",
      "8 . . 6 . . 5 .",
      "4 . . 6 . . 8 .",
      "7 . 4 . 5 - - .",
      "11 . . 9 . . 7 .",
      "8 . . 10 . 8 . .",
      "6 . . 8 . . 4 .",
      "5 . 7 . 9 - - .",
    ],
  },

  cave: {
    tempo: 122,
    root: 57,
    scale: MINOR,
    voice: "triangle",
    chords: [0, 5, 3, 4, 0, 5, 3, 4],
    bass: "0 . 0 . 4 . 0 .",
    drums: "k . . . s . k .",
    lead: [
      "7 . . 11 . . 9 .",
      "12 . . 11 . . 9 .",
      "10 . . 14 . . 12 .",
      "11 - - . 13 . 11 .",
      "14 . . 11 . 9 . 11",
      "16 . . 14 . 12 . 14",
      "15 . 14 . 12 . 10 .",
      "11 . 13 . 11 - - .",
    ],
  },

  fields: {
    tempo: 164,
    root: 62,
    scale: HARMONIC,
    voice: "sawtooth",
    chords: [0, 0, 5, 4, 0, 0, 5, 4],
    bass: "0 0 7 0 0 7 0 7",
    drums: "k k s k k k s s",
    lead: [
      "0 0 7 0 . 6 . 4",
      "0 0 7 0 . 8 . 7",
      "5 5 9 5 . 7 . 5",
      "4 4 8 4 . 6 . 8",
      "7 . 8 9 . 8 7 .",
      "7 . 6 4 . 6 7 .",
      "9 . 8 7 . 5 7 .",
      "8 . 6 . 4 . 6 .",
    ],
  },

  beyond: {
    tempo: 156,
    root: 55,
    scale: MAJOR,
    voice: "square",
    chords: [5, 3, 0, 4, 5, 3, 0, 4],
    bass: "0 . 7 0 . 7 0 4",
    drums: "k . s . k k s k",
    lead: [
      "7 . 9 . 11 . 9 .",
      "10 . 9 . 7 . 5 .",
      "4 . 7 . 9 . 11 .",
      "13 - 11 . 8 . 6 .",
      "14 . 13 . 11 . 9 .",
      "12 . 10 . 9 . 7 .",
      "9 . 11 . 7 . 4 .",
      "8 . 6 . 8 . 11 .",
    ],
  },
};

/** The frequency of STEP in the scale of a tune, OCTAVES up or down. */
export function pitch({ root, scale }: Tune, step: number, octaves = 0): number {
  const turns = Math.floor(step / scale.length);
  const note = root + scale[step - turns * scale.length]! + (turns + octaves) * 12;

  return 440 * 2 ** ((note - 69) / 12);
}
