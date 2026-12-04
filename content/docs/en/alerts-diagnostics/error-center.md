---
title: Error center
sidebar_label: Error center
description: Aggregate SeaTunnel ERROR logs by fingerprint and filter by frequency; show "Known solution" when a matching fix exists.
---

Web UI **Alerts & Diagnostics** → **Diagnostics** → **Errors** (`/diagnostics`). The same page also has [Inspections](./diagnostic-report) and [Troubleshooting library](./troubleshooting-memory).

![Error groups and known solution markers](/img/screenshots/20-error-groups.png)

## View error groups

| Column | Description |
| :--- | :--- |
| **Error group** | Summary aggregated by fingerprint |
| **Known solution** | Shown when the troubleshooting library has a matching fix |
| **Exception class / Source node** | For example `java.sql.SQLException`; host and node |
| **Occurrence count / Last seen** | Total count and most recent time |

:::tip
**Known solution** in the list means the troubleshooting library has a matching fix. Open details to verify log samples before applying.
:::

Frequency filters: **High frequency critical** (≥10), **Medium frequency warning** (3–9), **Low frequency occasional** (&lt;3). Filter by cluster; search summary / exception class / source file. Click **Details** for event samples and evidence; to collect more on-site data, go to **Inspections** for check records and the [diagnostic report](./diagnostic-report).

## Which errors appear

| Cluster type | Collection method |
| :--- | :--- |
| **Physical / VM** | **`stx-agent`** incrementally scans node SeaTunnel logs for `ERROR` / `FATAL` and groups them by fingerprint (`stx-agent` must be online) |
| **Kubernetes Session / Application** | STX Server polls running Session Pods and active/recent (30 min) App instance Pods every 15 seconds via the Kubernetes API, extracting `ERROR` / `FATAL` entries and JVM exceptions by fingerprint without `stx-agent` (App job failures also trigger immediate capture grouped under the parent template) |

Exceptions not written to engine logs will not appear here.

## Next steps

- Review matched fixes or save a new resolution: [Experience library](./troubleshooting-memory)
- Collect configs, metrics, and logs in one package: [Inspections & diagnostic reports](./diagnostic-report)
- Query diagnostics from the terminal: [CLI reference](../architecture/cli-reference)
