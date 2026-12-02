---
title: Inspections & diagnostic reports
sidebar_label: Inspections & reports
description: Start inspections, view findings, and preview or download diagnostic reports and packages.
---

Web UI **Alerts & Diagnostics** → **Diagnostics** → **Inspections** (`/diagnostics?tab=inspections`). View check records here, then open reports.

## Start an inspection

![Inspection page with check records and entry](/img/screenshots/22-inspection-records.png)

1. Select the cluster to inspect at the top of the page, then click **Inspect now**.
2. Set **Inspection time range** (5–1440 minutes, default 30 minutes), **Error trigger threshold** (1–1000, default 1), and choose resources to collect this time.
3. After starting, view status, findings summary, and lookback window in check records. Click **Summary** for this check, or **Full report** to open inspection details.

An inspection first creates a check record, then starts diagnostic package collection for the selected resources. If collection fails to start, the inspection report may still be generated; rely on check records and task status.

![Diagnostic package status, execution logs, and report entry in inspection details](/img/screenshots/23-inspection-detail.png)

The **Diagnostic package** section in inspection details shows collection status. Click **View execution logs** to verify steps; after success, click **Preview report** to open HTML, or **Download diagnostic package** to save logs and other files. When a package already exists, you can **Regenerate**; when there are findings but no package yet, choose **Generate diagnostic package and report in one click**.

## Read the HTML report

![Offline diagnostic report overview and left tabs](/img/screenshots/17-diagnostic-report-overview.png)

| Tab | Content |
| :--- | :--- |
| **Overview** | Time range and findings summary for this check. |
| **Evidence to review** | View observed values and related evidence by finding. |
| **Timeline** | Events during collection in time order. |
| **Metrics** | Sample values, thresholds, and trends by metric and instance; a single sample point does not draw a trend; gaps break the curve. |
| **Raw evidence** | Browse errors, inspections, configuration, metrics, thread stacks, alerts, and process info by category. Configuration files can be switched; credentials in preview are masked. |
| **Appendix** | Task, execution steps, and cluster information. |

"No structured findings generated this time" only means **checks executed in this time range** produced no findings—it does not mean no raw data was collected. Check **Raw evidence** for on-site content; for steps not executed or failed, verify in **Appendix**.

Use the bottom-left control to switch light or dark mode. For PDF, use **Print / Export PDF**. For logs, thread stacks, and other files outside HTML, download the **diagnostic package** from inspection details. Before sharing, review host addresses, logs, and configuration; masked credentials in config preview do not mean the entire package is safe to publish.

## Kubernetes clusters

For Kubernetes clusters, inspections and diagnostic packages run through the Kubernetes API without `stx-agent`:

| Target | Inspection checks | Diagnostic package scope |
| :--- | :--- | :--- |
| **Kubernetes Session** | Checks missing or unready Pods, abnormal waiting states (`CrashLoopBackOff`, `ImagePullBackOff`, `OOMKilled`, etc.), high restarts (≥3 warning / ≥10 critical), and cluster-related namespace `Warning` events (skipped automatically without `events` list permission) | Collects the **ConfigMap snapshot** (credentials masked), per-Pod log samples, error context, process events, alerts, and metrics snapshots; **Thread Dump** and **JVM Dump** are marked unsupported and skipped automatically |
| **Application template** | Checks Kubernetes host reachability and companion `stx-java-proxy` health | Supports control-plane items only (ConfigMap snapshot, error context, alerts, etc.); because templates have no persistent Pods, target a specific **App instance** for Pod log samples or full bundles |
| **App instance** | Checks job Pod readiness, abnormal waiting states, high restarts, namespace `Warning` events, and failed instance status | Collects the **ConfigMap snapshot** and job **Pod log samples**; Thread Dump and JVM Dump are skipped automatically |

## Auto-inspection policies

You can configure auto-inspection policies that trigger an inspection when conditions are met. Trigger conditions include:

| Trigger | Description |
| :--- | :--- |
| **Alert firing** | Pick a rule key from the alert rule catalog for exact matching. Optionally require "at least N objects firing together" or "lasting at least N minutes". |
| **Java fatal error** | Fires when a Java fatal error is detected. |
| **Error spike** | Fires when error count spikes within the window. |
| **Scheduled** | Fires on a fixed interval. |

To start from error clues, see [Errors](./error-center); for existing fixes, see [Troubleshooting library](./troubleshooting-memory).
