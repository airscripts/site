let family: string | undefined;

/** The pixel letters of the page for a canvas. Their name is made anew by each build. */
export function pixelFont(size: number): string {
  family ??= getComputedStyle(document.documentElement).getPropertyValue("--font-pixel");

  return `${size}px ${family || "monospace"}`;
}
