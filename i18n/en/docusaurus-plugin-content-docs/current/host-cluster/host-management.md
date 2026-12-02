---
title: Host management
sidebar_label: Host management
description: Onboard physical/VM or Kubernetes infrastructure in Host management before creating or adopting SeaTunnel clusters.
---

Open **Host management** in the Web UI to connect the underlying infrastructure that runs SeaTunnel. Once hosts are connected, move to [Cluster management](./cluster-management) to deploy or adopt clusters.

![Host management list](/img/screenshots/03-hosts.png)

The list can be filtered by status and shows connection status or resource usage per host.

## Supported host types

| Host type | Onboarding method | Supported cluster modes | Guide |
| :--- | :--- | :--- | :--- |
| **Physical / virtual machine** (default) | Register the host IP and install `stx-agent` | `Standalone` | [Physical & VM](./hosts/physical-vm) |
| **Kubernetes** | Connect via in-cluster identity, Kubeconfig, or Token (**no `stx-agent` required**) | `Kubernetes Session`, `Kubernetes Application` | [Kubernetes](./hosts/kubernetes) |

Docker host types are not yet supported. Future runtimes such as **YARN** will also be onboarded as host types here.

## Common constraints

| Scenario | Behavior |
| :--- | :--- |
| Duplicate name (or duplicate physical/VM IP) | Creation or update is rejected |
| Host still linked to clusters or templates | **Cannot delete** until linked cluster nodes, Session clusters, or Application templates are removed |
| Agent disconnect or credential expiry | Physical/VM hosts show offline after 30s without heartbeat; expired Kubernetes credentials mark the host **Credential Expired** (offline) until rotated |

---

Next steps:
- Not sure which runtime to choose: see [Overview & choosing a mode](./overview)
- Connect Linux machines: [Physical & VM](./hosts/physical-vm)
- Connect a K8s cluster: [Kubernetes](./hosts/kubernetes)
