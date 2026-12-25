---
read_date: null
is_read: false
mastery: null
---

# Model Context Protocol（MCP）

- **教程 ID：** AG-08
- **所属模块：** AI Agent、MCP 与智能体工程
- **学习优先级：** P0（核心）
- **前置知识：** [AG-03《Agent 工具设计与执行》](03-agent-tools.md)、[CS-04《Web 通信协议》](../01-foundations/04-web-protocols.md)
- **适用规范：** MCP 2026-07-28
- **官方资料查阅日期：** 2026-12-01
- **最后更新日期：** 2026-12-01

本文依据截至查阅日期最新的 MCP 正式规范 **2026-07-28** 编写。该版本于 2026 年 7 月 28 日正式发布，采用无状态协议核心、逐请求能力协商及标准化扩展机制。全文以当前正式规范为准，不展开历史版本比较。参见 [MCP 正式规范](https://modelcontextprotocol.io/specification/2026-07-28)及[基础协议](https://modelcontextprotocol.io/specification/2026-07-28/basic)。

## 1. 学习目标与适用范围

在 Agent 工具设计中，我们已经学习了如何将 Python 函数、HTTP API、数据库查询和机器学习算法封装为 Agent 可以使用的工具。然而，当 AI 应用需要接入大量外部系统，或者多个 AI 应用需要共享同一组工具时，逐个开发专用集成接口会带来较高的维护成本。

模型上下文协议（Model Context Protocol，MCP）为解决这一问题提供了标准化方案，使 AI 应用能够以统一的方式发现、访问和使用外部工具、数据资源及提示词模板。

对于 AI 全栈开发工程师，本篇重点掌握以下内容：

- MCP 的基本概念、设计目的及适用场景。
- Host、Client 和 Server 的架构及职责。
- JSON-RPC、能力协商、服务发现及请求生命周期。
- Tools、Resources、Prompts 等核心能力。
- stdio 与 Streamable HTTP 传输机制。
- MCP 与 Function Calling、Agent 框架及传统 API 的关系。
- MCP 的授权、安全边界及全栈系统集成方式。

本篇侧重协议原理与工程应用，不深入展开协议 SDK 的内部实现、完整项目开发及 OAuth 底层规范。

## 2. MCP 概述

### 2.1 什么是 MCP

MCP 是一种开放的应用层协议，用于标准化 AI 应用与外部数据源、工具及其他能力之间的交互。

它定义了通信双方如何表达请求、发现可用能力、描述工具参数、执行工具以及返回结果，从而降低 AI 应用接入外部系统的复杂度。

例如，以下能力都可以通过 MCP Server 暴露给 AI 应用：

| 应用领域 | 可以提供的能力 |
| --- | --- |
| 文件系统 | 读取文件、查询目录 |
| 数据库 | 查询业务数据、获取数据库结构 |
| 软件开发 | 查询 GitHub Issue、读取代码仓库 |
| 企业办公 | 搜索企业文档、查询日程 |
| 知识库 | 检索知识、读取参考资料 |
| 智能制造 | 查询设备状态、执行故障诊断、调用仿真算法 |

MCP 本身不提供这些业务能力，而是规定 AI 应用如何通过统一协议访问这些能力。

### 2.2 为什么需要 MCP

假设有三个 AI 应用需要接入文件系统、数据库和 GitHub。如果每个应用都采用独立的接口适配方式，就可能需要分别维护多组集成代码。

![独立接口集成与 MCP 标准化集成](assets/08-mcp/01-standardized-integration.svg)

*图 1　独立接口集成与 MCP 标准化集成*

在理想化的集成场景中，若存在 $N$ 个 AI 应用和 $M$ 个外部系统，独立适配可能需要 $N\times M$ 组接口实现，而采用统一协议后，协议适配工作可以趋近于 $N+M$ 组。

这描述的是接口复用的优势，而非实际网络连接数或严格的开发成本计算。具体业务逻辑、权限管理和服务部署仍然需要独立完成。

需要注意，图中的 MCP 统一协议表示共同的通信标准，并不意味着系统必须部署一个集中式 MCP 网关。

### 2.3 MCP 的技术定位

MCP 属于 AI 应用的外部能力集成层，而不是大语言模型本身的组成部分。

| 技术 | 主要职责 |
| --- | --- |
| LLM | 理解信息、推理和生成决策 |
| Function Calling | 让模型生成结构化工具调用请求 |
| Agent | 组织模型决策、工具执行和反馈过程 |
| MCP | 标准化外部能力的发现与访问 |
| LangGraph | 组织有状态的 Agent 工作流 |
| RESTful API | 提供通用业务服务接口 |
| RAG | 检索外部知识并构建生成上下文 |

MCP 不负责训练模型、任务规划、记忆管理或知识检索算法，也不要求 AI 应用必须采用某个特定的 Agent 框架。

## 3. MCP 的系统架构

### 3.1 Host、Client 与 Server

MCP 采用 Host–Client–Server 架构。其中，Host 负责 AI 应用的整体运行，Client 负责协议通信，Server 负责提供外部能力。

![MCP Host、Client、Server 与外部系统的架构关系](assets/08-mcp/02-host-client-server.svg)

*图 2　MCP Host–Client–Server 架构*

| 组件 | 中文名称 | 核心职责 |
| --- | --- | --- |
| Host | 宿主应用 | 管理模型、上下文、Client、用户授权及安全策略 |
| Client | 客户端 | 发现 Server 能力、发送协议请求、接收响应 |
| Server | 服务端 | 暴露 Tools、Resources、Prompts 等能力 |
| External System | 外部系统 | 提供实际的数据、算法或业务功能 |

在逻辑架构中，一个 Host 可以管理多个 MCP Client，而每个 Client 对应一个 MCP Server。Server 可以是本地子进程，也可以是独立部署的远程服务。参见 [Architecture](https://modelcontextprotocol.io/specification/2026-07-28/architecture)。

### 3.2 Host：宿主应用

Host 是用户实际使用的 AI 应用，也是整个系统的协调中心。例如 AI 编程助手、AI 聊天应用或者企业 Agent 平台。

在自研 AI 全栈系统中，Host 的主要职责通常由 FastAPI 后端及其 Agent 运行时承担，React 前端负责用户交互。

Host 决定哪些 Server 可以接入、哪些工具可以提供给模型、如何组织工具结果，以及何时需要用户授权。不同 Server 之间的数据交换也应由 Host 控制，而不是默认共享完整对话和上下文。

### 3.3 Client：协议客户端

Client 是 Host 内部与特定 MCP Server 通信的组件，主要负责协议版本处理、能力发现、请求发送、响应解析和订阅管理。

Client 可以通过 MCP SDK 实现。它不一定是浏览器，也不是大语言模型本身。

### 3.4 Server：能力提供者

Server 负责将外部系统中的功能或数据转换为符合 MCP 规范的能力。

例如，一个数据库 MCP Server 可以调用 PostgreSQL，一个设备诊断 MCP Server 可以调用 Python 编写的故障诊断算法，而一个 GitHub MCP Server 可以通过 GitHub API 获取仓库信息。

Server 通常应具有明确的业务职责，而不是承担整个 Agent 的规划与执行逻辑。

## 4. MCP 的核心能力

### 4.1 Tools、Resources 与 Prompts

MCP Server 的三类核心能力分别是工具（Tools）、资源（Resources）和提示词模板（Prompts）。

![Tools 执行操作、Resources 提供数据、Prompts 组织任务指令](assets/08-mcp/server-capabilities.svg)

| 对比维度 | Tools | Resources | Prompts |
| --- | --- | --- | --- |
| 核心目的 | 执行功能 | 获取上下文数据 | 获取可复用任务模板 |
| 典型使用主导方 | 模型 | 宿主应用 | 用户 |
| 标识方式 | Name | URI | Name |
| 发现方法 | `tools/list` | `resources/list` | `prompts/list` |
| 使用方法 | `tools/call` | `resources/read` | `prompts/get` |
| 是否可能产生业务副作用 | 是 | 通常为读取 | 获取模板本身不执行任务 |

上述主导方是协议建议的典型交互模式，而不是强制规定的用户界面行为。参见 [Tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)、[Resources](https://modelcontextprotocol.io/specification/2026-07-28/server/resources)及[Prompts](https://modelcontextprotocol.io/specification/2026-07-28/server/prompts)。

对于 Agent 开发岗位，Tools 是最需要深入掌握的能力，Resources 和 Prompts 则是理解完整 MCP 协议的重要组成部分。

### 4.2 Tools：工具

Tool 是 MCP Server 暴露的可调用功能，可以用于查询数据、执行计算、调用业务接口或者执行具有副作用的操作。

一个 MCP Tool 的主要描述字段包括：

| 字段 | 含义 |
| --- | --- |
| `name` | 工具标识 |
| `title` | 可选的可读名称 |
| `description` | 工具功能描述 |
| `inputSchema` | 输入参数的 JSON Schema |
| `outputSchema` | 可选的结构化输出 Schema |
| `annotations` | 可选的工具行为提示，例如只读性、幂等性 |

例如，工业设备查询工具可以具有如下定义：

```json
{
  "name": "get_device_status",
  "description": "查询指定工业设备的运行状态",
  "inputSchema": {
    "type": "object",
    "properties": {
      "device_id": {
        "type": "string",
        "description": "设备编号"
      }
    },
    "required": ["device_id"]
  }
}
```

Host 可以将该工具定义转换为模型 API 支持的 Function Calling 格式，使模型了解工具用途及参数要求。

工具调用完成后，Server 可以通过 `content` 返回文本、图像、音频、资源链接等内容，也可以通过 `structuredContent` 返回供程序处理的 JSON 数据。若定义了 `outputSchema`，结构化结果必须符合该 Schema。参见 [Tools：Tool Result](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)。

工具的命名、粒度、参数契约及执行可靠性参见 [AG-03《Agent 工具设计与执行》](03-agent-tools.md)。

### 4.3 Resources：资源

Resource 是 Server 提供给 Host 的上下文数据，每项资源通过 URI 进行标识。

例如：

```text
file:///documents/device-manual.pdf
factory://devices/M001/config
database://production/schema
```

这些 URI 可以代表本地文件、设备配置或数据库结构，不一定是能够通过浏览器直接访问的 HTTP 地址。

主要协议方法如下：

| 方法 | 作用 |
| --- | --- |
| `resources/list` | 获取资源列表 |
| `resources/read` | 根据 URI 读取资源内容 |
| `resources/templates/list` | 获取参数化资源 URI 模板 |

资源内容可以是文本，也可以是二进制数据。Host 可以根据用户选择或应用逻辑读取资源，并决定是否将其加入模型上下文。

**Resource 与 RAG 并不是同一概念。** Resource 提供标准化的数据访问方式，而 RAG 负责知识检索与上下文构建。一个 RAG 检索服务也可以通过 MCP Tool 暴露给 Agent。

### 4.4 Prompts：提示词模板

Prompt 是 Server 提供的可复用提示词模板，可以包含参数，并在获取时生成供模型使用的消息。

例如，工业故障诊断 Server 可以提供名为 `diagnose_device` 的模板，接收设备编号、异常现象等参数，生成统一的故障分析指令。

客户端通过 `prompts/list` 发现模板，通过 `prompts/get` 传入参数并获取对应的消息内容。

MCP Prompt 的作用是提供和组织提示词，而不是直接调用模型或自动执行整个工作流。实际的模型调用仍由使用该模板的应用组织完成。

### 4.5 Client 提供的能力

除了 Server 提供的能力，Client 也可以提供可供 Server 请求的功能。

| 能力 | 作用 | 当前规范中的状态 |
| --- | --- | --- |
| Elicitation | 向用户请求补充信息 | 可选，重点了解 |
| Sampling | 请求客户端调用语言模型 | 已弃用，不建议新实现采用 |
| Roots | 提供相关文件或目录的范围信息 | 已弃用，不建议新实现采用 |

Elicitation 可以用于补充工具执行所缺少的用户输入，例如要求用户填写报告类型或选择分析范围。Sampling 和 Roots 虽然仍保留在 2026-07-28 规范中，但已经被明确标记为弃用，新系统不宜将其作为核心设计依赖。参见 [Elicitation](https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation)、[Sampling](https://modelcontextprotocol.io/specification/2026-07-28/client/sampling)及[Roots](https://modelcontextprotocol.io/specification/2026-07-28/client/roots)。

## 5. MCP 消息与通信机制

### 5.1 JSON-RPC 2.0

MCP 使用 JSON-RPC 2.0 作为消息格式。JSON-RPC 是一种远程过程调用协议，通过方法名称、参数和请求标识描述一次远程操作。

MCP 主要包含三类消息：

| 消息类型 | 作用 | 主要字段 |
| --- | --- | --- |
| Request | 发起操作请求 | `jsonrpc`、`id`、`method`、`params` |
| Response | 返回请求处理结果 | `jsonrpc`、`id`、`result` 或 `error` |
| Notification | 发送事件通知 | `jsonrpc`、`method`、`params` |

Request 通过 `id` 标识尚未完成的请求，Response 使用相同的 `id` 与请求建立对应关系。Notification 不包含请求 `id`，不要求返回 JSON-RPC 响应。

在 MCP 2026-07-28 规范中，独立的 JSON-RPC 请求由 Client 发起，Server 返回响应或通知。Server 需要 Client 提供额外输入时，则通过后文介绍的多轮请求机制实现。

### 5.2 MCP 工具调用消息

下面是一条符合当前规范基本结构的工具调用请求：

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "get_device_status",
    "arguments": {
      "device_id": "M001"
    },
    "_meta": {
      "io.modelcontextprotocol/protocolVersion": "2026-07-28",
      "io.modelcontextprotocol/clientCapabilities": {}
    }
  }
}
```

其中，`method` 表示 MCP 协议方法，`name` 表示需要执行的具体业务工具，`arguments` 表示业务参数，`_meta` 携带协议元数据。

Server 执行工具后，可以返回如下响应：

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "resultType": "complete",
    "content": [
      {
        "type": "text",
        "text": "设备 M001 正常运行，温度 65°C。"
      }
    ],
    "structuredContent": {
      "device_id": "M001",
      "status": "running",
      "temperature": 65
    },
    "isError": false
  }
}
```

以上是说明协议结构的示意性消息，数据为虚构的设备状态，不代表真实查询结果。

### 5.3 无状态协议

MCP 2026-07-28 的核心设计是无状态（Stateless）协议。每次请求都应包含处理该请求所需的协议版本和客户端能力等信息，不依赖此前建立的协议级会话。

每个请求的 `params._meta` 中必须包含：

| 字段 | 用途 |
| --- | --- |
| `io.modelcontextprotocol/protocolVersion` | 声明当前使用的协议版本 |
| `io.modelcontextprotocol/clientCapabilities` | 声明当前请求可使用的客户端能力 |
| `io.modelcontextprotocol/clientInfo` | 客户端名称和软件版本，推荐提供 |

Server 可以根据这些信息独立处理请求。参见[基础协议](https://modelcontextprotocol.io/specification/2026-07-28/basic)。

需要注意，**协议无状态不等于业务无状态。**

例如，一个仿真 MCP Server 可以通过数据库保存仿真任务，并向 Client 返回 `simulation_id`。后续查询进度或读取结果时，Client 显式传入该 ID。

```text
create_simulation(...)
    → simulation_id

get_simulation_status(simulation_id)
    → status

get_simulation_result(simulation_id)
    → result
```

业务状态由 Server 自行持久化，而不是依赖 MCP 连接隐式保存。这种设计有利于服务重启恢复、负载均衡和横向扩展。

### 5.4 服务发现与能力协商

能力协商（Capability Negotiation）用于确定 Client 和 Server 各自支持哪些协议功能。

Server 必须实现 `server/discover` 方法，Client 可以使用该方法了解 Server 的软件信息、支持的协议版本及可用能力，但不必在每次业务请求前调用。

一个简化的发现结果如下：

```json
{
  "resultType": "complete",
  "supportedVersions": ["2026-07-28"],
  "capabilities": {
    "tools": {},
    "resources": {},
    "prompts": {}
  }
}
```

这里展示的是 JSON-RPC 响应中的 `result` 部分。

如果 Client 请求了不受 Server 支持的协议版本，Server 会返回 `UnsupportedProtocolVersionError`，并提供支持的版本列表，由 Client 选择双方共同支持的版本或报告错误。参见 [Discovery](https://modelcontextprotocol.io/specification/2026-07-28/server/discover)及[基础协议](https://modelcontextprotocol.io/specification/2026-07-28/basic)。

能力声明只表示技术功能受到支持，不代表当前用户已经获得相应权限。例如，Server 支持 Tools，并不意味着所有用户都有权调用其中的写入工具。

### 5.5 多轮请求（MRTR）

多轮请求（Multi Round-Trip Requests，MRTR）用于处理 Server 在执行过程中还需要额外输入的场景。

例如，用户要求生成设备分析报告，但尚未指定报告类型。

![MCP 多轮请求：请求、补充输入、重新请求与最终结果](assets/08-mcp/03-mrtr.svg)

*图 3　MCP 多轮请求机制*

Server 首先返回 `resultType: "input_required"`，并通过 `inputRequests` 描述所需输入。Client 获取相关信息后，使用新的 JSON-RPC 请求 ID 重新提交原操作，同时携带 `inputResponses`，以及 Server 提供的 `requestState`（如果存在）。当所需信息齐备后，Server 返回 `resultType: "complete"`。参见 [Multi Round-Trip Requests](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr)。

这使工具执行过程中需要的交互可以在无状态协议模型下完成。业务实现仍需保证重复提交不会意外产生重复副作用。

### 5.6 订阅、通知与缓存

MCP 支持通过订阅机制感知 Server 中的能力和资源变化，减少重复查询。

Client 可以通过 `subscriptions/listen` 建立订阅，并接收所选择的通知类型。

| 通知方法 | 含义 |
| --- | --- |
| `notifications/tools/list_changed` | 工具列表发生变化 |
| `notifications/resources/list_changed` | 资源列表发生变化 |
| `notifications/resources/updated` | 指定资源内容发生变化 |
| `notifications/prompts/list_changed` | 提示词模板列表发生变化 |
| `notifications/progress` | 当前操作的执行进度通知，不属于列表变更订阅 |

对于支持缓存的发现、列表及资源读取结果，MCP 定义了两个缓存字段：

- `ttlMs`：结果允许被视为新鲜数据的时间，单位为毫秒。
- `cacheScope`：缓存的共享范围，`public` 表示可以跨用户共享，`private` 表示限制在相应授权上下文内。

例如，Client 可以缓存短时间内不会发生变化的工具列表，减少网络请求和重复解析。涉及用户权限的工具列表则必须注意缓存隔离。参见 [Subscriptions](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/subscriptions)及[基础协议](https://modelcontextprotocol.io/specification/2026-07-28/basic)。

## 6. MCP 的传输机制

JSON-RPC 定义了消息的内容与语义，传输机制（Transport）则定义了消息如何在 Client 和 Server 之间传递。

MCP 当前定义了两种标准传输机制：stdio 和 Streamable HTTP。

### 6.1 stdio：标准输入输出

stdio 主要适用于本地 MCP Server。Client 启动 Server 子进程，并通过标准输入（stdin）和标准输出（stdout）进行通信。

![stdio 通过标准输入输出交换 MCP 消息，标准错误用于日志](assets/08-mcp/04-stdio.svg)

*图 4　stdio 进程间通信机制*

stdio 使用换行符划分 JSON-RPC 消息，每行包含一条完整消息。

Server 的 `stdout` 只能输出合法的 MCP 消息，普通日志和调试信息应输出至 `stderr`，否则 Client 可能无法正确解析消息。参见 [stdio](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/stdio)。

这种方式不需要独立开放 HTTP 端口，适合本地文件工具、命令行工具、AI 编程助手及本地 Python 算法服务。

### 6.2 Streamable HTTP

Streamable HTTP 适用于独立运行的 MCP 服务，尤其适合远程访问和企业级部署。

Server 对外提供统一的 HTTP Endpoint，例如：

```text
https://mcp.example.com/mcp
```

Client 通过 HTTP POST 发送 JSON-RPC 消息，Server 可以根据操作需求选择两种响应形式。

![Streamable HTTP 的普通 JSON 响应和 SSE 流式响应](assets/08-mcp/05-streamable-http.svg)

*图 5　Streamable HTTP 的两种响应方式*

| 响应类型 | 说明 |
| --- | --- |
| `application/json` | 一次性返回 JSON-RPC 响应 |
| `text/event-stream` | 通过 SSE 发送相关通知及最终响应 |

Client 必须支持这两种响应方式。普通 SSE 响应流与发起它的请求关联，长时间的资源变化订阅则通过 `subscriptions/listen` 建立。

对于 HTTP 传输，还需要关注以下请求首部：

```http
POST /mcp HTTP/1.1
Host: mcp.example.com
Content-Type: application/json
Accept: application/json, text/event-stream
MCP-Protocol-Version: 2026-07-28
Mcp-Method: tools/call
Mcp-Name: get_device_status
```

`MCP-Protocol-Version` 表示协议版本，`Mcp-Method` 表示调用方法，`Mcp-Name` 用于标识被调用的工具、提示词或被读取的资源。首部中的相关信息必须与消息体一致，便于网关进行路由、监控和请求检查。参见 [Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http)。

### 6.3 两种传输机制的选型

| 对比维度 | stdio | Streamable HTTP |
| --- | --- | --- |
| 通信方式 | 进程标准输入输出 | HTTP POST、JSON、SSE |
| 典型运行位置 | 本地子进程 | 独立 HTTP 服务 |
| Server 启动方式 | 通常由 Client 启动 | 独立启动与部署 |
| 网络端口 | 无需 HTTP 端口 | 需要 HTTP Endpoint |
| 凭据管理 | 环境变量、本地配置等 | HTTP 授权机制 |
| 多客户端共享 | 不适合作为共享远程服务 | 适合 |
| 典型场景 | AI Coding、本地工具 | 企业服务、分布式 AI 应用 |

对于企业级 AI 全栈系统，远程共享服务通常优先考虑 Streamable HTTP；对于本地开发工具和单机算法工具，可以优先考虑 stdio。

HTTP 和 SSE 的底层原理参见 [CS-04《Web 通信协议》](../01-foundations/04-web-protocols.md)。

## 7. MCP 请求生命周期

一次典型的 MCP 工具访问过程如下。

![MCP 服务发现、工具列表查询和工具调用的典型时序](assets/08-mcp/06-request-lifecycle.svg)

*图 6　典型 MCP 工具访问流程*

整个生命周期包括以下阶段：

| 阶段 | 主要操作 |
| --- | --- |
| 建立传输 | 启动子进程或确定远程服务地址 |
| 服务发现 | 获取 Server 支持的版本与能力 |
| 能力获取 | 查询工具、资源和提示词列表 |
| 请求执行 | 调用工具、读取资源或获取提示词 |
| 结果处理 | 解析响应、处理错误、组织上下文 |
| 资源释放 | 结束请求、关闭订阅或终止子进程 |

服务发现并不是强制的初始化握手，每次协议请求均独立携带必要的版本和客户端能力信息。

### 7.1 进度与取消

对于耗时操作，Client 可以通过进度令牌请求进度通知，Server 可以使用 `notifications/progress` 报告执行情况。

取消正在执行的请求时，不同传输方式采用不同机制：

- stdio：Client 发送 `notifications/cancelled` 通知。
- Streamable HTTP：Client 关闭该请求对应的 SSE 响应流。

取消请求不代表已经产生的业务副作用一定被撤销。例如，某项数据库修改已经提交，就不能仅通过取消 MCP 请求实现事务回滚。

### 7.2 错误处理

MCP 应用需要区分传输错误、协议错误和工具执行错误。

| 错误层次 | 典型场景 | 处理方式 |
| --- | --- | --- |
| 传输错误 | 网络断开、连接超时 | 检查连接与服务状态 |
| HTTP 授权错误 | Token 失效、权限不足 | 检查认证及授权范围 |
| JSON-RPC 协议错误 | 未知方法、未知工具、非法请求 | 检查请求格式与协议版本 |
| 工具执行错误 | 参数业务校验失败、外部 API 异常 | 处理工具反馈，必要时调整参数 |

JSON-RPC 协议错误通过 `error` 字段返回，而工具执行错误通常通过工具结果中的 `isError: true` 表示。参见 [Tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)。

因此，`resultType: "complete"` 仅表示该请求已经得到最终结果，并不保证业务操作成功。即使 HTTP 状态码为 200，应用仍需检查协议和工具执行结果。

## 8. MCP 与 Function Calling 的关系

Function Calling 和 MCP 是 AI Agent 开发中容易混淆的两个概念。

Function Calling 解决的是模型如何表达工具调用意图，而 MCP 解决的是应用如何标准化发现和访问外部能力。

![Function Calling 负责模型调用意图，MCP 负责外部能力访问](assets/08-mcp/07-function-calling.svg)

*图 7　Function Calling 与 MCP 的协同关系*

例如，当用户要求查询某台设备的状态时，完整执行过程为：

1. Host 通过 MCP Client 获取可用工具列表。
2. Host 将允许使用的 MCP Tool 转换为模型支持的工具定义。
3. LLM 通过 Function Calling 生成工具名称和参数。
4. Host 验证参数、检查权限，并通过 MCP Client 发起 `tools/call`。
5. MCP Server 执行实际的设备查询操作。
6. Host 将工具结果转换为模型能够接收的消息，交回 LLM。
7. LLM 根据查询结果生成最终回答，或者继续调用其他工具。

| 对比维度 | Function Calling | MCP |
| --- | --- | --- |
| 所属层次 | 模型交互层 | 外部能力集成层 |
| 通信对象 | 模型与宿主应用 | MCP Client 与 Server |
| 主要作用 | 表达工具调用意图 | 发现并访问外部能力 |
| 是否负责实际业务执行 | 否 | Server 负责实际执行 |
| 是否支持资源和提示词发现 | 不属于其主要职责 | 支持 |
| 是否依赖特定模型 API | 通常存在供应商接口差异 | 协议本身与模型无关 |

两者既不是替代关系，也不是强制绑定关系。Function Calling 可以直接调用本地工具而不使用 MCP，普通程序也可以不经过 LLM，直接作为 MCP Client 访问 Server。

模型层的工具调用机制参见 [LM-06《结构化输出与 Function Calling》](../05-llm/06-structured-output-and-tool-calling.md)。

## 9. MCP 授权与安全机制

### 9.1 MCP Authorization

对于需要访问受保护数据的远程 MCP Server，必须建立相应的身份认证和授权机制。

MCP 的 HTTP 授权规范以 OAuth 2.1 草案及相关 OAuth 标准为基础，涉及三个主要组件。

| 组件 | OAuth 角色 |
| --- | --- |
| MCP Client | OAuth Client |
| MCP Server | Resource Server，资源服务器 |
| Authorization Server | 授权服务器 |

典型授权流程如下：

![MCP Client、授权服务器与 MCP Server 的 OAuth 授权流程](assets/08-mcp/08-authorization.svg)

*图 8　MCP HTTP 授权简化流程*

Client 可以根据受保护资源的元数据发现授权服务器，完成相应授权流程并获取 Access Token，随后在 HTTP 请求中携带：

```http
Authorization: Bearer <access_token>
```

Server 需要验证 Token 的有效性、目标资源及访问权限，而不是仅判断 Token 是否存在。

需要注意，MCP 的授权机制属于可选协议组件，HTTP 服务在支持该机制时应遵循相应规范；stdio 通常通过环境变量等方式取得凭据。参见 [Authorization](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)。

OAuth、JWT、Scope 和 RBAC 的通用原理参见 [BE-09《认证、授权与会话管理》](../03-backend/09-authentication-and-authorization.md)。

### 9.2 MCP 的信任边界

MCP 解决了标准化连接问题，但并不能自动保证所连接服务的可信性。

Server 可能返回恶意工具描述、不可信文档或者包含间接提示词注入（Indirect Prompt Injection）的执行结果。因此，Host 和 Server 均需要建立安全边界。

| 安全风险 | 防护原则 |
| --- | --- |
| 恶意 MCP Server | 审查来源、运行权限及依赖 |
| Tool Poisoning（工具投毒） | 不盲目信任工具描述和注解 |
| Prompt Injection | 将外部资源和工具结果视为不可信数据 |
| 越权调用 | Server 独立检查用户及资源权限 |
| Token 泄露 | 安全保存凭据，不将 Token 暴露给模型 |
| Token Passthrough | 不接受或直接转发面向其他服务的 Token |
| 跨用户数据泄露 | 实施租户隔离及缓存权限隔离 |
| DNS Rebinding | 校验 HTTP Origin，保护本地服务 |
| 高风险写入操作 | 实施最小权限、明确授权及必要的人工审批 |

尤其需要注意，工具注解中的 `readOnlyHint`、`destructiveHint` 和 `idempotentHint` 只是对工具行为的提示，不能替代实际的权限控制与安全验证。

运行时权限、沙箱及人工审批机制参见 [AG-07《Agent Harness 与人机协同》](07-agent-harness.md)。

## 10. MCP 扩展机制

MCP 支持通过扩展（Extensions）提供核心协议之外的可选功能。扩展需要通信双方声明支持，并显式启用。

对于 AI 全栈开发岗位，以下扩展值得了解。

**MCP Apps**

允许 Server 提供可在支持该扩展的 Host 中呈现的交互式界面，例如图表、表单、数据看板及可操作组件。

**MCP Tasks**

用于长时间运行的异步操作，支持任务句柄、状态轮询及执行过程中的补充输入，适合复杂计算、报告生成与仿真任务。

**Authorization Extensions**

补充机器间授权、企业集中式授权等场景所需的协议能力。

扩展不属于所有 MCP 实现必须支持的基础能力。因此，在技术选型时不仅要检查 Client 和 Server 支持的协议版本，还要检查双方及 SDK 对具体扩展的支持情况。参见 [Extensions Overview](https://modelcontextprotocol.io/extensions/overview)。

## 11. MCP 在 AI 全栈开发中的应用

### 11.1 典型系统架构

在以 React、FastAPI 和 LangGraph 为主要技术栈的 AI 全栈系统中，MCP 通常位于 Agent 与外部业务服务之间。

![React、FastAPI、LangGraph 和 MCP Server 的系统架构](assets/08-mcp/09-fullstack-architecture.svg)

*图 9　MCP 在 AI 全栈系统中的位置*

这里实际上存在三个不同的通信边界：

| 通信边界 | 技术机制 |
| --- | --- |
| React 与 FastAPI | HTTP API、SSE |
| Agent 与 LLM | 模型 API、Function Calling |
| MCP Client 与 MCP Server | MCP、JSON-RPC、标准传输机制 |

前端不一定需要直接连接 MCP Server。对于需要保护凭据、组织 Agent 工作流及实施用户权限管理的企业应用，通常由后端集中管理 MCP Client 更为合适。

### 11.2 MCP SDK 与框架集成

实际开发通常使用 SDK 完成协议消息处理，而不是手动实现整个 JSON-RPC 通信层。

| 开发工具 | 主要用途 |
| --- | --- |
| MCP Python SDK | 开发 Python MCP Server 和 Client |
| MCP TypeScript SDK | 开发 Node.js 环境中的 Server 和 Client |
| FastMCP | 提供较高层的 Python MCP 开发抽象 |
| LangChain MCP Adapters | 将 MCP 能力适配为 LangChain 工具等组件 |
| MCP Inspector | 调试服务连接、能力发现及工具调用 |
| MCP Registry | 查找和发现已发布的 MCP Server |

对于 Python 技术路线，重点理解如何注册工具、声明参数契约、启动 Server、创建 Client、获取工具列表以及执行工具调用即可。

SDK 的软件包版本与 MCP 协议版本是不同的概念。使用具体 SDK 时，应核对其实际支持的协议版本、传输方式及扩展能力，而不能仅根据软件包版本号判断是否支持全部规范功能。

### 11.3 MCP、REST API 与本地工具的选型

并非所有 Agent 工具都需要封装为 MCP Server。

| 业务场景 | 推荐方式 |
| --- | --- |
| 单个 Agent 内部的简单计算函数 | 本地 Python Tool |
| 普通前后端业务接口 | RESTful API |
| 已有企业业务系统 | 保留原 API，按需增加 MCP 封装 |
| 多个 AI 应用需要复用外部工具 | MCP Server |
| 对接第三方 AI 工具生态 | MCP Client |
| 独立的企业算法服务 | 根据复用需求选择 API 或 MCP |

MCP 的主要价值在于标准化、可发现性及跨应用复用。如果某个工具仅服务于一个应用内部的简单业务，直接调用 Python 函数可能更加高效，也更容易维护。

在实际工程中，MCP Server 可以作为已有 REST API、数据库和算法服务的适配层，而不必替换原有的软件系统。

### 11.4 常见工程问题

| 问题 | 排查方向 |
| --- | --- |
| MCP Server 无法连接 | 检查启动命令、服务地址、网络及传输方式 |
| 工具列表为空 | 检查工具注册、能力声明及当前用户权限 |
| 协议版本错误 | 检查双方支持的版本、请求元数据与 HTTP 首部 |
| 模型无法正确调用工具 | 检查工具描述、JSON Schema 和模型工具映射 |
| 工具执行成功但模型回答错误 | 检查结果转换及上下文组织 |
| stdio 消息解析失败 | 检查 stdout 是否混入普通日志 |
| SSE 无法实时返回通知 | 检查代理缓冲、超时及流式响应处理 |
| 重试导致重复操作 | 检查业务幂等性和执行状态 |
| 工具列表缓存后出现越权 | 检查缓存范围及用户授权隔离 |

## 12. 知识自检

完成本篇学习后，应能够独立回答以下问题。

### AG-08 知识掌握进度

- [ ] MCP 是什么？它解决了 AI 应用开发中的什么问题？
- [ ] MCP Host、Client 和 Server 分别承担什么职责？
- [ ] Tools、Resources 和 Prompts 有什么区别？
- [ ] MCP 如何使用 JSON-RPC 表达工具调用请求与响应？
- [ ] MCP 的无状态协议设计意味着什么？业务状态应如何保存？
- [ ] server/discover 和能力协商分别有什么作用？
- [ ] MRTR 多轮请求机制如何获得额外输入？
- [ ] stdio 与 Streamable HTTP 有什么区别？
- [ ] Function Calling 与 MCP 如何共同完成一次工具调用？
- [ ] MCP 协议错误与工具执行错误如何区分？
- [ ] MCP 如何进行 HTTP 授权？为什么能力声明不等于用户授权？
- [ ] 为什么 MCP Server 的工具描述和返回结果不能被无条件信任？
- [ ] 什么情况下应该使用 MCP，而不是直接调用函数或 REST API？
- [ ] 如何将 MCP 集成到 FastAPI、LangGraph 和 React 构成的 AI 全栈系统中？

对于 AI 全栈开发岗位，MCP 最重要的知识并不是记忆所有协议方法，而是理解 **Host–Client–Server 架构、工具发现与调用、无状态请求、传输机制、Function Calling 的协同关系以及授权和信任边界**。这些知识构成了开发可扩展 Agent 系统和集成企业外部服务的重要基础。

## 参考资料

| 资料 | 官方链接 |
| --- | --- |
| MCP 官方文档 | [Model Context Protocol](https://modelcontextprotocol.io/) |
| 最新正式规范 | [MCP Specification 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28) |
| 系统架构 | [Architecture](https://modelcontextprotocol.io/specification/2026-07-28/architecture) |
| 基础协议 | [Base Protocol](https://modelcontextprotocol.io/specification/2026-07-28/basic) |
| 服务发现 | [Discovery](https://modelcontextprotocol.io/specification/2026-07-28/server/discover) |
| 多轮请求 | [Multi Round-Trip Requests](https://modelcontextprotocol.io/specification/2026-07-28/basic/patterns/mrtr) |
| 传输机制 | [Transports](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports) |
| 工具 | [Tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools) |
| 资源 | [Resources](https://modelcontextprotocol.io/specification/2026-07-28/server/resources) |
| 提示词模板 | [Prompts](https://modelcontextprotocol.io/specification/2026-07-28/server/prompts) |
| 授权规范 | [Authorization](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) |
| 扩展机制 | [Extensions](https://modelcontextprotocol.io/extensions/overview) |
| Python SDK | [MCP Python SDK](https://github.com/modelcontextprotocol/python-sdk) |
| TypeScript SDK | [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk) |
| 调试工具 | [MCP Inspector](https://github.com/modelcontextprotocol/inspector) |
| 服务注册目录 | [MCP Registry](https://registry.modelcontextprotocol.io/) |
