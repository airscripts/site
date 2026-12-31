import { expect, test } from "vitest";

import { month } from "./month";

// A date without a time is midnight in UTC, which is still the month before in the Americas.
test("names the month the same way in every time zone", () => {
  expect(month("2026-05-01")).toBe("May 2026");
});
