// PATCH & PIXEL — Knowledge Base. Each article: symptoms, diagnosis (with commands and what to look for), fix, verification, and when to escalate.
export const KB_CATS = ["Windows troubleshooting", "Networking", "DNS and DHCP", "Active Directory", "Microsoft 365", "Printers", "Security and phishing", "Helpdesk practice"];
const A = (id, t, cat, tags, s) => ({ id, t, cat, tags, b: [
  s.sym && `<h4>Symptoms</h4><p>${s.sym}</p>`, s.diag && `<h4>Diagnose</h4><ol>${s.diag.map(x => `<li>${x}</li>`).join("")}</ol>`,
  s.fix && `<h4>Fix</h4><ol>${s.fix.map(x => `<li>${x}</li>`).join("")}</ol>`, s.ver && `<h4>Verify</h4><p>${s.ver}</p>`, s.esc && `<h4>Escalate when</h4><p>${s.esc}</p>`, s.why && `<h4>Why it happens</h4><p>${s.why}</p>`].filter(Boolean).join("") });
const c = (x) => `<code>${x}</code>`;

export const KB = [
  A("kb-commands", "Command cheat sheet (CMD and PowerShell)", "Windows troubleshooting", "commands terminal powershell cmd ipconfig ping nslookup get-service", {
    sym: "Reference for the commands available on Northstar technician sessions. Commands run on the PC you're connected to (Remote selector on the taskbar).",
    diag: [`${c("ipconfig")} / ${c("ipconfig /all")}: address, mask, gateway, DNS servers, DHCP details.`, `${c("ping &lt;host&gt;")}: reachability. Try an IP first (${c("ping 10.20.0.20")}), then a name (${c("ping intranet")}).`, `${c("nslookup &lt;name&gt;")}: is DNS answering, and which server answered?`, `${c("tracert &lt;host&gt;")}: where along the path traffic stops.`, `${c("netstat -ano")}, ${c("arp -a")}, ${c("systeminfo")}, ${c("hostname")}, ${c("whoami")}.`, `PowerShell: ${c("Get-Service [-Name]")}, ${c("Get-Process")}, ${c("Get-ComputerInfo")}, ${c("Get-NetIPConfiguration")}, ${c("Get-NetAdapter")}, ${c("Get-DnsClientServerAddress")}, ${c("Get-EventLog -LogName System -Newest 10")}.`, `AD (from Junior Helpdesk Technician): ${c("Get-ADUser user -Properties *")}, ${c("Unlock-ADAccount")}, ${c("Set-ADAccountPassword -Reset")}, ${c("Get-ADGroupMember")}, ${c("Add-ADGroupMember")}.`],
    fix: [`Changes: ${c("ipconfig /release")} then ${c("/renew")}, ${c("ipconfig /flushdns")}, ${c("Restart-Service Spooler")}, ${c("net start &lt;service&gt;")}, ${c("w32tm /resync")}, ${c("certutil -pulse")}, ${c("Set-DnsClientServerAddress -InterfaceAlias Ethernet -ResetServerAddresses")}.`],
    ver: "Always re-run the command that showed the problem. Tab completes commands and parameters; Up/Down recalls history; Ctrl+L clears." }),
  A("kb-method", "Troubleshooting method: diagnose, change one thing, verify", "Helpdesk practice", "method process diagnose verify layer", {
    sym: "Use this on every ticket. Scoring at Northstar rewards diagnosis before changes, and verification after.",
    diag: ["Read the ticket. Ask: what changed? Who else is affected?", "Ask the user for detail (Chat app, or walk to their desk).", "Work bottom up: physical link → IP address → gateway → DNS → application → account.", "Collect evidence with tools before touching settings."],
    fix: ["Change one thing at a time, in the most targeted way.", "Never make security-sensitive changes (resets, group access, isolation) without evidence and approval."],
    ver: "Re-run your diagnostic, then ask the user to test. Only then mark resolved, and document what you found, what you did and how you verified it.", esc: "Many users share the symptom, a server/network device is at fault, or a security incident is suspected." }),
  A("kb-disk", "Slow PC: check disk space first", "Windows troubleshooting", "slow performance disk space storage cleanup 2013", {
    sym: "Everything is slow, getting worse over weeks; apps take a long time to open.",
    diag: [`${c("Get-ComputerInfo")} or Settings &gt; System &gt; Storage: free space on C:. Under ~10% free is a problem; under 2 GB is critical.`, `System log event <b>2013</b> (srv): "disk at or near capacity".`, "Task Manager: rule out a single process pinning the CPU."],
    fix: ["Settings &gt; System &gt; Storage &gt; Clean up temporary files (Windows Update cleanup, temp, Downloads cache).", "Ask the user to move old downloads to OneDrive or the S: drive."],
    ver: "Free space is back above 20 GB; the user confirms apps open normally.", esc: "Disk is full of business data that can't be moved: request a larger drive (Tier 2)." }),
  A("kb-time", "Sign-in fails: clock skew and Kerberos", "Windows troubleshooting", "kerberos time clock skew logon servers w32tm 4", {
    sym: "\"There are currently no logon servers available\", usually after a PC was powered off for a long time.",
    diag: [`System log: Security-Kerberos event <b>4</b>, ${c("KRB_AP_ERR_SKEW")}.`, `${c("systeminfo")} or Settings &gt; Time & language: is the clock days behind?`],
    fix: [`${c("w32tm /resync")}, or Settings &gt; Time & language &gt; Sync now.`],
    ver: `${c("systeminfo")} shows the clock in sync with DC01; the user can sign in.`, why: "Kerberos rejects any machine whose clock is more than 5 minutes off the domain controller.", esc: "The clock drifts again after a reboot: the CMOS battery needs replacing (hardware)." }),
  A("kb-cable", "No network: start at the physical layer", "Networking", "cable media disconnected link physical unplugged", {
    sym: "A cross on the network icon; \"Network cable unplugged\".",
    diag: [`${c("ipconfig")} shows <b>Media State: Media disconnected</b>.`, `${c("Get-NetAdapter")} Status = Disconnected; Device Manager says "network cable is unplugged".`, "Visit the desk: is the cable seated in the PC and the wall jack? Are the link lights on?"],
    fix: ["Reseat or replace the patch cable. No software change fixes a missing link."],
    ver: `${c("ipconfig")} shows a 10.20.3.x address; ${c("ping 10.20.3.1")} replies.`, esc: "Cable and jack are fine but there's still no link: the switch port may be dead (Network team)." }),
  A("kb-outage", "Many users down: identify a shared failure and escalate", "Networking", "outage switch floor gateway escalate tracert", {
    sym: "Several people (and desk phones) lost the network at the same time.",
    diag: [`${c("ipconfig")}: is the PC's config normal?`, `${c("ping 10.20.3.1")}: is the floor gateway reachable?`, `${c("tracert google.com")}: does it die at hop 1?`, "Ask how many people are affected and since when. Check Server Manager in the Server Room."],
    fix: ["Don't fix PCs one at a time. Escalate to the Network team with your evidence: which gateway, which hosts, since when."],
    ver: "The Network team acknowledges; users are told an outage is being worked on.", esc: "Immediately: this is a network team issue." }),
  A("kb-vpn", "VPN errors", "Networking", "vpn certificate remote 13801 intune ike", {
    sym: "Remote user's internet works but the VPN fails with \"authentication failed\".",
    diag: ["Confirm their internet works (ping a public site).", "Application log: RasClient event 20227, error <b>13801</b> (IKE credentials unacceptable).", "Certificates on the PC: is the 'Northstar VPN Device' certificate expired?"],
    fix: ["Off-site: renew the certificate through Intune (SCEP) in the Certificates app.", `On the office network: ${c("certutil -pulse")} triggers autoenrollment. (Off-site it fails: the CA isn't reachable.)`],
    ver: "The certificate shows Valid with a new expiry; the user reconnects.", why: "Reinstalling the VPN client doesn't help: the device's identity certificate is what expired." }),
  A("kb-dns", "DNS troubleshooting", "DNS and DHCP", "dns nslookup name resolution intranet 192.168", {
    sym: "IP addresses work, names don't: \"can't find server\" for the intranet or S: drive.",
    diag: [`${c("ping 10.20.0.20")} (intranet by IP) works?`, `${c("nslookup intranet.northstar.local")} fails or times out?`, `${c("ipconfig /all")} or ${c("Get-DnsClientServerAddress")}: company DNS is <b>10.20.0.10</b> and <b>10.20.0.11</b>. Anything else (192.168.x.x, 8.8.8.8) is wrong in the office.`],
    fix: ["Settings &gt; Network & internet &gt; DNS server assignment: Automatic (DHCP).", `PowerShell: ${c("Set-DnsClientServerAddress -InterfaceAlias Ethernet -ResetServerAddresses")}.`, "Public DNS (8.8.8.8) is not a fix: it can't resolve internal names."],
    ver: `${c("nslookup intranet.northstar.local")} returns 10.20.0.20 from dc01.northstar.local.` }),
  A("kb-dhcp", "DHCP and 169.254 (APIPA) addresses", "DNS and DHCP", "dhcp apipa 169.254 renew lease 1001", {
    sym: "Yellow warning on the network icon, \"Unidentified network\".",
    diag: [`${c("ipconfig")} shows an <b>Autoconfiguration IPv4 Address 169.254.x.x</b> and no gateway.`, "System log: Dhcp-Client event <b>1001</b>.", "If the link lights are on, the cable is fine; if Media disconnected, see the physical layer article."],
    fix: [`${c("ipconfig /release")} then ${c("ipconfig /renew")}, or Settings &gt; Disable and re-enable adapter.`, "Don't set a static IP as a 'fix': it causes conflicts later."],
    ver: `${c("ipconfig")} shows 10.20.3.x with gateway 10.20.3.1.`, esc: "Renew fails for many users on the same floor: DHCP or the switch is down (check Server Manager, then Network team)." }),
  A("kb-pwreset", "Password resets (expired or forgotten)", "Active Directory", "password reset expired ad must change", {
    sym: "\"Your password has expired and must be changed\", or a forgotten password.",
    diag: ["Verify identity first (see the identity article).", "AD Users & Computers &gt; user &gt; Account tab: Password expired? Locked out? Last set?"],
    fix: ["Reset password with a temporary password and keep <b>User must change at next logon</b> ticked.", `PowerShell: ${c("Set-ADAccountPassword -Identity user -Reset")}.`],
    ver: "Ask the user to sign in and set their own password.", why: "Never read a password aloud to someone you haven't verified." }),
  A("kb-lockout", "Account lockouts", "Active Directory", "lockout locked 4740 activesync phone unlock", {
    sym: "Account locks repeatedly, often shortly after a password change.",
    diag: [`AD &gt; Account tab: Locked out = Yes, Bad logon count. Or ${c("Get-ADUser user -Properties *")}.`, "Security log event <b>4740</b>: the <b>Caller Computer</b> is what's sending the bad password. AD Sign-ins tab shows failures by client.", "Common sources: phone mail apps, saved credentials, mapped drives."],
    fix: [`Unlock the account (AD console or ${c("Unlock-ADAccount")}).`, "Fix the source: tell the user to update the password on that device."],
    ver: "Account stays unlocked; the user signs in.", why: "Unlocking without fixing the source means it locks again: expect a follow-up ticket." }),
  A("kb-identity", "Verifying identity before account changes", "Active Directory", "identity verify social engineering employee id callback", {
    sym: "Any request for a reset, unlock, MFA change or access, especially urgent or by phone.",
    diag: ["The Employee ID given must match AD exactly.", "Check where the account last signed in (AD Sign-ins tab).", "Phone requests: call back on the number in the directory, never one the caller gives."],
    fix: ["If anything doesn't match, refuse politely and use the callback process (Helpline &gt; Reply)."],
    ver: "Note in the ticket how identity was verified.", why: "Urgency and authority ('the CEO needs this now') are pressure tactics, not reasons to skip steps." }),
  A("kb-access", "Access requests and least privilege", "Active Directory", "permissions group approval least privilege file share grp", {
    sym: "\"Access denied\" on a share, or a request for new access.",
    diag: ["Is there written approval from the manager or data owner?", "AD &gt; Member Of: which groups does the user have now?"],
    fix: ["Add the approved group only: GRP-Dept-RW (edit) or GRP-Dept-RO (read).", "On a department move, remove old groups too.", "No approval: reply asking for written approval. Never add users to Domain Admins from a helpdesk ticket."],
    ver: "User signs out and in, then opens the share." }),
  A("kb-outlook", "Outlook won't connect", "Microsoft 365", "outlook ost profile data file 1000", {
    sym: "Outlook stuck on \"Trying to connect\" while webmail works.",
    diag: ["Webmail working proves the account and mailbox are fine.", "Application log: Outlook event <b>1000</b> about the .ost data file.", "Control Panel &gt; Mail: profile and data file size (limit 50 GB)."],
    fix: ["Control Panel &gt; Mail: Add a new profile, set it as default ('Always use this profile').", "A password reset doesn't help here."],
    ver: "The user reopens Outlook and mail syncs." }),
  A("kb-teams", "Teams blank or crashing", "Microsoft 365", "teams cache white screen localcache", {
    sym: "Teams opens to a white window after an update.",
    diag: ["Application log: ms-teams cache error.", "Task Manager: is ms-teams.exe still running?"],
    fix: ["End ms-teams in Task Manager first (files in use can't be deleted).", "File Explorer: AppData &gt; Local &gt; Packages &gt; MSTeams_8wekyb3d8bbwe &gt; LocalCache &gt; Microsoft &gt; MSTeams: delete the contents.", `PowerShell: ${c("Stop-Process -Name ms-teams")} then ${c("Remove-Item &lt;path&gt; -Recurse")}.`],
    ver: "The user reopens Teams; it rebuilds the cache and loads." }),
  A("kb-license", "Microsoft 365 licensing", "Microsoft 365", "license unlicensed product e3 f3", {
    sym: "\"Unlicensed Product\" in Word or Excel.",
    diag: ["AD &gt; Licenses tab: is a license assigned? Account renames can drop it."],
    fix: ["Assign <b>M365 E3</b> for office staff (desktop apps). <b>F3</b> is web and mobile only."],
    ver: "The user restarts Word and can edit." }),
  A("kb-printers", "Printer names and mapping", "Printers", "printer print01 map add-printer canon", {
    sym: "A printer is missing from the user's list.",
    diag: ["Settings &gt; Printers: what's installed?", `Shared printers on print01: ${c("\\\\print01\\2F-HP-East")}, ${c("\\\\print01\\3F-Canon-Copy")}, ${c("\\\\print01\\Lobby-Xerox")}.`],
    fix: [`Settings &gt; Printers &gt; Add printer, or ${c("Add-Printer -ConnectionName \\\\print01\\3F-Canon-Copy")}.`],
    ver: "The printer appears in the list; the user prints a test page." }),
  A("kb-spooler", "Nothing prints: the Print Spooler", "Printers", "spooler service 7031 restart printing", {
    sym: "Nothing prints from any app; the printer list is empty.",
    diag: [`${c("Get-Service Spooler")} or Computer Management &gt; Services: Stopped?`, "System log event <b>7031</b>: the spooler terminated unexpectedly (often a bad driver)."],
    fix: [`Start it: Services &gt; Print Spooler &gt; Start, ${c("Restart-Service Spooler")}, or ${c("net start spooler")}.`],
    ver: "Printers reappear; the user prints.", esc: "It crashes again: the driver needs investigating (Tier 2). Expect a follow-up if the cause wasn't checked." }),
  A("kb-phish", "Handling phishing reports", "Security and phishing", "phishing email spf headers report purge", {
    sym: "A user reports a suspicious email.",
    diag: ["Open it in Mail Security: sender domain (lookalikes like micros0ft), <b>SPF/DKIM</b> results, where links really point.", "Ask: did you click? Did you enter a password? Did you open an attachment?"],
    fix: ["Not clicked: Report phishing & purge. No reset needed.", "Entered a password: reset password AND revoke sessions (see account compromise).", "Opened an attachment: check Windows Security, scan, escalate if anything ran."],
    ver: "The message is purged from all mailboxes." }),
  A("kb-compromise", "Compromised account response", "Security and phishing", "compromise sign-in revoke session reset romania", {
    sym: "A user typed their password into a fake page, or sign-ins appear from unexpected places.",
    diag: ["AD &gt; Sign-ins tab: unfamiliar IPs, countries or clients (e.g. python-requests)."],
    fix: ["Reset the password <b>and</b> revoke all sign-in sessions: a reset alone doesn't end existing sessions.", "Report the phishing email; hand the case to the SOC."],
    ver: "Sign-ins tab shows sessions revoked; the user signs in again with a new password." }),
  A("kb-malware", "Antivirus alerts: triage", "Security and phishing", "malware defender quarantine 1116 1117 isolate usb", {
    sym: "Windows Security shows \"Threat found\".",
    diag: ["Windows Security &gt; Protection history, or System events <b>1116</b> (detected) and <b>1117</b> (action taken).", "Task Manager and netstat: anything odd still running or connecting out?"],
    fix: ["Quarantine succeeded and nothing odd: run a Full scan and educate the user.", "Isolate only for active compromise: failed quarantine, suspicious processes, strange outbound connections."],
    ver: "Full scan finishes clean." }),
  A("kb-approved", "Approved software list", "Helpdesk practice", "software install approved software center notepad vpn", {
    sym: "A user asks for software to be installed.",
    diag: ["Approved: Microsoft 365, Teams, Zoom, Slack, Adobe Reader, 7-Zip, Notepad++, Chrome, Firefox.", "If it isn't in Software Center on the user's PC, it isn't approved."],
    fix: ["Approved: install from Software Center.", "Not approved (free VPNs, torrent clients, 'optimisers'): decline with the policy reason and suggest an approved alternative."],
    ver: "Software Center shows Installed." }),
  A("kb-docs", "Writing good ticket notes", "Helpdesk practice", "documentation notes ticket resolution", {
    sym: "Every closed ticket.",
    fix: ["Troubleshooting steps: what you checked, with which tool, and what it showed.", "Resolution: what fixed it and what the user should do next.", "Pick the real root cause, not the symptom."],
    ver: "Example: \"ipconfig showed 169.254 address, DHCP event 1001. Ran ipconfig /renew, got 10.20.3.118. User confirmed.\"" }),
];
