/** What the work is made of, each with the few letters that say it at a glance. */
export interface Role {
  sign: string;
  title: string;
  text: string;
  link?: { name: string; url: string };
}

export const roles: readonly Role[] = [
  {
    sign: "30+",
    title: "Major Releases",
    text: "Shipped with my team at Beelzebub in six months. As the CTO I lead the technical direction and stay close to the code.",
    link: { name: "Visit Beelzebub", url: "https://beelzebub.ai" },
  },
  {
    sign: "10x",
    title: "Growth At hlpy",
    text: "I joined the startup early and helped it grow from under one million euros a year to tens of millions, in several countries.",
    link: { name: "Visit hlpy", url: "https://hlpy.co" },
  },
  {
    sign: "15+",
    title: "Systems For Clients",
    text: "Web apps, backends, and infrastructure in ten years, from the first sketch to what runs in production.",
  },
];
