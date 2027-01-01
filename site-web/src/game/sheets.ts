import { PLUMAGE_NAMES } from "../world/raptor/skins";
import { achievements, isUnlocked, sourceOf } from "./achievements";
import { show } from "./page";
import { CREATURE_NAMES, CREATURES } from "./creatures";
import { paintIcon } from "./icons";
import { CLUE, KEEPSAKE_NAMES, KEEPSAKES } from "./keepsakes";
import { paintKeepsake, paintPortrait } from "./portraits";
import { bestOf, type Book, legendsOf, purseOf } from "./records";
import { CHAPTERS } from "./saga";
import { board, rivals, rivalsOf } from "./rivals";
import { paintTrophy, type Tier, TIERS } from "./trophies";
import { PLUMAGE_PRICES, priceOf, SUPPLIES, type Supply, type Upgrade, UPGRADES } from "./shop";
import { type ZoneName, ZONES } from "./zones";

function element<Name extends keyof HTMLElementTagNameMap>(
  name: Name,
  text = "",
  className = "",
): HTMLElementTagNameMap[Name] {
  const made = document.createElement(name);

  made.textContent = text;
  if (className) made.className = className;

  return made;
}

const titleOf = (name: string) => name[0]!.toUpperCase() + name.slice(1);

const placeOf = (zone: ZoneName) => ZONES.find(({ name }) => name === zone)!.title;

export function showBoard(list: HTMLElement, book: Book, day?: string) {
  const own = day === undefined ? book.scores : book.daily.scores;
  const others = day === undefined ? rivals : rivalsOf(day);

  const lines = board(others, own).map(({ name, score, own, place }) => {
    const line = element("li", "", own ? "own" : "");

    line.value = place;
    line.append(
      element("span", String(place), "place"),
      element("span", name),
      element("b", show(score)),
    );

    return line;
  });

  list.replaceChildren(...lines);
}

/** The best score of each of the two runs, which are never compared. */
export function showBests(list: HTMLElement, book: Book) {
  const best = (isDaily: boolean) => {
    const score = bestOf(book, isDaily);

    return score > 0 ? show(score) : "None yet";
  };

  list.replaceChildren(figure("Best Endless", best(false)), figure("Best Daily", best(true)));
}

function figure(name: string, value: string) {
  const box = element("div");

  box.append(element("dt", name), element("dd", value));

  return box;
}

/** SECONDS as one would say it: "4 min", or "3 h 20 min". */
function duration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  return hours > 0 ? `${show(hours)} h ${minutes % 60} min` : `${minutes} min`;
}

/** What BOOK remembers of a WAY to run, on its button in the main menu. */
export function showBest(words: HTMLElement, way: string, book: Book) {
  const { chapter, finished } = book.story;
  const score = bestOf(book, way === "daily");

  if (way === "story") {
    words.textContent = finished > 0 ? "Finished" : `Chapter ${chapter + 1} of ${CHAPTERS.length}`;
  } else if (score > 0) words.textContent = `Best ${show(score)}`;
  else words.textContent = way === "daily" ? "New each day" : "How far?";
}

/** How far somebody is in the story, in a few words. */
function storyOf({ chapter, finished, best }: Book["story"]) {
  if (finished === 0) return `${chapter} of ${CHAPTERS.length}`;
  if (best === 0) return "Finished";

  return `${Math.floor(best / 60)}:${String(best % 60).padStart(2, "0")}`;
}

/** Everything the runs of BOOK add up to. */
export function showStats(sheet: HTMLElement, book: Book) {
  const { runs, meters, feathers, legends, multiplier, streak, story, totals } = book;

  showBests(sheet.querySelector(".bests")!, book);

  const stats = [
    ["Runs", show(runs)],
    ["Time", duration(totals.seconds)],
    ["Farthest", `${show(meters)} m`],
    ["Total Distance", `${show(totals.meters)} m`],
    ["Feathers", show(feathers)],
    ["Legendary Feathers", show(legends)],
    ["Best Combo", `x${multiplier}`],
    ["Close Calls", show(totals.nears)],
    ["Smashed", show(totals.smashed)],
    ["Bosses Beaten", show(totals.victories)],
    ["Eggs Hatched", show(totals.hatched)],
    [story.best > 0 ? "Fastest Story" : "Story", storyOf(story)],
    ["Daily Streak", `${show(streak)} ${streak === 1 ? "day" : "days"}`],
    ["Achievements", `${book.achievements.length} of ${achievements.length}`],
  ] as const;

  sheet
    .querySelector(".stats")!
    .replaceChildren(...stats.map(([name, value]) => figure(name, value)));
}

/** So many cups are painted before the next picture, so the sheet opens at once. */
const PAINTED = 6;

/** The achievements by their metal: the one for all of them on top, and then the easiest first. */
export function showAwards(sheet: HTMLElement, book: Book) {
  const cups: (() => void)[] = [];

  const tiers = Object.keys(TIERS) as Tier[];

  const groups = [tiers.at(-1)!, ...tiers.slice(0, -1)].map((tier) => {
    const index = tiers.indexOf(tier);
    const group = element("section", "", tier);
    const list = element("ul");
    const all = achievements.filter(({ trophy }) => trophy.tier === tier);
    const met = all.filter(({ id }) => book.achievements.includes(id)).length;
    const { title, rarity } = TIERS[tier];
    const head = element("h3", `${title} `);
    const pips = element("i", "", "pips");

    pips.append(
      ...Array.from({ length: 4 }, (_, pip) => element("i", "", pip <= index ? "on" : "")),
    );
    head.append(pips, element("small", `${rarity}, ${met} of ${all.length}`));

    list.append(
      ...all.map(({ id, name, text, secret, plumage, trophy }) => {
        const isMet = book.achievements.includes(id);
        const isHidden = secret && !isMet;
        const line = element("li", "", isMet ? "met" : "");
        const cup = element("canvas");
        const words = element("p", isHidden ? "A secret." : text);

        if (plumage) words.append(` Gives the ${plumage} feathers.`);
        if (isMet) words.append(element("span", " Done.", "hide"));
        cups.push(() => paintTrophy(cup, isHidden ? { tier, sign: "unknown" } : trophy, isMet));
        line.append(cup, element("h4", isHidden ? "???" : name), words);

        return line;
      }),
    );

    group.append(head, list);

    return group;
  });

  sheet.querySelector("#award-list")!.replaceChildren(...groups);

  const paint = () => {
    for (const cup of cups.splice(0, PAINTED)) cup();
    if (cups.length > 0) requestAnimationFrame(paint);
  };

  paint();

  const met = achievements.filter(({ id }) => book.achievements.includes(id)).length;

  sheet.querySelector("#awards-count")!.textContent = `${met} of ${achievements.length} done.`;
}

/** The feathers to choose from, of which some are still to be won. */
export function showPlumages(box: HTMLElement, hint: HTMLElement, book: Book) {
  const choices = PLUMAGE_NAMES.map((plumage) => {
    const label = element("label");
    const input = element("input");
    const isOpen = isUnlocked(plumage, book);

    input.type = "radio";
    input.name = "plumage";
    input.value = plumage;
    input.checked = book.plumage === plumage;
    input.disabled = !isOpen;
    label.dataset.plumage = plumage;
    label.append(input, titleOf(plumage));

    return label;
  });

  box.replaceChildren(...choices);

  // What one can win comes before what one can buy.
  const missing = PLUMAGE_NAMES.filter((plumage) => !isUnlocked(plumage, book));
  const next = missing.find((plumage) => sourceOf(plumage)) ?? missing[0];
  const source = next && sourceOf(next);

  hint.textContent = source
    ? `Next: ${source.name}. ${source.text}`
    : next
      ? "The Nest has the others."
      : "You have them all.";
}

/** Brings what the shop shows up to date: the feathers one has, and what each thing costs now. */
export function showShop(sheet: HTMLElement, book: Book) {
  const purse = purseOf(book);

  const legends = legendsOf(book);

  sheet.querySelector("#purse")!.textContent = show(purse);
  sheet.querySelector("#legends")!.textContent = show(legends);

  const label = (
    button: HTMLButtonElement,
    name: string,
    price: number | undefined,
    done: string,
    isLegendary = false,
  ) => {
    const isDear = price !== undefined && price > (isLegendary ? legends : purse);
    const unit = isLegendary ? "legendary" : "feathers";
    const words = price === undefined ? done : `${show(price)} ${unit}`;

    button.textContent = words;
    button.setAttribute(
      "aria-label",
      price === undefined ? `${name}: ${done}` : `Buy ${name}: ${words}`,
    );

    // It stays in reach of the keyboard, so nobody loses their place by buying.
    button.setAttribute("aria-disabled", String(price === undefined || isDear));
  };

  for (const button of sheet.querySelectorAll<HTMLButtonElement>("[data-upgrade]")) {
    const name = button.dataset.upgrade as Upgrade;
    const level = book.levels[name];
    const { prices, name: title } = UPGRADES[name];
    const rungs = button.parentElement!.querySelector<HTMLElement>(".rungs")!;

    label(button, title, priceOf(name, book.levels), "Complete");
    rungs.setAttribute("aria-label", `Step ${level} of ${prices.length}`);
    [...rungs.children].forEach((step, index) => step.classList.toggle("on", index < level));
  }

  for (const button of sheet.querySelectorAll<HTMLButtonElement>("[data-supply]")) {
    const name = button.dataset.supply as Supply;

    label(
      button,
      SUPPLIES[name].name,
      book.supplies[name] ? undefined : SUPPLIES[name].price,
      "Packed",
    );
  }

  for (const button of sheet.querySelectorAll<HTMLButtonElement>("[data-coat]")) {
    const plumage = PLUMAGE_NAMES.find((name) => name === button.dataset.coat)!;
    const price = book.owned.includes(plumage) ? undefined : PLUMAGE_PRICES[plumage];

    label(button, titleOf(plumage), price, "Yours", true);
  }
}

/** The chapters to begin with. Those one has not reached keep their secret. */
export function showChapters(list: HTMLElement, { story }: Book) {
  const lines = CHAPTERS.map(({ title, boss, zone }, index) => {
    const isOpen = index <= story.chapter;
    const line = element("li");
    const button = element("button");
    const face = element("canvas");
    const words = element("span");

    paintIcon(face, { kind: "boss", boss });
    button.type = "button";
    button.dataset.chapter = String(index);
    button.disabled = !isOpen;
    words.append(
      element("b", isOpen ? title : "???"),
      element("small", isOpen ? placeOf(zone) : "Not there yet"),
    );
    button.append(face, words);
    button.classList.toggle("done", index < story.chapter);
    if (index < story.chapter) words.append(element("span", " Done.", "hide"));
    line.append(button);

    return line;
  });

  list.replaceChildren(...lines);
}

interface Page {
  picture: HTMLCanvasElement;
  found: boolean;
  name: string;
  kind: string;
  text: string;
  note: string;
}

/** One page of the Field Guide. What is not FOUND yet has the same parts, but only an outline. */
function pageOf({ picture, found, name, kind, text, note }: Page) {
  const line = element("li", "", found ? "met" : "");
  const frame = element("div", "", "portrait");

  frame.append(picture);
  if (!found) frame.append(element("b", "?"));

  line.append(
    frame,
    element("h3", name),
    element("small", kind),
    element("p", text),
    element("p", note, "times"),
  );

  return line;
}

/** Every animal, and for those one has not met only the outline and a rumor. */
export function showCreatures(list: HTMLElement, { seen }: Book) {
  const lines = CREATURE_NAMES.map((creature) => {
    const { name, kind, text, rumor } = CREATURES[creature];
    const times = creature === "pyro" ? 1 : (seen[creature] ?? 0);
    const portrait = element("canvas");

    const met =
      creature === "pyro" ? "Always there" : times === 1 ? "Met once" : `Met ${show(times)} times`;

    paintPortrait(portrait, creature);

    const known = { found: true, name, kind, text, note: met };
    const unknown = {
      found: false,
      name: "Unknown",
      kind: "A Rumor",
      text: rumor,
      note: "Not met yet",
    };

    return pageOf({ picture: portrait, ...(times > 0 ? known : unknown) });
  });

  list.replaceChildren(...lines);
}

/** What one can find once, and where to look for the rest. */
export function showKeepsakes(list: HTMLElement, { keepsakes }: Book) {
  const lines = KEEPSAKE_NAMES.map((keepsake) => {
    const { name, zone, text } = KEEPSAKES[keepsake];
    const picture = element("canvas");

    paintKeepsake(picture, keepsake);

    const kind = placeOf(zone);
    const known = { found: true, name, text, note: "Found" };
    const unknown = { found: false, name: "Unknown", text: CLUE, note: "Not found yet" };

    return pageOf({ picture, kind, ...(keepsakes.includes(keepsake) ? known : unknown) });
  });

  list.replaceChildren(...lines);
}
