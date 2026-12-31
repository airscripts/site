import { describe, expect, it } from "vitest";

import { achievements } from "./achievements";
import { type Notice, Notices, ofAward, ofPower, START, TAP, WARM } from "./notices";

const RIDE = ofPower("ride");

/** What stands there in each second of the next SECONDS. */
const read = (notices: Notices, seconds: number) =>
  Array.from({ length: seconds }, () => notices.pass(1)?.title);

describe("the messages", () => {
  it("tell the metal of a trophy", () => {
    const apex = achievements.find(({ id }) => id === "everything")!;

    expect(ofAward(apex)).toMatchObject({ title: "Apex", text: "Platinum" });
  });

  it("come one after the other, and then nothing", () => {
    const notices = new Notices();

    for (const notice of [START, WARM] as Notice[]) notices.tell(notice);

    const [run, warm] = [START.title, WARM.title];

    expect(read(notices, 7)).toEqual([run, run, run, warm, warm, warm, undefined]);
  });

  it("let a warning go first, and then tell again what it interrupted", () => {
    const notices = new Notices();

    notices.tell(WARM);
    notices.pass(1);
    notices.warn(RIDE);

    expect(read(notices, 6)).toEqual([
      ...Array<string>(3).fill(RIDE.title),
      ...Array<string>(3).fill(WARM.title),
    ]);
  });

  it("leave the platinum trophy more time than the others", () => {
    const seconds = (id: string) => {
      const notices = new Notices();

      notices.tell(ofAward(achievements.find((award) => award.id === id)!));

      return read(notices, 9).filter((title) => title !== undefined).length;
    };

    expect([seconds("night"), seconds("everything")]).toEqual([3, 6]);
  });

  it("keep what is urgent until it is done", () => {
    const notices = new Notices();

    notices.insist(TAP);
    expect(read(notices, 9)).toEqual(Array(9).fill(TAP.title));

    notices.insist();
    expect(notices.pass(1)).toBeUndefined();
  });
});
