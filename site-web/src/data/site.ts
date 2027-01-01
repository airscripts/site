/** The name, the greeting, and where the pages are. */
export const site = {
  title: "Airscript",
  description: "Hey there! I'm Francesco known as Airscript on the web.",
  greeting: "Hey there!",
  introduction: "I'm Francesco known as Airscript on the web.",
  about:
    "I share happiness through code. I'm an AI engineer, the CTO of Beelzebub, and I have a soft spot for dinosaurs.",
  headline: "CTO and AI Engineer",
  summary:
    "I'm Francesco, known as Airscript on the web: CTO at Beelzebub, AI engineer, and author of open source projects such as Krabb and Keela.",
  work: "I turn ideas into software that people use. My ground is security, AI agents, infrastructure, and tools for developers.",
  game: "The volcano woke up, and Pyro carries the last egg. Run through seven lands, get past six bosses, and stay ahead of the lava. One thumb is enough.",
  play: "I grew up with the first PlayStation, and always wanted to make a game. Here it is: help Pyro save the last egg.",
  contact:
    'Tell me about your idea, ask for advice, or just say hello. Put the word "dinosaur" in your message, so I know you made it this far.',
} as const;

/** The pictures beside a shared link, made by `pnpm share`, with what one sees in each. */
export const pictures = {
  home: "Hey there! Pyro, a pink pyroraptor, stands in front of a volcano at sunrise.",
  about: "About Me. Pyro roars in front of a volcano at sunrise.",
  story: "My Story, from an egg to today. Pyro stands beside a nest with an egg.",
  game: "Pyro Run. Pyro runs through a valley at sunrise, with a volcano behind it.",
  terminal: "Terminal. A field to ask anything, with commands to tap above it.",
} as const;

export type Picture = keyof typeof pictures;

export const pictureUrl = (picture: Picture, home?: URL) =>
  new URL(`/images/share/${picture}.png`, home).href;

export const navigation = [
  { name: "Story", href: "/story/", sign: "egg" },
  { name: "Projects", href: "/#projects", sign: "gears" },
  { name: "Services", href: "/#services", sign: "compass" },
  { name: "Writing", href: "/#writing", sign: "feather" },
  { name: "Contact", href: "/#contact", sign: "letter" },
  { name: "Game", href: "/game/", sign: "pad" },
] as const;
