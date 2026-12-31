import { type Achievement, isLast } from "./achievements";
import { type Boss, SPOILS } from "./bosses";
import type { Power } from "./course";
import type { Stage } from "./growth";
import { CHAPTERS } from "./saga";
import type { Worth } from "./worth";
import { type Guest, GUESTS, type Happening, HAPPENINGS } from "./happenings";
import type { Icon } from "./icons";
import { KEEPSAKES, type KeepsakeName } from "./keepsakes";
import { POWER_NAMES } from "./powers";
import { TIERS, type Trophy } from "./trophies";
import { ZONES, type ZoneName } from "./zones";

/** Something to read for a moment while Pyro runs. */
export interface Notice {
  /** Small letters in the corner, a card for what one has won, or a large call in the middle, which
   * is only for moments in which nothing moves. */
  look: "sky" | "card" | "call";
  title: string;
  text?: string;
  icon?: Icon;
  trophy?: Trophy;
  /** How long it stays, unless it is as long as usual. */
  seconds?: number;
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
  title: "Tap Or Hold!",
  text: "Hatch before the lava is here",
};

export const hatched = (feathers: number) =>
  sky(feathers > 0 ? `Hatched! +${feathers}` : "Hatched!", { kind: "egg" });

export const ofStage = ({ name, age }: Stage) => sky(name, { kind: "pyro", age });

/** What comes after a Legendary Feather brought Pyro back. */
export const BACK = sky("Back Again!", { kind: "legend" });

export const LEGEND = sky("Legendary Feather!", { kind: "legend" });

export const ofKeepsake = (keepsake: KeepsakeName) =>
  sky(KEEPSAKES[keepsake].name, { kind: "keepsake", keepsake }, "Its story is in the Field Guide");

export const HOME = sky("Home!", { kind: "egg" });

export const ofWorth = ({ name, worth, material }: Worth) =>
  sky(`${name} Feathers`, { kind: "feather", material }, `Each is worth ${worth}`);

export const ofChapter = (chapter: number): Notice => {
  // Its title stands beside the way to the boss.
  return { ...sky(`Chapter ${chapter + 1}`, undefined, CHAPTERS[chapter]!.text), seconds: 4.5 };
};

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

/** Its name stands beside its health already, so this only tells what to do. */
export const ofBoss = (boss: Boss) => sky("Catch The Embers!", { kind: "boss", boss });

export const enraged = (boss: Boss, round: number) =>
  sky(round === 1 ? "Now It Is Angry!" : "Last Round!", { kind: "boss", boss });

export const beaten = (boss: Boss) => sky(`Beaten! +${SPOILS.feathers}`, { kind: "boss", boss });

export const escaped = (boss: Boss) => sky("It Got Away", { kind: "boss", boss });

/** The land where the story ends. */
export const VALLEY = sky("The Valley", undefined, "Bring the egg home");

export const ofZone = (zone: ZoneName) =>
  sky(
    ZONES.find(({ name }) => name === zone)!.title,
    undefined,
    zone === "beyond" ? "Safe! For a moment" : undefined,
  );

export function ofAward(award: Achievement): Notice {
  const { name, trophy } = award;
  const title = TIERS[trophy.tier].title;

  return {
    look: "card",
    ...(isLast(award) ? { seconds: 6 } : {}),
    title: name,
    text: title,
    trophy,
  };
}

/** How long one message stays, in seconds. */
const STAYS = 2.6;

/** What is told while Pyro runs: one message after the other. */
export class Notices {
  private shown: Notice | undefined;
  private waiting: Notice[] = [];
  private left = 0;
  private urgent: Notice | undefined;

  clear() {
    this.shown = undefined;
    this.waiting = [];
    this.left = 0;
    this.urgent = undefined;
  }

  /** Tells NOTICE after what came before it. */
  tell(notice: Notice) {
    this.waiting.push(notice);
  }

  /** Tells NOTICE at once, and then again what it interrupted. */
  warn(notice: Notice) {
    this.interrupt();
    this.waiting.unshift(notice);
  }

  /** Tells NOTICE until it is called again, without one. */
  insist(notice?: Notice) {
    this.interrupt();
    this.urgent = notice;
  }

  interrupt() {
    if (this.shown && this.left > 0) this.waiting.unshift(this.shown);

    this.shown = undefined;
    this.left = 0;
  }

  /** Lets SECONDS pass and gives what is to be read now. */
  pass(seconds: number): Notice | undefined {
    if (this.urgent) return this.urgent;

    this.left -= seconds;

    if (this.left <= 0) {
      this.shown = this.waiting.shift();
      this.left = this.shown ? (this.shown.seconds ?? STAYS) : 0;
    }

    return this.shown;
  }
}
