---
title: Cluster management
sidebar_label: Cluster management
description: Understand STX Cluster management tabs, deployment modes, and cluster architectures, then jump into the guide for your runtime.
---

Connect your infrastructure under [Host management](./host-management) first, then open **Cluster management** in the Web UI to deploy or adopt SeaTunnel clusters.

![Cluster management list: ① Persistent / Ephemeral App / App templates tabs ② Register and Create Cluster entries](/img/screenshots/55a-clusters-tabs.png)

Filter by status and deployment mode, toggle table/card views, or select multiple items for **Delete selected** (non-deletable running/deploying items are skipped automatically). The header groups resources into three tabs: **Persistent**, **App templates**, and **Ephemeral App**.

## Choose your cluster mode

Click **Create Cluster** to pick **Deploy Session cluster** or **New Kubernetes Application template**, or click **Register Cluster** to adopt an existing SeaTunnel cluster:

| Deployment mode | Infrastructure | When to use | Guide |
| :--- | :--- | :--- | :--- |
| **Standalone** | Physical / VM | Adopt existing SeaTunnel processes, one-click install, and upgrade on Linux hosts | [Physical & VM (Standalone)](./clusters/standalone) |
| **Kubernetes Session** | Kubernetes | Persistent SeaTunnel cluster on K8s shared across multiple jobs | [Kubernetes Session](./clusters/k8s-session) |
| **Kubernetes Application** | Kubernetes | Define a template once; each job launches dedicated engine Pods and cleans up on finish | [Kubernetes Application](./clusters/k8s-application) |

Future compute engines such as **YARN** will also live under this section.

## Key concepts

| Concept | Values | Description |
| :--- | :--- | :--- |
| **Cluster architecture** | **Hybrid** / **Separated** | Hybrid runs Master and Worker in one process/workload; Separated runs independent Master and Worker workloads |
| **Cluster status** | Created → Deploying → Running / Stopped / Abnormal | While K8s engine Pods boot, overview shows **Cluster is starting** and turns healthy automatically; Application templates show **Ready** |
| **Boundary with Host management** | Hosts manage access; clusters manage SeaTunnel | Cluster operability depends on both cluster state and host connectivity |

---

Next steps:
- Comparing modes: [Overview & choosing a mode](./overview)
- Linux clusters: [Physical & VM (Standalone)](./clusters/standalone)
- Persistent K8s clusters: [Kubernetes Session](./clusters/k8s-session)
- Per-job K8s isolation: [Kubernetes Application](./clusters/k8s-application)
