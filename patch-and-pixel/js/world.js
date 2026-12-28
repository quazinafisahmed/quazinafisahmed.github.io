// Office world: tile map, pixel-art rendering, collision, pathfinding and character sprites. All art is drawn in code.
export const T = 16, W = 46, H = 38;

export const ROOMS = [
  { id: "server", n: "Server Room", x0: 0, y0: 0, x1: 11, y1: 9, f: "t", doors: [[6, 9]], lock: 3 },
  { id: "soc", n: "SOC Room", x0: 11, y0: 0, x1: 22, y1: 9, f: "d", doors: [[17, 9]], lock: 7 },
  { id: "netops", n: "Network Operations", x0: 22, y0: 0, x1: 33, y1: 9, f: "n", doors: [[28, 9]] },
  { id: "meeting", n: "Meeting Room", x0: 33, y0: 0, x1: 45, y1: 9, f: "w", doors: [[39, 9]] },
  { id: "training", n: "Training Room", x0: 0, y0: 12, x1: 11, y1: 20, f: "m", doors: [[6, 12]] },
  { id: "helpdesk", n: "IT Helpdesk", x0: 11, y0: 12, x1: 22, y1: 20, f: "c", doors: [[17, 12], [17, 20], [22, 16]] },
  { id: "open", n: "Open Office", x0: 22, y0: 12, x1: 34, y1: 20, f: "o", doors: [[28, 12], [28, 20], [22, 16]] },
  { id: "hr", n: "HR", x0: 34, y0: 12, x1: 45, y1: 20, f: "w", doors: [[39, 12]] },
  { id: "break", n: "Break Room", x0: 0, y0: 23, x1: 15, y1: 30, f: "w", doors: [[8, 23]] },
  { id: "reception", n: "Reception", x0: 15, y0: 23, x1: 31, y1: 30, f: "r", doors: [[22, 23], [23, 23], [22, 30], [23, 30]] },
  { id: "office", n: "David's Office", x0: 31, y0: 23, x1: 45, y1: 30, f: "k", doors: [[38, 23]] },
];

// x,y,w,h in tiles. s = solid. i = interaction id. wall = mounted on wall row.
export const OBJS = [
  { k: "ws", x: 14, y: 14, w: 2, h: 1, s: 1, i: "workstation" },
  { k: "desk", x: 18, y: 14, w: 2, h: 1, s: 1, i: "sarahdesk" }, { k: "desk", x: 14, y: 17, w: 2, h: 1, s: 1, i: "desk3" }, { k: "desk", x: 18, y: 17, w: 2, h: 1, s: 1, i: "desk2" },
  { k: "printer", x: 21, y: 18, w: 1, h: 1, s: 1, i: "printer" }, { k: "plant", x: 12, y: 13, w: 1, h: 1, s: 1 }, { k: "plant", x: 12, y: 19, w: 1, h: 1, s: 1 }, { k: "plant", x: 33, y: 19, w: 1, h: 1, s: 1 },
  { k: "desk", x: 23, y: 14, w: 2, h: 1, s: 1, i: "emp", d: 0 }, { k: "desk", x: 26, y: 14, w: 2, h: 1, s: 1, i: "emp", d: 1 }, { k: "desk", x: 29, y: 14, w: 2, h: 1, s: 1, i: "emp", d: 2 }, { k: "desk", x: 32, y: 14, w: 2, h: 1, s: 1, i: "emp", d: 3 },
  { k: "desk", x: 23, y: 17, w: 2, h: 1, s: 1, i: "emp", d: 4 }, { k: "desk", x: 26, y: 17, w: 2, h: 1, s: 1, i: "emp", d: 5 }, { k: "desk", x: 29, y: 17, w: 2, h: 1, s: 1, i: "emp", d: 6 }, { k: "desk", x: 32, y: 17, w: 2, h: 1, s: 1, i: "emp", d: 7 },
  { k: "board", x: 19, y: 12, w: 3, h: 1, s: 1, i: "board", wall: 1 }, { k: "board", x: 30, y: 12, w: 3, h: 1, s: 1, i: "obboard", wall: 1 },
  { k: "rack", x: 2, y: 2, w: 1, h: 2, s: 1, i: "rack" }, { k: "rack", x: 4, y: 2, w: 1, h: 2, s: 1, i: "rack" }, { k: "rack", x: 6, y: 2, w: 1, h: 2, s: 1, i: "rack" }, { k: "rack", x: 8, y: 2, w: 1, h: 2, s: 1, i: "rack" },
  { k: "rack", x: 2, y: 5, w: 1, h: 2, s: 1, i: "rack" }, { k: "rack", x: 4, y: 5, w: 1, h: 2, s: 1, i: "rack" }, { k: "rack", x: 8, y: 5, w: 1, h: 2, s: 1, i: "rack" }, { k: "ups", x: 9, y: 7, w: 1, h: 1, s: 1, i: "ups" }, { k: "kvm", x: 6, y: 5, w: 1, h: 1, s: 1, i: "kvm" },
  { k: "screen", x: 13, y: 0, w: 6, h: 1, s: 1, wall: 1 }, { k: "desk", x: 13, y: 3, w: 3, h: 1, s: 1, i: "socdesk" }, { k: "desk", x: 18, y: 3, w: 3, h: 1, s: 1, i: "socdesk" }, { k: "desk", x: 13, y: 6, w: 3, h: 1, s: 1, i: "socdesk" },
  { k: "desk", x: 25, y: 3, w: 2, h: 1, s: 1, i: "marcusdesk" }, { k: "rack", x: 31, y: 2, w: 1, h: 2, s: 1, i: "switch" }, { k: "screen", x: 26, y: 0, w: 4, h: 1, s: 1, i: "netmap", wall: 1 }, { k: "plant", x: 23, y: 7, w: 1, h: 1, s: 1 },
  { k: "table", x: 36, y: 3, w: 6, h: 3, s: 1, i: "meeting" }, { k: "board", x: 37, y: 0, w: 4, h: 1, s: 1, wall: 1, i: "meetboard" }, { k: "plant", x: 44, y: 1, w: 1, h: 1, s: 1 },
  { k: "board", x: 1, y: 12, w: 4, h: 1, s: 1, i: "skillboard", wall: 1 }, { k: "desk", x: 2, y: 15, w: 2, h: 1, s: 1, i: "training", d: "cli" }, { k: "desk", x: 6, y: 15, w: 2, h: 1, s: 1, i: "training", d: "net" },
  { k: "desk", x: 2, y: 18, w: 2, h: 1, s: 1, i: "training", d: "win" }, { k: "desk", x: 6, y: 18, w: 2, h: 1, s: 1, i: "training", d: "sec" }, { k: "shelf", x: 10, y: 13, w: 1, h: 2, s: 1, i: "shelf" },
  { k: "desk", x: 38, y: 15, w: 2, h: 1, s: 1, i: "emilydesk" }, { k: "cabinet", x: 43, y: 13, w: 1, h: 2, s: 1, i: "cabinet" }, { k: "plant", x: 35, y: 19, w: 1, h: 1, s: 1 }, { k: "cabinet", x: 42, y: 13, w: 1, h: 2, s: 1 },
  { k: "coffee", x: 2, y: 24, w: 1, h: 1, s: 1, i: "coffee" }, { k: "counter", x: 3, y: 24, w: 3, h: 1, s: 1, i: "coffee" }, { k: "fridge", x: 6, y: 24, w: 1, h: 1, s: 1, i: "fridge" },
  { k: "vending", x: 14, y: 24, w: 1, h: 1, s: 1, i: "vending" }, { k: "table", x: 6, y: 27, w: 3, h: 1, s: 1 }, { k: "couch", x: 11, y: 28, w: 3, h: 1, s: 1, i: "couch" }, { k: "plant", x: 1, y: 29, w: 1, h: 1, s: 1 },
  { k: "frontdesk", x: 18, y: 25, w: 4, h: 1, s: 1, i: "reception" }, { k: "couch", x: 27, y: 27, w: 3, h: 1, s: 1 }, { k: "plant", x: 16, y: 24, w: 1, h: 1, s: 1 }, { k: "plant", x: 30, y: 24, w: 1, h: 1, s: 1 }, { k: "logo", x: 24, y: 23, w: 3, h: 1, s: 1, wall: 1, i: "logo" },
  { k: "desk", x: 37, y: 26, w: 3, h: 1, s: 1, i: "daviddesk" }, { k: "shelf", x: 44, y: 24, w: 1, h: 2, s: 1 }, { k: "plant", x: 32, y: 24, w: 1, h: 1, s: 1 },
  { k: "window", x: 23, y: 0, w: 2, h: 1, s: 1, wall: 1 }, { k: "window", x: 34, y: 0, w: 2, h: 1, s: 1, wall: 1 }, { k: "window", x: 42, y: 0, w: 2, h: 1, s: 1, wall: 1 },
  { k: "window", x: 3, y: 30, w: 2, h: 1, s: 1, wall: 1 }, { k: "window", x: 10, y: 30, w: 2, h: 1, s: 1, wall: 1 }, { k: "window", x: 34, y: 30, w: 2, h: 1, s: 1, wall: 1 }, { k: "window", x: 40, y: 30, w: 2, h: 1, s: 1, wall: 1 }, { k: "window", x: 17, y: 30, w: 2, h: 1, s: 1, wall: 1 }, { k: "window", x: 27, y: 30, w: 2, h: 1, s: 1, wall: 1 },
  { k: "xtree", x: 29, y: 24, w: 1, h: 1, s: 1, i: "xtree" },
  { k: "fountain", x: 8, y: 33, w: 2, h: 2, s: 1, i: "fountain" }, { k: "flowers", x: 3, y: 32, w: 3, h: 1, s: 1 }, { k: "flowers", x: 12, y: 32, w: 3, h: 1, s: 1 }, { k: "bench", x: 4, y: 35, w: 2, h: 1, s: 1, i: "bench" }, { k: "bench", x: 12, y: 35, w: 2, h: 1, s: 1, i: "bench2" },
  { k: "tree", x: 1, y: 33, w: 1, h: 1, s: 1 }, { k: "tree", x: 7, y: 36, w: 1, h: 1, s: 1 }, { k: "tree", x: 16, y: 33, w: 1, h: 1, s: 1 }, { k: "tree", x: 16, y: 36, w: 1, h: 1, s: 1 }, { k: "tree", x: 44, y: 32, w: 1, h: 1, s: 1 }, { k: "tree", x: 40, y: 36, w: 1, h: 1, s: 1 },
  { k: "bench", x: 26, y: 33, w: 2, h: 1, s: 1, i: "bench" }, { k: "sign", x: 30, y: 32, w: 1, h: 1, s: 1, i: "psign" }, { k: "lamp", x: 20, y: 32, w: 1, h: 1, s: 1 }, { k: "lamp", x: 25, y: 32, w: 1, h: 1, s: 1 },
  { k: "car", x: 33, y: 34, w: 2, h: 1, s: 1, i: "car", c: "#c0563b" }, { k: "car", x: 36, y: 34, w: 2, h: 1, s: 1, c: "#4a6b8a" }, { k: "car", x: 41, y: 34, w: 2, h: 1, s: 1, c: "#d8c25a" },
];


// decorations (rugs and wall art are not solid; bushes, trees and flower beds are)
OBJS.push(
  { k: "rug", x: 35, y: 2, w: 8, h: 5, c: ["#3b5a8b", "#e9b36a"] }, { k: "rug", x: 5, y: 26, w: 5, h: 3, c: ["#c0563b", "#f6d55c"] }, { k: "rug", x: 36, y: 25, w: 5, h: 3, c: ["#2f6b5a", "#e9b36a"] },
  { k: "rug", x: 36, y: 14, w: 5, h: 3, c: ["#8a5a9a", "#f2c4d0"] }, { k: "rug", x: 27, y: 26, w: 3, h: 2, c: ["#2f8f80", "#f6d55c"] },
  { k: "art", x: 12, y: 12, w: 1, h: 1, v: 1, wall: 1 }, { k: "art", x: 23, y: 12, w: 2, h: 1, v: 0, wall: 1 }, { k: "art", x: 42, y: 12, w: 2, h: 1, v: 0, wall: 1 }, { k: "art", x: 36, y: 12, w: 1, h: 1, v: 2, wall: 1 },
  { k: "art", x: 12, y: 23, w: 2, h: 1, v: 3, wall: 1 }, { k: "art", x: 2, y: 23, w: 1, h: 1, v: 2, wall: 1 }, { k: "art", x: 17, y: 23, w: 2, h: 1, v: 0, wall: 1 }, { k: "art", x: 28, y: 23, w: 2, h: 1, v: 0, wall: 1 },
  { k: "art", x: 33, y: 23, w: 2, h: 1, v: 0, wall: 1 }, { k: "art", x: 43, y: 23, w: 1, h: 1, v: 2, wall: 1 }, { k: "art", x: 32, y: 0, w: 1, h: 1, v: 1, wall: 1 },
  { k: "art", x: 3, y: 20, w: 2, h: 1, v: 0, wall: 1 }, { k: "art", x: 13, y: 20, w: 1, h: 1, v: 1, wall: 1 }, { k: "art", x: 25, y: 20, w: 2, h: 1, v: 3, wall: 1 }, { k: "art", x: 41, y: 20, w: 2, h: 1, v: 0, wall: 1 },
  { k: "art", x: 3, y: 9, w: 1, h: 1, v: 1, wall: 1 }, { k: "art", x: 14, y: 9, w: 1, h: 1, v: 1, wall: 1 }, { k: "art", x: 24, y: 9, w: 2, h: 1, v: 0, wall: 1 }, { k: "art", x: 35, y: 9, w: 2, h: 1, v: 3, wall: 1 },
  { k: "plant", x: 10, y: 19, w: 1, h: 1, s: 1 }, { k: "plant", x: 1, y: 13, w: 1, h: 1, s: 1 }, { k: "plant", x: 44, y: 29, w: 1, h: 1, s: 1 }, { k: "plant", x: 44, y: 19, w: 1, h: 1, s: 1 }, { k: "plant", x: 21, y: 1, w: 1, h: 1, s: 1 },
  { k: "bush", x: 11, y: 31, w: 1, h: 1, s: 1 }, { k: "bush", x: 14, y: 31, w: 1, h: 1, s: 1 }, { k: "bush", x: 18, y: 31, w: 1, h: 1, s: 1 }, { k: "bush", x: 26, y: 31, w: 1, h: 1, s: 1 }, { k: "bush", x: 28, y: 31, w: 1, h: 1, s: 1 },
  { k: "bush", x: 0, y: 31, w: 1, h: 1, s: 1 }, { k: "bush", x: 19, y: 34, w: 1, h: 1, s: 1 },
  { k: "flowers", x: 18, y: 36, w: 2, h: 1, s: 1 }, { k: "flowers", x: 25, y: 36, w: 3, h: 1, s: 1 }, { k: "flowers", x: 6, y: 31, w: 3, h: 1, s: 1 },
  { k: "tree", x: 29, y: 36, w: 1, h: 1, s: 1 }, { k: "tree", x: 13, y: 37, w: 1, h: 1, s: 1 },
);

export const SPOTS = {
  office: [38, 25], meeting: [37, 6], bench: [26, 34], sarahDesk: [19, 15], coffee: [2, 25], training: [7, 14], netops: [26, 4],
  serverDoor: [6, 10], soc: [16, 5], hr: [39, 14], fountain: [10, 35], breakTable: [[5, 27], [9, 27], [7, 28], [6, 26], [8, 26]],
};

let grid, solid, base, level = 1;
const rnd = (x, y, s = 0) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };

export function build(lv) {
  level = lv;
  grid = Array.from({ length: H }, (_, y) => Array.from({ length: W }, () => (y > 30 ? "g" : "h")));
  for (let y = 31; y < H; y++) { grid[y][22] = grid[y][23] = "p"; for (let x = 30; x < 45; x++) if (y >= 33 && y <= 35) grid[y][x] = "a"; }
  for (let x = 0; x < W; x++) { grid[0][x] = grid[30][x] = "#"; }
  for (let y = 0; y <= 30; y++) { grid[y][0] = grid[y][45] = "#"; }
  for (const r of ROOMS) {
    for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++)
      grid[y][x] = (y === r.y0 || y === r.y1 || x === r.x0 || x === r.x1) ? "#" : r.f;
  }
  for (const r of ROOMS) for (const [x, y] of r.doors) grid[y][x] = r.f === "t" || r.f === "d" ? r.f : "h";
  for (let y = 24; y < 30; y++) for (let x = 20; x < 27; x++) if (y > 25 && y < 29) grid[y][x] = "R";
  solid = grid.map(row => row.map(c => c === "#"));
  for (const o of OBJS) for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) if (o.s) solid[y][x] = true;
  base = document.createElement("canvas"); base.width = W * T; base.height = H * T;
  const g = base.getContext("2d");
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) tile(g, x, y);
  // daylight from the windows falls on the floor in front of them
  for (const o of OBJS) if (o.k === "window" && o.y === 0) { g.fillStyle = "rgba(255,244,200,.16)"; g.fillRect(o.x * T - 4, T, o.w * T + 8, 2 * T); g.fillStyle = "rgba(255,244,200,.10)"; g.fillRect(o.x * T - 8, 3 * T, o.w * T + 16, T); }
  for (const o of OBJS) if (o.k === "rug") obj(g, o);
  for (const r of ROOMS) for (const [x, y] of r.doors) drawDoor(g, r, x, y);
  placeSigns();
  const onSign = (o) => SIGNS.some(sg => o.y * T + 4 === sg.y && o.x * T < sg.x + sg.w && (o.x + o.w) * T > sg.x);
  for (const o of [...OBJS].filter(o => o.k !== "rug").sort((a, b) => (a.wall ? -1 : 0) - (b.wall ? -1 : 0) || a.y - b.y)) if (!(o.k === "art" && onSign(o))) obj(g, o);
  if (DEC) { for (const [x0, x1, y] of [[1, 10, 12], [12, 17, 12], [24, 27, 12], [16, 22, 23], [27, 30, 23], [1, 7, 23], [34, 37, 23]]) garland(g, x0 * T, x1 * T, y * T + 3); }
  for (const sg of SIGNS) drawSign(g, sg);
  for (const r of ROOMS) if (r.lock && lv < r.lock) for (const [x, y] of r.doors) { const g2 = g; g2.fillStyle = "#7a5a3a"; g2.fillRect(x * T, y * T, T, T); g2.fillStyle = "#c9a24a"; g2.fillRect(x * T + 11, y * T + 8, 2, 2); g2.fillStyle = "#e8251a"; g2.fillRect(x * T + 6, y * T + 3, 4, 2); }
}


// ---------- room signs: a tiny 3x5 pixel font on wooden plaques beside each room's main door ----------
const GL = { A: "010101111101101", B: "110101110101110", C: "011100100100011", D: "110101101101110", E: "111100110100111", F: "111100110100100", G: "011100101101011",
  H: "101101111101101", I: "111010010010111", K: "101101110101101", L: "100100100100111", M: "101111111101101", N: "110101101101101", O: "010101101101010",
  P: "110101110100100", R: "110101110101101", S: "011100010001110", T: "111010010010010", U: "101101101101111", V: "101101101101010", W: "101101111111101", " ": "000000000000000" };
const SIGN = { server: "SERVERS", soc: "SOC", netops: "NETOPS", meeting: "MEETING", training: "TRAINING", helpdesk: "HELPDESK", open: "OFFICE", hr: "HR", break: "BREAK", office: "DAVID" };
export const SIGNS = [];
function placeSigns() {
  SIGNS.length = 0;
  for (const r of ROOMS) {
    const txt = SIGN[r.id]; if (!txt) continue; const [dx, dy] = r.doors[0], wpx = txt.length * 4 + 5, wt = Math.ceil(wpx / T);
    const free = (x0) => x0 > r.x0 && x0 + wt - 1 < r.x1 && [...Array(wt)].every((_, i) => !OBJS.some(o => o.wall && o.k !== "art" && o.y === dy && x0 + i >= o.x && x0 + i < o.x + o.w) && !r.doors.some(([x, y]) => y === dy && x === x0 + i));
    const x0 = free(dx + 1) ? dx + 1 : free(dx - wt) ? dx - wt : null; if (x0 === null) continue;
    SIGNS.push({ room: r.id, txt, x: x0 * T + Math.floor((wt * T - wpx) / 2), y: dy * T + 4, w: wpx });
  }
}
function drawSign(g, s) {
  const accent = s.room === "training" ? "#2f8f80" : s.room === "soc" ? "#5a4a8a" : s.room === "server" ? "#3b4a6b" : "#b5523b";
  g.fillStyle = "#2a1d18"; g.fillRect(s.x - 1, s.y - 1, s.w + 2, 10);
  g.fillStyle = "#8a5f3c"; g.fillRect(s.x, s.y, s.w, 8); g.fillStyle = "#a87648"; g.fillRect(s.x, s.y, s.w, 1);
  g.fillStyle = accent; g.fillRect(s.x, s.y + 7, s.w, 1);
  g.fillStyle = "#fff4dc"; [...s.txt].forEach((ch, i) => { const b = GL[ch] || GL[" "]; for (let k = 0; k < 15; k++) if (b[k] === "1") g.fillRect(s.x + 3 + i * 4 + (k % 3), s.y + 1 + Math.floor(k / 3), 1, 1); });
  if (s.room === "training") { g.fillStyle = "#f2c94c"; g.fillRect(s.x + s.w + 2, s.y + 1, 5, 2); g.fillRect(s.x + s.w + 3, s.y + 3, 3, 2); g.fillStyle = "#2a1d18"; g.fillRect(s.x + s.w + 6, s.y + 3, 1, 3); }
}
// door frames: posts and a lintel on wall doors, a welcome mat on the floor side
function drawDoor(g, r, x, y) {
  const px = x * T, py = y * T, horiz = y === r.y0 || y === r.y1;
  if (horiz) {
    g.fillStyle = "#5b3e28"; g.fillRect(px - 1, py, 3, T); g.fillRect(px + T - 2, py, 3, T);
    g.fillStyle = "#8a6342"; g.fillRect(px, py, 1, T); g.fillRect(px + T - 1, py, 1, T);
    const my = y === r.y0 ? py + T + 1 : py - 5; g.fillStyle = r.id === "training" ? "#2f8f80" : "#8a4a3a"; g.fillRect(px + 2, my, T - 4, 4); g.fillStyle = "rgba(255,244,220,.35)"; g.fillRect(px + 3, my + 1, T - 6, 1);
  } else { g.fillStyle = "#5b3e28"; g.fillRect(px, py - 1, T, 3); g.fillRect(px, py + T - 2, T, 3); }
}

// every door tile, with the tiles on either side of it, so the game can prompt and walk the player through
export function doorAt(tx, ty) {
  for (const r of ROOMS) for (const [x, y] of r.doors) if (x === tx && y === ty) {
    const horiz = y === r.y0 || y === r.y1, inward = horiz ? [0, y === r.y0 ? 1 : -1] : [x === r.x0 ? 1 : -1, 0];
    return { room: r, x, y, inside: [x + inward[0], y + inward[1]], outside: [x - inward[0], y - inward[1]] };
  }
  return null;
}
export const lockedDoor = (tx, ty) => { for (const r of ROOMS) if (r.lock && level < r.lock) for (const [x, y] of r.doors) if (x === tx && y === ty) return r; return null; };
export const blocked = (tx, ty) => tx < 0 || ty < 0 || tx >= W || ty >= H || solid[ty][tx] || !!lockedDoor(tx, ty);
export const roomAt = (tx, ty) => ROOMS.find(r => tx > r.x0 && tx < r.x1 && ty > r.y0 && ty < r.y1) || (ty > 30 ? { n: tx < 20 ? "Courtyard" : tx >= 29 ? "Parking" : "Front path", out: 1 } : { n: "Hallway" });
export const objAt = (tx, ty) => OBJS.find(o => o.i && tx >= o.x && tx < o.x + o.w && ty >= o.y && ty < o.y + o.h);

// ---------- environment art: every tile and object is drawn in code at 1 logical pixel = 1 game pixel ----------
// Palette: warm woods, creams and greens; the SOC stays dark on purpose.
const FL = { c: ["#62a199", "#5a958d", "#70b0a7"], m: ["#93c49c", "#89b992", "#a3d0aa"], o: ["#a9b67f", "#9faa76", "#b8c48d"], n: ["#86a98f", "#7c9e85", "#94b79c"], k: ["#b06a5c", "#a35f52", "#c27e6e"],
  d: ["#353b54", "#30354c", "#3d4460"], w: ["#c9925b", "#ba8550", "#d8a066"], t: ["#dcdfd8", "#cbcec6", "#eef0ea"], h: ["#ead7b0", "#dfcaa0", "#f3e3c0"], r: ["#efe0c2", "#e2d1b0", "#f8ecd4"],
  R: ["#b4493b", "#a23f33", "#d27a4c"], g: ["#72b552", "#62a245", "#8cca63"], p: ["#d3bc8e", "#c2ab7e", "#e2cda2"], a: ["#5d6066", "#55585e", "#6a6d73"] };
const DEC = new Date().getMonth() === 11; // seasonal decorations in December
function tile(g, x, y) {
  const c = grid[y][x], px = x * T, py = y * T, R = (i) => rnd(x, y, i);
  if (c === "#") return wall(g, x, y, px, py);
  const [a, b, hi] = FL[c] || FL.h;
  g.fillStyle = a; g.fillRect(px, py, T, T); g.fillStyle = b;
  if (c === "w") { // staggered planks with grain
    for (let i = 0; i < 4; i++) { g.fillStyle = b; g.fillRect(px, py + i * 4 + 3, T, 1); const sx = ((x * 7 + i * 5 + y * 3) % 12) + 2; g.fillRect(px + sx, py + i * 4, 1, 3); g.fillStyle = hi; if (R(i) > .55) g.fillRect(px + ((R(i + 9) * 12) | 0), py + i * 4 + 1, 3, 1); }
  } else if (c === "t") { g.fillRect(px, py, T, 1); g.fillRect(px, py, 1, T); g.fillStyle = hi; g.fillRect(px + 2, py + 2, 5, 1); }
  else if (c === "h" || c === "r") { // warm checker tiles with grout, a little sheen
    g.fillStyle = (x + y) % 2 ? b : a; g.fillRect(px, py, T, T); g.fillStyle = "rgba(120,90,50,.18)"; g.fillRect(px, py + 15, T, 1); g.fillRect(px + 15, py, 1, T);
    g.fillStyle = hi; g.fillRect(px + 2, py + 2, 4, 1); if (c === "r" && R(1) > .6) { g.fillStyle = "rgba(190,160,120,.35)"; g.fillRect(px + 4, py + 9, 6, 1); g.fillRect(px + 9, py + 8, 3, 1); }
  } else if (c === "p") { g.fillStyle = b; g.fillRect(px, py + 7, T, 1); g.fillRect(px + (y % 2 ? 4 : 11), py, 1, 7); g.fillRect(px + (y % 2 ? 11 : 4), py + 8, 1, 8); g.fillStyle = hi; g.fillRect(px + 1, py + 1, 3, 1); g.fillRect(px + 6, py + 9, 3, 1); }
  else if (c === "g") { // grass: soft patches, blade clusters, the odd tiny flower
    if (R(7) > .62) { g.fillStyle = b; g.fillRect(px + ((R(8) * 8) | 0), py + ((R(9) * 8) | 0), 7, 5); }
    for (let i = 0; i < 7; i++) { const rx = (R(i) * 14) | 0, ry = (R(i + 20) * 13) | 0; g.fillStyle = i % 3 ? hi : "#4f8a37"; g.fillRect(px + rx, py + ry, 1, 2); g.fillRect(px + rx + 1, py + ry + 1, 1, 1); }
    if (R(30) > .86) { const fx = px + 2 + ((R(31) * 11) | 0), fy = py + 2 + ((R(32) * 11) | 0); g.fillStyle = ["#fff4dc", "#f6d55c", "#f28aa0", "#b99cf0"][(R(33) * 4) | 0]; g.fillRect(fx, fy, 2, 2); g.fillStyle = "#f6d55c"; g.fillRect(fx, fy, 1, 1); }
  } else if (c === "a") { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? hi : b; g.fillRect(px + ((R(i) * 15) | 0), py + ((R(i + 5) * 15) | 0), 1, 1); } if (x % 3 === 0 && y === 34) { g.fillStyle = "#efe7cf"; g.fillRect(px, py + 2, 1, 12); } }
  else if (c === "R") { g.fillStyle = hi; if ((x + y) % 2) g.fillRect(px + 5, py + 5, 6, 6); g.fillStyle = "#e9b36a"; g.fillRect(px + 7, py + 7, 2, 2); }
  else { // carpets: woven dither and soft flecks
    for (let yy = 0; yy < T; yy += 2) for (let xx = (yy / 2) % 2; xx < T; xx += 4) g.fillRect(px + xx, py + yy, 1, 1);
    g.fillStyle = hi; for (let i = 0; i < 3; i++) g.fillRect(px + ((R(i) * 15) | 0), py + ((R(i + 3) * 15) | 0), 1, 1);
  }
  // soft shadow cast by a wall face onto the floor below it
  if (y > 0 && grid[y - 1][x] === "#") { g.fillStyle = "rgba(60,35,20,.16)"; g.fillRect(px, py, T, 3); g.fillStyle = "rgba(60,35,20,.08)"; g.fillRect(px, py + 3, T, 2); }
}
function wall(g, x, y, px, py) {
  const below = y + 1 < H && grid[y + 1][x] !== "#";
  g.fillStyle = "#4a3a2e"; g.fillRect(px, py, T, T);
  if (!below) { g.fillStyle = "#5b4636"; g.fillRect(px + 1, py + 1, T - 2, T - 2); g.fillStyle = "#6a5240"; g.fillRect(px + 1, py + 1, T - 2, 1); return; }
  if (y === 30) { // the building's outside face: warm brick with a stone base
    g.fillStyle = "#b8664a"; g.fillRect(px, py + 3, T, 13);
    g.fillStyle = "#9c5440"; for (let r = 0; r < 4; r++) { g.fillRect(px, py + 3 + r * 3 + 2, T, 1); g.fillRect(px + ((r % 2) ? 3 : 10), py + 3 + r * 3, 1, 2); }
    g.fillStyle = "#c97a5b"; g.fillRect(px + 1, py + 4, 3, 1); g.fillStyle = "#8f8a80"; g.fillRect(px, py + 14, T, 2); g.fillStyle = "#3a2c22"; g.fillRect(px, py + 2, T, 1); return;
  }
  g.fillStyle = "#3a2c22"; g.fillRect(px, py + 2, T, 1);                              // top trim
  g.fillStyle = "#f1e1c0"; g.fillRect(px, py + 3, T, 7);                              // wallpaper
  g.fillStyle = "#e6d3ae"; for (let i = 1; i < T; i += 4) g.fillRect(px + i, py + 3, 1, 7);
  g.fillStyle = "#b27a4c"; g.fillRect(px, py + 10, T, 4); g.fillStyle = "#c68b58"; g.fillRect(px, py + 10, T, 1); // wood wainscot
  g.fillStyle = "#8a5a36"; g.fillRect(px + 7, py + 11, 1, 3); g.fillStyle = "#6b4528"; g.fillRect(px, py + 14, T, 2); // panel seam, baseboard
}
function shadow(g, x, y, w) { g.fillStyle = "rgba(50,30,15,.22)"; g.fillRect(x + 1, y, w - 2, 3); g.fillStyle = "rgba(50,30,15,.12)"; g.fillRect(x + 2, y + 3, w - 4, 1); }
const POTS = ["#c0663f", "#2f8f80", "#e8dcc4", "#c99a3a", "#8a5a9a"];
function plant(g, x, y, k) {
  const pot = POTS[k % POTS.length]; g.fillStyle = "rgba(50,30,15,.22)"; g.fillRect(x + 3, y + 14, 10, 2);
  g.fillStyle = pot; g.fillRect(x + 4, y + 9, 8, 6); g.fillStyle = "rgba(255,255,255,.25)"; g.fillRect(x + 5, y + 10, 1, 4); g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(x + 4, y + 9, 8, 1);
  g.fillStyle = "#3f7d3a"; g.fillRect(x + 2, y + 2, 12, 8); g.fillRect(x + 4, y, 8, 3);
  g.fillStyle = "#5ea64a"; g.fillRect(x + 3, y + 1, 5, 5); g.fillRect(x + 9, y + 3, 4, 5); g.fillStyle = "#86c862"; g.fillRect(x + 4, y + 1, 2, 2); g.fillRect(x + 10, y + 4, 2, 1);
}
function obj(g, o) {
  const x = o.x * T, y = o.y * T, w = o.w * T, h = o.h * T, k = o.x * 7 + o.y * 3;
  switch (o.k) {
    case "desk": case "ws": case "frontdesk": {
      shadow(g, x, y + h - 1, w);
      if (o.k !== "frontdesk") { g.fillStyle = "#3b4a6b"; g.fillRect(x + w / 2 - 4, y + h + 2, 8, 5); g.fillStyle = "#4f6188"; g.fillRect(x + w / 2 - 3, y + h + 2, 6, 2); g.fillStyle = "#2a2a30"; g.fillRect(x + w / 2 - 1, y + h + 7, 2, 2); } // chair
      g.fillStyle = o.k === "frontdesk" ? "#6b4a32" : "#a8743f"; g.fillRect(x, y + 4, w, h - 4);
      g.fillStyle = o.k === "frontdesk" ? "#8a6342" : "#d29a5e"; g.fillRect(x, y + 4, w, 3); g.fillStyle = o.k === "frontdesk" ? "#9c7450" : "#e3b071"; g.fillRect(x + 1, y + 4, w - 2, 1);
      g.fillStyle = "#6b4528"; g.fillRect(x + 1, y + h - 2, 2, 2); g.fillRect(x + w - 3, y + h - 2, 2, 2);
      const mons = o.k === "ws" ? 1 + (level >= 2) + (level >= 4) : o.k === "frontdesk" ? 1 : (o.w >= 3 ? 3 : 1);
      for (let m = 0; m < mons; m++) { const mx = x + w / 2 - mons * 5 + m * 10 + 1; g.fillStyle = "#24252b"; g.fillRect(mx, y - 2, 9, 7); g.fillStyle = o.k === "ws" ? "#86e0d2" : o.i === "socdesk" ? "#5a4a8a" : "#7fb0d8"; g.fillRect(mx + 1, y - 1, 7, 4); g.fillStyle = "rgba(255,255,255,.45)"; g.fillRect(mx + 1, y - 1, 3, 1); g.fillStyle = "#24252b"; g.fillRect(mx + 4, y + 5, 2, 1); }
      g.fillStyle = "#f2efe6"; g.fillRect(x + w / 2 - 4, y + 7, 8, 2); g.fillStyle = "#c9c4b8"; g.fillRect(x + w / 2 - 4, y + 8, 8, 1);    // keyboard
      if (k % 3 === 0) { g.fillStyle = ["#e8613c", "#2f8f80", "#f6d55c"][k % 3 === 0 ? (k / 3) % 3 | 0 : 0]; g.fillRect(x + w - 5, y + 6, 3, 3); g.fillStyle = "#fff"; g.fillRect(x + w - 5, y + 6, 3, 1); } // mug
      if (k % 4 === 1) { g.fillStyle = "#fff"; g.fillRect(x + 2, y + 6, 4, 3); g.fillStyle = "#c9d4e0"; g.fillRect(x + 3, y + 7, 2, 1); }      // papers
      if (o.k === "ws") { g.fillStyle = "#f2c94c"; g.fillRect(x + w - 5, y + 6, 3, 3); }
      break; }
    case "printer": shadow(g, x, y + 15, T); g.fillStyle = "#e4e4de"; g.fillRect(x + 1, y + 4, 14, 11); g.fillStyle = "#a9a9a2"; g.fillRect(x + 1, y + 4, 14, 3); g.fillStyle = "#fff"; g.fillRect(x + 4, y + 1, 8, 4); g.fillStyle = "#3ccf7e"; g.fillRect(x + 12, y + 9, 2, 1); break;
    case "plant": plant(g, x, y, k); break;
    case "board": g.fillStyle = "#7a5a3a"; g.fillRect(x, y + 2, w, 12); g.fillStyle = "#f4f6f1"; g.fillRect(x + 1, y + 3, w - 2, 10); g.fillStyle = "#b0b6bc"; g.fillRect(x + 1, y + 12, w - 2, 1);
      g.fillStyle = "#e8251a"; g.fillRect(x + 4, y + 5, 6, 1); g.fillStyle = "#3b4a6b"; g.fillRect(x + 4, y + 8, w - 12, 1); g.fillRect(x + 4, y + 10, w - 18, 1);
      g.fillStyle = "#f6d55c"; g.fillRect(x + w - 10, y + 5, 5, 5); g.fillStyle = "#86e0d2"; g.fillRect(x + w - 17, y + 6, 5, 5); g.fillStyle = "#f28aa0"; g.fillRect(x + w - 24, y + 5, 4, 4); break;
    case "rack": shadow(g, x, y + h - 1, T); g.fillStyle = "#23252b"; g.fillRect(x + 1, y - 4, 14, h + 3); g.fillStyle = "#33363e"; for (let i = 0; i < 6; i++) g.fillRect(x + 2, y - 2 + i * 5, 12, 3); g.fillStyle = "#4a4e58"; g.fillRect(x + 1, y - 4, 14, 1); break;
    case "kvm": shadow(g, x, y + 15, T); g.fillStyle = "#3a3d44"; g.fillRect(x + 2, y + 8, 12, 7); g.fillStyle = "#1a1d22"; g.fillRect(x + 3, y + 1, 10, 7); g.fillStyle = "#3ccf7e"; g.fillRect(x + 4, y + 2, 8, 5); g.fillStyle = "#1a1d22"; g.fillRect(x + 5, y + 3, 4, 1); g.fillRect(x + 5, y + 5, 6, 1); break;
    case "ups": g.fillStyle = "#2a2a30"; g.fillRect(x + 2, y + 3, 12, 12); g.fillStyle = "#3ccf7e"; g.fillRect(x + 4, y + 6, 3, 2); break;
    case "screen": g.fillStyle = "#1a1d22"; g.fillRect(x + 1, y + 3, w - 2, 11); g.fillStyle = o.i === "netmap" ? "#2f6b5a" : "#2c2440"; g.fillRect(x + 2, y + 4, w - 4, 9);
      g.fillStyle = o.i === "netmap" ? "#7fe0b0" : "#e5484d"; for (let i = 0; i < w / 6; i++) g.fillRect(x + 4 + i * 6, y + 6 + (i % 3) * 2, 3, 2); g.fillStyle = o.i === "netmap" ? "#bdf3d6" : "#4ea1d3"; g.fillRect(x + 4, y + 11, w - 8, 1); break;
    case "table": shadow(g, x, y + h - 1, w); g.fillStyle = "#8a5f3c"; g.fillRect(x + 1, y + 2, w - 2, h - 3); g.fillStyle = "#b07d4e"; g.fillRect(x + 2, y + 3, w - 4, h - 6); g.fillStyle = "#c99360"; g.fillRect(x + 3, y + 4, w - 6, 1);
      if (o.w > 3) { for (let i = 0; i < 3; i++) { g.fillStyle = "#3b4a6b"; g.fillRect(x + 8 + i * 30, y - 2, 6, 4); g.fillRect(x + 8 + i * 30, y + h - 2, 6, 4); } g.fillStyle = "#f2efe6"; g.fillRect(x + 10, y + 10, 6, 4); g.fillRect(x + w - 18, y + 20, 6, 4); g.fillStyle = "#e8613c"; g.fillRect(x + w / 2, y + 14, 3, 3); }
      else { g.fillStyle = "#f2f0ea"; g.fillRect(x + 8, y + 5, 5, 5); g.fillStyle = "#f28aa0"; g.fillRect(x + 30, y + 5, 3, 3); } break;
    case "shelf": case "cabinet": shadow(g, x, y + h - 1, T); g.fillStyle = o.k === "shelf" ? "#6b4a32" : "#8f969c"; g.fillRect(x + 1, y - 3, 14, h + 2); g.fillStyle = o.k === "shelf" ? "#8a6342" : "#a8aeb4"; g.fillRect(x + 1, y - 3, 14, 1);
      for (let i = 0; i < 4; i++) { if (o.k === "shelf") { const cols = ["#c0563b", "#2f8f80", "#3b5a8b", "#e0b84a", "#8a5a9a", "#e8613c"]; for (let j = 0; j < 4; j++) { g.fillStyle = cols[(i + j + k) % cols.length]; g.fillRect(x + 3 + j * 3, y + i * 7 - 1, 2, 5); } } else { g.fillStyle = "#6f757b"; g.fillRect(x + 3, y + i * 7, 10, 1); g.fillStyle = "#cfd4d8"; g.fillRect(x + 7, y + i * 7 + 2, 2, 1); } } break;
    case "coffee": g.fillStyle = "#2a2a30"; g.fillRect(x + 3, y, 10, 14); g.fillStyle = "#e8251a"; g.fillRect(x + 5, y + 3, 2, 2); g.fillStyle = "#fff"; g.fillRect(x + 6, y + 10, 4, 3); g.fillStyle = "rgba(255,255,255,.5)"; g.fillRect(x + 7, y + 6, 1, 3); break;
    case "counter": g.fillStyle = "#c9b48a"; g.fillRect(x, y + 3, w, 12); g.fillStyle = "#efe3c8"; g.fillRect(x, y + 3, w, 3); g.fillStyle = "#a8936a"; for (let i = 8; i < w; i += 16) g.fillRect(x + i, y + 7, 1, 7); g.fillStyle = "#e8613c"; g.fillRect(x + 20, y + 1, 4, 3); g.fillStyle = "#86c862"; g.fillRect(x + 32, y, 3, 4); break;
    case "fridge": g.fillStyle = "#eef1ee"; g.fillRect(x + 2, y - 4, 12, 19); g.fillStyle = "#9aa0a6"; g.fillRect(x + 11, y + 1, 1, 6); g.fillRect(x + 2, y + 4, 12, 1); g.fillStyle = "#f28aa0"; g.fillRect(x + 4, y - 1, 3, 3); g.fillStyle = "#f6d55c"; g.fillRect(x + 7, y + 7, 3, 3); break;
    case "vending": g.fillStyle = "#c0563b"; g.fillRect(x + 1, y - 4, 14, 19); g.fillStyle = "#1a1d22"; g.fillRect(x + 3, y - 2, 8, 12); for (let i = 0; i < 3; i++) { g.fillStyle = ["#f6d55c", "#86e0d2", "#f28aa0"][i]; g.fillRect(x + 4, y + i * 4, 6, 2); } g.fillStyle = "rgba(255,255,255,.3)"; g.fillRect(x + 3, y - 2, 1, 12); break;
    case "couch": shadow(g, x, y + 14, w); g.fillStyle = "#4f6f9a"; g.fillRect(x, y + 1, w, 13); g.fillStyle = "#6a8bb8"; g.fillRect(x + 2, y + 6, w - 4, 6); g.fillStyle = "#3f5a80"; g.fillRect(x, y + 1, 3, 13); g.fillRect(x + w - 3, y + 1, 3, 13);
      g.fillStyle = "#f6d55c"; g.fillRect(x + 5, y + 4, 5, 4); g.fillStyle = "#f28aa0"; g.fillRect(x + w - 11, y + 4, 5, 4); break;
    case "logo": g.fillStyle = "#1f2327"; g.fillRect(x + 2, y + 3, w - 4, 10); g.fillStyle = "#f2c94c"; g.fillRect(x + w / 2 - 2, y + 5, 4, 4); g.fillRect(x + w / 2 - 5, y + 6, 10, 2); g.fillRect(x + w / 2 - 1, y + 4, 2, 6); break;
    case "tree": { const blossom = k % 4 === 1; g.fillStyle = "rgba(30,60,20,.3)"; g.fillRect(x - 3, y + 12, 22, 4); g.fillRect(x - 1, y + 11, 18, 6);
      g.fillStyle = "#6b4a32"; g.fillRect(x + 6, y + 4, 4, 11); g.fillStyle = "#8a6342"; g.fillRect(x + 6, y + 4, 1, 11);
      const [c1, c2, c3] = blossom ? ["#c96a8a", "#e88aa8", "#f8bfd0"] : ["#3e7a37", "#5aa04a", "#86c862"];
      g.fillStyle = c1; g.fillRect(x - 4, y - 10, 24, 15); g.fillRect(x - 2, y - 13, 20, 20); g.fillRect(x + 1, y - 15, 14, 3);
      g.fillStyle = c2; g.fillRect(x - 1, y - 12, 15, 12); g.fillRect(x + 12, y - 6, 6, 7);
      g.fillStyle = c3; g.fillRect(x + 1, y - 11, 6, 4); g.fillRect(x + 9, y - 13, 4, 2); g.fillRect(x + 13, y - 5, 3, 2);
      if (!blossom && k % 3 === 0) { g.fillStyle = "#e8613c"; g.fillRect(x + 4, y - 4, 2, 2); g.fillRect(x + 12, y - 9, 2, 2); } break; }
    case "bush": g.fillStyle = "rgba(30,60,20,.3)"; g.fillRect(x, y + 12, 16, 4); g.fillStyle = "#3e7a37"; g.fillRect(x + 1, y + 3, 14, 11); g.fillRect(x + 3, y + 1, 10, 3); g.fillStyle = "#5aa04a"; g.fillRect(x + 2, y + 3, 9, 7); g.fillStyle = "#86c862"; g.fillRect(x + 4, y + 3, 3, 2);
      if (k % 2) { g.fillStyle = ["#f28aa0", "#f6d55c", "#fff4dc"][k % 3]; g.fillRect(x + 4, y + 8, 2, 2); g.fillRect(x + 10, y + 5, 2, 2); g.fillRect(x + 8, y + 10, 2, 2); } break;
    case "bench": g.fillStyle = "rgba(30,60,20,.25)"; g.fillRect(x + 1, y + 13, w - 2, 3); g.fillStyle = "#9a6b43"; g.fillRect(x, y + 3, w, 3); g.fillRect(x, y + 8, w, 3); g.fillStyle = "#c08a58"; g.fillRect(x, y + 3, w, 1); g.fillRect(x, y + 8, w, 1); g.fillStyle = "#3a2a20"; g.fillRect(x + 2, y + 11, 2, 4); g.fillRect(x + w - 4, y + 11, 2, 4); break;
    case "lamp": g.fillStyle = "rgba(30,60,20,.25)"; g.fillRect(x + 4, y + 14, 8, 2); g.fillStyle = "#2a2a30"; g.fillRect(x + 7, y - 10, 2, 25); g.fillRect(x + 5, y + 13, 6, 2); g.fillStyle = "#3a3a42"; g.fillRect(x + 4, y - 14, 8, 2); g.fillStyle = "#ffe9a8"; g.fillRect(x + 5, y - 12, 6, 4); g.fillStyle = "#fff6d0"; g.fillRect(x + 6, y - 11, 2, 2); break;
    case "window": g.fillStyle = "#6b5040"; g.fillRect(x + 1, y + 2, w - 2, 12); g.fillStyle = "#a9d4ea"; g.fillRect(x + 2, y + 3, w - 4, 10); g.fillStyle = "#d8eef7"; g.fillRect(x + 2, y + 3, w - 4, 3);
      g.fillStyle = "#ffffff"; g.fillRect(x + 4, y + 5, 3, 1); g.fillRect(x + 3, y + 6, 2, 1); g.fillStyle = "#6b5040"; g.fillRect(x + w / 2 - 1, y + 3, 2, 10); g.fillRect(x + 2, y + 8, w - 4, 1);
      g.fillStyle = "#c0563b"; g.fillRect(x + 1, y + 2, 2, 11); g.fillRect(x + w - 3, y + 2, 2, 11); g.fillStyle = "#8a5a36"; g.fillRect(x, y + 13, w, 2); break;
    case "xtree": g.fillStyle = "rgba(50,30,15,.22)"; g.fillRect(x + 1, y + 13, 14, 3); g.fillStyle = "#c0563b"; g.fillRect(x + 5, y + 11, 6, 4); g.fillStyle = "#2f6b3a"; g.fillRect(x + 1, y + 6, 14, 6); g.fillRect(x + 3, y + 2, 10, 5); g.fillRect(x + 6, y - 2, 4, 5); g.fillStyle = "#3f8a4a"; g.fillRect(x + 3, y + 7, 4, 2); g.fillRect(x + 5, y + 3, 3, 2); g.fillStyle = "#f6d55c"; g.fillRect(x + 7, y - 4, 2, 2); break;
    case "fountain": g.fillStyle = "rgba(30,60,20,.3)"; g.fillRect(x, y + 28, w, 4); g.fillStyle = "#a8a296"; g.fillRect(x + 1, y + 4, w - 2, h - 6); g.fillStyle = "#c8c2b6"; g.fillRect(x + 1, y + 4, w - 2, 2);
      g.fillStyle = "#4f9ac0"; g.fillRect(x + 4, y + 7, w - 8, h - 12); g.fillStyle = "#73b8da"; g.fillRect(x + 5, y + 8, w - 10, 4); g.fillStyle = "#bcb6aa"; g.fillRect(x + 13, y + 2, 6, 14); g.fillStyle = "#d8d2c6"; g.fillRect(x + 14, y + 2, 2, 12); break;
    case "flowers": g.fillStyle = "#7a4e32"; g.fillRect(x, y + 8, w, 7); g.fillStyle = "#5a3a24"; g.fillRect(x, y + 14, w, 1);
      for (let i = 0; i < o.w * 3; i++) { g.fillStyle = "#4f8a37"; g.fillRect(x + 3 + i * 5, y + 8, 1, 4); g.fillStyle = ["#f28aa0", "#f6d55c", "#fff4dc", "#b99cf0", "#e8613c"][(i + k) % 5]; g.fillRect(x + 2 + i * 5, y + 5 + (i % 2) * 3, 3, 3); g.fillStyle = "#f6d55c"; g.fillRect(x + 3 + i * 5, y + 6 + (i % 2) * 3, 1, 1); } break;
    case "sign": g.fillStyle = "#2a2a30"; g.fillRect(x + 7, y + 4, 2, 12); g.fillStyle = "#2f6b9a"; g.fillRect(x + 1, y - 2, 14, 8); g.fillStyle = "#fff"; g.fillRect(x + 6, y, 4, 4); break;
    case "car": g.fillStyle = "rgba(0,0,0,.3)"; g.fillRect(x + 1, y + 12, w - 2, 4); g.fillStyle = o.c; g.fillRect(x + 1, y + 2, w - 2, 11); g.fillStyle = "rgba(255,255,255,.25)"; g.fillRect(x + 2, y + 3, w - 4, 1);
      g.fillStyle = "#a9d4ea"; g.fillRect(x + 6, y + 4, w - 12, 5); g.fillStyle = "#e0f2fa"; g.fillRect(x + 7, y + 4, 3, 2); g.fillStyle = "#1a1a1a"; g.fillRect(x + 3, y + 12, 5, 3); g.fillRect(x + w - 8, y + 12, 5, 3); g.fillStyle = "#fff4c0"; g.fillRect(x + 1, y + 6, 1, 2); g.fillRect(x + w - 2, y + 6, 1, 2); break;
    case "rug": { const [c1, c2] = o.c || ["#c0563b", "#e9b36a"]; g.fillStyle = c1; g.fillRect(x, y, w, h); g.fillStyle = c2; g.fillRect(x + 2, y + 2, w - 4, 1); g.fillRect(x + 2, y + h - 3, w - 4, 1); g.fillRect(x + 2, y + 2, 1, h - 4); g.fillRect(x + w - 3, y + 2, 1, h - 4);
      for (let i = 6; i < w - 6; i += 8) for (let j = 6; j < h - 6; j += 8) g.fillRect(x + i, y + j, 2, 2); break; }
    case "art": art(g, o, x, y, w); break;
  }
}
// wall decorations: paintings, posters, a clock, a corkboard; and seasonal garlands
function art(g, o, x, y, w) {
  const v = o.v || 0;
  if (v === 0) { g.fillStyle = "#8a5a36"; g.fillRect(x + 1, y + 3, w - 2, 9); g.fillStyle = "#a9d4ea"; g.fillRect(x + 2, y + 4, w - 4, 4); g.fillStyle = "#f6d55c"; g.fillRect(x + w - 7, y + 5, 2, 2); g.fillStyle = "#5aa04a"; g.fillRect(x + 2, y + 8, w - 4, 3); g.fillStyle = "#3e7a37"; for (let i = 3; i < w - 3; i += 5) g.fillRect(x + i, y + 6, 3, 2); g.fillStyle = "#f28aa0"; g.fillRect(x + 5, y + 9, 1, 1); }
  else if (v === 1) { g.fillStyle = "#2a1d18"; g.fillRect(x + 3, y + 3, 10, 10); g.fillStyle = "#2f8f80"; g.fillRect(x + 4, y + 4, 8, 8); g.fillStyle = "#fff4dc"; g.fillRect(x + 6, y + 6, 4, 4); g.fillRect(x + 6, y + 5, 1, 2); g.fillRect(x + 9, y + 5, 1, 2); g.fillStyle = "#2f8f80"; g.fillRect(x + 7, y + 7, 2, 2); }
  else if (v === 2) { g.fillStyle = "#2a1d18"; g.fillRect(x + 4, y + 3, 8, 8); g.fillStyle = "#fffaf0"; g.fillRect(x + 5, y + 4, 6, 6); g.fillStyle = "#2a1d18"; g.fillRect(x + 7, y + 5, 1, 3); g.fillRect(x + 8, y + 7, 2, 1); g.fillStyle = "#e5484d"; g.fillRect(x + 5, y + 4, 1, 1); }
  else if (v === 3) { g.fillStyle = "#8a5a36"; g.fillRect(x + 1, y + 3, w - 2, 9); g.fillStyle = "#c99a5e"; g.fillRect(x + 2, y + 4, w - 4, 7); [["#fff4dc", 3, 5], ["#f6d55c", 8, 4], ["#86e0d2", 13, 6], ["#f28aa0", 19, 5]].forEach(([c, dx, dy]) => { if (dx + 4 < w - 2) { g.fillStyle = c; g.fillRect(x + dx, y + dy, 4, 4); g.fillStyle = "#e5484d"; g.fillRect(x + dx + 1, y + dy, 1, 1); } }); }
}
function garland(g, x0, x1, y) {
  for (let x = x0; x < x1; x++) { const yy = y + Math.round(Math.sin(x / 5) * 1.5); g.fillStyle = "#2f6b3a"; g.fillRect(x, yy, 1, 3); if (x % 7 === 0) { g.fillStyle = x % 14 ? "#e5484d" : "#f6d55c"; g.fillRect(x, yy + 2, 2, 2); } }
}
export const isDoor = (tx, ty) => ROOMS.some(r => r.doors.some(([x, y]) => x === tx && y === ty)) || (ty === 30 && (tx === 22 || tx === 23));
let drops = [];
export function draw(ctx, cam, S, t, o = {}) {
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(base, -cam.x * S, -cam.y * S, W * T * S, H * T * S);
  // blinking server lights & monitor flicker
  const blink = Math.floor(t * 3);
  for (const o of OBJS) if (o.k === "rack") for (let i = 0; i < 6; i++) {
    const on = rnd(o.x, i, blink % 7) > .4;
    ctx.fillStyle = on ? (i % 3 ? "#3ccf7e" : "#f2a93b") : "#1a1d22";
    ctx.fillRect(((o.x * T + 4 + (i % 2) * 6) - cam.x) * S, ((o.y * T - 1 + i * 5) - cam.y) * S, S, S);
  }
  const P = (x, y) => [(x - cam.x) * S, (y - cam.y) * S];
  // fountain shimmer, tree lights, desk markers, sparkles
  for (const ob of OBJS) {
    if (ob.k === "fountain") for (let i = 0; i < 4; i++) { const [px, py] = P(ob.x * T + 6 + ((t * 9 + i * 5) % 20), ob.y * T + 10 + (i % 2) * 8); ctx.fillStyle = "rgba(220,240,255,.7)"; ctx.fillRect(px, py, S, S); }
    if (ob.k === "xtree") for (let i = 0; i < 6; i++) { const [px, py] = P(ob.x * T + 2 + (i * 5) % 12, ob.y * T + 2 + i * 2); ctx.fillStyle = ["#e8251a", "#f2c94c", "#7fd1c4"][(i + Math.floor(t * 2)) % 3]; ctx.fillRect(px, py, S, S); }
    if (ob.k === "window" && o.rain) for (let i = 0; i < 5; i++) { const yy = (t * 14 + i * 7 + ob.x * 3) % 9; const [px, py] = P(ob.x * T + 3 + i * (ob.w * T - 6) / 5, ob.y * T + 4 + yy); ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.fillRect(px, py, S * .6, S * 2); }
  }
  for (const [x, y, c] of o.sparkles || []) { const [px, py] = P(x * T + 8, y * T + 8); const k = (Math.sin(t * 6 + x) + 1) / 2; ctx.fillStyle = c || "#fff4a8"; ctx.globalAlpha = .4 + .6 * k; ctx.fillRect(px - S, py, S * 3, S); ctx.fillRect(px, py - S, S, S * 3); ctx.globalAlpha = 1; }
  for (const [mx, my] of o.marks || []) { const [px, py] = P(mx, my + Math.sin(t * 4) * 2); ctx.fillStyle = "#e8251a"; ctx.fillRect(px - S * 2, py - S * 5, S * 4, S * 4); ctx.fillStyle = "#fff"; ctx.fillRect(px - S / 2, py - S * 4.5, S, S * 2); ctx.fillRect(px - S / 2, py - S * 2, S, S * .8); }
}
export function drawRain(ctx, cam, S, cw, ch, t, on) {
  if (!on) { drops = []; return; }
  while (drops.length < 140) drops.push({ x: Math.random() * W * T, y: 31 * T + Math.random() * 7 * T, v: 120 + Math.random() * 60 });
  ctx.strokeStyle = "rgba(200,220,255,.55)"; ctx.lineWidth = Math.max(1, S / 2); ctx.beginPath();
  for (const d of drops) { d.y += d.v / 60; d.x -= .6; if (d.y > H * T) { d.y = 31 * T - Math.random() * 20; d.x = Math.random() * W * T; } if (d.y < 31 * T) continue; const px = (d.x - cam.x) * S, py = (d.y - cam.y) * S; if (px < -10 || py < -10 || px > cw + 10 || py > ch + 10) continue; ctx.moveTo(px, py); ctx.lineTo(px - 2, py + 5 * S); }
  ctx.stroke();
  ctx.fillStyle = "rgba(60,70,90,.12)"; const top = Math.max(0, (31 * T - cam.y) * S); ctx.fillRect(0, top, cw, ch - top);
}

export function drawNight(ctx, cam, S, cw, ch, k) {
  if (k <= 0) return;
  ctx.fillStyle = `rgba(${Math.round(40 - 20 * k)},${Math.round(30 + 0 * k)},${Math.round(60 + 30 * k)},${0.45 * k})`;
  ctx.fillRect(0, 0, cw, ch);
  for (const o of OBJS) if (o.k === "lamp") {
    const cx = (o.x * T + 8 - cam.x) * S, cy = (o.y * T - 6 - cam.y) * S;
    const gr = ctx.createRadialGradient(cx, cy, 2, cx, cy, 70 * S / 3);
    gr.addColorStop(0, `rgba(255,220,140,${0.5 * k})`); gr.addColorStop(1, "rgba(255,220,140,0)");
    ctx.fillStyle = gr; ctx.fillRect(cx - 80, cy - 80, 160, 160);
  }
}

// BFS pathfinding on tiles; NPCs may pass locked doors.
export function path(from, to) {
  const key = (x, y) => y * W + x, prev = new Map([[key(...from), null]]), q = [from];
  const ok = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !solid[y][x];
  while (q.length) {
    const [x, y] = q.shift();
    if (x === to[0] && y === to[1]) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = key(nx, ny); if (ok(nx, ny) && !prev.has(k)) { prev.set(k, [x, y]); q.push([nx, ny]); } }
  }
  if (!prev.has(key(...to))) return [];
  const out = []; let c = to; while (c) { out.unshift(c); c = prev.get(key(...c)); }
  return out.slice(1);
}

// ---------- character sprites (12x18 logical px, auto outline) ----------
const HEAD_F = ["...hhhhhh...", "..hhhhhhhh..", "..hhhhhhhh..", "..hssssssh..", "..sesssses..", "..ssssssss..", "...ssbbss...", "....ssss...."];
const HEAD_B = ["...hhhhhh...", "..hhhhhhhh..", "..hhhhhhhh..", "..hhhhhhhh..", "..hhhhhhhh..", "..hhhhhhhh..", "...hhhhhh...", "....ssss...."];
const HEAD_S = ["...hhhhh....", "..hhhhhhh...", "..hhhhhhhh..", "..hhhsssss..", "..hhsssses..", "..hsssssss..", "...ssssss...", "....sss....."];
const BODY_F = ["..cccccccc..", ".cccccccccc.", ".sccccccccs.", ".sccccccccs.", "..cccccccc..", "..pppppppp.."];
const BODY_S = ["...cccccc...", "..cccccccc..", "..ccscccc...", "..ccscccc...", "..cccccc....", "..pppppp...."];
const LEGS_F = [["..ppp..ppp..", "..ppp..ppp..", "..kkk..kkk.."], ["..ppp..ppp..", "..kkk..ppp..", "......kkk..."], ["..ppp..ppp..", "..ppp..kkk..", "..kkk......."]];
const LEGS_S = [["...pppp.....", "...pppp.....", "...kkkkk...."], ["..pp...pp...", "..pp....pp..", "..kkk...kkk."], ["...pp.pp....", "...pp.pp....", "...kk.kkk..."]];
const cache = new Map();
export function sprite(look, dir, frame) {
  const k = look.shirt + look.hair + look.skin + (look.pants || "") + dir + frame;
  if (cache.has(k)) return cache.get(k);
  const side = dir === "l" || dir === "r";
  const rows = [...(dir === "u" ? HEAD_B : side ? HEAD_S : HEAD_F), ...(side ? BODY_S : BODY_F), ...(side ? LEGS_S : LEGS_F)[frame]];
  const pal = { h: look.hair, s: look.skin, e: "#2a1f1a", b: "#c4705a", c: look.shirt, p: look.pants || "#34313c", k: "#2a2220" };
  const c = document.createElement("canvas"); c.width = 14; c.height = 19; const g = c.getContext("2d");
  const px = (fn) => rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== ".") fn(dir === "l" ? 11 - x : x, y, ch); }));
  g.fillStyle = "#2a1d18"; px((x, y) => { g.fillRect(x, y, 3, 1); g.fillRect(x + 1, y - 1 < 0 ? 0 : y - 1, 1, 3); });
  px((x, y, ch) => { g.fillStyle = pal[ch]; g.fillRect(x + 1, y, 1, 1); });
  if (dir !== "u") { g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(3, 8, 8, 1); }
  cache.set(k, c); return c;
}
