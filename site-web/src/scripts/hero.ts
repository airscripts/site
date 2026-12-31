import { Eruption } from "../hero/eruption";
import { Pyro } from "../hero/pyro";
import { Speech } from "../hero/speech";
import { clamp } from "../world/math";
import { Landscape } from "../world/landscape";
import { breathe, type Frame, isCalm, startClock } from "./clock";
import { openDoors } from "./doors";
import { currentTheme, onThemeChange, setSunset, type Theme, toggleTheme } from "./theme";

const HELLOS = [
  "Hey there! I'm Pyro.",
  "Meep.",
  "LGTM.",
  "Rawr, politely.",
  "I have feathers. Deal with it.",
  "Works on my continent.",
];

/** How long the sky takes from day to night, in seconds. */
const SUNSET = 3.2;

/** How long Pyro keeps looking at a pointer that rests, in seconds. */
const ATTENTION = 4;

const hasRoom = matchMedia("(min-width: 62.5em)");

/** Screen pixels for each pixel of the picture. */
export const cellSize = () => (innerWidth < 700 ? 2 : innerWidth < 1900 ? 3 : 4);

const nightOf = (theme: Theme) => (theme === "night" ? 1 : 0);

export function startHero() {
  const hero = document.querySelector<HTMLElement>(".hero");
  const find = <T extends HTMLElement>(name: string) => hero?.querySelector<T>(`.${name}`);

  const canvas = find<HTMLCanvasElement>("landscape");
  const bubble = find("bubble");
  const status = find("status");
  const words = find("hello");
  const lightButton = find<HTMLButtonElement>("light");
  const volcanoButton = find<HTMLButtonElement>("volcano");
  const pyroButton = find<HTMLButtonElement>("pyro");

  if (!hero || !canvas || !bubble || !status || !words) return;
  if (!lightButton || !volcanoButton || !pyroButton) return;

  const landscape = new Landscape(canvas, {
    lights: { wide: 0.27, narrow: 0.56 },
    volcano: { wide: 0.55, narrow: 0.32 },
  });

  const { view, particles } = landscape;
  const speech = new Speech(bubble, status);
  const pyro = new Pyro(landscape);
  const eruption = new Eruption(landscape, pyro, speech);
  const pointer = { x: 0, at: -Infinity };

  let now = 0;
  let hellos = 0;

  /** The page changes its colors when the sun touches the hills. */
  let halfway: (() => void) | undefined;
  let goal = nightOf(currentTheme());

  view.night = goal;

  const isVisible = () => scrollY < hero.clientHeight * 0.6;

  const turnSky = (step: number) => {
    if (view.night === goal) return;

    view.night = clamp(view.night + (Math.sign(goal - view.night) * step) / SUNSET);

    if (Math.abs(goal - view.night) < 0.5) {
      halfway?.();
      halfway = undefined;
    }
  };

  const shootStar = (step: number) => {
    const isQuiet = view.night === 1 && !particles.hasStar && !eruption.isRunning;

    if (!isQuiet || Math.random() >= step / 10) return;

    particles.shootStar(view);
    pyro.duck();
    speech.say("Not again.", 2.2);
  };

  const place = (button: HTMLElement, x: number, y: number, width: number, height: number) => {
    const { cell } = view;

    button.style.left = `${x * cell}px`;
    button.style.top = `${y * cell}px`;
    button.style.width = `${width * cell}px`;
    button.style.height = `${height * cell}px`;
  };

  /** The things to click are drawn, so invisible buttons follow them. */
  const placeButtons = () => {
    const { cell, unit, ground } = view;
    const { crater, lights } = landscape;
    const { x, scale } = pyro;
    const light = goal === 1 ? lights.moon : lights.sun;
    const size = Math.max(60 / cell, lights.radius * 2.4);
    const top = crater.y - 14 * unit;
    const high = Math.max(44 / cell, ground - 47 * scale - top);

    place(lightButton, light.x - size / 2, light.y - size / 2, size, size);
    place(volcanoButton, crater.x - 30 * unit, top, 60 * unit, high);
    place(pyroButton, x - 26 * scale, ground - 66 * scale, 78 * scale, 66 * scale);
    speech.moveTo((x + 30 * scale) * cell, (ground - 73 * scale - pyro.lift) * cell);
  };

  const draw = ({ time, step, still }: Frame) => {
    now = time;
    turnSky(step);

    // Who asks for less motion during a sunset gets its end at once.
    if (still && isCalm() && view.night !== goal) {
      const change = halfway;

      view.night = goal;
      halfway = undefined;
      change?.();
    }

    if (scrollY >= innerHeight && !still) return;

    landscape.fit(cellSize());
    view.follow(step);

    if (!still) {
      eruption.update(step);
      shootStar(step);
      pyro.update(step);
      // Beside the moon there is room to drift, and above it there is none.
      words.style.translate = hasRoom.matches ? `0 ${scrollY * 0.22}px` : "";
    }

    const watched = time - pointer.at < ATTENTION ? pointer.x : undefined;

    landscape.drawBehind(time, !still);
    pyro.draw(time, still, eruption, watched);
    eruption.draw(time, still);
    landscape.drawInFront(pyro.x - 10 * pyro.scale, 60 * pyro.scale, time);
    placeButtons();
  };

  let drawStill = () => {};

  // Each picture is a task of its own, or a slow phone would stand still while the page opens.
  const open = async () => {
    landscape.fit(cellSize());

    while (landscape.warm()) await breathe();

    drawStill = startClock(draw);

    // Only now do they have a place and a size.
    for (const button of [lightButton, volcanoButton, pyroButton]) button.hidden = false;
  };

  void open();

  // The slow sunset is for whoever can see it. Anywhere else a switch has to be a switch.
  setSunset((theme, change) => {
    if (isCalm() || !isVisible()) return false;

    if (view.night === 0 || view.night === 1) landscape.toNight = theme === "night";

    goal = nightOf(theme);
    halfway = change;

    return true;
  });

  onThemeChange((theme) => {
    if (goal === nightOf(theme) && view.night !== goal && !isCalm() && isVisible()) return;

    goal = nightOf(theme);
    view.night = goal;
    landscape.toNight = theme === "night";
    halfway = undefined;
    drawStill();
  });

  hero.addEventListener("pointermove", ({ clientX }) => {
    pointer.x = clientX / innerWidth;
    pointer.at = now;
  });

  lightButton.addEventListener("click", toggleTheme);

  pyroButton.addEventListener("click", () => {
    speech.answer(HELLOS[hellos % HELLOS.length]!);
    hellos += 1;

    if (isCalm()) return;

    pyro.jump();
    particles.burst(pyro.x, view.ground - 20 * view.unit);
  });

  volcanoButton.addEventListener("click", () => {
    if (isCalm()) speech.answer("I stole fire once.", 3);
    else eruption.start();
  });

  // After the handler above, so its words win over the usual ones.
  openDoors(pyroButton, (text) => speech.answer(text));

  // The terminal sends people here who asked for the volcano.
  if (location.hash === "#volcano") {
    history.replaceState(null, "", location.pathname);
    setTimeout(() => volcanoButton.click(), 1200);
  }
}
