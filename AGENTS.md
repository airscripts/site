# AGENTS.md

## Mission And Repository Map

The personal site of Airscript: static files built with Astro, with a story, a terminal, and Pyro Run, a
game. [PRODUCT.md](PRODUCT.md) holds the principles, [DESIGN.md](DESIGN.md) the look,
[COPYWRITING.md](COPYWRITING.md) the words, and [site-handbook/](site-handbook/README.md) how it works.

| Path | Holds |
| --- | --- |
| `site-web/` | The Astro project, with its tests and tools. All `pnpm` commands run here |
| `site-web/src/data/` | Every text and link |
| `site-web/src/world/` | Pixel drawings, the landscape, Pyro, and other animals |
| `site-web/src/terminal/` | What the terminal answers |
| `site-web/src/game/` | The rules of Pyro Run, and what draws them |
| `site-assets/` | The logo: `site-assets/brand/svg/` holds the sources, and `site-assets/brand/png/` the exports |
| `site-handbook/` | Architecture, development, content, terminal, game, release |

## Non-Negotiables

- Keep WCAG 2.2 AA and Lighthouse 100 in every category, on a phone and on a desktop.
- Collect nothing: no cookies, no analytics, no request to another origin.
- Give boxes and sections that repeat one size, whatever they hold.
- Write only facts about the person that the owner gave. Never add family names, a birth date, or
  prices, and never write the email address as plain text.
- Keep every address that was online, with a redirect where it moves.

## Don'ts

- Do not weaken the security policy, or build HTML out of texts.
- Do not import a value from `site-web/src/lib/posts.ts` in the browser: it loads every post.
- Do not edit made files by hand: `posts.json`, icons, shared pictures, the QR code, the curtain, and
  the exports of the logo.
- Do not add a dependency for what a few lines do.
- Do not use vague `utils`, `helpers`, `common`, `misc`, or `manager` modules.
- Do not merge or tag unless explicitly asked: a version tag puts the site online.

## Engineering Principles

- Choose the simplest complete solution, and keep the screen free of clutter.
- Let the page work before a script starts, and let a script do nothing where its part is missing.
- Keep rules apart from the browser, and pass time and chance in, so that tests decide both.
- Read whatever the browser saved as untrusted input, with a limit and a default.
- Paint a picture once, ahead of time, and rest while nobody sees it. Stand still for whoever asks for
  less motion.

## Implementation Conventions

Use TypeScript in strict mode with two spaces and a 100-column limit; Prettier and ESLint decide the rest.
Separate logical phases with blank lines. Comment only to explain a reason. Name things for what they mean
to a reader. Everything is in English, titles are in Title Case, and no text has long dashes, middle dots,
or emojis.

## Testing And Validation

Run `make precommit` before a pull request leaves draft: format, lint, types, unit tests next to the code,
checks of the built files in `site-web/tests/`, and browser tests in `site-web/e2e/`. Build before the browser tests. Run
Lighthouse by hand, because CI does not. For documentation-only changes, check links and whitespace.

## Common Change Playbooks

- **A text:** change it in `site-web/src/data/`, and look at the home page, the terminal, and `llms.txt`.
- **A title, the logo, or a landscape:** run `pnpm icons` or `pnpm share`, as the handbook says.
- **A trophy:** add it to `achievements.ts` with a sign of its own in `emblems.ts`.
- **A change that people see:** update `CHANGELOG.md`, and `DESIGN.md` when a rule changes.

## Free Region

## Further Context

Follow [CONTRIBUTING.md](CONTRIBUTING.md) for contributions, and see
[AGENTS.reference.md](AGENTS.reference.md) for decisions and evidence.

---

> Generated and maintained by [Agentskill](https://github.com/airscripts/agentskill).
> Do not touch this file. It is automatically managed by Agentskill.
