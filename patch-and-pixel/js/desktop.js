// PATCH & PIXEL — simulated technician desktop: window manager, start menu, taskbar and the tool apps.
// Every app reads from and writes to the simulated machine state of the ticket you are connected to.
import { bump, G, SC, esc, fmtTime, STATUS, workable, tag, act, contact, markResolved, sendReply, escalate, useHint, closeTicket, evidenceReport, spawnTicket, logT, save, hooks, rank, addXP, level, directory, findUser, groupMembers, ticketForUser, GROUPS } from "./state.js";
import { ROOTS, KB, KB_CATS, GLOSSARY, SCENARIOS, REPLIES, SOC_LOCK, SERVER_LOCK, CAREERS } from "./data.js";
import { socRender, socAction } from "./soc.js";
import { siemRender, siemAction, siemInput, siemSubmit, siemLive } from "./siem.js";
import { srvRender, srvAction } from "./servers.js";
import { run, complete, makeEnv, netState, effIP, effDNS, eventRows, SVC_NAMES, dnsActId, TEAMS_PATH } from "./sim.js";

const $ = (s, r = document) => r.querySelector(s);
let root, desk, z = 20, target = null, sel = null;
const UI = { kbCat: "", tab: "new", hint: {}, glos: null, term: { cmd: {}, ps: {} }, hist: { cmd: [], ps: [] }, hi: -1, kbq: "", kb: null, set: "net", cm: "events", evLog: "System", evSel: 0, adq: "", adSel: null, adTab: "general", exp: ["C:"], ctl: "mail", chat: null, status: {}, br: "kb" };
const wins = [];

const APPS = {
  helpline: { n: "Helpline", ic: "HL", c: "#2f8f80", w: 980, h: 620 },
  kb: { n: "Knowledge Base", ic: "KB", c: "#c0563b", w: 920, h: 600 },
  cmd: { n: "Command Prompt", ic: ">_", c: "#1d2228", w: 760, h: 460, t: 1, keep: 1 },
  ps: { n: "PowerShell", ic: "PS", c: "#24477a", w: 780, h: 480, t: 1, keep: 1 },
  settings: { n: "Settings", ic: "⚙", c: "#5d6670", w: 760, h: 540, t: 1 },
  taskmgr: { n: "Task Manager", ic: "TM", c: "#3d8a52", w: 620, h: 460, t: 1 },
  compmgmt: { n: "Computer Management", ic: "CM", c: "#7a5a3a", w: 880, h: 560, t: 1 },
  control: { n: "Control Panel", ic: "CP", c: "#6b5a9a", w: 700, h: 480, t: 1 },
  explorer: { n: "File Explorer", ic: "FE", c: "#d9a227", w: 760, h: 480, t: 1 },
  security: { n: "Windows Security", ic: "WS", c: "#2f6b7a", w: 700, h: 500, t: 1 },
  swcenter: { n: "Software Center", ic: "SC", c: "#3b4a6b", w: 640, h: 460, t: 1 },
  certs: { n: "Certificates", ic: "CE", c: "#8a6a3b", w: 700, h: 400, t: 1 },
  aduc: { n: "AD Users & Computers", ic: "AD", c: "#b5523b", w: 900, h: 580 },
  chat: { n: "Chat", ic: "CH", c: "#6b3f8a", w: 640, h: 500 },
  mailsec: { n: "Mail Security", ic: "MS", c: "#d1452f", w: 760, h: 480 },
  browser: { n: "Intranet", ic: "IN", c: "#2f6b9a", w: 760, h: 480 },
  srvmgr: { n: "Server Manager", ic: "SM", c: "#4a5a6a", w: 940, h: 600 },
  soctrain: { n: "SOC Triage Training", ic: "SO", c: "#4a2f6b", w: 1000, h: 640 },
  siem: { n: "Lighthouse SIEM", ic: "LH", c: "#1d3b5a", w: 1280, h: 800 },
};
export const socTrainOpen = () => level() >= 4 || level() >= SOC_LOCK;
const DESK_ICONS = ["helpline", "kb", "cmd", "ps", "aduc", "settings", "compmgmt", "taskmgr", "control", "explorer", "security", "swcenter", "certs", "chat", "mailsec", "browser"];

// ---------- helpers ----------
const tk = () => G.s.tickets.find(t => t.id === target && t.st !== "closed") || null;
let LOCAL;
const localEnv = () => LOCAL ||= makeEnv({ host: "HD-WS-07", user: { name: "Tech", sam: "tech", dept: "IT", title: "IT Support", emp: "E90001" }, env: {} });
const tenv = () => tk()?.env || localEnv();
const hostLbl = () => tk() ? `${tenv().host} · ${SC[tk().sid].user.name}` : "HD-WS-07 (your PC)";
const say = (w, t, k = "") => { UI.status[w] = { t, k }; };
function doAct(w, a, label) {
  const t = tk();
  if (!t) { say(w, "This is your own workstation. Pick a ticket's PC in the Remote selector on the taskbar first.", "bad"); refresh(); return; }
  const r = act(t, a, label); say(w, r.msg, r.bad ? "bad" : r.ok ? "good" : ""); refresh();
}
function doUserAct(w, sam, a, label) {
  const t = ticketForUser(sam);
  if (!t || !workable(t)) { const e = findUser(sam); a.fn(e); say(w, "Done, but there's no ticket of yours for this user. Always work from a ticket so changes are recorded.", "bad"); refresh(); return; }
  const r = act(t, a, label); say(w, r.msg + (t !== tk() ? ` (logged on #${t.id})` : ""), r.bad ? "bad" : r.ok ? "good" : ""); refresh();
}
const tg = (tags) => tag(tk(), tags);
const status = (w) => UI.status[w] ? `<div class="wstat ${UI.status[w].k}">${esc(UI.status[w].t)}</div>` : "";

// ---------- shell ----------
export function initDesktop() {
  root = $("#pc");
  root.addEventListener("click", onClick);
  root.addEventListener("dblclick", (e) => { const i = e.target.closest("[data-open]"); if (i) openApp(i.dataset.open); });
  root.addEventListener("keydown", onKey);
  root.addEventListener("input", onInput);
  root.addEventListener("change", onChange);
  root.addEventListener("submit", (e) => { if (siemSubmit(e.target)) { e.preventDefault(); renderWin(wins.find(x => x.id === "siem")); } });
  root.addEventListener("pointerdown", onDown);
}
export function openPC(app) {
  G.inPC = true; root.hidden = false;
  if (!desk) buildShell();
  $("#dIcons").innerHTML = DESK_ICONS.map(id => icon(id)).join("") + (level() >= SERVER_LOCK ? icon("srvmgr") : lockedIcon("SM", "Server Manager", SERVER_LOCK)) + (socTrainOpen() ? icon("siem") : lockedIcon("LH", "SOC Training", 4)) + `<div class="dicon lk" title="The live SIEM console is planned for a later update"><i style="background:#3a2a4a">SI</i><span>SIEM (planned)</span></div>`;
  const mine = G.s.tickets.filter(t => workable(t) || t.st === "resolved" || t.st === "escalated");
  if (!tk() && mine[0]) target = mine[0].id;
  if (G.s.story === 2) { G.s.story = 3; const t = spawnTicket("pw-expired"); sel = t.id; UI.tab = "new"; hooks.toast("Your first ticket just arrived in Helpline. Assign it to yourself.", "ach"); }
  hooks.sfx("startup");
  openApp(app || "helpline");
  refresh();
}
export function closePC() { G.inPC = false; root.hidden = true; $("#startm")?.setAttribute("hidden", ""); save(); hooks.refresh(); }
export function pcTick() { if (!G.inPC) return; const c = $("#tbClock"); if (c) c.textContent = fmtTime(G.s.min); refresh(true); }

function buildShell() {
  root.innerHTML = `<div class="dsk" id="dsk"><div class="wall"><span>northstar</span></div>
    <div class="icons" id="dIcons"></div>
    <div id="wins"></div>
    <div class="startm" id="startm" hidden><b>${esc(G.s.name)}</b><div class="sgrid">${DESK_ICONS.map(id => `<button data-a="start" data-v="${id}"><i style="background:${APPS[id].c}">${APPS[id].ic}</i>${APPS[id].n}</button>`).join("")}</div><button class="btn" data-a="logoff">Log off and go back to the office</button></div>
    <nav class="tbar"><button class="sbtn" data-a="startbtn" aria-label="Start">✦</button><div id="tbWins" class="tbw"></div><label class="tsel">Remote:<select id="tgtSel"></select></label><span id="tbClock">${fmtTime(G.s.min)}</span><button class="pcx" data-a="logoff">Log off (Esc)</button></nav></div>`;
  desk = $("#wins");
}
const lockedIcon = (ic, n, lv) => `<div class="dicon lk" title="Unlocks at ${CAREERS[lv - 1].t}"><i style="background:#3a3d44">${ic}</i><span>${n} (locked)</span></div>`;
const icon = (id) => `<button class="dicon" data-open="${id}" data-a="open" data-v="${id}"><i style="background:${APPS[id].c}">${APPS[id].ic}</i><span>${APPS[id].n}</span></button>`;

export function openApp(id, focusOnly) {
  let w = wins.find(x => x.id === id);
  if (!w) {
    const a = APPS[id], n = wins.length, zf = uiZoom(), r0 = desk.getBoundingClientRect(), area = { width: r0.width / zf, height: r0.height / zf };
    const W = Math.min(a.w, area.width - 20), H = Math.min(a.h, area.height - 20);
    w = { id, x: Math.max(10, Math.min(area.width - W - 10, 200 + n * 28)), y: Math.max(8, Math.min(area.height - H - 8, 10 + n * 24)), w: W, h: H, min: false };
    if (id === "siem") w.maxed = true;
    wins.push(w);
    const el = document.createElement("section"); el.className = "win"; el.dataset.w = id;
    el.innerHTML = `<header class="wt" data-drag="${id}"><i style="background:${a.c}">${a.ic}</i><b>${a.n}</b><span class="wh"></span><button data-a="min" data-v="${id}" aria-label="Minimize">–</button><button data-a="max" data-v="${id}" aria-label="Maximize">□</button><button data-a="x" data-v="${id}" aria-label="Close" class="wx">×</button></header><div class="wb"></div>`;
    desk.appendChild(el); w.el = el;
    if (a.keep) termInit(id, el.querySelector(".wb"));
    hooks.sfx("open");
  }
  w.min = false; focus(w); place(w); renderWin(w);
  if (id === "cmd" || id === "ps") setTimeout(() => w.el.querySelector("input")?.focus(), 30);
  taskbar();
}
function place(w) { Object.assign(w.el.style, w.maxed ? { left: "0", top: "0", width: "100%", height: "100%" } : { left: w.x + "px", top: w.y + "px", width: w.w + "px", height: w.h + "px" }); w.el.hidden = w.min; }
function focus(w) { w.el.style.zIndex = ++z; wins.forEach(x => x.el.classList.toggle("on", x === w)); }
function taskbar() {
  $("#tbWins").innerHTML = wins.map(w => `<button data-a="tb" data-v="${w.id}" class="${w.min ? "" : "on"}"><i style="background:${APPS[w.id].c}">${APPS[w.id].ic}</i>${APPS[w.id].n}</button>`).join("");
  const mine = G.s.tickets.filter(t => t.st !== "closed" && t.st !== "new");
  $("#tgtSel").innerHTML = `<option value="">HD-WS-07 (your PC)</option>` + mine.map(t => `<option value="${t.id}" ${t.id === target ? "selected" : ""}>#${t.id} ${esc(SC[t.sid].host)} · ${esc(SC[t.sid].user.name)}</option>`).join("");
}
export function refresh(soft) {
  if (!G.inPC || !desk) return;
  for (const w of wins) if (!w.min) renderWin(w, soft);
  taskbar();
}
function renderWin(w, soft) {
  const a = APPS[w.id], b = w.el.querySelector(".wb");
  w.el.querySelector(".wh").textContent = a.t ? " — " + hostLbl() : "";
  if (a.keep) { termHeader(w.id, b); return; }
  if (soft && w.id !== "helpline" && w.id !== "chat" && !(w.id === "siem" && siemLive())) return;
  if (soft && b.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  const sc = [...b.querySelectorAll("[data-keep-scroll]")].map(x => x.scrollTop), top = b.scrollTop;
  b.innerHTML = R[w.id]() + status(w.id);
  b.scrollTop = top; [...b.querySelectorAll("[data-keep-scroll]")].forEach((x, i) => x.scrollTop = sc[i] || 0);
}

// ---------- drag ----------
const uiZoom = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--uis")) || 1;
let drag = null;
function onDown(e) {
  const h = e.target.closest("[data-drag]"); const wEl = e.target.closest(".win");
  if (wEl) focus(wins.find(x => x.el === wEl));
  if (!h || e.target.closest("button")) return;
  const w = wins.find(x => x.id === h.dataset.drag); if (w.maxed) return;
  const zf = uiZoom();
  drag = { w, dx: e.clientX / zf - w.x, dy: e.clientY / zf - w.y }; h.setPointerCapture(e.pointerId);
  h.onpointermove = (ev) => { const r = desk.getBoundingClientRect(), aw = r.width / zf, ah = r.height / zf; w.x = Math.max(-w.w + 80, Math.min(aw - 80, ev.clientX / zf - drag.dx)); w.y = Math.max(0, Math.min(ah - 30, ev.clientY / zf - drag.dy)); place(w); };
  h.onpointerup = () => { h.onpointermove = null; drag = null; };
}

// ---------- terminals ----------
function termInit(id, b) {
  b.innerHTML = `<div class="term ${id}"><div class="thead"></div><pre class="tout" tabindex="0"></pre><div class="tin"><span class="pr"></span><input autocomplete="off" spellcheck="false" aria-label="Command line"></div></div>`;
  termHeader(id, b);
}
function termKey() { return tk()?.id || "local"; }
function termHeader(id, b) {
  const k = termKey(), ps = id === "ps", lines = UI.term[id][k] ||= [{ o: ps ? `Windows PowerShell (simulated)\n${tk() ? "Remote session: " + tenv().host + "  (Enter-PSSession)" : "Local session on HD-WS-07. Pick a ticket's PC in the Remote selector."}\nType Get-Help for cmdlets.\n` : `Northstar Command Prompt (simulated)\n${tk() ? "Connected to " + tenv().host + " via remote shell." : "Local session on HD-WS-07. Pick a ticket's PC in the Remote selector."}\nType help for commands.\n` }];
  const prompt = ps ? `PS C:\\Users\\${tk() ? tenv().user : "tech"}> ` : `C:\\Users\\${tk() ? tenv().user : "tech"}>`;
  b.querySelector(".thead").textContent = tk() ? "Target: " + hostLbl() : "Target: your own PC";
  b.querySelector(".pr").textContent = prompt;
  const out = b.querySelector(".tout");
  out.textContent = lines.map(l => (l.c !== undefined ? prompt + l.c + "\n" : "") + (l.o || "")).join("\n");
  out.scrollTop = out.scrollHeight;
}
function termRun(id, input) {
  const line = input.value; input.value = "";
  const ps = id === "ps", k = termKey(), lines = UI.term[id][k];
  UI.hist[id].unshift(line); UI.hi = -1;
  const t = tk(), e = tenv();
  const r = run(e, line, { ps, remote: !!t, me: G.s.name.toLowerCase().replace(/\W/g, "") || "tech", level: level(), findUser: (x) => findUser(x, t), groupMembers, groups: GROUPS });
  if (r.cls) { UI.term[id][k] = []; termHeader(id, input.closest(".wb")); return; }
  let out = r.out ?? "";
  if (t) tg(r.tags);
  if (r.act) {
    if (r.act.user) { const ut = ticketForUser(r.act.user); if (ut && workable(ut)) { const res = act(ut, r.act, "PS> " + line); if (res.bad) out += (out ? "\n" : "") + "[!] " + res.msg; } else { r.act.fn(); out += (out ? "\n" : "") + "[Done, but no ticket of yours covers this user. Work from a ticket.]"; } }
    else if (t && workable(t)) { const res = act(t, r.act, (ps ? "PS> " : "> ") + line); if (res.bad) out += (out ? "\n" : "") + "[!] " + res.msg; }
    else if (t) out += "\n[This ticket is " + STATUS[t.st].toLowerCase() + ". No changes made.]";
    else out += (out ? "\n" : "") + "[Your own PC is healthy; nothing to change. Connect to a ticket's PC first.]";
    if (r.after) out = r.after(tenv());
  }
  lines.push({ c: line, o: out });
  termHeader(id, input.closest(".wb")); refresh();
}

// ---------- apps ----------
const R = {};
const left = (t) => t.due - G.s.min;
const slaPill = (t) => (t.practice || G.s.mode === "learning") ? `<span class="pill soft">Relaxed SLA</span>` : ["closed", "resolved", "escalated"].includes(t.st) ? "" : t.breached ? `<span class="pill red">SLA breached</span>` : `<span class="pill ${left(t) < 30 ? "red" : left(t) < 60 ? "amber" : "soft"}">${Math.floor(left(t) / 60)}h ${left(t) % 60}m left</span>`;
const stPill = (t) => `<span class="pill st-${t.st}">${STATUS[t.st]}</span>`;

R.helpline = () => {
  const T = G.s.tickets, L = { new: T.filter(x => x.st === "new"), mine: T.filter(x => !["new", "closed"].includes(x.st)), closed: T.filter(x => x.st === "closed").slice(-15).reverse() };
  const tabs = [["new", "Queue"], ["mine", "My tickets"], ["closed", "Closed"], ["practice", "Practice"]];
  let list;
  if (UI.tab === "practice") list = `<p class="muted small">Replay any scenario to practise: no SLA, half XP.</p>` + SCENARIOS.map(s => `<button class="trow" data-a="practice" data-v="${s.id}"><span class="pill p${s.prio}">P${s.prio}</span><b>${esc(s.title)}</b><small>${s.cat}${G.s.done[s.id] ? " · done ×" + G.s.done[s.id] : ""}</small></button>`).join("");
  else list = L[UI.tab].map(x => { const s = SC[x.sid]; return `<button class="trow ${x.id === sel ? "on" : ""}" data-a="sel" data-v="${x.id}"><span class="pill p${s.prio}">P${s.prio}</span><span class="mono">#${x.id}</span>${stPill(x)}<b>${x.parent ? "↻ " : ""}${esc(s.title)}</b><small>${esc(s.user.name)} · ${x.st === "closed" ? "★".repeat(x.result.stars) : x.wait ? "waiting for reply…" : slaPill(x)}</small></button>`; }).join("") || `<p class="muted pad">${UI.tab === "new" ? "No unassigned tickets. Nice." : UI.tab === "mine" ? "Nothing assigned to you yet." : "No closed tickets yet."}</p>`;
  const t = G.s.tickets.find(x => x.id === sel);
  return `<div class="hl2"><aside><div class="tabs">${tabs.map(([k, n]) => `<button data-a="tab" data-v="${k}" class="${UI.tab === k ? "on" : ""}">${n}${L[k] ? " " + L[k].length : ""}</button>`).join("")}</div><div class="tlist" data-keep-scroll>${list}</div></aside><section class="tdet" data-keep-scroll>${t ? ticketHTML(t) : `<div class="muted pad"><h3>Helpline</h3><p>Select a ticket. New tickets arrive through the day, and you'll hear a chime.</p></div>`}</section></div>`;
};
function ticketHTML(t) {
  const s = SC[t.sid], open = workable(t);
  let h = `<header><div class="row0"><span class="pill p${s.prio}">P${s.prio}</span><span class="mono">#${t.id}</span>${stPill(t)}${slaPill(t)}</div><h2>${t.parent ? "Follow-up: " : ""}${esc(s.title)}</h2>${t.parent ? `<p class="muted">Linked to closed ticket #${t.parent}. The original fix didn't address the cause.</p>` : ""}${t.via === "person" ? `<p class="muted">Reported in person.</p>` : ""}</header>
  <dl class="fields">${[["Employee", s.user.name], ["Department", s.user.dept], ["Category", s.cat], ["Created", fmtTime(t.created) + (t.day !== G.s.day ? " (day " + t.day + ")" : "")], ["SLA deadline", (t.practice || G.s.mode === "learning") ? "Relaxed" : fmtTime(t.due)], ["Assigned to", t.tech || "—"], ["Device", s.host], ["Location", "Open office, desk " + (s.desk + 1)]].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
  <div class="msg">${esc(t.body || s.body).replace(/\n/g, "<br>")}</div>`;
  if (s.email) h += `<button class="lnk" data-a="open" data-v="mailsec">📎 suspicious-email.eml (open in Mail Security)</button>`;
  if (t.st === "closed") return h + resultHTML(t) + histHTML(t);
  if (t.st === "new") return h + `<div class="row"><button class="btn primary" data-a="assign">Assign to me</button><span class="muted">Own the ticket before you touch anything.</span></div>` + histHTML(t);
  h += `<div class="row"><button class="btn primary" data-a="connect">Connect to ${esc(s.host)}</button><button class="btn" data-a="chatwith">Chat with ${esc(s.user.name.split(" ")[0])}</button>${t.wait ? `<span class="pill soft">Waiting for reply…</span>` : ""}</div>`;
  const rec = (s.kb || []).map(id => KB.find(a => a.id === id)).filter(Boolean);
  h += `<div class="panel kbrec"><h4>Knowledge Base <small class="muted">Suggested for this ticket</small></h4><div class="row">${rec.map(a => `<button class="btn" data-a="kbopen" data-v="${a.id}">📘 ${esc(a.t)}</button>`).join("")}<button class="btn" data-a="open" data-v="kb">Browse all articles</button></div></div>`;
  h += hintHTML(t);
  if (open) h += `<div class="panel"><h4>Communicate and decide</h4><div class="row"><select id="rep">${Object.entries(REPLIES).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select><button class="btn" data-a="reply">Send reply</button></div>
    <div class="row"><select id="escT"><option>Tier 2</option><option>Network team</option><option>SOC</option></select><input id="escN" placeholder="Escalation note: what you checked and found" style="flex:1;min-width:200px"><button class="btn" data-a="esc">Escalate</button></div>
    <div class="row"><button class="btn" data-a="resolve">Mark resolved</button><span class="muted small">Only when you've fixed and verified it. The user can reopen.</span></div></div>`;
  if (t.st === "resolved" || t.st === "escalated") {
    h += `<div class="panel good"><h4>Document and close</h4><label>Root cause<select id="rootSel"><option value="">Choose…</option>${Object.entries(ROOTS).sort((a, b) => a[1].localeCompare(b[1])).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
    <label>Troubleshooting steps <small class="muted">What you checked, with which tool, and what it showed.</small><textarea id="steps" rows="3" placeholder="e.g. ipconfig /all showed DNS 192.168.1.1; nslookup intranet timed out; ping 10.20.0.20 worked."></textarea></label>
    <label>Resolution <small class="muted">What fixed it and what the user should do next.</small><textarea id="resol" rows="2" placeholder="e.g. Reset DNS to automatic; nslookup now resolves; user confirmed."></textarea></label>
    <button class="btn primary" data-a="closeT">Close ticket</button></div>`;
  }
  return h + histHTML(t);
}
function hintHTML(t) {
  const s = SC[t.sid], lv = Math.max(UI.hint[t.id] || 0, t.hints, t.mentor || 0);
  const terms = Object.keys(GLOSSARY).filter(k => (s.hints.join(" ") + s.body + s.explain).toLowerCase().includes(k.toLowerCase())).slice(0, 8);
  let h = `<div class="panel hint"><h4>Need a hand? <small class="muted">${G.s.mode === "learning" ? "Learning mode: hints are free." : "Asking is part of the job. Each hint trims ticket XP by 5% (max 20%). Coworkers can help for free."}</small></h4><div class="row">`;
  ["Concept", "Next step", "Walkthrough"].forEach((n, i) => { h += `<button class="btn ${lv > i ? "on" : ""}" data-a="hint" data-v="${i + 1}" ${i > lv ? "disabled" : ""}>Hint ${i + 1} · ${n}</button>`; });
  h += `<button class="btn" data-a="explain">${UI.hint[t.id + "x"] ? "Hide explanation" : "Why does this happen?"}</button></div>`;
  for (let i = 0; i < lv; i++) h += `<p class="hl"><b>Hint ${i + 1}.</b> ${esc(s.hints[i])}</p>`;
  if (UI.hint[t.id + "x"]) h += `<p class="hl"><b>Why.</b> ${esc(s.explain)}</p>`;
  if (rank("esc") && s.escalate) h += `<p class="hl"><b>Escalation skill:</b> this belongs with the ${s.escalate}.</p>`;
  if (terms.length) h += `<div class="terms"><span class="muted">Terms:</span>${terms.map(x => `<button class="chip ${UI.glos === x ? "on" : ""}" data-a="term" data-v="${esc(x)}">${esc(x)}</button>`).join("")}</div>${UI.glos ? `<p class="hl"><b>${esc(UI.glos)}:</b> ${esc(GLOSSARY[UI.glos])}</p>` : ""}`;
  return h + `</div>`;
}
function resultHTML(t) {
  const r = t.result; if (!r) return "";
  return `<div class="panel good"><h4>Closed · ${"★".repeat(r.stars)}${"☆".repeat(5 - r.stars)} · +${r.xp} XP</h4><table class="res">${r.parts.map(([n, v]) => `<tr><td>${esc(n)}</td><td class="num">${v > 0 ? "+" : ""}${v}</td></tr>`).join("")}<tr><td>Multipliers (skills, hints, mode)</td><td class="num">×${r.mult.toFixed(2)}</td></tr></table>
  <p class="hl"><b>Lesson.</b> ${esc(SC[t.sid].explain)}</p><p class="hl"><b>Model answer.</b> ${esc(SC[t.sid].hints[2])}</p></div>`;
}
const histHTML = (t) => `<details class="hist" open><summary>Troubleshooting history</summary><ol>${t.log.slice().reverse().map(([m, x]) => `<li><span class="mono">${fmtTime(m)}</span> ${esc(x)}</li>`).join("")}</ol></details>`;

R.settings = () => {
  const e = tenv(), nav = [["net", "Network & internet"], ["prn", "Printers"], ["sto", "Storage"], ["time", "Time & language"], ["apps", "Apps"], ["wu", "Windows Update"]];
  let b = "";
  if (UI.set === "net") {
    tg("netcfg"); const s = netState(e), ip = effIP(e);
    const st = { ok: ["Connected", "good"], down: ["Network cable unplugged", "bad"], apipa: ["Unidentified network · No internet", "bad"], gwdown: ["Connected · No internet", "bad"], isolated: ["Blocked by device isolation", "bad"] }[s];
    b = `<h3>Ethernet</h3><p class="stl ${st[1]}">● ${st[0]}</p><dl class="fields"><div><dt>IPv4 address</dt><dd class="mono">${ip.ip || "—"}</dd></div><div><dt>Subnet mask</dt><dd class="mono">${ip.mask || "—"}</dd></div><div><dt>Gateway</dt><dd class="mono">${ip.gw || "—"}</dd></div><div><dt>DNS servers</dt><dd class="mono">${effDNS(e).join(", ") || "—"}</dd></div></dl>
    <fieldset><legend>IP assignment</legend><label class="rad"><input type="radio" name="ipm" value="dhcp" ${e.nic.dhcp ? "checked" : ""}> Automatic (DHCP)</label><label class="rad"><input type="radio" name="ipm" value="man" ${e.nic.dhcp ? "" : "checked"}> Manual</label>
    <div class="row"><input id="sIp" value="${e.nic.ip}" aria-label="IP"><input id="sMask" value="${e.nic.mask}" aria-label="Mask"><input id="sGw" value="${e.nic.gw}" aria-label="Gateway"></div></fieldset>
    <fieldset><legend>DNS server assignment</legend><label class="rad"><input type="radio" name="dnsm" value="auto" ${e.nic.dnsAuto ? "checked" : ""}> Automatic (DHCP)</label><label class="rad"><input type="radio" name="dnsm" value="man" ${e.nic.dnsAuto ? "" : "checked"}> Manual</label>
    <div class="row"><input id="sD1" value="${esc(e.nic.dnsManual[0] || "")}" placeholder="Preferred DNS"><input id="sD2" value="${esc(e.nic.dnsManual[1] || "")}" placeholder="Alternate DNS"></div></fieldset>
    <div class="row"><button class="btn primary" data-a="netsave">Save</button><button class="btn" data-a="nicbounce">Disable and re-enable adapter</button></div>`;
  }
  if (UI.set === "prn") { tg("printers"); b = `<h3>Printers & scanners</h3>${e.services.Spooler !== "Running" ? `<p class="stl bad">Can't show printers: the Print Spooler service isn't running.</p>` : `<ul class="lst">${e.printers.map(p => `<li class="mono">${esc(p)}</li>`).join("")}<li class="mono">Microsoft Print to PDF</li></ul>`}<div class="row"><input id="prnPath" placeholder="\\\\server\\printer" style="flex:1"><button class="btn" data-a="addprn">Add printer</button></div>`; }
  if (UI.set === "sto") { tg("storage"); const pct = Math.round(100 * (1 - e.disk.free / e.disk.total)); b = `<h3>Storage</h3><p>Local disk (C:) · ${e.disk.free} GB free of ${e.disk.total} GB</p><div class="bar"><i style="width:${pct}%;background:${pct > 95 ? "var(--red)" : "var(--teal)"}"></i></div><h4>Temporary files</h4><p>${e.disk.temp} GB · Windows Update cleanup, Downloads cache, temp files</p><button class="btn" data-a="cleanup">Clean up temporary files</button>`; }
  if (UI.set === "time") { tg("time"); b = `<h3>Date & time</h3><p class="${e.clock.skewDays ? "stl bad" : ""}">${e.clock.skewDays ? "2026-11-30 6:12 AM — " + e.clock.skewDays + " days behind the domain controller" : "Thursday, December 10, 2026 · in sync with dc01"}</p><p>Time zone: (UTC-04:00) Atlantic Time (Canada)</p><button class="btn" data-a="sync">Sync now</button>`; }
  if (UI.set === "apps") { tg("apps"); b = `<h3>Installed apps</h3><ul class="lst">${e.sw.map(x => `<li>${esc(x)}</li>`).join("")}</ul><p class="muted">Install new software through Software Center.</p>`; }
  if (UI.set === "wu") b = `<h3>Windows Update</h3><p class="stl good">● You're up to date</p><p>Last checked: today, 7:58 AM. 2026-12 Cumulative Update installed.</p>`;
  return `<div class="side"><nav>${nav.map(([k, n]) => `<button data-a="set" data-v="${k}" class="${UI.set === k ? "on" : ""}">${n}</button>`).join("")}</nav><div class="pad">${b}</div></div>`;
};

R.taskmgr = () => { const e = tenv(); tg("procs"); const cpu = e.procs.reduce((a, p) => a + p.cpu, 0); return `<div class="pad"><div class="row"><span class="pill soft">CPU ${Math.min(99, cpu)}%</span><span class="pill soft">Memory ${e.ram}</span><span class="pill ${e.disk.free < 5 ? "red" : "soft"}">Disk C: ${e.disk.free} GB free</span></div><table class="tbl"><thead><tr><th>Process</th><th class="num">CPU %</th><th class="num">Memory (MB)</th><th></th></tr></thead><tbody>${[...e.procs].sort((a, b) => b.cpu - a.cpu).map(p => `<tr><td class="mono">${esc(p.n)}.exe</td><td class="num">${p.cpu}</td><td class="num">${p.mem}</td><td><button class="btn sm" data-a="kill" data-v="${esc(p.n)}">End task</button></td></tr>`).join("")}</tbody></table></div>`; };

R.compmgmt = () => {
  const e = tenv(), nav = [["events", "Event Viewer"], ["svc", "Services"], ["dev", "Device Manager"], ["disk", "Disk Management"], ["users", "Local Users"]];
  let b = "";
  if (UI.cm === "events") { tg(["events", "events-" + UI.evLog.toLowerCase()]); const L = eventRows(e, UI.evLog), s = L[UI.evSel] || L[0]; b = `<div class="tabs">${["System", "Application", "Security"].map(l => `<button data-a="evlog" data-v="${l}" class="${UI.evLog === l ? "on" : ""}">${l}</button>`).join("")}</div><table class="tbl ev"><thead><tr><th>Level</th><th>Time</th><th>Source</th><th class="num">Event ID</th></tr></thead><tbody>${L.map((x, i) => `<tr data-a="evsel" data-v="${i}" class="${s === x ? "on" : ""}"><td class="${/Error|Warn|Failure/.test(x.lvl) ? "flagv" : ""}">${x.lvl}</td><td class="mono">${x.t}</td><td>${esc(x.src)}</td><td class="num mono">${x.id}</td></tr>`).join("")}</tbody></table>${s ? `<div class="evd"><b>Event ${s.id}, ${esc(s.src)}</b><p>${esc(s.msg)}</p></div>` : ""}`; }
  if (UI.cm === "svc") { tg("services"); b = `<table class="tbl"><thead><tr><th>Name</th><th>Status</th><th></th></tr></thead><tbody>${Object.entries(e.services).map(([k, v]) => `<tr><td>${SVC_NAMES[k]} <span class="muted mono">${k}</span></td><td class="${v !== "Running" ? "flagv" : ""}">${v}</td><td>${v === "Running" ? `<button class="btn sm" data-a="svc" data-v="restart:${k}">Restart</button> <button class="btn sm" data-a="svc" data-v="stop:${k}">Stop</button>` : `<button class="btn sm" data-a="svc" data-v="start:${k}">Start</button>`}</td></tr>`).join("")}</tbody></table>`; }
  if (UI.cm === "dev") { tg("devmgr"); const s = netState(e); b = `<ul class="tree"><li><b>${e.host}</b><ul><li>Network adapters<ul><li class="${s === "down" ? "flagv" : ""}">Intel(R) Ethernet Connection I219-LM — ${s === "down" ? (e.nic.enabled ? "Working, but the network cable is unplugged" : "Disabled") : s === "isolated" ? "Blocked by isolation" : "Working properly"}</li><li>Intel(R) Wi-Fi 6E AX211 — ${e.offsite ? "Connected" : "Not connected"}</li></ul></li><li>Disk drives<ul><li>NVMe PC SN740 ${e.disk.total} GB — Working properly</li></ul></li><li>Display adapters<ul><li>Intel(R) Iris(R) Xe Graphics — Working properly</li></ul></li><li>Print queues<ul><li>${e.services.Spooler === "Running" ? e.printers.length + " queue(s)" : "Unavailable (spooler stopped)"}</li></ul></li></ul></li></ul>`; }
  if (UI.cm === "disk") { tg("storage"); b = `<table class="tbl"><thead><tr><th>Volume</th><th>File system</th><th class="num">Capacity</th><th class="num">Free</th><th class="num">% free</th></tr></thead><tbody><tr><td>(C:) Windows</td><td>NTFS</td><td class="num">${e.disk.total} GB</td><td class="num">${e.disk.free} GB</td><td class="num ${e.disk.free < 5 ? "flagv" : ""}">${Math.round(100 * e.disk.free / e.disk.total)}%</td></tr><tr><td>Recovery</td><td>NTFS</td><td class="num">0.8 GB</td><td class="num">0.1 GB</td><td class="num">12%</td></tr></tbody></table>`; }
  if (UI.cm === "users") { tg("localuser"); b = `<table class="tbl"><thead><tr><th>Name</th><th>Enabled</th><th>Description</th></tr></thead><tbody><tr><td>Administrator</td><td>No</td><td>Built-in account</td></tr><tr><td>LAPS-Admin</td><td>Yes</td><td>Local admin, password managed by LAPS</td></tr><tr><td>Guest</td><td>No</td><td>Built-in account</td></tr></tbody></table><p class="muted">Domain accounts live in AD Users and Computers.</p>`; }
  return `<div class="side"><nav>${nav.map(([k, n]) => `<button data-a="cm" data-v="${k}" class="${UI.cm === k ? "on" : ""}">${n}</button>`).join("")}</nav><div class="pad">${b}</div></div>`;
};

R.control = () => {
  const e = tenv(); let b;
  if (UI.ctl === "mail") { tg("mailprof"); b = `<h3>Mail — Outlook profiles</h3><table class="tbl"><thead><tr><th>Profile</th><th>Data file (.ost)</th><th>Status</th><th></th></tr></thead><tbody>${e.outlook.profiles.map(p => `<tr><td>${esc(p.n)}${p.n === e.outlook.def ? " <span class='pill soft'>default</span>" : ""}</td><td class="mono ${p.bad ? "flagv" : ""}">${esc(p.ost)}</td><td>${p.bad ? "Can't sync" : "OK"}</td><td>${e.outlook.profiles.length > 1 ? `<button class="btn sm" data-a="profdel" data-v="${esc(p.n)}">Remove</button>` : ""}</td></tr>`).join("")}</tbody></table>
    <div class="row"><input id="profN" placeholder="New profile name" value="Outlook-New"><button class="btn" data-a="profadd">Add profile</button></div>
    <div class="row"><label>Always use this profile <select id="profDef">${e.outlook.profiles.map(p => `<option ${p.n === e.outlook.def ? "selected" : ""}>${esc(p.n)}</option>`).join("")}</select></label><button class="btn" data-a="profset">Apply</button></div>`; }
  else { tg("apps"); b = `<h3>Programs and Features</h3><ul class="lst">${e.sw.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`; }
  return `<div class="side"><nav><button data-a="ctl" data-v="mail" class="${UI.ctl === "mail" ? "on" : ""}">Mail (Microsoft Outlook)</button><button data-a="ctl" data-v="prog" class="${UI.ctl === "prog" ? "on" : ""}">Programs and Features</button></nav><div class="pad">${b}</div></div>`;
};

const FS = { "C:": ["Users", "Windows", "Program Files"], "C:/Users": ["<user>", "Public"], "C:/Users/<user>": ["Desktop", "Documents", "Downloads", "AppData"], "C:/Users/<user>/AppData": ["Local", "Roaming"], "C:/Users/<user>/AppData/Local": ["Microsoft", "Packages", "Temp"], "C:/Users/<user>/AppData/Local/Packages": ["MSTeams_8wekyb3d8bbwe", "Microsoft.WindowsStore_8wekyb3d8bbwe"], "C:/Users/<user>/AppData/Local/Packages/MSTeams_8wekyb3d8bbwe": ["LocalCache", "Settings"], "C:/Users/<user>/AppData/Local/Packages/MSTeams_8wekyb3d8bbwe/LocalCache": ["Microsoft"], "C:/Users/<user>/AppData/Local/Packages/MSTeams_8wekyb3d8bbwe/LocalCache/Microsoft": ["MSTeams"] };
R.explorer = () => {
  const e = tenv(), path = UI.exp.join("/"), pretty = path.replace("<user>", e.user).replace(/\//g, "\\"), teams = path.endsWith("/MSTeams");
  if (teams) tg("files-teams");
  const kids = teams ? e.teams.cacheFiles : (FS[path] || ["(empty)"]);
  return `<div class="pad"><div class="row crumbs"><button class="btn sm" data-a="up" ${UI.exp.length < 2 ? "disabled" : ""}>↑ Up</button><span class="mono">${esc(pretty)}</span></div>
  <ul class="files">${kids.map(k => `<li>${teams ? "📁 " + esc(k) : FS[path] ? `<button class="lnk" data-a="cd" data-v="${esc(k)}">📁 ${esc(k.replace("<user>", e.user))}</button>` : esc(k)}</li>`).join("") || "<li class='muted'>This folder is empty.</li>"}</ul>
  ${teams && e.teams.cacheFiles.length ? `<button class="btn" data-a="delcache">Select all and delete</button>` : ""}<p class="muted small">Teams cache path: ${esc(TEAMS_PATH)}</p></div>`;
};

R.security = () => { const e = tenv(); tg("security"); return `<div class="pad"><h3>Virus & threat protection</h3><p>Last full scan: ${e.defender.lastFull}</p><div class="row"><button class="btn" data-a="scan" data-v="quick">Quick scan</button><button class="btn" data-a="scan" data-v="full">Full scan</button></div>
  <h4>Protection history</h4>${e.defender.history.length ? `<table class="tbl"><thead><tr><th>Time</th><th>Threat</th><th>File</th><th>Action</th></tr></thead><tbody>${e.defender.history.map(h => `<tr><td class="mono">${h.t}</td><td class="flagv">${esc(h.name)}</td><td class="mono">${esc(h.path)}</td><td>${h.action} · Succeeded</td></tr>`).join("")}</tbody></table>` : "<p class='muted'>No current threats.</p>"}
  <h4>Device isolation (Defender for Endpoint)</h4><p class="muted">Cuts the device off the network except for the security console. Use only for active compromise.</p><div class="row">${e.isolated ? `<button class="btn" data-a="unisolate">Release from isolation</button>` : `<button class="btn danger" data-a="isolate">Isolate device</button>`}</div></div>`; };

const CATALOG = ["Notepad++", "7-Zip", "Zoom Workplace", "Slack", "Mozilla Firefox"];
R.swcenter = () => { const e = tenv(); tg("swcenter"); return `<div class="pad"><h3>Approved applications</h3><table class="tbl"><tbody>${CATALOG.map(a => `<tr><td>${a}</td><td>${e.sw.includes(a) ? "<span class='pill green'>Installed</span>" : `<button class="btn sm" data-a="install" data-v="${a}">Install</button>`}</td></tr>`).join("")}<tr><td>Cisco Secure Client (VPN)</td><td><button class="btn sm" data-a="reinstallvpn">Reinstall</button></td></tr></tbody></table><p class="muted">Only approved software appears here. Anything else needs a Security review.</p></div>`; };

R.certs = () => { const e = tenv(); tg("certs"); return `<div class="pad"><h3>Certificates — Local Computer \\ Personal</h3><table class="tbl"><thead><tr><th>Issued to</th><th>Issued by</th><th>Expires</th><th>Purpose</th><th>Status</th></tr></thead><tbody><tr><td>${e.host}.northstar.local</td><td>Northstar-Issuing-CA</td><td class="mono">${e.vpn.cert}</td><td>Northstar VPN Device</td><td class="${e.vpn.expired ? "flagv" : ""}">${e.vpn.expired ? "Expired" : "Valid"}</td></tr><tr><td>${e.host}.northstar.local</td><td>Northstar-Issuing-CA</td><td class="mono">2027-06-14</td><td>Wi-Fi (802.1X)</td><td>Valid</td></tr></tbody></table><div class="row"><button class="btn" data-a="renewcert">Renew via Intune (SCEP)</button><span class="muted small">Works off-site. On the office network, <code>certutil -pulse</code> also triggers renewal.</span></div></div>`; };

R.aduc = () => {
  const all = directory(), q = UI.adq.toLowerCase(), list = all.filter(e => !q || e.ad.name.toLowerCase().includes(q) || e.ad.sam.includes(q)).slice(0, 30);
  const u = all.find(e => e.ad.sam === UI.adSel);
  let d = `<p class="muted pad">Search for a user and open their account.</p>`;
  if (u) {
    const a = u.ad, t = ticketForUser(a.sam); tag(t, UI.adTab === "signins" ? ["ad", "signins"] : UI.adTab === "groups" ? ["ad", "adgroup"] : ["ad"]);
    const tabs = [["general", "General"], ["account", "Account"], ["groups", "Member Of"], ["lic", "Licenses"], ["signins", "Sign-ins"]];
    let b = "";
    if (UI.adTab === "general") b = `<dl class="fields">${[["Name", a.name], ["Logon name", a.sam + "@northstar.com"], ["Title", a.title], ["Department", a.dept], ["Employee ID", a.emp], ["Office", "Halifax"]].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>${a.note ? `<p class="hl">${esc(a.note)}</p>` : ""}`;
    if (UI.adTab === "account") b = `<dl class="fields">${[["Account enabled", a.enabled ? "Yes" : "No"], ["Locked out", a.locked ? "Yes" : "No"], ["Password expired", a.pwdExpired ? "Yes" : "No"], ["Password last set", a.pwdLastSet], ["Bad logon count", a.badPwd], ["Last bad password", a.lastBad], ["Sessions", a.revoked ? "Revoked" : "Active"]].map(([k, v]) => `<div><dt>${k}</dt><dd class="${(v === "Yes" && k !== "Account enabled") || (k === "Bad logon count" && v > 0) ? "flagv" : ""}">${esc(v)}</dd></div>`).join("")}</dl>
      <div class="row"><button class="btn" data-a="unlock" ${a.locked ? "" : "disabled"}>Unlock account</button><button class="btn" data-a="revoke">Revoke sign-in sessions</button></div>
      <fieldset><legend>Reset password</legend><div class="row"><input id="npw" type="password" placeholder="New temporary password" autocomplete="new-password"><label class="rad"><input type="checkbox" id="mustc" checked> User must change at next logon</label><button class="btn" data-a="resetpw">Reset</button></div></fieldset>`;
    if (UI.adTab === "groups") b = `<table class="tbl"><tbody>${a.groups.map(g => `<tr><td>${esc(g)}</td><td>${g === "Domain Users" ? "" : `<button class="btn sm" data-a="grpdel" data-v="${esc(g)}">Remove</button>`}</td></tr>`).join("")}</tbody></table><div class="row"><select id="grpAdd">${GROUPS.filter(g => !a.groups.includes(g)).map(g => `<option>${g}</option>`).join("")}</select><button class="btn" data-a="grpadd">Add</button></div>`;
    if (UI.adTab === "lic") b = `<fieldset><legend>Microsoft 365 licenses</legend>${["M365 E3", "M365 F3"].map(l => `<label class="rad"><input type="checkbox" class="licc" value="${l}" ${a.licenses.includes(l) ? "checked" : ""}> ${l} ${l === "M365 E3" ? "(desktop Office apps)" : "(web and mobile only)"}</label>`).join("")}</fieldset><button class="btn" data-a="licset">Apply</button>`;
    if (UI.adTab === "signins") b = `<table class="tbl"><thead><tr><th>Time</th><th>IP</th><th>Location</th><th>Client</th><th>Result</th></tr></thead><tbody>${a.signins.map(s => `<tr><td class="mono">${s.t}</td><td class="mono">${esc(s.ip)}</td><td class="${/RO|Bucharest/.test(s.loc) ? "flagv" : ""}">${esc(s.loc)}</td><td>${esc(s.app)}</td><td class="${s.ok ? "" : "flagv"}">${s.ok ? "Success" : "Failure (bad password)"}</td></tr>`).join("")}</tbody></table>`;
    d = `<div class="pad"><h3>${esc(a.name)} <span class="muted mono">${esc(a.sam)}</span></h3><p class="muted small mono">CN=${esc(a.name)},OU=${esc(a.dept)},OU=Users,DC=northstar,DC=local${t ? " · ticket #" + t.id : ""}</p><div class="tabs">${tabs.map(([k, n]) => `<button data-a="adtab" data-v="${k}" class="${UI.adTab === k ? "on" : ""}">${n}</button>`).join("")}</div>${b}</div>`;
  }
  return `<div class="hl2"><aside><input id="adq" value="${esc(UI.adq)}" placeholder="Find users (name or logon)" aria-label="Search AD"><div class="tlist" data-keep-scroll>${list.map(e => `<button class="trow ${e.ad.sam === UI.adSel ? "on" : ""}" data-a="adsel" data-v="${e.ad.sam}"><b>${esc(e.ad.name)}</b><small>${esc(e.ad.title)} · ${esc(e.ad.dept)}${e.ad.locked ? " · locked" : ""}</small></button>`).join("")}</div></aside><section class="tdet">${d}</section></div>`;
};

R.chat = () => {
  const mine = G.s.tickets.filter(t => !["new", "closed"].includes(t.st));
  const t = mine.find(x => x.id === UI.chat) || mine[0];
  if (t) UI.chat = t.id;
  return `<div class="hl2"><aside><div class="tlist">${mine.map(x => `<button class="trow ${x === t ? "on" : ""}" data-a="chatsel" data-v="${x.id}"><b>${esc(SC[x.sid].user.name)}</b><small>#${x.id} · ${x.wait ? "typing…" : STATUS[x.st]}</small></button>`).join("") || "<p class='muted pad'>Assign a ticket to chat with its user.</p>"}</div></aside>
  <section class="chatw">${t ? `<div class="msgs" data-keep-scroll>${t.chat.map(m => `<div class="bub ${m.me ? "me" : ""}"><small>${m.me ? "You" : esc(SC[t.sid].user.name.split(" ")[0])} · ${fmtTime(m.m)}</small>${esc(m.t)}</div>`).join("") || "<p class='muted'>No messages yet.</p>"}${t.wait ? `<div class="bub"><small>${esc(SC[t.sid].user.name.split(" ")[0])}</small>typing…</div>` : ""}</div><div class="row pad"><button class="btn" data-a="ask" data-v="more" ${t.wait ? "disabled" : ""}>Ask for more detail</button><button class="btn" data-a="ask" data-v="test" ${t.wait ? "disabled" : ""}>Ask them to test now</button></div>` : ""}</section></div>`;
};

R.mailsec = () => {
  const mine = G.s.tickets.filter(t => SC[t.sid].email && t.st !== "new");
  if (!mine.length) return `<p class="pad muted">No reported messages on your tickets.</p>`;
  return `<div class="pad">${mine.map(t => { const m = SC[t.sid].email; if (t === tk() || mine.length === 1) tag(t, "email"); return `<div class="panel"><h4>#${t.id} · ${esc(m.subj)}</h4><pre class="hdr">From: ${esc(m.from)}\nReply-To: ${esc(m.reply)}\nTo: ${esc(SC[t.sid].user.sam)}@northstar.com\nReceived: ${esc(m.recv)}\nAuthentication-Results: spf=${m.spf}; dkim=${m.dkim}; dmarc=fail\nLink in body: ${esc(m.link)}</pre><div class="row">${t.env.mail.reported ? "<span class='pill green'>Reported and purged from 214 mailboxes</span>" : `<button class="btn danger" data-a="report" data-v="${t.id}">Report phishing & purge</button>`}<button class="btn" data-a="inspect" data-v="${t.id}">Mark headers reviewed</button></div></div>`; }).join("")}</div>`;
};

R.srvmgr = () => srvRender();
R.soctrain = () => socRender();
R.siem = () => siemRender();
R.kb = () => {
  const q = UI.kbq.toLowerCase().trim(), words = q.split(/\s+/).filter(Boolean);
  const plain = (x) => (x.t + " " + x.tags + " " + x.cat + " " + x.b.replace(/<[^>]+>/g, " ")).toLowerCase();
  const list = KB.filter(x => (!UI.kbCat || x.cat === UI.kbCat) && words.every(w => plain(x).includes(w)));
  const a = KB.find(x => x.id === UI.kb);
  if (a) { tg("kb"); const td = (G.s.today.kbIds ||= []); if (!td.includes(a.id)) { td.push(a.id); bump("kb"); G.s.today.kb = td.length; } if (!G.s.kbRead.includes(a.id)) { G.s.kbRead.push(a.id); addXP(5, "Read: " + a.t); } }
  const t = tk(), rec = t ? (SC[t.sid].kb || []) : [];
  return `<div class="kbw"><aside><input id="kbq" value="${esc(UI.kbq)}" placeholder="Search: e.g. dns, 169.254, lockout, spooler" aria-label="Search knowledge base">
   <div class="cats"><button class="chip ${!UI.kbCat ? "on" : ""}" data-a="kbcat" data-v="">All</button>${KB_CATS.map(c => `<button class="chip ${UI.kbCat === c ? "on" : ""}" data-a="kbcat" data-v="${esc(c)}">${esc(c)}</button>`).join("")}</div>
   <div class="tlist" data-keep-scroll>${list.map(x => `<button class="trow ${x.id === UI.kb ? "on" : ""}" data-a="kbsel" data-v="${x.id}"><b>${G.s.kbSaved.includes(x.id) ? "★ " : ""}${rec.includes(x.id) ? "◆ " : ""}${esc(x.t)}</b><small>${esc(x.cat)}</small></button>`).join("") || `<p class="muted pad">No articles match "${esc(UI.kbq)}". Try fewer words.</p>`}</div></aside>
   <article class="pad kbart" data-keep-scroll>${a ? `<p class="muted">${esc(a.cat)}</p><h3>${esc(a.t)}</h3><button class="btn sm" data-a="kbsave" data-v="${a.id}">${G.s.kbSaved.includes(a.id) ? "★ Saved" : "☆ Save to my collection"}</button><div class="kbb">${a.b}</div>`
     : `<h3>Northstar IT Knowledge Base</h3><p>${KB.length} articles with procedures, commands and verification steps. Search, or filter by category.</p>${t ? `<p><b>Suggested for #${t.id}</b> (◆ in the list):</p><div class="row">${rec.map(id => { const x = KB.find(k => k.id === id); return x ? `<button class="btn" data-a="kbsel" data-v="${id}">${esc(x.t)}</button>` : ""; }).join("")}</div>` : "<p>Connect to a ticket's PC (Remote selector) to see suggestions for it.</p>"}<p class="muted">Reading an article counts as research on the ticket you're connected to.</p>`}</article></div>`;
};
R.browser = () => {
  const sw = G.s.tickets.some(t => t.sid === "switch" && t.st !== "closed");
  return `<div class="brw"><div class="url mono">https://intranet.northstar.local/status</div><div class="pad"><h3>Service status</h3><table class="tbl"><tbody>${[["Email (Exchange Online)", "Operational"], ["Teams", "Operational"], ["VPN", "Operational"], ["File server fs01", "Operational"], ["3rd floor network", sw ? "Degraded: investigating" : "Operational"], ["Printing (print01)", "Operational"]].map(([k, v]) => `<tr><td>${k}</td><td class="${v === "Operational" ? "" : "flagv"}">${v}</td></tr>`).join("")}</tbody></table><p><button class="btn" data-a="open" data-v="kb">Open the Knowledge Base</button></p></div></div>`;
};

// ---------- events ----------
function onClick(e) {
  const b = e.target.closest("[data-a]"); if (!b) { if (!e.target.closest("#startm")) $("#startm")?.setAttribute("hidden", ""); return; }
  const a = b.dataset.a, v = b.dataset.v, wEl = b.closest(".win"), w = wEl?.dataset.w, t = G.s.tickets.find(x => x.id === sel), T = tk(), E = tenv();
  hooks.sfx("click");
  const val = (id) => wEl?.querySelector("#" + id)?.value ?? "";
  if (a.startsWith("siem-")) { const r = siemAction(a, v, wEl); UI.status[w] = r ? { t: r.t, k: r.k } : null; const sw = wins.find(x => x.id === "siem"); if (sw) renderWin(sw); hooks.refresh(); return; }
  if (a.startsWith("soc-") || a.startsWith("srv-")) { const r = (a.startsWith("soc-") ? socAction : srvAction)(a, v, wEl); UI.status[w] = r ? { t: r.t, k: r.k } : null; refresh(); hooks.refresh(); return; }
  switch (a) {
    case "logoff": closePC(); return;
    case "startbtn": $("#startm").toggleAttribute("hidden"); return;
    case "start": $("#startm").setAttribute("hidden", ""); openApp(v); return;
    case "open": if (e.detail === 1 && b.classList.contains("dicon")) { b.focus(); if (matchMedia("(pointer:coarse)").matches) openApp(v); return; } openApp(v); return;
    case "tb": { const x = wins.find(q => q.id === v); if (x.min || !x.el.classList.contains("on")) { x.min = false; place(x); focus(x); renderWin(x); } else { x.min = true; place(x); } taskbar(); return; }
    case "min": { const x = wins.find(q => q.id === v); x.min = true; place(x); taskbar(); return; }
    case "max": { const x = wins.find(q => q.id === v); x.maxed = !x.maxed; place(x); return; }
    case "x": { const i = wins.findIndex(q => q.id === v); wins[i].el.remove(); wins.splice(i, 1); taskbar(); return; }
    // helpline
    case "tab": UI.tab = v; break;
    case "sel": sel = +v; break;
    case "practice": { const n = spawnTicket(v, { mine: true, practice: true }); logT(n, "Practice ticket"); sel = n.id; target = n.id; UI.tab = "mine"; break; }
    case "assign": t.st = "assigned"; t.tech = G.s.name; logT(t, "Assigned to " + G.s.name); UI.tab = "mine"; target = t.id; say("helpline", "Assigned. You're now connected to " + SC[t.sid].host + ". Investigate before you change anything."); break;
    case "connect": target = t.id; say("helpline", "Remote session open on " + SC[t.sid].host + ". Tools now target this PC."); openApp("cmd"); break;
    case "chatwith": UI.chat = t.id; openApp("chat"); return;
    case "hint": { const lv = +v; UI.hint[t.id] = Math.max(UI.hint[t.id] || 0, lv); if (lv > (t.mentor || 0)) useHint(t, lv); break; }
    case "explain": UI.hint[t.id + "x"] = !UI.hint[t.id + "x"]; break;
    case "term": UI.glos = UI.glos === v ? null : v; break;
    case "reply": { const r = sendReply(t, val("rep")); say("helpline", r.msg, r.bad ? "bad" : r.ok ? "good" : ""); break; }
    case "esc": { const r = escalate(t, val("escT"), val("escN")); say("helpline", r.msg, r.bad ? "bad" : r.ok ? "good" : ""); break; }
    case "resolve": say("helpline", markResolved(t)); break;
    case "closeT": { const rt = val("rootSel"), st = val("steps").trim(), rs = val("resol").trim(); if (!rt) { say("helpline", "Pick a root cause.", "bad"); break; } if (st.length < 10 || rs.length < 5) { say("helpline", "Fill in troubleshooting steps and the resolution. Documentation counts.", "bad"); break; } closeTicket(t, rt, st, rs); UI.status.helpline = null; UI.tab = "closed"; if (target === t.id) target = null; break; }
    // settings
    case "set": UI.set = v; break;
    case "netsave": {
      const ipm = wEl.querySelector("input[name=ipm]:checked").value, dnsm = wEl.querySelector("input[name=dnsm]:checked").value;
      const ip = val("sIp").trim(), mask = val("sMask").trim(), gw = val("sGw").trim(), d1 = val("sD1").trim(), d2 = val("sD2").trim();
      const okIP = (x) => /^\d{1,3}(\.\d{1,3}){3}$/.test(x);
      if (dnsm === "man" && (!d1 || ![d1, d2].filter(Boolean).every(okIP))) { say(w, "Enter valid DNS server IPv4 addresses.", "bad"); break; }
      if (ipm === "man" && ![ip, mask, gw].every(okIP)) { say(w, "Enter a valid IP, mask and gateway.", "bad"); break; }
      let changed = false;
      if ((ipm === "dhcp") !== E.nic.dhcp || (ipm === "man" && (ip !== E.nic.ip || mask !== E.nic.mask || gw !== E.nic.gw))) { changed = true; doAct(w, { id: ipm === "dhcp" ? "ip_dhcp" : "ip_static", fn: (x) => { x.nic.dhcp = ipm === "dhcp"; if (ipm === "man") { x.nic.ip = ip; x.nic.mask = mask; x.nic.gw = gw; x.nic.lease = true; } return "IP settings saved."; } }, ipm === "dhcp" ? "Set IP to automatic (DHCP)" : `Set static IP ${ip}/${mask} gw ${gw}`); }
      const list = dnsm === "auto" ? [] : [d1, d2].filter(Boolean);
      if ((dnsm === "auto") !== E.nic.dnsAuto || (dnsm === "man" && list.join() !== E.nic.dnsManual.join())) { changed = true; doAct(w, { id: dnsActId(list), fn: (x) => { x.nic.dnsAuto = dnsm === "auto"; x.nic.dnsManual = list; return "DNS settings saved."; } }, dnsm === "auto" ? "Set DNS to automatic" : "Set DNS to " + list.join(", ")); }
      if (!changed) say(w, "Nothing changed.");
      return;
    }
    case "nicbounce": doAct(w, { id: "dhcp_renew", fn: (x) => { x.nic.enabled = true; if (x.nic.dhcp && !x.floorDown && x.nic.cable) x.nic.lease = true; return netState(x) === "ok" ? "Adapter restarted and got an address." : "Adapter restarted. Still no valid connection."; } }, "Disabled and re-enabled the network adapter"); return;
    case "addprn": { const p = val("prnPath").trim(); const ok = ["\\\\print01\\2F-HP-East", "\\\\print01\\3F-Canon-Copy", "\\\\print01\\Lobby-Xerox"].find(x => x.toLowerCase() === p.toLowerCase()); if (E.services.Spooler !== "Running") { say(w, "Can't add printers while the Print Spooler is stopped.", "bad"); break; } if (!ok) { say(w, `Windows couldn't find a printer called "${p}". Check the Knowledge Base for printer names.`, "bad"); break; } doAct(w, { id: "add_printer:" + ok, fn: (x) => { if (!x.printers.includes(ok)) x.printers.push(ok); return "Printer added: " + ok; } }, "Added printer " + ok); return; }
    case "cleanup": doAct(w, { id: "cleanup", fn: (x) => { x.disk.free = +(x.disk.free + x.disk.temp).toFixed(1); const f = x.disk.temp; x.disk.temp = 0.2; return `Freed ${f} GB.`; } }, "Ran Disk Cleanup on temporary files"); return;
    case "sync": if (netState(E) !== "ok") { say(w, "Sync failed: no connection to the time server.", "bad"); break; } doAct(w, { id: "sync_time", fn: (x) => { x.clock.skewDays = 0; return "Clock synchronised with dc01."; } }, "Synced the clock with dc01"); return;
    case "kill": doAct(w, { id: "kill:" + v, fn: (x) => { x.procs = x.procs.filter(p => p.n !== v); return v + ".exe ended."; } }, "Ended process " + v); return;
    case "cm": UI.cm = v; break;
    case "evlog": UI.evLog = v; UI.evSel = 0; break;
    case "evsel": UI.evSel = +v; break;
    case "svc": { const [op, k] = v.split(":"); doAct(w, { id: (op === "stop" ? "svc_stop:" : "svc_start:") + k, fn: (x) => { x.services[k] = op === "stop" ? "Stopped" : "Running"; return SVC_NAMES[k] + (op === "stop" ? " stopped." : op === "restart" ? " restarted." : " started."); } }, `${op} service ${k}`); return; }
    case "ctl": UI.ctl = v; break;
    case "profadd": { const n = val("profN").trim() || "Outlook-New"; if (E.outlook.profiles.some(p => p.n === n)) { say(w, "A profile with that name exists.", "bad"); break; } doAct(w, { id: "outlook_add", fn: (x) => { x.outlook.profiles.push({ n, ost: "0.1 GB (new, syncing)", bad: false }); return "Profile '" + n + "' created. Set it as default to use it."; } }, "Created Outlook profile " + n); return; }
    case "profdel": doAct(w, { id: "outlook_del", fn: (x) => { x.outlook.profiles = x.outlook.profiles.filter(p => p.n !== v); if (x.outlook.def === v) x.outlook.def = x.outlook.profiles[0].n; return "Profile removed."; } }, "Removed Outlook profile " + v); return;
    case "profset": { const n = val("profDef"); doAct(w, { id: "outlook_profile", fn: (x) => { x.outlook.def = n; return "Outlook will use '" + n + "'."; } }, "Set default Outlook profile to " + n); return; }
    case "up": UI.exp.pop(); break;
    case "cd": UI.exp.push(v); break;
    case "delcache": if (E.procs.some(p => p.n === "ms-teams")) { say(w, "Can't delete: the files are in use by ms-teams.exe. Close Teams first (Task Manager).", "bad"); if (T) tg("files-teams"); break; } doAct(w, { id: "teams_cache", fn: (x) => { x.teams.cacheFiles = []; x.teams.cacheBad = false; return "Teams cache deleted. It rebuilds on next launch."; } }, "Deleted the Teams cache folder"); return;
    case "scan": doAct(w, { id: v === "full" ? "scan_full" : "scan_quick", fn: (x) => { if (v === "full") { x.defender.fullDone = true; x.defender.lastFull = "just now"; } return (v === "full" ? "Full" : "Quick") + " scan finished. No new threats found."; } }, (v === "full" ? "Full" : "Quick") + " antivirus scan"); return;
    case "isolate": doAct(w, { id: "isolate", fn: (x) => { x.isolated = true; return "Device isolated from the network."; } }, "Isolated the device"); return;
    case "unisolate": doAct(w, { id: "unisolate", fn: (x) => { x.isolated = false; return "Device released from isolation."; } }, "Released device from isolation"); return;
    case "install": doAct(w, { id: "install:" + v, fn: (x) => { x.sw.push(v); return v + " installed."; } }, "Installed " + v + " from Software Center"); return;
    case "reinstallvpn": doAct(w, { id: "reinstall_vpn", fn: () => "Cisco Secure Client reinstalled." }, "Reinstalled the VPN client"); return;
    case "renewcert": doAct(w, { id: "vpn_renew", fn: (x) => { x.vpn.expired = false; x.vpn.cert = "2027-12-10"; return "New VPN device certificate issued through Intune."; } }, "Renewed the VPN certificate via Intune"); return;
    // AD
    case "adsel": UI.adSel = v; break;
    case "adtab": UI.adTab = v; break;
    case "unlock": doUserAct(w, UI.adSel, { id: "unlock", fn: () => { const u = findUser(UI.adSel).ad; u.locked = false; u.badPwd = 0; return "Account unlocked."; } }, "Unlocked AD account " + UI.adSel); return;
    case "revoke": doUserAct(w, UI.adSel, { id: "revoke", fn: () => { findUser(UI.adSel).ad.revoked = true; return "All sign-in sessions revoked. The user must sign in again everywhere."; } }, "Revoked sign-in sessions for " + UI.adSel); return;
    case "resetpw": { const p = val("npw"); if (p.length < 8) { say(w, "Temporary password must be at least 8 characters.", "bad"); break; } const must = wEl.querySelector("#mustc").checked; doUserAct(w, UI.adSel, { id: "reset_pw", fn: () => { const u = findUser(UI.adSel).ad; u.pwdExpired = false; u.pwdLastSet = "just now"; u.mustChange = must; u.pwdReset = true; return "Password reset." + (must ? " User must change it at next logon." : " Tip: tick 'must change' so only the user knows the final password."); } }, "Reset password for " + UI.adSel); return; }
    case "grpadd": { const g = val("grpAdd"); doUserAct(w, UI.adSel, { id: "add_group:" + g, fn: () => { findUser(UI.adSel).ad.groups.push(g); return "Added to " + g + "."; } }, `Added ${UI.adSel} to ${g}`); return; }
    case "grpdel": doUserAct(w, UI.adSel, { id: "remove_group:" + v, fn: () => { const u = findUser(UI.adSel).ad; u.groups = u.groups.filter(x => x !== v); return "Removed from " + v + "."; } }, `Removed ${UI.adSel} from ${v}`); return;
    case "licset": { const L = [...wEl.querySelectorAll(".licc:checked")].map(x => x.value); const add = L.find(x => !findUser(UI.adSel).ad.licenses.includes(x)); doUserAct(w, UI.adSel, { id: add ? "license:" + add : "license_change", fn: () => { findUser(UI.adSel).ad.licenses = L; return "Licenses updated: " + (L.join(", ") || "none") + "."; } }, "Set licenses: " + (L.join(", ") || "none")); return; }
    // chat
    case "chatsel": UI.chat = +v; break;
    case "ask": { const ct = G.s.tickets.find(x => x.id === UI.chat); say(w, contact(ct, v)); break; }
    case "report": { const rt = G.s.tickets.find(x => x.id === +v); tag(rt, "email"); const r = act(rt, { id: "report_phish", fn: (x) => { x.mail.reported = true; return "Reported. The message was purged from all mailboxes and the sender domain blocked."; } }, "Reported phishing and purged the message"); say(w, r.msg, r.bad ? "bad" : "good"); break; }
    case "inspect": tag(G.s.tickets.find(x => x.id === +v), "email"); say(w, "Headers reviewed and noted on the ticket."); break;
    case "kbcat": UI.kbCat = v; break;
    case "kbopen": UI.kb = v; openApp("kb"); refresh(); return;
    case "kbsel": UI.kb = v; break;
    case "kbsave": { const i = G.s.kbSaved.indexOf(v); i >= 0 ? G.s.kbSaved.splice(i, 1) : G.s.kbSaved.push(v); break; }
  }
  refresh(); hooks.refresh();
}
function onKey(e) {
  const inp = e.target.closest(".term input");
  if (inp) {
    const id = inp.closest(".win").dataset.w;
    hooks.sfx("key");
    if (e.key === "Enter") { termRun(id, inp); e.preventDefault(); }
    else if (e.key === "ArrowUp") { UI.hi = Math.min(UI.hist[id].length - 1, UI.hi + 1); if (UI.hist[id][UI.hi] !== undefined) inp.value = UI.hist[id][UI.hi]; e.preventDefault(); }
    else if (e.key === "ArrowDown") { UI.hi = Math.max(-1, UI.hi - 1); inp.value = UI.hist[id][UI.hi] || ""; e.preventDefault(); }
    else if (e.key === "Tab") {
      e.preventDefault(); const m = complete(inp.value, id === "ps");
      if (m && m.length === 1) { const parts = inp.value.split(" "); parts[parts.length - 1] = m[0]; inp.value = parts.join(" ") + " "; }
      else if (m && m.length > 1) { UI.term[id][termKey()].push({ o: m.join("   ") }); termHeader(id, inp.closest(".wb")); }
    } else if (e.key === "l" && e.ctrlKey) { e.preventDefault(); UI.term[id][termKey()] = []; termHeader(id, inp.closest(".wb")); }
    e.stopPropagation(); return;
  }
  if (e.key === "Escape") { e.stopPropagation(); closePC(); }
}
function onInput(e) {
  if (e.target.id === "kbq") { UI.kbq = e.target.value; const w = wins.find(x => x.id === "kb"); renderWin(w); const q = w.el.querySelector("#kbq"); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  if (e.target.dataset.siem === "q") { siemInput(e.target); const w = wins.find(x => x.id === "siem"); renderWin(w); const q = w.el.querySelector("#sxq"); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  if (e.target.id === "adq") { UI.adq = e.target.value; const w = wins.find(x => x.id === "aduc"); renderWin(w); const q = w.el.querySelector("#adq"); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  if (e.target.tagName === "INPUT" && e.target.closest(".term") === null && e.target.type !== "radio" && e.target.type !== "checkbox") hooks.sfx("key");
}
function onChange(e) { if (e.target.dataset?.siem && e.target.tagName === "SELECT") { siemInput(e.target); renderWin(wins.find(x => x.id === "siem")); return; } if (e.target.id === "tgtSel") { target = +e.target.value || null; hooks.sfx("click"); refresh(); } }
export const setTarget = (id) => { target = id; };
