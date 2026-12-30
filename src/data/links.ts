/** Every profile on the web. GitHub and Reddit spell the name with an s. */
export interface Link {
  name: string;
  handle: string;
  url: string;
}

export const links: readonly Link[] = [
  { name: "GitHub", handle: "airscripts", url: "https://github.com/airscripts" },
  { name: "LinkedIn", handle: "airscript", url: "https://www.linkedin.com/in/airscript" },
  { name: "X", handle: "airscript", url: "https://x.com/airscript" },
  { name: "Telegram", handle: "airscript", url: "https://t.me/airscript" },
  {
    name: "Hacker News",
    handle: "Airscript",
    url: "https://news.ycombinator.com/user?id=Airscript",
  },
  { name: "dev.to", handle: "airscript", url: "https://dev.to/airscript" },
  { name: "Blog", handle: "airscript.it", url: "https://blog.airscript.it" },
  { name: "Linktree", handle: "airscript", url: "https://linktr.ee/airscript" },
  { name: "Sponsors", handle: "airscripts", url: "https://github.com/sponsors/airscripts" },
  { name: "Ko-fi", handle: "airscript", url: "https://ko-fi.com/airscript" },
  { name: "Reddit", handle: "airscripts", url: "https://www.reddit.com/user/airscripts" },
  { name: "Krabb Lab", handle: "krabblab", url: "https://github.com/krabblab" },
];
