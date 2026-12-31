import { describe, expect, it } from "vitest";

import { achievements, earned, isUnlocked } from "./achievements";
import { type Boss, BOSSES } from "./bosses";
import {
  bookIn,
  bestOf,
  type Book,
  buyPlumage,
  buySupply,
  buyUpgrade,
  emptyBook,
  legendsOf,
  parseBook,
  payComeback,
  purseOf,
  shareOf,
  turnTo,
  unpack,
  without,
  wantedOf,
  withKeepsake,
  write,
} from "./records";
import { KEEPSAKES, type KeepsakeName } from "./keepsakes";
import { board, LINES, nextRival, rivals, rivalsOf } from "./rivals";
import { Run } from "./run";

function finished(values: Partial<Run>): Run {
  return Object.assign(new Run(1), { over: true, ...values });
}

/** A run through the story from CHAPTER on that ended with VALUES, also those a run works out. */
function part(chapter: number, values: Partial<Run>): Run {
  const run = new Run(1, undefined, chapter);

  for (const [name, value] of Object.entries(values)) Object.defineProperty(run, name, { value });

  return run;
}

describe("the book", () => {
  it("comes back as it was saved", () => {
    const book: Book = {
      ...emptyBook(),
      sound: true,
      calm: false,
      runs: 7,
      scores: [900, 20],
      daily: { day: "2026-12-30", scores: [900], best: 1_200 },
      achievements: ["night"],
      plumage: "midnight",
      feathers: 500,
      spent: 200,
      levels: { ...emptyBook().levels, magnet: 2, slow: 1, luck: 3 },
      supplies: { egg: true, start: false, phoenix: true },
      totals: {
        ...emptyBook().totals,
        laps: 1,
        ends: ["rock"],
        beaten: ["rex"],
        victories: 4,
      },
      legends: 9,
      legendsSpent: 4,
      owned: ["obsidian"],
      story: { chapter: 6, finished: 2, best: 311 },
      seen: { ptera: 3, golden: 1, rex: 1 },
    };

    expect(parseBook(JSON.stringify(book))).toEqual(book);
  });

  it.each([null, "", "{", "null", "[]", "7"])("starts empty from %j", (text) => {
    expect(parseBook(text)).toEqual(emptyBook());
  });

  it("replaces only what is broken", () => {
    const text = JSON.stringify({
      runs: -4,
      feathers: 12,
      scores: [5, "9", null, 40, 1e99],
      daily: 3,
      achievements: ["steps", 4],
      plumage: "legend",
      spent: 900,
      levels: { luck: 99, dash: -1, other: 4 },
      supplies: { egg: "yes" },
      totals: { ends: [3, "log"], laps: "many" },
      legends: 2,
      legendsSpent: 5,
      owned: ["obsidian", "ember", "gold"],
      story: { chapter: 40, finished: "yes" },
      seen: { ptera: 2, unicorn: 7, rex: -1 },
    });

    expect(parseBook(text)).toEqual({
      ...emptyBook(),
      feathers: 12,
      scores: [40, 5],
      achievements: ["steps"],
      spent: 12,
      levels: { ...emptyBook().levels, luck: 3 },
      totals: { ...emptyBook().totals, ends: ["log"] },
      legends: 2,
      legendsSpent: 2,
      owned: ["obsidian"],
      story: { chapter: 6, finished: 0, best: 0 },
      seen: { ptera: 2 },
    });
  });

  it("keeps the story apart from every score", () => {
    const run = part(2, { reached: 3, score: 9_999 });
    const book = write(emptyBook(), run);

    expect(book).toMatchObject({ runs: 1, scores: [], daily: { best: 0 }, streak: 0 });
    expect(book.story).toEqual({ chapter: 3, finished: 0, best: 0 });

    // An earlier chapter takes nothing back.
    const earlier = part(0, { reached: 1 });

    expect(write(book, earlier).story.chapter).toBe(3);
  });

  it("times only a story that was told from its start", () => {
    const home = (chapter: number, seconds: number) =>
      part(chapter, { isHome: true, reached: 6, seconds });

    const late = write(emptyBook(), home(4, 90));

    expect(late.story).toEqual({ chapter: 6, finished: 1, best: 0 });

    const whole = write(late, home(0, 400.2));

    expect(whole.story).toEqual({ chapter: 6, finished: 2, best: 401 });
    expect(write(whole, home(0, 500)).story.best).toBe(401);
    expect(write(whole, home(0, 350)).story.best).toBe(350);
  });

  it("knows the bosses that an older book has beaten", () => {
    const old = parseBook(JSON.stringify({ totals: { beaten: ["trike"] }, seen: { ptera: 3 } }));

    expect(old.seen).toEqual({ trike: 1, ptera: 3 });
  });

  it("counts the animals one meets", () => {
    const run = finished({ seen: new Map([["ptera", 2]]) });

    expect(write(write(emptyBook(), run), run).seen).toEqual({ ptera: 4 });
  });

  it("sells a plumage for Legendary Feathers, once", () => {
    const book = { ...emptyBook(), legends: 4 };

    expect(buyPlumage(book, "aurora")).toBe(book);
    expect(buyPlumage(book, "ember")).toBe(book);

    const bought = buyPlumage(book, "obsidian");

    expect(bought).toMatchObject({ owned: ["obsidian"], plumage: "obsidian", legendsSpent: 3 });
    expect(legendsOf(bought)).toBe(1);
    expect(isUnlocked("obsidian", bought)).toBe(true);
    expect(buyPlumage({ ...bought, legends: 40 }, "obsidian").legendsSpent).toBe(3);
  });

  it("holds a run that goes on once, whatever happens in between", () => {
    const first = {
      points: 300,
      feathers: 9,
      legends: 1,
      nears: 2,
      seconds: 10,
      endedBy: "log",
    } as const;
    const whole = {
      points: 700,
      feathers: 20,
      legends: 1,
      nears: 5,
      seconds: 31,
      endedBy: "rock",
    } as const;
    const old = write(emptyBook(), finished({ points: 500, feathers: 4, nears: 1 }));
    const saved = write(old, finished(first));
    const share = shareOf(finished(first));
    const book = write(without(saved, share), finished(whole));

    expect(book).toMatchObject({ runs: 2, feathers: 24, legends: 1, scores: [700, 500] });
    expect(book.totals).toMatchObject({ nears: 6, seconds: 31 });
    expect(book.totals.ends.sort()).toEqual(["log", "rock"]);
    expect(book.seen).toEqual({ pyro: 2 });

    // Somebody who deletes the records in between begins with the whole run.
    expect(write(without(emptyBook(), share), finished(whole))).toMatchObject({
      runs: 1,
      feathers: 20,
      scores: [700],
    });
  });

  it("never gives a way back for free", () => {
    const run = finished({ legends: 1 });
    const saved = write(emptyBook(), run);
    const paid = payComeback(saved, run)!;

    // Another tab reads what is saved while the run goes on.
    const read = parseBook(JSON.stringify(paid));
    const book = write(without(read, shareOf(run)), run);

    expect([book.legends, book.legendsSpent]).toEqual([1, 1]);
    expect(payComeback(book, run)).toBeUndefined();
  });

  it("adds up a run", () => {
    const run = finished({ points: 300, feathers: 9, bestMultiplier: 3 });
    const book = write({ ...emptyBook(), runs: 1, feathers: 5, scores: [100] }, run);

    expect(book).toMatchObject({ runs: 2, feathers: 14, multiplier: 3, scores: [300, 100] });
    expect(book.daily.scores).toEqual([]);
  });

  it("keeps a keepsake once, and drops what is none", () => {
    const book = withKeepsake(withKeepsake(emptyBook(), "claw"), "claw");

    expect(book.keepsakes).toEqual(["claw"]);
    expect(wantedOf(book)).not.toContain("claw");
    expect(bookIn({ keepsakes: ["claw", "crown", 7] }).keepsakes).toEqual(["claw"]);
    expect(bookIn({ keepsakes: "claw" }).keepsakes).toEqual([]);
  });

  it("keeps the best score of the Endless and of the Daily Run apart", () => {
    let book = write(emptyBook(), finished({ points: 500 }));

    book = write(book, finished({ points: 900 }), "2026-12-30");
    book = write(book, finished({ points: 200 }), "2026-12-31");

    expect([bestOf(book, false), bestOf(book, true)]).toEqual([500, 900]);
    expect([book.scores, book.daily.scores]).toEqual([[500], [200]]);
  });

  it("reads a book from before the best Daily Run and the way in all were kept", () => {
    const old = { meters: 5_000, daily: { day: "2026-12-30", scores: [700, 900] } };
    const book = parseBook(JSON.stringify(old));

    expect(book.daily.best).toBe(900);
    expect(book.totals.meters).toBe(5_000);

    const full = write(book, finished({ x: 2_000, seconds: 12 }));

    expect(parseBook(JSON.stringify(full))).toEqual(full);
    expect(full.totals).toMatchObject({ meters: 5_100, seconds: 12 });
  });

  it("keeps only what the game knows, so nothing takes the room of what comes next", () => {
    const strange = Array.from({ length: 150 }, (_, index) => `x${index}`);
    const saved = {
      achievements: [...strange, "night", "night"],
      totals: { met: [...strange, "golden"], smashed: 1e9 },
      feathers: 1e9,
      runs: 1e9,
    };

    const run = finished({ points: 1, feathers: 5, smashed: 3 });
    const book = parseBook(JSON.stringify(write(parseBook(JSON.stringify(saved)), run)));

    expect(book.achievements.filter((id) => id === "night")).toHaveLength(1);
    expect(book.achievements.some((id) => id.startsWith("x"))).toBe(false);
    expect(book.totals).toMatchObject({ met: ["golden"], smashed: 1e9 });
    expect([book.feathers, book.runs]).toEqual([1e9, 1e9]);
  });

  it("adds to the sums of all runs", () => {
    const values = { smashed: 3, nears: 2, x: 2_000, seconds: 30.4, endedBy: "log" } as const;
    const once = write(emptyBook(), finished(values));
    const { totals } = write(once, finished({ ...values, endedBy: "rock" }));

    expect(totals).toMatchObject({ smashed: 6, nears: 4, meters: 200, seconds: 60 });
    expect(totals.ends.sort()).toEqual(["log", "rock"]);
  });

  it("counts days in a row, over the end of a year too", () => {
    let book = emptyBook();

    for (const day of ["2026-12-30", "2026-12-31", "2026-12-31", "2027-01-01"]) {
      book = write(book, finished({}), day);
    }

    expect(book.streak).toBe(3);
    expect(book.achievements).toContain("today");
    expect(turnTo(book, "2027-01-02").streak).toBe(3);
    expect(turnTo(book, "2027-01-03")).toMatchObject({ streak: 0, daily: { scores: [] } });
    expect(write(book, finished({}), "2027-01-05").streak).toBe(1);
  });
});

describe("the shop", () => {
  const rich: Book = { ...emptyBook(), feathers: 300 };

  it("sells a step for its price, and the next one for more", () => {
    const once = buyUpgrade(rich, "magnet");
    const twice = buyUpgrade(once, "magnet");

    expect([once.levels.magnet, purseOf(once)]).toEqual([1, 220]);
    expect([twice.levels.magnet, purseOf(twice)]).toEqual([2, 20]);
    expect(rich.levels.magnet).toBe(0);
  });

  it("sells nothing that is too dear, complete, or packed already", () => {
    const packed = buySupply(rich, "egg");
    const done = { ...rich, feathers: 99_999, levels: { ...rich.levels, luck: 3 } };

    expect(buyUpgrade(emptyBook(), "magnet")).toEqual(emptyBook());
    expect(buySupply(packed, "egg")).toBe(packed);
    expect(buyUpgrade(done, "luck")).toBe(done);
  });

  it("uses up what is packed when a run begins, and keeps what is bought during it", () => {
    const packed = buySupply(rich, "egg");

    expect(unpack(packed)).toEqual({ ...packed, supplies: emptyBook().supplies });
    expect(write(packed, finished({})).supplies.egg).toBe(true);
  });
});

describe("achievements", () => {
  it("are given once", () => {
    const run = finished({ nears: 10 });
    const book = write(emptyBook(), run);

    expect(book.achievements).toEqual(expect.arrayContaining(["shave", "daredevil"]));
    expect(earned(run, book)).toEqual([]);
  });

  it("count the feathers of a run once, before and after it is written", () => {
    const before = { ...emptyBook(), feathers: 900 };

    expect(write(before, finished({ feathers: 99 })).achievements).not.toContain("pillow");
    expect(write(before, finished({ feathers: 100 })).achievements).toContain("pillow");
  });

  it("give the twenty-fifth run its due", () => {
    const at = (runs: number) => write({ ...emptyBook(), runs }, finished({})).achievements;

    expect(at(23)).not.toContain("again");
    expect(at(24)).toContain("again");
  });

  it("tell nothing before its time, when the run is already in the book", () => {
    const before = { ...emptyBook(), runs: 23, feathers: 850, legends: 8 };
    const run = finished({ feathers: 90, legends: 1, bareMeters: 10, x: 2_000 });

    expect(write(before, run).achievements).toEqual(["quill"]);
  });

  it("count what was kept, bought, and found, over many runs", () => {
    const names = Object.keys(KEEPSAKES) as KeepsakeName[];
    const wins = (book: Partial<Book>, run: Parameters<typeof finished>[0] = {}) =>
      write({ ...emptyBook(), ...book }, finished(run)).achievements;

    expect(wins({ keepsakes: names.slice(1) })).toContain("keeper");
    expect(wins({ keepsakes: names.slice(1) })).not.toContain("museum");
    expect(wins({ keepsakes: names })).toContain("museum");
    expect(wins({ legends: 8 }, { legends: 1 })).not.toContain("quills");
    expect(wins({ legends: 8 }, { legends: 2 })).toContain("quills");
    expect(wins({ feathers: 1_500, spent: 600 }, { feathers: 90 })).not.toContain("saver");
    expect(wins({ feathers: 1_500, spent: 600 }, { feathers: 100 })).toContain("saver");
    expect(wins({ owned: ["obsidian"] })).toContain("dressed");
    expect(wins({}, { revived: 1 })).toContain("comeback");
  });

  it("ask in the end for all the others", () => {
    const others = achievements.map(({ id }) => id).filter((id) => id !== "everything");
    const run = finished({ x: 2_000 });
    const but = { ...emptyBook(), achievements: others.filter((id) => id !== "deity") };

    expect(earned(run, but)).toEqual([]);
    expect(earned(run, { ...emptyBook(), achievements: others }).map(({ id }) => id)).toEqual([
      "everything",
    ]);
  });

  it("remember over many runs what was met", () => {
    const first = write(emptyBook(), finished({ survived: new Set(["fog", "moon"]) }));
    const all = ["eruption", "storm", "flock", "stampede"] as const;

    expect(first.achievements).not.toContain("weather");
    expect(write(first, finished({ survived: new Set(all) })).achievements).toContain("weather");
  });

  it("ask for every boss, over many runs", () => {
    const [last, ...others] = Object.keys(BOSSES) as Boss[];
    const first = write(emptyBook(), finished({ beaten: new Set(others), victories: 5 }));

    expect(first.achievements).not.toContain("slayer");

    const second = write(first, finished({ beaten: new Set([last!]), victories: 1 }));

    expect(second.achievements).toContain("slayer");
    expect(second.totals.victories).toBe(6);
  });

  it("count the fifteenth boss, and tell a clean win from another", () => {
    const at = (victories: number) => ({
      ...emptyBook(),
      totals: { ...emptyBook().totals, victories },
    });

    const won = finished({ victories: 1 });

    expect(write(at(13), won).achievements).not.toContain("chain");
    expect(write(at(14), won).achievements).toContain("chain");
    expect(write(at(0), won).achievements).not.toContain("clean");
    expect(write(at(0), finished({ cleanVictories: 1 })).achievements).toContain("clean");
  });

  it("unlock plumages", () => {
    expect(isUnlocked("dawn", emptyBook())).toBe(true);
    expect(isUnlocked("ember", emptyBook())).toBe(false);
    expect(isUnlocked("ember", { ...emptyBook(), achievements: ["thief"] })).toBe(true);
  });

  it("have names of their own", () => {
    expect(new Set(achievements.map(({ id }) => id)).size).toBe(achievements.length);
    expect(new Set(achievements.map(({ name }) => name)).size).toBe(achievements.length);
  });
});

describe("the leaderboard", () => {
  it("is the same for everybody on one day, and new on the next", () => {
    // Written out, because another formula would change the day of whoever has played already.
    expect(
      rivalsOf("2026-12-30")
        .slice(0, 2)
        .map(({ score }) => score),
    ).toEqual([11_306, 9433]);
    expect(rivalsOf("2026-12-30")).not.toEqual(rivalsOf("2026-12-31"));
  });

  it("puts own runs in their place, ahead on a tie", () => {
    const lines = board(rivals, [rivals[3]!.score]);

    expect(lines).toHaveLength(LINES);
    expect(lines[3]).toMatchObject({ name: "You", own: true, place: 4 });
    expect(lines[4]).toMatchObject({ name: rivals[3]!.name, own: false });
  });

  it("always shows the best own run", () => {
    expect(board(rivals, [3, 2]).at(-1)).toMatchObject({ own: true, score: 3, place: 11 });
  });

  it("names who comes next, until nobody does", () => {
    expect(nextRival(rivals, 0)?.name).toBe("Tricera Tops");
    expect(nextRival(rivals, 150)?.name).toBe("Stega Byte");
    expect(nextRival(rivals, 20_000)).toBeUndefined();
  });
});
