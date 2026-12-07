---
title: Quick deploy STX
sidebar_label: Quick deploy
description: Install and sign in to STX on Linux in two steps, review default ports, optional CLI, and links to other deployment modes.
---

Run two steps on your Linux **STX install machine**. By default STX installs into `/opt/stx` with the Web UI, STX Server, built-in monitoring, and gRPC server—no pre-installed Node.js or Python required.

## 1. One-click install

```bash
# Direct GitHub
curl -fsSL https://github.com/LeonYoah/stx/releases/latest/download/install-online.sh | sudo bash

# China mirror (recommended in China)
curl -fsSL https://v4.gh-proxy.org/https://github.com/LeonYoah/stx/releases/latest/download/install-online.sh | sudo bash
```

Without `-y`, the script prompts for the install directory (default `/opt/stx`), ports, external IP, database, and admin password—press Enter to accept defaults. The install directory must be an absolute path, such as `/data/stx`; the prompt is skipped when `--install-dir` is passed. If you install elsewhere, replace `/opt/stx` in the commands below with your install directory. Verify service status:

```bash
/opt/stx/bin/status.sh
# With systemd: systemctl status stx
```

## 2. Sign in to the Web UI

Open `http://<STX install host IP>:17880` (for example `http://10.0.0.10:17880`) and sign in as `admin` with the password set during installation (default `admin123`).

![STX sign-in page](/img/screenshots/00-login.png)

| Service | Default port | Required access |
| :--- | :--- | :--- |
| Web UI | `17880` | Browser access |
| STX Server HTTP API | `17800` | Web UI, CLI, and managed-host install scripts |
| stx-agent gRPC | `17890` | `stx-agent` on managed hosts |

:::tip
The Web UI defaults to port `17880`. Port `17800` serves the HTTP API and does not show the sign-in page.
:::

## STX CLI (optional) {#install-stx-cli}

Day-to-day operations only require the Web UI—no separate CLI installation is needed. Deploy STX CLI only when you want to:

- **Connect an AI Agent to STX** (with `stx skill install` to inspect jobs, logs, and cluster status)
- **Automate via scripts or external schedulers** (submit jobs and query statuses through `stx`)

The CLI shares the same `stx` binary as the server: copy `/opt/stx/bin/stx` to any Linux host of the same architecture and use it directly without starting `stx server`. See [STX CLI](../architecture/cli) and [AI Agent & Skill](../architecture/ai-agent-skill).

## Other deployment options

For air-gapped networks, Docker, Kubernetes Helm, external databases, and full installer flags, see [Deployment options & flags](./deployment-options):

- [Offline install](./deployment-options#offline-install) (amd64, arm64, CentOS 7)
- [Docker Compose and single container](./deployment-options#docker-compose)
- [Kubernetes (Helm)](./deployment-options#kubernetes-helm)
- [Install flags, mirrors, and troubleshooting](./deployment-options#install-flags)

## Next steps

- Run an end-to-end sample pipeline: [First sync job in 10 minutes](./first-sync-job)
- Choose your host and cluster layout: [Hosts & clusters · Overview & modes](../host-cluster/overview)
- Review processes and ports: [System architecture](../architecture/overview)
