/** The projects on the home page, the most important one first. */
export interface Project {
  name: string;
  text: string;
  note: string;
  url: string;
}

export const projects: readonly Project[] = [
  {
    name: "Krabb",
    text: "A free, open-source agent OS and runtime you host yourself.",
    note: "Rust",
    url: "https://github.com/krabblab/krabb",
  },
  {
    name: "Keela",
    text: "The language to declare, install and ship AI agents.",
    note: "Rust",
    url: "https://github.com/krabblab/keela",
  },
  {
    name: "Awesome Steam Deck",
    text: "A curated list of Steam Deck software and resources.",
    note: "786 stars",
    url: "https://github.com/airscripts/awesome-steam-deck",
  },
  {
    name: "Agentskill",
    text: "Turns any codebase into a playbook coding agents can follow.",
    note: "Rust",
    url: "https://github.com/airscripts/agentskill",
  },
  {
    name: "Gitfleet",
    text: "Commands every repository as one fleet.",
    note: "Rust",
    url: "https://github.com/airscripts/gitfleet",
  },
  {
    name: "LGTM",
    text: "Because code review deserves more vocabulary.",
    note: "TypeScript",
    url: "https://github.com/airscripts/lgtm",
  },
];
