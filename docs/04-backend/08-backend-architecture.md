---
read_date: null
is_read: false
mastery: null
---

# 后端应用架构

- **教程 ID：** BE-08
- **所属模块：** 后端开发
- **学习优先级：** P1
- **前置知识：** [BE-04《SQLAlchemy 与数据库访问》](04-orm-and-migrations.md)、[BE-05《认证、授权与会话管理》](05-authentication-and-authorization.md)、[BE-06《异步任务与消息队列》](06-background-jobs.md)
- **技术背景：** Python、FastAPI、Pydantic、SQLAlchemy

## 1. 后端应用架构概述

后端应用架构（Backend Application Architecture）是指后端应用内部的代码组织方式、模块职责、依赖关系及组件协作机制。

在简单的 AI 应用中，可以直接在 FastAPI 路由函数中查询数据库、调用大语言模型并返回结果。但是，当系统逐渐增加 RAG、Agent、用户管理、知识库和后台任务等功能时，这种方式会导致代码难以维护、测试和复用。

后端应用架构主要遵循以下设计原则：

| 原则 | 含义 |
|---|---|
| 关注点分离（SoC） | 将不同性质的功能交给不同组件处理 |
| 单一职责（SRP） | 每个模块具有相对明确的职责和变化原因 |
| 高内聚（High Cohesion） | 将密切相关的功能组织在一起 |
| 低耦合（Low Coupling） | 减少模块之间对具体实现的依赖 |
| 依赖倒置（DIP） | 核心业务逻辑不直接绑定底层技术实现 |
| 信息隐藏（Information Hiding） | 通过明确的接口隐藏内部实现细节 |

架构设计的核心目标不是增加代码层次，而是**降低业务变化、技术变化和系统扩展带来的维护成本**。

## 2. 后端分层架构

### 2.1 分层架构的基本组成

分层架构（Layered Architecture）按照技术职责组织后端代码。对于 Python + FastAPI 应用，可以采用接口层、应用层、领域层和基础设施层的组织方式。

![图 1　后端应用分层及典型运行调用关系](assets/08-backend-architecture/01-layered-architecture.svg)

*图 1　后端应用分层及典型运行调用关系*

| 层次 | 主要职责 | AI 应用示例 |
|---|---|---|
| 接口层 | 接收请求、输入验证、响应转换 | 对话 API、文件上传 API |
| 应用层 | 组织业务流程、协调多个组件 | RAG 问答、Agent 任务创建 |
| 领域层 | 表达核心业务规则 | 任务状态转换、知识库访问规则 |
| 基础设施层 | 实现具体技术能力 | 数据库访问、模型调用、消息投递 |

分层是逻辑上的职责划分，不意味着每一层都需要独立部署。FastAPI 也没有强制规定应用必须采用这种结构。

### 2.2 接口层：Router

接口层负责处理 HTTP 请求与响应，是客户端访问后端业务能力的入口。

主要职责包括参数接收、身份获取、调用应用服务、异常转换和返回响应。

以下是一个简化的示意：

```python
@router.post("/chat")
async def chat(
    request: ChatRequest,
    user: CurrentUser,
    service: ChatServiceDependency,
):
    return await service.chat(
        user_id=user.id,
        question=request.question,
    )
```

路由函数不直接实现 RAG 检索、数据库查询和模型推理，而是将这些业务操作交给应用服务。

这种设计称为薄控制器（Thin Controller）。相反，将大量业务逻辑写入路由函数的方式通常称为胖控制器（Fat Controller）。

FastAPI 路由组织与依赖注入的具体机制参见 [BE-03《FastAPI 与 Web 服务》](03-fastapi.md)。

### 2.3 应用层：Service

服务层（Service Layer）定义应用能够提供的业务操作，并协调完成这些操作所需的组件。

例如，一个 `ChatService` 可以负责组织完整的 AI 问答过程，而不用亲自实现每一个底层能力。

![图 2　AI 问答服务的业务协调机制](assets/08-backend-architecture/02-chat-service.svg)

*图 2　AI 问答服务的业务协调机制*

常见 AI 后端服务包括：

| 服务 | 职责 |
|---|---|
| UserService | 用户管理 |
| ChatService | AI 对话流程 |
| KnowledgeService | 知识库管理 |
| DocumentService | 文档管理与入库任务 |
| AgentService | Agent 任务管理 |
| DiagnosisService | 工业设备故障诊断 |

应用服务不依赖 HTTP 请求对象，因此可以被 API、后台 Worker、命令行程序及 Agent 工具共同调用。这也是设置独立服务层的重要价值。参见 [Service Layer](https://martinfowler.com/eaaCatalog/serviceLayer.html)。

### 2.4 领域层：Domain

领域层负责表达业务对象及其核心业务规则。

例如，在工业设备故障诊断系统中：

- 已完成的诊断任务不能再次启动。
- 设备必须具有满足要求的传感器数据才能进行诊断。
- 未经审核的诊断结果不能直接用于修改生产参数。

这些规则属于业务本身，与 FastAPI、PostgreSQL 或 Celery 无关。

常见领域模型概念包括实体（Entity）、值对象（Value Object）、聚合（Aggregate）和领域服务（Domain Service）。这些概念也是领域驱动设计（Domain-Driven Design，DDD）的重要组成部分。

对于普通 AI 应用，可以先将业务规则组织在 Service 或独立领域模块中，不必完整采用 DDD 架构。只有当业务规则复杂到一定程度时，才需要进一步细化领域模型。

### 2.5 基础设施层：Repository 与 Adapter

基础设施层负责实现业务系统需要的底层技术能力。

其中，Repository（仓储）模式用于封装领域对象的持久化访问，减少业务逻辑对数据库查询细节的依赖。参见 [Repository](https://martinfowler.com/eaaCatalog/repository.html)。

例如：

```python
class ConversationRepository:

    async def get_history(self, conversation_id):
        ...

    async def save_message(self, message):
        ...
```

业务服务通过 Repository 读取历史消息，而不用直接编写 SQL 查询。

对于大模型、向量数据库、消息队列等外部能力，可以通过 Client 或 Adapter 进行封装。

| 组件 | 封装对象 |
|---|---|
| Repository | SQLAlchemy、数据库查询 |
| LLMClient | 大模型 API、SDK |
| VectorStore | 向量数据库 |
| CacheClient | Redis |
| TaskPublisher | 消息队列 |
| InferenceAdapter | 工业算法与模型推理 |

这种封装能够减少业务逻辑对具体技术实现的直接依赖，但不意味着所有第三方库都必须额外包装一层。是否进行抽象应根据变化风险和复用需求决定。

## 3. 数据模型与层间边界

后端应用中的数据模型具有不同职责。

| 数据模型 | 主要用途 | 常见实现 |
|---|---|---|
| Request Schema | API 输入验证 | Pydantic |
| Response Schema | API 输出契约 | Pydantic |
| DTO | 层间数据传输 | dataclass、Pydantic |
| Domain Model | 业务状态与规则 | Python 类 |
| ORM Model | 数据库持久化 | SQLAlchemy |

DTO（Data Transfer Object，数据传输对象）主要用于在不同组件之间传递数据。

![图 3　一种层间数据模型转换方式，简单业务可以合并部分模型](assets/08-backend-architecture/03-data-model-boundaries.svg)

*图 3　一种层间数据模型转换方式，简单业务可以合并部分模型*

不同数据模型的验证职责也有所区别：

- **接口验证：** 输入的数据类型、长度和格式是否合法。
- **业务验证：** 当前操作是否符合业务规则。
- **数据库约束：** 数据持久化时是否满足唯一性、外键及其他完整性要求。

例如，Pydantic 可以验证知识库 ID 的格式，但无法仅凭格式判断用户是否拥有该知识库的访问权限。后者需要应用层根据实际业务数据完成授权判断。

不必为每个业务对象机械地创建四套模型，应根据边界是否需要独立演进决定是否分离。

## 4. 依赖注入与依赖倒置

### 4.1 为什么需要依赖倒置

假设一个问答服务直接依赖某个模型供应商的 SDK：

```python
class ChatService:

    def __init__(self):
        self.llm = ProviderClient()
```

此时，ChatService 负责创建具体的模型客户端。如果更换模型供应商或者进行不调用真实模型的单元测试，就可能需要修改业务代码。

更合理的方式是让业务服务依赖抽象接口。

```python
from typing import Protocol


class LLMClient(Protocol):

    async def generate(self, prompt: str) -> str:
        ...


class ChatService:

    def __init__(self, llm: LLMClient):
        self.llm = llm

    async def chat(self, question: str) -> str:
        return await self.llm.generate(question)
```

具体模型客户端由外部创建并传入。这种设计体现了两个不同的概念：

| 概念 | 含义 |
|---|---|
| 依赖倒置（DIP） | 高层业务逻辑依赖抽象接口，而不是具体实现 |
| 依赖注入（DI） | 将组件所需的依赖从外部传入 |

依赖倒置是一种设计原则，依赖注入是一种实现依赖管理的方式。参见 [Dependency Injection](https://martinfowler.com/articles/injection.html)。

### 4.2 依赖方向

![图 4　大模型调用中的依赖倒置关系](assets/08-backend-architecture/04-dependency-inversion.svg)

*图 4　大模型调用中的依赖倒置关系*

对于 AI 全栈应用，这种设计具有实际价值：

- 切换不同大模型供应商。
- 在云端模型和本地模型之间切换。
- 替换向量检索服务。
- 使用模拟组件测试 RAG 或 Agent 业务流程。

在应用启动入口或专门的依赖组装模块中，可以统一创建具体实现，再注入相应服务。这个负责组装组件的位置称为组合根（Composition Root）。

FastAPI 的 `Depends()` 可以用于管理接口所需的服务依赖，但核心业务类也可以通过普通 Python 构造函数实现依赖注入，而不必依赖 FastAPI。

## 5. 后端项目目录结构

### 5.1 按技术职责组织

对于规模较小的 FastAPI 应用，可以采用以下结构：

```text
app/
├── main.py
├── api/
├── schemas/
├── services/
├── domain/
├── repositories/
├── models/
├── integrations/
├── workers/
├── core/
└── dependencies.py
```

| 目录 | 职责 |
|---|---|
| api | HTTP 路由 |
| schemas | 请求与响应模型 |
| services | 业务流程 |
| domain | 核心业务规则 |
| repositories | 数据访问 |
| models | ORM 模型 |
| integrations | LLM、向量数据库等外部集成 |
| workers | 后台任务入口 |
| core | 配置、公共基础能力 |
| dependencies.py | 依赖组装 |

这种方式通常称为按层组织（Package by Layer），结构简单，容易理解，适合业务规模较小的应用。

FastAPI 官方文档提供了通过 `APIRouter` 拆分多文件应用的机制，但具体目录组织由开发者决定。参见 [Bigger Applications](https://fastapi.tiangolo.com/tutorial/bigger-applications/)。

### 5.2 按业务功能组织

当系统逐渐包含大量业务功能时，可以按照业务模块进行组织，即 Package by Feature。

例如，一个 AI 应用可以采用以下结构：

```text
app/
├── main.py
├── core/
│   ├── config.py
│   ├── database.py
│   └── security.py
├── modules/
│   ├── users/
│   ├── conversations/
│   ├── knowledge/
│   ├── agents/
│   └── jobs/
├── integrations/
│   ├── llm/
│   ├── vector_store/
│   └── storage/
└── workers/
```

每个业务模块根据实际需要包含自己的 Router、Service、Schema、Repository 和领域模型。

例如：

```text
knowledge/
├── router.py
├── schemas.py
├── service.py
├── repository.py
├── models.py
└── domain.py
```

两种组织方式的区别如下：

| 对比维度 | 按层组织 | 按业务组织 |
|---|---|---|
| 划分依据 | 技术职责 | 业务功能 |
| 初始复杂度 | 较低 | 略高 |
| 小型应用 | 适合 | 可以使用 |
| 复杂业务 | 同一功能的代码较分散 | 功能内聚性较好 |
| 后续服务拆分 | 边界需要重新梳理 | 边界相对明确 |

对于具有 RAG、Agent、知识库和用户管理等功能的 AI 应用，推荐逐步采用**业务模块划分与模块内分层相结合的方式**。

## 6. 后端架构中的关键工程边界

### 6.1 配置与资源生命周期

数据库地址、Redis 地址、模型 API Key、模型名称、超时时间等配置应该与业务代码分离，并通过集中式配置对象管理。

同时，应区分不同资源的生命周期。

| 生命周期 | 典型资源 |
|---|---|
| 应用级 | 数据库 Engine、连接池、可安全共享的 HTTP 客户端 |
| 请求级 | 数据库 Session、当前用户上下文 |
| 任务级 | Worker 执行上下文、任务使用的数据库 Session |
| 持久化状态 | 用户、历史消息、任务状态、Agent Checkpoint |

应用级资源通常在启动阶段初始化，并在关闭阶段释放。请求级和任务级资源分别由对应的执行入口管理，不应将同一个 SQLAlchemy Session 随意共享给多个并发任务。

配置管理参见 [PY-05《Python 项目工程化》](../02-python/05-python-engineering.md)，应用生命周期参见 [BE-03《FastAPI 与 Web 服务》](03-fastapi.md)。

### 6.2 事务边界

数据库事务应该围绕完整的业务操作设计，而不是由每个 Repository 方法分别决定提交。

例如，创建会话和保存初始消息需要同时成功时，应由应用服务协调统一事务。如果 Repository 分别自动提交，就可能产生部分成功、部分失败的问题。

Unit of Work（工作单元）模式用于协调一次业务操作中的多个持久化操作及事务提交。SQLAlchemy Session 已经提供了工作单元相关机制，简单应用不必重复实现完整的抽象层。

对于 AI 应用，尤其要避免在数据库事务中长时间等待大模型响应。

![图 5　AI 应用中的短事务边界设计](assets/08-backend-architecture/05-transaction-boundaries.svg)

*图 5　AI 应用中的短事务边界设计*

跨阶段的数据一致性需要结合状态检查、幂等机制等方式保证，而不是依赖一个长时间运行的数据库事务。

### 6.3 权限与异常处理边界

权限检查和异常处理应放在合适的位置。

| 组件 | 职责 |
|---|---|
| Middleware | 全局请求处理、请求追踪 |
| Dependency | 身份认证、接口级权限 |
| Service | 资源级授权、业务规则 |
| Repository | 数据查询范围、租户隔离条件 |
| Exception Handler | 将业务异常转换为 HTTP 响应 |

例如，领域层可以抛出 `InvalidJobState` 异常，接口层再将其转换为符合 API 契约的 HTTP 错误响应。

核心业务逻辑不应直接依赖 `HTTPException`，否则同一业务服务在后台任务或 Agent 工具中复用时，会引入不必要的 HTTP 语义。

### 6.4 后台任务与业务服务

HTTP API 和后台 Worker 应当作为不同的业务执行入口，根据需要调用相同的应用服务。

![图 6　不同执行入口共享应用服务](assets/08-backend-architecture/06-shared-application-service.svg)

*图 6　不同执行入口共享应用服务*

例如，工业设备诊断能力既可以通过 Web API 调用，也可以通过后台 Worker 批量执行，还可以作为 MCP Tool 提供给 Agent。

只需要针对不同入口实现相应的参数转换、身份与权限检查、资源生命周期管理及结果返回方式，而不必重复实现诊断业务逻辑。

后台任务的投递、重试、状态管理与可靠性机制参见 [BE-06《异步任务与消息队列》](06-background-jobs.md)。

## 7. 单体架构与微服务架构

### 7.1 三种常见组织方式

![图 7　三种后端架构方式对比](assets/08-backend-architecture/07-monolith-and-microservices.svg)

*图 7　三种后端架构方式对比*

| 对比维度 | 普通单体 | 模块化单体 | 微服务 |
|---|---|---|---|
| 部署方式 | 统一部署 | 统一部署 | 独立部署 |
| 业务边界 | 可能模糊 | 清晰 | 清晰 |
| 模块通信 | 函数调用 | 模块接口 | 网络、消息 |
| 独立扩缩容 | 较困难 | 较困难 | 容易实现 |
| 开发复杂度 | 初期低 | 适中 | 高 |
| 运维复杂度 | 低 | 低 | 高 |

### 7.2 什么时候需要拆分服务

微服务并不天然优于单体架构。服务拆分会引入网络延迟、分布式一致性、接口兼容、监控及故障处理等额外问题。

对于 AI 应用，以下情况可以考虑拆分：

| 场景 | 拆分原因 |
|---|---|
| GPU 模型推理 | 独立的硬件资源与扩缩容需求 |
| RAG 文档索引 | 大量耗时的后台计算任务 |
| 长时间运行的 Agent | 独立的执行资源及故障隔离需求 |
| 公共模型网关 | 多个应用共享模型调用能力 |
| 工业算法服务 | 独立的依赖环境和算法发布周期 |

不过，使用独立 Worker 或模型推理服务，并不意味着整个业务后端必须采用微服务架构。

对于中小规模 AI 应用，建议优先采用模块化单体，根据实际业务复杂度、资源需求和团队规模逐步拆分。这与 Monolith First 的架构演进思想一致。参见 [Monolith First](https://martinfowler.com/bliki/MonolithFirst.html)。

分布式系统和微服务的进一步原理归 [SYS-03《分布式系统与微服务》](../10-system-design/03-distributed-systems.md)。

## 8. 面向 AI 全栈开发的推荐后端架构

综合上述知识，一个具有知识库、AI 对话、Agent 和工业算法调用能力的后端应用，可以采用以下组织方式。

![图 8　面向 AI 全栈应用的后端模块化架构示例](assets/08-backend-architecture/08-ai-backend-architecture.svg)

*图 8　面向 AI 全栈应用的后端模块化架构示例*

在这一架构中，FastAPI 负责提供访问入口，应用服务负责业务流程，领域模块负责核心业务规则，Repository 负责数据库访问，Adapter 负责外部能力集成，Worker 负责后台执行。

尤其需要注意，LangChain、LangGraph、MCP 和模型 SDK 都是应用使用的技术组件，并不能替代整个后端应用架构。用户管理、业务权限、事务边界、任务生命周期及数据持久化仍然需要由应用自身负责。

## 9. 知识自检

对于 AI 全栈开发岗位，能够准确解释以下问题，即可认为基本掌握本篇知识。

### 知识掌握进度

- [ ] 什么是高内聚、低耦合和关注点分离？
- [ ] 为什么不应该将所有业务逻辑写入 FastAPI 路由函数？
- [ ] Router、Service、Domain、Repository 和 Adapter 分别负责什么？
- [ ] Pydantic 模型、领域模型和 ORM 模型有什么区别？
- [ ] 依赖注入和依赖倒置有什么区别？
- [ ] 如何降低 AI 应用对特定模型供应商的依赖？
- [ ] 为什么不应该在数据库事务中长时间等待 LLM 响应？
- [ ] 如何让 API、Worker 和 Agent Tool 复用相同的业务逻辑？
- [ ] 按层组织与按业务模块组织有什么区别？
- [ ] 什么是模块化单体，什么时候需要拆分微服务？

## 参考资料

1. [FastAPI — Bigger Applications](https://fastapi.tiangolo.com/tutorial/bigger-applications/)
2. [Patterns of Enterprise Application Architecture — Service Layer](https://martinfowler.com/eaaCatalog/serviceLayer.html)
3. [Patterns of Enterprise Application Architecture — Repository](https://martinfowler.com/eaaCatalog/repository.html)
4. [Martin Fowler — Dependency Injection](https://martinfowler.com/articles/injection.html)
5. [Microsoft Azure Architecture Center — N-tier Architecture](https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/n-tier)
6. [Martin Fowler — Monolith First](https://martinfowler.com/bliki/MonolithFirst.html)
