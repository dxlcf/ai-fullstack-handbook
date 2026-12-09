---
doc_id: BE-01
read_date: null
is_read: false
mastery: null
---

# RESTful API 与接口设计

| 基本信息 | 内容 |
|---|---|
| 教程 ID | BE-05 |
| 所属模块 | 03. 后端开发 |
| 学习优先级 | P0（核心） |
| 前置知识 | [CS-04《Web 通信协议》](../01-foundations/04-web-protocols.md) |
| 技术体系 | REST、HTTP API、JSON、OpenAPI |
| 适用范围 | 后端开发、前后端交互、大模型应用、RAG、Agent 开发 |
| 最后更新日期 | 2026-12-07 |

## 1. 学习目标与知识体系

在 Web 通信协议中，我们已经学习了 HTTP 请求与响应、请求方法、状态码、首部及实时通信机制。这些知识解决的是客户端与服务器如何进行通信的问题。

然而，在实际开发中，还需要进一步确定系统应当提供哪些接口、如何组织业务资源、如何定义请求与响应的数据结构、如何表达业务异常，以及如何保证接口在系统持续演进时仍然能够稳定使用。

这些问题属于接口设计（API Design）的范畴。

**HTTP 解决通信规则问题，API 设计解决业务功能如何通过稳定契约向外部提供的问题。**

对于 AI 全栈开发工程师，需要重点掌握以下知识：

- API 与 REST 架构风格。
- 面向资源的接口设计。
- 请求、响应与错误处理契约。
- 分页、筛选与排序。
- 幂等性与并发更新控制。
- AI 长时间任务的接口设计。
- OpenAPI 与接口兼容性管理。

本篇主要讨论接口应该如何设计，不深入讲解具体 Web 框架的实现方式。运行时数据验证、路由注册、后台任务执行及流式通信实现分别由 [BE-06](06-pydantic.md)、[BE-07](07-fastapi.md)、[BE-10](10-background-jobs.md) 和 [BE-11](11-streaming-apis.md) 负责。

## 2. API 与 REST 架构风格

### 2.1 什么是 API

API（Application Programming Interface，应用程序编程接口）是软件组件之间进行交互的约定。它规定调用方能够使用哪些功能、需要提供哪些参数、能够获得哪些结果，以及如何处理异常。

API 并不特指网络接口。Python 函数、操作系统提供的系统调用、第三方 SDK 和 HTTP 服务接口，都可以属于 API。

在 AI 全栈系统中，HTTP API 主要承担不同服务之间的交互职责。

![图 1　API 在 AI 全栈系统中的作用](assets/05-api-design/01-api-in-fullstack.svg)

*图 1　API 在 AI 全栈系统中的作用*

API 将服务的外部使用方式与内部实现分离。例如，前端只需要知道如何提交 Agent 任务、查询执行状态和获取任务结果，不需要了解后端使用的是 LangGraph、其他智能体框架，还是自行实现的 Agent Runtime。

### 2.2 什么是 REST

REST（Representational State Transfer，表述性状态转移）是 Roy Fielding 在 2000 年博士论文中提出的一种面向分布式超媒体系统的软件架构风格。

REST 不是通信协议、数据格式或者开发框架，而是一组架构约束。其核心思想是围绕资源及其表示组织客户端与服务器之间的交互。

REST 包含六项主要架构约束。参见 [Fielding 的 REST 架构论述](https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm)。

| 架构约束 | 英文名称 | 核心含义 |
|---|---|---|
| 客户端与服务器分离 | Client-Server | 分离用户界面与服务端职责 |
| 无状态 | Stateless | 请求自身携带处理所需的客户端上下文 |
| 可缓存 | Cacheable | 明确响应是否可以被缓存和复用 |
| 统一接口 | Uniform Interface | 使用统一的资源交互语义 |
| 分层系统 | Layered System | 支持代理、网关等中间组件 |
| 按需代码（可选） | Code on Demand | 服务端可以向客户端提供可执行代码 |

其中，无状态与统一接口是日常 API 开发中尤其重要的两项约束。

**无状态并不意味着服务器不能保存数据。** 服务器可以在数据库中保存用户信息、聊天历史和 Agent 执行状态。无状态强调的是服务器不应依赖未包含在当前请求中的、隐式保存的客户端会话上下文来解释请求。

统一接口则使不同资源能够采用一致的访问方式，降低客户端与服务端之间的耦合程度。

### 2.3 RESTful API 与 REST 风格的 HTTP API

严格意义上的 REST 还要求统一接口具备以下特征：

- 通过标识符识别资源。
- 通过资源表示操作资源。
- 消息具有自描述性。
- 通过超媒体驱动应用状态转换，即 HATEOAS。

例如，服务器可以在返回任务信息时，同时提供查询结果、取消任务等后续操作的链接，而不是要求客户端完全依赖预先写死的路径。

实际工程中，大量被称为 RESTful API 的接口主要采用资源导向的 HTTP 设计，并不完整满足 REST 的全部约束。

对于 AI 全栈应用，不必为了形式上的 REST 合规而增加不必要的复杂度。应优先保证接口语义清晰、契约稳定、易于调用和维护。

### 2.4 常见 API 技术形式

REST 并不是服务接口的唯一设计方式。

| 技术形式 | 核心思想 | 典型场景 |
|---|---|---|
| RESTful API | 围绕资源组织操作 | 前后端交互、业务管理 |
| RPC | 调用远程服务提供的方法 | 服务间功能调用 |
| gRPC | 基于服务定义和消息契约进行远程调用 | 内部服务通信 |
| GraphQL | 由客户端声明所需的数据结构 | 复杂关联数据查询 |
| WebSocket API | 通过持续连接交换双向消息 | 实时交互应用 |

对于普通 AI 全栈项目，REST 风格的 HTTP API 通常可以作为主要业务接口，结合 SSE 或 WebSocket 实现实时交互。

需要注意，REST 属于架构风格，RPC 属于调用模型，WebSocket 属于通信协议。这些概念并不完全处于同一个技术层次，也不一定相互排斥。

## 3. 面向资源的接口设计

### 3.1 资源、资源标识与资源表示

资源（Resource）是接口所操作的业务对象或业务概念。

例如，在一个 AI 知识库与智能体系统中，可以识别出用户、知识库、文档、会话、消息和 Agent 任务等资源。

| 核心概念 | 英文名称 | 示例 |
|---|---|---|
| 资源 | Resource | 某个知识库文档 |
| 资源标识 | Resource Identifier | `/documents/42` |
| 资源表示 | Representation | 描述文档信息的 JSON 数据 |
| 资源集合 | Collection | `/documents` |

例如，客户端访问 `/documents/42` 后，服务器返回：

```json
{
  "id": 42,
  "title": "设备维护手册",
  "status": "ready",
  "knowledge_base_id": 1
}
```

这里，文档是资源，URI 用于标识该资源，JSON 是该资源当前状态的一种表示形式。

**资源不等于数据库表，资源表示也不等于数据库记录。**

一个 Agent 任务资源可能由任务表、执行记录表、消息队列状态和对象存储中的结果文件共同组成。API 需要根据业务需求抽象资源，而不是直接暴露数据库内部结构。

### 3.2 URI 设计

URI 应当表达资源及其层级关系。一般使用名词而不是动词，资源集合通常使用复数形式。

| 业务资源 | 集合路径 | 单个资源路径 |
|---|---|---|
| 用户 | `/users` | `/users/12` |
| 知识库 | `/knowledge-bases` | `/knowledge-bases/1` |
| 文档 | `/documents` | `/documents/42` |
| 聊天会话 | `/conversations` | `/conversations/8` |
| 聊天消息 | `/messages` | `/messages/100` |
| Agent 任务 | `/tasks` | `/tasks/25` |
| 模型推理任务 | `/inference-jobs` | `/inference-jobs/36` |

常见命名建议包括使用小写字母、使用连字符分隔单词，以及在同一系统中保持统一的命名规则。

这些属于工程约定，并不是 HTTP 或 REST 强制规定的 URI 格式。

### 3.3 HTTP 方法与资源操作

HTTP 方法用于表达对资源的操作意图。

以文档管理为例：

| HTTP 方法 | 接口路径 | 业务含义 |
|---|---|---|
| GET | `/documents` | 查询文档集合 |
| GET | `/documents/42` | 获取指定文档 |
| POST | `/documents` | 创建文档 |
| PUT | `/documents/42` | 创建或完整替换指定文档 |
| PATCH | `/documents/42` | 修改文档的部分内容 |
| DELETE | `/documents/42` | 删除指定文档 |

其中，创建（Create）、读取（Read）、更新（Update）、删除（Delete）统称为 CRUD。

REST 风格的接口不需要在每个 URI 中重复描述操作动词。

| 不推荐 | 推荐 |
|---|---|
| `GET /getDocuments` | `GET /documents` |
| `POST /createDocument` | `POST /documents` |
| `POST /updateDocument/42` | `PATCH /documents/42` |
| `POST /deleteDocument/42` | `DELETE /documents/42` |

HTTP 方法的协议语义、安全性与幂等性原理参见 [CS-04《Web 通信协议》](../01-foundations/04-web-protocols.md)。

### 3.4 PUT 与 PATCH

PUT 和 PATCH 都可以用于资源更新，但二者表达的更新语义不同。

假设当前文档表示为：

```json
{
  "title": "设备手册",
  "description": "设备使用说明",
  "category": "manual"
}
```

使用 PUT 更新时，可以提交完整的可写资源表示：

```http
PUT /documents/42
Content-Type: application/json
```

```json
{
  "title": "设备维护手册",
  "description": "设备使用说明",
  "category": "manual"
}
```

使用 PATCH 时，则可以只描述需要执行的修改：

```http
PATCH /documents/42
Content-Type: application/merge-patch+json
```

```json
{
  "title": "设备维护手册"
}
```

PUT 表达完整替换的意图，而 PATCH 表达对现有资源进行修改的意图。PATCH 请求体的具体含义由其媒体类型和接口契约决定。参见 [RFC 5789](https://www.rfc-editor.org/rfc/rfc5789.html) 和 [RFC 7396](https://www.rfc-editor.org/rfc/rfc7396.html)。

常见 PATCH 实现方式包括：

| 更新方式 | 特点 |
|---|---|
| 自定义部分更新对象 | 由接口自行约定字段更新规则 |
| JSON Merge Patch | 通过类似目标对象的 JSON 描述修改 |
| JSON Patch | 使用操作序列描述添加、删除、替换等修改 |

在使用 JSON Merge Patch 时，未提供的成员保持不变，值为 `null` 的成员表示删除对应成员。自定义部分更新接口则需要明确 `null` 的业务含义。

因此，更新接口应特别注意区分**字段未提供**与**字段显式设置为 null**。

Pydantic 中如何识别这些字段状态，由 [BE-06《Pydantic 与数据验证》](06-pydantic.md) 负责。

### 3.5 资源关系与嵌套路径

URI 可以通过嵌套路径表达资源之间的归属关系。

```http
GET /knowledge-bases/1/documents
GET /conversations/8/messages
GET /tasks/25/results
```

例如，`/knowledge-bases/1/documents` 表示属于指定知识库的文档集合。

如果文档自身具有全局唯一标识，则也可以通过以下路径直接访问：

```http
GET /documents/42
```

不建议为了表达完整的数据关系而使用过深的嵌套路径。数据库内部的外键关系与 API 路径层级不需要完全一致。

同时，嵌套路径不能替代权限验证。服务器仍然需要检查目标资源是否实际属于指定父资源，以及当前用户是否具有访问权限。

### 3.6 非 CRUD 业务操作

实际系统中存在大量难以直接归纳为 CRUD 的业务操作，例如：

- 重新构建知识库索引。
- 提交模型推理任务。
- 取消 Agent 执行。
- 审核诊断报告。
- 恢复暂停的工作流。

这些操作可以采用两种设计方式。

| 设计方式 | 示例 | 适用场景 |
|---|---|---|
| 将操作抽象为资源 | `POST /indexing-jobs` | 需要记录、查询或管理操作过程 |
| 定义明确的业务动作 | `POST /tasks/25/cancel` | 对已有资源执行特定操作 |

例如，文档索引重建可能需要数分钟才能完成，并且需要保存任务状态、失败原因和执行结果。这时将索引过程建模为独立的 `indexing-job` 资源通常更合适。

对于取消任务这样的明确业务动作，直接采用操作型接口也是合理的。

**资源导向是一种设计原则，而不是要求所有业务功能必须机械地转换成 CRUD。**

## 4. 请求、响应与接口契约

### 4.1 什么是接口契约

接口契约（API Contract）是调用方与服务提供方之间关于接口行为的共同约定。

一个完整的接口契约不仅包含请求参数和响应字段，还应定义：

| 契约内容 | 具体含义 |
|---|---|
| 接口标识 | HTTP 方法、URI |
| 输入结构 | 参数类型、必填字段、默认值 |
| 输入约束 | 长度、范围、枚举值、格式 |
| 输出结构 | 返回字段、数据类型、空值规则 |
| 业务语义 | 接口实际执行什么操作 |
| 错误约定 | 错误状态码、错误类型 |
| 安全要求 | 身份认证、访问权限 |
| 行为约定 | 幂等性、副作用、状态转换 |

接口契约是前后端分离开发的重要基础。只要外部契约保持稳定，后端可以替换数据库、调整模型供应商或重构业务逻辑，而不必同步修改前端。

![图 2　接口契约与前后端解耦](assets/05-api-design/05-api-contract.svg)

*图 2　接口契约与前后端解耦*

### 4.2 请求参数设计

HTTP API 通常通过四种位置传递参数。

| 参数类型 | 英文名称 | 示例 | 主要用途 |
|---|---|---|---|
| 路径参数 | Path Parameter | `/documents/42` | 标识目标资源 |
| 查询参数 | Query Parameter | `?status=ready` | 查询条件及分页 |
| 首部参数 | Header | `Authorization` | 认证及请求元数据 |
| 请求体 | Request Body | JSON 对象 | 结构化业务数据 |

例如，查询知识库中已经完成索引的文档：

```http
GET /knowledge-bases/1/documents?status=ready&limit=20
Authorization: Bearer <access_token>
```

其中，知识库 ID 是资源标识，`status` 和 `limit` 是查询条件，Authorization 用于传递认证凭据。

提交复杂的 AI 检索请求时，则更适合使用请求体：

```http
POST /search
Content-Type: application/json
```

```json
{
  "query": "适用于高温环境的工业传感器",
  "filters": {
    "category": "sensor",
    "temperature_min": 100
  },
  "top_k": 10
}
```

虽然该操作的业务目的只是查询，但由于包含复杂的结构化检索条件，也可以合理地采用 POST。常规资源查询仍应优先使用 GET。

### 4.3 请求与响应模型分离

创建资源、更新资源和读取资源时，所需的数据字段通常不同。因此，不建议将同一个数据库模型直接用于所有接口。

以文档资源为例：

![图 3　不同用途的数据模型及其职责](assets/05-api-design/06-data-models.svg)

*图 3　不同用途的数据模型及其职责*

这种设计有助于防止客户端直接修改系统管理的字段，例如用户归属、任务状态和内部权限信息，同时避免在响应中泄露不必要的内部数据。

请求模型用于定义允许客户端提交的数据，响应模型用于定义允许客户端读取的数据，数据库模型则负责数据持久化。

具体的数据模型实现参见 [BE-06《Pydantic 与数据验证》](06-pydantic.md) 和 [BE-08《SQLAlchemy 与数据库访问》](08-orm-and-migrations.md)。

### 4.4 数据字段设计规范

字段设计应保持一致、明确且易于跨语言使用。

| 数据类型 | 推荐设计 |
|---|---|
| 字段命名 | 统一采用 snake_case 或 camelCase |
| 时间 | ISO 8601 格式，明确时区 |
| 资源 ID | 整数或不透明字符串，根据系统设计选择 |
| 状态 | 稳定的枚举值，例如 `running` |
| 布尔值 | 使用 JSON 的 `true`、`false` |
| 金额与高精度数值 | 明确单位和精度，必要时使用字符串或整数 |
| 文件 | 返回文件标识或访问地址 |

例如：

```json
{
  "id": "task_001",
  "status": "succeeded",
  "created_at": "2026-12-07T10:00:00Z",
  "duration_ms": 3250,
  "result_count": 5
}
```

尤其需要关注字段的业务语义。例如，`duration` 如果没有说明时间单位，就容易导致前后端分别按照秒和毫秒进行解释。

对于 AI 应用，还应明确 Token 数量、模型名称、相似度分数、任务进度及成本字段的具体定义，避免不同模型或服务返回的指标被错误比较。

### 4.5 HTTP 状态码的业务应用

HTTP 状态码的完整协议语义已经在 [CS-04](../01-foundations/04-web-protocols.md) 中介绍。本篇只讨论常见的接口设计选择。

| 状态码 | 典型业务场景 |
|---|---|
| 200 OK | 成功查询资源或完成操作 |
| 201 Created | 成功创建资源 |
| 202 Accepted | 已接受请求，但业务处理尚未完成 |
| 204 No Content | 成功执行操作，无响应体 |
| 400 Bad Request | 请求存在错误 |
| 401 Unauthorized | 缺少有效认证凭据 |
| 403 Forbidden | 请求被拒绝执行，例如权限不足 |
| 404 Not Found | 资源不存在或不对调用者公开 |
| 409 Conflict | 请求与当前资源状态冲突 |
| 412 Precondition Failed | 请求指定的前置条件不成立 |
| 422 Unprocessable Content | 请求内容无法按要求处理 |
| 429 Too Many Requests | 请求超过频率限制 |
| 500 Internal Server Error | 服务端发生未预期的异常 |
| 503 Service Unavailable | 服务暂时不可用 |

不建议无论成功还是失败，都使用 HTTP 200，再通过响应体中的 `success` 字段区分结果。

例如：

```json
{
  "success": false,
  "message": "用户没有访问权限"
}
```

如果这类响应仍使用 HTTP 200，就会削弱网关、监控系统、HTTP 客户端及自动化测试对接口异常的识别能力。

但也需要区分 HTTP 请求是否成功与业务任务是否成功。例如，查询一个已经执行失败的 Agent 任务，可以正常返回 HTTP 200，并在任务资源中通过 `status: failed` 表达任务失败。

### 4.6 响应结构

不同系统通常采用两种响应设计方式。

第一种是直接返回资源表示：

```json
{
  "id": 42,
  "title": "设备维护手册"
}
```

第二种是使用统一响应包装（Response Envelope）：

```json
{
  "data": {
    "id": 42,
    "title": "设备维护手册"
  },
  "request_id": "req_001"
}
```

统一包装便于添加公共元数据，例如请求标识、分页信息和警告信息，但也会增加接口层次。

对于普通资源接口，可以直接返回资源对象；对于分页列表或需要附加元数据的接口，可以使用对象包装。

无论采用哪种形式，都应保证整个系统的接口设计风格一致，并正确使用 HTTP 状态码。

### 4.7 统一错误响应

错误响应需要同时满足两个需求：客户端能够通过程序识别错误，开发人员能够理解错误原因。

[RFC 9457](https://www.rfc-editor.org/rfc/rfc9457.html) 定义了 Problem Details 错误响应格式，其 JSON 媒体类型为 `application/problem+json`，并取代了早期的 RFC 7807。

例如：

```http
HTTP/1.1 409 Conflict
Content-Type: application/problem+json
```

```json
{
  "type": "https://api.example.com/problems/task-state-conflict",
  "title": "Task state conflict",
  "status": 409,
  "detail": "已经执行完成的任务不能取消",
  "instance": "/problems/req_001",
  "code": "TASK_ALREADY_COMPLETED",
  "request_id": "req_001"
}
```

其中：

| 字段 | 含义 |
|---|---|
| `type` | 错误类型标识 |
| `title` | 错误类型的简要描述 |
| `status` | 对应的 HTTP 状态码 |
| `detail` | 当前错误实例的详细说明 |
| `instance` | 当前错误实例的标识 |
| `code` | 自定义业务错误码 |
| `request_id` | 自定义请求追踪标识 |

客户端应依据稳定的错误类型或错误码处理异常，而不是通过匹配自然语言错误消息来执行业务逻辑。

错误响应不应暴露数据库连接信息、模型 API Key、服务器文件路径或内部异常堆栈。

## 5. 列表查询、分页与检索接口

### 5.1 筛选与排序

对于文档列表、聊天历史、Agent 执行记录等集合型资源，通常需要支持筛选、排序和分页。

例如：

```http
GET /documents?status=ready&sort=-created_at&limit=20
```

其中：

| 参数 | 含义 |
|---|---|
| `status=ready` | 仅查询已经准备完成的文档 |
| `sort=-created_at` | 按创建时间降序排列 |
| `limit=20` | 最多返回 20 条数据 |

`-created_at` 属于接口自行约定的排序语法，并不是 HTTP 标准。

服务端应限制允许筛选和排序的字段，而不是直接将客户端提交的任意表达式拼接到数据库查询语句中。

### 5.2 偏移量分页

偏移量分页（Offset Pagination）通过指定跳过的记录数量和读取数量实现分页。

```http
GET /documents?offset=20&limit=10
```

对应的 SQL 查询示意：

```sql
SELECT id, title, created_at
FROM documents
ORDER BY created_at DESC, id DESC
LIMIT 10 OFFSET 20;
```

页码分页本质上通常也是偏移量分页，其偏移量可以表示为：

$$
offset=(page-1)\times page\_size
$$

这种方式简单直观，适合普通管理页面，但当数据量增大时，深度分页可能带来额外的数据库扫描开销。

另一个问题是，当两次分页请求之间发生数据插入或删除时，记录位置可能发生变化，导致重复读取或遗漏记录。

### 5.3 游标分页

游标分页（Cursor Pagination）不再依赖记录在集合中的绝对位置，而是依据上一页最后一条记录的排序位置继续查询。

例如：

```http
GET /documents?limit=10&cursor=opaque_token
```

如果文档按照 `created_at` 和 `id` 降序排列，游标可以在服务端表示这两个字段对应的排序位置。

对应的 SQL 查询示意：

```sql
SELECT id, title, created_at
FROM documents
WHERE (created_at, id) < (:last_time, :last_id)
ORDER BY created_at DESC, id DESC
LIMIT 10;
```

这是一种基于排序键的游标实现，也称为键集分页（Keyset Pagination）。

![图 4　偏移量分页与游标分页](assets/05-api-design/02-pagination.svg)

*图 4　以记录 ID 降序排列、每页三条为例，展示新增数据对两种分页方式的影响。*

游标分页需要稳定且具有确定性的排序规则。如果仅按照创建时间排序，而多个记录具有相同时间，就可能导致分页结果不确定。因此通常还需要加入唯一 ID 作为辅助排序键。

游标应尽量采用不透明令牌，客户端只需要保存并传递令牌，不需要了解其内部结构。服务端应验证令牌及其对应的查询条件，但不能将游标当作访问权限凭据。参见 [Google AIP-158：Pagination](https://google.aip.dev/158)。

### 5.4 两种分页方式的选择

| 对比维度 | 偏移量分页 | 游标分页 |
|---|---|---|
| 实现复杂度 | 较低 | 较高 |
| 任意跳页 | 支持 | 通常不支持 |
| 深度分页性能 | 可能下降 | 适当索引下通常较好 |
| 动态数据适应性 | 较差 | 相对较好 |
| 排序要求 | 应保持稳定 | 需要确定性的排序位置 |
| 典型场景 | 后台管理页面 | 聊天历史、执行日志 |

游标分页也并不天然保证数据库快照一致性。如果记录在分页期间被删除，或者排序字段被修改，仍可能出现结果变化。

### 5.5 分页响应契约

分页接口不建议只返回数据数组，还应提供继续查询所需的信息。

```json
{
  "items": [
    {
      "id": 42,
      "title": "设备维护手册"
    },
    {
      "id": 41,
      "title": "设备安装指南"
    }
  ],
  "next_cursor": "opaque_token",
  "has_more": true
}
```

当不存在下一页时，可以约定 `next_cursor` 为 `null`，同时将 `has_more` 设置为 `false`。

是否返回总记录数 `total` 应根据业务需要决定。对于大型数据集或者复杂过滤查询，精确计算总数量可能带来额外开销。

### 5.6 AI 检索接口

AI 检索与传统数据库列表查询存在一定区别。传统查询通常按照固定字段筛选和排序，而 AI 检索可能涉及向量相似度、全文检索、重排序及动态查询条件。

例如：

```http
POST /assets/search
Content-Type: application/json
```

```json
{
  "query": "用于机床上下料的六轴机器人",
  "filters": {
    "category": "robot",
    "payload_kg_min": 20
  },
  "top_k": 10
}
```

响应：

```json
{
  "items": [
    {
      "asset_id": "robot_001",
      "name": "六轴工业机器人",
      "score": 0.86
    }
  ],
  "retrieval_strategy": "hybrid"
}
```

这里的 `score` 需要在接口契约中明确其含义、来源及排序规则，不能简单地将相似度分数解释为概率或准确率。

Top-K 检索与普通分页也不相同。Top-K 表示返回相关性最高的有限数量结果，而分页表示按照一定规则遍历结果集合。

对于大多数 RAG 检索场景，只需要返回 Top-K 候选结果，不一定需要支持传统分页。

具体的检索策略由 [RAG-03《检索策略与查询改写》](../06-rag/03-retrieval-and-query.md) 负责。

## 6. 接口幂等性与并发更新

### 6.1 幂等性的业务意义

幂等性（Idempotency）是指重复执行相同请求所产生的预期效果，与执行一次相同。

例如，对同一个资源连续发送两次删除请求，第一次可能返回 204，第二次可能返回 404，但资源最终都处于不存在的状态，因此仍符合删除操作的幂等语义。

**幂等性关注操作效果，而不是要求每次返回完全相同的响应。**

对于 AI 应用，幂等性尤其重要，因为重复请求可能导致重复模型推理、重复创建 Agent 任务、重复生成报告或产生额外费用。

### 6.2 幂等键

假设客户端提交一个 Agent 执行任务，服务器已经成功创建任务，但是返回响应之前网络连接中断。

客户端无法判断原始请求是否成功。如果直接重新提交 POST 请求，就可能创建第二个任务。

一种常用方式是在创建请求中携带幂等键（Idempotency Key）。

```http
POST /tasks
Content-Type: application/json
Idempotency-Key: "550e8400-e29b-41d4-a716-446655440000"
```

```json
{
  "agent_id": "diagnosis_agent",
  "input": "分析设备 A 的运行异常"
}
```

服务端根据幂等键识别同一次逻辑操作。

![图 5　利用幂等键避免网络重试导致重复创建任务](assets/05-api-design/03-idempotency-key.svg)

*图 5　利用幂等键避免网络重试导致重复创建任务*

一个完整的幂等接口契约需要明确以下行为：

| 请求情况 | 处理策略 |
|---|---|
| 首次使用幂等键 | 正常处理请求 |
| 相同键、相同请求，原操作已完成 | 复用已有操作结果 |
| 相同键、相同请求，原操作仍在处理 | 返回已有任务信息或约定的处理中响应 |
| 相同键、不同请求内容 | 拒绝冲突请求 |
| 幂等键已经过期 | 按接口规定重新处理或拒绝 |

幂等键应当限定作用范围，例如当前用户、租户和具体接口，避免不同调用方之间相互影响。

需要注意，截至 2026 年 12 月 7 日，IETF 的 `Idempotency-Key` 首部规范仍处于 Internet-Draft 阶段，最新版本为 2026 年 11 月 21 日发布的第 09 版，不能将其视为已经正式发布的 RFC 标准。参见 [IETF Internet-Draft](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/) 和 [第 09 版正文](https://datatracker.ietf.org/doc/html/draft-ietf-httpapi-idempotency-key-header-09)。

### 6.3 幂等性不等于恰好一次执行

仅在请求中添加 `Idempotency-Key` 并不能自动保证幂等性。服务端必须真正实现去重和并发控制。

常见实现涉及：

- 数据库唯一约束。
- 事务内的原子检查与写入。
- 幂等记录的持久化。
- 请求内容指纹。
- 已有任务状态及结果的复用。

此外，即使任务创建接口实现了幂等性，也不意味着任务内部的所有工具调用都只会执行一次。

例如，Agent 已经调用某个外部业务系统，但尚未记录工具执行成功时发生故障，任务恢复后仍可能重复调用该系统。

因此，需要区分 API 请求去重、后台任务执行去重和外部业务副作用控制。具体可靠性实现参见 [SYS-02《系统可靠性与性能设计》](../09-system-design/02-reliability-and-performance.md) 和 [BE-10《异步任务与消息队列》](10-background-jobs.md)。

### 6.4 并发更新与丢失更新

幂等性主要解决同一逻辑请求被重复执行的问题，而并发更新控制主要解决多个不同请求同时修改同一资源的问题。

例如，两名用户同时读取某个知识库配置，然后分别提交修改。如果后提交的请求直接覆盖先提交的结果，就可能出现丢失更新（Lost Update）。

![图 6　基于资源版本的乐观并发控制](assets/05-api-design/07-optimistic-concurrency.svg)

*图 6　基于资源版本的乐观并发控制*

HTTP 可以通过 ETag 和条件请求实现这种接口契约。

客户端首先获取资源及其版本标识：

```http
GET /knowledge-bases/1
```

服务器返回：

```http
HTTP/1.1 200 OK
ETag: "v1"
```

客户端提交修改时附带 `If-Match`：

```http
PATCH /knowledge-bases/1
If-Match: "v1"
Content-Type: application/merge-patch+json
```

```json
{
  "chunk_size": 512
}
```

如果服务端资源已经更新为其他版本，则返回：

```http
HTTP/1.1 412 Precondition Failed
```

客户端需要重新获取资源，处理修改冲突后再次提交。

这是乐观并发控制（Optimistic Concurrency Control）在 HTTP API 层的一种表现形式。服务端仍需通过数据库原子更新等方式保证版本检查与修改操作的一致性。

ETag 的具体协议语义参见 [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html)。

## 7. AI 应用中的任务与流式接口设计

传统业务接口通常可以在较短时间内完成处理并返回结果，而 AI 应用中的模型推理、文档索引和 Agent 执行可能持续数秒、数分钟甚至更长时间。

因此，AI 应用需要特别关注接口请求生命周期与业务任务生命周期之间的关系。

### 7.1 三种接口执行模式

![图 7　三种接口执行模式的生命周期](assets/05-api-design/08-execution-modes.svg)

*图 7　三种接口执行模式的生命周期*

| 接口模式 | 特点 | 适用场景 |
|---|---|---|
| 普通请求与响应 | 处理完成后返回结果 | 用户管理、普通数据库查询 |
| 流式响应 | 持续返回部分结果 | AI 对话、模型生成 |
| 后台任务 | 请求与任务执行相互分离 | 文档索引、复杂 Agent 任务 |

需要特别注意，流式响应与后台任务可以组合使用。一个后台任务可以独立执行，同时通过 SSE 接口向客户端发送执行进度。

这三种模式也不等同于 Python 中的同步函数和异步函数。即使使用 `async def` 实现接口，客户端仍然可能需要等待完整响应。

### 7.2 长时间任务的资源化设计

对于需要长期运行的任务，可以将任务本身设计为一种独立资源，允许客户端通过任务 ID 跟踪执行过程。这也是长时间运行操作（Long-Running Operations）常用的设计模式。参见 [Google AIP-151：Long-running operations](https://google.aip.dev/151)。

以 Agent 执行为例，可以设计以下接口：

| HTTP 方法 | 接口路径 | 职责 |
|---|---|---|
| POST | `/tasks` | 提交任务 |
| GET | `/tasks` | 查询任务列表 |
| GET | `/tasks/{task_id}` | 查询执行状态 |
| GET | `/tasks/{task_id}/result` | 获取任务结果 |
| GET | `/tasks/{task_id}/events` | 订阅执行事件 |
| POST | `/tasks/{task_id}/cancel` | 请求取消任务 |

提交任务：

```http
POST /tasks
Content-Type: application/json
```

```json
{
  "agent_id": "document_analysis",
  "input": {
    "document_id": 42,
    "instruction": "分析文档并生成设备维护报告"
  }
}
```

服务器接受请求后返回：

```http
HTTP/1.1 202 Accepted
Location: /tasks/task_001
Content-Type: application/json
```

```json
{
  "id": "task_001",
  "status": "queued",
  "status_url": "/tasks/task_001"
}
```

此时，接口已经接受任务提交请求，但报告生成尚未完成。

如果接口的主要语义是创建一个任务资源，并且该资源已经成功创建，那么返回 201 Created 也可以是合理的设计。202 则更强调后续业务操作尚未完成。

### 7.3 任务状态模型

后台任务应采用明确的状态模型，避免仅使用一个布尔值表示任务是否完成。

![图 8　后台任务的典型状态转换](assets/05-api-design/09-task-states.svg)

*图 8　后台任务的典型状态转换*

查询任务状态时可以返回：

```json
{
  "id": "task_001",
  "status": "running",
  "stage": "document_analysis",
  "progress": 60,
  "created_at": "2026-12-07T10:00:00Z",
  "started_at": "2026-12-07T10:00:01Z",
  "result": null,
  "error": null
}
```

对于执行步骤明确的文档处理任务，可以提供相对准确的进度百分比。

但是，对于执行路径由模型动态决定的 Agent，通常无法提前知道总步骤数量。此时使用当前阶段、已完成步骤和执行事件来展示进展，比返回虚假的精确百分比更加合理。

### 7.4 任务失败与 HTTP 请求失败

任务状态与 HTTP 请求状态属于两个不同层次。

例如：

```http
GET /tasks/task_001
```

```http
HTTP/1.1 200 OK
Content-Type: application/json
```

```json
{
  "id": "task_001",
  "status": "failed",
  "error": {
    "code": "MODEL_TIMEOUT",
    "message": "模型调用超时"
  }
}
```

这个响应表示任务查询接口正常执行，但被查询的任务执行失败。

| 场景 | HTTP 状态 | 任务状态 |
|---|---|---|
| 查询正在执行的任务 | 200 | running |
| 查询执行失败的任务 | 200 | failed |
| 查询已经完成的任务 | 200 | succeeded |
| 查询不存在的任务 | 404 | 无 |
| 查询接口自身发生异常 | 500 | 未知 |

将两类状态分离，可以使前端正确区分网络异常、服务端接口异常和 Agent 业务执行异常。

### 7.5 任务取消与删除

任务取消（Cancellation）与任务删除（Deletion）是不同的操作。

`POST /tasks/task_001/cancel` 表示要求系统停止任务执行，而 `DELETE /tasks/task_001` 通常表示删除任务资源或相关历史记录。

取消请求被接受，并不意味着任务已经停止。某些任务可能正在执行无法立即中断的远程操作，因此需要经过 `cancelling` 状态，再进入最终状态。

任务取消也不意味着此前已经发生的业务副作用会自动撤销。例如，Agent 已经创建的文件、发送的消息或更新的业务记录，可能需要额外的补偿机制才能恢复。

因此，取消接口需要明确允许取消的任务状态、重复取消的行为，以及任务完成与取消请求同时发生时的处理规则。

### 7.6 流式事件契约

对于大模型对话和 Agent 执行过程，普通 JSON 响应无法满足逐步展示内容的需求，需要定义流式事件接口。

例如：

```http
GET /tasks/task_001/events
Accept: text/event-stream
```

服务端返回的 SSE 事件可以组织为：

```text
event: task.started
data: {"task_id":"task_001"}

event: tool.started
data: {"tool":"document_search"}

event: tool.completed
data: {"tool":"document_search","count":5}

event: message.delta
data: {"delta":"根据设备维护记录，"}

event: task.completed
data: {"task_id":"task_001","status":"succeeded"}

```

上面的事件名称是应用层自定义契约，并不是 SSE 协议规定的 Agent 事件类型。

常见的 AI 事件包括：

| 事件类型 | 业务含义 |
|---|---|
| `task.started` | 任务开始执行 |
| `message.delta` | 返回增量生成内容 |
| `tool.started` | 工具开始执行 |
| `tool.completed` | 工具执行完成 |
| `task.progress` | 更新任务进度 |
| `task.completed` | 任务执行成功 |
| `task.failed` | 任务执行失败 |

对于需要断线恢复的接口，还应设计事件标识、顺序、去重规则及历史事件保留策略。

**任务状态查询接口负责提供持久的业务状态，流式事件接口负责传递实时变化。** 两者应相互配合，而不是完全依赖流式连接维护业务状态。

具体的 SSE、WebSocket、连接管理及断线恢复机制参见 [BE-11《流式响应与实时通信》](11-streaming-apis.md)。

## 8. OpenAPI 与接口文档

### 8.1 OpenAPI 的作用

OpenAPI Specification（OAS）是一种与编程语言无关的 HTTP API 描述规范，用于以机器可读的形式定义接口契约。

OpenAPI 可以描述：

| 描述对象 | 内容 |
|---|---|
| Paths | API 路径 |
| Operations | HTTP 方法与接口行为 |
| Parameters | 路径、查询、首部等参数 |
| Request Body | 请求体及媒体类型 |
| Responses | 响应状态码及数据结构 |
| Schemas | 可复用的数据模型 |
| Security Schemes | 身份认证方式 |
| Servers | 服务访问地址 |

截至 2026 年 12 月 7 日，OpenAPI 官方发布的最新规范版本为 **3.2.1**，发布于 2026 年 9 月 10 日。实际项目应根据 Web 框架、文档生成器和客户端代码生成工具的兼容性选择版本，而不必强制使用最新规范。参见 [OpenAPI Specification v3.2.1](https://spec.openapis.org/oas/v3.2.1.html) 和 [最新规范](https://spec.openapis.org/oas/latest.html)。

### 8.2 OpenAPI 文档示例

以下使用 OpenAPI 3.1 格式描述一个简单的文档查询接口：

```yaml
openapi: 3.1.0

info:
  title: Knowledge Base API
  version: 1.0.0

paths:
  /documents/{document_id}:
    get:
      summary: 获取文档
      operationId: getDocument

      parameters:
        - name: document_id
          in: path
          required: true
          schema:
            type: integer

      responses:
        "200":
          description: 成功获取文档
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Document"

        "404":
          description: 文档不存在

components:
  schemas:
    Document:
      type: object
      required:
        - id
        - title
      properties:
        id:
          type: integer
        title:
          type: string
```

该文档定义了接口路径、请求方法、路径参数、成功响应、错误状态及文档数据结构。

其中，`$ref` 用于引用可复用的数据模型，减少重复定义。

`openapi: 3.1.0` 表示所采用的 OpenAPI 规范版本，而 `info.version: 1.0.0` 是该 API 描述文档自身的版本信息。二者不是同一个概念，也不必与 URL 中的 `/v1` 完全一致。

### 8.3 OpenAPI、Swagger 与 FastAPI 的区别

| 技术 | 职责 |
|---|---|
| HTTP | 定义网络应用层通信规则 |
| REST | 定义分布式系统的架构约束 |
| OpenAPI | 描述 HTTP API 的接口契约 |
| Swagger UI | 展示和交互式调用 API |
| Pydantic | 数据建模、运行时验证与序列化 |
| FastAPI | 实现 Python Web 服务与业务接口 |

FastAPI 可以根据路由声明、类型注解和 Pydantic 模型生成 OpenAPI 描述，并提供相应的交互式接口文档。

但需要注意，框架生成的 OpenAPI 文档不一定自动涵盖全部业务语义，例如幂等键有效期、任务取消规则、租户访问限制以及特殊错误处理策略。这些内容仍然需要开发人员明确设计和记录。

### 8.4 OpenAPI 的工程应用

![图 9　OpenAPI 在软件开发中的工程应用](assets/05-api-design/04-openapi-workflow.svg)

*图 9　OpenAPI 在软件开发中的工程应用*

接口开发通常包含两种模式。

**Design First（契约优先）**：先设计 OpenAPI 接口描述，明确接口行为和数据模型，再进行前后端开发。适合多个团队协作、对外开放 API 或接口契约要求较高的项目。

**Code First（代码优先）**：先使用 FastAPI 等框架实现接口，再由框架自动生成 OpenAPI 描述。适合快速迭代的中小型项目。

对于 Python + FastAPI + React + TypeScript 技术栈，可以根据 OpenAPI 描述生成 TypeScript 类型及 API 客户端，减少前后端手工维护重复类型定义的问题。

不过，自动生成类型并不意味着接口行为已经得到验证。还需要通过契约测试和集成测试检查服务端的实际响应是否满足约定。

测试方法由 [EN-01《软件测试与质量保障》](../08-engineering/01-software-testing.md) 负责。

## 9. API 演进与版本管理

### 9.1 向后兼容性

API 是客户端和服务端之间的契约。当后端不断迭代时，应尽可能避免破坏已有客户端。

| 接口变更 | 通常的兼容性判断 |
|---|---|
| 新增接口 | 兼容 |
| 新增可选请求字段 | 通常兼容 |
| 新增响应字段 | 客户端允许未知字段时兼容 |
| 删除已有字段 | 不兼容 |
| 修改字段类型 | 不兼容 |
| 增加必填请求字段 | 不兼容 |
| 改变原有字段语义 | 不兼容 |
| 新增枚举值 | 取决于客户端处理方式 |
| 改变默认排序规则 | 可能不兼容 |
| 将完整列表改为分页列表 | 可能不兼容 |

例如，原来的任务状态只有：

```text
queued
running
succeeded
failed
```

后续增加：

```text
waiting_for_approval
```

如果前端代码假定任务状态只可能是原来的四种，并通过穷尽式分支处理，那么新增枚举值也可能导致程序异常。

因此，向后兼容性不仅涉及 JSON 数据结构，还涉及业务语义、默认行为和客户端对未知数据的处理方式。

### 9.2 API 版本管理方式

| 版本管理方式 | 示例 |
|---|---|
| URI 路径版本 | `/api/v1/documents` |
| 查询参数版本 | `/documents?version=1` |
| HTTP 首部版本 | `API-Version: 1` |
| 媒体类型版本 | `application/vnd.example.v1+json` |

对于普通 AI 全栈项目，URI 路径版本管理通常最简单直观。

例如：

```http
/api/v1/tasks
/api/v2/tasks
```

但不需要因为每次新增功能或修改内部实现就创建新版本。只有当接口发生无法兼容的变化时，才通常需要考虑发布新版本。

### 9.3 接口弃用与迁移

当旧接口需要替换时，应采用渐进式迁移策略。

![图 10　API 版本并行与渐进式迁移](assets/05-api-design/10-version-migration.svg)

*图 10　API 版本并行与渐进式迁移*

在迁移过程中，应提供变更说明、新旧接口对应关系和必要的迁移指导，并根据实际调用情况安排旧版本下线。

对 AI 应用而言，还需要区分三个相互独立的版本概念：

| 版本类型 | 示例 | 作用 |
|---|---|---|
| API 版本 | `/api/v1/tasks` | 管理外部接口契约 |
| 模型版本 | 某个具体模型标识 | 管理模型能力与行为 |
| Agent 配置版本 | `diagnosis-agent-v3` | 管理提示词、工具和工作流配置 |

模型升级或 Agent 工作流调整不一定要求修改 API 版本。但即使接口结构没有变化，模型输出质量和业务行为仍可能发生变化，因此也需要进行相应的回归评测。

## 10. AI 全栈系统的接口设计实例

下面以一个集成知识库、AI 对话和 Agent 的应用为例，展示完整的资源与接口组织方式。

![图 11　AI 全栈应用的接口资源划分示例](assets/05-api-design/11-api-resources.svg)

*图 11　AI 全栈应用的接口资源划分示例*

### 10.1 知识库与文档接口

| 接口 | 功能 |
|---|---|
| `POST /knowledge-bases` | 创建知识库 |
| `GET /knowledge-bases` | 获取知识库列表 |
| `GET /knowledge-bases/{id}` | 获取知识库详情 |
| `PATCH /knowledge-bases/{id}` | 修改知识库配置 |
| `DELETE /knowledge-bases/{id}` | 删除知识库 |
| `GET /knowledge-bases/{id}/documents` | 获取所属文档 |
| `POST /documents` | 创建文档记录 |
| `POST /indexing-jobs` | 提交文档索引任务 |
| `GET /indexing-jobs/{id}` | 查询索引状态 |
| `POST /search` | 执行知识检索 |

文档资源与索引任务是两个不同的资源。一个文档可以经历多次索引构建，每次构建都可以具有独立的任务状态和执行记录。

### 10.2 AI 对话接口

| 接口 | 功能 |
|---|---|
| `POST /conversations` | 创建会话 |
| `GET /conversations` | 获取会话列表 |
| `PATCH /conversations/{id}` | 修改会话信息 |
| `DELETE /conversations/{id}` | 删除会话 |
| `GET /conversations/{id}/messages` | 获取历史消息 |
| `POST /conversations/{id}/messages` | 保存用户消息 |
| `POST /chat/completions` | 发起模型生成请求 |

聊天会话、消息和模型生成请求属于不同的业务概念。

会话负责组织交互上下文，消息负责保存交互内容，模型生成接口负责触发模型执行。

实际系统也可以将消息提交和模型生成合并到同一个业务接口中，关键是明确消息持久化、模型调用与异常恢复之间的关系，避免一次用户操作造成重复保存或重复生成。

### 10.3 Agent 执行接口

| 接口 | 功能 |
|---|---|
| `GET /agents` | 获取可用 Agent |
| `GET /agents/{id}` | 获取 Agent 信息 |
| `POST /tasks` | 创建 Agent 执行任务 |
| `GET /tasks/{id}` | 查询任务状态 |
| `GET /tasks/{id}/events` | 订阅执行事件 |
| `GET /tasks/{id}/result` | 获取任务结果 |
| `POST /tasks/{id}/cancel` | 请求取消任务 |

Agent 是可被调用的智能体定义，而 Task 是一次具体的智能体执行实例。同一个 Agent 可以被不同用户调用多次，产生多个独立任务。

### 10.4 完整的 Agent 接口交互过程

![图 12　Agent 任务创建、实时反馈与结果获取的典型交互过程](assets/05-api-design/12-agent-api-sequence.svg)

*图 12　Agent 任务创建、实时反馈与结果获取的典型交互过程，省略消息队列及持久化组件*

这种设计将任务创建、任务执行、实时反馈和结果读取分离，具有以下优势：

- Agent 执行过程不依赖最初的 HTTP 请求连接。
- 用户可以在刷新页面后重新查询任务状态。
- 前端可以独立订阅实时执行事件。
- 执行结果可以持久化并重复读取。
- 后端可以独立扩展 Agent Worker。
- 可以在任务创建接口中实现幂等控制。

这里主要关注外部接口契约，后台执行架构、状态持久化、任务恢复和 Worker 调度机制将在后续专题中详细介绍。

## 11. 知识自检

学习本篇后，应能够独立回答以下问题。

**API 与 REST**

- [ ] API、HTTP、REST 与 OpenAPI 有什么区别？
- [ ] REST 的无状态约束是否意味着服务器不能保存任务状态？
- [ ] 资源、资源标识和资源表示之间是什么关系？
- [ ] 为什么 REST 风格的 API 不需要将所有业务操作转换为 CRUD？

**接口契约**

- [ ] PUT 与 PATCH 有什么区别？
- [ ] 为什么需要分离创建模型、更新模型、响应模型和数据库模型？
- [ ] 为什么不建议所有接口都返回 HTTP 200？
- [ ] 如何设计便于机器处理的统一错误响应？

**分页与并发控制**

- [ ] 偏移量分页与游标分页的区别是什么？
- [ ] 为什么游标分页需要确定性的排序规则？
- [ ] 幂等键如何避免 Agent 任务重复创建？
- [ ] 幂等性与乐观并发控制分别解决什么问题？

**AI 应用接口**

- [ ] 普通响应、流式响应与后台任务有何区别？
- [ ] 201 Created 与 202 Accepted 应如何选择？
- [ ] 为什么执行失败的 Agent 任务仍可能通过 HTTP 200 返回？
- [ ] 如何设计支持取消、实时进度和断线恢复的 Agent 任务接口？

**接口管理**

- [ ] OpenAPI 如何支持前后端协同开发？
- [ ] Design First 与 Code First 有何区别？
- [ ] 哪些 API 变更可能破坏向后兼容性？
- [ ] API 版本、模型版本和 Agent 配置版本有什么区别？

## 参考资料

| 官方资料 | 对应知识 |
|---|---|
| [Fielding Dissertation — REST](https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm) | REST 架构风格及约束 |
| [RFC 9110 — HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html) | HTTP 方法、状态码及条件请求 |
| [RFC 5789 — PATCH Method for HTTP](https://www.rfc-editor.org/rfc/rfc5789.html) | PATCH 请求方法 |
| [RFC 6902 — JSON Patch](https://www.rfc-editor.org/rfc/rfc6902.html) | JSON 操作序列 |
| [RFC 7396 — JSON Merge Patch](https://www.rfc-editor.org/rfc/rfc7396.html) | JSON 部分更新 |
| [RFC 9457 — Problem Details](https://www.rfc-editor.org/rfc/rfc9457.html) | 标准错误响应 |
| [IETF — Idempotency-Key Internet-Draft](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/) | 幂等键接口约定 |
| [OpenAPI Specification](https://spec.openapis.org/oas/) | HTTP API 描述规范 |
| [Google API Improvement Proposals](https://google.aip.dev/) | 资源、分页及长时间任务设计 |
| [Microsoft REST API Guidelines](https://github.com/microsoft/api-guidelines) | 工程化 API 设计参考 |

说明：本文以稳定的 HTTP 规范为基础，结合截至 2026 年 12 月 7 日的 OpenAPI 规范和相关工程实践编写。接口、SQL、YAML 及任务状态示例用于阐释设计原理，未进行实际服务运行验证。
