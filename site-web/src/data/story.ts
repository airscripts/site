/** The chapters of the story, told while the raptor grows. */
export interface Chapter {
  title: string;
  text: string;
  aside: string;
}

export const chapters: readonly Chapter[] = [
  {
    title: "Born In Puglia",
    text: "My story starts near Bari, in the south of Italy. I was a kid who loved dinosaurs. I watched every dinosaur film I could find, Jurassic Park above all, and I read the books of Michael Crichton.",
    aside: "The egg is warm. Nobody has read the manual.",
  },
  {
    title: "The First Screen",
    text: "Then came video games, with the very first PlayStation. Final Fantasy VIII became my favorite. Its hero, Squall, is an introvert, and so am I.",
    aside: "Please insert disc 2.",
  },
  {
    title: "A Direction At Eight",
    text: "Next was the computer itself. At about eight I wrote small Windows scripts and my first Hello World. I was a shy kid, and programming gave me a way to express myself. I knew this was my direction.",
    aside: "First output: a crack. Exit code 0.",
  },
  {
    title: "First Steps",
    text: "So I followed it. I studied computer science in high school and at university, and I learned Python with an online course. My first programs were small: a race between turtles, and a tracker for the space station.",
    aside: "Pyro is chasing a bug. The bug is winning.",
  },
  {
    title: "Seated In The Air",
    text: "I used to train calisthenics. In one exercise, the L-sit, you hold yourself up on two rings with your legs straight out in front of you. A friend said I looked like I was sitting in the air, so I called myself Airsit. Later I worked with JavaScript, and Airsit became Airscript.",
    aside: "No wings were needed for this name.",
  },
  {
    title: "The Leap",
    text: "Now I had a name, but I was afraid to share my code and be judged for it. In 2019 I did it anyway, with my first open source project: Archnet, a small tool that shows your public IP address. Nothing bad happened, so I kept going.",
    aside: "Pyroraptors could not fly. Nobody has told this one.",
  },
  {
    title: "Then It Took Off",
    text: "One of my next open source projects was Awesome Steam Deck, a list of software and resources for the Steam Deck console. Hundreds of people starred it on GitHub. It taught me that a good project also has to be made known.",
    aside: "It is called the snowball effect. Pyro prefers lava.",
  },
  {
    title: "Fully Feathered",
    text: "While I built those projects, I also built my career: over a decade as a software engineer, for clients and in companies. Today I am an AI engineer and the CTO of Beelzebub, where we build AI-powered deception and autonomous security platforms.",
    aside: "Still a fire thief. Now with a changelog.",
  },
  {
    title: "Away From The Screen",
    text: "There is a life beside work, too. For many years I have volunteered with Plastic Free, an association that fights plastic pollution. I train, I love turtles, and I love my family even more.",
    aside: "The turtle is not late. It is on turtle time.",
  },
  {
    title: "Here And Now",
    text: "These days I build what was out of my reach for years. AI made big projects possible, even in my free time: open source tools, this site, and the game in it. I share them because open source is the most honest way I know to make software.",
    aside: "Next in the queue: more games, and books.",
  },
  {
    title: "The Next Egg",
    text: "From a kid who loved dinosaurs to today, one thing stayed: I want to leave the world better than I found it. This egg is what comes after me.",
    aside: "Something is moving in there. Life finds a way.",
  },
];
