---
doc_id: BE-07
read_date: null
is_read: false
mastery: null
---

# BE-11 流式响应与实时通信

| 基本信息 | 内容 |
|---|---|
| 教程 ID | BE-11 |
| 所属模块 | 03. 后端开发 |
| 学习优先级 | P0（核心） |
| 前置知识 | [BE-04《并发与异步编程》](04-concurrency.md)、[BE-07《Web 服务开发》](07-fastapi.md)、[BE-10《后台任务与消息队列》](10-background-jobs.md) |
| 技术体系 | ASGI、FastAPI、StreamingResponse、SSE、WebSocket |
| 适用范围 | 后端开发、大模型应用、RAG、Agent 开发 |
| 最后更新日期 | 2026-12-08 |

## 1. 基本概念与知识体系

传统 Web 服务通常采用请求与响应模式。客户端发送请求，服务器完成全部业务处理后，再将结果一次性返回给客户端。

然而，在 AI 应用中，大模型生成、Agent 多步骤执行、文档索引构建和工业数据分析等操作可能需要较长时间。如果服务器始终等待所有操作完成后才返回结果，用户将无法及时了解系统的运行情况。

流式响应（Streaming Response）允许服务器在数据尚未全部生成时，持续向客户端发送已经产生的数据。实时通信（Real-time Communication）则是一个更广泛的概念，强调系统能够及时传递状态变化、业务事件及交互消息，但并不意味着具有严格的实时性保证。

![图 1　普通响应、流式响应与双向通信的区别，时间从左向右推进](assets/11-streaming-apis/01-communication-models.svg)

*图 1　普通响应、流式响应与双向通信的区别，时间从左向右推进*

在后端开发中，需要区分以下几种通信方式。

| 通信方式 | 核心机制 | 典型应用 |
|---|---|---|
| 短轮询（Polling） | 客户端周期性查询服务器 | 低频任务状态更新 |
| 长轮询（Long Polling） | 服务器等待数据产生或超时后响应 | 简单实时通知 |
| HTTP Streaming | 在一次 HTTP 响应中持续传输数据 | 文件、文本、日志、音视频 |
| SSE | 基于 HTTP 持续发送文本事件 | AI 对话、Agent 执行进度 |
| WebSocket | 建立持续的双向消息通信通道 | 协同编辑、实时语音、交互式控制 |

HTTP Streaming、SSE 和 WebSocket 的协议原理由 [CS-04《Web 通信协议》](../01-foundations/04-web-protocols.md) 负责。本篇主要研究如何在后端应用中实现和管理这些通信方式。

对于大多数文本型 AI 应用，普通 RESTful API 与 SSE 的组合已经能够满足需求。只有当系统需要频繁、低延迟的双向交互时，才需要重点考虑 WebSocket。

## 2. 流式响应的运行机制

### 2.1 从异步生成器到客户端

在 Python 后端中，流式响应通常通过生成器或异步生成器逐步产生数据。FastAPI 和 Starlette 将这些数据转换为 ASGI 响应消息，再由 Uvicorn 等 ASGI 服务器通过网络发送给客户端。

![图 2　AI 应用的端到端流式响应链路](assets/11-streaming-apis/02-asgi-stream-pipeline.svg)

*图 2　AI 应用的端到端流式响应链路*

从 ASGI 的角度来看，一次 HTTP 流式响应可以简化为以下过程：

```python
await send({
    "type": "http.response.start",
    "status": 200,
    "headers": [
        (b"content-type", b"text/plain")
    ],
})

await send({
    "type": "http.response.body",
    "body": b"Hello ",
    "more_body": True,
})

await send({
    "type": "http.response.body",
    "body": b"World",
    "more_body": True,
})

await send({
    "type": "http.response.body",
    "body": b"",
    "more_body": False,
})
```

其中，`http.response.start` 用于开始 HTTP 响应，`http.response.body` 用于发送响应体，`more_body` 表示后续是否还有响应数据。参见 [ASGI HTTP & WebSocket Specification](https://asgi.readthedocs.io/en/stable/specs/www.html)。

对于应用开发人员，通常不需要直接构造这些 ASGI 消息，FastAPI 和 Starlette 已经封装了相应机制。

### 2.2 使用 StreamingResponse

`StreamingResponse` 是 FastAPI 提供的通用流式响应接口，可以接收同步迭代器或异步迭代器。

```python
import asyncio
from collections.abc import AsyncIterator

from fastapi import FastAPI
from fastapi.responses import StreamingResponse

app = FastAPI()


async def generate() -> AsyncIterator[str]:
    for text in ["人工智能", "正在改变", "软件开发方式。"]:
        await asyncio.sleep(0.5)
        yield text


@app.get("/stream")
async def stream():
    return StreamingResponse(
        generate(),
        media_type="text/plain",
    )
```

启动服务：

```bash
uv run uvicorn main:app --reload
```

使用 curl 测试：

```bash
curl -N http://localhost:8000/stream
```

`-N` 表示关闭 curl 的输出缓冲，以便直接观察逐步返回的数据。

在这个过程中，FastAPI 并不等待 `generate()` 生成全部内容，而是不断获取生成器产生的数据并发送给客户端。

需要注意，使用异步生成器并不意味着其中的操作都是非阻塞的。如果在生成器中直接执行耗时的同步 I/O 或 CPU 密集型计算，仍然可能阻塞事件循环。相关机制参见 [BE-04《并发与异步编程》](04-concurrency.md)。

### 2.3 数据块、Token 与业务事件

流式通信中存在多种不同层次的数据单位。

| 数据单位 | 所属层次 | 含义 |
|---|---|---|
| Token | 模型层 | 大模型处理和生成的基本单位 |
| Delta | 应用层 | 新增的文本或结构化内容 |
| Event | 应用协议层 | 具有明确业务语义的事件 |
| Chunk | 传输或读取层 | 一次传输或读取的数据块 |
| Message | 业务层 | 一条完整的用户消息或 AI 消息 |

这些概念之间并不存在固定的一一对应关系。例如，一次大模型 SDK 返回可能包含多个 Token，一个 SSE 事件可能包含多个文本片段，而客户端一次网络读取也可能包含多个 SSE 事件，或者只包含一个事件的一部分。

![图 3　模型输出、应用事件与网络读取边界并不一致](assets/11-streaming-apis/06-data-unit-boundaries.svg)

*图 3　模型输出、应用事件与网络读取边界并不一致*

因此，客户端必须按照约定的事件格式进行增量解析，不能直接将每次网络读取的数据视为一个完整 JSON 对象。

## 3. SSE 流式服务开发

### 3.1 SSE 的应用方式

SSE（Server-Sent Events，服务器发送事件）是一种基于 HTTP 的服务器到客户端的文本事件传输机制。

一个 SSE 响应通常具有以下媒体类型：

```http
Content-Type: text/event-stream
```

服务器返回的数据可以包含多个连续事件：

```text
id: 1
event: message.delta
data: {"text":"设备当前"}

id: 2
event: message.delta
data: {"text":"运行正常。"}

id: 3
event: run.completed
data: {"status":"succeeded"}

```

其中，`id` 表示事件标识，`event` 表示事件名称，`data` 表示事件内容，每个事件以空行结束。

对于 AI 全栈开发，主要存在两种 SSE 使用方式。

| 使用方式 | 浏览器接口 | 典型场景 |
|---|---|---|
| GET + SSE | EventSource | 订阅已有任务的运行事件 |
| POST + SSE | Fetch Streaming | 提交问题并立即获取模型输出 |

SSE 本身并不限制 HTTP 请求必须使用 GET。浏览器原生 `EventSource` 接口仅支持 GET，也不能任意设置自定义请求首部；如果需要 POST 请求体或 Bearer Token 等自定义首部，可以使用 Fetch 读取 SSE 响应。参见 [WHATWG：Server-sent events](https://html.spec.whatwg.org/multipage/server-sent-events.html) 和 [FastAPI：Server-Sent Events](https://fastapi.tiangolo.com/tutorial/server-sent-events/)。

### 3.2 使用 StreamingResponse 实现 SSE

SSE 可以通过普通 `StreamingResponse` 实现，只需要按照 SSE 格式编码事件。

```python
import asyncio
import json
from collections.abc import AsyncIterator

from fastapi import FastAPI
from fastapi.responses import StreamingResponse

app = FastAPI()


def encode_sse(
    event: str,
    data: dict,
    event_id: int,
) -> str:
    payload = json.dumps(
        data,
        ensure_ascii=False,
    )

    return (
        f"id: {event_id}\n"
        f"event: {event}\n"
        f"data: {payload}\n\n"
    )


async def generate_events() -> AsyncIterator[str]:
    chunks = ["设备", "当前", "运行正常。"]

    for seq, text in enumerate(chunks, start=1):
        await asyncio.sleep(0.3)

        yield encode_sse(
            event="message.delta",
            data={"text": text},
            event_id=seq,
        )

    yield encode_sse(
        event="run.completed",
        data={"status": "succeeded"},
        event_id=len(chunks) + 1,
    )


@app.get("/events")
async def events():
    return StreamingResponse(
        generate_events(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )
```

这里的 `encode_sse()` 负责将应用层事件转换为 SSE 文本格式。

实际项目中，事件名称和事件 ID 应由服务端控制或进行严格验证，避免非法换行破坏事件边界。手动实现还需要自行处理心跳、断连、错误及资源释放。

### 3.3 FastAPI 原生 SSE 支持

FastAPI 从 **0.135.0** 开始提供原生 SSE 支持，可以通过 `fastapi.sse` 中的 `EventSourceResponse` 和 `ServerSentEvent` 实现流式事件接口。参见 [FastAPI：Server-Sent Events](https://fastapi.tiangolo.com/tutorial/server-sent-events/)。

下面给出一个模拟 AI 对话的接口：

```python
import asyncio
from collections.abc import AsyncIterable
from uuid import uuid4

from fastapi import FastAPI
from fastapi.sse import (
    EventSourceResponse,
    ServerSentEvent,
)
from pydantic import BaseModel

app = FastAPI()


class ChatRequest(BaseModel):
    prompt: str


@app.post(
    "/chat/stream",
    response_class=EventSourceResponse,
)
async def chat(
    request: ChatRequest,
) -> AsyncIterable[ServerSentEvent]:

    run_id = str(uuid4())
    message_id = str(uuid4())

    chunks = [
        "针对您的问题，",
        "建议首先检查设备状态，",
        "再分析历史运行数据。",
    ]

    for seq, text in enumerate(chunks, start=1):
        await asyncio.sleep(0.3)

        yield ServerSentEvent(
            id=str(seq),
            event="message.delta",
            data={
                "v": 1,
                "run_id": run_id,
                "seq": seq,
                "type": "message.delta",
                "payload": {
                    "message_id": message_id,
                    "text": text,
                },
            },
        )

    seq = len(chunks) + 1

    yield ServerSentEvent(
        id=str(seq),
        event="run.completed",
        data={
            "v": 1,
            "run_id": run_id,
            "seq": seq,
            "type": "run.completed",
            "payload": {
                "status": "succeeded",
            },
        },
    )
```

该示例使用模拟文本代替真实的大模型调用，主要用于说明事件生成与传输机制。

调用接口：

```bash
curl -N \
  -X POST http://localhost:8000/chat/stream \
  -H "Content-Type: application/json" \
  -d '{"prompt":"如何分析设备故障？"}'
```

FastAPI 原生 SSE 接口提供以下能力。

| 能力 | 说明 |
|---|---|
| 自动编码 | 将 `data` 转换为 JSON 并编码成 SSE 事件 |
| 事件字段 | 支持 `event`、`id`、`retry` 和 `comment` |
| 原始数据 | 通过 `raw_data` 返回未经 JSON 编码的文本 |
| 自动心跳 | 在空闲期间发送保活注释 |
| 缓冲控制 | 设置适用于 SSE 的相关响应首部 |

需要注意，原生 SSE 的自动编码等行为与 FastAPI 路由机制有关。推荐使用官方文档中的 `response_class=EventSourceResponse` 与 `yield` 配合，而不是简单地将任意数据生成器传入响应类并假定具有完全相同的行为。参见 [FastAPI：SSE Reference](https://fastapi.tiangolo.com/reference/sse/)。

对于支持原生 SSE 的 FastAPI 项目，可以优先采用这一实现。旧版本项目也可以使用 `StreamingResponse` 或 `sse-starlette`。

## 4. AI 应用的流式事件契约

### 4.1 从文本流到业务事件流

简单的大模型对话接口只需要返回不断生成的文本。但是，对于 RAG 和 Agent 应用，系统往往还需要向客户端传递知识检索、工具调用、任务进度、人工审批及运行结果等信息。

因此，后端应建立独立于具体模型供应商的业务事件契约。

![图 4　不同 AI 组件的输出转换为统一业务事件](assets/11-streaming-apis/07-event-contract.svg)

*图 4　不同 AI 组件的输出转换为统一业务事件*

通过这样的设计，前端不需要理解 OpenAI、Anthropic、LangGraph 等组件各自的事件结构，只需要消费后端定义的业务事件。

### 4.2 事件数据模型

一个通用的 AI 业务事件可以采用以下结构：

```json
{
  "v": 1,
  "run_id": "run-001",
  "seq": 12,
  "type": "message.delta",
  "payload": {
    "message_id": "msg-001",
    "text": "建议检查设备振动趋势。"
  }
}
```

| 字段 | 含义 |
|---|---|
| `v` | 事件契约版本 |
| `run_id` | 一次 AI 业务运行的唯一标识 |
| `seq` | 当前运行范围内的事件顺序号 |
| `type` | 事件类型 |
| `payload` | 事件对应的业务数据 |
| `timestamp` | 可选，记录事件产生时间 |

对于复杂业务，还可以在载荷中增加 `message_id`、`tool_call_id`、`step_id` 等标识，用于区分同一次运行中的不同消息、工具及执行步骤。

事件标识和顺序号是实现事件排序、重复检测及断线恢复的重要基础。

可以使用 Pydantic 的可辨识联合类型建立事件契约：

```python
from typing import Annotated, Literal

from pydantic import BaseModel, Field


class EventBase(BaseModel):
    v: Literal[1] = 1
    run_id: str
    seq: int = Field(ge=1)


class MessageDeltaPayload(BaseModel):
    message_id: str
    text: str


class MessageDelta(EventBase):
    type: Literal["message.delta"] = "message.delta"
    payload: MessageDeltaPayload


class RunCompletedPayload(BaseModel):
    status: Literal["succeeded"] = "succeeded"


class RunCompleted(EventBase):
    type: Literal["run.completed"] = "run.completed"
    payload: RunCompletedPayload


class RunFailedPayload(BaseModel):
    code: str
    retryable: bool


class RunFailed(EventBase):
    type: Literal["run.failed"] = "run.failed"
    payload: RunFailedPayload


StreamEvent = Annotated[
    MessageDelta | RunCompleted | RunFailed,
    Field(discriminator="type"),
]
```

通过这种方式，可以根据 `type` 字段区分事件模型，并约束每种事件的数据结构。完整系统还需要补充其他事件类型。

数据验证及联合类型的具体机制由 [BE-06《数据建模与数据验证》](06-pydantic.md) 负责。

### 4.3 常见 AI 业务事件

| 事件类型 | 业务含义 |
|---|---|
| `run.started` | 本次运行开始 |
| `run.progress` | 更新运行进度 |
| `message.delta` | 新增文本或结构化内容 |
| `message.completed` | 单条消息生成完成 |
| `retrieval.completed` | 知识检索完成 |
| `citation.added` | 新增引用来源 |
| `tool.started` | 工具开始执行 |
| `tool.progress` | 工具执行进度 |
| `tool.completed` | 工具执行成功 |
| `tool.failed` | 工具执行失败 |
| `approval.required` | 等待人工审批 |
| `run.completed` | 整次运行成功结束 |
| `run.failed` | 整次运行失败结束 |
| `run.cancelled` | 整次运行取消结束 |

上述名称属于应用层设计，而不是 SSE 或 WebSocket 的协议规定。

例如，某个工具执行失败后，Agent 仍然可以尝试其他工具。因此，`tool.failed` 并不一定意味着 `run.failed`。

本篇沿用现有 BE-11 和 FE-08 的 `run.*` 事件命名。BE-05 中的 `task.*` 则是任务接口设计示例。实际系统应统一命名，并明确业务任务 `task_id` 与运行标识 `run_id` 的对应关系。

### 4.4 增量、快照与最终结果

AI 业务事件可以采用三种主要的数据表达方式。

| 表达方式 | 含义 | 适用场景 |
|---|---|---|
| Delta | 只传输新增或变化的内容 | 文本生成、增量更新 |
| Snapshot | 传输某一时刻的完整状态 | 任务进度、断线恢复 |
| Final Result | 传输或引用最终业务结果 | 完成确认、历史记录 |

**增量事件模拟**

| 事件序号 | 本次 Delta | 当前 Snapshot | 业务运行状态（示意） |
|---|---|---|---|
| 1 / 4 | 设备 | 设备 | running |
| 2 / 4（默认） | 当前 | 设备当前 | running |
| 3 / 4 | 运行 | 设备当前运行 | running |
| 4 / 4 | 正常。 | 设备当前运行正常。 | succeeded |

![增量事件模拟：默认第 2 个事件](assets/11-streaming-apis/08-delta-snapshot.svg)

观察增量事件如何构成完整消息。这里假设最后一个文本片段之后还会发送完成事件。

Delta 可以减少传输数据量，但要求消费者按照正确顺序处理事件。Snapshot 可以直接恢复某一时刻的状态，但频繁发送完整状态会增加传输开销。

实际 AI 应用通常采用增量事件进行实时展示，同时在服务端保存必要的状态快照和最终结果。

## 5. 连接生命周期、错误与取消

### 5.1 流式响应的错误边界

普通 HTTP API 可以通过 HTTP 状态码及 JSON 响应体表示错误，而流式响应存在一个特殊问题：响应首部可能已经发送，但业务操作尚未完成。

例如，服务器先返回 HTTP 200，并开始向客户端发送文本。随后，大模型服务可能因为超时而停止生成。

此时已经不能将原来的 HTTP 200 修改为 HTTP 500。

![图 5　流式响应开始前与开始后的错误处理边界](assets/11-streaming-apis/03-error-boundary.svg)

*图 5　流式响应开始前与开始后的错误处理边界*

| 错误发生阶段 | 处理方式 |
|---|---|
| 请求参数验证失败 | HTTP 422 等普通错误响应 |
| 用户认证失败 | HTTP 401 |
| 用户缺少访问权限 | HTTP 403 |
| 响应开始前，上游服务不可用 | HTTP 502、503 等适当状态码 |
| 响应开始后，模型生成失败 | 在连接仍可用时发送业务错误事件 |
| 网络连接已经断开 | 清理资源，按需要保存业务状态 |

因此，应尽可能在开始流式响应前完成必要的参数验证、权限检查和资源检查。尤其需要注意，写在生成器函数体中的检查可能要等到生成器实际开始迭代时才执行。

响应开始后，可以使用统一业务错误事件：

```json
{
  "v": 1,
  "run_id": "run-001",
  "seq": 18,
  "type": "run.failed",
  "payload": {
    "code": "UPSTREAM_TIMEOUT",
    "retryable": true
  }
}
```

`retryable` 表示按照业务策略可能允许重试，而不是允许客户端无条件重新执行整个任务。

**HTTP 请求成功、流式连接正常结束和 AI 业务运行成功是三个不同的概念。**

如果客户端在未收到业务终态事件的情况下遇到 EOF（End of File，数据流结束），不能仅凭 HTTP 200 判断任务成功。

### 5.2 请求绑定与独立运行

这是 AI 流式服务设计中最重要的生命周期问题之一。

在请求绑定模式（Request-bound）中，AI 生成过程与当前 HTTP 请求绑定。当客户端关闭页面或取消请求时，服务器可以按照设计停止上游生成并释放资源。

在独立运行模式（Detached Run）中，AI 任务具有独立的业务生命周期。客户端建立的 SSE 连接只是观察任务运行状态的一种方式。

![图 6　两种 AI 流式执行生命周期](assets/11-streaming-apis/09-run-lifecycle.svg)

*图 6　两种 AI 流式执行生命周期*

| 对比维度 | 请求绑定 | 独立运行 |
|---|---|---|
| 运行入口 | HTTP 请求 | 任务服务或 Worker |
| 连接断开 | 可以触发取消 | 通常仅结束订阅 |
| 页面刷新 | 可能丢失当前生成 | 可以重新订阅 |
| 状态持久化 | 根据需要 | 通常需要 |
| 实现复杂度 | 较低 | 较高 |
| 典型应用 | 简单对话、文本生成 | 长时间 Agent、文档处理 |

独立运行模式的任务调度、状态管理和故障恢复由 [BE-10《后台任务与消息队列》](10-background-jobs.md) 负责。

### 5.3 连接断开与业务取消

客户端关闭网络连接可能来自多种原因：

- 用户主动停止生成。
- 用户关闭页面或刷新浏览器。
- 网络切换或通信异常。
- 反向代理关闭空闲连接。
- 服务重启。

这些原因具有不同的业务含义。因此，不能简单地将连接断开视为用户明确要求取消任务。

在 ASGI 中，HTTP 和 WebSocket 连接可以分别通过 `http.disconnect` 和 `websocket.disconnect` 感知断连。关闭连接上的发送操作也可能抛出异常。参见 [ASGI HTTP & WebSocket Specification](https://asgi.readthedocs.io/en/stable/specs/www.html)。

对于独立运行的 Agent 任务，应通过专门的业务接口请求取消：

```http
POST /tasks/task-001/cancel
```

取消请求被接受后，任务服务记录取消意图，Worker 在适当的执行检查点停止后续操作，最终将任务转换为取消状态。

还需要区分以下几个动作。

| 动作 | 实际影响 |
|---|---|
| AbortController.abort() | 中止浏览器 Fetch 请求 |
| EventSource.close() | 关闭当前 SSE 订阅 |
| Task.cancel() | 请求取消 Python 异步任务 |
| 关闭模型响应流 | 释放本地上游流资源，并尝试中止相关传输 |
| 业务取消接口 | 请求停止整个业务任务 |

本地协程取消并不保证远程模型已经停止推理，也不能撤销已经发生的工具调用、业务操作或模型费用。

### 5.4 上游流与资源释放

AI 后端通常同时维护两个方向的连接：一条连接面向大模型服务，另一条连接面向用户客户端。

![上游流与下游 SSE 的断连和清理](assets/11-streaming-apis/10-upstream-cleanup.svg)

客户端断连后，请求绑定的流式服务不仅要停止向客户端发送数据，还需要处理上游模型连接、生产协程、临时缓存和其他相关资源。

例如，使用 HTTPX 时，可以通过异步上下文管理器管理上游 HTTP 流：

```python
import httpx
from collections.abc import AsyncIterator


async def upstream_stream(
    client: httpx.AsyncClient,
    url: str,
) -> AsyncIterator[bytes]:

    async with client.stream(
        "GET",
        url,
    ) as response:

        response.raise_for_status()

        async for chunk in response.aiter_bytes():
            yield chunk
```

这里的 `url` 应来自可信配置，而不是未经验证的用户输入。

当异步生成器正常退出或被正确关闭时，上下文管理器会释放相关 HTTP 资源。但是，如果下游发送失败时生成器正暂停在 `yield`，仍需要由响应生命周期或所属任务作用域保证其关闭，不能依赖垃圾回收及时释放资源。

对于长期运行的流式接口，还应避免持续持有数据库事务和不必要的数据库连接。例如，可以在建立流之前完成用户认证、资源查询及权限检查，再将所需标识传递给流式生成逻辑。需要持久化事件时，采用独立的短事务。

## 6. 断线重连与事件恢复

### 6.1 自动重连不等于业务恢复

SSE 支持事件 ID 和自动重连机制。

假设客户端已经接收到以下事件：

```text
id: 7
event: message.delta
data: {"text":"设备运行"}

```

当连接断开后，原生 EventSource 在允许重连的情况下，可以向服务端携带：

```http
Last-Event-ID: 7
```

服务端据此确定客户端最后记录的事件 ID。

但 SSE 协议本身并不负责保存历史事件。如果服务器仅使用临时生成器发送数据，而没有保存历史内容，那么即使客户端携带 `Last-Event-ID`，服务器也可能无法恢复之前的运行。

因此，**SSE 提供重连机制，应用系统负责恢复机制。**

### 6.2 运行创建与事件订阅分离

对于需要支持断线恢复的 AI 应用，推荐将运行创建、事件订阅、状态查询及业务取消分离。

| 接口 | 功能 |
|---|---|
| `POST /tasks` | 创建独立运行任务 |
| `GET /tasks/{id}` | 查询任务的权威状态 |
| `GET /tasks/{id}/events` | 订阅任务执行事件 |
| `GET /tasks/{id}/result` | 获取最终结果 |
| `POST /tasks/{id}/cancel` | 请求取消任务 |

![图 7　独立任务的事件订阅与断线续传](assets/11-streaming-apis/04-resumable-run.svg)

*图 7　独立任务的事件订阅与断线续传*

后台 Worker 持续执行任务并保存事件，SSE 接口仅负责读取和传输事件，不负责重新启动模型或 Agent。

这样可以避免用户刷新页面时重复启动同一个任务。

### 6.3 持久化事件日志

一种简单的事件持久化方案是在 PostgreSQL 中建立事件表。

```sql
CREATE TABLE run_events (
    run_id UUID NOT NULL,
    seq BIGINT NOT NULL,
    event_type TEXT NOT NULL,
    payload JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    PRIMARY KEY (run_id, seq)
);
```

当客户端重新订阅时，可以根据运行标识及上一次接收到的顺序号查询后续事件：

```sql
SELECT seq, event_type, payload
FROM run_events
WHERE run_id = :run_id
  AND seq > :last_seq
ORDER BY seq
LIMIT :batch_size;
```

其中，`(run_id, seq)` 共同确定事件的身份和顺序。

如果同一次运行具有多个事件生产者，必须保证序号分配与可见顺序的一致性。例如，通过单一写入者或受事务保护的运行序号分配机制，避免较大的序号先提交、较小的序号后提交，导致消费者遗漏事件。

可采用的事件存储技术包括：

| 技术 | 特点 |
|---|---|
| PostgreSQL | 事务一致性较强，便于结合业务状态查询 |
| Redis Streams | 支持日志式存储、事件 ID 和阻塞读取 |
| Redis Pub/Sub | 适合实时通知，不提供历史事件回放 |
| Kafka | 支持大规模持久事件流，系统复杂度较高 |

对于中小规模 AI 应用，可以优先使用 PostgreSQL 保存必要的运行事件，通过 Redis Pub/Sub 等机制发送实时通知；当通知到达时，订阅者仍然以持久记录为准读取后续事件。

### 6.4 历史回放与实时订阅的衔接

一种常见的错误实现是：

1. 查询并发送所有历史事件。
2. 注册实时事件订阅。
3. 等待后续事件。

如果某个新事件恰好在第一步与第二步之间产生，客户端就可能永远无法收到该事件。

可靠的实现方式是使用统一的持久事件日志和消费游标。

![基于持久日志和游标的事件回放与订阅流程](assets/11-streaming-apis/11-replay-loop.svg)

一种简化的订阅逻辑如下：

```python
# 伪代码：repository 和 notifier 为业务组件。

async def subscribe_events(
    run_id: str,
    cursor: int,
):
    while True:

        events = await repository.read_after(
            run_id=run_id,
            seq=cursor,
            limit=100,
        )

        for event in events:
            yield event

            cursor = event.seq

            if event.type in {
                "run.completed",
                "run.failed",
                "run.cancelled",
            }:
                return

        if not events:
            await notifier.wait(
                run_id,
                timeout=1.0,
            )
```

通知机制主要用于减少空轮询和等待时间。即使某一次通知丢失，订阅程序也可以通过定时唤醒继续从持久日志中读取事件。

实际实现还需要处理任务不存在、权限验证、运行已经结束、客户端断连以及历史事件过期等情况。

### 6.5 快照与事件保留

持续保存所有文本增量事件可能产生较大的存储开销。实际系统通常需要根据业务要求设置事件保留期限，或定期生成运行状态快照。

例如：

- 当前运行已经产生 1000 个事件。
- 服务端保存了覆盖前 800 个事件的完整快照。
- 事件日志只保留第 801 至 1000 个事件。

当客户端的恢复游标早于快照边界时，可以先获取快照，再订阅后续事件。

**事件恢复模拟**

![事件恢复模拟：默认游标 650，快照覆盖 1～800，日志保留 801～1000](assets/11-streaming-apis/12-snapshot-recovery.svg)

| 客户端已接收事件序号（游标） | 恢复方式 | 处理步骤 |
|---|---|---|
| 0～799（默认示例 650） | 获取快照，再回放日志 | 先加载覆盖前 800 个事件的完整快照，再读取第 801～1000 个事件，共 200 个增量事件。 |
| 800～999 | 直接回放日志 | 从游标 + 1 对应的事件开始恢复，共需要读取 1000 - 游标个增量事件。 |
| 1000 | 无需回放 | 当前已接收全部示例事件，应根据业务状态决定结束订阅或等待新事件。 |

原交互示例的游标范围为 0～1000，步长为 50，默认值为 650。

快照必须明确记录其已覆盖的最大事件序号，即 Watermark。快照内容与 Watermark 之间需要保持一致，否则仍然可能出现重复应用或遗漏事件。

## 7. WebSocket 服务开发

### 7.1 WebSocket 的应用模型

与 SSE 主要用于服务器向客户端发送数据不同，WebSocket 提供持续的双向消息通信能力。

WebSocket 更适合以下 AI 应用场景：

| 场景 | 双向通信需求 |
|---|---|
| 实时语音助手 | 持续上传音频并接收模型音频 |
| 多人协同编辑 | 实时同步多个用户的操作 |
| 数字孪生交互 | 持续提交交互指令并获取仿真状态 |
| Agent 交互式终端 | 输入命令、返回日志及运行结果 |
| 实时遥测监控 | 高频推送数据并接收控制指令 |

对于文本型 AI 对话，用户提交问题与模型生成通常可以分别通过 HTTP 请求和 SSE 完成，不必为了实现打字机效果而使用 WebSocket。

### 7.2 FastAPI WebSocket 接口

FastAPI 支持通过 `@app.websocket()` 声明 WebSocket 路由。

```python
from fastapi import (
    FastAPI,
    WebSocket,
    WebSocketDisconnect,
)

app = FastAPI()


@app.websocket("/ws")
async def websocket_endpoint(
    websocket: WebSocket,
):
    await websocket.accept()

    try:
        while True:

            message = await websocket.receive_json()

            await websocket.send_json({
                "type": "message.received",
                "payload": message,
            })

    except WebSocketDisconnect:
        pass
```

其中，主要接口包括：

| 方法 | 功能 |
|---|---|
| `accept()` | 接受 WebSocket 连接 |
| `receive_text()` | 接收文本消息 |
| `receive_bytes()` | 接收二进制消息 |
| `receive_json()` | 接收 JSON 消息 |
| `send_text()` | 发送文本消息 |
| `send_bytes()` | 发送二进制消息 |
| `send_json()` | 发送 JSON 消息 |
| `close()` | 主动关闭连接 |

生产系统应在接受连接前完成必要的认证及 Origin 检查，并对每条具有业务意义的消息进行参数验证与权限判断。上述代码只是通信机制的最小示例。参见 [FastAPI：WebSockets](https://fastapi.tiangolo.com/advanced/websockets/)。

### 7.3 连接管理

当服务器需要同时管理多个 WebSocket 客户端时，通常需要维护连接注册表（Connection Registry）。

```python
from fastapi import WebSocket


class ConnectionManager:

    def __init__(self):
        self.connections: set[WebSocket] = set()

    async def connect(
        self,
        websocket: WebSocket,
    ):
        await websocket.accept()
        self.connections.add(websocket)

    def disconnect(
        self,
        websocket: WebSocket,
    ):
        self.connections.discard(websocket)
```

连接注册表可以进一步记录用户 ID、会话 ID、租户 ID 和订阅主题等信息。

需要注意，注册表中保存的是当前进程实际拥有的 WebSocket 连接，不能直接通过 Redis 将 WebSocket 对象共享给其他进程。

在多 Worker 或多实例部署环境中，需要引入跨实例消息分发机制。

![图 8　多实例 WebSocket 连接与事件分发](assets/11-streaming-apis/13-multi-instance.svg)

*图 8　多实例 WebSocket 连接与事件分发*

这一模式也适用于多实例 SSE 服务。跨实例分发用于通知各服务器，而真正的网络发送操作始终由拥有对应客户端连接的服务器完成。

### 7.4 并发读写与消息契约

在复杂的 WebSocket 服务中，接收消息和发送消息通常需要独立执行。例如，服务器正在持续生成模型响应时，还需要能够接收用户的停止指令。

此时可以在每条连接内部建立接收协程和发送协程，并通过有界队列协调发送操作。

![WebSocket 连接的接收协程、业务处理与发送协程](assets/11-streaming-apis/14-websocket-concurrency.svg)

通常建议对每条连接使用单一受控接收循环和发送路径，避免多个协程无序读取或写入同一连接。连接断开时，应协调终止相关协程并清理注册表。

WebSocket 也需要明确的消息契约。例如，客户端发送：

```json
{
  "type": "run.cancel",
  "request_id": "req-001",
  "payload": {
    "run_id": "run-001"
  }
}
```

服务器返回：

```json
{
  "type": "run.cancel.accepted",
  "request_id": "req-001",
  "payload": {
    "run_id": "run-001"
  }
}
```

这里的 `run.cancel.accepted` 表示取消请求被受理，并不表示任务已经完成取消。任务真正停止后，仍需发送相应的业务终态事件。

## 8. 流式通信的工程可靠性

### 8.1 背压与慢客户端

背压（Backpressure）是指消费者的处理速度低于生产者时，将压力反馈至生产端或采取相应的资源控制措施。

在流式 AI 应用中，上游模型可能持续生成内容，但客户端由于网络延迟、浏览器处理缓慢或代理阻塞，无法及时接收数据。

![图 9　流式服务的生产、缓冲与消费](assets/11-streaming-apis/05-backpressure.svg)

*图 9　流式服务的生产、缓冲与消费*

如果系统不断将事件加入无界队列，待发送的数据就会持续积压。

假设生产速度为 $\lambda_p$，消费速度为 $\lambda_c$，在两者保持稳定的简化条件下，经过时间 $t$ 后新增积压的事件数量约为：

$$
N(t)=\max(0,\lambda_p-\lambda_c)t
$$

**流式缓冲积压估算**

| 输入参数 | 默认示例值 | 原交互范围 |
|---|---:|---:|
| 事件生产速度 | 120 个/秒 | 10～200 个/秒，步长 10 |
| 事件消费速度 | 40 个/秒 | 10～200 个/秒，步长 10 |
| 持续时间 | 10 秒 | 1～60 秒 |
| 平均每事件占用 | 2 KiB | 固定 |

待发送事件数量为 $N(t)$，估计数据占用为 $N(t)\times 2/1024$ MiB。

![流式缓冲积压估算：默认参数下积压 800 个事件，约 1.56 MiB](assets/11-streaming-apis/15-backlog-estimate.svg)

假设平均每个事件占用 2 KiB，且初始积压为零，不计 Python 对象、代理缓冲及其他开销。

实际系统可以通过有界队列限制等待发送的事件数量：

```python
import asyncio

queue = asyncio.Queue(maxsize=64)


async def producer(upstream):
    async for event in upstream:
        await queue.put(event)
```

当队列已满时，`await queue.put()` 会等待消费者释放空间，从而形成进程内背压。

但仅有这段代码还不够，实际服务必须同时管理生产者与消费者的正常结束、异常、取消和资源释放，避免消费者断连后生产者永久阻塞。

对于不同类型的事件，应采用不同的积压处理策略。

| 事件类型 | 处理策略 |
|---|---|
| 文本增量 | 按顺序合并、限制生产速度或断连后恢复 |
| 进度更新 | 可以合并为最新进度 |
| 高频遥测数据 | 根据业务要求降采样或聚合 |
| 工具执行结果 | 根据恢复要求进行持久化 |
| 业务终态、审批及关键事件 | 保存权威记录，不可随意丢弃 |

需要注意，ASGI 的 `await send()` 返回，并不意味着浏览器已经接收或处理了对应事件。代理和网络缓冲仍然可能暂存数据。因此，进程内有界队列不能单独保证端到端背压。

### 8.2 心跳与超时

流式连接可能长时间没有产生业务数据。例如，Agent 正在调用一个耗时的工业算法工具。

为了降低连接因长时间空闲而被关闭的概率，可以采用心跳（Heartbeat）机制。

SSE 通常通过注释发送心跳：

```text
: heartbeat

```

WebSocket 则可以使用协议层 Ping/Pong，或者根据需要增加应用层心跳消息。

心跳仅用于维持连接或辅助判断连接活跃性，不代表模型正在生成，也不代表业务任务正在正常执行。

长连接通常涉及多种超时控制。

| 超时类型 | 管理对象 |
|---|---|
| 连接建立超时 | 建立上游或下游连接的时间 |
| 上游读取超时 | 等待模型或外部服务返回数据的时间 |
| 下游发送超时 | 向客户端发送数据的等待时间 |
| 代理空闲超时 | 两次网络读写之间允许的空闲时间 |
| 业务运行超时 | 整个 AI 任务允许的执行时间 |

心跳间隔应小于需要防范的代理空闲超时，并预留调度及网络延迟余量。

FastAPI 原生 SSE 已经提供空闲心跳支持。对于手动实现的 SSE，如果上游可能长时间不产生事件，心跳应通过独立的定时机制或受控并发任务实现，而不能依赖模型下一次返回数据。

### 8.3 反向代理与缓冲

流式接口在本地正常运行，但部署之后一次性返回全部内容，是 AI 全栈开发中的常见问题。

原因可能是反向代理、压缩中间件、CDN 或客户端读取方式产生了额外缓冲。

![模型服务到浏览器的流式代理链路](assets/11-streaming-apis/16-proxy-path.svg)

每一层都可能影响最终的数据到达时间。

对于 Nginx，可以针对流式路由关闭响应缓冲：

```nginx
location /api/chat/stream {
    proxy_pass http://backend;

    proxy_http_version 1.1;

    proxy_buffering off;
    proxy_cache off;

    proxy_read_timeout 90s;
}
```

其中，`proxy_buffering off` 用于关闭相应位置的代理响应缓冲，`proxy_read_timeout` 控制从上游连续两次读取之间的允许等待时间，而不是整次请求的总执行时长。90 秒仅为示例，应根据实际服务设计进行调整。参见 [Nginx HTTP Proxy Module](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)。

应用还可以通过响应首部：

```http
X-Accel-Buffering: no
```

请求支持该机制的 Nginx 代理关闭相应响应的缓冲。

WebSocket 在使用 HTTP/1.1 代理升级连接时，还需要配置相关的 Upgrade 首部转发，其部署配置与 SSE 不完全相同。

完整的反向代理及部署知识归 [EN-06《云服务与反向代理》](../08-engineering/06-cloud-and-reverse-proxy.md) 负责。

### 8.4 长连接的容量控制

异步服务器能够高效管理大量等待 I/O 的连接，但每条连接仍然需要消耗资源。

这些资源主要包括套接字、文件描述符、协程、应用缓冲、网络缓冲，以及可能存在的上游模型连接。

因此，需要分别限制：

| 资源 | 控制目标 |
|---|---|
| 每用户并发流数量 | 防止单个用户占用过多连接 |
| 每租户并发流数量 | 保证不同租户的资源公平性 |
| 全局连接数量 | 控制服务器资源消耗 |
| 每连接缓冲大小 | 防止慢客户端耗尽内存 |
| 上游模型并发数量 | 控制模型配额及调用成本 |
| 业务运行时间 | 防止任务无限期执行 |

其中，SSE 连接数量与正在执行的大模型请求数量并不一定相等。例如，一个独立运行的 Agent 可以同时被多个客户端订阅，而一个客户端也可能通过 WebSocket 订阅多个业务运行。

因此，应分别对通信资源和业务执行资源进行容量管理。

### 8.5 认证与安全边界

流式通信不会改变后端的认证与授权要求，但长期连接会带来额外的权限管理问题。

| 场景 | 注意事项 |
|---|---|
| SSE 接口 | 建立连接时验证身份及任务访问权限 |
| SSE 重连 | 重新检查身份、权限及恢复游标 |
| WebSocket 握手 | 检查认证信息及 Origin |
| WebSocket 消息 | 根据具体业务操作执行权限检查 |
| 长连接中的权限变化 | 根据策略重新验证、撤销订阅或关闭连接 |
| 多租户事件分发 | 确保事件只发送给有权限的订阅者 |

尤其对于 Agent 工具调用事件，不能直接将内部系统日志、完整工具参数、敏感数据、API Key 或模型内部推理信息发送到客户端。对外事件应经过明确的业务映射和数据过滤。

认证、授权及租户隔离机制由 [BE-09《认证、授权与会话管理》](09-authentication-and-authorization.md) 负责。

## 9. AI 全栈应用中的流式架构

### 9.1 普通 AI 对话

普通 AI 对话可以采用 POST + SSE 的请求绑定模式。

![图 10　请求绑定的 AI 对话架构](assets/11-streaming-apis/17-chat-architecture.svg)

*图 10　请求绑定的 AI 对话架构*

这种架构相对简单，适用于普通文本问答、文本摘要、内容生成等业务。

当用户主动停止生成时，后端可以按照请求生命周期取消上游读取并释放资源。如果业务需要保存部分生成结果，可以在取消处理过程中按照约定进行持久化。

### 9.2 长时间 Agent 执行

对于需要多轮模型调用、工具执行、人工审批及故障恢复的 Agent，通常更适合将运行生命周期与 SSE 连接分离。

![图 11　支持持久运行与断线恢复的 Agent 架构](assets/11-streaming-apis/18-agent-architecture.svg)

*图 11　支持持久运行与断线恢复的 Agent 架构*

在这一架构中，Agent Runtime 负责业务执行，事件日志负责保存可公开的运行事件，SSE 服务负责将事件传递给用户。

即使某个用户关闭页面，Agent 仍然可以按照业务要求继续运行。用户重新进入页面时，可以查询当前任务状态并恢复事件订阅。

人工审批也不要求必须使用 WebSocket。完全可以通过 SSE 通知前端需要审批，再通过普通 POST 接口提交审批决定。

### 9.3 通信技术选型

| AI 应用场景 | 推荐方案 |
|---|---|
| 简单文本问答 | POST + SSE |
| RAG 知识库问答 | POST + SSE |
| 文件解析与入库进度 | 后台任务 + 轮询或 SSE |
| 长时间 Agent | 独立运行 + 持久事件 + SSE |
| Agent 人工审批 | SSE + 普通审批 API |
| 实时语音交互 | WebSocket 或 WebRTC |
| 多用户协同编辑 | WebSocket |
| 工业设备状态监控 | SSE 或 WebSocket |
| 数字孪生双向交互 | WebSocket |
| 大文件及二进制数据下载 | HTTP Streaming |

对于以文本交互为主的 AI 全栈应用，建议优先掌握 **RESTful API + SSE + 独立后台任务**。WebSocket 作为持续双向交互场景下的补充能力。

### 9.4 流式接口的性能指标

流式服务不能只使用普通 API 的响应时间评价性能，还需要关注数据是否及时、连续、可靠地到达用户。

| 指标 | 含义 |
|---|---|
| TTFB | 从请求开始到收到首个响应字节的时间 |
| TTFT | 从指定测量起点到模型首个有效生成单元到达的时间 |
| 首个业务事件延迟 | 用户收到第一个有效业务事件的等待时间 |
| 事件间隔 | 相邻事件到达之间的时间 |
| Token 吞吐量 | 单位时间内生成的 Token 数量 |
| 活跃连接数 | 当前正在维持的流式连接数量 |
| 异常断连率 | 未按预期结束的流式连接比例 |
| 恢复成功率 | 需要恢复的连接成功重建业务展示状态的比例 |
| 缓冲积压 | 尚未发送或消费的事件及字节数量 |

![图 12　流式 AI 应用的主要延迟指标](assets/11-streaming-apis/19-latency-metrics.svg)

*图 12　流式 AI 应用的主要延迟指标*

流式响应主要改善首个有效内容的到达时间及用户感知延迟，不一定能够缩短任务总执行时间。

此外，TTFT 的测量边界需要明确。模型服务器记录的首 Token 延迟，与用户界面显示第一个字符的时间并不相同。

### 9.5 常见问题与故障定位

| 故障现象 | 优先检查内容 |
|---|---|
| 流式内容一次性返回 | 代理缓冲、压缩、客户端读取方式 |
| HTTP 200 后长期没有文本 | 模型首 Token 延迟、应用缓冲 |
| 输出中文乱码 | UTF-8 增量解码 |
| JSON 解析失败 | SSE 事件边界、网络数据块边界 |
| 关闭页面后模型仍在运行 | 请求生命周期、上游取消与清理 |
| 用户停止后 Agent 仍执行 | 业务取消机制、执行检查点 |
| 页面刷新后内容丢失 | 事件持久化、运行与连接是否分离 |
| 重连后内容重复 | 事件 ID、游标和去重机制 |
| 重连后部分事件缺失 | 历史回放与实时订阅的衔接 |
| 长连接占用大量内存 | 无界缓冲、慢客户端、资源泄漏 |
| 多实例下部分用户收不到事件 | 跨实例事件分发及连接注册表 |
| SSE 频繁断连 | 心跳、代理空闲超时、网络异常 |
| WebSocket 握手失败 | 认证、Origin、代理升级配置 |

流式接口的验证应覆盖正常结束、上游异常、客户端断连、业务取消、重复事件、慢客户端、历史事件过期及多实例恢复等情况，而不仅仅验证服务器是否能够逐字输出文本。

## 10. 知识自检

**BE-11 知识掌握进度（0 / 18）**

### 流式响应基础

- [ ] 理解普通响应、HTTP Streaming、SSE 和 WebSocket 的区别
- [ ] 理解异步生成器与 ASGI 流式响应的关系
- [ ] 理解 Token、Delta、Event 和 Chunk 的区别
- [ ] 能够使用 StreamingResponse 和 FastAPI 原生 SSE

### 事件契约与生命周期

- [ ] 能够设计统一的 AI 业务事件模型
- [ ] 理解增量事件、状态快照与最终结果
- [ ] 理解响应开始前后的错误处理边界
- [ ] 理解请求绑定与独立运行的区别
- [ ] 理解连接断开、协程取消与业务取消的区别

### 连接恢复与实时通信

- [ ] 理解 Last-Event-ID 的作用及限制
- [ ] 能够设计持久化事件日志与恢复游标
- [ ] 理解历史回放与实时订阅之间的竞态问题
- [ ] 能够实现基本的 FastAPI WebSocket 接口
- [ ] 理解多实例连接管理与事件分发

### AI 应用工程

- [ ] 理解慢客户端、缓冲与背压机制
- [ ] 理解心跳、超时及反向代理缓冲
- [ ] 能够为普通对话及长时间 Agent 选择合适的流式架构
- [ ] 能够分析流式响应的延迟指标及常见故障

## 参考资料

| 官方资料 | 主要内容 |
|---|---|
| [FastAPI：Custom Response](https://fastapi.tiangolo.com/advanced/custom-response/) | StreamingResponse |
| [FastAPI：Server-Sent Events](https://fastapi.tiangolo.com/tutorial/server-sent-events/) | 原生 SSE 实现 |
| [FastAPI：SSE Reference](https://fastapi.tiangolo.com/reference/sse/) | EventSourceResponse、ServerSentEvent |
| [FastAPI：WebSockets](https://fastapi.tiangolo.com/advanced/websockets/) | WebSocket 接口 |
| [FastAPI：Advanced Dependencies](https://fastapi.tiangolo.com/advanced/advanced-dependencies/) | 依赖作用域与资源释放 |
| [ASGI HTTP & WebSocket Specification](https://asgi.readthedocs.io/en/stable/specs/www.html) | ASGI 消息与断连机制 |
| [WHATWG：Server-Sent Events](https://html.spec.whatwg.org/multipage/server-sent-events.html) | SSE 标准 |
| [RFC 6455：The WebSocket Protocol](https://www.rfc-editor.org/rfc/rfc6455) | WebSocket 协议规范 |
| [HTTPX：Async Support](https://www.python-httpx.org/async/) | 异步 HTTP 与流式资源管理 |
| [Redis Streams](https://redis.io/docs/latest/develop/data-types/streams/) | 持久事件流 |
| [Nginx HTTP Proxy Module](https://nginx.org/en/docs/http/ngx_http_proxy_module.html) | 代理缓冲与超时 |
