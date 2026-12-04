---
title: Experience library
sidebar_label: Experience library
description: Record verified remediation steps so matching fingerprints in the Error center automatically show "Known solution".
---

Open Web UI **Alerts & Diagnostics** → **Diagnostics** → **Troubleshooting library**. Save verified remediation steps here to automatically link them with error fingerprints and monitoring alerts.

![Fix records in the troubleshooting library](/img/screenshots/21-troubleshooting-records.png)

## Record categories

| Type | Description |
| :--- | :--- |
| **Internal** | Verified fixes recorded by your team |
| **Built-in** | Product presets (such as high CPU) |
| **Error log** | Attached to an `ERROR` fingerprint to surface **Known solution** in the Error center |
| **Monitoring alert** | Attached to alert signals for faster on-call triage |

Each card stores a title, trigger condition or exception summary, **verified troubleshooting steps**, root cause, prevention notes, and tags.

## Typical workflow example

1. **Runtime failure**: A JDBC sync job repeatedly logs `java.sql.SQLException: No suitable driver found` and is grouped in the Error center.
2. **Automatic match**: If the library already has a matching record (for example, re-downloading the JDBC connector with the MySQL driver profile in Plugin marketplace and restarting the cluster), **Known solution** appears next to the error group.
3. **Save new fixes**: Once a new issue is solved, click **Create solution** and capture the exception fingerprint, steps, and tags so future occurrences match immediately.

## Search and manage

- Search by title, fingerprint, keywords, tags, or author.
- Create or query records via CLI or AI Agents (see [STX CLI](../architecture/cli) and [AI Agent & Skill](../architecture/ai-agent-skill)).

## Next steps

- Check matched error groups: [Error center](./error-center)
- Collect full configs and runtime logs: [Inspections & diagnostic reports](./diagnostic-report)
