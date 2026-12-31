# Site Assets

The logo of Airscript. `brand/svg/` holds the sources and `brand/png/` the raster exports, 1024 pixels
wide. [DESIGN.md](../DESIGN.md#logo) says how to use it.

| File | Use It For |
| --- | --- |
| `airscript-mark` | The logo in the colors of dawn, on white or on a dark ground |
| `airscript-mark-black` | Places that allow one color, on a light ground |
| `airscript-mark-white` | Places that allow one color, on a dark ground |
| `airscript-avatar-night` | A profile picture, also where it is cut into a circle |
| `airscript-avatar-day` | The same on white |
| `airscript-avatar-black` | A neutral profile picture, white on black |
| `airscript-avatar-white` | The same, black on white |
| `airscript-app-icon` | Icons on phones, and the corner of shared pictures |
| `airscript-favicon` | 32 pixels and less. It has fewer cuts, so it stays clear |

`brand/png/airscript-cover.png` is the cover of the repository: the picture at the top of its README, and
the one that GitHub shows beside a link, 1280 by 640 pixels. `pnpm share` takes it from the home page.

`brand/png/airscript-portrait.png` is the avatar in the colors of dawn, four times as large as
`site-web/public/images/portrait.png`. It has no SVG, and no command makes it.

Change a source by hand, then run `pnpm icons` in `site-web/`. It makes the PNG files and every icon of
the site.
