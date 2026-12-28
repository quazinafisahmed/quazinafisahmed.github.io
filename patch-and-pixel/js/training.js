// PATCH & PIXEL — Training Room lab. Four working practice modules with learning objectives, feedback and progress.
// The command-line drills run on the same fictional machine simulator as real tickets (sim.js): nothing touches the
// player's computer. Progress is saved in G.s.training[moduleId] = { best, attempts, done, step }.
import { G, esc, addXP, achieve, save, hooks } from "./state.js";
import { makeEnv, run } from "./sim.js";

const labEnv = () => makeEnv({ host: "LAB-PC-01", user: { name: "Lab User", sam: "labuser", dept: "IT Training", title: "Trainee", emp: "E00000" }, env: {} });

// ---------- module 1: command-line drills (graded on the simulator's result, not on exact wording) ----------
const has = (r, t) => (r.tags || []).includes(t);
const DRILLS = [
  { ps: 0, goal: "Show this PC's IP address, subnet mask and default gateway.", hint: "The classic Windows command is ipconfig.",
    ok: (r) => has(r, "ipconfig"), why: "ipconfig is the first thing to run on almost every network ticket. A 169.254.x.x address here would mean DHCP failed." },
  { ps: 0, goal: "Show the full details, including the DNS servers and the MAC (physical) address.", hint: "Add a switch to ipconfig that means 'everything'.",
    ok: (r) => has(r, "ipall"), why: "ipconfig /all adds DNS servers, DHCP lease times and the MAC address: the details you need for DNS and DHCP problems." },
  { ps: 0, goal: "Test whether the default gateway (10.20.3.1) answers.", hint: "ping sends a few echo requests to an address.",
    ok: (r) => has(r, "ping-gw"), why: "If the gateway answers, the PC's own network connection works. If it doesn't, the problem is local: cable, Wi-Fi, adapter or switch port." },
  { ps: 0, goal: "Find the IP address of intranet.northstar.local.", hint: "nslookup asks a DNS server to resolve a name.",
    ok: (r, line) => has(r, "nslookup") && /intranet/i.test(line), why: "nslookup tests DNS on its own. If ping by IP works but nslookup fails, it's a DNS problem, not a network one." },
  { ps: 0, goal: "Check which account you're signed in as.", hint: "Ask the computer 'who am I'.",
    ok: (r, line) => /^whoami\b/i.test(line.trim()), why: "whoami shows domain\\user. Handy when someone says 'it works for my colleague but not me'." },
  { ps: 1, goal: "PowerShell: check the status of the Print Spooler service (service name: Spooler).", hint: "Get-Service -Name Spooler",
    ok: (r, line) => has(r, "services") && /^get-service\b/i.test(line.trim()) && /spooler/i.test(line), why: "Get-Service shows whether a service is Running or Stopped. A stopped Spooler is the classic 'nothing will print' cause." },
  { ps: 1, goal: "The Print Spooler on this lab PC has just stopped. Start it again.", hint: "Start-Service -Name Spooler (or Restart-Service).", setup: (e) => { e.services.Spooler = "Stopped"; },
    ok: (r, line, e) => e.services.Spooler === "Running", why: "Graded on the machine itself: the service is now Running. Always confirm with Get-Service afterwards, then ask the user to print a test page." },
];

// ---------- modules 2-4: scenario questions with explanations ----------
const Q = (q, opts, a, why) => ({ q, opts, a, why });
const QUIZ = {
  net: [
    Q("A laptop shows the IP address 169.254.12.7. What does that tell you?", ["It has a normal office address", "It couldn't get an address from DHCP", "It's connected to a VPN", "Its DNS server is wrong"], 1, "169.254.x.x is APIPA: Windows gives itself one when no DHCP server answers. Check the cable or Wi-Fi, then run ipconfig /renew."),
    Q("What does DNS do?", ["Hands out IP addresses", "Turns names like intranet.northstar.local into IP addresses", "Encrypts web traffic", "Blocks malware"], 1, "DNS is the internet's phone book. DHCP is the one that hands out addresses."),
    Q("What is the default gateway?", ["The router a PC sends traffic to when it leaves the local network", "The company's main file server", "The DNS server", "The Wi-Fi password"], 0, "Traffic for anywhere outside the local subnet goes to the gateway. If you can't ping it, look at the local connection first."),
    Q("DHCP gets an address in four steps. Which order is right?", ["Request, Offer, Discover, Acknowledge", "Discover, Offer, Request, Acknowledge", "Offer, Discover, Acknowledge, Request", "Discover, Request, Offer, Acknowledge"], 1, "DORA: the PC Discovers, the server Offers, the PC Requests it, and the server Acknowledges."),
    Q("Which port does HTTPS (secure web traffic) normally use?", ["21", "53", "443", "3389"], 2, "443 is HTTPS. 53 is DNS, 21 is FTP and 3389 is Remote Desktop."),
    Q("Which of these is a private (internal-only) IP address?", ["8.8.8.8", "142.250.72.14", "10.20.3.45", "52.96.88.130"], 2, "10.x.x.x, 172.16–31.x.x and 192.168.x.x are private ranges. The others are public internet addresses."),
    Q("On a 255.255.255.0 (/24) network, how many usable host addresses are there?", ["254", "255", "256", "512"], 0, "256 addresses minus the network address and the broadcast address leaves 254 for devices."),
    Q("ping 10.20.0.20 works but ping intranet.northstar.local fails. Most likely cause?", ["Broken network cable", "DNS problem", "The server is off", "Wrong default gateway"], 1, "Reaching the IP proves the network path works. Failing only by name points straight at DNS."),
  ],
  win: [
    Q("Nobody on the 2nd floor can print and jobs are stuck in the queue. First thing to check on the print server?", ["Reinstall Windows", "The Print Spooler service", "The user's password", "Windows Update"], 1, "A stopped or hung Print Spooler is the most common cause. Restart it, then clear stuck jobs if needed."),
    Q("Which Security log event ID records an account lockout?", ["4624", "4625", "4740", "7036"], 2, "4740 is the lockout, and it names the Caller Computer, which is often an old phone or a mapped drive. 4625 is a single failed sign-in."),
    Q("A PC's clock is 9 minutes off and domain sign-ins fail. Why?", ["Kerberos rejects clocks more than 5 minutes apart", "The screen saver is broken", "DNS caches expire", "The battery is low"], 0, "Kerberos allows a 5-minute difference by default. Fix it with w32tm /resync."),
    Q("A laptop is slow. Where do you check what's using the CPU and memory right now?", ["Task Manager", "Control Panel > Fonts", "Disk Defragmenter", "Paint"], 0, "Task Manager (Ctrl+Shift+Esc), or Get-Process in PowerShell, shows what's using resources at that moment."),
    Q("A new Group Policy should apply now instead of at the next reboot. What do you run?", ["ipconfig /renew", "gpupdate /force", "chkdsk", "sfc /scannow"], 1, "gpupdate /force re-applies computer and user policy immediately."),
    Q("Before restarting a user's PC, what should you do?", ["Just restart it, it's faster", "Warn them and let them save their work", "Unplug it", "Log them out of every app"], 1, "Restarting without warning can lose work. Always tell the user and agree on a time."),
    Q("The C: drive has 2 GB free and apps are failing. Safest first step?", ["Delete C:\\Windows\\System32", "Run Disk Cleanup or Storage settings to clear temp files", "Format the drive", "Turn off virtual memory"], 1, "Clear temporary and old update files first. Never delete system folders."),
  ],
  sec: [
    Q("A caller says they're the CFO, travelling, and need their password read out over the phone right now. What do you do?", ["Reset it and read it out, they sound urgent", "Verify their identity through the approved process before changing anything", "Email the password to their personal address", "Ignore the call"], 1, "Urgency and authority are classic social engineering. Verify with a callback to the number on file or the manager, and never read passwords out."),
    Q("What does MFA (multi-factor authentication) add?", ["A longer password", "A second proof, like an app prompt or key, besides the password", "Faster sign-ins", "Antivirus"], 1, "Even a stolen password isn't enough with MFA. Never approve a prompt you didn't start."),
    Q("You get an MFA prompt on your phone that you didn't trigger. What do you do?", ["Approve it to make it stop", "Deny it and report it, because someone may have your password", "Turn off your phone", "Reply 'stop'"], 1, "An unexpected prompt means someone is trying to sign in as you. Deny it, report it and change the password."),
    Q("What does 'least privilege' mean?", ["Give everyone admin rights", "Give people only the access their job needs", "Remove all access on Fridays", "Use the shortest passwords"], 1, "Less access means less damage if an account is compromised. It's why access requests need a manager's approval."),
    Q("Someone you don't recognise follows you through the badge door carrying boxes. Best response?", ["Hold the door, it's polite", "Politely ask them to badge in or check in at reception", "Call the police", "Say nothing"], 1, "That's tailgating. A friendly 'could you badge in?' is normal, and genuine visitors go through reception."),
    Q("You find a USB stick labelled 'Payroll 2027' in the parking lot. What do you do?", ["Plug it in to find the owner", "Hand it to IT or security without plugging it in", "Throw it in the bin", "Take it home"], 1, "Dropped USB sticks are a known attack. Unknown drives go to IT, never into a work PC."),
  ],
};

// a phishing email with clickable parts; red: true marks a real red flag
const PHISH = { from: "Microsoft 365 Security <alerts@micros0ft-support.co>", subject: "URGENT: Your mailbox will be deleted in 2 hours",
  parts: [
    { t: "Dear user,", red: 1, why: "Generic greeting. Your real provider knows your name." },
    { t: "We detected unusual activity and your mailbox will be permanently deleted in 2 hours", red: 1, why: "Pressure and a deadline to stop you thinking." },
    { t: "unless you confirm your password now:", red: 1, why: "No legitimate service asks you to confirm your password by email." },
    { t: "https://login.micros0ft-support.co/verify", red: 1, why: "Look-alike domain: a zero instead of an 'o', and not microsoft.com." },
    { t: "Your IT department can help with any questions.", red: 0, why: "This line is harmless. Mentioning IT isn't a red flag by itself." },
    { t: "Thank you, Microsoft Security Team", red: 0, why: "A normal sign-off. Anyone can type one, so it doesn't prove anything either way." },
  ] };

export const MODULES = [
  { id: "cli", n: "Command line basics", icon: ">_", cat: "Command line", xp: 60, obj: ["Read a PC's IP setup with ipconfig and ipconfig /all", "Test connectivity and name resolution with ping and nslookup", "Check and start a Windows service with PowerShell"] },
  { id: "net", n: "Networking fundamentals", icon: "⇄", cat: "Networking", xp: 50, obj: ["Recognise APIPA, private and public addresses", "Explain DNS, DHCP and the default gateway", "Know common ports and how to read a /24 network"] },
  { id: "win", n: "Windows troubleshooting", icon: "▣", cat: "Windows", xp: 50, obj: ["Pick the right tool for printers, slow PCs and full disks", "Know key event IDs like 4740 and 4625", "Fix policy and time problems safely"] },
  { id: "sec", n: "Cybersecurity fundamentals", icon: "⛨", cat: "Security", xp: 60, obj: ["Spot the red flags in a phishing email", "Handle social engineering, MFA prompts and tailgating", "Apply least privilege"] },
];
const LATER = [{ n: "Active Directory lab", icon: "AD", note: "Coming later" }, { n: "Packet capture basics", icon: "≋", note: "Coming later" }];

let root = null, cur = null, st = null, onClose = null, env = null;
const prog = (id) => ((G.s.training ||= {})[id] ||= { best: 0, attempts: 0, done: false });
export const labOpen = () => !!root && !root.hidden;
export const mastery = (best) => best >= 100 ? ["Proficient", 3] : best >= 70 ? ["Practitioner", 2] : best > 0 ? ["Novice", 1] : ["Not started", 0];

export function openLab(id, close) {
  onClose = close;
  if (!root) { root = document.createElement("div"); root.id = "lab"; root.className = "lab"; document.body.appendChild(root); root.addEventListener("click", onClick); }
  root.hidden = false; cur = null; if (id) start(id); else render(); hooks.sfx("open");
}
export function closeLab() { if (!root) return; root.hidden = true; save(); hooks.refresh(); onClose?.(); }

function start(id) {
  cur = id; const p = prog(id); p.attempts++;
  st = { i: 0, score: 0, answered: null, log: [], found: new Set(), wrongClicks: 0, phishDone: false };
  if (id === "cli") { env = labEnv(); DRILLS[0].setup?.(env); }
  render();
}
function total(id) { return id === "cli" ? DRILLS.length : id === "sec" ? QUIZ.sec.length + 1 : QUIZ[id].length; }

function render() {
  const mods = MODULES.map(m => { const p = prog(m.id), [lab, stars] = mastery(p.best);
    return `<button class="lmod ${cur === m.id ? "on" : ""}" data-l="open" data-v="${m.id}"><i>${esc(m.icon)}</i><span><b>${esc(m.n)}</b><small>${lab} · best ${p.best}%</small></span><em>${"★".repeat(stars)}${"☆".repeat(3 - stars)}</em></button>`; }).join("")
    + LATER.map(l => `<div class="lmod soon" aria-disabled="true"><i>${esc(l.icon)}</i><span><b>${esc(l.n)}</b><small>${l.note}</small></span></div>`).join("");
  root.innerHTML = `<div class="lcard" role="dialog" aria-label="Training Room lab"><header><h2>Training Room</h2><span class="muted">Practice on lab machines. Nothing here affects live tickets.</span><button class="btn" data-l="skills">Spend skill points (${G.s.sp})</button><button class="btn" data-l="close" aria-label="Close">Close (Esc)</button></header>
    <div class="lbody"><nav>${mods}</nav><section class="lmain">${cur ? body() : hub()}</section></div></div>`;
  root.querySelector("#lin")?.focus();
}
function hub() {
  const done = MODULES.filter(m => prog(m.id).best >= 70).length;
  return `<h3>Pick a station</h3><p>${done} of ${MODULES.length} modules passed. Pass a module (70%+) for XP; score 100% for full marks.</p>
    <div class="lgrid">${MODULES.map(m => `<div class="lobj"><h4>${esc(m.icon)} ${esc(m.n)}</h4><p class="muted small">You'll learn to:</p><ul>${m.obj.map(o => `<li>${esc(o)}</li>`).join("")}</ul><button class="btn primary" data-l="open" data-v="${m.id}">Start (+${m.xp} XP)</button></div>`).join("")}</div>`;
}
function head(m) { const n = total(m.id), i = Math.min(st.i, n); return `<div class="lhead"><h3>${esc(m.icon)} ${esc(m.n)}</h3><div class="lbar" aria-label="Progress ${i} of ${n}"><i style="width:${(i / n) * 100}%"></i></div><span class="muted small">${i} / ${n}</span><button class="btn sm" data-l="hub">All modules</button></div>
  <details class="lobjs"><summary>Learning objectives</summary><ul>${m.obj.map(o => `<li>${esc(o)}</li>`).join("")}</ul></details>`; }
function body() {
  const m = MODULES.find(x => x.id === cur), n = total(cur);
  if (st.i >= n) return head(m) + result(m);
  if (cur === "cli") {
    const d = DRILLS[st.i];
    return head(m) + `<div class="lq"><p class="ltag">${d.ps ? "PowerShell" : "Command Prompt"} · Drill ${st.i + 1}</p><p class="lgoal">${esc(d.goal)}</p>
      <pre class="lterm" data-keep-scroll>${st.log.map(l => esc(l)).join("\n") || (d.ps ? "Windows PowerShell\nPS C:\\Users\\labuser> " : "Microsoft Windows [Version 10.0.22631]\nC:\\Users\\labuser> ")}</pre>
      <form class="lrow" data-l="cmd"><span class="mono">${d.ps ? "PS C:\\>" : "C:\\>"}</span><input id="lin" class="mono" autocomplete="off" spellcheck="false" aria-label="Command"><button class="btn primary">Run</button></form>
      ${st.answered ? `<div class="lfb good"><b>Correct.</b> ${esc(d.why)}</div><button class="btn primary" data-l="next">Next drill</button>` : `<details><summary>Hint</summary><p>${esc(d.hint)}</p></details><button class="btn" data-l="skip">Skip (no points)</button>`}</div>`;
  }
  if (cur === "sec" && st.i === 0) {
    const reds = PHISH.parts.filter(p => p.red).length + 1, found = [...st.found].filter(i => i === "from" || PHISH.parts[i].red).length;
    return head(m) + `<div class="lq"><p class="ltag">Exercise · Spot the phish</p><p class="lgoal">Click every part of this email that is a red flag. Found ${found} of ${reds}.</p>
      <div class="lmail"><p><b>From:</b> <button class="lpart ${st.found.has("from") ? "red" : ""}" data-l="part" data-v="from">${esc(PHISH.from)}</button></p><p><b>Subject:</b> ${esc(PHISH.subject)}</p><hr>
      ${PHISH.parts.map((p, i) => `<button class="lpart ${st.found.has(i) ? (p.red ? "red" : "fine") : ""}" data-l="part" data-v="${i}">${esc(p.t)}</button>`).join(" ")}</div>
      ${st.note ? `<div class="lfb ${st.note.ok ? "good" : "bad"}">${esc(st.note.t)}</div>` : ""}
      ${st.phishDone ? `<div class="lfb good"><b>All red flags found${st.wrongClicks ? `, with ${st.wrongClicks} false alarm${st.wrongClicks > 1 ? "s" : ""}` : ""}.</b> In real life: don't click, use the Report Phishing button.</div><button class="btn primary" data-l="next">Continue to questions</button>` : ""}</div>`;
  }
  const qs = QUIZ[cur], q = qs[cur === "sec" ? st.i - 1 : st.i];
  return head(m) + `<div class="lq"><p class="ltag">Question ${st.i + 1}</p><p class="lgoal">${esc(q.q)}</p><div class="lopts">${q.opts.map((o, k) => {
    const cls = st.answered === null ? "" : k === q.a ? "good" : k === st.answered ? "bad" : "dim";
    return `<button class="lopt ${cls}" data-l="ans" data-v="${k}" ${st.answered !== null ? "disabled" : ""}><kbd>${k + 1}</kbd> ${esc(o)}</button>`; }).join("")}</div>
    ${st.answered !== null ? `<div class="lfb ${st.answered === q.a ? "good" : "bad"}"><b>${st.answered === q.a ? "Correct." : "Not quite."}</b> ${esc(q.why)}</div><button class="btn primary" data-l="next">${st.i + 1 >= total(cur) ? "See results" : "Next question"}</button>` : ""}</div>`;
}
function result(m) {
  const n = total(m.id), pct = Math.round((st.score / n) * 100), p = prog(m.id), first = pct >= 70 && !p.done, prevBest = p.best;
  if (!st.graded) { st.graded = true; p.best = Math.max(p.best, pct); if (pct >= 70) { if (!p.done) { p.done = true; addXP(m.xp, m.n + " (training)"); } else addXP(10, "Training refresher"); }
    if (MODULES.every(x => prog(x.id).best >= 70)) achieve("lab-grad", "Training Room graduate"); save(); st.first = first; st.prev = prevBest; }
  const [lab, stars] = mastery(p.best);
  return `<div class="lres"><div class="big">${pct}%</div><p>${st.score} of ${n} correct. ${pct >= 70 ? (st.first ? `Module passed: <b>+${m.xp} XP</b>.` : "Passed again: +10 XP.") : "70% passes. Have another go: the explanations are the lesson."}</p>
    <p>Mastery: <b>${lab}</b> ${"★".repeat(stars)}${"☆".repeat(3 - stars)} ${p.best > st.prev ? `(new best, was ${st.prev}%)` : ""}</p>
    <div class="row"><button class="btn primary" data-l="open" data-v="${m.id}">Try again</button><button class="btn" data-l="hub">All modules</button></div></div>`;
}

function runCmd(line) {
  const d = DRILLS[st.i]; if (!line.trim() || st.answered) return;
  const r = run(env, line, { ps: !!d.ps, remote: false, me: "labuser", level: 9, findUser: () => null, groupMembers: () => null, groups: [] });
  let out = r.out || ""; if (r.act?.fn) { const t = r.act.fn(env); if (t) out += t; } if (r.after) out += r.after(env); if (r.cls) st.log = [];
  st.log.push((d.ps ? "PS C:\\Users\\labuser> " : "C:\\Users\\labuser> ") + line, out);
  if (st.log.length > 40) st.log = st.log.slice(-40);
  if (d.ok(r, line, env)) { st.answered = true; st.score++; hooks.sfx("good"); } else hooks.sfx("key");
  render(); const t = root.querySelector(".lterm"); if (t) t.scrollTop = t.scrollHeight;
}
function onClick(e) {
  const b = e.target.closest("[data-l]"); if (!b || b.tagName === "FORM") return;
  const a = b.dataset.l, v = b.dataset.v;
  if (a === "close") return closeLab();
  if (a === "skills") { closeLab(); hooks.openSkills?.(); return; }
  if (a === "open") return start(v);
  if (a === "hub") { cur = null; return render(); }
  if (a === "skip" || a === "next") { st.i++; st.answered = cur === "cli" ? false : null; st.note = null; st.log = []; if (cur === "cli" && DRILLS[st.i]) DRILLS[st.i].setup?.(env); hooks.sfx("click"); return render(); }
  if (a === "ans") { const qs = QUIZ[cur], q = qs[cur === "sec" ? st.i - 1 : st.i], k = +v; st.answered = k; if (k === q.a) { st.score++; hooks.sfx("good"); } else hooks.sfx("bad"); return render(); }
  if (a === "part") {
    const i = v === "from" ? "from" : +v, p = v === "from" ? { red: 1, why: "The sender's domain is micros0ft-support.co, not microsoft.com." } : PHISH.parts[i];
    if (st.found.has(i)) return; st.found.add(i);
    if (p.red) hooks.sfx("good"); else { st.wrongClicks++; hooks.sfx("bad"); }
    st.note = { ok: !!p.red, t: (p.red ? "Red flag: " : "Not a red flag: ") + p.why };
    const reds = PHISH.parts.map((x, k) => x.red ? k : null).filter(x => x !== null);
    if (!st.phishDone && reds.every(k => st.found.has(k)) && st.found.has("from")) { st.phishDone = true; if (!st.wrongClicks) st.score++; else st.score += .5; }
    return render();
  }
}
addEventListener("keydown", (e) => { if (labOpen()) onKey(e); }, true);
function onKey(e) {
  if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); closeLab(); return; }
  if (e.target.id !== "lin" && /^[1-9]$/.test(e.key) && cur && cur !== "cli") { const b = root.querySelector(`.lopt[data-v="${+e.key - 1}"]:not([disabled])`); if (b) { b.click(); e.preventDefault(); } }
  e.stopImmediatePropagation();
}
document.addEventListener("submit", (e) => { if (e.target.closest?.("#lab")) { e.preventDefault(); const i = e.target.querySelector("#lin"); runCmd(i.value); } });
export const _data = { DRILLS, QUIZ, PHISH };
