---
title: Quick deploy STX
sidebar_label: Quick deploy
description: Quickly install and sign in to STX on Linux, plus offline, Docker, standalone CLI, and advanced flags.
---

## Quick start

Run these two steps on your Linux **STX install machine** (installs to `/opt/stx` by default with Web UI, STX Server, built-in monitoring, and gRPC).

### 1. One-click install

```bash
# Direct GitHub
curl -fsSL https://github.com/LeonYoah/stx/releases/latest/download/install-online.sh | sudo bash

# China mirror (recommended in China)
curl -fsSL https://v4.gh-proxy.org/https://github.com/LeonYoah/stx/releases/latest/download/install-online.sh | sudo bash
```

Without `-y`, the script prompts for ports, external IP, database, and admin password—press Enter to accept defaults. Check status:

```bash
/opt/stx/bin/status.sh
# With systemd: systemctl status stx
```

### 2. Sign in to the Web UI

Open `http://<STX install host IP>:17880` (e.g. `http://10.0.0.10:17880`) and sign in as `admin` with your chosen password (default `admin123`).

![STX sign-in page](/img/screenshots/00-login.png)

| Service | Default port | Required access |
| :--- | :--- | :--- |
| Web UI | `17880` | Browser access |
| STX Server HTTP API | `17800` | Web UI, CLI, and managed-host install scripts |
| stx-agent gRPC | `17890` | `stx-agent` on managed hosts |

Next, review [Hosts & clusters · Overview & choosing a mode](../host-cluster/overview) to connect your infrastructure and create or adopt a SeaTunnel cluster.

---

## Special deployment scenarios

### Offline install

On a machine with Internet access, download the offline bundle and its `.sha256` file for the target machine (includes STX Server, Web UI, stx-agent, and Node):

| Bundle | Target system | How to tell |
| :--- | :--- | :--- |
| `stx-offline-linux-amd64.tar.gz` | x86_64, glibc ≥ 2.28 (Ubuntu 20.04+ / Debian 10+ / RHEL 8+) | `uname -m` is `x86_64`, `ldd --version` ≥ 2.28 |
| `stx-offline-linux-arm64.tar.gz` | aarch64, glibc ≥ 2.28 | `uname -m` is `aarch64` |
| `stx-offline-linux-amd64-centos7.tar.gz` | x86_64, glibc < 2.28 (CentOS 7 / RHEL 7) | `ldd --version` shows 2.17, etc. |

```bash
# Download on a networked machine (CentOS 7 example; swap filename or mirror as needed)
F=stx-offline-linux-amd64-centos7.tar.gz
U=https://github.com/LeonYoah/stx/releases/latest/download/$F
wget "$U"
wget "$U.sha256"
```

Or use the auto-probing helper: `curl -fsSL https://v4.gh-proxy.org/https://github.com/LeonYoah/stx/releases/latest/download/download-bundle.sh | bash -s -- --variant centos7`.

Copy both files to the offline host, verify, and install:

```bash
sha256sum -c stx-offline-linux-amd64-centos7.tar.gz.sha256
tar -xzf stx-offline-linux-amd64-centos7.tar.gz
cd stx-*-offline/
sudo ./install.sh
```

`./install.sh` accepts all common flags below (installs from the local bundle by default—no extra `--offline` flag needed). To deploy SeaTunnel clusters offline as well, also prepare a [SeaTunnel offline asset bundle](../packages-plugins/package-management#offline-export-asset-bundle).

### Docker Compose

```bash
mkdir -p stx-docker && cd stx-docker
# Direct GitHub (in China, prefix URL with https://v4.gh-proxy.org/)
curl -fsSL https://github.com/LeonYoah/stx/releases/latest/download/stx-docker-compose.tar.gz | tar -xz
cd docker && mkdir -p data
# For Huawei Cloud SWR mirror: cp .env.cn.example .env
# If managed hosts are remote, set app.external_url / app.console_url in config.yaml to a reachable IP
```

| Database | Start command |
| :--- | :--- |
| MySQL (default) | `docker compose up -d` |
| SQLite | `docker compose -f docker-compose.sqlite.yml up -d` |
| PostgreSQL | `docker compose -f docker-compose.postgres.yml up -d` |

Host ports are `17880` / `17800` / `17890`; built-in monitoring writes to `data/stx/tsdb` under the mounted directory. When upgrading from an older setup, run `docker compose up -d --remove-orphans` to remove unused monitoring containers.

### Single-container trial

```bash
# GHCR
docker run -d -p 17800:17800 -p 17880:17880 -p 17890:17890 ghcr.io/leonyoah/stx-all-in-one:latest

# Huawei Cloud SWR
docker run -d -p 17800:17800 -p 17880:17880 -p 17890:17890 swr.cn-east-3.myhuaweicloud.com/stx/stx-all-in-one:latest
```

Built-in monitoring writes to `/opt/stx/data/tsdb` inside the container; mount that directory to persist data.

### Kubernetes (Helm)

Install using the published Helm chart (requires **Helm ≥ 3.8**; see [Kubernetes hosts](../host-cluster/hosts/kubernetes) for Kubernetes version requirements). Two namespace roles are distinct: `-n stx` hosts STX itself, while `rbac.targetNamespaces` lists target namespaces for SeaTunnel clusters (defaults to `-n stx` when omitted; pre-create separate target namespaces with `kubectl create ns <ns>`, or opt into `--set rbac.createTargetNamespaces=true`):

```bash
# GHCR OCI (recommended; replace <version> with the release version without a leading "v", e.g. 1.6.0-beta.2)
helm install stx oci://ghcr.io/leonyoah/charts/stx --version <version> \
  -n stx --create-namespace \
  --set locale=en \
  --set "rbac.targetNamespaces={seatunnel-prod}"

# China mirror (Huawei Cloud SWR multi-arch images; add --set rbac.createTargetNamespaces=true on fresh clusters)
helm install stx oci://ghcr.io/leonyoah/charts/stx --version <version> \
  -n stx --create-namespace \
  --set image.mirror=cn \
  --set rbac.createTargetNamespaces=true \
  --set "rbac.targetNamespaces={seatunnel-prod}"
```

You can also install from the offline `stx-<version>.tgz` package on GitHub Releases or from `deploy/helm/stx` in the source repository. Post-install notes default to Chinese; pass `--set locale=en` for English.

Key defaults and options:

| Setting | Default | Common overrides |
| :--- | :--- | :--- |
| **Layout** | Separated frontend/backend Pods, single-replica `Recreate`, `ClusterIP` (`17880`) | `--set allInOne.enabled=true` for single-container mode; supports `service.annotations`, `extraEnv`, `podAnnotations`/`podLabels`, `securityContext`, per-component scheduling constraints, and NodePort / Ingress (see chart `values.yaml`) |
| **Database** | Built-in **MySQL 8.4** (separate `20Gi` PVC, single replica without HA/backup, for trials & small deployments) | Built-in PostgreSQL: `--set postgresql.enabled=true`; SQLite: `--set database.type=sqlite`; external DB for production: set `database.type` (`mysql` / `postgres`), `database.host`, and `database.existingSecret` (disables built-in MySQL automatically) |
| **Data PVC** | `50Gi` (persists `data/`, `lib/packages`, `lib/plugins`, `logs/`) | Increase to `100Gi+` if storing multiple SeaTunnel packages; `helm uninstall` deletes chart-created PVCs—use `persistence.existingClaim` to retain data across uninstalls |
| **RBAC** | Release namespace only; `rbac.createTargetNamespaces=false`, `rbac.allowDelete=true`, `allowSecrets=false`, `allowApplication=false` | Add namespaces via `rbac.targetNamespaces={ns1,ns2}`; auto-create missing target namespaces via `rbac.createTargetNamespaces=true` (skips existing ones and annotates `helm.sh/resource-policy: keep` so `helm uninstall` preserves them); enable Application via `rbac.allowApplication=true`; disable deletes via `rbac.allowDelete=false` |
| **External physical / VM hosts** | gRPC `17890` exposed as `ClusterIP` only | To onboard external `stx-agent` hosts, set `grpc.service.type=NodePort` (or `LoadBalancer`) and `grpc.externalAddr=<host:port>`, or configure via the Web UI **Deploy Agent** guide |

Access the Web UI via port-forward and read the generated initial `admin` password (`session_secret` and passwords persist across upgrades):

```bash
kubectl -n stx port-forward svc/stx-frontend 17880:17880   # use svc/stx when allInOne.enabled=true
kubectl -n stx get secret stx-auth -o jsonpath='{.data.admin-password}' | base64 -d
```

With `localCluster.autoRegister=true` (default), STX automatically registers the hosting Kubernetes cluster as host `local` using in-cluster identity—no kubeconfig or token required. See [Kubernetes hosts](../host-cluster/hosts/kubernetes).

### STX CLI (optional) {#install-stx-cli}

Day-to-day operations only require the Web UI—no separate CLI install is needed. Deploy STX CLI only when you need:

- **AI Agent automation** against STX (with `stx skill install`)
- **External scheduler or script integration** (pushing jobs and querying cluster or job status via `stx`)

The CLI shares the same `stx` binary as the server. See [STX CLI](../architecture/cli) for installation and usage details.

### Without systemd or non-root

In containers or CI without systemd, pass `--no-systemd`; for non-root installs, also pass a writable `--install-dir`:

```bash
curl -fsSL https://github.com/LeonYoah/stx/releases/latest/download/install-online.sh \
  | bash -s -- -y --no-systemd --install-dir "$HOME/stx"
```

---

## Advanced flags and operations

### Install flags

Append flags after `sudo bash -s --` or `sudo ./install.sh`, e.g. `... | sudo bash -s -- -y --install-dir /data/stx`:

| Flag | Effect |
| :--- | :--- |
| `-y` | Non-interactive; use defaults and passed flags |
| `--install-dir /opt/stx` | Install directory, default `/opt/stx` |
| `--admin-password xxx` | Initial admin password |
| `--frontend-port` / `--http-port` / `--grpc-port` | Web UI / HTTP API / gRPC ports, default `17880` / `17800` / `17890` |
| `--external-ip 10.0.0.10` | Advertised IP or hostname |
| `--db-type sqlite\|mysql\|postgres` | Database, default `sqlite` (`pg` alias supported) |
| `--db-host` / `--db-port` / `--db-user` / `--db-password` / `--db-name` | External MySQL / PostgreSQL connection; password also via `STX_DB_PASSWORD` |
| `--without-observability` | Disable built-in monitoring (collection, charts, metric alerts) |
| `--mirror v4` | Pin a download mirror (online install / `download-bundle.sh` only) |
| `--variant amd64\|arm64\|centos7` / `--version <tag>` | Bundle variant or release tag (online install / `download-bundle.sh` only) |
| `--without-node` | Use host Node ≥ 18.18 instead of bundled Node |
| `--service-user stx` | Run service as this user (default root) |
| `--no-autostart` / `--no-systemd` / `--no-start` | No boot start / no systemd unit / skip initial start |

External PostgreSQL example:

```bash
curl -fsSL https://github.com/LeonYoah/stx/releases/latest/download/install-online.sh \
  | sudo bash -s -- --db-type postgres --db-host 10.0.0.5 --db-user stx --db-name stx
```

### Download mirrors

The online installer auto-selects the fastest mirror, or pin one with `--mirror` (number, name, or custom proxy prefix):

| # | Name | URL |
| :--- | :--- | :--- |
| 1 | `gh-proxy` | `https://gh-proxy.org` |
| 2 | `v4` | `https://v4.gh-proxy.org` (recommended, IPv4 only) |
| 3 | `v6` | `https://v6.gh-proxy.org` (IPv6) |
| 4 | `cdn` | `https://cdn.gh-proxy.org` |
| 5 | `axisnow` | `https://axisnow.gh-proxy.org` |
| 6 | `github` | Direct GitHub |

### Start, stop, and monitoring toggle

```bash
/opt/stx/bin/start.sh
/opt/stx/bin/stop.sh
/opt/stx/bin/status.sh
# systemd: systemctl restart stx
```

Built-in monitoring starts and stops with STX Server. To disable it, set `observability.enabled: false` in `config.yaml` and restart.

### Requirements and troubleshooting

- **OS & arch**: Linux (glibc ≥ 2.17), `amd64` / `arm64` (CentOS 7 `amd64` only); requires `bash`, `curl`, `tar`, `gzip`, `sha256sum`; no pre-installed Node.js or Python needed.
- **Disk**: ~700 MB minimum; built-in monitoring writes to `data/tsdb` and trims by capacity up to `min(30 GiB, 20% of disk)` by default.

| Symptom | What to check |
| :--- | :--- |
| Port in use | Run `ss -lntp \| grep -E '17800\|17880\|17890'` or override with `--http-port`, etc. |
| Install failed | Check `/tmp/stx-install-*.log` or `/opt/stx/logs/install.log` |
| Host stays offline | Verify reachability from the managed host to ports `17800` and `17890` on the install host |
| No login page on `17800` | Web UI defaults to **`17880`**; `17800` is the HTTP API |
| Slow or failed download | Pass `--mirror v4` or pick another [download mirror](#download-mirrors) |

For local source development, see the [source repository README](https://github.com/LeonYoah/stx/blob/main/README_CN.md).
