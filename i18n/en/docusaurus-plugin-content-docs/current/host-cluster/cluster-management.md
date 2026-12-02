---
title: Cluster management
sidebar_label: Cluster management
description: Deploy, adopt, and operate SeaTunnel clusters across runtimes in Cluster management.
---

Connect hosts in [Host management](./host-management) first, then open **Cluster management** to create or adopt clusters:

![Cluster management list: ① Persistent / Ephemeral App / App templates tabs ② Register and Create Cluster entries](/img/screenshots/55a-clusters-tabs.png)

## Deployment modes

| Mode | Infrastructure | Purpose | Guide |
| :--- | :--- | :--- | :--- |
| **Standalone** | Physical / VM | Adopt existing processes, one-click install, config-merge upgrade | [Physical & VM (Standalone)](./clusters/standalone) |
| **Kubernetes Session** | Kubernetes | Persistent container cluster shared across jobs | [Kubernetes Session](./clusters/k8s-session) |
| **Kubernetes Application** | Kubernetes | Define a template; spawn isolated Pods per job and reclaim on finish | [Kubernetes Application](./clusters/k8s-application) |

Persistent clusters support both **Hybrid** (Master and Worker together) and **Separated** (independent Master and Worker) architectures. Future **YARN** cluster modes will also be listed here.

---

Next: compare modes in [Overview & choosing a mode](./overview), or open the matching guide above.
