export const systems = [
  { id: "operator", zone: "operator", code: "PC", label: "Operator PC", short: "Operator PC", role: "Local workspace", model: "laptop", position: [-6.8, 0, 3.45], flat: [12, 69] },
  { id: "student", zone: "workforce", code: "VM", label: "StudVM", short: "StudVM", role: "Assumed breach", model: "student", position: [-2.9, 0, 3.4], flat: [37, 69] },
  { id: "application", zone: "services", code: "APP", label: "App server", short: "App", role: "Service logs", model: "server", position: [1.35, 0, 3.0], flat: [63, 69] },
  { id: "files", zone: "services", code: "FILE", label: "File server", short: "Files", role: "Share audit", model: "files", position: [5.95, 0, 3.55], flat: [87, 69] },
  { id: "collector", zone: "monitor", code: "LOG", label: "Log collector", short: "Collector", role: "Forwarded logs", model: "collector", position: [5.7, 0, -4.4], flat: [87, 29] },
  { id: "directory", zone: "workforce", code: "AD", label: "Directory", short: "Directory", role: "Identity audit", model: "directory", position: [-2.30, 0, -4.55], flat: [43, 29] },
  { id: "validation", zone: "monitor", code: "QA", label: "Validation server", short: "Validation", role: "Health checks", model: "validation", position: [-5.65, 0, -4.15], flat: [18, 29] },
];

export const zones = [
  { id: "operator", label: "Local operator", color: "#9dddc4", bounds: [-8.65, -5.02, 1.64, 5.35] },
  { id: "workforce", label: "Workforce forest", domain: "workforce.example", color: "#97bfdc", bounds: [-4.95, -0.36, -6.24, 5.35] },
  { id: "services", label: "Services forest", domain: "services.example", color: "#e6c078", bounds: [-0.26, 7.79, 1.05, 5.47] },
  { id: "monitor", label: "Monitoring", color: "#c6b8ef" },
];

export const paths = [
  { id: "rdp", from: "operator", to: "student", label: "RDP session" },
  { id: "intake", from: "student", to: "application", label: "Case intake" },
  { id: "share", from: "application", to: "files", label: "Share audit" },
  { id: "forward", from: "files", to: "collector", label: "Forwarded evidence" },
  { id: "directory-log", from: "collector", to: "directory", label: "Event origin" },
  { id: "grant", from: "application", to: "directory", label: "Unapproved grant" },
  { id: "verify", from: "directory", to: "validation", label: "Service verification" },
  { id: "return", from: "validation", to: "operator", label: "Evidence handoff" },
];

function eventQuery(log, ids) {
  return [
    "Get-WinEvent -FilterHashtable @{",
    `  LogName = '${log}'`,
    `  Id = ${ids.join(", ")}`,
    "  StartTime = (Get-Date).AddHours(-24)",
    "} -MaxEvents 100 |",
    "  Select-Object TimeCreated, Id,",
    "    RecordId, MachineName, Message",
  ].join("\n");
}
const security = (...ids) => eventQuery("Security", ids);
const locationCommand = '$env:COMPUTERNAME\nGet-Location';
const sampleHash = "68c2e11ee94cf7a6e80ec62d1b1cce2a8ee0c2a2cf70738914ade741b2f846ec";
const hashCommand = "Get-FileHash -LiteralPath '.\\case\\evidence.evtx' -Algorithm SHA256";

export const stages = [
  {
    id: "setup", label: "PC", system: "operator", action: "Local case workspace", tone: "baseline",
    title: "Start at the operator PC",
    summary: "The operator PC holds the notes, intake files, and evidence. The inventory starts with this machine.",
    evidence: "Record the local machine and working folder. Read the access entry in the fictional case manifest.",
    decision: "Use the manifest to identify the assigned start system and confirm the access method.",
    control: "Keep the evidence workspace separate from the exercise session.",
    checks: [
      { label: "Local context", source: "Operator PC • PowerShell", command: locationCommand, output: "OPERATOR-PC\n\nPath\n----\nC:\\Cases\\AD-Exposure", note: "This is the local work and reporting folder. The interactive lab session has not started." },
      { label: "Case intake", source: "Operator PC • case manifest", command: "(Get-Content '.\\case\\manifest.json' -Raw |\n  ConvertFrom-Json).Access", output: "Method   StartRole       Access\n------   ---------       ------\nRDP      Student VM      Provided", note: "The manifest describes an assigned starting session. It contains no inventory of the remaining servers." },
    ],
  },
  {
    id: "baseline", label: "RDP", system: "student", action: "RDP to the assigned StudVM", tone: "baseline", path: "rdp",
    title: "Enter the assumed-breach VM",
    summary: "The operator opens the assigned RDP session from the PC. StudVM is the assumed-breach starting point inside the fictional environment.",
    evidence: "Record the host context inside the RDP window. Check the local sign-in record and timestamp.",
    decision: "Treat StudVM as the starting point for the case. Record the local PC and remote session as separate systems.",
    control: "Record the session boundary in notes and keep local evidence on the operator PC.",
    checks: [
      { label: "Remote context", source: "StudVM • assigned RDP session", command: "$env:COMPUTERNAME\nGet-Date -Format o", output: "STUDVM\n2026-02-12T09:00:44.0000000+00:00", note: "The host name comes from inside the RDP session. It identifies the assigned VM." },
      { label: "Session event", source: "StudVM • Security log", command: security(4624), output: "09:00:41Z  4624  Record 1042\nMachine    STUDVM\nLogonType  10 (RemoteInteractive)\nAccount    demo.student", note: "Type 10 is the remote-interactive logon. Save the destination, account, and time for the session record." },
    ],
  },
  {
    id: "protection", label: "Protect", system: "student", action: "App Control blocks an execution request", tone: "protection",
    title: "Watch protection act on StudVM",
    summary: "A simulated execution request reaches App Control on StudVM. The policy blocks it and writes an event.",
    evidence: "Find the enforced block record and its associated signature record in the local Code Integrity log.",
    decision: "Record which policy blocked the request and preserve the activity ID. Follow the separate app incident from the case intake.",
    control: "Keep App Control in enforcement and retain the Code Integrity records needed to investigate blocks.",
    checks: [
      { label: "Policy block", source: "StudVM • Code Integrity Operational", command: eventQuery("Microsoft-Windows-CodeIntegrity/Operational", [3077]), output: "09:02:11Z  3077  Record 1060\nMachine    STUDVM\nPolicy     Demo Workstation Policy\nFile       fixture.exe\nOutcome    Blocked", note: "3077 is an enforced App Control block. The scene stops the request at the policy boundary and shows the resulting event." },
      { label: "Signature event", source: "StudVM • Code Integrity Operational", command: eventQuery("Microsoft-Windows-CodeIntegrity/Operational", [3089]), output: "09:02:11Z  3089  Record 1061\nFile       fixture.exe\nActivity   Matches record 1060\nSignatures 0", note: "Use the System Correlation ActivityID to match 3089 to the block. This sample has no signatures." },
    ],
  },
  {
    id: "trace", label: "Trace", system: "application", action: "App server identified in case intake", tone: "signal", path: "intake",
    title: "Find the app server in the intake",
    summary: "A separate incident record names the app server as the destination of an unexpected service sign-in.",
    evidence: "Confirm the destination from the intake record, then review the server-side logon.",
    decision: "The service owner has no matching job. Keep the event and check the recorded storage dependency.",
    control: "Alert on service sign-ins from sources outside the approved inventory.",
    checks: [
      { label: "Intake record", source: "Operator PC • supplied case intake", reveals: ["application"], command: "Import-Csv '.\\case\\intake.csv' |\n  Select-Object TimeUtc, Destination, Signal", output: "TimeUtc   Destination  Signal\n-------   -----------  ------\n09:05Z    APP-SIM      Unexpected logon", note: "The intake identifies a destination. The route on the map represents the evidence being followed." },
      { label: "Logon", source: "App server • Security log", command: security(4624, 4625), output: "09:05:02Z  4624  Record 2087\nAccount    svc-demo\nLogonType  3 (Network)\nSource     192.0.2.24", note: "The destination saw network authentication. Check the application record before inferring workload activity." },
      { label: "Dependency", source: "Operator PC • service owner record", command: "Import-Csv '.\\case\\service-owner.csv' |\n  Select-Object Service, Storage, JobMatch", output: "Service     Storage    JobMatch\n-------     -------    --------\nDemoApp     FILE-SIM   None", note: "The service owner names the storage dependency. This identifies the next system to check.", reveals: ["files"], revealPath: "share" },
    ],
  },
  {
    id: "share", label: "Share", system: "files", action: "Share activity confirmed", tone: "signal", path: "share",
    title: "Check the file server",
    summary: "The service owner names the file server. Its share audit gives a second timestamp for the same service identity.",
    evidence: "Compare the account and source in the share event with the app record. Review the detailed access check separately.",
    decision: "Carry the two record IDs and the time window into the forwarded-log review.",
    control: "Enable share auditing where it supports the retention and investigation plan.",
    checks: [
      { label: "Share event", source: "File server • Security log", command: security(5140), output: "09:06:12Z  5140  Record 3105\nAccount    svc-demo\nShare      DemoReports\nSource     192.0.2.24", note: "5140 identifies access to the share. Use the server, source, and account for correlation." },
      { label: "File check", source: "File server • Security log", command: security(5145), output: "09:06:12Z  5145  Record 3106\nShare      DemoReports\nRelative   Daily\\status.txt\nRequested  ReadData", note: "5145 shows the access check and relative object. It does not establish that a file was copied." },
    ],
  },
  {
    id: "collect", label: "Logs", system: "collector", action: "Collector reveals a directory source", tone: "signal", path: "forward",
    title: "Correlate the forwarded logs",
    summary: "The case subscription names a central log collector. Its forwarded records point to a directory event source.",
    evidence: "Read the subscription inventory, check collector status, and match forwarded records to their originating machines.",
    decision: "Follow the directory event to its source and verify the actor, group, and affected member there.",
    control: "Check source coverage and retention before relying on a missing event.",
    checks: [
      { label: "Subscription", source: "Operator PC • event collection inventory", command: "Import-Csv '.\\case\\subscriptions.csv' |\n  Select-Object Collector, Subscription", output: "Collector  Subscription\n---------  ------------\nLOG-SIM    Case Windows Security", reveals: ["collector"], note: "The subscription inventory identifies LOG-SIM as the evidence collector." },
      { label: "Collector health", source: "Log collector • channel properties", command: "Get-WinEvent -ListLog ForwardedEvents |\n  Select-Object LogName, IsEnabled, RecordCount", output: "LogName          IsEnabled RecordCount\n-------          --------- -----------\nForwardedEvents       True        1184", note: "The channel is enabled and holds records. Check the expected source list and time range as well." },
      { label: "Forwarded events", source: "Log collector • ForwardedEvents", command: eventQuery("ForwardedEvents", [4624, 4728, 5140]), output: "TimeUtc  ID    Machine\n-------  --    -------\n09:05Z   4624  APP-SIM\n09:06Z   5140  FILE-SIM\n09:12Z   4728  DIR-SIM", note: "Machine identifies the origin in the sample. DIR-SIM is the newly identified directory source.", reveals: ["directory"], revealPath: "directory-log" },
    ],
  },
  {
    id: "review", label: "Group", system: "directory", action: "Unapproved group addition", tone: "signal", path: "directory-log",
    title: "Check the directory group change",
    summary: "The directory records an addition for the same service account to a group used for application support.",
    evidence: "Match the member SID, group, actor, and event time against the case approval register.",
    decision: "The case register shows no approval. Check the effect of the role before raising the change request.",
    control: "Require role-owner approval and an expiry for temporary privileged grants.",
    checks: [
      { label: "Group audit", source: "Directory • Security log", command: security(4728, 4732, 4756), output: "09:12:08Z  4728  Record 4018\nMember     svc-demo\nGroup      Demo App Support\nActor      demo.ops", note: "4728 means a member was added to a global security group. Record its target and actor. Other group scopes use different event IDs." },
      { label: "Approval", source: "Operator PC • approval register", command: "Import-Csv '.\\case\\approval-review.csv' |\n  Select-Object Change, TicketStatus, Owner", output: "Change            TicketStatus  Owner\n------            ------------  -----\nGroup addition    No match      Identity", note: "The case review has no corresponding ticket. Ask the role owner to confirm the intended grant." },
    ],
  },
  {
    id: "scope", label: "Scope", system: "directory", action: "Extra grant confirmed", tone: "risk", path: "grant",
    title: "Compare the approved and observed scope",
    summary: "The directory change and the permissions review point to a grant beyond the documented role.",
    evidence: "Record the directory object change. Compare the supplied before-and-after review exports locally.",
    decision: "Keep the before-state and the exact scope difference in the change record.",
    control: "Review delegated roles and audit changes to sensitive objects.",
    checks: [
      { label: "Object change", source: "Directory • Security log", command: security(5136), output: "09:13:04Z  5136  Record 4021\nObject     Demo Services\nAttribute  nTSecurityDescriptor", note: "5136 records a directory change when the relevant auditing and object SACLs are set. The event points to the object; review the permissions snapshot for its effect." },
      { label: "Trust inventory", source: "Operator PC • supplied trust inventory", trust: true, command: "Import-Csv '.\\case\\trust-inventory.csv' |\n  Select-Object Forest, Partner, Review", output: "Forest             Partner           Review\n------             -------           ------\nworkforce.example  services.example  In scope", note: "The supplied inventory records a trust relationship between the fictional forests. The line marks the reviewed relationship." },
      { label: "Scope diff", source: "Operator PC • captured review exports", command: "Compare-Object `\n  (Get-Content '.\\case\\allowed.txt') `\n  (Get-Content '.\\case\\observed.txt')",
        output: "InputObject                SideIndicator\n-----------                -------------\nExtra directory grant     =>", note: "The arrow marks an entry present in the observed review. The case owner verifies the difference before acting." },
    ],
  },
  {
    id: "contain", label: "Contain", system: "directory", action: "Grant blocked on the map", tone: "contained", path: "grant",
    title: "Verify the grant removal",
    summary: "The identity owner removes the extra membership under an approved change. The evidence route stops at the removed grant.",
    evidence: "Retain the removal event and the change record. Confirm the latest snapshot matches the approved role.",
    decision: "After replication, hand the case to validation and check whether the legitimate service still works.",
    control: "Agree on rollback and preserve the before-state before a change.",
    checks: [
      { label: "Removal", source: "Directory • Security log", command: security(4729, 4733, 4757, 5136), output: "09:42:16Z  4729  Record 4062\n09:43:03Z  5136  Record 4064\nMember     svc-demo\nGroup      Demo App Support", note: "Match the member removal to the ticket. Match the separate directory-object change to the recorded repair." },
      { label: "Change record", source: "Operator PC • approved change export", command: "Import-Csv '.\\case\\change-validation.csv' |\n  Select-Object ChangeId, Replicated, Scope", output: "ChangeId   Replicated  Scope\n--------   ----------  -----\nDEMO-017   True        Approved", note: "The case export records replication and a matching scope review. It is the entry condition for the service check." },
    ],
  },
  {
    id: "verify", label: "Verify", system: "validation", action: "Validation server identified", tone: "verified", path: "verify",
    title: "Verify the service and directory repair",
    summary: "The owner’s validation record identifies a separate server that runs the approved service check.",
    evidence: "Check the named source and result. Confirm the service, access review, and monitoring checks each passed.",
    decision: "Send the approved evidence bundle to the operator workspace after all three checks are recorded.",
    control: "Record the sources and owners used to validate the service and permissions.",
    checks: [
      { label: "Service check", source: "Operator PC • validation result export", command: "Import-Csv '.\\case\\health-results.csv' |\n  Select-Object Source, Check, Result", output: "Source      Check             Result\n------      -----             ------\nVERIFY-SIM  Approved service  Pass", reveals: ["validation"], note: "The supplied result identifies VERIFY-SIM as the validating server. The valid service path still works." },
      { label: "Closure checks", source: "Operator PC • closure checklist", command: "Import-Csv '.\\case\\closure-checks.csv' |\n  Select-Object Check, Result", output: "Check                   Result\n-----                   ------\nApproved service works  Pass\nExtra grant absent      Pass\nCollection healthy      Pass", note: "These are separate checks. Keep the service result, permission review, and collection status with their sources." },
    ],
  },
  {
    id: "handoff", label: "Report", system: "operator", action: "Evidence returns to operator PC", tone: "verified", path: "return",
    title: "Check the evidence after handoff",
    summary: "The approved log export and case index are back in the operator’s local evidence folder.",
    evidence: "Compare the received export hash to the manifest. Check the index before writing the report.",
    decision: "Close with the checked bundle, its sources, and the named owners for any open items.",
    control: "Record provenance and retain the agreed evidence set in the approved location.",
    checks: [
      { label: "Transfer record", source: "Operator PC • handoff record", command: "Import-Csv '.\\case\\handoff.csv' |\n  Select-Object Artifact, Source, SentBy, Destination", output: "Artifact      evidence.evtx\nSource        LOG-SIM\nSent by       VERIFY-SIM\nDestination   Operator PC", note: "The approved evidence handoff is recorded here. The returning route on the map represents the case bundle." },
      { label: "File integrity", source: "Operator PC • received export", command: hashCommand, output: "Algorithm  SHA256\nHash       " + sampleHash, note: "Compare the complete hash against the supplier's manifest. The value shown is fictional." },
      { label: "Evidence index", source: "Operator PC • report directory", command: "Import-Csv '.\\case\\evidence-index.csv' |\n  Group-Object Source | Select-Object Name, Count", output: "Name           Count\n----           -----\nStudVM             1\nApp server         1\nFile server        2\nLog collector      1\nDirectory          3\nValidation         1", note: "Check every finding against its source. Use the separate session and handoff records for the operator context." },
    ],
  },
];

export const checkCount = stages.reduce((count, stage) => count + stage.checks.length, 0);
