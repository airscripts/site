import { PLUMAGE_NAMES } from "../world/raptor/skins";
import { achievements, isUnlocked, sourceOf } from "./achievements";
import { show } from "./page";
import { type Book, purseOf } from "./records";
import { board, rivals, rivalsOf } from "./rivals";
import { priceOf, SUPPLIES, type Supply, type Upgrade, UPGRADES } from "./shop";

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

export function showAwards(sheet: HTMLElement, book: Book) {
  for (const { id, name, text, secret } of achievements) {
    const line = sheet.querySelector<HTMLElement>(`[data-award="${id}"]`);

    if (!line) continue;

    const isMet = book.achievements.includes(id);
    const isHidden = secret && !isMet;

    line.classList.toggle("met", isMet);
    line.querySelector("h3")!.textContent = isHidden ? "???" : name;
    line.querySelector("p")!.textContent = isHidden ? "A secret." : text;
    line.querySelector(".done")?.remove();
    if (isMet) line.append(element("p", "Done", "done"));
  }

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
    label.append(input, plumage[0]!.toUpperCase() + plumage.slice(1));

    return label;
  });

  box.replaceChildren(...choices);

  const next = PLUMAGE_NAMES.find((plumage) => !isUnlocked(plumage, book));
  const source = next && sourceOf(next);

  hint.textContent = source ? `Next: ${source.name}. ${source.text}` : "You have them all.";
}

/** Brings what the shop shows up to date: the feathers one has, and what each thing costs now. */
export function showShop(sheet: HTMLElement, book: Book) {
  const purse = purseOf(book);

  sheet.querySelector("#purse")!.textContent = show(purse);

  const label = (
    button: HTMLButtonElement,
    name: string,
    price: number | undefined,
    done: string,
  ) => {
    const isDear = price !== undefined && price > purse;
    const words = price === undefined ? done : `${show(price)} feathers`;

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
}
