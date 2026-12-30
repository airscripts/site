export const find = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;

/** Rewrites only what changed, because every change makes the browser lay out the text again. */
export function put(target: HTMLElement, text: string) {
  if (target.textContent !== text) target.textContent = text;
}

/** Tells screen readers TEXT, once they are done with what they say. While a sheet is open they hear
 * only what is in it. */
export function say(text: string) {
  const status =
    document.querySelector<HTMLElement>("dialog[open] [role=status]") ?? find("status");

  // The same words twice are news only when something in them changes.
  status.textContent = status.textContent === text ? `${text}\u00a0` : text;
}

/** Writes numbers as the visitor is used to. */
export const show = (value: number) => value.toLocaleString("en-US");
