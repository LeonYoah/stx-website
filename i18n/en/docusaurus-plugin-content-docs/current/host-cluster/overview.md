---
title: Overview & choosing a mode
sidebar_label: Overview & choosing a mode
description: Understand STX's three-step workflow (connect infrastructure, prepare clusters, run jobs) and pick the right deployment mode.
---

Operating Apache SeaTunnel with STX takes three steps:

```mermaid
flowchart LR
  Host["1. Connect infrastructure (Host management)<br/>Physical / VM or Kubernetes"] --> Cluster["2. Prepare clusters (Cluster management)<br/>Standalone / K8s Session / K8s Application"]
  Cluster --> Job["3. Run jobs (Workbench)<br/>Edit / Debug / Submit / Monitor"]
```

## Pick your path

| Environment & goal | Infrastructure | Cluster mode | Recommended path |
| :--- | :--- | :--- | :--- |
| Linux physical/VM hosts, persistent SeaTunnel | Physical / VM (`stx-agent`) | **Standalone** | [Physical & VM hosts](./hosts/physical-vm) → [Standalone clusters](./clusters/standalone) |
| Kubernetes, shared persistent engine resources | Kubernetes (Kubernetes API, no Agent) | **Kubernetes Session** | [Kubernetes hosts](./hosts/kubernetes) → [K8s Session](./clusters/k8s-session) |
| Kubernetes, per-job isolation & auto-cleanup | Kubernetes (Kubernetes API, no Agent) | **Kubernetes Application** | [Kubernetes hosts](./hosts/kubernetes) → [K8s Application](./clusters/k8s-application) |

## Kubernetes Session vs. Application

| Dimension | Kubernetes Session (persistent) | Kubernetes Application (per-job) |
| :--- | :--- | :--- |
| **Compute model** | Persistent `StatefulSet`, fast submit | Zero idle engine Pods; spawns per job and reclaims via TTL |
| **Online data preview** | Supported | Not supported (connection tests, DAG, and submit are supported) |
| **Best fit** | Shared team clusters, dev iteration, frequent jobs | Multi-tenant isolation, scheduled batch jobs, elastic compute |

A single STX instance can manage Linux hosts and multiple Kubernetes clusters side by side. Future compute runtimes such as **YARN** will follow the same two-tier **Host management → Cluster management** structure.

---

Next: deploy STX first via [Quick deploy](../get-started/quick-start), or pick your infrastructure above.
