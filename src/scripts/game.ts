import { type Achievement, achievements, earned, isLast } from "../game/achievements";
import { Hud } from "../game/hud";
import { Controls } from "../game/input";
import { Menus } from "../game/menus";
import { Music } from "../game/music";
import {
  BROKEN,
  beaten,
  enraged,
  escaped,
  hatched,
  ofAward,
  ofBoss,
  ofGuest,
  ofPower,
  ofSpell,
  ofStage,
  ofZone,
  START,
  TAP,
} from "../game/notices";
import { find, say } from "../game/page";
import { dayOf, seedOf } from "../game/random";
import { bestOf, type Book, loadBook, saveBook, unpack, write } from "../game/records";
import { savePicture, share, showResult } from "../game/result";
import { type Entry, rivals, rivalsOf } from "../game/rivals";
import { type Event, Run, TICK } from "../game/run";
import { emptyKit } from "../game/shop";
import { Scene } from "../game/scene";
import { jingleOf, Sounds } from "../game/sounds";
import { currentTheme } from "./theme";

type State = "ready" | "running" | "paused" | "over";

/** Pictures closer together than this, in milliseconds, are more than an eye can tell apart. */
const INTERVAL = 12;

/** After a hitch the run goes on by no more than this, in seconds. */
const LONGEST = 0.05;

const EASY = 0.8;

/** How long one sees what happened before the result covers it, in seconds. */
const FAREWELL = 0.75;

/** How long the sparks of the platinum trophy fly, also beside the result, in seconds. */
const PARTY = 3;

/** The way back into a paused run, in seconds, and how many numbers it has. */
const COUNTDOWN = 1.5;
const COUNTS = 3;

/** Seconds between two looks at the achievements. */
const CHECK = 0.5;

const prefersCalm = matchMedia("(prefers-reduced-motion: reduce)");

export function startGame() {
  const game = find("game");
  const stage = find("stage");
  const canvas = stage.querySelector("canvas")!;

  const scene = new Scene(canvas);
  const sounds = new Sounds();
  const music = new Music(() => sounds.open());
  const hud = new Hud();

  let book = loadBook();
  let state: State = "ready";
  let run = new Run(1);
  let others: readonly Entry[] = rivals;

  /** The day whose course this is, unless it is an endless run. */
  let day: string | undefined;
  let won: Achievement[] = [];

  /** The run begins in the light of the page and keeps its own from there on. */
  let dark = currentTheme() === "night";

  let time = 0;
  let before = performance.now();
  let owed = 0;
  let sinceEnd = 0;
  let sinceCheck = 0;
  let countdown = 0;
  let party = 0;

  const isCalm = () => book.calm ?? prefersCalm.matches;

  const use = (next: Book) => {
    const isNew = next.sound && !book.sound;

    book = next;
    sounds.on = next.sound;
    if (isNew) sounds.play("award");
  };

  const keep = (next: Book) => {
    use(next);
    saveBook(next);
  };

  const controls = new Controls({
    stage,
    jump: find("jump"),
    duck: find("duck"),
    isPlaying: () => state === "running",
  });

  const menus = new Menus({
    read: () => book,
    keep,
    isCalm,
    isDaily: () => day !== undefined,
    onBuy: () => sounds.play("power"),
  });

  const enter = (next: State) => {
    state = next;
    if (next === "running" && book.sound) sounds.open();
    game.dataset.state = next;
    if (next !== "running") music.stop(next === "over");

    for (const name of ["ready", "paused", "over"] as const) find(name).hidden = name !== next;

    find("hud").hidden = next !== "running";
    controls.release();
  };

  const begin = (daily: boolean) => {
    day = daily ? dayOf(new Date()) : undefined;
    run =
      day === undefined
        ? new Run(Math.floor(Math.random() * 2 ** 32), book)
        : new Run(seedOf(day), emptyKit());

    // It is gone from here on, whatever becomes of the run.
    if (day === undefined) keep(unpack(book));

    others = day === undefined ? rivals : rivalsOf(day);
    won = [];
    dark = currentTheme() === "night";
    owed = 0;
    sinceEnd = 0;
    countdown = 0;

    hud.begin(others);
    hud.notices.tell(START);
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

  /** The trophy for all the others has a sound of its own. */
  const cheer = (awards: readonly Achievement[]) => {
    const isAll = awards.some(isLast);

    sounds.play(isAll ? "platinum" : "award");

    if (!isAll || isCalm()) return;

    party = PARTY;
    scene.celebrate();
  };

  /** Whoever deletes or imports records in a pause wins some of them twice in one run. */
  const untold = (awards: readonly Achievement[]) => awards.filter((award) => !won.includes(award));

  const finish = () => {
    const known = book.achievements;
    const best = bestOf(book, day !== undefined);

    keep(write(book, run, day));

    const last = untold(
      achievements.filter(({ id }) => book.achievements.includes(id) && !known.includes(id)),
    );

    won.push(...last);
    if (last.length > 0) cheer(last);

    hud.hideNotice();
    menus.refresh();
    enter("over");

    showResult(run, {
      others,
      isDaily: day !== undefined,
      isRecord: best > 0 && run.score > best,
      won,
    });

    find("again").focus({ preventScroll: true });
  };

  const hear = (event: Event) => {
    const jingle = jingleOf(event);

    scene.show(event, run, isCalm());
    if (jingle) sounds.play(jingle);

    switch (event.kind) {
      case "power":
        hud.notices.tell(ofPower(event.power));
        break;
      case "spell":
        hud.notices.warn(ofSpell(event.spell));
        break;
      case "zone":
        hud.notices.tell(ofZone(event.zone));
        break;
      case "grown":
        hud.notices.tell(ofStage(event.stage));
        break;
      case "guest":
        hud.notices.tell(ofGuest(event.guest));
        break;
      case "boss":
        hud.notices.warn(ofBoss(event.boss));
        break;
      case "rage":
        hud.notices.warn(enraged(event.boss, run.round));
        break;
      case "beaten":
        hud.notices.warn(beaten(event.boss));
        break;
      case "escaped":
        hud.notices.tell(escaped(event.boss));
        break;
      case "saved":
        hud.notices.tell(BROKEN);
        break;
      case "fallen":
        hud.notices.insist(TAP);
        say(
          "You fell, and the lava is coming. Hold Jump, or press it again and again, to hatch your egg.",
        );
        break;
      case "hatched":
        hud.notices.insist();
        hud.notices.warn(hatched(event.feathers));
        say("The egg hatched. Run!");
        break;
      case "end":
        hud.notices.insist();
        break;
    }
  };

  /** Achievements are told the moment they happen, and kept even if the run is left. */
  const checkAwards = (step: number) => {
    sinceCheck += step;

    if (sinceCheck < CHECK) return;

    sinceCheck = 0;

    const fresh = earned(run, book);

    if (fresh.length === 0) return;

    keep({ ...book, achievements: [...book.achievements, ...fresh.map(({ id }) => id)] });

    const news = untold(fresh);

    if (news.length === 0) return;

    won.push(...news);
    cheer(news);

    // The sound of the platinum trophy and its card belong together, so it does not wait in line.
    for (const award of news) {
      if (isLast(award)) hud.notices.warn(ofAward(award));
      else hud.notices.tell(ofAward(award));
    }
  };

  /** The combo adds voices to the tune, and the speed of the run hurries it a little. */
  const playAlong = () => {
    if (!book.sound || !book.music || run.hatching) return music.stop();

    const { multiplier, zone = "meadow", speed } = run;
    const level = multiplier >= 6 ? 3 : multiplier >= 4 ? 2 : multiplier >= 2 ? 1 : 0;
    const haste = 1 + Math.min(0.16, speed / 4_000);

    // A fight sounds like one: all voices but the last, and quicker.
    music.play(
      run.boss
        ? { zone, level: Math.max(2, level), haste: haste + 0.1 + run.round * 0.06 }
        : { zone, level, haste },
    );
  };

  const advance = (step: number) => {
    if (countdown > 0) {
      countdown -= step;
      hud.countDown(Math.ceil((countdown / COUNTDOWN) * COUNTS));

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
      run.step(controls.read()).forEach(hear);
    }

    playAlong();
    checkAwards(step);
    hud.show(run, step);
  };

  const loop = (now: number) => {
    requestAnimationFrame(loop);

    if (now - before < INTERVAL || document.hidden) return;

    const step = Math.min(LONGEST, (now - before) / 1000);

    before = now;

    if (state === "running") advance(step);
    if (state === "ready") dark = currentTheme() === "night";

    // A picture that waits stays as it is, unless its size changes.
    const rests =
      state === "paused" || (state === "over" && party <= 0) || (state === "ready" && isCalm());

    party -= step;

    if (!rests) time += step;

    scene.draw(run, rests ? 0 : step, {
      time,
      plumage: book.plumage,
      dark,
      calm: isCalm(),
      waiting: state === "ready",
    });
  };

  const isFree = (target: EventTarget | null) => target === document.body || target === stage;

  const look = () => ({ plumage: book.plumage, dark });

  const onKey = (event: KeyboardEvent) => {
    const { code, repeat, target } = event;

    // Those belong to the browser.
    if (event.ctrlKey || event.metaKey || event.altKey) return;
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

    if (code === "KeyM" && target === stage) {
      keep({ ...book, sound: !book.sound });
      menus.refresh();
      say(book.sound ? "Sound on." : "Sound off.");

      return;
    }

    if (code !== "Space" || !isFree(target) || state === "running") return;

    event.preventDefault();

    if (state === "paused") resume();
    else begin(state === "over" && day !== undefined);
  };

  /** The book may have changed while this page was not looking. */
  const reload = () => {
    use(loadBook());
    menus.refresh();
  };

  for (const button of document.querySelectorAll<HTMLElement>("[data-start]")) {
    button.addEventListener("click", () => begin(button.dataset.start === "daily"));
  }

  find("again").addEventListener("click", () => begin(day !== undefined));
  find("other").addEventListener("click", () => begin(day === undefined));
  find("pause").addEventListener("click", pause);
  find("resume").addEventListener("click", resume);
  find("stop").addEventListener("click", finish);
  find("share").addEventListener("click", () => share(run, look()));
  find("picture").addEventListener("click", () => savePicture(run, look()));

  // The menu of the site covers the run.
  document.getElementById("burger")?.addEventListener("click", pause);

  addEventListener("keydown", onKey);
  addEventListener("blur", pause);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });

  // The key is null when a visitor clears everything.
  addEventListener("storage", ({ key }) => {
    if (key === null || key === "pyro-run") reload();
  });

  addEventListener("pageshow", ({ persisted }) => {
    if (persisted) reload();
  });

  use(book);
  requestAnimationFrame(loop);
}
