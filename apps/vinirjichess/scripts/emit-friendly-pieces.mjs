import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const WHITE = {
  fill: "#FFF8E1",
  shade: "#E8D08A",
  stroke: "#3A2412",
  detail: "#3A2412",
  gold: "#D9D10B",
  eye: "#3A2412",
  pupil: "#3A2412",
  shine: "#FFFFFF",
};

const BLACK = {
  fill: "#3D2618",
  shade: "#5C3A24",
  stroke: "#140C08",
  detail: "#F6E7C8",
  gold: "#E6D428",
  eye: "#F6E7C8",
  pupil: "#140C08",
  shine: "#F6E7C8",
};

function shadow(rx = 15.5) {
  return `<ellipse cx="32" cy="58.6" rx="${rx}" ry="3.1" fill="#24160A" opacity=".16"/>`;
}

function wrap(inner) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${inner}</svg>\n`;
}

function wood(p, inner) {
  return `<g fill="${p.fill}" stroke="${p.stroke}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${inner}</g>`;
}

function pawn(p) {
  return wrap(`
    ${shadow(14.4)}
    ${wood(p, `
      <path fill="${p.shade}" d="M18.8 53.2c0-7.2 5.2-12 9.4-14.6V35h7.6v3.6c4.2 2.6 9.4 7.4 9.4 14.6v1.6H18.8z"/>
      <path d="M19.6 52.6c0-6.8 4.8-11.4 8.8-13.8V35.4h7.2v3.4c4 2.4 8.8 7 8.8 13.8v1.8H19.6z"/>
      <ellipse cx="32" cy="54.6" rx="14" ry="3.8"/>
      <ellipse cx="32" cy="35.6" rx="8.4" ry="3.2"/>
      <circle cx="32" cy="22.2" r="10.8"/>
    `)}
    <ellipse cx="28.2" cy="19" rx="3.6" ry="2.5" fill="${p.shine}" opacity=".48"/>
  `);
}

function rook(p) {
  return wrap(`
    ${shadow(16.2)}
    ${wood(p, `
      <path d="M14 54.8h36v-6.2H44V26h6.2V9.6H39.2v6.2h-4.8V9.6H29.6v6.2h-4.8V9.6H13.8V26H20v22.6H14z"/>
      <ellipse cx="32" cy="54.8" rx="16.4" ry="3.6"/>
    `)}
    <rect x="22.6" y="32.8" width="6.2" height="7.6" rx="1.6" fill="${p.detail}" opacity=".34"/>
    <rect x="35.2" y="32.8" width="6.2" height="7.6" rx="1.6" fill="${p.detail}" opacity=".34"/>
  `);
}

function knight(p) {
  const pupil =
    p.pupil === p.eye
      ? ""
      : `<circle cx="24.6" cy="24.2" r="1.35" fill="${p.pupil}"/>`;
  return wrap(`
    ${shadow(16)}
    ${wood(p, `
      <path fill="${p.shade}" d="M14.8 54.4c-1.2-11 5-17.2 13-22.2C25 24 22.4 15.2 28.2 9.4c2.4-2.4 7-2.2 9.2.8 3.4-2.6 8.8-1.2 10.4 3.4 1.8 5.2-1.2 9.8-5.2 12.6 6.4 2.6 12.2 9.4 11.6 20.2 0 4.2-6.8 6.4-16.6 6.4H14.8z"/>
      <path d="M15.6 53.6c-1.1-10.4 5-16.4 12.6-21.2C25 24.2 22.6 16 28 10.6c2.2-2.2 6.6-2 8.6.8 3.2-2.4 8.4-1.1 9.8 3.2 1.6 4.8-1.2 9.2-5 11.8 6.2 2.4 11.6 9 11 19.4 0 3.8-6.4 5.8-15.8 5.8H15.6z"/>
      <path d="M31.4 9.2c1.6-4.4 7.2-5.4 9.6-1.6 1.4 2.2.2 5.6-1.8 7.8l-8.2-2.2z"/>
      <ellipse cx="32" cy="54.6" rx="16" ry="3.7"/>
    `)}
    <circle cx="23.8" cy="23.6" r="3.35" fill="${p.eye}"/>
    ${pupil}
    <circle cx="24.8" cy="22.7" r="1.05" fill="#FFFFFF" opacity=".85"/>
    <path d="M17.8 30.4c2.6 1.6 5.6 1 7.6-.8" fill="none" stroke="${p.detail}" stroke-width="1.8" stroke-linecap="round"/>
  `);
}

function bishop(p) {
  return wrap(`
    ${shadow(15.2)}
    ${wood(p, `
      <path d="M20 54.6h24c2.2-13.4-2-27.2-12-40.2C22 27.4 17.8 41.2 20 54.6z"/>
      <ellipse cx="32" cy="54.6" rx="15.4" ry="3.7"/>
      <ellipse cx="32" cy="40.2" rx="9.2" ry="3"/>
      <circle cx="32" cy="13.8" r="5"/>
    `)}
    <path d="M32 20.8v16" fill="none" stroke="${p.gold}" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="32" cy="12.4" r="1.7" fill="${p.gold}"/>
    <path d="M32 15.2c-4.2 3.4-7.4 9.2-8.6 16.2 4-3.2 9.2-4.6 14.4-2.8C36.4 22.4 34.2 18 32 15.2z" fill="${p.shine}" opacity=".28"/>
  `);
}

function queen(p) {
  return wrap(`
    ${shadow(16.8)}
    ${wood(p, `
      <path d="M14.8 54.6h34.4c1.8-9.4-4.2-15.2-17.2-15.2S13 45.2 14.8 54.6z"/>
      <ellipse cx="32" cy="54.8" rx="17.2" ry="3.8"/>
      <path d="M16.4 38.6 11.6 18.8l9.6 9.2L32 11.4l10.8 16.6 9.6-9.2-4.8 19.8z"/>
    `)}
    <circle cx="11.6" cy="18.6" r="3.35" fill="${p.gold}" stroke="${p.stroke}" stroke-width="1.55"/>
    <circle cx="21.4" cy="14.4" r="3.35" fill="${p.gold}" stroke="${p.stroke}" stroke-width="1.55"/>
    <circle cx="32" cy="10.4" r="3.7" fill="${p.gold}" stroke="${p.stroke}" stroke-width="1.55"/>
    <circle cx="42.6" cy="14.4" r="3.35" fill="${p.gold}" stroke="${p.stroke}" stroke-width="1.55"/>
    <circle cx="52.4" cy="18.6" r="3.35" fill="${p.gold}" stroke="${p.stroke}" stroke-width="1.55"/>
  `);
}

function king(p) {
  return wrap(`
    ${shadow(16.4)}
    ${wood(p, `
      <path d="M16.2 54.6h31.6c1.8-9.2-4-14.6-15.8-14.6S14.4 45.4 16.2 54.6z"/>
      <ellipse cx="32" cy="54.7" rx="16.4" ry="3.7"/>
      <path d="M24.4 39.2c-2.2-8.4 1.4-16.8 7.6-21.2 6.2 4.4 9.8 12.8 7.6 21.2z"/>
      <rect x="21.6" y="35.2" width="20.8" height="5.2" rx="2.4" fill="${p.gold}"/>
    `)}
    <path d="M32 5.4v13.4M25.8 11.8h12.4" fill="none" stroke="${p.gold}" stroke-width="3.6" stroke-linecap="round"/>
    <circle cx="32" cy="5.4" r="2.2" fill="${p.gold}" stroke="${p.stroke}" stroke-width="1.35"/>
  `);
}

const pieces = { p: pawn, n: knight, b: bishop, r: rook, q: queen, k: king };
const root = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "pieces");
mkdirSync(root, { recursive: true });

for (const [color, palette] of [
  ["w", WHITE],
  ["b", BLACK],
]) {
  for (const [type, draw] of Object.entries(pieces)) {
    writeFileSync(join(root, `${color}${type}.svg`), draw(palette));
  }
}

console.log("Wrote 12 friendly piece SVGs to public/pieces");
