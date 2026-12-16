---
title: Host management
sidebar_label: Host management
description: Onboard physical/VM or Kubernetes infrastructure in Host management.
---

Open **Host management** in the Web UI to connect the infrastructure that runs SeaTunnel:

![Host management list](/img/screenshots/03-hosts.png)

## Supported host types

| Host type | Onboarding | Supported cluster modes | Guide |
| :--- | :--- | :--- | :--- |
| **Physical / virtual machine** (default) | Register IP and install `stx-agent` | `Standalone` | [Physical & VM](./hosts/physical-vm) |
| **Kubernetes** | Connect via in-cluster identity, Kubeconfig, or Token (no `stx-agent`) | `Kubernetes Session`, `Kubernetes Application` | [Kubernetes](./hosts/kubernetes) |

Docker host types are not yet supported. A host cannot be deleted while linked to clusters or templates. Deleting a host only removes its registration; it does not uninstall stx-agent or node install files.

---

Next: compare modes in [Overview & choosing a mode](./overview), or move to [Cluster management](./cluster-management) once connected.
