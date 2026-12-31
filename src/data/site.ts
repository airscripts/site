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
  work: "By day I set honey pots for people who break into networks. The rest of my work begins with an idea and ends with something people use.",
  game: "The volcano woke up, and Pyro carries the last egg. Run through seven lands, get past six bosses, and stay ahead of the lava. One thumb is enough.",
  contact:
    "Write to me about freelance work, advice, or just to say hello. Put the word in your message, so I know you made it this far.",
  image: "/images/share.png",
  imageText: "Hey there! Pyro, a pink pyroraptor, stands in front of a volcano at sunrise.",
} as const;

export const navigation = [
  { name: "Story", href: "/story/" },
  { name: "Projects", href: "/#projects" },
  { name: "Services", href: "/#services" },
  { name: "Writing", href: "/#writing" },
  { name: "Contact", href: "/#contact" },
  { name: "Game", href: "/game/" },
  { name: "Terminal", href: "/terminal/" },
] as const;
