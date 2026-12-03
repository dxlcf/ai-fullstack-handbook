---
read_date: null
is_read: false
mastery: null
---

# 流式响应与实时通信

- **教程 ID：** BE-07
- **所属模块：** 04-backend（后端开发）
- **学习优先级：** P0（核心）
- **前置知识：** [BE-03《FastAPI 与 Web 服务》](03-fastapi.md)
- **适用版本与规范：** 通用 StreamingResponse 与 WebSocket 示例基于现代 FastAPI/Starlette；原生 SSE 示例以 FastAPI 0.140.13 及以上支持该 API 的版本为参考基线（SSE 支持始于 0.135.0）。协议依据为 WHATWG HTML Living Standard、RFC 6455 和 ASGI HTTP/WebSocket 子规范。官方资料查阅日期：2026-11-30。

## 1. 学习目标与适用范围

普通 Web API 往往在业务操作全部完成后返回一个完整 JSON 对象。对于大模型生成、Agent 多步骤执行、日志订阅或工业数据监控，这种方式可能让用户在较长时间内看不到任何反馈。流式响应和实时通信的意义在于：数据尚未全部产生时，系统就能够传输已经可用的部分，并让接收方及时处理。

但“实时”并不意味着每个事件都零延迟到达，也不意味着网络断开后任务可以自动恢复。实际的流式服务同时涉及增量生产、应用层事件格式、传输、资源生命周期、错误与取消，以及慢客户端带来的背压。

本篇重点掌握：

- 普通响应、HTTP 流式响应与 WebSocket 会话的服务端执行模型。
- ASGI 如何承载增量响应，以及 FastAPI StreamingResponse 和原生 SSE 的实现方式。
- 面向 AI 产品的事件契约、错误传播、终止与断线恢复。
- WebSocket 连接的建立、消息处理、连接管理和并发边界。
- 客户端断连、业务取消、上游模型流的关闭与资源释放。
- 背压、缓冲、心跳、反向代理与长连接的运行约束。

HTTP、SSE 和 WebSocket 的协议定义及格式基础已经由 [CS-04《Web 通信协议》](../01-foundations/04-web-protocols.md) 系统介绍；Python 异步迭代与取消机制见 [PY-04《Python 并发与异步编程》](../02-python/04-concurrency.md)。本篇聚焦服务端应用机制，不重复协议握手的字节细节、不讲浏览器增量解析与 React 页面渲染（[FE-08《AI 产品交互与流式界面》](../05-frontend/08-ai-product-ui.md)），也不绑定任何一家模型供应商的 SDK（[LM-04《模型 API 与 SDK》](../06-llm/04-model-apis-and-sdks.md)）。

## 2. 流式响应的执行模型与技术选择

### 2.1 一次性返回与增量返回

假设一个模型需要不断生成文本。普通 JSON API 可以先在服务端收集所有文本，再将完整答案一次性返回。流式 API 则在文本产生过程中逐步发送已生成的内容，客户端无需等待最后一个片段。

![图 1　普通响应、HTTP 流式响应与 WebSocket 会话的服务端执行模型](assets/07-streaming-apis/01-communication-models.svg)

流式响应主要改善首次可用内容到达的时间和用户感知延迟，不保证缩短总生成耗时。它还可能减少服务端为完整响应所需的内存，但前提是应用及中间组件确实增量处理，而不是在其他层重新缓冲整个响应。

需要区分以下几个时间指标：

| 指标 | 含义 |
| --- | --- |
| TTFB（Time to First Byte） | 从请求起点到首次收到响应字节的时间；具体测量点可能是响应首部 |
| TTFT（Time to First Token） | 从模型请求或应用请求起点到首个有效模型生成单元到达的时间，应明确测量边界 |
| 首个业务事件延迟 | 从应用请求开始到首个可处理业务事件的时间 |
| 事件间隔 | 相邻业务事件到达的时间差，反映输出连续程度 |
| 端到端完成耗时 | 从提交业务请求到客户端确认任务终止或取得最终结果的时间 |

HTTP 首部、SSE 心跳和模型文本是不同类型的数据。收到 HTTP 200 或心跳不代表首个模型 Token 已生成。前端看到首个字符的时间也可能受到代理、网络、解析与渲染影响，不能直接等同于模型服务记录的 TTFT。

### 2.2 服务端通信方案的比较

| 方案 | 服务端执行特点 | 常见用途 |
| --- | --- | --- |
| 短轮询 | 多次独立请求读取当前状态 | 低频任务状态、简单通知 |
| 长轮询 | 暂时挂起请求，出现数据或超时后返回 | 受持续连接能力限制的环境 |
| HTTP Streaming | 一次响应逐步产生响应体，格式由应用约定 | 文件、日志、二进制流、增量 JSON |
| SSE（Server-Sent Events） | HTTP 响应中持续发送结构化文本事件 | AI 对话、任务进度、通知 |
| WebSocket | 建立持续的双向消息会话，双方均可主动发送 | 协作编辑、双向语音、交互式控制台 |

HTTP Streaming 是一种传输响应体的方式，不是统一业务消息格式。SSE 则为 HTTP 文本流提供标准事件边界及可选事件标识。也可以采用 NDJSON（Newline Delimited JSON，每行一个 JSON 值）等格式，或直接流式传输二进制内容。

对于典型的 AI 对话，客户端提交一次问题，服务器持续返回生成事件，SSE 通常足够；如果需要在生成期间持续发送音频、交互命令等双向数据，则更适合评估 WebSocket。仅因为系统需要“实时显示”并不足以说明必须采用 WebSocket。

### 2.3 流式响应与后台任务的区别

[BE-06《异步任务与消息队列》](06-background-jobs.md) 解决的是业务任务如何被独立受理、调度和恢复。本篇解决的是结果或事件如何传给客户端。

一次请求内的流式模型调用仍然可能依赖当前 Web 请求；独立 Worker 执行的 Agent 任务也可以通过 SSE 或 WebSocket 报告进度。两者不是替代关系。关键问题是：**关闭传输连接后，业务任务应当停止，还是继续独立运行？** 这必须由产品与服务端契约决定。

## 3. ASGI 与流式响应的运行机制

### 3.1 从异步生成器到网络传输

ASGI（Asynchronous Server Gateway Interface）定义了 Python 应用与异步协议服务器之间的接口。对于一次 HTTP 请求，应用可以依次发送响应开始消息和多次响应体消息，而无需一次性提供全部内容。

![图 2　异步生成器、FastAPI/Starlette、ASGI 与网络传输的关系](assets/07-streaming-apis/02-asgi-stream-pipeline.svg)

以下是简化的 ASGI 发送序列，用于说明消息契约，而不是要求业务开发者手工实现整个协议服务器：

```python
# ASGI 应用内部的示意代码；send 由 ASGI 服务器提供。
await send({
    "type": "http.response.start",
    "status": 200,
    "headers": [(b"content-type", b"text/plain; charset=utf-8")],
})

await send({
    "type": "http.response.body",
    "body": b"first ",
    "more_body": True,
})

await send({
    "type": "http.response.body",
    "body": b"second",
    "more_body": True,
})

await send({
    "type": "http.response.body",
    "body": b"",
    "more_body": False,
})
```

通常响应开始消息确定状态码与首部；随后发送多个 body，最后以 more_body=False 结束响应（不考虑响应尾部扩展）。应用不负责 HTTP/1.1 的分块传输编码或 HTTP/2 的 DATA 帧生成，这些由协议服务器及网络链路处理。

ASGI 规范允许服务器在收到首个 body 前暂缓刷新响应开始信息，但应用不能依赖这种行为来更改已经发送的状态码。Uvicorn 等实现可以在收到 response.start 时就发送响应首部。

### 3.2 网络数据块不等于业务事件

异步生成器一次 yield 的数据、ASGI body 消息、HTTP 传输帧、代理缓冲区和客户端读取到的字节块不是同一层次的边界。

例如，服务端生成了两个完整 SSE 事件，客户端可能一次读到两个事件，也可能分别读到半个事件，甚至一个 UTF-8 汉字的编码跨越多个读取块。业务消息必须依靠协议规定的事件分隔或应用定义的帧格式恢复，不能假定每次读取都是一条完整 JSON。

类似地，模型 SDK 返回的增量片段也不一定对应一个 Token：它可能包含空字符串、多个 Token、结构化工具调用片段或其他事件。因此后端需要按业务语义转换，而不是用网络分块推断模型输出结构。

### 3.3 StreamingResponse 的最小实现

FastAPI 的 StreamingResponse 接收同步迭代器或异步迭代器，并将其产生的内容用作响应体。

```python
import asyncio
from collections.abc import AsyncIterator

from fastapi import FastAPI
from fastapi.responses import StreamingResponse

app = FastAPI()


async def generate_text() -> AsyncIterator[bytes]:
    for i in range(3):
        await asyncio.sleep(0.5)
        yield f"part {i + 1}\n".encode("utf-8")


@app.get("/demo/text")
async def stream_text():
    return StreamingResponse(
        generate_text(),
        media_type="text/plain",
        headers={"Cache-Control": "no-store"},
    )
```

这里只演示增量发送普通文本，没有 SSE 事件格式。异步生成器不会在构造对象时执行全部工作，通常由响应发送流程逐次消费。同步迭代器则由框架通过适当的线程池迭代机制处理。

异步生成器内部应使用可等待的 I/O 和合理的取消检查点。将 time.sleep、长时间 CPU 计算或同步阻塞 SDK 直接放在 async def 中，仍会阻塞事件循环；需要按 PY-04 的并发模型选择线程、进程或独立 Worker。

不要将全部上游结果先转换成列表或完整字符串，再传入 StreamingResponse。即使 HTTP 响应最终分多次写出，也失去了边生成边传输的主要价值。

## 4. SSE 服务端实现

### 4.1 SSE 格式与响应首部

SSE 在 HTTP 响应中使用 text/event-stream 媒体类型与 UTF-8 编码。每个事件以空行结束。事件的 data 可以承载 JSON，event 表示自定义事件类型，id 可提供恢复游标，retry 可提示重连间隔（毫秒）。以冒号开头的注释行可用于保活，不作为普通业务消息派发。

例如，下面的 HTTP 首部与响应体片段共同构成 SSE 流的一部分：

```http
HTTP/1.1 200 OK
Content-Type: text/event-stream
Cache-Control: no-store
X-Accel-Buffering: no

id: 7
event: message.delta
data: {"run_id":"run-001","seq":7,"payload":{"text":"设备"}}

: heartbeat

id: 8
event: message.delta
data: {"run_id":"run-001","seq":8,"payload":{"text":"运行正常"}}

```

注意：空行是 SSE 事件的逻辑结束边界；网络读到 EOF 不能补齐一个尚未结束的事件。多行 data 的解析按规范在各数据行之间加入换行。因此手动编码任意多行内容时，要么正确处理每一行，要么使用 JSON 序列化使字符串内部换行成为转义字符。

Cache-Control: no-store 是本文对私有 AI 输出的示例策略，no-cache 不等于禁止存储。X-Accel-Buffering: no 是部分代理识别的响应首部，不是 SSE 协议规定或所有代理必须遵循的指令。不要手工添加 Transfer-Encoding: chunked 或 Connection: keep-alive 等与具体 HTTP 版本有关的首部。

### 4.2 使用 StreamingResponse 手动编码 SSE

下面示例独立于第 3 节，模拟一次短暂的文本生成。SSE 编码器只接受可信的事件名称与整数序号，数据通过 JSON 序列化，避免将不可信文本直接拼接成额外的 SSE 字段。

```python
import asyncio
import json
from collections.abc import AsyncIterator
from uuid import uuid4

from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

app = FastAPI()
EVENTS = {"run.started", "message.delta", "run.completed"}


class Prompt(BaseModel):
    text: str = Field(min_length=1, max_length=1000)


def encode_sse(
    event: str, seq: int, run_id: str, payload: dict
) -> bytes:
    if event not in EVENTS or seq < 1:
        raise ValueError("invalid event metadata")
    body = json.dumps(
        {"v": 1, "run_id": run_id, "seq": seq,
         "type": event, "payload": payload},
        ensure_ascii=False,
        allow_nan=False,
        separators=(",", ":"),
    )
    return (
        f"id: {seq}\n"
        f"event: {event}\n"
        f"data: {body}\n\n"
    ).encode("utf-8")


async def stream_run(
    run_id: str, text: str
) -> AsyncIterator[bytes]:
    yield encode_sse("run.started", 1, run_id, {})
    seq = 1
    for part in text:
        await asyncio.sleep(0.05)
        seq += 1
        yield encode_sse(
            "message.delta", seq, run_id, {"text": part}
        )
    yield encode_sse("run.completed", seq + 1, run_id, {})


@app.post("/demo/runs/stream")
async def create_stream(prompt: Prompt):
    run_id = str(uuid4())
    return StreamingResponse(
        stream_run(run_id, prompt.text),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-store",
            "X-Accel-Buffering": "no",
        },
    )
```

示例中的字符循环只模拟生成过程，并非模型分词。这个 POST 接口使用 SSE 格式传输数据，但浏览器原生 EventSource 不支持自定义 POST 请求体，因此实际客户端通常使用 Fetch Streaming 等能够处理 POST 响应的机制，具体消费及渲染归 FE-08。

示例没有业务数据库、认证、事件保留、超时心跳或恢复逻辑；run_id 与序号仅用于当前流。它不能作为可靠 Agent 执行服务直接上线。对于实际长连接，如果生产器长时间没有数据，还需要能够独立发送心跳并处理断连，不能仅在下一条模型数据产生时才检查连接。

### 4.3 FastAPI 原生 SSE 支持

FastAPI 从 0.135.0 引入原生 SSE。现代版本提供 fastapi.sse.EventSourceResponse 与 ServerSentEvent，能够在路径操作生成器中将对象编码为 SSE。以下示例采用已包含后续 SSE 格式与状态码修复的 0.140.13 作为参考基线，而不要求仓库主技术栈升级到某个未经验证的最新版。

```python
import asyncio
from collections.abc import AsyncIterable

from fastapi import FastAPI
from fastapi.sse import EventSourceResponse, ServerSentEvent

app = FastAPI()


@app.get(
    "/demo/events",
    response_class=EventSourceResponse,
)
async def event_stream() -> AsyncIterable[ServerSentEvent]:
    for seq in range(1, 4):
        await asyncio.sleep(0.5)
        yield ServerSentEvent(
            event="progress",
            id=str(seq),
            data={"completed": seq, "total": 3},
        )
    yield ServerSentEvent(
        event="run.completed",
        id="4",
        data={"status": "SUCCEEDED"},
    )
```

在 FastAPI 的路径操作 SSE 编码机制中：

- 可以 yield 普通 JSON 可序列化对象，也可以 yield ServerSentEvent 指定事件名称、id、retry 等字段。
- data 会经过 JSON 序列化，即使传入字符串也会得到带 JSON 引号的表示；raw_data 则用于按原始文本发送，两者不能同时设置。
- 官方教程描述的默认行为包括空闲时发送 SSE 注释心跳（15 秒）、设置 Cache-Control: no-cache 和 X-Accel-Buffering: no。对私有数据仍需根据应用要求设置合适的缓存策略。

原生 EventSourceResponse 也支持 POST 等 HTTP 方法。注意其自动编码逻辑与 FastAPI 的路径操作生成器集成有关，不要仅把普通响应类换成 EventSourceResponse，就假定任意手工构造的迭代内容一定会自动转换为 SSE。

较旧项目可以继续使用手动 StreamingResponse，或选择兼容版本的第三方 SSE 响应实现，例如 sse-starlette；第三方库和 fastapi.sse 的参数、心跳及取消行为不完全相同，应分别查阅对应文档。

第 4.2、4.3 节示例用于解释 API 和编码方式，并未构成生产项目。原生 SSE 示例中的数据为模拟进度；它不是可续传的事件日志，自动重连可能重新获得一组模拟事件。

## 5. AI 应用的流式事件契约

### 5.1 从文本流到业务事件流

如果后端仅返回字符串片段，前端很难区分文本增量、检索进度、引用来源、工具执行、错误与完成状态。对于具有 Agent 或 RAG 能力的应用，应将流式响应设计为有类型的业务事件流。

一个通用设计可以包含以下字段：

| 字段 | 含义 |
| --- | --- |
| v | 事件契约版本 |
| run_id | 一次业务运行的稳定标识 |
| seq | 该运行或订阅范围内的事件顺序号 |
| type | 事件类型，决定 payload 的结构 |
| payload | 与事件类型对应的数据 |
| message_id / tool_call_id | 可选，标识某个输出消息或工具调用 |
| timestamp | 可选，记录事件产生时间；不代替顺序号 |

示例：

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

事件类型和 payload 应作为 API 契约进行管理，例如使用 Pydantic 模型或以 type 为判别字段的联合类型。相关数据模型知识见 [BE-02《Pydantic 与数据验证》](02-pydantic.md)。

如果 SSE 的 event 字段与 JSON 中的 type 同时存在，服务端应保证两者一致；若使用 SSE id 作为恢复游标，也应明确其与 seq 的映射。id 在规范中本质上是字符串，不必采用整数。本篇使用按运行递增的整数序号作为应用约定，而非 SSE 强制规则。

### 5.2 建议的事件类型

| 事件类型 | 语义 |
| --- | --- |
| run.started | 业务运行已开始 |
| message.delta | 指定消息新增的文本或结构化增量 |
| retrieval.completed | 检索阶段完成，可附安全的来源标识 |
| tool.started | 指定工具调用开始 |
| tool.progress | 工具的可公开进度更新 |
| tool.completed | 工具调用结束，可附受控的结果摘要 |
| approval.required | 运行等待具备权限的人工操作 |
| run.completed | 业务运行成功终止 |
| run.failed | 业务运行失败终止 |
| run.cancelled | 业务运行按约定取消终止 |

这些名称是应用设计示例，不是模型供应商通用协议。服务端适配层可以将不同 SDK 的事件映射到统一契约；模型工具调用的语义、增量参数拼接与执行策略由后续 LM-04、LM-06、AG-03 等专题负责。

某个工具调用失败并不意味着整个运行必须失败；Agent 可能按策略改用其他工具。工具级错误、连接级错误与运行级终态必须区分。应用终止事件建议使用 run.failed 等明确名称，避免与浏览器 EventSource 的传输 error 事件混淆。

### 5.3 增量、快照和最终结果

Delta（增量）表示相对于已有状态的变化，例如向指定消息追加文本；Snapshot（快照）表示某一时点完整的可观察状态；最终结果则表示业务完成后的权威输出。

若客户端把同一个 delta 应用两次，就可能重复显示文字。对于可恢复的持久事件流，需要稳定事件身份及有序应用规则；对于快照，应定义其覆盖范围和版本，不能无条件用过期快照覆盖更新状态。

终止事件不应在业务结果尚未可靠保存时宣称成功（若应用承诺持久结果）。可以先提交最终结果和终止事件，再将它们发送给订阅者。对于仅提供临时生成的接口，应清楚说明成功指当前响应内的生成已正常结束，不承诺历史结果可恢复。

工具参数、模型内部推理、私有文档和系统提示词不应默认作为事件返回。可公开的工具名称、阶段、结果摘要和引用信息需要经过业务权限与数据过滤。

## 6. 流式接口中的错误传播与终止

### 6.1 响应开始前与开始后的错误

![图 3　流开始前的 HTTP 错误与流开始后的应用事件错误](assets/07-streaming-apis/03-error-boundary.svg)

响应尚未开始时，可以使用普通 HTTP 错误契约：参数校验失败返回相应 4xx，认证与授权失败返回 401/403，系统不能受理时返回相应的 5xx 或 429。这与 [BE-01《RESTful API 与接口设计》](01-api-design.md) 的接口设计原则一致。

响应状态码与首部已经确定并发送后，不能把此前的 200 改成 500。若仍能发送数据，应通过约定的应用层错误事件报告；若连接已断开或传输本身失败，则可能连错误事件也无法到达。

特别需要注意，异步生成器函数的函数体通常在迭代开始时才执行，而不是在构造生成器对象时执行。使用 StreamingResponse 时，将认证、资源查找、配额与关键输入检查写在生成器内部，可能使这些失败发生在 HTTP 响应开始之后。应尽量将需要决定 HTTP 状态的检查放在返回响应之前或依赖注入阶段；对于原生 SSE 路由生成器，依赖注入同样适合承载前置授权检查。

### 6.2 错误事件的设计

例如，当前流的上游模型服务超时，且应用判断本次运行已经无法继续，可以尝试发送如下终止事件：

```text
id: 18
event: run.failed
data: {"v":1,"run_id":"run-001","seq":18,"type":"run.failed","payload":{"code":"UPSTREAM_TIMEOUT","retryable":true}}

```

retryable 表示按业务策略可能允许重试，不表示客户端应无条件重放原始 POST，也不表示已有外部副作用会被撤销。需要用户可读的错误说明时，可以附经过过滤的 message；不应把完整堆栈、凭证、内部地址或敏感上游响应直接输出。

对于持久任务，错误应先写入权威运行状态及必要的事件记录。如果数据库或连接也已失败，必须如实承认当前进度可能不确定，依靠独立恢复机制，而非声称终止事件一定送达。

### 6.3 正常结束、异常 EOF 与取消

对于有明确结束条件的生成流，建议定义互斥的运行终态 run.completed、run.failed、run.cancelled。它们表示业务运行结束，而连接关闭表示传输结束。一个正常关闭的 HTTP 流也可能由于代理行为、程序缺陷或遗漏事件而没有终止事件。

如果客户端看到 EOF 但未收到预期终态，不应单凭 HTTP 200 判定任务成功。对于持久任务，应查询任务状态或恢复事件流；对于绑定请求的临时生成，应提示结果可能不完整。

SSE 注释心跳不是进度或业务完成事件；WebSocket 的正常关闭码 1000 也不能单独证明 Agent 已成功完成。传输结果、业务状态和用户可见结果是三个不同层次。

## 7. 断连、取消与资源生命周期

### 7.1 如何感知连接断开

客户端关闭页面、主动取消请求、网络切换或代理超时都可能导致连接断开。ASGI 对 HTTP 提供 http.disconnect 消息，对 WebSocket 提供 websocket.disconnect 消息。ASGI HTTP/WebSocket 子规范 2.4 起还规定关闭连接上的 send() 应抛出服务器特定的 OSError 子类；较旧实现不一定如此，发送错误也可能先于断连事件出现。

Starlette 提供 await request.is_disconnected()，可在适当场景检查 HTTP 连接状态。但它是观察当前连接的辅助方法，而不是保证下一次发送成功的锁，也不应与仍在读取请求体或框架自己的 receive 消费者随意并发调用。断连处理应依赖所用响应类和 ASGI 服务器的实际生命周期机制，并覆盖发送异常和取消。

当生成器长时间阻塞在同步函数、远程 I/O 或 CPU 计算中时，单纯在每次 yield 后检查断连并不足够。应采用可取消等待、上游调用超时和受控的并发结构。

### 7.2 请求绑定与独立运行

| 模型 | 断开连接后 | 适用场景 |
| --- | --- | --- |
| 请求绑定（Request-bound） | 按策略取消上游生成并释放资源 | 不需要离线继续的临时问答 |
| 独立运行（Detached Run） | 当前订阅结束，业务 Worker 可继续执行 | 需持久化、重连、审计的长时间任务 |

请求绑定的模式可以在客户端不再需要结果时及时停止不必要的生成；独立运行的模式则避免页面刷新导致整项任务丢失。

对于独立运行，客户端应使用明确的取消 API，例如 POST /runs/{run_id}/cancel，由任务服务持久化取消请求、通知执行端并按照 BE-06 的状态转换规则确认终态。关闭某个订阅连接不能默认取消整个运行，因为同一运行可能存在多个订阅者。

即使是请求绑定模式，本地取消成功也不代表远端模型服务或外部工具已经停止，更不保证已经发生的调用费用或业务副作用被撤销。

### 7.3 上游流和资源清理

服务端往往同时维持下游客户端连接及上游模型 HTTP 流。客户端断开后，需要正确处理上游响应、连接池借用、数据库会话、生产协程和临时缓存。

一种基础的上游资源管理模式如下，仅展示 HTTPX 的异步流上下文，不是完整的代理接口：

```python
import httpx
from collections.abc import AsyncIterator


async def read_upstream(
    client: httpx.AsyncClient, url: str
) -> AsyncIterator[bytes]:
    async with client.stream("GET", url) as response:
        response.raise_for_status()
        async for chunk in response.aiter_bytes():
            yield chunk
```

client 应由应用的生命周期或适当作用域管理；url 必须来自可信配置，而不能直接使用未经校验的用户地址。异步上下文管理器能在正常退出及异常退出时执行资源释放逻辑。

此处仍需要额外的流式响应生命周期管理：如果下游发送失败时上游生成器正停在 yield，不能假设任意框架版本都会立即显式关闭该生成器。生产实现应通过响应生命周期或受控任务作用域明确关闭拥有的上游流和异步迭代器（例如在合适的所有者作用域调用 aclose），确保清理能够在取消条件下完成；必要时为清理设置有界的取消屏蔽。HTTPX 的手动流模式也要求最终调用 Response.aclose()。不要依赖垃圾回收完成及时释放。

如果先返回 StreamingResponse、再在生成器内部打开上游 HTTP 连接，那么 response.raise_for_status() 可能发生在下游响应已开始之后。需要将上游拒绝映射为普通 HTTP 状态时，应在下游响应开始前完成必要的上游握手及校验，同时明确将流资源所有权交给随后负责关闭的响应生命周期。

### 7.4 数据库依赖与长期连接

FastAPI 的 yield 依赖退出时机经历过版本变化。0.118.0 恢复了请求范围 yield 依赖在响应发送结束后退出的行为；0.121.0 起可为适当的 yield 依赖指定 Depends(scope="function")，使其在普通路径操作函数结束后、发送响应之前退出。

对于普通返回 StreamingResponse 的路径操作函数，若认证数据库会话仅用于前置验证，可以在该阶段结束会话，避免整个流期间持有连接。若流式生成逻辑还需使用某个依赖，就不能选择在其消费前已经关闭的作用域。原生流式路径操作生成器的具体作用域行为应结合所用 FastAPI 版本确认，不要机械套用普通函数的退出时间。

一般建议将认证与数据读取转换为短时数据库操作，再将必要的稳定标识或不可变数据传给生成器。避免在等待模型输出、用户输入或网络发送期间长期持有数据库事务。业务需要记录中间事件时，可用独立的短事务或可靠写入队列，相关事务知识见 [BE-04《SQLAlchemy 与数据库访问》](04-orm-and-migrations.md)。

## 8. SSE 重连、事件恢复与持久状态

### 8.1 Last-Event-ID 只是恢复游标

原生 EventSource 在规范允许的情况下会尝试重新连接。若接收过程中记录了有效事件 ID，重连时可以使用 Last-Event-ID 告知服务器最后记录的游标。

但自动重连不等于自动恢复。SSE 协议不规定业务事件必须持久化，也不规定服务器如何按 ID 查询历史记录。Last-Event-ID 也不是客户端已经持久处理事件的业务确认。

对于只有内存生成器的简单接口，重连可能从头创建一个新的模型调用，导致重复计费或重复显示。具有恢复需求的应用应显式区分创建运行的请求与订阅既有运行的请求。

### 8.2 分离运行创建与事件订阅

一种适合长时间 AI 任务的接口设计如下：

| 接口 | 职责 |
| --- | --- |
| POST /runs | 受理业务任务并返回 run_id，可使用 HTTP 202 |
| GET /runs/{run_id} | 查询权威状态、最终结果或恢复信息 |
| GET /runs/{run_id}/events | 按游标订阅同一运行的已有及后续事件 |
| POST /runs/{run_id}/cancel | 按权限请求业务取消 |

![图 4　独立运行、持久事件记录与断线后的续传](assets/07-streaming-apis/04-resumable-run.svg)

运行创建接口可以结合 BE-06 中的幂等键和 Outbox 可靠受理任务；Worker 按业务顺序追加事件并提交结果；订阅接口只读取事件，不再次启动模型。事件记录可以采用数据库表、具有保留与读取能力的日志或其他满足业务要求的持久存储。

对支持自定义游标的客户端，也可约定 after 参数；应明确它与 Last-Event-ID 同时出现时的优先级，并校验游标属于当前运行，避免跨租户读取。

### 8.3 先回放再追踪，避免事件空洞

假设客户端已收到 seq=7，重连时希望读取 seq>7 的事件。服务器可以按序查询历史记录，发送剩余记录，再继续等待新增事件。

如果简单执行“读取完历史记录，然后注册实时订阅”，在两个步骤之间产生的事件可能被遗漏。可靠实现需要建立无缝的读写边界，例如：

- 将持久事件记录作为唯一恢复来源，持续按 cursor 查询更大的 seq。
- 使用通知机制唤醒读取，但始终回到持久记录检查 cursor 之后的数据；即使通知丢失，也能通过周期性检查补齐。
- 或使用具有明确消费游标的日志系统，通过一致的读取机制连续获取历史与新事件。

应用应为每个运行或订阅范围分配稳定有序的事件标识。若契约要求连续序号，需由同一运行的受控序号分配及事务写入保证，而不是假定数据库自增主键或时间戳天然无空洞。多个生产者写同一运行时尤其需要明确排序和并发控制。

对重复传输的事件，客户端可按 run_id 与 seq 等稳定标识去重。服务端与客户端都不能单靠 TCP 有序传输推导跨连接恰好一次处理。

### 8.4 游标过期、快照及终态

事件保留期是系统成本和恢复能力之间的权衡。若用户提交的游标早于最早保留事件，服务器无法承诺完整回放；可以在响应开始前返回应用约定的恢复错误，例如 410，或返回明确的重置指示并让客户端获取快照。

对于原生 EventSource，普通 JavaScript 事件监听并不直接提供全部 HTTP 错误响应体，实际恢复通常结合状态查询接口或约定的应用事件。若使用快照恢复，应确保快照内容与其 watermark（已覆盖的最大事件序号）具有一致的边界，随后继续读取更大的序号。

如果运行已经终止，仍可按约定回放缺失事件和终止事件。若客户端已完整接收终态，则应停止订阅；原生 EventSource 可由客户端 close() 结束，服务端也可在后续合适的 HTTP 请求中以 204 告知不再重连。不能在已开始的 200 响应中途改发 204。

## 9. 背压、缓冲与慢客户端

### 9.1 为什么长连接会积累数据

背压（Backpressure）指消费者速度不足时，将压力反馈给生产者，从而限制继续生产或限制待发送数据。Python 进程内有界队列的原理见 PY-04；流式 API 还必须考虑协议服务器、操作系统、代理和客户端等多个缓冲层。

![图 5　上游生成、应用有界缓冲与下游网络背压](assets/07-streaming-apis/05-backpressure.svg)

如果上游每秒产生 120 个事件，而下游每秒只能处理 40 个事件，在不考虑合并、限速及其他开销的简化模型下，积压将以每秒约 80 个事件增加。假设每个待发送事件平均占用 2 KiB，单连接持续积压 10 秒，就可能积累约 1.56 MiB 的事件数据，尚未计算 Python 对象、网络缓冲和其他内存开销。

异步 I/O 并不会自动消除这种积压。如果上游持续 push，而应用无界收集所有事件，系统仍可能因慢消费者耗尽内存。

### 9.2 ASGI 写流控的作用与边界

在常见的拉取式 StreamingResponse 中，框架获取一个生成器片段，等待 ASGI send，再获取下一片段。Uvicorn 的 HTTP 写流控在传输缓冲区达到高水位后延迟 send() 返回，直到缓冲区降至低水位。因此，一个设计得当的按需生成器可以间接感知部分下游发送压力。

但 send() 返回只表示当前实现接受或处理了待发送数据，不代表用户已读到、解析或持久保存事件。反向代理可能仍在缓冲；独立的模型生产协程或上游 SDK 也可能继续产生数据。应用需要根据整个链路设计资源上限，而不能把单个 await 视为端到端背压保证。

### 9.3 有界队列及溢出策略

生产和发送如果需要独立协程，可以在两者之间使用有界 asyncio.Queue。例如下面的伪代码仅说明队列约束与发送职责，并非完整响应实现：

```python
# 伪代码：两协程需要由同一受控任务作用域管理。
queue = asyncio.Queue(maxsize=64)

async def produce():
    async for event in upstream:
        await queue.put(event)  # 队列满时等待

async def consume():
    while True:
        event = await queue.get()
        try:
            await send_event(event)
        finally:
            queue.task_done()
```

实际实现还应处理正常结束哨兵、生产异常、消费断连、任务取消与资源清理。若发送失败，生产者可能正阻塞在 queue.put()；应取消并等待该生产者退出，而不是只停止消费循环。maxsize 按对象数量计量，实际系统还应限制单事件字节数和累计缓冲量。

不同事件对溢出的处理要求不同：

| 数据类型 | 合理策略示例 |
| --- | --- |
| 必须按序交付的文本增量 | 限制生产、按顺序合并相邻增量，或关闭慢订阅后按游标恢复 |
| 最新值型进度 | 可合并为最新进度快照，前提是业务允许跳过中间状态 |
| 高频工业监测数据 | 视用途降采样、聚合或仅保留最新值；告警另设可靠通道 |
| 终态、审批、关键业务事件 | 不可作为普通可丢弃消息，应持久记录并支持查询或回放 |

不能为了防止积压而任意丢弃文本 delta，否则后续内容会不完整。对多个订阅者，应限制各连接的缓冲，避免一个慢订阅者阻塞所有订阅者。独立 Worker 的可靠任务不应因为某个订阅者过慢而无限暂停。

## 10. 心跳、代理缓冲与连接容量

### 10.1 心跳与超时

SSE 可以定期发送注释心跳，例如冒号开头的 heartbeat 注释和空行。WebSocket 协议提供 Ping/Pong 控制帧，由协议栈处理；如果业务还需要验证应用层活跃状态，可额外约定应用心跳消息。

心跳的主要价值是减少空闲连接被中间设备关闭的概率，并辅助识别故障。它不能证明模型正在生成内容，也不能保证远端业务处于健康状态。心跳间隔应小于需要防范的空闲超时，并留出网络与调度余量。

应分别设计连接建立超时、上游读取空闲超时、下游发送超时、业务运行总截止时间以及空闲会话清理。Uvicorn 的 HTTP keep-alive timeout 主要控制请求之间的空闲连接，不等于正在发送的长响应的业务执行超时。

如果模型长时间没有数据，而应用需要维持 SSE，心跳不能依赖该模型下一次 yield。需要独立的定时机制、支持心跳的响应实现或受控的并发事件生产方式；在持续写阻塞时，心跳本身也可能无法送出。

### 10.2 为什么本地正常、部署后却一次性显示

实际请求链路可能是：

客户端 → CDN / 负载均衡器 → Nginx → ASGI 服务器 → FastAPI → 模型服务。

其中任何一层都可能缓冲、压缩、合并数据或设置空闲超时。如果本地逐步输出、经过代理后却集中到达，应沿链路测量数据何时被生成、何时被发送及何时到达，而不是首先修改 React 渲染逻辑。

以 Nginx 的 HTTP 代理为例，下列片段仅说明流式路由的相关设置，并非完整生产部署配置：

```nginx
location /api/runs/ {
    proxy_pass http://api_backend;
    proxy_http_version 1.1;

    proxy_buffering off;
    proxy_cache off;
    proxy_read_timeout 90s;
}
```

proxy_buffering off 关闭该位置的响应缓冲；X-Accel-Buffering: no 也可在符合 Nginx 配置时控制响应缓冲。proxy_read_timeout 控制从上游两次读取之间的空闲时间，而不是整条响应的总耗时；90 秒只是示意值，应与心跳、上游延迟和部署限制协调。

此外，普通压缩中间件可能为了提高压缩效率而缓冲流式内容。现代 Starlette 的 GZipMiddleware 默认排除 text/event-stream，以避免这种问题；其他媒体类型、第三方代理或 CDN 仍需要单独确认。

WebSocket 的 HTTP/1.1 代理握手涉及 Upgrade 和 Connection 等逐跳首部，通常需要按 Nginx WebSocket 代理文档配置转发。不要将 WebSocket 升级配置与普通 SSE 响应混为一谈。反向代理的完整部署机制归后续工程化专题。

### 10.3 长连接的容量与关闭

每条长连接会占用套接字、服务器任务、内存缓冲，可能还占用上游连接、订阅与模型配额。异步服务器能够有效组织 I/O 等待，但不能提供无限连接。

应控制每用户或租户并发流数量、全局并发流、事件大小、缓冲字节数、上游模型并发及任务截止时间。对于达到限制的请求，在尚未开始流时返回明确的拒绝状态，而不是无上限等待。

滚动重启时需要停止接受新连接，并在配置的关闭期限内结束或转移现有流。持久运行与事件日志使客户端可以连接到其他实例后恢复。不要将只存在旧进程内的订阅表或生成器视为可跨进程恢复的业务状态。

## 11. FastAPI WebSocket 服务端

### 11.1 WebSocket 会话生命周期

WebSocket 在建立握手后，为双方提供持续的消息通道。ASGI 为 WebSocket 连接定义了 websocket.connect、websocket.accept、websocket.receive、websocket.send、websocket.disconnect 与 websocket.close 等消息。

服务端通常需要完成以下阶段：校验握手与身份、接受连接、读取和验证应用消息、发送响应或订阅事件、处理关闭及释放资源。

与 SSE 不同，WebSocket 的主要抽象不是 HTTP 响应体，而是连接上的文本或二进制消息。协议服务器负责帧和控制消息，应用负责业务消息格式及会话规则。

### 11.2 最小 WebSocket 消息处理示例

以下示例独立于前面的 HTTP 应用，只说明 WebSocket 的接收与发送接口。它不包含真实用户认证，仅适合本地教学。

```python
from fastapi import FastAPI, WebSocket, WebSocketDisconnect

app = FastAPI()

ALLOWED_ORIGINS = {"http://localhost:5173"}


@app.websocket("/ws/demo")
async def websocket_demo(ws: WebSocket):
    if ws.headers.get("origin") not in ALLOWED_ORIGINS:
        await ws.close(code=1008)
        return

    await ws.accept()
    try:
        while True:
            text = await ws.receive_text()
            if len(text.encode("utf-8")) > 4096:
                await ws.close(code=1009)
                return
            await ws.send_json({
                "type": "echo",
                "payload": {"text": text},
            })
    except WebSocketDisconnect:
        pass
```

在接受连接前调用 close 通常由 ASGI 服务器拒绝 HTTP 握手（标准 close 行为为 HTTP 403），而不是先建立 WebSocket 再发送关闭帧。因此浏览器不一定能观察到调用中给出的关闭码 1008。

接受连接后，receive_text() 获取文本消息，send_json() 发送 JSON 编码的消息。WebSocketDisconnect 表示连接已经断开。代码中的 4096 字节限制是应用层示意，不能替代协议服务器在完整消息组装前设置的最大消息大小限制。若需要支持二进制消息或混合消息，应显式设计接收类型与验证逻辑。

### 11.3 并发读写与连接管理

简单的“接收一条、处理一条、发送一条”循环适合短处理操作，但若其中执行数十秒模型生成，服务端在这段时间可能不再读取客户端的取消消息。

复杂连接通常将接收与发送职责分开：一个受控读取任务负责解析入站消息，一个发送任务消费有界出站队列，业务任务在独立作用域内运行。单一读取者与受控发送者可以减少并发读写竞争，并清楚定义事件顺序。任一连接任务失败或断开时，应取消相关连接级任务并清理注册信息；独立业务任务是否取消则仍按第 7 节的契约处理。

如果在服务端维护连接注册表，记录连接所属用户、租户及订阅主题，不应把所有事件广播给全部连接。连接注册表通常属于当前进程；多个 Uvicorn Worker 或多实例部署时，需要受控的跨实例消息分发或共享事件日志。Redis Pub/Sub 可用于允许丢失的即时通知，但不能承担需要断线回放的唯一事件来源，相关机制见 [DB-03《Redis 与缓存》](../03-data/03-redis.md)。

### 11.4 WebSocket 消息契约与关闭

WebSocket 可复用第 5 节的服务端事件类型，并为入站命令定义独立 Schema，例如：

```json
{
  "v": 1,
  "type": "run.cancel",
  "request_id": "cmd-001",
  "payload": {"run_id": "run-001"}
}
```

命令应关联 request_id，并定义验证错误、受理结果与最终业务状态的区别。收到“取消已受理”只表示取消请求进入业务处理流程，不能直接认定运行已经 CANCELLED。

常见 WebSocket 关闭码包括 1000（正常关闭）、1008（违反策略）、1009（消息过大）与 1011（服务端遇到意外情况）。1006 表示异常关闭的观察结果，不能作为线上发送的关闭帧状态码。关闭理由应避免暴露敏感数据。WebSocket 在断连后也没有自动恢复应用会话的保证，需要自行建立重连、恢复游标或查询状态的契约。

## 12. 认证授权与数据安全边界

### 12.1 HTTP 流式接口

SSE 与普通 HTTP API 一样需要身份认证与资源级授权。原生 EventSource 无法像 fetch 一样自由指定 Authorization 首部与请求体，可结合适当的 Cookie 会话、同源后端或受控的短期订阅凭据设计。不要把长效访问令牌直接放进查询字符串，因为它可能出现在访问日志及其他记录中。

如果采用 Cookie 会话，应按 [BE-05《认证、授权与会话管理》](05-authentication-and-authorization.md) 处理相关会话安全、跨站请求与租户隔离。订阅 GET 不应隐式创建收费任务或执行副作用；创建任务与取消等状态变更应使用合适的接口和防护措施。

### 12.2 WebSocket 的授权

浏览器 WebSocket 构造接口也不提供任意自定义握手首部的能力。应在接受连接前完成合适的认证与 Origin 策略检查，避免浏览器携带 Cookie 建立跨站未授权连接。Origin 校验不是用户身份认证；非浏览器客户端可能自行设置 Origin，不能仅凭它判断用户身份。

普通 HTTP CORS 配置不能替代 WebSocket 的握手 Origin 检查。需要根据受信客户端类型建立策略，并在连接内对每条命令、订阅和资源操作独立授权。不要因为连接已经认证，就假设所有请求的 run_id、文档 ID 或租户 ID 都属于该用户。

### 12.3 长连接特有的风险

长时间连接可能跨越令牌到期、用户权限撤销、资源删除和租户配置变更。应根据业务风险定义会话最长持续时间、授权重新检查与撤销机制。即使传输使用 HTTPS/WSS，也不能忽略业务资源授权、消息大小、发送频率与并发限制。

服务器发送的内容只应包含当前用户有权访问的数据；对 RAG 引用、工具输出和日志进行筛选，不暴露内部推理或系统密钥。对于模型生成的 Markdown 或 HTML 等内容，渲染安全属于 [FE-08《AI 产品交互与流式界面》](../05-frontend/08-ai-product-ui.md) 和 [EN-03《Web 与应用安全》](../09-engineering/03-application-security.md)、[EN-04《AI 应用安全》](../09-engineering/04-ai-security.md)，本篇不重复展开。

## 13. AI 应用中的工程组合与问题定位

### 13.1 典型架构：流式对话与 Agent 执行

对于短时间 AI 问答，可采用请求绑定的 POST SSE：FastAPI 校验请求，模型适配层读取上游流，事件编码器将内容增量与完成状态转换为统一事件，响应发送流程逐步向客户端传输；断连时按策略释放上游资源。

对于 RAG 文档入库、长时间 Agent 或工业分析任务，可采用独立运行模式：POST 创建持久任务，Worker 执行，权威任务状态与事件记录持续更新，SSE 订阅接口读取并发送事件，用户断连后能够重新查询或恢复。若需要实时双向语音或频繁交互控制，可在相同业务运行基础上增加 WebSocket 传输。

这里的模型适配、任务执行、事件存储和传输端点分别解决不同问题。更换某种模型供应商或前端框架，不应迫使整个应用事件契约重写。

### 13.2 常见问题及诊断顺序

| 现象 | 优先检查 |
| --- | --- |
| HTTP 200，但很久没有文本 | 上游首个事件时间、模型适配、应用缓冲、代理缓冲与心跳 |
| 本地正常，代理后一次性返回 | 代理响应缓冲、压缩、CDN、客户端实际读取方式 |
| 部分 JSON 无法解析 | SSE 空行或 NDJSON 行分隔、UTF-8 增量解码、是否错误假定读取边界 |
| 中途断流且没有错误事件 | 连接异常、代理空闲超时、上游异常、发送失败及持久任务状态 |
| 重新打开页面后重复生成 | 创建运行与订阅是否混用、幂等键、恢复游标 |
| 输出文字重复或缺失 | delta 去重、事件顺序、游标与历史回放边界 |
| 慢客户端导致内存增加 | 无界队列、单事件大小、预读、代理缓冲及订阅者溢出策略 |
| 用户已取消却仍产生调用 | 上游取消传播、业务取消检查点、外部操作结果不确定性 |
| WebSocket 偶发握手拒绝 | 认证、Origin 策略、代理 Upgrade 转发与协议支持 |
| 多实例订阅事件不完整 | 连接注册表是否进程内隔离，跨实例分发和持久记录是否一致 |

### 13.3 最小可观测性与验证

流式服务应记录请求或运行 ID、连接 ID、首个业务事件时间、最后事件序号、事件间隔、已发送字节数、连接时长、终止原因及上游取消结果。持久运行的执行耗时与订阅连接耗时应独立统计。

调试本地 HTTP 流时，可以使用禁用 curl 输出缓冲的命令。以下命令对应第 4.2 节教学接口，假设应用已在本机 8000 端口运行：

```bash
curl -N -X POST http://localhost:8000/demo/runs/stream \
  -H 'Content-Type: application/json' \
  -d '{"text":"hello"}'
```

curl 的 -N 仅关闭自身输出缓冲，不保证服务器、代理或其他网络层没有缓冲。测试应覆盖任意数据块边界、早期验证失败、首个事件之后的异常、客户端中途断连、慢消费者、重复事件、游标过期、运行终态和多实例恢复等场景。

本篇代码是原理与接口示例，未进行实际 ASGI 服务、浏览器及反向代理的端到端联调，不将其视为生产配置。具体测试方法与可观测性体系归 [EN-01《软件测试与质量保障》](../09-engineering/01-software-testing.md)、[EN-02《日志、监控与可观测性》](../09-engineering/02-observability.md)。

## 14. 知识自检

- 能否区分 HTTP Streaming、SSE、NDJSON 与 WebSocket 的不同层次和适用场景？
- 能否解释一次 yield、ASGI body 与网络读取块为什么不一定具有相同边界？
- FastAPI StreamingResponse 与原生 fastapi.sse 分别承担哪些工作？
- 为什么响应已开始后不能通过抛出 HTTPException 将 200 改成 500？
- 如何为 AI 对话定义增量、工具事件、终止事件与错误契约？
- 为什么收到 EOF、SSE 心跳或 WebSocket 正常关闭并不代表业务成功？
- 客户端断连和业务任务取消之间有什么区别？如何释放上游模型流？
- Last-Event-ID 能保证什么，不能保证什么？如何避免历史回放与实时订阅切换时漏掉事件？
- 为什么异步服务器仍可能因慢客户端而耗尽内存？如何为不同事件设计背压策略？
- 为什么代理部署后可能失去逐步输出效果？如何从上游、应用、代理和客户端逐层定位？
- 如何为持久 Agent 任务设计运行创建、状态查询、事件订阅和授权边界？
- WebSocket 长连接为什么需要独立的握手安全、命令授权与并发读写策略？

本篇核心判断是：**流式响应解决增量传输，事件契约赋予数据业务意义，持久状态与恢复机制保证运行可追踪，而取消、背压和资源生命周期决定服务能否稳定运行。**

## 参考资料

以下官方文档及规范查阅于 2026-11-30；涉及版本特性的描述以本文明确的参考版本和实际安装版本为准。

- [WHATWG HTML Living Standard：Server-Sent Events](https://html.spec.whatwg.org/multipage/server-sent-events.html)
- [RFC 6455：The WebSocket Protocol](https://www.rfc-editor.org/rfc/rfc6455.html)
- [ASGI：HTTP & WebSocket Message Format](https://asgi.readthedocs.io/en/latest/specs/www.html)
- [FastAPI：Custom Response / StreamingResponse](https://fastapi.tiangolo.com/advanced/custom-response/#streamingresponse)
- [FastAPI：Server-Sent Events](https://fastapi.tiangolo.com/tutorial/server-sent-events/)
- [FastAPI：EventSourceResponse and ServerSentEvent API Reference](https://fastapi.tiangolo.com/reference/sse/)
- [FastAPI：Release Notes（原生 SSE 及后续修复）](https://fastapi.tiangolo.com/release-notes/)
- [FastAPI：Advanced Dependencies](https://fastapi.tiangolo.com/advanced/advanced-dependencies/)
- [FastAPI：WebSockets](https://fastapi.tiangolo.com/advanced/websockets/)
- [Starlette：Requests](https://www.starlette.io/requests/)
- [Starlette：Middleware](https://www.starlette.io/middleware/)
- [Uvicorn：Server Behavior](https://uvicorn.dev/server-behavior/)
- [Uvicorn：Settings](https://uvicorn.dev/settings/)
- [HTTPX：Async Support / Streaming Responses](https://www.python-httpx.org/async/#streaming-responses)
- [Nginx：HTTP Proxy Module](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)
- [Nginx：WebSocket Proxying](https://nginx.org/en/docs/http/websocket.html)
