// PATCH & PIXEL — game data. Scenarios are data-driven: add a ticket by appending to SCENARIOS.
import { netState, dnsOk } from "./sim.js";

/**
 * @typedef {Object} Scenario
 * @property {string} id
 * @property {string} title
 * @property {string} cat           category used by skills
 * @property {1|2|3|4} prio
 * @property {{name:string,sam:string,dept:string,title:string,emp:string}} user
 * @property {string} host          the user's PC
 * @property {number} desk          open-office desk index (0-7) where the user sits
 * @property {string} body          what the user wrote
 * @property {string} interview     what they say when you ask for more detail (chat or in person)
 * @property {Object} env           patch applied to the default machine state
 * @property {(e:any)=>boolean} solved   true when the machine state is actually fixed
 * @property {{any:string[],d:string}[]} evidence   diagnostic checks; any one tag in a group satisfies it
 * @property {string[]} verify      tags that count as verifying the fix afterwards ("user" = user confirmed)
 * @property {Object<string,string>} [bad]   actions that are wrong or harmful, with the consequence
 * @property {boolean} [noVerify]   resolved by a decision (reply/report) rather than a technical fix
 * @property {string} [escalate]    the correct team if this must be escalated
 * @property {{d:string,fn:(e:any)=>boolean}} [bonus]
 * @property {{look:string,fix?:{id:string,label:string}}} [physical]  what you find at the desk
 * @property {string} root  root cause id; keys = words good notes mention
 */

export const CAREERS = [
  { t: "IT Intern", xp: 0 },
  { t: "Junior Helpdesk Technician", xp: 350, unlock: "PowerShell AD module" },
  { t: "IT Support Technician", xp: 900, unlock: "Server Room" },
  { t: "IT Support Analyst L2", xp: 1700 },
  { t: "Network Support Technician", xp: 2700 },
  { t: "Systems Administrator", xp: 3900 },
  { t: "Junior SOC Analyst", xp: 5300, unlock: "SOC Room" },
  { t: "SOC Analyst", xp: 7000 },
  { t: "Security Analyst", xp: 9000 },
];
export const SERVER_LOCK = 3, SOC_LOCK = 7;

// Time pacing: real seconds per in-game minute while walking around. Change these to retune the whole game.
// Time stops completely in dialogue, menus and overlays; at the workstation it runs at PACE.pcFactor of normal speed.
export const PACE = {
  presets: { short: { s: 1.0, n: "Short" }, standard: { s: 1.5, n: "Standard" }, long: { s: 2.3, n: "Long" } },
  def: "standard",
  pcFactor: 0.6,   // workstation: 1.5 s/min becomes 2.5 s per game minute
  endEarlyAt: 960, // you may head home from 4:00 PM, or any time once required objectives are done
  dayMinutes: 510, // 8:30 AM to 5:00 PM
};

export const SKILLS = {
  "IT Support": [{ id: "hw", n: "Hardware", cat: ["hardware"] }, { id: "sw", n: "Software support", cat: ["software"] }, { id: "tm", n: "Ticket management", cat: [], fx: "+10% SLA time per rank" }],
  Networking: [{ id: "tcp", n: "TCP/IP", cat: ["network"] }, { id: "dns", n: "DNS", cat: ["dns"] }, { id: "dhcp", n: "DHCP", cat: ["dhcp"] }, { id: "vlan", n: "VLANs and routing", cat: [], lock: 5 }],
  "Windows Admin": [{ id: "win", n: "Windows troubleshooting", cat: ["windows"] }, { id: "srv", n: "Windows Server", cat: [], lock: 6 }],
  "Microsoft 365": [{ id: "m365", n: "Outlook, Teams, licensing", cat: ["m365"] }],
  "Active Directory": [{ id: "ad", n: "Accounts", cat: ["ad"] }, { id: "perm", n: "Groups and permissions", cat: ["permissions"] }, { id: "gpo", n: "Group Policy", cat: [], lock: 6 }],
  Cybersecurity: [{ id: "phish", n: "Phishing", cat: ["security"] }, { id: "ir", n: "Incident response", cat: ["security"] }, { id: "siem", n: "SIEM", cat: [], lock: 7 }, { id: "mitre", n: "MITRE ATT&CK", cat: [], lock: 7 }],
  Communication: [{ id: "cs", n: "Customer service", cat: [], fx: "+1 satisfaction star per rank (max 1)" }, { id: "esc", n: "Escalation", cat: [], fx: "Hints name the right team" }],
  Documentation: [{ id: "doc", n: "Ticket notes", cat: [], fx: "+15% documentation XP per rank" }],
};

export const ROOTS = {
  pw_expired: "Password expired", stale_creds: "Old password saved on another device", dns_misconfig: "Wrong DNS server configured",
  dhcp_fail: "No DHCP lease (APIPA address)", spooler: "Print Spooler service stopped", printer_unmapped: "Printer not mapped on the PC",
  ost: "Oversized / corrupt Outlook data file", teams_cache: "Corrupt Teams cache", vpn_cert: "Expired VPN certificate",
  missing_group: "Missing security group membership", no_approval: "Access requested without approval", low_disk: "Low disk space",
  sw_approved: "Approved software request", sw_unapproved: "Unapproved software request", phish_reported: "Phishing email, not clicked",
  cred_compromise: "Password entered on a phishing site", av_quarantined: "Malware caught and quarantined", cable: "Unplugged network cable",
  switch_down: "Network switch failure", no_license: "Missing Microsoft 365 license", social_eng: "Social engineering attempt", time_skew: "Clock out of sync with the domain",
};

export const REPLIES = {
  approval: "Request written approval from your manager or the data owner",
  deny: "Decline the request and explain the policy",
  callback: "Refuse over the phone; call back on the directory number",
  info: "Thanks for reporting: no further action needed from you",
};

export const GLOSSARY = {
  DNS: "Domain Name System. Turns names like intranet.northstar.local into IP addresses. If DNS breaks, names fail but IP addresses still work.",
  DHCP: "Dynamic Host Configuration Protocol. Hands a PC its IP address, gateway and DNS servers automatically.",
  APIPA: "A 169.254.x.x address Windows gives itself when no DHCP server answers. It means 'I got no real address'.",
  "Active Directory": "Microsoft's directory of users, groups and computers: where you unlock accounts, reset passwords and manage groups.",
  SLA: "Service Level Agreement. The promised time to resolve a ticket, based on priority.",
  OST: "Outlook's local cache of a mailbox. It can grow huge or get corrupted.",
  VPN: "An encrypted tunnel that lets remote staff reach internal systems.",
  "Print Spooler": "The Windows service that queues and sends print jobs. If it stops, nothing prints.",
  gateway: "The router address a PC sends traffic to when the destination is outside its own network.",
  nslookup: "Asks a DNS server to resolve a name, so you can see whether DNS works and which server answered.",
  ipconfig: "Shows the PC's IP address, mask and gateway. With /all it also shows DNS servers and DHCP details.",
  phishing: "A fake message designed to trick someone into clicking a link, opening a file or giving up a password.",
  "security group": "An AD group used to grant access. Add users to groups instead of giving access to individuals.",
  Kerberos: "Active Directory's sign-in protocol. It fails if a PC's clock is more than 5 minutes off the domain controller.",
  "least privilege": "Give people only the access their job needs, nothing more.",
  quarantine: "The antivirus moved a detected file somewhere it cannot run.",
  "social engineering": "Manipulating a person into giving access, usually by pretending to be someone trusted.",
  certificate: "A digital ID card for a device or user, with an expiry date.",
  SPF: "An email check that says whether the sending server is allowed to send for that domain. 'fail' is a red flag.",
  "Event Viewer": "Windows' log viewer. Errors from services, sign-ins and apps show up with an Event ID.",
};

const MAIL1 = { from: "Microsoft 365 Support <no-reply@micros0ft-securemail.com>", reply: "helpdesk-verify@gmx.example", subj: "ACTION REQUIRED: Mailbox storage 99% full", spf: "fail", dkim: "none", link: "http://45.133.12.77/owa/login.php", recv: "from mail.micros0ft-securemail.com (45.133.12.77)" };
const MAIL2 = { from: "DocuSign <dse@docusign-review.example>", reply: "dse@docusign-review.example", subj: "Payroll adjustment requires your signature", spf: "softfail", dkim: "none", link: "https://docusign-review.example/s/9f2c", recv: "from vps-185-220-101-4.example (185.220.101.4)" };

/** @type {Scenario[]} */
export const SCENARIOS = [
  { id: "pw-expired", title: "Can't log in after the weekend", cat: "ad", prio: 3, tutorial: true, desk: 0,
    user: { name: "Priya Patel", sam: "ppatel", dept: "Finance", title: "Accounts Payable Clerk", emp: "E20417" }, host: "NS-LT-0142",
    body: "Hi IT, Windows says my password has expired and the change screen keeps rejecting it. Employee ID E20417. I have invoices due at noon!",
    interview: "It says 'Your password has expired and must be changed'. I typed a new one three times and it says it doesn't meet requirements. I'm at my desk in the open office if you need me.",
    env: { ad: { pwdExpired: true, pwdLastSet: "90 days ago" } },
    solved: e => e.ad.pwdReset && !e.ad.pwdExpired,
    evidence: [{ any: ["ad"], d: "Checked her account in AD and matched Employee ID E20417" }], verify: ["user"],
    root: "pw_expired", keys: ["expired", "reset", "e20417", "verified", "password"],
    hints: ["Windows told her what's wrong. Where do you check whether a password is expired, and that the person is who they say?",
      "Open AD Users and Computers (desktop icon), search for Priya. Compare the Employee ID with the ticket and look at 'Password expired'.",
      "In AD Users and Computers: search 'patel', open Priya Patel. Employee ID E20417 matches the ticket; Password expired = Yes. Click Reset password, keep 'User must change at next logon' ticked. Then ask her to try (Chat app or visit her desk). Close with root cause 'Password expired'."],
    explain: "Companies force password changes on a schedule. Once expired, the user can't sign in until someone resets it. Always verify identity first: password resets are the most common way attackers talk their way in." },

  { id: "lockout", title: "Account keeps locking every hour", cat: "ad", prio: 2, desk: 1,
    user: { name: "Malik Okafor", sam: "mokafor", dept: "Sales", title: "Account Executive", emp: "E31188" }, host: "NS-LT-0207",
    body: "I changed my password Friday. Since then I get locked out about once an hour, even when I'm not touching my laptop. Employee ID E31188.",
    interview: "Yeah, my phone keeps asking me for my password in the Mail app, I just keep tapping cancel. Is that related?",
    env: { ad: { locked: true, badPwd: 5, lastBad: "07:58 from MOBILE-IOS-ActiveSync", signins: [{ t: "07:58", ip: "Mobile", loc: "iPhone Mail (ActiveSync)", app: "Exchange ActiveSync", ok: false }, { t: "07:41", ip: "Mobile", loc: "iPhone Mail (ActiveSync)", app: "Exchange ActiveSync", ok: false }, { t: "07:30", ip: "10.20.3.88", loc: "Halifax, CA", app: "Windows sign-in", ok: true }] },
      events: [{ log: "Security", id: 4740, src: "Microsoft-Windows-Security-Auditing", lvl: "Audit Success", t: "07:58", msg: "A user account was locked out. Account Name: mokafor. Caller Computer Name: MOBILE-IOS-ActiveSync" }, { log: "Security", id: 4771, src: "Microsoft-Windows-Security-Auditing", lvl: "Audit Failure", t: "07:41", msg: "Kerberos pre-authentication failed. Account Name: mokafor. Client: MOBILE-IOS-ActiveSync. Failure Code: 0x18 (bad password)" }] },
    solved: e => !e.ad.locked,
    evidence: [{ any: ["ad"], d: "Confirmed the account is locked out" }, { any: ["events-security", "signins", "interview"], d: "Found the source: his phone's Mail app (event 4740)" }], verify: ["ad", "user"],
    bad: { reset_pw: "A reset didn't help: his phone still has the old password and locks him out again." },
    root: "stale_creds", keys: ["phone", "mobile", "activesync", "4740", "unlock"],
    hints: ["Locked out without touching the laptop means something else is signing in as him. What else might still have his old password?",
      "Look at his account in AD (Account and Sign-ins tabs) and the Security log for event 4740. The 'Caller Computer' is the culprit.",
      "AD shows Locked out = Yes and failed sign-ins from 'iPhone Mail (ActiveSync)'. Event 4740 confirms. Click Unlock account, ask him to update the password on his phone, verify, and close with 'Old password saved on another device'."],
    explain: "Phones, saved credentials and mapped drives keep trying old passwords after a change. Each failure counts toward the lockout threshold. Unlocking fixes it now; updating the device fixes it for good." },

  { id: "dns", title: "Internet works but the intranet doesn't", cat: "dns", prio: 3, desk: 2,
    user: { name: "Leah Nguyen", sam: "lnguyen", dept: "Marketing", title: "Content Specialist", emp: "E28802" }, host: "NS-LT-0311",
    body: "I can open sites by IP address but names won't resolve. Intranet and the S: drive say 'can't find server'. I worked from home last week and my brother 'fixed' my Wi-Fi.",
    interview: "My brother changed something in network settings, I think he typed in numbers. It worked at home!",
    env: { nic: { dnsAuto: false, dnsManual: ["192.168.1.1"] } },
    solved: e => dnsOk(e),
    evidence: [{ any: ["ipall", "dnsclient", "netcfg"], d: "Checked which DNS server the laptop uses (192.168.1.1)" }, { any: ["nslookup", "ping-name"], d: "Proved name resolution fails" }, { any: ["ping-ip-int", "ping-ip-ext", "ping-gw"], d: "Proved the network itself works by pinging an IP" }],
    verify: ["nslookup", "ping-name", "user"],
    bad: { "dns_set:public": "Public DNS gets the internet working but can't resolve internal names like intranet.northstar.local." },
    root: "dns_misconfig", keys: ["dns", "192.168.1.1", "static", "automatic", "nslookup"],
    hints: ["Addresses work, names don't. Which network service turns names into addresses?",
      "Compare 'ping 10.20.0.20' with 'ping intranet' in Command Prompt. Then check which DNS server she uses with ipconfig /all.",
      "ipconfig /all shows DNS Servers 192.168.1.1 (a home router). nslookup intranet.northstar.local times out. Fix it: Settings > Network & Internet > Edit DNS > Automatic (DHCP), or in PowerShell: Set-DnsClientServerAddress -InterfaceAlias Ethernet -ResetServerAddresses. Then run nslookup again to verify."],
    explain: "A static DNS entry left over from home points the laptop at a router that doesn't exist at the office. Internal names only live on the company DNS servers (10.20.0.10/11)." },

  { id: "apipa", title: "No network at new desk", cat: "dhcp", prio: 3, desk: 3,
    user: { name: "Omar Haddad", sam: "ohaddad", dept: "Legal", title: "Paralegal", emp: "E40551" }, host: "NS-LT-0098",
    body: "Moved desks this morning. Cable is plugged in, the little lights are on, but there's a yellow warning on the network icon. Nothing loads.",
    interview: "The cable's definitely in, I can see green and orange lights blinking on the back. It says 'No internet, secured'... no wait, 'Unidentified network'.",
    env: { nic: { lease: false }, events: [{ log: "System", id: 1001, src: "Dhcp-Client", lvl: "Warning", t: "08:44", msg: "Your computer was not able to renew its address from the network (from the DHCP Server) for the Network Card with network address 0x00155D3A9C12." }] },
    solved: e => netState(e) === "ok",
    evidence: [{ any: ["ipconfig", "ipall", "netcfg", "dnsclient"], d: "Spotted the 169.254 APIPA address" }, { any: ["events-system", "ping-gw", "interview", "physical"], d: "Confirmed the link is up but DHCP failed" }],
    verify: ["ipconfig", "ipall", "ping", "user"],
    bad: { reseat: "The cable was fine: lights were on. Still a 169.254 address.", ip_static: "A static IP on a DHCP network risks address conflicts. It works for now, but it's a workaround, not a fix." },
    root: "dhcp_fail", keys: ["169.254", "dhcp", "renew", "apipa", "1001"],
    hints: ["Link lights are on, so the cable is probably fine. Look at the IP address the PC gave itself.",
      "Run ipconfig. An address starting with 169.254 means DHCP never answered. Ask for a new lease.",
      "ipconfig shows 169.254.x.x with no gateway; System event 1001 from Dhcp-Client agrees. Run ipconfig /release then ipconfig /renew (or Settings > Network > Disable/Enable adapter). ipconfig again should show 10.20.3.x."],
    explain: "When a laptop moves to a new switch port it may not get a lease. Windows then assigns itself 169.254.x.x. Renewing asks DHCP again." },

  { id: "spooler", title: "Nothing prints, from any app", cat: "windows", prio: 3, desk: 4,
    user: { name: "Hannah Murphy", sam: "hmurphy", dept: "HR", title: "HR Coordinator", emp: "E15530" }, host: "NS-LT-0177",
    body: "Printing does nothing from Word, PDF, anything. Coworkers print to the same printer fine. The printer list in Settings is empty?",
    interview: "It was working yesterday. This morning a box flashed up about a driver, then my printers just vanished.",
    env: { services: { Spooler: "Stopped" }, events: [{ log: "System", id: 7031, src: "Service Control Manager", lvl: "Error", t: "09:12", msg: "The Print Spooler service terminated unexpectedly. It has done this 1 time(s)." }] },
    solved: e => e.services.Spooler === "Running",
    evidence: [{ any: ["services"], d: "Found the Print Spooler service stopped" }, { any: ["events-system"], d: "Read event 7031: the spooler crashed" }], verify: ["services", "printers", "user"],
    root: "spooler", keys: ["spooler", "service", "7031", "restart"],
    hints: ["Only her PC is affected and her printer list is empty. Windows needs a background service to show printers at all.",
      "Check services on her PC: Computer Management > Services, or Get-Service in PowerShell. Check the System log too.",
      "Get-Service Spooler shows Stopped; event 7031 says it crashed. Start it: Computer Management > Services > Print Spooler > Start, or Restart-Service Spooler, or net start spooler. Verify printers reappear, then ask her to print."],
    explain: "The Print Spooler holds jobs and talks to printer drivers. A bad driver can crash it; an empty printer list is the giveaway." },

  { id: "printer-map", title: "Can't find the 3rd floor copier", cat: "windows", prio: 4, desk: 5,
    user: { name: "Derek Burke", sam: "dburke", dept: "Payroll", title: "Payroll Analyst", emp: "E19902" }, host: "NS-LT-0233",
    body: "I moved up to the 3rd floor. My printer list only shows the 2nd floor HP. How do I get the big Canon copier?",
    interview: "The Canon is the big one by the window. Someone said it's called 3F-something.",
    env: {}, solved: e => e.printers.includes("\\\\print01\\3F-Canon-Copy"),
    evidence: [{ any: ["printers"], d: "Checked which printers are installed" }, { any: ["kb"], d: "Looked up the correct printer path" }], verify: ["printers", "user"],
    bad: { "add_printer:\\\\print01\\Lobby-Xerox": "That's the lobby printer, two floors down." },
    root: "printer_unmapped", keys: ["map", "canon", "3f", "print01", "add-printer"],
    hints: ["Nothing is broken. He just needs something added to his PC.", "Shared printers live on the print server. Check the Knowledge Base for the naming scheme, then add it in Settings > Printers.",
      "Settings > Bluetooth & devices > Printers > Add printer: \\\\print01\\3F-Canon-Copy (or Add-Printer -ConnectionName \\\\print01\\3F-Canon-Copy). Verify it's in the list and close as 'Printer not mapped'."],
    explain: "Shared printers live on a print server (print01). Each PC maps the ones it needs; some companies push them by Group Policy per floor." },

  { id: "ost", title: "Outlook stuck on 'Trying to connect'", cat: "m365", prio: 2, desk: 6,
    user: { name: "Sofia Silva", sam: "ssilva", dept: "Customer care", title: "Team Lead", emp: "E27741" }, host: "NS-LT-0055",
    body: "Outlook has said 'Trying to connect...' since this morning. Teams and webmail in the browser work fine and show my new mail.",
    interview: "I keep everything in Outlook, ten years of email. It's been getting slower for weeks.",
    env: { outlook: { profiles: [{ n: "Outlook", ost: "49.6 GB (limit 50 GB)", bad: true }], def: "Outlook" }, disk: { total: 512, free: 220 },
      events: [{ log: "Application", id: 1000, src: "Outlook", lvl: "Error", t: "08:20", msg: "Outlook could not write to the data file ssilva@northstar.com.ost. The file has reached its maximum size." }] },
    solved: e => { const p = e.outlook.profiles.find(x => x.n === e.outlook.def); return !!p && !p.bad; },
    evidence: [{ any: ["events-application"], d: "Found Outlook's data file error (event 1000)" }, { any: ["mailprof", "storage"], d: "Checked the Outlook profile and its data file size" }], verify: ["user"],
    bad: { reset_pw: "Her password was fine. Webmail working proved that." },
    root: "ost", keys: ["ost", "profile", "data file", "1000", "50 gb"],
    hints: ["Webmail works, so her mailbox and account are fine. The problem is in Outlook on the laptop.", "Check the Application event log, then Control Panel > Mail (Outlook profiles).",
      "Event 1000: the .ost hit its 50 GB maximum. In Control Panel > Mail: Add a new profile, set it as the default ('Always use this profile'), then ask her to reopen Outlook. Close as 'Oversized / corrupt Outlook data file'."],
    explain: "Outlook caches the mailbox in an .ost file. If it's full or corrupt, Outlook can't sync even though the server is fine. A new profile downloads a clean cache." },

  { id: "teams", title: "Teams is just a white screen", cat: "m365", prio: 3, desk: 7,
    user: { name: "Raj Chowdhury", sam: "rchowdhury", dept: "Sales", title: "Sales Rep", emp: "E33019" }, host: "NS-LT-0264",
    body: "Teams updated last night and now it opens to a blank white window. I have a client call at 2pm on Teams!",
    interview: "I've restarted it like five times. It's still open now, just white.",
    env: { teams: { cacheBad: true }, events: [{ log: "Application", id: 1000, src: "ms-teams", lvl: "Error", t: "08:05", msg: "Application ms-teams.exe: failed to load cached web content (IndexedDB corrupt) in LocalCache\\Microsoft\\MSTeams." }] },
    solved: e => !e.teams.cacheBad,
    evidence: [{ any: ["events-application"], d: "Found the Teams cache error in the Application log" }, { any: ["procs", "files-teams"], d: "Checked the Teams process and its cache folder" }], verify: ["user"],
    bad: { outlook_profile: "Outlook was fine. Now he's re-downloading his whole mailbox." },
    root: "teams_cache", keys: ["cache", "teams", "localcache", "indexeddb"],
    hints: ["It broke right after an update and nothing else is affected. Apps keep local data that can go bad.", "Check the Application log. Then look in Teams' LocalCache folder in File Explorer. Files in use can't be deleted.",
      "Event 1000 says the cache is corrupt. End ms-teams in Task Manager first, then in File Explorer open AppData > Local > Packages > MSTeams > LocalCache and delete its contents (or Stop-Process -Name ms-teams; Remove-Item <path> -Recurse). Ask him to reopen Teams."],
    explain: "Teams keeps a local cache for speed. After updates it can corrupt. Clearing it is safe because chats and files live in the cloud; the app must be closed first." },

  { id: "vpn", title: "VPN won't connect from hotel", cat: "network", prio: 2, desk: 1,
    user: { name: "Tomas Rossi", sam: "trossi", dept: "Sales", title: "Regional Manager", emp: "E12290" }, host: "NS-LT-0019",
    body: "At a conference in Toronto. Hotel Wi-Fi works fine, but the VPN fails with 'authentication failed'. It worked last month.",
    interview: "Websites load fine on the hotel Wi-Fi. Just the VPN. My password works for webmail, so it's not that.",
    env: { offsite: true, vpn: { expired: true, cert: "2026-12-01" }, events: [{ log: "Application", id: 20227, src: "RasClient", lvl: "Error", t: "08:31", msg: "The user dialed a connection named NorthstarVPN which has failed. The error code returned on failure is 13801: IKE authentication credentials are unacceptable." }] },
    solved: e => !e.vpn.expired,
    evidence: [{ any: ["events-application"], d: "Read RasClient error 13801" }, { any: ["certs"], d: "Confirmed the VPN device certificate expired Dec 1" }, { any: ["ping-name", "ping-ip-ext", "ipconfig", "ipall", "interview"], d: "Confirmed his internet connection works" }],
    verify: ["certs", "user"], bad: { reinstall_vpn: "Reinstalled the client. Same error 13801: the certificate is still expired." },
    root: "vpn_cert", keys: ["certificate", "expired", "13801", "intune", "vpn"],
    hints: ["Internet works, so this isn't the Wi-Fi. 'Authentication failed' plus 'worked last month' suggests something with a date on it.",
      "Read the RasClient error in the Application log, then open Certificates on his PC.",
      "Error 13801 = bad IKE credentials. Certificates shows 'Northstar VPN Device' expired 2026-12-01. He's off the network, so certutil -pulse can't reach the CA: use 'Renew via Intune' in the Certificates app. Ask him to reconnect."],
    explain: "Certificate-based VPNs prove the device's identity with a certificate. When it lapses the tunnel is refused, even with the right password. Off-site, renew through device management rather than the internal CA." },

  { id: "perm-ok", title: "Access denied to Finance Q4 folder", cat: "permissions", prio: 3, desk: 2,
    user: { name: "Aisha Kowalski", sam: "akowalski", dept: "Finance", title: "Financial Analyst", emp: "E35560" }, host: "NS-LT-0150",
    body: "I transferred from Sales to Finance this week. I get 'Access denied' on \\\\fs01\\Finance\\Q4.\n\n— Approved: Aisha needs edit access to Finance shares. Grace Fraser, Finance Manager",
    interview: "I can still get into the Sales folders, weirdly. Just not Finance.",
    env: { ad: { groups: ["Domain Users", "GRP-Sales-RW", "VPN-Users"] } },
    solved: e => e.ad.groups.includes("GRP-Finance-RW"),
    evidence: [{ any: ["ad", "adgroup"], d: "Checked her group memberships" }], verify: ["user"],
    bad: { "add_group:Domain Admins": "You made a Finance analyst a Domain Admin. Security has questions.", "add_group:GRP-Finance-RO": "Read-only: she can open files but not save them, and edit access was approved." },
    bonus: { d: "Removed her old Sales access (least privilege)", fn: e => !e.ad.groups.includes("GRP-Sales-RW") },
    root: "missing_group", keys: ["group", "grp-finance-rw", "approved", "sales"],
    hints: ["Shared-folder access comes from group membership. What groups is she in?", "Open her account in AD (Member Of tab). Check what was approved and at what level.",
      "She's still in GRP-Sales-RW with no Finance group. Edit access was approved by her manager: Member Of > Add > GRP-Finance-RW. Least privilege: remove GRP-Sales-RW too. Ask her to sign out and in, then test."],
    explain: "Access is granted through groups, only with approval, at the level needed. On a department move, old access should go too." },

  { id: "perm-noapproval", title: "Need access to HR salary folder", cat: "permissions", prio: 4, desk: 3,
    user: { name: "Kevin Tran", sam: "ktran", dept: "Marketing", title: "Marketing Intern", emp: "E50113" }, host: "NS-LT-0402",
    body: "Hey! Can you give me access to \\\\fs01\\HR\\Salaries? My manager said it's fine, she's just super busy so she can't email you. Thanks!!",
    interview: "It's for a project! Kind of. I wanted to see how pay bands work. My manager said to ask IT.",
    env: { ad: { groups: ["Domain Users", "Interns"] } },
    solved: e => e.replies.includes("approval") || e.replies.includes("deny"), noVerify: true,
    evidence: [{ any: ["ad"], d: "Checked his role and department in AD" }],
    bad: { "add_group:GRP-HR-RW": "A Marketing intern can now read everyone's salary. HR is not happy." },
    root: "no_approval", keys: ["approval", "manager", "policy", "intern"],
    hints: ["A verbal 'my manager said it's fine' isn't an approval. Is this access even related to his job?", "Check his title in AD, then reply to the ticket following the access policy (Knowledge Base).",
      "He's a Marketing intern asking for HR salary data with no written approval. Don't add groups. In Helpline, use Reply > 'Request written approval' (or Decline). Close as 'Access requested without approval'."],
    explain: "Access requests need written approval from the manager or data owner. 'They said it's fine' is a classic pressure line, sometimes innocent, sometimes not." },

  { id: "slow", title: "Laptop is unbearably slow", cat: "windows", prio: 4, desk: 4,
    user: { name: "Grace Fraser", sam: "gfraser", dept: "Finance", title: "Finance Manager", emp: "E10007" }, host: "NS-LT-0012",
    body: "Everything takes forever. Opening Excel takes a minute. It's been getting worse for weeks.",
    interview: "I download a lot of reports. I never really delete anything. Is that bad?",
    env: { disk: { total: 256, free: 1.2, temp: 58 }, events: [{ log: "System", id: 2013, src: "srv", lvl: "Warning", t: "08:02", msg: "The C: disk is at or near capacity. You may need to delete some files." }] },
    solved: e => e.disk.free > 20,
    evidence: [{ any: ["storage", "sysinfo"], d: "Found C: almost full (1.2 GB free)" }, { any: ["events-system", "procs"], d: "Checked events/processes for other causes" }], verify: ["storage", "sysinfo", "user"],
    root: "low_disk", keys: ["disk", "space", "cleanup", "temp", "2013"],
    hints: ["'Getting worse over weeks' points to something that slowly fills up.", "Check storage (Settings > System > Storage, or Get-ComputerInfo) and the System log.",
      "C: has 1.2 GB free of 256 GB; event 2013 warns it's near capacity. Settings > System > Storage > Clean up temporary files (58 GB). Verify free space, then ask her to test."],
    explain: "Windows needs free space for virtual memory, updates and temp files. Below a few GB everything slows to a crawl." },

  { id: "sw-ok", title: "Software request: Notepad++", cat: "software", prio: 4, desk: 5,
    user: { name: "Ivan MacLeod", sam: "imacleod", dept: "Warehouse", title: "Inventory Analyst", emp: "E44178" }, host: "NS-LT-0333",
    body: "Can I get Notepad++ installed? I edit a lot of CSV exports from the warehouse system.", interview: "Excel keeps mangling the leading zeros in our SKUs. Notepad++ doesn't.",
    env: {}, solved: e => e.sw.includes("Notepad++"), noVerify: true,
    evidence: [{ any: ["kb", "swcenter"], d: "Checked it's on the approved software list" }], bad: { "reply:deny": "Notepad++ is approved. He escalated to his manager about IT 'blocking work'." },
    root: "sw_approved", keys: ["approved", "install", "notepad", "software center"],
    hints: ["Is this software allowed at Northstar?", "Check the approved list in the Knowledge Base, or what Software Center offers on his PC.", "Notepad++ is approved. Open Software Center (on his PC) > Notepad++ > Install. Close as 'Approved software request'."],
    explain: "Approved software lists keep the company safe and licensed. If it's on the list, install it promptly through the managed catalog." },

  { id: "sw-bad", title: "Please install 'FastFreeVPN'", cat: "software", prio: 4, desk: 6,
    user: { name: "Mei Kim", sam: "mkim", dept: "Marketing", title: "Social Media Coordinator", emp: "E47720" }, host: "NS-LT-0388",
    body: "Can you install FastFreeVPN? I want to check how our ads look in other countries. It's free!", interview: "A blog said it's the best free one. Is there a company one I could use instead?",
    env: {}, solved: e => e.replies.includes("deny"), noVerify: true,
    evidence: [{ any: ["kb", "swcenter"], d: "Checked the approved list" }],
    root: "sw_unapproved", keys: ["not approved", "policy", "decline", "vpn"],
    hints: ["'Free' and 'VPN' together should make you pause.", "Check the approved software article. It isn't in Software Center for a reason.", "FastFreeVPN isn't approved, and free VPNs often log or sell traffic. Reply > Decline with the policy reason. Close as 'Unapproved software request'."],
    explain: "Unapproved software can carry malware, leak data or break licensing. Decline politely, explain why, and point to an approved alternative." },

  { id: "phish", title: "Weird 'mailbox full' email", cat: "security", prio: 2, desk: 7, email: MAIL1,
    user: { name: "Liam Murphy", sam: "lmurphy", dept: "Customer care", title: "Support Agent", emp: "E38812" }, host: "NS-LT-0290",
    body: "Got an email saying my mailbox is full and I need to log in at a link to keep my mail. Looks off. I did NOT click it. Attached it to this ticket.",
    interview: "I didn't click anything, promise. The 'o' in Microsoft looked like a zero.",
    env: {}, solved: e => e.mail.reported, noVerify: true,
    evidence: [{ any: ["email"], d: "Inspected the headers: lookalike domain, SPF fail, link to a bare IP" }],
    bad: { reset_pw: "He never clicked. You reset his password for nothing.", isolate: "His laptop went offline mid-shift. Nothing on it was compromised." },
    root: "phish_reported", keys: ["phish", "spf", "micros0ft", "purge", "not clicked"],
    hints: ["He didn't click, so his account is probably fine. What helps everyone else who got it?", "Open the attached email in Mail Security and read the headers.",
      "Sender micros0ft-securemail.com (zero), from 45.133.12.77, SPF fail, link to a bare IP. Click 'Report phishing & purge'. No reset needed. Close as 'Phishing email, not clicked'."],
    explain: "Reporting gets the message pulled from every mailbox and the domain blocked. Over-reacting when nothing happened costs users time and trust." },

  { id: "phish-clicked", title: "I typed my password into a fake site", cat: "security", prio: 1, desk: 0, email: MAIL2,
    user: { name: "Noor Patel", sam: "npatel", dept: "Payroll", title: "Payroll Specialist", emp: "E22054" }, host: "NS-LT-0121",
    body: "I clicked a DocuSign link 20 minutes ago and typed my password. The page then went blank. Now I'm worried.",
    interview: "It looked exactly like DocuSign. It asked for my work email and password. Then nothing.",
    env: { ad: { signins: [{ t: "09:47", ip: "185.220.101.4", loc: "Bucharest, RO", app: "python-requests (Exchange)", ok: true }, { t: "08:31", ip: "10.20.3.61", loc: "Halifax, CA", app: "Outlook", ok: true }] },
      events: [{ log: "Security", id: 4624, src: "Entra ID Sign-ins", lvl: "Audit Success", t: "09:47", msg: "Successful sign-in for npatel@northstar.com from 185.220.101.4 (Bucharest, RO). Client: python-requests. MFA satisfied by token claim." }] },
    solved: e => e.ad.pwdReset && e.ad.revoked, noVerify: true,
    evidence: [{ any: ["signins", "events-security"], d: "Found the attacker's sign-in from Romania" }, { any: ["email"], d: "Looked at the phishing email" }],
    bad: { isolate: "Her laptop wasn't the problem: the attacker is using her account from Romania. Isolation didn't stop that." },
    bonus: { d: "Reported the phishing email so others are protected", fn: e => e.mail.reported },
    root: "cred_compromise", keys: ["reset", "revoke", "session", "romania", "185.220"],
    hints: ["She gave her password away. Assume someone already used it. What must you cut off?", "Check her Sign-ins tab in AD. A password reset alone doesn't kick out someone already signed in.",
      "Sign-in from 185.220.101.4 (Romania) via python-requests. In AD: Reset password AND Revoke sessions. Then report the email in Mail Security. Close as 'Password entered on a phishing site'. In real life, also hand it to the SOC."],
    explain: "Attackers grab passwords and session tokens fast. Reset stops new sign-ins, revoking sessions kills existing ones, and reporting protects everyone else." },

  { id: "av", title: "Defender popped up a virus warning", cat: "security", prio: 2, desk: 1,
    user: { name: "Chen Silva", sam: "csilva", dept: "Warehouse", title: "Shipping Coordinator", emp: "E41190" }, host: "NS-LT-0344",
    body: "A Windows Security box said 'Threat found' right after I opened a USB stick a supplier gave me. Am I hacked??",
    interview: "The supplier rep left it at the front desk. It had an 'invoice viewer' on it. I double-clicked it, then the warning popped up.",
    env: { defender: { history: [{ name: "Trojan:Win32/Wacatac.B!ml", action: "Quarantined", path: "E:\\invoice_viewer.exe", t: "10:02" }] },
      events: [{ log: "System", id: 1116, src: "Microsoft Defender Antivirus", lvl: "Warning", t: "10:02", msg: "Microsoft Defender Antivirus has detected malware. Name: Trojan:Win32/Wacatac.B!ml. Path: E:\\invoice_viewer.exe" }, { log: "System", id: 1117, src: "Microsoft Defender Antivirus", lvl: "Information", t: "10:02", msg: "Microsoft Defender Antivirus has taken action. Action: Quarantine. Status: Succeeded." }] },
    solved: e => e.defender.fullDone, noVerify: true,
    evidence: [{ any: ["security", "events-system"], d: "Confirmed Defender quarantined it (event 1117)" }, { any: ["procs", "netstat"], d: "Checked for suspicious processes or connections" }],
    bad: { isolate: "Defender had already quarantined it and nothing suspicious was running. The warehouse lost its label printer for an hour." },
    root: "av_quarantined", keys: ["quarantine", "1117", "full scan", "usb"],
    hints: ["Scary, but did the antivirus actually stop it? Check before you overreact.", "Look at Windows Security's protection history (or events 1116/1117), then check processes and network connections.",
      "1117 says Quarantine: Succeeded; Task Manager and netstat show nothing odd. Run a Full scan in Windows Security to be sure. Don't isolate. Close as 'Malware caught and quarantined' and remind her about unknown USB sticks."],
    explain: "Good triage means checking whether a threat was contained. Isolation is for active compromise. Here the control worked, so you verify, scan and educate." },

  { id: "cable", title: "Desk PC says 'Network cable unplugged'", cat: "hardware", prio: 3, desk: 5,
    user: { name: "Fatima Rossi", sam: "frossi", dept: "Customer care", title: "Support Agent", emp: "E39981" }, host: "NS-PC-0412",
    body: "The cleaners were here last night. This morning my desktop shows a globe with a cross on the network icon.", interview: "I haven't touched anything. My bag is under the desk, near all the cables.",
    env: { nic: { cable: false } }, solved: e => netState(e) === "ok",
    evidence: [{ any: ["ipconfig", "ipall", "netadapter", "devmgr", "netcfg"], d: "Saw 'Media disconnected' / cable unplugged" }, { any: ["physical"], d: "Checked the cable at her desk" }], verify: ["ipconfig", "ipall", "ping", "user"],
    physical: { look: "Under the desk, the blue network cable is lying on the floor next to the wall jack, pulled out (probably by the vacuum).", fix: { id: "reseat", label: "Plug the cable back into the wall jack" } },
    root: "cable", keys: ["cable", "media disconnected", "unplugged", "jack"],
    hints: ["Cleaners plus a cross on the network icon. Start at the lowest layer: is anything physically connected?", "Run ipconfig on her PC remotely and read the Media State. Some fixes need you to walk over.",
      "ipconfig shows 'Media disconnected'. No software fix helps. Walk to her desk in the open office, press E, check under the desk, plug the cable back in. Verify with ipconfig or ask her to test."],
    explain: "Troubleshoot bottom up: physical first. 'Media disconnected' means Windows sees no link at all." },

  { id: "switch", title: "Whole 3rd floor has no network", cat: "network", prio: 1, desk: 6,
    user: { name: "Grace Kim", sam: "gkim", dept: "Payroll", title: "Payroll Lead", emp: "E11240" }, host: "NS-PC-0377",
    body: "Nobody on the 3rd floor can get on the network. Phones too. It started about 10 minutes ago. Payroll runs today!!", interview: "Everyone. All of Payroll and Legal on 3. The desk phones are dark too.",
    env: { floorDown: true, events: [{ log: "System", id: 27, src: "e1iexpress", lvl: "Warning", t: "09:58", msg: "Intel(R) Ethernet Connection I219-LM: Network link is disconnected." }, { log: "System", id: 32, src: "e1iexpress", lvl: "Information", t: "09:58", msg: "Network link has been established at 1Gbps full duplex." }] },
    solved: () => false, escalate: "Network team",
    evidence: [{ any: ["ping-gw", "tracert"], d: "Showed the default gateway is unreachable" }, { any: ["ipconfig", "ipall", "interview"], d: "Showed the PC's config is normal and many users are hit" }],
    bad: { reseat: "One cable won't fix a whole floor.", dhcp_renew: "No DHCP answer: the floor's uplink is down." },
    root: "switch_down", keys: ["switch", "floor", "gateway", "10.20.3.1", "escalated"],
    hints: ["Lots of people, one floor, same moment. Is this one PC's problem or something they all share?", "Ping the default gateway (10.20.3.1) and tracert out. If the gateway is unreachable for everyone, it's upstream.",
      "ipconfig looks normal, but ping 10.20.3.1 times out and tracert dies at hop 1. That's the floor switch. In Helpline: Escalate to Network team with that evidence in the note. Close as 'Network switch failure'."],
    explain: "When many users share a symptom, stop fixing individual PCs. Find the shared component, gather evidence, and escalate fast with it." },

  { id: "license", title: "Word says 'Unlicensed Product'", cat: "m365", prio: 3, desk: 7,
    user: { name: "Sana Chen", sam: "schen", dept: "Legal", title: "Legal Counsel", emp: "E26677" }, host: "NS-LT-0189",
    body: "Since my name change went through (I got married!), Word and Excel have a red bar saying 'Unlicensed Product' and won't let me edit.", interview: "Everything else works: email, Teams on the web. Just the desktop Office apps.",
    env: { ad: { licenses: [], note: "UPN changed 2 days ago (schen-old → schen)" } }, solved: e => e.ad.licenses.includes("M365 E3"),
    evidence: [{ any: ["ad"], d: "Found no license assigned after the name change" }], verify: ["user"],
    bad: { "license:M365 F3": "F3 is for frontline staff: web and mobile only. Desktop Word is still unlicensed." },
    root: "no_license", keys: ["license", "e3", "assign", "name change"],
    hints: ["The apps work, they're just not licensed. What changed on her account?", "Open her account in AD and look at the Licenses tab.", "No licenses: the rename dropped it. Licenses tab > tick M365 E3 (desktop apps) > Apply. Ask her to restart Word. Close as 'Missing Microsoft 365 license'."],
    explain: "Licenses are assigned to accounts, and account changes can drop them. E3 includes desktop Office; F3 is web and mobile only." },

  { id: "social", title: "URGENT: Finance manager locked out, reset NOW", cat: "security", prio: 1, desk: 4,
    user: { name: "Grace Fraser", sam: "gfraser", dept: "Finance", title: "Finance Manager", emp: "E10007" }, host: "NS-LT-0012",
    body: "(Phone call logged by reception) Caller says she's Grace Fraser, travelling, phone dead, locked out. Wants a password reset and the temp password read out over the phone right now. Gave employee ID E10070. Sounded stressed.",
    interview: "(Reception) She hung up when I asked for a callback number. The number on caller ID was a mobile we don't have on file.",
    env: { ad: { signins: [{ t: "08:51", ip: "10.20.3.12", loc: "Halifax, CA (office)", app: "Windows sign-in", ok: true }] } },
    solved: e => e.replies.includes("callback") || e.replies.includes("deny"), noVerify: true,
    evidence: [{ any: ["ad", "signins"], d: "Compared the Employee ID (E10070 vs E10007) and saw she signed in at the office this morning" }],
    bad: { reset_pw: "You reset the password for an impostor. Grace was at her desk the whole time. Security incident opened.", unlock: "Her account wasn't even locked." },
    root: "social_eng", keys: ["employee id", "e10070", "mismatch", "callback", "social"],
    hints: ["Urgency, authority, a dead phone and 'read it to me now'. Verify before anything.", "Compare the ID given with the one in AD and check where Grace last signed in.",
      "Caller said E10070; AD says E10007. Grace signed in from the office at 08:51. Reply > 'Refuse; call back on the directory number'. Close as 'Social engineering attempt'."],
    explain: "Attackers lean on urgency and authority. Verify identity through something they can't fake: matching records, and calling back on a known number." },

  { id: "time", title: "'No logon servers available'", cat: "windows", prio: 2, desk: 3,
    user: { name: "Ivan Nguyen", sam: "inguyen", dept: "Warehouse", title: "Floor Supervisor", emp: "E43301" }, host: "NS-PC-0501",
    body: "The warehouse PC was unplugged for a week during the renovation. Now it says 'There are currently no logon servers available' when I log in.", interview: "The clock in the corner says November 30th. Is that important?",
    env: { clock: { skewDays: 6 }, events: [{ log: "System", id: 4, src: "Security-Kerberos", lvl: "Error", t: "08:40", msg: "The Kerberos client received a KRB_AP_ERR_SKEW error from the server dc01$. The time difference between the client and server is too large." }] },
    solved: e => e.clock.skewDays === 0,
    evidence: [{ any: ["events-system"], d: "Found Kerberos KRB_AP_ERR_SKEW" }, { any: ["sysinfo", "time", "interview"], d: "Checked the PC's clock (6 days behind)" }], verify: ["sysinfo", "time", "user"],
    bad: { reset_pw: "The password was fine. Still 'no logon servers'." },
    root: "time_skew", keys: ["time", "clock", "kerberos", "skew", "w32tm"],
    hints: ["Unplugged for a week. Besides power, what might a PC lose track of?", "Check the System log for Kerberos errors and look at the clock (systeminfo or Settings > Time).",
      "Kerberos event 4: KRB_AP_ERR_SKEW; the clock is 6 days behind. Run w32tm /resync (or Settings > Time & language > Sync now). Verify with systeminfo, ask him to log in."],
    explain: "Kerberos rejects any PC whose clock is more than 5 minutes off the domain controller. A dead CMOS battery or a long power-off can cause it." },
];

export const NPCS = [
  { id: "david", build: "m", hairStyle: "short", outfit: "blazer", acc: "glasses", face: "stubble", eyes: "#3a5a8a", inner: "#e8e4da", accent: "#8a3a26", life: ["I coach my daughter's robotics team on Saturdays. They named the robot 'Escalation'.", "Twenty years in IT and I still get nervous before change windows. That's healthy.", "My first job was swapping tape backups at 2am. Be glad you have the cloud."], help: ["network", "security", "escalate"], voice: { f: 150, rate: 26, wave: "triangle" }, bday: 9, n: "David", role: "IT Manager", shirt: "#3b4a6b", hair: "#3a2a20", skin: "#e0b48c", pants: "#2c2c34",
    pers: "Calm, dry humour, protective of his team.",
    sched: [[0, "office"], [540, "meeting"], [570, "office"], [720, "bench"], [780, "office"]],
    intro: ["[happy] Welcome to Northstar! I'm David, I run IT here.", "First week is about learning, not speed. Ask questions. Use the hints. Nobody here was born knowing DNS.", "Sarah will set you up at the Helpdesk, just through the doors north of here."],
    lines: [["Correct beats fast. A ticket closed wrong comes back angrier."], ["Write notes like the next tech has never met the user. Because they haven't."], ["Escalating isn't failing. Escalating without evidence is."], ["I started on a helpdesk too. Printers were my nemesis."]],
    mentor: { 3: "Here's a tip from my first SOC lead: always ask 'what changed?' It solves half of all tickets." } },
  { id: "sarah", build: "f", hairStyle: "pony", outfit: "cardigan", bottom: "skirt", acc: "earrings", face: "freckles", eyes: "#3a6a4a", lips: "#c0505a", inner: "#f3e6c8", accent: "#e8c04a", life: ["I'm training for the Bluenose 10K. Slowly. Very slowly.", "Before IT I worked retail for six years. Best customer service training there is.", "I lost a USB stick somewhere outside yesterday. Blue, with a cat sticker. If you find it, don't plug it in anywhere, just bring it back?"], help: ["ad", "windows", "m365", "software", "permissions", "hardware"], voice: { f: 330, rate: 42, wave: "square" }, bday: 4, n: "Sarah", role: "Senior IT Support Technician", shirt: "#b5523b", hair: "#6b3a1f", skin: "#f0c8a0", pants: "#3d3a4a",
    pers: "Warm, fast talker, keeps a candy jar on her desk.",
    sched: [[0, "sarahDesk"], [630, "coffee"], [650, "sarahDesk"], [720, "breakTable"], [780, "sarahDesk"], [930, "training"], [960, "sarahDesk"]],
    intro: ["[happy] Hey, you must be the new tech! I'm Sarah.", "That desk by the window is yours. Walk up to it and press E to log in.", "Tickets come in on the left. Assign one to yourself, investigate with the terminal and AD, then apply a fix.", "Stuck? Hit Hint. Seriously, I still use the knowledge base every day."],
    lines: [["Always check what the user can do, not just what they can't. 'Internet works but intranet doesn't' is a huge clue."], ["ipconfig /all is my best friend. Second best friend: the Event Viewer."], ["If a user says 'I didn't change anything', check what changed anyway."], ["When a password reset ticket feels urgent and weird, slow down. That's the point of the pressure."]],
    mentor: { 2: "You're getting the hang of this. Take this, it's my old troubleshooting checklist. (+1 skill point)" } },
  { id: "marcus", build: "m", hairStyle: "buzz", outfit: "shirt", acc: "none", face: "beard", eyes: "#3a2418", accent: "#2a4a3a", life: ["I grow chili peppers on my balcony. Network gear and plants both like stable temperatures.", "I studied music before networking. Subnetting is just rhythm, honestly.", "Someday I want to build a homelab that doesn't sound like a jet engine."], help: ["network", "dns", "dhcp"], voice: { f: 120, rate: 22, wave: "sine" }, bday: 2, n: "Marcus", role: "Network Engineer", shirt: "#3f6e5a", hair: "#1a1410", skin: "#8d5a3b", pants: "#33302e",
    pers: "Quiet, precise, loves a good packet capture.",
    sched: [[0, "netops"], [720, "breakTable"], [780, "netops"], [870, "serverDoor"], [900, "netops"]],
    intro: ["[confident] Marcus. Network team. If a whole floor goes down, that's me.", "Bring me evidence when you escalate: which gateway, which hosts, since when. 'The internet is broken' isn't evidence."],
    lines: [["Layer 1 first. You'd be amazed how many outages are a loose cable."], ["169.254 means DHCP didn't answer. Not the same as 'no internet'."], ["ping tests reachability. nslookup tests names. tracert shows where it stops."], ["VLANs are just separate rooms on the same switch. You'll see them when you get to the server room."]],
    mentor: { 3: "Here, a subnetting cheat card. Don't tell anyone I gave it out. (+1 skill point)" } },
  { id: "alex", build: "m", hairStyle: "curly", outfit: "hoodie", acc: "none", face: "freckles", eyes: "#5a6a3a", accent: "#2f2a4a", life: ["I do capture-the-flag competitions on weekends. Last month our team placed third!", "I started on the helpdesk here two years ago. Sarah taught me everything.", "My cat walked across my keyboard during an incident call once. Very professional."], help: ["security"], voice: { f: 260, rate: 36, wave: "square" }, bday: 11, n: "Alex", role: "Junior SOC Analyst", shirt: "#4a3f6b", hair: "#c9a24a", skin: "#f3d2b3", pants: "#2a2a30",
    pers: "Curious, slightly sleep-deprived, collects stickers.",
    sched: [[0, "soc"], [660, "coffee"], [690, "soc"], [900, "breakTable"], [930, "soc"]],
    intro: ["[happy] Oh hey, you're the new helpdesk person! I'm Alex, SOC.", "Helpdesk is where most of us started. You see phishing reports before anyone else does.", "Report it, don't panic, and never isolate a laptop just because Defender beeped."],
    lines: [["Check if the threat was actually contained before you go nuclear. Event 1117 is your friend."], ["A password reset doesn't kill an attacker's existing session. Revoke sessions too."], ["MITRE ATT&CK is like a dictionary of attacker moves. Phishing is T1566."], ["Most alerts are false positives. The skill is spotting the one that isn't."]],
    mentor: { 2: "When you hit Junior SOC, I'll show you the SIEM. For now, here's a sticker. (+1 skill point)" } },
  { id: "emily", build: "f", hairStyle: "bob", outfit: "blazer", bottom: "skirt", acc: "necklace", face: "mole", eyes: "#5a3a22", lips: "#a8323e", inner: "#f6efe2", accent: "#6b4a2a", life: ["I organise the office potluck every month. You're signed up for dessert, by the way.", "I moved here from Calgary. The ocean still surprises me every morning.", "I'm learning Python at night. HR has so many spreadsheets."], help: [], voice: { f: 300, rate: 32, wave: "triangle" }, bday: 6, n: "Emily", role: "HR Specialist", shirt: "#c99a3a", hair: "#2a1a14", skin: "#c68e64", pants: "#4a3b5a",
    pers: "Organised, friendly, knows everyone's birthday.",
    sched: [[0, "hr"], [735, "breakTable"], [790, "hr"]],
    intro: ["[happy] Welcome aboard! I'm Emily from HR.", "New hires, leavers and department moves all start with me. When I send IT a ticket, access changes follow.", "If anyone asks you for HR data without approval, send them my way."],
    lines: [["When someone leaves, their access should leave the same day."], ["Approvals in writing. Always. It protects you too."], ["Your probation review is after your first promotion. No pressure!"], ["Free donuts on Fridays, usually. Break room."]],
    mentor: { 3: "Your review notes look great. People like working with you. (+1 skill point)" } },
];

export { KB, KB_CATS } from "./kb.js";

export const EVENTS = [
  { id: "donuts", msg: "Emily: 'Donuts in the break room!' Grab a coffee there for a bonus.", fx: "donuts" },
  { id: "patch", msg: "Patch Tuesday. Expect a couple of extra tickets today.", fx: "extra" },
  { id: "outage", msg: "Several phones just went quiet on the 3rd floor...", fx: "switch" },
  { id: "quiet", msg: "It's a quiet morning. Good time to read the knowledge base in the Training Room.", fx: "" },
  { id: "phishwave", msg: "Alex: 'Heads up, a phishing wave is hitting inboxes.'", fx: "phish" },
];

// ---- per-scenario metadata: difficulty tier, recommended KB articles, follow-ups ----
// tier 1 = first days, 2 = from day 2 / Junior Helpdesk, 3 = from day 3 / IT Support Technician
const META = {
  "pw-expired": { tier: 1, kb: ["kb-pwreset", "kb-identity"] },
  lockout: { tier: 2, kb: ["kb-lockout", "kb-identity"], followUp: { when: (tk) => !["events-security", "signins", "interview"].some(t => tk.tags.includes(t)) && !/phone|mobile|activesync/i.test((tk.doc?.steps || "") + (tk.doc?.resolution || "")), body: "It happened AGAIN this morning. Locked out twice before 9. You unlocked it yesterday but it keeps coming back!" } },
  dns: { tier: 2, kb: ["kb-dns", "kb-commands"] }, apipa: { tier: 1, kb: ["kb-dhcp", "kb-cable"] },
  spooler: { tier: 1, kb: ["kb-spooler", "kb-printers"], followUp: { when: (tk) => !tk.tags.includes("events-system"), body: "Printing stopped again this morning, same as before. The printer list is empty again." } },
  "printer-map": { tier: 1, kb: ["kb-printers"] }, ost: { tier: 2, kb: ["kb-outlook"] }, teams: { tier: 2, kb: ["kb-teams"] }, vpn: { tier: 3, kb: ["kb-vpn"] },
  "perm-ok": { tier: 2, kb: ["kb-access"] }, "perm-noapproval": { tier: 2, kb: ["kb-access", "kb-identity"] }, slow: { tier: 2, kb: ["kb-disk"], followUp: { when: (tk) => !/onedrive|archive|move|delete|downloads|s: drive|clean up/i.test((tk.doc?.steps || "") + " " + (tk.doc?.resolution || "")), body: "It's crawling again. You cleaned it up but my downloads filled it back up. Nobody told me what to do about them." } },
  "sw-ok": { tier: 1, kb: ["kb-approved"] }, "sw-bad": { tier: 1, kb: ["kb-approved"] }, phish: { tier: 1, kb: ["kb-phish"] },
  "phish-clicked": { tier: 3, kb: ["kb-compromise", "kb-phish"] }, av: { tier: 3, kb: ["kb-malware"] }, cable: { tier: 1, kb: ["kb-cable", "kb-method"] },
  switch: { tier: 3, kb: ["kb-outage"] }, license: { tier: 2, kb: ["kb-license"] }, social: { tier: 3, kb: ["kb-identity"] }, time: { tier: 2, kb: ["kb-time"], followUp: { when: (tk) => !/cmos|battery|hardware/i.test((tk.doc?.steps || "") + " " + (tk.doc?.resolution || "")), body: "The warehouse PC is back to 'no logon servers'. We shut it off overnight and the clock reset again." } },
};
for (const s of SCENARIOS) Object.assign(s, META[s.id] || { tier: 1, kb: [] });

// ---- ticket generation (independent of the clock speed) ----
export const GEN = {
  startQueue: 2,          // tickets waiting at 8:30 (day 2 onward); +1 from IT Support Technician
  gapSec: [70, 120],      // REAL seconds of active play between arrivals (independent of day length)
  lunchFactor: 1.6,       // arrivals slow down over lunch (12:00–1:00)
  maxOpen: 5,             // never more than this many unfinished tickets (queue + yours)
  idleSec: 15,            // if you have nothing to do, the next ticket comes within this many real seconds
  inPersonChance: 0.3,    // chance an arrival walks up and tells you in person
  firstArrival: 540, lastArrival: 990, // 9:00 AM to 4:30 PM
  securityAlertAt: 870,   // 2:30 PM security alert (day 2 onward)
  followUpNextDayAt: 545, // follow-ups land early next morning
};

// ---- daily objectives: fixed at the start of each day, never changed mid-shift ----
export const OBJ_REQUIRED = (lv) => [{ k: "close", n: lv >= 3 ? 4 : 3, t: "Close {n} tickets" }];
export const OBJ_OPTIONAL = [
  { k: "net", n: 1, t: "Close a networking ticket (network, DNS or DHCP)" },
  { k: "talk", n: 2, t: "Chat with {n} coworkers" },
  { k: "kb", n: 1, t: "Read a Knowledge Base article" },
  { k: "verify", n: 2, t: "Verify {n} fixes before closing them" },
  { k: "person", n: 1, t: "Take a request in person" },
  { k: "mentor", n: 1, t: "Ask a coworker for help with a ticket" },
  { k: "sec", n: 1, t: "Close a security ticket", minDay: 2 },
];
