import { type Achievement, achievements, earned, isLast } from "../game/achievements";
import { isArrow, neighbourOf } from "../game/choose";
import { captionAt, ENDS, HATCHES, STIRS } from "../game/finale";
import { Hud } from "../game/hud";
import { Controls } from "../game/input";
import { Menus } from "../game/menus";
import { Music } from "../game/music";
import {
  BACK,
  BROKEN,
  beaten,
  enraged,
  escaped,
  hatched,
  LEGEND,
  ofAward,
  ofBoss,
  ofChapter,
  ofGuest,
  ofPower,
  ofSpell,
  ofStage,
  ofWorth,
  ofKeepsake,
  ofZone,
  START,
  TAP,
  VALLEY,
} from "../game/notices";
import { find, put, say } from "../game/page";
import { dayOf, seedOf } from "../game/random";
import {
  bestOf,
  type Book,
  legendsOf,
  wantedOf,
  withKeepsake,
  loadBook,
  payComeback,
  saveBook,
  type Share,
  shareOf,
  unpack,
  without,
  write,
} from "../game/records";
import { savePicture, share, showResult } from "../game/result";
import { type Entry, rivals, rivalsOf } from "../game/rivals";
import { type Event, Run, TICK } from "../game/run";
import { CHAPTERS } from "../game/saga";
import { comebackPrice, emptyKit } from "../game/shop";
import { Painter } from "../game/painter";
import { Scene } from "../game/scene";
import { jingleOf, Sounds } from "../game/sounds";
import sheets from "../styles/sheets.css?url";
import { breathe } from "./clock";
import { Rhythm } from "./rhythm";
import { currentTheme } from "./theme";

type State = "ready" | "running" | "paused" | "over";

/** After a hitch the run goes on by no more than this, in seconds. */
const LONGEST = 0.05;

const EASY = 0.8;

/** How long one sees what happened before the result covers it, in seconds. */
const FAREWELL = 0.75;

/** So soon one may skip the end of the story, in seconds. Whoever still jumps does not mean it. */
const SKIPPABLE = 1.5;

/** Nothing in the story is left to chance, so everybody runs the same one. */
const STORY = 71;

/** What one can run: without an end, the one of today, or the story from a chapter on. */
type Way = "endless" | "daily" | number;

/** How long the sparks of the platinum trophy fly, also beside the result, in seconds. */
const PARTY = 3;

/** The way back into a paused run, in seconds, and how many numbers it has. */
const COUNTDOWN = 1.5;
const COUNTS = 3;

/** Seconds between two looks at the achievements. */
const CHECK = 0.5;

const prefersCalm = matchMedia("(prefers-reduced-motion: reduce)");

/** Only what a button opens needs these styles, so the first screen does not wait for them. */
function dressSheets() {
  const link = document.createElement("link");

  link.rel = "stylesheet";
  link.href = sheets;
  document.head.append(link);
}

export function startGame() {
  dressSheets();

  const game = find("game");
  const stage = find("stage");
  const canvas = stage.querySelector("canvas")!;

  const scene = new Scene(canvas, undefined, new Painter());
  const sounds = new Sounds();
  const music = new Music(() => sounds.open());
  const hud = new Hud();

  let book = loadBook();
  let state: State = "ready";
  let run = new Run(1);
  let others: readonly Entry[] = rivals;

  /** The day whose course this is, unless it is an endless run. */
  let day: string | undefined;
  let chapter: number | undefined;
  let won: Achievement[] = [];

  /** What the book holds of this run already, when Pyro came back into it or still can. */
  let held: Share | undefined;

  /** What the end of the run brought, once it is in the book. */
  let outcome: { best: number; last: Achievement[] } | undefined;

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
    onBuy: () => {
      sounds.play("power");
      closeRun();
    },
    onChapter: (chosen) => begin(chosen),
  });

  /** The book as if this run had never been written into it. */
  const rest = () => (held ? without(book, held) : book);

  /** From here on the last run is over for good. One that goes on stays as it is. */
  const closeRun = () => {
    if (state !== "over") return;

    held = undefined;
    find("comeback").hidden = true;
  };

  const enter = (next: State) => {
    state = next;
    if (next === "running" && book.sound) sounds.open();
    game.dataset.state = next;
    if (next !== "running") music.stop(next === "over");

    for (const name of ["ready", "paused", "over"] as const) find(name).hidden = name !== next;

    find("hud").hidden = next !== "running";
    find("finale").hidden = true;
    controls.release();
  };

  /** The run that WAY begins. */
  const runOf = (way: Way): Run => {
    if (day !== undefined) return new Run(seedOf(day), emptyKit());

    // What was packed waits for an Endless Run.
    if (typeof way === "number") {
      return new Run(
        STORY,
        { levels: book.levels, supplies: emptyKit().supplies },
        way,
        wantedOf(book),
      );
    }

    return new Run(Math.floor(Math.random() * 2 ** 32), book, undefined, wantedOf(book));
  };

  const begin = (way: Way) => {
    day = way === "daily" ? dayOf(new Date()) : undefined;
    chapter = typeof way === "number" ? way : undefined;
    run = runOf(way);
    held = undefined;
    outcome = undefined;

    // It is gone from here on, whatever becomes of the run.
    if (way === "endless") keep(unpack(book));

    others = day === undefined ? rivals : rivalsOf(day);
    won = [];
    dark = currentTheme() === "night";
    owed = 0;
    sinceEnd = 0;
    countdown = 0;

    hud.begin(others, chapter);
    if (chapter === undefined) hud.notices.tell(START);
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

  /** Offers the way back into the run, when there are enough Legendary Feathers for it. */
  const offerComeback = () => {
    const price = comebackPrice(run.revived);
    const isPossible = run.over && !run.isHome && day === undefined && legendsOf(book) >= price;

    held = isPossible ? shareOf(run) : undefined;
    find("comeback").hidden = !isPossible;
    find("comeback-price").textContent = String(price);
    find("comeback-unit").textContent = price === 1 ? "Legendary Feather" : "Legendary Feathers";
  };

  /** Lets the run go on, for its price. What it brought so far stays in the book meanwhile. */
  const comeBack = () => {
    const paid = held && payComeback(book, run);

    if (!paid) return;

    keep(paid);
    find("comeback").hidden = true;
    outcome = undefined;
    sinceEnd = 0;
    owed = 0;
    enter("running");
    run.revive().forEach(hear);
    countdown = COUNTDOWN;
    stage.focus({ preventScroll: true });
    say("Back again. Run!");
  };

  /** Writes the run into the book, once. The result follows later, and somebody may leave before. */
  const settle = () => {
    if (outcome) return outcome;

    const known = book.achievements;
    const before = rest();
    const best = chapter === undefined ? bestOf(before, day !== undefined) : 0;

    keep(write(before, run, day));

    const last = untold(
      achievements.filter(({ id }) => book.achievements.includes(id) && !known.includes(id)),
    );

    outcome = { best, last };

    return outcome;
  };

  const finish = () => {
    const { best, last } = settle();

    won.push(...last);
    if (last.length > 0) cheer(last);

    hud.hideNotice();
    menus.refresh();
    offerComeback();
    enter("over");

    showResult(run, {
      others,
      isRecord: best > 0 && run.score > best,
      won,
    });

    find("again").focus({ preventScroll: true });
  };

  /** Leaves the run for the main menu. What it brought is in the book, also when it was not over. */
  const leave = () => {
    const way = chapter !== undefined ? "story" : day === undefined ? "endless" : "daily";

    // The result has told of them already, and a pause has not.
    const news = state === "over" ? [] : settle().last;

    if (news.length > 0) cheer(news);

    run = new Run(1);
    others = rivals;
    day = undefined;
    chapter = undefined;
    held = undefined;
    outcome = undefined;
    owed = 0;
    sinceEnd = 0;
    countdown = 0;
    party = 0;

    hud.hideNotice();
    menus.refresh();
    enter("ready");
    find("ready")
      .querySelector<HTMLElement>(`[data-start="${way}"], [data-open="${way}"]`)!
      .focus();
    say(["Main menu.", ...news.map(({ name }) => `Achievement: ${name}.`)].join(" "));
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
        // The end is near then, and it must not wait behind a trophy.
        if (chapter !== undefined && event.zone === "beyond") hud.notices.warn(VALLEY);
        else hud.notices.tell(ofZone(event.zone));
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
      case "worth":
        hud.notices.tell(ofWorth(event.worth));
        break;
      case "legend":
        hud.notices.tell(LEGEND);
        break;
      case "keepsake":
        // It is kept at once, whatever becomes of the run.
        keep(withKeepsake(book, event.keepsake));
        hud.notices.warn(ofKeepsake(event.keepsake));
        break;
      case "chapter":
        hud.notices.tell(ofChapter(event.chapter));
        break;
      case "back":
        hud.notices.tell(BACK);
        break;
      case "home":
        hud.notices.clear();
        if (find("hud").contains(document.activeElement)) stage.focus({ preventScroll: true });
        find("hud").hidden = true;
        sounds.play("grown");

        // Only a new press skips the end, not a jump that is still held.
        controls.release();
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

    const fresh = earned(run, rest());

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

  /** A calm tune for the main menu. Browsers let a page sound only once somebody has used it. */
  const playMenu = () => {
    const isHeard = book.sound && book.music && document.hasFocus();

    if (isHeard && navigator.userActivation?.hasBeenActive) {
      music.play({ zone: "meadow", level: 0, haste: 0.8 });
    } else music.stop();
  };

  /** Pyro lays the egg down, it moves, and it hatches. */
  const tellEnd = (step: number) => {
    const { title, text } = captionAt(sinceEnd);
    const caption = find("finale");
    const isNow = (moment: number) => sinceEnd >= moment && sinceEnd - step < moment;

    if (caption.hidden || caption.dataset.title !== title) {
      caption.hidden = false;
      caption.dataset.title = title;
      put(caption.querySelector("b")!, title);
      put(caption.querySelector("span")!, text);
      say(`${title}. ${text}`);
    }

    if (isNow(STIRS)) sounds.play("crack");

    if (isNow(HATCHES)) {
      sounds.play("rescued");
      scene.celebrate();
    }

    const { jump } = controls.read();

    if (sinceEnd > ENDS || (jump && sinceEnd > SKIPPABLE)) finish();
  };

  const advance = (step: number) => {
    if (countdown > 0) {
      countdown -= step;
      hud.countDown(Math.ceil((countdown / COUNTDOWN) * COUNTS));

      return;
    }

    if (run.over) {
      // The end waits for whoever opens the menu or looks at another window.
      if (run.isHome && (document.querySelector("dialog[open]") || !document.hasFocus())) {
        return controls.release();
      }

      sinceEnd += step;
      if (run.isHome) tellEnd(step);
      else if (sinceEnd > FAREWELL) finish();

      return;
    }

    owed += step * (book.easy ? EASY : 1);

    while (owed >= TICK) {
      owed -= TICK;
      run.step(controls.read()).forEach(hear);
    }

    playAlong();

    // Its end counts for the trophies by itself, and must not count twice.
    if (run.over) settle();
    else checkAwards(step);

    hud.show(run, step);
  };

  const rhythm = new Rhythm();

  const loop = (now: number) => {
    requestAnimationFrame(loop);

    if (document.hidden || !rhythm.isDue(now)) return;

    const step = Math.min(LONGEST, (now - before) / 1000);
    const begun = performance.now();

    before = now;

    if (state === "running") advance(step);
    if (state === "ready") {
      dark = currentTheme() === "night";
      playMenu();
    }

    // A picture that waits stays as it is, unless its size changes.
    const rests =
      state === "paused" || (state === "over" && party <= 0) || (state === "ready" && isCalm());

    party -= step;

    if (!rests) time += step;

    const look = {
      time,
      plumage: book.plumage,
      dark,
      calm: isCalm(),
      waiting: state === "ready",
      since: sinceEnd,
    };

    // What is left of a tick is shown too, so every picture moves on by the same way.
    run.glimpse(owed, () => scene.draw(run, rests ? 0 : step, look));
    rhythm.took(performance.now() - begun);
  };

  const isFree = (target: EventTarget | null) => target === document.body || target === stage;

  /** What "again" means: the same way, or the chapter where the story stopped. */
  const next = (): Way => {
    if (chapter !== undefined) return run.isHome ? 0 : Math.min(run.reached!, CHAPTERS.length - 1);

    return day === undefined ? "endless" : "daily";
  };

  const look = () => ({ plumage: book.plumage, dark });

  /** The arrow keys walk over the buttons of a screen, as in a game on a console. */
  const walk = (code: string, target: EventTarget | null) => {
    const screen = document.querySelector<HTMLElement>(".screen:not([hidden])")!;
    const buttons = [...screen.querySelectorAll<HTMLElement>("button")].filter((button) =>
      button.checkVisibility(),
    );
    const from = buttons.indexOf(target as HTMLElement);

    // The first choice of the main menu is marked already, so the first key leads on from there.
    const begin = from < 0 ? buttons.findIndex((button) => button.dataset.start) : from;

    if (begin < 0) return;

    const boxes = buttons.map((button) => button.getBoundingClientRect());

    buttons[neighbourOf(boxes, begin, code)]!.focus();
  };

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
      else if (state === "over") leave();

      return;
    }

    if (isArrow(code) && state !== "running") {
      if (!isFree(target) && !(target as Element).closest?.(".screen")) return;

      event.preventDefault();

      return walk(code, target);
    }

    if (code === "KeyM" && target === stage) {
      keep({ ...book, sound: !book.sound });
      menus.refresh();
      say(book.sound ? "Sound on." : "Sound off.");

      return;
    }

    const isGo = code === "Space" || code === "Enter" || code === "NumpadEnter";

    if (!isGo || !isFree(target) || state === "running") return;

    event.preventDefault();

    if (state === "paused") resume();
    else begin(state === "over" ? next() : "endless");
  };

  /** The book may have changed while this page was not looking. */
  const reload = () => {
    use(loadBook());
    closeRun();
    menus.refresh();
  };

  for (const button of document.querySelectorAll<HTMLElement>("[data-start]")) {
    button.addEventListener("click", () => begin(button.dataset.start as "endless" | "daily"));
  }

  // One choice is marked at a time: a mouse that moves takes the mark along with the focus.
  find("ready").addEventListener("pointermove", ({ target, pointerType }) => {
    const button = (target as Element).closest<HTMLElement>("button");

    if (pointerType === "mouse" && button !== document.activeElement) {
      button?.focus({ preventScroll: true });
    }
  });

  for (const button of document.querySelectorAll("[data-menu]")) {
    button.addEventListener("click", leave);
  }

  find("again").addEventListener("click", () => begin(next()));
  find("comeback").addEventListener("click", comeBack);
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

  // Each picture is a task of its own, or a slow phone would stand still while the page opens.
  const open = async () => {
    while (state === "ready" && scene.warm(run, dark)) await breathe();

    requestAnimationFrame(loop);
  };

  use(book);
  void open();
}
