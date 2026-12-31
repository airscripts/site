/** The name, the greeting, and where the pages are. */
export const site = {
  title: "Airscript",
  description: "Hey there! I'm Francesco known as Airscript on the web.",
  greeting: "Hey there!",
  introduction: "I'm Francesco known as Airscript on the web.",
  about:
    "I share happiness through code. I'm CTO at Beelzebub, a freelance software engineer, and I have a soft spot for dinosaurs.",
  headline: "CTO And Freelance Software Engineer",
  summary:
    "I'm Francesco, known as Airscript on the web: CTO at Beelzebub, freelance software engineer, and author of open source projects such as Krabb and Keela.",
  work: "I turn ideas into software that people use. My ground is security, AI agents, infrastructure, and tools for developers.",
  game: "The volcano woke up, and Pyro carries the last egg. Run through seven lands, get past six bosses, and stay ahead of the lava. One thumb is enough.",
  play: "My first console was the very first PlayStation, and the characters of Final Fantasy never left me. Code became my way to be creative, and I always wanted to make a game. Here it is: the volcano woke up, and Pyro carries the last egg.",
  contact:
    "Write to me about freelance work, advice, or just to say hello. Put the word in your message, so I know you made it this far.",
  image: "/images/share.png",
  imageText: "Hey there! Pyro, a pink pyroraptor, stands in front of a volcano at sunrise.",
} as const;

export const navigation = [
  { name: "Story", href: "/story/", sign: "egg" },
  { name: "Projects", href: "/#projects", sign: "gears" },
  { name: "Services", href: "/#services", sign: "compass" },
  { name: "Writing", href: "/#writing", sign: "feather" },
  { name: "Contact", href: "/#contact", sign: "letter" },
  { name: "Game", href: "/game/", sign: "pad" },
] as const;
