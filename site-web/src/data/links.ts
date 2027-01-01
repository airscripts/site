/** All of my links on one page, for a profile or for somebody with a phone. The pictures hold its QR
 * code, 29 squares wide. */
export const linksPage = {
  url: "https://links.airscript.it",
  pictures: { day: "/images/links-qr-day.svg", night: "/images/links-qr-night.svg" },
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
