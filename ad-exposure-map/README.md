# Active Directory exposure map

A fictional case with a local operator PC, an assigned StudVM, and five server roles. The map starts with the operator PC. The RDP stage adds StudVM, the assumed-breach start. Later stages add systems as the evidence identifies them.

[Open the map](https://shatternox.github.io/ad-exposure-map/?v=3.2)

## How to read the map

- The PC is the local workspace for notes, case files, and the final report.
- The RDP line goes from the operator PC to the assigned StudVM. The session begins with access already provided.
- Later lines show where a case record leads. They represent case activity and evidence, including the final handoff to the PC.
- **Play full case** opens the command panel and advances through every check. Pause to read an output, or pick a check to inspect its source and result. Unknown systems and their names stay hidden until discovery. Verify stays available in the timeline. Rewinding restores the inventory as it stood at that point.
- **Replay motion** repeats the current connection or discovery. The map also works in 2D.

## Stage and evidence index

| Stage | Location | Checks and expected observations |
| --- | --- | --- |
| 1. Local setup | Operator PC | Local host and working folder. Case manifest names RDP and the assigned starting role. |
| 2. Assigned RDP session | StudVM | Remote host and time. A 4624 Type 10 event records the remote-interactive logon. |
| 3. App intake | Operator PC and app server | Intake lists APP-SIM. Destination Security log shows the service sign-in. Service-owner record identifies FILE-SIM. |
| 4. File audit | File server | A 5140 share event matches the identity and source. A 5145 detail names the file and the access checked. |
| 5. Forwarded logs | Operator PC and log collector | Subscription names LOG-SIM. ForwardedEvents is enabled. One forwarded event identifies DIR-SIM as its origin. |
| 6. Directory change | Directory and operator PC | A group-addition record identifies the member, actor, and group. The approval register has no matching entry. |
| 7. Scope | Directory and operator PC | A directory object-change record identifies the affected object. Comparing supplied review exports confirms an extra grant. |
| 8. Containment | Directory and operator PC | The approved removal and directory repair produce audit records. The change export shows replication and a matching scope review. |
| 9. Validation | Validation server and operator PC | The case result identifies VERIFY-SIM. The service, permission, and monitoring checks all pass. |
| 10. Evidence handoff | Operator PC | The handoff register names the origin and destination. The operator checks the received export hash and indexes the evidence. |

Each check in the map includes a PowerShell command, the authorized host or local case file it reads, an example output, and an interpretation. The case manifest, audit excerpts, and local CSV references in the demo are fictional examples. Read-only event commands require access to the indicated source and the relevant audit policy.

## References

- [Microsoft Learn | Audit File Share](https://learn.microsoft.com/windows/security/threat-protection/auditing/audit-file-share)
- [Microsoft Learn | Configure Windows event auditing](https://learn.microsoft.com/defender-for-identity/deploy/configure-windows-event-collection)
- [Microsoft Learn | Windows security events to monitor](https://learn.microsoft.com/windows-server/identity/ad-ds/plan/appendix-l--events-to-monitor)

## Local preview

Serve the parent directory over HTTP and open `/ad-exposure-map/` in a browser. The site uses locally bundled Three.js 0.187.0, Space Grotesk, and IBM Plex Mono. Their licenses are in `assets/`.
