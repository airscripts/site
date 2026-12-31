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
| `airscript-portrait` | Francesco in pixels, where people want to see a face (PNG only) |
| `airscript-app-icon` | Icons on phones, and the corner of shared pictures |
| `airscript-favicon` | 32 pixels and less. It has fewer cuts, so it stays clear |

Change a source by hand, then run `pnpm icons` in `site-web/`. It makes the PNG files and every icon of
the site.
