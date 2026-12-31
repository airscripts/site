# Site
The personal site of Airscript: who I am, what I build and write, a story that hatches, and Pyro the
pyroraptor. It lives at https://www.airscript.it.

## Contents
- [Installation](#installation)
- [Usage](#usage)
- [Resources](#resources)
- [Contributing](#contributing)
- [Support](#support)
- [License](#license)

## Installation
Follow the steps below to make use of Site.

Clone this repository and install its packages with Node.js 24 and pnpm:
```bash
git clone https://github.com/airscripts/site.git
cd site/site-web
pnpm install
```

## Usage
Start a local server that follows your changes:
```bash
pnpm dev
```

Run every check before a pull request, from the root of the repository:
```bash
make precommit
```

| Folder | Holds |
| --- | --- |
| [`site-web/`](site-web/README.md) | The site itself, with its tests and its tools |
| [`site-assets/`](site-assets/README.md) | The logo, in color, black, and white |
| [`site-handbook/`](site-handbook/README.md) | How it is built, changed, and put online |

A push to `main` puts the site online.
[PRODUCT.md](PRODUCT.md) says what it stands for, [DESIGN.md](DESIGN.md) how it looks and why, and
[COPYWRITING.md](COPYWRITING.md) how it speaks.

## Resources
- Astro: https://astro.build

## Contributing
Contributions and suggestions about how to improve this project are welcome!
Please follow [our contribution guidelines](https://github.com/airscripts/site/blob/main/CONTRIBUTING.md).

## Support
If you want to support my work you can do it by following me, leaving a star, sharing my projects or also donating at the links below.  
Choose what you find more suitable for you:  

<a href="https://sponsor.airscript.it" target="blank">
  <img src="https://raw.githubusercontent.com/airscripts/assets/main/images/github-sponsors.svg" alt="GitHub Sponsors" width="30px" />
</a>&nbsp;
<a href="https://kofi.airscript.it" target="blank">
  <img src="https://raw.githubusercontent.com/airscripts/assets/main/images/kofi.svg" alt="Kofi" width="30px" />
</a>

## License  
This repository is licensed under [MIT License](https://github.com/airscripts/site/blob/main/LICENSE).
