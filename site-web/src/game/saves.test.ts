import { describe, expect, it } from "vitest";

import { type Book, emptyBook } from "./records";
import { adopt, forget, hasProgress, readSave, toSave } from "./saves";

const played: Book = {
  ...emptyBook(),
  sound: true,
  calm: true,
  runs: 12,
  feathers: 900,
  spent: 80,
  scores: [8_400, 20],
  achievements: ["steps"],
  levels: { ...emptyBook().levels, magnet: 1 },
};

describe("a save", () => {
  it("comes back as it was", () => {
    expect(readSave(toSave(played))).toEqual(played);
  });

  it("is told from any other file", () => {
    const save = JSON.parse(toSave(played)) as object;
    const others = ["", "no", "null", "[]", "{}", JSON.stringify(played)];

    for (const text of [...others, JSON.stringify({ ...save, game: "chess" })]) {
      expect(readSave(text), text.slice(0, 40)).toBe("other");
    }

    expect(readSave(JSON.stringify({ ...save, version: 2 }))).toBe("newer");

    for (const book of [null, [], {}, { runs: "many" }]) {
      expect(readSave(JSON.stringify({ ...save, book })), JSON.stringify(book)).toBe("empty");
    }
  });

  it("loses only what is broken in it", () => {
    const text = toSave(played).replace("8400", '"<b>"').replace('"steps"', "7");

    expect(readSave(text)).toEqual({ ...played, scores: [20], achievements: [] });
  });

  it("brings the progress, and leaves the settings of the device", () => {
    const own = { ...emptyBook(), easy: true };
    const book = adopt(played, own);

    expect(book).toMatchObject({ runs: 12, feathers: 900, sound: false, easy: true });
    expect("calm" in book).toBe(false);
    expect(adopt(emptyBook(), played)).toMatchObject({ runs: 0, sound: true, calm: true });
  });

  it("is worth a question only where something would be lost", () => {
    expect([hasProgress(played), hasProgress(forget(played))]).toEqual([true, false]);
    expect(hasProgress({ ...emptyBook(), keepsakes: ["key"] })).toBe(true);
  });
});
