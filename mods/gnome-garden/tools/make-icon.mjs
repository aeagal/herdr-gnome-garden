// Draws art/icon.svg (the taskbar icon) from the head-face and head-hat art: a full gnome head with
// its whole hat inside a round hedge badge. Run make-art.mjs first; AGENTS.local.md says how it becomes the .ico.
import { readFileSync, writeFileSync } from "node:fs";

const art = new URL("../art/", import.meta.url);
const inner = (file) => readFileSync(new URL(file, art), "utf8").replace(/^<svg[^>]*>|<\/svg>\s*$/g, "");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 60 60">
  <defs><clipPath id="badge"><circle cx="30" cy="30" r="29"/></clipPath></defs>
  <circle cx="30" cy="30" r="29" fill="#3f6b34"/>
  <g clip-path="url(#badge)">
    <path d="M-2 47 Q10 40 22 44 Q30 41 38 44 Q50 40 62 47 L62 62 L-2 62 Z" fill="#2f5228"/>
    <g transform="translate(30 31) scale(0.86) translate(-30 -30)">${inner("head-face.svg")}${inner("head-hat-red.svg")}</g>
  </g>
  <circle cx="30" cy="30" r="28.3" fill="none" stroke="#e0c89a" stroke-width="1.4"/>
</svg>
`;
writeFileSync(new URL("icon.svg", art), svg);
console.log("wrote art/icon.svg");
