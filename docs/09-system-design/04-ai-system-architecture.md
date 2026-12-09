---
read_date: null
is_read: false
mastery: null
---

# AI 全栈系统架构设计

- **教程 ID：** SYS-04
- **所属模块：** 系统设计与架构（`10-system-design`）
- **学习优先级：** P1（重要）
- **前置知识：** [SYS-02《系统可靠性与性能设计》](02-reliability-and-performance.md)、[FE-08《AI 产品交互与流式界面》](../04-frontend/08-ai-product-ui.md)、[RAG-06《RAG 评测与故障分析》](../06-rag/06-rag-evaluation.md)、[AG-10《Agent 评测与故障分析》](../07-agent/10-agent-evaluation.md)、[AG-08《Model Context Protocol（MCP）》](../07-agent/08-mcp.md)、[EN-02《日志、监控与可观测性》](../08-engineering/02-observability.md)、[EN-05《Docker 与 Docker Compose》](../08-engineering/05-docker-and-compose.md)
- **最后更新日期：** 2026-12-01

## 1. 学习目标与适用范围

AI 全栈系统架构设计（AI Full-Stack System Architecture Design）是指将前端、后端、数据存储、大语言模型、知识检索、智能体、外部工具及运行基础设施组织成一个完整的 AI 应用系统。

对于 AI 全栈开发工程师而言，仅仅掌握 React、FastAPI、RAG、LangGraph 和 MCP 等独立技术是不够的，还需要理解这些技术如何相互配合，以及如何根据业务需求选择合理的系统架构。

本篇教程主要掌握以下知识：

- AI 全栈系统的总体架构与各组件职责。
- LLM 应用、RAG、Agent 三类系统的架构选型。
- 用户请求、流式响应、文档处理与智能体任务的端到端数据流。
- 会话管理、运行状态和数据存储设计。
- 系统部署、可靠性、安全性、可观测性及成本控制。
- 面向实际业务需求的架构设计方法。

本篇侧重系统集成与技术选型，不重复各组件的内部实现原理，也不深入大型分布式系统、模型训练及 GPU 集群设计。

## 2. AI 全栈系统的总体架构

### 2.1 AI 应用与传统 Web 应用的区别

传统 Web 应用通常由前端、后端和数据库组成，后端根据预先编写的业务逻辑处理请求。AI 应用在此基础上引入大模型、知识检索和工具执行等能力，使系统能够理解自然语言、生成内容，并完成具有一定不确定性的任务。

| 对比维度 | 传统 Web 应用 | AI 全栈应用 |
|---|---|---|
| 核心处理逻辑 | 确定性业务规则 | 业务规则与 AI 模型结合 |
| 输入形式 | 表单、结构化参数 | 自然语言、文档、图像等 |
| 输出形式 | 结构化业务数据 | 文本、结构化结果、工具调用 |
| 响应方式 | 通常一次性返回 | 支持流式响应与长任务 |
| 状态管理 | 用户会话、业务状态 | 增加对话上下文、Agent 运行状态 |
| 外部依赖 | 数据库、业务服务 | 增加模型、检索、工具服务 |
| 质量保障 | 软件测试 | 软件测试与 AI 效果评测 |
| 运行成本 | 计算、存储、网络 | 增加模型推理与 Token 成本 |

因此，AI 全栈开发并不是使用 AI 技术替代传统软件工程，而是在成熟的 Web 系统基础上增加智能能力，并解决由此产生的工程问题。

### 2.2 AI 全栈系统的逻辑架构

![通用 AI 全栈系统逻辑架构](assets/04-ai-system-architecture/01-logical-architecture.svg)

*图 1：通用 AI 全栈系统逻辑架构*

该架构是一种通用的设计参考，并不是所有 AI 应用都必须包含全部组件。企业知识库可能不需要 Agent，而简单的文本生成应用甚至不需要 RAG。应当根据业务功能和运行约束选择组件。参见 [Microsoft — AI Architecture Pattern](https://learn.microsoft.com/en-us/azure/well-architected/ai/architecture-pattern)和[应用设计指南](https://learn.microsoft.com/en-us/azure/well-architected/ai/application-design)。

### 2.3 各层的职责与技术选型

| 架构层 | 核心职责 | 代表性技术 |
|---|---|---|
| 前端交互层 | 对话、文件上传、流式渲染、任务展示 | React、TypeScript |
| 后端 API 层 | 请求验证、认证授权、业务接口 | FastAPI、Pydantic |
| AI 应用编排层 | 组织上下文、模型调用、检索及任务执行 | Python、LangChain、LangGraph |
| 模型服务层 | 文本生成、Embedding、多模态推理 | 模型 API、Ollama、vLLM |
| 知识检索层 | 知识入库、检索、重排序与证据获取 | RAG、pgvector |
| 工具服务层 | 执行业务操作、访问外部系统、调用算法 | Function Calling、MCP、REST API |
| 数据存储层 | 保存业务数据、会话、文档、运行状态 | PostgreSQL、Redis、对象存储 |
| 运行基础设施 | 服务部署、任务调度、资源管理 | Docker、Compose、Worker |
| 横切能力 | 安全、日志、监控、评测 | OpenTelemetry、评测体系 |

其中，**AI 应用编排层是连接传统软件工程与大模型能力的核心部分**。它负责决定如何调用模型、如何构建上下文、何时检索知识、如何执行工具以及如何处理执行结果。

大模型只提供生成和决策建议等能力，真正的业务逻辑、权限验证、状态维护及工具执行仍然由应用程序负责。

## 3. AI 应用的三种典型架构

根据业务需求，AI 应用可以采用直接模型调用、RAG 和 Agent 三种基本架构。这三种架构并不互斥，可以在同一个系统中组合使用。

### 3.1 基础 LLM 应用架构

![基础 LLM 应用架构](assets/04-ai-system-architecture/02-basic-llm-architecture.svg)

*图 2：基础 LLM 应用架构（省略数据存储）*

后端根据用户输入构建模型上下文，调用大语言模型，并将结果返回前端。

这种架构适用于通用对话、文本摘要、翻译、信息提取、文档生成等不需要复杂外部知识和自主执行能力的场景。

其优点是架构简单、调用链短、开发与维护成本较低。对于能够通过单次模型调用或固定处理流程解决的问题，应优先采用这种架构。

### 3.2 RAG 应用架构

RAG 系统在基础 LLM 应用之上增加知识库、文档处理和知识检索能力。

![RAG 系统的离线入库与在线问答链路](assets/04-ai-system-architecture/03-rag-architecture.svg)

*图 3：RAG 系统的离线入库与在线问答链路*

从系统架构角度看，RAG 的关键是将知识处理与用户问答分离：

- **离线入库链路：** 负责文档解析、切分、向量化及索引更新，通常由后台 Worker 执行。
- **在线问答链路：** 负责知识检索、上下文构建、模型生成及引用返回，需要重点控制响应延迟。

两条链路通过共享的知识索引连接起来。参见 [Microsoft — RAG Solution Design](https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-solution-design-and-evaluation-guide)。

RAG 适用于企业知识库、产品文档问答、科研文献助手、设备手册查询等需要外部知识支撑的应用。

相关原理见 [RAG-01《RAG 原理与系统架构》](../06-rag/01-rag-architecture.md)。

### 3.3 Agent 应用架构

Agent 系统在 LLM 应用的基础上增加任务编排、工具执行、状态管理和运行约束等能力。

![具有工具执行与持久化状态的 Agent 架构](assets/04-ai-system-architecture/04-agent-architecture.svg)

*图 4：具有工具执行与持久化状态的 Agent 架构*

Agent 编排器负责组织模型调用、任务规划、工具执行及结果反馈。RAG 可以作为 Agent 的一种知识检索工具，而 MCP 可以作为连接外部工具和数据源的标准化协议。

需要注意，Function Calling 是模型提出工具调用请求的机制，MCP 是应用连接外部能力的协议，两者均不等同于 Agent 本身。

Agent 架构适用于复杂任务自动化、数据分析助手、故障诊断、跨系统业务操作等需要动态决策和多步骤执行的场景。

### 3.4 三种架构的选型

| 对比维度 | 基础 LLM 应用 | RAG 应用 | Agent 应用 |
|---|---|---|---|
| 核心能力 | 内容理解与生成 | 基于外部知识回答 | 动态决策与任务执行 |
| 知识检索 | 可选 | 核心能力 | 按需使用 |
| 外部工具 | 可选 | 可选 | 通常需要 |
| 执行流程 | 简单或固定 | 通常固定 | 动态或混合 |
| 状态管理 | 较简单 | 中等 | 较复杂 |
| 响应延迟 | 通常较低 | 增加检索耗时 | 随执行步骤变化 |
| 成本可控性 | 较高 | 较高 | 相对较低 |
| 开发维护难度 | 较低 | 中等 | 较高 |

**架构选型的基本原则是使用能够满足需求的最简单方案。** 能够通过直接模型调用解决的问题，不必引入 RAG；能够通过固定工作流解决的问题，不必引入高度自主的 Agent；单 Agent 能够完成的任务，也不必采用多智能体架构。

## 4. 端到端数据流设计

系统架构不仅需要说明有哪些组件，还需要说明数据如何在组件之间传递。

### 4.1 用户问答与流式响应

以支持 RAG 的 AI 对话应用为例，一次用户问答的完整流程如下。

![RAG 问答系统端到端调用时序](assets/04-ai-system-architecture/05-rag-request-sequence.svg)

*图 5：RAG 问答系统端到端调用时序*

其中，后端应当承担模型事件转换的职责，将不同模型供应商或 Agent 框架产生的事件转换成稳定的应用事件协议，再由前端统一消费。

例如，可以定义以下业务事件：

| 事件 | 作用 |
|---|---|
| `run.started` | 开始一次运行 |
| `message.delta` | 返回增量文本 |
| `citation.added` | 返回知识引用 |
| `tool.started` | 开始执行工具 |
| `tool.completed` | 工具执行完成 |
| `run.completed` | 运行成功结束 |
| `run.failed` | 运行失败 |
| `run.cancelled` | 运行已取消 |

这种设计能够避免前端与某个模型供应商或 Agent 框架过度耦合。

相关知识见 [BE-11《流式响应与实时通信》](../03-backend/11-streaming-apis.md)及 [FE-08《AI 产品交互与流式界面》](../04-frontend/08-ai-product-ui.md)。

### 4.2 文档上传与知识库更新

文档解析和向量化可能需要较长时间，不适合全部放在普通 HTTP 请求中同步完成。

典型的数据处理流程如下：

```text
用户上传文档
    ↓
后端保存原始文件与文档元数据
    ↓
创建后台处理任务
    ↓
消息队列 → Worker
    ↓
解析 → 切分 → Embedding → 索引写入
    ↓
更新文档状态
    ↓
知识库可检索
```

前端可以通过查询接口或流式事件获取文档处理进度。只有索引构建成功后，文档才应进入可检索状态。

文档更新和删除也应同步管理对应的索引版本，避免用户检索到过期内容或已删除文档。

### 4.3 长时间 Agent 任务

对于需要多次模型调用、外部工具执行或人工审批的 Agent 任务，建议将任务生命周期与 HTTP 连接生命周期分离。

```text
前端提交任务 → API 创建 Run → 消息队列
                                  ↓
                              Agent Worker
                                  ↓
                         模型 / RAG / 工具执行
                                  ↓
                         状态、事件、检查点持久化
                                  ↓
                      前端查询状态或订阅流式事件
```

这种设计允许用户关闭页面后任务继续执行，也有利于实现断线恢复、失败重试和人工审批。

但这些能力并不是消息队列自动提供的，还需要持久化状态、事件回放和任务恢复机制共同支持。

### 4.4 通信方式选择

| 通信方式 | 适用场景 |
|---|---|
| HTTP REST | 用户管理、会话查询、业务 CRUD |
| SSE / Fetch Streaming | AI 文本生成、任务进度、工具状态 |
| WebSocket | 持续双向交互、实时语音等 |
| 消息队列 | 文档处理、后台 Agent 任务、批量计算 |
| MCP | AI 应用访问标准化的外部工具与资源 |

这里需要区分：HTTP、SSE、WebSocket 是通信协议或机制，消息队列是异步任务与消息传递基础设施，而 MCP 是面向 AI 能力集成的应用层协议。

## 5. 会话管理与数据架构

### 5.1 AI 应用的核心业务对象

AI 对话系统通常至少需要管理会话（Conversation）、消息（Message）和运行（Run）三个核心对象。

![AI 应用核心业务对象关系示意](assets/04-ai-system-architecture/06-business-entities.svg)

*图 6：AI 应用核心业务对象关系示意*

| 业务对象 | 主要信息 |
|---|---|
| User | 用户身份、角色及所属租户 |
| Conversation | 会话标题、所属用户、创建时间 |
| Message | 消息角色、内容、引用、附件 |
| Run | 执行状态、模型、耗时、错误、Token 用量 |
| Tool Execution | 工具名称、输入、结果、执行状态 |
| Document | 文件地址、文档权限、索引状态 |
| Chunk | 文档片段、向量、来源元数据 |

其中，Message 和 Run 应当分开建模。一次 Run 可能包含多次模型调用、多个工具执行步骤，并产生一条或多条消息。

分离设计有利于实现重新生成、取消任务、执行过程追踪和异常恢复。

### 5.2 运行生命周期

AI 任务应当具有明确的业务状态，而不能仅根据 HTTP 请求是否结束判断任务是否完成。

![AI 运行生命周期的简化状态转换](assets/04-ai-system-architecture/07-run-lifecycle.svg)

*图 7：AI 运行生命周期的简化状态转换*

这是一个简化的状态模型。实际系统还需要考虑待执行任务取消、审批拒绝、取消过程中的状态竞争等情况。

需要特别注意，关闭浏览器连接不一定意味着后台任务已经停止。系统应明确区分网络连接状态和实际任务状态。

### 5.3 数据存储选型

不同类型的数据具有不同的持久化、查询和访问要求。

| 数据类型 | 推荐存储 | 设计考虑 |
|---|---|---|
| 用户与业务数据 | PostgreSQL | 事务、权限、关系查询 |
| 历史会话与消息 | PostgreSQL | 持久化、分页、历史查询 |
| Run 与任务记录 | PostgreSQL | 运行状态、审计、恢复 |
| 临时缓存 | Redis | 高频访问、过期机制 |
| Agent Checkpoint | 持久化检查点存储 | 工作流恢复 |
| 原始文档与附件 | 文件系统、对象存储 | 文件访问、持久化 |
| 文档向量索引 | pgvector | 相似度检索、元数据过滤 |
| 长期记忆 | 数据库或向量存储 | 按需保存与检索 |
| 运行日志与指标 | 专用观测系统 | 故障分析与监控 |

应当明确各类数据的事实来源（Source of Truth）。例如，PostgreSQL 中的运行记录可以作为任务业务状态的权威来源，Redis 则用于临时加速和协调。

向量索引属于基于文档构建的派生数据，原则上应当能够根据原始文档及相关版本信息重新构建。

### 5.4 会话历史、记忆与上下文

这三个概念在系统设计中容易混淆。

| 概念 | 系统职责 |
|---|---|
| 会话历史（History） | 保存用户与 AI 的历史交互 |
| 记忆（Memory） | 保存值得在后续任务中复用的信息 |
| 上下文（Context） | 本次模型调用实际使用的信息 |
| 检查点（Checkpoint） | 保存可供任务恢复的工作流状态 |

系统可以保存完整的历史会话，但每次模型调用只选择当前任务所需的信息，避免上下文无限增长。

对于有状态 Agent，可以使用持久化检查点管理单个工作流线程的状态，并通过独立存储管理跨会话记忆。参见 [LangGraph — Persistence](https://docs.langchain.com/oss/python/langgraph/persistence)。

详细机制见 [AG-04《状态、检查点与记忆》](../07-agent/04-state-and-memory.md)及 [LM-08《Context Engineering》](../05-llm/08-context-engineering.md)。

## 6. 系统部署与架构演进

### 6.1 推荐的初始部署架构

对于个人开发、小型团队及中小规模 AI 应用，可以优先采用模块化单体与后台 Worker 相结合的架构。

![AI 全栈应用的单服务器容器化部署示例](assets/04-ai-system-architecture/08-deployment-architecture.svg)

*图 8：AI 全栈应用的单服务器容器化部署示例*

在这种架构中，后端内部仍然可以划分用户、会话、RAG、Agent、模型适配等独立模块，但不需要将每个模块都部署为独立微服务。

Docker Compose 可以用于单服务器上的多容器部署。参见 [Docker — Use Compose in Production](https://docs.docker.com/compose/how-tos/production/)。生产环境还需要考虑 HTTPS、持久化存储、备份、密钥管理及健康检查。单服务器部署本身并不具备跨服务器高可用能力。

### 6.2 模块化单体与微服务选型

| 对比维度 | 模块化单体 | 微服务 |
|---|---|---|
| 部署复杂度 | 较低 | 较高 |
| 模块通信 | 进程内调用为主 | 网络调用为主 |
| 故障隔离 | 相对有限 | 可以独立隔离 |
| 扩展方式 | 整体扩展为主 | 按服务独立扩展 |
| 运维成本 | 较低 | 较高 |
| 适用场景 | 早期产品、小型团队 | 大规模应用、多团队协作 |

AI 系统并不一定需要微服务架构。当不同组件具有明显不同的资源需求、故障风险或扩展需求时，再考虑独立部署。

例如，文档处理 Worker、GPU 模型推理服务、长时间运行的 Agent 服务，通常比普通业务模块更值得优先考虑独立部署。

相关知识见 [SYS-03《分布式系统与微服务》](03-distributed-systems.md)。

### 6.3 云端模型与本地模型选型

| 对比维度 | 云端模型 API | 本地或私有化部署 |
|---|---|---|
| 接入难度 | 较低 | 较高 |
| GPU 资源管理 | 由供应商负责 | 自行管理或租用 |
| 成本模式 | 通常按用量计费 | 硬件、算力及运维成本 |
| 数据控制 | 受供应商政策与部署方式影响 | 自主控制能力较强 |
| 模型能力 | 可直接使用供应商提供的模型 | 取决于模型选择与硬件 |
| 适用场景 | 快速开发、弹性需求 | 私有数据、离线及特殊部署需求 |

建议在 AI 应用与模型供应商之间设置统一的模型适配接口，使业务代码不必直接依赖某一家模型的请求、响应及事件格式。

随着系统规模增长，可以进一步引入独立的模型网关（Model Gateway），统一处理多模型路由、配额、用量统计及故障回退。

## 7. AI 全栈系统的质量保障

### 7.1 性能与可靠性

AI 系统的性能瓶颈往往不在普通 Web API，而在模型推理、知识检索、长任务和外部工具调用。

| 常见问题 | 架构层面的处理方式 |
|---|---|
| 模型响应时间过长 | 流式输出、上下文优化、合理选择模型 |
| 模型 API 限流 | 并发控制、排队、有限重试 |
| 模型服务不可用 | 超时、熔断、备用模型 |
| 文档处理影响在线问答 | 后台 Worker、资源隔离 |
| Agent 执行时间过长 | 步数限制、时间预算、任务取消 |
| 重复执行工具 | 幂等设计、执行记录、状态核对 |
| 服务重启导致任务中断 | 持久化状态、检查点与恢复 |
| 客户端断线 | 事件保留、回放及状态查询 |

流式输出主要改善用户的感知延迟，并不意味着模型的总生成时间一定缩短。减少不必要的模型调用、控制生成长度和合理并行处理，才是降低整体延迟的重要方法。参见 [OpenAI — Latency Optimization](https://developers.openai.com/api/docs/guides/latency-optimization)。

详细机制见 [SYS-02《系统可靠性与性能设计》](02-reliability-and-performance.md)。

### 7.2 安全与信任边界

AI 系统的安全设计应建立在一个基本原则之上：**模型输出属于不可信数据，不能直接获得系统执行权限。**

![AI 工具执行的信任边界](assets/04-ai-system-architecture/09-trust-boundary.svg)

*图 9：AI 工具执行的信任边界*

系统需要在不同层级实施相应的安全措施。

| 系统层级 | 安全设计 |
|---|---|
| 前端 | 安全渲染、禁止暴露模型密钥 |
| 后端 | 身份认证、授权、请求验证、租户隔离 |
| RAG | 文档访问权限、检索过滤、数据隔离 |
| LLM | 提示词注入防御、敏感数据保护 |
| Agent | 最小工具权限、参数验证、执行预算 |
| 工具服务 | 高风险操作审批、执行审计 |
| 基础设施 | 网络隔离、密钥管理、依赖安全 |

尤其需要注意，RAG 检索权限应在相关文档进入模型上下文之前得到有效控制，而不是仅依赖提示词要求模型不要泄露信息。

详细知识见 [EN-04《AI 应用安全》](../08-engineering/04-ai-security.md)及 [AG-07《Agent Harness 与人机协同》](../07-agent/07-agent-harness.md)。

### 7.3 可观测性

AI 应用需要能够追踪一次用户请求所涉及的完整调用链。

```text
用户请求 Trace
├── API 请求处理
├── 会话上下文读取
├── RAG 检索
│   ├── 向量检索
│   └── 重排序
├── LLM 调用
├── Tool Execution
└── 结果保存与返回
```

可观测性系统通常结合日志（Logs）、指标（Metrics）和调用链追踪（Tracing）定位系统问题。OpenTelemetry 可以作为通用遥测数据采集与传输体系。参见 [OpenTelemetry — Signals](https://opentelemetry.io/docs/concepts/signals/)。

重点关注以下指标：

| 观测对象 | 核心指标 |
|---|---|
| Web API | 请求量、错误率、P95 延迟 |
| LLM | TTFT、生成速度、Token 用量、调用成本 |
| RAG | 检索耗时、返回结果数量 |
| Agent | 执行步数、工具成功率、任务耗时 |
| 消息队列 | 队列长度、任务等待时间 |
| 基础设施 | CPU、内存、GPU、数据库连接数 |

通过 `request_id`、`trace_id`、`run_id` 等关联标识，可以将 API 请求、模型调用和 Agent 执行记录联系起来。

详细知识见 [EN-02《日志、监控与可观测性》](../08-engineering/02-observability.md)。

### 7.4 软件测试与 AI 评测

传统软件测试和 AI 效果评测需要结合使用，不能相互替代。

| 质量保障对象 | 主要检查内容 |
|---|---|
| 前后端 | 接口、交互、业务逻辑 |
| 数据库 | 数据正确性、事务、权限 |
| LLM | 回答正确性、结构化输出、幻觉 |
| RAG | 检索召回率、忠实度、引用正确性 |
| Agent | 任务成功率、工具选择、参数正确率 |
| 完整系统 | 端到端任务质量、延迟、成本与安全 |

当模型、Prompt、Embedding、检索策略或 Agent 工作流发生变化时，应当进行相应的回归评测，避免局部优化导致整体效果下降。

## 8. AI 系统的质量、延迟与成本权衡

AI 全栈系统设计需要同时关注三个重要目标：回答或任务质量、响应延迟、运行成本。

![AI 系统的质量、延迟与成本设计目标](assets/04-ai-system-architecture/10-quality-latency-cost.svg)

*图 10：AI 系统的质量、延迟与成本设计目标*

例如，更强的模型、更长的上下文、更多检索结果以及多轮 Agent 执行可能改善任务质量，但也可能增加延迟和运行成本，且不保证效果一定提升。

| 优化策略 | 主要收益 | 潜在代价 |
|---|---|---|
| 使用更强的模型 | 可能提高复杂任务质量 | 成本与延迟增加 |
| 增加检索候选数量 | 可能提高召回率 | 检索与处理开销增加 |
| 引入 Reranker | 可能提高证据相关性 | 增加处理环节 |
| 压缩上下文 | 降低 Token 成本 | 可能丢失重要信息 |
| 模型路由 | 降低平均调用成本 | 增加路由复杂度 |
| 缓存 | 减少重复计算 | 数据过期与权限隔离问题 |
| 并行工具调用 | 缩短独立任务的执行时间 | 并发资源消耗增加 |
| 限制 Agent 步数 | 控制执行成本 | 可能降低复杂任务成功率 |

### 8.1 模型调用成本

假设某个模型分别按照输入和输出 Token 计费，则单次调用的基本 Token 成本为：

$$
C=\frac{T_{\mathrm{in}}}{10^6}P_{\mathrm{in}}
+\frac{T_{\mathrm{out}}}{10^6}P_{\mathrm{out}}
$$

其中：

- $T_{\mathrm{in}}$、$T_{\mathrm{out}}$：输入与输出 Token 数量。
- $P_{\mathrm{in}}$、$P_{\mathrm{out}}$：每百万输入与输出 Token 的价格。

对于 Agent 任务，完整成本还包括多次模型调用、Embedding、重排序、外部工具以及基础设施成本。

$$
C_{\mathrm{task}}=
\sum_{i=1}^{n}C_{\mathrm{LLM},i}
+C_{\mathrm{retrieval}}
+C_{\mathrm{tools}}
+C_{\mathrm{infra}}
$$

实际供应商还可能采用缓存 Token、推理 Token、工具调用等不同计费规则，需要根据具体价格体系计算。

因此，Agent 系统不应只限制单次模型输出长度，还应限制整个任务的模型调用次数、Token 总量及执行时间。

## 9. 面向业务需求的架构设计方法

在实际工作和系统设计面试中，可以按照以下顺序分析一个 AI 应用的架构。

![从需求分析到架构优化的 AI 应用设计流程](assets/04-ai-system-architecture/11-design-process.svg)

以企业 AI 助手为例，假设系统需要支持知识库问答、文档上传、历史会话、业务数据查询和自动报告生成，则可以进行以下架构选型。

| 业务需求 | 架构设计 |
|---|---|
| AI 对话界面 | React + TypeScript |
| 用户管理与业务接口 | FastAPI |
| 文档上传与解析 | 文件存储 + 后台 Worker |
| 企业知识问答 | RAG + pgvector |
| 多步骤报告生成 | 固定 Workflow 或 LangGraph Agent |
| 外部业务系统接入 | REST API / MCP |
| 历史会话与任务状态 | PostgreSQL |
| 缓存与任务协调 | Redis |
| 实时回答与执行进度 | SSE / Fetch Streaming |
| 系统部署 | Docker Compose |
| 质量保障 | 软件测试、RAG 与 Agent 评测 |

其中，普通知识问答采用固定 RAG 流程即可；只有当报告生成需要动态选择数据源、调用多个工具并根据中间结果调整执行过程时，才需要引入 Agent。

这种按功能选择不同 AI 执行模式的混合架构，通常比将所有请求都交给同一个 Agent 更容易控制质量、延迟和成本。

## 10. 核心技术栈与学习重点

对于 AI 全栈开发岗位，建议围绕以下技术建立完整的架构认知。

| 技术领域 | 推荐技术 | 掌握要求 |
|---|---|---|
| 前端 | React、TypeScript | 掌握 AI 产品交互与数据流 |
| 后端 | Python、FastAPI | 掌握业务接口与服务集成 |
| 数据库 | PostgreSQL、Redis | 掌握数据归属与存储选型 |
| 大模型 | LLM API、SDK | 掌握模型接入与调用链路 |
| 知识检索 | RAG、pgvector | 掌握在线与离线架构 |
| 智能体 | LangGraph | 掌握任务执行与状态管理 |
| 工具集成 | MCP、REST API | 掌握外部能力接入 |
| 工程部署 | Docker、Compose | 掌握多服务部署架构 |
| 可观测性 | Logging、OpenTelemetry | 理解完整调用链与故障定位 |
| 系统设计 | 模块化、异步任务、可靠性 | 掌握架构选型与工程权衡 |

现阶段不需要深入研究 Service Mesh、大规模 Kubernetes 集群、GPU 集群调度、分布式模型训练和复杂的多地域容灾架构。这些内容更偏向基础设施及高级架构岗位，可以根据后续工作需求进一步学习。

## 11. 知识自检

### SYS-04 知识掌握进度

**系统架构**

- [ ] 能够独立绘制 AI 全栈系统的总体架构图。
- [ ] 能够解释前端、后端、模型、RAG、Agent 与 MCP 的职责。
- [ ] 能够根据业务需求选择基础 LLM、RAG、Workflow 或 Agent 架构。

**数据流与状态**

- [ ] 能够解释一次 AI 问答的完整端到端调用链。
- [ ] 能够解释文档入库为什么适合使用后台任务。
- [ ] 能够区分 Conversation、Message、Run 和 Checkpoint。
- [ ] 能够解释 PostgreSQL、Redis、向量数据库及文件存储的分工。
- [ ] 能够说明流式响应、任务取消和断线恢复之间的关系。

**工程与架构选型**

- [ ] 能够设计基于 FastAPI、Worker 与 Docker Compose 的部署架构。
- [ ] 能够解释何时需要拆分独立服务，而不是盲目采用微服务。
- [ ] 能够说明 AI 应用的权限控制与工具执行信任边界。
- [ ] 能够从系统调用链定位模型、RAG 和 Agent 的故障。
- [ ] 能够分析 AI 系统在质量、延迟与成本之间的权衡。

## 参考资料

| 参考资料 | 主要内容 |
|---|---|
| [Microsoft — AI Architecture Pattern](https://learn.microsoft.com/en-us/azure/well-architected/ai/architecture-pattern) | AI 应用总体架构与组件职责 |
| [Microsoft — RAG Solution Design](https://learn.microsoft.com/en-us/azure/architecture/ai-ml/guide/rag/rag-solution-design-and-evaluation-guide) | RAG 系统设计与数据链路 |
| [OpenAI — Latency Optimization](https://developers.openai.com/api/docs/guides/latency-optimization) | 模型调用与延迟优化 |
| [LangGraph — Persistence](https://docs.langchain.com/oss/python/langgraph/persistence) | 智能体状态持久化 |
| [Model Context Protocol](https://modelcontextprotocol.io/) | AI 应用外部能力集成 |
| [Docker — Use Compose in Production](https://docs.docker.com/compose/how-tos/production/) | 多容器应用部署 |
| [OpenTelemetry — Signals](https://opentelemetry.io/docs/concepts/signals/) | 系统可观测性 |
