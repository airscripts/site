import type { Achievement } from "./achievements";
import type { Power } from "./course";
import { type Guest, GUESTS, type Happening, HAPPENINGS } from "./happenings";
import type { Icon } from "./icons";
import { POWER_NAMES } from "./powers";
import { ZONES, type ZoneName } from "./zones";

/** Something to read for a moment while Pyro runs. */
export interface Notice {
  /** Small letters in the corner, a card for what one has won, or a large call in the middle, which
   * is only for moments in which nothing moves. */
  look: "sky" | "card" | "call";
  title: string;
  text?: string;
  icon?: Icon;
}

const sky = (title: string, icon?: Icon, text?: string): Notice => ({
  look: "sky",
  title,
  ...(text ? { text } : {}),
  ...(icon ? { icon } : {}),
});

export const START = sky("Run!");
export const WARM = sky("Your Egg Is Warm", { kind: "egg" });
export const BROKEN = sky("Phew!");

export const TAP: Notice = {
  look: "call",
  title: "Tap To Hatch!",
  text: "Before the lava is here",
};

export const hatched = (feathers: number) =>
  sky(feathers > 0 ? `Hatched! +${feathers}` : "Hatched!", { kind: "egg" });

/** Only the ride is steered in another way, so only that one needs words. */
export const ofPower = (power: Power) =>
  sky(
    POWER_NAMES[power].name,
    { kind: "power", power },
    power === "ride" ? POWER_NAMES.ride.text : undefined,
  );

export const ofSpell = (spell: Happening) =>
  sky(HAPPENINGS[spell].title, { kind: "spell", spell }, HAPPENINGS[spell].text);

export const ofGuest = (guest: Guest) =>
  sky(`${GUESTS[guest].title} +${GUESTS[guest].feathers}`, { kind: "guest", guest });

export const ofZone = (zone: ZoneName) =>
  sky(
    ZONES.find(({ name }) => name === zone)!.title,
    undefined,
    zone === "beyond" ? "Safe! For a moment" : undefined,
  );

export const ofAward = ({ name }: Achievement): Notice => ({
  look: "card",
  title: name,
  icon: { kind: "medal" },
});
