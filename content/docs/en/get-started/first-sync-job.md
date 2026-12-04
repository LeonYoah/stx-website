---
title: First sync job in 10 minutes
sidebar_label: First sync job
description: End-to-end walkthrough from a fresh STX install to your first running SeaTunnel sync job—host onboarding, cluster setup, preview, and publish.
---

Once STX is installed and you have signed in to the Web UI, follow these five steps to run your first SeaTunnel sync job. A single Linux test machine (or the STX install machine itself) is enough to try the full loop.

## 1. Connect a runtime host

STX manages the underlying runtime first, then runs SeaTunnel clusters on top of it:

- **Physical / VM host**: Open **Host Management**, click **Add Host** to register the machine IP, then click **Install Agent** and run the generated command on that host. Once `stx-agent` reports in, the status turns **Online**. See [Physical / VM hosts](../host-cluster/hosts/physical-vm).
- **Kubernetes**: When STX is deployed with Helm, it auto-registers the local cluster as host `local` by default. External clusters can be added via kubeconfig or token. See [Kubernetes hosts](../host-cluster/hosts/kubernetes).

## 2. Prepare a SeaTunnel cluster

Get a target cluster running before submitting jobs:

1. **Physical / VM path**: Open **Package Management** to download or upload a SeaTunnel release archive (`2.3.x` or `3.x`), then open **Cluster Management → Create Cluster** to deploy onto your online host—or adopt an existing SeaTunnel installation via discovery. See [Standalone cluster](../host-cluster/clusters/standalone).
2. **Kubernetes path**: Create a **Kubernetes Session** cluster (choose image and replica counts, or adopt an existing deployment in a namespace). See [Kubernetes Session](../host-cluster/clusters/k8s-session).

Wait until the cluster status reads **Running**.

## 3. Create a sync job in the workbench

Open **Sync Workbench** from the left menu:

1. Create a new task in the left tree and bind it to your running cluster.
2. To test the pipeline without any external database, paste this `FakeSource → Console` HOCON config:

```hocon
env {
  job.mode = "BATCH"
}

source {
  FakeSource {
    row.num = 20
    schema = {
      fields {
        id = "bigint"
        name = "string"
        amount = "double"
      }
    }
  }
}

sink {
  Console {}
}
```

When connecting real sources and sinks (such as MySQL to Doris or ClickHouse), make sure the corresponding connector and JDBC driver are installed on the cluster in [Plugin marketplace](../packages-plugins/plugin-marketplace).

## 4. Validate, probe, and preview rows

Save your draft and verify it before publishing (drafts stay isolated from published versions):

1. **Validate**: Check HOCON syntax, references, and required options.
2. **Test connections**: For real data sources, probe connectivity directly from the target cluster nodes.
3. **Preview**: Sample up to 100 rows and inspect the DAG graph to verify schema mapping.

![Debug workbench: HOCON editor and 100-row live data preview](/img/screenshots/48-workbench-preview.png)

## 5. Publish and run

1. Click **Publish** to freeze the draft into an immutable release version.
2. Click **Run** to submit the published version to your SeaTunnel cluster.
3. Follow live job status, write rate, total rows, and streaming logs on the **Dashboard** and job monitoring views.

![Dashboard and live throughput monitoring](/img/screenshots/01-dashboard.png)

## Next steps

- Learn variables, versioning, and rollbacks: [Debug workbench](../workbench/overview)
- Schedule published tasks in production: [DolphinScheduler](../workbench/dolphin-scheduler)
- Install 100+ connectors and drivers: [Plugin marketplace](../packages-plugins/plugin-marketplace)
- Configure cluster and job alerts: [Alert center](../alerts-diagnostics/alert-center)
