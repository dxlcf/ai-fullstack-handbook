---
read_date: null
is_read: false
mastery: null
---

# 模型 API 与 SDK

- **教程 ID：** LM-04
- **所属模块：** 大模型与 LLM 应用开发
- **学习优先级：** P0（核心）
- **前置知识：** [LM-03《文本生成与模型推理》](03-generation-and-inference.md)、[BE-03《开发环境与依赖管理》](../03-backend/03-environment-and-dependencies.md)、[CS-04《Web 通信协议》](../01-foundations/04-web-protocols.md)
- **技术路线：** Python + 原生模型 SDK
- **官方资料查阅日期：** 2026-12-01
- **最后更新日期：** 2026-12-01

## 1. 学习目标与适用范围

模型 API 是连接大语言模型与实际软件系统的基础接口。AI 对话、RAG 知识库、Agent 和 AI Copilot 等应用，通常都需要通过模型 API 获取模型的推理能力。

对于 AI 全栈开发工程师，本篇需要重点掌握以下知识：

- 模型 API、SDK 的基本概念及调用方式。
- 模型请求、响应、消息角色与多轮对话。
- Token 用量、计费方式及调用限制。
- 同步、异步及流式模型调用。
- 模型调用的异常处理、超时与重试。
- 主流模型 SDK 的区别与适配方式。

本篇以直接调用模型 SDK 为主，不依赖 LangChain 等高层框架。提示词工程、结构化输出、工具调用、上下文工程和模型网关由后续专题负责。

## 2. 模型 API 与 SDK 基础

### 2.1 API 与 SDK 的区别

模型 API（Application Programming Interface）是模型服务对外提供的程序调用接口。应用程序提交输入内容、模型标识及生成参数，模型服务完成推理并返回结果。

SDK（Software Development Kit，软件开发工具包）则是对 API 的客户端封装，通常负责 HTTP 请求、身份认证、数据序列化、响应解析、异常处理和流式事件消费。

![应用程序调用模型的基本架构](assets/04-model-apis-and-sdks/01-model-api-architecture.svg)

*图 1　应用程序调用模型的基本架构*

| 对比维度 | API | SDK |
|---|---|---|
| 本质 | 服务端接口契约 | 客户端开发工具包 |
| 调用方式 | HTTP 请求 | 函数或对象方法 |
| 数据处理 | 手动构造及解析 JSON | 通常自动完成转换 |
| 错误处理 | HTTP 状态码、错误响应 | 异常类、错误对象 |
| 典型用途 | 底层集成、接口调试 | 日常应用开发 |

安装 SDK 并不意味着在本地安装了大语言模型。对于远程模型服务，SDK 仍需要通过网络访问模型服务端。

### 2.2 模型调用的基本配置

| 配置项 | 含义 | 示例 |
|---|---|---|
| API Key | 模型服务访问凭据 | `OPENAI_API_KEY` |
| Base URL | API 基础地址 | `https://api.openai.com/v1` |
| Endpoint | 具体功能接口 | `/responses` |
| Model ID | 模型或部署标识 | 供应商提供的模型名称 |
| Timeout | 请求超时配置 | `60.0` 秒 |
| Max Retries | 最大自动重试次数 | `2` |

Model ID 可能是随时间更新的模型别名，也可能是固定版本的模型快照。对于需要稳定行为的业务系统，可以在供应商支持的情况下固定模型版本。

API Key 应通过环境变量或专门的密钥管理服务进行配置，而不是直接写入源代码。

### 2.3 云端模型与本地模型

| 对比维度 | 云端模型服务 | 自托管模型服务 |
|---|---|---|
| 代表方案 | OpenAI、Claude、Gemini、DeepSeek | Ollama、vLLM |
| 推理计算 | 供应商负责 | 自己或所属组织负责 |
| 使用成本 | Token、请求等计费 | 硬件及运维成本 |
| 数据管理 | 受供应商政策约束 | 可部署于内部环境 |
| 部署维护 | 相对简单 | 相对复杂 |

部分自托管模型服务提供 OpenAI 兼容接口，因此应用程序可以使用相同的 SDK 调用远程模型和本地模型。

## 3. 模型请求与响应

### 3.1 消息结构与消息角色

现代大语言模型 API 通常使用带有角色标识的消息结构，而不是单纯接收一段文本。

例如，Chat Completions API 的消息输入：

```json
[
  {
    "role": "system",
    "content": "你是一名工业技术助手。"
  },
  {
    "role": "user",
    "content": "什么是数字孪生？"
  }
]
```

常见的消息角色如下：

| 角色 | 含义 |
|---|---|
| `system` | 系统级指令与行为要求 |
| `developer` | 应用开发者提供的指令 |
| `user` | 用户输入及任务需求 |
| `assistant` | 模型生成的消息 |
| `tool` | 外部工具执行结果 |

上述角色主要用于说明 OpenAI 风格的消息接口，不是所有模型供应商共同遵循的标准。例如，Claude 通常通过独立的 `system` 参数提供系统指令；Responses API 使用类型化输入项表达工具执行结果。

消息内容也不一定是普通字符串，还可以由多个文本、图像或其他类型的内容块组成。

需要注意，系统指令和开发者指令只能约束模型行为，不能代替应用程序的身份认证、授权及数据访问控制。

### 3.2 Responses API 与 Chat Completions API

OpenAI 提供两种重要的模型生成接口。官方推荐新应用优先使用 Responses API，同时继续支持 Chat Completions API。参见 [Migrate to the Responses API](https://developers.openai.com/api/docs/guides/migrate-to-responses)。

| 对比维度 | Chat Completions API | Responses API |
|---|---|---|
| 接口路径 | `/v1/chat/completions` | `/v1/responses` |
| SDK 方法 | `client.chat.completions.create()` | `client.responses.create()` |
| 输入字段 | `messages` | `input` |
| 输出字段 | `choices` | `output` |
| 文本读取 | `choices[0].message.content` | `output_text` |
| 流式输出 | Chunk、Delta | 类型化事件 |
| 多轮对话 | 通常由应用维护历史 | 支持服务端状态管理 |
| 主要优势 | 兼容生态广泛 | 原生工具及复杂交互支持 |

两种接口都需要掌握：Responses API 是现代 OpenAI 应用的主要接口，而 Chat Completions API 在其他模型供应商及开源模型服务中具有广泛的兼容生态。

### 3.3 使用 Responses API 调用模型

安装 OpenAI 官方 Python SDK：

```bash
uv add openai
```

假设已经配置 `OPENAI_API_KEY` 和 `OPENAI_MODEL` 环境变量，其中模型名称应为账户实际可访问且支持对应接口的模型。

```python
import os
from openai import OpenAI

with OpenAI() as client:
    response = client.responses.create(
        model=os.environ["OPENAI_MODEL"],
        instructions="你是一名工业技术助手。",
        input="请解释什么是数字孪生。",
        max_output_tokens=2048,
    )

    print(response.output_text)
    print(response.status)
    print(response.usage)
```

Responses API 的主要响应字段如下：

| 字段 | 含义 |
|---|---|
| `id` | 模型响应标识 |
| `model` | 实际返回的模型标识 |
| `status` | 响应执行状态 |
| `output` | 类型化输出项数组 |
| `output_text` | SDK 提供的文本聚合属性 |
| `usage` | Token 用量 |
| `error` | 错误信息 |
| `incomplete_details` | 响应未完整生成的原因 |

其中，`output` 可能包含文本消息、推理相关项、工具调用请求等不同类型的数据。

`output_text` 适合普通文本生成场景，但在 Agent 和工具调用场景中，需要进一步解析完整的 `output`。

### 3.4 使用 Chat Completions API 调用模型

```python
import os
from openai import OpenAI

with OpenAI() as client:
    response = client.chat.completions.create(
        model=os.environ["OPENAI_MODEL"],
        messages=[
            {
                "role": "user",
                "content": "请解释什么是数字孪生。",
            }
        ],
    )

    print(response.choices[0].message.content)
    print(response.choices[0].finish_reason)
    print(response.usage)
```

Chat Completions API 的核心响应结构如下（简化示例）：

```json
{
  "id": "chatcmpl_example",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "数字孪生是物理对象的数字化表示。"
      },
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 30,
    "completion_tokens": 20,
    "total_tokens": 50
  }
}
```

其中，`choices` 表示候选结果集合，`message` 表示模型返回的消息，`finish_reason` 表示生成结束的原因。

### 3.5 常见模型调用参数

| 参数 | 作用 |
|---|---|
| `model` | 指定模型 |
| `messages` / `input` | 提供模型输入 |
| `instructions` | Responses API 中的本轮指令 |
| `temperature` | 控制生成随机性 |
| `top_p` | 控制采样概率范围 |
| `max_output_tokens` | Responses API 的输出预算 |
| `max_completion_tokens` | Chat Completions API 的生成预算 |
| `max_tokens` | 部分模型 API 的生成长度限制 |
| `stream` | 是否启用流式响应 |
| `stop` | 部分接口支持的停止序列 |
| `reasoning.effort` | 部分模型支持的推理投入控制 |

采样参数的原理详见 [LM-03](03-generation-and-inference.md)。实际调用时，需要根据模型和接口文档确定支持的参数，不能假定所有模型都支持相同配置。

### 3.6 响应状态与生成结束原因

Chat Completions API 常见的 `finish_reason` 包括：

| 结束原因 | 含义 |
|---|---|
| `stop` | 正常停止或达到停止条件 |
| `length` | 达到生成长度限制 |
| `tool_calls` | 生成了工具调用请求 |
| `content_filter` | 输出受到内容过滤影响 |

Responses API 主要通过 `status`、输出项类型及相关字段描述执行结果，其中常见的终止状态包括 `completed`、`incomplete` 和 `failed`。

开发者需要区分三个层次：

- HTTP 请求成功：网络通信及接口请求成功。
- 模型响应完成：模型结束了本次生成。
- 业务任务成功：模型结果满足实际业务要求。

例如，模型返回工具调用请求时，本次模型响应可能已经完成，但整个 Agent 任务尚未完成。

**HTTP 200 不等于模型正常完成，更不等于业务任务成功。**

## 4. 多轮对话与会话状态

### 4.1 客户端维护对话历史

普通的独立模型调用不会自动继承之前的对话。要实现多轮对话，应用程序需要重新提供历史上下文，或者使用供应商提供的状态管理机制。

以 Chat Completions API 为例：

![通过提交历史消息实现多轮对话](assets/04-model-apis-and-sdks/02-multi-turn-history.svg)

*图 2　通过提交历史消息实现多轮对话*

在第二轮请求中，应用程序将上一轮的用户问题和模型回答一并发送给模型，使模型能够理解“它”所指代的对象。

普通文本对话可以使用 `messages` 列表保存历史。对于工具调用和推理模型，还需要按照对应接口的要求保留必要的完整输出项，而不能只保存可见文本。

### 4.2 服务端维护会话状态

OpenAI Responses API 支持使用 `previous_response_id` 引用之前的响应：

```python
first = client.responses.create(
    model=model,
    input="什么是数字孪生？",
    store=True,
)

second = client.responses.create(
    model=model,
    previous_response_id=first.id,
    input="它有哪些应用？",
    store=True,
)
```

上述代码假设已经创建客户端并配置模型。

除了引用响应 ID，OpenAI 还提供 Conversations API，用于管理独立的会话对象。

使用 `previous_response_id` 时需要注意，上一轮顶层的 `instructions` 不会自动继承，历史输入仍按照供应商规则参与 Token 计费。参见 [Conversation State](https://developers.openai.com/api/docs/guides/conversation-state)。

| 对比维度 | 客户端管理 | 供应商服务端管理 |
|---|---|---|
| 历史保存 | 应用程序维护 | 供应商维护相应状态 |
| 上下文控制 | 较为灵活 | 受接口机制约束 |
| 跨模型迁移 | 相对容易 | 存在供应商依赖 |
| 开发复杂度 | 需要自行管理历史 | 基础对话较为简洁 |
| 数据保留 | 自行管理 | 需考虑供应商政策 |

多轮对话的历史选择、截断、压缩及上下文预算管理将在 LM-08《Context Engineering》中详细介绍。

## 5. Token 用量、计费与调用限制

### 5.1 Token 用量

模型 API 通常通过 `usage` 字段返回本次调用的 Token 使用情况。

| 用量类型 | 含义 |
|---|---|
| Input Tokens | 模型处理的输入 Token |
| Output Tokens | 模型生成的输出 Token |
| Cached Tokens | 命中供应商输入缓存的 Token |
| Reasoning Tokens | 部分模型用于推理计算的 Token |
| Total Tokens | 按接口定义统计的总用量 |

以 Responses API 为例：

```json
{
  "input_tokens": 1200,
  "input_tokens_details": {
    "cached_tokens": 800
  },
  "output_tokens": 500,
  "output_tokens_details": {
    "reasoning_tokens": 200
  },
  "total_tokens": 1700
}
```

上述为示意数据。

![Responses API 中 Token 用量的包含关系](assets/04-model-apis-and-sdks/03-token-usage.svg)

*图 3　Responses API 中 Token 用量的包含关系*

在该接口中，缓存 Token 属于输入 Token 的细分统计，推理 Token 属于输出 Token 的细分统计，不能重复计入总量。

Chat Completions API 则通常使用 `prompt_tokens`、`completion_tokens` 和 `total_tokens` 表示相应统计。

需要注意，输入 Token 不仅包含用户问题，还可能包括系统指令、历史对话、RAG 检索内容和工具定义。输出 Token 也不一定全部是用户可见文本。参见 [OpenAI Responses API Reference](https://developers.openai.com/api/reference/python/resources/responses/methods/create)。

### 5.2 模型计费

商业模型 API 通常分别对输入 Token 和输出 Token 定价，价格一般以每百万 Token 为单位。

忽略缓存及其他附加费用时，单次调用成本可表示为：

$$
C=\frac{N_{\mathrm{in}}P_{\mathrm{in}}+
N_{\mathrm{out}}P_{\mathrm{out}}}{10^6}
$$

其中，$N$ 表示 Token 数量，$P$ 表示对应的每百万 Token 单价。

假设输入价格为 2 美元/百万 Token，输出价格为 8 美元/百万 Token：

| 项目 | Token 数量 | 费用 |
|---|---:|---:|
| 输入 | 4,000 | $0.008 |
| 输出 | 1,000 | $0.008 |
| 单次调用 | 5,000 | $0.016 |
| 10,000 次同等调用 | 50,000,000 | $160 |

以上价格仅用于说明计费原理。

部分供应商还提供 Prompt Caching（提示词缓存），通过复用符合条件的重复输入前缀降低推理开销，并可能提供缓存输入价格折扣。

实际成本还可能包含缓存写入、工具调用及其他服务费用，应以供应商价格表和账单为准。

### 5.3 上下文窗口与调用限制

模型 API 中存在多种不同的资源限制。

| 限制 | 含义 |
|---|---|
| Context Window | 模型可处理的上下文范围 |
| Max Output Tokens | 最大输出 Token 预算 |
| RPM | 每分钟请求数量限制 |
| TPM | 每分钟 Token 用量限制 |
| RPD | 每日请求数量限制 |
| Concurrency Limit | 同时执行的请求数量限制 |
| Spend Limit | 消费额度限制 |

RPM（Requests Per Minute）与 TPM（Tokens Per Minute）是常见的 API 速率限制指标。即使没有达到请求数量限制，也可能由于单次请求的 Token 数量过多而触发 TPM 限制。参见 [Rate Limits](https://developers.openai.com/api/docs/guides/rate-limits)。

当应用出现限流时，需要结合实际限制类型控制请求频率、并发数量及输入输出规模，而不是简单增加并发。

## 6. 同步、异步与流式调用

### 6.1 同步与异步调用

同步和异步关注程序如何等待模型结果，流式和非流式关注模型服务如何返回结果。它们是两个独立的维度。

| 调用方式 | 等待机制 | 返回方式 |
|---|---|---|
| 同步非流式 | 阻塞等待 | 完整响应 |
| 异步非流式 | 协程挂起 | 完整响应 |
| 同步流式 | 同步迭代 | 增量事件 |
| 异步流式 | 异步迭代 | 增量事件 |

在 FastAPI 等异步 Web 服务中，模型调用属于网络 I/O 操作，通常适合使用异步 SDK。

```python
import os
from openai import AsyncOpenAI

async def generate():
    async with AsyncOpenAI() as client:
        response = await client.responses.create(
            model=os.environ["OPENAI_MODEL"],
            input="解释数字孪生。",
        )
        return response.output_text
```

异步调用允许事件循环在等待模型结果期间处理其他任务，但不会直接提高模型自身的推理速度。

Python 异步编程机制详见 [BE-04《并发与异步编程》](../03-backend/04-concurrency.md)。

### 6.2 流式模型响应

非流式调用通常在模型完成生成后返回完整响应。流式调用则允许应用程序逐步接收模型生成的内容。

![流式与非流式响应对比](assets/04-model-apis-and-sdks/04-streaming-timeline.svg)

*图 4　流式与非流式响应对比（时间轴示意）*

流式输出可以降低用户感知等待时间，是 AI 对话和 Agent 应用的重要交互机制，但不一定缩短整个推理任务的执行时间。

### 6.3 Responses API 流式事件

现代模型 API 返回的流不只是文本，而是包含不同类型的事件。

Responses API 常见事件如下：

| 事件类型 | 含义 |
|---|---|
| `response.created` | 响应已创建 |
| `response.output_item.added` | 新增输出项 |
| `response.output_text.delta` | 新增文本片段 |
| `response.output_text.done` | 相应文本生成结束 |
| `response.function_call_arguments.delta` | 新增工具调用参数片段 |
| `response.completed` | 整个响应正常完成 |
| `response.incomplete` | 响应未完整生成 |
| `response.failed` | 响应失败 |
| `error` | 流式错误 |

使用异步 SDK 处理流式响应：

```python
import os
from openai import AsyncOpenAI

async def generate_stream():
    async with AsyncOpenAI() as client:
        stream = await client.responses.create(
            model=os.environ["OPENAI_MODEL"],
            input="介绍数字孪生。",
            stream=True,
        )

        completed = False

        async with stream:
            async for event in stream:
                if event.type == "response.output_text.delta":
                    print(event.delta, end="", flush=True)

                elif event.type == "response.completed":
                    completed = True

                elif event.type in {
                    "response.failed",
                    "response.incomplete",
                    "error",
                }:
                    raise RuntimeError(event.type)

        if not completed:
            raise RuntimeError("模型流异常终止")
```

处理模型事件时，不能只关注文本输出，还需要判断响应是否正常结束。具体事件定义见官方 [Responses Streaming Events](https://developers.openai.com/api/reference/resources/responses/streaming-events/) 文档。

### 6.4 Chat Completions API 流式响应

Chat Completions API 使用 Chunk 返回增量内容，其核心处理方式为：

```python
with client.chat.completions.create(
    model=model,
    messages=[
        {"role": "user", "content": "介绍数字孪生。"}
    ],
    stream=True,
) as stream:
    for chunk in stream:
        for choice in chunk.choices:
            if choice.delta.content:
                print(
                    choice.delta.content,
                    end="",
                    flush=True,
                )
```

此处假设客户端和模型已完成初始化，仅演示文本增量的读取方式。

如果通过 `stream_options={"include_usage": True}` 请求流式用量信息，最终用量 Chunk 的 `choices` 可能为空，因此不能假定所有 Chunk 都包含文本。参见 [Chat Completions Streaming Events](https://developers.openai.com/api/reference/resources/chat/subresources/completions/streaming-events/)。

### 6.5 流式事件处理的关键知识

在实际开发中，需要理解以下几个容易混淆的概念。

| 概念 | 含义 |
|---|---|
| Token | 模型内部处理和生成的基本单位 |
| Delta | 新增内容或增量变化 |
| Snapshot | 截至当前的完整内容快照 |
| Event | 具有特定语义的模型事件 |
| Network Chunk | 网络传输中的字节数据块 |

一个流式事件不一定对应一个 Token。Delta 通常需要追加到已有内容，而 Snapshot 通常需要替换当前内容。

工具调用参数也可能分多个事件返回，因此需要按照调用标识分别累积参数，在参数生成完成后再进行解析和验证。具体工具调用机制由 LM-06 负责。

### 6.6 AI 全栈系统中的流式调用

![AI 全栈应用中的模型流式调用链路](assets/04-model-apis-and-sdks/05-fullstack-streaming.svg)

*图 5　AI 全栈应用中的模型流式调用链路*

后端通常负责消费模型供应商的原始事件，并将其转换为应用内部统一的业务事件。这样可以避免前端直接依赖某个供应商的接口格式。

服务端流式传输详见 [BE-11《流式响应与实时通信》](../03-backend/11-streaming-apis.md)，前端事件消费详见 [FE-08《AI 产品交互与流式界面》](../04-frontend/08-ai-product-ui.md)。

## 7. 主流模型 SDK 与接口兼容

### 7.1 主流模型 API 对比

| 模型供应商 | Python SDK | 代表性接口 |
|---|---|---|
| OpenAI | `openai` | Responses、Chat Completions |
| Anthropic Claude | `anthropic` | Messages |
| Google Gemini | `google-genai` | Interactions、GenerateContent |
| DeepSeek | 可使用 `openai` | OpenAI 兼容接口 |
| 阿里云百炼 / 通义千问 | 可使用 OpenAI 兼容 SDK | Chat Completions 等 |
| Ollama | `ollama` 或兼容 SDK | 原生 API、OpenAI 兼容接口 |
| vLLM | 可使用 OpenAI 兼容 SDK | OpenAI 兼容服务接口 |

不同供应商的主要区别在于消息结构、响应字段、生成参数、流式事件和会话状态机制。

例如，Claude Messages API 使用内容块组织输出，而 Gemini Interactions API 使用 Interaction 对象组织交互结果。参见 [Claude Messages API](https://platform.claude.com/docs/en/api/messages/create) 和 [Gemini Interactions API](https://ai.google.dev/gemini-api/docs/interactions-overview)。

不需要逐一记忆所有 SDK 的具体方法，重点理解不同接口之间的映射关系。

### 7.2 OpenAI-Compatible API

OpenAI-Compatible API（OpenAI 兼容接口）是指模型服务实现了与 OpenAI 某些 API 相近的请求响应契约，使开发者能够使用已有的 OpenAI SDK 访问其他模型。

例如，使用 OpenAI SDK 调用 DeepSeek：

```python
import os
from openai import OpenAI

with OpenAI(
    api_key=os.environ["DEEPSEEK_API_KEY"],
    base_url="https://api.deepseek.com",
) as client:
    response = client.chat.completions.create(
        model=os.environ["DEEPSEEK_MODEL"],
        messages=[
            {
                "role": "user",
                "content": "解释数字孪生。",
            }
        ],
    )

    print(response.choices[0].message.content)
```

相比直接调用 OpenAI，主要改变 API Key、Base URL 和 Model ID。参见 [DeepSeek API](https://api-docs.deepseek.com/)。

但是，**OpenAI 兼容不等于完全兼容。**

不同供应商可能在以下方面存在差异：

- 支持的 API 端点及生成参数。
- 工具调用和结构化输出能力。
- 多模态输入格式。
- 流式事件及结束原因。
- Token 用量统计及错误处理。

因此，切换模型时不能只修改模型名称，还需要检查接口和能力是否满足业务要求。

### 7.3 模型适配层

当应用程序需要接入多个供应商时，可以使用模型适配层（Model Adapter）隔离不同 SDK 的数据结构和调用方式。

![模型适配层的基本结构](assets/04-model-apis-and-sdks/06-model-adapters.svg)

*图 6　模型适配层的基本结构*

模型适配层主要负责统一请求、响应、流式事件及错误处理方式，避免业务代码直接依赖某个供应商的 SDK 数据结构。

但统一接口也需要保留必要的能力差异，不能将工具调用、拒绝、截断和正常文本输出全部简化为一个字符串。

复杂的模型路由、自动回退、统一配额和成本管理将在 LM-11《模型网关与模型路由》中介绍。

## 8. 模型调用的工程化管理

### 8.1 常见 API 错误

| HTTP 状态码 | 常见原因 | 处理方式 |
|---|---|---|
| 400 | 参数错误、上下文超限 | 修改请求 |
| 401 | API Key 无效 | 检查认证凭据 |
| 403 | 权限不足 | 检查访问权限 |
| 404 | 模型或接口不存在 | 检查模型标识、地址 |
| 429 | 速率限制或额度不足 | 区分限流与额度问题 |
| 500 | 服务端内部错误 | 有限重试 |
| 502 / 503 / 504 | 服务异常、过载或超时 | 有限重试及故障排查 |

SDK 通常将 HTTP 错误及网络错误封装为异常类。

OpenAI SDK 中常见的异常类型包括：

| 异常类型 | 含义 |
|---|---|
| `APIConnectionError` | 网络连接错误 |
| `APITimeoutError` | 请求超时 |
| `AuthenticationError` | 认证失败 |
| `BadRequestError` | 请求参数错误 |
| `RateLimitError` | 调用受到限制 |
| `APIStatusError` | API 返回错误状态 |

开发者应结合 HTTP 状态码、具体错误类型和错误信息判断失败原因。

### 8.2 超时与重试

Timeout（超时）用于限制网络操作的等待时间，Retry（重试）用于在出现可恢复错误后重新发起请求。

例如：

```python
client = OpenAI(
    timeout=60.0,
    max_retries=2,
)
```

以上为示例配置，并非适用于所有任务的固定推荐值。OpenAI SDK 本身已经提供自动重试机制，默认对符合条件的错误最多自动重试两次。参见 [OpenAI Python SDK](https://github.com/openai/openai-python#retries)。

工程开发中需要注意：

- 网络异常、临时限流和服务过载可以进行有限重试。
- 无效密钥、错误参数和长期额度不足通常不能通过重试解决。
- 重试宜采用指数退避和随机抖动，避免大量请求同时再次提交。
- SDK 重试和应用层重试可能叠加，需要统一控制重试预算。
- 网络超时不代表模型服务一定没有执行请求或产生费用。

SDK 的连接、读取等超时配置也不一定等于整个业务任务的最长执行时间，因此复杂应用还需要设置业务级执行时间预算。

对于已经输出部分内容的流式请求，重新调用通常会产生一次新的生成过程，不能直接将新结果追加到旧结果中，否则可能造成重复内容。

### 8.3 SDK 客户端生命周期

模型 SDK 通常维护 HTTP 客户端及连接池。长期运行的 Web 服务应合理复用客户端，而不是每次业务请求都重新创建。

在 FastAPI 应用中，通常在应用生命周期内创建、复用和关闭模型客户端。

需要注意，共享 SDK 客户端不意味着共享用户会话。不同用户的历史消息和会话状态仍应独立管理。

### 8.4 API Key 与数据安全

![模型 API 的安全访问方式](assets/04-model-apis-and-sdks/07-api-key-security.svg)

*图 7　模型 API 的安全访问方式*

长期有效的供应商 API Key 应由后端管理，不应暴露在前端代码或构建产物中。

模型调用还涉及以下安全要求：

- 不将真实 API Key 写入代码或提交到 Git。
- 根据开发、测试和生产环境分别管理密钥。
- 对用户的模型调用实施认证、授权和用量限制。
- 避免未经授权将企业内部文档及敏感数据发送至外部模型。
- 根据供应商的数据保留及处理政策确定是否适合具体业务。

部分供应商提供短期、受限的临时凭据，允许客户端直接连接特定实时模型服务，这属于专门的安全接入机制。

### 8.5 调用日志与问题定位

模型调用日志应记录必要的运行信息，以便分析错误、性能及成本。

| 日志字段 | 用途 |
|---|---|
| Provider / Model | 确定供应商和模型 |
| Request ID | 追踪 API 请求 |
| Response ID | 关联模型响应 |
| Run ID | 关联应用业务任务 |
| Input / Output Tokens | 统计用量 |
| Latency | 分析调用耗时 |
| Status / Finish Reason | 判断响应状态 |
| Error Code | 定位调用失败原因 |

日志应避免直接记录密钥及不必要的敏感业务内容。

## 9. 知识自检

学习完成后，应当能够独立回答以下常见技术面试问题。

| 问题 | 核心回答要点 |
|---|---|
| API 与 SDK 有什么区别？ | 服务端接口契约与客户端封装 |
| Responses API 与 Chat Completions API 有什么区别？ | 输入输出结构、流式事件、状态管理 |
| 大模型 API 如何实现多轮对话？ | 历史消息或服务端状态关联 |
| 为什么模型用量不等于用户看到的文本长度？ | Tokenization、历史上下文、推理 Token |
| RPM 与 TPM 有什么区别？ | 请求速率与 Token 用量限制 |
| 异步调用和流式调用有什么区别？ | I/O 调度与增量数据返回 |
| 流式事件是否等于一个 Token？ | 不一定，事件具有独立语义 |
| Delta 与 Snapshot 有什么区别？ | 增量变化与完整快照 |
| 为什么 HTTP 200 不代表业务成功？ | 模型执行状态与业务校验独立 |
| 模型 API 返回 429 时怎么办？ | 判断限制类型、有限退避重试 |
| 为什么不能在前端暴露 API Key？ | 浏览器环境无法保护长期服务端密钥 |
| 如何接入多个模型供应商？ | 兼容接口、原生 SDK、模型适配层 |

## 参考资料

| 资料 | 主要内容 |
|---|---|
| [OpenAI API Documentation](https://developers.openai.com/api/docs/) | 模型 API 官方文档 |
| [OpenAI Python SDK](https://github.com/openai/openai-python) | Python SDK、异步调用、异常处理 |
| [Migrate to the Responses API](https://developers.openai.com/api/docs/guides/migrate-to-responses) | 两种生成接口的区别 |
| [Conversation State](https://developers.openai.com/api/docs/guides/conversation-state) | 多轮对话状态管理 |
| [Streaming API Responses](https://developers.openai.com/api/docs/guides/streaming-responses) | 流式事件 |
| [Rate Limits](https://developers.openai.com/api/docs/guides/rate-limits) | API 调用限制 |
| [Prompt Caching](https://developers.openai.com/api/docs/guides/prompt-caching) | 输入缓存 |
| [Claude Messages API](https://platform.claude.com/docs/en/api/messages/create) | Claude 模型接口 |
| [Gemini Interactions API](https://ai.google.dev/gemini-api/docs/interactions-overview) | Gemini 模型接口 |
| [DeepSeek API](https://api-docs.deepseek.com/) | OpenAI 兼容模型接口 |

说明：本文中的 SDK 代码示例未进行实际 API 调用验证。
