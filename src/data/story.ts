/** The chapters of the story, told while the raptor grows. */
export interface Chapter {
  title: string;
  text: string;
  aside: string;
}

export const chapters: readonly Chapter[] = [
  {
    title: "Born In Puglia",
    text: "I grew up near Bari, in the south of Italy, with dinosaurs in my head. Jurassic Park started it. Then came every film I could find, and the books of Michael Crichton.",
    aside: "The egg is warm. Nobody has read the manual.",
  },
  {
    title: "The First Screen",
    text: "My first console was the very first PlayStation. There I met Tomb Raider, and Final Fantasy VIII, which I felt: Squall was as introverted as I am.",
    aside: "Please insert disc 2.",
  },
  {
    title: "A Direction At Eight",
    text: "On the computer at home I wrote small batch files and my first Hello World. I was about eight, and I knew. For a shy kid it was a happy corner, and a way to say things.",
    aside: "First output: a crack. Exit code 0.",
  },
  {
    title: "First Steps",
    text: "I studied computer science at school and at university. Python came first, with a race between turtles and a script that looked for the space station. Curiosity did the rest.",
    aside: "Pyro is chasing a bug. The bug is winning.",
  },
  {
    title: "Seated In The Air",
    text: "I trained calisthenics, and a friend said that in an L-sit on the rings I looked seated in the air. Air Sit became Airscript when I added the other thing I love: code.",
    aside: "No wings were needed for this name.",
  },
  {
    title: "The Leap",
    text: "Showing my code meant showing myself, and I was afraid of being judged. In 2019 I published Archnet, a tiny network tool. Nothing bad happened, so I never stopped.",
    aside: "Pyroraptors could not fly. Nobody has told this one.",
  },
  {
    title: "Then It Took Off",
    text: "Awesome Steam Deck began as one list, and hundreds of people have starred it. It taught me that a good project also has to be found, or nobody knows it exists.",
    aside: "It is called the snowball effect. Pyro prefers lava.",
  },
  {
    title: "Fully Feathered",
    text: "Today I'm CTO at Beelzebub, where we build AI-powered deception and autonomous security platforms. I have been a freelancer for over ten years, and I still study every day.",
    aside: "Still a fire thief. Now with a changelog.",
  },
  {
    title: "Away From The Screen",
    text: "I have volunteered with Plastic Free for years. I train, I love turtles, and I love my family more. The planet needs help that no code can give.",
    aside: "The turtle is not late. It is on turtle time.",
  },
  {
    title: "Dreams Unlocked",
    text: "Krabb is the kind of project I could never build alone in my free time. One day I want its lab to belong to its community. Open source is the most honest way I know to make software.",
    aside: "Next in the queue: video games, and books.",
  },
  {
    title: "The Next Egg",
    text: "I try to leave the world better than I found it. This egg is what comes after me.",
    aside: "Something is moving in there.",
  },
];
