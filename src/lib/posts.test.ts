import { expect, test } from "vitest";

import { month, newest, posts, select, sources } from "./posts";

const post = (date: string, source = "Blog") => ({ title: date, date, source, url: "" });

test("lists the newest post first without touching the saved list", () => {
  const saved = [post("2023-07-17"), post("2026-12-30"), post("2025-06-03")];

  expect(newest(saved).map(({ date }) => date)).toEqual(["2026-12-30", "2025-06-03", "2023-07-17"]);
  expect(saved[0]?.date).toBe("2023-07-17");
});

// A date without a time is midnight in UTC, which is still the month before in the Americas.
test("names the month of a post the same way in every time zone", () => {
  expect(month("2026-05-01")).toBe("May 2026");
});

test("names each source once", () => {
  expect(sources([post("2025-01-01"), post("2026-01-01", "dev.to"), post("2024-01-01")])).toEqual([
    "dev.to",
    "Blog",
  ]);
});

test("every saved post has a date and a secure address", () => {
  for (const { date, url } of posts) {
    expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(url).toMatch(/^https:\/\//);
  }
});

test("a page gets the newest posts of all and of each source, and no more", () => {
  const many = ["2026-05-01", "2026-04-01", "2026-03-01"].map((date) => post(date, "dev.to"));
  const few = ["2025-02-01", "2025-01-01", "2024-01-01"].map((date) => post(date));

  expect(select([...few, ...many], 2).map(({ date }) => date)).toEqual([
    "2026-05-01",
    "2026-04-01",
    "2025-02-01",
    "2025-01-01",
  ]);
});
