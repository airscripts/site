import { BOSSES } from "./bosses";
import { GUESTS } from "./happenings";

/** One line for each animal that one can meet, and a rumor until then. The first six wait for Pyro
 * as bosses. */
export const CREATURES = {
  ptera: {
    name: BOSSES.ptera.title,
    kind: "Pteranodon",
    text: "Six meters from wing to wing, and not one tooth.",
    rumor: "A shadow crosses the meadow, and something calls for its egg.",
  },
  spino: {
    name: BOSSES.spino.title,
    kind: "Spinosaurus",
    text: "Longer than King Rex, and fond of fish.",
    rumor: "The river is quiet. Too quiet, and it has a sail.",
  },
  anky: {
    name: BOSSES.anky.title,
    kind: "Ankylosaurus",
    text: "The club on its tail could break bones.",
    rumor: "The dunes shake, one heavy tail at a time.",
  },
  trike: {
    name: BOSSES.trike.title,
    kind: "Triceratops",
    text: "Its skull alone was longer than most people are tall.",
    rumor: "Three points come through the snow, all at once.",
  },
  magma: {
    name: BOSSES.magma.title,
    kind: "Unknown",
    text: "No museum has one. The floor would melt.",
    rumor: "Below the volcano, the floor has eyes.",
  },
  rex: {
    name: BOSSES.rex.title,
    kind: "Tyrannosaurus",
    text: "A mighty bite, and very short arms. Do not mention them.",
    rumor: "Water trembles in the footprints. Very large footprints.",
  },
  ptero: {
    name: "Ptero",
    kind: "Pterosaur",
    text: "No dinosaur, only a cousin. Duck.",
    rumor: "It flies at the height of your head.",
  },
  chick: {
    name: "Chick",
    kind: "Pyroraptor",
    text: "Five minutes old, and it follows whoever runs first.",
    rumor: "Something very small would follow you anywhere.",
  },
  golden: {
    name: GUESTS.golden.title.replace("!", ""),
    kind: "Pterosaur, Polished",
    text: "It knows what it is worth, so it never lands.",
    rumor: "Now and then the sky glitters, and is gone.",
  },
  chicken: {
    name: "Chicken",
    kind: "Living Dinosaur",
    text: "Your great-grandchild. Birds are the dinosaurs that stayed.",
    rumor: "It will cross your road. Nobody knows why.",
  },
  visitor: {
    name: "Visitor",
    kind: "Not From Here",
    text: "It came for the fossils, and was a little early.",
    rumor: "Lights without a sound, once in a great while.",
  },
  pyro: {
    name: "Pyro",
    kind: "Pyroraptor",
    text: "The name means fire thief. The first bones were found after a forest fire.",
    rumor: "",
  },
} as const;

export type Creature = keyof typeof CREATURES;

export const CREATURE_NAMES = Object.keys(CREATURES) as Creature[];
