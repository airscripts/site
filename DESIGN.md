# Design

How the site looks and moves, and why. `src/styles/global.css` holds the values of the page, and
`src/world/palette.ts` those of the drawings. Change them there first, and this file with them.

## Brand

A person introduces himself, and a dinosaur helps. The page is colorful and playful, and stays
professional: the words are short, the boxes line up, and nothing moves that gets in the way.

**Pyro** is a pyroraptor with an own design: pink, with yellow and violet feathers, and a dark band
over the eyes. Pyro walks, looks around, greets, and runs. Pyro never carries information that the
text does not have.

The name is always written "Airscript", or "airscript" in addresses and handles.

## Colors

The palette is called Dawn: ink `#1d1238`, pink `#ff85b7`, hot pink `#ff5c9f`, and yellow
`#ffd447`. Pages use roles such as `--text`, `--panel`, or `--line`, and the night only changes what
those mean. A new color is a new role with a value for day and for night.

Contrast is at least 4.5 for text and 3 for the borders of controls:

| Pair | Day | Ratio | Night | Ratio |
| --- | --- | --- | --- | --- |
| Text On Paper | `#1d1238` on `#ffffff` | 17.5 | `#ffffff` on `#1d1238` | 17.5 |
| Text On The First Band | `#1d1238` on `#ff85b7` | 7.7 | `#ffffff` on `#341576` | 13.8 |
| Text On The Second Band | `#1d1238` on `#ffd447` | 12.3 | `#ffffff` on `#3d1c80` | 12.5 |
| Aside On Paper | `#a81f63` on `#ffffff` | 6.9 | `#ff85b7` on `#1d1238` | 7.7 |
| Row Title In The Terminal | `#a3195f` on `#fff6f2` | 6.8 | `#ffd447` on `#1d1238` | 12.3 |
| Row Text In The Terminal | `#54406a` on `#fff6f2` | 8.5 | `#e6daf5` on `#1d1238` | 13.1 |
| Hint In The Terminal | `#7a5f8c` on `#fff6f2` | 5.1 | `#a99bc9` on `#1d1238` | 6.8 |
| Field Border In The Terminal | `#b0668f` on `#ffe3ee` | 3.3 | `#6d4bb0` on `#120726` | 3.0 |

## Type

- **Jersey 10** for titles only, and from 1.5 rem up, because its pixels blur when they are small.
- **Instrument Sans** for everything one reads.
- **Martian Mono** for labels, buttons, dates, and the terminal.

The fonts come with the site, so no other server hears of a visitor. Titles, buttons, and labels are
in Title Case.

## Layout

- Bands of color with a pixel edge follow each other. Each has one subject.
- All boxes of a group have the same height, whatever is in them, and stand symmetrically.
- Lines and frames are 3 pixels wide, corners are square, and shadows are hard.
- Controls are at least 44 pixels high.
- Everything works from 320 pixels up, and with text at 200 percent.

## Pixel Art

Drawings are made in code, so they are sharp on every screen and weigh little:

- **One grid.** All parts of a picture share the size of a pixel. Nothing is scaled or turned
  afterwards.
- **Clean bands.** Shades meet in a clear line or in a checkerboard. No single pixels are left over.
- **One light.** It comes from the sun or the moon, and moves with them.
- **An outline** in ink around characters, and none around the landscape.

`src/world/` has the tools for shapes, colors, and the drawings themselves, `src/world/scenes/` the
small scenes beside the values, and `src/story/` what grows in the story.

## Motion

- Motion shows a change or gives life, and never blocks a click.
- The sun and the moon trade places over the landscape. On the rest of the site the theme changes at
  once.
- Pages change behind a curtain of falling pixels, and the menu of small screens falls the same way.
  Browsers that cannot do this change the page at once.
- A drawing rests while it is out of sight.
- Whoever asks for less motion gets still pictures, no curtain, and answers at once.

## Pages

- **Home** introduces, and leads to everything else.
- **Story** shows one chapter at a time, by wheel, swipe, key, or button. Where a card does not fit
  the screen, it is a list that scrolls.
- **Terminal**, at `/terminal/`, is a secret that no sitemap names. It is a conversation: whatever it
  lists can be tapped, so it needs no knowledge of a terminal. The doors to it are the prompt at the
  end of the home page, Ctrl and the backquote key on any page, and ten clicks on Pyro.
- **Game**, at `/game/`, is Pyro Run. The doors to it are `play` in the terminal, the page for lost
  visitors, and holding Pyro on the home page.

## Pyro Run

- **One button is enough.** Space, a click, or a tap jumps, and holding jumps higher. A second press
  in the air flaps and glides. Down ducks. Nobody needs two fingers or a gesture: every move has a
  key and a button.
- **Fair.** Obstacles touch less than they show, a press shortly before the landing counts, and a
  robot in the tests gets through every course. What falls shows its shadow first.
- **One more run.** The result says how far away the next rival is, and one key starts again.
- **Honest.** The rivals are invented and the leaderboard says so. Nothing leaves the browser, nothing
  costs money, and nobody is told to come back.
- **Calm on request.** Less motion keeps the landscape still and never shakes. Easy Pace slows
  everything down, and its records count. Sound is off until somebody turns it on.
- **It waits.** The run pauses when the page loses the focus, and counts down before it goes on.
- **Fast.** Every pose is painted once and then copied. A picture has to be ready within 16
  milliseconds, also on a phone.

The rules in `src/game/run.ts` and `src/game/course.ts` know nothing of the browser, and move in fixed
steps, so a run is the same on every screen. The day of the visitor is the seed of the Daily Run.

## Accessibility

The goal is WCAG 2.2 AA, and the tests check every page by day and by night. Drawings are hidden from
screen readers, because the words beside them say the same. What Pyro says is announced politely.
Without scripts, all words, links, and the newest posts are still there. The game needs scripts and
sight: its menus, boards, and results work with a screen reader, the run itself does not.
