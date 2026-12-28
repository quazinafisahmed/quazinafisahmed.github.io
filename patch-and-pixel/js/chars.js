// PATCH & PIXEL — walking sprites: the cozy 12x18 layered pixel style (auto outline).
// A look = { build:"f"|"m", hairStyle, outfit, bottom:"pants"|"skirt", acc, shirt, hair, skin, pants, accent, inner, eyes, lips, face }.
// Layers, back to front: back hair → torso → legs → face → front hair → accessories.
// The same look drives the dialogue portraits (portrait.js), which carry the detailed, grown-up styling.
export const SW = 14, SH = 19;
const R = (...rows) => rows;
const E12 = "............";

// ---------- faces (rows 2-7) ----------
const FACE = {
  d: { m: R("...ssssss...", "..sesssses..", "..sesssses..", "..srssssrs..", "...ssmmss...", "....ssss...."),
       f: R("...ssssss...", "..sLssssLs..", "..sesssses..", "..srssssrs..", "...ssllss...", "....ssss....") },
  r: { m: R("...sssss....", "..ssssssse..", "..sssssses..", "..sssssrss..", "...ssssms...", "....sss....."),
       f: R("...sssss....", "..sssssssL..", "..sssssses..", "..sssssrss..", "...sssslss..", "....sss.....") },
  u: { m: R("...ssssss...", "..ssssssss..", "..ssssssss..", "..ssssssss..", "...ssssss...", "....ssss...."), f: null },
};
FACE.u.f = FACE.u.m;

// ---------- hair: rows from 0; 'h' = in front of face, 'b' = behind the body ----------
const HAIR = {
  short: { d: R("...hhhhhh...", "..hhhhhhhh..", "..hhhhhhhh..", "..h......h.."), r: R("...hhhhh....", "..hhhhhhh...", "..hhhhhhhh..", "..hhh.......", "..hh........"), u: R("...hhhhhh...", "..hhhhhhhh..", "..hhhhhhhh..", "..hhhhhhhh..", "..hhhhhhhh..", "..hhhhhhhh..", "...hhhhhh...") },
  buzz: { d: R(E12, "...hhhhhh...", "..hhhhhhhh.."), r: R(E12, "...hhhhh....", "..hhhhhhh..."), u: R(E12, "...hhhhhh...", "..hhhhhhhh..", "..hhhhhhhh..", "..hhhhhhhh..", "...hhhhhh...") },
  pixie: { d: R("...hhhhhh...", "..hhhhhhhh..", "..hhhhhhhhh.", "..hhhh...h..", "..h........."), r: R("...hhhhh....", "..hhhhhhhh..", "..hhhhhhhhh.", "..hhh...h...", "..hh........"), u: R("...hhhhhh...", "..hhhhhhhh..", "..hhhhhhhh..", "..hhhhhhhh..", "..hhhhhhhh..", "..hhhhhhhh..", "...hhhhhh...") },
  bob: { d: R("...hhhhhh...", "..hhhhhhhh..", ".hhhhhhhhhh.", ".hhhhh...hh.", ".hh......hh.", ".hh......hh.", ".hhh....hhh."), r: R("...hhhhh....", "..hhhhhhhh..", ".hhhhhhhhhh.", ".hhhhhh.....", ".hhhh.......", ".hhhh.......", ".hhhh......."), u: R("...hhhhhh...", "..hhhhhhhh..", ".hhhhhhhhhh.", ".hhhhhhhhhh.", ".hhhhhhhhhh.", ".hhhhhhhhhh.", ".hhhhhhhhhh.", "..hhhhhhhh..") },
  long: { d: R("...hhhhhh...", "..hhhhhhhh..", ".hhhhhhhhhh.", ".hhh....hhh.", ".hh......hh.", ".hh......hh.", ".hh......hh.", ".bb......bb.", ".bb......bb.", ".bb......bb.", "..b......b.."), r: R("...hhhhh....", "..hhhhhhhh..", ".hhhhhhhhhh.", ".hhhhhh.....", ".hhhh.......", ".hhhh.......", ".hhhh.......", ".bbbb.......", ".bbbb.......", ".bbb........", ".bb........."), u: R("...hhhhhh...", "..hhhhhhhh..", ".hhhhhhhhhh.", ".hhhhhhhhhh.", ".hhhhhhhhhh.", ".hhhhhhhhhh.", ".hhhhhhhhhh.", ".hhhhhhhhhh.", ".hhhhhhhhhh.", ".hhhhhhhhhh.", "..hhhhhhhh..", "...hhhhhh...") },
  waves: { d: R("...hhhhhh...", "..hhhhhhhh..", ".hhhhhhhhhh.", "hhhh....hhhh", "hhh......hhh", ".hh......hh.", "hhh......hhh", "bbb......bbb", ".bb......bb.", "bbb......bbb", ".b........b."), r: R("...hhhhh....", "..hhhhhhhh..", "hhhhhhhhhhh.", "hhhhhhh.....", "hhhhh.......", ".hhhh.......", "hhhh........", "bbbb........", ".bbbb.......", "bbbb........", ".bb........."), u: R("...hhhhhh...", "..hhhhhhhh..", ".hhhhhhhhhh.", "hhhhhhhhhhhh", "hhhhhhhhhhhh", "hhhhhhhhhhhh", "hhhhhhhhhhhh", "hhhhhhhhhhhh", ".hhhhhhhhhh.", "hhhhhhhhhhhh", ".hhhhhhhhhh.", "..hhhhhhhh..") },
  pony: { d: R("...hhhhhh...", "..hhhhhhhh..", "..hhhhhhhhh.", "..hh.....hh.", "..........bb", "..........bb", "...........b"), r: R("...hhhhh....", "..hhhhhhhh..", "..hhhhhhhhh.", ".hhhh.......", "bbh.........", "bb..........", "bb..........", ".b.........."), u: R("...hhhhhh...", "..hhhhhhhh..", "..hhhhhhhh..", "..hhhhhhhh..", "..hhhhhhhh..", "...hhjjhh...", ".....hh.....", ".....hh.....", ".....hh.....", "......h.....") },
  bun: { d: R("....hhhh....", "..hhhhhhhh..", "..hhhhhhhh..", "..hh....hh.."), r: R("..hhh.......", ".hhhhhhhh...", "..hhhhhhhh..", "..hhh.......", "..hh........"), u: R("....hhhh....", "...hhhhhh...", "..hhhhhhhh..", "..hhhhhhhh..", "..hhhhhhhh..", "..hhhhhhhh..", "...hhhhhh...") },
  curly: { d: R("..hhhhhhhh..", ".hhhhhhhhhh.", "hhhhhhhhhhhh", "hhh......hhh", "hh........hh", "hh........hh", ".bh......hb.", ".bb......bb.", "..b......b.."), r: R("..hhhhhhh...", ".hhhhhhhhh..", "hhhhhhhhhhh.", "hhhhhh......", "hhhhh.......", "hhhh........", "bbbb........", ".bbb........"), u: R("..hhhhhhhh..", ".hhhhhhhhhh.", "hhhhhhhhhhhh", "hhhhhhhhhhhh", "hhhhhhhhhhhh", "hhhhhhhhhhhh", "hhhhhhhhhhhh", "hhhhhhhhhhhh", ".hhhhhhhhhh.", "..hhhhhhhh..") },
};
export const HAIRSTYLES = { short: "Short crop", buzz: "Buzz cut", pixie: "Pixie", bob: "Side-swept bob", long: "Long and straight", waves: "Long waves", pony: "High ponytail", bun: "Top bun", curly: "Big curls" };

// ---------- torsos (rows 8-13) ----------
const TORSO = {
  m: {
    shirt: { d: R("..cccccccc..", ".cccccccccc.", ".sccccccccs.", ".sccccccccs.", "..cccccccc..", "..pppppppp.."), r: R("...cccccc...", "..cccccccc..", "..ccscccc...", "..ccscccc...", "..cccccc....", "..pppppp....") },
    blazer: { d: R("..ckkkkkkc..", ".cckkkkkkcc.", ".scckkkkccs.", ".sccckkcccs.", "..cccccccc..", "..pppppppp.."), r: R("...ccccck...", "..ccccccck..", "..ccscccc...", "..ccscccc...", "..cccccc....", "..pppppp....") },
    cardigan: { d: R("..ckkkkkkc..", ".cckkkkkkcc.", ".scckkkkccs.", ".scckkkkccs.", "..cckkkkcc..", "..pppppppp.."), r: R("...cccckk...", "..cccccckk..", "..ccscccc...", "..ccscccc...", "..cccccc....", "..pppppp....") },
    hoodie: { d: R("..cCCCCCCc..", ".cccccccccc.", ".sccccccccs.", ".sccCCCCccs.", "..cccccccc..", "..pppppppp.."), r: R("..CCcccc....", "..cccccccc..", "..ccscccc...", "..ccscCcc...", "..cccccc....", "..pppppp....") },
    dress: null,
  },
  f: {
    shirt: { d: R("...ccsscc...", "..cccssccc..", ".sccccccccs.", ".s.cccccc.s.", "...CCCCCC...", "..pppppppp.."), r: R("....cccc....", "...cccccc...", "...cscccc...", "...cscccc...", "...CCCCC....", "..pppppp....") },
    blazer: { d: R("...cksskc...", "..cckkkkcc..", ".scckkkkccs.", ".s.cckkcc.s.", "...cccccc...", "..pppppppp.."), r: R("....ccck....", "...cccckk...", "...cscccc...", "...csccck...", "...cccccc...", "..pppppp....") },
    cardigan: { d: R("...cksskc...", "..cckkkkcc..", ".scckkkkccs.", ".s.ckkkkc.s.", "...ckkkkc...", "..pppppppp.."), r: R("....ccck....", "...cccckk...", "...csccck...", "...csccck...", "...ccccc....", "..pppppp....") },
    hoodie: { d: R("...cCCCCc...", "..cccccccc..", ".sccccccccs.", ".s.cccccc.s.", "...cccccc...", "..pppppppp.."), r: R("...CCccc....", "...cccccc...", "...cscccc...", "...cscCcc...", "...ccccc....", "..pppppp....") },
    dress: { d: R("...ccsscc...", "..cccsCccc..", ".sccccccccs.", ".s.cccccc.s.", "...CCCCCC...", "..cccccccc.."), r: R("....cccc....", "...cccccc...", "...cscccc...", "...cscccc...", "...CCCCC....", "..ccccccc...") },
  },
};
TORSO.m.dress = TORSO.f.dress;
export const OUTFITS = { shirt: "Shirt / blouse", blazer: "Blazer", cardigan: "Cardigan", hoodie: "Hoodie", dress: "Wrap dress" };

// ---------- legs (rows 14-16), 3 frames ----------
const LEGS = {
  pants: { d: [R("..ppp..ppp..", "..ppp..ppp..", "..ooo..ooo.."), R("..ppp..ppp..", "..ooo..ppp..", "......ooo..."), R("..ppp..ppp..", "..ppp..ooo..", "..ooo.......")],
           r: [R("...pppp.....", "...pppp.....", "...ooooo...."), R("..pp...pp...", "..pp....pp..", "..ooo...ooo."), R("...pp.pp....", "...pp.pp....", "...oo.ooo...")] },
  skirt: { d: [R("..pppppppp..", "...tt..tt...", "...oo..oo..."), R("..pppppppp..", "..tt...tt...", "..oo....oo.."), R("..pppppppp..", "...tt...tt..", "..oo....oo..")],
           r: [R("..ppppppp...", "...tt.......", "...ooo......"), R("..ppppppp...", "..tt..tt....", "..oo...oo..."), R("..ppppppp...", "...t.t......", "...o.oo.....")] },
  dress: { d: [R(".cccccccccc.", "...tt..tt...", "...oo..oo..."), R(".cccccccccc.", "..tt...tt...", "..oo....oo.."), R(".cccccccccc.", "...tt...tt..", "..oo....oo..")],
           r: [R(".cccccccc...", "...tt.......", "...ooo......"), R(".cccccccc...", "..tt..tt....", "..oo...oo..."), R(".cccccccc...", "...t.t......", "...o.oo.....")] },
};

// ---------- accessories ----------
const ACC = {
  glasses: { d: [[4, "..g.g..g.g.."]], r: [[4, ".....g.g.g.."]], u: [] },
  earrings: { d: [[6, "..j......j.."]], r: [[6, "....j......."]], u: [] },
  necklace: { d: [[8, "....jjjj...."]], r: [[8, ".......j...."]], u: [] },
  scarf: { d: [[7, "....SSSS...."], [8, "...SSSSSS..."], [9, ".....SS....."]], r: [[7, "...SSSS....."], [8, "...SSSS....."]], u: [[7, "....SSSS...."], [8, "...SSSSSS..."]] },
  clip: { d: [[1, "........jj.."]], r: [[1, "......jj...."]], u: [] },
};
export const ACCESSORIES = { none: "None", glasses: "Glasses", earrings: "Earrings", necklace: "Necklace", scarf: "Scarf", clip: "Hair clip" };

const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; r = Math.max(0, Math.min(255, r * k)); g = Math.max(0, Math.min(255, g * k)); b = Math.max(0, Math.min(255, b * k)); return "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1); };
const mix = (a, b, t) => { const p = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; const A = p(a), B = p(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };

export function normLook(l) {
  return { build: l.build || "m", hairStyle: l.hairStyle || (l.build === "f" ? "long" : "short"), outfit: l.outfit || "shirt", bottom: l.bottom || "pants", acc: l.acc || "none",
    shirt: l.shirt || "#3f6e5a", hair: l.hair || "#3a2a20", skin: l.skin || "#e0b48c", pants: l.pants || "#34313c", accent: l.accent || "#c9a24a", inner: l.inner || "#f3efe6",
    eyes: l.eyes || null, lips: l.lips || null, face: l.face || null };
}

const cache = new Map();
// frame: 0 stand, 1 and 2 walking (3 is treated as standing, for callers that cycle four frames)
export function sprite(look, dir, frame = 0, blink = false) {
  if (frame > 2) frame = 0;
  const L = normLook(look), key = JSON.stringify(L) + dir + frame + (blink ? "b" : "");
  if (cache.has(key)) return cache.get(key);
  const side = dir === "l" || dir === "r", D = side ? "r" : dir === "u" ? "u" : "d";
  const grid = Array.from({ length: 18 }, () => Array(12).fill(null));
  const pal = { h: L.hair, b: shade(L.hair, .82), s: L.skin, e: "#2a1f1a", L: "#2a1f1a", r: mix(L.skin, "#e0607a", L.build === "f" ? .35 : .2), m: mix(L.skin, "#7a3428", .55), z: shade(L.skin, .78), l: L.lips || "#b8505a", c: L.shirt, C: L.outfit === "dress" ? shade(L.shirt, .72) : L.outfit === "hoodie" ? shade(L.shirt, .8) : L.accent,
    k: L.inner, p: L.pants, t: L.bottom === "skirt" || L.outfit === "dress" ? mix(L.skin, "#3a3036", .55) : L.skin, o: L.build === "f" ? "#5a2a2a" : "#2a2220", g: "#1d1d22", j: "#e8c04a", S: L.accent };
  const put = (rows, from, only) => rows.forEach((r, i) => { const y = from + i; if (y < 0 || y > 17 || !r) return; [...r].forEach((ch, x) => { if (ch === "." || (only && !only.includes(ch))) return; grid[y][x] = ch; }); });
  const hair = HAIR[L.hairStyle] || HAIR.short, hrows = hair[D] || [];
  const bottom = L.outfit === "dress" ? "dress" : L.bottom;
  // 1 back hair, swaying with the walk
  if (D !== "u") { const off = frame === 1 ? -1 : frame === 2 ? (D === "r" ? 0 : 1) : 0; put(hrows.map(r => off < 0 ? r.slice(1) + "." : off > 0 ? "." + r.slice(0, 11) : r), 0, "b"); }
  // 2 torso + legs
  const T = (TORSO[L.build] || TORSO.m)[L.outfit] || TORSO[L.build].shirt;
  const trows = T[D === "u" ? "d" : D].map((r, i) => D === "u" ? (i < 2 ? r.replace(/[ks]/g, "c") : r.replace(/k/g, "c")) : r);
  put(trows, 8);
  put((LEGS[bottom] || LEGS.pants)[D === "u" ? "d" : D][frame], 14);
  // 3 face / head (blinking closes the lower eye row; the lash or upper eye row stays as the closed lid)
  put((FACE[D][L.build] || FACE[D].m).map((r, i) => blink && i === 2 ? r.replace(/e/g, "z") : r), 2);
  // arms swing with the walk: hands move a pixel against each other (front/back) or forward/back (side)
  if (frame) {
    const sw = frame === 1 ? 1 : -1;
    if (D === "r") { for (const y of [10, 11]) { const x = grid[y].indexOf("s"); if (x > 0 && x < 11) { grid[y][x] = "c"; grid[y][x + sw] = "s"; } } }
    else { const moves = []; for (const y of [10, 11]) for (const x of [1, 10]) if (grid[y][x] === "s") { moves.push([y, x]); grid[y][x] = null; }
      for (const [y, x] of moves) { const ny = y + (x === 1 ? -sw : sw); if (ny >= 9 && ny <= 12) grid[ny][x] = "s"; } }
  }
  // 4 hair in front (back view: all hair on top)
  put(hrows.map(r => D === "u" ? r.replace(/b/g, "h") : r), 0, "hj");
  // 5 accessories
  if (L.acc !== "none" && ACC[L.acc]) for (const [y, r] of ACC[L.acc][D]) put([r], y);
  const c = document.createElement("canvas"); c.width = SW; c.height = SH; const g = c.getContext("2d");
  const flip = (x) => dir === "l" ? 11 - x : x;
  g.fillStyle = "#2a1d18";
  for (let y = 0; y < 18; y++) for (let x = 0; x < 12; x++) if (grid[y][x]) { const X = flip(x) + 1; g.fillRect(X - 1, y, 3, 1); g.fillRect(X, Math.max(0, y - 1), 1, 3); }
  for (let y = 0; y < 18; y++) for (let x = 0; x < 12; x++) { const ch = grid[y][x]; if (!ch) continue; g.fillStyle = pal[ch] || "#f0f"; g.fillRect(flip(x) + 1, y, 1, 1); }
  if (D !== "u") { g.fillStyle = "rgba(255,255,255,.22)"; for (let x = 3; x < 9; x++) if (grid[1][x] === "h") g.fillRect(flip(x) + 1, 1, 1, 1); }
  g.fillStyle = "rgba(255,255,255,.12)"; for (let x = 2; x < 10; x++) if (grid[9][x] === "c") g.fillRect(flip(x) + 1, 9, 1, 1);
  cache.set(key, c); return c;
}
