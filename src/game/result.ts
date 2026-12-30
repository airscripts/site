import type { Achievement } from "./achievements";
import { paintIcon } from "./icons";
import { find, say, show } from "./page";
import { paintPostcard, toBlob } from "./postcard";
import { type Entry, nextRival } from "./rivals";
import type { Run } from "./run";
import type { Plumage } from "../world/raptor/skins";

interface Result {
  others: readonly Entry[];
  isDaily: boolean;
  isRecord: boolean;
  /** What this run earned. */
  won: readonly Achievement[];
}

export function showResult(run: Run, { others, isDaily, isRecord, won }: Result) {
  const next = nextRival(others, run.score);

  const goal = next
    ? `${show(next.score - run.score)} more and you pass ${next.name}.`
    : "Nobody is ahead of you. Rex Machina wants a word.";

  find("over-title").textContent = isRecord ? "New Best!" : "Extinct. Almost.";
  find("result").textContent = show(run.score);
  find("meters").textContent = show(run.meters);
  find("feathers").textContent = show(run.feathers);
  find("best-combo").textContent = `x${run.bestMultiplier}`;
  find("goal").textContent = goal;
  find("other").textContent = isDaily ? "Endless Run" : "Daily Run";

  const lines = won.map(({ name, plumage }) => {
    const line = document.createElement("li");
    const medal = document.createElement("canvas");

    paintIcon(medal, { kind: "medal" });
    line.append(medal, plumage ? `${name}, with new feathers` : name);

    return line;
  });

  find("won").hidden = won.length === 0;
  find("won").replaceChildren(...lines);

  const words = [
    isRecord ? "New best." : "The run is over.",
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
  const text = `I ran ${show(run.meters)} meters with Pyro and scored ${show(run.score)}. Can you pass me?`;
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

  if (!blob) return;

  const link = document.createElement("a");

  link.href = URL.createObjectURL(blob);
  link.download = `pyro-run-${run.score}.png`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
