# AI 全栈开发知识库（AI Fullstack Handbook）

面向 AI 全栈开发、大模型应用开发、AI Agent 开发及工业 AI 应用岗位的系统化技术知识库，重点讲解核心概念、技术原理、运行机制及工程应用。

**在线交互式知识库 V1.0** 支持教程阅读、全文搜索、学习进度、划词收藏与对应 Markdown 笔记、阅读历史与断点续读、JSON 备份、Markdown 笔记导出及可选 GitHub 私有仓库跨设备同步。默认无需登录，公共 Markdown 不存储个人实际学习数据。

**[访问在线知识库](https://dxlcf.github.io/ai-fullstack-handbook/)** · [用户使用指南](website/user-guide.md)

## 1. 知识体系

| 知识模块 | 主要内容 |
| --- | --- |
| [01. 计算机与开发基础](docs/01-foundations/) | 计算机系统、操作系统、网络、数据结构、算法及开发工具 |
| [02. Python 与软件开发](docs/02-python/) | Python 进阶机制（重构过渡期） |
| [03. 数据库与数据存储](docs/03-data/) | 关系数据库、缓存、向量数据库及数据检索 |
| [04. 后端开发](docs/04-backend/) | 编程基础与抽象机制、对象模型与类型系统、开发环境与依赖管理、并发与异步编程、API 设计、Web 服务、认证授权、后台任务与后端架构 |
| [05. 前端开发](docs/05-frontend/) | Web 基础、TypeScript、React 与 AI 产品交互 |
| [06. 大模型与 LLM 应用开发](docs/06-llm/) | 大模型原理、模型调用、提示词工程、上下文工程与模型评测 |
| [07. 检索增强生成（RAG）](docs/07-rag/) | 文档处理、知识检索、重排序、可信生成与系统评测 |
| [08. AI Agent、MCP 与智能体工程](docs/08-agent/) | 智能体原理、任务规划、工具调用、状态管理与智能体框架 |
| [09. 工程化、部署与安全](docs/09-engineering/) | 软件测试、容器化、持续集成、可观测性与安全防护 |
| [10. 系统设计与架构](docs/10-system-design/) | 应用架构、系统可靠性、分布式系统与 AI 系统设计 |
| [11. 智能制造与工业 AI](docs/11-industrial-ai/) | 工业数据、算法服务、工业智能体与行业应用架构 |

## 2. 知识索引

点击对应知识模块展开专题目录，点击专题名称阅读完整文档。

<details>
<summary><b>01. 计算机与开发基础</b></summary>

| 编号 | 知识专题 | 优先级 | 内容简介 |
| --- | --- | --- | --- |
| CS-01 | [计算机系统基础](docs/01-foundations/01-computer-systems.md) | P0 | 计算机组成、CPU、内存、数据表示、程序执行与 I/O 机制。 |
| CS-02 | [操作系统原理](docs/01-foundations/02-operating-systems.md) | P0 | 进程、线程、调度、虚拟内存、文件系统、系统调用与并发同步。 |
| CS-03 | [计算机网络](docs/01-foundations/03-computer-networks.md) | P0 | 网络分层、IP、DNS、TCP/UDP、连接管理及网络性能。 |
| CS-04 | [Web 通信协议](docs/01-foundations/04-web-protocols.md) | P0 | HTTP、HTTPS、TLS、Cookie、SSE 与 WebSocket 的通信机制。 |
| CS-05 | [数据结构](docs/01-foundations/05-data-structures.md) | P0 | 数组、链表、栈、队列、哈希表、树、堆、图及复杂度分析。 |
| CS-06 | [常用算法与问题求解](docs/01-foundations/06-algorithms.md) | P0 | 排序、查找、递归、回溯、搜索、贪心与动态规划。 |
| CS-07 | [Git 与版本控制](docs/01-foundations/07-git.md) | P0 | Git 工作区、提交、分支、合并、变基、冲突处理与远程协作。 |
| CS-08 | [Linux 与 Shell](docs/01-foundations/08-linux-shell.md) | P0 | Linux 文件系统、权限、进程管理、Shell 命令与脚本编写。 |

</details>

<details>
<summary><b>02. Python 与软件开发</b></summary>

| 编号 | 知识专题 | 优先级 | 内容简介 |
| --- | --- | --- | --- |
| PY-03 | [Python 进阶机制](docs/02-python/03-advanced-python.md) | P0 | 迭代器、生成器、闭包、装饰器、上下文管理器与资源管理（重构过渡期保留，原 ID 不变）。 |

</details>

<details>
<summary><b>03. 数据库与数据存储</b></summary>

| 编号 | 知识专题 | 优先级 | 内容简介 |
| --- | --- | --- | --- |
| DB-01 | [关系数据库与 SQL](docs/03-data/01-relational-model-and-sql.md) | P0 | 关系模型、数据库设计、约束、SQL 查询、连接、聚合与窗口函数。 |
| DB-02 | [PostgreSQL 与数据库原理](docs/03-data/02-postgresql.md) | P0 | PostgreSQL 数据建模、索引、执行计划、事务、MVCC 与锁机制。 |
| DB-03 | [Redis 与缓存](docs/03-data/03-redis.md) | P0 | Redis 数据结构、持久化、过期机制、缓存策略与常见缓存问题。 |
| DB-04 | [文件与对象存储](docs/03-data/04-file-and-object-storage.md) | P1 | 文件元数据、对象存储、上传下载、签名 URL 与生命周期管理。 |
| DB-05 | [向量索引与 pgvector](docs/03-data/05-vector-storage-and-pgvector.md) | P0 | 向量存储、近似最近邻搜索、HNSW、IVF 类索引与 pgvector。 |
| DB-06 | [全文搜索与专用向量检索服务](docs/03-data/06-search-engines.md) | P1 | 倒排索引、Elasticsearch、OpenSearch 及专用向量数据库选型。 |
| DB-07 | [MySQL 与关系型数据库选型](docs/03-data/07-mysql.md) | P1 | MySQL 的主要机制及其与 PostgreSQL 的技术差异与选型。 |
| DB-08 | [文档数据库与图数据库](docs/03-data/08-document-and-graph-databases.md) | P2 | MongoDB 文档模型、Neo4j 图模型及非关系型数据库的适用场景。 |

</details>

<details>
<summary><b>04. 后端开发</b></summary>

| 编号 | 知识专题 | 优先级 | 内容简介 |
| --- | --- | --- | --- |
| PY-01 | [编程基础与抽象机制](docs/04-backend/01-programming-fundamentals.md) | P0 | 数据表示、函数、作用域、高阶函数、闭包、装饰器、迭代器、生成器及异常与资源管理。 |
| PY-02 | [对象模型与类型系统](docs/04-backend/02-objects-and-typing.md) | P0 | 类与实例、面向对象设计、数据类、类型注解、泛型、Protocol 与静态类型检查。 |
| PY-05 | [开发环境与依赖管理](docs/04-backend/03-environment-and-dependencies.md) | P0 | Python 运行环境、虚拟环境、依赖解析与锁定、uv、包构建与安装、运行配置及开发工具链。 |
| PY-04 | [并发与异步编程](docs/04-backend/04-concurrency.md) | P0 | GIL、线程池、进程池、协程、asyncio、结构化并发、并发控制与异步资源管理。 |
| BE-01 | [RESTful API 与接口设计](docs/04-backend/01-api-design.md) | P0 | REST 资源建模、请求响应契约、错误处理、分页检索、幂等与并发控制、AI 任务接口、OpenAPI 及版本演进。 |
| BE-02 | [数据建模与数据验证](docs/04-backend/02-pydantic.md) | P0 | 数据契约、Pydantic 模型、字段与关联约束、运行时验证、复杂数据结构、序列化、JSON Schema 及 AI 数据边界。 |
| BE-03 | [Web 服务开发](docs/04-backend/03-fastapi.md) | P0 | ASGI、路由、请求响应、依赖注入、中间件、异常处理、资源生命周期与多 Worker。 |
| BE-04 | [数据访问与事务管理](docs/04-backend/04-orm-and-migrations.md) | P0 | 数据访问抽象、ORM、Engine、Session、连接池、事务边界、异步访问、查询性能与 Alembic 迁移。 |
| BE-05 | [认证、授权与会话管理](docs/04-backend/05-authentication-and-authorization.md) | P0 | 身份认证、Session、JWT、OAuth、OIDC、RBAC 与租户隔离。 |
| BE-06 | [后台任务与消息队列](docs/04-backend/06-background-jobs.md) | P0 | 后台执行模型、消息队列、投递与确认、业务任务状态、执行租约、幂等、可靠投递及 Celery。 |
| BE-07 | [流式响应与实时通信](docs/04-backend/07-streaming-apis.md) | P0 | ASGI 流式响应、SSE、WebSocket、AI 事件契约、连接生命周期、事件持久化与断线恢复、背压及工程可靠性。 |
| BE-08 | [后端应用架构](docs/04-backend/08-backend-architecture.md) | P1 | 分层架构、领域建模、依赖倒置、端口与适配器、业务模块边界、Agent Runtime 与业务后端协作及架构演进。 |

</details>

<details>
<summary><b>05. 前端开发</b></summary>

| 编号 | 知识专题 | 优先级 | 内容简介 |
| --- | --- | --- | --- |
| FE-01 | [HTML 与 CSS](docs/05-frontend/01-html-css.md) | P0 | 网页结构、语义化标签、表单、盒模型、Flexbox、Grid 与响应式布局。 |
| FE-02 | [JavaScript 语言与异步机制](docs/05-frontend/02-javascript.md) | P0 | JavaScript 对象、闭包、原型、模块、Promise 与事件循环。 |
| FE-03 | [TypeScript 类型系统](docs/05-frontend/03-typescript.md) | P0 | 类型定义、接口、联合类型、类型收窄、泛型与类型推断。 |
| FE-04 | [浏览器与 Web API](docs/05-frontend/04-browser-and-web-api.md) | P0 | 浏览器渲染、DOM、Fetch、同源策略、CORS、存储与缓存。 |
| FE-05 | [React 核心机制](docs/05-frontend/05-react.md) | P0 | React 组件、JSX、Props、State、Hooks、渲染与组件组合。 |
| FE-06 | [前端应用组织与状态管理](docs/05-frontend/06-frontend-application.md) | P0 | 应用路由、组件组织、状态管理、请求缓存与登录状态。 |
| FE-07 | [前端工具链与样式工程](docs/05-frontend/07-frontend-toolchain.md) | P0 | Node.js、包管理器、Vite、构建工具、Tailwind CSS 与组件库。 |
| FE-08 | [AI 产品交互与流式界面](docs/05-frontend/08-ai-product-ui.md) | P0 | AI 对话界面、消息管理、流式渲染、文件上传、引用与工具状态展示。 |
| FE-09 | [数据可视化与 ECharts](docs/05-frontend/09-data-visualization.md) | P1 | 图表选型、时序数据、交互式可视化、数据更新与工业看板。 |
| FE-10 | [Next.js 与渲染架构](docs/05-frontend/10-nextjs.md) | P1 | CSR、SSR、SSG、Next.js 路由、服务端组件与渲染架构选型。 |

</details>

<details>
<summary><b>06. 大模型与 LLM 应用开发</b></summary>

| 编号 | 知识专题 | 优先级 | 内容简介 |
| --- | --- | --- | --- |
| LM-01 | [机器学习与深度学习知识衔接](docs/06-llm/01-ml-dl-foundations.md) | P0 | 张量、数学基础、机器学习、损失函数、梯度与神经网络基础。 |
| LM-02 | [Transformer 与大语言模型原理](docs/06-llm/02-transformer-and-llm.md) | P0 | Token、位置编码、Attention、Transformer、预训练与自回归机制。 |
| LM-03 | [文本生成与模型推理](docs/06-llm/03-generation-and-inference.md) | P0 | 自回归生成、采样策略、推理参数、KV Cache、幻觉与非确定性。 |
| LM-04 | [模型 API 与 SDK](docs/06-llm/04-model-apis-and-sdks.md) | P0 | 大模型 API、消息结构、SDK、流式调用、Token 用量与异常处理。 |
| LM-05 | [Prompt Engineering](docs/06-llm/05-prompt-engineering.md) | P0 | 提示词设计、任务指令、Few-shot、输出约束与提示词优化。 |
| LM-06 | [结构化输出与 Function Calling](docs/06-llm/06-structured-output-and-tool-calling.md) | P0 | JSON Schema、结构化响应、工具定义、函数调用与结果回传。 |
| LM-07 | [Embedding 与语义相似度](docs/06-llm/07-embeddings.md) | P0 | 向量表示、Embedding 模型、余弦相似度、距离度量与模型选型。 |
| LM-08 | [Context Engineering](docs/06-llm/08-context-engineering.md) | P0 | 上下文来源、动态构建、信息选择、压缩、截断与预算管理。 |
| LM-09 | [多模态模型应用](docs/06-llm/09-multimodal-models.md) | P1 | 视觉语言模型、图像与文档理解、OCR 及多模态应用选型。 |
| LM-10 | [大模型应用评测基础](docs/06-llm/10-llm-evaluation.md) | P0 | 评测数据集、人工与自动评测、LLM-as-a-Judge、质量与成本指标。 |
| LM-11 | [模型网关与模型路由](docs/06-llm/11-model-gateway.md) | P1 | 统一模型接口、供应商适配、模型路由、故障回退与成本管理。 |
| LM-12 | [模型训练与微调概览](docs/06-llm/12-training-and-finetuning.md) | P2 | 模型预训练、SFT、LoRA、PEFT、偏好对齐及微调与 RAG 的取舍。 |

</details>

<details>
<summary><b>07. 检索增强生成（RAG）</b></summary>

| 编号 | 知识专题 | 优先级 | 内容简介 |
| --- | --- | --- | --- |
| RAG-01 | [RAG 原理与系统架构](docs/07-rag/01-rag-architecture.md) | P0 | RAG 基本原理、离线索引、在线查询、系统组成与适用边界。 |
| RAG-02 | [文档解析、切分与索引构建](docs/07-rag/02-document-ingestion.md) | P0 | 文档解析、清洗、Chunk 策略、元数据、向量化及索引更新。 |
| RAG-03 | [检索策略与查询改写](docs/07-rag/03-retrieval-and-query.md) | P0 | 稠密检索、稀疏检索、BM25、查询改写、混合检索与结果融合。 |
| RAG-04 | [重排序与相关性优化](docs/07-rag/04-reranking.md) | P0 | 双塔模型、交叉编码器、Reranker、相关性评分及质量与延迟权衡。 |
| RAG-05 | [上下文构建与可信回答](docs/07-rag/05-grounded-generation.md) | P0 | 证据选择、上下文组装、引用溯源、拒答与冲突证据处理。 |
| RAG-06 | [RAG 评测与故障分析](docs/07-rag/06-rag-evaluation.md) | P0 | 检索与生成评测、召回率、相关性、忠实度及失败归因。 |
| RAG-07 | [高级 RAG 架构](docs/07-rag/07-advanced-rag.md) | P2 | 多跳检索、层次检索、GraphRAG、Agentic RAG 与高级架构选型。 |

</details>

<details>
<summary><b>08. AI Agent、MCP 与智能体工程</b></summary>

| 编号 | 知识专题 | 优先级 | 内容简介 |
| --- | --- | --- | --- |
| AG-01 | [Agent 基本原理](docs/08-agent/01-agent-fundamentals.md) | P0 | 智能体基本概念、Agent Loop、ReAct、运行机制及适用边界。 |
| AG-02 | [任务规划与工作流编排](docs/08-agent/02-planning-and-workflows.md) | P0 | 任务分解、执行计划、条件分支、循环、并行及工作流编排。 |
| AG-03 | [Agent 工具设计与执行](docs/08-agent/03-agent-tools.md) | P0 | 工具定义、参数契约、工具执行、结果处理及异常管理。 |
| AG-04 | [状态、检查点与记忆](docs/08-agent/04-state-and-memory.md) | P0 | 智能体状态、Checkpoint、长短期记忆、持久化与恢复机制。 |
| AG-05 | [LangChain 组件与抽象](docs/08-agent/05-langchain.md) | P0 | LangChain 核心组件、接口抽象、模型与工具集成及组合机制。 |
| AG-06 | [LangGraph 有状态智能体](docs/08-agent/06-langgraph.md) | P0 | 状态图、节点、边、条件路由、检查点及有状态工作流执行。 |
| AG-07 | [Agent Harness 与人机协同](docs/08-agent/07-agent-harness.md) | P0 | 智能体运行环境、权限控制、执行约束、结果验证与人工审批。 |
| AG-08 | [Model Context Protocol（MCP）](docs/08-agent/08-mcp.md) | P0 | MCP 协议架构、通信机制、工具、资源、提示词及信任边界。 |
| AG-09 | [多智能体系统](docs/08-agent/09-multi-agent.md) | P1 | 多智能体分工、任务委派、协作拓扑、共享状态及架构选型。 |
| AG-10 | [Agent 评测与故障分析](docs/08-agent/10-agent-evaluation.md) | P0 | 任务成功率、工具调用评测、执行轨迹分析、成本及异常恢复。 |
| AG-11 | [Agent Skills 与能力组织](docs/08-agent/11-agent-skills.md) | P0 | 技能规范、渐进式披露、技能选择与加载、能力组合、治理、安全及评测。 |
| AG-12 | [Agent Infra 与智能体运行平台](docs/08-agent/12-agent-infrastructure.md) | P1 | 执行隔离、持久化执行、任务调度、资源管理、运行观测、交付评价、预算停止与平台架构。 |
| AG-13 | [自进化智能体](docs/08-agent/13-self-evolving-agents.md) | P1 | 经验更新、指令与技能优化、Harness 演化、候选版本、独立评测及持续改进。 |
| AG-14 | [Agentic RL 与智能体策略学习](docs/08-agent/14-agentic-rl.md) | P2 | 交互环境、奖励设计、PPO、GRPO、GiGPO、多步策略学习、训练评测及工程体系。 |

</details>

<details>
<summary><b>09. 工程化、部署与安全</b></summary>

| 编号 | 知识专题 | 优先级 | 内容简介 |
| --- | --- | --- | --- |
| EN-01 | [软件测试与质量保障](docs/09-engineering/01-software-testing.md) | P0 | 单元测试、集成测试、契约测试、pytest、Mock 与测试策略。 |
| EN-02 | [日志、监控与可观测性](docs/09-engineering/02-observability.md) | P1 | 结构化日志、指标监控、分布式追踪、OpenTelemetry 与 AI 应用观测。 |
| EN-03 | [Web 与应用安全](docs/09-engineering/03-application-security.md) | P0 | XSS、CSRF、SQL 注入、SSRF、密钥管理、最小权限与数据隔离。 |
| EN-04 | [AI 应用安全](docs/09-engineering/04-ai-security.md) | P0 | 提示词注入、信息泄露、工具越权、模型信任边界及纵深防御。 |
| EN-05 | [Docker 与 Docker Compose](docs/09-engineering/05-docker-and-compose.md) | P0 | 镜像、容器、Dockerfile、网络、数据卷与多服务编排。 |
| EN-06 | [云服务与反向代理](docs/09-engineering/06-cloud-and-reverse-proxy.md) | P1 | 云服务器、域名、防火墙、Nginx、TLS 终止与服务部署拓扑。 |
| EN-07 | [CI/CD 与 GitHub Actions](docs/09-engineering/07-ci-cd.md) | P1 | 持续集成、持续交付、自动化测试、构建、发布与回滚。 |
| EN-08 | [开源模型推理与服务化](docs/09-engineering/08-model-serving.md) | P1 | Ollama、vLLM、模型量化、推理服务、显存管理与性能权衡。 |
| EN-09 | [Kubernetes 与容器编排概览](docs/09-engineering/09-kubernetes.md) | P2 | Pod、Deployment、Service、容器调度、存储及扩缩容机制。 |
| EN-10 | [AI 辅助开发与代码审查](docs/09-engineering/10-ai-assisted-development.md) | P1 | AI Coding、需求拆解、代码生成、重构、调试、审查与测试验证。 |

</details>

<details>
<summary><b>10. 系统设计与架构</b></summary>

| 编号 | 知识专题 | 优先级 | 内容简介 |
| --- | --- | --- | --- |
| SYS-01 | [系统设计基础与架构思维](docs/10-system-design/01-system-design-foundations.md) | P0 | 需求分析、容量估算、组件划分、数据流、接口契约与架构权衡。 |
| SYS-02 | [系统可靠性与性能设计](docs/10-system-design/02-reliability-and-performance.md) | P0 | 超时、重试、限流、熔断、负载均衡、幂等、背压与故障隔离。 |
| SYS-03 | [分布式系统与微服务](docs/10-system-design/03-distributed-systems.md) | P1 | 数据复制、分片、一致性、CAP、分布式事务与微服务架构。 |
| SYS-04 | [AI 全栈系统架构设计](docs/10-system-design/04-ai-system-architecture.md) | P1 | 前后端、模型、RAG、Agent、数据与基础设施的系统集成及架构权衡。 |

</details>

<details>
<summary><b>11. 智能制造与工业 AI</b></summary>

| 编号 | 知识专题 | 优先级 | 内容简介 |
| --- | --- | --- | --- |
| IND-01 | [工业业务系统与数据体系](docs/11-industrial-ai/01-industrial-systems-and-data.md) | P1 | MES、ERP、SCADA、PLC、工业通信协议及制造业数据体系。 |
| IND-02 | [工业算法与工具服务化](docs/11-industrial-ai/02-industrial-model-integration.md) | P1 | 故障诊断、质量预测、生产调度、工业视觉及算法服务接口设计。 |
| IND-03 | [工业知识库与工业 Agent 架构](docs/11-industrial-ai/03-industrial-ai-applications.md) | P1 | 工业知识问答、Text-to-SQL、生产分析、诊断 Agent 与制造业 Copilot 架构。 |
| IND-04 | [工业 AI 安全与治理](docs/11-industrial-ai/04-industrial-ai-governance.md) | P1 | OT/IT 安全边界、工业数据治理、操作审批、结果溯源与失效安全。 |
| IND-05 | [具身智能体与视觉语言动作模型](docs/11-industrial-ai/05-embodied-agents.md) | P2 | 具身智能、VLA、示范学习、动作块预测、闭环执行、机器人仿真与工业应用。 |

</details>

## 3. 学习说明

| 优先级 | 说明 |
| --- | --- |
| P0 | 核心知识，优先掌握。 |
| P1 | 进阶知识，根据岗位需求深入学习。 |
| P2 | 拓展知识，根据个人方向选择性学习。 |

根据已有知识基础、专题前置依赖及目标岗位安排学习顺序。各知识专题包含学习目标、核心知识、技术原理、工程应用及参考资料。

仓库编写与维护规范见 [AGENTS.md](AGENTS.md)，本地开发与部署步骤见 [网站维护说明](website/README.md)。
