import { describe, expect, it } from "vitest";

import { Music } from "./music";
import { pitch, TUNES } from "./tunes";
import { ZONES } from "./zones";

describe("the tunes", () => {
  it.each(ZONES.map(({ name }) => [name, TUNES[name]] as const))(
    "of the %s fill eight bars with what one can hear",
    (_, tune) => {
      const isStep = /^(\d+|\.|-)$/;
      const bars = [...tune.lead, tune.bass].map((bar) => bar.split(" "));

      expect([tune.lead.length, tune.chords.length]).toEqual([8, 8]);
      expect(tune.drums).toMatch(/^[ks.]( [ks.]){7}$/);

      for (const bar of bars) {
        expect(bar).toHaveLength(8);
        expect(bar.every((step) => isStep.test(step))).toBe(true);
        expect(bar[0]).not.toBe("-");
      }

      const notes = tune.lead.join(" ").match(/\d+/g)!.map(Number);

      expect(pitch(tune, Math.max(...notes), 2)).toBeLessThan(6_000);
      expect(pitch(tune, 0, -2)).toBeGreaterThan(40);
    },
  );

  it("go up by an octave every seven steps", () => {
    expect(pitch(TUNES.meadow, 7)).toBeCloseTo(pitch(TUNES.meadow, 0) * 2);
    expect(pitch(TUNES.meadow, 5)).toBeCloseTo(440);
  });
});

/** Writes down when each tone begins and how loud the whole is told to be. */
function listen() {
  const starts: number[] = [];
  const pitches: number[] = [];
  const volumes: number[] = [];

  const param = (hear?: (value: number) => void) => ({
    value: 0,
    cancelScheduledValues: () => undefined,
    setValueAtTime: () => undefined,
    exponentialRampToValueAtTime: () => undefined,
    setTargetAtTime: (value: number) => hear?.(value),
  });

  const node = (more: object) => ({ connect: (next: object) => next, ...more });

  const context = {
    currentTime: 0,
    sampleRate: 100,
    destination: {},
    createBuffer: () => ({ getChannelData: () => new Float32Array(1) }),
    createDynamicsCompressor: () => node({}),
    createBiquadFilter: () => node({ frequency: param() }),
    createBufferSource: () => node({ start: () => undefined, stop: () => undefined }),
    createGain: () => node({ context, gain: param((value) => volumes.push(value)) }),

    createOscillator: () => {
      const frequency = param();

      const start = (at: number) => {
        starts.push(at);
        pitches.push(frequency.value);
      };

      return node({ frequency, start, stop: () => undefined });
    },
  };

  const music = new Music(() => context as unknown as AudioContext);

  /** Plays ZONE until TIME, as a run would. */
  const playTo = (time: number, zone: keyof typeof TUNES) => {
    for (; context.currentTime < time; context.currentTime += 1 / 60) {
      music.play({ zone, level: 0, haste: 1 });
    }
  };

  return { music, starts, pitches, volumes, playTo };
}

/** The low tones of the bass tell one tune from another. */
const bassOf = (zone: keyof typeof TUNES) => {
  const tune = TUNES[zone];

  return pitch(tune, tune.chords[0]! + Number(tune.bass.split(" ")[0]), -2);
};

describe("the music", () => {
  it("hands over only what sounds next, and falls silent when it stops", () => {
    const { music, starts, volumes, playTo } = listen();

    playTo(2, "meadow");
    expect(Math.max(...starts)).toBeGreaterThan(1.8);
    expect(Math.max(...starts)).toBeLessThan(2.4);

    music.stop();
    expect(volumes.at(-1)).toBe(0);
  });

  it("takes over the tune of another place with the next bar", () => {
    const { starts, pitches, playTo } = listen();
    const bar = (8 * 30) / TUNES.meadow.tempo;

    playTo(bar * 0.5, "meadow");
    playTo(bar * 2, "cave");

    const first = pitches.findIndex((hertz) => Math.abs(hertz - bassOf("cave")) < 0.01);

    expect(bassOf("cave")).not.toBeCloseTo(bassOf("meadow"));
    expect(starts[first]).toBeCloseTo(0.05 + bar);
  });
});
