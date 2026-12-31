import { PLUMAGE_NAMES } from "../world/raptor/skins";
import type { Power } from "./course";
import { paintIcon } from "./icons";
import { download, find, say, show } from "./page";
import { dayOf } from "./random";
import { bestOf, type Book, buySupply, buyUpgrade, purseOf, turnTo } from "./records";
import { adopt, forget, hasProgress, LARGEST, readSave, toSave } from "./saves";
import { showAwards, showBests, showBoard, showPlumages, showShop, showStats } from "./sheets";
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

/** What the buttons in the settings say, and what they say when they ask again. */
const DELETE = { ask: "Delete Records", sure: "Yes, Delete Them" };
const IMPORT = { ask: "Import Save", sure: "Yes, Replace Mine" };
/** Why a file is not taken. */
const REFUSED = {
  other: "This is no save of Pyro Run. Nothing has changed.",
  newer: "This save is newer than this page. Reload the page and try again.",
  empty: "There is nothing in this save. Nothing has changed.",
};

const HINT = "Records are kept only in this browser.";

/** The start screen's record, and the sheets with the leaderboard, achievements, and settings. */
export class Menus {
  constructor(private readonly options: Options) {
    this.startSheets();
    this.startAwards();
    this.startShop();
    this.startSettings();
    this.startRecords();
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

    find("wealth").textContent = show(purseOf(book));
    find("best").hidden = book.runs === 0;
    showBests(find("best"), book);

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

    if (name === "stats") showStats(find("stats"), turnTo(this.options.read(), dayOf(new Date())));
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
  }

  /** Records can go to another browser as a file, come from one, or be deleted. */
  private startRecords() {
    const { read, keep } = this.options;
    const remove = find("forget");
    const load = find("import");
    const file = find<HTMLInputElement>("save-file");
    const hint = find("records-hint");

    let waiting: Book | undefined;

    const calmDown = (words: string) => {
      waiting = undefined;
      remove.textContent = DELETE.ask;
      load.textContent = IMPORT.ask;
      hint.textContent = words;
    };

    const take = (saved: Book) => {
      keep(adopt(saved, read()));
      this.refresh();
      calmDown("Your save is here. Welcome back!");
    };

    find("export").addEventListener("click", () => {
      const blob = new Blob([toSave(read())], { type: "application/json" });

      download(blob, `pyro-run-${dayOf(new Date())}.json`);
      calmDown("Saved as a file. Import it in any browser.");
    });

    load.addEventListener("click", () => {
      if (waiting) take(waiting);
      else file.click();
    });

    file.addEventListener("change", async () => {
      const chosen = file.files?.[0];

      if (!chosen) return;

      const text = chosen.size > LARGEST ? "" : await chosen.text().catch(() => "");
      const saved = readSave(text);

      // The same file can be chosen again.
      file.value = "";

      if (typeof saved === "string") return calmDown(REFUSED[saved]);

      if (!hasProgress(read())) return take(saved);

      const { runs } = saved;
      const best = Math.max(bestOf(saved, false), bestOf(saved, true));

      calmDown(
        `It holds ${show(runs)} ${runs === 1 ? "run" : "runs"}, best ${show(best)}. ` +
          "It replaces your records here.",
      );
      waiting = saved;
      load.textContent = IMPORT.sure;
    });

    remove.addEventListener("click", () => {
      if (remove.textContent !== DELETE.sure) {
        calmDown("This cannot be undone.");
        remove.textContent = DELETE.sure;

        return;
      }

      keep(forget(read()));
      this.refresh();
      calmDown("Your records are gone.");
    });

    find("settings").addEventListener("close", () => calmDown(HINT));
  }
}
