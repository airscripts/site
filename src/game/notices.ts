import type { Achievement } from "./achievements";
import type { Power } from "./course";
import { type Guest, GUESTS, type Happening, HAPPENINGS } from "./happenings";
import type { Icon } from "./icons";
import { POWER_NAMES } from "./powers";
import { ZONES, type ZoneName } from "./zones";

/** Something to read for a moment while Pyro runs. */
export interface Notice {
  /** How it looks: large letters on the sky, or a card for what one has won. */
  look: "sky" | "card";
  title: string;
  text?: string;
  icon?: Icon;
}

const sky = (title: string, text?: string, icon?: Icon): Notice => ({
  look: "sky",
  title,
  ...(text ? { text } : {}),
  ...(icon ? { icon } : {}),
});

export const START = sky("Run!", "The lava is coming");
export const WARM = sky("Your Egg Is Warm", "It can hatch when you fall", { kind: "egg" });
export const TAP = sky("Tap To Hatch!", "Before the lava is here");
export const BROKEN = sky("Phew!", "That one is forgiven");

export const passed = (name: string) => sky(`You Passed ${name}`);

export const hatched = (feathers: number) =>
  sky("Hatched!", feathers > 0 ? `Quick! +${feathers} feathers` : "Run, little one");

export const ofPower = (power: Power) =>
  sky(POWER_NAMES[power].name, POWER_NAMES[power].text, { kind: "power", power });

export const ofSpell = (spell: Happening) =>
  sky(HAPPENINGS[spell].title, HAPPENINGS[spell].text, { kind: "spell", spell });

export const ofGuest = (guest: Guest) =>
  sky(GUESTS[guest].title, `${GUESTS[guest].text} +${GUESTS[guest].feathers} feathers`, {
    kind: "guest",
    guest,
  });

export function ofZone(zone: ZoneName) {
  const index = ZONES.findIndex(({ name }) => name === zone);

  const text =
    zone === "beyond"
      ? "Safe! For a moment"
      : zone === "meadow"
        ? "The volcano wakes up again"
        : `Land ${index + 1} of ${ZONES.length}`;

  return sky(ZONES[index]!.title, text);
}

export const ofAward = ({ name, text, plumage }: Achievement): Notice => ({
  look: "card",
  title: name,
  text: plumage ? "New feathers for Pyro!" : text,
  icon: { kind: "medal" },
});
