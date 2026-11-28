# Active Directory exposure map

A fictional case with a local operator PC, an assigned StudVM, and five server roles. Workforce and Services are two fictional forests. The operator and monitoring areas have separate labels. The map starts with the operator PC. The RDP stage adds StudVM, the assumed-breach start. Later stages add systems as the evidence identifies them.

[Open the map](14.5)

## How to read the map

- The PC is the local workspace for notes, case files, and the final report.
- The RDP line goes from the operator PC to the assigned StudVM. The session begins with access already provided.
- The protection stage includes [App Control](https://shatternox.github.io/ad-exposure-map/?v=4.6#stage-protection/app-control), [Defender Antivirus](https://shatternox.github.io/ad-exposure-map/?v=4.6#stage-protection/defender), and [AMSI](https://shatternox.github.io/ad-exposure-map/?v=4.6#stage-protection/amsi). Each example has an animation and corresponding audit records. The trust arc appears when the case reaches its supplied trust inventory.
- Evidence lines show the order in which records are reviewed. The permission link shows the reviewed grant, while the dashed arc shows the documented trust. The command panel names the source used for each check.
- **Play full case** opens the command panel and advances through every check. Pause to read an output, or pick a check to inspect its source and result. Every stage stays visible in the timeline. Map nodes appear when the case identifies them. Rewinding restores the inventory as it stood at that point.
- **Replay motion** repeats the current connection or discovery. Drag the 3D map to pan, choose Rotate to orbit, or reset the camera to the current stage. The map also works in 2D.

## Stage and evidence index

| Stage | Location | Checks and expected observations |
| --- | --- | --- |
| 1. Local setup | Operator PC | Local host and working folder. Case manifest names RDP and the assigned starting role. |
| 2. Assigned RDP session | StudVM | Remote host and time. A 4624 Type 10 event records the remote-interactive logon. |
| 3. Protection | StudVM | Code Integrity 3077 and 3089 show the App Control block and signature context. Defender 1116 and 1117 show detection and action. The AMSI example pairs a provider detection with Windows PowerShell 4104 context. |
| 4. App intake | Operator PC and app server | Intake lists APP-SIM. Destination Security log shows the service sign-in. Service-owner record identifies FILE-SIM. |
| 5. File audit | File server | A 5140 share event matches the identity and source. A 5145 detail names the file and the access checked. |
| 6. Forwarded logs | Operator PC and log collector | Subscription names LOG-SIM. ForwardedEvents is enabled. One forwarded event identifies DIR-SIM as its origin. |
| 7. Directory change | Directory and operator PC | A group-addition record identifies the member, actor, and group. The approval register has no matching entry. |
| 8. Scope | Directory and operator PC | A directory record identifies the affected object. The trust inventory records the forest relationship. The review exports confirm an extra grant. |
| 9. Containment | Directory and operator PC | The approved removal and directory repair produce audit records. The change export shows replication and a matching scope review. |
| 10. Validation | Validation server and operator PC | The case result identifies VERIFY-SIM. The service, permission, and monitoring checks all pass. |
| 11. Evidence handoff | Operator PC | The handoff register names the origin and destination. The operator checks the received export hash and indexes the evidence. |

Each check in the map includes a PowerShell command, the authorized host or local case file it reads, an example output, and an interpretation. The case manifest, audit excerpts, and local CSV references in the demo are fictional examples. Read-only event commands require access to the indicated source and the relevant audit policy.

## References

- [Altered Security | AD Lab public overview](https://www.alteredsecurity.com/adlab)
- [Microsoft Learn | App Control events](https://learn.microsoft.com/windows/security/application-security/application-control/app-control-for-business/operations/event-id-explanations)
- [Microsoft Learn | Defender Antivirus events](https://learn.microsoft.com/defender-endpoint/troubleshoot-microsoft-defender-antivirus)
- [Microsoft Learn | AMSI](https://learn.microsoft.com/windows/win32/amsi/antimalware-scan-interface-portal)
- [Microsoft Learn | Windows PowerShell logging](https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_logging?view=powershell-5.1)
- [Microsoft Learn | Audit File Share](https://learn.microsoft.com/windows/security/threat-protection/auditing/audit-file-share)
- [Microsoft Learn | Configure Windows event auditing](https://learn.microsoft.com/defender-for-identity/deploy/configure-windows-event-collection)
- [Microsoft Learn | Windows security events to monitor](https://learn.microsoft.com/windows-server/identity/ad-ds/plan/appendix-l--events-to-monitor)

## Local preview

Serve the parent directory over HTTP and open `/ad-exposure-map/` in a browser. The site uses locally bundled Three.js 0.187.0, Space Grotesk, and IBM Plex Mono. Their licenses are in `assets/`.
