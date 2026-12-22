---
title: Kubernetes Session (persistent clusters)
sidebar_label: Kubernetes Session
description: Deploy or adopt persistent SeaTunnel clusters on Kubernetes, check external ConfigMaps and metrics endpoints, and understand resource boundaries.
---

**Kubernetes Session** runs persistent SeaTunnel `StatefulSet` workloads in the target namespace and shares them across jobs. Prerequisites are a connected [Kubernetes host](../hosts/kubernetes) and a configured [container registry](../../packages-plugins/package-management#container-registries). `docker.io` is pre-configured.

## Deploy or adopt

- **Managed deploy**: **Cluster management** → **Create Cluster** → **Deploy Session cluster** → **Kubernetes**. STX deploys the `StatefulSet`, Services, ConfigMap, and `stx-java-proxy`.
- **Adopt existing**: **Cluster management** → **Register Cluster** → **Kubernetes**. STX scans existing workloads in the namespace, reads their mount relationships and external ConfigMaps, and fills in the configuration and metrics ports. Only `stx-java-proxy` is additionally managed.

![Create cluster wizard: switch environment to Kubernetes, choose cluster architecture, and select container image and pull credentials](/img/screenshots/55-k8s-session-wizard.png)

![Kubernetes adoption result with an external ConfigMap configuration check](/img/screenshots/existing-cluster-k8s-adoption-en.png)

### Configuration checks for existing clusters

The adoption scan checks two files through the workload's actual mounts. A container argument such as `-Dhazelcast.config=...` takes precedence over the role-based filename.

| Role | Default file checked | Checks |
| :--- | :--- | :--- |
| Master | `hazelcast-master.yaml` | Hazelcast REST, `CLUSTER_WRITE`, and `DATA` |
| Worker | `hazelcast-worker.yaml` | Hazelcast REST, `CLUSTER_WRITE`, and `DATA` |
| Hybrid | `hazelcast.yaml` | Hazelcast REST, `CLUSTER_WRITE`, and `DATA` |
| All roles | `seatunnel.yaml` | `seatunnel.engine.telemetry.metric.enabled`, plus HTTP REST V2 settings when supported |

The check only reads the mounted ConfigMap keys. It reports **Checks passed**, **Review configuration**, or **Not checked**. If the ConfigMap is missing, the key does not match the mount, YAML cannot be parsed, or STX cannot read it, the result falls back to **Not checked** and asks you to verify the ConfigMap name, key, YAML syntax, and read access. Workload discovery can continue. STX does not modify or overwrite a user's ConfigMap as part of adoption.

### Minimal external ConfigMap content

Put the following content in the ConfigMap data keys mounted by the workload. Common keys are `hazelcast-master.yaml`, `hazelcast-worker.yaml`, `hazelcast.yaml`, and `seatunnel.yaml`. Confirm the actual names from the workload's `volumes`, `volumeMounts`, and `subPath` fields.

Hazelcast file

```yaml
hazelcast:
  network:
    rest-api:
      enabled: true
      endpoint-groups:
        CLUSTER_WRITE:
          enabled: true
        DATA:
          enabled: true
```

`seatunnel.yaml`

```yaml
seatunnel:
  engine:
    telemetry:
      metric:
        enabled: true
    http:
      enable-http: true
      port: 8080
      enable-dynamic-port: false
```

SeaTunnel `2.3.9` and later support HTTP REST V2. Earlier versions still require `telemetry.metric.enabled`, but do not require the HTTP REST V2 settings. `8080` is an example fixed port. If the workload uses another port, use that port in the Service, network rules, and self-check command.

### Self-check when a ConfigMap is unreadable

First verify that the Kubernetes credentials used by STX can read the ConfigMap, then read the relevant data keys. Replace the names and namespace with the actual values.

```bash
kubectl auth can-i get configmap/<configmap-name> -n <namespace>
kubectl get configmap <configmap-name> -n <namespace> \
  -o go-template='{{index .data "hazelcast-master.yaml"}}'
kubectl get configmap <configmap-name> -n <namespace> \
  -o go-template='{{index .data "seatunnel.yaml"}}'
```

For a Worker or Hybrid, replace the first key with `hazelcast-worker.yaml` or `hazelcast.yaml`. After confirming the Pod name and metrics port, check the metrics endpoint from the Pod.

```bash
kubectl get pods -n <namespace> -o wide
kubectl exec -n <namespace> <pod-name> -- \
  curl -fsS --max-time 5 'http://127.0.0.1:8080/metrics' | grep node_state
```

STX can scrape individual Pod endpoints or the Master Service from outside the cluster. The choice depends on the Kubernetes host access mode and permissions. Replace `8080`, the path, and the Pod name with the endpoint exposed by the workload. An external ConfigMap is maintained by the Kubernetes administrator. STX only reads it and displays the check result during adoption.

## Key defaults and constraints

| Area | Default and constraint |
| :--- | :--- |
| **Ports** | Master HTTP `8080`, Hazelcast `5801`, `stx-java-proxy` `18080` |
| **Memory and JVM heap** | Container floor `256 MB`. Omitted heap defaults to **75%** of container memory with `Xms = Xmx`. Custom cap **80%** |
| **Pull credentials** | Defaults to automatic selection of anonymous access, a ServiceAccount-bound Secret, or an automatically synchronized Secret when registry permissions allow it. An existing Secret can also be selected |
| **Checkpoint / IMAP** | `LOCAL_FILE` is lost when a Pod is recreated. Use `S3`, `OSS`, or `HDFS` when positions must survive recreation |
| **`stx-java-proxy`** | A standalone 1-replica Deployment for Workbench DAGs, connection tests, preview, and plugin scans. It carries no sync traffic and supports Managed, Reuse, External, and Disabled |

## Operations and image upgrade

![K8s Nodes tab: inspect current running image, trigger rollout restart, or scale replicas](/img/screenshots/56-k8s-nodes-panel.png)

- **Day to day**: Scale replicas, including scaling Workers to `0`, perform a rolling restart or recreate one Pod, inspect or download Pod logs, edit ConfigMaps managed by STX with a rolling apply, and proxy the Master Web UI.
- **External ConfigMaps for existing clusters**: Adoption checks read the external ConfigMap only. STX does not change a user's ConfigMap or write the suggested YAML back to Kubernetes. Make the change in Kubernetes, then rediscover or run the check again.
- **Immutable image upgrades**: The **Plugins** tab is read-only. Change connectors or SeaTunnel versions through **Upgrade Image**, which rolls Master, Worker, and `stx-java-proxy` together.

![Upgrade Image modal: choose target registry, repository, tag, and engine version for rolling upgrade](/img/screenshots/57-k8s-upgrade-image.png)

- **Monitoring, diagnostics, and timezone**: Engine metrics are scraped per Pod or through the Master Service, depending on the access mode. Diagnostic packages collect STX-managed configuration and Pod logs. They do not include `stx-agent` thread stacks or JVM dumps. Engine logs default to `UTC`. Override this with `STX_SEATUNNEL_TIMEZONE`, for example `Asia/Shanghai`.
- **Companion component sync after STX upgrades**: After STX upgrades, it reconciles managed `stx-java-proxy` Deployments and mounted preview dependencies by checksum. Existing clusters created before `stx-preview-sink.jar` was mounted need one manual **rolling restart** in a maintenance window to enable Workbench data preview.

## Resource boundaries when deleting

For both a single delete and **Delete selected**, the default action removes the registration and `stx-java-proxy` only. Workloads and Services are deleted only when the matching option is selected. External PVCs and the Namespace are never deleted.

| Source | Default, unchecked | With workload deletion selected |
| :--- | :--- | :--- |
| **Managed deploy** | Removes the registration and `stx-java-proxy` only | Uninstalls STX-deployed StatefulSets, Services, managed ConfigMaps, and pull Secrets. Without delete permission, scales to `0` and prints cleanup commands |
| **Adopted** | Unbinds and removes `stx-java-proxy` only | Deletes registered workloads and the Master Service while preserving external ConfigMaps and PVCs |

:::tip Before stopping or upgrading
Savepoint or pause critical streaming jobs before running an image upgrade, scaling down, or restarting.
:::

## Next steps

- Switch to **K8s Session** in [Debug workbench](../../workbench/overview)
- Use [CLI reference · Kubernetes](../../architecture/cli-reference#kubernetes-management)
