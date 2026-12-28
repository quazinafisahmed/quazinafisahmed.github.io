// PATCH & PIXEL — simulated machine state and command interpreters (CMD + PowerShell).
// Nothing here touches the real computer. Every output is computed from the scenario's machine state,
// and every change the player makes (DNS, services, AD, files…) mutates that state, so later commands agree.

/** @typedef {{cable:boolean,dhcp:boolean,lease:boolean,ip:string,mask:string,gw:string,dnsAuto:boolean,dnsManual:string[],mac:string,enabled:boolean}} Nic */

const CORP_DNS = ["10.20.0.10", "10.20.0.11"], PUBLIC_DNS = ["8.8.8.8", "1.1.1.1", "9.9.9.9"];
export const HOSTS = {
  "dc01.northstar.local": "10.20.0.10", "dc02.northstar.local": "10.20.0.11", "intranet.northstar.local": "10.20.0.20", "fs01.northstar.local": "10.20.0.30",
  "print01.northstar.local": "10.20.0.40", "outlook.office365.com": "52.96.88.130", "teams.microsoft.com": "52.113.194.132",
  "google.com": "142.250.72.14", "www.google.com": "142.250.72.14", "microsoft.com": "20.70.246.20", "vpn.northstar.com": "203.0.113.25",
};
const DEF_SERVICES = { Spooler: "Running", Dnscache: "Running", Dhcp: "Running", W32Time: "Running", WinDefend: "Running", wuauserv: "Running", WSearch: "Running", LanmanWorkstation: "Running", RasMan: "Running", BITS: "Running" };
const SVC_NAMES = { Spooler: "Print Spooler", Dnscache: "DNS Client", Dhcp: "DHCP Client", W32Time: "Windows Time", WinDefend: "Microsoft Defender Antivirus Service", wuauserv: "Windows Update", WSearch: "Windows Search", LanmanWorkstation: "Workstation", RasMan: "Remote Access Connection Manager", BITS: "Background Intelligent Transfer Service" };
const DEF_PROCS = [["explorer", 2, 140], ["OUTLOOK", 3, 420], ["chrome", 6, 690], ["ms-teams", 4, 510], ["MsMpEng", 1, 190], ["OneDrive", 0, 80], ["svchost", 1, 60], ["SearchIndexer", 1, 70]];

const clone = (o) => JSON.parse(JSON.stringify(o));
function deepMerge(t, s) { for (const [k, v] of Object.entries(s || {})) { if (v && typeof v === "object" && !Array.isArray(v) && t[k] && typeof t[k] === "object" && !Array.isArray(t[k])) deepMerge(t[k], v); else t[k] = clone(v); } return t; }

export function makeEnv(sc) {
  const seed = [...sc.host].reduce((a, c) => a + c.charCodeAt(0), 0), u = sc.user;
  const e = {
    host: sc.host, user: u.sam, seed, offsite: false, floorDown: false, isolated: false,
    nic: { cable: true, enabled: true, dhcp: true, lease: true, ip: "10.20.3." + (20 + (seed % 200)), mask: "255.255.255.0", gw: "10.20.3.1", dnsAuto: true, dnsManual: [], mac: "00-15-5D-" + (seed % 90 + 10) + "-9C-" + (seed % 70 + 20) },
    os: "Windows 11 Pro 23H2 (build 22631)", ram: "16 GB", model: "Latitude 7440",
    services: { ...DEF_SERVICES }, procs: DEF_PROCS.map(([n, cpu, mem]) => ({ n, cpu, mem })),
    events: [], conns: [], disk: { total: 256, free: 118, temp: 3.1 }, clock: { skewDays: 0 },
    printers: ["\\\\print01\\2F-HP-East"],
    outlook: { profiles: [{ n: "Outlook", ost: "4.1 GB", bad: false }], def: "Outlook" },
    teams: { cacheBad: false, cacheFiles: ["IndexedDB", "Local Storage", "Cache", "GPUCache"] },
    vpn: { expired: false, cert: "2027-08-01" },
    defender: { history: [], lastFull: "3 days ago", fullDone: false },
    sw: ["Microsoft 365 Apps for enterprise", "Microsoft Teams", "Google Chrome", "Adobe Acrobat Reader", "Cisco Secure Client (VPN)"],
    ad: { name: u.name, sam: u.sam, emp: u.emp, dept: u.dept, title: u.title, enabled: true, locked: false, pwdExpired: false, badPwd: 0, lastBad: "—",
      pwdLastSet: "23 days ago", mustChange: false, groups: ["Domain Users", "GRP-" + u.dept.split(" ")[0] + "-RW", "VPN-Users"], licenses: ["M365 E3"], note: "",
      signins: [{ t: "08:" + (10 + seed % 40), ip: "10.20.3." + (20 + (seed % 200)), loc: "Halifax, CA", app: "Windows sign-in", ok: true }], revoked: false, pwdReset: false },
    mail: { reported: false }, replies: [], files: {},
  };
  deepMerge(e, sc.env);
  return e;
}

// ---------- derived state ----------
export const netState = (e) => e.isolated ? "isolated" : !e.nic.cable || !e.nic.enabled ? "down" : e.nic.dhcp && !e.nic.lease ? "apipa" : e.floorDown ? "gwdown" : "ok";
export function effIP(e) {
  const s = netState(e);
  if (s === "down" || s === "isolated") return { ip: "", mask: "", gw: "" };
  if (s === "apipa") return { ip: "169.254." + (e.seed % 200 + 20) + "." + (e.seed % 90 + 5), mask: "255.255.0.0", gw: "" };
  if (e.offsite) return { ip: "172.16.44." + (e.seed % 200 + 20), mask: "255.255.255.0", gw: "172.16.44.1" };
  return { ip: e.nic.ip, mask: e.nic.mask, gw: e.nic.gw };
}
export const effDNS = (e) => netState(e) === "apipa" ? [] : e.nic.dnsAuto ? (e.offsite ? ["172.16.44.1"] : CORP_DNS) : e.nic.dnsManual.filter(Boolean);
const dnsWorks = (e, srv) => CORP_DNS.includes(srv) ? !e.offsite : PUBLIC_DNS.includes(srv) || (e.offsite && srv === "172.16.44.1");
export function resolve(e, name) {
  let n = name.toLowerCase().replace(/\.$/, "");
  if (/^\d+\.\d+\.\d+\.\d+$/.test(n)) return { ip: n };
  if (n === "localhost") return { ip: "127.0.0.1", fq: "localhost" };
  const s = netState(e); if (s !== "ok" && s !== "gwdown") return { err: "nonet" };
  if (s === "gwdown") return { err: "timeout" };
  const servers = effDNS(e), good = servers.filter(x => dnsWorks(e, x));
  if (!good.length) return { err: "timeout", server: servers[0] };
  if (!n.includes(".")) n += ".northstar.local";
  const internal = n.endsWith("northstar.local");
  if (internal && !good.some(x => CORP_DNS.includes(x))) return { err: "nx", server: good[0] };
  return HOSTS[n] ? { ip: HOSTS[n], fq: n, server: good[0] } : { err: "nx", server: good[0] };
}
export function reach(e, ip) {
  if (ip.startsWith("127.")) return "ok";
  const s = netState(e), me = effIP(e);
  if (s === "down" || s === "isolated") return "fail";
  if (ip === me.ip) return "ok";
  if (s === "apipa") return ip.startsWith("169.254") ? "ok" : "unreach";
  if (s === "gwdown") return "timeout";
  if (e.offsite && ip.startsWith("10.20.")) return "timeout";
  if (e.nic.mask !== "255.255.255.0" && !e.offsite && ip !== e.nic.gw && !ip.startsWith("10.20.3.")) return "timeout";
  return "ok";
}
export const dnsOk = (e) => { const r = resolve(e, "intranet.northstar.local"); return !r.err; };
export const internetOk = (e) => { const r = resolve(e, "google.com"); return !r.err && reach(e, r.ip) === "ok"; };

// ---------- shared outputs ----------
const pad = (s, n) => (String(s) + " ".repeat(n)).slice(0, n);
function ipconfig(e, all) {
  const s = netState(e), ip = effIP(e), dns = effDNS(e);
  let o = "\nWindows IP Configuration\n\n";
  if (all) o += `   Host Name . . . . . . . . . . . . : ${e.host}\n   Primary Dns Suffix  . . . . . . . : northstar.local\n   Node Type . . . . . . . . . . . . : Hybrid\n\n`;
  o += "Ethernet adapter Ethernet:\n\n";
  if (s === "down" || s === "isolated") return o + `   Media State . . . . . . . . . . . : Media disconnected\n   Connection-specific DNS Suffix  . :\n` + (all ? `   Description . . . . . . . . . . . : Intel(R) Ethernet Connection I219-LM\n   Physical Address. . . . . . . . . : ${e.nic.mac}\n   DHCP Enabled. . . . . . . . . . . : ${e.nic.dhcp ? "Yes" : "No"}\n` : "") + (s === "isolated" ? "\n   (Adapter blocked by Microsoft Defender network isolation)\n" : "");
  o += `   Connection-specific DNS Suffix  . : ${s === "apipa" ? "" : e.offsite ? "hotelguest.net" : "northstar.local"}\n`;
  if (all) o += `   Description . . . . . . . . . . . : Intel(R) Ethernet Connection I219-LM\n   Physical Address. . . . . . . . . : ${e.nic.mac}\n   DHCP Enabled. . . . . . . . . . . : ${e.nic.dhcp ? "Yes" : "No"}\n   Autoconfiguration Enabled . . . . : Yes\n`;
  o += `   ${s === "apipa" ? "Autoconfiguration IPv4 Address. ." : "IPv4 Address. . . . . . . . . . ."} : ${ip.ip}${all && s !== "apipa" ? "(Preferred)" : ""}\n   Subnet Mask . . . . . . . . . . . : ${ip.mask}\n   Default Gateway . . . . . . . . . : ${ip.gw}\n`;
  if (all) {
    if (e.nic.dhcp && s !== "apipa") o += `   DHCP Server . . . . . . . . . . . : ${e.offsite ? "172.16.44.1" : "10.20.0.5"}\n   Lease Obtained. . . . . . . . . . : Thursday, December 10, 2026 8:31:02 AM\n   Lease Expires . . . . . . . . . . : Friday, December 11, 2026 8:31:02 AM\n`;
    o += `   DNS Servers . . . . . . . . . . . : ${dns[0] || ""}\n${dns.slice(1).map(d => " ".repeat(39) + d + "\n").join("")}   NetBIOS over Tcpip. . . . . . . . : Enabled\n`;
  }
  return o;
}
function ping(e, t, n = 4) {
  const r = resolve(e, t), s = netState(e);
  if (s === "down" || s === "isolated") { if (r.ip && r.ip.startsWith("127.")) return pingOut(e, r, "ok", n); return "PING: transmit failed. General failure."; }
  if (r.err) return `Ping request could not find host ${t}. Please check the name and try again.`;
  return pingOut(e, r, reach(e, r.ip), n);
}
function pingOut(e, r, st, n) {
  const name = r.fq ? `${r.fq} [${r.ip}]` : r.ip, me = effIP(e).ip || "0.0.0.0", local = r.ip.startsWith("10.") || r.ip.startsWith("127.") || r.ip.startsWith("169.254") || r.ip.startsWith("172.16");
  let o = `\nPinging ${name} with 32 bytes of data:\n`;
  for (let i = 0; i < n; i++) o += st === "ok" ? `Reply from ${r.ip}: bytes=32 time${local ? "<1ms" : "=" + (14 + i * 3) + "ms"} TTL=${local ? 128 : 116}\n` : st === "unreach" ? `Reply from ${me}: Destination host unreachable.\n` : "Request timed out.\n";
  const rec = st === "timeout" ? 0 : n;
  return o + `\nPing statistics for ${r.ip}:\n    Packets: Sent = ${n}, Received = ${rec}, Lost = ${n - rec} (${Math.round((n - rec) / n * 100)}% loss),` + (st === "ok" ? `\nApproximate round trip times in milli-seconds:\n    Minimum = ${local ? 0 : 14}ms, Maximum = ${local ? 1 : 23}ms, Average = ${local ? 0 : 18}ms` : "");
}
function tracert(e, t) {
  const r = resolve(e, t), s = netState(e);
  if (s === "down" || s === "isolated") return "Unable to contact IP driver. General failure.";
  if (r.err) return `Unable to resolve target system name ${t}.`;
  const gw = effIP(e).gw;
  let o = `\nTracing route to ${r.fq || r.ip} [${r.ip}]\nover a maximum of 30 hops:\n\n`;
  const st = reach(e, r.ip);
  if (st !== "ok") return o + (s === "apipa" ? `  1  ${effIP(e).ip}  reports: Destination host unreachable.\n` : "  1     *        *        *     Request timed out.\n  2     *        *        *     Request timed out.\n  3     *        *        *     Request timed out.\n") + "\nTrace complete.";
  o += `  1    <1 ms    <1 ms    <1 ms  ${gw}\n`;
  if (r.ip.startsWith("10.20.0")) return o + `  2    <1 ms    <1 ms    <1 ms  ${r.fq || r.ip} [${r.ip}]\n\nTrace complete.`;
  return o + `  2     2 ms     1 ms     2 ms  10.20.255.1\n  3     3 ms     2 ms     3 ms  fw01.northstar.local [10.20.255.254]\n  4    11 ms     9 ms    10 ms  isp-gw.example.net [198.51.100.1]\n  5    15 ms    14 ms    16 ms  ${r.fq || r.ip} [${r.ip}]\n\nTrace complete.`;
}
function nslookup(e, t, srvArg) {
  const s = netState(e);
  if (s === "down" || s === "isolated" || s === "apipa") return "*** Can't find server address for '': No such host is known.\nDefault Server:  UnKnown\nAddress:  0.0.0.0\n";
  const servers = effDNS(e), srv = srvArg || servers[0] || "0.0.0.0";
  const name = CORP_DNS.includes(srv) ? (srv === "10.20.0.10" ? "dc01.northstar.local" : "dc02.northstar.local") : PUBLIC_DNS.includes(srv) ? (srv === "8.8.8.8" ? "dns.google" : "public-dns") : "UnKnown";
  const head = `Server:  ${name}\nAddress:  ${srv}\n`;
  if (!t) return head + "> (interactive mode is not simulated; use nslookup <name>)";
  if (s === "gwdown" || !dnsWorks(e, srv)) return `DNS request timed out.\n    timeout was 2 seconds.\n${head}\nDNS request timed out.\n    timeout was 2 seconds.\n*** Request to ${name} timed-out`;
  let n = t.toLowerCase(); if (!n.includes(".") && !/^\d/.test(n)) n += ".northstar.local";
  const internal = n.endsWith("northstar.local");
  if ((internal && !CORP_DNS.includes(srv)) || !HOSTS[n]) return `${head}\n*** ${name} can't find ${t}: Non-existent domain`;
  return `${head}\n${internal || CORP_DNS.includes(srv) ? "" : "Non-authoritative answer:\n"}Name:    ${n}\nAddress:  ${HOSTS[n]}`;
}
function events(e, log, n = 5) {
  const L = { system: "System", application: "Application", security: "Security" }[(log || "").toLowerCase()];
  if (!L) return null;
  return eventRows(e, L).slice(0, n);
}
export function eventRows(e, L) {
  const filler = { System: [{ id: 7036, src: "Service Control Manager", lvl: "Information", t: "08:01", msg: "The Windows Update service entered the running state." }, { id: 6005, src: "EventLog", lvl: "Information", t: "07:59", msg: "The Event log service was started." }],
    Application: [{ id: 1001, src: "Windows Error Reporting", lvl: "Information", t: "07:40", msg: "Fault bucket, type 0. Event Name: StoreAgentScanForUpdatesFailure0." }],
    Security: [{ id: 4624, src: "Microsoft-Windows-Security-Auditing", lvl: "Audit Success", t: "08:12", msg: `An account was successfully logged on. Account Name: ${e.user}. Logon Type: 2.` }] };
  return e.events.filter(x => x.log === L).concat(filler[L]);
}
function adUserText(e, props) {
  const a = e.ad;
  let o = `\nDistinguishedName : CN=${a.name},OU=${a.dept},OU=Users,DC=northstar,DC=local\nEnabled           : ${a.enabled ? "True" : "False"}\nGivenName         : ${a.name.split(" ")[0]}\nName              : ${a.name}\nObjectClass       : user\nSamAccountName    : ${a.sam}\nSurname           : ${a.name.split(" ").slice(1).join(" ")}\nUserPrincipalName : ${a.sam}@northstar.com\n`;
  if (props) o += `Department        : ${a.dept}\nTitle             : ${a.title}\nEmployeeID        : ${a.emp}\nLockedOut         : ${a.locked ? "True" : "False"}\nPasswordExpired   : ${a.pwdExpired ? "True" : "False"}\nPasswordLastSet   : ${a.pwdLastSet}\nBadLogonCount     : ${a.badPwd}\nLastBadPasswordAttempt : ${a.lastBad}\nLastLogonDate     : ${a.signins[0] ? a.signins[0].t + " from " + a.signins[0].ip : "—"}\nMemberOf          : {${a.groups.map(g => "CN=" + g).join(", ")}}\n${a.note ? "info              : " + a.note + "\n" : ""}`;
  return o;
}

// ---------- tokenizer & params ----------
function tokens(line) { const out = []; line.replace(/"([^"]*)"|'([^']*)'|(\S+)/g, (m, a, b, c) => { out.push(a ?? b ?? c); }); return out; }
function params(tk) { const p = { _: [] }; for (let i = 1; i < tk.length; i++) { const t = tk[i]; if (/^-[A-Za-z]/.test(t)) { const k = t.slice(1).toLowerCase(); const v = tk[i + 1] && !/^-[A-Za-z]/.test(tk[i + 1]) ? tk[++i] : true; p[k] = v; } else p._.push(t); } return p; }

export const CMD_LIST = ["ipconfig", "ping", "tracert", "nslookup", "hostname", "whoami", "netstat", "arp", "systeminfo", "net", "w32tm", "certutil", "gpupdate", "shutdown", "cleanmgr", "cls", "help", "powershell", "exit"];
export const PS_LIST = ["Get-Service", "Start-Service", "Stop-Service", "Restart-Service", "Get-Process", "Stop-Process", "Get-ComputerInfo", "Get-NetIPConfiguration", "Get-NetAdapter", "Get-DnsClientServerAddress", "Set-DnsClientServerAddress", "Clear-DnsClientCache", "Test-NetConnection", "Get-EventLog", "Get-LocalUser", "Get-Printer", "Add-Printer", "Remove-Item", "Get-ChildItem", "Start-MpScan", "Get-MpThreatDetection", "Get-ADUser", "Unlock-ADAccount", "Set-ADAccountPassword", "Get-ADGroupMember", "Add-ADGroupMember", "Remove-ADGroupMember", "Clear-Host", "Get-Help", "ipconfig", "ping", "nslookup", "tracert", "hostname", "whoami", "netstat", "w32tm", "certutil", "gpupdate"];
export const PARAMS = { "Get-Service": ["-Name"], "Restart-Service": ["-Name"], "Start-Service": ["-Name"], "Stop-Service": ["-Name"], "Get-Process": ["-Name"], "Stop-Process": ["-Name", "-Force"], "Set-DnsClientServerAddress": ["-InterfaceAlias", "-ServerAddresses", "-ResetServerAddresses"], "Get-DnsClientServerAddress": ["-InterfaceAlias"], "Test-NetConnection": ["-ComputerName", "-Port"], "Get-EventLog": ["-LogName", "-Newest", "-EntryType"], "Add-Printer": ["-ConnectionName"], "Remove-Item": ["-Path", "-Recurse", "-Force"], "Get-ChildItem": ["-Path"], "Start-MpScan": ["-ScanType"], "Get-ADUser": ["-Identity", "-Properties"], "Unlock-ADAccount": ["-Identity"], "Set-ADAccountPassword": ["-Identity", "-Reset", "-NewPassword"], "Get-ADGroupMember": ["-Identity"], "Add-ADGroupMember": ["-Identity", "-Members"], "Remove-ADGroupMember": ["-Identity", "-Members"] };
export function complete(line, ps) {
  const tk = line.split(" "), last = tk[tk.length - 1];
  if (tk.length === 1) { const m = (ps ? PS_LIST : CMD_LIST).filter(c => c.toLowerCase().startsWith(last.toLowerCase())); return m.length ? m : null; }
  const cmd = (ps ? PS_LIST : CMD_LIST).find(c => c.toLowerCase() === tk[0].toLowerCase());
  if (last.startsWith("-") && cmd && PARAMS[cmd]) return PARAMS[cmd].filter(p => p.toLowerCase().startsWith(last.toLowerCase()));
  const words = ["intranet.northstar.local", "dc01.northstar.local", "fs01", "print01", "google.com", "Spooler", "Ethernet", "System", "Application", "Security", "FullScan", "QuickScan", "/all", "/renew", "/release", "/flushdns", "/resync"];
  const m = words.filter(w => last && w.toLowerCase().startsWith(last.toLowerCase())); return m.length ? m : null;
}

// ---------- interpreter ----------
// returns { out, tags:[], act?:{id, fn:(env)=>msg} , cls?, needLevel? }
export function run(e, line, ctx) {
  const raw = line.trim(); if (!raw) return { out: "" };
  const tk = tokens(raw), c0 = tk[0].toLowerCase(), p = params(tk), ps = ctx.ps, lo = raw.toLowerCase();
  const R = (out, tags = [], act) => ({ out, tags, act });
  const noTarget = !ctx.remote;
  // ---- shared native tools ----
  if (c0 === "help" || c0 === "get-help") return R(ps ? "PowerShell cmdlets in this simulation:\n  " + PS_LIST.filter(x => x.includes("-")).join("\n  ") + "\n\nNative tools (ipconfig, ping, nslookup, tracert…) also work here.\nTab completes commands and parameters. Up/Down recalls history." : "Commands in this simulation:\n  ipconfig [/all | /release | /renew | /flushdns]\n  ping <host> [-n count]\n  tracert <host>\n  nslookup <name> [server]\n  hostname, whoami, netstat [-ano], arp -a, systeminfo\n  net start|stop <service>\n  w32tm /resync\n  certutil -pulse\n  gpupdate /force\n  shutdown /r /t 0\n  cleanmgr\n  cls\n\nTab completes. Up/Down recalls history. Type powershell for cmdlets.");
  if (c0 === "cls" || c0 === "clear-host" || c0 === "clear") return { cls: true };
  if (c0 === "ipconfig") {
    if (p._[0] === undefined && Object.keys(p).length === 1) return R(ipconfig(e, false), ["ipconfig"]);
    const sw = (p._[0] || "").toLowerCase();
    if (sw === "/all") return R(ipconfig(e, true), ["ipall"]);
    if (sw === "/release") { if (netState(e) === "down") return R("An error occurred while releasing interface Ethernet : The media is disconnected."); return R("\nWindows IP Configuration\n\nEthernet adapter Ethernet:\n   IPv4 Address released.", ["release"], { id: "dhcp_release", fn: (x) => { x.nic.released = true; return ""; } }); }
    if (sw === "/renew") {
      if (netState(e) === "down" || netState(e) === "isolated") return R("An error occurred while renewing interface Ethernet : The media is disconnected.", ["renew"], { id: "dhcp_renew_fail", fn: () => "" });
      if (!e.nic.dhcp) return R("The operation failed as no adapter is in the state permissible for this operation. (DHCP is not enabled on Ethernet.)");
      if (e.floorDown) return R("An error occurred while renewing interface Ethernet : unable to contact your DHCP server. Request has timed out.", ["renew"]);
      return { out: null, tags: ["renew"], act: { id: "dhcp_renew", fn: (x) => { x.nic.lease = true; x.nic.released = false; return ""; } }, after: (x) => ipconfig(x, false) };
    }
    if (sw === "/flushdns") return R("\nWindows IP Configuration\n\nSuccessfully flushed the DNS Resolver Cache.", ["flushdns"], { id: "flush_dns", fn: () => "" });
    return R(`Error: unrecognized or incomplete command line.\n\nUSAGE:\n    ipconfig [/all | /release | /renew | /flushdns]`);
  }
  if (c0 === "ping") {
    const h = p._[0]; if (!h) return R("\nUsage: ping [-n count] target_name\n\nOptions:\n    -n count       Number of echo requests to send.");
    const r = resolve(e, h), tags = ["ping", /^\d/.test(h) ? (h.startsWith("127.") ? "ping-loop" : h === effIP(e).gw || h === "10.20.3.1" ? "ping-gw" : h.startsWith("10.") ? "ping-ip-int" : "ping-ip-ext") : "ping-name"];
    return R(ping(e, h, Math.min(10, +p.n || 4)), tags);
  }
  if (c0 === "tracert") { if (!p._[0]) return R("\nUsage: tracert [-d] target_name"); return R(tracert(e, p._[0]), ["tracert"]); }
  if (c0 === "nslookup") return R(nslookup(e, p._[0], p._[1]), ["nslookup"]);
  if (c0 === "hostname") return R(e.host);
  if (c0 === "whoami") return R(noTarget ? "northstar\\" + ctx.me : "northstar\\admin-" + ctx.me + "   (remote session on " + e.host + ")");
  if (c0 === "netstat") { const ip = effIP(e).ip; const base = netState(e) === "ok" ? [{ p: "TCP", l: ip + ":49702", r: "52.96.88.130:443", s: "ESTABLISHED", pid: 4412 }, { p: "TCP", l: ip + ":49710", r: "10.20.0.30:445", s: "ESTABLISHED", pid: 4 }] : []; return R("\nActive Connections\n\n  Proto  Local Address          Foreign Address        State           PID\n" + base.concat(e.conns).map(x => `  ${pad(x.p, 6)} ${pad(x.l, 22)} ${pad(x.r, 22)} ${pad(x.s, 15)} ${x.pid || 1200}`).join("\n"), ["netstat"]); }
  if (c0 === "arp") { if (!/-a/.test(lo)) return R("Usage: arp -a"); const ip = effIP(e); return R(netState(e) !== "ok" ? "No ARP Entries Found." : `\nInterface: ${ip.ip} --- 0x6\n  Internet Address      Physical Address      Type\n  ${pad(ip.gw, 21)} 00-1a-2b-3c-4d-01     dynamic\n  10.20.3.255           ff-ff-ff-ff-ff-ff     static\n  224.0.0.22            01-00-5e-00-00-16     static`, ["arp"]); }
  if (c0 === "systeminfo") return R(`\nHost Name:                 ${e.host}\nOS Name:                   Microsoft ${e.os}\nSystem Manufacturer:       Dell Inc.\nSystem Model:              ${e.model}\nTotal Physical Memory:     ${e.ram}\nAvailable Physical Memory: ${e.lowMem ? "0.4 GB" : "7.2 GB"}\nSystem Locale:             en-ca;English (Canada)\nTime Zone:                 (UTC-04:00) Atlantic Time (Canada)\nSystem Clock:              ${e.clock.skewDays ? "2026-11-30 06:12 (differs from DC01 by " + e.clock.skewDays + " days)" : "2026-12-10 (in sync with DC01)"}\nDomain:                    northstar.local\nLogon Server:              \\\\DC01\nHotfix(s):                 3 Hotfix(s) Installed.`, ["sysinfo"]);
  if (c0 === "w32tm") { if (!/\/resync/.test(lo)) return R("Usage: w32tm /resync"); if (netState(e) !== "ok") return R("Sending resync command to local computer\nThe computer did not resync because no time data was available."); return R("Sending resync command to local computer\nThe command completed successfully.", ["resync"], { id: "sync_time", fn: (x) => { x.clock.skewDays = 0; return ""; } }); }
  if (c0 === "certutil") { if (!/-pulse/.test(lo)) return R("CertUtil: Unknown arg. Try certutil -pulse to trigger certificate autoenrollment."); if (netState(e) !== "ok" || e.offsite) return R("CertUtil: -pulse command FAILED: 0x800706ba (The RPC server is unavailable.)"); return R("CertUtil: -pulse command completed successfully.\nAutoenrollment requested a new 'Northstar VPN Device' certificate.", ["pulse"], { id: "vpn_renew", fn: (x) => { x.vpn.expired = false; x.vpn.cert = "2027-12-10"; return ""; } }); }
  if (c0 === "gpupdate") return R("Updating policy...\n\nComputer Policy update has completed successfully.\nUser Policy update has completed successfully.", ["gpupdate"], { id: "gpupdate", fn: () => "" });
  if (c0 === "shutdown") { if (!/\/r/.test(lo)) return R("Usage: shutdown /r /t 0   (restart)"); return R(`Restart request sent to ${e.host}. It's back online a minute later.`, ["reboot"], { id: "reboot", fn: () => "" }); }
  if (c0 === "cleanmgr") return R("Disk Cleanup is a graphical tool. Open Settings > System > Storage on the remote PC.");
  if (c0 === "net") {
    const verb = (p._[0] || "").toLowerCase(), svc = p._.slice(1).join(" ");
    if (!["start", "stop"].includes(verb) || !svc) return R("The syntax of this command is:\n\nNET START | STOP <service>");
    const k = svcKey(e, svc); if (!k) return R("The service name is invalid.\n\nMore help is available by typing NET HELPMSG 2185.");
    if (verb === "start") return e.services[k] === "Running" ? R("The requested service has already been started.") : R(`The ${SVC_NAMES[k]} service is starting.\nThe ${SVC_NAMES[k]} service was started successfully.`, ["services"], { id: "svc_start:" + k, fn: (x) => { x.services[k] = "Running"; return ""; } });
    return R(`The ${SVC_NAMES[k]} service was stopped successfully.`, ["services"], { id: "svc_stop:" + k, fn: (x) => { x.services[k] = "Stopped"; return ""; } });
  }
  if (c0 === "powershell" && !ps) return { out: "Use the PowerShell app on the desktop for cmdlets.", tags: [] };
  if (c0 === "exit") return R("");
  if (!ps) return R(`'${tk[0]}' is not recognized as an internal or external command,\noperable program or batch file.`);

  // ---- PowerShell cmdlets ----
  const cmd = PS_LIST.find(x => x.toLowerCase() === c0);
  const need = (k, label) => p[k.toLowerCase()] === undefined || p[k.toLowerCase()] === true ? `${cmd} : Cannot process command because of one or more missing mandatory parameters: ${label || k}.\n    + CategoryInfo          : InvalidArgument: (:) [${cmd}], ParameterBindingException` : null;
  const adGate = () => ctx.level < 2 ? `${cmd} : The term '${cmd}' is not recognized. The ActiveDirectory module (RSAT) unlocks at Junior Helpdesk Technician. Use the AD Users and Computers console for now.` : null;
  const findUser = (id) => { const u = ctx.findUser(id); return u; };
  switch (c0) {
    case "get-service": {
      const n = p.name !== undefined ? p.name : p._[0];
      const rows = Object.entries(e.services).filter(([k]) => !n || k.toLowerCase() === String(n).toLowerCase() || SVC_NAMES[k].toLowerCase() === String(n).toLowerCase());
      if (!rows.length) return R(`Get-Service : Cannot find any service with service name '${n}'.\n    + CategoryInfo          : ObjectNotFound: (${n}:String) [Get-Service], ServiceCommandException`);
      return R("\nStatus   Name               DisplayName\n------   ----               -----------\n" + rows.map(([k, v]) => `${pad(v, 8)} ${pad(k, 18)} ${SVC_NAMES[k]}`).join("\n"), ["services"]);
    }
    case "start-service": case "restart-service": case "stop-service": {
      const n = p.name !== undefined ? p.name : p._[0]; if (!n || n === true) return R(need("Name"));
      const k = svcKey(e, n); if (!k) return R(`${cmd} : Cannot find any service with service name '${n}'.`);
      if (c0 === "stop-service") return R("", ["services"], { id: "svc_stop:" + k, fn: (x) => { x.services[k] = "Stopped"; return ""; } });
      return R(c0 === "restart-service" ? `WARNING: Waiting for service '${SVC_NAMES[k]} (${k})' to start...` : "", ["services"], { id: "svc_start:" + k, fn: (x) => { x.services[k] = "Running"; return ""; } });
    }
    case "get-process": { const n = p.name || p._[0]; const L = e.procs.filter(x => !n || x.n.toLowerCase() === String(n).toLowerCase()); if (n && !L.length) return R(`Get-Process : Cannot find a process with the name "${n}". Verify the process name and call the cmdlet again.`); return R("\n Handles  NPM(K)    WS(MB)   CPU(%)  ProcessName\n -------  ------    ------   ------  -----------\n" + [...L].sort((a, b) => b.cpu - a.cpu).map(x => `   ${pad(200 + x.mem % 900, 6)} ${pad(20 + x.cpu, 9)} ${pad(x.mem, 8)} ${pad(x.cpu, 7)} ${x.n}`).join("\n"), ["procs"]); }
    case "stop-process": { const n = p.name || p._[0]; if (!n || n === true) return R(need("Name")); const pr = e.procs.find(x => x.n.toLowerCase() === String(n).toLowerCase()); if (!pr) return R(`Stop-Process : Cannot find a process with the name "${n}".`); return R("", ["procs"], { id: "kill:" + pr.n, fn: (x) => { x.procs = x.procs.filter(q => q.n !== pr.n); return ""; } }); }
    case "get-computerinfo": return R(`\nCsName                  : ${e.host}\nWindowsProductName      : Windows 11 Pro\nOsVersion               : 10.0.22631\nCsModel                 : ${e.model}\nOsTotalVisibleMemorySize: ${e.ram}\nCsDomain                : northstar.local\nOsLocalDateTime         : ${e.clock.skewDays ? "2026-11-30 06:12 (" + e.clock.skewDays + " days behind DC01)" : "2026-12-10"}\nOsLastBootUpTime        : 2026-12-09 07:58\nLogicalDisk C: Size     : ${e.disk.total} GB\nLogicalDisk C: Free     : ${e.disk.free} GB${e.disk.free < 5 ? "   <-- critically low" : ""}`, ["sysinfo", "storage"]);
    case "get-netipconfiguration": { const ip = effIP(e), s = netState(e); return R(s === "down" || s === "isolated" ? "\nInterfaceAlias       : Ethernet\nInterfaceDescription : Intel(R) Ethernet Connection I219-LM\nNetAdapter.Status    : Disconnected" : `\nInterfaceAlias       : Ethernet\nInterfaceIndex       : 6\nInterfaceDescription : Intel(R) Ethernet Connection I219-LM\nNetProfile.Name      : ${s === "apipa" ? "Unidentified network" : e.offsite ? "hotelguest" : "northstar.local"}\nIPv4Address          : ${ip.ip}\nIPv4DefaultGateway   : ${ip.gw}\nDNSServer            : ${effDNS(e).join(", ")}`, ["ipall", "dnsclient"]); }
    case "get-netadapter": { const s = netState(e); return R(`\nName       InterfaceDescription                 ifIndex Status       MacAddress         LinkSpeed\n----       --------------------                 ------- ------       ----------         ---------\nEthernet   Intel(R) Ethernet Connection I219-LM       6 ${pad(s === "down" ? (e.nic.enabled ? "Disconnected" : "Disabled") : s === "isolated" ? "Blocked" : "Up", 12)} ${e.nic.mac}  ${s === "down" ? "0 bps" : "1 Gbps"}\nWi-Fi      Intel(R) Wi-Fi 6E AX211                    9 ${e.offsite ? "Up          " : "Disconnected"} 3C-21-9C-11-0A-4F  ${e.offsite ? "433 Mbps" : "0 bps"}`, ["netadapter"]); }
    case "get-dnsclientserveraddress": return R(`\nInterfaceAlias               Interface Address ServerAddresses\n                             Index     Family\n--------------               --------- ------- ---------------\nEthernet                             6 IPv4    {${effDNS(e).join(", ")}}\nEthernet                             6 IPv6    {}\nLoopback Pseudo-Interface 1          1 IPv4    {}`, ["dnsclient"]);
    case "set-dnsclientserveraddress": {
      if (!p.interfacealias && !p._[0]) return R(need("InterfaceAlias"));
      if (p.resetserveraddresses) return R("", ["dnsset"], { id: "dns_set:auto", fn: (x) => { x.nic.dnsAuto = true; x.nic.dnsManual = []; return ""; } });
      const sv = p.serveraddresses; if (!sv || sv === true) return R(need("ServerAddresses", "ServerAddresses (or -ResetServerAddresses)"));
      const list = String(sv).split(",").map(s => s.trim()).filter(Boolean);
      if (!list.every(x => /^\d+\.\d+\.\d+\.\d+$/.test(x))) return R(`Set-DnsClientServerAddress : The parameter ServerAddresses must be IPv4 addresses. Got '${sv}'.`);
      return R("", ["dnsset"], { id: dnsActId(list), fn: (x) => { x.nic.dnsAuto = false; x.nic.dnsManual = list; return ""; } });
    }
    case "clear-dnsclientcache": return R("", ["flushdns"], { id: "flush_dns", fn: () => "" });
    case "test-netconnection": { const h = p.computername || p._[0]; if (!h || h === true) return R(need("ComputerName")); const r = resolve(e, h); if (r.err) return R(`WARNING: Name resolution of ${h} failed\n\nComputerName           : ${h}\nRemoteAddress          :\nPingSucceeded          : False`, ["ping", "ping-name"]); const ok = reach(e, r.ip) === "ok"; return R(`\nComputerName           : ${h}\nRemoteAddress          : ${r.ip}\nInterfaceAlias         : Ethernet\nSourceAddress          : ${effIP(e).ip}\n${p.port ? "TcpTestSucceeded       : " + (ok ? "True" : "False") : "PingSucceeded          : " + (ok ? "True" : "False") + "\nPingReplyDetails (RTT) : " + (ok ? "1 ms" : "0 ms")}`, ["ping", /^\d/.test(h) ? "ping-ip-int" : "ping-name"]); }
    case "get-eventlog": {
      const log = p.logname || p._[0]; if (!log || log === true) return R(need("LogName"));
      const rows = events(e, log, Math.min(20, +p.newest || 10)); if (!rows) return R(`Get-EventLog : The event log '${log}' on computer '.' does not exist.`);
      let L = rows; if (p.entrytype && p.entrytype !== true) L = rows.filter(x => x.lvl.toLowerCase().startsWith(String(p.entrytype).toLowerCase().slice(0, 4)));
      return R("\n   Index Time   EntryType     Source                              InstanceID Message\n   ----- ----   ---------     ------                              ---------- -------\n" + L.map((x, i) => `   ${pad(9000 - i, 5)} ${pad(x.t, 6)} ${pad(x.lvl, 13)} ${pad(x.src, 35)} ${pad(x.id, 10)} ${x.msg}`).join("\n"), ["events", "events-" + log.toLowerCase()]);
    }
    case "get-localuser": return R("\nName               Enabled Description\n----               ------- -----------\nAdministrator      False   Built-in account for administering the computer/domain\nDefaultAccount     False   A user account managed by the system.\nGuest              False   Built-in account for guest access\nLAPS-Admin         True    Local admin (password managed by LAPS)", ["localuser"]);
    case "get-printer": return R("\nName                           ComputerName Type       DriverName\n----                           ------------ ----       ----------\n" + (e.services.Spooler !== "Running" ? "" : e.printers.map(x => `${pad(x, 30)} print01      Connection Universal Print Class Driver`).join("\n") + "\nMicrosoft Print to PDF                      Local      Microsoft Print To PDF") + (e.services.Spooler !== "Running" ? "Get-Printer : The spooler service is not reachable. Ensure the spooler service is running." : ""), ["printers"]);
    case "add-printer": { const cn = p.connectionname || p._[0]; if (!cn || cn === true) return R(need("ConnectionName")); if (e.services.Spooler !== "Running") return R("Add-Printer : The spooler service is not reachable."); const ok = ["\\\\print01\\2F-HP-East", "\\\\print01\\3F-Canon-Copy", "\\\\print01\\Lobby-Xerox"].find(x => x.toLowerCase() === String(cn).toLowerCase()); if (!ok) return R(`Add-Printer : The specified printer was not found: ${cn}. Check the name in the Knowledge Base.`); return R("", ["printers"], { id: "add_printer:" + ok, fn: (x) => { if (!x.printers.includes(ok)) x.printers.push(ok); return ""; } }); }
    case "get-childitem": { const path = String(p.path || p._[0] || ""); if (/teams|localcache|msteams/i.test(path)) return R("\n    Directory: " + TEAMS_PATH + "\n\nMode          Name\n----          ----\n" + e.teams.cacheFiles.map(f => "d-----        " + f).join("\n") + (e.teams.cacheFiles.length ? "" : "(empty)"), ["files-teams"]); return R("\n    Directory: C:\\Users\\" + e.user + "\n\nMode   Name\n----   ----\nd-r--- Desktop\nd-r--- Documents\nd-r--- Downloads\nd--h-- AppData"); }
    case "remove-item": { const path = String(p.path || p._[0] || ""); if (!path || path === "true") return R(need("Path")); if (/teams|localcache|msteams/i.test(path)) { if (e.procs.some(x => x.n === "ms-teams")) return R("Remove-Item : Cannot remove item ...\\LocalCache\\IndexedDB: The process cannot access the file because it is being used by another process.\n(Close Teams first: Stop-Process -Name ms-teams)"); return R("", ["files-teams"], { id: "teams_cache", fn: (x) => { x.teams.cacheFiles = []; x.teams.cacheBad = false; return ""; } }); } return R(`Remove-Item : Access to the path '${path}' is denied or the path is not part of this ticket.`); }
    case "start-mpscan": { const t = String(p.scantype || "QuickScan"); return R(`Microsoft Defender ${t} completed. No threats found.`, ["security"], { id: t.toLowerCase().includes("full") ? "scan_full" : "scan_quick", fn: (x) => { if (t.toLowerCase().includes("full")) { x.defender.fullDone = true; x.defender.lastFull = "just now"; } return ""; } }); }
    case "get-mpthreatdetection": return R(e.defender.history.length ? "\n" + e.defender.history.map(h => `ThreatName     : ${h.name}\nActionSuccess  : True\nCurrentAction  : ${h.action}\nResources      : {file:_${h.path}}\nInitialDetection: ${h.t}\n`).join("\n") : "(no threat detections)", ["security"]);
    case "get-aduser": { const g = adGate(); if (g) return R(g); const id = p.identity || p._[0]; if (!id || id === true) return R(need("Identity")); const u = findUser(String(id)); if (!u) return R(`Get-ADUser : Cannot find an object with identity: '${id}' under: 'DC=northstar,DC=local'.`); return R(adUserText(u, !!p.properties), p.properties ? ["ad"] : ["ad-basic"]); }
    case "unlock-adaccount": { const g = adGate(); if (g) return R(g); const id = p.identity || p._[0]; if (!id || id === true) return R(need("Identity")); const u = findUser(String(id)); if (!u) return R(`Unlock-ADAccount : Cannot find an object with identity: '${id}'.`); return { out: "", tags: [], act: { id: "unlock", user: u.ad.sam, fn: () => { u.ad.locked = false; u.ad.badPwd = 0; return ""; } } }; }
    case "set-adaccountpassword": { const g = adGate(); if (g) return R(g); const id = p.identity || p._[0]; if (!id || id === true) return R(need("Identity")); if (!p.reset) return R("Set-ADAccountPassword : Specify -Reset to set a new password as an administrator."); const u = findUser(String(id)); if (!u) return R(`Set-ADAccountPassword : Cannot find an object with identity: '${id}'.`); return { out: "Please enter the desired password for '" + u.ad.name + "'\nPassword: ************\nRepeat Password: ************\n(Tip: also run Set-ADUser " + u.ad.sam + " -ChangePasswordAtLogon $true — simulated automatically.)", tags: [], act: { id: "reset_pw", user: u.ad.sam, fn: () => { u.ad.pwdExpired = false; u.ad.pwdLastSet = "just now"; u.ad.mustChange = true; u.ad.pwdReset = true; return ""; } } }; }
    case "get-adgroupmember": { const g = adGate(); if (g) return R(g); const id = p.identity || p._[0]; if (!id || id === true) return R(need("Identity")); const members = ctx.groupMembers(String(id)); return R(members === null ? `Get-ADGroupMember : Cannot find an object with identity: '${id}'.` : "\nname             SamAccountName  objectClass\n----             --------------  -----------\n" + members.map(m => `${pad(m.name, 16)} ${pad(m.sam, 15)} user`).join("\n"), ["adgroup"]); }
    case "add-adgroupmember": case "remove-adgroupmember": { const g = adGate(); if (g) return R(g); const id = p.identity || p._[0], m = p.members || p._[1]; if (!id || id === true) return R(need("Identity")); if (!m || m === true) return R(need("Members")); const grp = ctx.groups.find(x => x.toLowerCase() === String(id).toLowerCase()); if (!grp) return R(`${cmd} : Cannot find an object with identity: '${id}'.`); const u = findUser(String(m)); if (!u) return R(`${cmd} : Cannot find an object with identity: '${m}'.`); const add = c0 === "add-adgroupmember"; return { out: "", tags: [], act: { id: (add ? "add_group:" : "remove_group:") + grp, user: u.ad.sam, fn: () => { if (add) { if (!u.ad.groups.includes(grp)) u.ad.groups.push(grp); } else u.ad.groups = u.ad.groups.filter(x => x !== grp); return ""; } } }; }
  }
  return R(`${tk[0]} : The term '${tk[0]}' is not recognized as the name of a cmdlet, function, script file, or operable program.\nCheck the spelling of the name, or if a path was included, verify that the path is correct and try again.`);
}
export const TEAMS_PATH = "C:\\Users\\<user>\\AppData\\Local\\Packages\\MSTeams_8wekyb3d8bbwe\\LocalCache\\Microsoft\\MSTeams";
function svcKey(e, n) { n = String(n).toLowerCase(); return Object.keys(e.services).find(k => k.toLowerCase() === n || SVC_NAMES[k].toLowerCase() === n); }
export { SVC_NAMES, CORP_DNS };
export const dnsActId = (list) => "dns_set:" + (!list.length ? "auto" : list.every(x => PUBLIC_DNS.includes(x)) ? "public" : list.some(x => CORP_DNS.includes(x)) ? "corp" : "other");
