# Site Web

The site itself, built with Astro as static files: the home page, the story, the terminal, and the game.
Node.js and its packages live only in this folder. The [handbook](../site-handbook/README.md) explains how
it works.

```bash
pnpm install
pnpm dev
```

| Command | What It Does |
| --- | --- |
| `pnpm dev` | Serves the site and follows your changes |
| `pnpm build` | Builds the site into `dist/` |
| `pnpm preview` | Serves what was built |
| `pnpm verify` | Runs every check: format, lint, types, all tests, and the build |
| `pnpm posts` | Gets the list of the latest posts, from the blog and dev.to |
| `pnpm icons` | Makes every icon from the logo in `site-assets/` |
| `pnpm qr` | Draws the QR code of the page with all links |
| `pnpm share` | Takes the pictures beside shared links, while `pnpm preview` runs |
| `pnpm screens` | Takes the pictures of the dialog that installs the site, in the same way |
| `pnpm curtain` | Draws the pixels that fall between two pages |
