/** All of my links on one page, for a profile or for somebody with a phone. */
export const LINKS = {
  url: "https://links.airscript.it",
  picture: { src: "/images/links-qr.svg", alt: "QR code of links.airscript.it", size: 148 },
} as const;

export interface Link {
  name: string;
  url: string;
  /** Whether it is a good place to write to me. All of them stand in the footer. */
  isDirect?: boolean;
}

/** Every profile on the web. GitHub and Reddit spell the name with an s. */
export const links: readonly Link[] = [
  { name: "GitHub", url: "https://github.com/airscripts" },
  {
    name: "LinkedIn",
    url: "https://www.linkedin.com/in/airscript",
    isDirect: true,
  },
  { name: "X", url: "https://x.com/airscript" },
  { name: "Telegram", url: "https://t.me/airscript", isDirect: true },
  {
    name: "Hacker News",
    url: "https://news.ycombinator.com/user?id=Airscript",
  },
  { name: "dev.to", url: "https://dev.to/airscript" },
  { name: "Blog", url: "https://blog.airscript.it" },
  { name: "Sponsors", url: "https://github.com/sponsors/airscripts" },
  { name: "Ko-fi", url: "https://ko-fi.com/airscript" },
  { name: "Reddit", url: "https://www.reddit.com/user/airscripts" },
];
