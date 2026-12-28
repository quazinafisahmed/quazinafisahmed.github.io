// PATCH & PIXEL — "Lighthouse SIEM": the SOC analyst console. Original design.
// Overview metrics, alert queue, investigation workspace, log search and the onboarding training,
// all computed live from socdata.js (simulated events → detection rules → alerts).
import { G, esc, addXP, achieve, save, hooks, fmtTime } from "./state.js";
import { view, metrics, search, RULES, SEVS, SEVC, INTEL, geo, entityKind, USERS, SERVERS, siemState, TEAM } from "./socdata.js";
import { socRender } from "./soc.js";

const RULE_ID = { brute: "NS-ID-001", spray: "NS-ID-002", succfail: "NS-ID-003", travel: "NS-ID-004", mfa: "NS-ID-005", officeps: "NS-EP-001", encps: "NS-EP-002", edr: "NS-EP-003",
  badip: "NS-NW-001", scan: "NS-NW-002", privgrp: "NS-AD-001", phish: "NS-WB-001", exfil: "NS-WB-002", fwdrule: "NS-EM-001" };
const PLAY = {
  brute: ["Check where the failures come from (device, client app, IP)", "Look for a lockout (4740) and its caller computer", "Ask the user about recent password changes", "Decide: attack or stale saved password"],
  spray: ["List every account the source IP tried", "Check whether any attempt succeeded", "Block the source IP at the edge", "Force a password reset for any account that signed in"],
  succfail: ["Confirm the successful sign-in and its protocol", "Review what the account did after signing in (mail rules, file access)", "Revoke sessions and reset the password", "Escalate to Incident Response"],
  travel: ["Compare devices, apps and ASN for both sign-ins", "Check MFA result and device compliance", "Contact the user to confirm travel or VPN use", "Close or contain based on the answer"],
  mfa: ["Count denied pushes and their source", "Check for an approved push or new session", "Revoke sessions and reset the password", "Switch the user to number-matching MFA"],
  officeps: ["Review the process tree", "Decode the PowerShell command", "Check outbound connections from the host", "Isolate the endpoint and escalate"],
  encps: ["Decode the command", "Check the parent process and signer", "Look for a matching change ticket", "Close with evidence or escalate"],
  edr: ["Confirm the file was quarantined", "Check for follow-on processes or connections", "Run a full scan", "Find out how the file arrived"],
  badip: ["Confirm the destination in threat intel", "Find the process making the connection", "Measure how much data left", "Isolate if traffic is ongoing"],
  scan: ["Identify the scanning host", "Check the change calendar for an authorised scan", "If unauthorised, isolate the source", "Tune the rule for the authorised scanner"],
  privgrp: ["Identify who made the change", "Find the matching change ticket", "Verify with the change owner", "Remove the membership if unauthorised"],
  phish: ["Find the email that delivered the link", "List everyone who received and clicked it", "Reset passwords for anyone who entered credentials", "Purge the email and block the domain"],
  exfil: ["Identify what was uploaded and where", "Check the user's role and any approval", "Preserve the evidence", "Escalate to Incident Response / HR"],
  fwdrule: ["Inspect the rule and its destination", "Check how the account was accessed", "Remove the rule and contain the account", "Escalate to Incident Response"],
};
const VERD = { tp: "True positive (malicious)", btp: "Benign true positive (authorised activity)", fp: "False positive (rule misfired)" };
const RESP = { contain_acct: "Contain account: reset password, revoke sessions", isolate: "Isolate the endpoint", esc_ir: "Escalate to Incident Response", close_tune: "Close and request rule tuning", close: "Close: no further action" };
const fmt = (t) => { const m = Math.floor(t), s = Math.floor((t - m) * 60); return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}:${String(s).padStart(2, "0")}`; };
const hm = (t) => `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(Math.floor(t) % 60).padStart(2, "0")}`;
const mins = (x) => x === null ? "—" : x < 60 ? Math.round(x) + " min" : (x / 60).toFixed(1) + " h";
const sevPill = (s) => `<span class="sv sv-${s.toLowerCase()}"><i></i>${s}</span>`;
const stPill = (s) => `<span class="st st-${s.replace(/\s/g, "").toLowerCase()}">${s}</span>`;
const alertName = (a) => a.n + (a.rule === "spray" ? ` from ${a.sip}` : a.rule === "badip" ? ` (${a.dip})` : a.user && !/accounts/.test(a.user) ? ` · ${a.user}` : a.host ? ` · ${a.host}` : "");
const who = (a) => a.who === "me" ? (G.s.name || "You") + " (you)" : a.who || "Unassigned";

let V = null, M = null;
const S = () => { const s = siemState(); s.f ||= { q: "", sev: [], status: "open", who: "any", range: "today" }; s.piv ||= {}; s.checks ||= {}; s.tab ||= "overview"; return s; };
export const siemLive = () => S().tab === "overview";

export function siemRender() {
  const s = S(); V = view(); M = metrics(V);
  const tabs = [["overview", "Overview"], ["alerts", `Alerts <b>${M.active}</b>`], ["inv", "Investigation"], ["search", "Log search"], ["train", "Training"]];
  const top = `<div class="sx-top"><span class="sx-logo"><i></i>Lighthouse<em>SIEM</em></span><nav>${tabs.map(([k, n]) => `<button class="${s.tab === k ? "on" : ""}" data-a="siem-tab" data-v="${k}">${n}</button>`).join("")}</nav>
    <span class="sx-clock">Northstar SOC · Day ${G.s.day} · ${fmt(V.now)}</span></div>`;
  const body = s.tab === "alerts" ? queue(s) : s.tab === "inv" ? inv(s) : s.tab === "search" ? logSearch(s) : s.tab === "train" ? `<div class="sx-train">${socRender()}</div>` : overview();
  return `<div class="siem">${top}<div class="sx-body" data-keep-scroll>${body}</div></div>`;
}

// ---------- overview ----------
function overview() {
  const tile = (k, v, sub, cls = "") => `<div class="sx-kpi ${cls}"><span>${k}</span><b>${v}</b><small>${sub}</small></div>`;
  const sevTotal = SEVS.reduce((n, s) => n + M.sev[s], 0) || 1;
  const kpis = `<div class="sx-kpis">${tile("Active alerts", M.active, `${M.total} raised today`)}${tile("Open incidents", M.incidents, "escalated to IR", M.incidents ? "warn" : "")}
    ${tile("MTTA", mins(M.mtta), "mean time to acknowledge")}${tile("MTTR", mins(M.mttr), "mean time to resolve")}${tile("Events / min", M.epmNow, `${M.eventsToday.toLocaleString()} events today`)}${tile("Assigned to you", M.mine, "open")}</div>`;
  const sevPanel = `<div class="sx-p"><h4>Active alerts by severity</h4><div class="sx-stack">${SEVS.map(s => M.sev[s] ? `<i style="flex:${M.sev[s]};background:${SEVC[s]}" title="${s}: ${M.sev[s]}"></i>` : "").join("")}</div>
    <table class="sx-mini">${SEVS.map(s => `<tr><td>${sevPill(s)}</td><td class="num">${M.sev[s]}</td><td class="br"><i style="width:${(M.sev[s] / sevTotal) * 100}%;background:${SEVC[s]}"></i></td></tr>`).join("")}</table></div>`;
  const ranked = (title, rows, label) => `<div class="sx-p"><h4>${title}</h4>${rows.length ? `<table class="sx-mini">${rows.map(([k, n]) => `<tr><td class="mono">${esc(k)}</td><td class="num">${n}</td><td class="br"><i style="width:${(n / rows[0][1]) * 100}%"></i></td></tr>`).join("")}</table>` : `<p class="sx-empty">No alerts yet today.</p>`}<small class="sx-foot">${label}</small></div>`;
  const recent = `<div class="sx-p wide"><h4>Recent security activity <small>notable events, newest first</small></h4><table class="sx-t"><thead><tr><th>Time</th><th>Source</th><th>Host</th><th>User</th><th>Event</th></tr></thead><tbody>
    ${M.notable.map(e => `<tr><td class="mono">${fmt(e.t)}</td><td>${esc(e.src)}</td><td class="mono">${esc(e.host || "—")}</td><td class="mono">${esc(e.user || "—")}</td><td>${esc(e.msg)}</td></tr>`).join("")}</tbody></table></div>`;
  return `${kpis}<div class="sx-grid">${sevPanel}<div class="sx-p span2"><h4>Alerts over time <small>today, per 30 minutes</small></h4>${columns()}</div>
    <div class="sx-p"><h4>Events per minute <small>last 60 minutes</small></h4>${line()}</div>${ranked("Top affected hosts", M.topHosts, "alerts per host, today")}${ranked("Top alert sources", M.topSources, "alerts per log source, today")}${recent}</div>`;
}
function columns() {
  const B = M.buckets, W = 640, H = 150, pad = 26, bw = (W - pad) / Math.max(B.length, 1), max = Math.max(2, ...B.map(b => SEVS.reduce((n, s) => n + b[s], 0)));
  let g = ""; B.forEach((b, i) => { let y = H - 18; for (const s of [...SEVS].reverse()) { const h = (b[s] / max) * (H - 30); if (h) { y -= h; g += `<rect x="${pad + i * bw + 1}" y="${y.toFixed(1)}" width="${Math.max(1, bw - 2).toFixed(1)}" height="${h.toFixed(1)}" fill="${SEVC[s]}"><title>${hm(b.t)} ${s}: ${b[s]}</title></rect>`; } } if (i % 4 === 0) g += `<text x="${pad + i * bw}" y="${H - 4}" class="ax">${hm(b.t)}</text>`; });
  for (let k = 0; k <= max; k += Math.max(1, Math.ceil(max / 3))) { const y = H - 18 - (k / max) * (H - 30); g = `<line x1="${pad}" x2="${W}" y1="${y}" y2="${y}" class="gl"/><text x="0" y="${y + 4}" class="ax">${k}</text>` + g; }
  return `<svg viewBox="0 0 ${W} ${H}" class="sx-chart" role="img" aria-label="Alerts over time">${g}</svg><div class="sx-legend">${SEVS.map(s => `<span><i style="background:${SEVC[s]}"></i>${s}</span>`).join("")}</div>`;
}
function line() {
  const P = M.epm, W = 320, H = 120, top = Math.max(10, ...P.map(p => p[1])), step = top > 40 ? 20 : 10, max = Math.ceil(top * 1.1 / step) * step, x = (i) => 22 + (i / (P.length - 1)) * (W - 26), y = (v) => H - 16 - (v / max) * (H - 26);
  const d = P.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p[1]).toFixed(1)}`).join(""), area = d + `L${x(P.length - 1)},${H - 16}L${x(0)},${H - 16}Z`;
  const ticks = Array.from({ length: max / step + 1 }, (_, i) => i * step).map(v => `<line x1="22" x2="${W}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="0" y="${y(v) + 4}" class="ax">${v}</text>`).join("");
  return `<div class="sx-big">${M.epmNow}<small> events in the last full minute</small></div><svg viewBox="0 0 ${W} ${H}" class="sx-chart" role="img" aria-label="Events per minute">${ticks}<path d="${area}" class="ar"/><path d="${d}" class="ln"/><text x="22" y="${H - 2}" class="ax">${hm(P[0][0])}</text><text x="${W - 34}" y="${H - 2}" class="ax">${hm(P[P.length - 1][0])}</text></svg>`;
}

// ---------- alert queue ----------
export function filtered(s = S(), list = V.alerts) {
  const f = s.f, q = f.q.toLowerCase().trim();
  return list.filter(a => (!f.sev.length || f.sev.includes(a.sev)) && (f.status === "all" || (f.status === "open" ? a.status !== "Closed" : a.status === f.status))
    && (f.who === "any" || (f.who === "me" ? a.who === "me" : f.who === "none" ? !a.who : a.who === f.who)) && (f.range === "today" || a.t >= V.now - 60)
    && (!q || [alertName(a), a.host, a.user, a.sip, a.dip, a.id, RULE_ID[a.rule], a.n].join(" ").toLowerCase().includes(q))).sort((a, b) => s.sort === "sev" ? SEVS.indexOf(a.sev) - SEVS.indexOf(b.sev) || b.t - a.t : b.t - a.t);
}
function queue(s) {
  const f = s.f, rows = filtered(s);
  const chips = SEVS.map(x => `<button class="sx-chip ${f.sev.includes(x) ? "on" : ""}" data-a="siem-sev" data-v="${x}" style="--c:${SEVC[x]}"><i></i>${x} <b>${V.alerts.filter(a => a.sev === x && (f.status === "all" || (f.status === "open" ? a.status !== "Closed" : a.status === f.status))).length}</b></button>`).join("");
  const sel = (id, cur, opts) => `<select id="${id}" data-siem="${id}">${opts.map(([v, n]) => `<option value="${v}" ${cur === v ? "selected" : ""}>${n}</option>`).join("")}</select>`;
  return `<div class="sx-filters"><input id="sxq" data-siem="q" value="${esc(f.q)}" placeholder="Search alerts: host, user, IP, rule, ID" aria-label="Search alerts">
    ${chips}${sel("sxst", f.status, [["open", "Open (not closed)"], ["New", "New"], ["In progress", "In progress"], ["Escalated", "Escalated"], ["Closed", "Closed"], ["all", "All statuses"]])}
    ${sel("sxwho", f.who, [["any", "Any analyst"], ["me", "Assigned to me"], ["none", "Unassigned"], ...TEAM.map(t => [t, t])])}${sel("sxrng", f.range, [["today", "Today"], ["hour", "Last 60 minutes"]])}
    <span class="sx-count">${rows.length} of ${V.alerts.length} alerts</span></div>
    <table class="sx-t sx-q"><thead><tr><th><button data-a="siem-sort" data-v="sev">Sev${s.sort === "sev" ? " ▾" : ""}</button></th><th>Alert</th><th><button data-a="siem-sort" data-v="time">Time${s.sort !== "sev" ? " ▾" : ""}</button></th><th>Source IP</th><th>Destination IP</th><th>Host</th><th>User</th><th>Detection rule</th><th>Status</th><th>Assigned</th></tr></thead>
    <tbody>${rows.map(a => `<tr class="${s.sel === a.id ? "on" : ""}" data-a="siem-open" data-v="${a.id}" tabindex="0"><td>${sevPill(a.sev)}</td><td><b>${esc(alertName(a))}</b><small class="mono">${a.id}${a.count ? ` · ${a.count} events` : ""}</small></td><td class="mono">${fmt(a.t)}</td>
      <td class="mono">${esc(a.sip || "—")}</td><td class="mono">${esc(a.dip || "—")}</td><td class="mono">${esc(a.host || "—")}</td><td class="mono">${esc(a.user || "—")}</td><td><span class="mono">${RULE_ID[a.rule]}</span><small>${esc(a.src)}</small></td><td>${stPill(a.status)}</td><td>${esc(who(a))}</td></tr>`).join("")
      || `<tr><td colspan="10" class="sx-empty">No alerts match these filters.</td></tr>`}</tbody></table>`;
}

// ---------- investigation workspace ----------
// everyday noise (DNS lookups, normal logons, ordinary web/SaaS traffic) is left out of the timeline so the story stands out
const routine = (e) => !e.inc && (e.type === "dns" || e.type === "logon_ok" || (e.type === "conn" && e.act === "allow" && !INTEL[e.dip]) || (e.type === "web" && !/Personal cloud|Newly registered/.test(e.cat)) || (e.type === "signin_ok" && e.country === "CA") || (e.type === "mail" && e.act === "delivered" && !e.attach && !e.url));
function context(a) {
  const D = V.D, rel = a.rel.map(id => D.byId.get(id)).filter(Boolean), ids = new Set(a.rel), keys = new Set([a.user, a.host, a.sip].filter(x => x && !/accounts/.test(x)));
  const near = V.events.filter(e => Math.abs(e.t - a.t) <= 25 && !ids.has(e.id) && (keys.has(e.user) || keys.has(e.host) || keys.has(e.sip) || (e.inc && e.inc === a.inc)) && !routine(e));
  return { rel, timeline: [...rel.map(e => ({ ...e, trig: 1 })), ...near.slice(-14)].sort((x, y) => x.t - y.t) };
}
function summary(a, rel) {
  const R = RULES[a.rule], f = rel[0] || {}, l = rel[rel.length - 1] || {};
  const n = rel.length, span = n > 1 ? Math.max(1, Math.round(l.t - f.t)) : 0;
  return `Rule <b>${RULE_ID[a.rule]}</b> (${esc(R.logic)}) matched ${n} event${n > 1 ? "s" : ""}${span ? ` over ${span} minute${span > 1 ? "s" : ""}` : ""}. ${esc(l.msg || "")}${a.escalated ? ` <b>Severity raised to Critical:</b> ${esc(a.escalated)}.` : ""}`;
}
function entity(label, v, extra = "") {
  if (!v || /accounts/.test(v)) return v ? `<div class="sx-ent"><span>${label}</span><b>${esc(v)}</b></div>` : "";
  const k = entityKind(v), u = USERS.find(x => x.sam === v || x.host === v), srv = SERVERS.find(x => x.host === v || x.ip === v), intel = INTEL[v];
  const tags = [k && `<em class="tg">${k}</em>`, k && `<em class="tg">${esc(geo(v))}</em>`, intel && `<em class="tg bad">Threat intel: ${esc(intel)}</em>`, u && u.sam === v && `<em class="tg">${esc(u.name)} · ${esc(u.dept)} · ${esc(u.host)}</em>`, u && u.host === v && `<em class="tg">Laptop of ${esc(u.name)} · ${u.ip}</em>`, srv && `<em class="tg">${esc(srv.role)} · ${srv.ip}</em>`].filter(Boolean).join("");
  return `<div class="sx-ent"><span>${label}</span><b class="mono">${esc(v)}</b>${tags}${extra}</div>`;
}
function inv(s) {
  const a = V.alerts.find(x => x.id === s.sel);
  if (!a) return `<div class="sx-p"><h4>Investigation</h4><p class="sx-empty">Open an alert from the Alerts tab to investigate it.</p><button class="sx-btn pri" data-a="siem-tab" data-v="alerts">Go to the alert queue</button></div>`;
  const { rel, timeline } = context(a), [tid, tactic, tname] = a.mitre, st = S().alerts[a.id], checks = S().checks[a.id] || [], piv = S().piv[a.id];
  const graded = st?.graded, srcEv = rel.find(e => e.dip || e.sip) || rel[0] || {};
  const raw = rel.slice(0, 30).map(e => { const { id, t, msg, ...f } = e; return `<details class="sx-raw"><summary><span class="mono">${fmt(t)}</span> <b>${esc(e.src)}</b> ${esc(msg)}</summary><pre>${esc(JSON.stringify({ id, time: fmt(t), ...f }, null, 2))}</pre></details>`; }).join("");
  const pivots = [a.host && ["host:" + a.host, `Host ${a.host}, ±30 min`], a.user && !/accounts/.test(a.user) && ["user:" + a.user, `All activity for ${a.user} today`], a.sip && ["sip:" + a.sip, `Traffic from ${a.sip}`], a.dip && ["dip:" + a.dip, `Traffic to ${a.dip}`], a.host && ["host:" + a.host + " type:proc", `Processes on ${a.host}`], ["src:change", "Change calendar today"]].filter(Boolean);
  let pv = ""; if (piv) { const near = /^host:/.test(piv) && !/type:/.test(piv), res = near ? search(V.events, piv, 200, a.t - 30, a.t + 30) : search(V.events, piv); pv = `<p class="sx-qline">Query <code>${esc(piv)}</code> · ${res.length} result${res.length === 1 ? "" : "s"}${res.length >= 200 ? " (latest 200)" : ""}</p><div class="sx-scroll"><table class="sx-t"><thead><tr><th>Time</th><th>Source</th><th>Host</th><th>User</th><th>Event</th></tr></thead><tbody>${res.slice(0, 60).map(e => `<tr class="${a.rel.includes(e.id) ? "hit" : ""}"><td class="mono">${fmt(e.t)}</td><td>${esc(e.src)}</td><td class="mono">${esc(e.host || "—")}</td><td class="mono">${esc(e.user || "—")}</td><td>${esc(e.msg)}</td></tr>`).join("")}</tbody></table></div>`; }
  const actions = a.status === "Closed" && !graded ? `<p class="sx-note">Closed by ${esc(who(a))} as ${esc(VERD[a.verdict] || "resolved")}.</p>` : graded ? "" : `<div class="sx-actions">
      ${a.who !== "me" ? `<button class="sx-btn pri" data-a="siem-assign">Assign to me</button>` : ""}${a.status === "New" || a.who !== "me" ? "" : ""}
      <label>Verdict<select id="sxV"><option value="">Choose…</option>${Object.entries(VERD).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
      <label>Response<select id="sxR"><option value="">Choose…</option>${Object.entries(RESP).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
      <button class="sx-btn" data-a="siem-escalate">Escalate to incident</button><button class="sx-btn pri" data-a="siem-close">Close alert</button></div>`;
  const result = graded ? `<div class="sx-p sx-grade ${graded.ok ? "ok" : "no"}"><h4>${graded.ok ? "Good call" : "Review this one"} <small>${graded.xp ? `+${graded.xp} XP` : ""}</small></h4><p>You chose <b>${esc(VERD[graded.v] || "escalate")}</b>${graded.r ? ` · ${esc(RESP[graded.r])}` : ""}. Correct verdict: <b>${esc(VERD[a.truth])}</b>. Best response: <b>${esc(RESP[a.resp[0]])}</b>.</p><p>${esc(a.lesson)}</p></div>` : "";
  return `<div class="sx-ih"><div>${sevPill(a.sev)} ${stPill(a.status)} <span class="mono sx-id">${a.id}</span> <span class="sx-dim">${fmt(a.t)} · ${esc(who(a))}</span></div><h2>${esc(alertName(a))}</h2>${actions}</div>${result}
  <div class="sx-inv">
    <div class="col">
      <div class="sx-p"><h4>Alert summary</h4><p>${summary(a, rel)}</p></div>
      <div class="sx-p"><h4>Affected entities</h4>${entity("User", a.user)}${entity("Host", a.host)}${entity("Source IP", a.sip || srcEv.sip)}${entity("Destination IP", a.dip || srcEv.dip, srcEv.dport ? `<em class="tg">port ${srcEv.dport}</em>` : "")}</div>
      <div class="sx-p"><h4>MITRE ATT&amp;CK</h4><div class="sx-mitre"><b class="mono">${tid}</b><span>${esc(tname)}</span><em class="tg">Tactic: ${esc(tactic)}</em></div></div>
      <div class="sx-p"><h4>Recommended next actions</h4>${(PLAY[a.rule] || []).map((p, i) => `<label class="sx-chk"><input type="checkbox" data-a="siem-check" data-v="${i}" ${checks.includes(i) ? "checked" : ""}> ${esc(p)}</label>`).join("")}</div>
      <div class="sx-p"><h4>Investigation notes</h4><textarea id="sxN" rows="4" placeholder="What you checked, what you found, why you decided">${esc(S().notes[a.id] || "")}</textarea><button class="sx-btn" data-a="siem-note">Save notes</button>${S().notes[a.id] ? `<small class="sx-dim">Saved</small>` : ""}</div>
    </div>
    <div class="col">
      <div class="sx-p"><h4>Timeline <small>triggering events marked, with activity for the same user, host or IP nearby</small></h4><ol class="sx-tl">${timeline.map(e => `<li class="${e.trig ? "trig" : ""}"><span class="mono">${fmt(e.t)}</span><b>${esc(e.src)}</b><p>${esc(e.msg)}</p></li>`).join("")}</ol></div>
      <div class="sx-p"><h4>Related events <small>${rel.length} matched by the rule · expand for raw fields</small></h4>${raw}</div>
      <div class="sx-p"><h4>Evidence and supporting logs</h4><div class="sx-pivs">${pivots.map(([q, n]) => `<button class="sx-btn ${piv === q ? "on" : ""}" data-a="siem-piv" data-v="${esc(q)}">${esc(n)}</button>`).join("")}</div>${pv}</div>
    </div>
  </div>`;
}

// ---------- log search ----------
function logSearch(s) {
  const q = s.lq ?? "", res = q.trim() ? search(V.events, q) : [];
  const ex = ["type:logon_fail", "src:EDR", "act:deny dport:3389", "dip:45.133.12.77", "type:mfa_denied", "src:change"];
  return `<div class="sx-filters"><form data-sf="siem-lq" class="sx-lq"><input id="sxlq" value="${esc(q)}" placeholder="e.g. user:ppatel type:signin_fail   or   powershell" aria-label="Log search"><button class="sx-btn pri">Search</button></form>
    <span class="sx-count">${V.events.length.toLocaleString()} events today · fields: host user sip dip src type act dport eid</span></div>
    <div class="sx-pivs">${ex.map(x => `<button class="sx-btn" data-a="siem-lqx" data-v="${x}">${x}</button>`).join("")}</div>
    ${q.trim() ? `<p class="sx-qline">${res.length} result${res.length === 1 ? "" : "s"}${res.length >= 200 ? " (latest 200 shown)" : ""}</p><table class="sx-t"><thead><tr><th>Time</th><th>Source</th><th>Type</th><th>Host</th><th>User</th><th>Src → Dst</th><th>Event</th></tr></thead><tbody>
      ${res.map(e => `<tr><td class="mono">${fmt(e.t)}</td><td>${esc(e.src)}</td><td class="mono">${esc(e.type)}</td><td class="mono">${esc(e.host || "—")}</td><td class="mono">${esc(e.user || "—")}</td><td class="mono">${esc((e.sip || "") + (e.dip ? " → " + e.dip + (e.dport ? ":" + e.dport : "") : ""))}</td><td>${esc(e.msg)}</td></tr>`).join("")}</tbody></table>` : `<p class="sx-empty">Search today's ${V.events.length.toLocaleString()} log events. Combine words and field filters.</p>`}`;
}

// ---------- actions ----------
function mark(a, patch) { const s = S(); const cur = s.alerts[a.id] || { status: a.status === "Closed" ? "In progress" : a.status === "New" ? "In progress" : a.status, who: a.who, ack: a.ack }; s.alerts[a.id] = { ...cur, ...patch }; }
function grade(a, v, r, esc_) {
  const s = S(), okV = esc_ ? a.truth === "tp" : v === a.truth, okR = esc_ ? a.resp.includes("esc_ir") || a.resp.includes("contain_acct") || a.resp.includes("isolate") : a.resp.includes(r);
  const xp = (okV ? 25 : 0) + (okR ? 15 : 0) + ((s.checks[a.id] || []).length >= 2 ? 5 : 0) + ((s.notes[a.id] || "").length > 20 ? 5 : 0);
  s.alerts[a.id].graded = { ok: okV && okR, v: esc_ ? null : v, r: esc_ ? "esc_ir" : r, xp }; if (xp) addXP(xp, "SOC alert " + a.id);
  const n = Object.values(s.alerts).filter(x => x.graded?.ok).length; if (n >= 1) achieve("soc-first", "First real alert triaged"); if (n >= 5) achieve("soc-five", "Five alerts, five good calls");
}
export function siemAction(act, v, wEl) {
  const s = S(); V ||= view(); const a = V.alerts.find(x => x.id === s.sel);
  const val = (id) => wEl?.querySelector("#" + id)?.value ?? "";
  switch (act) {
    case "siem-tab": s.tab = v; return null;
    case "siem-sev": s.f.sev = s.f.sev.includes(v) ? s.f.sev.filter(x => x !== v) : [...s.f.sev, v]; return null;
    case "siem-sort": s.sort = v; return null;
    case "siem-open": s.sel = v; s.tab = "inv"; return null;
    case "siem-piv": S().piv[a.id] = S().piv[a.id] === v ? null : v; return null;
    case "siem-check": { const c = (s.checks[a.id] ||= []), i = +v; s.checks[a.id] = c.includes(i) ? c.filter(x => x !== i) : [...c, i]; return null; }
    case "siem-note": s.notes[a.id] = val("sxN"); save(); return { t: "Notes saved.", k: "good" };
    case "siem-assign": mark(a, { who: "me", ack: a.ack ?? G.s.min, status: "In progress" }); save(); return { t: `${a.id} assigned to you.`, k: "good" };
    case "siem-escalate": if (a.who !== "me") mark(a, { who: "me", ack: a.ack ?? G.s.min }); s.notes[a.id] ||= val("sxN"); mark(a, { status: "Escalated" }); grade(a, null, null, true); save(); return { t: `${a.id} escalated to Incident Response.`, k: "good" };
    case "siem-close": { const V2 = val("sxV"), R2 = val("sxR"); if (!V2 || !R2) return { t: "Choose a verdict and a response before closing.", k: "bad" };
      if (a.who !== "me") mark(a, { who: "me", ack: a.ack ?? G.s.min }); s.notes[a.id] = val("sxN") || s.notes[a.id] || ""; mark(a, { status: "Closed", closed: G.s.min, verdict: V2 }); grade(a, V2, R2, false); save(); return null; }
    case "siem-lqx": s.lq = v; return null;
  }
  return null;
}
export function siemInput(t) { // live filtering; returns true when the window should re-render
  const s = S();
  if (t.id === "sxq") { s.f.q = t.value; return true; }
  if (t.id === "sxst") { s.f.status = t.value; return true; } if (t.id === "sxwho") { s.f.who = t.value; return true; } if (t.id === "sxrng") { s.f.range = t.value; return true; }
  return false;
}
export function siemSubmit(form) { if (form.dataset.sf === "siem-lq") { S().lq = form.querySelector("#sxlq").value; return true; } return false; }
