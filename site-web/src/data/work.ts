/** What the work is made of, each with the few letters that say it at a glance. */
export interface Role {
  sign: string;
  title: string;
  text: string;
  link?: { name: string; url: string };
}

export const roles: readonly Role[] = [
  {
    sign: "CTO",
    title: "At Beelzebub",
    text: "I lead the technical direction of AI-powered deception and autonomous security platforms. I built a software factory, and with it the team ships ten times more than before.",
    link: { name: "Visit Beelzebub", url: "https://beelzebub.ai" },
  },
  {
    sign: "10+",
    title: "Years Of Experience",
    text: "I began as a software engineer, and I am an AI engineer today. Along the way I built more than 15 complex systems for clients, from the first sketch to production.",
  },
  {
    sign: "S-XL",
    title: "Teams Of Every Size",
    text: "From a very small software house to fairly large scale-ups. I joined hlpy early, for example, and helped it grow across several countries.",
  },
];
