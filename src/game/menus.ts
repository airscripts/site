import { PLUMAGE_NAMES } from "../world/raptor/skins";
import { find, show } from "./page";
import { dayOf } from "./random";
import { type Book, emptyBook, turnTo } from "./records";
import { showAwards, showBoard, showPlumages } from "./sheets";

interface Options {
  read: () => Book;
  keep: (book: Book) => void;
  isCalm: () => boolean;
  /** Whether the run at hand is the one of the day. */
  isDaily: () => boolean;
}

const SURE = "Yes, Delete Them";
const ASK = "Delete My Records";
const HINT = "Records are kept only in this browser.";

/** The start screen's record, and the sheets with the leaderboard, achievements, and settings. */
export class Menus {
  constructor(private readonly options: Options) {
    this.startSheets();
    this.startAwards();
    this.startSettings();
    this.refresh();
  }

  /** Shows what the book says now. */
  refresh() {
    const { read, isCalm } = this.options;
    const book = read();
    const best = book.scores[0];
    const { streak } = turnTo(book, dayOf(new Date()));

    find("best").hidden = best === undefined;

    if (best !== undefined) {
      find("best").textContent =
        `Your best: ${show(best)}, ${show(book.meters)} meters.` +
        (streak > 1 ? ` ${streak} days in a row.` : "");
    }

    find<HTMLInputElement>("sound").checked = book.sound;
    find<HTMLInputElement>("easy").checked = book.easy;
    find<HTMLInputElement>("calm").checked = isCalm();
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

  private startSettings() {
    const { read, keep } = this.options;

    for (const name of ["sound", "easy", "calm"] as const) {
      find(name).addEventListener("change", ({ target }) => {
        keep({ ...read(), [name]: (target as HTMLInputElement).checked });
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

      const { sound, easy, calm } = read();

      keep({ ...emptyBook(), sound, easy, ...(calm === undefined ? {} : { calm }) });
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
