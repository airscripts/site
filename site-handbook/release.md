# Release

## Put It Online

A push to `main` builds the site, tests it, and puts the tested files on Cloudflare Pages. Pull requests
are checked in the same way and never put online.

The site is also built once a day, so new posts arrive by themselves. GitHub turns that off after 60 days
without a change in the repository, and the Actions page turns it on again.

The workflow needs two secrets of the repository: `CLOUDFLARE_API_TOKEN`, which may only edit Pages, and
`CLOUDFLARE_ACCOUNT_ID`.

## Look After It

1. Open https://www.airscript.it by day and by night, on a phone and on a desktop.
2. Open `/robots.txt`, `/sitemap-index.xml`, and `/llms.txt`.
3. Share a link in a private chat, and look at its picture. Other sites keep an old picture for some time.

## Go Back

Revert the commit on `main`, which builds the state before. When it has to be quick, choose an earlier
deployment on the Cloudflare Pages dashboard and roll back to it, then revert the commit too, because the
next daily build would bring the mistake back.

## Versions

A version gets an entry in [CHANGELOG.md](../CHANGELOG.md), and `site-web/package.json` has the same
number. Addresses that were online once keep working, through `public/_redirects`.
