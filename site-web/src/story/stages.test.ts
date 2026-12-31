import { expect, test } from "vitest";
import { chapters } from "../data/story";
import { stages } from "./stages";

test("the raptor has a stage for each chapter, and only ever grows", () => {
  expect(stages).toHaveLength(chapters.length);

  const growth = stages.map((stage) => stage.growth);

  expect(growth).toEqual([...growth].sort((a, b) => a - b));
});
