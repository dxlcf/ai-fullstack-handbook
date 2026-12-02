---
read_date: null
is_read: false
mastery: null
---

# RESTful API 与接口设计

- **教程 ID：** BE-01
- **所属模块：** 后端开发
- **学习优先级：** P0
- **前置知识：** [CS-04《Web 通信协议》](../01-foundations/04-web-protocols.md)

## 1. API 与 REST 的基本概念

API（Application Programming Interface，应用程序编程接口）是不同软件组件之间进行交互的约定。它规定调用方能够使用哪些功能、如何传递参数、能够获得什么结果，以及如何处理异常。

在 AI 全栈应用中，API 广泛存在于前端与后端、后端与大模型服务、Agent 与外部工具之间。

![图 1　API 在 AI 全栈应用中的作用](assets/01-api-design/01-api-in-fullstack.svg)

*图 1　API 在 AI 全栈应用中的作用*

REST（Representational State Transfer，表述性状态转移）是 Roy Fielding 在 2000 年提出的一种面向分布式超媒体系统的软件架构风格。遵循 REST 架构约束的 API 称为 RESTful API。

REST 不是一种通信协议，也不是一种开发框架，而是一套架构设计原则。

其主要约束如下：

| 约束 | 核心含义 |
|---|---|
| 客户端—服务器 | 分离用户交互与服务端职责 |
| 无状态 | 请求处理不依赖服务器保存的客户端会话上下文 |
| 可缓存 | 明确响应是否允许缓存 |
| 统一接口 | 使用统一的资源访问与交互语义 |
| 分层系统 | 允许代理、网关等中间组件存在 |
| 按需代码（可选） | 服务器可以向客户端提供可执行代码 |

严格意义上的 REST 还要求统一接口具备自描述消息、资源表示操作以及超媒体驱动等特征。实际工程中，许多被称为 RESTful API 的接口主要采用资源导向的 HTTP 接口设计，并不完全满足所有 REST 约束。参见 [Fielding 的 REST 架构论述](https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm)。

## 2. 资源建模与接口设计

### 2.1 面向资源设计

REST 的核心思想是将系统中的业务对象抽象为资源（Resource），使用 URI 标识资源，并通过 HTTP 方法表达操作语义。

例如，一个 AI 知识库系统可以包含以下资源：

| 资源 | 接口路径 |
|---|---|
| 用户 | `/users` |
| 知识库 | `/knowledge-bases` |
| 文档 | `/documents` |
| 聊天会话 | `/conversations` |
| 聊天消息 | `/messages` |
| Agent 任务 | `/tasks` |

资源不一定对应数据库中的一张表，也可以是任务、报告、分析结果等抽象业务对象。JSON 则是资源的一种表示形式。

### 2.2 HTTP 方法与资源操作

以文档管理为例：

| HTTP 方法 | 接口路径 | 业务含义 |
|---|---|---|
| GET | `/documents` | 查询文档列表 |
| GET | `/documents/42` | 获取指定文档 |
| POST | `/documents` | 创建文档 |
| PUT | `/documents/42` | 创建或完整替换指定文档 |
| PATCH | `/documents/42` | 部分更新文档 |
| DELETE | `/documents/42` | 删除文档 |

其中，创建（Create）、读取（Read）、更新（Update）、删除（Delete）统称为 CRUD。

RESTful API 通常推荐使用名词表示资源，通过 HTTP 方法表达操作，而不是为每个操作单独定义一个动词路径。

| 不推荐的设计 | 推荐的设计 |
|---|---|
| `GET /getDocuments` | `GET /documents` |
| `POST /createDocument` | `POST /documents` |
| `POST /updateDocument/42` | `PATCH /documents/42` |
| `POST /deleteDocument/42` | `DELETE /documents/42` |

但 RESTful API 不必机械地将所有业务操作转换为 CRUD。例如，提交模型推理任务可以设计为 `POST /inference-jobs`，而难以自然抽象为资源的业务动作也可以采用明确的操作型接口。

### 2.3 资源之间的关系

可以通过嵌套路径表达资源之间的归属关系：

```http
GET /knowledge-bases/1/documents
GET /conversations/42/messages
GET /tasks/100/results
```

通常应避免过深的路径嵌套，以降低接口复杂度。当子资源具有独立标识时，也可以直接访问该资源，例如 `GET /documents/42`。

## 3. 请求与响应契约

接口契约（API Contract）是客户端与服务器对接口行为的共同约定，包括请求方法、路径、参数、数据类型、返回结构、错误格式及业务语义。

良好的接口契约使前后端能够在不了解彼此内部实现的情况下独立开发。

### 3.1 参数传递方式

| 参数类型 | 英文名称 | 示例 | 主要用途 |
|---|---|---|---|
| 路径参数 | Path Parameter | `/documents/42` | 标识资源 |
| 查询参数 | Query Parameter | `?page=1&limit=20` | 筛选、排序、分页 |
| 首部参数 | Header | `Authorization` | 认证及请求元数据 |
| 请求体 | Request Body | JSON 对象 | 提交结构化业务数据 |

例如，创建文档的接口可以设计为：

```http
POST /api/v1/documents
Content-Type: application/json
```

请求体：

```json
{
  "title": "设备维护手册",
  "knowledge_base_id": 1
}
```

服务器成功创建文档后返回 `201 Created`，并提供资源的位置。

```http
HTTP/1.1 201 Created
Location: /api/v1/documents/42
Content-Type: application/json
```

响应体：

```json
{
  "id": 42,
  "title": "设备维护手册",
  "knowledge_base_id": 1,
  "status": "pending"
}
```

实际设计中还需要明确字段类型、必填字段、默认值、取值范围、空值处理及字段含义。具体的数据模型与验证机制将在 BE-02《Pydantic 与数据验证》中介绍。

### 3.2 HTTP 状态码的选择

接口应使用具有正确业务语义的 HTTP 状态码，而不是无论成功还是失败都返回 `200 OK`。

| 状态码 | 接口设计中的典型用途 |
|---|---|
| 200 | 请求成功并返回结果 |
| 201 | 成功创建资源 |
| 202 | 已接受请求，但处理尚未完成 |
| 204 | 请求成功，无响应体 |
| 400 | 请求存在错误 |
| 401 | 缺少有效认证凭据 |
| 403 | 服务器拒绝执行请求 |
| 404 | 资源不存在或不可见 |
| 409 | 请求与当前资源状态冲突 |
| 422 | 请求内容无法按要求处理 |
| 429 | 请求频率超过限制 |
| 500 | 服务器内部错误 |
| 503 | 服务暂时不可用 |

对于大模型推理、文档索引和 Agent 执行等耗时任务，可以在接受异步处理请求后返回 `202 Accepted`，并提供任务状态查询接口，而不是让客户端始终等待任务执行完成。参见 [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html)。

### 3.3 统一错误响应

错误响应应同时满足机器处理和人工阅读的需求。

[RFC 9457](https://www.rfc-editor.org/rfc/rfc9457.html) 定义了 HTTP API 的标准错误描述格式 Problem Details，其 JSON 媒体类型为 `application/problem+json`。

例如，当目标文档不存在时，服务器返回 HTTP 404，响应体如下：

```json
{
  "type": "https://api.example.com/problems/document-not-found",
  "title": "Document not found",
  "status": 404,
  "detail": "指定的文档不存在",
  "code": "DOCUMENT_NOT_FOUND"
}
```

其中，`type` 标识错误类型，`title` 和 `detail` 描述错误，`status` 对应 HTTP 状态码，`code` 是自定义扩展字段。

客户端应依据稳定的错误类型或错误码处理异常，而不是通过匹配错误描述文本来判断业务逻辑。同时，错误响应不应暴露服务器堆栈、密钥及数据库内部信息。

## 4. 分页、筛选与排序

当资源数量较多时，不应一次性返回全部数据。分页（Pagination）能够控制单次请求的数据量，减少网络传输和服务端开销。

常见分页方式如下：

| 分页方式 | 示例 | 特点 |
|---|---|---|
| 页码分页 | `?page=2&page_size=20` | 直观，支持跳页 |
| 偏移量分页 | `?offset=20&limit=20` | 实现简单 |
| 游标分页 | `?cursor=abc&limit=20` | 适合连续读取动态数据 |

![图 2　偏移量分页与游标分页的区别](assets/01-api-design/02-pagination.svg)

*图 2　偏移量分页与游标分页的区别*

对于普通后台管理系统，页码分页通常足够使用；对于聊天历史、Agent 执行记录等持续增长的数据，游标分页通常更合适。游标分页应采用稳定的排序规则，但它并不天然保证并发修改下的数据快照一致性。

分页、筛选和排序也可以组合使用：

```http
GET /documents?status=ready&sort=-created_at&limit=20
```

该接口表示查询状态为 `ready` 的文档，按照创建时间降序排列，最多返回 20 条记录。其中 `-created_at` 是本接口约定的排序语法，并非 HTTP 标准。

## 5. 接口幂等性

幂等性（Idempotency）是指相同请求重复执行时，其预期业务效果与执行一次相同。

| 方法 | 默认幂等语义 |
|---|---|
| GET | 是 |
| PUT | 是 |
| DELETE | 是 |
| POST | 不保证 |
| PATCH | 不保证 |

幂等性在 AI 应用中尤其重要。例如，客户端提交 Agent 任务后发生网络超时，但服务器实际上已经创建了任务。如果客户端直接重新发送请求，就可能重复启动 Agent，产生额外的模型调用和费用。

一种常见的接口设计方式是使用幂等键（Idempotency Key）。

```http
POST /api/v1/tasks
Idempotency-Key: task-request-001
```

![图 3　基于幂等键避免重复创建任务](assets/01-api-design/03-idempotency-key.svg)

*图 3　基于幂等键避免重复创建任务*

服务端需要明确幂等键的作用范围、有效期以及重复请求的处理规则。相同幂等键对应不同请求内容时，应按照接口契约拒绝冲突请求。

需要注意，仅传递幂等键并不能自动实现幂等性，服务器还需要提供相应的去重和并发控制机制。具体实现归 SYS-02《系统可靠性与性能设计》。

## 6. API 版本管理

随着业务发展，API 的字段、功能和行为可能发生变化。版本管理用于降低接口升级对已有客户端的影响。

常见的版本管理方式包括：

| 方式 | 示例 |
|---|---|
| URL 路径版本 | `/api/v1/documents` |
| 查询参数版本 | `/documents?version=1` |
| HTTP 首部版本 | `API-Version: 1` |
| 媒体类型版本 | `Accept: application/vnd.example.v1+json` |

对于一般的 Web 应用，URL 路径版本管理简单直观，便于开发和维护。

接口演进应尽量保持向后兼容。新增可选字段通常属于兼容性变更，而删除字段、改变字段类型、增加必填参数或改变原有业务语义，则可能破坏已有客户端。

当必须进行不兼容变更时，可以发布新版本，并为旧版本提供合理的迁移和弃用周期。

## 7. OpenAPI 与接口文档

OpenAPI Specification（OAS）是一种与编程语言无关的 HTTP API 描述规范，用于以结构化形式记录接口契约。参见 [OpenAPI Specification v3.1.1](https://spec.openapis.org/oas/v3.1.1.html)。

OpenAPI 文档通常采用 JSON 或 YAML 格式，能够描述接口路径、请求方法、参数、数据模型、响应状态码、认证方式等信息。

![图 4　OpenAPI 接口文档的工程应用](assets/01-api-design/04-openapi-workflow.svg)

*图 4　OpenAPI 接口文档的工程应用*

需要区分以下概念：

| 概念 | 主要职责 |
|---|---|
| REST | 软件架构风格 |
| HTTP | 应用层通信协议 |
| OpenAPI | HTTP API 描述规范 |
| Swagger UI | 接口文档展示与交互工具 |
| FastAPI | Python Web 开发框架 |
| Pydantic | 数据建模与验证工具 |

OpenAPI 并不限定接口必须遵循 REST 架构。FastAPI 可以根据路由、参数及数据模型生成 OpenAPI 文档，从而减少人工维护接口文档的工作量。

## 8. 知识自检

学习本篇后，应能够回答以下问题：

1. REST、HTTP 和 API 三者有什么区别？
2. 为什么 RESTful API 通常使用名词表示资源？
3. PUT 与 PATCH 有什么区别？
4. 路径参数、查询参数和请求体分别适用于什么场景？
5. 为什么不建议所有接口都返回 HTTP 200？
6. 偏移量分页与游标分页有什么区别？
7. 如何避免网络重试导致 Agent 任务重复创建？
8. OpenAPI 与 Swagger UI 分别解决什么问题？

对于 AI 全栈开发工程师而言，掌握 RESTful API 的重点不是记忆接口命名规则，而是能够设计**语义明确、契约稳定、易于调用、便于维护的业务接口**，为后续 FastAPI 开发、大模型服务集成和 Agent 工具设计建立基础。

## 参考资料

1. [Roy Fielding — Representational State Transfer (REST)](https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm)
2. [RFC 9110 — HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html)
3. [RFC 9457 — Problem Details for HTTP APIs](https://www.rfc-editor.org/rfc/rfc9457.html)
4. [OpenAPI Specification v3.1.1](https://spec.openapis.org/oas/v3.1.1.html)
