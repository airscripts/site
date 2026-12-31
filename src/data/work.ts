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
    text: "I lead the technical direction and stay close to the code. We build AI-powered deception and autonomous security platforms.",
    link: { name: "Visit Beelzebub", url: "https://beelzebub.ai" },
  },
  {
    sign: "10+",
    title: "Years Of Experience",
    text: "As a software engineer for clients and in companies, from the first sketch to what runs in production. What was agreed gets written down.",
  },
  {
    sign: "S-XL",
    title: "Teams Of Every Size",
    text: "From a very small software house to startups, and up to fairly large scale-ups. I shape the whole product, not one corner of it.",
  },
];
