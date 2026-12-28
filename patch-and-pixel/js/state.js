// PATCH & PIXEL — game state, save/load, progression, and the ticket / troubleshooting validation engine.
import { SCENARIOS, CAREERS, SKILLS, ROOTS, REPLIES } from "./data.js";
import { makeEnv } from "./sim.js";

export const G = { s: null, inPC: false, dir: new Map() };
const KEY = "patchpixel-save-v1";
export const SC = Object.fromEntries(SCENARIOS.map(s => [s.id, s]));
export const esc = (t) => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const fmtTime = (m) => { m = Math.floor(m); const h = Math.floor(m / 60) % 24, mm = m % 60; return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`; };
export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const dayName = (d) => DAYS[(d - 1) % 7];
export const STATUS = { new: "New", assigned: "Assigned", progress: "In Progress", pending: "Pending User", escalated: "Escalated", resolved: "Resolved", closed: "Closed" };

export function newSave(name, look, mode) {
  return { v: 1, name, look, mode, day: 1, min: 510, xp: 0, sp: 1, skills: {}, done: {}, tickets: [], nextId: 4101, story: 0,
    rel: {}, follow: [], kbSaved: [], kbRead: [], ach: [], flags: {}, stickers: [], deskItems: [], px: 23 * 16 + 8, py: 35 * 16 + 8,
    pace: "standard", uiScale: 1, audio: { master: .8, music: .45, ambient: .6, dialogue: .7, sfx: .7, typing: true, quiet: false },
    stats: { closed: 0, slaMet: 0, fcr: 0, wrong: 0, esc: 0, escRight: 0, docGood: 0, sec: 0, secMiss: 0, fp: 0, csat: 0, mins: 0, hints: 0, method: 0, verified: 0 },
    today: freshDay(1), history: [] };
}
export function freshDay(day) { return { objs: null, cnt: { close: 0, net: 0, talk: 0, kb: 0, verify: 0, person: 0, mentor: 0, sec: 0 }, closed: 0, slaMet: 0, wrong: 0, xp: 0, talks: [], kb: 0, csat: 0, coffee: false, spawns: [], event: null, objDone: [], weather: day === 1 ? "clear" : Math.random() < .35 ? "rain" : Math.random() < .5 ? "cloudy" : "clear" }; }
export function save() { try { localStorage.setItem(KEY, JSON.stringify(G.s)); return true; } catch (e) { return false; } }
export function load() { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.v === 1) { G.s = d; if (!['short','standard','long'].includes(d.pace)) d.pace = 'standard'; d.uiScale ||= 1; d.stickers ||= []; d.deskItems ||= []; d.flags ||= {}; d.follow ||= []; G.dir.clear(); return true; } } catch (e) {} return false; }
export function hasSave() { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } }
export function wipe() { try { localStorage.removeItem(KEY); } catch (e) {} }

export const level = () => { let l = 1; CAREERS.forEach((c, i) => { if (G.s.xp >= c.xp) l = i + 1; }); return l; };
export const career = () => CAREERS[level() - 1];
export const rank = (id) => G.s.skills[id] || 0;
export const relOf = (id) => (G.s.rel[id] ||= { h: 0, last: 0, met: false, mentor: [], story: 0, gift: 0 });

export const hooks = { toast: () => {}, sfx: () => {}, levelUp: () => {}, refresh: () => {}, notify: () => {} };
export function addXP(n, why) {
  const before = level(); G.s.xp += n; G.s.today.xp += n;
  if (why) hooks.toast(`+${n} XP · ${why}`, "xp");
  const after = level(); if (after > before) { G.s.sp += 2 * (after - before); hooks.levelUp(after); }
}
export function achieve(id, title) { if (G.s.ach.includes(id)) return; G.s.ach.push(id); hooks.toast(`Achievement: ${title}`, "ach"); hooks.sfx("ach"); }

// ---------------- directory (AD across the company) ----------------
export const GROUPS = ["Domain Users", "Domain Admins", "VPN-Users", "Interns", "GRP-Finance-RW", "GRP-Finance-RO", "GRP-Sales-RW", "GRP-HR-RW", "GRP-Marketing-RW", "GRP-Legal-RW", "GRP-Payroll-RW", "GRP-Warehouse-RW", "GRP-Customer-RW"];
const openTickets = () => G.s.tickets.filter(t => t.st !== "closed");
export function directory() {
  const seen = new Map();
  for (const t of openTickets()) if (!seen.has(t.env.ad.sam)) seen.set(t.env.ad.sam, t.env);
  for (const sc of SCENARIOS) if (!seen.has(sc.user.sam)) { if (!G.dir.has(sc.user.sam)) G.dir.set(sc.user.sam, makeEnv({ ...sc, env: {} })); seen.set(sc.user.sam, G.dir.get(sc.user.sam)); }
  return [...seen.values()];
}
export function findUser(id, prefer) {
  id = String(id).toLowerCase();
  if (prefer && (prefer.env.ad.sam === id || prefer.env.ad.name.toLowerCase() === id)) return prefer.env;
  return directory().find(e => e.ad.sam === id || e.ad.name.toLowerCase() === id);
}
export const groupMembers = (g) => { const grp = GROUPS.find(x => x.toLowerCase() === g.toLowerCase()); if (!grp) return null; return directory().filter(e => e.ad.groups.includes(grp)).map(e => ({ name: e.ad.name, sam: e.ad.sam })); };
export const ticketForUser = (sam) => openTickets().find(t => t.env.ad.sam === sam && t.st !== "new");

// ---------------- tickets ----------------
const SLA = { 1: 60, 2: 120, 3: 240, 4: 480 };
export function spawnTicket(sid, opts = {}) {
  const sc = SC[sid], tm = 1 + 0.1 * rank("tm");
  const tk = { id: G.s.nextId++, sid, st: opts.mine ? "assigned" : "new", created: G.s.min, day: G.s.day, due: G.s.min + Math.round(SLA[sc.prio] * tm * (G.s.mode === "learning" ? 2 : 1)),
    env: makeEnv(sc), log: [[G.s.min, "Ticket created by " + sc.user.name + (sc.id === "social" ? " (via reception)" : "")]], tags: [], preFix: null, acts: [], wrong: 0, hints: 0, mentor: 0,
    solvedAt: null, verified: false, breached: false, practice: !!opts.practice, tests: 0, chat: [], wait: null, tech: opts.mine ? G.s.name : "",
    parent: opts.parent || null, body: opts.body || null, via: opts.via || "helpline" };
  if (opts.parent) tk.log.push([G.s.min, "Follow-up to #" + opts.parent + ": the user reports the problem came back."]);
  if (opts.via === "person") tk.log.push([G.s.min, sc.user.name + " reported this in person."]);
  G.s.tickets.push(tk); hooks.sfx("notify"); hooks.notify(tk); return tk;
}
export function pickScenario() {
  const open = new Set(openTickets().map(t => t.sid)), lv = level();
  const maxTier = 1 + (lv >= 2 || G.s.day >= 2 ? 1 : 0) + (lv >= 3 || G.s.day >= 3 ? 1 : 0);
  const pool = SCENARIOS.filter(s => !open.has(s.id) && !s.tutorial && (s.tier || 1) <= maxTier);
  const fresh = pool.filter(s => !G.s.done[s.id]);
  const from = fresh.length && Math.random() < .75 ? fresh : pool;
  return from[Math.floor(Math.random() * from.length)]?.id;
}
export const logT = (tk, txt) => tk.log.push([G.s.min, txt]);
export const workable = (tk) => tk && ["assigned", "progress", "pending"].includes(tk.st);

export function tag(tk, tags) {
  if (!tk || !tags || tk.st === "new" || tk.st === "closed") return;
  for (const t of [].concat(tags)) {
    if (!t) continue;
    if (!tk.tags.includes(t)) tk.tags.push(t);
    if (tk.st === "assigned") { tk.st = "progress"; logT(tk, "Status → In Progress"); }
    if (tk.solvedAt !== null && SC[tk.sid].verify.includes(t) && !tk.verified) { tk.verified = true; logT(tk, "✔ Fix verified with " + t); }
  }
}
const badMsg = (sc, id) => sc.bad && (sc.bad[id] || sc.bad[id.split(":")[0]]);
// Apply a state change made through any tool. act = { id, fn(env) }, env defaults to the ticket's machine.
export function act(tk, a, label, envOverride) {
  const sc = SC[tk.sid];
  if (!workable(tk)) return { msg: tk.st === "new" ? "Assign the ticket to yourself first." : "This ticket is already " + STATUS[tk.st].toLowerCase() + "." };
  if (tk.preFix === null) tk.preFix = [...tk.tags];
  if (tk.st === "assigned") { tk.st = "progress"; logT(tk, "Status → In Progress"); }
  const e = envOverride || tk.env;
  const r = a.fn(e) || "";
  tk.acts.push({ id: a.id, m: G.s.min });
  const bad = badMsg(sc, a.id);
  if (sc.cat === "security" && ["reset_pw", "unlock", "add_group"].includes(a.id.split(":")[0]) && bad) G.s.stats.secMiss++;
  if (a.id === "add_group:Domain Admins") G.s.stats.secMiss++;
  const wasSolved = tk.solvedAt !== null, now = sc.solved(tk.env);
  let msg = r || "Change applied.";
  if (bad) { tk.wrong++; G.s.stats.wrong++; G.s.today.wrong++; logT(tk, "✖ " + label + ". " + bad); hooks.sfx("bad"); msg = bad; }
  else logT(tk, "• " + label);
  if (!wasSolved && now) { tk.solvedAt = G.s.min; logT(tk, "The change took effect" + (sc.noVerify ? "." : ". Verify it.")); if (sc.noVerify) setResolved(tk, true); hooks.sfx("good"); if (!bad) msg += sc.noVerify ? " That resolves it. Document and close." : " Something changed. Verify the fix."; }
  if (wasSolved && !now) { tk.solvedAt = null; tk.verified = false; logT(tk, "Hmm, the issue is back."); }
  hooks.refresh(); return { ok: !bad, bad: !!bad, msg };
}
function setResolved(tk, auto) { tk.st = "resolved"; logT(tk, auto ? "Status → Resolved" : "Status → Resolved (by technician)"); }

// contact the user: kind = "more" | "test"; inPerson replies immediately
export function contact(tk, kind, inPerson) {
  const sc = SC[tk.sid];
  if (!workable(tk) && !(kind === "more" && tk.st === "resolved")) return "Assign the ticket first.";
  const q = kind === "more" ? "Could you tell me a bit more about what's happening?" : "I've made a change. Could you try again now and tell me if it works?";
  tk.chat.push({ me: 1, t: q, m: G.s.min });
  if (inPerson) { reply(tk, kind); return tk.chat[tk.chat.length - 1].t; }
  tk.wait = { kind, real: Date.now() + 450 + Math.floor(Math.random() * 350) }; // reply in ~0.5–0.8 s, shown as "typing…" if (tk.st !== "resolved") { tk.st = "pending"; logT(tk, "Status → Pending User"); }
  return "Message sent. Waiting for " + sc.user.name.split(" ")[0] + "…";
}
function reply(tk, kind) {
  const sc = SC[tk.sid], first = sc.user.name.split(" ")[0];
  if (kind === "more") { tk.chat.push({ me: 0, t: tk.solvedAt !== null ? "Honestly it seems fine now. Whatever you did worked!" : sc.interview, m: G.s.min }); tag(tk, "interview"); }
  else {
    tk.tests++;
    if (tk.solvedAt !== null) { tk.chat.push({ me: 0, t: "Yes! It works now. Thank you so much!", m: G.s.min }); tk.verified = true; logT(tk, first + " confirmed it works."); if (tk.st !== "resolved") setResolved(tk, true); hooks.sfx("good"); }
    else { tk.chat.push({ me: 0, t: tk.acts.length ? "Sorry, still the same problem." : "Um, did you change something? It's exactly the same.", m: G.s.min }); logT(tk, first + ": still not working."); }
  }
  hooks.notify(tk, true);
}
export function tickTickets() {
  for (const tk of G.s.tickets) if (tk.wait && (tk.wait.real ? Date.now() >= tk.wait.real : true)) { const k = tk.wait.kind; tk.wait = null; if (tk.st === "pending") { tk.st = "progress"; } reply(tk, k); if (!G.inPC) hooks.toast(`${SC[tk.sid].user.name.split(" ")[0]} replied on #${tk.id}`, "tk"); hooks.refresh(); }
}
export function markResolved(tk) {
  const sc = SC[tk.sid];
  if (!workable(tk)) return "Not available in this status.";
  if (tk.solvedAt !== null) { setResolved(tk); return tk.verified ? "Resolved. Document and close." : "Marked resolved without verifying. That's a risk: verify next time."; }
  tk.wrong++; G.s.stats.wrong++; G.s.today.wrong++; logT(tk, "✖ Marked resolved, but the user reopened it: the problem is still there."); hooks.sfx("bad");
  return sc.user.name.split(" ")[0] + " reopened the ticket: it isn't fixed.";
}
export function sendReply(tk, kind) {
  if (!workable(tk)) return { msg: "Assign the ticket first." };
  const r = act(tk, { id: "reply:" + kind, fn: (e) => { e.replies.push(kind); return "Reply sent: " + REPLIES[kind] + "."; } }, "Replied: " + REPLIES[kind]);
  tk.chat.push({ me: 1, t: REPLIES[kind] + ".", m: G.s.min });
  return r;
}
export function escalate(tk, team, note) {
  const sc = SC[tk.sid];
  if (!workable(tk)) return { msg: "Assign the ticket first." };
  if (note.trim().length < 20) return { msg: "Write an escalation note with your evidence (at least a sentence)." };
  if (tk.preFix === null) tk.preFix = [...tk.tags];
  G.s.stats.esc++;
  if (sc.escalate === team) { tk.st = "escalated"; tk.escNote = note; G.s.stats.escRight++; logT(tk, `Escalated to ${team}: "${note}"`); logT(tk, `${team}: "Got it, thanks for the evidence. On it."`); hooks.sfx("good"); return { ok: true, msg: `${team} accepted it. Document and close your side.` }; }
  tk.wrong++; G.s.stats.wrong++; G.s.today.wrong++;
  logT(tk, `✖ Escalated to ${team}. They bounced it back: "This is a helpdesk fix. What did your troubleshooting show?"`); hooks.sfx("bad");
  return { bad: true, msg: `${team} bounced it back: "This one's yours. What did your troubleshooting show?"` };
}
export const bump = (k, n = 1) => { const c = (G.s.today.cnt ||= {}); c[k] = (c[k] || 0) + n; };
export function useHint(tk, lv) { if (lv > tk.hints) { tk.hints = lv; logT(tk, "Used hint " + lv); } }

export function evidenceReport(tk) {
  const sc = SC[tk.sid], before = tk.preFix ?? tk.tags;
  return sc.evidence.map(g => ({ d: g.d, before: g.any.some(t => before.includes(t)), ever: g.any.some(t => tk.tags.includes(t)) }));
}
const TOOLWORDS = ["ipconfig", "nslookup", "ping", "tracert", "event", "ad ", "active directory", "spooler", "service", "netstat", "certificate", "headers", "sign-in", "signin", "storage", "task manager", "cache", "profile", "group", "license", "w32tm", "cable"];
export function closeTicket(tk, root, steps, resolution) {
  const sc = SC[tk.sid];
  const base = { 1: 160, 2: 130, 3: 100, 4: 80 }[sc.prio];
  const ev = evidenceReport(tk), got = ev.filter(x => x.before).length;
  const parts = [["Resolved", base]];
  ev.forEach(x => parts.push([(x.before ? "✔ " : "✖ ") + x.d + (x.before ? "" : x.ever ? " (only after changing things)" : ""), x.before ? Math.round(60 / ev.length) : 0]));
  if (tk.solvedAt !== null && got < ev.length / 2) parts.push(["Reached a fix without proper diagnosis", -25]);
  parts.push([tk.wrong ? `Wrong or harmful steps ×${tk.wrong}` : "First-time fix", tk.wrong ? -20 * tk.wrong : 40]);
  if (!sc.noVerify && tk.st !== "escalated") parts.push([tk.verified ? "Verified the fix" : "Didn't verify the fix", tk.verified ? 25 : -15]);
  const timed = !tk.practice && G.s.mode !== "learning";
  if (timed) parts.push([tk.breached ? "SLA breached" : "SLA met", tk.breached ? -30 : 25]);
  if (sc.bonus && sc.bonus.fn(tk.env)) parts.push(["Bonus: " + sc.bonus.d, 15]);
  const dm = 1 + .15 * rank("doc"), rootOK = root === sc.root, txt = (steps + " " + resolution).toLowerCase();
  const hits = sc.keys.filter(k => txt.includes(k)).length, toolMention = TOOLWORDS.some(w => txt.includes(w)) || /\bad\b/.test(txt);
  parts.push([rootOK ? "Correct root cause" : `Root cause should be "${ROOTS[sc.root]}"`, rootOK ? Math.round(30 * dm) : 0]);
  parts.push([hits ? `Notes cover the key evidence (${Math.min(3, hits)}/3)` : "Notes miss the key evidence", Math.round(Math.min(3, hits) * 8 * dm)]);
  parts.push([toolMention ? "Notes say which tools and checks you used" : "Notes don't mention what you checked", toolMention ? Math.round(10 * dm) : 0]);
  parts.push([resolution.trim().length >= 20 ? "Clear resolution summary" : "Resolution summary too short", resolution.trim().length >= 20 ? Math.round(10 * dm) : 0]);
  let xp = parts.reduce((a, p) => a + p[1], 0), mult = 1;
  for (const tree of Object.values(SKILLS)) for (const s of tree) if (s.cat.includes(sc.cat)) mult += .1 * rank(s.id);
  if (G.s.mode === "career" && tk.hints) mult *= Math.max(.8, 1 - .05 * tk.hints);
  if (!timed) mult *= .5;
  xp = Math.max(10, Math.round(xp * mult));
  const stars = Math.max(1, Math.min(5, 5 - tk.wrong - (timed && tk.breached ? 1 : 0) - (!sc.noVerify && tk.st !== "escalated" && !tk.verified ? 1 : 0) + Math.min(1, rank("cs")) - (tk.tests > 2 ? 1 : 0)));
  const prev = tk.st;
  tk.st = "closed"; tk.closedAt = G.s.min; tk.doc = { root, steps, resolution };
  if (sc.followUp && !tk.practice && sc.followUp.when(tk)) G.s.follow.push({ sid: sc.id, parent: tk.id, day: G.s.day + 1, body: sc.followUp.body });
  tk.result = { parts, xp, mult, stars, rootOK };
  logT(tk, "Closed. " + "★".repeat(stars) + "☆".repeat(5 - stars));
  const st = G.s.stats;
  st.closed++; if (!timed || !tk.breached) st.slaMet++; if (!tk.wrong) st.fcr++; if (rootOK && hits && toolMention) st.docGood++; st.csat += stars; st.hints += tk.hints;
  st.method += got / ev.length; if (tk.verified) st.verified++;
  st.mins += Math.max(1, G.s.min - tk.created + (G.s.day - tk.day) * 1440);
  if (sc.cat === "security" && !tk.wrong) st.sec++;
  if (sc.id === "av" && !tk.wrong) st.fp++;
  if (!tk.practice) {
    const c = (G.s.today.cnt ||= {}); G.s.today.closed++; c.close = (c.close || 0) + 1;
    if (["network", "dns", "dhcp"].includes(sc.cat)) c.net = (c.net || 0) + 1;
    if (sc.cat === "security") c.sec = (c.sec || 0) + 1;
    if (tk.verified) c.verify = (c.verify || 0) + 1;
    if (!timed || !tk.breached) G.s.today.slaMet++; G.s.today.csat += stars;
  }
  G.s.done[sc.id] = (G.s.done[sc.id] || 0) + 1;
  G.s.history.unshift({ id: tk.id, t: sc.title, day: G.s.day, xp, stars }); G.s.history = G.s.history.slice(0, 60);
  addXP(xp, "Ticket #" + tk.id); hooks.sfx("complete");
  if (st.closed === 1) achieve("first", "First ticket closed");
  if (st.closed === 10) achieve("ten", "Ten tickets closed");
  if (sc.id === "social" && !tk.wrong) achieve("se", "Not today, impostor");
  if (sc.id === "dns" && !tk.wrong && got === ev.length) achieve("dns", "It's always DNS");
  if (sc.id === "av" && !tk.wrong) achieve("calm", "Calm under fire");
  if (prev === "escalated" && !tk.wrong) achieve("escal", "Right team, right evidence");
  if (got === ev.length && !tk.wrong && (sc.noVerify || tk.verified)) achieve("method", "By the book");
  if (Object.keys(G.s.done).length >= SCENARIOS.length) achieve("all", "Seen it all");
  if (G.s.story === 3) { G.s.story = 4; hooks.toast("First ticket done! The queue is yours now.", "ach"); }
  save(); hooks.refresh();
  return tk.result;
}

// One authoritative view of a ticket for NPCs, markers and dialogue.
// reported: waiting in the queue · working: assigned, not fixed yet · fixed: the machine state is fixed, not yet confirmed/closed
// resolved: resolved or escalated · closed
export function ticketPhase(tk) {
  if (!tk) return "none";
  if (tk.st === "closed") return "closed";
  if (tk.st === "new") return "reported";
  if (tk.st === "resolved" || tk.st === "escalated") return "resolved";
  return tk.solvedAt !== null ? "fixed" : "working";
}
export const openLoad = () => G.s.tickets.filter(t => ["new", "assigned", "progress", "pending"].includes(t.st) && !t.practice).length;
