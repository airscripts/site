# Design

How the site looks and moves, and why. `site-web/src/styles/global.css` holds the values of the page, and
`site-web/src/world/palette.ts` those of the drawings. Change them there first, and this file with them.

## Brand

A person introduces himself, and a dinosaur helps. The page is colorful and playful, and stays
professional: the words are short, the boxes line up, and nothing moves that gets in the way.

**Pyro** is a pyroraptor with an own design: pink, with yellow and violet feathers, and a dark band
over the eyes. Pyro walks, looks around, greets, and runs. Pyro never carries information that the
text does not have.

The name is always written "Airscript", or "airscript" in addresses and handles.

## Logo

**The Plume** is an A that is one upright feather, with cuts in its rim as a real feather has them. It
carries the colors of dawn, from yellow at the tip to violet at the foot. The files and what each is for
are in [site-assets](site-assets/README.md).

- Leave free space around it, a quarter of its height at least.
- On a picture it stands on a tile of ink, never on the sky.
- Where only one color is possible, use the black or the white one, and never another color.
- Do not turn it, stretch it, or add an outline or a shadow.
- At 32 pixels and less use the favicon, which has fewer cuts.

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
- **Space Grotesk** for everything one reads.
- **JetBrains Mono** for labels, buttons, dates, and the terminal.

The fonts come with the site, so no other server hears of a visitor. Titles, buttons, and labels are
in Title Case.

## Layout

- Bands of color with a pixel edge follow each other. Each has one subject.
- All boxes of a group have the same height, whatever is in them, and stand symmetrically.
- Lines and frames are 3 pixels wide, corners are square, and shadows are hard.
- Controls are at least 44 pixels high.
- Everything works from 320 pixels up, and with text at 200 percent. Below that a page keeps its width
  and scrolls, instead of being squeezed.

## Pixel Art

Drawings are made in code, so they are sharp on every screen and weigh little:

- **One grid.** All parts of a picture share the size of a pixel. Nothing is scaled or turned
  afterwards.
- **Clean bands.** Shades meet in a clear line or in a checkerboard. No single pixels are left over.
- **One light.** It comes from the sun or the moon, and moves with them.
- **An outline** in ink around characters, and none around the landscape.
- **Nothing made by humans**, unless it is what the picture is about, such as the bottle on the
  beach or the bulb of an idea. What Pyro uses is stone, twig, amber, shell, or feather. Words and
  screens belong to the page.
- **One idea for each picture**, in front of a calm background.

`site-web/src/world/` has the tools for shapes, colors, and the drawings themselves, `site-web/src/world/scenes/` the
small scenes beside the values, and `site-web/src/story/` what grows in the story.

## Motion

- What a finger touches goes down two pixels, in place of the colored box that browsers lay over it.
- Motion shows a change or gives life, and never blocks a click.
- What is below the screen fades in once somebody scrolls to it. Without scripts it simply stands there.
- The sun and the moon trade places over the landscape. On the rest of the site the theme changes at
  once.
- Pages change behind a curtain of falling pixels, and the menu of small screens falls the same way.
  Browsers that cannot do this change the page at once.
- A drawing rests while it is out of sight.
- Whoever asks for less motion gets still pictures, no curtain, and answers at once.

## Pages

- **Home** begins with who this is, and ends with the game and the ways to write. No two bands that follow each other have the same
  shape: cards for values and projects, a picture and large signs for the work, drawings without a box
  for services, a list for the writing, the game from edge to edge, and plain links to say hello.
- **The bar** turns to glass once a page moves below it, unless somebody asked for less transparency. A
  line runs along its top while a page arrives.
- **Back to top** shows from half a screen down. Lava rises in it, as far as the page was read.
- **Questions** open one at a time, and all have one size while they are closed. Only text that somebody
  made larger may need another line.
- **Contact** is LinkedIn, Telegram, and email, beside a portrait in the colors of the site, so one sees
  who answers. The profiles are something else, and stand in the footer. The address for email is in no
  page: a script puts it together after a click (`site-web/src/lib/mail.ts`), opens the mail app, and
  copies it.
- **Links to other sites** open in a new tab, so the visitor keeps the place here, and tell a screen
  reader so (`site-web/src/components/Away.astro`). Links inside the site never do.
- **Rows** are counted, never left to chance: four values in 4, 2 or 1 columns, and at most five
  projects as three above two, with the last row in the middle. Boxes that repeat have one size,
  whatever they hold, here and in the game.
- **Menu** of small screens: eight tiles of one size, each with its drawing, over the hills where Pyro
  walks by. Its pictures load when somebody opens it.
- **Footer**: every page and every profile, on the ground that Pyro stands on. The name closes the page
  from side to side, as a sunrise in the colors of the logo. The story, the terminal, and the game fill
  the screen and have none.
- **Story** shows one chapter at a time, by wheel, swipe, key, or button. Where a card does not fit
  the screen, it is a list that scrolls. Its last line closes the card like the dialogue box of an old
  game: pixel letters, `#ffd447` on `#1d1238` by day and by night (12.3), always with room for two lines.
  It is written letter by letter, and stands there at once for whoever asked for less motion.
- **Terminal**, at `/terminal/`, fills the screen with nothing but a terminal, and is a conversation:
  one asks or types, and it prints. A sign in the bar beside the light opens and leaves it, and so do
  Ctrl with the backquote key and ten clicks on Pyro. Whatever it lists can be tapped, so it needs no
  knowledge of a terminal. Some commands are on no list (`secrets.ts`). `riddle` asks for them in a
  mixed order, and `hint` says more each time (`riddles.ts`), so they can be found without luck. An
  answer has a head with a drawing, and its list is lines, cards of one size, a table, or files. A long
  one is read from its start, and Pyro steps aside meanwhile. The game has no way to it, because
  nothing interrupts a run.
- **QR code**: all links for somebody's phone, in the footer and in the terminal. It stands on the page itself,
  without a box or a description: the colors of the logo on a dark ground, darker ones on a light ground. Keep
  16 pixels around it empty for the camera.
- **Game**, at `/game/`, is Pyro Run. The bar, the footer, and the home page lead there, and so do
  `play` in the terminal, the page for lost visitors, and holding Pyro on the home page.
- **Cursor:** a mouse gets an arrow and a hand in the colors of dawn (`site-web/public/cursors/`). Fields and
  touch screens keep what the system has.
- **For machines**: `sitemap-index.xml`, `robots.txt`, facts in the words of schema.org, and
  `llms.txt`, which says the whole site in plain words. All of them come from `site-web/src/data/`.

## Pyro Run

The game is part of the site: the same Pyro, the same landscape, and no server. `site-web/src/game/` holds the
rules, which know nothing of the browser, and what draws them. Both are plain TypeScript.

- **Story:** the volcano woke up. Pyro takes the last egg on its back and runs, and the lava comes
  after it. In Beyond one is safe for a moment, then it begins again.
- **Main menu:** the title, three rows for the ways to run, and six tiles with drawings, straight on the
  landscape and without a box around them. Pyro stays in sight wherever there is room. One choice is marked
  at a time: the one with the focus, which the mouse and the arrow keys (`choose.ts`) move, or else the first. Every pause and every result leads back here,
  and the buttons for fingers show only during a run.
- **The end** (`finale.ts`): Pyro lays the egg into a nest, it moves, and it hatches, each with a few
  words. From the first step of the story on one sees the egg on its back, so everybody knows whose it
  is. In the other modes it shows once it is warm.
- **Story mode:** The Last Egg has six chapters (`saga.ts`), each a land of its own with one boss at its
  end that is always the same. Nobody passes a boss that got away: it comes back. Behind the last one
  lies a valley without obstacles, where the egg hatches and the meteor misses. Everybody runs the same
  course, one goes on from the chapter one reached, and nothing packed is used up there. Its result is
  the chapter, never a score, so no board knows it.
- **Hatching:** feathers warm the egg. When Pyro falls, a warm egg opens by tapping or holding, before
  the lava is there. The hatchling is small and slower, and grows in steps. Each egg takes three times
  as many feathers as the one before and leaves less time, so no run goes on from egg to egg.
  It works in the Daily Run too, because everybody has to earn it there.
- **Powers:** thirteen, and each changes how one plays: a ride on a ptero, a giant that shakes the
  ground, chicks that run along, wings of its own, a way through the ground. A new one needs its rule
  in `run.ts`, a sign in `signs.ts`, and a text in `powers.ts`.
- **Egg Shield:** a shell that follows the outline of Pyro in every pose (`shell.ts`) and a piece on
  the head. Nothing ever covers the face.
- **Messages:** simple first. What just happened stands small in the top left corner, as a drawing and
  a title, with a second line only when it says what to do or what it is worth. The score stands on the
  left, with the chase of the next rival below it, or the boss during a fight. Feathers, the egg, and
  Pause stand on the right. Nothing is said in two places. Nothing covers the middle while Pyro runs:
  only the countdown and "Tap Or Hold!" may, because nothing moves then.
- **Fair:** `bodies.ts` follows what is drawn, less a hair's breadth and what is thin. What looks like
  a hit is one. Change a picture and its body together. A robot in the tests must pass every course.
- **Hard:** the run gets faster for 4,000 meters, obstacles come in groups, and some come closer.
- **Seven lands:** each brings its colors (`moods.ts`), skyline (`hills.ts`), plants (`scenery.ts`),
  obstacles (`zones.ts`), and tune (`tunes.ts`). A new land comes in from the right.
- **Events:** six kinds come over the land in turn, and rarely somebody visits. A glowing spot shows
  where a meteor will land.
- **Growing:** Pyro begins as a hatchling and grows up on the way, in five steps to the Alpha
  (`growth.ts`).
- **Bosses:** from 900 meters on, one of six comes now and then. A fight has three rounds, and each
  brings two paths of obstacles without a rest, written out for each boss in `bosses.ts`. Most of what
  lies on them is thrown, breathed, or stamped out of the ground by the boss, where one sees it
  (`foe.ts`). It gathers its strength for almost half a second first, which is the warning: a glow of
  the right color in its mouth, or a leap before the ground breaks. Each of them has two or three
  things that no other one has (`attacks.ts`). Some fly in a bow, and one has to stay on the ground for
  once. After a path comes an opening with embers to jump for, and one more lies within the path. The
  first boss takes nine embers of eighteen, and later ones up to thirteen. A power lies on the way only
  between the rounds. The crag and the shock wave belong to bosses alone. A robot that goes for the
  embers must win every fight. Bosses are drawn like Pyro, with one curve for a limb, light, and
  stripes, in `site-web/src/world/beasts/`. Nothing covers an eye.
- **Feathers:** pink ones show the safe way. Golden ones are worth three, and lie where only a risk
  leads: at the top of a flap, close before or behind an obstacle, or over a ptero one could duck
  under. Both are often there at once, so one has to choose.
- **Worth:** only the way really run counts, also in the story, so the last chapter is no shortcut and
  the chapters played in a row are worth most. The longer a run, the more a feather is worth and the
  more of them lie there, in five kinds from Dawn to Ember (`worth.ts`). A kind has a color and its own
  sound. They lie in eight figures (`figures.ts`), always the same distance apart along the line, and a
  test measures it.
- **Legendary Feather:** large, blue as ice, and rare: one in 1,000 to 1,900 meters, where a jump
  reaches it. It buys two plumages, or brings Pyro back into the run that just ended. The price of that
  doubles each time. Both halves count as one run. It never works in the Daily Run, and never costs
  money.
- **Field Guide:** every animal with one true sentence, once Pyro met it. Before that it has the same
  parts at the same size: an outline, a question mark, and a rumor. It opens before and after a run.
- **Keepsakes:** six things from the life behind this site, one in each land, with a piece of its story
  that is told nowhere else (`keepsakes.ts`, drawn in `relics.ts`). At most one lies high over the way
  in a run, the first that is still missing, and it is kept at once. None lies in the Daily Run. Never
  add one with a fact that its owner did not tell.
- **Jumping:** the knees bend, the legs push off and stay behind, are drawn up at the top, and reach
  for the ground, where the knees take the weight (`moves.ts`). This is only what one sees: the jump
  begins with the press.
- **No stutter:** 120 pictures a second where the screen shows them, else 60, and never fewer than 30
  on purpose. A picture is painted once, ahead of time, beside the page. A new light is a
  second set of pictures that fades over the first one, never a repainting in steps.
- **Ember:** living fire with a pink rim, which tells it from the fire that hurts.
- **Trophies:** every achievement has a cup with a sign of its own, in bronze, silver, or gold. There
  is one platinum, for all the others together, with a sound and a card of its own. The metal is our
  judgment of how hard it is, with a word and up to four squares beside it. No number of players is
  claimed, because nobody is counted. All of them can be won in some hours of play, and none asks to
  come back on another day. Give a new achievement a new sign in `emblems.ts`; a test
  refuses the same one twice.
- **The Nest:** feathers buy longer powers and things for one run. Never money. The Daily Run takes
  nothing along, so it is the same for everybody.
- **Flashing:** nothing flashes more than three times in a second.
- **Sound:** off until the visitor turns it on. A combo adds voices to the tune.
- **Start screen:** one key, one word, and one short line for each move. Everything else is a button.
- **Shared picture:** the name, the score, and the address, in the pixel letters, and nothing else.
- **Scores:** the Endless and the Daily Run are never compared. Each has its own best score, side by
  side, and its own board. Stats adds up everything else.
- **Kept in the browser:** records, feathers, and settings. A save goes to another browser as a file,
  which is checked before it is read, asks before it replaces anything, and leaves sound and motion as
  they are on that device. The rivals are invented, and the board
  says so.

## Accessibility

Lighthouse gives 100 in every category on every page, on a phone and on a desktop. The page for lost
visitors is the exception: it answers 404 and stays out of search results, which costs it points. To
keep that, a page paints its pictures one task at a time, and small ones only while they are in sight.

The goal is WCAG 2.2 AA, and the tests check every page by day and by night. Drawings are hidden from
screen readers, because the words beside them say the same. What Pyro says is announced politely.
Without scripts, all words, links, and the newest posts are still there. The game needs scripts and
sight: its menus, boards, and results work with a screen reader, the run itself does not.
