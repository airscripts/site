import { FIRST } from "../terminal/answers";
import { startTalk } from "./talk";

/** The terminal fills its page, and shrinks with the room that a keyboard leaves. */
export function startTerminal() {
  const terminal = document.querySelector<HTMLElement>("#terminal");
  const log = terminal?.querySelector<HTMLElement>(".log");
  const talk = terminal && startTalk(terminal);

  if (!terminal || !log || !talk) return;

  const view = window.visualViewport;

  // On a phone the keyboard takes half of the screen, and the conversation shrinks with it.
  const fit = () => {
    // Zooming in is no smaller screen.
    if (view && view.scale > 1.01) return;

    terminal.style.setProperty("--view", `${view?.height ?? innerHeight}px`);
    scrollTo(0, 0);
    log.scrollTop = log.scrollHeight;
  };

  view?.addEventListener("resize", fit);
  fit();
  talk.suggest(FIRST.next);
  talk.focus();
}
