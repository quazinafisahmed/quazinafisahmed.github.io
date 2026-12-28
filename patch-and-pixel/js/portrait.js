// PATCH & PIXEL — dialogue portraits: 48x48 pixel-art head-and-shoulders, drawn from the same look as the walking sprite,
// with six expressions: neutral, happy, frustrated, worried, surprised, confident.
import { normLook } from "./chars.js";

export const EXPRS = ["neutral", "happy", "frustrated", "worried", "surprised", "confident"];
const N = 48, NH = 60; // portrait canvas: 48 wide, 60 tall (face + upper body)
const sh = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return "#" + ((1 << 24) | (f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).slice(1); };
const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };

function mk() {
  const g = Array.from({ length: NH }, () => Array(N).fill(null));
  const px = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < N && y < NH && c) g[y][x] = c; };
  const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, c); };
  const ell = (cx, cy, rx, ry, c, clip) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const d = ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2; if (d <= 1 && (!clip || clip(x, y))) px(x, y, c); } };
  const tri = (pts, c) => { const [a, b, d] = pts, minY = Math.min(a[1], b[1], d[1]), maxY = Math.max(a[1], b[1], d[1]); const area = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); for (let y = minY; y <= maxY; y++) for (let x = 0; x < N; x++) { const P = [x + .5, y + .5], s1 = area(a, b, P), s2 = area(b, d, P), s3 = area(d, a, P); if ((s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0)) px(x, y, c); } };
  return { g, px, rect, ell, tri };
}

const cache = new Map();
export function portrait(lookIn, expr = "neutral") {
  const L = normLook(lookIn), key = JSON.stringify(L) + expr;
  if (cache.has(key)) return cache.get(key);
  const f = L.build === "f", { g, px, rect, ell, tri } = mk();
  const skin = L.skin, skinS = sh(skin, .86), skinD = sh(skin, .74), hair = L.hair, hairS = sh(hair, .75), hairH = mix(hair, "#ffffff", .25);
  const top = L.shirt, topS = sh(top, .78), topH = mix(top, "#ffffff", .18), inner = L.inner, acc = L.accent;
  const eyeC = L.eyes || ["#5a3a22", "#3a6a4a", "#3a5a8a", "#6a5a2a"][(skin.charCodeAt(2) + hair.charCodeAt(3)) % 4];
  const lip = L.lips || (f ? "#b84a5a" : skinD), dark = "#2a1d18";
  const style = L.hairStyle;

  // --- back hair (behind everything) ---
  const longish = ["long", "waves", "curly", "bob", "pony"].includes(style);
  if (style === "long") { ell(24, 18, 13, 12, hairS); rect(11, 18, 26, 28, hairS); }
  if (style === "waves") { ell(24, 20, 15, 13, hairS); for (let y = 20; y < 47; y++) { const w = Math.round(Math.sin(y / 3) * 1.5); rect(9 + w, y, 30 - w * 2, 1, hairS); } }
  if (style === "curly") { ell(24, 22, 17, 16, hairS); for (let a = 0; a < 14; a++) { const t = a / 14 * Math.PI * 2; ell(24 + Math.cos(t) * 16, 22 + Math.sin(t) * 15, 3, 3, hairS); } }
  if (style === "bob") ell(24, 20, 13, 12, hairS, (x, y) => y < 31);
  if (style === "pony") { ell(37, 25, 4, 11, hairS); ell(36, 34, 3, 6, hairS); }

  // --- shoulders / outfit ---
  const sw = f ? 16 : 18, sy0 = f ? 35 : 34;
  ell(24, 55, sw, 19, top, (x, y) => y >= sy0);
  for (let y = 50; y < NH; y++) { const w = f ? sw - Math.min(2, Math.max(0, (y - 50) * .4)) : sw; rect(Math.round(24 - w), y, Math.round(w * 2), 1, top); }
  ell(24, 55, sw - 2, 17, topH, (x, y) => y >= sy0 + 2 && x < 18);
  for (let y = 50; y < NH; y++) rect(Math.round(24 - sw + 2), y, 2, 1, topH);
  // neck (longer and slimmer for a mature look)
  rect(f ? 22 : 21, 27, f ? 5 : 7, 9, skin); rect(f ? 22 : 21, 30, f ? 5 : 7, 1, skinS);
  const V = (depth, wide, y0 = sy0) => { tri([[24 - wide, y0], [24 + wide, y0], [24, y0 + depth]], skin); rect(24 - wide, y0, wide * 2 + 1, 1, skin); };
  const collar = () => { rect(18, sy0 + 1, 3, 1, skinS); rect(28, sy0 + 1, 3, 1, skinS); };
  const cleft = (y) => { px(24, y, skinS); px(24, y + 1, skinS); };
  // feminine portraits: fitted, stylish tops with deeper necklines and soft shading (portraits only; sprites stay cozy)
  const bust = (y) => { for (const x of [24]) for (let k = 0; k < 4; k++) px(x, y + k, skinS); px(22, y + 3, skinS); px(21, y + 2, skinS); px(26, y + 3, skinS); px(27, y + 2, skinS);
    for (let i = 0; i < 5; i++) { px(17 + i, y + 6 + (i > 2 ? 1 : 0), topS); px(31 - i, y + 6 + (i > 2 ? 1 : 0), topS); } };
  const fitted = () => { for (let y = sy0 + 8; y < NH; y++) { px(10 + (y - sy0 - 8 > 3 ? 1 : 0), y, topS); px(38 - (y - sy0 - 8 > 3 ? 1 : 0), y, topS); } };
  if (L.outfit === "shirt") { if (f) { V(11, 7); collar(); bust(sy0 + 6); fitted(); rect(16, sy0, 2, 2, topS); rect(31, sy0, 2, 2, topS); px(17, sy0 + 3, topH); px(31, sy0 + 3, topH); } else { V(3, 3); tri([[19, 36], [23, 36], [21, 40]], topH); tri([[25, 36], [29, 36], [27, 40]], topH); } }
  if (L.outfit === "blazer") { tri([[24 - 9, sy0], [24 + 9, sy0], [24, sy0 + 18]], inner); if (f) { V(10, 6); collar(); bust(sy0 + 5); rect(19, sy0 + 9, 11, 1, sh(inner, .85)); } else { V(3, 2); rect(23, 39, 2, 9, acc); } tri([[15, sy0], [21, sy0], [23, NH]], topS); tri([[27, sy0], [33, sy0], [25, NH]], topS); if (f) { px(20, sy0 + 2, topH); px(28, sy0 + 2, topH); } }
  if (L.outfit === "cardigan") { tri([[24 - 9, sy0], [24 + 9, sy0], [24, sy0 + 20]], inner); if (f) { V(9, 6); collar(); bust(sy0 + 5); for (let i = -6; i <= 6; i++) px(24 + i, sy0 + 9 + Math.round(Math.abs(i) / 3), sh(inner, .8)); rect(16, sy0 + 1, 1, 24, topS); rect(32, sy0 + 1, 1, 24, topS); } else V(3, 3); }
  if (L.outfit === "hoodie") { V(2, 3); ell(24, sy0 + 1, 10, 3, topS, (x, y) => y >= sy0); rect(21, sy0 + 3, 1, 6, inner); rect(27, sy0 + 3, 1, 6, inner); }
  if (L.outfit === "dress") { V(12, 7); collar(); bust(sy0 + 7); fitted(); for (let i = 0; i < 11; i++) px(16 + i, sy0 + 5 + Math.floor(i / 1.4), topS); for (let i = 0; i < 6; i++) px(32 - i, sy0 + 5 + Math.floor(i / 1.4), topS); }
  if (L.acc === "scarf") { ell(24, sy0, 9, 3, acc); rect(25, sy0 + 1, 3, 8, acc); rect(25, sy0 + 1, 1, 8, sh(acc, .8)); }
  if (L.acc === "necklace") { for (let i = -5; i <= 5; i++) px(24 + i, sy0 + 1 + Math.round((i * i) / 9), "#e8c04a"); rect(23, sy0 + 4, 2, 2, "#e8c04a"); px(23, sy0 + 4, "#fff4c0"); }

  // --- head: cranium + tapered jaw ---
  ell(15.2, 20, 1.4, 2.6, skin); ell(32.8, 20, 1.4, 2.6, skin);
  ell(24, 17, 9, 10.5, skin);
  ell(24, 21.5, f ? 7.6 : 8.6, 8.2, skin);
  for (let y = 22; y < 31; y++) { let r = -1; for (let x = 33; x > 24; x--) if (g[y][x] === skin) { r = x; break; } if (r > 0) px(r, y, skinS); }
  if (f) { px(17, 23, skinS); px(31, 23, skinS); } // cheekbones
  px(25, 21, skinS); px(25, 22, skinS); px(23, 23, skinS); px(24, 23, skinS); // nose
  if (L.face === "stubble" || L.face === "beard") ell(24, 26, 8, 5.5, sh(hair, 1.1), (x, y) => y >= 23 && g[y][x] && (L.face === "beard" || (x + y) % 2 === 0));
  if (L.face === "freckles") [[19, 22], [21, 23], [28, 22], [27, 23]].forEach(([x, y]) => px(x, y, mix(skin, skinD, .55)));
  if (L.face === "mole") px(29, 26, skinD);

  // --- expressions ---
  const E = expr, lx = 20, rx = 28, ey = 18;
  const eye = (x) => {
    const left = x < 24;
    if (E === "happy") { px(x - 2, ey + 1, dark); px(x - 1, ey, dark); px(x, ey, dark); px(x + 1, ey + 1, dark); if (f) px(left ? x - 3 : x + 2, ey, dark); return; }
    const h = E === "surprised" ? 3 : E === "frustrated" ? 1 : 2, y0 = ey + (E === "frustrated" ? 1 : 0) - (E === "surprised" ? 1 : 0);
    rect(x - 2, y0, 4, h, "#fbf7f0"); rect(x - 1, y0, 2, h, eyeC); px(left ? x : x - 1, y0 + (h > 1 ? 1 : 0), "#120c0a"); if (h > 1) px(x - 1, y0, "#ffffff");
    const lidY = E === "confident" ? y0 : y0 - 1; rect(x - 2, lidY, 4, 1, dark); if (E === "confident") rect(x - 2, y0, 4, 1, sh(skin, .9));
    if (f) { const shadow = mix(skin, L.accent && L.accent !== "#f3efe6" ? L.accent : "#8a5a7a", .35); rect(x - 2, lidY - 1, 4, 1, shadow); px(left ? x - 3 : x + 2, lidY, dark); px(left ? x - 3 : x + 2, lidY - 1, dark); px(left ? x - 4 : x + 3, lidY - 1, dark); px(left ? x - 4 : x + 3, lidY - 2, dark); px(left ? x - 2 : x + 1, y0 + h, sh(skin, .7)); }
    rect(x - 1, y0 + h, 2, 1, skinS);
  };
  eye(lx); eye(rx);
  const brow = (x) => {
    const c = sh(hair, .8), by = E === "surprised" ? 13 : 15, left = x < 24;
    for (let i = -2; i <= 2; i++) {
      const inner = left ? i : -i; let y = by - (f && Math.abs(i) < 2 ? 1 : 0);
      if (E === "frustrated") y += inner > 0 ? 1 : 0; if (E === "worried") y -= inner > 0 ? 1 : 0; if (E === "confident" && !left) y -= 1;
      px(x + i, y, c); if (!f) px(x + i, y + 1, c);
    }
  };
  brow(lx); brow(rx);
  const my = 25, lipD = sh(lip, .7), lipH = mix(lip, "#ffffff", .3);
  if (E === "happy") { rect(21, my, 7, 1, lipD); px(20, my - 1, lipD); px(28, my - 1, lipD); rect(22, my + 1, 5, 1, "#fbf7f0"); if (f) rect(22, my + 2, 5, 1, lip); }
  else if (E === "frustrated") { rect(22, my + 1, 5, 1, lipD); px(21, my + 2, lipD); px(27, my + 2, lipD); if (f) rect(23, my + 2, 3, 1, lip); }
  else if (E === "worried") { rect(22, my + 1, 5, 1, lipD); px(21, my + 2, lipD); px(27, my + 2, lipD); }
  else if (E === "surprised") { ell(24.5, my + 1, 1.6, 2, "#5a2a2a"); }
  else if (E === "confident") { rect(21, my, 6, 1, lipD); px(27, my - 1, lipD); px(28, my - 1, lipD); if (f) { rect(22, my + 1, 5, 1, lip); rect(23, my + 2, 3, 1, lip); px(24, my + 1, lipH); } }
  else { if (f) { rect(22, my, 6, 1, lipD); px(23, my - 1, lipD); px(25, my - 1, lipD); rect(22, my + 1, 6, 1, lip); rect(23, my + 2, 4, 1, lip); px(24, my + 1, lipH); px(25, my + 1, lipH); } else rect(22, my, 5, 1, lipD); }
  if (f || E === "happy") { const bl = mix(skin, "#e0607a", E === "happy" ? .34 : .18); rect(17, 22, 3, 1, bl); rect(29, 22, 3, 1, bl); }
  if (E === "worried") { px(34, 13, "#9fd8ff"); px(34, 14, "#9fd8ff"); px(33, 15, "#9fd8ff"); }

  // --- front hair (head spans x15–33, y7–31) ---
  const cap = (h = 8, y = 13) => ell(24, y, 10.5, h, hair, (x, yy) => yy <= y);
  if (style === "buzz") ell(24, 13, 10, 7, hair, (x, y) => y <= 11 || (y <= 14 && (x < 16 || x > 32)));
  if (style === "short") { cap(); rect(14, 11, 3, 8, hair); rect(32, 11, 3, 7, hair); tri([[16, 9], [31, 9], [18, 14]], hair); }
  if (style === "pixie") { cap(); tri([[14, 8], [34, 8], [31, 16]], hair); rect(14, 10, 3, 9, hair); rect(32, 10, 2, 6, hair); }
  if (style === "bob") { cap(9, 13); tri([[14, 8], [34, 8], [32, 17]], hair); rect(13, 12, 4, 18, hair); rect(32, 13, 4, 17, hair); rect(13, 29, 4, 1, hairS); rect(32, 29, 4, 1, hairS); for (let y = 14; y < 29; y += 3) px(14, y, hairS); }
  if (style === "long" || style === "waves") { cap(9, 12); tri([[24, 5], [14, 12], [15, 26]], hair); tri([[24, 5], [34, 12], [33, 26]], hair); rect(12, 14, 4, 30, hair); rect(32, 14, 4, 30, hair); px(24, 5, hairS); for (let y = 16; y < 44; y += 3) { px(13, y, hairS); px(34, y + 1, hairS); } if (style === "waves") for (let y = 18; y < 44; y += 4) { px(11, y, hair); px(36, y + 2, hair); } }
  if (style === "pony") { cap(8, 12); tri([[14, 7], [33, 7], [31, 14]], hair); rect(14, 11, 2, 9, hair); rect(32, 11, 2, 6, hair); rect(33, 11, 3, 2, acc); }
  if (style === "bun") { ell(24, 4, 5.5, 4.5, hair); ell(24, 4, 5.5, 4.5, hairS, (x, y) => y > 6); cap(8, 12); rect(14, 12, 2, 4, hair); rect(32, 12, 2, 4, hair); px(15, 18, hair); px(15, 20, hair); px(33, 18, hair); px(33, 20, hair); }
  if (style === "curly") { cap(9, 12); for (let i = 0; i < 9; i++) ell(14 + i * 2.5, 10 + (i % 2), 2.4, 2.4, hair); rect(10, 12, 6, 20, hair); rect(32, 12, 6, 20, hair); for (let y = 13; y < 31; y += 3) { px(11 + (y % 2), y, hairS); px(35 - (y % 2), y, hairS); } }
  for (let y = 3; y < 12; y++) for (let x = 15; x < 24; x++) if (g[y][x] === hair && (x - 15) + (y - 3) * 1.6 > 6 && (x - 15) + (y - 3) * 1.6 < 9) px(x, y, hairH);
  if (f) for (let y = 14; y < 44; y += 1) for (const x of [13, 34]) if (g[y] && g[y][x] === hair && (y % 7 === 0 || y % 7 === 1)) px(x, y, hairH);

  if (L.acc === "glasses") { const fr = "#1d1d22"; for (const x of [lx, rx]) { rect(x - 3, 16, 7, 1, fr); rect(x - 3, 21, 7, 1, fr); rect(x - 3, 16, 1, 6, fr); rect(x + 3, 16, 1, 6, fr); } rect(23, 17, 2, 1, fr); }
  if (L.acc === "earrings") { for (const x of [14, 34]) { px(x, 23, "#e8c04a"); px(x, 24, "#e8c04a"); px(x, 25, "#fff1b0"); } }
  if (L.acc === "clip") { rect(28, 9, 4, 2, "#e8c04a"); px(28, 9, "#fff1b0"); }

  // --- compose with outline and backdrop ---
  const c = document.createElement("canvas"); c.width = N; c.height = NH; const x2 = c.getContext("2d");
  const bg = x2.createLinearGradient(0, 0, 0, NH); bg.addColorStop(0, "#f7e9cc"); bg.addColorStop(1, "#e2c99c"); x2.fillStyle = bg; x2.fillRect(0, 0, N, NH);
  for (let y = 0; y < NH; y++) for (let x = 0; x < N; x++) if (!g[y][x]) { const nb = (g[y - 1] && g[y - 1][x]) || (g[y + 1] && g[y + 1][x]) || g[y][x - 1] || g[y][x + 1]; if (nb) { x2.fillStyle = mix(nb, "#1a1210", .74); x2.fillRect(x, y, 1, 1); } }
  for (let y = 0; y < NH; y++) for (let x = 0; x < N; x++) if (g[y][x]) { x2.fillStyle = g[y][x]; x2.fillRect(x, y, 1, 1); }
  cache.set(key, c); return c;
}

// Pick an expression from an explicit [tag] or from the text itself.
const TAG = /^\[(neutral|happy|frustrated|worried|surprised|confident)\]\s*/i;
export function parseLine(line, fallback = "neutral") {
  const m = line.match(TAG); if (m) return { text: line.replace(TAG, ""), expr: m[1].toLowerCase() };
  const t = line.toLowerCase();
  let expr = fallback;
  if (/thank|works now|it works|perfect|aww|great|yay|love|happy birthday|you remembered|nice work|well done|natural/.test(t)) expr = "happy";
  else if (/!!|again|still|keeps|won't|can't|urgent|ugh|not happy/.test(t)) expr = "frustrated";
  else if (/worried|hacked|scared|sorry|oh no|am i/.test(t)) expr = "worried";
  else if (/guess what|wait,|really\?|whoa|oh!/.test(t)) expr = "surprised";
  return { text: line, expr };
}
