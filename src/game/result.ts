import { type Achievement, isLast } from "./achievements";
import { download, find, say, show } from "./page";
import { paintPostcard, resultOf, toBlob } from "./postcard";
import { type Entry, nextRival } from "./rivals";
import type { Run } from "./run";
import { CHAPTERS } from "./saga";
import { paintTrophy } from "./trophies";
import type { Plumage } from "../world/raptor/skins";

interface Result {
  others: readonly Entry[];
  isDaily: boolean;
  isRecord: boolean;
  /** What this run earned. */
  won: readonly Achievement[];
}

/** What the end of a part of the story says. */
function endOf(run: Run, reached: number) {
  if (run.isHome) {
    return {
      title: "Not Extinct",
      goal: "The last egg hatched, and Pyro is not alone any more.",
      again: "Tell It Again",
    };
  }

  // Whoever stops on the last steps home has seen every chapter.
  const chapter = Math.min(reached, CHAPTERS.length - 1);

  return {
    title: "Extinct. Almost.",
    goal: `You go on from the start of ${CHAPTERS[chapter]!.title}.`,
    again: "Try Again",
  };
}

export function showResult(run: Run, { others, isDaily, isRecord, won }: Result) {
  const { reached } = run;
  const end = reached === undefined ? undefined : endOf(run, reached);
  const next = nextRival(others, run.score);

  const race = next
    ? `${show(next.score - run.score)} more and you pass ${next.name}.`
    : "Nobody is ahead of you. Rex Machina wants a word.";

  const goal = end?.goal ?? race;

  find("over-title").textContent = won.some(isLast)
    ? "Platinum!"
    : isRecord
      ? "New Best!"
      : (end?.title ?? "Extinct. Almost.");
  find("result").textContent = resultOf(run);
  find("meters").textContent = show(run.meters);
  find("feathers").textContent = show(run.feathers);
  find("best-combo").textContent = `x${run.bestMultiplier}`;
  find("goal").textContent = goal;
  find("again").textContent = end?.again ?? "Run Again";
  find("other").textContent = end ? "Chapters" : isDaily ? "Endless Run" : "Daily Run";

  const lines = won.map(({ name, plumage, trophy }) => {
    const line = document.createElement("li");
    const cup = document.createElement("canvas");

    paintTrophy(cup, trophy);
    line.append(cup, plumage ? `${name}, with new feathers` : name);

    return line;
  });

  find("won").hidden = won.length === 0;
  find("won").replaceChildren(...lines);

  const words = [
    isRecord ? "New best." : run.isHome ? "Not extinct!" : "The run is over.",
    `${show(run.score)} points, ${show(run.meters)} meters.`,
    goal,
    ...won.map(({ name }) => `Achievement: ${name}.`),
  ];

  say(words.join(" "));
}

const isClosed = (error: unknown) => error instanceof DOMException && error.name === "AbortError";

interface Look {
  plumage: Plumage;
  dark: boolean;
}

/** Shares the score, with a picture where the system can take one. */
export async function share(run: Run, look: Look) {
  const text = run.isHome
    ? "Pyro brought the last egg home, and is not extinct. Can you do it, too?"
    : run.reached !== undefined
      ? `Pyro came to chapter ${resultOf(run)} of The Last Egg with me. Can you go farther?`
      : `I ran ${show(run.meters)} meters with Pyro and scored ${show(run.score)}. Can you pass me?`;
  const url = new URL("/game/", location.href).href;
  const button = find("share");

  const answer = (words: string) => {
    button.textContent = words;
    say(words);
    setTimeout(() => (button.textContent = "Share"), 2500);
  };

  try {
    if (navigator.share) {
      const blob = await toBlob(paintPostcard(run, look));
      const files = blob ? [new File([blob], "pyro-run.png", { type: "image/png" })] : [];
      const canTake = files.length > 0 && navigator.canShare?.({ files });

      await navigator.share({ title: "Pyro Run", text, url, ...(canTake ? { files } : {}) });
    } else {
      await navigator.clipboard.writeText(`${text} ${url}`);
      answer("Copied");
    }
  } catch (error) {
    // Whoever closes the dialog of the system does not want to share, which is no failure.
    if (!isClosed(error)) answer("Could Not Share");
  }
}

export async function savePicture(run: Run, look: Look) {
  const blob = await toBlob(paintPostcard(run, look));

  if (blob) download(blob, `pyro-run-${run.score}.png`);
}
