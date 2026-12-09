---
read_date: null
is_read: false
mastery: null
---

# Agent Infra 与智能体运行平台

- **教程 ID：** AG-12
- **所属模块：** AI Agent、MCP 与智能体工程
- **学习优先级：** P1（重要）
- **前置知识：** [AG-04《状态、检查点与记忆》](04-state-and-memory.md)、[AG-07《Agent Harness 与人机协同》](07-agent-harness.md)、[BE-10《异步任务与消息队列》](../03-backend/10-background-jobs.md)
- **官方资料查阅日期：** 2026-12-07
- **最后更新日期：** 2026-12-07

## 1. Agent Infra 的基本概念

### 1.1 什么是 Agent Infra

智能体基础设施（Agent Infrastructure，Agent Infra）是指支撑智能体安全、可靠、持续运行的通用软件、计算环境与基础服务。

一个 Agent 能够调用大模型、使用工具并完成简单任务，并不意味着它能够稳定地运行于生产环境。例如，当用户将一项耗时半小时的任务交给 Agent 时，系统还需要解决执行环境隔离、进度保存、中断恢复、并发调度、成本控制以及成果交付等问题。

这些问题正是 Agent Infra 的主要职责。

| 核心能力 | 主要职责 |
| --- | --- |
| 模型与工具接入 | 模型网关、工具注册、MCP 服务接入 |
| 执行环境 | 沙箱、工作区、代码执行、浏览器环境 |
| 持久化执行 | 状态保存、检查点、事件重放与故障恢复 |
| 任务调度 | 任务队列、并发控制、优先级与资源分配 |
| 数据存储 | 运行状态、长期记忆、工作文件与交付产物 |
| 安全治理 | 身份认证、权限控制、租户隔离与审计 |
| 可观测性 | 日志、指标、执行轨迹与故障定位 |
| 预算与交付 | 成本限制、任务终止、结果验收与成果交付 |

本教程重点介绍**任务运行基础设施与智能体运行平台**，不深入 GPU 集群、分布式模型训练及推理引擎的底层实现。

### 1.2 Agent、Harness、Runtime、Infra 与 Platform 的区别

| 概念 | 核心职责 | 主要解决的问题 |
| --- | --- | --- |
| Agent | 任务理解、规划与决策 | 下一步应该做什么？ |
| Agent Framework | 提供开发智能体的编程抽象 | 如何组织智能体程序？ |
| Agent Harness | 组织和约束模型、工具、上下文及执行循环 | 如何正确、可靠地执行任务？ |
| Agent Runtime | 实际运行智能体程序并管理执行生命周期 | 智能体如何运行？ |
| Agent Infra | 提供执行环境、存储、调度等基础服务 | 智能体依靠什么持续运行？ |
| Agent Platform | 将开发、部署、运行和治理能力整合为统一平台 | 如何规模化管理智能体？ |

这些概念在不同框架和商业平台中存在一定的职责重叠，并没有完全统一的行业划分。例如，部分 Harness 已经内置持久化执行和沙箱管理能力。

### 1.3 智能体运行平台的总体架构

![图 1　智能体运行平台的逻辑架构](assets/12-agent-infrastructure/01-platform-architecture.svg)

*图 1　智能体运行平台的逻辑架构*

**控制平面（Control Plane）**负责管理、调度与治理；**执行平面（Execution Plane）**负责实际运行智能体并执行工具。二者通过接口协作，运行状态和文件产物保存在独立的持久化存储中。

这种架构划分并不意味着必须采用微服务。小型系统完全可以在一个后端应用中实现这些逻辑模块，随着任务规模增长再逐步拆分。

[Amazon Bedrock AgentCore](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/what-is-bedrock-agentcore.html) 等平台已经将 Runtime、Memory、Gateway、Identity、Browser、Code Interpreter、Observability 等能力组织为可组合的基础服务。

## 2. 执行环境与任务隔离

Agent 在执行代码、操作文件、使用浏览器或调用外部服务时，需要一个独立、可控的工作环境。

### 2.1 Workspace：工作区

工作区（Workspace）是智能体执行任务时使用的专属文件空间，用于存放输入材料、中间文件和最终成果。

典型的工作区结构如下：

```text
workspace/
├── input/          # 用户输入材料
├── working/        # 中间文件
├── output/         # 最终交付成果
└── metadata/       # 任务相关元数据
```

工作区具有文件组织、任务间数据隔离、成果持久化和断点恢复等作用。

需要注意，**目录隔离不等于安全隔离**。如果多个任务使用同一个高权限进程，仍可能跨目录访问其他任务的文件，因此需要进一步引入沙箱机制。

### 2.2 Sandbox：沙箱

沙箱（Sandbox）是一种受限制的执行环境，用于隔离 Agent 的操作范围及资源消耗。

| 隔离维度 | 主要内容 |
| --- | --- |
| 文件系统隔离 | 限制可读取和写入的目录 |
| 进程隔离 | 防止访问其他任务的进程 |
| 网络隔离 | 限制外部网络和内部服务访问 |
| 资源隔离 | 限制 CPU、内存、磁盘等资源 |
| 权限隔离 | 限制系统操作、工具权限与凭证访问 |

常见的沙箱技术包括：

| 技术 | 基本机制 | 特点 |
| --- | --- | --- |
| Docker | Namespace、Cgroup 等 | 轻量、启动快，共享内核 |
| gVisor | 用户空间应用内核 | 增强容器与宿主内核之间的隔离 |
| Firecracker | MicroVM（微虚拟机） | 独立内核，兼顾隔离与资源效率 |
| Virtual Machine | 完整虚拟机 | 隔离能力较强，资源开销通常较大 |

其中，Namespace 主要解决资源的可见性问题，Cgroup 主要解决资源的使用量限制问题。

沙箱应遵循最小权限原则。模型 API 密钥、宿主机敏感文件和高权限管理接口不应直接暴露给不可信的执行程序。网络访问可以通过白名单、代理网关等方式控制。

对于多人共享平台，还必须在应用层校验任务归属和访问权限。沙箱隔离无法替代用户认证与授权。

### 2.3 沙箱生命周期管理

沙箱不仅需要提供代码执行能力，还需要管理环境从创建到销毁的完整生命周期。

![图 2　沙箱生命周期](assets/12-agent-infrastructure/02-sandbox-lifecycle.svg)

*图 2　沙箱生命周期*

沙箱运行环境通常由三个部分共同决定：

| 组成 | 职责 |
| --- | --- |
| Image / Template | 操作系统、浏览器、编程语言及预安装依赖 |
| Workspace / Volume | 与具体任务关联的持久化文件空间 |
| Resource Limits | CPU、内存、运行时长及网络限制 |

上层 Harness 应通过统一的沙箱接口执行命令、读写文件、操作浏览器和管理环境，而不是直接依赖某一种容器技术。

[OpenSandbox](https://github.com/opensandbox-group/OpenSandbox) 就采用了统一的生命周期接口与执行接口，支持不同的底层运行环境。

### 2.4 环境保留与恢复策略

当 Agent 等待模型响应或人工审批时，执行环境可能处于空闲状态。此时需要在资源占用与恢复成本之间进行权衡。

| 策略 | 特点 |
| --- | --- |
| Keep Alive（环境保活） | 保留运行进程和内存状态，但持续占用资源 |
| Recreate（销毁后重建） | 释放计算资源，通过持久化文件重建环境 |
| Pause / Resume（暂停与恢复） | 保存运行现场，后续恢复执行，具体能力取决于运行时 |
| Snapshot（快照） | 保存文件系统或完整运行现场，用于环境恢复 |
| Warm Pool（预热池） | 提前准备环境，降低冷启动延迟 |

必须区分**文件持久化与运行现场持久化**。Docker 数据卷可以保留文件，但不会自动保留浏览器页面的临时状态或进程内存中的变量。

此外，沙箱的计算资源回收时间与文件产物的保留期限应分别管理。

对于需要操作完整桌面的智能体，还可以通过远程浏览器、虚拟桌面以及 noVNC 等技术向用户展示执行画面，形成类似“Agent 电脑”的运行环境。

## 3. 持久化执行与中断恢复

持久化执行（Durable Execution）是指任务能够跨越进程退出、服务重启、网络故障及人工暂停，保留必要的执行进度并继续运行。

### 3.1 异步执行与任务状态机

长时间运行的 Agent 不应依赖一次 HTTP 请求完成全部工作，而应采用异步任务模式。

![图 3　任务主流程与部分中间状态](assets/12-agent-infrastructure/03-task-state-machine.svg)

*图 3　任务主流程与部分中间状态*

任务提交后立即返回任务编号，由后台 Worker 执行。前端通过轮询、SSE 或 WebSocket 获取进度，用户关闭网页不应导致后台任务终止。

任务状态机（State Machine）需要明确排队、运行、暂停、恢复、完成、失败、取消和待核对等状态及其合法转换关系。

**收到暂停或取消请求，不代表任务已经停止。** 系统可能仍需要等待当前操作结束、保存结果并释放资源。

### 3.2 任务标识与持久化数据

一个可靠的运行平台需要区分不同层级的标识。

| 标识 | 作用 |
| --- | --- |
| Request ID / Idempotency Key | 防止同一次逻辑提交重复创建任务 |
| Task ID | 标识一项业务任务 |
| Run ID | 标识任务的一次运行实例 |
| Session / Thread ID | 标识持续交互的会话 |
| Operation ID | 标识一次具体的工具或外部业务操作 |
| Trace ID | 关联跨组件的运行追踪记录 |

同一个提交幂等键对应相同请求时，应返回已有任务；如果请求内容发生冲突，则应拒绝，而不是重复创建任务。

任务持久化的数据主要包括：

| 数据类型 | 保存内容 |
| --- | --- |
| Task Metadata | 任务要求、归属、配置、生命周期状态 |
| Checkpoint | 执行进度、上下文、下一步行动 |
| Operation Records | 工具调用参数、操作状态及返回结果 |
| Workspace | 输入文件、中间文件与最终产物 |
| Budget State | 已消耗额度、剩余预算及截止时间 |
| Memory | 跨任务复用的知识、经验及用户偏好 |

长期记忆与任务检查点属于不同类型的数据。前者服务于未来任务，后者服务于当前任务的恢复。

### 3.3 Checkpoint 与 Event Replay

持久化执行主要有两种典型机制。

| 机制 | 原理 | 代表技术 |
| --- | --- | --- |
| Checkpoint（检查点） | 在执行边界保存状态快照，恢复时读取已有状态 | LangGraph |
| Event Replay（事件重放） | 持久记录关键执行事件，根据事件历史重新构建流程状态 | Temporal |

LangGraph 通过 Checkpointer 保存线程范围内的执行状态，并通过 Store 保存跨线程的长期信息。参见 [LangGraph：Persistence](https://docs.langchain.com/oss/python/langgraph/persistence)。

Temporal 则将确定性的流程编排（Workflow）与模型调用、数据库操作等外部活动（Activity）分离。恢复时重新运行编排逻辑，并使用已记录的活动结果，而不是再次执行所有已完成的外部操作。参见 [Temporal：Event History](https://docs.temporal.io/encyclopedia/event-history)。

检查点与事件重放可以组合使用，并非互斥关系。

恢复任务时还应检查输入、运行配置和工作文件的版本。如果文件在暂停期间被修改，与旧版本关联的执行结果或验收结论可能需要重新计算。

### 3.4 未确认操作与幂等性

持久化执行最重要的难点之一，是如何处理已经发出、但尚未确认结果的外部操作。

![图 4　不同中断位置的恢复策略](assets/12-agent-infrastructure/04-operation-recovery.svg)

*图 4　不同中断位置的恢复策略*

假设 Agent 已经成功发送邮件，但在保存发送结果之前发生崩溃。恢复时如果直接重新发送，就可能产生重复邮件。

| 操作状态 | 恢复策略 |
| --- | --- |
| 尚未开始 | 正常执行 |
| 已保存结果 | 校验并复用结果 |
| 已发出但未确认 | 核对外部实际状态 |
| 支持幂等重试 | 使用同一个操作标识重新请求 |
| 无法确认且不可安全重试 | 暂停并转交人工处理 |

幂等性（Idempotency）要求同一逻辑操作重复执行不会产生额外的非预期业务效果。对于外部服务，必须由接收方实际支持相应的防重机制。

**Checkpoint 并不能自动保证外部操作恰好执行一次（Exactly-once）。** 这是设计可靠 Agent 系统时必须理解的边界。

## 4. 任务调度与资源管理

### 4.1 多层资源调度

Agent 任务通常需要多次模型调用和工具执行，因此存在不同层次的资源竞争。

| 调度层次 | 管理对象 |
| --- | --- |
| Task Scheduling | 整项业务任务的排队、启动与暂停 |
| Sandbox Scheduling | 沙箱实例、CPU、内存及工作环境 |
| Model Request Scheduling | 模型 API 并发、RPM、TPM 等配额 |
| Tool Scheduling | 浏览器、数据库、外部 API 等工具资源 |
| Inference Scheduling | GPU、Batch、KV Cache 等推理资源 |

其中，执行位置（Execution Slot）表示系统允许同时运行的任务名额，不等同于 CPU 核心数量。

![图 5　两个任务执行位置、一个模型请求名额的调度示意](assets/12-agent-infrastructure/05-task-scheduling.svg)

*图 5　两个任务执行位置、一个模型请求名额的调度示意*

图中任务 B 虽然获得了执行位置，但仍需要等待模型请求名额；任务 C 则必须等待前面的任务释放执行位置。

因此，增加 Worker 或沙箱数量不一定能够提高整体吞吐量，瓶颈可能已经转移至模型服务。

### 4.2 调度与可靠性机制

| 核心机制 | 主要作用 |
| --- | --- |
| FIFO | 按提交顺序执行任务 |
| Priority Scheduling | 根据业务优先级分配资源 |
| Fair Scheduling | 避免某个用户或长任务长期占用资源 |
| Concurrency Control | 限制同时运行的任务或请求数量 |
| Rate Limiting | 限制单位时间内的请求量 |
| Backpressure | 通过有界队列、拒绝或延迟接收防止过载 |
| Lease / Heartbeat | 管理分布式任务归属，检测失联 Worker |
| Fencing Token | 防止失效的旧执行者继续提交写入 |
| Retry & Backoff | 对可安全重试的临时故障进行有限重试 |
| Autoscaling | 根据任务积压与资源使用情况动态扩缩容 |

分布式调度尤其需要注意任务重复领取问题。租约过期后虽然可以将任务交给新 Worker，但旧 Worker 可能仍在运行，因此需要通过代次令牌等机制限制旧执行者的写入权限。

模型请求通常还受到 RPM（每分钟请求数）、TPM（每分钟 Token 数）及并发量限制。重试应采用有限次数的指数退避与随机抖动，并受到整个任务截止时间的约束。

相关通用机制参见 [SYS-02《系统可靠性与性能设计》](../09-system-design/02-reliability-and-performance.md)。

### 4.3 面向整项任务的模型服务调度

传统模型服务通常将每次模型请求视为独立请求。但 Agent 的一项任务往往包含十几次甚至更多的模型调用，这些调用之间存在依赖关系。

因此，近年来出现了面向 Agent 应用和任务整体性能的推理服务优化技术。

| 代表性工作 | 核心思想 | 所属层次 |
| --- | --- | --- |
| [Parrot](https://www.usenix.org/conference/osdi24/presentation/lin-chaofan) | 利用语义变量表达模型调用之间的依赖关系 | 应用级模型服务 |
| [Autellix](https://arxiv.org/abs/2502.13965) | 根据 Agent 程序累计执行情况优化模型请求调度 | 程序级模型服务 |
| [SGLang](https://arxiv.org/abs/2312.07104) | 利用 RadixAttention 等机制复用输入前缀的 KV Cache | 模型推理引擎 |
| [DistServe](https://arxiv.org/abs/2401.09670) | 分离 Prefill 与 Decode，减少不同计算阶段的相互干扰 | 模型推理引擎 |

Parrot 和 Autellix 的重要思想是从优化单次 LLM 请求，进一步转向优化整个智能体程序的端到端性能。参见 [Parrot 论文](https://www.usenix.org/conference/osdi24/presentation/lin-chaofan) 与 [Autellix 论文](https://arxiv.org/abs/2502.13965)。

对于 AI 应用开发工程师，重点理解这些技术的定位即可。如果使用外部模型 API，主要能够控制的是任务调度、请求并发、上下文组织、超时重试和模型路由，而非 GPU 内部的推理调度。

## 5. 运行观测与交付评价

### 5.1 Agent Observability：智能体可观测性

智能体可观测性的目标是理解任务内部发生了什么、时间消耗在哪里、为什么失败以及如何优化。

| 核心概念 | 含义 |
| --- | --- |
| Log | 具体事件、错误及运行记录 |
| Metric | 延迟、吞吐量、资源占用等量化指标 |
| Trace | 一项任务的完整调用链 |
| Span | 一次模型调用、工具执行等具体观测单元 |
| Audit Log | 权限使用、操作行为及变更记录 |

![图 6　通过阶段耗时识别运行瓶颈（示意数据）](assets/12-agent-infrastructure/06-latency-breakdown.svg)

*图 6　通过阶段耗时识别运行瓶颈（示意数据）*

通过运行追踪可以判断任务是在等待本地执行位置、等待模型配额，还是发生了工具执行故障。

对于包含并行或嵌套 Span 的任务，不能简单累加全部 Span 的耗时，应区分父子调用关系与关键路径。缺失的执行结果或耗时也应标记为未知，而非记为零。

常见技术包括 OpenTelemetry、LangSmith、Langfuse、Prometheus 和 Grafana。具体机制参见 [EN-02《日志、监控与可观测性》](../08-engineering/02-observability.md)。

### 5.2 Artifact：任务产物与交付验收

Artifact 是 Agent 在执行过程中生成的可保存、验证和交付的成果，例如代码、网页、分析报告、数据文件和三维模型。

需要区分三个不同层次：

| 层次 | 判断依据 |
| --- | --- |
| 执行成功 | 工具和任务流程是否正常运行 |
| 产物合格 | 生成结果是否满足业务要求 |
| 交付成功 | 合格产物是否被完整保存并交付给用户 |

例如，Agent 成功生成了一个网页文件，不代表网页中的报名功能符合需求。

交付验收应至少覆盖正常功能、异常输入拦截及数据一致性三个方面。验收标准应在执行前确定，自动化检查与人工评价应分别记录。

**验收结果必须与具体产物版本绑定。** 可以通过内容哈希等机制标识已检查的文件版本。如果验收通过后产物发生变化，则需要重新检查。

### 5.3 平台级评价指标

Agent 运行平台不能只关注模型回答质量，还需要综合衡量任务完成情况、执行效率和资源成本。

| 指标 | 含义 |
| --- | --- |
| Task Success Rate | 任务成功率 |
| End-to-End Latency | 从任务提交到交付的完整耗时 |
| P95 Latency | 反映长尾任务的延迟情况 |
| Recovery Success Rate | 中断恢复成功率 |
| Resource Utilization | CPU、内存等资源利用率 |
| On-time Success Rate | 按时完成且通过验收的任务比例 |
| Goodput | 单位时间内满足质量与时限要求的有效交付数量 |
| Cost per Successful Task | 每项有效交付成果承担的平均成本 |

其中，Goodput（有效吞吐量）比单纯的任务吞吐量更适合评价智能体运行平台。

$$
\text{按时合格率}=
\frac{\text{按时通过验收并交付的任务数}}{\text{提交任务总数}}
$$

$$
\text{Goodput}=
\frac{\text{按时合格交付的任务数}}{\text{统计窗口时长}}
$$

$$
\text{单位有效交付成本}=
\frac{\text{全部任务的总运行成本}}{\text{有效交付任务数}}
$$

在有效交付数量为零时，单位有效交付成本没有有限值。

此外，还应理解 SLI（服务水平指标）、SLO（服务水平目标）和 SLA（服务水平协议）之间的区别。

进行不同平台配置的对照评测时，应尽量保持任务输入、模型、预算、验收标准等条件一致，并纳入失败任务、超时任务、重试成本及未知用量。不能仅统计成功任务，也不能根据少量实验直接推断长期吞吐能力。

## 6. 运行预算、任务停止与成果交接

### 6.1 Runtime Budget：运行预算

运行预算用于限制 Agent 自主执行过程中能够消耗的资源。

| 预算类型 | 限制对象 |
| --- | --- |
| Step Budget | Agent 执行循环次数 |
| Request Budget | 模型请求及重试次数 |
| Token Budget | 输入与输出 Token 用量 |
| Cost Budget | API 与计算资源费用 |
| Time Budget | 累计执行时间 |
| Deadline | 任务的绝对截止时间 |
| Tool Budget | 特定工具的调用次数 |
| Resource Budget | CPU、内存、存储等资源 |

运行预算需要满足以下关键约束：预算状态随任务持久化保存，重启后不能重置；额度检查与扣减必须具有原子性，防止并发执行者突破上限；模型请求应在发出前预留或扣减额度，结果未知时不能擅自恢复预算。

绝对截止时间与累计执行时间也需要区分。前者通常包含排队、暂停和服务中断时间，后者按照实际运行时间累计。

### 6.2 任务终止与取消

| 终止类型 | 含义 |
| --- | --- |
| Completed | 满足任务要求并完成交付 |
| Budget Exceeded | 运行预算耗尽 |
| Timeout | 达到时间限制 |
| Cancelled | 用户或系统主动取消 |
| Failed | 出现无法恢复的执行错误 |
| Needs Review | 外部操作结果未知或需要人工核对，属于待处理状态 |

任务终止需要协调 Harness、Worker、沙箱和外部工具。取消本地等待并不意味着已经发出的模型请求或外部业务操作会立即停止。

另外，如果任务已经生成符合验收要求的产物，不应仅仅因为缺少一次可选的模型总结而导致交付失败。**核心成果交付应与非必要的自然语言总结解耦。**

### 6.3 部分交付与任务交接

对于长周期任务，即使因预算耗尽或异常故障而提前停止，也应尽可能保留已经生成的成果。

部分交付（Partial Delivery）与任务交接（Handoff）机制应提供以下信息。

| 交接信息 | 主要内容 |
| --- | --- |
| Stop Reason | 任务停止的实际原因 |
| Artifact Manifest | 已保存文件清单及版本 |
| Verification Status | 已通过、未通过、尚未检查或需要重新检查 |
| Pending Operations | 尚未完成或结果未知的操作 |
| Remaining Budget | 剩余调用、时间及费用预算 |
| Next Actions | 人工接手或恢复运行所需的事项 |

交接说明应由运行程序根据实际文件、持久化状态和验收记录确定性地生成，不应依赖额外的模型调用，也不能重置任务预算。

![图 7　停止任务后的成果交接机制](assets/12-agent-infrastructure/07-stop-handoff.svg)

*图 7　停止任务后的成果交接机制*

## 7. 主流 Agent Infra 技术与运行平台

### 7.1 代表性技术与平台

Agent Infra 不是一个单独的软件产品，而是由不同层次的基础设施组件共同组成的技术体系。

| 技术类别 | 代表项目或产品 | 核心能力 |
| --- | --- | --- |
| Agent 开发与运行 | [LangGraph](https://docs.langchain.com/oss/python/langgraph/overview) | 有状态编排、检查点、中断恢复 |
| 持久化工作流 | [Temporal](https://temporal.io/) | 持久执行、事件重放、长周期任务 |
| 异步任务队列 | [Celery](https://docs.celeryq.dev/) | 后台任务、Worker、任务重试 |
| 沙箱基础设施 | [OpenSandbox](https://github.com/opensandbox-group/OpenSandbox) | 隔离环境、统一执行接口、生命周期 |
| 云端沙箱 | [E2B](https://e2b.dev/) | 隔离计算环境、代码与命令执行 |
| 浏览器运行环境 | [Browserbase](https://www.browserbase.com/) | 云端浏览器与浏览器会话管理 |
| 轻量虚拟化 | [Firecracker](https://github.com/firecracker-microvm/firecracker) | MicroVM 隔离 |
| 容器调度 | [Kubernetes](https://kubernetes.io/) | 容器调度、资源管理与扩缩容 |
| 模型网关 | [LiteLLM](https://docs.litellm.ai/) | 模型接口统一、路由与成本控制 |
| Agent 可观测性 | [Langfuse](https://langfuse.com/)、[LangSmith](https://www.langchain.com/langsmith) | 调用追踪、评测与运行分析 |
| 综合运行平台 | [Amazon Bedrock AgentCore](https://aws.amazon.com/bedrock/agentcore/) | Runtime、记忆、网关、安全、评测等 |
| 托管智能体服务 | [Claude Managed Agents](https://www.anthropic.com/research/managed-agents) | 托管执行循环、会话与沙箱等能力 |

这些技术之间并不是简单的替代关系。例如，Temporal 主要解决持久化工作流执行问题，而 OpenSandbox 主要解决安全执行环境问题，两者可以配合使用。

### 7.2 现代 Agent Infra 的架构设计思想

Anthropic 在其 [Managed Agents 架构](https://www.anthropic.com/research/managed-agents)中提出了将 Brain、Hands 和 Session 相互解耦的设计方式。

![图 8　Brain、Hands 与 Session 解耦架构（概念示意）](assets/12-agent-infrastructure/08-brain-hands-session.svg)

*图 8　Brain、Hands 与 Session 解耦架构（概念示意）*

这种设计方式具有三个主要优势：Harness 可以独立于具体沙箱运行，执行环境可以按需创建或替换，持久化会话不会因单次执行环境故障而必然丢失。

在此基础上，企业级 Agent 平台通常进一步提供：

| 平台能力 | 主要内容 |
| --- | --- |
| Agent Registry | Agent 注册、发布、发现与版本管理 |
| Deployment | 智能体部署、运行配置、弹性扩缩容与回滚 |
| Capability Management | Tools、MCP、Skills 等能力的统一管理 |
| Runtime Management | 任务调度、环境隔离、暂停及恢复 |
| Multi-tenancy | 多用户、多组织的权限与资源隔离 |
| Evaluation | 离线评测、在线评测与回归验证 |
| Governance | 安全策略、人工审批、审计与成本治理 |

### 7.3 AI 全栈开发中的技术选型

对于中小规模的 AI Agent 系统，可以复用成熟的后端和智能体组件，不必从零开发整套运行基础设施。

| 系统模块 | 可选技术 |
| --- | --- |
| 后端服务 | FastAPI |
| Agent Harness | LangGraph、OpenAI Agents SDK、自定义 Harness |
| 任务调度 | Celery、Redis、Temporal |
| 状态持久化 | PostgreSQL |
| 沙箱运行 | Docker、OpenSandbox |
| 文件产物存储 | MinIO、S3、持久化数据卷 |
| 模型网关 | LiteLLM |
| 工具接入 | MCP |
| 运行观测 | OpenTelemetry、Langfuse |
| 服务部署 | Docker Compose、Kubernetes |

小型系统可以采用模块化单体架构；当系统需要支持大量并发任务、长时间运行、不可信代码执行和企业多租户治理时，再逐步引入独立 Worker、持久化工作流引擎、沙箱服务与分布式调度。

---

## 参考资料

**核心教程**

- [Datawhale How-Agentic：第10章 Agent Infra](https://github.com/datawhalechina/how-agentic/blob/main/docs/zh/part02/chapter10.md)

**官方文档与工程实践**

- [Anthropic：Scaling Managed Agents — Decoupling the brain from the hands](https://www.anthropic.com/research/managed-agents)
- [Amazon Bedrock AgentCore 官方文档](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/what-is-bedrock-agentcore.html)
- [OpenSandbox 官方仓库](https://github.com/opensandbox-group/OpenSandbox)
- [Docker Engine 官方文档](https://docs.docker.com/engine/)
- [LangGraph：Persistence](https://docs.langchain.com/oss/python/langgraph/persistence)
- [Temporal：Event History](https://docs.temporal.io/encyclopedia/event-history)
- [AWS：Making retries safe with idempotent APIs](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/)
- [AWS：Timeouts, retries, and backoff with jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/)
- [OpenTelemetry：Observability Primer](https://opentelemetry.io/docs/concepts/observability-primer/)
- [Google SRE：Service Level Objectives](https://sre.google/sre-book/service-level-objectives/)

**进阶研究资料**

- [Parrot: Efficient Serving of LLM-based Applications with Semantic Variable](https://www.usenix.org/conference/osdi24/presentation/lin-chaofan)
- [Autellix: An Efficient Serving Engine for LLM Agents as General Programs](https://arxiv.org/abs/2502.13965)
- [SGLang: Efficient Execution of Structured Language Model Programs](https://arxiv.org/abs/2312.07104)
- [DistServe: Disaggregating Prefill and Decoding for Goodput-optimized Large Language Model Serving](https://arxiv.org/abs/2401.09670)
