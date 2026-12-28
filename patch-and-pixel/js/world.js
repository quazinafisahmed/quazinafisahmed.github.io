// Office world: tile map, pixel-art rendering, collision, pathfinding and character sprites. All art is drawn in code.
export const T = 16, W = 46, H = 38;

export const ROOMS = [
  { id: "server", n: "Server Room", x0: 0, y0: 0, x1: 11, y1: 9, f: "t", doors: [[6, 9]], lock: 3 },
  { id: "soc", n: "SOC Room", x0: 11, y0: 0, x1: 22, y1: 9, f: "d", doors: [[17, 9]], lock: 7 },
  { id: "netops", n: "Network Operations", x0: 22, y0: 0, x1: 33, y1: 9, f: "n", doors: [[28, 9]] },
  { id: "meeting", n: "Meeting Room", x0: 33, y0: 0, x1: 45, y1: 9, f: "w", doors: [[39, 9]] },
  { id: "training", n: "Training Room", x0: 0, y0: 12, x1: 11, y1: 20, f: "c", doors: [[6, 12]] },
  { id: "helpdesk", n: "IT Helpdesk", x0: 11, y0: 12, x1: 22, y1: 20, f: "c", doors: [[17, 12], [17, 20], [22, 16]] },
  { id: "open", n: "Open Office", x0: 22, y0: 12, x1: 34, y1: 20, f: "o", doors: [[28, 12], [28, 20], [22, 16]] },
  { id: "hr", n: "HR", x0: 34, y0: 12, x1: 45, y1: 20, f: "w", doors: [[39, 12]] },
  { id: "break", n: "Break Room", x0: 0, y0: 23, x1: 15, y1: 30, f: "w", doors: [[8, 23]] },
  { id: "reception", n: "Reception", x0: 15, y0: 23, x1: 31, y1: 30, f: "r", doors: [[22, 23], [23, 23], [22, 30], [23, 30]] },
  { id: "office", n: "David's Office", x0: 31, y0: 23, x1: 45, y1: 30, f: "c", doors: [[38, 23]] },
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
  { k: "board", x: 3, y: 12, w: 4, h: 1, s: 1, i: "training", wall: 1 }, { k: "desk", x: 2, y: 15, w: 2, h: 1, s: 1, i: "training" }, { k: "desk", x: 6, y: 15, w: 2, h: 1, s: 1, i: "training" },
  { k: "desk", x: 2, y: 18, w: 2, h: 1, s: 1, i: "training" }, { k: "desk", x: 6, y: 18, w: 2, h: 1, s: 1, i: "training" }, { k: "shelf", x: 10, y: 13, w: 1, h: 2, s: 1, i: "shelf" },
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
  for (const o of OBJS) obj(g, o);
  for (const r of ROOMS) if (r.lock && lv < r.lock) for (const [x, y] of r.doors) { const g2 = g; g2.fillStyle = "#7a5a3a"; g2.fillRect(x * T, y * T, T, T); g2.fillStyle = "#c9a24a"; g2.fillRect(x * T + 11, y * T + 8, 2, 2); g2.fillStyle = "#e8251a"; g2.fillRect(x * T + 6, y * T + 3, 4, 2); }
}

export const lockedDoor = (tx, ty) => { for (const r of ROOMS) if (r.lock && level < r.lock) for (const [x, y] of r.doors) if (x === tx && y === ty) return r; return null; };
export const blocked = (tx, ty) => tx < 0 || ty < 0 || tx >= W || ty >= H || solid[ty][tx] || !!lockedDoor(tx, ty);
export const roomAt = (tx, ty) => ROOMS.find(r => tx > r.x0 && tx < r.x1 && ty > r.y0 && ty < r.y1) || (ty > 30 ? { n: tx < 20 ? "Courtyard" : tx >= 29 ? "Parking" : "Front path", out: 1 } : { n: "Hallway" });
export const objAt = (tx, ty) => OBJS.find(o => o.i && tx >= o.x && tx < o.x + o.w && ty >= o.y && ty < o.y + o.h);

const FL = { c: ["#6f8f8a", "#678680"], o: ["#8a8f6f", "#838868"], d: ["#3d4257", "#383c50"], n: ["#7d8f6f", "#748667"], w: ["#b98a5a", "#a97c50"], t: ["#c9cbc4", "#b9bbb4"], h: ["#d9c9a8", "#cfbf9e"], r: ["#d9c9a8", "#cfbf9e"], R: ["#a4483a", "#94402f"], g: ["#6e9a4f", "#679348"], p: ["#c8b48a", "#bca97f"], a: ["#55565a", "#4d4e52"] };
function tile(g, x, y) {
  const c = grid[y][x], px = x * T, py = y * T;
  if (c === "#") {
    const below = y + 1 < H && grid[y + 1][x] !== "#";
    g.fillStyle = "#4a3a2e"; g.fillRect(px, py, T, T);
    if (below) { g.fillStyle = "#e8d5b5"; g.fillRect(px, py + 4, T, 12); g.fillStyle = "#d4bf9b"; g.fillRect(px, py + 4, T, 2); g.fillStyle = "#8a6a4a"; g.fillRect(px, py + 14, T, 2); }
    else { g.fillStyle = "#5b4636"; g.fillRect(px + 1, py + 1, T - 2, T - 2); }
    return;
  }
  const [a, b] = FL[c] || FL.h;
  g.fillStyle = a; g.fillRect(px, py, T, T);
  g.fillStyle = b;
  if (c === "w") { for (let i = 0; i < 4; i++) g.fillRect(px, py + i * 4 + 3, T, 1); g.fillRect(px + ((y % 2) ? 5 : 11), py, 1, T); }
  else if (c === "t") { g.fillRect(px, py, T, 1); g.fillRect(px, py, 1, T); }
  else if (c === "h" || c === "r" || c === "p") { if (rnd(x, y) > .5) g.fillRect(px + 3, py + 9, 2, 1); g.fillRect(px, py + 15, T, 1); }
  else if (c === "g") { for (let i = 0; i < 5; i++) { const rx = rnd(x, y, i) * 14 | 0, ry = rnd(y, x, i) * 14 | 0; g.fillStyle = i % 2 ? "#85b15f" : "#5c8541"; g.fillRect(px + rx, py + ry, 1, 2); } }
  else if (c === "a") { if (x % 3 === 0 && y === 34) { g.fillStyle = "#e8e0c8"; g.fillRect(px, py + 2, 1, 12); } }
  else if (c === "R") { g.fillStyle = "#c06a52"; if ((x + y) % 2) g.fillRect(px + 6, py + 6, 4, 4); }
  else { for (let i = 0; i < 3; i++) g.fillRect(px + (rnd(x, y, i) * 15 | 0), py + (rnd(y, x, i) * 15 | 0), 1, 1); }
}

function shadow(g, x, y, w) { g.fillStyle = "rgba(40,25,15,.25)"; g.fillRect(x + 1, y, w - 2, 3); }
function obj(g, o) {
  const x = o.x * T, y = o.y * T, w = o.w * T, h = o.h * T;
  switch (o.k) {
    case "desk": case "ws": case "frontdesk": {
      shadow(g, x, y + h - 1, w);
      g.fillStyle = o.k === "frontdesk" ? "#6b4a32" : "#9a6b43"; g.fillRect(x, y + 4, w, h - 4);
      g.fillStyle = o.k === "frontdesk" ? "#8a6342" : "#c08a58"; g.fillRect(x, y + 4, w, 3);
      g.fillStyle = "#5b3e28"; g.fillRect(x + 1, y + h - 2, 2, 2); g.fillRect(x + w - 3, y + h - 2, 2, 2);
      const mons = o.k === "ws" ? 1 + (level >= 2) + (level >= 4) : o.k === "frontdesk" ? 1 : (o.w >= 3 ? 3 : 1);
      for (let m = 0; m < mons; m++) { const mx = x + w / 2 - mons * 5 + m * 10 + 1; g.fillStyle = "#2a2a30"; g.fillRect(mx, y - 2, 9, 7); g.fillStyle = o.k === "ws" ? "#7fd1c4" : "#6a8fb0"; g.fillRect(mx + 1, y - 1, 7, 4); g.fillStyle = "#2a2a30"; g.fillRect(mx + 4, y + 5, 2, 1); }
      g.fillStyle = "#e8e4da"; g.fillRect(x + w / 2 - 4, y + 7, 8, 2);
      if (o.k === "ws") { g.fillStyle = "#f2c94c"; g.fillRect(x + w - 5, y + 6, 3, 3); }
      break; }
    case "printer": shadow(g, x, y + 15, T); g.fillStyle = "#d8d8d2"; g.fillRect(x + 1, y + 4, 14, 11); g.fillStyle = "#9a9a94"; g.fillRect(x + 1, y + 4, 14, 3); g.fillStyle = "#fff"; g.fillRect(x + 4, y + 1, 8, 4); g.fillStyle = "#3ccf7e"; g.fillRect(x + 12, y + 9, 2, 1); break;
    case "plant": g.fillStyle = "#8a5a3a"; g.fillRect(x + 4, y + 10, 8, 6); g.fillStyle = "#4f7d3a"; g.fillRect(x + 2, y + 2, 12, 9); g.fillStyle = "#6fa04f"; g.fillRect(x + 4, y, 4, 6); g.fillRect(x + 9, y + 3, 4, 5); break;
    case "board": g.fillStyle = "#eef0ea"; g.fillRect(x + 1, y + 3, w - 2, 10); g.fillStyle = "#9aa0a6"; g.fillRect(x + 1, y + 12, w - 2, 1);
      g.fillStyle = "#e8251a"; g.fillRect(x + 4, y + 5, 6, 1); g.fillStyle = "#3b4a6b"; g.fillRect(x + 4, y + 8, w - 12, 1); g.fillRect(x + 4, y + 10, w - 18, 1);
      if (o.i === "board") { g.fillStyle = "#f2c94c"; g.fillRect(x + w - 10, y + 5, 5, 5); g.fillStyle = "#7fd1c4"; g.fillRect(x + w - 17, y + 6, 5, 5); } break;
    case "rack": shadow(g, x, y + h - 1, T); g.fillStyle = "#23252b"; g.fillRect(x + 1, y - 4, 14, h + 3); g.fillStyle = "#33363e"; for (let i = 0; i < 6; i++) g.fillRect(x + 2, y - 2 + i * 5, 12, 3); break;
    case "kvm": shadow(g, x, y + 15, T); g.fillStyle = "#3a3d44"; g.fillRect(x + 2, y + 8, 12, 7); g.fillStyle = "#1a1d22"; g.fillRect(x + 3, y + 1, 10, 7); g.fillStyle = "#3ccf7e"; g.fillRect(x + 4, y + 2, 8, 5); g.fillStyle = "#1a1d22"; g.fillRect(x + 5, y + 3, 4, 1); g.fillRect(x + 5, y + 5, 6, 1); g.fillStyle = "#d8d8d2"; g.fillRect(x + 4, y + 9, 8, 2); break;
    case "ups": g.fillStyle = "#2a2a30"; g.fillRect(x + 2, y + 3, 12, 12); g.fillStyle = "#3ccf7e"; g.fillRect(x + 4, y + 6, 3, 2); break;
    case "screen": g.fillStyle = "#1a1d22"; g.fillRect(x + 1, y + 3, w - 2, 11); g.fillStyle = o.i === "netmap" ? "#2f6b5a" : "#3a2a4a"; g.fillRect(x + 2, y + 4, w - 4, 9);
      g.fillStyle = o.i === "netmap" ? "#7fe0b0" : "#e8251a"; for (let i = 0; i < w / 6; i++) g.fillRect(x + 4 + i * 6, y + 6 + (i % 3) * 2, 3, 2); break;
    case "table": shadow(g, x, y + h - 1, w); g.fillStyle = "#8a5f3c"; g.fillRect(x + 1, y + 2, w - 2, h - 3); g.fillStyle = "#a87648"; g.fillRect(x + 2, y + 3, w - 4, h - 6);
      g.fillStyle = "#e8e4da"; if (o.w > 3) { g.fillRect(x + 10, y + 10, 6, 4); g.fillRect(x + w - 18, y + 20, 6, 4); } else { g.fillStyle = "#f2f0ea"; g.fillRect(x + 8, y + 5, 5, 5); } break;
    case "shelf": case "cabinet": g.fillStyle = o.k === "shelf" ? "#6b4a32" : "#8a9096"; g.fillRect(x + 1, y - 3, 14, h + 2);
      for (let i = 0; i < 4; i++) { g.fillStyle = o.k === "shelf" ? ["#b5523b", "#3f6e5a", "#3b4a6b", "#d8c25a"][i] : "#6f757b"; g.fillRect(x + 3, y + i * 7, o.k === "shelf" ? 10 : 10, o.k === "shelf" ? 4 : 1); } break;
    case "coffee": g.fillStyle = "#2a2a30"; g.fillRect(x + 3, y, 10, 14); g.fillStyle = "#e8251a"; g.fillRect(x + 5, y + 3, 2, 2); g.fillStyle = "#fff"; g.fillRect(x + 6, y + 10, 4, 3); break;
    case "counter": g.fillStyle = "#c9b48a"; g.fillRect(x, y + 3, w, 12); g.fillStyle = "#e8dcc0"; g.fillRect(x, y + 3, w, 3); break;
    case "fridge": g.fillStyle = "#e8ece8"; g.fillRect(x + 2, y - 4, 12, 19); g.fillStyle = "#9aa0a6"; g.fillRect(x + 11, y + 1, 1, 6); g.fillRect(x + 2, y + 4, 12, 1); break;
    case "vending": g.fillStyle = "#b5523b"; g.fillRect(x + 1, y - 4, 14, 19); g.fillStyle = "#1a1d22"; g.fillRect(x + 3, y - 2, 8, 12); for (let i = 0; i < 3; i++) { g.fillStyle = ["#f2c94c", "#7fd1c4", "#e8e4da"][i]; g.fillRect(x + 4, y + i * 4, 6, 2); } break;
    case "couch": shadow(g, x, y + 14, w); g.fillStyle = "#5a6e8a"; g.fillRect(x, y + 2, w, 12); g.fillStyle = "#6f86a6"; g.fillRect(x + 2, y + 6, w - 4, 6); break;
    case "logo": g.fillStyle = "#1f2327"; g.fillRect(x + 2, y + 3, w - 4, 10); g.fillStyle = "#f2c94c"; g.fillRect(x + w / 2 - 2, y + 5, 4, 4); g.fillRect(x + w / 2 - 5, y + 6, 10, 2); g.fillRect(x + w / 2 - 1, y + 4, 2, 6); break;
    case "tree": g.fillStyle = "rgba(30,50,20,.35)"; g.fillRect(x - 2, y + 12, 20, 4); g.fillStyle = "#6b4a32"; g.fillRect(x + 6, y + 6, 4, 9); g.fillStyle = "#3f6e3a"; g.fillRect(x - 3, y - 12, 22, 18); g.fillStyle = "#5a8f4a"; g.fillRect(x, y - 14, 14, 10); g.fillStyle = "#79ad5f"; g.fillRect(x + 2, y - 12, 5, 4); break;
    case "bench": g.fillStyle = "#8a5f3c"; g.fillRect(x, y + 4, w, 4); g.fillRect(x, y + 10, w, 2); g.fillStyle = "#3a2a20"; g.fillRect(x + 2, y + 12, 2, 4); g.fillRect(x + w - 4, y + 12, 2, 4); break;
    case "lamp": g.fillStyle = "#2a2a30"; g.fillRect(x + 7, y - 10, 2, 25); g.fillStyle = "#f2e6b0"; g.fillRect(x + 5, y - 13, 6, 4); break;
    case "window": g.fillStyle = "#6b5040"; g.fillRect(x + 1, y + 3, w - 2, 11); g.fillStyle = "#9cc3d6"; g.fillRect(x + 2, y + 4, w - 4, 9); g.fillStyle = "#c6e0ea"; g.fillRect(x + 3, y + 5, 4, 2); g.fillStyle = "#6b5040"; g.fillRect(x + w / 2 - 1, y + 4, 2, 9); break;
    case "xtree": g.fillStyle = "#6b4a32"; g.fillRect(x + 6, y + 11, 4, 4); g.fillStyle = "#2f6b3a"; g.fillRect(x + 1, y + 5, 14, 7); g.fillRect(x + 3, y + 1, 10, 5); g.fillRect(x + 6, y - 3, 4, 5); g.fillStyle = "#f2c94c"; g.fillRect(x + 7, y - 5, 2, 2); break;
    case "fountain": g.fillStyle = "rgba(30,50,20,.3)"; g.fillRect(x, y + 28, w, 4); g.fillStyle = "#9a948a"; g.fillRect(x + 1, y + 4, w - 2, h - 6); g.fillStyle = "#5f97b0"; g.fillRect(x + 4, y + 7, w - 8, h - 12); g.fillStyle = "#b8b2a6"; g.fillRect(x + 13, y + 2, 6, 14); break;
    case "flowers": g.fillStyle = "#6b4a32"; g.fillRect(x, y + 8, w, 7); for (let i = 0; i < o.w * 3; i++) { g.fillStyle = ["#e8738a", "#f2c94c", "#f3f0e6", "#c06ad0"][i % 4]; g.fillRect(x + 2 + i * 5, y + 6 + (i % 2) * 3, 3, 3); g.fillStyle = "#4f7d3a"; g.fillRect(x + 3 + i * 5, y + 10, 1, 3); } break;
    case "sign": g.fillStyle = "#2a2a30"; g.fillRect(x + 7, y + 4, 2, 12); g.fillStyle = "#2f6b9a"; g.fillRect(x + 1, y - 2, 14, 8); g.fillStyle = "#fff"; g.fillRect(x + 6, y, 4, 4); break;
    case "car": g.fillStyle = "rgba(0,0,0,.3)"; g.fillRect(x + 1, y + 12, w - 2, 4); g.fillStyle = o.c; g.fillRect(x + 1, y + 2, w - 2, 11); g.fillStyle = "#9fc4d8"; g.fillRect(x + 6, y + 4, w - 12, 5); g.fillStyle = "#1a1a1a"; g.fillRect(x + 3, y + 12, 5, 3); g.fillRect(x + w - 8, y + 12, 5, 3); break;
  }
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
