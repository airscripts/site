import { pitch, type Tune, TUNES } from "./tunes";
import type { ZoneName } from "./zones";

/** Notes are handed over this long before they sound, in seconds, so a slow picture never delays
 * them. */
const AHEAD = 0.16;

const BARS = 8;
const STEPS = 8;
const LOUDNESS = 0.34;

interface Now {
  zone: ZoneName;
  /** From 0 to 3: how many voices play. */
  level: number;
  /** How much faster than written, such as 1.1. */
  haste: number;
}

const tokens = (bar: string) => bar.split(" ");

/** Plays the tune of a place, made of tones and noise in the browser. Another place takes over with
 * its next bar, so the beat never stumbles. */
export class Music {
  private out: GainNode | undefined;
  private noise: AudioBuffer | undefined;
  private zone: ZoneName | undefined;
  private step = 0;
  private at = 0;

  constructor(private readonly open: () => AudioContext) {}

  /** Hands over what sounds next. Called with every picture of a run. */
  play({ zone, level, haste }: Now) {
    const context = this.open();
    const out = (this.out ??= this.build(context));

    if (this.zone === undefined || this.at < context.currentTime) {
      // A new beginning, or one after a break.
      if (this.zone === undefined) this.step = 0;
      this.zone ??= zone;
      this.at = context.currentTime + 0.05;
      out.gain.cancelScheduledValues(context.currentTime);
      out.gain.setTargetAtTime(LOUDNESS, context.currentTime, 0.05);
    }

    while (this.at < context.currentTime + AHEAD) {
      if (this.step % STEPS === 0 && this.zone !== zone) {
        this.zone = zone;
        this.step = 0;
      }

      const tune = TUNES[this.zone];
      const seconds = 30 / (tune.tempo * haste);

      this.sound(tune, level, seconds);
      this.at += seconds;
      this.step = (this.step + 1) % (BARS * STEPS);
    }
  }

  /** Fades out quickly. The tune goes on from here, unless it is told to FORGET. */
  stop(forget = false) {
    if (forget) this.zone = undefined;
    if (!this.out) return;

    const { currentTime } = this.out.context;

    this.out.gain.cancelScheduledValues(currentTime);
    this.out.gain.setTargetAtTime(0, currentTime, 0.04);
    this.at = 0;
  }

  private build(context: AudioContext): GainNode {
    const out = context.createGain();
    const limit = context.createDynamicsCompressor();

    out.gain.value = 0;
    out.connect(limit).connect(context.destination);

    this.noise = context.createBuffer(1, context.sampleRate * 0.2, context.sampleRate);

    const samples = this.noise.getChannelData(0);

    for (let index = 0; index < samples.length; index += 1) samples[index] = Math.random() * 2 - 1;

    return out;
  }

  private sound(tune: Tune, level: number, seconds: number) {
    const bar = Math.floor(this.step / STEPS);
    const beat = this.step % STEPS;
    const chord = tune.chords[bar]!;
    const lead = tokens(tune.lead[bar]!);
    const note = Number(lead[beat]);
    const bass = Number(tokens(tune.bass)[beat]);
    const drum = tokens(tune.drums)[beat];

    if (Number.isFinite(note)) {
      let held = 1;

      while (lead[beat + held] === "-") held += 1;

      this.tone(tune.voice, pitch(tune, note, 1), 0, seconds * held * 0.92, 0.14);
      if (level >= 2) this.tone("square", pitch(tune, note + 2, 1), 0, seconds * held * 0.7, 0.09);
      if (level >= 3) this.tone("square", pitch(tune, note, 2), 0, seconds * 0.5, 0.08);
    }

    if (Number.isFinite(bass)) {
      this.tone("triangle", pitch(tune, chord + bass, -2), 0, seconds * 0.95, 0.42);
    }

    // The chord, one note after the other, twice as fast as the tune.
    for (const half of [0, 1]) {
      const part = [0, 2, 4, 7][(beat * 2 + half) % 4]!;

      this.tone("square", pitch(tune, chord + part), half * seconds * 0.5, seconds * 0.35, 0.045);
    }

    if (drum === "k") this.kick();
    if (drum === "s") this.hiss(0, 0.13, 1_400, 0.32);
    if (level >= 1) this.hiss(0, 0.03, 7_000, 0.12);
    if (level >= 2) this.hiss(seconds / 2, 0.025, 8_000, 0.09);
  }

  private tone(type: OscillatorType, hertz: number, after: number, seconds: number, loud: number) {
    const { context } = this.out!;
    const start = this.at + after;
    const voice = context.createOscillator();
    const volume = context.createGain();

    voice.type = type;
    voice.frequency.value = hertz;
    volume.gain.setValueAtTime(0.0001, start);
    volume.gain.exponentialRampToValueAtTime(loud, start + 0.008);
    volume.gain.exponentialRampToValueAtTime(loud * 0.5, start + seconds * 0.5);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    voice.connect(volume).connect(this.out!);
    voice.start(start);
    voice.stop(start + seconds);
  }

  private kick() {
    const { context } = this.out!;
    const voice = context.createOscillator();
    const volume = context.createGain();

    voice.frequency.setValueAtTime(150, this.at);
    voice.frequency.exponentialRampToValueAtTime(42, this.at + 0.12);
    volume.gain.setValueAtTime(0.7, this.at);
    volume.gain.exponentialRampToValueAtTime(0.0001, this.at + 0.16);
    voice.connect(volume).connect(this.out!);
    voice.start(this.at);
    voice.stop(this.at + 0.16);
  }

  private hiss(after: number, seconds: number, above: number, loud: number) {
    const { context } = this.out!;
    const start = this.at + after;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const volume = context.createGain();

    source.buffer = this.noise!;
    filter.type = "highpass";
    filter.frequency.value = above;
    volume.gain.setValueAtTime(loud, start);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    source.connect(filter).connect(volume).connect(this.out!);
    source.start(start);
    source.stop(start + seconds);
  }
}
