---
title: Package Management
sidebar_label: Package Management
description: Download or offline import/export SeaTunnel archives and local plugins for install, upgrade, and air-gapped import.
---

Web UI **Packages & Plugins** → **Package Management** (`/packages`).

- **Physical / VM hosts**: Download or offline-import SeaTunnel `.tar.gz` archives under **Online Versions** and **Local Packages** (for connector JARs, see [Plugin Marketplace](./plugin-marketplace)).
- **Kubernetes clusters**: Jump straight to [Container registries](#container-registries) to register private image hosts and pull credentials.

![Package management: online versions and download actions](/img/screenshots/24-packages.png)

Archives are stored on the machine that runs **STX Server** first, then **stx-agent** pushes them to managed hosts during one-click install or upgrade.

## Why offline import / export exists

**Package Management** (releases) and the **Plugin Marketplace** (connectors) need outbound access to mirrors for day-to-day downloads. Once the STX install machine is offline, those pages cannot fetch new archives.

The page header exposes a single entry **Offline Import / Export**:

| Tab | What it does |
| :--- | :--- |
| **Import** | Auto-detect by filename: offline asset bundle, or a single official `*-bin.tar.gz` |
| **Export** | Pack the local package (± plugins) into `stx-seatunnel-offline-*.tar.gz` |

To upload a source archive or set a custom version, open the **full upload form** from the Import tab (the former “Upload Package” flow).

Separately, you still need an **STX offline install bundle** for the control plane itself (see [Offline install](../get-started/deployment-options#offline-install)). The STX installer and the SeaTunnel asset pack are different artifacts; neither replaces the other.

## Online Versions, Local Packages, and Container Registries

| Tab | What it does |
| :--- | :--- |
| **Online Versions** | Browse release archives on mirrors; use **Download to Server** to pull them locally |
| **Local Packages** | Show `.tar.gz` archives already downloaded or imported; delete them, or add / replace an optional source archive |
| **Container Registries** | Register image registries, default repository paths, and pull credentials used for Kubernetes deployment and image upgrades |

The page header shows the **Recommended Version**. Use **Refresh Versions** when the catalog needs updating.

| Column (online) | Meaning |
| :--- | :--- |
| **Version** | SeaTunnel version; the recommended one is marked **Recommended** |
| **Status** | Whether the version can be downloaded |
| **Source package** | Whether the source archive is present, or can be downloaded with the binary |
| **Download** | **Download to Server**, progress, or **Downloaded** |

In the download dialog, pick a mirror (for example Aliyun, Huawei Cloud, or Apache) and optionally download the source archive at the same time. The source archive is optional and mainly used for AI Agent troubleshooting.

## Offline import

Open **Offline Import / Export** → **Import**, then pick a `.tar.gz`:

| Filename | Detected as | Result |
| :--- | :--- | :--- |
| `stx-seatunnel-offline-{version}.tar.gz` | Offline asset bundle | Writes the local package and plugins from the bundle (if any) |
| `apache-seatunnel-{version}-bin.tar.gz` | Single official package | Local package only — **no** plugins |

Importing an official bin alone does **not** include connectors; download them on a networked STX and pack them into an asset bundle, or handle plugins separately.

## Offline export (asset bundle) {#offline-export-asset-bundle}

Open **Offline Import / Export** → **Export**. Packing **never** fetches from the internet; missing local files are not included.

### On a networked STX

1. Start and open a STX Web UI that can reach mirrors (reuse an existing install).
2. **Download to Server** the target version (or import an official bin).
3. (Optional) In the [Plugin Marketplace](./plugin-marketplace), download connectors for the same version.
4. **Export** → pick version → optionally include local plugins → **Pack and download**.
5. Separately prepare an **STX offline install bundle** ([Offline install](../get-started/deployment-options#offline-install)) and copy **both** archives to the offline host.

CLI export commands:

```bash
stx package offline-bundle create 2.3.13 --include-plugins --confirm
stx package offline-bundle download <bundle-id> --file ./stx-seatunnel-offline-2.3.13.tar.gz
```

### On the offline host

1. Unpack the STX offline bundle and run `sudo ./install.sh` to start STX.
2. Open **Offline Import / Export** → **Import**, then select the exported asset bundle—or if you already copied it into the server `offline-bundles/` directory, click **Local import** directly from the scanned list.
3. Once local packages and plugins appear, run one-click install or install plugins as usual. Make sure physical/VM managed hosts already have a matching JDK installed (`2.3.x` recommends JDK 8 / 11; `3.1.x` requires JDK 11+).

CLI import commands (increase `STX_TIMEOUT` when uploading over HTTP):

```bash
# Upload and import from local workstation or jump host
STX_TIMEOUT=10m stx package offline-bundle import ./stx-seatunnel-offline-2.3.13.tar.gz --confirm

# Import a bundle already placed in the server offline-bundles directory
stx package offline-bundle import --local stx-seatunnel-offline-2.3.13.tar.gz --confirm
```

| Artifact | Purpose |
| :--- | :--- |
| STX offline install bundle | Install STX Server / Web UI offline |
| SeaTunnel offline asset bundle | Fill local `packages` / `plugins` on that STX |

### Asset bundle layout

Exported name looks like `stx-seatunnel-offline-2.3.13.tar.gz`. After unpacking:

```text
stx-seatunnel-offline-2.3.13/
├── MANIFEST.json                          # format, version, package checksum, plugin list
├── packages/
│   ├── apache-seatunnel-2.3.13-bin.tar.gz # required
│   └── apache-seatunnel-2.3.13-src.tar.gz # optional (if checked and present locally)
└── plugins/
    └── 2.3.13/                            # optional (if “Include local plugins” was checked)
        ├── connectors/                    # connector JARs
        ├── metadata/                      # plugin metadata
        └── plugins/                       # auxiliary deps (e.g. JDBC drivers)
```

`MANIFEST.json` uses `format` `stx-seatunnel-offline-bundle/v1`. Import writes into the local cache from the manifest; you usually do not unpack by hand.

## Manual placement and direct download URLs {#manual-placement-and-download-urls}

When browser uploads time out on slow links—or you prefer not to run a separate networked STX just to export an asset bundle—expand the collapsible manual-placement guide in the upload/import dialogs to view active server paths and copy the archives directly via `scp` or CLI.

| Artifact | Default server path (Docker Compose host bind mount) | Required filename | After copying / CLI equivalent |
| :--- | :--- | :--- | :--- |
| SeaTunnel archive & source | `/opt/stx/lib/packages`<br/>(`storage.packages_dir` in `config.yaml`, Docker: `./data/stx-lib/packages`) | `apache-seatunnel-<version>-bin.tar.gz`<br/>`apache-seatunnel-<version>-src.tar.gz` | Refresh **Local Packages** to detect immediately and lazily extract bundled connectors into the plugin cache; or upload via CLI `STX_TIMEOUT=10m stx package upload ./apache-seatunnel-2.3.13-bin.tar.gz --version 2.3.13 --confirm` |
| SeaTunnel offline asset bundle | `/opt/stx/lib/offline-bundles`<br/>(sibling of `packages_dir`, Docker: `./data/stx-lib/offline-bundles`) | `stx-seatunnel-offline-<version>.tar.gz` | Select it under **Offline Import / Export → Import** for local import, or run `stx package offline-bundle import --local stx-seatunnel-offline-2.3.13.tar.gz --confirm` |

Direct download URLs for official SeaTunnel archives (`2.3.13` example):

- **Apache Archive**: `https://archive.apache.org/dist/seatunnel/2.3.13/apache-seatunnel-2.3.13-bin.tar.gz`
- **Aliyun mirror**: `https://mirrors.aliyun.com/apache/seatunnel/2.3.13/apache-seatunnel-2.3.13-bin.tar.gz`
- **Huawei Cloud mirror**: `https://mirrors.huaweicloud.com/apache/seatunnel/2.3.13/apache-seatunnel-2.3.13-bin.tar.gz`

A standalone `*-bin.tar.gz` only contains connectors bundled inside the release archive; for additional connectors and JDBC drivers, see [Plugin Marketplace · Manual placement and CLI upload](./plugin-marketplace#manual-placement-and-cli-upload).

## Container registries {#container-registries}

Switch to the **Container Registries** tab to manage image registries used for Kubernetes deployments and upgrades. **Create, edit, and delete actions are restricted to administrators**; regular users have read-only access.

![Container registries tab: switch to Container Registries and click Register Registry to add a private registry](/img/screenshots/54-container-registries.png)

- The official public registry `docker.io` (default repository `apache/seatunnel`) is pre-configured: its host cannot be changed or deleted, while Docker Hub credentials can be added to avoid anonymous pull rate limits.
- Click **Register Registry** to add a private registry (such as Harbor or a self-hosted registry). Click any row to edit it in the drawer and run **Test Connection**.

| Field | Description |
| :--- | :--- |
| **Registry Host** | Bare `host[:port]` only (for example `harbor.example.com` or `192.168.49.4:5000`), without scheme or path |
| **Default Repository (optional)** | Repository path only (for example `bigdata/seatunnel`); pre-filled in deploy/upgrade image pickers to fetch tags live |
| **Username / Password (optional)** | Leave blank for anonymous access; passwords are encrypted at rest, never echoed, and preserved when left blank on edit |

During Kubernetes deployment or image upgrade, **Image Pull Credentials** default to **Auto**: STX reuses `imagePullSecrets` already bound to the target ServiceAccount, or matches credentials by registry host and creates/updates the pull Secret automatically when host Secret RBAC is enabled. You can also switch to **Cluster Global** (cluster default pull credentials) or **Existing Secret** (operator pre-created `imagePullSecrets`). See [Kubernetes Session](../host-cluster/clusters/k8s-session).

## Relation to cluster install and upgrade

| Scenario | Requirement |
| :--- | :--- |
| **One-click install · online** | If the target version is missing locally, install may download it as needed |
| **One-click install · offline** | The target version must already exist under **Local Packages** (import an asset bundle or a single bin) |
| **Cluster upgrade** | Prepare the target version locally before upgrade; the UI prompts you to open package management when it is missing |

The default node install directory looks like `/opt/seatunnel-{version}`. See [Cluster management](../host-cluster/cluster-management) for install and upgrade steps.
