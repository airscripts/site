/** The name, the greeting, and where the pages are. */
export const site = {
  title: "Airscript",
  description: "Hey there! I'm Francesco known as Airscript on the web.",
  greeting: "Hey there!",
  introduction: "I'm Francesco known as Airscript on the web.",
  about:
    "I share happiness through code. I'm CTO at Beelzebub, a freelance software engineer, and I have a soft spot for dinosaurs.",
  work: "I'm CTO at Beelzebub, where we build AI-powered deception and autonomous security platforms. I shape the technical side, with bold opinions and a lot of study behind them. Beside that, I have worked as a freelance software engineer for more than ten years.",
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
] as const;
