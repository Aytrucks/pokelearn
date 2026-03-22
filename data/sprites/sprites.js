/**
 * sprites.js
 * -----------
 * Utility for accessing Gen 5 (Black & White) animated Pokemon sprites
 * hosted on the PokeAPI sprites GitHub repository.
 *
 * All sprites are served directly from raw GitHub URLs — no cloning needed.
 *
 * Base path:
 *   sprites/pokemon/versions/generation-v/black-white/animated/
 *
 * Variants available:
 *   front         → /{id}.gif          (default)
 *   back          → /back/{id}.gif
 *   shiny         → /shiny/{id}.gif
 *   shiny back    → /shiny/back/{id}.gif
 *   female        → /female/{id}.gif
 *   shiny female  → /shiny/female/{id}.gif
 */

const SPRITE_BASE_URL =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated";

// ---------------------------------------------------------------------------
// Sprite variant constants
// ---------------------------------------------------------------------------
export const SpriteVariant = {
  FRONT: "front",
  BACK: "back",
  SHINY: "shiny",
  SHINY_BACK: "shiny_back",
  FEMALE: "female",
  SHINY_FEMALE: "shiny_female",
};

// ---------------------------------------------------------------------------
// Core URL builder
// ---------------------------------------------------------------------------

/**
 * Returns the animated GIF URL for a Pokemon by its national Pokedex ID.
 *
 * @param {number} id       - National Pokedex number (e.g. 7 for Squirtle)
 * @param {string} variant  - One of the SpriteVariant values (default: "front")
 * @returns {string}        - Full raw GitHub URL to the animated GIF
 */
export function getSpriteUrl(id, variant = SpriteVariant.FRONT) {
  if (!Number.isInteger(id) || id < 1) {
    throw new Error(`Invalid Pokemon ID: ${id}. Must be a positive integer.`);
  }

  switch (variant) {
    case SpriteVariant.FRONT:
      return `${SPRITE_BASE_URL}/${id}.gif`;
    case SpriteVariant.BACK:
      return `${SPRITE_BASE_URL}/back/${id}.gif`;
    case SpriteVariant.SHINY:
      return `${SPRITE_BASE_URL}/shiny/${id}.gif`;
    case SpriteVariant.SHINY_BACK:
      return `${SPRITE_BASE_URL}/shiny/back/${id}.gif`;
    case SpriteVariant.FEMALE:
      return `${SPRITE_BASE_URL}/female/${id}.gif`;
    case SpriteVariant.SHINY_FEMALE:
      return `${SPRITE_BASE_URL}/shiny/female/${id}.gif`;
    default:
      throw new Error(
        `Unknown sprite variant: "${variant}". Use a SpriteVariant constant.`,
      );
  }
}

/**
 * Returns all available sprite variant URLs for a given Pokemon ID.
 *
 * @param {number} id - National Pokedex number
 * @returns {Object}  - Map of variant name → URL
 */
export function getAllSpriteUrls(id) {
  return Object.fromEntries(
    Object.values(SpriteVariant).map((variant) => [
      variant,
      getSpriteUrl(id, variant),
    ]),
  );
}

// ---------------------------------------------------------------------------
// Professor Pokemon data
// ---------------------------------------------------------------------------
// Each professor is a Pokemon character used as a subject tutor in PokéProf.
// Fields:
//   id          - National Pokedex number (used to build sprite URLs)
//   name        - Pokemon name
//   professor   - In-app professor title
//   subject     - The math subject they teach
//   description - Short flavour bio shown on the professor select screen
//   type        - Pokemon type (used for UI accent colour theming)
//   sprites     - Pre-built sprite URL map for all variants

export const PROFESSORS = [
  {
    id: 1,
    name: "Bulbasaur",
    professor: "Prof. Bulbasaur",
    subject: "Functions & Pre-Calculus",
    description:
      "A gentle grower who believes every function is just a seed waiting to bloom. Teaches inputs, outputs, and the berry machine model.",
    type: "grass",
    sprites: getAllSpriteUrls(1),
  },
  {
    id: 7,
    name: "Squirtle",
    professor: "Prof. Squirtle",
    subject: "Calculus",
    description:
      "As water flows and changes, so do functions. Prof. Squirtle guides you through derivatives, integrals, and the art of measuring change.",
    type: "water",
    sprites: getAllSpriteUrls(7),
  },
  {
    id: 25,
    name: "Pikachu",
    professor: "Prof. Pikachu",
    subject: "Statistics & Probability",
    description:
      "Quick, sharp, and full of surprises — just like randomness itself. Teaches distributions, inference, and why catching a Shiny is so hard.",
    type: "electric",
    sprites: getAllSpriteUrls(25),
  },
  {
    id: 63,
    name: "Abra",
    professor: "Prof. Abra",
    subject: "Linear Algebra",
    description:
      "A master of spatial warping. Prof. Abra explains vectors, matrices, and transformations through the lens of teleporting across the Pokemon map.",
    type: "psychic",
    sprites: getAllSpriteUrls(63),
  },
  {
    id: 65,
    name: "Alakazam",
    professor: "Prof. Alakazam",
    subject: "Proofs & Discrete Mathematics",
    description:
      "With an IQ of 5,000, Prof. Alakazam wields pure logic. Covers mathematical reasoning, set theory, induction, and combinatorics.",
    type: "psychic",
    sprites: getAllSpriteUrls(65),
  },
  {
    id: 143,
    name: "Snorlax",
    professor: "Prof. Snorlax",
    subject: "Differential Equations",
    description:
      "Even Snorlax eventually reaches equilibrium. Teaches ODEs, slope fields, and modelling real-world systems that settle into a steady state.",
    type: "normal",
    sprites: getAllSpriteUrls(143),
  },
];

// ---------------------------------------------------------------------------
// Lookup helpers
// ---------------------------------------------------------------------------

/**
 * Returns a professor entry by Pokemon name (case-insensitive).
 *
 * @param {string} name - e.g. "squirtle"
 * @returns {Object|undefined}
 */
export function getProfessorByName(name) {
  return PROFESSORS.find((p) => p.name.toLowerCase() === name.toLowerCase());
}

/**
 * Returns a professor entry by national Pokedex ID.
 *
 * @param {number} id - e.g. 7
 * @returns {Object|undefined}
 */
export function getProfessorById(id) {
  return PROFESSORS.find((p) => p.id === id);
}

/**
 * Returns a professor entry by subject (case-insensitive, partial match).
 *
 * @param {string} subject - e.g. "calculus"
 * @returns {Object|undefined}
 */
export function getProfessorBySubject(subject) {
  return PROFESSORS.find((p) =>
    p.subject.toLowerCase().includes(subject.toLowerCase()),
  );
}

// ---------------------------------------------------------------------------
// Item sprites
// ---------------------------------------------------------------------------
// Item sprites are static PNGs served from the PokeAPI sprites repository.
// Raw sprite size: 30×30 px — scale up with CSS image-rendering: pixelated.
//
// Base path:
//   sprites/items/

const ITEMS_BASE_URL =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items";

/**
 * Returns the raw GitHub URL for any item sprite by its PokeAPI slug.
 *
 * @param {string} slug - kebab-case item name, e.g. "pecha-berry"
 * @returns {string}
 */
export function getItemSpriteUrl(slug) {
  return `${ITEMS_BASE_URL}/${slug}.png`;
}

/**
 * Pre-built URLs for the three items used in the berry machine lesson.
 *
 * Pecha Berry  — lesson INPUT  (pink berry, represents x)
 * Oran Berry   — lesson OUTPUT (blue berry, represents f(x))
 * Dowsing Machine — the "function machine" black box
 */
export const LESSON_ITEMS = {
  pechaBerry: getItemSpriteUrl("pecha-berry"),
  oranBerry: getItemSpriteUrl("oran-berry"),
  dowsingMachine: getItemSpriteUrl("dowsing-machine"),
};
