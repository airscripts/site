/** How long each letter takes, and the wait until the card has arrived, in milliseconds. */
const LETTER = 24;
const ARRIVAL = 300;

/** Writes a line letter by letter, as the people in old role-playing games talk. All of it stays in the
 * page the whole time, so nothing moves, and a screen reader never meets half a line. */
export class Typing {
  private line: HTMLElement | undefined;
  private text = "";
  private timer: ReturnType<typeof setTimeout> | undefined;

  start(line: HTMLElement) {
    this.finish();

    this.line = line;
    this.text = line.textContent!;

    const said = new Text();
    const unsaid = document.createElement("span");

    unsaid.className = "unsaid";
    unsaid.textContent = this.text;
    line.replaceChildren(said, unsaid);

    const write = (letters: number) => {
      if (letters > this.text.length) {
        this.finish();

        return;
      }

      said.data = this.text.slice(0, letters);
      unsaid.textContent = this.text.slice(letters);
      this.timer = setTimeout(() => write(letters + 1), LETTER);
    };

    this.timer = setTimeout(() => write(1), ARRIVAL);
  }

  /** Shows the whole line at once. */
  finish() {
    clearTimeout(this.timer);

    if (this.line) this.line.textContent = this.text;

    this.line = undefined;
  }
}
