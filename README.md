# AI 全栈开发知识库（AI Fullstack Handbook）

面向 AI 全栈开发、LLM 应用、Agent 开发与工业 AI 应用岗位的系统化技术知识库。从计算机基础、软件工程和 Web 全栈开发出发，深入理解大语言模型、检索增强生成（RAG）、智能体（Agent）、模型上下文协议（MCP）及其工程化与行业应用。

## 1. 建设目标与范围

本仓库以求职能力建设为导向，采用 T 型学习体系：横向具备计算机基础、前端、后端、数据库、系统设计和部署知识，纵向深入 LLM 应用、RAG、Agent 与 MCP，并将智能制造领域的算法、数据及业务系统知识转化为工业 AI 应用设计能力。

第一阶段（v0.1）以**知识点和系统化教程建设**为主，侧重原理、概念、机制、工程方法、技术选型、常见问题及能力验收。允许使用必要的短代码、伪代码、公式和示意图帮助理解，但暂不建设完整业务项目、代码模板仓库、部署演练、刷题题库或求职作品集。后续实践建设需单独确认范围，不占用现有教程的职责。

面向的主要岗位包括 AI 全栈开发工程师、AI Agent 开发工程师、大模型应用开发工程师、AI 后端开发工程师及工业 AI 应用开发工程师。智能制造是可选的行业深化方向，不是通用全栈知识的前置条件。

## 2. 主力技术栈与优先级

| 技术领域 | 首选技术与知识 | 进阶或可选方向 |
| --- | --- | --- |
| 编程与开发基础 | Python、Git、Linux、Shell、数据结构与算法、网络与 OS | 其他语言按岗位需要扩展 |
| 后端 | Python、FastAPI、Pydantic、SQLAlchemy、REST、SSE | 具体消息队列框架、服务拆分、WebSocket 选型 |
| 前端 | HTML、CSS、JavaScript、TypeScript、React、Vite、Tailwind CSS | Next.js、ECharts |
| 数据存储 | SQL、PostgreSQL、Redis、pgvector | MySQL、Elasticsearch/OpenSearch、Milvus/Qdrant、MongoDB、Neo4j |
| LLM 应用 | 模型原理、直接 API/SDK、Prompt、Context、结构化输出、Function Calling、Embedding、评测 | 多模态、模型网关、微调 |
| RAG | 文档入库、混合检索、Rerank、可信生成、评测 | 多跳、GraphRAG、Agentic RAG |
| Agent | Agent Loop、工具、规划、状态、记忆、LangChain、LangGraph、MCP、Harness、HITL、评测 | 多智能体 |
| 工程与架构 | 测试、安全、Docker/Compose、基本系统设计与可靠性 | Nginx、CI/CD、可观测性、分布式系统、Ollama/vLLM、Kubernetes |
| 行业与效率 | 工业 AI 应用设计、AI 辅助开发 | 根据目标岗位选择行业案例和工具 |

- **P0（核心）**：主路线应具备的基础和核心能力；以理解机制、解释技术取舍和能够阅读/设计相关代码为目标。
- **P1（进阶）**：在核心知识之上提升工程深度、扩大岗位适配范围，按时间和岗位选学。
- **P2（拓展）**：了解前沿或替代方案即可，非当前求职必需。

优先级是学习选择，不是知识的重要性或教程质量等级；P0 不意味着教程中每个细节都需第一遍掌握。已有科研或工程基础的读者可以通过自检跳过熟悉内容。当前不把 Java/Spring Cloud 全栈、所有前端框架、CUDA、大规模模型训练、完整强化学习或 AI Infra 深度运维纳入主路线。

## 3. 知识体系与仓库结构

目录按照稳定知识领域组织，不表示严格的学习顺序。具体顺序以教程的直接前置依赖和第 5 节学习路线为准。

```text
ai-fullstack-handbook/
├── README.md                 # 知识体系、教程规划、依赖、路线与建设状态
├── AGENTS.md                 # 教程编写、更新、验收及仓库维护规范
└── docs/                     # 规划中的教程目录（随实际教程创建）
    ├── 01-foundations/             # 计算机与开发基础
    ├── 02-python/                  # Python 与软件开发
    ├── 03-data/                    # 数据库与数据存储
    ├── 04-backend/                 # 后端开发
    ├── 05-frontend/                # 前端开发
    ├── 06-llm/                     # 大模型与 LLM 应用开发
    ├── 07-rag/                     # 检索增强生成（RAG）
    ├── 08-agent/                   # AI Agent、MCP 与智能体工程
    ├── 09-engineering/             # 工程化、部署与安全
    ├── 10-system-design/           # 系统设计与架构
    └── 11-industrial-ai/           # 智能制造与工业 AI
```

教程文件使用英文小写 kebab-case 路径，中文标题和正文；编号与 ID 用于稳定引用，而不是强制阅读顺序。每篇教程对应一个 Markdown 文件。插图资源在所属模块的 `assets/<教程文件名去掉.md>/` 下管理。仅在实际建设时创建目录与资源文件，不创建空文件或占位教程。

### 模块概览

| 模块 | 教程数 | P0 / P1 / P2 | 职责 |
| --- | ---: | --- | --- |
| `01-foundations` | 8 | 8 / 0 / 0 | 理解软件运行、通信及开发环境，为所有工程技术建立共同概念。 |
| `02-python` | 5 | 5 / 0 / 0 | 从科研脚本过渡到规范、可维护的 Python 应用程序。 |
| `03-data` | 8 | 4 / 3 / 1 | 掌握应用数据的建模、持久化、查询与检索基础设施。 |
| `04-backend` | 8 | 7 / 1 / 0 | 基于 Python 与 FastAPI，理解可维护业务服务的构建方式。 |
| `05-frontend` | 10 | 8 / 2 / 0 | 掌握浏览器、TypeScript 与 React，能够理解 AI 产品交互和数据可视化的实现。 |
| `06-llm` | 12 | 9 / 2 / 1 | 理解模型能力和限制，直接调用模型并设计稳定的输入输出契约。 |
| `07-rag` | 7 | 6 / 0 / 1 | 掌握知识入库、检索、生成和评测的完整链路及优化方法。 |
| `08-agent` | 10 | 9 / 1 / 0 | 理解智能体执行、状态、工具和协议，再学习有状态工作流框架。 |
| `09-engineering` | 10 | 4 / 5 / 1 | 建立从代码质量到服务运行、可观测性与 AI 安全的工程知识。 |
| `10-system-design` | 4 | 2 / 2 / 0 | 掌握跨组件、跨服务的工程取舍，将前后端、数据与 AI 能力组合成可靠系统。 |
| `11-industrial-ai` | 4 | 0 / 4 / 0 | 将现有领域研究能力与 AI 应用工程衔接，形成差异化知识体系。 |
| **合计** | **86** | **62 / 20 / 4** | 核心、进阶及拓展知识的统一目录。 |

## 4. 教程目录、职责和依赖

本节是仓库的教程规划与导航主索引，也是知识职责和前置依赖的唯一规划来源。

- **范围**：本教程负责系统讲解的知识。
- **边界**：明确不在本教程重复讲解或暂不深入的知识。
- **直接前置**：阅读前宜已掌握的最小必要知识，使用教程 ID 表示。无需重复列出传递依赖；参考关联不等同于前置依赖。`—` 表示没有仓库内的强制前置。
- **状态**：`规划`（尚无正式正文）、`已入库`（完整正文已提交且完成基本检查）、`待复核`（已有正文但需更新或复核）。状态仅代表知识库建设情况，不代表个人学习进度。
- **路径**：每个模块表下的路径以该模块目录为基准；只有已存在的 Markdown 文件才创建可点击的相对链接。规划中的文件以代码文本标记，避免失效链接。

依赖关系应保持有向无环；P0 不依赖 P1/P2，P1 不依赖 P2。目录顺序与实际依赖顺序可能不同，例如向量索引 DB-05 需要先掌握 LM-07，LangGraph AG-06 需要先了解 Agent Harness AG-07。对于已掌握等效知识的读者，不要求机械地逐篇重读。

### 4.1 计算机与开发基础

目录：`docs/01-foundations/`。理解软件运行、通信及开发环境，为所有工程技术建立共同概念。

| ID / 优先级 | 教程 / 文件名 | 内容职责 | 内容边界 | 直接前置 | 状态 |
| --- | --- | --- | --- | --- | --- |
| CS-01 / P0 | **[计算机系统基础](docs/01-foundations/01-computer-systems.md)** | CPU、指令、内存、存储、数据表示、程序执行过程和 I/O 概念 | 不展开操作系统调度算法及硬件电路设计 | — | 已入库 |
| CS-02 / P0 | **[操作系统原理](docs/01-foundations/02-operating-systems.md)** | 进程、线程、调度、虚拟内存、文件系统、系统调用、锁、死锁、I/O 模型 | 不讲 Python 并发 API 或 Linux 命令 | CS-01 | 已入库 |
| CS-03 / P0 | **[计算机网络](docs/01-foundations/03-computer-networks.md)** | 网络分层、IP、DNS、TCP/UDP、连接管理、端口、网络延迟 | 不讲 HTTP 语义、接口设计或框架实现 | CS-01 | 已入库 |
| CS-04 / P0 | **[Web 通信协议](docs/01-foundations/04-web-protocols.md)** | HTTP 请求响应、方法、状态码、首部、HTTPS/TLS 基本机制、Cookie、HTTP 版本、SSE 与 WebSocket 协议区别 | 不讲 REST 资源建模、认证策略或流式业务实现 | CS-03 | 已入库 |
| CS-05 / P0 | **[数据结构](docs/01-foundations/05-data-structures.md)** | 时间空间复杂度、数组、链表、栈、队列、哈希表、树、堆、图 | 不系统讲算法策略或数据库索引实现 | — | 已入库 |
| CS-06 / P0 | **[常用算法与问题求解](docs/01-foundations/06-algorithms.md)** | 排序、查找、双指针、递归、回溯、DFS/BFS、贪心、动态规划及复杂度分析 | 不组织独立刷题题库或重复数据结构定义 | CS-05 | 已入库 |
| CS-07 / P0 | **[Git 与版本控制](docs/01-foundations/07-git.md)** | 工作区、暂存区、提交、分支、合并、变基、冲突、远程协作与 PR | 不讲 CI/CD 或特定 AI 编码产品 | — | 已入库 |
| CS-08 / P0 | **[Linux 与 Shell](docs/01-foundations/08-linux-shell.md)** | 目录权限、文件与进程命令、管道、重定向、环境变量、Shell 脚本、常用网络诊断 | 不重复 OS 原理、容器或服务器部署 | CS-02、CS-03 | 已入库 |

### 4.2 Python 与软件开发

目录：`docs/02-python/`。从科研脚本过渡到规范、可维护的 Python 应用程序。

| ID / 优先级 | 教程 / 文件名 | 内容职责 | 内容边界 | 直接前置 | 状态 |
| --- | --- | --- | --- | --- | --- |
| PY-01 / P0 | **[Python 语言基础](docs/02-python/01-python-fundamentals.md)** | 基础类型、控制流、函数、参数、作用域、模块、异常处理 | 不讲复杂对象模型、类型系统与并发 | — | 已入库 |
| PY-02 / P0 | **[Python 对象模型与类型注解](docs/02-python/02-objects-and-typing.md)** | 类、继承、组合、协议、数据类、可变性、类型注解、泛型、静态检查 | 不讲 Pydantic 运行时验证或框架依赖注入 | PY-01 | 已入库 |
| PY-03 / P0 | **[Python 进阶机制](docs/02-python/03-advanced-python.md)** | 迭代器、生成器、闭包、装饰器、上下文管理器、常用标准库、资源生命周期 | 不讲异步调度和工程打包 | PY-02 | 已入库 |
| PY-04 / P0 | **[Python 并发与异步编程](docs/02-python/04-concurrency.md)** | 线程、进程、GIL 的适用版本背景、asyncio、事件循环、协程、取消、并发同步和 CPU/I/O 密集型选型 | 不讲 Web 请求生命周期、任务队列或 JS 事件循环 | PY-03、CS-02 | 已入库 |
| PY-05 / P0 | **[Python 项目工程化](docs/02-python/05-python-engineering.md)** | 虚拟环境、依赖管理、pyproject.toml、包结构、模块导入、配置入口、格式化与静态检查 | 不系统讲 pytest、部署或日志平台 | PY-02、CS-07、CS-08 | 已入库 |

### 4.3 数据库与数据存储

目录：`docs/03-data/`。掌握应用数据的建模、持久化、查询与检索基础设施。

| ID / 优先级 | 教程 / 文件名 | 内容职责 | 内容边界 | 直接前置 | 状态 |
| --- | --- | --- | --- | --- | --- |
| DB-01 / P0 | **[关系数据库与 SQL](docs/03-data/01-relational-model-and-sql.md)** | 关系模型、主外键、约束、范式、SQL、JOIN、聚合、子查询、CTE、窗口函数 | 不讲具体数据库调优或 ORM | CS-05 | 已入库 |
| DB-02 / P0 | **[PostgreSQL 与数据库原理](docs/03-data/02-postgresql.md)** | PostgreSQL 数据类型与建模、索引、执行计划、事务 ACID、隔离级别、MVCC、锁、连接管理 | 不重复 SQL 语法，不讲 ORM 或向量索引 | DB-01、CS-02 | 已入库 |
| DB-03 / P0 | **[Redis 与缓存](docs/03-data/03-redis.md)** | Redis 数据结构、TTL、持久化、缓存策略、穿透/击穿/雪崩、会话与临时状态、原子操作 | 不系统讲分布式一致性、Agent 记忆策略或任务队列协议 | DB-01、CS-03 | 已入库 |
| DB-04 / P1 | **[文件与对象存储](docs/03-data/04-file-and-object-storage.md)** | 文件元数据、对象存储、上传下载、签名 URL、生命周期、数据库与对象存储配合 | 不讲 RAG 文档解析或云厂商部署步骤 | DB-01、CS-04 | 已入库 |
| DB-05 / P0 | **[向量索引与 pgvector](docs/03-data/05-vector-storage-and-pgvector.md)** | 向量存储模型、精确检索、ANN、HNSW、IVF 类索引、pgvector 查询、索引参数与召回/延迟权衡 | 不重复 Embedding 数学基础或 RAG 检索策略 | DB-02、LM-07 | 已入库 |
| DB-06 / P1 | **[全文搜索与专用向量检索服务](docs/03-data/06-search-engines.md)** | 倒排索引、Elasticsearch/OpenSearch 基本架构、Milvus/Qdrant 等向量服务的存储与选型 | BM25 的检索评分与混合融合策略归 RAG；不遍历产品 API | DB-05 | 已入库 |
| DB-07 / P1 | **[MySQL 与关系型数据库选型](docs/03-data/07-mysql.md)** | MySQL 与 PostgreSQL 在数据类型、索引、事务、生态及适用场景方面的比较 | 不重复关系模型、SQL 语法和事务通用原理 | DB-02 | 已入库 |
| DB-08 / P2 | **[文档数据库与图数据库](docs/03-data/08-document-and-graph-databases.md)** | MongoDB 文档模型、Neo4j 图模型、查询与适用条件、与关系数据库的权衡 | 不作为主技术栈的额外完整数据库教程；不讲 GraphRAG 架构 | DB-02 | 已入库 |

### 4.4 后端开发

目录：`docs/04-backend/`。基于 Python 与 FastAPI，理解可维护业务服务的构建方式。

| ID / 优先级 | 教程 / 文件名 | 内容职责 | 内容边界 | 直接前置 | 状态 |
| --- | --- | --- | --- | --- | --- |
| BE-01 / P0 | **[RESTful API 与接口设计](docs/04-backend/01-api-design.md)** | 资源建模、请求响应契约、错误格式、分页、幂等语义、版本管理、OpenAPI 概念 | HTTP 协议基础归 CS-04；不讲 FastAPI 代码或可靠性策略实现 | CS-04 | 已入库 |
| BE-02 / P0 | **[Pydantic 与数据验证](docs/04-backend/02-pydantic.md)** | 数据模型、字段约束、验证、序列化、嵌套模型、配置模型、JSON Schema 生成 | 不重复 Python 类型理论或大模型结构化输出机制 | PY-02 | 已入库 |
| BE-03 / P0 | **[FastAPI 与 Web 服务](docs/04-backend/03-fastapi.md)** | ASGI、路由、请求响应、依赖注入、中间件、异常处理、生命周期、接口文档与交互调试 | 认证、ORM、任务和流式传输各引用独立专题 | BE-01、BE-02、PY-04、PY-05 | 已入库 |
| BE-04 / P0 | **[SQLAlchemy 与数据库访问](docs/04-backend/04-orm-and-migrations.md)** | ORM 映射、Session、查询、事务边界、异步访问、连接池使用、Alembic 迁移 | 不重复 SQL、MVCC、数据库索引原理 | BE-03、DB-02 | 已入库 |
| BE-05 / P0 | **[认证、授权与会话管理](docs/04-backend/05-authentication-and-authorization.md)** | 身份认证、密码安全存储、Session、Cookie、JWT、OAuth 2.0/OIDC 概念、RBAC、租户隔离的授权边界 | 通用 Web 漏洞归 EN-03；不讲 AI 工具权限或工业操作审批 | BE-03、DB-03 | 已入库 |
| BE-06 / P0 | **[异步任务与消息队列](docs/04-backend/06-background-jobs.md)** | 请求内异步与后台任务区别、生产者消费者、队列、任务状态、重试/去重、Celery 等方案概念 | 不重复 asyncio、Redis 原理或分布式可靠性总论 | BE-03、DB-03 | 已入库 |
| BE-07 / P0 | **[流式响应与实时通信](docs/04-backend/07-streaming-apis.md)** | 流式 API、SSE/WebSocket 服务端、事件契约、取消、断连、背压与错误传播 | 协议定义归 CS-04；前端渲染归 FE-08；不绑定某家模型 API | BE-03 | 已入库 |
| BE-08 / P1 | **[后端应用架构](docs/04-backend/08-backend-architecture.md)** | 路由、服务层、领域逻辑、数据访问层、依赖方向、配置管理、模块化单体与服务拆分边界 | 不重复 FastAPI API 或跨服务分布式系统设计 | BE-04、BE-05、BE-06 | 已入库 |

### 4.5 前端开发

目录：`docs/05-frontend/`。掌握浏览器、TypeScript 与 React，能够理解 AI 产品交互和数据可视化的实现。

| ID / 优先级 | 教程 / 文件名 | 内容职责 | 内容边界 | 直接前置 | 状态 |
| --- | --- | --- | --- | --- | --- |
| FE-01 / P0 | **[HTML 与 CSS](docs/05-frontend/01-html-css.md)** | 语义化 HTML、表单、DOM 结构、盒模型、Flexbox、Grid、响应式布局、基础无障碍 | 不讲 React 组件或 Tailwind 工具语法 | — | 已入库 |
| FE-02 / P0 | **[JavaScript 语言与异步机制](docs/05-frontend/02-javascript.md)** | ES 模块、对象、闭包、原型、数组、Promise、async/await、事件循环、任务队列 | 不重复 Python 并发或 React Hooks | FE-01 | 已入库 |
| FE-03 / P0 | **[TypeScript 类型系统](docs/05-frontend/03-typescript.md)** | 基础类型、接口、联合类型、类型收窄、泛型、结构化类型与类型推断 | 不重复 JS 语法或 React 组件设计 | FE-02 | 已入库 |
| FE-04 / P0 | **[浏览器与 Web API](docs/05-frontend/04-browser-and-web-api.md)** | DOM 事件、浏览器渲染概念、Fetch、同源策略、CORS、浏览器存储、HTTP 缓存与请求取消 | 协议层归 CS-04；应用攻击与防护归 EN-03；不讲 React 状态 | FE-02、CS-04 | 已入库 |
| FE-05 / P0 | **[React 核心机制](docs/05-frontend/05-react.md)** | 组件、JSX、Props、State、渲染、Hooks、Effect、表单、组件组合 | 不全面讲应用路由、服务端状态或 AI 流式 UI | FE-03、FE-04 | 已入库 |
| FE-06 / P0 | **[前端应用组织与状态管理](docs/05-frontend/06-frontend-application.md)** | 客户端路由、组件边界、局部/共享/服务端状态、请求缓存、加载与错误状态、登录态接入 | 不重复 React Hooks 或后端认证策略 | FE-05、BE-01 | 已入库 |
| FE-07 / P0 | **[前端工具链与样式工程](docs/05-frontend/07-frontend-toolchain.md)** | Node.js 与包管理器、Vite、构建产物、环境变量、lint/format、Tailwind CSS、组件库选型 | 不重复 HTML/CSS 原理或 CI/CD 部署 | FE-03、CS-07 | 已入库 |
| FE-08 / P0 | **[AI 产品交互与流式界面](docs/05-frontend/08-ai-product-ui.md)** | 聊天消息结构、Markdown/代码渲染、文件上传、流式事件消费、取消/重连、引用与工具执行状态展示 | 流式服务端归 BE-07；RAG 引用生成及 Agent 事件产生由各自模块负责 | FE-06、BE-07 | 已入库 |
| FE-09 / P1 | **[数据可视化与 ECharts](docs/05-frontend/09-data-visualization.md)** | 图表选择、时序数据、坐标系、交互、数据更新与性能、工业看板展示 | 不讲工业数据采集或诊断算法 | FE-05 | 已入库 |
| FE-10 / P1 | **[Next.js 与渲染架构](docs/05-frontend/10-nextjs.md)** | CSR/SSR/SSG、路由、Server/Client Components 的概念、部署方式及与 Vite+React 的取舍 | 不重新讲 React 或将 Next.js 设为主路线必需项 | FE-06、FE-07 | 已入库 |

### 4.6 大模型与 LLM 应用开发

目录：`docs/06-llm/`。理解模型能力和限制，直接调用模型并设计稳定的输入输出契约。

| ID / 优先级 | 教程 / 文件名 | 内容职责 | 内容边界 | 直接前置 | 状态 |
| --- | --- | --- | --- | --- | --- |
| LM-01 / P0 | **[机器学习与深度学习知识衔接](docs/06-llm/01-ml-dl-foundations.md)** | 张量、线性代数与概率基础、监督学习、损失函数、梯度、训练/验证/测试、泛化、神经网络基础 | 只补齐 LLM 所需前置；不重建完整数学、ML 或科研算法课程 | — | 已入库 |
| LM-02 / P0 | **[Transformer 与大语言模型原理](docs/06-llm/02-transformer-and-llm.md)** | Tokenization、词表示、位置编码、Attention、Transformer、预训练与自回归、上下文窗口 | 不讲采样参数调优、Embedding 检索或部署框架 | LM-01 | 已入库 |
| LM-03 / P0 | **[文本生成与模型推理](docs/06-llm/03-generation-and-inference.md)** | 自回归生成、logits、temperature、top-k/top-p、终止条件、KV Cache 概念、幻觉与非确定性 | 不讲 vLLM 服务部署、Prompt 策略或评测系统 | LM-02 | 已入库 |
| LM-04 / P0 | **[模型 API 与 SDK](docs/06-llm/04-model-apis-and-sdks.md)** | 模型请求响应、消息角色、Token 计费与用量、流式模型事件、错误处理、主流 SDK 适配概念 | 不系统讲提示词、结构化输出或模型网关；以直接 SDK 为主 | LM-03、PY-05、CS-04 | 已入库 |
| LM-05 / P0 | **[Prompt Engineering](docs/06-llm/05-prompt-engineering.md)** | 任务指令、约束、示例、Few-shot、输出要求、提示词迭代与常见失效 | 不把上下文管理、检索、工具执行或安全防御混为提示词技巧 | LM-04 | 已入库 |
| LM-06 / P0 | **[结构化输出与 Function Calling](docs/06-llm/06-structured-output-and-tool-calling.md)** | JSON Schema 约束、结构化响应、工具定义、调用请求、结果回传、参数与输出验证、失败语义 | 不讲 Agent 循环、工具权限、MCP 或编排框架 | LM-04、BE-02 | 已入库 |
| LM-07 / P0 | **[Embedding 与语义相似度](docs/06-llm/07-embeddings.md)** | 向量表示、Embedding 模型、归一化、余弦相似度、点积、距离度量、模型适配与质量判断 | 不讲 ANN 索引、pgvector 或 RAG 检索流水线 | LM-02 | 已入库 |
| LM-08 / P0 | **[Context Engineering](docs/06-llm/08-context-engineering.md)** | 上下文来源、消息组装、上下文预算、选择、压缩、截断、动态构建及上下文污染 | RAG 检索及 Agent 记忆策略各自负责；不重复 Prompt 设计 | LM-05、LM-06 | 已入库 |
| LM-09 / P1 | **[多模态模型应用](docs/06-llm/09-multimodal-models.md)** | 图像/文本/文档输入、视觉语言模型概念、OCR 与视觉理解的区别、输入限制和应用选择 | 不讲工业视觉模型训练或 RAG 解析流水线 | LM-04 | 已入库 |
| LM-10 / P0 | **[大模型应用评测基础](docs/06-llm/10-llm-evaluation.md)** | 评测目标、数据集、基线、人工与自动评测、LLM-as-a-Judge、幻觉/正确性、延迟/成本、评测偏差与回归 | RAG 检索指标及 Agent 轨迹指标由专门教程负责 | LM-04、LM-05 | 已入库 |
| LM-11 / P1 | **[模型网关与模型路由](docs/06-llm/11-model-gateway.md)** | 统一模型接口、供应商适配、路由、回退、Token/成本统计、配额、调用可靠性与可观测性 | 不重复通用分布式容错或代理服务器配置 | LM-06、LM-10、SYS-02 | 已入库 |
| LM-12 / P2 | **[模型训练与微调概览](docs/06-llm/12-training-and-finetuning.md)** | 预训练、SFT、LoRA/PEFT、偏好对齐、数据质量、微调与 RAG 的取舍 | 不展开大规模分布式训练、CUDA、强化学习推导或完整训练实验 | LM-03、LM-10 | 已入库 |

### 4.7 检索增强生成（RAG）

目录：`docs/07-rag/`。掌握知识入库、检索、生成和评测的完整链路及优化方法。

| ID / 优先级 | 教程 / 文件名 | 内容职责 | 内容边界 | 直接前置 | 状态 |
| --- | --- | --- | --- | --- | --- |
| RAG-01 / P0 | **[RAG 原理与系统架构](docs/07-rag/01-rag-architecture.md)** | 离线索引与在线查询、数据流、模块职责、RAG 适用性与局限、与微调/长上下文的概念区别 | 只建立系统全貌，后续教程负责实现原理与优化细节 | LM-04、LM-07 | 已入库 |
| RAG-02 / P0 | **[文档解析、切分与索引构建](docs/07-rag/02-document-ingestion.md)** | 文档格式、解析/OCR 概念、清洗、Chunk 策略、层次结构、Metadata、去重、增量更新、Embedding 入库 | 不重复 Embedding 模型与向量索引原理；不讲对象存储实现 | RAG-01、DB-05 | 已入库 |
| RAG-03 / P0 | **[检索策略与查询改写](docs/07-rag/03-retrieval-and-query.md)** | 稠密/稀疏检索、BM25、Top-k、Metadata 过滤、Query Rewrite、多查询、混合检索与融合 | 不讲数据库索引实现或重排序模型细节 | RAG-02 | 已入库 |
| RAG-04 / P0 | **[重排序与相关性优化](docs/07-rag/04-reranking.md)** | 双塔与交叉编码器、候选集、Reranker、相关性评分、延迟与质量权衡 | 不重复 BM25、Embedding 或评测指标定义 | RAG-03 | 已入库 |
| RAG-05 / P0 | **[上下文构建与可信回答](docs/07-rag/05-grounded-generation.md)** | 证据选择、去重压缩、上下文拼装、引用溯源、拒答、证据不足与冲突处理 | 通用 Context Engineering 归 LM-08；不讲 UI 渲染 | RAG-04、LM-08 | 已入库 |
| RAG-06 / P0 | **[RAG 评测与故障分析](docs/07-rag/06-rag-evaluation.md)** | Recall@k、Precision@k、MRR、nDCG、检索与生成分层评测、忠实度、引用正确性、失败归因与优化 | 通用评测设计归 LM-10；不重复检索流程 | RAG-05、LM-10 | 已入库 |
| RAG-07 / P2 | **[高级 RAG 架构](docs/07-rag/07-advanced-rag.md)** | 多跳、层次检索、GraphRAG、Agentic RAG、迭代检索及何时值得增加复杂度 | 不展开图数据库产品、Agent 编排或特定框架 API | RAG-06、AG-01 | 已入库 |

### 4.8 AI Agent、MCP 与智能体工程

目录：`docs/08-agent/`。理解智能体执行、状态、工具和协议，再学习有状态工作流框架。

| ID / 优先级 | 教程 / 文件名 | 内容职责 | 内容边界 | 直接前置 | 状态 |
| --- | --- | --- | --- | --- | --- |
| AG-01 / P0 | **[Agent 基本原理](docs/08-agent/01-agent-fundamentals.md)** | Agent 与普通 LLM 应用、工作流的区别，感知/决策/行动/反馈、Agent Loop、ReAct、终止条件及适用边界 | 不重复模型工具调用协议，不讲框架 API | LM-06、LM-08 | 已入库 |
| AG-02 / P0 | **[任务规划与工作流编排](docs/08-agent/02-planning-and-workflows.md)** | 任务分解、Plan-and-Execute、DAG、条件分支、循环、并行、路由、确定性与自主性取舍 | 不讲 LangGraph 实现或任务队列基础 | AG-01 | 已入库 |
| AG-03 / P0 | **[Agent 工具设计与执行](docs/08-agent/03-agent-tools.md)** | 工具注册、命名和描述、参数契约、结果标准化、错误处理、执行器、读写副作用、工具与 API/函数的关系 | 不重复 Function Calling 消息协议或 MCP 传输；权限控制原则引用 EN-04/AG-07 | AG-01、BE-01 | 已入库 |
| AG-04 / P0 | **[状态、检查点与记忆](docs/08-agent/04-state-and-memory.md)** | 运行状态、会话状态、Checkpoint、短期与长期记忆、记忆写入/检索/更新、持久化与恢复语义 | 不重复数据库实现、通用上下文预算或 LangGraph API | AG-02、DB-03、LM-08 | 已入库 |
| AG-05 / P0 | **[LangChain 组件与抽象](docs/08-agent/05-langchain.md)** | 模型、消息、提示词、工具、检索器、可组合组件、回调与框架适用范围 | 不重新讲 LLM、RAG 或工具定义原理；版本敏感 API 以官方文档为准 | AG-03、RAG-01 | 已入库 |
| AG-06 / P0 | **[LangGraph 有状态智能体](docs/08-agent/06-langgraph.md)** | State、Node、Edge、条件路由、图执行、Checkpoint、Interrupt、恢复、流式事件和调试 | 只讲框架映射与用法，不重写规划、记忆、HITL 原理 | AG-04、AG-05、AG-07 | 已入库 |
| AG-07 / P0 | **[Agent Harness 与人机协同](docs/08-agent/07-agent-harness.md)** | 运行时边界、沙箱、工具许可、预算、终止、结果验证、Human-in-the-Loop、审批与恢复机制 | 不重复通用 AI 攻击与防御；不把 Harness 当成单一框架 | AG-02、AG-03、EN-04 | 已入库 |
| AG-08 / P0 | **[Model Context Protocol（MCP）](docs/08-agent/08-mcp.md)** | Host/Client/Server、能力协商、消息机制、传输、Tools/Resources/Prompts、生命周期、授权与信任边界概念 | 不等同于 Function Calling 或 Agent 框架；不重复工具设计原则 | AG-03、CS-04 | 已入库 |
| AG-09 / P1 | **[多智能体系统](docs/08-agent/09-multi-agent.md)** | 分工、交接、监督者、协作拓扑、共享状态、冲突、通信开销与单 Agent 取舍 | 不重复单 Agent 循环或罗列所有多智能体框架 | AG-04、AG-07 | 已入库 |
| AG-10 / P0 | **[Agent 评测与故障分析](docs/08-agent/10-agent-evaluation.md)** | 任务成功率、工具选择与参数正确率、执行轨迹、步数/成本、异常恢复、评测环境与回归 | 通用评测方法归 LM-10；不重复测试工具或 RAG 指标 | AG-06、LM-10 | 已入库 |

### 4.9 工程化、部署与安全

目录：`docs/09-engineering/`。建立从代码质量到服务运行、可观测性与 AI 安全的工程知识。

| ID / 优先级 | 教程 / 文件名 | 内容职责 | 内容边界 | 直接前置 | 状态 |
| --- | --- | --- | --- | --- | --- |
| EN-01 / P0 | **[软件测试与质量保障](docs/09-engineering/01-software-testing.md)** | 单元/集成/契约/端到端测试、pytest、fixture、mock、覆盖率、API 测试与测试策略 | 不代替模型/RAG/Agent 行为评测；不建设大型项目 | PY-05、BE-03 | 已入库 |
| EN-02 / P1 | **[日志、监控与可观测性](docs/09-engineering/02-observability.md)** | 结构化日志、Metrics、Tracing、OpenTelemetry 概念、关联 ID、告警、LLM 调用与 Agent 轨迹观测 | 不重复质量评测指标定义或系统容错机制 | BE-03 | 已入库 |
| EN-03 / P0 | **[Web 与应用安全](docs/09-engineering/03-application-security.md)** | XSS、CSRF、SQL 注入、SSRF、输入验证、安全首部、密钥管理、依赖风险、最小权限与数据隔离 | 身份认证设计归 BE-05；AI 特有威胁归 EN-04 | BE-05、FE-04 | 已入库 |
| EN-04 / P0 | **[AI 应用安全](docs/09-engineering/04-ai-security.md)** | 直接/间接 Prompt Injection、不可信文档与工具输出、敏感信息泄露、越权工具调用、输出安全、模型信任边界和纵深防御 | 通用 Web 安全归 EN-03；执行时审批与约束落地归 AG-07 | LM-06、LM-08、EN-03 | 已入库 |
| EN-05 / P0 | **[Docker 与 Docker Compose](docs/09-engineering/05-docker-and-compose.md)** | 镜像、容器、Dockerfile、构建缓存、网络、卷、环境配置、多服务编排、健康检查 | 不讲 Kubernetes 调度或 Nginx 完整配置 | CS-08、PY-05 | 已入库 |
| EN-06 / P1 | **[云服务与反向代理](docs/09-engineering/06-cloud-and-reverse-proxy.md)** | 服务器、网络与防火墙、域名、Nginx 反向代理、TLS 终止、静态资源、对象存储概念与部署拓扑 | TLS 基础归 CS-04；对象存储数据模型归 DB-04；不绑定特定云厂商 | EN-05、CS-04 | 已入库 |
| EN-07 / P1 | **[CI/CD 与 GitHub Actions](docs/09-engineering/07-ci-cd.md)** | 流水线、自动化测试、构建、制品、环境、发布、回滚和机密管理 | 不重复 Git 操作或容器原理 | EN-01、EN-05、CS-07 | 已入库 |
| EN-08 / P1 | **[开源模型推理与服务化](docs/09-engineering/08-model-serving.md)** | 本地/远程推理、Ollama 与 vLLM 的角色、模型权重和量化概念、批处理、并发、显存和吞吐/延迟权衡 | 不讲 CUDA 编程、分布式训练或深入 GPU 调度 | LM-03、EN-05 | 已入库 |
| EN-09 / P2 | **[Kubernetes 与容器编排概览](docs/09-engineering/09-kubernetes.md)** | Pod、Deployment、Service、配置、存储、调度、健康探针、扩缩容和适用边界 | 不展开集群运维认证或大型生产集群建设 | EN-06、EN-07 | 已入库 |
| EN-10 / P1 | **[AI 辅助开发与代码审查](docs/09-engineering/10-ai-assisted-development.md)** | 需求拆解、上下文与仓库规范、AI 代码生成、重构、Debug、审查、测试与安全验证；Codex/Claude Code/Cursor 作为工具示例 | 不作为多个产品使用手册，不代替编程基础或自动接受生成代码 | CS-07、PY-05、EN-01 | 已入库 |

### 4.10 系统设计与架构

目录：`docs/10-system-design/`。掌握跨组件、跨服务的工程取舍，将前后端、数据与 AI 能力组合成可靠系统。

| ID / 优先级 | 教程 / 文件名 | 内容职责 | 内容边界 | 直接前置 | 状态 |
| --- | --- | --- | --- | --- | --- |
| SYS-01 / P0 | **[系统设计基础与架构思维](docs/10-system-design/01-system-design-foundations.md)** | 功能与非功能需求、容量估算概念、组件边界、数据流、同步/异步调用、接口契约与架构权衡 | 不重讲后端分层细节或具体中间件 API | BE-01、DB-02、CS-03 | 已入库 |
| SYS-02 / P0 | **[系统可靠性与性能设计](docs/10-system-design/02-reliability-and-performance.md)** | 延迟/吞吐、超时、重试退避、限流、熔断、负载均衡、幂等实现、背压、故障隔离与容量权衡 | 缓存实现归 DB-03，单任务重试归 BE-06，模型路由归 LM-11 | SYS-01、BE-06、DB-03 | 已入库 |
| SYS-03 / P1 | **[分布式系统与微服务](docs/10-system-design/03-distributed-systems.md)** | 复制、分片、一致性、CAP 的适用边界、服务发现、分布式事务、消息传递语义、微服务取舍 | 不深入共识算法证明，不学习完整 Java/Spring Cloud 技术栈 | SYS-02、DB-02 | 已入库 |
| SYS-04 / P1 | **[AI 全栈系统架构设计](docs/10-system-design/04-ai-system-architecture.md)** | Web 前端、API、模型、RAG、Agent、工具、数据与运行基础设施的职责；端到端数据流、会话、可观测性、质量/安全/成本权衡 | 只讲集成与选型，不重复各模块原理，不构建完整项目 | SYS-02、FE-08、RAG-06、AG-10、AG-08、EN-02、EN-05 | 已入库 |

### 4.11 智能制造与工业 AI

目录：`docs/11-industrial-ai/`。将现有领域研究能力与 AI 应用工程衔接，形成差异化知识体系。

| ID / 优先级 | 教程 / 文件名 | 内容职责 | 内容边界 | 直接前置 | 状态 |
| --- | --- | --- | --- | --- | --- |
| IND-01 / P1 | **[工业业务系统与数据体系](docs/11-industrial-ai/01-industrial-systems-and-data.md)** | MES、ERP、SCADA、PLC、工业数据链路、OPC UA/MQTT 等接口概念，时序、质量、设备、工艺和文档数据的特点 | 不做完整自动化控制、工业网络或工业软件产品教程 | CS-03、DB-01 | 已入库 |
| IND-02 / P1 | **[工业算法与工具服务化](docs/11-industrial-ai/02-industrial-model-integration.md)** | 故障诊断、质量预测、生产调度、工业视觉、仿真等算法服务边界、输入输出契约、时序数据、模型版本、结果置信度与验证 | 不重讲科研算法推导或通用 FastAPI/MCP API | IND-01、AG-03、BE-04、LM-10 | 已入库 |
| IND-03 / P1 | **[工业知识库与工业 Agent 架构](docs/11-industrial-ai/03-industrial-ai-applications.md)** | 设备手册与 SOP 问答、Text-to-SQL、生产/质量分析、故障诊断、智能制造 Copilot 的概念架构与选型 | 只讲行业应用模式与职责，不建设项目代码、作品集或重复 RAG/Agent 基础 | IND-02、SYS-04 | 已入库 |
| IND-04 / P1 | **[工业 AI 安全与治理](docs/11-industrial-ai/04-industrial-ai-governance.md)** | OT/IT 边界、工厂数据敏感性、只读优先、写操作审批、权限、数据溯源、诊断证据、可审计性和失效安全 | 不提供真实设备控制操作步骤，不重复通用应用/AI 安全原理 | IND-01、AG-07、EN-03 | 已入库 |

## 5. 学习路线

路线服务于知识学习而非教程的编号顺序。建议已有 Python 科研编程基础的读者以 16 周作为首轮学习参考；若每周投入约 15 小时，可优先完成 P0 的核心概念学习与自检，按实际掌握情况调整时间，不将 16 周理解为深入掌握所有教程的保证。P1/P2 在核心路线之后或按岗位需求插入。

| 阶段 | 参考周期 | 推荐顺序（ID） | 知识验收目标 |
| --- | --- | --- | --- |
| 1. 计算机与 Python 工程基础 | 第 1–3 周 | CS-01～CS-08；PY-01～PY-05；DB-01 → DB-02、DB-03 | 能解释程序、进程、线程、网络请求与数据库事务的基本机制，理解 Python 工程结构与并发方式。算法学习贯穿全程。 |
| 2. Web 全栈开发 | 第 4–6 周 | BE-01、BE-02 → BE-03 → BE-04～BE-07；FE-01 → FE-02 → FE-03、FE-04 → FE-05 → FE-06、FE-07 → FE-08；EN-01、EN-03；SYS-01、SYS-02 | 能解释从浏览器到 API、认证、数据库的完整调用链，设计资源接口和流式事件契约，说明常见安全风险。前后端可并行学习。 |
| 3. LLM 应用与 RAG | 第 7–9 周 | LM-01 → LM-02 → LM-03 → LM-04 → LM-05、LM-06；LM-07 → DB-05；LM-08、LM-10；RAG-01 → RAG-02 → RAG-03 → RAG-04 → RAG-05 → RAG-06；EN-04 | 能解释 Transformer、模型调用、工具调用、Embedding 与完整 RAG 流程，分析召回、重排序、幻觉、引用及评测问题。 |
| 4. Agent 与 MCP | 第 10–12 周 | AG-01 → AG-02、AG-03 → AG-04、AG-05、AG-07 → AG-06；AG-08 在 AG-03 后可并行；AG-10；有余力学习 AG-09 | 能解释 Agent Loop、工作流、状态与记忆、工具生命周期、MCP 协议、人机协同及智能体评测，区分模型能力与运行时能力。 |
| 5. 工程化与系统架构 | 第 13–14 周 | EN-05；复习 EN-01、EN-03、EN-04、SYS-01、SYS-02；按需选读 EN-02、EN-06、EN-07、EN-10、SYS-03、SYS-04、LM-11 | 理解容器化、系统可靠性、安全与部署拓扑，能够从设计层面分析完整 AI 应用的数据流、故障边界、成本与性能。 |
| 6. 复习与岗位深化 | 第 15–16 周 | 按前置依赖补缺；通用岗位复习 P0；工业岗位在具备相应前置后选读 IND-01 → IND-02 → IND-03，IND-04 可在 IND-01、AG-07、EN-03 后学习；其他 P1/P2 按需补充 | 能系统阐述知识点、原理、对比、设计取舍和异常分析，将既有科研能力映射到工业 AI 应用架构。 |

阶段中以箭头表示重要的顺序约束，以顿号表示可按直接依赖安排的并行主题；完整依赖以第 4 节为准。优先级和路线不要求先完成所有基础模块再接触 LLM，可在满足前置知识后提前学习重点方向。

### 核心依赖链

```text
计算机基础 + Python
├─ Web 协议 → REST / FastAPI → 流式 API ─┐
├─ HTML/CSS → JS/TS → React ────────────┤→ AI 产品交互
├─ SQL → PostgreSQL / Redis ────────────┤
└─ ML/DL 衔接 → Transformer / LLM       │
                ├─ 模型 API → Prompt / 结构化输出 / Context
                │                ├─ 工具调用 → Agent → 规划 / 工具 / 状态
                │                │                ├─ Harness → LangGraph
                │                │                └─ MCP（可并行）
                └─ Embedding → pgvector → RAG 入库 / 检索 / 生成 / 评测
                                              │
         测试 / 安全 / Docker / 可靠性 ────────┴─→ AI 全栈架构 → 工业 AI 应用
```

该示意图表达主要能力衔接，不是逐篇教程的完整依赖图；精确前置依赖见第 4 节。

### 面向岗位的复习索引

| 岗位或知识方向 | 建议重点 |
| --- | --- |
| AI 全栈 / AI 后端 | PY、DB、BE、FE 核心教程；SYS-01/02、EN-01/03/05；LM-04/06、RAG、AG 核心教程 |
| LLM 应用 / RAG | LM-01～08、LM-10，DB-05，RAG-01～06，EN-04、SYS-02 |
| Agent / MCP | LM-04/06/08，AG-01～08、AG-10，EN-04、BE-06/07；AG-09 按需 |
| 工业 AI | 通用全栈和 AI 核心能力；IND-01～04，FE-09、LM-09、SYS-04 按业务选学 |
| 通用面试基础 | CS-02～06、PY-02～04、DB-01～03、BE-01/05/06/07、SYS-01/02 |

复习以现有教程中的关键问题、自检和技术对比为主，不再为不同岗位重复编写相同原理的教程。

## 6. 知识归属与防重复机制

当一个概念被多个模块共同使用时，在其主要归属教程中完整解释，在应用层仅说明本场景中的用法、决策和限制，并链接归属教程。以下是最容易产生重复的边界示例，其他边界以第 4 节为准。

| 交叉主题 | 原理或通用职责的归属 | 应用教程负责什么 |
| --- | --- | --- |
| HTTP、SSE、WebSocket | CS-04：协议与语义 | BE-01：API 契约；BE-07：服务端流式机制；FE-08：消费与界面呈现；LM-04：模型供应商事件 |
| 进程、线程、异步 | CS-02：操作系统；PY-04：Python 并发 | FE-02：JS 事件循环；BE-06：后台任务与队列，不重复语言机制 |
| SQL、事务、ORM | DB-01：SQL；DB-02：事务、索引、执行计划 | BE-04：ORM 与业务事务边界，不重新教授 SQL 或 MVCC |
| 类型、Schema、结构化输出 | PY-02：Python 类型；BE-02：Pydantic 验证 | LM-06：模型输出约束和调用协议，AG-03：工具契约与执行 |
| Embedding、向量索引、检索 | LM-07：向量表示与相似度；DB-05：向量索引 | RAG-02：入库；RAG-03：检索策略；RAG-04：重排序 |
| Prompt、Context、RAG、Memory | LM-05：提示词；LM-08：通用上下文管理 | RAG-05：基于检索证据构造上下文；AG-04：状态与记忆生命周期 |
| Function Calling、Agent Tools、MCP | LM-06：模型工具调用；AG-03：工具定义与执行；AG-08：MCP 协议 | AG-05/06：框架接口映射；IND-02：工业算法工具接入的领域边界 |
| 编排、记忆与框架 | AG-02：规划与编排；AG-04：状态与记忆；AG-07：Harness/HITL | AG-06：LangGraph 的具体机制与 API，不重讲抽象原理 |
| 测试与 AI 评测 | EN-01：软件测试；LM-10：通用模型评测 | RAG-06：检索/生成分层评测；AG-10：行为轨迹与任务评测 |
| 安全与治理 | BE-05：身份与授权；EN-03：通用 Web 安全；EN-04：AI 安全 | AG-07：运行时约束与审批；IND-04：工业领域风险与治理 |
| 可靠性与部署 | SYS-02：通用可靠性、性能；EN-05～07：部署机制 | BE-06/07：任务/流式场景；LM-11：模型网关策略；SYS-04：系统级综合取舍 |
| 工业 AI 与通用知识 | 通用技术在 CS～SYS 模块有明确归属 | IND：行业数据、业务、算法接入与风险，不另写一套全栈教程 |

## 7. 推荐参考资料

优先使用官方文档、规范、原始论文、维护良好的公开源码；资源只是学习入口，不将特定版本的接口或实现当作永久不变的事实。具体教程应在文末列出与该教程直接相关的参考资料，并在涉及版本/API 时注明适用版本或查阅日期。

| 领域 | 参考入口 |
| --- | --- |
| Python 与计算机基础 | [Python 官方教程](https://docs.python.org/3/tutorial/)、[Git 文档](https://git-scm.com/doc)、[Hello 算法](https://www.hello-algo.com/) |
| Web 与前端 | [MDN](https://developer.mozilla.org/)、[TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html)、[React](https://react.dev/learn)、[Vite](https://vite.dev/guide/) |
| 后端 | [FastAPI](https://fastapi.tiangolo.com/)、[Pydantic](https://docs.pydantic.dev/)、[SQLAlchemy](https://docs.sqlalchemy.org/) |
| 数据库 | [PostgreSQL](https://www.postgresql.org/docs/)、[Redis](https://redis.io/docs/)、[pgvector](https://github.com/pgvector/pgvector) |
| 大模型与 AI | [Attention Is All You Need](https://arxiv.org/abs/1706.03762)、[Hugging Face LLM Course](https://huggingface.co/learn/llm-course)、[OpenAI API 文档](https://platform.openai.com/docs/) |
| RAG 与 Agent | [RAG 原始论文](https://arxiv.org/abs/2005.11401)、[ReAct 原始论文](https://arxiv.org/abs/2210.03629)、[LangChain / LangGraph 文档](https://docs.langchain.com/)、[MCP 官方文档](https://modelcontextprotocol.io/) |
| 工程部署与安全 | [Docker](https://docs.docker.com/)、[GitHub Actions](https://docs.github.com/actions)、[OpenTelemetry](https://opentelemetry.io/docs/)、[OWASP](https://owasp.org/)、[Kubernetes](https://kubernetes.io/docs/) |

## 8. 建设进度与维护

本规划包含 **86 篇教程**，其中 P0 62 篇、P1 20 篇、P2 4 篇。当前已完成知识体系、文档规范和八十六篇正式教程，正式教程 **86 / 86**（P0：62 / 62；P1：20 / 20；P2：4 / 4），全部规划教程已入库。

后续以既有教程的复核、更新及维护为主；新增建设范围须另行确认。每次实际入库后更新第 4 节对应教程的链接、状态和本节统计。README.md 为教程目录、职责、依赖和建设状态的主索引；不重复维护另一份同类规划或进度文件，除非未来经确认拆分。

教程的编写、引用、目录、插图、验收与 GitHub 提交规范见 [AGENTS.md](AGENTS.md)。
