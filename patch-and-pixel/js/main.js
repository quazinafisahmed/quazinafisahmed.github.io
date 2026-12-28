// PATCH & PIXEL — game loop, player, NPCs and employees, dialogue with typing voices, clock, weather, HUD, menus, day cycle.
import { T, W, H, build, draw, drawNight, drawRain, blocked, lockedDoor, doorAt, roomAt, objAt, path, SPOTS, OBJS, isDoor } from "./world.js";
import { openLab, labOpen } from "./training.js";
import { sprite, HAIRSTYLES, OUTFITS, ACCESSORIES, normLook } from "./chars.js";
import { G, newSave, save, load, hasSave, wipe, level, career, rank, relOf, hooks, addXP, achieve, spawnTicket, pickScenario, fmtTime, dayName, freshDay, esc, SC, workable, contact, act, tag, tickTickets, STATUS, ticketPhase, openLoad, bump } from "./state.js";
import { NPCS, CAREERS, SKILLS, KB, EVENTS, SCENARIOS, PACE, GEN, OBJ_REQUIRED, OBJ_OPTIONAL } from "./data.js";
import { initDesktop, openPC, closePC, pcTick, refresh as pcRefresh, socTrainOpen } from "./desktop.js";
import { rackInfo } from "./servers.js";
import { portrait, parseLine } from "./portrait.js";
import { startAudio, setVolumes, setScene, setSong, sfx as asfx, blip, meter, stopTyping, duck } from "./audio.js";

const $ = (s) => document.querySelector(s);
const cv = $("#game"), ctx = cv.getContext("2d");
let S = 3, cam = { x: 0, y: 0 }, keys = {}, last = 0, t = 0, minAcc = 0, speedUntil = 0, stepT = 0, lastTile = "";
const P = { x: 0, y: 0, dir: "d", frame: 0, ft: 0, moving: false };
let npcs = [], dlg = null, target = null, overlay = false;
const STICKERS = [[3, 28, "Coffee cup sticker"], [43, 28, "Router sticker"], [9, 19, "Floppy disk sticker"], [35, 7, "Cloud sticker"], [2, 36, "Cat sticker"], [44, 37, "Lock sticker"]];
const sfx = (k) => { if (G.s && G.s.audio) asfx(k); };
hooks.sfx = sfx;

// ---------------- toasts ----------------
function toast(m, k = "") { const box = $("#toasts"), d = document.createElement("div"); d.className = "toast " + k; d.textContent = m; box.prepend(d); while (box.children.length > 3) box.lastElementChild.remove(); setTimeout(() => d.remove(), 4500); }
hooks.toast = toast;
hooks.notify = (tk, reply) => { if (!reply) sfx("notify"); else sfx("notify"); };
hooks.refresh = () => { hud(); if (G.inPC) pcRefresh(true); };
hooks.openSkills = () => openMenu("skills");
hooks.levelUp = (lv) => {
  build(lv); sfx("levelup");
  const c = CAREERS[lv - 1];
  showOverlay(`<div class="big">Promotion</div><h2>${c.t}</h2><p>+2 skill points. Spend them in the Training Room or the menu (Esc).</p>${c.unlock ? `<p><b>Unlocked:</b> ${c.unlock}.${c.unlock === "SOC Room" ? " The full SIEM console is the next phase of development; the room is open to explore." : ""}</p>` : "<p>Facilities upgraded your desk.</p>"}<button class="btn primary" data-o="close">Back to work</button>`);
};

// ---------------- title ----------------
const SHIRTS = ["#3f6e5a", "#b5523b", "#3b4a6b", "#c99a3a", "#7a3f6e", "#2f6b7a", "#e8e0d0", "#2a2a30"], HAIRS = ["#2a1a14", "#6b3a1f", "#c9a24a", "#1a1410", "#8a8a8a", "#a8402a", "#e8d8b0"], SKINS = ["#f3d2b3", "#e0b48c", "#c68e64", "#8d5a3b", "#5e3b27"], BOTTOMS = ["#34313c", "#4a3b5a", "#2a3a5a", "#6b4a32", "#8a3a3a", "#d8ccb8"], ACCENTS = ["#c9a24a", "#e8738a", "#2f8f80", "#8a3a26", "#6b5a9a", "#f3efe6"];
let look = { build: "f", hairStyle: "long", outfit: "blazer", bottom: "skirt", acc: "earrings", shirt: "#3b4a6b", hair: "#6b3a1f", skin: "#e0b48c", pants: "#34313c", accent: "#c9a24a", inner: "#f3efe6" };
function title() {
  overlay = true; setSong("menu"); setScene({ indoor: false, rain: false, server: 0, outdoor: false, pc: true });
  const sw = (arr, k) => arr.map(c => `<button class="sw ${look[k] === c ? "on" : ""}" style="background:${c}" data-look="${k}" data-v="${c}" aria-label="${k} colour ${c}"></button>`).join("");
  const opt = (obj, k) => Object.entries(obj).map(([v, n]) => `<button class="opt ${look[k] === v ? "on" : ""}" data-look="${k}" data-v="${v}">${n}</button>`).join("");
  $("#title").hidden = false;
  $("#title").innerHTML = `<div class="tcard"><div class="prev"><canvas id="tp0" width="14" height="19"></canvas><canvas id="tp1" width="14" height="19"></canvas><canvas id="tp2" width="14" height="19"></canvas></div><h1>PATCH<span>&amp;</span>PIXEL</h1><p class="tag">A cozy life sim about your first job in IT.</p>
   ${hasSave() ? `<button class="btn primary big" data-t="cont">Continue</button><p class="muted">or start a new career:</p>` : ""}
   <label>Your name<input id="pname" maxlength="16" value="${esc($("#pname")?.value || "")}" placeholder="Type your name" autocomplete="off"></label>
   <div class="swr"><span>Build</span>${opt({ f: "Feminine", m: "Masculine" }, "build")}</div>
   <div class="swr"><span>Hair</span>${opt(HAIRSTYLES, "hairStyle")}</div><div class="swr"><span></span>${sw(HAIRS, "hair")}</div>
   <div class="swr"><span>Top</span>${opt(OUTFITS, "outfit")}</div><div class="swr"><span></span>${sw(SHIRTS, "shirt")}</div>
   ${look.outfit === "dress" ? "" : `<div class="swr"><span>Bottom</span>${opt({ pants: "Trousers", skirt: "Skirt" }, "bottom")}</div><div class="swr"><span></span>${sw(BOTTOMS, "pants")}</div>`}
   <div class="swr"><span>Extra</span>${opt(ACCESSORIES, "acc")}</div><div class="swr"><span>Accent</span>${sw(ACCENTS, "accent")}</div>
   <div class="swr"><span>Skin</span>${sw(SKINS, "skin")}</div>
   <div class="swr"><span>Mode</span><label class="rad"><input type="radio" name="mode" value="career" checked> Career</label><label class="rad"><input type="radio" name="mode" value="learning"> Learning (relaxed SLAs, free hints, practice)</label></div>
   <button class="btn ${hasSave() ? "" : "primary"} big" data-t="new">Start your first day</button>
   <p class="muted small">WASD / arrows to walk · E to interact · Esc for menu · sound on. Saves in this browser. Northstar and everyone in it are fictional.</p></div>`;
  ["d", "r", "u"].forEach((d, i) => $("#tp" + i).getContext("2d").drawImage(sprite(look, d, 0), 0, 0));
}
$("#title").addEventListener("click", (e) => {
  const b = e.target.closest("[data-look],[data-t]"); if (!b) return;
  if (b.dataset.look) {
    const k = b.dataset.look; look[k] = b.dataset.v;
    if (k === "build") { look.hairStyle = look.build === "f" ? "long" : "short"; look.bottom = look.build === "f" ? "skirt" : "pants"; if (look.build === "m" && look.outfit === "dress") look.outfit = "shirt"; }
    const sc = $("#title").scrollTop; title(); $("#title").scrollTop = sc; return;
  }
  if (b.dataset.t === "cont") load();
  if (b.dataset.t === "new") { wipe(); G.s = newSave($("#pname").value.trim() || "Tech", normLook(look), document.querySelector("input[name=mode]:checked").value); }
  startAudio(G.s.audio, "day"); start();
});
// menu music: browsers only allow sound after a click or key press, so the title song starts on the first one
const AUDIO_DEFAULT = { master: .8, music: .45, ambient: .6, dialogue: .7, sfx: .7, typing: true, quiet: false };
function titleAudio() { let a = null; try { a = JSON.parse(localStorage.getItem("patchpixel-save-v1"))?.audio; } catch (e) {} return a || G.s?.audio || AUDIO_DEFAULT; }
for (const ev of ["pointerdown", "keydown"]) addEventListener(ev, () => { if (!$("#title").hidden) startAudio(titleAudio(), "menu"); }, true);

function applyScale() { document.documentElement.style.setProperty("--uis", G.s?.uiScale || 1); }
function start() {
  applyScale();
  $("#title").hidden = true; overlay = false;
  build(level());
  P.x = G.s.px; P.y = G.s.py;
  npcs = NPCS.map((n, i) => { const sp = spotFor(n, i); return { ...n, i, x: sp[0] * T + 8, y: sp[1] * T + 8, dir: "d", frame: 0, ft: 0, path: [], goal: null }; });
  if (!G.s.today.spawns.length) planDay();
  hud(); save();
  if (G.s.story === 0 && !G.s.flags.intro) { G.s.flags.intro = 1; say("", ["Your first day at Northstar Technologies.", "The office is just up the path. David, the IT manager, is waiting at Reception."], null, true); }
}

// ---------------- day planning ----------------
function makeObjectives() {
  const d = G.s.today, lv = level();
  const pool = OBJ_OPTIONAL.filter(o => !o.minDay || G.s.day >= o.minDay).sort(() => Math.random() - .5).slice(0, 3);
  d.objs = [...OBJ_REQUIRED(lv).map(o => ({ ...o, req: true })), ...pool.map(o => ({ ...o, req: false }))].map(o => ({ k: o.k, n: o.n, req: o.req, t: o.t.replace("{n}", o.n) }));
  d.cnt ||= {};
}
function planDay() {
  const d = G.s.today; d.spawns = []; d.gen = { seeded: false, next: null, wait: 0 };
  makeObjectives();
  if (G.s.day > 1) {
    const bday = NPCS.find(n => n.bday === ((G.s.day - 1) % 12) + 1);
    const ev = bday ? { id: "bday", msg: `It's ${bday.n}'s birthday today! Go say happy birthday.`, fx: "bday", who: bday.id } : EVENTS[Math.floor(Math.random() * EVENTS.length)];
    d.event = { ...ev, m: bday ? 545 : 600 + Math.floor(Math.random() * 240), done: false };
    if (ev.fx === "extra") d.spawns.push({ m: 620, done: false }, { m: 840, done: false });
    d.spawns.push({ m: GEN.securityAlertAt, done: false, sec: true });
  } else d.event = { id: "welcome", msg: "Emily: 'Welcome lunch for our new tech in the break room at noon!'", fx: "donuts", m: 700, done: false };
}
// Ticket generation: independent of clock speed. Seeds a morning queue, keeps a steady flow, never floods, never leaves you idle.
function gen() {
  const s = G.s, d = s.today, g = (d.gen ||= { seeded: false, next: null });
  if (s.story < 4) return; // day 1: only the tutorial ticket until it's closed
  if (!g.seeded) {
    g.seeded = true;
    const n = s.day === 1 ? 1 : GEN.startQueue + (level() >= 3 ? 1 : 0);
    for (let i = 0; i < n; i++) spawnOne(true);
    toast(s.day === 1 ? "A new ticket just landed in Helpline." : `${n} tickets came in overnight. Check Helpline.`, "tk");
    g.wait = 25 + Math.random() * 20; g.armed = true; return;
  }
  for (const f of s.follow) if (!f.done && s.day >= f.day && s.min >= GEN.followUpNextDayAt) { f.done = true; const tk = spawnTicket(f.sid, { parent: f.parent, body: f.body }); toast(`Follow-up #${tk.id}: ${SC[f.sid].user.name.split(" ")[0]} says the problem is back (from #${f.parent})`, "bad"); }
  for (const sp of d.spawns) if (!sp.done && s.min >= sp.m && s.min < 1020) {
    sp.done = true;
    const sid = sp.sec ? ["phish", "phish-clicked", "av", "social"].find(x => !s.tickets.some(t => t.sid === x && t.st !== "closed")) : pickScenario();
    if (sid) { const tk = spawnTicket(sid); toast(`${sp.sec ? "Security alert" : "New ticket"} #${tk.id}: ${SC[sid].title}`, sp.sec ? "bad" : "tk"); }
  }
}
// Arrivals run on real seconds of active play, so changing the day length never changes the workload.
function genReal(dt) {
  const s = G.s, d = s.today, g = d.gen; if (!g || !g.seeded || s.story < 4) return;
  if (s.min < GEN.firstArrival || s.min > GEN.lastArrival) return;
  if (g.wait == null) g.wait = nextGap();
  const load = openLoad();
  if (load === 0 && g.wait > GEN.idleSec) g.wait = GEN.idleSec;
  g.wait -= dt;
  if (g.wait <= 0) { if (load < GEN.maxOpen) spawnOne(false); g.wait = nextGap(); }
}
function nextGap() { const [lo, hi] = GEN.gapSec, lunch = G.s.min >= 720 && G.s.min < 780; return (lo + Math.random() * (hi - lo)) * (lunch ? GEN.lunchFactor : 1) * (1 - Math.min(.25, (level() - 1) * .04)); }
function spawnOne(quiet) {
  const sid = pickScenario(); if (!sid) return;
  const sc = SC[sid];
  if (!quiet && Math.random() < GEN.inPersonChance && canWalkUp(sc)) return startWalker(sid);
  const tk = spawnTicket(sid); if (!quiet) toast(`New ticket #${tk.id} (P${sc.prio}): ${sc.title}`, "tk");
}
function tickMinute() {
  const s = G.s, d = s.today;
  s.min++;
  gen();
  if (d.event && !d.event.done && s.min >= d.event.m && s.story >= 4) {
    d.event.done = true; toast(d.event.msg, "ev"); sfx("notify");
    if (d.event.fx === "switch" && !s.tickets.some(x => x.sid === "switch" && x.st !== "closed")) spawnTicket("switch");
    if (d.event.fx === "phish") spawnTicket(s.tickets.some(x => x.sid === "phish" && x.st !== "closed") ? "phish-clicked" : "phish");
  }
  tickTickets();
  if (walker && walker.phase === "come" && s.min - walker.born > 45) { const tk = spawnTicket(walker.sid); toast(`${walker.n} couldn't find you and logged ticket #${tk.id} instead.`, "tk"); walker.phase = "leave"; walker.path = []; }
  if (s.mode === "career") for (const tk of s.tickets) if (!tk.breached && !tk.practice && !["closed", "resolved", "escalated"].includes(tk.st) && s.min > tk.due && tk.day === s.day) { tk.breached = true; toast(`SLA breached on #${tk.id}`, "bad"); sfx("bad"); }
  if (s.min === 720) toast("Lunch break. Coworkers head to the break room and courtyard.", "ev");
  if (s.min === 990) toast("4:30 PM. Review your queue before the end of the day.", "ev");
  if (s.min === 1020) toast("5:00 PM. Shift's over. Your car is the red one in the parking lot.", "ev");
  if (s.min >= 1140) endDay();
  if (s.min % 15 === 0) save();
}
// ---------------- in-person requests: an employee walks over to you ----------------
let walker = null;
function canWalkUp(sc) { return !["vpn", "social", "switch"].includes(sc.id) && !walker && !G.inPC && !overlay && !dlg && Math.floor(P.y / T) <= 30; }
function startWalker(sid) {
  const sc = SC[sid], o = OBJS.find(q => q.i === "emp" && q.d === sc.desk), hx = o.x, hy = o.y + 1;
  walker = { sid, sc, n: sc.user.name.split(" ")[0], look: empLook(sc.user), voice: empVoice(sc.user), x: hx * T + 8, y: hy * T + 8, home: [hx, hy], dir: "d", frame: 0, ft: 0, path: [], re: 0, phase: "come", born: G.s.min };
  toast(`${walker.n} is coming over to talk to you.`, "ev"); sfx("notify");
}
function updWalker(dt) {
  if (!walker) return;
  const w = walker, ptx = Math.floor(P.x / T), pty = Math.floor(P.y / T);
  if (w.phase === "come" && Math.hypot(w.x - P.x, w.y - P.y) < 22) {
    if (!dlg && !overlay && !G.inPC) { w.phase = "talk"; w.dir = P.x < w.x ? "l" : "r"; walkerTalk(); }
    w.frame = 0; return;
  }
  if (w.phase === "talk") return;
  w.re -= dt;
  if (w.re <= 0 || !w.path.length) { w.re = .7; const goal = w.phase === "come" ? [ptx, pty] : w.home; w.path = path([Math.floor(w.x / T), Math.floor(w.y / T)], goal); if (w.phase === "come" && w.path.length) w.path.pop(); }
  if (!w.path.length) { if (w.phase === "leave") walker = null; return; }
  const [nx, ny] = w.path[0], gx = nx * T + 8, gy = ny * T + 8, dx = gx - w.x, dy = gy - w.y, dd = Math.hypot(dx, dy), sp = 52 * dt;
  if (dd <= sp) { w.x = gx; w.y = gy; w.path.shift(); } else { w.x += dx / dd * sp; w.y += dy / dd * sp; }
  w.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "r" : "l") : (dy > 0 ? "d" : "u");
  w.ft += dt; if (w.ft > .15) { w.ft = 0; w.fc = ((w.fc || 0) + 1) % 4; w.frame = [1, 0, 2, 0][w.fc]; }
}
function walkerTalk() {
  const w = walker, sc = w.sc, short = (sc.body.split(/(?<=[.!?])\s/)[0] || sc.body);
  const leave = () => { if (walker) { walker.phase = "leave"; walker.path = []; } };
  ask(w.n, `[worried] Sorry to grab you! ${short}`, [
    { t: "I'll take it. I'll log it under my name", fn: () => { bump("person"); const tk = spawnTicket(sc.id, { mine: true, via: "person" }); toast(`Ticket #${tk.id} logged and assigned to you.`, "tk"); say(w.n, ["[happy] Thank you! I'll be at my desk in the open office."], null, false, w.voice, sc.user.dept, w.look); leave(); } },
    { t: "Could you log it in Helpline? I'll pick it up soon", fn: () => { const tk = spawnTicket(sc.id, { via: "person" }); toast(`${w.n} logged ticket #${tk.id}.`, "tk"); say(w.n, ["[neutral] Sure, I'll put it in now."], null, false, w.voice, sc.user.dept, w.look); leave(); } },
  ], null, w.voice, sc.user.dept, w.look);
}
function endDay() {
  if (overlay) return;
  const s = G.s, d = s.today;
  for (const tk of s.tickets) if (!["closed", "resolved", "escalated"].includes(tk.st) && !tk.practice && s.mode === "career") tk.breached = true;
  const objs = objectives(); let bonus = 0;
  for (const o of objs) if (o.done && !o.story && !d.objDone.includes(o.k)) { bonus += o.req ? 50 : 25; d.objDone.push(o.k); }
  if (bonus) addXP(bonus);
  if (d.closed >= 3 && !d.wrong) achieve("clean", "Flawless shift");
  const avg = d.closed ? (d.csat / d.closed).toFixed(1) : "–", open = s.tickets.filter(x => x.st !== "closed").length;
  const david = d.closed === 0 ? "Quiet day? Tomorrow, grab tickets early." : d.wrong > 2 ? "Some misfires. Slow down: investigate first, then change one thing at a time." : d.closed >= 4 ? "Strong day. People noticed." : "Solid work. Keep documenting like that.";
  const fri = s.day % 7 === 5;
  showOverlay(`<div class="big">${dayName(s.day)} · Day ${s.day}</div><h2>Daily review</h2>
    <div class="stats">${[["Tickets closed", d.closed], ["SLA met", d.closed ? d.slaMet + "/" + d.closed : "–"], ["Wrong steps", d.wrong], ["Avg satisfaction", avg + " ★"], ["XP earned", d.xp], ["Still open", open]].map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join("")}</div>
    <ul class="objl">${objs.map(o => `<li class="${o.done ? "ok" : ""}">${o.done ? "✔" : "○"} <span class="tagr ${o.req ? "rq" : "op"}">${o.req ? "Required" : "Optional"}</span> ${esc(o.t)}${o.done && !o.story ? ` (+${o.req ? 50 : 25} XP)` : ""}</li>`).join("")}</ul>
    <p><b>David:</b> ${david}</p><button class="btn primary" data-o="${fri ? "weekend" : "nextday"}">${fri ? "Start the weekend" : "Go home"}</button>`);
}
function nextDay(skip = 1) {
  const s = G.s; s.day += skip; s.min = 510; s.today = freshDay(s.day); s.px = 23 * T + 8; s.py = 33 * T + 8; P.x = s.px; P.y = s.py; P.dir = "u";
  for (const n of npcs) { const sp = spotFor(n, n.i); n.x = sp[0] * T + 8; n.y = sp[1] * T + 8; n.path = []; n.goal = null; }
  planDay(); save(); hud(); toast(`${dayName(s.day)}, 8:30 AM. ${s.today.weather === "rain" ? "Rainy morning." : s.today.weather === "cloudy" ? "Grey skies." : "Sunny morning."}`, "ev");
}
const STORY = ["Walk up to Reception and talk to David", "Find Sarah in the IT Helpdesk, north of Reception", "Log in at your workstation (yellow sticky note)", "Assign, fix and close your first ticket"];
function progress(o) { const d = G.s.today, c = d.cnt || {}; return o.k === "talk" ? d.talks.length : (c[o.k] || 0); }
function objectives() {
  const s = G.s, d = s.today;
  if (!d.objs) makeObjectives();
  const list = d.objs.map(o => { const p = Math.min(o.n, progress(o)); return { ...o, p, done: p >= o.n, t: o.t + ` (${p}/${o.n})` }; });
  if (s.story < 4) return [{ t: STORY[s.story], done: false, story: true, req: true }, ...list.filter(o => !o.req)];
  return list;
}
const requiredDone = () => objectives().filter(o => o.req && !o.story).every(o => o.done) && G.s.story >= 4;

// ---------------- NPCs & employees ----------------
function spotFor(n, i) {
  const s = G.s;
  if (n.id === "david" && s.story < 1) return [23, 27];
  let k = n.sched[0][1]; for (const [m, loc] of n.sched) if (s.min >= m) k = loc;
  if (s.min >= 1020) k = n.id === "david" ? "office" : n.id === "alex" ? "soc" : k;
  if (k === "bench" && s.today.weather === "rain") k = "breakTable";
  const sp = SPOTS[k]; return Array.isArray(sp[0]) ? sp[i % sp.length] : sp;
}
function updNPC(n, dt) {
  if (dlg && dlg.npc === n) { n.frame = 0; return; }
  const goal = spotFor(n, n.i), tx = Math.floor(n.x / T), ty = Math.floor(n.y / T);
  if (!n.goal || n.goal[0] !== goal[0] || n.goal[1] !== goal[1]) { n.goal = goal; n.path = path([tx, ty], goal); }
  if (!n.path.length) { n.frame = 0; return; }
  const [nx, ny] = n.path[0], gx = nx * T + 8, gy = ny * T + 8, dx = gx - n.x, dy = gy - n.y, d = Math.hypot(dx, dy), sp = 42 * dt;
  if (d <= sp) { n.x = gx; n.y = gy; n.path.shift(); } else { n.x += dx / d * sp; n.y += dy / d * sp; }
  n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "r" : "l") : (dy > 0 ? "d" : "u");
  n.ft += dt; if (n.ft > .16) { n.ft = 0; n.fc = ((n.fc || 0) + 1) % 4; n.frame = [1, 0, 2, 0][n.fc]; }
}
const PAL = [["#c06a52", "#2a1a14", "#f0c8a0"], ["#4a7a9a", "#6b3a1f", "#c68e64"], ["#8a9a4a", "#1a1410", "#8d5a3b"], ["#9a5a8a", "#c9a24a", "#f3d2b3"], ["#5a8a7a", "#3a2a20", "#e0b48c"], ["#b08a3a", "#2a1a14", "#5e3b27"]];
const FEM = ["Priya", "Leah", "Hannah", "Sofia", "Sana", "Aisha", "Grace", "Mei", "Noor", "Fatima"], LOOKS = new Map();
function empLook(u) {
  if (LOOKS.has(u.sam)) return LOOKS.get(u.sam);
  let h = 0; for (const ch of u.sam + u.emp) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const pick = (a) => { const v = a[h % a.length]; h = Math.floor(h / a.length) + 7; return v; };
  const f = FEM.includes(u.name.split(" ")[0]), p = PAL[h % PAL.length];
  const l = normLook(f ? { build: "f", hairStyle: pick(["long", "waves", "bob", "pony", "bun", "curly", "pixie"]), outfit: pick(["shirt", "blazer", "cardigan", "dress"]), bottom: pick(["skirt", "pants"]), acc: pick(["earrings", "necklace", "glasses", "scarf", "clip", "none"]), shirt: pick(["#c06a52", "#4a7a9a", "#7a3f6e", "#5a8a7a", "#c99a3a", "#2f6b7a", "#e8e0d0"]), hair: p[1], skin: p[2], pants: pick(["#34313c", "#4a3b5a", "#2a3a5a", "#6b4a32"]), accent: pick(["#c9a24a", "#e8738a", "#2f8f80", "#8a3a26"]) }
    : { build: "m", hairStyle: pick(["short", "buzz", "curly", "pixie"]), outfit: pick(["shirt", "blazer", "hoodie", "cardigan"]), acc: pick(["none", "none", "glasses"]), shirt: p[0], hair: p[1], skin: p[2], pants: pick(["#34313c", "#2a3a5a", "#4a4036"]), accent: "#2a2a30" });
  LOOKS.set(u.sam, l); return l;
}
const empVoice = (u) => ({ f: 200 + (u.emp.charCodeAt(4) % 6) * 30, rate: 34, wave: "triangle" });
// Employees sit at their desk while they have an unclosed ticket. Desk conflicts are resolved once, in ticket order,
// so the same person always sits at the same desk and their marker is drawn above *their* head.
function employees() {
  const used = new Set(), out = [];
  for (const tk of G.s.tickets) {
    if (tk.st === "closed" || tk.practice || ["vpn", "social"].includes(tk.sid)) continue;
    const sc = SC[tk.sid];
    if (out.some(e => e.sc.user.sam === sc.user.sam)) continue; // one seat per person
    if (walker && walker.sid === tk.sid && walker.phase !== "talk") continue;
    let d = sc.desk; while (used.has(d) && used.size < 8) d = (d + 1) % 8; used.add(d);
    const o = OBJS.find(q => q.i === "emp" && q.d === d);
    const tks = G.s.tickets.filter(x => x.st !== "closed" && !x.practice && SC[x.sid].user.sam === sc.user.sam);
    const cur = tks.find(x => ["reported", "working"].includes(ticketPhase(x))) || tks[0];
    out.push({ tk: cur, sc: SC[cur.sid], d, n: sc.user.name.split(" ")[0], x: o.x * T + 16, y: (o.y + 1) * T + 8, dir: "u", frame: 0, look: empLook(sc.user), voice: empVoice(sc.user) });
  }
  return out;
}

// ---------------- dialogue (typewriter + voices + choices + portraits) ----------------
const PIMG = new Map();
const pimg = (look, expr) => { const k = JSON.stringify(look) + expr; if (!PIMG.has(k)) PIMG.set(k, portrait(look, expr).toDataURL()); return PIMG.get(k); };
function say(name, lines, npc, important, voice, role = "", look) {
  const L = look || (npc && npc.build ? npc : null) || (name === "You" ? G.s.look : null);
  dlg = { npc, name, role, look: L, voice: voice || npc?.voice || { f: 240, rate: 38, wave: "triangle" }, lines: [].concat(lines).map(l => parseLine(l)), i: 0, shown: 0, choices: null, after: null };
  stopTyping(); duck(true);
  if (important) sfx("story"); else sfx("dlgopen");
  showDlg();
}
function ask(name, text, choices, npc, voice, role = "", look) { say(name, [text], npc, false, voice, role, look); dlg.choices = choices; showDlg(); }
function showDlg() {
  const b = $("#dlg"), ln = dlg.lines[dlg.i], line = ln.text, full = dlg.shown >= line.length, last = dlg.i >= dlg.lines.length - 1;
  b.hidden = false; b.classList.toggle("hasp", !!dlg.look);
  b.innerHTML = (dlg.look ? `<div class="pf"><img alt="${esc(dlg.name)}, ${ln.expr}" src="${pimg(dlg.look, ln.expr)}" data-expr="${ln.expr}"></div>` : "") +
    `<div class="dt">${dlg.name ? `<b>${esc(dlg.name)}</b> <small>${esc(dlg.role || "")}</small>` : ""}<p>${esc(line.slice(0, Math.floor(dlg.shown)))}<span class="cur">${full ? "" : "▌"}</span></p>` +
    (full && last && dlg.choices ? `<div class="chs">${dlg.choices.map((c, i) => `<button data-ch="${i}"><kbd>${i + 1}</kbd> ${esc(c.t)}</button>`).join("")}</div>` : `<span class="more">${full ? (last ? "E / Space to close" : "E / Space ▸") : "E to skip"}</span>`) + `</div>`;
}
function tickDlg(dt) {
  if (!dlg) return; const line = dlg.lines[dlg.i].text; if (dlg.shown >= line.length) return;
  const before = Math.floor(dlg.shown); dlg.shown = Math.min(line.length, dlg.shown + dlg.voice.rate * dt);
  const after = Math.floor(dlg.shown);
  for (let k = before; k < after; k++) if (/[A-Za-z0-9]/.test(line[k]) && (k === 0 || !/[A-Za-z0-9]/.test(line[k - 1]) || k % 3 === 0)) blip(dlg.voice);
  if (after >= line.length) stopTyping();
  if (after !== before) showDlg();
}
function advDlg() {
  if (!dlg) return; const line = dlg.lines[dlg.i].text;
  if (dlg.shown < line.length) { dlg.shown = line.length; stopTyping(); showDlg(); return; }
  if (dlg.choices && dlg.i >= dlg.lines.length - 1) return;
  dlg.i++; dlg.shown = 0;
  stopTyping();
  if (dlg.i >= dlg.lines.length) { const a = dlg.after; dlg = null; $("#dlg").hidden = true; duck(false); save(); hud(); if (a) a(); } else showDlg();
}
function choose(i) { if (!dlg || !dlg.choices) return; const c = dlg.choices[i]; if (!c) return; stopTyping(); sfx("select"); const ch = dlg; dlg = null; $("#dlg").hidden = true; duck(false); c.fn(ch); }
$("#dlg").addEventListener("click", (e) => { const b = e.target.closest("[data-ch]"); if (b) choose(+b.dataset.ch); else advDlg(); });

function talk(n) {
  const r = relOf(n.id), s = G.s;
  n.dir = P.x < n.x - 4 ? "l" : P.x > n.x + 4 ? "r" : P.y < n.y ? "u" : "d";
  if (s.story === 0 && n.id !== "david") return say(n.n, ["[surprised] Oh, hi! You must be the new tech. David's waiting for you at Reception. Go say hello first!"], n, false, null, n.role);
  if (n.id === "david" && s.story === 0) { s.story = 1; r.met = true; bumpRel(n, r); return say(n.n, n.intro, n, true, null, n.role); }
  if (n.id === "sarah" && s.story === 1) { s.story = 2; r.met = true; bumpRel(n, r); return say(n.n, n.intro, n, true, null, n.role); }
  if (!r.met) { r.met = true; bumpRel(n, r); return say(n.n, n.intro, n, false, null, n.role); }
  const isBday = s.today.event?.fx === "bday" && s.today.event.who === n.id;
  const ch = [{ t: "How's your day going?", fn: () => { bumpRel(n, r); const L = n.lines[(r.h + s.day + n.i) % n.lines.length]; say(n.n, L, n, false, null, n.role); } }];
  if (isBday && !s.flags["bday" + s.day]) ch.unshift({ t: "Happy birthday!", fn: () => { s.flags["bday" + s.day] = 1; r.h = Math.min(10, r.h + 2); addXP(20, "Birthday wishes"); say(n.n, ["Aww, you remembered! There's cake in the break room. Take a big slice."], n, true, null, n.role); } });
  if (r.h >= 2 && r.story < n.life.length) ch.push({ t: "Tell me about yourself", fn: () => { const L = n.life[r.story]; r.story++; bumpRel(n, r); if (n.id === "sarah" && r.story === 3 && !s.flags.usb) s.flags.usb = 1; say(n.n, [L], n, false, null, n.role); } });
  if (n.id === "sarah" && s.flags.usb === 2) ch.unshift({ t: "I found your USB stick (didn't plug it in!)", fn: () => { s.flags.usb = 3; r.h = Math.min(10, r.h + 2); addXP(40, "Side mission: Lost USB"); achieve("usb", "Never plug in a found USB"); say(n.n, ["My cat sticker! And you didn't plug it in. That's exactly what attackers count on: a 'lost' USB in the parking lot. You're a natural."], n, true, null, n.role); } });
  if (n.id === "alex" && socTrainOpen()) ch.push({ t: s.soc?.onboarded ? "Can I redo the SOC triage training?" : "Could I try SOC triage training?", fn: () => socBrief(false) });
  const mine = s.tickets.filter(x => workable(x) && n.help.some(c => c === SC[x.sid].cat || (c === "escalate" && SC[x.sid].escalate)));
  if (mine.length) ch.push({ t: "Could you help me with a ticket?", fn: () => mentorHelp(n, mine[0]) });
  ch.push({ t: "See you later", fn: () => {} });
  ask(n.n, isBday ? "Hey! Guess what day it is?" : ["Hey! What's up?", "Oh hi! Need anything?", "Hey, how's the queue treating you?"][s.day % 3], ch, n, null, n.role);
}
function bumpRel(n, r) {
  const s = G.s;
  if (r.last !== s.day) { r.last = s.day; r.h = Math.min(10, r.h + 1); if (!s.today.talks.includes(n.id)) s.today.talks.push(n.id); addXP(5); }
  for (const [h, m] of Object.entries(n.mentor)) if (r.h >= +h && !r.mentor.includes(h)) { r.mentor.push(h); setTimeout(() => toast(`${n.n}: "${m}"`, "ach"), 600); if (/skill point/.test(m)) s.sp++; else addXP(25, "Mentorship"); }
  if (NPCS.every(x => (s.rel[x.id] || {}).met)) achieve("team", "Met the whole team");
}
function mentorHelp(n, tk) {
  const sc = SC[tk.sid], lv = Math.min(3, Math.max(tk.hints, tk.mentor || 0) + 1);
  tk.mentor = lv; tag(tk, []);
  const pre = { sarah: "Let me see… ", marcus: "Hm. ", alex: "Ooh, okay. ", david: "Here's how I'd think about it. ", emily: "" }[n.id];
  say(n.n, [pre + sc.hints[lv - 1], lv < 3 ? "Come back if you're still stuck." : "That should get you there. Don't forget to verify and document!"], n, false, null, n.role);
  toast(`${n.n} helped with #${tk.id} (no XP penalty)`, "ach"); bump("mentor"); G.s.today.talks.includes(n.id) || G.s.today.talks.push(n.id);
}
const ALEX_BRIEF = ["Welcome to the SOC! Here's how a shift works.", "Alerts come in from our detections. Each one is a question, not an answer: 'is this bad?'", "You triage: read the alert, pivot into the related logs, then decide. True positive, false positive, or benign: real but authorised.", "Then you name the technique with MITRE ATT&CK, pick a response that fits, and write notes the next analyst can trust.", "I've loaded three training alerts from real patterns we've seen. Take your time. Isolating everything isn't a strategy!"];
function socBrief(atDesk) {
  const s = G.s, alex = npcs.find(n => n.id === "alex");
  if (!socTrainOpen()) return say("", ["SOC analyst desks, three monitors of dashboards each. Alex can set you up with triage training once you're an IT Support Analyst."]);
  if (!s.flags.socBrief) { s.flags.socBrief = 1; const d = say("Alex", ALEX_BRIEF, alex, true, alex?.voice, "Junior SOC Analyst"); dlg.after = () => { (s.siem ||= { alerts: {}, notes: {} }).tab = "train"; openPC("siem"); }; return; }
  openPC("siem");
}
// Everything an employee says comes from ticketPhase(tk): the same state Helpline shows.
function talkEmployee(emp) {
  const tk = emp.tk, sc = emp.sc, first = sc.user.name.split(" ")[0], v = emp.voice, role = sc.user.dept, L = emp.look, ph = ticketPhase(tk);
  const S2 = (lines) => say(first, lines, null, false, v, role, L);
  if (ph === "reported") return ask(first, `[worried] Oh, hi! Did you see my ticket? It's #${tk.id} in the Helpline queue.`, [
    { t: "I'll take it now", fn: () => { bump("person"); tk.st = "assigned"; tk.tech = G.s.name; G.s.tickets.includes(tk) && tk.log.push([G.s.min, "Assigned to " + G.s.name + " (in person)"]); S2(["[happy] Thank you! Ask me anything you need."]); } },
    { t: "It's in the queue, I'll get to it soon", fn: () => S2(["[neutral] Okay, thanks."]) }], null, v, role, L);
  if (ph === "resolved") return S2([tk.st === "escalated" ? "[happy] Thanks for the update, I heard the network team is on it." : "[happy] It's all working now. Thanks so much for sorting it out!"]);
  if (ph === "fixed") return ask(first, "[surprised] Oh, it's working now! Did you just fix it?", [
    { t: "Yes. Can you confirm it works for you?", fn: () => { contact(tk, "test", true); S2(["[happy] " + tk.chat[tk.chat.length - 1].t]); } },
    { t: "Let me double-check a few things first", fn: () => S2(["[neutral] Sure, take your time."]) }], null, v, role, L);
  // working: the problem is still there
  const ch = [{ t: "Can you show me what's happening?", fn: () => { contact(tk, "more", true); S2(["[frustrated] " + sc.interview]); } }];
  if (sc.physical) ch.push({ t: "Let me check the hardware at your desk", fn: () => { tag(tk, "physical"); if (sc.physical.fix && tk.env.nic.cable === false) ask("You", sc.physical.look, [{ t: sc.physical.fix.label, fn: () => { const r = act(tk, { id: sc.physical.fix.id, fn: (e) => { e.nic.cable = true; return "Click. The link light comes on."; } }, sc.physical.fix.label); say("", [r.msg]); } }, { t: "Leave it", fn: () => {} }], null, null, "", G.s.look); else say("You", ["The cable is seated and the link light is on."]); } });
  ch.push({ t: "Could you try it now?", fn: () => { contact(tk, "test", true); S2([tk.chat[tk.chat.length - 1].t]); } });
  ch.push({ t: "I'll get back to you", fn: () => {} });
  ask(first, tk.parent ? `[frustrated] It's back again. You fixed this on #${tk.parent}, but it's doing the same thing. Can you look properly this time?` : `[worried] Hi! Any luck with my ticket, #${tk.id}?`, ch, null, v, role, L);
}

// ---------------- object interactions ----------------
const FLAVOR = {
  sarahdesk: ["Sarah's desk. A candy jar and a sticky note: 'ipconfig /all explains everything.'"],
  desk: ["A coworker's desk. Two monitors, one cold coffee.", "A sticky note reads 'Have you tried turning it off and on again?'", "A tidy desk with a cable-management obsession."],
  emp: ["An empty desk in the open office. A photo of a dog in a Halloween costume."],
  rack: ["A server rack, lights blinking happily. Marcus's label: 'DO NOT unplug. This means you.'", "This rack holds domain controllers DC01 and DC02. It's warm in here."],
  ups: ["UPS status: on mains, 98% charge, 42 minutes runtime."], switch: ["Core switch. 48 ports. A label on port 24 says '3F uplink'."],
  netmap: ["Network map: floors on 10.20.3.0/24, servers on 10.20.0.0/24, firewall at 10.20.255.254."],
  marcusdesk: ["Marcus's desk. A cable tester, a console cable and a mug that says 'It's not the network'."],
  meeting: ["The meeting room. Daily stand-up at 9:00: tickets, outages, coffee."], meetboard: ["Whiteboard: 'Q1 goals: MFA everywhere, retire Windows 10, fix 3F printer (again)'."],
  emilydesk: ["Emily's desk. A calendar full of birthdays and onboarding dates."], cabinet: ["Locked HR filing cabinet. Good."],
  fridge: ["Someone labelled their yogurt 'PROPERTY OF DC01'. IT humour."], vending: ["The vending machine accepts tap. Somebody filed a ticket about it once."],
  reception: ["The front desk. Visitor log, badge printer, a bowl of mints."], logo: ["NORTHSTAR TECHNOLOGIES. Est. 2009."],
  daviddesk: ["David's desk. A framed photo of a very old router."], bench: ["A bench under the trees. Nice spot for lunch."],
  obboard: ["Open office notice board: 'Lock your screen (Win+L) when you leave your desk!' and a potluck sign-up sheet."],
  
  xtree: ["A little holiday tree. Someone hung a tiny ethernet cable on it as tinsel."], fountain: ["The courtyard fountain. A few coins and one very lost USB-C adapter."],
  psign: ["EMPLOYEE PARKING. Visitors please use the front lot."],
};
function interact(o) {
  const s = G.s; sfx("click");
  switch (o.i) {
    case "workstation": if (s.story < 2) return say("", [s.story === 0 ? "Your new desk. Better meet David at Reception first." : "Your new desk. Sarah's expecting you first: she's right here in the Helpdesk."]); openPC(); return;
    case "board": { const o2 = objectives(); return say("Ticket board", [`Open tickets: ${s.tickets.filter(t => t.st !== "closed").length}. Closed by you: ${s.stats.closed}.`, ...o2.map(x => (x.done ? "✔ " : "○ ") + x.t)]); }
    case "training": if (s.story < 2) return say("", ["Training PCs. You can practise here once you've logged in for your first shift."]); overlay = true; openLab(o.d, () => { overlay = false; hud(); }); return;
    case "skillboard": openMenu("skills"); return;
    case "shelf": if (s.story >= 2) openPC("kb"); else say("", ["IT binders. You'll be able to read the knowledge base once you log in."]); return;
    case "printer": sfx("printer"); return say("", ["The helpdesk printer whirs out a test page. Toner at 12%."]);
    case "coffee":
      sfx("coffee");
      if (s.today.coffee) return say("Coffee machine", ["You've had your coffee. Any more and you'll vibrate."]);
      s.today.coffee = true; speedUntil = t + 90; s.min += 5;
      if (s.today.event?.fx === "donuts" && s.today.event.done) { addXP(30, "Donut break"); return say("Coffee machine", ["Coffee and a donut. Perfect.", "You feel sharper. (Speed boost for a while.)"]); }
      return say("Coffee machine", ["Fresh coffee. You feel sharper. (Speed boost for a while.)"]);
    case "couch": if (s.min < 1020) { s.min = Math.min(1019, s.min + 15); return say("Couch", ["You rest for 15 minutes. The queue didn't."]); } return say("Couch", ["Comfy. But home is comfier."]);
    case "car":
      if (s.min >= 1020) return endDay();
      if (requiredDone() || s.min >= PACE.endEarlyAt) return ask("Your car", `It's ${fmtTime(s.min)}. Head home now? Unfinished tickets carry over to tomorrow.`, [{ t: "Head home", fn: () => endDay() }, { t: "Stay a bit longer", fn: () => {} }]);
      return say("Your car", [`It's ${fmtTime(s.min)}. You can head home at 4:00 PM, or earlier once today's required work is done.`]);
    case "desk2": if (!s.flags.sticky) { s.flags.sticky = 1; addXP(15, "Security awareness"); return say("", ["A sticky note on the monitor: 'Password: Summer2026!'", "You flip it over and leave a friendly note about the password manager. (+15 XP)"]); } return say("", ["The sticky note is gone. Progress!"]);
    case "desk3": if (!s.flags.lock) { s.flags.lock = 1; addXP(15, "Security awareness"); return say("", ["An unlocked PC with email open, and nobody around.", "You press Win+L to lock it. (+15 XP)"]); } return say("", ["Locked screen. Nice."]);
    case "kvm": if (s.story < 2) return say("", ["A KVM console cart. You'll need to be logged in to use it."]); openPC("srvmgr"); return;
    case "rack": { const r = rackInfo(o.x, o.y); if (r) return say("Server Room", r); break; }
    case "socdesk": return socBrief(true);
    case "bench2": if (s.flags.usb === 1) { s.flags.usb = 2; sfx("pickup"); return say("", ["Under the bench: a blue USB stick with a cat sticker. Sarah's!", "You pocket it. You are definitely not plugging it into anything."]); } return say("", ["A bench by the flower beds."]);
  }
  const f = FLAVOR[o.i]; if (f) say(["rack", "ups", "switch"].includes(o.i) ? "Server Room" : "", [f[Math.floor(Math.random() * f.length)]]);
}

// ---------------- menu ----------------
let menuTab = "career";
function openMenu(tab) { if (tab) menuTab = tab; overlay = true; renderMenu(); $("#menu").hidden = false; sfx("open"); }
function closeMenu() { overlay = false; $("#menu").hidden = true; save(); hud(); }
function renderMenu() {
  const s = G.s, lv = level(), c = career(), nx = CAREERS[lv], a = s.audio;
  const tabs = [["career", "Career"], ["skills", "Skills"], ["stats", "Performance"], ["team", "Team"], ["desk", "Desk & collection"], ["saved", "Saved articles"], ["ach", "Achievements"], ["settings", "Settings"]];
  let b = "";
  if (menuTab === "career") b = `<h3>${esc(s.name)} · ${c.t}</h3><p>${s.xp} XP${nx ? ` · ${nx.xp - s.xp} XP to ${nx.t}` : " · Top of the ladder!"}</p><ol class="ladder">${CAREERS.map((x, i) => `<li class="${i < lv ? "ok" : ""}">${x.t} <small>${x.xp} XP${x.unlock ? " · unlocks " + x.unlock : ""}</small></li>`).join("")}</ol><h4>Recent tickets</h4><ul class="hist2">${s.history.slice(0, 8).map(h => `<li>Day ${h.day} · #${h.id} ${esc(h.t)} · ${"★".repeat(h.stars)} · +${h.xp} XP</li>`).join("") || "<li class='muted'>None yet.</li>"}</ul>`;
  if (menuTab === "skills") b = `<h3>Skill points: ${s.sp}</h3><p class="muted">Each rank adds +10% XP on matching tickets unless noted. Some skills unlock with promotions.</p>${Object.entries(SKILLS).map(([tree, list]) => `<h4>${tree}</h4><div class="skills">${list.map(k => { const r = rank(k.id), locked = k.lock && lv < k.lock; return `<div class="sk ${locked ? "lk" : ""}"><b>${k.n}</b><span>${"●".repeat(r)}${"○".repeat(3 - r)}</span><small>${locked ? "Unlocks at " + CAREERS[k.lock - 1].t : k.fx || "+10% XP on " + k.cat.join(", ") + " tickets"}</small><button class="btn sm" data-m="learn" data-v="${k.id}" ${locked || r >= 3 || !s.sp ? "disabled" : ""}>Learn</button></div>`; }).join("")}</div>`).join("")}`;
  if (menuTab === "stats") { const st = s.stats, n = st.closed || 1; b = `<h3>Performance</h3><div class="stats">${[["Tickets resolved", st.closed], ["First contact resolution", Math.round(100 * st.fcr / n) + "%"], ["SLA compliance", Math.round(100 * st.slaMet / n) + "%"], ["Avg resolution time", Math.round(st.mins / n) + " min"], ["Customer satisfaction", (st.csat / n).toFixed(1) + " ★"], ["Diagnosis before changes", Math.round(100 * st.method / n) + "%"], ["Fixes verified", Math.round(100 * st.verified / n) + "%"], ["Documentation quality", Math.round(100 * st.docGood / n) + "%"], ["Escalation accuracy", st.esc ? Math.round(100 * st.escRight / st.esc) + "%" : "–"], ["Security tickets done right", st.sec], ["Security mistakes", st.secMiss], ["False positives handled", st.fp], ["Hints used", st.hints], ["Wrong steps", st.wrong]].map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join("")}</div>`; }
  if (menuTab === "team") b = `<h3>Team</h3>${NPCS.map(n => { const r = s.rel[n.id] || { h: 0 }; return `<div class="npcrow"><canvas width="14" height="19" data-npc="${n.id}"></canvas><div><b>${n.n}</b> · ${n.role}<br><small>${n.pers}</small><br><span class="hearts">${"♥".repeat(r.h)}${"♡".repeat(10 - r.h)}</span></div></div>`; }).join("")}`;
  if (menuTab === "desk") b = `<h3>Desk & collection</h3><p>Stickers found: ${s.stickers.length} / ${STICKERS.length}. Hidden around the office and outside; look for sparkles.</p><div class="skills">${STICKERS.map((x, i) => `<div class="sk ${s.stickers.includes(i) ? "" : "lk"}"><b>${s.stickers.includes(i) ? x[2] : "???"}</b>${s.stickers.includes(i) ? `<button class="btn sm" data-m="deck" data-v="${i}">${s.deskItems.includes(i) ? "Remove from desk" : "Put on my desk"}</button>` : ""}</div>`).join("")}</div><h4>Equipment</h4><p>${1 + (lv >= 2) + (lv >= 4)} monitor(s) at your desk. More with promotions.</p>`;
  if (menuTab === "saved") b = `<h3>Saved articles</h3>${s.kbSaved.length ? s.kbSaved.map(id => { const k = KB.find(x => x.id === id); return `<details><summary>${esc(k.t)}</summary><div class="kbb">${k.b}</div></details>`; }).join("") : "<p class='muted'>Save articles from the Intranet knowledge base (★).</p>"}`;
  if (menuTab === "ach") { const all = [["first", "First ticket closed"], ["ten", "Ten tickets closed"], ["method", "By the book (full diagnosis, verified, no mistakes)"], ["clean", "Flawless shift"], ["se", "Not today, impostor"], ["dns", "It's always DNS"], ["calm", "Calm under fire"], ["escal", "Right team, right evidence"], ["team", "Met the whole team"], ["usb", "Never plug in a found USB"], ["stk", "Sticker collector"], ["soc", "SOC onboarding complete"], ["all", "Seen it all"]]; b = `<h3>Achievements</h3><ul class="ach">${all.map(([k, n]) => `<li class="${s.ach.includes(k) ? "ok" : ""}">${s.ach.includes(k) ? "★" : "☆"} ${n}</li>`).join("")}</ul>`; }
  if (menuTab === "settings") {
    const sl = (k, n) => `<label class="sl">${n}<input type="range" min="0" max="1" step=".05" value="${a[k]}" data-vol="${k}"><span>${Math.round(a[k] * 100)}%</span></label>`;
    b = `<h3>Settings</h3><h4>Audio</h4>${sl("master", "Master")}${sl("music", "Music")}${sl("ambient", "Ambience (office, servers, rain)")}${sl("dialogue", "Dialogue voices")}${sl("sfx", "Sound effects")}
    <label class="rad"><input type="checkbox" id="typing" ${a.typing ? "checked" : ""}> Dialogue typing sounds</label><label class="rad"><input type="checkbox" id="quiet" ${a.quiet ? "checked" : ""}> Quiet mode (everything softer)</label>
    <h4>Interface size</h4><div class="swr">${[[0.9, "Compact"], [1, "Default"], [1.15, "Large"], [1.3, "Extra large"]].map(([v, n]) => `<label class="rad"><input type="radio" name="uis" value="${v}" ${(s.uiScale || 1) == v ? "checked" : ""}> ${n}</label>`).join("")}</div>
    <h4>Day length</h4><div class="swr">${Object.entries(PACE.presets).map(([k, p]) => `<label class="rad"><input type="radio" name="pace" value="${k}" ${s.pace === k ? "checked" : ""}> ${p.n} (about ${Math.round(PACE.dayMinutes * p.s / 60)} real minutes walking around; time stops in dialogue and menus, and runs at ${Math.round(PACE.pcFactor * 100)}% speed at your PC)</label>`).join("")}</div>
    <h4>Game mode</h4><div class="swr"><label class="rad"><input type="radio" name="mm" value="career" ${s.mode === "career" ? "checked" : ""}> Career: SLAs, scoring, reviews</label><label class="rad"><input type="radio" name="mm" value="learning" ${s.mode === "learning" ? "checked" : ""}> Learning: relaxed SLAs, free hints, practice tab, half XP</label></div>
    <div class="row"><button class="btn" data-m="save">Save now</button><button class="btn" data-m="title">Quit to title</button><button class="btn danger" data-m="wipe">Delete save</button></div>`;
  }
  $("#menu").innerHTML = `<div class="mcard"><nav class="tabs">${tabs.map(([k, n]) => `<button data-m="tab" data-v="${k}" class="${menuTab === k ? "on" : ""}">${n}</button>`).join("")}<span class="sp"></span><button data-m="close" class="btn">Resume (Esc)</button></nav><div class="mbody">${b}</div></div>`;
  document.querySelectorAll("canvas[data-npc]").forEach(c => { const n = NPCS.find(x => x.id === c.dataset.npc); c.getContext("2d").drawImage(sprite(n, "d", 0), 0, 0); });
}
$("#menu").addEventListener("click", (e) => {
  const b = e.target.closest("[data-m]"); if (!b) return; const m = b.dataset.m, s = G.s; sfx("click");
  if (m === "close") return closeMenu();
  if (m === "tab") menuTab = b.dataset.v;
  if (m === "learn" && s.sp > 0) { s.sp--; s.skills[b.dataset.v] = rank(b.dataset.v) + 1; toast("Skill learned"); }
  if (m === "deck") { const i = +b.dataset.v, k = s.deskItems.indexOf(i); k >= 0 ? s.deskItems.splice(k, 1) : s.deskItems.push(i); }
  if (m === "save") toast(save() ? "Game saved" : "Couldn't save in this browser");
  if (m === "title") { save(); closeMenu(); title(); return; }
  if (m === "wipe") { if (b.dataset.sure) { wipe(); location.reload(); return; } b.dataset.sure = 1; b.textContent = "Click again to delete"; return; }
  renderMenu();
});
$("#menu").addEventListener("input", (e) => { const k = e.target.dataset.vol; if (k) { G.s.audio[k] = +e.target.value; e.target.nextElementSibling.textContent = Math.round(G.s.audio[k] * 100) + "%"; setVolumes(G.s.audio); } });
$("#menu").addEventListener("change", (e) => {
  if (e.target.name === "uis") { G.s.uiScale = +e.target.value; applyScale(); renderMenu(); }
  if (e.target.name === "pace") { G.s.pace = e.target.value; toast("Day length: " + PACE.presets[G.s.pace].n); }
  if (e.target.name === "mm") { G.s.mode = e.target.value; toast(G.s.mode === "learning" ? "Learning mode on" : "Career mode on"); }
  if (e.target.id === "typing") { G.s.audio.typing = e.target.checked; setVolumes(G.s.audio); }
  if (e.target.id === "quiet") { G.s.audio.quiet = e.target.checked; setVolumes(G.s.audio); }
});

// ---------------- overlays ----------------
function showOverlay(h) { overlay = true; const o = $("#ov"); o.hidden = false; o.innerHTML = `<div class="ocard">${h}</div>`; o.querySelector("button")?.focus(); }
$("#ov").addEventListener("click", (e) => {
  const b = e.target.closest("[data-o]"); if (!b) return; const k = b.dataset.o; sfx("click");
  if (k === "close") { $("#ov").hidden = true; overlay = false; hud(); return; }
  if (k === "nextday") { $("#ov").hidden = true; overlay = false; nextDay(1); }
  if (k === "weekend") showOverlay(`<div class="big">Weekend</div><h2>How do you spend it?</h2><div class="row"><button class="btn primary" data-o="study">Study for a certification (+60 XP)</button><button class="btn" data-o="social">Board-game night with the team (+1 heart each)</button><button class="btn" data-o="rest">Hike and rest (+1 skill point)</button></div>`);
  if (["study", "social", "rest"].includes(k)) {
    if (k === "study") addXP(60, "Weekend study"); if (k === "social") NPCS.forEach(n => { const r = relOf(n.id); r.met = true; r.h = Math.min(10, r.h + 1); }); if (k === "rest") G.s.sp++;
    $("#ov").hidden = true; overlay = false; nextDay(3);
  }
});

// ---------------- HUD ----------------
function hud() {
  if (!G.s) return;
  const s = G.s, lv = level(), c = career(), nx = CAREERS[lv], prev = c.xp;
  const pct = nx ? Math.round(100 * (s.xp - prev) / (nx.xp - prev)) : 100;
  const open = s.tickets.filter(t => t.st === "new").length, working = s.tickets.filter(t => ["assigned", "progress", "pending"].includes(t.st)).length, toClose = s.tickets.filter(t => ["resolved", "escalated"].includes(t.st)).length;
  const tx = Math.floor(P.x / T), ty = Math.floor(P.y / T), wx = { rain: "Rain", cloudy: "Cloudy", clear: "Clear" }[s.today.weather];
  const ob = objectives(), rq = ob.filter(o => o.req), op = ob.filter(o => !o.req);
  $("#hudL").innerHTML = `<div class="clock"><b>${dayName(s.day)} ${fmtTime(s.min)}</b><span>Day ${s.day} · ${roomAt(tx, ty).n} · ${wx}${s.mode === "learning" ? " · Learning" : ""}</span></div>
   <div class="obh">Today</div><ul class="obj">${rq.map(o => `<li class="${o.done ? "ok" : ""}">${o.done ? "✔" : o.story ? "▸" : "○"} ${esc(o.t)}</li>`).join("")}</ul>
   ${op.length ? `<div class="obh op">Optional</div><ul class="obj op">${op.map(o => `<li class="${o.done ? "ok" : ""}">${o.done ? "✔" : "◇"} ${esc(o.t)}</li>`).join("")}</ul>` : ""}
   ${requiredDone() ? `<div class="obh ok">Required work done. Head home from your car whenever you like.</div>` : ""}`;
  $("#hudR").innerHTML = `<b>${c.t}</b><div class="xpb"><i style="width:${pct}%"></i></div><span>${s.xp} XP${s.sp ? ` · <em>${s.sp} skill pt</em>` : ""}</span><span class="q">Queue ${open} · Working ${working}${toClose ? ` · To close ${toClose}` : ""}</span>`;
}

// ---------------- input ----------------
function goThrough(tg) { // walk through an open door: land on the free tile on the far side, facing away from the door
  const [x, y] = tg.to; if (blocked(x, y)) return; P.x = x * T + 8; P.y = y * T + 10;
  P.dir = x > tg.tx ? "r" : x < tg.tx ? "l" : y > tg.ty ? "d" : "u"; sfx("door");
}
const doInteract = () => { if (!target) return; if (target.npc) talk(target.npc); else if (target.emp) talkEmployee(target.emp); else if (target.stk !== undefined) pickSticker(target.stk); else if (target.open) goThrough(target); else if (target.door) say("Locked", [`${target.door.n}: unlocks at ${CAREERS[target.door.lock - 1].t}.`]); else interact(target.obj); };
function pickSticker(i) { G.s.stickers.push(i); sfx("pickup"); addXP(10); say("", [`You found a ${STICKERS[i][2].toLowerCase()}! Put it on your desk from the menu (Esc > Desk & collection).`]); if (G.s.stickers.length === STICKERS.length) achieve("stk", "Sticker collector"); }
addEventListener("keydown", (e) => {
  if (!G.s || !$("#title").hidden) return;
  if (G.inPC) { if (e.key === "Escape") { closePC(); e.preventDefault(); } return; }
  if (!$("#ov").hidden) return;
  if (e.key === "Escape") { if (dlg) { if (!dlg.choices) advDlg(); else choose(dlg.choices.length - 1); return; } $("#menu").hidden ? openMenu() : closeMenu(); e.preventDefault(); return; }
  if (!$("#menu").hidden) return;
  if (dlg) { if (dlg.choices && /^[1-9]$/.test(e.key) && dlg.shown >= dlg.lines[dlg.i].text.length) { choose(+e.key - 1); e.preventDefault(); return; } if (["e", "E", " ", "Enter"].includes(e.key)) { advDlg(); e.preventDefault(); } return; }
  if ((e.key === "e" || e.key === "E") && target) { doInteract(); e.preventDefault(); return; }
  keys[e.key.toLowerCase()] = true;
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(e.key.toLowerCase())) e.preventDefault();
});
addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });
addEventListener("blur", () => { keys = {}; });
$("#hudR").addEventListener("click", () => G.s && !G.inPC && openMenu());
cv.addEventListener("click", () => { if (dlg && !dlg.choices) advDlg(); else if (!dlg) doInteract(); });

// ---------------- loop ----------------
function canMove(x, y) { return [[x - 4, y - 3], [x + 4, y - 3], [x - 4, y + 2], [x + 4, y + 2]].every(([px, py]) => !blocked(Math.floor(px / T), Math.floor(py / T))); }
let emps = [];
function findTarget() {
  const f = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] }[P.dir];
  for (const n of npcs) if (Math.hypot(n.x - P.x, n.y - P.y) < 28) return { npc: n };
  for (const m of emps) if (Math.hypot(m.x - P.x, m.y - P.y) < 26) return { emp: m };
  for (let i = 0; i < STICKERS.length; i++) if (!G.s.stickers.includes(i) && Math.hypot(STICKERS[i][0] * T + 8 - P.x, STICKERS[i][1] * T + 8 - P.y) < 18) return { stk: i, tx: STICKERS[i][0], ty: STICKERS[i][1] };
  const tx = Math.floor((P.x + f[0] * 12) / T), ty = Math.floor((P.y + f[1] * 12) / T);
  const ld = lockedDoor(tx, ty); if (ld) return { door: ld, tx, ty };
  const ptx = Math.floor(P.x / T), pty = Math.floor(P.y / T), od = doorAt(tx, ty) || doorAt(ptx, pty);
  if (od) { // which side of the door are we on? Measured along the door's inward direction; on the door itself, go the way we face
    const v = [od.inside[0] - od.x, od.inside[1] - od.y], side = (P.x - (od.x * T + 8)) * v[0] + (P.y - (od.y * T + 8)) * v[1];
    const inRoom = Math.abs(side) > 6 ? side > 0 : (f[0] * v[0] + f[1] * v[1]) < 0, to = inRoom ? od.outside : od.inside;
    return { open: od, tx: od.x, ty: od.y, to, lab: inRoom ? "Exit to the " + roomAt(...od.outside).n : "Enter the " + od.room.n }; }
  const o = objAt(tx, ty) || objAt(Math.floor(P.x / T) + f[0], Math.floor(P.y / T) + f[1]);
  if (o && o.i === "emp") { const m = emps.find(q => q.d === o.d); if (m) return { emp: m }; }
  return o ? { obj: o } : null;
}
function resize() { const r = cv.getBoundingClientRect(); cv.width = Math.round(r.width); cv.height = Math.round(r.height); S = cv.width < 700 ? 2 : 3; ctx.imageSmoothingEnabled = false; }
addEventListener("resize", resize); resize();

function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; t += dt;
  if (G.s && $("#title").hidden) {
    const busy = overlay || !!dlg;
    tickDlg(dt);
    if (G.s.tickets.some(t => t.wait)) tickTickets();
    if (!busy) { const sp = (PACE.presets[G.s.pace] || PACE.presets[PACE.def]).s; minAcc += dt / sp * (G.inPC ? PACE.pcFactor : 1); while (minAcc >= 1) { minAcc -= 1; tickMinute(); if (G.inPC) pcTick(); } }
    if (!busy && !G.inPC) {
      let dx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), dy = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
      P.moving = !!(dx || dy);
      if (P.moving) {
        const l = Math.hypot(dx, dy), sp = (t < speedUntil ? 92 : 70) * dt; dx = dx / l * sp; dy = dy / l * sp;
        if (canMove(P.x + dx, P.y)) P.x += dx; if (canMove(P.x, P.y + dy)) P.y += dy;
        P.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "r" : "l") : (dy > 0 ? "d" : "u");
        P.ft += dt; if (P.ft > .13) { P.ft = 0; P.fc = ((P.fc || 0) + 1) % 4; P.frame = [1, 0, 2, 0][P.fc]; }
        stepT += dt; if (stepT > .3) { stepT = 0; sfx(Math.floor(P.y / T) > 30 ? "stepgrass" : "step"); }
        G.s.px = P.x; G.s.py = P.y;
        const tk = Math.floor(P.x / T) + "," + Math.floor(P.y / T);
        if (tk !== lastTile) { const [a, b] = tk.split(",").map(Number); if (isDoor(a, b)) sfx("door"); lastTile = tk;
          if (roomAt(a, b).id === "server" && !G.s.flags.srvIntro) { G.s.flags.srvIntro = 1; keys = {}; const mk = npcs.find(n => n.id === "marcus"); say("Marcus", ["Welcome to the server room. Three rules: badge in, no drinks near the racks, label anything you touch.", "Racks R01 to R06 hold the domain controllers, DHCP, the file and print servers and the 3rd-floor switch. R07 is backups.", "The KVM cart in the middle runs Server Manager: live health for every box. Hands-on server work starts in a later rotation; for now, learn what normal looks like."], mk, true, mk?.voice, "Network Engineer"); } }
      } else P.frame = 0;
    }
    for (const n of npcs) updNPC(n, busy && !dlg ? 0 : dt);
    if (!busy) { updWalker(dt); genReal(dt); }
    emps = employees();
    target = busy || G.inPC ? null : findTarget();
    const ptx = Math.floor(P.x / T), pty = Math.floor(P.y / T), rain = G.s.today.weather === "rain";
    setScene({ indoor: pty <= 30, rain, server: Math.max(0, 1 - Math.hypot(ptx - 5, pty - 4) / 10), outdoor: pty > 30, pc: G.inPC });
    // camera & draw
    const vw = cv.width / S, vh = cv.height / S;
    cam.x = Math.max(0, Math.min(W * T - vw, P.x - vw / 2)); cam.y = Math.max(0, Math.min(H * T - vh, P.y - vh / 2));
    if (W * T < vw) cam.x = (W * T - vw) / 2;
    ctx.fillStyle = "#2a2220"; ctx.fillRect(0, 0, cv.width, cv.height);
    const sparkles = STICKERS.map((x, i) => G.s.stickers.includes(i) ? null : [x[0], x[1]]).filter(Boolean);
    if (G.s.flags.usb === 1) sparkles.push([12, 36, "#9fd8ff"]);
    const marks = emps.filter(e => ["reported", "working"].includes(ticketPhase(e.tk))).map(e => [e.x, e.y - 34]);
    draw(ctx, cam, S, t, { rain, sparkles, marks });
    // desk items on your workstation
    G.s.deskItems.forEach((i, k) => { ctx.fillStyle = ["#c06a52", "#3b4a6b", "#2f8f80", "#e8e4da", "#d99a2b", "#6b3f8a"][i]; ctx.fillRect((14 * T + 2 + k * 4 - cam.x) * S, (14 * T + 9 - cam.y) * S, 3 * S, 3 * S); });
    const ents = [...npcs.map(n => ({ e: n, look: n })), ...emps.map(m => ({ e: m, look: m.look, emp: 1 })), ...(walker ? [{ e: walker, look: walker.look, emp: 1 }] : []), { e: P, look: G.s.look, me: 1 }].sort((a, b) => a.e.y - b.e.y);
    for (const { e, look, me, emp } of ents) {
      const sx = Math.round((e.x - 7 - cam.x) * S), sy = Math.round((e.y - 17 - cam.y) * S);
      ctx.fillStyle = "rgba(30,20,10,.28)"; ctx.fillRect(sx + 3 * S, sy + 17 * S, 9 * S, 2 * S);
      const bob = e.frame === 0 && ((t * 0.9 + (e.x + e.y) * 0.013) % 2) > 1.55 ? 1 : 0;
      const blink = ((t + (e.x * 0.37 + e.y * 0.11) % 5) % 4.3) < 0.13;
      ctx.drawImage(sprite(look, e.dir, e.frame, blink), sx, sy + bob, 14 * S, 19 * S);
      if (!me) { const fs = S >= 3 ? 15 : 13; ctx.font = `700 ${fs}px "Atkinson Hyperlegible", "Segoe UI", sans-serif`; ctx.textAlign = "center"; ctx.fillStyle = emp ? "rgba(28,52,62,.9)" : "rgba(28,18,12,.9)"; const tw = ctx.measureText(e.n).width + 12; ctx.fillRect(sx + 7 * S - tw / 2, sy - fs - 8, tw, fs + 6); ctx.fillStyle = "#fff8e6"; ctx.fillText(e.n, sx + 7 * S, sy - 6); }
    }
    drawRain(ctx, cam, S, cv.width, cv.height, t, rain);
    const m = G.s.min, k = m < 990 ? (G.s.today.weather !== "clear" ? .15 : 0) : Math.min(1, (m - 990) / 120);
    drawNight(ctx, cam, S, cv.width, cv.height, k);
    if (target) {
      let bx, by; if (target.npc) { bx = target.npc.x; by = target.npc.y - 30; } else if (target.emp) { bx = target.emp.x; by = target.emp.y - 30; } else if (target.door || target.open || target.stk !== undefined) { bx = target.tx * T + 8; by = target.ty * T - 4; } else { const o = target.obj; bx = (o.x + o.w / 2) * T; by = o.y * T - 6; }
      const px = (bx - cam.x) * S, py = (by - cam.y) * S + Math.sin(t * 5) * 3;
      ctx.fillStyle = "#fff4dc"; ctx.fillRect(px - 11, py - 22, 22, 20); ctx.fillStyle = "#2a1d18"; ctx.font = `700 15px "Pixelify Sans", "Trebuchet MS", sans-serif`; ctx.textAlign = "center"; ctx.fillText("E", px, py - 7);
      const lab = target.npc ? "Talk to " + target.npc.n : target.emp ? "Talk to " + target.emp.n + " (#" + target.emp.tk.id + ")" : target.stk !== undefined ? "Pick up something shiny" : target.open ? target.lab : target.door ? target.door.n + " (locked)" : ({ workstation: "Use workstation", coffee: "Make coffee", car: "Drive home", training: "Use training station", skillboard: "Skill tree", shelf: "Read knowledge base", board: "Ticket board", couch: "Rest", printer: "Print a test page" }[target.obj.i] || "Look");
      $("#prompt").textContent = "E · " + lab; $("#prompt").hidden = false;
    } else $("#prompt").hidden = true;
    if (Math.floor(t * 2) !== Math.floor((t - dt) * 2)) hud();
  }
  requestAnimationFrame(frame);
}

initDesktop();
title();
requestAnimationFrame(frame);
window.__pp = { labOpen, goThrough, findTarget, roomAt, genReal, requiredDone, objectives, meter, walker: () => walker, marks: () => emps.filter(e => ["reported", "working"].includes(ticketPhase(e.tk))).map(e => e.n), G, P, npcs: () => npcs, emps: () => emps, talk, interact, openPC, endDay, tickMinute, talkEmployee, choose, advDlg, dlg: () => dlg };
