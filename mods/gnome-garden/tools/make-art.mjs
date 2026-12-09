// Draws every picture the Gnome Garden layout uses, as SVG, into ../art.
// Run after changing a color or a shape: node tools/make-art.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "art");
mkdirSync(out, { recursive: true });
const save = (name, w, h, body, viewBox = `0 0 ${w} ${h}`) =>
  writeFileSync(join(out, name),
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${viewBox}">${body}</svg>\n`);

const SKIN = "#f2c39b", NOSE = "#e8957a", BEARD = "#f3efe6", BEARD_LINE = "#cfc8b8";
const EYE = "#2b1d14", BOOT = "#5b3a24", BELT = "#3b2a1c", GOLD = "#e0b84a";
const WOOD = "#9a6b3e", METAL = "#a9b4bb", METAL_DARK = "#7d8a92";

// Gnomes are drawn in layers the mod stacks: a body in one of the tunics, a hat in one of
// the hat colors, and in front the hand with a tool. Keep these names in step with gnomes.js.
const HATS = {
  red: "#d9534f", teal: "#3a9a8f", blue: "#4a78c8", purple: "#9a6ad0",
  mustard: "#c8a23a", orange: "#e07b39", pink: "#d9668f", forest: "#3f8a3a",
};
const TUNICS = {
  moss: "#4f6d3a", bark: "#6b4f3a", slate: "#5a5f6a", spruce: "#3f6b6b",
  navy: "#3b4f7a", plum: "#6a3f5a", rust: "#8a4a32",
};

function shade(hex, f) {
  const n = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  return "#" + n.map(c => Math.max(0, Math.min(255, Math.round(c * f))).toString(16).padStart(2, "0")).join("");
}

// The tools, drawn in sprite space (64×80); the right hand holds them near (44, 50).
const TOOLS = {
  can: `
    <path d="M52 50 L62 41" stroke="${METAL_DARK}" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="62" cy="41" r="2.2" fill="${METAL_DARK}"/>
    <path d="M41 47 Q44 39 50 47" fill="none" stroke="${METAL_DARK}" stroke-width="2"/>
    <rect x="40" y="47" width="14" height="12" rx="2.5" fill="#8fa3b0"/>
    <rect x="40" y="47" width="14" height="3" rx="1.5" fill="#a9bcc8"/>`,
  shovel: `
    <path d="M47 26 L43 64" stroke="${WOOD}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M44.5 24 h6" stroke="${WOOD}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M38 63 L48 64 L46 74 L41 77 L37 72 Z" fill="${METAL}" stroke="${METAL_DARK}" stroke-width="1"/>`,
  // Blades together: the other half of a snip.
  shearsShut: `
    <path d="M44 50 L59 40" stroke="${METAL}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M44 50 L59.6 41.6" stroke="${METAL_DARK}" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="44" cy="50" r="2" fill="${GOLD}"/>
    <path d="M44 50 L39 56" stroke="#c8553d" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M44 50 L38.4 54.4" stroke="#c8553d" stroke-width="3.2" stroke-linecap="round"/>`,
  shears: `
    <path d="M44 50 L58 36" stroke="${METAL}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M44 50 L60 44" stroke="${METAL_DARK}" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="44" cy="50" r="2" fill="${GOLD}"/>
    <path d="M44 50 L40 57" stroke="#c8553d" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M44 50 L38 53" stroke="#c8553d" stroke-width="3.2" stroke-linecap="round"/>`,
  hoe: `
    <path d="M50 24 L42 70" stroke="${WOOD}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M42 70 L34 70 L34 75 L42 74 Z" fill="${METAL}" stroke="${METAL_DARK}" stroke-width="1"/>`,
  rake: `
    <path d="M47 24 L45 71" stroke="${WOOD}" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M36 71 h18" stroke="${METAL_DARK}" stroke-width="2.4" stroke-linecap="round"/>
    ${[37, 41, 45, 49, 53].map(x => `<path d="M${x} 71 v5" stroke="${METAL_DARK}" stroke-width="1.6" stroke-linecap="round"/>`).join("")}`,
};

// The gnome in three layers: body (all but the hat), hat, and the right hand.
// `eyes` is "open" or "closed"; `arms` is "tool", "up" or "lap".
function gnome(k, { eyes = "open", mouth = "smile", arms = "tool" } = {}) {
  const hatDark = shade(k.hat, 0.72), tunicDark = shade(k.tunic, 0.75);
  const eye = eyes === "open"
    ? `<circle cx="26.5" cy="33" r="1.3" fill="${EYE}"/><circle cx="33.5" cy="33" r="1.3" fill="${EYE}"/>`
    : `<path d="M24.8 33 Q26.5 34.6 28.2 33 M31.8 33 Q33.5 34.6 35.2 33" stroke="${EYE}" stroke-width="1.1" fill="none" stroke-linecap="round"/>`;
  const mouthPath = mouth === "o"
    ? `<ellipse cx="30" cy="42.5" rx="1.5" ry="1.8" fill="#7a3b2e"/>`
    : `<path d="M27.5 42 Q30 44.2 32.5 42" stroke="#7a3b2e" stroke-width="1.1" fill="none" stroke-linecap="round"/>`;
  // Right arm: out to a held tool (44, 50), raised high (44, 30), or resting in the lap.
  // waveA / waveB raise both arms, one high and one low, then swapped: an excited two-armed wave.
  const hand = { tool: [44, 50], workA: [44, 45], workB: [45, 53], up: [44, 30], waveA: [49, 22], waveB: [49, 33], lap: [34, 60] }[arms];
  const waveLeft = { waveA: [11, 33], waveB: [11, 22] }[arms];
  const leftArm = waveLeft
    ? `<path d="M22 47 Q${(22 + waveLeft[0]) / 2 - 2} ${(47 + waveLeft[1]) / 2} ${waveLeft[0]} ${waveLeft[1]}" stroke="${k.tunic}" stroke-width="5.5" fill="none" stroke-linecap="round"/>`
    : arms === "lap"
    ? `<path d="M22 47 Q20 56 26 60" stroke="${k.tunic}" stroke-width="5.5" fill="none" stroke-linecap="round"/><circle cx="26" cy="60" r="2.8" fill="${SKIN}"/>`
    : `<path d="M22 47 Q16 54 18 60" stroke="${k.tunic}" stroke-width="5.5" fill="none" stroke-linecap="round"/><circle cx="18" cy="60" r="2.8" fill="${SKIN}"/>`;
  const rightArm = `<path d="M38 47 Q${(38 + hand[0]) / 2 + 2} ${(47 + hand[1]) / 2} ${hand[0]} ${hand[1]}" stroke="${k.tunic}" stroke-width="5.5" fill="none" stroke-linecap="round"/>`;
  const body = `
    <ellipse cx="24" cy="72.5" rx="6.5" ry="4" fill="${BOOT}"/>
    <ellipse cx="36" cy="72.5" rx="6.5" ry="4" fill="${BOOT}"/>
    <path d="M18 71 Q15 53 22 44 L38 44 Q45 53 42 71 Z" fill="${k.tunic}"/>
    <path d="M36 46 Q43 54 42 71 L38 71 Z" fill="${tunicDark}"/>
    <rect x="17.5" y="60" width="25" height="4" fill="${BELT}"/>
    <rect x="27" y="59.3" width="6" height="5.4" rx="1" fill="none" stroke="${GOLD}" stroke-width="1.5"/>
    ${leftArm}
    ${rightArm}
    <path d="M20 37 Q17 52 30 60 Q43 52 40 37 Z" fill="${BEARD}" stroke="${BEARD_LINE}" stroke-width="0.8"/>
    <path d="M24 50 Q30 56 36 50" stroke="${BEARD_LINE}" stroke-width="0.8" fill="none"/>
    <ellipse cx="30" cy="34" rx="9.5" ry="6.5" fill="${SKIN}"/>
    <circle cx="23.8" cy="36.5" r="1.8" fill="#e88" opacity="0.45"/>
    <circle cx="36.2" cy="36.5" r="1.8" fill="#e88" opacity="0.45"/>
    ${eye}
    <path d="M25.5 40.5 Q28 38.5 30 40.2 Q32 38.5 34.5 40.5 Q32 42 30 41 Q28 42 25.5 40.5 Z" fill="${BEARD}" stroke="${BEARD_LINE}" stroke-width="0.6"/>
    ${mouthPath}
    <ellipse cx="30" cy="37.6" rx="3.8" ry="3.1" fill="${NOSE}"/>
    <ellipse cx="28.9" cy="36.6" rx="1.1" ry="0.8" fill="#fff" opacity="0.5"/>`;
  const hat = `
    <path d="M18.5 31 C21 19 26 8 35 2 C34 11 38 21 41.5 31 Q30 27.5 18.5 31 Z" fill="${k.hat}"/>
    <path d="M35 2 C34 11 38 21 41.5 31 Q37 29.5 33 29 C34 20 33 10 35 2 Z" fill="${hatDark}"/>
    <path d="M18.5 31 Q30 27.5 41.5 31 Q30 30.5 18.5 32.5 Z" fill="${hatDark}"/>
`;
  const handDot = (arms === "lap" ? "" : `<circle cx="${hand[0]}" cy="${hand[1]}" r="2.8" fill="${SKIN}"/>`) +
    (waveLeft ? `<circle cx="${waveLeft[0]}" cy="${waveLeft[1]}" r="2.8" fill="${SKIN}"/>` : "");
  return { body, hat, hand: handDot };
}

const SHADOW = `<ellipse cx="30" cy="76" rx="17" ry="3" fill="#000" opacity="0.3"/>`;
// The toadstool the napping gnome shelters under: its own picture (124×142), drawn in the
// garden behind the gnome so its umbrella of a cap can spread over the gnome's hat. The stem is
// centered under the cap, so it stands behind the gnome, who naps leaning on it.
const MUSHROOM = (() => {
  const scallops = Array.from({ length: 10 }, (_, i) => {
    const x = 120 - i * 11.8;
    return `Q${(x - 5.9).toFixed(1)} 29.2 ${(x - 11.8).toFixed(1)} ${i === 9 ? 32 : 31}`;
  }).join(" ");
  const gills = Array.from({ length: 15 }, (_, i) => {
    const x = 8 + i * 7.6;
    return `<path d="M${x.toFixed(1)} 32.6 L61 30" stroke="#c9bc9f" stroke-width="0.8"/>`;
  }).join("");
  const spots = [[30, 18, 4.6], [52, 11, 4], [74, 12, 3.6], [94, 19, 4.2], [16, 27, 2.8], [42, 25, 3], [64, 23, 3.4], [84, 27, 2.6], [108, 27, 2.4]]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f6efe0"/>`).join("");
  return `
  <ellipse cx="61" cy="139.5" rx="24" ry="3" fill="#000" opacity="0.3"/>
  <path d="M53.5 34 Q52.5 82 48.5 133 Q47.5 140 61 140 Q74.5 140 73.5 133 Q69.5 82 68.5 34 Z" fill="#efe6d2"/>
  <path d="M62 34 Q63 82 67 133 Q68 138.5 73 136 Q69.5 82 68.5 34 Z" fill="#d6cbb2"/>
  <path d="M52.6 50 Q61 56 69.4 50 Q70.8 55 69 58 Q61 62.5 53 58 Q51.2 55 52.6 50 Z" fill="#e2d7bf" stroke="#c9bc9f" stroke-width="0.8"/>
  <path d="M3 32 Q61 24 119 32 Q61 40.5 3 32 Z" fill="#eadfc6"/>
  ${gills}
  <path d="M2 32 Q3 16 22 9.5 Q61 -1 100 9.5 Q119 16 120 32 ${scallops} Z" fill="#c8553d"/>
  <path d="M100 10.5 Q117.5 17 118.6 30.6 Q113 29.6 108.4 31 Q111 19 100 10.5 Z" fill="#9c3d2a" opacity="0.7"/>
  <path d="M14 20 Q32 7.5 58 5.6" stroke="#e07a62" stroke-width="2.6" fill="none" stroke-linecap="round" opacity="0.8"/>
  ${spots}`;
})();

// Poses: workA and workB (the two halves of using a tool; the garden swaps them), alarm and alarm2 (the two halves of waving both arms; the garden
// swaps them), cheer (holding up a vegetable), nap.
const POSES = {
  workA: { arms: "workA" },
  workB: { arms: "workB" },
  alarm: { arms: "waveA", mouth: "o" },
  alarm2: { arms: "waveB", mouth: "o" },
  cheer: { arms: "up" },
  nap: { arms: "lap", eyes: "closed" },
};
const NAP = (svg) => `<g transform="translate(-3 4) rotate(4 30 76)">${svg}</g>`;
const ANY = { hat: "#000000", tunic: "#000000" };

for (const [tunic, color] of Object.entries(TUNICS)) {
  for (const [pose, opts] of Object.entries(POSES)) {
    const { body } = gnome({ ...ANY, tunic: color }, opts);
    save(`body-${tunic}-${pose}.svg`, 64, 80, pose === "nap" ? NAP(body) : body);
  }
}
for (const [hat, color] of Object.entries(HATS)) {
  const { hat: h } = gnome({ ...ANY, hat: color });
  save(`hat-${hat}.svg`, 64, 80, h);
  save(`hat-${hat}-nap.svg`, 64, 80, NAP(h));
  save(`head-hat-${hat}.svg`, 36, 36, h, "11 10 38 38");
}
// Behind the gnome: its shadow, and the mushroom it naps against.
save("back-workA.svg", 64, 80, SHADOW);
save("back-workB.svg", 64, 80, SHADOW);
save("back-nap.svg", 64, 80, `<ellipse cx="28" cy="76" rx="18" ry="3" fill="#000" opacity="0.3"/>`);
save("mushroom.svg", 124, 142, MUSHROOM);
// In front: the right hand, with a tool when working.
const { hand: upHand } = gnome(ANY, { arms: "up" });
// Each tool in its two working frames. Tools are drawn held at (44, 50); a frame turns the tool
// about that grip, then moves it to the frame's hand: the hand drops 8 units on the stroke.
const STROKES = {
  shovel: [-10, 6],            // lift, then drive the blade into the soil
  hoe: [-38, 10],              // raise high, then chop
  rake: [-14, 10],             // sweep back and forth
  can: [-6, 22],               // level, then tip to pour
  shears: [-6, 4],             // open, then snip shut (the shut blades are their own drawing)
};
for (const [tool, [rotA, rotB]] of Object.entries(STROKES)) {
  for (const [frame, arms, rot] of [["a", "workA", rotA], ["b", "workB", rotB]]) {
    const [hx, hy] = { workA: [44, 45], workB: [45, 53] }[arms];
    const art = tool === "shears" && frame === "b" ? TOOLS.shearsShut : TOOLS[tool];
    save(`front-${tool}-${frame}.svg`, 64, 80,
      `<g transform="translate(${hx - 44} ${hy - 50}) rotate(${rot} 44 50)">${art}</g>` + gnome(ANY, { arms }).hand);
  }
}
// A bumblebee that buzzes around a working gnome's bed (14×12).
save("bee.svg", 14, 12, `<ellipse cx="5" cy="3.6" rx="3.4" ry="2.6" fill="#ffffff" opacity="0.75"/><ellipse cx="9" cy="3.2" rx="3" ry="2.4" fill="#ffffff" opacity="0.65"/>
  <ellipse cx="7" cy="7.6" rx="5.6" ry="3.8" fill="#f0c43a"/>
  <path d="M5 4.2 v6.8 M8.4 4 v7.2" stroke="#2b1d14" stroke-width="1.7"/>
  <circle cx="12" cy="7" r="1.9" fill="#2b1d14"/><circle cx="12.5" cy="6.4" r="0.5" fill="#ffffff"/>
  <path d="M1.4 7.6 l-1.4 0.4" stroke="#2b1d14" stroke-width="1"/>`);
save("front-up.svg", 64, 80, upHand);
// Both hands of the two-armed wave. The waving gnome hops, so the garden draws its shadow.
save("front-wave-a.svg", 64, 80, gnome(ANY, { arms: "waveA" }).hand);
save("front-wave-b.svg", 64, 80, gnome(ANY, { arms: "waveB" }).hand);

// The mole that pops out of a bed while the gnome waves for help (32×30).
save("mole.svg", 32, 30, `
  <path d="M3 30 Q2 7 16 4.6 Q30 7 29 30 Z" fill="#5b4a42"/>
  <path d="M22 8 Q28.4 12 28.6 30 L25 30 Q25 14 22 8 Z" fill="#4a3b34"/>
  <path d="M14.6 4.8 l0.6 -2.6 M16.4 4.6 l1 -2.4 M12.8 5.4 l-0.4 -2.4" stroke="#5b4a42" stroke-width="1.2" stroke-linecap="round"/>
  <path d="M9 24 Q16 19 23 24 Q23 30 16 30 Q9 30 9 24 Z" fill="#7a665c"/>
  <path d="M10.2 10.6 q1.4 -1.4 2.8 0 M19 10.6 q1.4 -1.4 2.8 0" stroke="#1d1512" stroke-width="1.1" fill="none" stroke-linecap="round"/>
  <ellipse cx="16" cy="15" rx="4.8" ry="3.4" fill="#e89aa0"/><ellipse cx="16" cy="14.2" rx="2.6" ry="1.2" fill="#f6c0c4"/>
  <circle cx="14.4" cy="15.6" r="0.7" fill="#9c5058"/><circle cx="17.6" cy="15.6" r="0.7" fill="#9c5058"/>
  <circle cx="9" cy="16" r="1.6" fill="#e8949a" opacity="0.45"/><circle cx="23" cy="16" r="1.6" fill="#e8949a" opacity="0.45"/>
  <ellipse cx="6.6" cy="23.4" rx="4" ry="2.6" fill="#e89aa0"/><ellipse cx="25.4" cy="23.4" rx="4" ry="2.6" fill="#e89aa0"/>
  <path d="M3.6 22.6 l-1.4 -1 M4.4 21.4 l-1 -1.4 M28.4 22.6 l1.4 -1 M27.6 21.4 l1 -1.4" stroke="#c97078" stroke-width="0.8" stroke-linecap="round"/>`);
// The face for pane headers (a hat goes on top).
save("head-face.svg", 36, 36, gnome({ ...ANY, tunic: TUNICS.moss }).body, "11 10 38 38");

// Raised beds (120×40) that grow with the agent's work: limestone, like a French potager.
// Soil mound, a row of flat capstones, then two staggered courses of rough-cut stone over mortar.
const BED = (() => {
  const rnd = (n) => { const x = Math.sin(n * 91.345) * 43758.5453; return x - Math.floor(x); };
  const tones = ["#9c927d", "#8f866f", "#a59b86", "#867c67", "#978d77"];
  const course = (y, h, offset, k) => {
    let x = 2 - offset, out = "", n = 0;
    while (x < 118) {
      const w = 13 + rnd(k * 40 + n) * 9, x0 = Math.max(2, x), x1 = Math.min(118, x + w - 1.4);
      if (x1 - x0 > 3) {
        const fill = tones[Math.floor(rnd(k * 17 + n) * tones.length)];
        out += `<rect x="${x0.toFixed(1)}" y="${y}" width="${(x1 - x0).toFixed(1)}" height="${h}" rx="2.4" fill="${fill}"/>` +
          `<path d="M${(x0 + 1.5).toFixed(1)} ${y + 1.2} h${(x1 - x0 - 3).toFixed(1)}" stroke="#b8ae98" stroke-width="1" stroke-linecap="round" opacity="0.7"/>` +
          `<path d="M${(x0 + 1.5).toFixed(1)} ${y + h - 0.8} h${(x1 - x0 - 3).toFixed(1)}" stroke="#665d4d" stroke-width="1.1" stroke-linecap="round" opacity="0.8"/>`;
      }
      x += w; n++;
    }
    return out;
  };
  const caps = Array.from({ length: 5 }, (_, i) => {
    const x = 1 + i * 23.6;
    return `<rect x="${x.toFixed(1)}" y="14.5" width="22.8" height="6.5" rx="2" fill="#a9a08b"/>` +
      `<path d="M${(x + 1.5).toFixed(1)} 15.6 h19.8" stroke="#c2b9a4" stroke-width="1" stroke-linecap="round"/>` +
      `<path d="M${(x + 1).toFixed(1)} 20.6 h20.8" stroke="#766c5a" stroke-width="1" stroke-linecap="round"/>`;
  }).join("");
  const moss = [[14, 29], [71, 37], [97, 22], [44, 21]].map(([x, y]) =>
    `<path d="M${x} ${y} q2 -2.4 4 0 q2 -1.8 3.5 0.4" fill="#6f8f4a" stroke="#5b7a3a" stroke-width="0.6"/>`).join("");
  return `
  <ellipse cx="60" cy="38.6" rx="60" ry="1.8" fill="#000" opacity="0.25"/>
  <path d="M3 15 Q8 9.5 20 10.5 Q60 8 100 10.5 Q112 9.5 117 15 Z" fill="#4a3322"/>
  <path d="M12 11.6 Q40 10 70 11.2" stroke="#5e4330" stroke-width="1" fill="none"/>
  <rect x="1" y="19" width="118" height="19.4" rx="2.5" fill="#4a443a"/>
  ${course(20.6, 8, 0, 1)}
  ${course(29.4, 8.4, 8, 2)}
  ${caps}
  ${moss}`;
})();
const xs = [16, 34, 52, 70, 88, 106];
const sprout = x => `<path d="M${x} 14 v-5" stroke="#6fae45" stroke-width="1.6"/><path d="M${x} 10 q-4 -3 -5 0 q3 2 5 0 M${x} 10 q4 -3 5 0 q-3 2 -5 0" fill="#7fc252"/>`;
const leafy = x => `<path d="M${x} 14 v-9" stroke="#4f8a34" stroke-width="1.8"/><circle cx="${x - 4}" cy="7" r="4.5" fill="#5f9e3e"/><circle cx="${x + 4}" cy="6" r="4.5" fill="#6fae45"/><circle cx="${x}" cy="3" r="4" fill="#7fc252"/>`;
const flower = (x, c) => `<path d="M${x} 14 v-11" stroke="#4f8a34" stroke-width="1.4"/>${[0, 72, 144, 216, 288].map(a => `<circle cx="${(x + 2.6 * Math.cos(a * Math.PI / 180)).toFixed(1)}" cy="${(2 + 2.6 * Math.sin(a * Math.PI / 180)).toFixed(1)}" r="1.9" fill="${c}"/>`).join("")}<circle cx="${x}" cy="2" r="1.4" fill="${GOLD}"/>`;
const carrotTop = x => `<path d="M${x} 14 q-3 -8 -5 -10 M${x} 14 q0 -9 1 -12 M${x} 14 q3 -8 6 -9" stroke="#5fa040" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M${x - 3} 13 h6 l-3 4 z" fill="#f08a2c"/>`;
const cabbageHead = x => `<circle cx="${x}" cy="9" r="5.6" fill="#4f8e4a"/><circle cx="${x}" cy="8.6" r="3.6" fill="#8fc87a"/><path d="M${x} 5.4 Q${x - 1.6} 8.6 ${x} 12" stroke="#5f9e4e" stroke-width="0.7" fill="none"/>`;
const wilted = x => `<path d="M${x} 14 q0 -7 -5 -8" stroke="#8a8a4a" stroke-width="1.6" fill="none"/><path d="M${x - 5} 6 q-3 2 -2 5" stroke="#9c8a4a" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M${x} 10 q4 -1 5 3" stroke="#a89a5a" stroke-width="2" fill="none" stroke-linecap="round"/>`;

save("bed-working.svg", 120, 40, BED + xs.map(sprout).join(""));
save("bed-idle.svg", 120, 40, BED + xs.map((x, i) => i % 2 ? flower(x, ["#e8a0c8", "#f2f0ff", "#b8a0e8"][i % 3]) : leafy(x)).join(""));
save("bed-done.svg", 120, 40, BED + xs.map((x, i) => [carrotTop, cabbageHead, carrotTop, leafy, cabbageHead, carrotTop][i](x)).join(""));
save("bed-blocked.svg", 120, 40, BED + xs.map(wilted).join(""));

// A hand-painted sign on a post (92×58): a slightly crooked board the space name is written on.
save("sign.svg", 92, 58, `
  <path d="M44 26 L43.5 58 L49 58 L48.5 26 Z" fill="#7a5232" stroke="#4e321d" stroke-width="1.2"/>
  <path d="M4 5 Q22 2.5 46 3.6 Q70 2.2 88.5 4.8 Q90.5 15 88.8 27.6 Q66 29.6 45 28.4 Q22 30 3.4 27.8 Q1.6 16 4 5 Z"
        fill="#c4955f" stroke="#5e3d24" stroke-width="1.8" stroke-linejoin="round"/>
  <path d="M10 10 Q30 8.6 52 10.4 M14 22 Q40 23.6 70 21.6 M58 14.6 Q72 13.6 82 15.4" stroke="#a87a48" stroke-width="1" fill="none" stroke-linecap="round"/>
  <circle cx="9" cy="16" r="1.4" fill="#4e321d"/><circle cx="83.5" cy="16.4" r="1.4" fill="#4e321d"/>`);

// The sidebar's potting-shed wall (300×1200, shown with fit "cover"): dark weathered boards.
{
  const rnd = (n) => { const x = Math.sin(n * 78.233) * 43758.5453; return x - Math.floor(x); };
  const boards = Array.from({ length: 6 }, (_, i) => {
    const x = i * 50, base = ["#2a2019", "#261c16", "#2d221a"][i % 3];
    const grain = Array.from({ length: 9 }, (_, g) => {
      const gx = x + 6 + rnd(i * 20 + g) * 38, y0 = rnd(i * 31 + g) * 1100;
      return `<path d="M${gx.toFixed(1)} ${y0.toFixed(0)} q${(rnd(g + i) * 4 - 2).toFixed(1)} 60 0 ${(80 + rnd(g * 7 + i) * 160).toFixed(0)}" stroke="#362a20" stroke-width="1.2" fill="none" opacity="0.8"/>`;
    }).join("");
    const knot = `<ellipse cx="${x + 14 + rnd(i * 3) * 22}" cy="${150 + rnd(i * 5) * 900}" rx="3.5" ry="6" fill="#1f1712" stroke="#3a2d22" stroke-width="1"/>`;
    return `<rect x="${x}" y="0" width="50" height="1200" fill="${base}"/>${grain}${knot}<rect x="${x + 49}" y="0" width="1.5" height="1200" fill="#140f0b"/>`;
  }).join("");
  const nails = [40, 1160].flatMap(y => Array.from({ length: 6 }, (_, i) => `<circle cx="${i * 50 + 25}" cy="${y}" r="1.6" fill="#4a3a2c"/>`)).join("");
  save("shed.svg", 300, 1200, boards + nails);
}
// The tab bar's beam (1600×46, fit "cover"): two dark boards with lengthwise grain.
{
  const rnd = (n) => { const x = Math.sin(n * 39.425) * 43758.5453; return x - Math.floor(x); };
  const board = (y, h, base, k) => `<rect x="0" y="${y}" width="1600" height="${h}" fill="${base}"/>` +
    Array.from({ length: 22 }, (_, g) => {
      const x0 = rnd(k * 50 + g) * 1500, gy = y + 3 + rnd(k * 70 + g) * (h - 6);
      return `<path d="M${x0.toFixed(0)} ${gy.toFixed(1)} q90 ${(rnd(g + k) * 3 - 1.5).toFixed(1)} ${(120 + rnd(g * 3 + k) * 260).toFixed(0)} 0" stroke="#362a20" stroke-width="1.1" fill="none" opacity="0.8"/>`;
    }).join("");
  save("beam.svg", 1600, 46, board(0, 23, "#2a2019", 1) + board(23, 23, "#261c16", 2) +
    `<rect x="0" y="22.5" width="1600" height="1.2" fill="#140f0b"/>`);
}

// A gnome's hut beside each garden (64×72): cob walls, a thatched cone of a roof, a round door,
// a warm window and a stone chimney (the garden puffs smoke from its top).
{
  const thatch = Array.from({ length: 9 }, (_, i) => {
    const x = 6 + i * 6.6;
    return `<path d="M${x.toFixed(1)} ${(41 - Math.abs(32 - x) * 0.12).toFixed(1)} Q${(x + (32 - x) * 0.3).toFixed(1)} 24 ${(31 + (x - 32) * 0.08).toFixed(1)} 8" stroke="#a8823e" stroke-width="1" fill="none" opacity="0.8"/>`;
  }).join("");
  const stones = [[13, 62, 3.4], [19, 49, 2.6], [50, 63, 3], [53, 56, 2.2], [14, 55, 2], [44, 66, 2.4]]
    .map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${(r * 0.7).toFixed(1)}" fill="#b9a988"/>`).join("");
  // Drawn mirrored, so it stands behind the garden with its door and window clear of the sign
  // and its chimney (then at 16.3, 13) on the left.
  // One per hat color: the door, window frame and flower box are painted to match its gnome's hat.
  for (const [hat, paint] of Object.entries(HATS)) save(`hut-${hat}.svg`, 64, 72, `<g transform="translate(64 0) scale(-1 1)">
  <ellipse cx="32" cy="70.4" rx="29" ry="2.6" fill="#000" opacity="0.28"/>
  <path d="M9 70 L9 41 Q32 35 55 41 L55 70 Z" fill="#dccca8"/>
  <path d="M44 38.6 Q51 39.4 55 41 L55 70 L47 70 Q48 54 44 38.6 Z" fill="#c4b38c"/>
  ${stones}
  <path d="M23 70 L23 56 Q32 44 41 56 L41 70 Z" fill="${paint}" stroke="${shade(paint, 0.55)}" stroke-width="1.2"/>
  <path d="M28 49.6 V70 M32 47.6 V70 M36 49.6 V70" stroke="${shade(paint, 0.72)}" stroke-width="0.9"/>
  <circle cx="37.6" cy="61" r="1.2" fill="#e0b84a"/>
  <circle cx="16.6" cy="50.4" r="4.6" fill="#f6d86a" stroke="${shade(paint, 0.7)}" stroke-width="1.6"/>
  <path d="M16.6 45.8 V55 M12 50.4 H21.2" stroke="${shade(paint, 0.7)}" stroke-width="1"/>
  <path d="M11.4 57 h10.4 v3 h-10.4 Z" fill="${shade(paint, 0.85)}"/>
  <circle cx="13.4" cy="56" r="1.5" fill="#e8a0c8"/><circle cx="16.6" cy="55.6" r="1.6" fill="#f6efe0"/><circle cx="19.8" cy="56" r="1.5" fill="#d9534f"/>
  <rect x="44" y="12.4" width="7.4" height="16" rx="1" fill="#8f877a"/>
  <path d="M44 17 h7.4 M44 22 h7.4 M47.6 12.4 v4.6 M46 17 v5 M49.4 22 v5" stroke="#6e6656" stroke-width="0.8"/>
  <rect x="43" y="11" width="9.4" height="3" rx="1" fill="#a39b8c"/>
  <path d="M2.6 43 Q32 31.4 61.4 43 Q50 24 33.6 5 Q31.4 2.4 29.2 5.6 Q14 24 2.6 43 Z" fill="#d2ac62"/>
  <path d="M33.6 5 Q50 24 61.4 43 Q55 40 49 38.6 Q44 22 33.6 5 Z" fill="#b8913f"/>
  ${thatch}
  <path d="M2.6 43 Q32 31.4 61.4 43 Q32 36 2.6 43 Z" fill="#9c7a34"/></g>`);
}

// A small plank behind the selected space in the sidebar (stretched to the row).
save("plank.svg", 240, 30, `<path d="M2 3 Q60 1.5 120 2.6 Q180 1.4 238 3.2 Q239.4 15 238 27.2 Q180 28.8 120 27.6 Q60 28.8 2 27 Q0.6 15 2 3 Z" fill="#c4955f" stroke="#5e3d24" stroke-width="1.4"/>
  <path d="M12 10 Q80 8.8 150 10.6 M40 21 Q120 22.4 220 20.4" stroke="#a87a48" stroke-width="1" fill="none" stroke-linecap="round"/>`);

// Old-world vegetables, one per space color. Each is drawn once around (0, 0), about 22 units
// across: the sidebar shows it as a 16×16 icon, and a gnome whose agent is done holds it up.
// Keep the names in step with VEGETABLES in gnomes.js.
const VEG = {
  cabbage: `<circle cx="0" cy="1" r="8.4" fill="#4f8e4a"/><path d="M-8.4 1 Q-9 -6 -3 -7 Q-6 -2 -5.6 4 Z M8.4 1 Q9 -6 3 -7 Q6 -2 5.6 4 Z" fill="#3f7a3c"/>
    <circle cx="0" cy="0.4" r="5.6" fill="#8fc87a"/><path d="M0 -5 Q-2.6 0 0 6 M0 -2 Q2.8 0.4 2.4 4.4 M-4.4 2 Q-2 1.6 -0.8 4.6" stroke="#5f9e4e" stroke-width="0.8" fill="none"/>`,
  carrot: `<path d="M-3.4 -2.4 L3.4 -2.4 L0.4 10.6 Q0 11.4 -0.4 10.6 Z" fill="#f08a2c" stroke="#c4661a" stroke-width="0.9"/>
    <path d="M-2 1.4 h2.4 M-0.6 4.6 h2 M-1.2 7.4 h1.6" stroke="#c4661a" stroke-width="0.8"/>
    <path d="M0 -2.4 Q-4 -8 -6.4 -9 M0 -2.4 Q0 -9 1 -10.4 M0 -2.4 Q4 -8 7 -8.4" stroke="#5fa040" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  turnip: `<path d="M-0.6 7.6 Q0 11.6 0.6 7.6" stroke="#cfc3a8" stroke-width="1.2" fill="none"/>
    <circle cx="0" cy="2" r="6.4" fill="#f1ead8"/><path d="M-6.4 2 A6.4 6.4 0 0 1 6.4 2 Q3 0.4 0 1.4 Q-3 0.4 -6.4 2 Z" fill="#8a5aa8"/>
    <circle cx="-2.2" cy="-1.4" r="1.2" fill="#b58ad0" opacity="0.8"/>
    <path d="M0 -4.2 Q-3 -8 -6 -9.4 M0 -4.2 Q0.6 -9 1.6 -10.6 M0 -4.2 Q3.6 -7.6 6.6 -8.2" stroke="#5fa040" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
  beet: `<path d="M-0.6 7.6 Q0 11.6 0.6 7.6" stroke="#6a1f38" stroke-width="1.2" fill="none"/>
    <circle cx="0" cy="2.4" r="6" fill="#8a2a4a"/><circle cx="-2.2" cy="0.4" r="1.4" fill="#b04a6a" opacity="0.9"/>
    <path d="M0 -3.4 Q-2.6 -6.6 -4.6 -7.4 M0 -3.4 Q0.6 -7 1.4 -8.6 M0 -3.4 Q3 -6.4 5 -6.6" stroke="#b03050" stroke-width="1.1" fill="none"/>
    <ellipse cx="-5.4" cy="-8.4" rx="2.4" ry="1.6" fill="#3f7a3c" transform="rotate(-30 -5.4 -8.4)"/>
    <ellipse cx="1.8" cy="-9.8" rx="1.6" ry="2.4" fill="#4f8e4a"/><ellipse cx="6" cy="-7.4" rx="2.4" ry="1.6" fill="#3f7a3c" transform="rotate(25 6 -7.4)"/>`,
  leek: `<path d="M-2.4 -1 L-2.4 8.6 Q0 10 2.4 8.6 L2.4 -1 Z" fill="#f1ead8"/>
    <path d="M-1.6 9.2 l-1 2 M0 9.6 v2.2 M1.6 9.2 l1 2" stroke="#cfc3a8" stroke-width="0.8"/>
    <path d="M-2.4 -1 L-2.4 3 Q0 4 2.4 3 L2.4 -1 Z" fill="#b8d48a"/>
    <path d="M-1.4 -1 Q-5 -6 -7.4 -10.6 Q-4 -7 -0.4 -2 Z" fill="#3f7d3a"/><path d="M1.4 -1 Q4.6 -6 7.6 -10 Q4.4 -6.4 0.6 -1.6 Z" fill="#5f9e3e"/>
    <path d="M-0.6 -1 Q-0.6 -7 0.4 -11.4 Q1 -6 0.8 -1 Z" fill="#4f8e3a"/>`,
  radish: `<path d="M-0.4 6.8 Q0 11.4 0.4 6.8" stroke="#f3e6e0" stroke-width="1.4" fill="none"/>
    <path d="M-5.2 2 Q-5.2 -3 0 -3.2 Q5.2 -3 5.2 2 Q5 6.4 0 7.6 Q-5 6.4 -5.2 2 Z" fill="#d9534f"/>
    <path d="M-3.6 4.6 Q0 8 3.6 4.6 Q0 7.6 -3.6 4.6 Z" fill="#f3e6e0"/><circle cx="-2" cy="0" r="1.2" fill="#f08a80"/>
    <ellipse cx="-3.4" cy="-7.4" rx="2.2" ry="3.4" fill="#5fa040" transform="rotate(-25 -3.4 -7.4)"/>
    <ellipse cx="3.4" cy="-7.4" rx="2.2" ry="3.4" fill="#4f8e3a" transform="rotate(25 3.4 -7.4)"/>`,
};
for (const [name, art] of Object.entries(VEG)) {
  save(`veg-${name}.svg`, 16, 16, art, "-12 -12 24 24");
  // Held up in the right hand (44, 30): the hand closes over the lower part.
  save(`back-cheer-${name}.svg`, 64, 80, SHADOW + `<g transform="translate(47 22)">${art}</g>`);
}

// Effects that the mod animates.
save("drop.svg", 6, 9, `<path d="M3 0 Q6 5 5.2 6.5 A2.6 2.6 0 0 1 0.8 6.5 Q0 5 3 0 Z" fill="#8fc8f0"/>`);
save("dirt.svg", 16, 8, `<circle cx="3" cy="5" r="1.6" fill="#6b4a2e"/><circle cx="8" cy="2.5" r="1.3" fill="#7a5232"/><circle cx="13" cy="5.5" r="1.5" fill="#5e3d24"/>`);
save("sparkle.svg", 14, 14, `<path d="M7 0 L8.4 5.6 L14 7 L8.4 8.4 L7 14 L5.6 8.4 L0 7 L5.6 5.6 Z" fill="${GOLD}"/>`);
save("butterfly.svg", 14, 10, `<path d="M7 5 Q2 -2 0.5 3 Q1 7 7 5 Z M7 5 Q12 -2 13.5 3 Q13 7 7 5 Z" fill="#f2a65a"/><path d="M7 5 Q3 11 2 8 Z M7 5 Q11 11 12 8 Z" fill="#e8892c"/><path d="M7 2 v6" stroke="#3b2a1c" stroke-width="1"/>`);

// The backdrop: far hills, a tall hedge and the lawn, 400×176, tiling left to right.
const H = 176;
const hills = (y, amp, color, phase) => {
  let d = `M0 ${H} L0 ${y}`;
  for (let x = 0; x <= 400; x += 10) d += ` L${x} ${(y + amp * Math.sin((x / 400) * 2 * Math.PI * 2 + phase)).toFixed(1)}`;
  return `<path d="${d} L400 ${H} Z" fill="${color}"/>`;
};
const tufts = Array.from({ length: 16 }, (_, i) => {
  const x = i * 25 + 8, y = 150 + (i % 3) * 8;
  return `<path d="M${x} ${y} l2 -6 l1 6 l2 -5 l1 5" stroke="#3f6a2a" stroke-width="1.3" fill="none"/>`;
}).join("");
const blooms = Array.from({ length: 10 }, (_, i) => {
  const x = i * 40 + 14, c = ["#f2a6c8", "#f6f0e0", "#b8a0e8", "#f0cf6a"][i % 4];
  return `<path d="M${x} 120 v-7" stroke="#3f6a2a" stroke-width="1.2"/><circle cx="${x}" cy="112" r="2.4" fill="${c}"/>`;
}).join("");
// A tall hedge behind the beds: a dark backdrop the plants show up against.
// Bumps step 12.5 px so the tile repeats seamlessly; texture stays clear of the tile edges.
const rnd = (n) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };
const hedge = [
  `<rect x="0" y="62" width="400" height="56" fill="#2c4627"/>`,
  ...Array.from({ length: 33 }, (_, i) => `<circle cx="${i * 12.5}" cy="${62 + (i % 3) * 2}" r="9" fill="#2c4627"/>`),
  ...Array.from({ length: 33 }, (_, i) => `<circle cx="${i * 12.5 - 2.5}" cy="${59 + (i % 3) * 2}" r="4.5" fill="#37562f"/>`),
  ...Array.from({ length: 70 }, (_, i) => `<circle cx="${(8 + rnd(i) * 384).toFixed(1)}" cy="${(70 + rnd(i + 100) * 40).toFixed(1)}" r="${(2 + rnd(i + 200) * 2.5).toFixed(1)}" fill="${i % 3 ? "#24391f" : "#35532e"}"/>`),
  `<rect x="0" y="110" width="400" height="8" fill="#1f331b" opacity="0.6"/>`,
].join("");
save("backdrop.svg", 400, H, `
  ${hills(54, 6, "#6f8f6a", 0.6)}
  ${hedge}
  <rect x="0" y="116" width="400" height="${H - 116}" fill="#4f7a35"/>
  <rect x="0" y="116" width="400" height="4" fill="#5f8c40"/>
  <rect x="0" y="${H - 14}" width="400" height="14" fill="#44692e"/>
  ${blooms}
  ${tufts}`);

// The layout's picture in Settings: sidebar, terminal, and the garden below.
save("preview.svg", 320, 200, `
  <rect width="320" height="200" rx="10" fill="#14160f"/>
  <rect x="8" y="8" width="64" height="184" rx="6" fill="#1f2219"/>
  ${[20, 34, 48].map(y => `<rect x="16" y="${y}" width="44" height="6" rx="3" fill="#3a4030"/>`).join("")}
  <rect x="80" y="8" width="232" height="118" rx="6" fill="#1b1d16"/>
  ${[26, 38, 50, 62].map((y, i) => `<rect x="92" y="${y}" width="${[150, 110, 170, 90][i]}" height="5" rx="2.5" fill="#3e4a30"/>`).join("")}
  <rect x="80" y="132" width="232" height="60" rx="6" fill="#a8d4ea"/>
  <rect x="80" y="160" width="232" height="32" fill="#4f7a35"/>
  <rect x="80" y="144" width="232" height="18" fill="#2c4627"/>
  <rect x="80" y="184" width="232" height="8" fill="#44692e"/>
  ${[110, 180, 250].map((x, i) => `<path d="M${x} 176 L${x + 6} 150 L${x + 12} 176 Z" fill="${["#d9534f", "#3a9a8f", "#9a6ad0"][i]}"/><circle cx="${x + 6}" cy="178" r="5" fill="${BEARD}"/>`).join("")}`);

console.log(`art written to ${out}`);
