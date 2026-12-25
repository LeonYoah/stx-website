---
title: Kubernetes Session (persistent clusters)
sidebar_label: Kubernetes Session
description: Deploy or adopt persistent SeaTunnel clusters on Kubernetes, check external ConfigMaps and metrics endpoints, and understand resource boundaries.
---

**Kubernetes Session** runs persistent SeaTunnel `StatefulSet` workloads in the target namespace and shares them across jobs. Prerequisites are a connected [Kubernetes host](../hosts/kubernetes) and a configured [container registry](../../packages-plugins/package-management#container-registries). `docker.io` is pre-configured.

## Deploy or adopt

- **Managed deploy**: **Cluster management** → **Create Cluster** → **Deploy Session cluster** → **Kubernetes**. STX deploys the `StatefulSet`, Services, ConfigMap, and `stx-java-proxy`.
- **Adopt existing**: **Cluster Management** → **Register Cluster** → **Kubernetes**. STX scans existing workloads in the namespace, reads their mount relationships and external ConfigMaps, and fills in the configuration and metrics ports. Only `stx-java-proxy` is additionally managed.

![Create cluster wizard: switch environment to Kubernetes, choose cluster architecture, and select container image and pull credentials](/img/screenshots/55-k8s-session-wizard.png)

### Configuration checks for existing clusters

Select the Kubernetes host and namespace, click **Scan Clusters**, and select a discovered cluster. Click a warning such as **Metrics collection may be disabled** or click **View details** at the bottom. Verify the workload, ConfigMap name, and key, then expand **Suggested YAML changes**.

![Read-only check of seatunnel.yaml in an external ConfigMap during Kubernetes registration](/img/screenshots/62-k8s-adopt-precheck.png)

The adoption scan checks two files through the workload's actual mounts. A container argument such as `-Dhazelcast.config=...` takes precedence over the role-based filename.

| Role | Default file checked | Checks |
| :--- | :--- | :--- |
| Master | `hazelcast-master.yaml` | Hazelcast REST, `CLUSTER_WRITE`, and `DATA` |
| Worker | `hazelcast-worker.yaml` | Hazelcast REST, `CLUSTER_WRITE`, and `DATA` |
| Hybrid | `hazelcast.yaml` | Hazelcast REST, `CLUSTER_WRITE`, and `DATA` |
| All roles | `seatunnel.yaml` | `seatunnel.engine.telemetry.metric.enabled`, plus HTTP REST V2 settings when supported |

STX reads the mounted external ConfigMap without modifying it. Discovery and registration can continue regardless of the result. `stx config cluster repair` does not apply to Kubernetes.

| Result | Next step |
| :--- | :--- |
| **Checks passed** | Both files passed. Verify the discovered ports and metrics path |
| A warning such as **Metrics collection may be disabled** | Review missing or disabled settings and other warnings. Edit the mounted YAML in Kubernetes, perform a rolling restart of the workload, then scan again |
| **Cannot read configuration** | Check the ConfigMap name, key, YAML syntax, and read access |
| **Not checked** | If results are incomplete and no issue was reported, verify the workload mounts manually |

The check reads the SeaTunnel version from the image tag. If STX cannot determine the version, it skips HTTP REST V2 checks. Verify the actual version before editing the configuration.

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

Use the same Kubernetes identity as STX to check mounts, read access, and key names. Replace the example namespace `seatunnel`, workload `session-worker`, and ConfigMap `session-config` with your own names. The ConfigMap query lists only the keys in `data`.

```bash
kubectl get statefulset session-worker -n seatunnel \
  -o jsonpath='{.spec.template.spec.containers[*].volumeMounts}'
kubectl auth can-i get configmap/session-config -n seatunnel && \
  kubectl get configmap session-config -n seatunnel \
  -o go-template='{{range $k, $v := .data}}{{println $k}}{{end}}'
```

### Verify the metrics endpoint

For Kubernetes Session, STX determines the scrape address from the workload configuration, container ports, and Service ports. If discovery finds HTTP enabled in `seatunnel.yaml`, both Master and Worker can use the configured HTTP port and `/metrics`. For Hazelcast REST, check `/hazelcast/rest/instance/metrics` on each role's actual port. If STX cannot read the configuration, verify the inferred ports and path.

The two `curl` commands illustrate HTTP and Hazelcast respectively. Choose the one matching the discovered endpoint, substitute the Pod name, port, and path, and run it in a container with `curl` installed.

```bash
kubectl get pods -n seatunnel -o wide
kubectl exec -n seatunnel session-master-0 -- \
  curl -fsS --max-time 5 'http://127.0.0.1:8080/metrics' | grep node_state
kubectl exec -n seatunnel session-worker-0 -- \
  curl -fsS --max-time 5 'http://127.0.0.1:5802/hazelcast/rest/instance/metrics' | grep node_state
```

Once the Pod returns `node_state`, verify that STX can access the scrape endpoint. STX can scrape individual Pods or use the Master Service when external access lacks Pod proxy permissions. If changes are needed, have the Kubernetes administrator update the external ConfigMap, perform a manual rolling restart of the affected workloads, and verify metrics on each Pod.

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
