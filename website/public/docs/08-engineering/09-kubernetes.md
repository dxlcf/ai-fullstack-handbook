---
read_date: null
is_read: false
mastery: null
---

# Kubernetes 与容器编排概览

- **教程 ID：** EN-09
- **学习优先级：** P2（拓展）
- **所属模块：** 工程化、部署与安全
- **前置知识：** EN-06 [云服务与反向代理](06-cloud-and-reverse-proxy.md)、EN-07 [CI/CD 与 GitHub Actions](07-ci-cd.md)
- **参考文档查阅日期：** 2026 年 12 月 1 日
- **最后更新日期：** 2026-12-01

## 1. 学习目标与适用范围

在前面的教程中，我们已经学习了如何使用 Docker 封装应用、使用 Docker Compose 管理多个容器，以及如何通过反向代理和 CI/CD 实现应用部署。

对于规模较大的 AI 应用，当系统需要在多台服务器上运行，并且具备自动故障恢复、弹性扩缩容、服务发现和滚动更新等能力时，就需要进一步引入容器编排平台。Kubernetes 是这一领域的主流技术。

通过本篇教程，需要掌握以下知识：

- 理解 Kubernetes 的作用、基本架构与运行机制。
- 理解 Pod、Deployment、Service 等核心资源对象。
- 掌握服务发现、配置管理、持久化存储的基本机制。
- 理解容器调度、健康探针、滚动更新和自动扩缩容。
- 能够阅读基本的 Kubernetes YAML 配置，理解 AI 应用在集群中的部署方式。
- 了解常用命令和基础故障排查方法。

对于 AI 全栈开发工程师，学习 Kubernetes 的主要目标是理解应用如何在容器集群中运行，以及如何配合企业现有的部署基础设施完成软件交付，而不是成为专职 Kubernetes 运维工程师。

本篇不深入讨论集群安装、高可用控制平面、网络插件底层实现、复杂 GPU 调度和 Kubernetes 运维认证等内容。

## 2. Kubernetes 的基本概念

### 2.1 为什么需要容器编排

假设一个 AI 知识库应用由以下服务组成：

| 服务 | 主要职责 |
|---|---|
| React 前端 | 用户交互与 AI 对话界面 |
| FastAPI 后端 | 业务接口与模型调用 |
| Worker | 文档解析、向量化与异步任务 |
| PostgreSQL + pgvector | 业务数据与向量存储 |
| Redis | 缓存与任务队列基础设施 |
| vLLM | 可选的自托管模型推理服务 |

在开发阶段或小规模部署中，可以使用 Docker Compose 在一台服务器上运行这些服务。

但是，随着业务规模扩大，可能面临以下问题：

- 单台服务器无法提供足够的计算资源。
- 某台服务器发生故障，导致其上的服务不可用。
- 后端服务需要根据业务负载动态增加或减少实例。
- 应用更新时，希望尽可能避免服务中断。
- 多个容器实例的 IP 地址不断变化，难以进行统一访问。
- 不同应用需要合理分配 CPU、内存和 GPU 等资源。

容器编排（Container Orchestration）就是对容器化应用的部署、调度、网络、扩缩容和生命周期进行自动化管理。

### 2.2 什么是 Kubernetes

Kubernetes（简称 K8s）是一个开源的容器编排平台，用于管理容器化工作负载及相关服务。

Kubernetes 并不负责开发应用或构建容器镜像，而是负责决定已经构建好的容器化应用如何运行、运行在哪里，以及如何维持其预期运行状态。

![Docker 镜像构建与 Kubernetes 容器编排的职责关系](assets/09-kubernetes/01-build-and-orchestration.svg)

*图 1. Docker 镜像构建与 Kubernetes 容器编排的职责关系*

Kubernetes 的核心能力包括服务发现、负载均衡、自动调度、自愈、滚动更新、扩缩容、配置管理和存储编排。（[官方文档](https://kubernetes.io/docs/concepts/overview/)）

### 2.3 Docker、Docker Compose 与 Kubernetes 的区别

| 比较维度 | Docker | Docker Compose | Kubernetes |
|---|---|---|---|
| 核心职责 | 镜像构建与容器运行 | 多容器应用管理 | 容器集群编排 |
| 管理范围 | 单个 Docker 主机上的容器 | 通常为单机多服务 | 单节点或多节点集群 |
| 配置方式 | Dockerfile、命令 | Compose YAML | Kubernetes 资源 YAML |
| 服务发现 | 容器网络支持 | 服务名称访问 | Service 与集群 DNS |
| 自动调度 | 不提供集群调度 | 不提供集群调度 | 支持 |
| 自动扩缩容 | 不提供 | 不提供内置自动扩缩容 | 支持 |
| 故障恢复 | 容器重启策略 | 容器重启策略 | 容器重启、Pod 重建与重新调度 |
| 滚动更新 | 需要额外实现 | 能力有限 | 原生支持 |
| 学习与运维成本 | 较低 | 较低 | 较高 |

三者并非完全互相替代的技术。

在实际工程中，开发者仍然可以使用 Docker 构建镜像，使用 Docker Compose 搭建本地开发环境，再使用 Kubernetes 管理正式部署环境。

镜像与容器的基本原理参见 EN-05 [Docker 与 Docker Compose](05-docker-and-compose.md)。

## 3. Kubernetes 的体系结构

### 3.1 集群与节点

Kubernetes 集群（Cluster）由控制平面（Control Plane）和工作节点（Worker Node）组成。

控制平面负责整个集群的管理与决策，工作节点负责实际运行容器化应用。

![Kubernetes 集群核心架构（简化）](assets/09-kubernetes/02-cluster-architecture.svg)

*图 2. Kubernetes 集群核心架构（简化）*

### 3.2 核心组件

| 组件 | 所属位置 | 主要职责 |
|---|---|---|
| API Server | 控制平面 | 提供 Kubernetes API，处理资源管理请求 |
| etcd | 控制平面 | 存储集群状态与资源对象信息 |
| Scheduler | 控制平面 | 为尚未分配节点的 Pod 选择合适的节点 |
| Controller Manager | 控制平面 | 运行控制器，使实际状态逐步接近期望状态 |
| kubelet | 工作节点 | 管理本节点上 Pod 的运行与生命周期 |
| Container Runtime | 工作节点 | 实际运行容器，例如 containerd、CRI-O |
| kube-proxy 或等效网络组件 | 工作节点 | 实现 Service 相关的网络转发能力 |

对于应用开发者，不需要掌握这些组件的源码，但需要理解它们各自的职责。（[官方文档](https://kubernetes.io/docs/concepts/architecture/)）

特别需要注意，Kubernetes 本身不是容器运行时。即使集群使用 containerd 而不是 Docker Engine，通常也可以运行通过 Docker 构建的兼容容器镜像。

### 3.3 声明式管理与状态协调

Kubernetes 最重要的设计思想之一是声明式管理（Declarative Management）。

命令式管理强调告诉系统具体执行什么操作，例如启动一个容器、停止一个容器。

声明式管理则强调描述系统最终应该达到什么状态，由控制器负责协调实际状态。

例如，开发者希望 FastAPI 后端始终保持三个运行副本：

```yaml
spec:
  replicas: 3
```

Kubernetes 的控制器会持续观察实际状态。当某个副本对应的 Pod 被删除或发生需要替换的故障时，控制器将尝试创建新的 Pod，使副本数量重新达到三个。

![Kubernetes 控制器的状态协调机制](assets/09-kubernetes/03-reconciliation.svg)

*图 3. Kubernetes 控制器的状态协调机制*

这一过程称为状态协调（Reconciliation）。它不是只执行一次，而是持续进行的控制循环。

需要注意的是，Kubernetes 会尝试达到期望状态，但如果资源不足、镜像无法拉取或应用配置错误，期望状态不一定能够成功实现。

## 4. Kubernetes 核心资源对象

Kubernetes 将应用、网络、配置和存储等内容抽象为资源对象（Resource Object）。开发者主要通过创建和修改这些对象来管理应用。

### 4.1 Pod

Pod 是 Kubernetes 中最小的可部署与调度单元。

一个 Pod 可以包含一个或多个容器。同一个 Pod 中的容器运行在同一个节点上，共享网络命名空间、IP 地址，并且可以通过挂载相同的卷共享文件。

![Pod 内部的容器与共享资源](assets/09-kubernetes/04-pod-shared-resources.svg)

*图 4. Pod 内部的容器与共享资源*

在大多数应用场景中，一个 Pod 只包含一个主要业务容器。多容器 Pod 通常用于需要紧密协作的场景，例如业务容器与日志采集、代理等辅助容器（Sidecar）。

Pod 具有以下特点：

- 一个 Pod 不会跨多个节点运行。
- Pod 内的容器可以通过 `localhost` 相互通信。
- Pod 通常具有独立的 IP 地址。
- Pod 是可替换的，重新创建后 IP 地址和本地临时数据可能发生变化。

因此，不应将 FastAPI、PostgreSQL、Redis 等具有独立生命周期的服务全部放在同一个 Pod 中。（[官方文档](https://kubernetes.io/docs/concepts/workloads/pods/)）

### 4.2 ReplicaSet

ReplicaSet 的职责是维持指定数量的 Pod 副本。

例如，期望副本数量为 3，当实际只剩下 2 个副本时，ReplicaSet 会尝试创建一个新的 Pod。

实际开发中，通常不直接管理 ReplicaSet，而是使用更高层次的 Deployment。

### 4.3 Deployment

Deployment 是用于管理无状态应用部署的核心资源对象，主要提供副本管理、滚动更新和版本回滚能力。

Deployment 管理 ReplicaSet，ReplicaSet 再管理 Pod。

![Deployment、ReplicaSet 与 Pod 的管理关系](assets/09-kubernetes/05-deployment-replicaset-pod.svg)

*图 5. Deployment、ReplicaSet 与 Pod 的管理关系*

Deployment 适合部署 React 前端、FastAPI 后端、Agent API 服务、MCP Server 和持续运行的异步任务 Worker 等应用。

当 Deployment 的 Pod 模板发生变化时，例如更新镜像版本，Deployment 可以创建新的 ReplicaSet，并逐步替换旧版本 Pod。（[官方文档](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/)）

### 4.4 其他工作负载资源

除了 Deployment，Kubernetes 还提供其他类型的工作负载资源，用于管理不同运行模式的应用。

| 资源对象 | 主要职责 | AI 应用场景 |
|---|---|---|
| Pod | 最小运行与调度单元 | 单个应用实例 |
| ReplicaSet | 维持 Pod 副本数量 | 由 Deployment 管理 |
| Deployment | 管理可替换的长期运行实例 | FastAPI、前端、Agent、Worker |
| StatefulSet | 管理具有稳定标识的有状态实例 | 数据库、有状态集群 |
| DaemonSet | 在符合条件的各节点上运行实例 | 日志采集、节点监控 |
| Job | 执行直至完成的一次性任务 | 批量向量化、离线数据处理 |
| CronJob | 按计划创建 Job | 定期知识库更新、周期性数据同步 |

StatefulSet 提供稳定的实例标识，并可以配合持久化存储使用，但它本身并不负责数据库复制、数据备份或主从故障切换。（[官方文档](https://kubernetes.io/docs/concepts/workloads/controllers/statefulset/)）

对于 AI 全栈开发岗位，重点理解 Pod 和 Deployment，同时了解 StatefulSet、Job 和 CronJob 的适用场景即可。

### 4.5 Namespace、Label 与 Selector

这三个概念用于组织和关联 Kubernetes 资源。

| 概念 | 含义 | 示例 |
|---|---|---|
| Namespace | 命名空间，用于逻辑划分集群资源 | `development`、`production` |
| Label | 附加在资源上的键值对标签 | `app: ai-backend` |
| Selector | 根据标签筛选资源的规则 | 选择具有 `app: ai-backend` 标签的 Pod |

例如，Deployment 创建的 Pod 可以带有以下标签：

```yaml
labels:
  app: ai-backend
  component: api
```

Service 则可以通过选择器找到这些 Pod：

```yaml
selector:
  app: ai-backend
```

标签机制将服务发现与具体 Pod 名称、IP 地址解耦，是 Kubernetes 资源之间建立关联的重要方式。

Namespace 可以用于区分开发、测试与生产环境，但 Namespace 本身并不自动提供完整的网络隔离或安全隔离，还需要配合权限和网络策略。

## 5. Service 与 Kubernetes 网络

### 5.1 为什么需要 Service

Deployment 可以维持多个 FastAPI Pod，但 Pod 并不是永久存在的。

当 Pod 发生故障、重新调度或版本更新时，新 Pod 的 IP 地址可能与原来的不同。如果其他服务直接记录 Pod 的 IP 地址，就需要不断更新访问地址。

Service 用于为一组后端 Pod 提供稳定的网络访问入口，并在可用的后端实例之间分配流量。

![Service 为多个 Pod 提供统一访问入口](assets/09-kubernetes/06-service-routing.svg)

*图 6. Service 为多个 Pod 提供统一访问入口*

对于普通的 ClusterIP Service，即使后端 Pod 被替换，只要 Service 对象仍然存在，调用方就可以继续使用原来的 Service 名称进行访问。（[官方文档](https://kubernetes.io/docs/concepts/services-networking/service/)）

### 5.2 Service 的常见类型

| 类型 | 主要作用 | 典型用途 |
|---|---|---|
| ClusterIP | 提供集群内部访问入口，默认类型 | 后端 API、Redis、模型服务 |
| NodePort | 通过节点上的指定端口提供访问 | 测试或特定外部访问场景 |
| LoadBalancer | 借助支持的基础设施提供负载均衡入口 | 对外提供服务 |
| ExternalName | 将 Service 名称映射到外部 DNS 名称 | 引用外部服务 |

对于 AI 应用内部的数据库、向量检索服务、模型推理服务，通常优先使用内部网络访问，而不是直接暴露到公网。

### 5.3 服务发现与集群 DNS

Kubernetes 通常通过集群 DNS（例如 CoreDNS）为 Service 提供名称解析。

假设 FastAPI 后端的 Service 名称为 `ai-backend`，端口为 `80`，那么同一 Namespace 中的其他服务可以使用：

```text
http://ai-backend:80
```

跨 Namespace 访问时，可以使用更完整的 DNS 名称：

```text
http://ai-backend.production.svc.cluster.local
```

其中 `cluster.local` 是常见的默认集群域名，可以根据集群配置改变。

开发者因此不需要在应用配置中硬编码 Pod IP 地址。（[官方文档](https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/)）

### 5.4 Ingress 与 Gateway API

Service 主要解决服务访问和后端实例发现问题。当多个 Web 服务需要通过统一域名对外访问时，还需要 HTTP 路由入口。

Ingress 可以声明基于域名和路径的 HTTP/HTTPS 路由规则，例如：

| 外部访问路径 | 目标 Service |
|---|---|
| `https://ai.example.com/` | frontend |
| `https://ai.example.com/api/` | ai-backend |
| `https://admin.example.com/` | admin |

Ingress 资源本身只是路由配置，需要相应的 Ingress Controller（Ingress 控制器）才能实际处理请求。

Gateway API 是较新的 Kubernetes 网络入口 API，提供更丰富的路由能力及更清晰的基础设施与应用职责划分，同样需要相应的实现组件。

**版本与选型说明：** Kubernetes 官方已经冻结 Ingress API 的功能扩展，推荐新场景考虑 Gateway API，但 Ingress API 仍然受到稳定性保障，官方没有移除计划。已有系统中仍然可能广泛使用 Ingress。（[官方文档](https://kubernetes.io/docs/concepts/services-networking/ingress/)）

反向代理、HTTPS、负载均衡及流式响应的代理配置参见 EN-06 [云服务与反向代理](06-cloud-and-reverse-proxy.md)。

## 6. 配置管理与持久化存储

### 6.1 ConfigMap 与 Secret

Kubernetes 提供 ConfigMap 和 Secret 来管理应用运行时配置，使容器镜像与环境配置分离。

| 资源对象 | 适用内容 | 示例 |
|---|---|---|
| ConfigMap | 非敏感配置 | 模型名称、日志级别、服务地址 |
| Secret | 敏感配置 | LLM API Key、数据库密码、访问令牌 |

例如，一个 AI 后端的 ConfigMap 可以定义如下内容：

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: ai-config
data:
  APP_ENV: "production"
  MODEL_NAME: "my-model"
  LOG_LEVEL: "INFO"
```

容器可以通过 `envFrom` 将 ConfigMap 和 Secret 中的键值加载为环境变量：

```yaml
envFrom:
  - configMapRef:
      name: ai-config
  - secretRef:
      name: ai-secrets
```

ConfigMap 和 Secret 也可以通过文件挂载的方式供应用读取。

需要注意以下问题：

- 通过环境变量注入的配置不会随着 ConfigMap 或 Secret 的修改自动更新到现有容器中，通常需要重新创建 Pod。
- Secret 中的 Base64 编码并不是加密。
- Kubernetes 默认不会对 etcd 中的 Secret 数据进行静态加密，需要额外配置加密、最小权限或外部密钥管理服务。
- 不应将真实 API Key 或密码直接提交到 Git 仓库。

（[ConfigMap 官方文档](https://kubernetes.io/docs/concepts/configuration/configmap/)、[Secret 官方文档](https://kubernetes.io/docs/concepts/configuration/secret/)）

### 6.2 Volume、PV 与 PVC

由于 Pod 可以被替换，其容器文件系统不能作为重要业务数据的可靠存储位置。

Kubernetes 提供以下存储抽象：

| 概念 | 英文全称 | 主要作用 |
|---|---|---|
| Volume | Volume | 向 Pod 中的容器提供文件系统存储 |
| PV | PersistentVolume | 表示集群中的持久化存储资源 |
| PVC | PersistentVolumeClaim | 表示应用对持久化存储的申请 |
| StorageClass | StorageClass | 定义存储类别及动态创建方式 |

![Kubernetes 持久化存储的逻辑关系](assets/09-kubernetes/07-persistent-storage.svg)

*图 7. Kubernetes 持久化存储的逻辑关系*

PVC 将应用的存储需求与底层存储实现解耦。Pod 被重新创建后，可以在存储系统支持的条件下重新挂载对应的持久化存储。

需要注意，普通 Volume 不一定具有持久化能力。例如 `emptyDir` 可以在同一个 Pod 的容器之间共享临时文件，但 Pod 被删除后，相应数据也会丢失。

PV 和 PVC 的生命周期、访问模式及回收策略，则决定了持久化数据如何使用和保留。（[官方文档](https://kubernetes.io/docs/concepts/storage/persistent-volumes/)）

### 6.3 AI 应用的数据存储选择

| 数据类型 | 推荐存储方式 |
|---|---|
| PostgreSQL 业务数据与 pgvector 向量数据 | 托管数据库或持久化卷 |
| RAG 原始文档 | 对象存储 |
| Agent 会话与检查点 | PostgreSQL、Redis 等外部存储 |
| 模型权重 | 持久化卷或外部模型存储 |
| 临时文档解析文件 | 临时 Volume |
| 应用日志 | 标准输出与集中日志系统 |

AI 后端应尽可能采用无状态设计，将需要跨请求、跨实例保留的状态存储在外部系统中。

这里的无状态并不是指应用没有任何状态，而是指业务实例被替换后，不依赖原实例本地保存的关键状态即可继续提供服务。

## 7. 容器调度与资源管理

### 7.1 Pod 的调度过程

调度（Scheduling）是 Kubernetes 为新建 Pod 选择合适运行节点的过程。

Scheduler 会综合考虑节点资源、Pod 的资源需求、节点约束及其他调度条件，并从符合要求的节点中选择合适的节点。

Pod 的基本运行过程如下：

![Kubernetes 应用部署与调度流程](assets/09-kubernetes/08-scheduling-flow.svg)

*图 8. Kubernetes 应用部署与调度流程*

如果没有任何节点能够满足 Pod 的调度要求，该 Pod 可能持续处于 Pending 状态，直到资源或调度条件发生变化。（[官方文档](https://kubernetes.io/docs/concepts/scheduling-eviction/kube-scheduler/)）

### 7.2 Requests 与 Limits

Kubernetes 通过资源请求（Requests）和资源限制（Limits）管理容器的计算资源。

| 配置 | 含义 |
|---|---|
| Requests | 调度时计算的资源需求 |
| Limits | 容器允许使用的资源上限 |

例如：

```yaml
resources:
  requests:
    cpu: "250m"
    memory: "256Mi"
  limits:
    cpu: "1000m"
    memory: "512Mi"
```

其中，`1000m` 表示一个 CPU 单位，`250m` 表示 0.25 个 CPU 单位；`Mi` 和 `Gi` 是基于二进制的内存容量单位。

上述容器以 0.25 个 CPU 单位和 256 MiB 内存作为调度资源请求，运行时 CPU 上限为一个 CPU 单位，内存上限为 512 MiB。

CPU 与内存超过限制时的行为不同：

- CPU 超过限制时，通常会受到 CPU 节流（Throttling），导致执行速度下降。
- 内存超过限制时，可能触发 OOM（Out of Memory），导致容器进程被终止。

Requests 不是实际使用量，Limits 也不是预先独占的资源。Requests 设置过高可能造成资源浪费或调度困难，设置过低则可能造成资源竞争。（[官方文档](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/)）

### 7.3 GPU 资源调度

对于 vLLM、Embedding 模型、工业视觉模型等需要 GPU 的服务，Kubernetes 可以通过相应的设备插件等机制，将 GPU 暴露为可调度资源。

以 NVIDIA GPU 的常见设备插件配置为例：

```yaml
resources:
  limits:
    nvidia.com/gpu: 1
```

该配置表示容器需要一个由相应插件暴露的 GPU 资源单位。

Kubernetes 可以将 Pod 调度到满足 GPU 资源需求的节点，但不会因此自动实现模型推理加速、显存优化、模型并行或连续批处理。（[官方文档](https://kubernetes.io/docs/tasks/manage-gpus/scheduling-gpus/)）

模型推理机制参见 EN-08 [开源模型推理与服务化](08-model-serving.md)。

对于主要使用第三方 LLM API 的 AI 全栈应用，后端通常不需要配置 GPU。

## 8. 健康探针、故障恢复与扩缩容

### 8.1 健康探针

容器已经启动，不代表应用已经能够正常处理请求。例如，大模型推理服务可能需要加载模型权重并初始化运行环境。

Kubernetes 提供三种健康探针（Probe）。

| 探针 | 检查目标 | 持续失败后的行为 |
|---|---|---|
| Startup Probe | 应用是否完成启动 | 终止容器，由重启策略决定后续行为 |
| Liveness Probe | 应用是否仍然正常存活 | 终止容器，由重启策略决定后续行为 |
| Readiness Probe | 应用是否能够接收请求 | 标记为未就绪，通常停止向其分配新的 Service 流量 |

![三种健康探针的职责关系](assets/09-kubernetes/09-health-probes.svg)

*图 9. 三种健康探针的职责关系*

FastAPI 服务可以设计以下健康检查接口：

| 接口 | 检查内容 |
|---|---|
| `/health/startup` | 应用必要的初始化工作是否完成 |
| `/health/live` | 应用进程是否能够正常响应 |
| `/health/ready` | 应用是否具备处理业务请求的必要条件 |

对于启动时间较长的模型推理服务，应合理设置 Startup Probe，避免模型尚未加载完成就被错误重启。

同时，不建议让 Liveness Probe 直接依赖第三方 LLM API 或所有外部服务的可用性，否则外部服务短暂故障可能导致大量正常的后端容器被反复重启。

Readiness Probe 检查失败不会直接导致容器重启。（[官方文档](https://kubernetes.io/docs/concepts/workloads/pods/probes/)）

### 8.2 自愈机制

Kubernetes 的自愈（Self-healing）主要体现在以下方面：

| 故障场景 | 可能采取的处理方式 |
|---|---|
| 容器进程异常退出 | 根据重启策略重新启动容器 |
| Liveness Probe 持续失败 | 终止并按策略重启容器 |
| Deployment 管理的 Pod 被删除 | 创建替代 Pod |
| 节点发生故障 | 在满足相关条件后，将替代 Pod 调度至其他节点 |
| Pod 未通过就绪检查 | 从正常服务流量的后端集合中排除 |

Kubernetes 自愈主要解决应用运行实例层面的故障，不会自动解决业务逻辑错误、数据库损坏、第三方 API 故障或 Agent 任务执行失败。

例如，一个 Agent 正在执行耗时较长的任务时，所在 Pod 突然退出。Kubernetes 可以创建新的 Pod，但新 Pod 不会自动知道之前的 Agent 已经执行到了哪一步。

因此，应用仍然需要检查点、任务持久化、幂等控制和业务级恢复机制。通用可靠性知识参见 SYS-02 [系统可靠性与性能设计](../09-system-design/02-reliability-and-performance.md)。

### 8.3 滚动更新与回滚

Deployment 默认支持滚动更新（Rolling Update），通过逐步增加新版本 Pod、减少旧版本 Pod 的方式完成应用升级。

![滚动更新过程示意（省略临时增加副本的中间状态）](assets/09-kubernetes/10-rolling-update.svg)

*图 10. 滚动更新过程示意（省略临时增加副本的中间状态）*

滚动更新中常见的两个参数为：

| 参数 | 含义 |
|---|---|
| `maxSurge` | 更新期间允许额外增加的 Pod 数量或比例 |
| `maxUnavailable` | 更新期间允许不可用的 Pod 数量或比例 |

如果新版本无法正常运行，可以通过 Deployment 的历史修订进行回滚。（[官方文档](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/)）

需要注意，回滚 Deployment 不会自动回滚数据库迁移、外部配置、知识库索引或 Agent 状态结构。滚动更新也不等于绝对零停机，仍然需要合理的探针、优雅退出和版本兼容设计。

### 8.4 自动扩缩容

Kubernetes 生态中常见的扩缩容方式包括：

| 方式 | 全称 | 扩缩容对象 |
|---|---|---|
| HPA | Horizontal Pod Autoscaler | Pod 副本数量 |
| VPA | Vertical Pod Autoscaler | Pod 的资源配置 |
| Node Autoscaling | 节点自动扩缩容 | 集群节点数量 |

HPA（水平 Pod 自动扩缩容）是应用开发者最需要了解的机制。

![HPA 水平扩容示意](assets/09-kubernetes/11-horizontal-autoscaling.svg)

*图 11. HPA 水平扩容示意*

HPA 可以根据 CPU、内存或自定义指标调整 Deployment 等工作负载的副本数量。使用 CPU 资源利用率作为指标时，通常需要设置相应的 CPU Requests，并配置 Metrics Server 等指标来源。（[官方文档](https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/)）

对于 AI 应用，CPU 利用率并不总是最合适的扩容依据。

| AI 服务 | 可以考虑的扩容指标 |
|---|---|
| FastAPI 后端 | CPU 利用率、并发请求数 |
| RAG 文档处理 Worker | 队列积压数量、任务等待时间 |
| Agent Worker | 待处理任务数、活动任务数 |
| 模型推理服务 | GPU 利用率、推理队列长度、请求延迟 |

自定义指标需要相应的指标采集与适配组件。

如果实际瓶颈是第三方模型 API 的限流、数据库连接数或者 GPU 资源不足，仅增加后端 Pod 数量并不能解决问题，甚至可能进一步加剧资源竞争。

## 9. Kubernetes YAML 与常用命令

### 9.1 YAML 资源配置的基本结构

Kubernetes 资源通常使用 YAML 描述。常见的顶层字段包括：

| 字段 | 含义 |
|---|---|
| `apiVersion` | 资源所使用的 Kubernetes API 版本 |
| `kind` | 资源类型 |
| `metadata` | 资源名称、命名空间、标签等元数据 |
| `spec` | 资源的期望配置 |
| `status` | 通常由系统维护的实际运行状态 |

不同资源对象的配置结构并不完全相同，例如 ConfigMap 主要使用 `data` 字段保存配置。

### 9.2 FastAPI 部署配置示例

下面通过一个最小的 Deployment 和 Service 示例，理解 Kubernetes 应用配置之间的关系。

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: ai-backend
spec:
  replicas: 3
  selector:
    matchLabels:
      app: ai-backend
  template:
    metadata:
      labels:
        app: ai-backend
    spec:
      containers:
        - name: api
          image: example/ai-backend:v1
          ports:
            - containerPort: 8000
          resources:
            requests:
              cpu: "250m"
              memory: "256Mi"
            limits:
              cpu: "1000m"
              memory: "512Mi"
          readinessProbe:
            httpGet:
              path: /health/ready
              port: 8000
          livenessProbe:
            httpGet:
              path: /health/live
              port: 8000
---
apiVersion: v1
kind: Service
metadata:
  name: ai-backend
spec:
  type: ClusterIP
  selector:
    app: ai-backend
  ports:
    - port: 80
      targetPort: 8000
```

该配置描述了以下关系：

| 配置项 | 实际作用 |
|---|---|
| `replicas: 3` | 期望运行三个 FastAPI Pod |
| `image` | 指定容器镜像及版本 |
| `template` | 定义 Deployment 创建的 Pod 模板 |
| `matchLabels` | 定义 Deployment 管理的 Pod 标签 |
| `selector` | Service 通过标签找到目标 Pod |
| `port: 80` | Service 提供的访问端口 |
| `targetPort: 8000` | 流量转发到后端 Pod 的目标端口 |
| `resources` | 定义计算资源请求和限制 |
| `readinessProbe` | 检查应用是否能够处理请求 |
| `livenessProbe` | 检查应用是否正常存活 |

完成部署后，同一 Namespace 中的其他服务可以通过 `http://ai-backend:80` 访问后端。

这里的 `containerPort` 主要用于声明容器端口信息，并不会自动启动应用监听，也不会自动将应用暴露到公网。

该示例用于解释配置结构，其中镜像地址为占位示例，资源数值为教学示意，实际使用时需要可访问的镜像、监听相应端口的 FastAPI 服务和对应的健康检查接口。示例未在真实集群中运行验证。

### 9.3 kubectl 常用命令

kubectl 是 Kubernetes 的命令行客户端，用于向集群 API Server 发送请求。

| 命令 | 作用 |
|---|---|
| `kubectl get nodes` | 查看节点 |
| `kubectl get pods -A` | 查看所有 Namespace 的 Pod |
| `kubectl get deployments` | 查看 Deployment |
| `kubectl get services` | 查看 Service |
| `kubectl apply -f app.yaml` | 根据 YAML 创建或更新资源 |
| `kubectl describe pod <pod-name>` | 查看 Pod 详细信息与事件 |
| `kubectl logs <pod-name>` | 查看容器日志 |
| `kubectl logs <pod-name> --previous` | 查看上一个已终止容器实例的日志 |
| `kubectl exec -it <pod-name> -- sh` | 在具有 Shell 的容器内执行命令 |
| `kubectl scale deployment ai-backend --replicas=5` | 手动修改副本数量 |
| `kubectl rollout status deployment/ai-backend` | 查看发布进度 |
| `kubectl rollout undo deployment/ai-backend` | 回滚 Deployment 修订 |
| `kubectl port-forward svc/ai-backend 8080:80` | 将 Service 临时转发到本地端口 |

操作前应确认当前集群与 Namespace，避免误操作生产环境：

```bash
kubectl config current-context
kubectl get namespaces
```

对于普通应用开发者，能够查看资源、检查日志、分析部署异常和理解发布状态，通常比记忆大量管理命令更加重要。

## 10. Kubernetes 在 AI 全栈开发中的应用

### 10.1 典型 AI 应用部署架构

下面以具有 RAG、Agent 和异步任务处理能力的 AI 应用为例，展示 Kubernetes 在完整系统中的作用。

![AI 全栈应用的 Kubernetes 部署架构示意，省略部分内部通信路径](assets/09-kubernetes/12-ai-application-architecture.svg)

*图 12. AI 全栈应用的 Kubernetes 部署架构示意，省略部分内部通信路径*

在这种架构中，不同组件可以根据各自的业务需求独立部署和扩缩容。

例如，文档上传数量增加时，可以增加文档处理 Worker 的数量；在线问答请求增加时，可以增加 FastAPI 实例；如果采用自托管模型，则可以进一步调整模型服务的计算资源。

数据库和对象存储不一定需要部署在 Kubernetes 集群中。对于资源有限的开发团队，采用托管数据库和对象存储通常能够降低运维复杂度。

### 10.2 AI 应用部署的特殊问题

| 问题 | 工程处理思路 |
|---|---|
| LLM 推理服务启动较慢 | 设置合理的 Startup Probe 和 Readiness Probe |
| SSE 流式响应中断 | 配置入口超时、缓冲策略及应用层断连处理 |
| Agent 状态保存在进程内 | 使用外部状态存储与检查点 |
| Pod 重启导致后台任务中断 | 使用持久化任务队列、任务确认与幂等机制 |
| 多个副本同时更新知识库 | 控制任务并发，避免重复处理 |
| 多个后端副本共享 LLM API 配额 | 实施全局限流和并发控制 |
| 模型权重重复下载 | 合理使用模型缓存与持久化存储 |
| API Key 泄露 | 使用 Secret、最小权限和外部密钥管理 |

Kubernetes 解决的是应用运行基础设施层面的问题。AI 系统的质量、任务恢复、数据一致性与安全性仍然需要应用自身实现。

### 10.3 Kubernetes 与 CI/CD 的关系

在采用 Kubernetes 的工程环境中，CI/CD 流水线通常负责测试、构建与发布镜像，Kubernetes 负责运行和管理发布后的应用。

![CI/CD 与 Kubernetes 的工程交付流程](assets/09-kubernetes/13-ci-cd-delivery.svg)

*图 13. CI/CD 与 Kubernetes 的工程交付流程*

相关生态工具包括：

| 工具 | 主要作用 |
|---|---|
| Helm | Kubernetes 应用配置的模板化与软件包管理 |
| Kustomize | 基于基础配置和环境差异生成资源配置 |
| Argo CD | 根据 Git 中声明的目标状态同步集群应用，即 GitOps 持续交付 |

现阶段只需要了解这些工具的职责，不必系统学习其全部配置语法。

CI/CD 的通用机制参见 EN-07 [CI/CD 与 GitHub Actions](07-ci-cd.md)。

### 10.4 Kubernetes 的适用边界

并不是所有 AI 应用都需要 Kubernetes。

| 应用场景 | 推荐部署方式 |
|---|---|
| 本地开发与学习 | Docker Compose |
| 个人 AI 项目或求职作品 | Docker Compose |
| 小型企业内部 AI 应用 | 单机容器部署或托管容器平台 |
| 具有较多独立服务的企业 AI 平台 | 考虑 Kubernetes |
| 需要跨节点运行和独立弹性扩容的系统 | 考虑 Kubernetes |
| 多团队共享的大规模模型服务平台 | Kubernetes 及相应基础设施 |

Kubernetes 的主要代价是增加系统复杂度，包括集群维护、资源配置、权限管理、网络管理、存储管理和故障排查成本。

对于 AI 全栈开发岗位，能够判断什么时候需要 Kubernetes、什么时候 Docker Compose 已经足够，是重要的工程选型能力。

## 11. 常见问题与故障排查

### 11.1 常见运行异常

| 状态或现象 | 常见原因 | 排查方向 |
|---|---|---|
| Pending | 资源不足、存储未绑定、调度约束不满足 | Pod Events、节点资源、PVC |
| ImagePullBackOff | 镜像不存在、仓库认证失败或网络异常 | 镜像地址、Tag、拉取凭证 |
| CrashLoopBackOff | 应用反复退出或被探针重启 | 容器日志、启动命令、探针配置 |
| OOMKilled | 内存不足或超过内存限制 | 内存使用量、Limits |
| Running 但未 Ready | 应用尚未就绪或探针配置错误 | Readiness Probe、业务依赖 |
| Service 无法访问 | 标签不匹配、端口错误或没有可用后端 | Selector、EndpointSlice、端口 |
| 外部访问返回 502/503 | 入口代理无法正常访问上游服务 | Ingress/Gateway、Service、Pod |
| 扩容后性能没有提升 | 瓶颈位于数据库、模型 API 或共享资源 | 调用链与性能指标 |

其中，`CrashLoopBackOff` 和 `ImagePullBackOff` 是常见的容器等待或退避原因，并不是 Kubernetes 定义的独立 Pod 生命周期阶段。

### 11.2 推荐故障排查顺序

应用无法访问时，可以沿着流量路径从外到内检查，同时查看 Pod 的实际运行状态。

![Kubernetes 应用分层故障排查思路](assets/09-kubernetes/14-troubleshooting-flow.svg)

*图 14. Kubernetes 应用分层故障排查思路*

常用的基础检查命令如下：

```bash
kubectl get pods
kubectl get deployments
kubectl get services
kubectl get endpointslices
kubectl get events
kubectl describe pod <pod-name>
kubectl logs <pod-name>
kubectl logs <pod-name> --previous
```

对于 AI 应用，还应结合模型调用日志、请求延迟、任务队列积压和 Agent 执行轨迹进行分析，而不能只关注容器是否正常运行。

日志、指标和调用链追踪参见 EN-02 [日志、监控与可观测性](02-observability.md)。

## 12. 知识自检

学习本篇教程后，应能够独立解释以下问题。

1. Docker、Docker Compose 与 Kubernetes 分别解决什么问题？
2. 为什么 Pod 而不是 Container 是 Kubernetes 的最小调度单元？
3. Deployment、ReplicaSet 与 Pod 之间是什么关系？
4. Kubernetes 如何通过声明式管理实现自动故障恢复？
5. 为什么不应该直接通过 Pod IP 地址访问业务服务？
6. Service、Ingress 与 Gateway API 的职责有什么区别？
7. ConfigMap 和 Secret 有什么区别？Secret 是否默认加密？
8. Volume、PV、PVC 和 StorageClass 分别解决什么问题？
9. Requests 与 Limits 有什么区别？CPU 和内存超限后的行为有何不同？
10. Startup、Liveness 和 Readiness 三种探针有什么区别？
11. Kubernetes 滚动更新是否一定能够保证业务零停机？
12. HPA 如何实现自动扩缩容？为什么 CPU 利用率不一定适合 AI 服务？
13. Kubernetes 能否自动恢复被中断的 Agent 任务？
14. 当 Pod 出现 CrashLoopBackOff 或 OOMKilled 时，应该如何排查？
15. 什么情况下应使用 Kubernetes，什么情况下 Docker Compose 已经足够？

## 13. 本篇教程的学习重点

Kubernetes 属于 AI 全栈开发知识体系中的拓展知识。其学习深度应与实际岗位需求相匹配。

| 掌握程度 | 知识内容 |
|---|---|
| 重点掌握 | 容器编排、Pod、Deployment、Service、声明式管理 |
| 重点掌握 | ConfigMap、Secret、健康探针、Requests 与 Limits |
| 理解原理 | 集群架构、Pod 调度、滚动更新、自动扩缩容 |
| 能够阅读 | Kubernetes YAML、基本 Deployment 与 Service 配置 |
| 基础了解 | PV、PVC、StatefulSet、Job、CronJob、Ingress、Gateway API |
| 基础了解 | kubectl、Helm、Kustomize、Argo CD、GPU 调度 |
| 暂不深入 | 集群安装、etcd 运维、CNI 与 CSI 底层实现 |
| 暂不深入 | Operator 开发、复杂调度策略、大规模 GPU 集群建设 |

**对于 AI 全栈开发工程师，Kubernetes 的核心学习目标不是建设集群，而是理解如何在集群中部署、管理、扩展和排查 AI 应用。**

应当优先保证 Docker、Docker Compose、后端开发、LLM 应用、RAG 与 Agent 等核心知识的掌握，再根据目标企业的技术栈进一步深入 Kubernetes。

## 参考资料

以下均为 Kubernetes 官方文档或官方项目资料。

| 参考资料 | 主要内容 |
|---|---|
| [Kubernetes Overview](https://kubernetes.io/docs/concepts/overview/) | Kubernetes 基本概念 |
| [Cluster Architecture](https://kubernetes.io/docs/concepts/architecture/) | 集群架构与组件 |
| [Pods](https://kubernetes.io/docs/concepts/workloads/pods/) | Pod 基本机制 |
| [Deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/) | 副本管理与滚动更新 |
| [Workload Management](https://kubernetes.io/docs/concepts/workloads/controllers/) | 工作负载类型 |
| [Service](https://kubernetes.io/docs/concepts/services-networking/service/) | 服务发现与网络访问 |
| [DNS for Services and Pods](https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/) | 集群 DNS |
| [Ingress](https://kubernetes.io/docs/concepts/services-networking/ingress/) | HTTP 路由入口 |
| [Gateway API](https://gateway-api.sigs.k8s.io/) | 新一代网络入口 API |
| [ConfigMaps](https://kubernetes.io/docs/concepts/configuration/configmap/) | 应用配置管理 |
| [Secrets](https://kubernetes.io/docs/concepts/configuration/secret/) | 敏感配置管理 |
| [Persistent Volumes](https://kubernetes.io/docs/concepts/storage/persistent-volumes/) | 持久化存储 |
| [Kubernetes Scheduler](https://kubernetes.io/docs/concepts/scheduling-eviction/kube-scheduler/) | 调度机制 |
| [Resource Management](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/) | 计算资源管理 |
| [Schedule GPUs](https://kubernetes.io/docs/tasks/manage-gpus/scheduling-gpus/) | GPU 资源调度 |
| [Health Probes](https://kubernetes.io/docs/concepts/workloads/pods/probes/) | 健康探针 |
| [Horizontal Pod Autoscaling](https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/) | 水平自动扩缩容 |
| [kubectl Reference](https://kubernetes.io/docs/reference/kubectl/) | 命令行客户端 |
