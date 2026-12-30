/** The bubble above Pyro, and the same words for people who listen to the page. */
export class Speech {
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly bubble: HTMLElement,
    private readonly status: HTMLElement,
  ) {}

  /** Says TEXT for so many SECONDS. */
  say(text: string, seconds = 1.8) {
    this.bubble.textContent = text;
    this.bubble.classList.add("on");

    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.bubble.classList.remove("on"), seconds * 1000);
  }

  /** Answers something the visitor did, which a screen reader announces too. */
  answer(text: string, seconds?: number) {
    this.status.textContent = text;
    this.say(text, seconds);
  }

  get isTalking() {
    return this.bubble.classList.contains("on");
  }

  stop() {
    clearTimeout(this.timer);
    this.bubble.classList.remove("on");
  }

  moveTo(x: number, y: number) {
    const half = this.bubble.offsetWidth / 2 + 8;
    const left = Math.max(half, Math.min(innerWidth - half, x));

    this.bubble.style.left = `${left}px`;
    this.bubble.style.top = `${y}px`;
  }
}
