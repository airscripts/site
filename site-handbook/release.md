# Release

## Put It Online

Only a version goes online. Pull requests and `main` are checked, built, and tested, so merging is safe and
changes nothing that people see.

1. On `main`, [CHANGELOG.md](../CHANGELOG.md) has an entry for the version, and `site-web/package.json` has
   the same number.
2. Tag that commit with the number alone, and push the tag: `git tag 2.0.1 && git push origin 2.0.1`.
3. The tag is built and tested once more, and the tested files go to Cloudflare Pages.
4. Make a release on GitHub from the tag.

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

`.github/scripts/version.sh` finds the commit of a version, and refuses one that is not on `main`.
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

Run the Release workflow by hand with the version before, such as `2.0.0`. Then fix the mistake on `main` and
tag a new version soon, because the next daily build brings the newest version back.

When it has to be quicker, choose an earlier deployment on the Cloudflare Pages dashboard and roll back to
it. The same daily build ends that, too.

## Versions

A version is a number such as `2.0.1`, without a letter before it. Addresses that were online once keep working, through `public/_redirects`.
