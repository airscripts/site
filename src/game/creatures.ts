import { BOSSES } from "./bosses";
import { GUESTS } from "./happenings";

/** One line for each animal that one can meet. The first six wait for Pyro as bosses. */
export const CREATURES = {
  ptera: {
    name: BOSSES.ptera.title,
    kind: "Pteranodon",
    text: "Six meters from wing to wing, and not one tooth.",
  },
  spino: {
    name: BOSSES.spino.title,
    kind: "Spinosaurus",
    text: "Longer than King Rex, and fond of fish.",
  },
  anky: {
    name: BOSSES.anky.title,
    kind: "Ankylosaurus",
    text: "The club on its tail could break bones.",
  },
  trike: {
    name: BOSSES.trike.title,
    kind: "Triceratops",
    text: "Its skull alone was longer than most people are tall.",
  },
  magma: {
    name: BOSSES.magma.title,
    kind: "Unknown",
    text: "No museum has one. The floor would melt.",
  },
  rex: {
    name: BOSSES.rex.title,
    kind: "Tyrannosaurus",
    text: "A mighty bite, and very short arms. Do not mention them.",
  },
  ptero: {
    name: "Ptero",
    kind: "Pterosaur",
    text: "No dinosaur, only a cousin. Duck.",
  },
  chick: {
    name: "Chick",
    kind: "Pyroraptor",
    text: "Five minutes old, and it follows whoever runs first.",
  },
  golden: {
    name: GUESTS.golden.title.replace("!", ""),
    kind: "Pterosaur, Polished",
    text: "It knows what it is worth, so it never lands.",
  },
  chicken: {
    name: "Chicken",
    kind: "Living Dinosaur",
    text: "Your great-grandchild. Birds are the dinosaurs that stayed.",
  },
  visitor: {
    name: "Visitor",
    kind: "Not From Here",
    text: "It came for the fossils, and was a little early.",
  },
  pyro: {
    name: "Pyro",
    kind: "Pyroraptor",
    text: "The name means fire thief. The first bones were found after a forest fire.",
  },
} as const;

export type Creature = keyof typeof CREATURES;

export const CREATURE_NAMES = Object.keys(CREATURES) as Creature[];
