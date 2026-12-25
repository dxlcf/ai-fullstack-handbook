---
read_date: null
is_read: false
mastery: null
---

# Web 通信协议

- **教程 ID：** CS-04
- **所属模块：** 计算机与开发基础
- **学习优先级：** P0
- **前置知识：** [CS-03《计算机网络》](03-computer-networks.md)
- **适用范围：** AI 全栈开发、前后端开发、大模型应用开发、Agent 开发及通用软件工程
- **规范依据：** RFC 9110～9114、TLS 1.3、WebSocket Protocol、WHATWG HTML Living Standard 等
- **最后更新日期：** 2026-11-29

## 1. 学习目标与适用范围

在计算机网络中，我们学习了网络分层、IP 地址、DNS、TCP、UDP、Socket、连接管理以及网络传输的基本原理。这些知识解决了计算机之间如何建立连接、寻找通信对象以及可靠传输数据的问题。

然而，能够传输数据并不意味着通信双方能够理解这些数据。

例如，在一个 AI 知识库问答系统中，用户通过浏览器向后端发送问题，后端调用远程大模型服务，大模型逐步返回生成内容，后端再将生成结果传输给浏览器。

在这一过程中，通信双方还需要约定：

- 如何表示一个请求，以及请求的目标是什么？
- 如何描述请求携带的数据？
- 如何判断服务器是否成功处理请求？
- 如何保证传输的数据不被窃听或篡改？
- 如何识别来自同一个用户的多次请求？
- 如何在模型尚未生成完整答案时，持续向客户端发送数据？
- 如何实现客户端与服务器之间的实时双向通信？

这些问题都涉及 Web 通信协议。

**计算机网络解决的是数据如何到达通信对象的问题，而 Web 通信协议进一步解决数据如何组织、交换、解释和安全传输的问题。**

学习本篇教程后，应当能够理解 HTTP 请求与响应的完整结构，掌握 HTTP 方法、状态码、首部、缓存及消息边界，理解 HTTPS 与 TLS 的安全通信机制，区分 HTTP/1.1、HTTP/2 和 HTTP/3，并掌握 SSE、WebSocket 等实时通信机制的原理及适用场景。

本篇主要负责协议层面的知识。RESTful API 设计、认证与授权、服务端流式响应实现以及前端流式渲染，分别由后续 BE-05、BE-09、BE-11 和 FE-08 教程介绍。

---

## 2. Web 通信概述

### 2.1 互联网与 Web 的区别

互联网（Internet）是由大量计算机网络相互连接形成的全球性网络基础设施。

万维网（World Wide Web，WWW）是建立在互联网之上的信息资源访问体系，主要通过 HTTP 等协议实现资源的访问与交互。

互联网不仅支持 Web，还支持电子邮件、远程登录、文件传输、域名解析等其他应用。

| 概念 | 英文名称 | 核心作用 |
|---|---|---|
| 互联网 | Internet | 提供全球网络互连能力 |
| 万维网 | World Wide Web | 提供资源访问与信息交互体系 |
| HTTP | Hypertext Transfer Protocol | 定义 Web 请求与响应的语义 |
| HTTPS | HTTP Secure | 提供受到 TLS 保护的 HTTP 通信 |
| URL | Uniform Resource Locator | 定位资源 |
| HTML | HyperText Markup Language | 描述网页内容与结构 |
| WebSocket | WebSocket Protocol | 提供持续的双向消息通信 |

现代 Web 应用已经不再局限于访问静态网页。浏览器可以通过 Web 协议与业务服务器、文件服务、AI 模型服务及其他系统交换结构化数据。

### 2.2 Web 协议在网络体系中的位置

Web 通信建立在计算机网络提供的基础能力之上。

![图 1　典型安全 Web 通信的协议栈（HTTP/1.1、HTTP/2 与 HTTP/3 的底层传输路径有所不同）](assets/04-web-protocols/01-web-protocol-stack.svg)

*图 1　典型安全 Web 通信的协议栈（HTTP/1.1、HTTP/2 与 HTTP/3 的底层传输路径有所不同）*

TCP、UDP 和 IP 等协议负责底层数据传输，HTTP 负责定义请求、响应及资源访问的语义，TLS 负责提供安全通信能力，而 QUIC 将安全握手与现代传输机制结合起来，为 HTTP/3 提供底层支持。

需要特别注意，SSE（Server-Sent Events）并不是一种与 TCP 并列的传输层协议，而是基于 HTTP 响应的事件流通信机制。

### 2.3 客户端—服务器通信模型

Web 应用通常采用客户端—服务器模型（Client-Server Model，C/S）。

客户端负责发起请求，服务器负责接收请求、处理业务逻辑并返回响应。

![图 2　基本的 HTTP 请求—响应模型](assets/04-web-protocols/02-request-response.svg)

*图 2　基本的 HTTP 请求—响应模型*

客户端并不一定是浏览器，服务器也不一定直接面向用户。

例如，在 AI 应用中：

| 通信场景 | 客户端 | 服务器 |
|---|---|---|
| 用户访问 AI 应用 | 浏览器 | FastAPI 后端 |
| 后端调用大模型 | FastAPI 后端 | 大模型 API 服务 |
| Agent 调用远程工具 | Agent 运行时 | 工具服务 |
| 后端下载工业文档 | 后端服务 | 对象存储服务 |
| 浏览器获取设备数据 | React 前端 | 工业数据 API |

客户端和服务器是一次通信中的相对角色。同一个后端程序既可以作为服务器接收前端请求，也可以作为客户端调用其他服务。

### 2.4 URL、URI 与资源

HTTP 通信通常围绕资源（Resource）展开。资源可以是网页、图片、文档、用户信息、模型生成结果，也可以是某种抽象的业务对象。

URI（Uniform Resource Identifier，统一资源标识符）用于标识资源；URL（Uniform Resource Locator，统一资源定位符）是能够通过访问机制定位资源的一类 URI。

例如：

![图 3　URL 的组成结构](assets/04-web-protocols/03-url-components.svg)

*图 3　URL 的组成结构*

其中，HTTP 的默认端口为 80，HTTPS 的默认端口为 443，但实际服务可以使用其他端口。

浏览器发起普通 HTTP 请求时，不会将 `#section` 这样的片段标识符发送给服务器。Fragment 通常由客户端用于页面定位或其他本地处理。

URL 是资源标识，并不意味着该资源必须对应服务器上的某个真实文件。例如，`/v1/documents` 可以由后端程序动态处理，并返回数据库中的文档信息。

---

## 3. HTTP 协议基础

### 3.1 什么是 HTTP

超文本传输协议（Hypertext Transfer Protocol，HTTP）是一种应用层协议，用于规定客户端与服务器之间交换请求和响应的方式。

HTTP 最初用于传输超文本文档，但现代 HTTP 已经成为通用的数据交互协议，可以传输：

| 数据类型 | 典型用途 |
|---|---|
| HTML | 网页文档 |
| JSON | API 请求与响应 |
| XML | 结构化数据交换 |
| 图片、音频、视频 | 多媒体资源 |
| PDF、Word、ZIP | 文件上传与下载 |
| 二进制数据 | 模型文件、序列化数据 |
| 事件流 | 大模型流式输出、任务进度反馈 |

因此，HTTP 并不是只能传输 HTML 的协议。它可以传输不同类型的数据，并通过首部字段描述数据的格式和处理方式。

### 3.2 HTTP 的基本特点

HTTP 具有以下重要特点：

| 特点 | 含义 |
|---|---|
| 应用层协议 | 规定应用程序之间的通信规则 |
| 请求—响应模型 | 通常由客户端发起请求，服务器返回响应 |
| 无状态 | 每个请求原则上具有独立的处理语义 |
| 可扩展 | 可以通过方法、首部和媒体类型扩展能力 |
| 支持中间节点 | 请求和响应可以经过代理、网关及缓存 |
| 传输形式可演进 | 不同 HTTP 版本共享核心语义，但具有不同的消息编码及传输机制 |

HTTP 的核心语义由 [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html) 定义，而具体版本的消息格式和连接管理由相应版本的规范定义。

### 3.3 HTTP 的无状态性

HTTP 是无状态协议（Stateless Protocol）。

这意味着 HTTP 协议本身不要求服务器保存此前请求的上下文，并将其自动用于解释下一次请求。

假设某个用户连续发送三个请求：

![图 4　HTTP 请求具有独立的处理语义](assets/04-web-protocols/04-stateless-http.svg)

*图 4　HTTP 请求具有独立的处理语义*

如果第三次请求需要知道当前用户是谁，服务器不能仅仅因为之前收到了登录请求，就假设第三次请求属于同一个用户。应用程序必须通过 Cookie、认证凭据、会话标识等机制建立请求之间的关联。

需要区分以下几种状态：

| 状态类型 | 示例 |
|---|---|
| 传输连接状态 | TCP 连接是否已经建立 |
| 协议处理状态 | 当前 HTTP/2 数据流是否结束 |
| 应用会话状态 | 用户是否已经登录 |
| 业务数据状态 | 用户保存的文档与聊天记录 |
| Agent 状态 | 当前任务执行到哪个阶段 |

HTTP 的无状态性不意味着服务器不能保存数据，也不意味着不能复用 TCP 连接。它描述的是 HTTP 请求的语义，而不是整个软件系统的状态管理方式。

### 3.4 HTTP 与 TCP 的关系

在传统的 HTTP/1.1 和 HTTP/2 通信中，TCP 提供可靠、有序的字节传输能力，而 HTTP 定义这些字节所表达的应用层含义。

例如，TCP 可以传输如下字节序列：

```http
GET /documents HTTP/1.1
Host: api.example.com
```

TCP 不理解 `GET` 是什么，也不知道 `/documents` 对应什么资源。它只负责将字节交付给对端。HTTP 协议实现才负责解析请求方法、目标路径与首部字段。

HTTP/3 则不直接使用 TCP，而是建立在 QUIC 之上。因此，不能简单地认为所有 HTTP 通信都依赖 TCP。

---

## 4. HTTP 请求与响应结构

HTTP 消息（HTTP Message）是客户端与服务器交换信息的基本单位，包括请求消息和响应消息。

本节以 HTTP/1.1 的文本形式展示消息结构。HTTP/2 和 HTTP/3 采用二进制帧承载等价的请求、响应语义，其线上表示形式并不相同。

### 4.1 HTTP 请求结构

一个典型的 HTTP/1.1 请求如下：

```http
POST /v1/chat HTTP/1.1
Host: api.example.com
Content-Type: application/json
Accept: application/json
Content-Length: 27

{"question":"What is RAG?"}
```

该请求由请求行、请求首部、空行以及可选的请求体构成。

![图 5　HTTP/1.1 请求消息结构](assets/04-web-protocols/05-http-request.svg)

*图 5　HTTP/1.1 请求消息结构*

#### 请求行

请求行由三个部分组成：

```text
Method Request-Target HTTP-Version
```

例如：

```http
POST /v1/chat HTTP/1.1
```

| 组成部分 | 示例 | 作用 |
|---|---|---|
| Method | POST | 表示请求操作的语义 |
| Request-Target | /v1/chat | 表示请求的目标 |
| HTTP-Version | HTTP/1.1 | 表示使用的 HTTP 版本 |

#### 请求首部

HTTP 首部（HTTP Header）用于携带描述请求、响应、内容及通信行为的附加信息。

例如：

```http
Content-Type: application/json
```

表示发送的内容采用 JSON 媒体类型。

#### 请求体

请求体（Request Body）用于携带客户端发送的数据，例如用户提交的表单、上传的文件或者发送给大模型的消息。

```json
{
  "model": "example-model",
  "messages": [
    {
      "role": "user",
      "content": "什么是检索增强生成？"
    }
  ],
  "stream": true
}
```

这是一种示意性的模型 API 请求数据结构，不代表任何特定模型供应商的接口规范。

并不是所有 HTTP 请求都需要请求体。GET 通常没有请求体，其查询条件一般放在 URL 的路径或查询字符串中。

### 4.2 HTTP 响应结构

服务器接收并处理请求后，可能返回如下响应：

```http
HTTP/1.1 200 OK
Content-Type: application/json
Content-Length: 21
Cache-Control: no-store

{"answer":"RAG demo"}
```

![图 6　HTTP/1.1 响应消息结构](assets/04-web-protocols/06-http-response.svg)

*图 6　HTTP/1.1 响应消息结构*

响应状态行由 HTTP 版本、状态码及可选的原因短语构成：

```http
HTTP/1.1 200 OK
```

其中，真正具有标准协议语义的是数字状态码 `200`，而不是字符串 `OK`。HTTP/2 和 HTTP/3 不再传输 HTTP/1.1 形式的原因短语。

响应体用于返回实际内容，例如 HTML 文档、JSON 数据、文件或者持续产生的事件流。

部分响应没有响应体，例如 HEAD 请求的响应、204 No Content 和 304 Not Modified。

### 4.3 HTTP/1.1 如何确定消息边界

在 CS-03《计算机网络》中，我们已经知道 TCP 提供的是连续字节流，不会保留应用程序每次发送数据时的消息边界。

那么，HTTP 如何知道一条消息什么时候结束，下一条消息什么时候开始？

HTTP/1.1 主要通过以下机制确定消息边界：

| 机制 | 含义 |
|---|---|
| CRLF | 标识请求行、状态行和首部字段行的结束 |
| 空行 | 标识首部区结束 |
| Content-Length | 指定消息内容的字节长度，适用于相应报文 |
| Transfer-Encoding: chunked | 使用分块编码传输消息体 |
| 连接关闭 | 某些响应可以通过关闭连接表示消息结束 |
| 方法及状态码语义 | 判断某些响应是否允许存在消息体 |

例如，`Content-Length: 27` 表示消息内容的长度为 27 字节，而不是 27 个字符。对于中文等 UTF-8 编码数据，字节数与字符数通常不同。

HTTP/1.1 对消息边界具有明确的解析优先级。发送方不应在同一消息中同时发送 `Content-Length` 与 `Transfer-Encoding`。不同组件对歧义消息进行不一致的解析，可能造成 HTTP 请求走私等安全问题。参见 [RFC 9112](https://www.rfc-editor.org/rfc/rfc9112.html)。

### 4.4 分块传输编码

分块传输编码（Chunked Transfer Coding）是 HTTP/1.1 中的一种消息体传输机制。

如果服务器尚不知道完整响应体的长度，就可以在生成数据的同时，分块发送响应。

例如：

```http
HTTP/1.1 200 OK
Content-Type: text/plain
Transfer-Encoding: chunked

5
Hello
6
 World
0

```

这里：

- `5` 表示第一个数据块包含 5 字节。
- `6` 表示第二个数据块包含 6 字节。
- `0` 表示分块数据传输结束。

数据块长度采用十六进制表示，真实报文还需要使用规范要求的 CRLF 分隔。客户端解码后得到的内容是：

```text
Hello World
```

分块传输编码允许服务器在不知道完整内容长度的情况下发送数据，但它只是 HTTP/1.1 的消息传输机制，并不定义这些数据在业务层代表什么。

HTTP/2 和 HTTP/3 使用各自的帧结构及流结束机制，不使用 HTTP/1.1 的 chunked 编码，也不需要通过 `Transfer-Encoding: chunked` 才能实现流式响应。

---

## 5. HTTP 请求方法

### 5.1 常见 HTTP 方法

HTTP 方法（HTTP Method）用于表达客户端希望对目标资源执行的操作。

HTTP 方法本身并不会执行数据库查询或修改数据，而是为客户端、服务器及中间组件提供统一的操作语义。

| 方法 | 核心语义 | 典型用途 |
|---|---|---|
| GET | 获取目标资源的表示 | 查询文档、获取用户信息 |
| HEAD | 获取与 GET 相应的首部信息，不返回内容 | 检查资源状态或大小 |
| POST | 请求目标资源按自身语义处理提交内容 | 提交问题、创建任务 |
| PUT | 创建或替换目标资源的状态 | 保存完整配置 |
| PATCH | 对目标资源应用部分修改 | 修改文档标题 |
| DELETE | 移除目标资源与当前功能之间的关联 | 删除文档 |
| OPTIONS | 查询通信选项 | 查询服务支持的操作、CORS 预检 |
| CONNECT | 建立通信隧道 | HTTP 代理隧道 |
| TRACE | 执行请求路径的诊断回显 | 协议诊断，实际服务常禁用 |

具体资源路径与业务操作之间如何建立映射，属于 BE-05《RESTful API 与接口设计》的内容。本篇只讨论 HTTP 方法所表达的协议语义。

### 5.2 安全方法

在 HTTP 中，安全方法（Safe Method）是指其定义的语义主要是只读操作，客户端并不请求改变服务器资源状态的方法。

GET、HEAD、OPTIONS 和 TRACE 属于安全方法。

例如：

```http
GET /documents/42 HTTP/1.1
Host: api.example.com
```

客户端希望读取文档，而不是修改文档。

这里的“安全”不是指通信加密或不存在安全漏洞，也不意味着服务器完全不会发生任何内部状态变化。访问日志、统计计数和监控指标仍然可能更新，但这些并不是客户端通过 GET 所要求的业务操作。

如果系统通过 GET 请求执行删除、付款或修改生产参数等业务操作，就违背了 GET 的安全语义，并可能导致浏览器预取、爬虫访问、链接扫描等行为意外触发操作。

### 5.3 幂等性

幂等性（Idempotency）表示同一个操作执行一次与执行多次，其预期业务效果相同。

用数学形式可以表示为：

$$
f(f(x))=f(x)
$$

在 HTTP 中，幂等性关注的是相同请求重复执行后，服务器上预期效果是否与执行一次相同，而不是每次响应内容是否完全一致。

例如：

```http
PUT /devices/42/config HTTP/1.1
Host: api.example.com
Content-Type: application/json
```

请求内容：

```json
{
  "sampling_interval": 10
}
```

如果服务器将设备配置中的采样周期设置为 10，那么重复执行该请求通常仍然得到相同的目标配置。

相比之下，如果一个操作每执行一次就使计数器增加 1，那么它通常不具有幂等性。

![图 7　重复执行操作对资源状态的影响](assets/04-web-protocols/07-idempotency.svg)

*图 7　重复执行操作对资源状态的影响*

HTTP 方法的安全性与幂等性如下：

| HTTP 方法 | 安全性 | 幂等性 |
|---|---|---|
| GET | 是 | 是 |
| HEAD | 是 | 是 |
| OPTIONS | 是 | 是 |
| TRACE | 是 | 是 |
| PUT | 否 | 是 |
| DELETE | 否 | 是 |
| POST | 否 | 默认不保证 |
| PATCH | 否 | 默认不保证 |
| CONNECT | 否 | 否 |

安全方法按照定义也是幂等方法，但幂等方法不一定是安全方法。

DELETE 是一个容易产生误解的例子。第一次删除某个文档可能返回 204，第二次删除同一个文档可能返回 404。虽然响应不同，但文档均处于不存在的状态，因此 DELETE 仍然具有幂等语义。

POST 和 PATCH 也可以通过具体的业务约束实现幂等效果，但 HTTP 协议本身并不对它们提供这样的默认保证。参见 [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html) 和 [RFC 5789](https://www.rfc-editor.org/rfc/rfc5789)。

### 5.4 幂等性为什么重要

在分布式应用中，客户端有时无法确定一次请求是否真正执行成功。

例如：

```text
客户端发送创建任务的请求
        ↓
服务器成功创建任务
        ↓
响应在网络中丢失
        ↓
客户端等待超时
        ↓
客户端再次发送请求
```

此时，如果服务器将第二次请求作为一个全新的创建操作，就可能重复创建任务。

对于 AI 应用，这可能表现为重复调用大模型、重复消耗 Token、重复启动 Agent 任务，或者重复执行具有外部副作用的工具。

因此，理解 HTTP 方法的幂等语义，是理解后续接口设计与系统可靠性的基础。不过，幂等方法也不意味着所有实际服务都正确实现了幂等性，更不意味着可以无限制地重试。

幂等接口的具体设计归 BE-05，重试、去重与可靠性机制归 SYS-02。

### 5.5 GET 与 POST 的区别

GET 和 POST 是 Web 应用中最常见的两种 HTTP 方法。

| 对比维度 | GET | POST |
|---|---|---|
| 主要语义 | 获取资源表示 | 处理提交内容 |
| 安全性 | 安全方法 | 非安全方法 |
| 幂等性 | 幂等 | 默认不保证 |
| 参数常见位置 | URL 查询字符串 | 请求体，也可使用查询字符串 |
| 请求体 | 通常不使用 | 经常使用 |
| 缓存 | 通常更容易缓存 | 满足明确条件时也可以缓存，但较少使用 |
| 典型场景 | 数据查询 | 提交表单、模型调用、创建任务 |

GET 的请求内容没有普遍定义的语义，部分服务器、代理和客户端可能拒绝或不支持这种用法。因此，不应将 GET 携带请求体视为具有良好互操作性的接口设计。

POST 也不天然比 GET 更安全。使用明文 HTTP 时，两者传输的内容都可能被读取；使用 HTTPS 时，URL 路径、查询字符串和请求体在传输途中都受到加密保护。

但查询字符串还可能出现在浏览器历史、访问日志以及某些引用来源信息中，因此不宜将密码、长期密钥等敏感信息放入 URL。

---

## 6. HTTP 状态码

### 6.1 状态码的作用与分类

HTTP 状态码（HTTP Status Code）是服务器用于表达请求处理结果的三位数字。

状态码分为五类：

![图 8　HTTP 状态码的五种类别](assets/04-web-protocols/08-status-code-classes.svg)

*图 8　HTTP 状态码的五种类别*

完整的标准状态码可以通过 [IANA HTTP Status Code Registry](https://www.iana.org/assignments/http-status-codes/http-status-codes.xhtml) 查询。

### 6.2 1xx：信息响应

| 状态码 | 名称 | 含义 |
|---|---|---|
| 100 | Continue | 客户端可以继续发送请求内容 |
| 101 | Switching Protocols | 服务器同意切换协议 |
| 103 | Early Hints | 提前提供部分首部信息 |

1xx 通常属于最终响应之前的临时响应。例如，在 HTTP/1.1 中建立传统 WebSocket 连接时，服务器可以使用 101 表示同意协议升级。

### 6.3 2xx：成功响应

| 状态码 | 名称 | 含义 |
|---|---|---|
| 200 | OK | 请求成功 |
| 201 | Created | 请求成功并创建资源 |
| 202 | Accepted | 请求已被接受，但处理尚未完成 |
| 204 | No Content | 请求成功，无响应内容 |
| 206 | Partial Content | 返回请求所指定的部分资源内容 |

在 AI 应用中，200 和 202 的区别非常重要。

假设用户提交一个需要较长时间执行的 Agent 任务。如果服务器已经接受该任务，但尚未完成执行，可以返回 202。客户端随后可以通过状态查询或事件流获取任务执行结果。

202 并不保证任务最终一定成功，也不会自动向客户端发送第二个 HTTP 状态码。

另外，206 Partial Content 用于满足范围请求（Range Request），例如文件分段下载，并不意味着普通 SSE 或大模型流式输出应该使用 206。流式响应通常仍然使用 200。

### 6.4 3xx：重定向与进一步处理

| 状态码 | 名称 | 含义 |
|---|---|---|
| 301 | Moved Permanently | 资源永久移动 |
| 302 | Found | 资源暂时位于其他地址 |
| 303 | See Other | 通过另一个地址获取结果 |
| 304 | Not Modified | 缓存的资源仍可使用 |
| 307 | Temporary Redirect | 临时重定向，保持请求方法 |
| 308 | Permanent Redirect | 永久重定向，保持请求方法 |

例如：

```http
HTTP/1.1 307 Temporary Redirect
Location: https://api.example.com/v2/documents
Content-Length: 0
```

`Location` 指定重定向目标。

301 和 302 由于历史兼容行为，客户端在某些情况下可以将 POST 改为 GET；307 和 308 则要求重定向时保持原有请求方法。303 通常用于引导客户端通过 GET 或 HEAD 获取另一个资源。

304 虽然属于 3xx，但它并不要求客户端访问另一个 URL，而是与 HTTP 缓存验证有关。

### 6.5 4xx：客户端错误

| 状态码 | 名称 | 含义 |
|---|---|---|
| 400 | Bad Request | 请求存在语法、格式或其他客户端错误 |
| 401 | Unauthorized | 缺少有效认证凭据 |
| 403 | Forbidden | 服务器理解请求，但拒绝执行 |
| 404 | Not Found | 未找到目标资源，或服务器不愿透露资源是否存在 |
| 405 | Method Not Allowed | 目标资源不支持该请求方法 |
| 408 | Request Timeout | 服务器未及时收到完整请求 |
| 409 | Conflict | 请求与资源当前状态冲突 |
| 413 | Content Too Large | 请求内容过大 |
| 415 | Unsupported Media Type | 服务器不支持请求内容的媒体类型 |
| 422 | Unprocessable Content | 内容语法正确，但无法处理其中的指令 |
| 429 | Too Many Requests | 请求频率超过限制 |

其中，401 和 403 是开发中经常混淆的状态码。

通常可以理解为：401 表示请求缺少有效的身份认证信息；403 表示服务器拒绝允许该请求访问资源，即使客户端可能已经通过身份认证。

返回 401 时，服务器按照规范还应提供相应的 `WWW-Authenticate` 认证挑战。

422 也需要与 400 区分。例如，JSON 的语法格式不正确可能导致 400；JSON 格式正确，但字段不满足服务端的业务约束或验证规则，则可能返回 422。具体使用还取决于接口契约和框架行为。

对于大模型 API，429 常用于表达请求速率或用量受到限制。部分服务还会通过 `Retry-After` 或其他首部提供等待与额度信息。

### 6.6 5xx：服务器错误

| 状态码 | 名称 | 含义 |
|---|---|---|
| 500 | Internal Server Error | 服务器内部发生意外错误 |
| 501 | Not Implemented | 服务器不支持完成请求所需的功能 |
| 502 | Bad Gateway | 网关或代理收到无效的上游响应 |
| 503 | Service Unavailable | 服务暂时不可用 |
| 504 | Gateway Timeout | 网关未及时收到上游响应 |

在 AI 全栈应用中，一个后端服务可能还需要调用模型服务、向量检索服务和远程工具。因此，收到的 HTTP 状态码可能来自不同的网络节点。

![图 9　多层服务调用中的 HTTP 状态码来源示例](assets/04-web-protocols/09-status-code-origins.svg)

*图 9　多层服务调用中的 HTTP 状态码来源示例*

例如，浏览器收到 504，并不意味着浏览器自身的请求格式存在问题，而可能是网关等待后端或模型服务超时。

状态码本身也不能完整表达业务执行结果。HTTP 请求成功、Agent 任务成功以及模型生成内容正确，是三个不同层次的问题，需要分别判断。

---

## 7. HTTP 首部与内容协商

### 7.1 常见 HTTP 首部

HTTP 首部用于描述请求的目标、内容格式、认证凭据、缓存策略以及通信过程中的其他属性。

根据实际用途，可以将常见首部分为以下几类。这是一种便于学习的功能分类，并非 HTTP 规范中严格互斥的分类体系。

| 类别 | 首部字段 | 主要作用 |
|---|---|---|
| 请求目标 | Host | 指定目标主机及端口 |
| 内容格式 | Content-Type | 描述消息内容的媒体类型 |
| 内容长度 | Content-Length | 描述内容的字节长度 |
| 内容编码 | Content-Encoding | 描述内容使用的编码方式 |
| 内容协商 | Accept | 声明客户端可接受的媒体类型 |
| 内容协商 | Accept-Encoding | 声明客户端可接受的内容编码 |
| 内容协商 | Accept-Language | 声明客户端偏好的语言 |
| 客户端信息 | User-Agent | 描述客户端软件信息 |
| 请求来源 | Referer | 提供请求来源页面信息 |
| 请求来源 | Origin | 提供请求发起方的源信息 |
| 认证 | Authorization | 携带认证凭据 |
| 认证 | WWW-Authenticate | 描述服务器要求的认证方式 |
| Cookie | Cookie | 携带符合条件的 Cookie |
| Cookie | Set-Cookie | 请求客户端设置 Cookie |
| 缓存 | Cache-Control | 指定缓存行为 |
| 缓存 | ETag | 标识资源表示的版本 |
| 缓存 | Last-Modified | 描述资源最后修改时间 |
| 缓存 | If-None-Match | 根据 ETag 执行条件请求 |
| 缓存 | If-Modified-Since | 根据修改时间执行条件请求 |
| 缓存 | Vary | 指定影响缓存匹配的请求首部 |
| 重定向 | Location | 指定相关资源的位置 |
| 重试 | Retry-After | 提示再次请求前的等待时间 |
| 范围请求 | Range | 请求资源的指定字节范围 |

HTTP 首部名称不区分大小写。例如，`Content-Type` 与 `content-type` 具有相同的字段名称语义。不过，字段值是否区分大小写需要根据具体字段定义判断。

HTTP/2 和 HTTP/3 要求线上传输的字段名称使用小写形式。

### 7.2 Content-Type 与媒体类型

媒体类型（Media Type，也常称 MIME Type）用于描述消息内容的数据格式。

常见媒体类型包括：

| 媒体类型 | 含义 |
|---|---|
| `text/html` | HTML 文档 |
| `text/plain` | 纯文本 |
| `application/json` | JSON 数据 |
| `application/xml` | XML 数据 |
| `application/pdf` | PDF 文件 |
| `application/octet-stream` | 通用二进制数据 |
| `image/png` | PNG 图片 |
| `application/x-www-form-urlencoded` | URL 编码表单数据 |
| `multipart/form-data` | 多部分表单数据，常用于文件上传 |
| `text/event-stream` | SSE 事件流 |

例如：

```http
Content-Type: application/json
```

表示消息内容是 JSON 数据。

而：

```http
Content-Type: text/event-stream
```

表示消息内容采用 SSE 事件流格式。

`Content-Type` 并不会自动将数据转换为指定格式。发送方必须按照声明的格式正确编码数据，接收方才能正确解析。

### 7.3 Content-Type 与 Accept 的区别

这两个首部在 API 开发中经常被混淆。

- `Content-Type` 表示当前消息实际携带的内容是什么格式。
- `Accept` 表示客户端希望或者能够接收什么格式的响应。

例如：

```http
POST /v1/chat HTTP/1.1
Host: api.example.com
Content-Type: application/json
Accept: text/event-stream
Content-Length: 27

{"question":"What is RAG?"}
```

这里的含义是：客户端发送 JSON 格式的请求，并希望服务器返回 SSE 格式的响应。

服务器可以根据请求提供不同格式的资源表示，这种机制称为内容协商（Content Negotiation）。

如果服务端不支持客户端提交的内容类型，可能返回 415；如果无法提供符合客户端要求的响应表示，可能返回 406 Not Acceptable。

### 7.4 Content-Encoding 与数据压缩

HTTP 可以使用内容编码（Content Coding）压缩消息内容，以减少网络传输的数据量。

客户端可以声明自己支持的压缩格式：

```http
Accept-Encoding: gzip, br
```

服务器选择其中一种编码后，可以返回：

```http
Content-Type: application/json
Content-Encoding: gzip
```

这表示消息内容经过 gzip 压缩，解压后是 JSON 数据。

需要区分三个不同的概念：

| 首部字段 | 解决的问题 | 示例 |
|---|---|---|
| Content-Type | 内容是什么格式 | application/json |
| Content-Encoding | 内容采用什么编码 | gzip |
| Transfer-Encoding | HTTP/1.1 消息如何编码传输 | chunked |

例如，一份 JSON 文档可以先经过 gzip 压缩，再通过 HTTP/1.1 分块传输机制发送。三者可以作用于同一份数据，但职责不同。

对于流式 AI 应用，压缩、网络缓冲及代理缓冲可能影响内容到达客户端的时间。是否启用压缩，需要根据数据规模、延迟要求和实际实现进行判断。

### 7.5 Authorization 与 Bearer Token

客户端可以通过 `Authorization` 首部向服务器提供认证凭据。

例如：

```http
Authorization: Bearer example-access-token
```

Bearer Token 是一种常见的凭据使用方式。持有有效 Token 的一方通常能够在其权限范围内使用该凭据。

需要注意：

- Bearer 并不是 JWT 的同义词。
- Bearer Token 可以采用 JWT 格式，也可以是不透明的随机字符串。
- HTTP 负责传递认证凭据，但不会自动完成业务权限验证。
- HTTPS 负责保护凭据的传输过程，但不能代替服务端的认证与授权。

身份认证、Session、JWT、OAuth 2.0 及权限管理的完整机制归 BE-09《认证、授权与会话管理》。

---

## 8. HTTP 缓存机制

### 8.1 为什么需要 HTTP 缓存

如果浏览器每次访问网页都重新下载所有资源，会产生大量重复网络请求。

HTTP 缓存（HTTP Cache）允许客户端或中间节点保存此前获得的响应，并在满足条件时直接复用。

缓存主要分为两种类型：

| 缓存类型 | 含义 | 示例 |
|---|---|---|
| 私有缓存（Private Cache） | 主要服务于单个用户 | 浏览器缓存 |
| 共享缓存（Shared Cache） | 可以服务于多个用户 | CDN、缓存代理 |

HTTP 缓存不同于 Redis 缓存、数据库缓存或大模型 KV Cache。它的核心职责是复用 HTTP 响应，而不是保存任意应用程序内部数据。

### 8.2 缓存新鲜度与直接复用

服务器可以通过 `Cache-Control` 告诉缓存系统响应在多长时间内保持新鲜。

例如：

```http
HTTP/1.1 200 OK
Content-Type: image/png
Cache-Control: public, max-age=3600
```

这里表示该响应允许被共享缓存保存，并指定 3600 秒的新鲜度寿命。缓存年龄还需要结合响应时间、`Age` 等信息计算，而不是简单地从每次客户端读取时重新计时。

当缓存响应仍然新鲜，并且满足请求与缓存指令的其他条件时，客户端可以直接复用缓存，不必访问源服务器。

### 8.3 缓存验证与条件请求

缓存不再新鲜时，并不意味着服务器上的资源一定发生了变化。

如果资源实际上没有改变，重新下载完整内容就是一种浪费。

HTTP 提供了缓存验证（Cache Validation）机制。服务器可以为资源表示提供验证器，客户端在后续请求中携带该验证器，以判断缓存是否仍然有效。

常见验证器包括：

| 响应首部 | 条件请求首部 | 验证方式 |
|---|---|---|
| ETag | If-None-Match | 比较资源表示的实体标签 |
| Last-Modified | If-Modified-Since | 比较资源最后修改时间 |

ETag（Entity Tag）是用于标识特定资源表示的不透明标签，不要求一定由文件哈希生成。

例如，第一次获取资源时：

```http
HTTP/1.1 200 OK
ETag: "doc-v1"
Cache-Control: max-age=60
Content-Type: application/json
```

缓存过期后，客户端可以发送：

```http
GET /documents/42 HTTP/1.1
Host: api.example.com
If-None-Match: "doc-v1"
```

如果资源没有变化，服务器可以返回：

```http
HTTP/1.1 304 Not Modified
ETag: "doc-v1"
```

客户端随后使用此前缓存的响应体，而不需要重新下载资源。

如果资源已经发生变化，服务器则通常返回新的 200 响应以及更新后的 ETag。

![图 10　典型 HTTP 缓存复用及验证流程（简化模型）](assets/04-web-protocols/10-cache-validation.svg)

*图 10　典型 HTTP 缓存复用及验证流程（简化模型）*

上述流程省略了没有验证器时重新获取完整响应、允许使用陈旧缓存等特殊情况。

工程中常说的“强缓存”和“协商缓存”，主要对应缓存响应的直接复用与通过条件请求进行验证这两类机制。两者可以组合使用，并不是相互排斥的独立缓存系统。

### 8.4 Cache-Control 常见指令

| 指令 | 主要含义 |
|---|---|
| `max-age=3600` | 指定响应的新鲜度寿命 |
| `s-maxage=3600` | 为共享缓存指定新鲜度寿命 |
| `no-cache` | 复用缓存前必须经过成功验证 |
| `no-store` | 不应存储该响应 |
| `private` | 不允许共享缓存存储该响应 |
| `public` | 允许共享缓存保存响应，但仍需遵守其他约束 |
| `must-revalidate` | 响应过期后必须成功验证才能再次使用 |
| `immutable` | 在新鲜度期间声明资源不会发生变化 |

一个特别容易混淆的问题是 `no-cache` 与 `no-store` 的区别。

`no-cache` 并不意味着不能保存缓存，而是意味着缓存不能未经验证直接复用；`no-store` 则要求缓存不存储相应内容。

缓存指令的完整语义由 [RFC 9111](https://datatracker.ietf.org/doc/html/rfc9111) 定义。

### 8.5 HTTP 缓存与 AI 应用

不同类型的 AI 应用数据具有不同的缓存需求。

| 数据或资源 | 缓存策略示例 |
|---|---|
| 带版本指纹的 JavaScript、CSS | 适合长期缓存 |
| 公共图片和静态资源 | 根据更新频率设置缓存 |
| 公共知识库文档 | 可以使用 ETag 等验证机制 |
| 用户私人聊天记录 | 应根据敏感程度严格控制缓存 |
| 实时设备状态 | 通常需要较短的新鲜度或禁用缓存 |
| 大模型实时生成结果 | 通常不使用共享 HTTP 缓存 |
| SSE 实时事件流 | 通常不希望中间节点缓存或延迟事件 |

需要特别注意，`Vary` 可以声明哪些请求首部会影响服务器选择的响应表示。例如：

```http
Vary: Accept-Encoding
```

表示缓存需要考虑客户端请求中的 `Accept-Encoding`，避免将不适合某个客户端的编码版本错误地提供给它。

但 `Vary` 不是访问权限控制机制。对于涉及用户身份、租户数据和敏感内容的响应，仍然必须采用正确的缓存隔离与认证授权策略。

---

## 9. Cookie 与 HTTP 状态管理

### 9.1 为什么需要 Cookie

HTTP 本身不负责维持用户的登录状态，但实际 Web 应用通常需要识别来自同一个用户的连续请求。

例如：

1. 用户提交用户名和密码。
2. 服务器验证身份。
3. 用户继续访问个人知识库。
4. 服务器需要判断当前访问属于哪个用户。

Cookie 是 HTTP 提供的一种状态管理机制，使服务器能够请求客户端保存少量数据，并在后续满足条件的请求中将这些数据发送回来。

### 9.2 Cookie 的工作原理

服务器通过 `Set-Cookie` 响应首部设置 Cookie。

```http
HTTP/1.1 200 OK
Set-Cookie: session_id=abc123; Path=/; HttpOnly; Secure; SameSite=Lax
Content-Length: 0
```

浏览器保存 Cookie 后，在后续满足发送条件的请求中携带：

```http
GET /documents HTTP/1.1
Host: api.example.com
Cookie: session_id=abc123
```

服务器可以根据收到的 `session_id` 查询相关会话信息。

![图 11　通过 Cookie 建立多次 HTTP 请求之间的关联](assets/04-web-protocols/11-cookie-session.svg)

*图 11　通过 Cookie 建立多次 HTTP 请求之间的关联*

Cookie 机制并没有改变 HTTP 协议的无状态性。它只是为独立请求提供了可以携带的状态信息。

### 9.3 Cookie 的常见属性

| 属性 | 作用 |
|---|---|
| Domain | 控制 Cookie 适用的域名范围 |
| Path | 控制 Cookie 适用的请求路径范围 |
| Expires | 指定过期时间 |
| Max-Age | 指定 Cookie 的有效时长，单位为秒 |
| Secure | 限制 Cookie 通过安全连接发送，通常为 HTTPS |
| HttpOnly | 阻止网页 JavaScript 通过常规 Cookie API 读取该 Cookie |
| SameSite | 控制 Cookie 在跨站请求中的发送行为 |

如果没有指定 `Domain`，Cookie 通常仅适用于设置它的主机。如果指定了合法的父域名，则可能同时适用于其子域名。

`Path` 主要用于控制 Cookie 的发送范围，不应被视为可靠的安全隔离边界。

如果同时指定 `Expires` 与 `Max-Age`，通常以 `Max-Age` 为准。

### 9.4 SameSite 属性

`SameSite` 是现代浏览器 Cookie 安全机制中的重要属性。

| 属性值 | 基本含义 |
|---|---|
| Strict | 主要限制为同站请求发送 |
| Lax | 允许同站请求，以及符合条件的跨站顶层导航 |
| None | 允许在跨站场景中发送，但仍受浏览器其他策略限制 |

现代浏览器要求 `SameSite=None` 的 Cookie 同时具有 `Secure` 属性。

这里需要区分同站（Same-Site）与同源（Same-Origin）：

- 同源通常要求协议方案、主机和端口一致。
- 现代浏览器的同站判断通常基于协议方案和可注册域名，端口不属于其主要判断条件。

因此，两个地址可能是同站的，但并不同源。

例如：

```text
https://app.example.com
https://api.example.com
```

这两个地址通常属于同站，但因为主机名不同，不属于同源。

Cookie 的发送行为还可能受到浏览器隐私保护、第三方 Cookie 限制以及存储分区机制的影响。参见 [MDN — Set-Cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie)。

### 9.5 Cookie 与 Session 的区别

Cookie 和 Session 经常配合使用，但它们并不是同一个概念。

| 对比维度 | Cookie | Session |
|---|---|---|
| 所属层次 | HTTP 状态传递机制 | 应用会话管理机制 |
| 常见存储位置 | 客户端浏览器 | 服务端内存、Redis 或数据库等 |
| 典型内容 | 会话标识、偏好设置等 | 用户身份及会话相关状态 |
| 主要作用 | 在 HTTP 请求中携带状态信息 | 管理用户连续交互过程中的状态 |

例如，浏览器 Cookie 中可以只保存一个随机的 `session_id`，而用户身份信息和权限数据保存在服务器端。

这是一种常见的服务端 Session 实现，但并非所有 Session 实现都必须采用这种存储方式。

另外，JWT 是一种 Token 格式，Cookie 是一种数据存储和传递机制，因此 JWT 也可以通过 Cookie 传输。

Cookie、Session 和 JWT 之间的关系，应当从各自解决的问题出发理解，而不是将它们视为三个完全互斥的技术方案。

---

## 10. HTTPS 与 TLS 安全通信

### 10.1 HTTP 明文传输存在的问题

传统明文 HTTP 不提供通信内容的加密、完整性保护或服务器身份验证。

假设客户端向服务器发送：

```http
POST /login HTTP/1.1
Host: example.com
Content-Type: application/json
```

请求体：

```json
{
  "username": "demo",
  "password": "example-password"
}
```

如果通信链路中的第三方能够观察明文流量，就可能读取其中的数据。

除了窃听之外，攻击者还可能篡改传输内容，或者冒充目标服务器与客户端通信。

因此，现代 Web 应用需要在 HTTP 之外增加安全通信机制。

### 10.2 什么是 HTTPS

HTTPS（Hypertext Transfer Protocol Secure）是受到 TLS 安全机制保护的 HTTP 通信。

TLS（Transport Layer Security，传输层安全协议）主要提供三项能力：

| 安全能力 | 英文名称 | 作用 |
|---|---|---|
| 机密性 | Confidentiality | 防止通信内容被未经授权的第三方读取 |
| 完整性 | Integrity | 检测通信内容是否被篡改 |
| 身份认证 | Authentication | 验证通信对端的身份，通常首先验证服务器 |

对于使用 TCP 的传统 HTTPS，可以简化理解为：

```text
HTTP
  ↓
TLS
  ↓
TCP
  ↓
IP
```

对于 HTTP/3，则是：

```text
HTTP/3
  ↓
QUIC（集成 TLS 1.3 安全握手机制）
  ↓
UDP
  ↓
IP
```

HTTP 与 HTTPS 的应用层方法、状态码等核心语义基本一致。HTTPS 主要改变通信的安全保护方式，而不是重新定义 GET、POST 等请求方法。

### 10.3 对称加密、非对称密码与哈希

理解 TLS 之前，需要区分三类密码学机制。

| 密码学机制 | 基本原理 | 在 TLS 中的典型作用 |
|---|---|---|
| 对称加密 | 使用共享密钥保护数据 | 高效保护实际通信内容 |
| 非对称密码 | 使用相关联的公钥与私钥 | 密钥协商、数字签名、身份验证 |
| 哈希与消息认证 | 对消息进行摘要或带密钥的完整性计算 | 握手验证、密钥派生、完整性保护 |

现代 TLS 通常结合这些机制，而不是只使用一种加密算法完成整个通信过程。

例如，TLS 1.3 中的典型完整握手可以使用临时椭圆曲线 Diffie-Hellman 密钥交换（Ephemeral Elliptic Curve Diffie-Hellman，ECDHE）协商共享秘密，使用数字签名验证服务器身份，并利用派生出的对称密钥保护后续通信。

TLS 1.3 对应用数据采用 AEAD（Authenticated Encryption with Associated Data，带关联数据的认证加密）算法，例如 AES-GCM 和 ChaCha20-Poly1305，从而同时提供机密性和完整性保护。

### 10.4 Diffie-Hellman 密钥交换的基本思想

密钥交换需要解决一个重要问题：通信双方如何在可能被窃听的网络中建立共享秘密，而不直接发送该秘密？

以经典 Diffie-Hellman 密钥交换为教学示例，双方首先约定公开参数 $p$ 和 $g$。

客户端选择私有值 $a$，计算公开值：

$$
A=g^a\bmod p
$$

服务器选择私有值 $b$，计算公开值：

$$
B=g^b\bmod p
$$

客户端与服务器交换公开值 $A$ 和 $B$，随后分别计算：

$$
S_C=B^a\bmod p
$$

$$
S_S=A^b\bmod p
$$

因为：

$$
B^a=(g^b)^a=g^{ab}=(g^a)^b=A^b
$$

所以双方得到相同的共享秘密：

$$
S_C=S_S
$$

![图 12　Diffie-Hellman 密钥交换的数学思想](assets/04-web-protocols/12-diffie-hellman.svg)

*图 12　Diffie-Hellman 密钥交换的数学思想*

在合理的参数选择与安全假设下，观察者即使知道公开参数和公开值，也难以计算共享秘密。

但未经身份认证的 Diffie-Hellman 密钥交换本身不能防止中间人攻击。因此，TLS 还需要通过证书和数字签名等机制，将密钥交换与通信对端的身份绑定起来。

上述公式展示的是经典有限域 Diffie-Hellman 的数学思想。实际 TLS 1.3 常用的 ECDHE 基于椭圆曲线密码学，具体数学运算不同，但都利用了双方能够独立计算共享秘密的机制。

### 10.5 数字签名与数字证书

数字签名（Digital Signature）可以证明某些数据确实由持有相应私钥的一方签署，并验证被签署的数据是否发生改变。

但仅仅拥有一个公钥仍然无法证明该公钥属于哪个网站。

数字证书（Digital Certificate）用于建立身份信息与公钥之间的可信绑定。

Web HTTPS 通常使用 X.509 证书，其中包含：

| 证书信息 | 作用 |
|---|---|
| 域名标识 | 描述证书适用的服务身份 |
| 公钥 | 提供用于相关密码学操作的公钥 |
| 有效期 | 限定证书的有效时间范围 |
| 签发者 | 描述证书由谁签发 |
| 数字签名 | 用于验证证书内容的真实性与完整性 |

例如，访问 `api.example.com` 时，客户端需要验证服务器证书是否能够证明对应服务身份，而不能仅判断服务器是否提供了任意一个证书。

### 10.6 CA 与证书信任链

证书颁发机构（Certificate Authority，CA）负责按照相应的验证政策签发证书。

浏览器和操作系统通常具有预配置的信任根。服务器提供的证书需要通过相关的证书链建立到受信任根的信任关系。

![图 13　典型的 HTTPS 证书信任链](assets/04-web-protocols/13-certificate-chain.svg)

*图 13　典型的 HTTPS 证书信任链*

客户端验证证书时，通常需要考虑证书签名、信任链、有效期、域名是否匹配、证书用途及其他适用的验证策略。

如果证书已经过期、域名不匹配、证书链不可信，或者握手签名验证失败，客户端就不应将该连接视为已经通过服务器身份认证。

CA 签发证书并不意味着该网站的业务内容一定真实可靠。HTTPS 主要证明通信对象具有相应的受信任身份，并保护通信过程，而不是评价网站业务本身。

### 10.7 TLS 1.3 握手过程

TLS 握手（TLS Handshake）用于协商协议参数、建立安全密钥并验证通信身份。

以下以使用 TCP、服务器证书认证、ECDHE 密钥交换的典型 TLS 1.3 完整握手为例，不考虑会话恢复、客户端证书认证及 HelloRetryRequest 等特殊流程。

![图 14　典型 TLS 1.3 完整握手过程](assets/04-web-protocols/14-tls-handshake.svg)

*图 14　典型 TLS 1.3 完整握手过程*

握手过程可以分为以下阶段。

**第一阶段：客户端发送 ClientHello。** 客户端提供支持的 TLS 版本、密码套件、随机数、密钥交换参数等信息。

**第二阶段：服务器发送 ServerHello。** 服务器选择适用的协议参数并发送相应的密钥份额。在典型 ECDHE 握手中，双方据此计算共享秘密，并派生握手流量密钥。

**第三阶段：服务器证明身份。** 服务器通过加密后的 Certificate 消息提供证书，通过 CertificateVerify 使用证书对应的私钥对握手相关数据进行签名，并发送 Finished 消息。

**第四阶段：客户端完成验证。** 客户端验证证书链、服务身份、CertificateVerify 签名以及 Finished 消息，以确认通信对象与握手数据的可信性。

**第五阶段：建立安全通信。** 客户端发送自己的 Finished 消息，双方按照 TLS 状态机使用派生出的应用流量密钥保护后续数据。

TLS 1.3 使用基于 HKDF 的密钥派生机制生成不同阶段和不同方向所需的密钥。握手流量密钥与应用流量密钥并不是简单地使用同一个共享密码。

完整的协议消息及状态转换见 [RFC 8446](https://www.rfc-editor.org/rfc/rfc8446.html)。

### 10.8 TLS 会话恢复、0-RTT 与前向保密

每次建立新的安全连接都执行完整握手，会产生额外延迟和计算开销。

TLS 1.3 支持使用预共享密钥（Pre-Shared Key，PSK）等机制进行会话恢复，使此前建立过安全通信的双方可以简化后续握手。

此外，在满足特定条件时，TLS 1.3 还允许客户端发送 0-RTT Early Data，即在本次握手完全结束之前提前发送应用数据。

0-RTT 具有重放风险，因此不能简单地认为所有 POST 请求、付款操作、Agent 工具执行或其他具有副作用的请求都适合使用 0-RTT。

前向保密（Forward Secrecy）指长期私钥未来即使泄露，也不应因此直接解密此前采用安全临时密钥交换建立的历史通信。

典型 ECDHE 握手能够提供前向保密，但不同恢复模式与早期数据的安全属性并不完全相同。

### 10.9 TLS 终止与反向代理

在真实 Web 系统中，浏览器不一定直接与应用后端建立 TLS 连接。

例如：

![图 15　反向代理中的 TLS 终止机制](assets/04-web-protocols/15-tls-termination.svg)

*图 15　反向代理中的 TLS 终止机制*

这种模式称为 TLS 终止（TLS Termination）。

外部客户端与反向代理之间采用 HTTPS，并不意味着反向代理与后端服务之间一定也是 HTTPS。

每一段网络连接的安全属性都需要单独分析。对于跨越不可信网络的内部服务通信，也需要考虑独立的 TLS 保护及服务身份验证。

具体的反向代理配置、证书部署以及服务拓扑归 EN-06《云服务与反向代理》。

### 10.10 HTTPS 的安全边界

HTTPS 可以保护通信过程，但它不能解决所有应用安全问题。

例如：

| 安全问题 | HTTPS 是否直接解决 |
|---|---|
| 网络传输中的内容窃听 | 可以有效防护 |
| 网络传输中的内容篡改 | 可以有效防护 |
| 冒充正常 HTTPS 服务器 | 正确验证身份时可以有效防护 |
| XSS 跨站脚本攻击 | 不能 |
| SQL 注入 | 不能 |
| CSRF 跨站请求伪造 | 不能 |
| 用户权限设计错误 | 不能 |
| Prompt Injection | 不能 |
| Agent 越权执行工具 | 不能 |

另外，HTTPS 并不保证通信的所有元数据都不可见。IP 地址、连接时序、流量大小以及某些场景中的域名信息仍然可能被观察到。

HTTPS 是 Web 安全的重要基础，但不是完整的 Web 安全体系。

---

## 11. HTTP 协议版本演进

HTTP 的发展经历了多个重要阶段。不同版本主要优化了消息编码、连接利用率、并发传输和网络性能，但保留了相对稳定的应用层语义。

### 11.1 HTTP 版本的发展过程

![图 16　HTTP 协议主要版本的演进](assets/04-web-protocols/16-http-evolution.svg)

*图 16　HTTP 协议主要版本的演进*

HTTP/1.1、HTTP/2 和 HTTP/3 当前学习所依据的核心规范分别是 RFC 9112、RFC 9113 和 RFC 9114，它们均于 2022 年发布。HTTP 的通用语义由 RFC 9110 定义。

### 11.2 HTTP/1.0 与非持久连接

在典型的 HTTP/1.0 通信中，每次请求和响应完成后，底层 TCP 连接通常会关闭。

如果一个网页包含 HTML 文档、CSS、JavaScript 和图片等多个资源，客户端可能需要反复建立 TCP 连接。

```text
建立 TCP 连接
    → 请求 HTML
    ← 返回 HTML
关闭 TCP 连接

建立 TCP 连接
    → 请求 CSS
    ← 返回 CSS
关闭 TCP 连接

建立 TCP 连接
    → 请求 JavaScript
    ← 返回 JavaScript
关闭 TCP 连接
```

这种方式会产生重复的连接建立开销，也不利于充分利用已经建立的网络连接。

HTTP/1.0 后来存在 Keep-Alive 等扩展机制，但持久连接直到 HTTP/1.1 才成为默认行为。

### 11.3 HTTP/1.1 与持久连接

HTTP/1.1 默认支持持久连接（Persistent Connection），允许客户端在同一个 TCP 连接中发送多个 HTTP 请求并接收响应。

![图 17　HTTP 非持久连接与持久连接的区别](assets/04-web-protocols/17-persistent-connections.svg)

*图 17　HTTP 非持久连接与持久连接的区别*

在 HTTP/1.1 中，如果某一方不希望继续复用连接，可以通过如下首部表达关闭意图：

```http
Connection: close
```

需要注意，HTTP 持久连接、TCP Keepalive 和应用层心跳是三个不同的概念。

| 机制 | 主要作用 |
|---|---|
| HTTP 持久连接 | 在底层连接中复用多次 HTTP 请求 |
| TCP Keepalive | 检测长期空闲的 TCP 连接是否仍然有效 |
| 应用层心跳 | 根据应用协议判断通信对象或会话是否仍然活跃 |

TCP Keepalive 的相关原理已经在 CS-03《计算机网络》中介绍。

### 11.4 HTTP/1.1 的管线化与队头阻塞

HTTP/1.1 支持管线化（Pipelining），即客户端可以在尚未收到前一个响应时继续发送新的请求。

但是，服务器必须按照请求顺序发送对应的响应。

假设客户端发送三个请求：

```text
请求 A：耗时较长的计算任务
请求 B：读取普通文档
请求 C：获取简单配置
```

即使服务器已经完成请求 B 和请求 C 的处理，它们的响应也可能必须等待请求 A 的响应发送完成。

这种现象称为 HTTP 层的队头阻塞（Head-of-Line Blocking，HOL Blocking）。

![图 18　HTTP/1.1 管线化中的应用层队头阻塞](assets/04-web-protocols/18-http-pipelining-hol.svg)

*图 18　HTTP/1.1 管线化中的应用层队头阻塞*

由于管线化存在响应顺序限制及中间节点兼容性等问题，浏览器并未普遍将其作为主要的并发请求方案，而往往使用多个 TCP 连接并行请求资源。

HTTP/2 的一个重要目标，就是改善这种连接利用率和应用层并发问题。

### 11.5 HTTP/2 的二进制分帧

HTTP/2 不再采用 HTTP/1.1 的文本请求行和状态行作为线上消息表示，而是使用二进制帧（Binary Frame）。

HTTP/2 中有三个重要概念：

| 概念 | 英文名称 | 含义 |
|---|---|---|
| 帧 | Frame | HTTP/2 的基本传输单位 |
| 消息 | Message | 具有完整 HTTP 语义的请求或响应 |
| 流 | Stream | 连接中的逻辑双向通信通道 |

一个 HTTP 请求或响应可以由多个帧组成。帧通过 Stream ID 标识属于哪个逻辑流。

常见的 HTTP/2 帧类型包括：

| 帧类型 | 主要作用 |
|---|---|
| HEADERS | 传输首部字段 |
| DATA | 传输消息内容 |
| SETTINGS | 协商连接参数 |
| WINDOW_UPDATE | 更新流量控制窗口 |
| RST_STREAM | 终止指定数据流 |
| PING | 检测连接活性或测量往返时间 |
| GOAWAY | 表示连接即将停止接受相应的新流 |

HTTP/2 还使用伪首部（Pseudo-Header）表达传统请求行或状态行中的信息。

例如，HTTP/1.1 的逻辑请求：

```http
GET /documents HTTP/1.1
Host: api.example.com
```

在 HTTP/2 中可以对应如下首部语义：

```text
:method: GET
:scheme: https
:authority: api.example.com
:path: /documents
```

这只是便于理解的逻辑表示，实际网络传输采用 HTTP/2 的二进制帧和首部压缩机制。

### 11.6 HTTP/2 的多路复用

多路复用（Multiplexing）允许在同一个连接中同时传输多个逻辑流，不同请求和响应的帧可以交错发送。

![图 19　HTTP/2 通过 Stream ID 实现多路复用](assets/04-web-protocols/19-http2-multiplexing.svg)

*图 19　HTTP/2 通过 Stream ID 实现多路复用*

服务器可以交错发送不同响应的数据帧，客户端根据 Stream ID 将它们重新组织为各自的响应。

这样，请求 A 不必完全结束后，请求 B 才能开始接收数据。

不过，多路复用不意味着网络容量无限，也不意味着不同请求的业务处理完全独立。服务器的计算资源、数据库连接、应用程序锁和底层网络带宽仍然可能构成共享瓶颈。

### 11.7 HTTP/2 的首部压缩

HTTP 请求可能重复携带大量首部信息。

例如，同一个客户端连续访问多个接口时，`User-Agent`、`Cookie` 和 `Accept` 等字段可能反复出现。

HTTP/2 使用 HPACK 首部压缩机制，利用静态表、动态表及编码机制减少重复字段产生的传输开销。

HPACK 压缩的是 HTTP 首部字段，而 gzip 等 Content-Encoding 机制通常压缩的是消息内容，两者解决的问题不同。

### 11.8 HTTP/2 为什么仍然存在队头阻塞

HTTP/2 解决了 HTTP/1.1 响应必须按顺序发送所导致的应用层队头阻塞问题，但它仍然依赖 TCP 的可靠有序字节流。

假设多个 HTTP/2 流的数据被复用到同一个 TCP 连接中。如果其中一个 TCP 报文段丢失，TCP 接收端需要等待缺失字节被重新传输，才能继续向应用层交付后续有序字节。

这可能影响本来属于其他 HTTP/2 流的数据。

因此，需要区分两类队头阻塞：

| 类型 | 产生原因 |
|---|---|
| HTTP/1.1 应用层队头阻塞 | 响应必须按照请求顺序发送 |
| TCP 传输层队头阻塞 | TCP 必须按照字节序列顺序交付数据 |

HTTP/2 主要改善前者，而无法从根本上消除后者。参见 [RFC 9113](https://www.rfc-editor.org/rfc/rfc9113.html)。

### 11.9 HTTP/3 与 QUIC

HTTP/3 将 HTTP 语义映射到 QUIC 传输协议之上。

QUIC 是一种基于 UDP 构建的安全、多路复用传输协议。它在 UDP 提供的数据报传输能力之上，实现连接管理、可靠传输、流量控制、拥塞控制及多个独立逻辑流等机制。

QUIC 已在 CS-03 中进行了基础介绍，这里重点关注它对 HTTP 的影响。

![图 20　HTTP 三种主要版本的典型 HTTPS 协议栈](assets/04-web-protocols/20-http-version-stacks.svg)

*图 20　HTTP 三种主要版本的典型 HTTPS 协议栈*

QUIC 的一个关键优势是不同可靠数据流不再依赖同一个全局 TCP 字节序列进行有序交付。

当某个 QUIC 流的数据丢失时，其他已经收到完整数据的流通常可以继续向应用层交付数据。

这并不意味着 HTTP/3 完全不存在阻塞。单个可靠流内部仍然需要有序交付，多个流仍然共享网络容量和拥塞控制资源，首部压缩依赖也可能引入等待。

HTTP/3 使用 QPACK 而不是 HPACK 进行首部压缩，以适应 QUIC 的多流传输特性。参见 [RFC 9114](https://www.rfc-editor.org/rfc/rfc9114.html) 和 [RFC 9204](https://www.rfc-editor.org/rfc/rfc9204)。

### 11.10 HTTP/1.1、HTTP/2 与 HTTP/3 对比

| 对比维度 | HTTP/1.1 | HTTP/2 | HTTP/3 |
|---|---|---|---|
| 底层传输 | TCP | TCP | QUIC，基于 UDP |
| 消息编码 | 文本首部与消息体 | 二进制帧 | 二进制帧 |
| 持久连接 | 支持 | 支持 | 支持 |
| 多路复用 | 不支持独立流复用 | 支持 | 支持 |
| 首部压缩 | 无专用压缩机制 | HPACK | QPACK |
| HTTP 层响应顺序阻塞 | 存在 | 显著改善 | 显著改善 |
| TCP 跨流队头阻塞 | 存在 | 存在 | 不依赖 TCP |
| 分块传输编码 | 支持 chunked | 不使用 | 不使用 |
| TLS | HTTPS 时使用 | 浏览器通常通过 TLS 使用 | 集成 TLS 1.3 握手机制 |
| SSE | 支持 | 支持 | 支持 |
| WebSocket | Upgrade 机制 | 扩展 CONNECT | 扩展 CONNECT |

现代 Web 系统不一定要求所有组件都使用同一个 HTTP 版本。例如，浏览器与反向代理可以使用 HTTP/3，反向代理与应用服务器之间仍然可以使用 HTTP/1.1。

HTTP 版本通常由客户端、服务端及中间网络组件共同决定。TLS 握手中的 ALPN（Application-Layer Protocol Negotiation，应用层协议协商）机制可以用于协商相关应用层协议。

HTTP/3 并不必然比 HTTP/2 更快。实际性能取决于网络丢包、往返时延、连接复用情况、实现质量和业务负载等因素。

---

## 12. 实时通信与 HTTP 流式响应

### 12.1 为什么需要实时通信

传统 Web 请求通常具有相对明确的开始与结束时间。

例如：

```text
客户端发起请求
    ↓
服务器完成处理
    ↓
服务器返回完整结果
    ↓
客户端显示结果
```

这种模式适合查询用户信息、获取文档列表、保存配置信息等能够较快完成的操作。

但是，AI 应用中存在大量持续产生结果或需要长时间处理的任务。

例如，大模型可能逐步生成文本，Agent 可能依次完成任务规划、知识检索、工具调用和结果验证，工业监控系统可能持续接收设备状态。

如果必须等待任务全部完成后才能获取结果，用户将长时间无法了解任务进展。因此，Web 应用需要支持流式响应和实时通信。

### 12.2 普通响应与流式响应

普通响应与流式响应的主要区别，在于客户端是否能够在完整响应尚未生成时开始接收和处理已经产生的数据。

![图 21　一次性响应与流式响应的时间关系（概念示意）](assets/04-web-protocols/21-streaming-response.svg)

*图 21　一次性响应与流式响应的时间关系（概念示意）*

流式响应（Streaming Response）允许服务器在生成数据的同时发送部分内容，客户端也可以在接收过程中进行增量处理。

流式响应可以改善用户感知延迟，例如让用户更早看到生成内容，但它不一定能够缩短服务器完成整个任务所需的总时间。

### 12.3 短轮询

短轮询（Polling）是客户端按照一定时间间隔重复发送 HTTP 请求，以查询服务器是否产生了新数据。

例如：

```text
客户端每隔 2 秒查询一次任务状态：

GET /tasks/123

服务器返回当前状态：
running → running → completed
```

短轮询的实现较为简单，也容易兼容已有 HTTP 基础设施。

但如果轮询过于频繁，就可能产生大量无效请求；如果轮询间隔较长，则可能无法及时获得最新结果。

短轮询适合实时性要求不高、更新频率较低的业务，例如查询低频后台任务的完成状态。

### 12.4 长轮询

长轮询（Long Polling）仍然由客户端发起 HTTP 请求，但服务器收到请求后，不一定立即返回，而是等待新数据产生或等待达到一定超时时间。

服务器返回响应后，客户端再发起下一次请求。

与短轮询相比，长轮询可以减少没有新数据时的重复请求，同时改善更新延迟，但仍然需要反复建立新的 HTTP 请求—响应交换。

### 12.5 短轮询、长轮询与持续通信

![图 22　三种实时数据获取方式的通信模型](assets/04-web-protocols/22-polling-comparison.svg)

*图 22　三种实时数据获取方式的通信模型*

### 12.6 HTTP Streaming 与 SSE 的区别

HTTP Streaming 是一个相对宽泛的概念，表示通过 HTTP 逐步传输请求或响应内容的方式。

服务器可以流式发送纯文本、二进制数据、JSON Lines 或其他自定义格式。

SSE 则是在 HTTP 响应基础上定义了标准化事件格式及浏览器接收机制的一种通信方式。

因此：

**SSE 属于 HTTP 流式通信，但 HTTP 流式通信不一定采用 SSE。**

例如，逐步发送一份大型 PDF 文件属于流式传输，但并不属于 SSE。

---

## 13. SSE：服务器发送事件

### 13.1 什么是 SSE

服务器发送事件（Server-Sent Events，SSE）是一种建立在 HTTP 响应之上的持续事件传输机制，使服务器能够在客户端发起请求后，持续向客户端发送文本事件。

SSE 特别适合服务器不断产生新数据，而客户端主要负责接收和显示的场景。

典型应用包括：

- 大模型逐步生成文本。
- Agent 执行过程中的事件反馈。
- 文档解析和向量化任务的进度通知。
- 工业设备状态更新。
- 服务端日志与系统通知。

SSE 的标准由 WHATWG HTML Living Standard 中的 Server-Sent Events 章节定义。

### 13.2 SSE 的工作原理

SSE 建立在普通 HTTP 请求之上。

客户端首先向服务器发起请求，服务器返回一个媒体类型为 `text/event-stream` 的 HTTP 响应，并保持该响应的数据流处于打开状态。

例如：

```http
GET /events HTTP/1.1
Host: api.example.com
Accept: text/event-stream
```

服务器响应的首部可以是：

```http
HTTP/1.1 200 OK
Content-Type: text/event-stream
Cache-Control: no-cache
Transfer-Encoding: chunked
```

在这个 HTTP/1.1 示例中，服务器使用分块传输编码发送事件数据。下面展示的是完成 HTTP 分块解码后的 SSE 内容，而不是包含十六进制块长度的原始线上字节。

```text
data: Hello

data: World

data: Streaming finished

```

每个事件都通过 HTTP 响应流传输，客户端可以在收到事件后立即进行处理，而不必等待整个 HTTP 响应结束。

![图 23　SSE 在单次 HTTP 响应中的持续事件传输](assets/04-web-protocols/23-sse-sequence.svg)

*图 23　SSE 在单次 HTTP 响应中的持续事件传输*

SSE 在应用语义上属于服务器到客户端的单向事件传输。

这里的单向并不意味着底层 TCP 或 QUIC 连接只能单向传输，也不意味着客户端无法向服务器发送其他 HTTP 请求。它表示 SSE 事件流本身不提供一个对等的客户端到服务器事件发送通道。

### 13.3 SSE 事件格式

SSE 使用 UTF-8 编码的文本格式，主要包含以下字段：

| 字段 | 作用 |
|---|---|
| `data` | 事件携带的数据内容 |
| `event` | 自定义事件类型 |
| `id` | 事件标识 |
| `retry` | 建议的重连等待时间，单位为毫秒 |
| `:` 开头的行 | 注释，不作为业务事件分发 |
| 空行 | 事件块的结束标志，满足条件时触发事件分发 |

一个示意性的 AI 应用事件流如下：

```text
id: 1
event: retrieval
data: {"status":"completed","documents":3}

id: 2
event: delta
data: {"text":"RAG 是一种"}

id: 3
event: delta
data: {"text":"检索增强生成方法。"}

id: 4
event: done
data: {"status":"completed"}

```

其中，`retrieval`、`delta` 和 `done` 是应用程序自行定义的事件类型，并不是 SSE 标准要求必须存在的类型。

当没有指定 `event` 字段时，浏览器默认将该事件作为 `message` 类型处理。

SSE 的 `data` 字段可以携带 JSON 字符串，但标准本身并不要求数据必须是 JSON。

如果一个事件包含多行 `data` 字段，接收端会按照规范将其组合为带换行符的数据内容。

```text
event: message
data: 第一行
data: 第二行

```

解析后的事件数据为：

```text
第一行
第二行
```

需要特别注意，事件必须具有正确的结束空行。仅仅因为 HTTP 响应结束，并不代表尚未完整结束的 SSE 事件可以被正常分发。

### 13.4 SSE 事件与网络数据边界

在 CS-03 中，我们已经了解 TCP 字节流没有应用消息边界。SSE 同样需要面对这个问题。

假设服务器发送以下事件：

```text
data: {"text":"Hello"}

```

客户端接收网络数据时，可能一次获得完整事件，也可能分多次获得：

![图 24　网络读取边界与 SSE 事件边界的区别，\n 表示换行符](assets/04-web-protocols/24-sse-event-boundaries.svg)

*图 24　网络读取边界与 SSE 事件边界的区别，\n 表示换行符*

因此，客户端不能简单地假设一次网络读取就对应一个完整的 JSON 对象、一个 SSE 事件或一个模型 Token。

相关的几个数据层次如下：

| 数据层次 | 数据单位 |
|---|---|
| 网络传输层 | TCP 字节流、QUIC 流等 |
| HTTP 消息传输层 | HTTP/1.1 数据块或 HTTP/2、HTTP/3 帧 |
| SSE 格式层 | 完整事件 |
| AI 应用层 | 文本增量、工具调用事件、任务状态等 |
| 大模型内部 | Token |

这些数据单位之间通常不存在固定的一一对应关系。

### 13.5 EventSource 与 Fetch Streaming

浏览器提供原生的 `EventSource` API，用于连接 SSE 事件流并接收服务器事件。

例如：

```javascript
const source = new EventSource("/events");

source.onmessage = (event) => {
  console.log(event.data);
};
```

原生 `EventSource` 具有标准事件解析及重连行为，但它也存在一定限制。例如，不能直接指定任意 HTTP 请求方法、请求体和自定义请求首部。

对于需要通过 POST 提交模型参数的 AI 应用，客户端也可以使用 Fetch API 发起请求，并逐步读取响应体。

概念上，两种方式的区别如下：

| 对比维度 | EventSource | Fetch Streaming |
|---|---|---|
| 本质 | 专门的 SSE 浏览器 API | 通用 HTTP 请求与流式读取机制 |
| 请求方法 | GET | 可以使用 POST 等方法 |
| 请求体 | 不支持自定义请求体 | 支持适用的方法携带请求体 |
| 自定义请求首部 | 原生接口不提供 | 可以设置允许的首部 |
| SSE 事件解析 | 自动完成 | 需要自行处理或使用解析库 |
| 自动重连 | 提供标准重连行为 | 不自动提供 SSE 重连 |
| 支持的数据格式 | SSE | SSE、纯文本、二进制等 |

因此，**SSE 格式与 EventSource API 并不是完全相同的概念。** 服务器可以通过 POST 请求的响应返回 SSE 格式的数据，而客户端使用 Fetch Streaming 消费这些数据。

这里仅介绍两种机制的能力差异，具体流式读取、增量解码和页面渲染将在 BE-11、FE-04 和 FE-08 中介绍。

### 13.6 SSE 断线重连

由于网络波动、服务器重启、代理空闲超时等原因，SSE 连接可能中断。

原生 `EventSource` 在符合规范的重连条件下会尝试重新连接。

服务器可以通过 `id` 字段设置事件标识：

```text
id: 42
event: update
data: {"progress":60}

```

如果连接随后中断，客户端重新连接时可能发送：

```http
GET /events HTTP/1.1
Host: api.example.com
Last-Event-ID: 42
```

服务器可以根据 `Last-Event-ID` 判断客户端最后记录到的事件标识，并决定从哪里继续发送数据。

服务器还可以通过 `retry` 字段指定重连等待时间：

```text
retry: 3000

```

这里的 3000 表示毫秒。

需要注意，自动重连并不等于自动恢复业务任务，也不等于不会丢失事件。如果服务器没有保存历史事件、无法根据事件标识定位任务状态，就可能无法恢复中断期间的数据。

此外，`Last-Event-ID` 并不是业务执行成功确认机制，它不能证明客户端已经持久化保存或者成功处理了此前的事件。

原生 `EventSource` 可以通过 `close()` 主动关闭；服务端也可以在适当的 HTTP 响应中使用 204，告知客户端不再重连。

### 13.7 SSE 心跳机制

SSE 连接长时间没有业务事件时，某些代理、负载均衡器或网络设备可能认为连接已经失效，并将其关闭。

服务端可以定期发送注释行：

```text
: heartbeat

```

符合 SSE 标准的客户端会忽略该注释，不将其分发为普通业务事件。

这种方式可以产生周期性网络活动，并帮助维持连接。不过，它本身并不能证明客户端已经正确处理业务数据，也不能保证所有中间网络节点都不会关闭连接。

SSE 的格式、事件标识、重连和注释规则均由 [WHATWG 标准](https://html.spec.whatwg.org/multipage/server-sent-events.html) 定义。

### 13.8 SSE 的优势与局限

| 优势 | 局限 |
|---|---|
| 基于标准 HTTP 响应 | 不提供对等的双向事件通道 |
| 文本事件格式简单 | 不直接定义二进制事件格式 |
| 适合增量生成与进度推送 | 需要考虑代理缓冲和超时 |
| 原生 EventSource 支持重连 | 重连不保证事件恢复或去重 |
| 容易与普通 HTTP 请求组合 | 长时间连接仍然占用系统资源 |
| 支持 HTTP/1.1、HTTP/2 和 HTTP/3 | HTTP/1.1 下可能受到浏览器连接数限制 |

对于典型的 AI 聊天系统，用户发送一条消息后，服务器不断返回生成内容，这种通信模式通常非常适合 SSE。

---

## 14. WebSocket：全双工实时通信

### 14.1 什么是 WebSocket

WebSocket 是一种应用层通信协议，允许客户端与服务器建立持续的全双工（Full-Duplex）消息通信通道。

全双工表示通信双方都可以独立发送消息，而不需要为每一次消息交换重新发起 HTTP 请求。

与 SSE 相比，WebSocket 更适合需要频繁双向交互的业务，例如多人协作编辑、即时通信、在线游戏、双向语音交互及实时控制台。

### 14.2 WebSocket 的 URL

WebSocket 定义了两种常见 URL 方案：

| URL Scheme | 含义 |
|---|---|
| `ws://` | 普通 WebSocket 通信 |
| `wss://` | 受 TLS 保护的 WebSocket 通信 |

例如：

```text
ws://localhost:8000/ws
wss://api.example.com/ws
```

`ws://` 与 `wss://` 的关系，在安全保护层面类似于 `http://` 与 `https://`。

### 14.3 WebSocket 握手

传统 WebSocket 连接使用 HTTP/1.1 完成初始握手，随后将通信协议从 HTTP/1.1 切换为 WebSocket。

客户端首先发送协议升级请求。

```http
GET /ws HTTP/1.1
Host: api.example.com
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==
Sec-WebSocket-Version: 13
Origin: https://app.example.com
```

服务器接受连接后，可以返回：

```http
HTTP/1.1 101 Switching Protocols
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=
```

随后，双方通过已经建立的通信通道交换 WebSocket 帧。

其中，`Sec-WebSocket-Key` 是客户端在握手中提供的随机值。服务器使用该值与 WebSocket 规范规定的固定 GUID 进行拼接，再经过 SHA-1 和 Base64 编码，计算 `Sec-WebSocket-Accept`。

该机制用于验证对端是否按照 WebSocket 握手规则处理请求，并不是服务器身份认证机制，也不提供通信加密。安全通信仍需依赖 TLS 及应用自身的认证授权机制。

### 14.4 WebSocket 的双向通信

![图 25　基于 HTTP/1.1 握手的 WebSocket 全双工通信](assets/04-web-protocols/25-websocket-sequence.svg)

*图 25　基于 HTTP/1.1 握手的 WebSocket 全双工通信*

握手完成后，客户端与服务器可以在同一个通道中独立发送消息。

服务器不必等待客户端再次发起 HTTP 请求才能发送数据；客户端也不必等待服务器返回前一条消息的响应才能继续发送新消息。

因此，WebSocket 不再受普通 HTTP 一次请求对应一次最终响应的交互方式限制。

### 14.5 WebSocket 消息与帧

WebSocket 定义了自己的消息边界及帧结构。

一个完整 WebSocket 消息可以由一个或多个帧构成。协议通过帧类型、长度及 FIN 标志等信息组织消息。

![图 26　WebSocket 帧中的主要字段](assets/04-web-protocols/26-websocket-frame.svg)

*图 26　WebSocket 帧中的主要字段*

常见的 WebSocket Opcode 类型包括：

| Opcode | 类型 | 作用 |
|---|---|---|
| `0x0` | Continuation | 后续分片 |
| `0x1` | Text | 文本消息 |
| `0x2` | Binary | 二进制消息 |
| `0x8` | Close | 关闭连接 |
| `0x9` | Ping | 活性检测 |
| `0xA` | Pong | 对 Ping 进行响应 |

WebSocket 支持文本与二进制消息。文本消息需要符合 UTF-8 编码要求。

在标准 WebSocket 通信中，客户端发送给服务器的帧需要使用掩码（Masking），服务器发送给客户端的帧则不使用该掩码。掩码属于 WebSocket 的协议安全设计，但不等于密码学意义上的加密，因为掩码密钥也随帧传输。

应用程序通过常见 WebSocket API 接收的是完整消息，而不是直接处理底层 TCP 字节序列。

### 14.6 WebSocket 心跳与连接关闭

WebSocket 协议定义了 Ping、Pong 和 Close 等控制帧。

Ping 和 Pong 可用于检测通信对端是否仍然可达。接收 Ping 的一方按照协议规则返回 Pong。

需要注意，浏览器原生 WebSocket JavaScript API 不直接提供发送协议级 Ping 帧的接口，也不直接向普通 JavaScript 暴露 Ping/Pong 帧。因此，部分应用会额外定义自己的文本心跳消息。

当通信需要结束时，WebSocket 可以通过 Close 控制帧进行关闭握手，而不仅仅是直接中断底层连接。

如果连接异常断开，WebSocket 标准本身并没有提供类似 EventSource 的统一自动重连机制。应用通常需要自行建立重连、会话恢复及消息补偿机制。

### 14.7 WebSocket 与 HTTP/2、HTTP/3 的关系

WebSocket 经常被描述为“通过 HTTP Upgrade 建立连接的协议”。这种描述对于传统 HTTP/1.1 WebSocket 握手是正确的，但不能推广到所有 HTTP 版本。

HTTP/2 和 HTTP/3 不使用 HTTP/1.1 的 `Connection: Upgrade` 和 101 方式建立 WebSocket。

它们可以通过扩展 CONNECT（Extended CONNECT）机制，在一个逻辑流中建立 WebSocket 通信。

相应规范包括：

| HTTP 版本 | WebSocket 建立机制 | 规范 |
|---|---|---|
| HTTP/1.1 | Upgrade | RFC 6455 |
| HTTP/2 | Extended CONNECT | RFC 8441 |
| HTTP/3 | Extended CONNECT | RFC 9220 |

实际能否使用这些方式取决于客户端、服务器和中间组件是否支持相关协议扩展。参见 [RFC 6455](https://www.rfc-editor.org/rfc/rfc6455.html)、[RFC 8441](https://www.rfc-editor.org/rfc/rfc8441)、[RFC 9220](https://www.rfc-editor.org/rfc/rfc9220) 和 [WHATWG WebSockets Standard](https://websockets.spec.whatwg.org/)。

### 14.8 WebSocket 的优势与局限

| 优势 | 局限 |
|---|---|
| 支持全双工实时通信 | 连接管理相对复杂 |
| 支持文本和二进制消息 | 需要自行定义业务消息契约 |
| 减少频繁 HTTP 请求的开销 | 需要自行处理异常重连 |
| 提供明确的消息边界 | 长期连接消耗服务器资源 |
| 提供 Ping/Pong 与关闭控制帧 | 需要关注慢客户端与背压 |
| 适合高频双向交互 | 对代理与网络基础设施有相应要求 |

WebSocket 不应仅仅因为需要“实时显示”就被默认采用。是否需要全双工通信，是选择 WebSocket 时最重要的判断条件之一。

---

## 15. Web 实时通信技术选型

### 15.1 SSE 与 WebSocket 的核心区别

![图 27　SSE 与 WebSocket 的通信方向对比](assets/04-web-protocols/27-sse-websocket-comparison.svg)

*图 27　SSE 与 WebSocket 的通信方向对比*

| 对比维度 | SSE | WebSocket |
|---|---|---|
| 通信模型 | 服务器持续向客户端发送事件 | 客户端与服务器全双工通信 |
| 协议关系 | HTTP 响应事件流 | 独立的应用层消息协议 |
| 数据格式 | UTF-8 文本事件 | 文本、二进制 |
| 消息边界 | SSE 事件格式定义 | WebSocket 帧及消息机制定义 |
| 初始建立 | 普通 HTTP 请求 | WebSocket 握手 |
| 浏览器 API | EventSource 或 Fetch 等 | WebSocket |
| 自动重连 | 原生 EventSource 支持 | 应用自行实现 |
| 事件恢复提示 | Last-Event-ID | 应用自行定义 |
| 心跳方式 | 注释行或应用事件 | Ping/Pong 或应用消息 |
| 客户端发送业务数据 | 通过额外 HTTP 请求等方式 | 同一 WebSocket 通道 |
| 典型场景 | 模型生成、任务进度 | 即时通信、双向语音、多人协作 |

### 15.2 四种实时通信方式对比

| 对比维度 | 短轮询 | 长轮询 | SSE | WebSocket |
|---|---|---|---|---|
| HTTP 请求数量 | 持续产生 | 每次响应后重新请求 | 通常每条流一个持续请求 | 初始握手后持续通信 |
| 更新延迟 | 受轮询间隔影响 | 通常较低 | 通常较低 | 通常较低 |
| 单向服务端推送 | 模拟 | 模拟 | 支持 | 支持 |
| 全双工消息通信 | 不支持 | 不支持 | 不支持 | 支持 |
| 二进制消息 | HTTP 可以携带 | HTTP 可以携带 | 不直接支持 | 支持 |
| 实现复杂度 | 较低 | 中等 | 中等 | 相对较高 |
| 适用场景 | 低频查询 | 兼容性推送方案 | 连续生成及进度 | 高频双向交互 |

表中的延迟与复杂度属于典型工程场景下的定性判断，并非协议规定的固定性能指标。

### 15.3 通信方式的选择

| 业务场景 | 适用通信方式 | 选择原因 | 应用示例 |
|---|---|---|---|
| 普通数据查询 | 普通 HTTP 请求 | 一次请求获得一个完整结果，无需持续通信。 | 查询文档列表、获取用户配置 |
| 低频任务状态查询 | HTTP 短轮询 | 更新频率较低，实现简单，通常无需维护持续事件流。 | 查询离线文档处理是否完成 |
| 大模型文本生成 | HTTP Streaming / SSE | 用户提交请求后，主要需要持续接收服务器生成的内容。 | AI 聊天、RAG 问答 |
| Agent 执行进度 | SSE + 普通 HTTP | 服务端推送执行事件，用户通过独立 HTTP 请求进行审批、取消或补充输入。 | 知识检索、工具调用、报告生成 |
| 实时设备监控 | SSE 或 WebSocket | 只读状态展示可以使用 SSE；需要高频双向消息交换时可考虑 WebSocket。 | 生产设备实时数据看板 |
| 实时双向语音交互 | WebSocket 或 WebRTC 等 | 存在持续的双向数据传输需求，具体方案取决于媒体延迟与网络要求。 | 实时语音 AI 助手 |
| 多人实时协作 | WebSocket | 多个客户端需要频繁发送修改，并持续接收其他参与者的更新。 | 在线协同编辑 |

对于 AI 全栈应用，可以采用以下基本判断思路：

![图 28　典型 Web 应用通信方式选型流程](assets/04-web-protocols/28-protocol-selection.svg)

*图 28　典型 Web 应用通信方式选型流程*

实时通信方式不存在绝对的优劣关系。工程中应优先选择能够满足业务需求、同时复杂度较低的方案。

---

## 16. Web 通信协议在 AI 全栈系统中的应用

### 16.1 AI 应用中的端到端通信过程

以一个采用 React、FastAPI 和远程大模型 API 的知识库问答系统为例。

![图 29　AI 全栈应用中的 Web 通信协议关系](assets/04-web-protocols/29-ai-communication-architecture.svg)

*图 29　AI 全栈应用中的 Web 通信协议关系*

一次典型 AI 问答过程如下：

1. 浏览器与后端建立或复用安全 HTTP 连接。
2. 浏览器通过 POST 请求提交用户问题。
3. 后端解析 HTTP 请求及 JSON 内容。
4. 后端检索相关知识，并调用大模型 API。
5. 大模型服务持续返回生成内容或结构化事件。
6. 后端将上游数据组织为面向前端的事件流。
7. 浏览器接收完整事件并增量更新界面。
8. 任务完成后，后端发送业务完成信息并结束响应流。

这里至少存在两段不同的 Web 通信关系：前端与后端之间、后端与大模型服务之间。

这两段连接拥有各自的请求、响应、超时和失败边界，不应该被视为同一个端到端 HTTP 连接。

### 16.2 大模型 Token 与流式事件的区别

Token 是大模型处理文本时使用的基本离散单位，而 SSE 事件是网络应用协议中的数据组织单位。

模型生成一个 Token，并不意味着服务器一定立即发送一个 SSE 事件。

模型供应商可能将多个 Token 合并为一个文本增量，或者发送文本之外的事件，例如工具调用参数、模型用量信息或生成结束信息。

因此：

```text
模型 Token
    ↓
模型服务的输出组织
    ↓
供应商 API 事件
    ↓
应用后端的业务事件
    ↓
HTTP 流式传输
    ↓
客户端事件解析
    ↓
界面增量渲染
```

不同层次的数据边界与事件语义不能混为一谈。

### 16.3 HTTP 成功不等于 AI 任务成功

普通 HTTP API 可以在处理完成后根据执行结果返回 200、400 或 500 等状态码。

但流式响应的状态码通常在响应开始时就已经发送。

假设服务器已经返回：

```http
HTTP/1.1 200 OK
Content-Type: text/event-stream
```

随后模型在生成过程中出现异常，服务器通常不能再将已经发送的 HTTP 状态码改为 500。

此时可以通过应用层定义的错误事件告知客户端：

```text
event: error
data: {"code":"MODEL_TIMEOUT","message":"Model request timed out"}

```

或者由于连接异常而导致响应流提前结束。

因此，AI 流式系统至少需要区分：

| 层次 | 成功的含义 |
|---|---|
| 网络连接 | 成功建立通信通道 |
| TLS | 成功建立安全通信 |
| HTTP | 获得相应的协议响应 |
| 流式传输 | 数据流按预期完成 |
| 业务任务 | Agent 或模型任务达到预期状态 |
| AI 结果 | 生成内容满足准确性与质量要求 |

已经收到 200，不代表后续的流式任务一定成功完成。

### 16.4 流式通信的延迟指标

在大模型应用中，用户不仅关心整体响应时间，也关心首次看到模型输出的时间，以及后续生成是否流畅。

几个常用指标如下：

| 指标 | 英文名称 | 含义 |
|---|---|---|
| TTFB | Time to First Byte | 发起请求到收到首个响应字节的时间 |
| TTFT | Time to First Token | 发起模型请求到观察到首个生成 Token 的时间 |
| TPOT | Time per Output Token | 输出阶段平均每个后续 Token 所需时间 |
| E2E Latency | End-to-End Latency | 从发起请求到完整任务结束的时间 |
| Output Throughput | Output Throughput | 单位时间内生成的输出 Token 数量 |

需要注意，TTFB 与 TTFT 并不一定相同。

例如，服务器可以提前发送 HTTP 响应首部，但大模型仍然处于输入处理、排队或检索阶段。此时客户端可能已经收到首个 HTTP 响应字节，却尚未获得任何有效的模型文本。

![图 30　AI 流式响应的延迟指标（概念时间轴，测量起点应保持一致）](assets/04-web-protocols/30-streaming-latency.svg)

*图 30　AI 流式响应的延迟指标（概念时间轴，测量起点应保持一致）*

如果一次请求生成了 $N$ 个输出 Token，并且从首个 Token 到最后一个 Token 的时间为 $T_{\mathrm{decode}}$，当 $N>1$ 时，可以用如下简化方式计算平均 TPOT：

$$
\mathrm{TPOT}=
\frac{T_{\mathrm{decode}}}{N-1}
$$

具体测量工具可能采用不同统计定义，而且客户端接收到的文本事件不一定与模型内部生成的 Token 一一对应，因此测量时必须明确观测位置和统计口径。

### 16.5 为什么模型输出有时会突然成批出现

即使服务器采用流式响应，用户也可能观察到模型文本不是逐步出现，而是每隔一段时间突然显示大量内容。

可能的原因包括：

| 所在层次 | 可能原因 |
|---|---|
| 模型服务 | 模型输出经过批量组织 |
| 应用程序 | 服务端累积多个事件后才发送 |
| 内容编码 | 压缩器存在缓冲 |
| 反向代理 | 代理缓冲响应体 |
| 网络传输 | 网络拥塞、丢包及数据合并 |
| 客户端 | 读取与事件解析存在缓冲 |
| 页面渲染 | 前端批量更新界面 |

因此，流式输出效果不仅由 SSE 或 WebSocket 协议决定，还取决于整个数据传输链路。

具体的缓冲策略、背压、断开检测和流式任务取消机制归 BE-11《流式响应与实时通信》。

---

## 17. 常见 Web 通信故障与分析方法

### 17.1 Web 请求需要分层定位

一次 Web 请求失败时，不能仅凭“无法访问”判断问题发生在哪一层。

![图 31　Web 请求故障的分层分析思路](assets/04-web-protocols/31-troubleshooting-layers.svg)

*图 31　Web 请求故障的分层分析思路*

DNS、路由、TCP 建连等底层网络问题的诊断方法参见 [CS-03《计算机网络》](03-computer-networks.md)。本篇重点关注 TLS、HTTP 及流式通信层面的故障。

### 17.2 常见异常及可能原因

| 异常现象 | 优先考虑的原因 |
|---|---|
| HTTPS 证书验证失败 | 证书过期、域名不匹配、信任链问题 |
| 返回 400 | 请求格式错误或请求内容无效 |
| 返回 401 | 缺少有效认证凭据 |
| 返回 403 | 权限不足或服务端策略拒绝 |
| 返回 404 | 请求路径错误或资源不可访问 |
| 返回 405 | 请求方法不被支持 |
| 返回 415 | Content-Type 不符合服务端要求 |
| 返回 422 | 数据内容不符合处理要求 |
| 返回 429 | 请求速率或额度受到限制 |
| 返回 502 | 代理获得无效的上游响应 |
| 返回 504 | 代理等待上游响应超时 |
| SSE 一次性显示所有内容 | 应用、代理或压缩层可能存在缓冲 |
| SSE 频繁重新连接 | 连接超时、服务器异常或正常 EOF 后自动重连 |
| SSE JSON 解析失败 | 未正确处理事件边界或字符解码 |
| WebSocket 握手失败 | 协议、认证、Origin 检查或代理配置问题 |
| WebSocket 连接异常断开 | 网络波动、服务端关闭或空闲超时 |
| HTTP 200 但任务未完成 | HTTP 响应成功不等于业务任务成功 |

这些现象与原因并不是严格的一一对应关系。实际定位时，还需要结合客户端请求信息、代理日志、应用日志及上游服务状态。

### 17.3 常用 Web 协议诊断工具

| 工具 | 主要用途 |
|---|---|
| 浏览器开发者工具 Network 面板 | 查看请求方法、状态码、首部、时序及响应 |
| curl | 发起 HTTP 请求并观察协议行为 |
| HTTPie | 以较直观的形式检查 HTTP API |
| Postman | API 请求构造、调试及响应检查 |
| OpenSSL | 检查 TLS 握手与服务器证书 |
| Wireshark | 分析网络数据包及协议交互 |

例如，可以通过以下命令查看 HTTP 响应首部：

```bash
curl -I https://example.com
```

需要注意，`curl -I` 发起的是 HEAD 请求，而不是简单地执行普通 GET 并隐藏响应体。

查看更详细的 HTTP 与连接信息：

```bash
curl -v https://example.com
```

对于流式响应，可以减少 curl 自身的输出缓冲：

```bash
curl -N https://api.example.com/events
```

这里的 `api.example.com/events` 是示意性地址，并不是已经部署的 SSE 服务。

检查服务器 TLS 证书与握手信息：

```bash
openssl s_client \
  -connect example.com:443 \
  -servername example.com \
  -verify_hostname example.com \
  -verify_return_error
```

这些命令主要用于理解协议诊断方式，不构成本篇的完整实验项目。实际工具行为还取决于安装版本、网络环境和本地信任库配置。

### 17.4 服务器返回了响应，为什么浏览器仍然提示 CORS 错误

CORS（Cross-Origin Resource Sharing，跨源资源共享）是浏览器与服务器协作实现的一种跨源访问控制机制。

HTTP 请求可能已经成功到达服务器，服务器也可能已经返回 200，但浏览器仍然可能由于跨源访问规则不满足，阻止网页脚本读取响应。

某些跨源请求还需要先执行 OPTIONS 预检请求，浏览器根据预检结果判断是否允许发送后续实际请求。

因此，需要区分：

- 服务器是否收到请求。
- HTTP 是否成功返回响应。
- 浏览器是否允许网页脚本访问响应。
- 应用程序是否拥有操作相关资源的权限。

CORS 不等于服务器认证，也不是防止非浏览器客户端访问 API 的通用安全机制。

同源策略、CORS 预检、Fetch API 和浏览器凭据发送机制将在 FE-04《浏览器与 Web API》中完整介绍。

---

## 18. 核心概念辨析

本篇包含多个容易混淆的协议概念，需要从技术层次和解决的问题两个维度进行区分。

| 容易混淆的概念 | 核心区别 |
|---|---|
| HTTP 与 TCP | HTTP 定义应用通信语义；TCP 提供可靠字节传输 |
| HTTP 与 HTTPS | HTTPS 在 HTTP 基础上提供 TLS 安全保护 |
| HTTPS 与 TLS | HTTPS 是受到 TLS 保护的 HTTP 通信；TLS 是通用安全通信协议 |
| GET 与 POST | 主要区别在于操作语义，而不是参数位置 |
| 安全性与幂等性 | 安全性关注是否请求改变状态；幂等性关注重复执行的预期效果 |
| 401 与 403 | 缺少有效认证凭据与服务器拒绝访问 |
| 202 与 200 | 已接受但尚未完成与相应请求成功 |
| 502 与 504 | 上游响应无效与等待上游响应超时 |
| Content-Type 与 Accept | 实际内容格式与期望接收的格式 |
| Content-Encoding 与 Transfer-Encoding | 内容编码与 HTTP/1.1 消息传输编码 |
| no-cache 与 no-store | 复用前必须验证与不应存储 |
| Cookie 与 Session | HTTP 状态传递机制与应用会话管理机制 |
| Cookie 与 JWT | 数据存储传递机制与 Token 格式 |
| 同源与同站 | 协议、主机、端口判断与站点范围判断 |
| HTTP 持久连接与 TCP Keepalive | HTTP 请求复用与 TCP 空闲连接检测 |
| HTTP/2 与 HTTP/3 | 基于 TCP 的多路复用与基于 QUIC 的多路复用 |
| HTTP Streaming 与 SSE | 通用流式传输与标准文本事件机制 |
| SSE 与 EventSource | 事件流格式及机制与浏览器接收 API |
| SSE 与 WebSocket | 单向持续事件流与全双工消息通信 |
| SSE 事件与模型 Token | 网络应用消息单位与模型内部处理单位 |
| WebSocket 与 Socket | WebSocket 是应用层协议；Socket 是网络通信编程抽象 |
| TTFB 与 TTFT | 首个响应字节的延迟与首个生成 Token 的延迟 |
| HTTP 成功与业务成功 | 协议响应结果与应用任务的实际执行结果 |

---

## 19. 知识自检

以下问题用于检验是否真正理解了 Web 通信协议的基本机制，而不仅仅是记住术语。

### 19.1 HTTP 为什么被称为无状态协议？

HTTP 不要求将此前请求的上下文自动用于解释下一次请求。应用程序可以使用 Cookie、Token、Session 或数据库保存状态，但这并不改变 HTTP 的基本语义。

### 19.2 HTTP 无状态与 TCP 长连接是否矛盾？

不矛盾。HTTP 无状态描述应用层请求语义，而 TCP 长连接描述传输连接的生命周期。多个具有独立语义的 HTTP 请求可以复用同一个连接。

### 19.3 HTTP/1.1 请求由哪些部分组成？

请求行、请求首部、分隔首部区与消息体的空行，以及适用时存在的请求体。HTTP/2 和 HTTP/3 使用不同的线上编码。

### 19.4 为什么 Content-Length 必须按字节而不是字符计算？

HTTP 传输的是字节数据。UTF-8 中不同字符可能占用不同数量的字节，按字符计算可能导致消息边界判断错误。

### 19.5 服务器不知道响应长度时，HTTP/1.1 如何发送数据？

可以采用 chunked 分块传输编码，在数据生成过程中逐块发送，并使用零长度块等规定结构表示结束。

### 19.6 GET 和 POST 的根本区别是什么？

GET 的语义是获取资源表示，属于安全、幂等方法。POST 请求目标资源处理提交内容，默认不保证安全性或幂等性。

### 19.7 为什么 DELETE 返回不同的状态码仍然可以是幂等方法？

幂等关注预期效果，而不是响应是否相同。如果重复删除后目标资源仍保持删除状态，则其预期效果可以是幂等的。

### 19.8 客户端请求创建任务超时，为什么不能直接认为任务没有创建成功？

超时可能发生在服务器执行成功但响应尚未到达客户端时。直接重试非幂等操作可能造成重复任务。

### 19.9 200 与 202 有什么区别？

200 表示请求成功，其具体含义取决于请求方法。202 表示请求已被接受，但处理尚未完成，也不保证最终一定成功。

### 19.10 401 与 403 有什么区别？

401 表示缺少有效认证凭据，需要适当的认证挑战；403 表示服务器理解请求，但拒绝执行。

### 19.11 502 与 504 有什么区别？

502 表示网关或代理收到无效的上游响应；504 表示网关或代理未及时收到所需的上游响应。

### 19.12 Content-Type 与 Accept 分别解决什么问题？

Content-Type 描述当前消息实际携带的内容类型，Accept 描述客户端可接受的响应类型。

### 19.13 HTTP 缓存中的 304 有什么作用？

304 表示符合相应条件的缓存表示仍然可以使用，客户端可复用之前保存的响应内容，无需再次下载完整响应体。

### 19.14 no-cache 是否意味着完全禁止缓存？

不是。no-cache 允许存储，但要求复用前成功验证。no-store 才是要求不存储相应响应的指令。

### 19.15 Cookie 如何帮助无状态 HTTP 实现用户会话？

服务器通过 Set-Cookie 请求浏览器保存状态信息，浏览器在符合条件的后续请求中通过 Cookie 首部携带该信息，应用由此关联多次请求。

### 19.16 HttpOnly 是否能够完全防止 XSS 攻击？

不能。HttpOnly 主要限制脚本读取相应 Cookie，但不能阻止所有脚本攻击，也不能阻止恶意脚本在页面上下文中发起相关请求。

### 19.17 HTTPS 提供哪些主要安全能力？

机密性、完整性及对通信对端的身份认证。典型 HTTPS 首先认证服务器，也可以按配置认证客户端。

### 19.18 TLS 为什么同时使用非对称密码与对称加密机制？

非对称密码机制可以帮助完成身份认证、签名或密钥协商，而对称密码机制更适合高效保护大量应用数据。

### 19.19 数字证书、数字签名和 CA 之间有什么关系？

证书建立服务身份与公钥之间的绑定，CA 通过签名签发证书，客户端利用信任链和身份匹配等验证服务器身份。

### 19.20 为什么没有认证的 Diffie-Hellman 不能防止中间人攻击？

客户端和服务器不能仅凭共享秘密判断对端身份。攻击者可能分别与两端协商不同的秘密，因此需要额外的身份认证和握手绑定。

### 19.21 HTTP/2 的多路复用解决了什么问题？

允许多个逻辑流在同一个连接中交错传输帧，改善 HTTP/1.1 响应顺序限制和连接利用率问题。

### 19.22 为什么 HTTP/2 仍可能出现队头阻塞？

HTTP/2 依赖 TCP 的全局有序字节流。某些 TCP 字节丢失可能阻塞后续属于多个 HTTP/2 流的数据交付。

### 19.23 为什么 HTTP/3 使用 UDP 却能够可靠传输 HTTP 数据？

HTTP/3 建立在 QUIC 之上。QUIC 在 UDP 基础上提供可靠流、丢包恢复、流量控制和拥塞控制等能力。

### 19.24 流式响应是否一定能够缩短任务总执行时间？

不一定。它主要允许客户端更早接收已经产生的内容，改善用户感知延迟，但服务器的总计算量未必减少。

### 19.25 HTTP Streaming 与 SSE 有什么区别？

HTTP Streaming 是逐步传输内容的通用方式。SSE 在此基础上定义了标准文本事件格式与相关接收机制。

### 19.26 原生 EventSource 能否直接发送 POST 请求？

不能。原生 EventSource 通过 GET 建立事件流。需要 POST 请求体时，可以使用 Fetch Streaming 等方式消费 SSE 格式的响应。

### 19.27 为什么一次流式读取不能直接视为一个完整 JSON 对象？

网络读取边界、HTTP 帧边界、UTF-8 字符边界和 SSE 事件边界可能不一致，需要增量解码并解析完整应用事件。

### 19.28 Last-Event-ID 是否能够保证断线期间的事件全部恢复？

不能。它只是为重连提供事件标识信息，真正的恢复依赖服务器保存的事件、任务状态以及正确的重放和去重机制。

### 19.29 SSE 与 WebSocket 的核心区别是什么？

SSE 主要提供服务器向客户端的持续文本事件流；WebSocket 提供客户端与服务器之间的全双工文本或二进制消息通信。

### 19.30 普通 AI 聊天为什么通常适合 SSE？

用户提交消息后主要需要接收服务器生成的文本和状态事件。其他用户操作可以使用独立 HTTP 请求完成，通常不需要全双工消息通道。

### 19.31 HTTP/2 和 HTTP/3 是否必须使用 HTTP/1.1 Upgrade 建立 WebSocket？

不是。HTTP/2 和 HTTP/3 可以通过 Extended CONNECT 扩展建立 WebSocket，前提是相关组件支持该机制。

### 19.32 流式响应已经返回 200，之后大模型出现错误怎么办？

最终 HTTP 状态码通常已经发送，不能直接改为 500。应用需要通过流内错误事件、明确的完成状态或连接异常等机制表达任务失败。

### 19.33 TTFB 与 TTFT 为什么可能存在明显差异？

服务器可能先发送 HTTP 首部，随后才开始产生模型 Token。两个指标观测的是不同层次的输出。

### 19.34 为什么 SSE 数据可能一次性成批到达客户端？

模型服务、应用、压缩器、代理、网络读取和前端渲染等环节都可能存在缓冲，需要沿完整链路定位。

---

## 20. 本篇教程的知识体系

![图 32　Web 通信协议核心知识体系](assets/04-web-protocols/32-knowledge-map.svg)

*图 32　Web 通信协议核心知识体系*

从知识依赖关系来看，本篇建立了计算机网络基础与 Web 全栈应用开发之间的连接。

![图 33　本篇知识与后续应用教程的衔接关系，非严格直接依赖图](assets/04-web-protocols/33-tutorial-relationships.svg)

*图 33　本篇知识与后续应用教程的衔接关系，非严格直接依赖图*

各后续教程的知识职责及对应链接如下。

| 教程 | 知识衔接 |
|---|---|
| [BE-05《RESTful API 与接口设计》](../03-backend/05-api-design.md) | 将 HTTP 方法、状态码与首部语义应用于资源接口设计 |
| [BE-09《认证、授权与会话管理》](../03-backend/09-authentication-and-authorization.md) | 基于 Cookie、认证凭据与 HTTP 安全通信实现身份管理 |
| [BE-11《流式响应与实时通信》](../03-backend/11-streaming-apis.md) | 实现服务端流式响应、事件契约及连接管理 |
| [FE-04《浏览器与 Web API》](../04-frontend/04-browser-and-web-api.md) | 理解 Fetch、同源策略、CORS 与浏览器缓存 |
| [FE-08《AI 产品交互与流式界面》](../04-frontend/08-ai-product-ui.md) | 消费流式事件并实现增量界面呈现 |
| [LM-04《模型 API 与 SDK》](../05-llm/04-model-apis-and-sdks.md) | 理解大模型服务的 HTTP 请求与流式响应事件 |
| [AG-08《Model Context Protocol（MCP）》](../07-agent/08-mcp.md) | 理解 MCP 消息在相关传输机制上的交换方式 |
| [EN-06《云服务与反向代理》](../08-engineering/06-cloud-and-reverse-proxy.md) | 理解 HTTPS 部署、TLS 终止及代理通信 |

对于 AI 全栈开发工程师而言，学习 Web 通信协议的目的不是记忆所有 HTTP 首部字段或实现一个完整 HTTP 服务器，而是建立准确的通信模型。

当理解了请求与响应、连接与会话、消息边界与网络字节流、安全保护与身份认证、持续事件流与双向消息通信之间的区别，就能够更深入地理解 FastAPI、React、大模型 API、Agent 和 MCP 等上层技术的运行机制，并具备分析真实 AI 应用中网络延迟、接口错误、流式输出异常及通信安全问题的基础能力。

---

## 参考资料

**HTTP 核心协议与资源标识**

1. [RFC 3986 — Uniform Resource Identifier (URI): Generic Syntax](https://datatracker.ietf.org/doc/html/rfc3986)
2. [RFC 9110 — HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html)
3. [RFC 9111 — HTTP Caching](https://datatracker.ietf.org/doc/html/rfc9111)
4. [RFC 9112 — HTTP/1.1](https://www.rfc-editor.org/rfc/rfc9112.html)
5. [RFC 9113 — HTTP/2](https://www.rfc-editor.org/rfc/rfc9113.html)
6. [RFC 9114 — HTTP/3](https://www.rfc-editor.org/rfc/rfc9114.html)
7. [RFC 5789 — PATCH Method for HTTP](https://www.rfc-editor.org/rfc/rfc5789)
8. [IANA — HTTP Status Code Registry](https://www.iana.org/assignments/http-status-codes/http-status-codes.xhtml)

**Cookie、安全通信与密码学机制**

9. [RFC 6265 — HTTP State Management Mechanism](https://www.rfc-editor.org/rfc/rfc6265)
10. [RFC 8446 — The Transport Layer Security (TLS) Protocol Version 1.3](https://www.rfc-editor.org/rfc/rfc8446.html)
11. [RFC 9525 — Service Identity in TLS](https://www.rfc-editor.org/rfc/rfc9525)
12. [RFC 9000 — QUIC: A UDP-Based Multiplexed and Secure Transport](https://www.rfc-editor.org/rfc/rfc9000)
13. [RFC 9001 — Using TLS to Secure QUIC](https://www.rfc-editor.org/rfc/rfc9001)

**SSE 与 WebSocket**

14. [WHATWG — Server-Sent Events](https://html.spec.whatwg.org/multipage/server-sent-events.html)
15. [RFC 6455 — The WebSocket Protocol](https://www.rfc-editor.org/rfc/rfc6455.html)
16. [RFC 8441 — Bootstrapping WebSockets with HTTP/2](https://www.rfc-editor.org/rfc/rfc8441)
17. [RFC 9220 — Bootstrapping WebSockets with HTTP/3](https://www.rfc-editor.org/rfc/rfc9220)
18. [WHATWG — WebSockets Standard](https://websockets.spec.whatwg.org/)

**Web 开发参考文档**

19. [MDN — Overview of HTTP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview)
20. [MDN — HTTP Messages](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Messages)
21. [MDN — HTTP Request Methods](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods)
22. [MDN — HTTP Headers](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers)
23. [MDN — HTTP Caching](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching)
24. [MDN — Set-Cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie)
25. [MDN — Using Server-Sent Events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events)

说明：本文以稳定协议规范为主要依据，现代浏览器行为参考 WHATWG 和 MDN 文档。资料查阅日期为 2026 年 11 月 29 日。文中的 HTTP 报文、时间轴、网络拓扑、模型事件和命令均主要用于阐释原理，不代表特定生产系统的实测结果，代码及诊断命令未进行实际运行验证。
