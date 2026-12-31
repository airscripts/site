import { type Book, emptyBook, parseBook } from "./records";

/** What a file has to say about itself, so no other one is taken for a save. */
const GAME = "pyro-run";
const VERSION = 1;

/** Nobody plays enough for a larger one, in bytes. */
export const LARGEST = 200_000;

/** BOOK as the text of a file. */
export const toSave = (book: Book) =>
  JSON.stringify({ game: GAME, version: VERSION, book }, null, 2);

/** The book in TEXT, or nothing when it is no save of this game. What is broken in it is left out. */
export function readSave(text: string): Book | undefined {
  try {
    const save = JSON.parse(text) as { game?: unknown; version?: unknown; book?: unknown } | null;

    // One of a later game may hold what this one would lose.
    if (save?.game !== GAME || save.version !== VERSION) return undefined;
    if (typeof save.book !== "object" || save.book === null || Array.isArray(save.book)) return;

    return parseBook(JSON.stringify(save.book));
  } catch {
    return undefined;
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
export const hasProgress = ({ runs, achievements }: Book) => runs > 0 || achievements.length > 0;
