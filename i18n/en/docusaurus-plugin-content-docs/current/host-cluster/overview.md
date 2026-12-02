---
title: Overview & choosing a mode
sidebar_label: Overview & choosing a mode
description: Understand STX's three-step workflow (connect infrastructure, prepare clusters, run jobs) and pick the right deployment mode.
---

Operating Apache SeaTunnel with STX follows three steps: connect your runtime infrastructure under **Host management**, create or adopt a SeaTunnel cluster under **Cluster management**, and author and run jobs in **Workbench**.

```mermaid
flowchart LR
  Host["1. Connect infrastructure (Host management)<br/>Physical / VM or Kubernetes"] --> Cluster["2. Prepare clusters (Cluster management)<br/>Standalone / K8s Session / K8s Application"]
  Cluster --> Job["3. Debug & run (Workbench)<br/>Edit / Preview / Submit / Monitor & diagnose"]
```

## Pick your path

Choose the route that matches your infrastructure and workload pattern:

| Your environment & goal | Infrastructure | Cluster mode | Recommended order |
| :--- | :--- | :--- | :--- |
| Linux physical hosts or VMs running persistent SeaTunnel | **Physical / VM** (install `stx-agent`) | **Standalone** | 1. [Connect Physical / VM hosts](./hosts/physical-vm) → 2. [Physical / VM clusters](./clusters/standalone) |
| Kubernetes with shared persistent engine resources | **Kubernetes** (Kubernetes API, no `stx-agent`) | **Kubernetes Session** | 1. [Connect Kubernetes hosts](./hosts/kubernetes) → 2. [Kubernetes Session](./clusters/k8s-session) |
| Kubernetes with per-job isolation and automatic teardown | **Kubernetes** (Kubernetes API, no `stx-agent`) | **Kubernetes Application** | 1. [Connect Kubernetes hosts](./hosts/kubernetes) → 2. [Kubernetes Application](./clusters/k8s-application) |

## Hosts vs. clusters

| Concept | Responsibilities | Web UI entry |
| :--- | :--- | :--- |
| **Host (infrastructure)** | Compute onboarding, credentials, connectivity, and permission scope (`stx-agent` heartbeats on Linux; Kubernetes API & RBAC on Kubernetes) | [Host management](./host-management) |
| **Cluster (SeaTunnel runtime)** | Engine lifecycle, configs, connectors/images, scaling, upgrades, monitoring, and diagnostics | [Cluster management](./cluster-management) |

A single STX instance can manage Linux physical/VM hosts and multiple Kubernetes clusters side by side.

## Choosing between Kubernetes Session and Application

| Dimension | Kubernetes Session (persistent) | Kubernetes Application (per-job) |
| :--- | :--- | :--- |
| **Resource footprint** | Persistent Master / Worker `StatefulSet` even when idle | Zero engine Pods when idle; spawns a dedicated Master Job and Worker Pods per job and reclaims via TTL |
| **Startup latency** | Fast submission; ideal for frequent batch jobs, streaming, and interactive debugging | Waits for Pod scheduling and container startup on every run |
| **Workbench data preview** | Supported | Not supported (connection tests, DAG parsing, and direct submit are supported) |
| **Best fit** | Shared team clusters, dev/test iteration, latency-sensitive jobs | Multi-tenant isolation, scheduled heavy batch runs, elastic on-demand compute |

## Supported infrastructure & roadmap boundary

- **Available now**: **Physical / VM** (`Standalone`) and **Kubernetes** (`Kubernetes Session`, `Kubernetes Application`).
- **Not yet supported**: Docker host types are not yet adapted; future compute engines such as **YARN** will follow the same two-tier "Host management → Cluster management" model.

---

Next steps:
- Using Linux machines: start with [Physical / VM hosts](./hosts/physical-vm)
- Using Kubernetes: start with [Kubernetes hosts](./hosts/kubernetes)
- Haven't deployed STX itself yet: see [Quick deploy](../get-started/quick-start)
