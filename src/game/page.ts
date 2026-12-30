export const find = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;

/** Rewrites only what changed, because every change makes the browser lay out the text again. */
export function put(target: HTMLElement, text: string) {
  if (target.textContent !== text) target.textContent = text;
}

/** Tells screen readers TEXT, once they are done with what they say. */
export const say = (text: string) => put(find("status"), text);

/** Writes numbers as the visitor is used to. */
export const show = (value: number) => value.toLocaleString("en-US");
