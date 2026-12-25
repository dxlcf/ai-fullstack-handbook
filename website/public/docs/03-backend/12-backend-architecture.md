---
doc_id: BE-08
read_date: null
is_read: false
mastery: null
---

# BE-12 后端应用架构

| 基本信息 | 内容 |
|---|---|
| 教程 ID | BE-12 |
| 所属模块 | 03. 后端开发 |
| 学习优先级 | P1（重要） |
| 前置知识 | [BE-07《Web 服务开发》](07-fastapi.md)、[BE-08《数据访问与事务管理》](08-orm-and-migrations.md)、[BE-09《认证、授权与会话管理》](09-authentication-and-authorization.md) |
| 技术体系 | 分层架构、模块化设计、领域建模、依赖倒置、端口与适配器 |
| 适用范围 | 后端开发、大模型应用、RAG、Agent 开发 |
| 最后更新日期 | 2026-12-08 |

## 1. 基本概念与知识体系

### 1.1 什么是后端应用架构

后端应用架构（Backend Application Architecture）是指后端应用内部的模块划分、代码组织、职责分配、依赖关系以及组件之间的协作机制。

在简单的 FastAPI 应用中，可以直接在路由函数中完成参数验证、数据库查询、模型调用和结果返回。但是，当应用逐渐增加用户管理、知识库、AI 对话、Agent 执行、文件管理和后台任务等功能时，这种组织方式就容易出现业务逻辑分散、模块相互依赖、技术实现与业务规则耦合等问题。

后端应用架构主要解决以下问题：

| 设计问题 | 核心内容 |
|---|---|
| 模块划分 | 系统应当包含哪些业务模块 |
| 职责分配 | 不同组件分别负责什么 |
| 依赖管理 | 模块之间允许建立哪些依赖 |
| 数据边界 | 不同层次如何表示和传递数据 |
| 业务协调 | 如何组织完整的业务操作 |
| 架构演进 | 如何在系统扩展过程中降低修改成本 |

需要区分代码设计、应用架构和系统架构三个层次。

![图 1　软件设计的三个层次](assets/12-backend-architecture/be08-01-design-levels.svg)

*图 1　软件设计的三个层次*

本篇主要关注后端应用内部的组织方式。对象与接口的基础机制参见 [BE-02《对象模型与类型系统》](02-objects-and-typing.md)，跨服务的系统设计参见 [SYS-01《系统设计基础与架构思维》](../09-system-design/01-system-design-foundations.md)。

### 1.2 核心设计原则

| 设计原则 | 英文名称 | 核心思想 |
|---|---|---|
| 关注点分离 | Separation of Concerns | 将不同性质的问题交给不同组件处理 |
| 单一职责 | Single Responsibility Principle | 一个组件应具有相对明确的变化原因 |
| 高内聚 | High Cohesion | 将密切相关的功能组织在一起 |
| 低耦合 | Low Coupling | 减少模块对其他模块内部实现的依赖 |
| 信息隐藏 | Information Hiding | 通过明确接口隐藏内部实现 |
| 依赖倒置 | Dependency Inversion Principle | 核心业务不直接依赖易变化的技术实现 |

例如，AI 对话模块不应该因为更换大模型供应商而需要修改用户管理模块，也不应该因为数据库表结构发生变化而迫使前端修改对话接口。

架构设计的目标不是建立尽可能多的抽象层，而是**控制变化的影响范围，降低系统的开发、测试和维护成本**。

## 2. 后端分层架构

### 2.1 分层架构的基本组成

分层架构（Layered Architecture）按照不同技术职责组织应用内部的组件。在现代后端应用中，可以采用接口层、应用层、领域层和基础设施层的组织方式。

![图 2　后端应用的四层架构](assets/12-backend-architecture/be08-02-layered-architecture.svg)

*图 2　后端应用的四层架构*

| 层次 | 主要职责 | AI 应用示例 |
|---|---|---|
| 接口层 | 接收外部请求、转换输入输出 | Chat API、Agent API |
| 应用层 | 实现用例、协调业务流程 | 问答服务、创建 Agent 任务 |
| 领域层 | 表达业务对象及核心规则 | 任务状态转换、知识库业务规则 |
| 基础设施层 | 实现具体技术能力 | PostgreSQL、Redis、LLM SDK |

分层是一种逻辑组织方式，不代表每一层都需要独立部署，也不意味着所有请求必须依次经过四个层次。

### 2.2 接口层：Router 与 Controller

接口层负责将外部系统的请求转换为应用内部能够处理的业务操作。

对于 FastAPI 应用，接口层通常由以下组件构成：

| 组件 | 职责 |
|---|---|
| Router | 路由声明与接口组织 |
| Controller | 请求处理、调用应用服务 |
| Request Schema | 输入数据契约 |
| Response Schema | 输出数据契约 |
| Exception Handler | 将业务异常转换为 HTTP 响应 |

FastAPI 中的路径操作函数通常同时承担 Controller 的职责，因此不需要额外创建独立的 Controller 类。

例如：

```python
@router.post("/conversations/{conversation_id}/messages")
async def send_message(
    conversation_id: str,
    request: MessageRequest,
    user: CurrentUser,
    service: ChatServiceDependency,
):
    return await service.chat(
        user_id=user.id,
        conversation_id=conversation_id,
        content=request.content,
    )
```

路由函数负责接收参数、获取认证主体、调用应用服务和返回结果，但不直接实现知识检索、模型调用、会话状态管理等业务流程。

这种设计通常称为薄控制器（Thin Controller）。

接口层可以包含 HTTP 相关的处理逻辑，但不应该成为核心业务规则唯一存在的位置，否则后台任务、CLI 和 MCP Tool 将难以复用这些规则。

FastAPI 的具体路由和依赖注入机制参见 [BE-07《Web 服务开发》](07-fastapi.md)。

### 2.3 应用层：Application Service

应用层（Application Layer）负责实现系统对外提供的业务用例（Use Case），协调多个组件共同完成一项完整的业务操作。

服务层模式（Service Layer）通过定义应用提供的操作，建立应用与调用方之间的边界，并协调业务逻辑、事务及其他组件。参见 [Service Layer](https://martinfowler.com/eaaCatalog/serviceLayer.html)。

例如，在知识库问答系统中，`ChatService` 负责组织问答流程。

![图 3　应用服务协调多个业务组件](assets/12-backend-architecture/be08-03-chat-service.svg)

*图 3　应用服务协调多个业务组件*

在这个过程中，ChatService 决定何时检查权限、读取历史记录、检索知识、调用模型和保存结果，但不必亲自实现数据库访问、向量检索及模型推理的底层细节。

常见的应用服务包括：

| 应用服务 | 主要业务操作 |
|---|---|
| UserService | 创建用户、更新用户信息 |
| ChatService | 发送消息、生成回答 |
| KnowledgeService | 创建知识库、管理知识库 |
| DocumentService | 上传文档、创建索引任务 |
| AgentService | 创建、取消和查询 Agent 运行 |
| AssetService | 管理和检索工业资产 |

应用服务应当围绕业务操作设计，而不是简单地围绕数据库表建立增删改查方法。

### 2.4 领域层：Domain

领域（Domain）是软件系统所解决的业务问题及相关知识的集合。领域层负责表达业务对象、业务状态和核心业务规则。

例如，在 Agent 任务管理系统中，任务具有待执行、运行中、成功、失败和取消等状态，不同状态之间必须满足一定的转换规则。这些规则与 FastAPI、Celery 或 PostgreSQL 的具体实现无关。

领域驱动设计（Domain-Driven Design，DDD）提供了一系列组织复杂业务逻辑的概念。

| 概念 | 英文名称 | 含义 |
|---|---|---|
| 实体 | Entity | 具有独立身份及生命周期的业务对象 |
| 值对象 | Value Object | 通过属性值表达含义的对象 |
| 聚合 | Aggregate | 作为一致性边界共同管理的一组领域对象 |
| 聚合根 | Aggregate Root | 对外控制聚合操作的核心实体 |
| 领域服务 | Domain Service | 不适合归属于单一实体的领域操作 |
| 领域事件 | Domain Event | 已经发生且具有业务意义的事件 |

例如：

```python
from dataclasses import dataclass
from enum import StrEnum
from uuid import UUID


class RunStatus(StrEnum):
    QUEUED = "queued"
    RUNNING = "running"
    SUCCEEDED = "succeeded"
    FAILED = "failed"
    CANCELLED = "cancelled"


class InvalidRunState(Exception):
    pass


@dataclass
class AgentRun:
    id: UUID
    status: RunStatus = RunStatus.QUEUED

    def start(self) -> None:
        if self.status != RunStatus.QUEUED:
            raise InvalidRunState(
                "Only queued runs can be started."
            )

        self.status = RunStatus.RUNNING

    def succeed(self) -> None:
        if self.status != RunStatus.RUNNING:
            raise InvalidRunState(
                "Only running runs can succeed."
            )

        self.status = RunStatus.SUCCEEDED
```

这里的 `AgentRun` 不只是存放数据的对象，还负责约束自身的状态变化。

![图 4　简化的 Agent 任务领域状态机](assets/12-backend-architecture/be08-04-agent-run-state.svg)

*图 4　简化的 Agent 任务领域状态机*

上述代码仅展示了部分状态转换规则。真实系统还需要实现失败、取消及相应的并发状态更新机制。领域对象中的状态检查不能替代数据库层的原子更新和并发控制。

领域层并不是所有后端应用都必须完整建立的层次。对于简单的 CRUD 系统，可以将少量业务规则直接组织在应用服务中；当业务规则复杂、状态转换较多时，再建立独立的领域模型。

### 2.5 基础设施层：Repository 与 Adapter

基础设施层（Infrastructure Layer）负责实现应用运行所需的具体技术能力，包括数据库访问、文件存储、缓存、消息投递和外部服务调用。

**Repository（仓储）**

Repository 用于隔离领域对象与数据持久化的具体实现，为上层提供面向业务对象的访问接口。参见 [Repository](https://martinfowler.com/eaaCatalog/repository.html)。

例如：

```python
from typing import Protocol
from uuid import UUID


class AgentRunRepository(Protocol):

    async def get(self, run_id: UUID) -> AgentRun | None:
        ...

    async def save(self, run: AgentRun) -> None:
        ...
```

具体实现可以是 `SQLAlchemyAgentRunRepository`，由它负责完成 ORM 对象与领域对象之间的转换，以及对应的数据库访问。

需要注意，Repository 接口不一定属于基础设施层。在采用依赖倒置的架构中，接口通常由应用层或领域层定义，具体实现位于基础设施层。

**Adapter（适配器）**

Adapter 用于将外部组件的接口转换为应用自身需要的接口。

| 组件 | 封装的具体技术 |
|---|---|
| AgentRunRepository 实现 | SQLAlchemy、PostgreSQL |
| LLMAdapter | OpenAI 或其他模型供应商 SDK |
| VectorStoreAdapter | pgvector、Qdrant |
| StorageAdapter | 本地文件系统、S3 兼容对象存储 |
| TaskPublisher | Celery、消息中间件 |
| SimulationAdapter | 工业仿真软件与外部计算工具 |

Repository 更关注业务对象的持久化访问，而 Adapter 是一种更广泛的接口适配机制。

并不是每个第三方库都需要封装。如果某个技术实现简单、稳定，并且替换它的可能性很低，直接使用通常更加合理。

## 3. 依赖管理与架构模式

### 3.1 运行时调用与源码依赖

理解后端架构时，需要区分两种关系。

**运行时调用（Runtime Call）** 描述程序实际运行时，一个组件调用另一个组件的过程。

**源码依赖（Source Code Dependency）** 描述一个组件在代码层面依赖哪些接口、类型或具体实现，例如 Python 中的 `import` 关系。

两者不一定具有相同的方向。

假设 ChatService 直接创建模型供应商的客户端：

```python
class ChatService:

    def __init__(self):
        self.client = ProviderClient()
```

此时，ChatService 不仅在运行时调用模型客户端，还在源码层面依赖具体的 `ProviderClient`。

如果更换模型供应商，就可能需要修改 ChatService。进行单元测试时，也需要处理真实模型客户端的创建问题。

通过定义稳定的接口，可以改变源码依赖关系。

![图 5　直接依赖与依赖倒置的源码关系](assets/12-backend-architecture/be08-05-dependency-inversion.svg)

*图 5　直接依赖与依赖倒置的源码关系*

依赖倒置之后，高层业务代码不再直接依赖具体模型客户端，而是依赖自己所需要的能力接口。

### 3.2 依赖倒置与依赖注入

依赖倒置原则（Dependency Inversion Principle，DIP）强调高层业务逻辑与底层技术实现应当依赖合理的抽象。

依赖注入（Dependency Injection，DI）则是指将一个组件所需要的依赖由外部提供，而不是由该组件自行创建或查找。参见 [Dependency Injection](https://martinfowler.com/articles/injection.html)。

例如：

```python
from typing import Protocol


class LLMPort(Protocol):

    async def generate(self, prompt: str) -> str:
        ...


class ChatService:

    def __init__(self, llm: LLMPort):
        self.llm = llm

    async def chat(self, question: str) -> str:
        return await self.llm.generate(question)
```

可以定义一个模拟模型：

```python
class FakeLLM:

    async def generate(self, prompt: str) -> str:
        return "模拟模型返回的结果"
```

在创建 ChatService 时注入具体实现：

```python
service = ChatService(llm=FakeLLM())
```

正式运行时，可以将 `FakeLLM` 替换为实现相同接口的真实模型适配器，而不需要修改 ChatService。

| 概念 | 主要解决的问题 |
|---|---|
| 依赖倒置 DIP | 应当依赖什么 |
| 依赖注入 DI | 如何获得依赖对象 |
| 控制反转 IoC | 如何将部分控制权交给外部机制 |
| FastAPI Depends | 如何在 FastAPI 中解析和提供依赖 |

FastAPI 的 `Depends()` 是依赖注入的一种框架实现方式，但依赖注入本身并不依赖 FastAPI。普通 Python 构造函数就可以实现依赖注入。

### 3.3 组合根

组合根（Composition Root）是应用中负责创建、配置和组装各种组件的位置，通常位于程序的启动入口附近。

![图 6　组合根负责组件组装](assets/12-backend-architecture/be08-06-composition-root.svg)

*图 6　组合根负责组件组装*

组合根可以根据运行环境选择不同的组件实现。例如，生产环境使用 PostgreSQL 和真实 LLM，测试环境使用模拟 Repository 和 FakeLLM。

在 Web 应用和后台 Worker 中，可以分别建立组合入口，并复用共同的组件工厂。对于数据库 Session 等具有较短生命周期的资源，应当在具体请求或任务上下文中创建，而不是统一作为全局单例。

### 3.4 常见应用架构模式

分层架构、六边形架构和整洁架构是常见的后端应用组织方式。

| 架构模式 | 英文名称 | 核心思想 |
|---|---|---|
| 分层架构 | Layered Architecture | 按照不同职责划分应用层次 |
| 六边形架构 | Hexagonal Architecture | 通过端口与适配器隔离内部业务和外部技术 |
| 洋葱架构 | Onion Architecture | 将领域模型置于核心，依赖向内 |
| 整洁架构 | Clean Architecture | 隔离业务规则、用例和外部框架 |

这些架构模式存在大量共同思想，并不是相互排斥的方案。

其中，六边形架构尤其适合用来理解 AI 应用中的多种访问入口和外部能力集成。它将应用与外部环境的交互划分为端口（Port）与适配器（Adapter），使核心应用能够脱离特定用户界面和数据库进行开发与测试。参见 [Hexagonal Architecture](https://alistair.cockburn.us/hexagonal-architecture/)。

![图 7　六边形架构在 AI 应用中的表现形式](assets/12-backend-architecture/be08-07-hexagonal-architecture.svg)

*图 7　六边形架构在 AI 应用中的表现形式*

入站适配器（Inbound Adapter）将 HTTP 请求、消息、命令行输入或 MCP 工具调用转换为应用用例；出站适配器（Outbound Adapter）则实现应用访问数据库、大模型和其他外部系统的能力。

对于 AI 全栈开发岗位，没有必要完整记忆各种架构模式的形式化定义。重点掌握业务与技术分离、依赖方向控制、接口隔离和组件可替换等共同思想。

## 4. 业务模块划分与项目组织

### 4.1 按技术层次组织

按层组织（Package by Layer）是指将相同技术职责的代码集中放置。

```text
app/
├── main.py
├── api/
│   ├── users.py
│   ├── chat.py
│   └── agents.py
├── schemas/
├── services/
├── domain/
├── repositories/
├── models/
├── integrations/
├── workers/
└── core/
```

这种组织方式具有直观、简单的特点，适合业务规模较小、功能数量有限的项目。

随着业务复杂度增长，它容易出现一个问题：同一业务功能的代码分散在大量目录中。例如修改 Agent 任务功能，可能需要同时修改 `api/`、`schemas/`、`services/`、`repositories/` 和 `models/`。

### 4.2 按业务功能组织

按功能组织（Package by Feature）是指优先按照业务模块划分代码，每个业务模块内部再根据需要进行分层。

![图 8　两种代码组织方式的区别](assets/12-backend-architecture/be08-08-package-organization.svg)

*图 8　两种代码组织方式的区别*

一个具有用户管理、RAG 和 Agent 功能的 AI 后端可以采用如下目录结构：

```text
app/
├── main.py
├── bootstrap.py
├── core/
│   ├── config.py
│   ├── database.py
│   └── security.py
├── modules/
│   ├── users/
│   ├── conversations/
│   ├── knowledge/
│   └── agents/
├── integrations/
│   ├── llm/
│   ├── vector_store/
│   ├── storage/
│   └── mcp/
└── workers/
```

其中，一个相对完整的 Agent 业务模块可以组织为：

```text
agents/
├── router.py
├── schemas.py
├── service.py
├── domain.py
├── ports.py
├── repository.py
├── models.py
└── runtime.py
```

| 文件 | 主要职责 |
|---|---|
| router.py | HTTP 访问入口 |
| schemas.py | 请求与响应模型 |
| service.py | Agent 业务用例 |
| domain.py | 任务对象及业务规则 |
| ports.py | 业务所依赖的抽象接口 |
| repository.py | 数据访问实现 |
| models.py | ORM 模型 |
| runtime.py | Agent 执行能力与运行框架集成 |

并不要求每个模块都包含上述全部文件。简单模块可以只有 Router、Schema 和 Service，随着业务复杂度增加，再逐步拆分。

FastAPI 提供 `APIRouter` 和多文件应用的组织机制，但不会强制规定项目必须采用哪种目录结构。参见 [Bigger Applications](https://fastapi.tiangolo.com/tutorial/bigger-applications/)。

### 4.3 业务模块边界与数据归属

业务模块不能只在目录层面相互独立，还需要建立清晰的职责和数据归属。

以 AI 应用为例：

| 业务模块 | 主要管理的数据 | 对外提供的能力 |
|---|---|---|
| Users | 用户、组织、权限关系 | 身份查询、权限检查 |
| Conversations | 会话、历史消息 | 创建会话、保存消息 |
| Knowledge | 知识库、文档、索引元数据 | 文档管理、知识检索 |
| Agents | Agent 配置、运行记录 | 创建任务、取消任务 |
| Billing | 用量记录、配额、费用 | 配额检查、用量统计 |

当 Agent 模块需要检索知识时，应该通过 Knowledge 模块提供的检索接口进行访问，而不是直接操作该模块的内部 Repository。

```text
Agents
   │
   ▼
KnowledgeService
   │
   ▼
KnowledgeRepository
```

即使所有业务模块共同使用同一个 PostgreSQL 实例，也可以在逻辑上约定数据归属和访问边界。

对于跨模块报表和复杂联合查询，可以建立专门的只读查询服务，不必机械地禁止所有跨表查询。关键是避免其他模块随意修改不属于自己的业务数据，绕过负责该数据的业务规则。

### 4.4 模块之间的协作

模块之间通常采用两种主要的协作方式。

| 协作方式 | 特点 | 适用场景 |
|---|---|---|
| 直接调用 | 立即获得结果，控制流程明确 | 权限检查、知识检索 |
| 事件驱动 | 通知其他模块某个事实已经发生 | 文档索引完成、Agent 执行完成 |

例如，Agent 任务结束后，可能需要更新用量记录、发送通知及保存审计记录。Agent 模块可以发布 `AgentRunCompleted` 事件，由相应组件完成后续处理。

但是，事件机制会引入执行时序、异常处理和一致性问题。因此，不应当为了减少直接调用而将所有模块交互都转换为事件。

另一个需要避免的问题是循环依赖。

![图 9　通过独立业务协调组件解除循环依赖](assets/12-backend-architecture/be08-09-circular-dependency.svg)

*图 9　通过独立业务协调组件解除循环依赖*

当两个业务模块出现相互依赖时，可以重新确定职责归属、提取共同能力，或者建立上层协调服务，而不是简单地通过延迟导入隐藏循环依赖问题。

## 5. 数据模型与业务执行边界

### 5.1 不同层次的数据模型

在后端系统中，同一业务对象可能需要采用不同的数据表示形式。

![图 10　不同架构层次的数据表示](assets/12-backend-architecture/be08-10-data-model-boundaries.svg)

*图 10　不同架构层次的数据表示*

| 数据模型 | 主要关注内容 | 常见实现 |
|---|---|---|
| API Schema | 外部输入输出的格式和约束 | Pydantic |
| DTO | 组件之间的数据传递 | dataclass、Pydantic |
| Command | 表达需要执行的业务操作 | dataclass |
| Domain Model | 业务状态、行为及规则 | Python 类 |
| ORM Model | 数据表映射及持久化 | SQLAlchemy |

例如，创建 Agent 任务时：

- API Schema 负责验证 `agent_id` 和输入内容的格式。
- Command 表达创建任务这一业务操作。
- Domain Model 表达任务的状态和生命周期。
- ORM Model 负责将任务映射到数据库表。

不同数据模型可以独立演进。例如，数据库增加内部调度字段 `lease_until`，并不意味着 API 必须向客户端公开该字段。

对于简单业务，可以合并部分数据模型。不应仅仅为了遵循架构形式而为每个对象建立四五套几乎完全相同的类。

数据模型的验证与序列化机制参见 [BE-06《数据建模与数据验证》](06-pydantic.md)。

### 5.2 应用服务与事务边界

业务操作与数据库操作并不总是一一对应。

例如，创建 Agent 任务可能需要同时完成任务记录创建、配额预留及待投递事件记录。虽然这些操作涉及多个 Repository，但从业务角度来看，它们属于一个需要保持一致性的操作。

如果每个 Repository 分别提交数据库事务，就可能出现任务已经创建，但其他关联记录尚未成功保存的情况。

因此，**应用服务或相应的工作单元应当确定业务事务的范围，而不是由每个 Repository 独立决定何时提交。**

工作单元（Unit of Work，UoW）模式用于协调一个业务操作中的多个持久化操作。

以下是事务边界的伪代码：

```python
async def create_agent_run(command, uow):
    async with uow:
        run = AgentRun.create(
            agent_id=command.agent_id,
            user_id=command.user_id,
        )

        await uow.runs.add(run)

        await uow.outbox.add(
            AgentRunCreated(run_id=run.id)
        )

        await uow.commit()

    return run.id
```

在这个示例中，任务记录与待投递事件应当通过同一个数据库事务保存。真正的消息投递由独立组件完成，而不是假设数据库提交和消息队列发送能够自然地保持原子性。

SQLAlchemy Session 已经提供了工作单元相关机制。简单应用可以直接使用 Session 组织事务，不必额外建立复杂的 UoW 框架。

具体事务机制参见 [BE-08《数据访问与事务管理》](08-orm-and-migrations.md)，可靠任务投递参见 [BE-10《后台任务与消息队列》](10-background-jobs.md)。

### 5.3 权限、验证与异常边界

一个完整业务操作通常需要经过多种约束检查。

| 检查类型 | 推荐归属 | 示例 |
|---|---|---|
| 输入格式验证 | 接口层 | 参数类型是否合法 |
| 身份认证 | 访问入口 | 调用者是谁 |
| 业务授权 | 应用层或业务策略 | 是否有权运行该 Agent |
| 业务规则 | 领域层或应用层 | 已完成任务不能再次启动 |
| 数据完整性 | 数据库层 | 唯一约束、外键约束 |
| 异常转换 | 外部访问入口 | 将业务错误转换为 HTTP 状态码 |

其中，资源级授权不能只依赖 HTTP 路由。因为同一个业务能力还可能被后台任务、内部服务和 MCP Tool 调用。

同样，核心业务逻辑不应该直接抛出 FastAPI 的 `HTTPException`。可以定义业务异常，再由不同入口将其转换为适合当前通信方式的错误结果。

```python
class RunNotFound(Exception):
    pass


class RunAccessDenied(Exception):
    pass


class InvalidRunState(Exception):
    pass
```

| 业务异常 | HTTP 接口中的可能映射 |
|---|---|
| RunNotFound | 404 Not Found |
| RunAccessDenied | 403 Forbidden，或按资源隐藏策略返回 404 |
| InvalidRunState | 409 Conflict |

MCP Tool 可以将相同的业务异常转换为工具错误结果，后台 Worker 可以将其转换为任务失败状态。

这样，业务逻辑就不需要了解自身是被 HTTP、MCP 还是后台任务调用的。

认证与授权机制参见 [BE-09《认证、授权与会话管理》](09-authentication-and-authorization.md)。

### 5.4 资源与状态的归属

合理的应用架构还需要明确不同资源和状态由谁创建、管理和释放。

| 资源或状态 | 建议管理范围 |
|---|---|
| 数据库 Engine | 应用进程 |
| HTTP Client | 应用进程或特定执行环境 |
| SQLAlchemy Session | 单次请求或任务工作单元 |
| 当前认证主体 | 单次请求或受控任务上下文 |
| Agent 执行状态 | Agent Runtime 或 Checkpoint |
| 业务任务记录 | 业务数据库 |
| SSE 连接状态 | 当前连接处理组件 |
| 消息投递状态 | 消息系统及相关持久化记录 |

特别是在 Agent 应用中，需要区分业务任务状态与 Agent 内部执行状态。

业务任务状态面向产品功能，例如用户是否可以取消任务、任务是否已经完成；Agent 内部状态则描述智能体已经执行到哪个节点、调用过哪些工具、当前上下文是什么。

两者可以建立关联，但不应该简单地将 Agent 框架的内部状态作为整个应用业务状态的唯一来源。

## 6. 面向 AI 全栈应用的架构设计

### 6.1 多种业务访问入口

传统后端通常以 HTTP API 作为主要入口，而 AI 后端还可能提供后台 Worker、MCP Server、CLI 和定时任务等多种访问方式。

![图 11　面向多种访问入口的应用架构](assets/12-backend-architecture/be08-11-shared-application-service.svg)

*图 11　面向多种访问入口的应用架构*

例如，工业资产检索功能既可以提供给前端用户，也可以作为 MCP Tool 供 Agent 调用，还可以在后台任务中进行批量处理。

合理的设计是建立独立的 `AssetSearchService`，由不同访问入口进行参数转换、建立可信的调用者上下文，再调用相同的应用服务。

不合理的设计是分别在 HTTP 路由、MCP 工具和 Worker 中实现三套资产检索逻辑。

### 6.2 Agent Runtime 与业务后端的关系

在智能体应用中，LangGraph、OpenAI Agents SDK 等框架主要解决 Agent 的执行与协调问题，但它们并不能替代整个业务后端。

| 组件 | 主要职责 |
|---|---|
| AgentService | 任务创建、业务授权、状态查询、取消请求 |
| Agent Runtime | 模型调用、任务规划、工具执行、智能体状态 |
| Model Gateway | 统一模型调用、供应商适配 |
| Tool Registry | 工具注册与能力管理 |
| Knowledge Service | 知识检索及相关业务规则 |
| Repository | 业务数据持久化 |
| Event Publisher | 运行事件的发布 |
| SSE Handler | 将事件传递给前端 |

![图 12　Agent 执行框架与业务应用的职责关系（逻辑视图）](assets/12-backend-architecture/be08-12-agent-runtime-boundary.svg)

*图 12　Agent 执行框架与业务应用的职责关系（逻辑视图）*

例如，当用户创建一个 Agent 任务时，AgentService 首先检查用户权限和业务约束，创建任务记录，再根据执行方式启动 Agent Runtime 或提交后台任务。Agent Runtime 负责具体的模型调用、任务规划和工具执行，并通过统一的业务接口访问受保护的资源。

即使未来将 LangGraph 替换为其他 Agent 框架，用户系统、任务管理、权限体系和业务数据模型也不应该因此全部重写。

### 6.3 AI 框架与业务逻辑的边界

AI 应用中通常存在两种不同性质的流程。

| 流程类型 | 示例 | 主要控制方式 |
|---|---|---|
| 确定性业务流程 | 创建任务、检查权限、更新数据库 | 普通程序代码 |
| 智能体执行流程 | 规划步骤、选择工具、分析结果 | LLM、Agent Runtime |

对于必须严格满足的业务约束，应当使用确定性程序逻辑实现，而不是依赖大模型自行遵守提示词。

例如：

- 用户是否有权访问某个知识库，由授权服务决定。
- 某个任务是否允许取消，由业务状态机决定。
- 模型是否还有可用配额，由配额管理组件决定。
- Agent 是否允许修改工业设备参数，由权限策略和审批机制决定。

Agent 可以提出业务操作请求，但实际执行仍应经过应用服务的验证。

**Agent 是业务系统中的智能执行组件，而不是业务规则和权限体系的最终控制者。**

### 6.4 后台执行与实时通信的边界

在具有长时间 Agent 执行能力的应用中，任务执行与客户端通信应当视为两个独立职责。

![图 13　Agent 任务执行与客户端事件传输的职责划分](assets/12-backend-architecture/be08-13-agent-execution-and-streaming.svg)

*图 13　Agent 任务执行与客户端事件传输的职责划分*

任务创建 API 负责建立任务并返回运行标识，Worker 负责执行任务，Agent Runtime 产生运行事件，SSE 接口负责向客户端传递这些事件。

这样的设计使客户端连接的生命周期与后台任务的生命周期相互独立。对于需要持久化执行的任务，即使浏览器断开连接，任务仍然可以按照自身策略继续运行。

具体后台任务机制参见 [BE-10《后台任务与消息队列》](10-background-jobs.md)，事件契约与连接恢复参见 [BE-11《流式响应与实时通信》](11-streaming-apis.md)。

## 7. 架构选型与演进

### 7.1 单体、模块化单体与微服务

单体与微服务主要描述应用的部署和服务边界，而分层架构与六边形架构主要描述应用内部的代码组织方式。因此，两类概念属于不同层次。

一个单体应用可以采用分层架构，一个微服务内部也可以采用六边形架构。

![图 14　三种常见的应用组织方式](assets/12-backend-architecture/be08-14-monolith-and-microservices.svg)

*图 14　三种常见的应用组织方式*

| 对比维度 | 普通单体 | 模块化单体 | 微服务 |
|---|---|---|---|
| 部署单元 | 单一应用 | 单一应用 | 多个独立服务 |
| 业务边界 | 可能模糊 | 明确的逻辑边界 | 明确的服务边界 |
| 内部通信 | 函数调用 | 模块接口 | 网络或消息 |
| 独立扩缩容 | 较困难 | 较困难 | 相对容易 |
| 数据一致性 | 相对简单 | 相对简单 | 更复杂 |
| 开发与运维成本 | 较低 | 适中 | 较高 |
| 适用场景 | 小型应用 | 中小型及部分大型应用 | 具有独立服务演进需求的系统 |

模块化单体（Modular Monolith）通过清晰的业务模块和依赖规则控制应用复杂度，同时保留统一部署的便利性。逻辑分层与单体部署可以共存，并不需要通过独立服务才能实现应用内部的职责分离。参见 [Common Web Application Architectures](https://learn.microsoft.com/en-us/dotnet/architecture/modern-web-apps-azure/common-web-application-architectures)。

### 7.2 AI 应用的架构演进路径

对于中小规模 AI 应用，可以按照实际需求逐步演进。

![图 15　AI 后端应用的渐进式架构演进](assets/12-backend-architecture/be08-15-architecture-evolution.svg)

*图 15　AI 后端应用的渐进式架构演进*

这一演进思路与 Monolith First 的架构实践相一致：在业务边界尚未稳定时，优先避免过早引入分布式系统的复杂性。参见 [Monolith First](https://martinfowler.com/bliki/MonolithFirst.html)。

以下情况可以成为独立部署或服务拆分的依据。

| 场景 | 拆分依据 |
|---|---|
| GPU 推理服务 | 特殊硬件资源与扩缩容需求 |
| RAG 文档索引 | 与在线查询不同的计算负载 |
| Agent 执行环境 | 长时间运行、资源隔离与安全约束 |
| 模型网关 | 多个业务系统共享统一模型能力 |
| 工业算法服务 | 特殊运行环境、独立依赖与发布周期 |

需要注意，使用独立 Worker、向量数据库或模型推理服务，并不意味着业务应用本身必须采用微服务架构。

分布式系统的通信、一致性及服务治理机制参见 [SYS-03《分布式系统与微服务》](../09-system-design/03-distributed-systems.md)。

### 7.3 常见架构问题

| 常见问题 | 具体表现 | 改进方式 |
|---|---|---|
| 胖控制器 | 路由函数包含大量业务代码 | 提取应用服务 |
| 万能 Service | 单个服务承担大量无关业务 | 按业务用例和模块拆分 |
| 循环依赖 | 多个模块相互导入和调用 | 明确依赖方向、提取协调组件 |
| ORM 模型泄露 | 数据库模型直接作为所有接口契约 | 在必要边界建立独立模型 |
| 框架耦合 | 所有业务代码依赖 FastAPI 或 LangGraph | 隔离框架相关实现 |
| 权限逻辑分散 | 不同访问入口各自实现权限规则 | 建立统一业务授权机制 |
| 公共模块膨胀 | utils、common 成为无关功能的集合 | 将功能归还所属业务模块 |
| 过度抽象 | 每个类都对应接口和多层包装 | 根据实际变化需求建立抽象 |
| 过早微服务化 | 简单业务被拆为大量网络服务 | 优先采用模块化单体 |

对于 AI 全栈开发，推荐采用**业务模块划分、模块内适度分层、关键外部依赖隔离、按需独立部署**的应用架构。不必为了完整实现 DDD 或 Clean Architecture 而增加大量没有实际职责的组件。

## 8. 知识自检

### 架构基础

- [ ] 能够区分代码设计、后端应用架构与系统架构。
- [ ] 理解关注点分离、高内聚、低耦合与信息隐藏。
- [ ] 能够解释接口层、应用层、领域层和基础设施层的职责。
- [ ] 理解 Application Service、Domain Service、Repository 和 Adapter 的区别。

### 依赖与模块设计

- [ ] 能够区分运行时调用方向与源码依赖方向。
- [ ] 理解依赖倒置、依赖注入、控制反转和组合根。
- [ ] 能够解释六边形架构中的 Port 和 Adapter。
- [ ] 理解按层组织与按业务模块组织的优缺点。
- [ ] 能够识别并处理模块之间的循环依赖。
- [ ] 理解 API Schema、DTO、Domain Model 和 ORM Model 的不同职责。

### AI 应用架构

- [ ] 能够确定业务规则、资源授权及事务的合理归属。
- [ ] 能够设计 HTTP API、Worker 和 MCP Tool 共享的应用服务。
- [ ] 理解 AgentService 与 Agent Runtime 的职责区别。
- [ ] 理解智能体执行状态与业务任务状态的区别。
- [ ] 能够解释为什么权限和关键业务约束不能完全交给 LLM 决定。
- [ ] 能够比较普通单体、模块化单体与微服务，并根据需求进行选型。

## 参考资料

| 资料 | 主要内容 |
|---|---|
| [FastAPI — Bigger Applications](https://fastapi.tiangolo.com/tutorial/bigger-applications/) | 多文件应用组织 |
| [Service Layer](https://martinfowler.com/eaaCatalog/serviceLayer.html) | 应用服务层模式 |
| [Repository](https://martinfowler.com/eaaCatalog/repository.html) | 仓储模式 |
| [Dependency Injection](https://martinfowler.com/articles/injection.html) | 依赖注入与控制反转 |
| [Hexagonal Architecture](https://alistair.cockburn.us/hexagonal-architecture/) | 端口与适配器架构 |
| [Common Web Application Architectures](https://learn.microsoft.com/en-us/dotnet/architecture/modern-web-apps-azure/common-web-application-architectures) | 分层架构与整洁架构 |
| [Monolith First](https://martinfowler.com/bliki/MonolithFirst.html) | 单体优先与渐进式架构演进 |
