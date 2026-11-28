# Active Directory exposure map

An independent, fictional case study of an Active Directory exposure investigation. The walkthrough covers three fictional systems and six stages, from a workstation baseline through verification of a directory-permission repair.

[Open the interactive map](https://shatternox.github.io/ad-exposure-map/)

## System roles

| System | Role in the case | Evidence source |
| --- | --- | --- |
| Workstation | The user’s assigned device establishes the starting baseline. | Workstation Security log and device inventory |
| App server | A service sign-in establishes the branch that needs investigation. | Destination Security log, service inventory, and endpoint telemetry |
| Directory | Group membership and effective permissions define the exposure. | Directory-controller logs, permissions review, and change records |

The lit route shows the evidence path. The gate marks the removed grant. Select a stage or system to inspect it. **Play full case** starts at the workstation and opens **Command & output** at every stage. Pause when you want to stay on a result, or use **Replay motion** to repeat a stage. The output samples are fictional excerpts.

## Analyst walkthrough

### 1. Baseline the workstation

1. Set a case window and record the log source, device owner, account SID, and expected sign-in pattern.
2. Review Security event 4624. Record its logon type, time, record ID, and source fields if populated. Compare it to inventory and the user's expected activity.
3. If a 4648 event is relevant, retain the explicit-credential attempt and seek a consistent successful logon where correlation fields are present.
4. Carry forward the account, source, and time window as the baseline. Expand the inquiry when another source shows a concrete deviation.

### 2. Trace an unexpected service sign-in

1. On the application server, review 4624 and 4625 in the same window. Compare destination, result, logon type, source address, and service identity against the workload inventory.
2. Ask the service owner whether deployment, maintenance, or a scheduled job accounts for the deviation. Review endpoint telemetry if the case requires evidence of process execution.
3. In this case, the owner identifies no approved source for the sign-in. Preserve the relevant events and carry the service identity into the directory-change review.

### 3. Review a directory group change

1. Review membership additions in the authoritative log. Use 4728 for a global security group, 4732 for a local security group, and 4756 for a universal security group.
2. Match the member SID and target group to approved records. Capture the acting account and compare the timestamp and requester with the change system.
3. In this case, the addition has no matching approval. Ask the group owner to confirm the intended role scope and record the membership as an exception.

### 4. Measure effective access

1. Compare the approved role definition to a current permissions review. Record object scope, the effective rights associated with the access change, inheritance, affected objects, and the owner.
2. Review 5136 for in-scope directory changes where auditing and the relevant object SACLs are configured. Compare event details with the before-state configuration and account for gaps in coverage.
3. In this case, the current configuration confirms rights beyond the approved support role. Preserve the before-state snapshot and raise the exception to the identity owner.

### 5. Contain the exposure

1. Have the service and identity owners approve a change and its rollback plan. Record which membership and directory permissions need repair.
2. Preserve audit records for the group removal (4729, 4733, or 4757, according to group type) and relevant 5136 events for directory changes.
3. Compare the before-and-after permission snapshots. Verify replication on the controllers in scope and collect the workload health result before moving to final validation.

### 6. Verify and close

1. Have the service owner repeat a documented check of the approved workload function.
2. Repeat the effective-permissions review after replication. Confirm that the excess grant has been removed and check the relevant monitoring pipeline for healthy collection.
3. Close after recording the service check, current directory access, and collection health. Assign owners for any residual telemetry or governance gaps.

## Read-only log query

Run from an authorized Windows log source. Adjust the window to the case and choose the event IDs listed for the stage. The map supplies a copyable query, the log source to use, a sample result, and a note on which fields matter.

~~~powershell
Get-WinEvent -FilterHashtable @{
    LogName   = 'Security'
    Id        = 4624, 4648
    StartTime = (Get-Date).AddHours(-24)
} -MaxEvents 100 |
    Select-Object TimeCreated, Id, RecordId, MachineName, Message
~~~

Capture the source, time zone, time window, and record ID in the evidence notes. The sample returns at most 100 records. Choose a narrower time window or increase the cap when complete case coverage requires it.

- [Microsoft Learn | Configure Windows event auditing](https://learn.microsoft.com/defender-for-identity/deploy/configure-windows-event-collection)
- [Microsoft Learn | Events to monitor](https://learn.microsoft.com/windows-server/identity/ad-ds/plan/appendix-l--events-to-monitor)
- [Microsoft Learn | Event 4624](https://learn.microsoft.com/windows/security/threat-protection/auditing/event-4624)

## Local preview

Serve the parent directory over HTTP and open `/ad-exposure-map/` in a browser. The site uses locally bundled Three.js 0.187.0, Space Grotesk, and IBM Plex Mono. Their licenses are included in `assets/`. The 2D topology remains interactive when WebGL is unavailable.
