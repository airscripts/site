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
    text: "I lead the technical direction and stay close to the code. We build AI-powered deception and autonomous security platforms, for cloud, web, IoT and on-premise environments.",
    link: { name: "Visit Beelzebub", url: "https://beelzebub.ai" },
  },
  {
    sign: "10+",
    title: "Years As A Freelancer",
    text: "Terminal tools, web apps, infrastructure and developer tooling. I take an idea seriously, say what I think of it, and bring it to the ground.",
  },
  {
    sign: "9",
    title: "Years In Companies",
    text: "From a very small software house to startups, where one shapes the whole product and not only a part of it.",
  },
];
