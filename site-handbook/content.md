# Content

Every text lives in `site-web/src/data/`, and shows up wherever it is needed: on the home page, in the
terminal, and in `llms.txt`.

| To Change | Edit |
| --- | --- |
| The greeting, the summary, titles of the first page | `site.ts` |
| The page about me | `about.ts` |
| What I care about | `values.ts` |
| Projects, at most five on the home page | `projects.ts` |
| Work and services | `work.ts`, `services.ts` |
| Common questions | `faq.ts` |
| Profiles on other sites | `links.ts` |
| The chapters of the story | `story.ts` |

A chapter of the story belongs to a stage of the raptor in `src/story/`, so a new chapter also needs one
there.

## Posts

`posts.json` comes from the feeds of the blog and dev.to. `pnpm posts` updates it, and so does the daily
build. When a source does not answer, the posts that are online stay. Never edit the file by hand.

## Contact

`isDirect` in `links.ts` marks the profiles that stand under Contact. The email address is written
backwards in `src/lib/mail.ts`, so programs that collect addresses do not find it. A test fails when it
is readable in a page.

## Titles And Shared Pictures

The first page is "Airscript: CTO and AI Engineer", and every other one "Airscript | Story". A page gives
its title, a description, and the name of its picture to `layouts/Base.astro`.

The pictures lie in `public/images/share/`, and the cover of the repository in `site-assets/brand/png/`.
After a change of a title, the logo, or a landscape, take them again:

```bash
pnpm build
pnpm preview
```

`pnpm preview` keeps running, so take them in a second terminal with `pnpm share`.

`pictures` in `site.ts` says in words what each one shows.

## Logo

The sources lie in [`site-assets/`](../site-assets/README.md). `pnpm icons` makes every icon from them.

## QR Code

The code in the footer and in the terminal leads to https://links.airscript.it. `pnpm qr` draws it, and a browser
test reads it as a phone does. Another address needs new squares in `scripts/qr.ts`, made by any generator with
version 3 and level Q, and the same change in `linksPage` in `src/data/links.ts`.
