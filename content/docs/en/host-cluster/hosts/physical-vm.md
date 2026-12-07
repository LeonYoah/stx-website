---
title: Physical & VM hosts
sidebar_label: Physical & VM
description: Register Linux hosts and install stx-agent, including external VMs managed by Kubernetes-hosted STX.
---

In **Host management** → **Create host**, choose **Physical / virtual machine**, enter a unique name and IP, then open **Deploy Agent** and run the command on the target machine:

```bash
curl -sSL http://10.0.0.10:17800/api/v1/agent/install.sh \
  | bash -s -- --install-dir=$HOME/.stx/agent/ --host-id <id>
```

The command does not need root: Linux runs stx-agent under user-level systemd, macOS under launchd. For a non-root user, have an administrator run `sudo loginctl enable-linger <user>` first, or stx-agent may stop after logout; if the user systemd session is unavailable, the installer falls back and prints a warning.

Once connected, the host turns **Online** and its detail drawer displays CPU, memory, disk usage, and `stx-agent` version:

![Host management list and online physical host details](/img/screenshots/03-hosts.png)

## Connectivity and heartbeats

- The managed host must reach the STX install machine's **HTTP API (`17800`)** and **gRPC (`17890`)**; default install path is `$HOME/.stx/agent/`.
- `stx-agent` sends a heartbeat every **10s** and shows offline after **30s** without reports, auto-recovering on reconnect.
- If the install command shows `localhost:17800` for a remote host, check `app.external_url` in `config.yaml` (see [System architecture](../../architecture/overview#how-to-set-appexternal_url)).

### Onboarding external hosts when STX runs in Kubernetes

When STX is deployed inside Kubernetes via Helm and manages external VMs, expose gRPC (`17890`) via `NodePort` or `LoadBalancer` and provide an externally reachable HTTP URL:

- Follow the Helm commands and manual endpoint settings inside the host's **Deploy Agent** guide, or
- Pre-configure at Helm install time via `--set grpc.service.type=NodePort --set grpc.externalAddr=10.0.0.30:30890` (or update later with `stx host agent-endpoint set`).

## Matching rules

Registration matches in order: **explicit `--host-id` → primary IP → same hostname without agent → auto-create**. If the registered IP is wrong, STX corrects it from the agent's reported primary IP.

---

Next: once online, proceed to [Physical & VM clusters (Standalone)](../clusters/standalone).
