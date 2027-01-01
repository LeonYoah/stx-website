---
title: Deployment options & flags
sidebar_label: Deployment options
description: Offline installs, Docker Compose, single container, Kubernetes Helm, reverse-proxy subpath deployment, non-systemd environments, installer flags, mirrors, and troubleshooting.
---

This reference covers every deployment mode beyond the default Linux one-click install, along with installer flags, download mirrors, and common troubleshooting checks. For the two-step Linux quick start, see [Quick deploy](./quick-start).

## Offline install {#offline-install}

On a machine with Internet access, download the offline bundle and its `.sha256` file matching the target host (includes STX Server, Web UI, matching-arch `stx-agent`, `stx-java-proxy-v2.jar` / `v3.jar`, `stx-preview-sink.jar`, and Node—**does not include a JDK**):

| Latest alias | Versioned filename | Target system | How to tell |
| :--- | :--- | :--- | :--- |
| `stx-offline-linux-amd64.tar.gz` | `stx-v<version>-linux-amd64-offline.tar.gz` | x86_64, glibc ≥ 2.28 (Ubuntu 20.04+ / Debian 10+ / RHEL 8+) | `uname -m` is `x86_64`, `ldd --version` ≥ 2.28 |
| `stx-offline-linux-arm64.tar.gz` | `stx-v<version>-linux-arm64-offline.tar.gz` | aarch64, glibc ≥ 2.28 | `uname -m` is `aarch64` |
| `stx-offline-linux-amd64-centos7.tar.gz` | `stx-v<version>-linux-amd64-centos7-offline.tar.gz` | x86_64, glibc < 2.28 (CentOS 7 / RHEL 7) | `ldd --version` shows 2.17, etc. |

```bash
# Download the latest release on a networked machine (CentOS 7 example; swap filename or mirror as needed)
F=stx-offline-linux-amd64-centos7.tar.gz
U=https://github.com/LeonYoah/stx/releases/latest/download/$F
wget "$U"
wget "$U.sha256"

# Or pin an exact release version (v1.8.0 amd64 example):
# F=stx-v1.8.0-linux-amd64-offline.tar.gz
# U=https://github.com/LeonYoah/stx/releases/download/v1.8.0/$F
```

Or use the auto-probing helper (supports `--version v1.8.0` to pin a release, or `--print-urls` to print `wget` commands for all 6 mirrors without downloading):

```bash
curl -fsSL https://github.com/LeonYoah/stx/releases/latest/download/download-bundle.sh \
  | bash -s -- --variant centos7
```

Copy both files to the air-gapped host, verify, and install:

```bash
sha256sum -c stx-offline-linux-amd64-centos7.tar.gz.sha256
tar -xzf stx-offline-linux-amd64-centos7.tar.gz
cd stx-*-offline/
sudo ./install.sh
```

`./install.sh` accepts all flags listed below (it installs from the local bundle by default without an extra `--offline` flag).

- **Upgrading an existing install**: For Web UI online/offline incremental upgrades, download `stx-upgrade-*` instead (see [Upgrade guide](./upgrade#download-offline-self-upgrade-bundle))—do not upload the full `stx-offline-*` bundle into Web UI offline import. When upgrading via a full bundle, run `sudo ./install.sh` from the unpacked bundle and then sync managed hosts.
- **Mixed-architecture hosts**: Each single-arch offline bundle carries only the matching-arch `stx-agent`. For air-gapped fleets combining `amd64` and `arm64`, see [Physical & VM hosts · Mixed-architecture offline hosts](../host-cluster/hosts/physical-vm#mixed-architecture-offline-hosts).
- **Deploying SeaTunnel offline**: Prepare a [SeaTunnel offline asset bundle](../packages-plugins/package-management#offline-export-asset-bundle), and pre-install a matching JDK on managed hosts (JDK 8/11 for `2.3.x`, JDK 11+ for `3.1.x`).

## Docker Compose {#docker-compose}

```bash
mkdir -p stx-docker && cd stx-docker
# Direct GitHub (in China, prefix URL with https://v4.gh-proxy.org/; replace latest/download with download/v1.8.0 to pin a release)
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

### Air-gapped Docker Compose deployment

1. Download `stx-docker-compose.tar.gz` (`https://github.com/LeonYoah/stx/releases/download/v1.8.0/stx-docker-compose.tar.gz` to pin a version) and the matching container images on a networked machine:
   - Required images: `ghcr.io/leonyoah/stx-backend:v1.8.0`, `ghcr.io/leonyoah/stx-frontend:v1.8.0` (or `stx-all-in-one:v1.8.0`); in China you can pull from `swr.cn-east-3.myhuaweicloud.com/stx/`.
   - Include `mysql:8.4` or `postgres:16-alpine` when using a bundled database.
2. Transfer images with `docker save` / `docker load` (or push to a private registry), then pin `STX_IMAGE_REGISTRY`, `STX_IMAGE_TAG=v1.8.0` (and `MYSQL_IMAGE` / `POSTGRES_IMAGE` if needed) in `docker/.env`.
3. To pre-stage SeaTunnel archives and plugins from the Docker host, place them under `./data/stx-lib/packages`, `./data/stx-lib/plugins`, and `./data/stx-lib/offline-bundles`. Never bind-mount a host directory over `/opt/stx/lib` as a whole, or it will hide the `stx-agent` and helper JARs baked into the image.

## Single-container trial

```bash
# GHCR
docker run -d -p 17800:17800 -p 17880:17880 -p 17890:17890 ghcr.io/leonyoah/stx-all-in-one:latest

# Huawei Cloud SWR
docker run -d -p 17800:17800 -p 17880:17880 -p 17890:17890 swr.cn-east-3.myhuaweicloud.com/stx/stx-all-in-one:latest
```

Built-in monitoring writes to `/opt/stx/data/tsdb` inside the container; mount that directory to persist data.

## Kubernetes (Helm) {#kubernetes-helm}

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

### Air-gapped and private registry install

1. Download the offline chart tarball and checksum from GitHub Releases (note the release tag carries `v`, while the chart filename does not):

   ```bash
   wget https://github.com/LeonYoah/stx/releases/download/v1.8.0/stx-1.8.0.tgz
   wget https://github.com/LeonYoah/stx/releases/download/v1.8.0/stx-1.8.0.tgz.sha256
   sha256sum -c stx-1.8.0.tgz.sha256
   ```

2. Mirror `stx-backend`, `stx-frontend` (or `stx-all-in-one`), and the database image you use (`mysql:8.4` or `postgres:16-alpine`) into your private registry, then install:

   ```bash
   helm install stx ./stx-1.8.0.tgz \
     -n stx --create-namespace \
     --set locale=en \
     --set image.registry=harbor.example.com/stx \
     --set imagePullSecrets[0].name=regcred \
     --set mysql.image.repository=harbor.example.com/stx/mysql \
     --set "rbac.targetNamespaces={seatunnel-prod}"
   ```

   - When enabling built-in PostgreSQL, also set `--set postgresql.enabled=true --set postgresql.image.repository=harbor.example.com/stx/postgres`.
   - `imagePullSecrets` applies to STX and built-in database Pods; database-wait initContainers reuse the STX image, and Kubernetes `stx-java-proxy` reuses the target SeaTunnel image, so no extra helper images are needed.
   - You can also install directly from `deploy/helm/stx` in the source repository. Post-install notes default to Chinese; pass `--set locale=en` for English.

Key defaults and options:

| Setting | Default | Common overrides |
| :--- | :--- | :--- |
| **Layout** | Separated frontend/backend Pods, single-replica `Recreate`, `ClusterIP` (`17880`) | `--set allInOne.enabled=true` for single-container mode; supports `service.annotations`, `extraEnv`, `podAnnotations`, `securityContext`, and NodePort / Ingress (see chart `values.yaml`) |
| **Database** | Built-in **MySQL 8.4** (separate `20Gi` PVC, single replica without HA/backup, for trials and small setups) | Built-in PostgreSQL: `--set postgresql.enabled=true`; SQLite: `--set database.type=sqlite`; external DB for production: set `database.type` (`mysql` / `postgres`), `database.host`, and `database.existingSecret` (disables built-in MySQL automatically) |
| **Data PVC** | `50Gi` (persists `data/`, `lib/packages`, `lib/plugins`, `logs/`) | Increase to `100Gi+` if storing multiple SeaTunnel packages; `helm uninstall` deletes chart-created PVCs—use `persistence.existingClaim` to retain data across uninstalls |
| **RBAC** | Release namespace only; `rbac.createTargetNamespaces=false`, `rbac.allowDelete=true`, `allowSecrets=false`, `allowApplication=false` | Add namespaces via `rbac.targetNamespaces={ns1,ns2}`; auto-create missing target namespaces via `rbac.createTargetNamespaces=true` (skips existing ones and annotates `helm.sh/resource-policy: keep`); enable Application via `rbac.allowApplication=true`; disable deletes via `rbac.allowDelete=false` |
| **External physical / VM hosts** | gRPC `17890` exposed as `ClusterIP` only | To onboard external `stx-agent` hosts, set `grpc.service.type=NodePort` (or `LoadBalancer`) and `grpc.externalAddr=<host:port>`, or configure via the Web UI **Deploy Agent** guide |

Access the Web UI via port-forward and read the generated initial `admin` password (`session_secret` and passwords persist across upgrades):

```bash
kubectl -n stx port-forward svc/stx-frontend 17880:17880   # use svc/stx when allInOne.enabled=true
kubectl -n stx get secret stx-auth -o jsonpath='{.data.admin-password}' | base64 -d
```

With `localCluster.autoRegister=true` (default), STX automatically registers the hosting Kubernetes cluster as host `local` using in-cluster identity—no kubeconfig or token required. See [Kubernetes hosts](../host-cluster/hosts/kubernetes).

## Without systemd or non-root

In containers or CI without systemd, pass `--no-systemd`; for non-root installs, also pass a writable `--install-dir`:

```bash
curl -fsSL https://github.com/LeonYoah/stx/releases/latest/download/install-online.sh \
  | bash -s -- -y --no-systemd --install-dir "$HOME/stx"
```

## Reverse proxy and subpath deployment {#reverse-proxy-subpath}

The same standalone frontend bundle works on both the root path (`/`) and subpaths (such as `/stx` or `/platform/data/stx`). You do not need to rebuild the frontend or add subpath configuration. Page navigation, static assets, API calls, SSE streams, file downloads, login redirects, and Monaco editor workers all follow the gateway prefix automatically.

HTML pages, the version manifest (`/version.json`), and the version API (`/api/v1/version`) return `Cache-Control: no-store, no-cache, must-revalidate` so gateways and browsers do not cache stale HTML or version metadata. When a version mismatch or asset load failure occurs, the UI prompts users to refresh.

### Two Nginx patterns compared

Using a browser request to `/stx/dashboard` as an example, a trailing `/` on `proxy_pass` changes the path the frontend receives:

| Pattern | Key Nginx directives | Path received by frontend | Behavior and gotchas |
| :--- | :--- | :--- | :--- |
| **Option A (recommended, no trailing `/`)** | `proxy_pass http://127.0.0.1:17880;` | `/stx/dashboard` | Nginx forwards the path intact; the frontend auto-detects prefixes ending in `/stx` (including nested paths like `/platform/data/stx/`), with no `X-Forwarded-Prefix` header needed |
| **Option B (stripping the prefix or non-`/stx` path, trailing `/`)** | `proxy_pass http://127.0.0.1:17880/;`<br/>`proxy_set_header X-Forwarded-Prefix /stx;` | `/dashboard` | Nginx strips the prefix; the frontend reads the full external prefix from `X-Forwarded-Prefix` (use the full path for nested prefixes, such as `/platform/data/stx`) |
| **Common pitfall** | Trailing `/` on `proxy_pass` without `X-Forwarded-Prefix` | `/dashboard` (no prefix header) | The frontend renders root `/` links; static assets and redirects lose the subpath, causing 404 errors or breaking out of the prefix |

### Recommended Nginx config (Option A: no trailing `/`)

Forward any `/stx`-suffixed path intact (works for both `/stx/` and nested paths like `/platform/data/stx/`):

```nginx
server {
    listen 80;
    server_name gateway.example.com;

    location = /stx {
        return 308 /stx/;
    }

    location /stx/ {
        # No trailing /: forwards the prefix intact for automatic detection (same for /platform/data/stx/)
        proxy_pass http://127.0.0.1:17880;

        proxy_http_version 1.1;
        proxy_set_header Host $http_host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Disable buffering and proxy cache for SSE streams and uncached HTML
        proxy_set_header Connection "";
        proxy_buffering off;
        proxy_cache off;

        # Adjust for your upgrade and offline bundle sizes to avoid 413 from Nginx's 1m default
        client_max_body_size 1g;
    }
}
```

### Stripping the prefix (Option B: change only these lines)

If your gateway strips the prefix with a trailing `/` on `proxy_pass`, or exposes an external path that does not end in `/stx`, change the forwarding lines inside `location /stx/` to:

```nginx
location /stx/ {
    proxy_pass http://127.0.0.1:17880/;
    proxy_set_header X-Forwarded-Prefix /stx; # Use the full external prefix for nested paths, e.g. /platform/data/stx
}
```

:::note Additional notes
- **Single-port gateway is sufficient**: The frontend server (`17880`) proxies `/api/*` and SSE requests to STX Server (`17800`) while forwarding `X-Forwarded-Prefix`. Increase `proxy_read_timeout` in the `location` if needed for long-lived SSE streams. If you split out a dedicated `location /stx/api/` directly to `17800`, also include `proxy_set_header X-Forwarded-Prefix /stx;` and `proxy_buffering off;`.
- **Alert notification links**: Set `app.console_url` in `config.yaml` to the external URL with the subpath (for example `https://gateway.example.com/stx`) so job links in alert notifications include the prefix.
:::

## Install flags {#install-flags}

Append flags after `sudo bash -s --` or `sudo ./install.sh`, for example `... | sudo bash -s -- -y --install-dir /data/stx`:

| Flag | Effect |
| :--- | :--- |
| `-y` | Non-interactive; use defaults and passed flags |
| `--install-dir /opt/stx` | Install directory, default `/opt/stx`; when set, interactive installs skip the install directory prompt |
| `--admin-password xxx` | Initial `admin` password |
| `--frontend-port` / `--http-port` / `--grpc-port` | Web UI / HTTP API / gRPC ports, default `17880` / `17800` / `17890` |
| `--external-ip 10.0.0.10` | Advertised IP or hostname |
| `--db-type sqlite\|mysql\|postgres` | Database, default `sqlite` (`pg` alias supported) |
| `--db-host` / `--db-port` / `--db-user` / `--db-password` / `--db-name` | External MySQL / PostgreSQL connection; password also via `STX_DB_PASSWORD` |
| `--mirror v4` | Pin a download mirror (online install / `download-bundle.sh` only) |
| `--variant amd64\|arm64\|centos7` / `--version <tag>` | Bundle variant or release tag (online install / `download-bundle.sh` only) |
| `--without-node` | Use host Node ≥ 18.18 instead of bundled Node |
| `--service-user stx` | Run service as this user (default `root`) |
| `--no-autostart` / `--no-systemd` / `--no-start` | No boot start / no systemd unit / skip initial start |

External PostgreSQL example:

```bash
curl -fsSL https://github.com/LeonYoah/stx/releases/latest/download/install-online.sh \
  | sudo bash -s -- --db-type postgres --db-host 10.0.0.5 --db-user stx --db-name stx
```

## Download mirrors {#download-mirrors}

The online installer auto-selects the fastest mirror, or pin one with `--mirror` (number, name, or custom proxy prefix):

| # | Name | URL |
| :--- | :--- | :--- |
| 1 | `gh-proxy` | `https://gh-proxy.org` |
| 2 | `v4` | `https://v4.gh-proxy.org` (recommended, IPv4 only) |
| 3 | `v6` | `https://v6.gh-proxy.org` (IPv6) |
| 4 | `cdn` | `https://cdn.gh-proxy.org` |
| 5 | `axisnow` | `https://axisnow.gh-proxy.org` |
| 6 | `github` | Direct GitHub |

## Start and stop services

```bash
/opt/stx/bin/start.sh
/opt/stx/bin/stop.sh
/opt/stx/bin/status.sh
# systemd: systemctl restart stx
```

Built-in monitoring starts and stops with STX Server. If resources are limited, adjust the storage limit (`storage.max_size`) or the per-target sample limit (`sample_limit`) in the [built-in monitoring settings](../alerts-diagnostics/builtin-monitoring#configuration).

## Job submission limits

Tasks submitting jobs to the same cluster share its allowance. STX Server uses these defaults in `config.yaml`:

```yaml
sync:
  submit_rate_limit_per_cluster: 30
  submit_burst_per_cluster: 60
```

The default rate is 30 submissions per second per cluster, with bursts of up to 60 submissions. When the allowance runs out, the CLI waits and retries automatically. If your API client receives HTTP 429, wait the number of seconds in the `Retry-After` header before resubmitting.

Pressing Ctrl+C during `stx sync task submit --wait` requests cancellation of a batch job by default but leaves a streaming job running. Set `--close-job=false` to keep the job running or `--close-job=true` to request cancellation. See the [CLI reference](../architecture/cli-reference#submit-and-wait).

## Requirements and troubleshooting

- **OS and arch**: Linux (glibc ≥ 2.17), `amd64` / `arm64` (CentOS 7 `amd64` only); requires `bash`, `curl`, `tar`, `gzip`, `sha256sum`; no pre-installed Node.js or Python needed.
- **Disk**: ~700 MB minimum; built-in monitoring writes to `data/tsdb` and trims by capacity up to `min(30 GiB, 20% of disk)` by default.

| Symptom | What to check |
| :--- | :--- |
| Port in use | Run `ss -lntp \| grep -E '17800\|17880\|17890'` or override with `--http-port`, etc. |
| Install failed | Check `/tmp/stx-install-*.log` or `/opt/stx/logs/install.log` |
| Host stays offline | Verify reachability from the managed host to ports `17800` and `17890` on the install host |
| No login page on `17800` | Web UI defaults to **`17880`**; `17800` is the HTTP API |
| Slow or failed download | Pass `--mirror v4` or pick another [download mirror](#download-mirrors) |

For local source development, see the [source repository README](https://github.com/LeonYoah/stx/blob/main/README.md).

## Next steps

- Return to two-step install: [Quick deploy](./quick-start)
- Upgrade an existing installation: [Upgrading STX](./upgrade)
- Plan hosts and clusters: [Overview & modes](../host-cluster/overview)
