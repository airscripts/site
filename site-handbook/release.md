# Release

## Put It Online

Only a version goes online. Pull requests and `main` are checked, built, and tested, so merging is safe and
changes nothing that people see.

1. On `main`, [CHANGELOG.md](../CHANGELOG.md) has a section for the version with its date, and
   `site-web/package.json` has the same number. Otherwise the release stops before anything goes online.
2. Tag that commit with a `v` and the number, and push the tag: `git tag v2.0.1 && git push origin v2.0.1`.
3. The tag is built and tested once more, and the tested files go to Cloudflare Pages.
4. The section of the changelog becomes the release on GitHub.

Once a day the newest version is built again, so new posts arrive by themselves. What was merged after it
waits for the next tag. GitHub turns that off after 60 days without a change in the repository, and the
Actions page turns it on again.

`.github/workflows/main.yml` decides what runs for a change, and `release.yml` for a version. Each step has
a file of its own beside them:

| File | Does |
| --- | --- |
| `check.yml` | The format, lint, types, and unit tests |
| `build.yml` | Builds the site and tests what was built |
| `test.yml` | Tests the built files in a browser |
| `deploy.yml` | Puts the same files online, only for a version |

Releases run one after the other, and only the newest one waits. When a tag was cancelled that way, start its
run again.

`.github/scripts/version.sh` finds the commit of a version, and refuses one that is not on `main`.
`notes.sh` beside it takes the notes of a version out of the changelog.
Dependabot opens pull requests for packages each week and for actions each month.

What the first three need first is in `.github/actions/setup`. Actions are pinned to a commit, so nobody
can change them from outside.

The deployment needs two secrets of the repository: `CLOUDFLARE_API_TOKEN`, which may only edit Pages, and
`CLOUDFLARE_ACCOUNT_ID`.

## Look After It

1. Open https://www.airscript.it by day and by night, on a phone and on a desktop.
2. Open `/robots.txt`, `/sitemap-index.xml`, and `/llms.txt`.
3. Share a link in a private chat, and look at its picture. Other sites keep an old picture for some time.

## Go Back

Run the Release workflow by hand with the version before, `v2.0.0` or later. Then fix the mistake on `main` and
tag a new version before 05:17 UTC, when the daily build brings the newest version back. When that is too
soon, turn the Release workflow off on the Actions page until the new version is ready.

Browsers keep a saved copy of the site since 2.1.0. When that is what went wrong, going back does not remove
it: see how to switch it off in [Architecture](architecture.md#without-a-connection).

When it has to be quicker, choose an earlier deployment on the Cloudflare Pages dashboard and roll back to
it. The same daily build ends that, too.

## Versions

The changelog follows Keep a Changelog. A change that people notice gets a line under `Unreleased`, below
Added, Changed, Deprecated, Removed, Fixed, or Security, in words that a visitor understands. The pull
request that raises the version moves these lines into its section.

A version is a number such as 2.0.1, and its tag is `v2.0.1`. Addresses that were online once keep
working, through `public/_redirects`.
