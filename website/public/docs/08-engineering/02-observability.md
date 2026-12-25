---
read_date: null
is_read: false
mastery: null
---

# 日志、监控与可观测性

- **教程 ID：** EN-02
- **所属模块：** 工程化、部署与安全（09-engineering）
- **学习优先级：** P1（重要）
- **前置知识：** [BE-07《FastAPI 与 Web 服务》](../03-backend/07-fastapi.md)
- **核心技术：** Python logging、Metrics、Tracing、OpenTelemetry、Prometheus、Grafana
- **官方资料查阅日期：** 2026 年 12 月 1 日
- **最后更新日期：** 2026-12-01

## 1. 学习目标与适用范围

在 AI 全栈开发中，一个应用能够正常运行，并不意味着它已经具备生产环境所要求的可维护性。当系统上线后，开发者可能遇到各种问题，例如 API 响应缓慢、大模型调用超时、RAG 检索失败、Agent 重复调用工具、Token 成本异常增长等。

由于 AI 应用通常涉及前端、后端、数据库、大语言模型、检索系统和外部工具等多个组件，仅凭最终返回结果很难判断问题发生在哪个环节。

日志、监控与可观测性的核心目的，就是让开发者能够了解系统的运行状态、发现异常、定位故障，并为系统优化提供依据。

本篇重点学习以下内容：

| 知识点 | 掌握要求 |
|---|---|
| 日志（Logging） | 理解日志级别、结构化日志及 Python 日志机制 |
| 指标（Metrics） | 理解系统运行指标、指标类型及监控方法 |
| 调用链追踪（Tracing） | 理解 Trace、Span 和跨组件调用关系 |
| 可观测性（Observability） | 理解三类遥测数据的关联及使用方式 |
| OpenTelemetry | 理解统一采集、上下文传播与数据导出机制 |
| 监控与告警 | 理解监控平台、仪表盘及告警策略 |
| AI 可观测性 | 掌握 LLM、RAG、Agent 的关键观测信息 |
| 故障排查 | 能够结合日志、指标和调用链分析常见问题 |

本篇以 AI 全栈开发工程师需要掌握的应用层工程知识为主，不深入大型监控集群建设、复杂 PromQL 查询、SRE 运维体系及监控系统底层存储实现。

## 2. 日志、监控与可观测性的基本概念

### 2.1 核心概念

日志、监控和可观测性是相互关联但并不完全相同的概念。

| 概念 | 英文 | 核心含义 |
|---|---|---|
| 日志 | Logging | 记录系统运行过程中发生的具体事件 |
| 监控 | Monitoring | 持续收集和分析系统运行数据，判断是否出现异常 |
| 指标 | Metrics | 以数值形式描述系统的运行状态 |
| 调用链追踪 | Tracing | 记录一次请求或任务经过各个组件的执行过程 |
| 可观测性 | Observability | 通过系统产生的外部信号理解其内部运行状态 |
| 遥测 | Telemetry | 系统运行过程中产生并被采集、传输的观测数据 |
| 告警 | Alerting | 在满足异常条件时通知相关人员或系统 |

例如，一个 RAG 问答系统的响应时间突然增加，监控可以发现延迟异常，调用链追踪可以定位耗时增加的组件，日志则可以帮助进一步分析具体的错误或运行事件。

因此，监控与可观测性并不是相互替代的关系。**监控侧重于发现系统是否出现异常，可观测性侧重于提供足够的信息来理解和解释异常。**

### 2.2 可观测性的三大核心信号

现代应用可观测性通常以 Logs、Metrics 和 Traces 三类信号为核心。

![可观测性的三大核心信号：日志、指标、调用链](assets/02-observability/01-observability-signals.svg)

| 对比维度 | Logs | Metrics | Traces |
|---|---|---|---|
| 数据形式 | 事件记录 | 数值时间序列 | 具有因果关联的执行记录 |
| 观测对象 | 单个事件 | 系统整体或某类操作 | 单次请求或任务 |
| 典型数据 | 异常信息、错误类型 | 请求量、错误率、延迟 | API、数据库、LLM 的调用关系 |
| 主要用途 | 分析具体问题 | 监控趋势与异常告警 | 定位性能瓶颈和故障环节 |
| 数据规模 | 通常较大 | 聚合后相对较小 | 与请求量、调用复杂度相关 |

三类信号各有侧重，实际工程中通常需要结合使用，而不是只选择其中一种。

## 3. 日志（Logging）

### 3.1 日志级别

日志用于记录程序运行过程中发生的事件，包括正常业务操作、异常情况和调试信息。

Python 标准库 `logging` 提供了五个常用的日志级别。

| 日志级别 | 含义 | AI 应用中的典型场景 |
|---|---|---|
| DEBUG | 调试信息 | 检索参数、Agent 节点执行信息 |
| INFO | 正常运行信息 | API 请求完成、模型调用成功 |
| WARNING | 潜在问题或可恢复异常 | 模型限流、缓存未命中后执行回退 |
| ERROR | 操作执行失败 | 模型调用失败、数据库连接异常 |
| CRITICAL | 严重系统故障 | 核心服务无法启动或继续运行 |

生产环境通常以 INFO 作为默认日志级别，在排查特定问题时临时启用 DEBUG。日志级别应根据事件的实际影响确定，而不是简单地将所有异常都设置为 ERROR。

### 3.2 Python logging 的基本机制

Python 的 `logging` 模块是 Python 应用中最基础的日志工具，相比 `print()`，它支持日志级别、输出位置、格式配置和模块化管理。

其核心组件如下：

| 组件 | 职责 |
|---|---|
| Logger | 创建日志记录 |
| Handler | 决定日志输出到哪里 |
| Formatter | 定义日志输出格式 |
| Filter | 控制哪些日志可以通过 |
| LogRecord | 保存单次日志事件的信息 |

![Python logging 的基本处理流程](assets/02-observability/02-python-logging-flow.svg)

*Python logging 的基本处理流程（简化）*

最基本的使用方式：

```python
import logging

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s %(message)s"
)

logger = logging.getLogger(__name__)

logger.info("Application started")
logger.warning("Model provider rate limited")
logger.error("Model request failed")
```

在异常处理过程中，可以使用 `logger.exception()` 记录异常信息及堆栈。

```python
try:
    result = call_model()
except Exception:
    logger.exception("Model invocation failed")
    raise
```

其中 `call_model()` 代表实际的模型调用函数。该代码仅用于说明异常日志机制。

实际项目通常在应用入口统一配置日志，各业务模块通过 `logging.getLogger(__name__)` 获取 Logger，避免重复配置 Handler。参见 [Python Logging HOWTO](https://docs.python.org/3/howto/logging.html)。

### 3.3 结构化日志（Structured Logging）

传统日志通常采用普通文本形式：

```text
2026-12-01 10:00:00 ERROR Model request failed
```

这种方式便于人工阅读，但不利于自动化查询、筛选和统计。

结构化日志将事件信息组织为具有明确字段的数据，常见格式为 JSON。

```json
{
  "timestamp": "2026-12-01T10:00:00Z",
  "level": "ERROR",
  "service": "ai-backend",
  "event": "llm.request.failed",
  "request_id": "req-001",
  "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
  "model": "example-model",
  "duration_ms": 3200,
  "error_type": "TimeoutError"
}
```

结构化日志的主要优势是能够按照字段直接查询。例如，筛选所有模型超时事件、统计不同模型的错误次数，或者查询某次请求产生的全部日志。

常见日志字段包括：

| 字段 | 用途 |
|---|---|
| timestamp | 事件发生时间 |
| level | 日志级别 |
| service | 所属服务 |
| event | 稳定的事件名称 |
| message | 人类可读的补充描述 |
| request_id | HTTP 请求关联标识 |
| trace_id | 调用链标识 |
| duration_ms | 操作耗时 |
| error_type | 错误类型 |
| environment | 开发、测试或生产环境 |
| app_version | 应用版本 |

Python 可以通过自定义 JSON Formatter、`structlog` 等方式实现结构化日志。仅使用 `logging` 的 `extra` 参数增加字段，并不会自动将日志转换为 JSON。

### 3.4 日志的采集与集中管理

在单机应用中，可以直接查看控制台或日志文件。但在多服务、多实例环境中，日志分散在不同进程和容器中，需要集中收集与管理。

```text
FastAPI 日志 ────┐
Agent 日志 ──────┤
Worker 日志 ─────┼──→ 日志采集器 ──→ 日志存储 ──→ 查询分析
其他服务日志 ────┘
```

容器化应用通常将日志输出到标准输出和标准错误流，由容器运行环境或日志采集器统一处理。

开发阶段可以使用以下命令查看 Docker Compose 服务日志：

```bash
docker compose logs -f backend
```

生产环境则可以使用 Grafana Loki、Elastic Stack 等集中式日志系统。

容器日志相关知识参见 [EN-05《Docker 与 Docker Compose》](05-docker-and-compose.md)。

## 4. 指标（Metrics）

### 4.1 什么是 Metrics

指标是用于描述系统运行状态的数值型数据，通常与时间和维度标签关联，形成时间序列（Time Series）。

例如：

- 每秒 HTTP 请求数。
- 最近五分钟的 API 错误率。
- 当前正在运行的 Agent 数量。
- 大模型调用的 P95 延迟。
- 每小时消耗的 Token 数量。

日志记录具体事件，而指标通常用于观察大量事件经过统计后的整体表现。

### 4.2 常见指标类型

以 Prometheus 为例，常见指标类型包括 Counter、Gauge、Histogram 和 Summary。参见 [Prometheus — Metric Types](https://prometheus.io/docs/concepts/metric_types/)。

| 指标类型 | 中文名称 | 特点 | 典型用途 |
|---|---|---|---|
| Counter | 计数器 | 累计增长，可能因进程重启等原因重置 | 请求总数、错误总数、Token 总量 |
| Gauge | 仪表值 | 可以增加或减少 | 内存使用量、并发数、队列长度 |
| Histogram | 直方图 | 记录观测值的分布及统计信息 | 请求延迟、模型生成耗时 |
| Summary | 摘要 | 记录观测数量、总和，可在客户端计算分位数 | 请求耗时统计 |

![Counter、Gauge、Histogram 与 Summary 的数据形态](assets/02-observability/03-metric-types.svg)

对于 AI 全栈开发，重点理解前三种即可。

Histogram 可以根据观测值的分布估算 P95、P99 等分位数，并在满足聚合条件时进行跨实例统计。Summary 在客户端计算出的分位数通常不能直接进行跨实例聚合。

### 4.3 核心服务监控指标

Google SRE 提出的四个黄金信号（Four Golden Signals）是服务监控中常用的基础框架。参见 [Google SRE — Monitoring Distributed Systems](https://sre.google/sre-book/monitoring-distributed-systems/)。

| 黄金信号 | 含义 | 典型监控指标 |
|---|---|---|
| Latency | 延迟 | P50、P95、P99 响应时间 |
| Traffic | 流量 | QPS、每分钟请求数 |
| Errors | 错误 | HTTP 5xx 错误率、模型失败率 |
| Saturation | 饱和度 | CPU、内存、连接池、任务队列占用情况 |

其中，错误率的基本计算方式为：

$$
\text{Error Rate}=
\frac{N_{\text{failed}}}{N_{\text{total}}}\times 100\%
$$

实际使用时，需要明确统计时间窗口以及哪些情况属于失败。例如，HTTP 500 通常属于服务端错误，而 HTTP 400 是否计入业务失败率取决于监控目标。

延迟、吞吐量、分位数及系统性能优化的详细原理参见 [SYS-02《系统可靠性与性能设计》](../09-system-design/02-reliability-and-performance.md)。

### 4.4 指标标签与高基数问题

指标可以通过标签（Label）区分不同的统计维度。

例如：

```text
http_requests_total{
    method="POST",
    route="/chat",
    status="200"
} 1250
```

这表示指定接口、请求方法和状态码所对应的累计请求数量。

但是，每一种不同的标签组合都可能产生独立的时间序列。如果标签值的数量过多，就会出现高基数（High Cardinality）问题，增加监控系统的存储和查询成本。

| 适合作为指标标签 | 不适合直接作为指标标签 |
|---|---|
| HTTP Method | Request ID |
| 路由模板 | Trace ID |
| HTTP Status | User ID |
| 有限集合内的模型名称 | 完整 Prompt |
| 有限集合内的工具名称 | 完整请求 URL |
| 环境名称 | 随机生成的任务标识 |

高基数字段通常更适合保存在日志或 Trace 中，而不是普通 Metrics 标签中。参见 [Prometheus — Metric and Label Naming](https://prometheus.io/docs/practices/naming/)。

## 5. 调用链追踪（Tracing）

### 5.1 Trace 与 Span

调用链追踪用于记录一次请求或任务经过多个组件时的执行过程。

其核心概念是 Trace 和 Span。

| 概念 | 含义 |
|---|---|
| Trace | 一次关联操作的完整调用链 |
| Span | 调用链中的一个具体操作 |
| Trace ID | 唯一标识一条调用链 |
| Span ID | 标识调用链中的一个操作 |
| Parent Span ID | 标识当前 Span 的父级操作 |
| Attributes | 描述操作的附加属性 |
| Events | 操作执行期间发生的事件 |

一个 Trace 通常由多个具有父子关系或其他因果关联的 Span 组成。每个 Span 可以记录操作名称、起止时间、状态和相关属性。

例如，一次 AI 知识库问答请求可能包含 FastAPI 接口处理、向量检索、重排序和大模型生成等操作。参见 [OpenTelemetry — Signals](https://opentelemetry.io/docs/concepts/signals/)。

### 5.2 调用链的执行过程

![RAG 请求调用链示例及各 Span 执行时间轴](assets/02-observability/04-rag-request-trace.svg)

*模拟耗时数据，用于说明 Trace 与 Span 的关系。*

通过调用链，可以直观判断请求经历了哪些操作、每个操作耗时多少，以及是否存在异常。

需要注意，父 Span 的耗时可能已经包含子 Span 的耗时，并行执行的 Span 也可能在时间上重叠。因此，不能简单地将全部 Span 的耗时相加作为请求总耗时。

### 5.3 关联 ID 的设计

在 AI 应用中，一次用户交互可能涉及多个 HTTP 请求、模型调用和后台任务，因此需要区分不同类型的关联标识。

| 标识 | 作用范围 |
|---|---|
| Request ID | 单次 HTTP 请求 |
| Trace ID | 一条关联调用链 |
| Span ID | 调用链中的一个操作 |
| Session ID | 用户的一段会话 |
| Run ID | 一次 Agent 或工作流运行 |
| Provider Request ID | 模型供应商侧的一次 API 请求 |

例如，用户启动一次 Agent 任务后，可能断开 SSE 连接并重新订阅任务进度。此时 Request ID 可以发生变化，但 Run ID 应保持不变。

Trace ID 则根据追踪设计建立调用关联，它不应该代替业务层的 Run ID。

### 5.4 上下文传播（Context Propagation）

在跨服务调用过程中，如果每个服务独立创建 Trace，就无法将它们组织为同一条完整调用链。因此，需要将追踪上下文从上游传递到下游。

![跨服务传播追踪上下文](assets/02-observability/05-context-propagation.svg)

*跨服务传播追踪上下文，T1、S1 等为简化标识。*

W3C Trace Context 规范定义了用于 HTTP 调用链传播的标准首部，包括 `traceparent` 和 `tracestate`。

其中，`traceparent` 的基本格式为：

```text
version-trace_id-parent_id-trace_flags
```

下游服务从请求中提取追踪上下文，沿用 Trace ID，并创建自身的 Span。对于异步任务和消息队列，也可以通过消息元数据传播上下文，必要时使用 Span Link 建立关联。参见 [W3C Trace Context](https://www.w3.org/TR/trace-context/) 和 [OpenTelemetry — Context Propagation](https://opentelemetry.io/docs/concepts/context-propagation/)。

## 6. OpenTelemetry

### 6.1 什么是 OpenTelemetry

OpenTelemetry（简称 OTel）是一套开放的可观测性标准与工具体系，用于统一生成、采集、处理和导出 Logs、Metrics、Traces 等遥测数据。

传统监控系统可能要求应用针对不同平台分别接入不同的 SDK。OpenTelemetry 通过统一的数据模型、接口和传输机制，降低应用对特定监控平台的依赖。

**OpenTelemetry 主要解决的是遥测数据如何产生、采集和传输的问题，而不是如何长期存储和展示这些数据。**

### 6.2 OpenTelemetry 的核心组成

| 组件 | 核心职责 |
|---|---|
| API | 提供生成遥测数据的标准接口 |
| SDK | 实现遥测数据处理、采样和导出等机制 |
| Instrumentation | 在应用和框架中添加遥测采集逻辑 |
| Exporter | 将遥测数据发送到 Collector 或其他后端 |
| Collector | 接收、处理和转发遥测数据 |
| OTLP | OpenTelemetry Protocol，标准遥测传输协议 |
| Semantic Conventions | 统一属性名称及遥测数据语义 |

Instrumentation 通常分为两种方式：

**自动埋点（Automatic Instrumentation）**：利用已有集成自动采集 FastAPI、HTTP 客户端、数据库客户端等组件的运行信息。

**手动埋点（Manual Instrumentation）**：由开发者在具有业务意义的位置主动创建 Span、记录指标或补充属性，例如 RAG 重排序、Agent 节点执行和模型输出校验。

对于 AI 应用，两种方式通常需要结合使用。自动埋点可以覆盖通用组件，但不一定能够识别应用特有的业务步骤。

### 6.3 OpenTelemetry 的工作架构

![OpenTelemetry 采集、处理、导出与监控架构](assets/02-observability/06-opentelemetry-architecture.svg)

*一种典型的开放式可观测性技术架构，具体导出方式取决于后端配置。*

Collector 主要包含三个处理环节：

- Receivers：接收不同来源的遥测数据。
- Processors：执行批处理、过滤、采样或属性处理。
- Exporters：将处理后的数据导出到目标系统。

小规模应用也可以由 SDK 直接导出数据，而不部署独立的 Collector。参见 [OpenTelemetry — Collector](https://opentelemetry.io/docs/collector/)。

## 7. 监控系统与告警

### 7.1 常见可观测性工具

| 工具 | 主要职责 |
|---|---|
| OpenTelemetry | 统一遥测采集与传输 |
| Prometheus | 指标采集、存储、查询和告警规则 |
| Grafana | 仪表盘、数据可视化及告警 |
| Grafana Loki | 日志存储与查询 |
| Grafana Tempo | 分布式调用链存储与查询 |
| Jaeger | 分布式调用链追踪 |
| Alertmanager | 告警分组、去重、路由及通知 |
| LangSmith | LLM 与 Agent 应用的追踪、监控及评测 |
| Langfuse | LLM 调用链、Token、成本及质量观测 |

其中 Prometheus、Grafana 和 OpenTelemetry 是建议优先了解的通用技术，LangSmith 和 Langfuse 则更侧重 AI 应用层。参见 [Prometheus — Alerting Overview](https://prometheus.io/docs/alerting/latest/overview/)、[Grafana Documentation](https://grafana.com/docs/grafana/latest/fundamentals/)、[LangSmith Observability](https://docs.langchain.com/langsmith/observability) 和 [Langfuse Observability](https://langfuse.com/docs/observability/overview)。

### 7.2 Prometheus 与 Grafana

Prometheus 常采用拉取（Pull）模式，定期访问目标服务暴露的指标接口，例如 `/metrics`，获取当前指标并保存为时间序列数据。开发者可以使用 PromQL 查询和聚合这些数据。

Grafana 则连接 Prometheus 等数据源，将查询结果展示为图表、统计卡片和监控仪表盘。

两者经常配合使用，但职责不同：Prometheus 负责指标数据，Grafana 主要负责查询、展示与分析。

以下是一个 AI 后端监控仪表盘的简化示例，所有数据均为模拟数据。

![AI 后端监控仪表盘：请求量、错误率、P95 延迟、Agent 数量和时间序列](assets/02-observability/07-ai-backend-dashboard.svg)

*仅用于说明仪表盘的组成，并非真实生产系统监控结果。*

### 7.3 告警机制

监控需要开发者主动查看数据，而告警则在满足特定条件时主动发送通知。

典型告警规则如下：

| 监控对象 | 示例告警条件 |
|---|---|
| API 服务 | 最近 5 分钟错误率超过 5% |
| 接口延迟 | P95 延迟持续 5 分钟超过 5 秒 |
| 系统资源 | 内存使用率持续超过 90% |
| LLM 服务 | 模型请求失败率持续异常 |
| Agent 服务 | 任务队列持续积压 |
| AI 成本 | 当日累计模型费用超过预算 |

以上阈值仅用于说明告警规则设计，不是通用的生产环境标准。

合理的告警设计应包含明确的触发条件、持续时间、严重程度、影响范围和处理建议，同时避免短暂波动、低请求量造成的比例失真以及重复通知。

### 7.4 SLI、SLO 与 SLA

在生产监控中，还经常涉及服务水平相关概念。

| 概念 | 全称 | 含义 |
|---|---|---|
| SLI | Service Level Indicator | 服务水平指标，即实际测量结果 |
| SLO | Service Level Objective | 服务水平目标，即期望达到的标准 |
| SLA | Service Level Agreement | 服务水平协议，通常包含对用户的服务承诺 |

例如，某 AI 问答服务将最近 30 天内成功完成的有效请求比例作为 SLI，并将其达到 99.9% 作为 SLO。如果该服务进一步向客户作出具有约定责任的可用性承诺，则涉及 SLA。

对于 AI 全栈开发岗位，理解三者的关系即可，不必深入完整的 SRE 管理体系。

## 8. AI 应用可观测性

传统 Web 应用主要关注服务是否正常、接口是否快速、资源是否充足，而 AI 应用还需要观测模型调用、Token 消耗、检索过程、工具执行及任务运行轨迹。

### 8.1 LLM 调用监控

大语言模型调用通常需要记录以下信息。

| 观测信息 | 主要用途 |
|---|---|
| Provider / Model | 区分模型供应商与模型 |
| Request Status | 判断调用是否成功 |
| Input Tokens | 统计输入 Token 消耗 |
| Output Tokens | 统计输出 Token 消耗 |
| TTFT | 监控首 Token 延迟 |
| Total Latency | 监控完整模型调用耗时 |
| Finish Reason | 分析模型生成结束原因 |
| Retry Count | 监控重试情况 |
| Error Type | 区分超时、限流等异常 |
| Cost | 统计或估算模型调用费用 |
| Prompt Version | 关联提示词版本与运行表现 |

对于流式 AI 应用，应特别区分首 Token 延迟（Time to First Token，TTFT）和完整响应耗时。

![TTFT 与完整响应耗时的区别](assets/02-observability/08-llm-latency.svg)

测量时应明确起止位置。例如，模型 API 的 TTFT 与用户在浏览器中看到首段文本的延迟并不完全相同，后者可能还包含排队、RAG 检索、网络传输和前端渲染耗时。

模型用量、计费和 API 行为参见 [LM-04《模型 API 与 SDK》](../05-llm/04-model-apis-and-sdks.md)，流式传输机制参见 [BE-11《流式响应与实时通信》](../03-backend/11-streaming-apis.md)。

### 8.2 RAG 系统观测

RAG 系统需要按照不同处理阶段进行观测，而不是仅记录最终生成结果。

| 阶段 | 关键观测信息 |
|---|---|
| Query Rewrite | 执行状态、耗时、模型版本 |
| Embedding | 嵌入模型、耗时、失败信息 |
| Retrieval | 知识库标识、返回文档数量、检索耗时 |
| Rerank | 重排序耗时、候选文档数量 |
| Context Building | 上下文长度、文档标识、截断情况 |
| Generation | 模型版本、Token 数量、延迟、生成状态 |

例如，RAG 系统出现回答速度变慢的问题，可以通过各阶段 Span 的耗时定位是向量数据库、重排序模型还是大语言模型造成的。

但如果系统回答不准确，则还需要结合检索质量、忠实度和回答正确性进行评测。可观测性本身不能证明回答是正确的。

相关评测方法参见 [RAG-06《RAG 评测与故障分析》](../06-rag/06-rag-evaluation.md)。

### 8.3 Agent 执行轨迹观测

Agent 通常具有多步骤执行、循环、条件分支和工具调用等特点，因此调用链追踪比普通模型应用更加重要。

以下是一次工业设备故障诊断 Agent 的模拟执行轨迹。

![设备故障诊断 Agent 的模拟执行轨迹与各节点耗时](assets/02-observability/09-agent-execution-trace.svg)

*虚构的串行执行示例，用于说明 Agent 各节点的运行观测。*

Agent 运行过程中应重点观测：

| 观测信息 | 用途 |
|---|---|
| Run ID、Trace ID | 关联完整任务与调用链 |
| Node Name | 确定执行的工作流节点 |
| Tool Name | 确定实际调用的工具 |
| Tool Status | 判断工具执行结果 |
| Step Count | 发现异常循环和过度调用 |
| State Transition | 分析工作流状态变化 |
| Retry Count | 分析异常与恢复过程 |
| Termination Reason | 识别正常结束、超时、预算耗尽等情况 |
| Total Tokens / Cost | 分析完整任务的资源消耗 |

Agent 轨迹记录应以实际执行的节点、工具、状态和结果为基础，不依赖模型不可见的内部推理过程。

Agent 执行质量与轨迹正确性的评测参见 [AG-10《Agent 评测与故障分析》](../07-agent/10-agent-evaluation.md)。

### 8.4 AI 专用可观测性工具

通用可观测性工具适合监控基础设施、API 服务和跨服务调用，而 AI 专用平台则进一步提供模型调用、Prompt 版本、Token 成本、Agent 执行轨迹等观测能力。

| 工具 | 特点 |
|---|---|
| LangSmith | 与 LangChain、LangGraph 生态结合紧密，支持执行追踪和评测 |
| Langfuse | 开源 AI 可观测性平台，支持调用追踪、成本统计和评测 |
| OpenTelemetry GenAI Semantic Conventions | 为生成式 AI 遥测属性、操作及指标提供标准化语义约定 |

截至本篇资料查阅日期，OpenTelemetry 的 GenAI 语义约定已迁移至独立的官方仓库。实际接入时应核对所使用的规范及 SDK 版本，不应将某一版本的属性名称视为永久不变的标准。参见 [LangSmith Observability](https://docs.langchain.com/langsmith/observability)、[Langfuse Observability](https://langfuse.com/docs/observability/overview) 和 [OpenTelemetry GenAI Semantic Conventions](https://github.com/open-telemetry/semantic-conventions-genai)。

对于采用 LangGraph 的 AI 应用，可以优先了解 LangSmith；需要自托管或其他集成方式时，可以进一步了解 Langfuse。两者都不能完全替代基础设施和通用服务监控。

## 9. 可观测性的工程应用

### 9.1 遥测数据的关联分析

Logs、Metrics 和 Traces 应形成相互关联的故障分析体系。

![使用 Metrics、Tracing、Logs 进行故障定位与验证的流程](assets/02-observability/10-correlated-troubleshooting.svg)

在支持相关功能的监控系统中，还可以通过 Exemplar（示例关联记录）将部分指标观测值关联到具体 Trace，从聚合指标跳转至单次请求进行分析。

### 9.2 采样与观测成本

生产环境可能产生大量日志和 Trace。如果对全部请求进行详细记录，会增加 CPU、网络、存储和查询开销。

常见控制方法包括：

| 方法 | 作用 |
|---|---|
| 日志级别控制 | 减少不必要的调试日志 |
| Head Sampling | 在调用链开始阶段决定是否采样 |
| Tail Sampling | 根据已收集的调用链信息决定是否保留 |
| 数据保留周期 | 控制历史遥测数据的存储时间 |
| 批量导出 | 降低遥测数据传输开销 |
| 数据最小化 | 避免记录冗余字段和完整业务内容 |

例如，Tail Sampling 可以根据错误状态、请求耗时等信息优先保留异常 Trace，但需要额外的缓存和处理资源。

用于全量统计的请求数、错误率和 Token 消耗等关键指标，不应直接从未经校正的抽样 Trace 推算。

### 9.3 可观测性与数据安全

AI 应用的观测数据可能包含大量敏感信息，例如用户输入、企业知识库文档、工具参数、数据库查询结果和模型输出。

因此，应遵循以下工程原则：

- 不记录 API Key、密码、访问令牌等认证凭据。
- 默认不记录完整 Prompt、原始业务数据和工具返回内容，优先记录必要的元数据。
- 对确需保存的敏感字段进行脱敏或其他适当保护。
- 对日志、Trace 和监控平台设置访问权限、租户隔离和保留周期。
- 避免异常堆栈、HTTP 首部及上下文传播机制间接泄露敏感数据。

尤其是在使用第三方 AI 可观测性平台时，应明确哪些数据会被上传至外部服务。

相关安全知识参见 [EN-03《Web 与应用安全》](03-application-security.md) 和 [EN-04《AI 应用安全》](04-ai-security.md)。

### 9.4 AI 应用常见问题与排查方向

| 问题现象 | 重点检查内容 |
|---|---|
| API 请求失败率增加 | HTTP 状态码、异常日志、下游服务 Span |
| 用户长时间看不到模型输出 | 排队时间、检索耗时、模型 TTFT、流式缓冲 |
| RAG 检索速度缓慢 | Embedding、向量数据库、Rerank 各阶段耗时 |
| Agent 无法结束任务 | 节点执行轨迹、循环次数、终止原因 |
| 模型费用突然增加 | 请求数量、Token 消耗、重试次数、模型版本 |
| 工具频繁调用失败 | 工具状态、参数校验、外部服务错误 |
| 平均延迟正常但用户反馈卡顿 | P95、P99 延迟及慢请求 Trace |
| HTTP 返回 200 但 Agent 执行失败 | 任务终态、流式错误事件、Agent 执行日志 |
| AI 回答质量下降 | 模型与 Prompt 版本、检索轨迹、独立质量评测 |

需要区分运行故障与质量问题。系统运行成功并不代表模型生成正确，HTTP 请求成功也不代表 Agent 完成了业务任务。

## 10. 推荐技术方案与学习重点

对于 AI 全栈开发岗位，不需要同时深入掌握所有可观测性平台。可以按照以下层次逐步建立能力。

| 学习层次 | 技术与知识 | 掌握程度 |
|---|---|---|
| 基础日志 | Python logging、结构化日志 | 熟练掌握 |
| 请求关联 | Request ID、Trace ID、Run ID | 熟练掌握 |
| 调用链追踪 | Trace、Span、上下文传播 | 理解原理 |
| 指标监控 | Counter、Gauge、Histogram | 理解原理与使用场景 |
| 遥测标准 | OpenTelemetry | 理解架构与接入方式 |
| 通用监控平台 | Prometheus、Grafana | 掌握基本用途 |
| AI 可观测性 | LangSmith 或 Langfuse | 掌握一种工具的核心能力 |
| 大规模监控基础设施 | 集群部署、存储优化、复杂告警体系 | 按需学习 |

对于中小型 AI 应用，可以先建立结构化日志、请求关联 ID、基础性能指标和 AI 调用链追踪，再根据部署规模引入集中式日志系统、OpenTelemetry Collector 和完整的监控平台。

没有必要为了一个简单的 AI 应用预先部署复杂的可观测性基础设施。技术选择应与系统规模、故障定位需求、安全要求和维护成本相匹配。

## 11. 知识自检

掌握本篇内容后，应能够回答以下问题：

- [ ] 日志、监控与可观测性有什么区别？
- [ ] Logs、Metrics 和 Traces 分别解决什么问题？
- [ ] 为什么生产环境推荐使用结构化日志？
- [ ] Python logging 中 Logger、Handler 和 Formatter 的职责是什么？
- [ ] Counter、Gauge 和 Histogram 分别适合记录哪些数据？
- [ ] 为什么不应该将 Request ID 作为普通 Metrics 标签？
- [ ] Trace、Span 和上下文传播的关系是什么？
- [ ] Request ID、Trace ID 和 Run ID 有什么区别？
- [ ] OpenTelemetry、Prometheus 和 Grafana 分别承担什么职责？
- [ ] LLM、RAG 和 Agent 应该重点观测哪些运行信息？
- [ ] 如何结合三类遥测信号定位 AI 应用的性能瓶颈？
- [ ] 为什么模型调用成功并不代表 AI 应用质量合格？
- [ ] 如何控制遥测数据的采集成本并保护敏感信息？

## 参考资料

| 官方资料 | 主要内容 |
|---|---|
| [Python Logging HOWTO](https://docs.python.org/3/howto/logging.html) | Python 日志机制 |
| [OpenTelemetry — Signals](https://opentelemetry.io/docs/concepts/signals/) | 遥测信号 |
| [OpenTelemetry — Context Propagation](https://opentelemetry.io/docs/concepts/context-propagation/) | 上下文传播 |
| [OpenTelemetry — Collector](https://opentelemetry.io/docs/collector/) | 遥测采集与处理 |
| [OpenTelemetry — Sampling](https://opentelemetry.io/docs/concepts/sampling/) | 采样机制 |
| [W3C Trace Context](https://www.w3.org/TR/trace-context/) | 调用链上下文传播规范 |
| [Prometheus — Metric Types](https://prometheus.io/docs/concepts/metric_types/) | 指标类型 |
| [Prometheus — Metric and Label Naming](https://prometheus.io/docs/practices/naming/) | 指标命名与标签设计 |
| [Prometheus — Alerting Overview](https://prometheus.io/docs/alerting/latest/overview/) | 告警机制 |
| [Google SRE — Monitoring Distributed Systems](https://sre.google/sre-book/monitoring-distributed-systems/) | 黄金信号与监控原则 |
| [Grafana Documentation](https://grafana.com/docs/grafana/latest/fundamentals/) | 监控可视化 |
| [LangSmith Observability](https://docs.langchain.com/langsmith/observability) | AI 应用可观测性 |
| [Langfuse Observability](https://langfuse.com/docs/observability/overview) | LLM 应用追踪 |
| [OpenTelemetry GenAI Semantic Conventions](https://github.com/open-telemetry/semantic-conventions-genai) | 生成式 AI 遥测语义约定 |
