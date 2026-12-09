// A copy of mods/gnome-garden/gnomes.js: mods cannot import from another mod's folder.
// Keep the two the same, so a gnome looks alike in the garden, the headers and the sidebar.

export const ART = (file) => `mods/gnome-garden/art/${file}`;

export const STATE_WORDS = {
  working: "tending",
  blocked: "needs you",
  done: "harvest ready",
  idle: "napping",
};

// Layer names: match tools/make-art.mjs.
const HATS = ["red", "teal", "blue", "purple", "mustard", "orange", "pink", "forest"];
const TUNICS = ["moss", "bark", "slate", "spruce", "navy", "plum", "rust"];
const TOOLS = ["can", "shovel", "shears", "hoe", "rake"];

function hash(text) {
  let h = 2166136261;
  for (const ch of String(text)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return h >>> 0;
}

// A gnome's outfit is fixed for its terminal. Its tool is picked again each time it starts
// working (`since` changes with the status), so the same gnome switches tools between tasks.
export function lookOf(address, since) {
  const h = hash(address);
  return {
    hat: HATS[h % HATS.length],
    tunic: TUNICS[Math.floor(h / HATS.length) % TUNICS.length],
    tool: TOOLS[hash(`${address}:${since ?? 0}`) % TOOLS.length],
  };
}

// A space's vegetable follows its color (the sidebar's space menu); a gnome whose agent is
// done holds up its space's vegetable. Old-world vegetables only. Pass shared("space.colors").
export const VEGETABLES = { ansi6: "cabbage", ansi3: "carrot", ansi4: "turnip", ansi5: "beet", ansi2: "leek", ansi1: "radish" };
export function vegetableOf(space, colors) {
  return VEGETABLES[colors?.[space] ?? "ansi6"] ?? "carrot";
}

const NAMES = [
  "Thistle", "Bramble", "Pip", "Fennel", "Moss", "Clover", "Juniper", "Tansy",
  "Burdock", "Sorrel", "Nettle", "Basil", "Rue", "Yarrow", "Sage", "Chicory",
  "Parsnip", "Radish", "Tumble", "Wort", "Acorn", "Barley", "Hazel", "Quill",
];

// A stable name per terminal address, so a gnome keeps its name while its agent lives.
export function gnomeName(address) {
  let h = 2166136261;
  for (const ch of String(address)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return NAMES[(h >>> 0) % NAMES.length];
}
