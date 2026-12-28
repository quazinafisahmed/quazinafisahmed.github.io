// PATCH & PIXEL — Server Room: server inventory and live monitoring.
// Status is derived from the live game state (e.g. an open 3rd-floor outage ticket really shows the switch down).
// The SERVERS model is the foundation for upcoming Server Room missions (service failures, DNS/DHCP, AD admin).
import { G, esc, fmtTime, save } from "./state.js";

export const SERVERS = [
  { id: "DC01", rack: "R01", ip: "10.20.0.10", os: "Windows Server 2022", roles: ["AD DS", "DNS", "Global Catalog", "PDC emulator (time source)"], cpu: 9, mem: 41, disk: [80, 31], services: ["NTDS", "DNS", "Netlogon", "W32Time", "KDC"] },
  { id: "DC02", rack: "R02", ip: "10.20.0.11", os: "Windows Server 2022", roles: ["AD DS", "DNS", "Global Catalog"], cpu: 6, mem: 37, disk: [80, 29], services: ["NTDS", "DNS", "Netlogon", "W32Time", "KDC"] },
  { id: "DHCP01", rack: "R03", ip: "10.20.0.5", os: "Windows Server 2022", roles: ["DHCP (failover partner: DC02)"], cpu: 3, mem: 22, disk: [60, 18], services: ["DHCPServer"] },
  { id: "FS01", rack: "R04", ip: "10.20.0.30", os: "Windows Server 2022", roles: ["File server (S: drive, department shares)"], cpu: 14, mem: 58, disk: [4000, 2710], services: ["LanmanServer", "DFSR", "CcmExec"] },
  { id: "PRINT01", rack: "R05", ip: "10.20.0.40", os: "Windows Server 2019", roles: ["Print server (3 queues)"], cpu: 4, mem: 30, disk: [120, 22], services: ["Spooler", "LanmanServer"] },
  { id: "SW-3F-01", rack: "R06", ip: "10.20.3.1", os: "Access switch (48-port)", roles: ["3rd floor access + gateway for 10.20.3.0/24", "Uplink: core port 24"], cpu: 11, mem: 19, disk: null, services: [] },
];
const RACK_OF = { "2,2": "R01", "4,2": "R02", "6,2": "R03", "8,2": "R04", "2,5": "R05", "4,5": "R06", "8,5": "R07" };
export const rackAt = (x, y) => RACK_OF[x + "," + y];

const outage = () => G.s.tickets.some(t => t.sid === "switch" && t.st !== "closed" && t.st !== "escalated");
export function status(s) {
  if (s.id === "SW-3F-01" && outage()) return { st: "Down", k: "bad", why: "Uplink (core port 24) has no link. 3rd floor clients can't reach the gateway." };
  if (s.id === "DHCP01" && outage()) return { st: "Warning", k: "warn", why: "No DHCP requests from 10.20.3.0/24 in 10 minutes (scope '3F-VLAN20')." };
  return { st: "Healthy", k: "good", why: "" };
}
function events(s) {
  const o = outage();
  const base = {
    DC01: [["07:00", "Information", "W32Time 37", "Time provider NtpClient is synchronizing from time.nrc.ca (National Research Council Canada)."], ["06:12", "Information", "NTDS 1394", "All problems preventing updates to the Active Directory database have been cleared."]],
    DC02: [["06:15", "Information", "DFSR 4602", "SYSVOL replication with DC01 is healthy."]],
    DHCP01: o ? [["09:58", "Warning", "DHCP-Server 1063", "No requests received for scope 3F-VLAN20 in the last 10 minutes. Check the relay / switch."]] : [["08:01", "Information", "DHCP-Server 1037", "Scope 3F-VLAN20: 186 of 250 addresses in use (74%)."]],
    FS01: [["03:00", "Information", "CcmExec", "CHG-1042 stale-file report completed (scheduled)."], ["02:00", "Information", "Backup 14", "Nightly backup of D:\\Shares succeeded (412 GB)."]],
    PRINT01: [["08:30", "Information", "PrintService 307", "Document printed on 2F-HP-East."]],
    "SW-3F-01": o ? [["09:58", "Critical", "LINK-3-UPDOWN", "Interface Gi1/0/48 (uplink to core), changed state to down."]] : [["07:59", "Notice", "LINK-5-CHANGED", "Interface Gi1/0/12 changed state to up."]],
  };
  return base[s.id] || [];
}
const UI = { sel: "DC01", checked: {} };
export function srvRender() {
  const s = SERVERS.find(x => x.id === UI.sel) || SERVERS[0], st = status(s);
  const list = SERVERS.map(x => { const k = status(x); return `<button class="trow ${x.id === s.id ? "on" : ""}" data-a="srv-sel" data-v="${x.id}"><span class="pill ${k.k === "bad" ? "red" : k.k === "warn" ? "amber" : "green"}">${k.st}</span><span class="mono">${x.rack}</span><b>${x.id}</b><small>${esc(x.roles[0])}</small></button>`; }).join("");
  const chk = UI.checked[s.id];
  const d = `<header><div class="row0"><span class="pill ${st.k === "bad" ? "red" : st.k === "warn" ? "amber" : "green"}">${st.st}</span><span class="mono">${s.ip}</span><span class="muted">Rack ${s.rack}</span></div><h2>${s.id}</h2></header>
   ${st.why ? `<div class="note bad">${esc(st.why)}</div>` : ""}
   <dl class="fields"><div><dt>Operating system</dt><dd>${esc(s.os)}</dd></div><div><dt>Roles</dt><dd>${s.roles.map(esc).join("<br>")}</dd></div><div><dt>CPU</dt><dd>${st.k === "bad" ? "—" : s.cpu + "%"}</dd></div><div><dt>Memory</dt><dd>${st.k === "bad" ? "—" : s.mem + "%"}</dd></div>${s.disk ? `<div><dt>Disk</dt><dd>${s.disk[1]} of ${s.disk[0]} GB used</dd></div>` : ""}</dl>
   ${s.services.length ? `<h4>Services</h4><table class="tbl"><tbody>${s.services.map(n => `<tr><td class="mono">${n}</td><td>Running</td></tr>`).join("")}</tbody></table>` : ""}
   <h4>Recent events</h4><div class="scroll"><table class="tbl"><thead><tr><th>Time</th><th>Level</th><th>Source</th><th>Message</th></tr></thead><tbody>${events(s).map(r => `<tr><td class="mono">${r[0]}</td><td class="${/Warn|Crit/.test(r[1]) ? "flagv" : ""}">${r[1]}</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td></tr>`).join("")}</tbody></table></div>
   <div class="row"><button class="btn" data-a="srv-check">Run health check</button>${chk ? `<span class="muted small">Last run ${chk.at}</span>` : ""}</div>
   ${chk ? `<table class="res">${chk.rows.map(([n, ok]) => `<tr><td>${esc(n)}</td><td class="num ${ok ? "" : "flagv"}">${ok ? "Passed" : "Failed"}</td></tr>`).join("")}</table>` : ""}`;
  return `<div class="hl2"><aside><div class="panel hint" style="margin:0"><b>Server Room monitoring</b><br><small>Read-only for now. Server missions arrive in a later update and will change this state.</small></div><div class="tlist" data-keep-scroll>${list}</div></aside><section class="tdet" data-keep-scroll>${d}</section></div>`;
}
export function srvAction(a, v) {
  if (a === "srv-sel") { UI.sel = v; return null; }
  if (a === "srv-check") {
    const s = SERVERS.find(x => x.id === UI.sel), o = outage();
    const rows = s.id.startsWith("DC") ? [["Connectivity (ping, LDAP 389, Kerberos 88)", true], ["DNS: resolve northstar.local SRV records", true], ["SYSVOL / NETLOGON shares", true], ["Replication with partner DC", true], ["Time source reachable (time.nrc.ca)", true]]
      : s.id === "DHCP01" ? [["DHCP service running", true], ["Failover partner (DC02) in sync", true], ["Requests seen from every scope", !o]]
      : s.id === "SW-3F-01" ? [["Management interface reachable", !o], ["Uplink Gi1/0/48 up", !o], ["Spanning tree stable", true]]
      : [["Connectivity", true], ["Services running", true], ["Free disk above 15%", s.disk ? (1 - s.disk[1] / s.disk[0]) > .15 : true]];
    UI.checked[s.id] = { at: fmtTime(G.s.min), rows };
    return { t: rows.every(r => r[1]) ? `${s.id}: all checks passed.` : `${s.id}: ${rows.filter(r => !r[1]).length} check(s) failed.`, k: rows.every(r => r[1]) ? "good" : "bad" };
  }
  return null;
}
export function rackInfo(x, y) {
  const r = rackAt(x, y); if (!r) return null;
  if (r === "R07") return ["Rack R07: backup appliance. Nightly backup succeeded at 02:00 (412 GB)."];
  const s = SERVERS.find(q => q.rack === r), st = status(s);
  return [`Rack ${r}: ${s.id} (${s.roles[0]}). Status: ${st.st}.${st.why ? " " + st.why : ""}`, "The KVM console cart has the full Server Manager view."];
}
