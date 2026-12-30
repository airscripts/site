import { type Achievement, earned } from "../game/achievements";
import { Controls } from "../game/input";
import { paintPostcard, toBlob } from "../game/postcard";
import { POWER_NAMES } from "../game/powers";
import { dayOf, seedOf } from "../game/random";
import {
  type Book,
  emptyBook,
  loadBook,
  parseBook,
  saveBook,
  turnTo,
  write,
} from "../game/records";
import { type Entry, nextRival, rivals, rivalsOf } from "../game/rivals";
import { type Event, POWER_SECONDS, Run, TICK } from "../game/run";
import { Scene } from "../game/scene";
import { show, showAwards, showBoard, showPlumages } from "../game/sheets";
import { Sounds, tuneOf } from "../game/sounds";
import { currentTheme } from "./theme";
import { type Plumage, PLUMAGE_NAMES } from "../world/raptor/skins";

type State = "ready" | "running" | "paused" | "over";

/** Pictures closer together than this, in milliseconds, are more than an eye can tell apart. */
const INTERVAL = 12;

/** After a hitch the run goes on by no more than this, in seconds. */
const LONGEST = 0.05;

const EASY = 0.8;

/** How long one sees what happened before the result covers it, in seconds. */
const FAREWELL = 0.75;

/** The way back into a paused run, in seconds. */
const COUNTDOWN = 1.5;

const TOAST_SECONDS = 2.6;

/** How many units one wants to see at least, to choose the size of a pixel. */
const VIEW = { width: 430, height: 176 };

const prefersCalm = matchMedia("(prefers-reduced-motion: reduce)");

export function startGame() {
  const find = <T extends HTMLElement = HTMLElement>(id: string) =>
    document.getElementById(id) as T;

  const game = find("game");
  const stage = find("stage");
  const canvas = stage.querySelector("canvas")!;
  const hud = find("hud");
  const pads = find("pads");
  const toast = find("toast");
  const status = find("status");
  const scoreText = find("score");
  const rivalText = find("rival");
  const powerList = find("powers");
  const combo = find("combo");
  const again = find("again");

  const scene = new Scene(canvas);
  const sounds = new Sounds();

  let book = loadBook();
  let day: string | undefined;
  let run = new Run(1);
  let others: readonly Entry[] = rivals;
  let ahead: Entry | undefined;
  let state: State = "ready";
  let fresh: Achievement[] = [];

  /** The run begins in the light of the page and keeps its own from there on. */
  let dark = currentTheme() === "night";

  let time = 0;
  let before = performance.now();
  let owed = 0;
  let sinceEnd = 0;
  let countdown = 0;
  let sinceCheck = 0;
  let toasts: string[] = [];
  let toastLeft = 0;

  const isCalm = () => book.calm ?? prefersCalm.matches;
  const say = (text: string) => (status.textContent = text);

  const controls = new Controls({
    stage,
    jump: find("jump"),
    duck: find("duck"),
    isPlaying: () => state === "running",
  });

  const keep = (next: Book) => {
    book = next;
    saveBook(book);
  };

  const enter = (next: State) => {
    state = next;
    game.dataset.state = next;

    for (const name of ["ready", "paused", "over"] as const) find(name).hidden = name !== next;

    hud.hidden = next !== "running";
    pads.hidden = next !== "running";
    controls.release();
  };

  const announce = (text: string) => {
    toasts.push(text);
  };

  const showToast = (step: number) => {
    toastLeft -= step;

    if (toastLeft > 0) return;

    const next = toasts.shift();

    toast.hidden = next === undefined;
    toast.textContent = next ?? "";
    toastLeft = next === undefined ? 0 : TOAST_SECONDS;
  };

  const begin = (daily: boolean) => {
    day = daily ? dayOf(new Date()) : undefined;
    run = new Run(day === undefined ? Math.floor(Math.random() * 2 ** 32) : seedOf(day));
    others = day === undefined ? rivals : rivalsOf(day);
    ahead = nextRival(others, 0);
    fresh = [];
    toasts = [];
    toastLeft = 0;
    dark = currentTheme() === "night";
    owed = 0;
    countdown = 0;
    sinceEnd = 0;

    enter("running");
    stage.focus({ preventScroll: true });
    say("Go!");
  };

  const pause = () => {
    if (state !== "running" || run.over) return;

    enter("paused");
    say("Paused.");
    find("resume").focus({ preventScroll: true });
  };

  const resume = () => {
    countdown = COUNTDOWN;
    enter("running");
    stage.focus({ preventScroll: true });
  };

  const showGoal = (isRecord: boolean) => {
    const next = nextRival(others, run.score);

    find("goal").textContent = next
      ? `${show(next.score - run.score + 1)} more and you pass ${next.name}.`
      : "Nobody is ahead of you. Rex Machina wants a word.";

    find("over-title").textContent = isRecord ? "New Best!" : "Extinct. Almost.";
  };

  const finish = () => {
    const known = book.achievements;
    const scores = day === undefined ? book.scores : turnTo(book, day).daily.scores;
    const best = scores[0] ?? 0;
    const isRecord = run.score > best && best > 0;

    keep(write(book, run, day));
    fresh.push(
      ...earned(run, { ...book, achievements: known }).filter((one) => !fresh.includes(one)),
    );

    find("result").textContent = show(run.score);
    find("meters").textContent = show(run.meters);
    find("feathers").textContent = show(run.feathers);
    find("best-combo").textContent = `x${run.bestMultiplier}`;
    find("other").textContent = day === undefined ? "Daily Run" : "Endless Run";

    const won = find("won");

    won.hidden = fresh.length === 0;
    won.replaceChildren(
      ...fresh.map(({ name, plumage }) => {
        const line = document.createElement("li");

        line.textContent = plumage ? `${name}, with new feathers` : name;

        return line;
      }),
    );

    showGoal(isRecord);
    enter("over");
    toast.hidden = true;

    const words = [
      isRecord ? "New best." : "The run is over.",
      `${show(run.score)} points, ${show(run.meters)} meters.`,
      find("goal").textContent,
      ...fresh.map(({ name }) => `Achievement: ${name}.`),
    ];

    say(words.join(" "));
    again.focus({ preventScroll: true });
  };

  /** Rewrites only what changed, because every change makes the browser lay out the text again. */
  const put = (target: HTMLElement, text: string) => {
    if (target.textContent !== text) target.textContent = text;
  };

  const showHud = () => {
    put(scoreText, show(run.score));

    if (ahead && run.score >= ahead.score) {
      announce(`You passed ${ahead.name}`);
      ahead = nextRival(others, run.score);
    }

    put(rivalText, ahead ? `Next: ${ahead.name} ${show(ahead.score)}` : "Nobody is ahead");

    combo.hidden = run.multiplier === 1;
    put(find("multiplier"), `x${run.multiplier}`);
    find("combo-time").style.scale = `${run.comboTime.toFixed(2)} 1`;

    const names = [...run.powers.keys()].join(" ");

    if (powerList.dataset.names !== names) {
      powerList.dataset.names = names;

      powerList.replaceChildren(
        ...[...run.powers.keys()].map((power) => {
          const line = document.createElement("li");

          line.append(POWER_NAMES[power].name, document.createElement("i"));

          return line;
        }),
      );
    }

    [...run.powers].forEach(([power, left], index) => {
      const bar = powerList.children[index]?.querySelector("i");
      const part = power === "egg" ? 1 : left / POWER_SECONDS[power];

      if (bar) bar.style.scale = `${part.toFixed(2)} 1`;
    });
  };

  const hear = (event: Event) => {
    const tune = tuneOf(event);

    scene.show(event, run, isCalm());
    if (tune) sounds.play(tune);
    if (event.kind === "power") announce(POWER_NAMES[event.power].name);
    if (event.kind === "eruption") announce("Meteors! Watch the shadows");
    if (event.kind === "saved") announce("The shell broke, you did not");
  };

  /** Achievements are told the moment they happen, once in a while instead of in every step. */
  const checkAwards = (step: number) => {
    sinceCheck += step;

    if (sinceCheck < 0.5) return;

    sinceCheck = 0;

    for (const award of earned(run, book)) {
      if (fresh.includes(award)) continue;

      fresh.push(award);
      announce(`Achievement: ${award.name}`);
      sounds.play("award");
    }
  };

  const advance = (step: number) => {
    if (countdown > 0) {
      countdown -= step;
      put(toast, countdown > 0 ? String(Math.ceil(countdown * 2)) : "");
      toast.hidden = countdown <= 0;

      return;
    }

    if (run.over) {
      sinceEnd += step;
      if (sinceEnd > FAREWELL) finish();

      return;
    }

    owed += step * (book.easy ? EASY : 1);

    while (owed >= TICK) {
      owed -= TICK;
      run.step(controls.now).forEach(hear);
    }

    checkAwards(step);
    showHud();
    showToast(step);
  };

  const fit = () => {
    const { clientWidth, clientHeight } = stage;
    const cell = Math.min(clientWidth / VIEW.width, clientHeight / VIEW.height);

    scene.fit(Math.max(1, Math.floor(cell)));
  };

  const draw = (step: number) => {
    fit();

    scene.draw(run, step, {
      time,
      plumage: book.plumage,
      dark,
      calm: isCalm(),
      waiting: state === "ready",
    });
  };

  const loop = (now: number) => {
    requestAnimationFrame(loop);

    if (now - before < INTERVAL || document.hidden) return;

    const step = Math.min(LONGEST, (now - before) / 1000);

    before = now;

    if (state === "running") advance(step);
    if (state === "ready") dark = currentTheme() === "night";

    // A picture that waits stays as it is, unless its size changes.
    const rests = state === "paused" || state === "over" || (state === "ready" && isCalm());

    if (!rests) time += step;

    draw(rests ? 0 : step);
  };

  const share = async () => {
    const text = `I ran ${show(run.meters)} meters with Pyro and scored ${show(run.score)}. Can you pass me?`;
    const url = new URL("/game/", location.href).href;

    try {
      if (navigator.share) await navigator.share({ title: "Pyro Run", text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        find("share").textContent = "Copied";
        say("Copied.");
        setTimeout(() => (find("share").textContent = "Share"), 2000);
      }
    } catch {
      // Whoever closes the dialog does not want to share, which is no failure.
    }
  };

  const savePicture = async () => {
    const line = `${show(run.meters)} meters, ${show(run.feathers)} feathers`;
    const blob = await toBlob(paintPostcard(canvas, run.score, line));

    if (!blob) return;

    const link = document.createElement("a");

    link.href = URL.createObjectURL(blob);
    link.download = `pyro-run-${run.score}.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

  const showBest = () => {
    const best = find("best");
    const score = book.scores[0];

    best.hidden = score === undefined;

    if (score !== undefined) {
      const { streak } = turnTo(book, dayOf(new Date()));

      best.textContent =
        `Your best: ${show(score)}, ${show(book.meters)} meters.` +
        (streak > 1 ? ` ${streak} days in a row.` : "");
    }
  };

  const showSettings = () => {
    find<HTMLInputElement>("sound").checked = book.sound;
    find<HTMLInputElement>("easy").checked = book.easy;
    find<HTMLInputElement>("calm").checked = isCalm();
    sounds.on = book.sound;
  };

  const fillBoard = () => {
    const isDaily = document.querySelector<HTMLInputElement>('[name="board"][value="daily"]')!;
    const today = dayOf(new Date());

    showBoard(find("board"), turnTo(book, today), isDaily.checked ? today : undefined);
  };

  const fillAwards = () => {
    showAwards(find("awards"), book);
    showPlumages(find("plumages"), find("plumage-hint"), book);
  };

  const openSheet = (name: string) => {
    if (name === "leaderboard") {
      const wanted = day === undefined ? "all" : "daily";

      document.querySelector<HTMLInputElement>(`[name="board"][value="${wanted}"]`)!.checked = true;
      fillBoard();
    }

    if (name === "awards") fillAwards();

    find<HTMLDialogElement>(name).showModal();
  };

  for (const button of game.querySelectorAll<HTMLElement>("[data-open]")) {
    button.addEventListener("click", () => openSheet(button.dataset.open!));
  }

  for (const sheet of game.querySelectorAll("dialog")) {
    // A click beside the sheet lands on the dialog itself.
    sheet.addEventListener("click", ({ target }) => {
      if (target === sheet) sheet.close();
    });
  }

  for (const button of game.querySelectorAll<HTMLElement>("[data-start]")) {
    button.addEventListener("click", () => begin(button.dataset.start === "daily"));
  }

  for (const input of document.querySelectorAll('[name="board"]')) {
    input.addEventListener("change", fillBoard);
  }

  find("plumages").addEventListener("change", ({ target }) => {
    const wanted = PLUMAGE_NAMES.find((name) => name === (target as HTMLInputElement).value);

    if (wanted) keep({ ...book, plumage: wanted satisfies Plumage });
  });

  for (const name of ["sound", "easy", "calm"] as const) {
    find<HTMLInputElement>(name).addEventListener("change", ({ target }) => {
      keep({ ...book, [name]: (target as HTMLInputElement).checked });
      sounds.on = book.sound;
      if (name === "sound") sounds.play("award");
    });
  }

  let isSure = false;

  find("forget").addEventListener("click", () => {
    const button = find("forget");

    if (isSure) {
      const { sound, easy, calm } = book;

      keep({ ...emptyBook(), sound, easy, ...(calm === undefined ? {} : { calm }) });
      showBest();
      find("forget-hint").textContent = "Your records are gone.";
    }

    isSure = !isSure;
    button.textContent = isSure ? "Yes, Delete Them" : "Delete My Records";
    if (isSure) find("forget-hint").textContent = "This cannot be undone.";
  });

  find("settings").addEventListener("close", () => {
    isSure = false;
    find("forget").textContent = "Delete My Records";
    find("forget-hint").textContent = "Records are kept only in this browser.";
  });

  find("pause").addEventListener("click", pause);
  find("resume").addEventListener("click", resume);
  find("stop").addEventListener("click", finish);
  again.addEventListener("click", () => begin(day !== undefined));
  find("other").addEventListener("click", () => begin(day === undefined));
  find("share").addEventListener("click", share);
  find("picture").addEventListener("click", savePicture);

  addEventListener("blur", pause);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });

  addEventListener("keydown", (event) => {
    const { code, repeat, target } = event;

    if (document.querySelector("dialog[open]")) return;

    // A key that is still held from the run must not press the button that has the focus now.
    if (repeat && state !== "running") {
      event.preventDefault();
      return;
    }

    if ((code === "KeyP" && target === stage) || code === "Escape") {
      if (state === "running") pause();
      else if (state === "paused") resume();

      return;
    }

    // Space starts from anywhere on the page, except where it already does something.
    const isFree = target === document.body || target === stage;

    if (code !== "Space" || !isFree || state === "running") return;

    event.preventDefault();

    if (state === "paused") resume();
    else begin(state === "over" && day !== undefined);
  });

  // Another tab may have written the book since.
  addEventListener("storage", ({ key, newValue }) => {
    if (key === "pyro-run") book = parseBook(newValue);
  });

  showSettings();
  showBest();
  requestAnimationFrame(loop);
}
