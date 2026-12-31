# Architecture

The site is a folder of static files. There is no server, no database, and no framework in the browser:
Astro builds the pages, and small TypeScript modules bring them to life.

## What Lies Where

| Path in `site-web/` | Holds |
| --- | --- |
| `src/data/` | Every text and link, apart from the pages that show them |
| `src/pages/`, `src/layouts/`, `src/components/` | The pages, their frame, and what they share |
| `src/styles/` | The styles. `global.css` holds the values that all others use |
| `src/scripts/` | What starts in the browser, one module for each part of a page |
| `src/lib/` | Small functions without a page: feeds, dates, addresses |
| `src/world/` | The tools for pixel drawings, the landscape, Pyro, and other animals |
| `src/hero/`, `src/story/` | The first picture of the home page, and what grows in the story |
| `src/terminal/` | What the terminal knows and answers |
| `src/game/` | The rules of Pyro Run, and what draws them |
| `scripts/` | Tools that make files: posts, icons, shared pictures, the curtain |
| `tests/`, `e2e/` | Checks of the built files, and tests in a real browser |

`src/world/`, `src/terminal/`, and the rules in `src/game/` know nothing of a page. That is why they can
be tested without a browser, and why the same Pyro stands on every page.

## How A Page Comes To Life

1. The page works as it arrives: texts, links, and headings are in the HTML.
2. A script looks for its part of the page and starts, or does nothing when the part is not there.
3. One clock (`scripts/clock.ts`) gives all drawings the time. A drawing rests while it is out of sight,
   and stands still for whoever asks for less motion.
4. The screen sets the pace (`scripts/rhythm.ts`): 120 pictures a second where it can show them, 60 where
   that is too much work, and never fewer than 30 on purpose. So nothing may count pictures. Move things
   by the seconds that have passed, or by `view.pace`.

## Speed

- A picture is painted once and kept. Large ones are painted ahead, one in a task of its own, so that
  no task blocks the page.
- What moves by is a strip (`world/strip.ts`): only the columns that come into sight are painted.
- Styles of a page are part of its HTML. What only a dialog needs loads later.
- A page may weigh 16 KB of HTML at most, compressed. A test in `tests/` holds that limit.
- Nothing in the browser may import a value from `lib/posts.ts`, because that would load every post.

## Privacy And Safety

- The security policy in `astro.config.mjs` allows files of the site and nothing else: no inline script
  without its hash, no other origin.
- Texts reach the page as text, never as HTML.
- The browser remembers the light, the riddles that were solved, and the game, in `localStorage`. All of
  it is checked when it is read, because anybody can change it.
