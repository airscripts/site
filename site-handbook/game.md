# Pyro Run

The game at `/game/`. [DESIGN.md](../DESIGN.md#pyro-run) says how it should feel, and this page where to
change it.

## Two Halves

- **The rules** know nothing of the browser. `run.ts` holds one run: `step()` moves it on by one tick and
  returns what happened. The same seed and the same keys always give the same run, so everything can be
  tested without a screen.
- **The picture** only reads the run. `scene.ts` draws the land, `pyro.ts` Pyro, `foe.ts` the bosses, and
  `hud.ts` what lies over them.

`scripts/game.ts` holds both together: keys, clock, sounds, menus, and what is kept.

## How It Stays Smooth

- The rules always move in ticks of the same length. A picture between two ticks shows what is left over
  (`run.glimpse()`), so each one moves on by the same way, at 60 pictures a second and at 120.
- Animals are described as plain data in `subjects.ts`. A thread of its own (`painter.worker.ts`) paints
  them before they come into sight, and `sprites.ts` keeps them. Where there is no such thread, the page
  paints them itself, one in a few pictures.
- A new animal needs an entry in `subjects.ts`, and a place in what `scene.ts` prepares.

## Where To Change What

| Subject | Files |
| --- | --- |
| Speed and difficulty | `pace.ts`, `course.ts` |
| Lands and their skylines | `zones.ts`, `hills.ts`, `scenery.ts` |
| Things in the way | `hazards.ts`, `bodies.ts` |
| Bosses and what they do | `bosses.ts`, `attacks.ts` |
| Powers and the shop | `powers.ts`, `shop.ts` |
| The story and its end | `saga.ts`, `finale.ts` |
| Trophies and their signs | `achievements.ts`, `emblems.ts` |
| Music and sounds | `tunes.ts`, `music.ts`, `sounds.ts` |
| What is kept, and the file with it | `records.ts`, `saves.ts` |

## Rules That Stay

- Everybody runs the same Daily Run and the same story. Nothing bought counts there.
- Endless and daily scores are never compared.
- A trophy can be won in some hours, and none asks for another day.
- No message stands in the middle while Pyro runs.
- Something in the way can always be passed. Tests run through many seeds to prove it.
- Nothing flashes more than three times in a second.

## Saved Games

A saved game comes from the browser or from a file, so it may be old or changed by hand. `records.ts`
reads every value with a limit and a default. Add a new value there in the same way, and old games keep
working.

## Try The End

The story takes a while. A test can start in a later chapter: `new Run(seed, kit, chapter)`.
