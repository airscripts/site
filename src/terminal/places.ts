/** The sections of the home page, from the top to the end, as the terminal calls them. */
export const PLACES = [
  "home",
  "values",
  "projects",
  "work",
  "services",
  "game",
  "blog",
  "contact",
] as const;

export type Place = (typeof PLACES)[number];

/** Where each of them stands on the page. */
export const IDS: Record<Place, string> = {
  home: "home",
  values: "about",
  projects: "projects",
  work: "work",
  services: "services",
  game: "play",
  blog: "writing",
  contact: "contact",
};

export const isPlace = (name: string): name is Place => PLACES.some((place) => place === name);

export const placeOf = (id: string) => PLACES.find((place) => IDS[place] === id);

/** The path of PLACE, as a prompt shows it. */
export const pathOf = (place: Place) => (place === "home" ? "~" : `~/${place}`);

/** The place so many STEPS after PLACE, or nothing beyond the ends. */
export const besides = (place: Place, steps: number): Place | undefined =>
  PLACES[PLACES.indexOf(place) + steps];
