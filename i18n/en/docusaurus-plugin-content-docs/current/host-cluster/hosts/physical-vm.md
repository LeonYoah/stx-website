---
title: Physical & VM hosts
sidebar_label: Physical & VM
description: Register Linux physical or virtual machines, install stx-agent (including external VMs managed by Kubernetes-hosted STX), and review matching rules.
---

Use this guide to connect Linux **physical or virtual machines** to STX for running `Standalone` SeaTunnel clusters. If STX itself is not deployed yet, start with [Quick deploy](../../get-started/quick-start).

## 1. Create a host record

Web UI: **Host management** → **Create host** with type **Physical / virtual machine**:

| Field | Description |
| :--- | :--- |
| **Name** | Required, globally unique |
| **IP** | Required, valid IPv4 / IPv6; duplicate IPs are not allowed |

Newly created hosts appear as **Not installed** until `stx-agent` connects from the target machine.

## 2. Install `stx-agent`

Open the host's **Deploy Agent** guide, copy the generated command, and run it on the managed host. Assuming the STX install machine is `10.0.0.10`, the script URL should be reachable from the target host as `http://10.0.0.10:17800`:

```bash
curl -sSL http://10.0.0.10:17800/api/v1/agent/install.sh \
  | bash -s -- --install-dir=$HOME/.stx/agent/ --host-id <id>
```

Key points:

- Default install directory is `$HOME/.stx/agent/` (configurable); `--host-id` binds to this host record
- The managed host must reach the STX install machine's **HTTP API (`17800`)** and **gRPC (`17890`)** ports
- Install scripts, binaries, and certificates are served directly by STX Server

Return to the guide page and wait until status becomes **Online**. `stx-agent` sends a heartbeat every **10 seconds**; missing heartbeats for over **30 seconds** marks the host offline until connectivity recovers.

:::tip
If the install command contains `localhost:17800` when the managed host is remote, check `app.external_url` in `config.yaml` (see [System architecture](../../architecture/overview#how-to-set-appexternal_url)).
:::

### Onboarding external hosts when STX runs in Kubernetes

When STX is deployed inside Kubernetes via Helm and you need to manage physical/VM hosts outside the cluster, those hosts must reach both an external HTTP URL and a dedicated gRPC endpoint (default `17890`):

1. Open the host's **Deploy Agent** guide. If endpoints still point to cluster-internal addresses, the guide displays ready-to-run Helm commands to expose gRPC (`NodePort` or `LoadBalancer`).
2. After exposing gRPC, click **Re-detect**. When using `NodePort`, expand **Configure endpoints manually**, enter a VM-reachable **External HTTP URL** (e.g. `https://stx.example.com`) and **External gRPC address** (e.g. `10.0.0.30:30890`), and save (persists across restarts; save blank values to reset to auto-detection).
3. You can also set this at Helm install time with `--set grpc.service.type=NodePort --set grpc.externalAddr=10.0.0.30:30890`, or from the CLI via `stx host agent-endpoint set`.

## 3. Registration matching rules

When `stx-agent` registers, STX Server matches host records in order:

1. **Explicit host ID** passed in the install command
2. Reported primary IP against registered host IPs
3. Same hostname with no `stx-agent` installed yet
4. No match → **auto-create** a physical/VM host record

If the registered IP is not among the agent's local addresses, STX Server corrects it using the reported primary IP. Heartbeats from before an STX Server restart are ignored.

---

Next steps:
- Once online, proceed to [Physical & VM clusters (Standalone)](../clusters/standalone) to adopt or install SeaTunnel
- Review processes and ports in [System architecture](../../architecture/overview)
