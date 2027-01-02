# Changelog

All notable changes to the site are documented here using
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.6.0] - 2027-01-02

### Changed

- The drawings belong to the world of Pyro: signs in a stone, an idea to share, rocks that stand calmly, a basket of twigs, and a way across a river for the work.
- The services have signs of stone, amber, and shell.
- The titles of cards and lists on the pages are in the pixel font, like the large ones.
- Labels, buttons, and dates are in JetBrains Mono, which is narrower and as tall as the text beside it.

### Fixed

- In the game the legs of Pyro never stand still while it grows or a power changes how it looks, and the new look
  shows within a second on slow phones, too.
- No strip of grass runs through the earth that Pyro throws up while it digs.
- The gamepad in the menu is no longer cut off at its sides.
- A long riddle in the terminal fits above the keyboard of a phone that lies on its side.

## [2.5.0] - 2027-01-01

### Added

- A page about me that one reads in a minute, at `/about/`. The story leads there, and back.

### Changed

- What one touches goes down a little, in place of the colored box that browsers lay over it.

## [2.4.1] - 2027-01-01

### Changed

- The installed app is called Airscript Site, next to Airscript Links.

### Fixed

- A tap on the sound of Pyro Run right after the page opens is no longer lost on phones.
- The version in the footer is wide enough for a finger, whatever its numbers are.

## [2.4.0] - 2027-01-01

### Added

- A main menu for Pyro Run that stands on the landscape itself, as in a video game: three ways to run with what one
  reached in each, six tiles with drawings, and a calm tune when the music is on.
- A way back to the main menu from a pause and from each result. What a run brought is kept.
- The arrow keys walk through the menus of the game.
- A QR code of [Links](https://links.airscript.it) in the colors of the dawn: in the footer, and in the terminal
  with `qr`.

### Changed

- The buttons to jump and duck show only during a run.
- What the keys do stands below the main menu, and in more detail in the Field Guide.

### Removed

- Linktree from the profiles, because the footer already lists each of them.

## [2.3.0] - 2027-01-01

### Added

- The version of the site in the footer, which leads to its release notes.

### Changed

- The last line of each chapter in the story stands in a box of its own and is written letter by letter, as in
  an old role-playing game.

## [2.2.0] - 2027-01-01

### Added

- A button in the footer that installs the site, where the browser can do that.
- Pictures of the site in the dialog that installs it.

## [2.1.0] - 2027-01-01

### Added

- The site can be installed like an app, on a phone and on a computer.
- Every page, the terminal, and the game work without a connection after one visit.

## [2.0.1] - 2027-01-01

### Changed

- The game and every scene are drawn as often as the screen can show them, up to about 120 times a second, and slower devices get an even 60 or 30.
- The terminal says in plain words who Airscript is, and its tables are larger and easier to read.

### Fixed

- The game no longer stutters: animals are painted ahead of time, and only the part of the land that comes into sight is painted anew.
- Everything moves by the same way in every picture, and smoke, sparks, and flames are no faster on a faster screen.

## [2.0.0] - 2026-12-31

### Added

- Pyro, a pyroraptor, in a landscape that moves, by day and by night.
- The story in steps, from an egg to today.
- Pyro Run at `/game`: seven lands and six bosses, trophies, a soundtrack, a shop, and a leaderboard.
- A story to play in six chapters, up to the nest where the last egg hatches, with feathers to collect, a field guide, and keepsakes.
- A terminal over the whole screen that answers questions about the site, with secret commands behind riddles.
- Things to find for those who look around, and a count of what was found.
- Services, values, common questions, every profile, and three ways to write, with an address that spam does not find.
- The latest posts of the blog and dev.to, which arrive by themselves.
- The Plume, a new logo, with icons, a picture beside every shared link, and pointers in the colors of dawn.
- A sitemap, facts, and `llms.txt` for search engines and assistants.
- A handbook that explains how the site is built, and a cover for the repository.

### Changed

- The site is built with Astro, in a new pixel look.
- The repository is sorted into `site-web`, `site-assets`, and `site-handbook`.
- Checks, builds, tests, and deployments run in workflows of their own.

## [1.1.0] - 2026-12-19

### Added

- A new avatar on the homepage, a new favicon, and a new picture beside shared links.

### Changed

- GitHub Actions deploys the site to Cloudflare Pages.
- The about page shows the current role and projects.
- The repository is called `site`.

### Removed

- CircleCI and the deployment to Vercel.

## [1.0.0] - 2023-08-12

### Added

- The homepage of the site.

[Unreleased]: https://github.com/airscripts/site/compare/v2.5.0...HEAD
[2.5.0]: https://github.com/airscripts/site/compare/v2.4.1...v2.5.0
[2.4.1]: https://github.com/airscripts/site/compare/v2.4.0...v2.4.1
[2.4.0]: https://github.com/airscripts/site/compare/v2.3.0...v2.4.0
[2.3.0]: https://github.com/airscripts/site/compare/v2.2.0...v2.3.0
[2.2.0]: https://github.com/airscripts/site/compare/v2.1.0...v2.2.0
[2.1.0]: https://github.com/airscripts/site/compare/v2.0.1...v2.1.0
[2.0.1]: https://github.com/airscripts/site/compare/v2.0.0...v2.0.1
[2.0.0]: https://github.com/airscripts/site/compare/v1.1.0...v2.0.0
[1.1.0]: https://github.com/airscripts/site/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/airscripts/site/commits/v1.0.0
