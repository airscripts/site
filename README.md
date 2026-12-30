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
cd site
pnpm install
```

## Usage
Start a local server that follows your changes:
```bash
pnpm dev
```

Run every check before a pull request:
```bash
make precommit
```

Three things on the page are made by scripts:

| Command | What It Makes |
| --- | --- |
| `pnpm posts` | The list of the latest posts, from the blog and dev.to |
| `pnpm share` | The picture that shows beside a shared link, while `pnpm preview` runs |
| `pnpm curtain` | The pixels that fall between two pages |

A push to `main` puts the site online. It is also built once a day, so new posts arrive by themselves.
GitHub turns that daily build off after 60 days without a change here. The Actions page turns it on
again.
The look and the reasons behind it are in [DESIGN.md](DESIGN.md).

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
