import { type Book, bookIn, emptyBook } from "./records";

/** What a file has to say about itself, so no other one is taken for a save. */
const GAME = "pyro-run";
const VERSION = 1;

/** Nobody plays enough for a larger one, in bytes. */
export const LARGEST = 200_000;

/** BOOK as the text of a file. */
export const toSave = (book: Book) =>
  JSON.stringify({ game: GAME, version: VERSION, book }, null, 2);

/** The book in TEXT, or why there is none: it is no save of this game, one of a later version, or one
 * without anything to keep.
 * What is broken in it is left out. */
export function readSave(text: string): Book | "other" | "newer" | "empty" {
  try {
    const save = JSON.parse(text) as { game?: unknown; version?: unknown; book?: unknown } | null;

    if (save?.game !== GAME || typeof save.version !== "number") return "other";

    // It may hold what this game would lose.
    if (save.version > VERSION) return "newer";

    const book = bookIn(save.book);

    return hasProgress(book) ? book : "empty";
  } catch {
    return "other";
  }
}

/** The progress of SAVED with the settings of OWN, because sound and motion belong to a device. */
export function adopt(saved: Book, { sound, music, easy, calm }: Book): Book {
  const book: Book = { ...saved, sound, music, easy };

  // Nothing chosen follows the system.
  if (calm === undefined) delete book.calm;
  else book.calm = calm;

  return book;
}

/** An empty book with the settings of OWN. */
export const forget = (own: Book) => adopt(emptyBook(), own);

/** Whether BOOK holds anything that one would miss. */
export const hasProgress = ({ runs, achievements, keepsakes }: Book) =>
  runs > 0 || achievements.length > 0 || keepsakes.length > 0;
