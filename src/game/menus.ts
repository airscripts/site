import { PLUMAGE_NAMES } from "../world/raptor/skins";
import type { Power } from "./course";
import { paintIcon } from "./icons";
import { find, say, show } from "./page";
import { dayOf } from "./random";
import { type Book, buySupply, buyUpgrade, emptyBook, purseOf, turnTo } from "./records";
import { showAwards, showBoard, showPlumages, showShop } from "./sheets";
import type { Supply, Upgrade } from "./shop";

interface Options {
  read: () => Book;
  keep: (book: Book) => void;
  isCalm: () => boolean;
  /** Whether the run at hand is the one of the day. */
  isDaily: () => boolean;
  /** Called when something was bought. */
  onBuy: () => void;
}

const SURE = "Yes, Delete Them";
const ASK = "Delete Records";
const HINT = "Records are kept only in this browser.";

/** The start screen's record, and the sheets with the leaderboard, achievements, and settings. */
export class Menus {
  constructor(private readonly options: Options) {
    this.startSheets();
    this.startAwards();
    this.startShop();
    this.startSettings();
    this.startGuide();
    this.refresh();
  }

  /** Each power is shown with the token that lies on the way. */
  private startGuide() {
    for (const canvas of document.querySelectorAll<HTMLCanvasElement>("[data-power]")) {
      const power = canvas.dataset.power as Power | "warm";

      paintIcon(canvas, power === "warm" ? { kind: "egg" } : { kind: "power", power });
    }
  }

  /** Shows what the book says now. */
  refresh() {
    const { read, isCalm } = this.options;
    const book = read();
    const best = book.scores[0];
    const { streak } = turnTo(book, dayOf(new Date()));

    find("wealth").textContent = show(purseOf(book));
    find("best").hidden = best === undefined;

    if (best !== undefined) {
      find("best").textContent =
        `Your best: ${show(best)}, ${show(book.meters)} meters.` +
        (streak > 1 ? ` ${streak} days in a row.` : "");
    }

    find<HTMLInputElement>("sound").checked = book.sound;
    find<HTMLInputElement>("music").checked = book.music;

    for (const button of document.querySelectorAll("[data-sound]")) {
      button.setAttribute("aria-pressed", String(book.sound));
      button.textContent = book.sound ? "Sound: On" : "Sound: Off";
    }

    find<HTMLInputElement>("easy").checked = book.easy;
    find<HTMLInputElement>("calm").checked = isCalm();
    find("game").toggleAttribute("data-calm", isCalm());
  }

  private startSheets() {
    for (const button of document.querySelectorAll<HTMLElement>("[data-open]")) {
      button.addEventListener("click", () => this.open(button.dataset.open!));
    }

    for (const sheet of document.querySelectorAll<HTMLDialogElement>("dialog.sheet")) {
      sheet.addEventListener("click", ({ target, clientX, clientY }) => {
        const { left, right, top, bottom } = sheet.getBoundingClientRect();
        const isInside = clientX >= left && clientX <= right && clientY >= top && clientY <= bottom;

        // The ground behind a dialog belongs to it, but its own padding is no way out.
        if (target === sheet && !isInside) sheet.close();
      });
    }

    for (const input of document.querySelectorAll('[name="board"]')) {
      input.addEventListener("change", () => this.fillBoard());
    }
  }

  private open(name: string) {
    if (name === "leaderboard") {
      this.board(this.options.isDaily() ? "daily" : "all").checked = true;
      this.fillBoard();
    }

    if (name === "awards") this.fillAwards();
    if (name === "nest") showShop(find("nest"), this.options.read());

    find<HTMLDialogElement>(name).showModal();
  }

  private board(value: string) {
    return document.querySelector<HTMLInputElement>(`[name="board"][value="${value}"]`)!;
  }

  private fillBoard() {
    const today = dayOf(new Date());
    const book = turnTo(this.options.read(), today);

    showBoard(find("board"), book, this.board("daily").checked ? today : undefined);
  }

  private fillAwards() {
    const book = this.options.read();

    showAwards(find("awards"), book);
    showPlumages(find("plumages"), find("plumage-hint"), book);
  }

  private startAwards() {
    const { read, keep } = this.options;

    find("plumages").addEventListener("change", ({ target }) => {
      const plumage = PLUMAGE_NAMES.find((name) => name === (target as HTMLInputElement).value);

      if (plumage) keep({ ...read(), plumage });
    });
  }

  private startShop() {
    const { read, keep, onBuy } = this.options;
    const nest = find("nest");

    nest.addEventListener("click", ({ target }) => {
      const button = (target as Element).closest<HTMLElement>("[data-upgrade], [data-supply]");

      if (!button) return;

      const { upgrade, supply } = button.dataset;
      const before = read();

      const after = upgrade
        ? buyUpgrade(before, upgrade as Upgrade)
        : buySupply(before, supply as Supply);

      if (after === before) {
        say(
          button.textContent.endsWith("feathers") ? "Not enough feathers yet." : button.textContent,
        );

        return;
      }

      keep(after);
      showShop(nest, after);
      onBuy();
      say(`Bought. ${show(purseOf(after))} feathers left.`);
    });
  }

  private startSettings() {
    const { read, keep } = this.options;

    for (const name of ["sound", "music", "easy", "calm"] as const) {
      find(name).addEventListener("change", ({ target }) => {
        keep({ ...read(), [name]: (target as HTMLInputElement).checked });
        this.refresh();
      });
    }

    for (const button of document.querySelectorAll("[data-sound]")) {
      button.addEventListener("click", () => {
        keep({ ...read(), sound: !read().sound });
        this.refresh();
      });
    }

    const button = find("forget");
    const hint = find("forget-hint");

    button.addEventListener("click", () => {
      if (button.textContent !== SURE) {
        button.textContent = SURE;
        hint.textContent = "This cannot be undone.";

        return;
      }

      const { sound, music, easy, calm } = read();

      keep({ ...emptyBook(), sound, music, easy, ...(calm === undefined ? {} : { calm }) });
      this.refresh();
      button.textContent = ASK;
      hint.textContent = "Your records are gone.";
    });

    find("settings").addEventListener("close", () => {
      button.textContent = ASK;
      hint.textContent = HINT;
    });
  }
}
