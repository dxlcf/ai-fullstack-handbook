---
read_date: null
is_read: false
mastery: null
---

# 结构化输出与 Function Calling

- **教程 ID：** LM-06
- **所属模块：** 大模型与 LLM 应用开发
- **学习优先级：** P0（核心）
- **前置知识：** [LM-04《模型 API 与 SDK》](04-model-apis-and-sdks.md)、[BE-06《Pydantic 与数据验证》](../03-backend/06-pydantic.md)
- **技术路线：** Python + 原生模型 SDK + Pydantic v2
- **官方资料查阅日期：** 2026-12-01
- **最后更新日期：** 2026-12-01

## 1. 学习目标与适用范围

大语言模型默认以自然语言的形式生成内容，但在实际软件系统中，模型的输出往往需要被程序解析、存储、展示或者用于触发业务操作。因此，仅仅让模型能够回答问题，并不足以满足 AI 应用开发的需求。

结构化输出（Structured Output）和函数调用（Function Calling）是连接大语言模型与传统软件系统的两项核心技术，也是构建 RAG、Agent 和 AI Copilot 的重要基础。

学习完成后，应当能够：

- 理解普通文本输出、JSON Mode 和 Structured Output 的区别。
- 使用 JSON Schema 和 Pydantic 定义模型输出契约。
- 理解 Function Calling 的工具定义、调用请求、实际执行和结果回传机制。
- 理解模型输出约束、运行时验证和业务验证之间的区别。
- 处理结构化输出与工具调用过程中的常见异常。

本篇重点介绍模型层的输出约束与工具调用协议，不展开 Agent 循环、工具权限管理、MCP 和工作流编排框架。

## 2. 核心概念

### 2.1 为什么需要结构化输出

假设正在开发一个工业设备故障分析系统，用户输入：

> 设备 M001 出现异常振动，轴承温度升高。

如果直接调用大语言模型，可能得到以下自然语言结果：

> 设备 M001 可能存在轴承磨损问题，建议尽快检查轴承及润滑系统。

这种结果适合人类阅读，却不便于程序直接处理。例如，后端程序需要提取设备编号、故障类型和建议措施，前端需要根据故障等级展示不同样式的告警信息。

如果要求模型返回结构化数据，则可以得到：

```json
{
  "device_id": "M001",
  "suspected_fault": "轴承磨损",
  "severity": "warning",
  "recommendation": "检查轴承及润滑系统"
}
```

此时，后端可以直接读取各个字段、写入数据库或者生成业务响应，前端也可以根据字段渲染不同的 UI 组件。

**结构化输出的核心价值，是将面向人类的自然语言生成转化为面向程序的数据生成。**

### 2.2 为什么需要 Function Calling

大语言模型本身不具备直接访问业务数据库、实时传感器、企业内部系统或执行任意 Python 函数的能力。

例如，用户询问：

> 设备 M001 当前的轴承温度是多少？

模型仅凭自身参数中的知识，无法得知设备当前的实时温度。但应用程序可能已经提供了一个查询函数：

```python
get_device_temperature(device_id="M001")
```

通过 Function Calling，模型可以生成一个结构化的函数调用请求，由应用程序执行相应函数，再将查询结果提供给模型，使模型基于真实数据回答问题。

**Function Calling 的核心价值，是让模型能够通过应用程序提供的工具获取外部信息或间接执行操作。**

### 2.3 两者的区别与联系

| 对比维度 | Structured Output | Function Calling |
|---|---|---|
| 中文名称 | 结构化输出 | 函数调用 |
| 核心目标 | 生成符合约定的数据 | 请求调用外部函数 |
| 主要输出 | 结构化业务数据 | 函数名称与调用参数 |
| 是否需要执行外部函数 | 不需要 | 通常需要 |
| JSON Schema 的用途 | 约束响应结构 | 约束函数参数 |
| 典型场景 | 信息提取、文本分类、报告生成 | 数据库查询、API 调用、算法执行 |

二者并不是相互替代的技术。Function Calling 可以用于获取外部数据，Structured Output 则可以用于组织最终业务结果。在一个完整的 AI 应用中，两者经常结合使用。

## 3. Structured Output：结构化输出

### 3.1 三种模型输出方式

在实际开发中，模型的输出方式可以分为三个层次。

| 输出方式 | 实现机制 | JSON 格式约束 | Schema 约束 |
|---|---|---|---|
| Prompt 约束 | 在提示词中要求模型返回 JSON | 无保证 | 无保证 |
| JSON Mode | 通过模型 API 启用 JSON 模式 | 支持 | 不支持 |
| Structured Output | 通过模型 API 提供 JSON Schema | 支持 | 支持 |

**（1）Prompt 约束**

在提示词中明确要求模型返回指定格式，例如：

```text
请分析设备故障，并以 JSON 格式返回结果，
包含 device_id、suspected_fault 和 severity 字段。
不要输出其他内容。
```

这种方式简单、通用，但模型仍可能输出 Markdown 代码围栏、额外解释、缺失字段或者错误的数据类型。

**（2）JSON Mode**

JSON Mode 是部分模型 API 提供的 JSON 生成模式，能够约束正常完成的输出符合 JSON 语法，但不能保证字段名称、字段类型和业务结构符合预期。

例如，以下两个结果都是合法的 JSON：

```json
{"severity": "warning"}
```

```json
{"level": 2}
```

对于业务程序而言，两者却具有完全不同的数据结构。

**（3）Structured Output**

Structured Output 通过预先定义的数据结构约束模型生成，使正常完成且未被拒绝的输出符合受支持的 JSON Schema。

在模型支持的情况下，需要程序自动消费的业务数据应优先采用 Structured Output，而不是仅依赖提示词或 JSON Mode。参见 [OpenAI — Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs)。

### 3.2 JSON Schema

JSON Schema 是描述和验证 JSON 数据结构的标准，也是结构化输出与函数参数定义的重要基础。

以设备故障分析结果为例：

```json
{
  "type": "object",
  "properties": {
    "device_id": {
      "type": "string"
    },
    "suspected_fault": {
      "type": ["string", "null"]
    },
    "severity": {
      "type": "string",
      "enum": ["normal", "warning", "critical", "unknown"]
    },
    "recommendation": {
      "type": "string"
    }
  },
  "required": [
    "device_id",
    "suspected_fault",
    "severity",
    "recommendation"
  ],
  "additionalProperties": false
}
```

常见的 JSON Schema 关键字如下：

| 关键字 | 作用 |
|---|---|
| `type` | 指定数据类型 |
| `properties` | 定义对象的属性 |
| `required` | 指定必须存在的字段 |
| `enum` | 限制允许的取值 |
| `items` | 定义数组元素的结构 |
| `minimum` / `maximum` | 限制数值范围 |
| `description` | 描述字段的含义 |
| `additionalProperties` | 是否允许额外属性 |
| `$ref` | 引用其他 Schema 定义 |

需要区分 JSON 数据与 JSON Schema：前者是具体的数据实例，后者是对数据结构及约束的描述。

此外，JSON Schema 标准支持的全部关键字，不一定都受到模型 API 的支持。设计 Schema 时，应检查具体模型及供应商的能力限制。

### 3.3 结构化输出的实现原理

普通大语言模型采用自回归方式逐步生成 Token，生成过程由模型预测的概率分布和解码策略决定。

结构化输出的一种典型实现方式是**约束解码（Constrained Decoding）**，即在生成过程中根据指定的 Schema 限制允许生成的 Token。

![基于约束解码的结构化输出原理](assets/06-structured-output-and-tool-calling/01-constrained-decoding.svg)

*图 1　基于约束解码的结构化输出原理*

例如，当模型生成 `severity` 字段的值时，Schema 将其限制在 `normal`、`warning`、`critical` 和 `unknown` 等允许的取值范围内。

具体约束解码算法因模型供应商和推理框架而异，应用开发人员不必深入研究其底层实现。

需要特别注意：**约束解码能够提高输出结构的可靠性，但无法保证生成内容在语义上正确。** 模型仍然可能给出错误的故障判断。

### 3.4 使用 Pydantic 实现结构化输出

在 Python 应用开发中，通常使用 Pydantic 定义数据模型，由 SDK 生成对应的 JSON Schema，并将模型返回结果解析为 Python 对象。

以 OpenAI Responses API 为例：

```python
from typing import Literal
from openai import OpenAI
from pydantic import BaseModel, ConfigDict

client = OpenAI()


class FaultAnalysis(BaseModel):
    model_config = ConfigDict(extra="forbid")

    device_id: str
    suspected_fault: str | None
    severity: Literal["normal", "warning", "critical", "unknown"]
    recommendation: str


response = client.responses.parse(
    model="gpt-5.6",
    input=[
        {
            "role": "system",
            "content": (
                "分析设备故障描述。"
                "证据不足时不要编造故障原因。"
            )
        },
        {
            "role": "user",
            "content": "设备M001出现异常振动，轴承温度升高。"
        }
    ],
    text_format=FaultAnalysis
)

if response.status == "completed" and response.output_parsed is not None:
    result = response.output_parsed
    print(result.severity)
    print(result.model_dump())
else:
    print("未获得有效的结构化结果")
```

其中：

| 对象或方法 | 作用 |
|---|---|
| `FaultAnalysis` | 定义业务数据契约 |
| `text_format` | 指定结构化输出的数据模型 |
| `responses.parse()` | 调用模型并解析结构化结果 |
| `output_parsed` | 获取解析后的 Pydantic 对象 |
| `model_dump()` | 将对象转换为 Python 字典 |
| `model_json_schema()` | 获取数据模型对应的 JSON Schema |

这种方式减少了手工编写 Schema、解析 JSON 和转换数据对象的工作。Pydantic 的详细机制参见 [BE-06《Pydantic 与数据验证》](../03-backend/06-pydantic.md)。

如果不使用 Pydantic，也可以直接通过 Responses API 的 `text.format` 参数传入 JSON Schema。参见 [OpenAI — Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs) 与 [Responses API Reference](https://developers.openai.com/api/reference/python/resources/responses/methods/create)。

### 3.5 严格模式与 Schema 设计

OpenAI 的 Structured Outputs 支持严格模式（Strict Mode），通过 `strict: true` 启用严格的 Schema 约束。

其常见要求包括：对象不允许额外字段，所有属性声明为必填字段，并使用 API 支持的 JSON Schema 子集。

在这种模式下，如果某个字段可能没有有效值，可以通过 `null` 表示：

```json
{
  "suspected_fault": {
    "type": ["string", "null"]
  }
}
```

在 Pydantic v2 中，对应的定义为：

```python
suspected_fault: str | None
```

这表示字段必须存在，但允许其值为空。

实际设计 Schema 时，应尽量保持结构简单、字段语义明确，并允许表达未知、信息不足等状态，避免迫使模型填充没有事实依据的数据。

## 4. Function Calling：函数调用

### 4.1 基本概念

Function Calling 是模型根据用户请求及可用函数的描述，生成函数调用请求的机制。

Tool Calling（工具调用）通常是更广泛的概念，既可以包含自定义函数调用，也可以包含模型平台提供的搜索、代码执行等内置工具。具体术语因供应商而异。

本篇主要讨论由应用程序定义和执行的自定义函数。

一个重要的理解是：**模型负责提出调用请求，应用程序负责实际执行函数。**

模型并不会因为开发者提供了 Python 函数定义，就自动获得 Python 运行环境或数据库访问能力。

### 4.2 Function Calling 的完整流程

![Function Calling 调用时序](assets/06-structured-output-and-tool-calling/02-function-calling-sequence.svg)

*图 2　Function Calling 调用时序*

整个过程可以概括为三个阶段：

第一阶段，应用程序将用户请求和可用工具定义发送给模型，模型判断是否需要调用工具，并生成函数名称及参数。

第二阶段，应用程序接收调用请求，验证参数并执行对应函数，获取真实的执行结果。

第三阶段，应用程序将工具执行结果回传给模型，模型根据结果生成最终回答，或者在允许继续调用工具时提出新的调用请求。

一次完整的函数调用交互通常需要至少两次模型请求：第一次生成调用请求，第二次根据工具结果生成响应。

### 4.3 工具定义（Tool Definition）

模型要能够调用函数，首先需要知道有哪些函数可用，以及各个函数的用途和参数要求。

以查询设备温度为例，OpenAI Responses API 的工具定义如下：

```python
tools = [
    {
        "type": "function",
        "name": "get_device_temperature",
        "description": "查询指定设备当前的轴承温度",
        "parameters": {
            "type": "object",
            "properties": {
                "device_id": {
                    "type": "string",
                    "description": "设备唯一编号，例如 M001"
                }
            },
            "required": ["device_id"],
            "additionalProperties": False
        },
        "strict": True
    }
]
```

工具定义主要包括以下部分：

| 字段 | 作用 |
|---|---|
| `type` | 工具类型 |
| `name` | 函数名称 |
| `description` | 函数的用途，帮助模型选择工具 |
| `parameters` | 函数参数的 JSON Schema |
| `strict` | 是否启用严格参数约束 |

工具定义本质上是提供给模型的函数接口描述，而不是函数的具体实现。

### 4.4 函数调用请求（Function Call）

当用户询问设备 M001 的当前温度时，模型可能返回如下调用请求（简化表示）：

```json
{
  "type": "function_call",
  "id": "fc_001",
  "call_id": "call_001",
  "name": "get_device_temperature",
  "arguments": "{\"device_id\":\"M001\"}"
}
```

其中，`arguments` 是 JSON 字符串，需要在执行前进行解析和验证。

`call_id` 用于关联本次函数调用与后续执行结果。当模型在一次响应中请求多个函数调用时，应用程序需要通过对应的 `call_id` 正确匹配结果。

此时，模型只是生成了调用请求，尚未获得设备温度。

### 4.5 函数执行与结果回传

应用程序接收到请求后，需要完成参数验证、函数匹配和实际执行。

假设查询函数返回：

```json
{
  "device_id": "M001",
  "temperature": 78.5,
  "unit": "celsius"
}
```

应用程序需要将结果转换为模型 API 所要求的工具结果格式：

```json
{
  "type": "function_call_output",
  "call_id": "call_001",
  "output": "{\"device_id\":\"M001\",\"temperature\":78.5,\"unit\":\"celsius\"}"
}
```

模型接收到工具结果后，便可以生成基于该查询结果的回答：

> 设备 M001 当前的轴承温度为 78.5°C。

这是 Function Calling 与普通文本生成的主要区别：模型可以利用外部程序实际获取的数据，而不必完全依赖自身参数中的知识。

### 4.6 基于原生 SDK 的完整调用示例

以下代码使用前面定义的 `tools`，展示一次工具调用和结果回传过程。设备数据为模拟数据。

```python
import json

from openai import OpenAI
from pydantic import BaseModel, ConfigDict, ValidationError

client = OpenAI()
model = "gpt-5.6"


class TemperatureArgs(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    device_id: str


def get_device_temperature(device_id: str) -> dict:
    # 模拟设备数据，实际项目中可查询数据库或调用 API
    if device_id != "M001":
        return {
            "ok": False,
            "error": "DEVICE_NOT_FOUND"
        }

    return {
        "ok": True,
        "device_id": device_id,
        "temperature": 78.5,
        "unit": "celsius"
    }


# 1. 发送用户请求及工具定义
history = [
    {
        "role": "user",
        "content": "查询设备M001当前的轴承温度"
    }
]

response = client.responses.create(
    model=model,
    input=history,
    tools=tools,
    tool_choice="auto",
    parallel_tool_calls=False
)

if response.status != "completed":
    raise RuntimeError("模型响应未正常完成")

# 2. 保留模型响应，包括函数调用项及其他上下文项
history.extend(response.output)

calls = [
    item for item in response.output
    if item.type == "function_call"
]

# 3. 验证参数并执行函数
for call in calls:
    if call.name != "get_device_temperature":
        result = {"ok": False, "error": "UNKNOWN_TOOL"}
    else:
        try:
            args = TemperatureArgs.model_validate_json(
                call.arguments
            )
            result = get_device_temperature(**args.model_dump())
        except ValidationError:
            result = {"ok": False, "error": "INVALID_ARGUMENTS"}

    # 4. 构造工具执行结果
    history.append({
        "type": "function_call_output",
        "call_id": call.call_id,
        "output": json.dumps(result, ensure_ascii=False)
    })

# 5. 将工具结果回传给模型
if calls:
    final_response = client.responses.create(
        model=model,
        input=history,
        tools=tools,
        tool_choice="none"
    )
else:
    final_response = response

print(final_response.output_text)
```

该示例展示了 Function Calling 最基本的调用协议。其中，第二次模型请求设置 `tool_choice="none"`，用于结束本次工具调用交互。

保留完整的 `response.output` 也具有重要意义：对于某些推理模型，后续请求需要同时保留之前返回的推理项，而不仅仅是函数调用请求。参见 [OpenAI — Function Calling](https://developers.openai.com/api/docs/guides/function-calling)。

多轮自主工具调用、任务终止条件和 Agent Loop 将在 AG-01《Agent 基本原理》中介绍。

### 4.7 工具选择与并行调用

模型 API 通常提供工具选择策略，用于控制模型是否调用工具。

以 OpenAI API 为例：

| 策略 | 含义 |
|---|---|
| `auto` | 由模型判断是否调用工具 |
| `none` | 禁止调用工具 |
| `required` | 要求模型至少调用一个工具 |
| 指定函数 | 强制选择某个具体函数 |

模型也可能在一次响应中请求多个函数，例如同时查询设备温度、振动幅值和运行状态。

![串行工具调用与并行工具调用](assets/06-structured-output-and-tool-calling/03-serial-and-parallel-calls.svg)

*图 3　串行工具调用与并行工具调用*

串行调用适用于存在数据依赖的任务，例如先查询设备编号，再根据设备编号查询温度。并行调用适用于多个相互独立的任务，可以通过并发执行降低等待时间。

OpenAI API 支持通过 `parallel_tool_calls=False` 限制一次模型响应最多产生一个函数调用请求。需要注意，模型同时提出多个调用请求，并不意味着应用程序已经自动并发执行这些函数。参见 [OpenAI — Function Calling](https://developers.openai.com/api/docs/guides/function-calling)。

### 4.8 不同模型 API 的接口差异

Function Calling 的核心机制相似，但不同模型 API 的消息格式和参数名称并不完全一致。

以 OpenAI 的两种 API 为例：

| 对比维度 | Responses API | Chat Completions API |
|---|---|---|
| 结构化输出配置 | `text.format` | `response_format` |
| Pydantic 解析接口 | `responses.parse()` | `chat.completions.parse()` |
| 工具定义 | 扁平的函数定义 | 嵌套在 `function` 字段中 |
| 调用请求 | `function_call` 输出项 | `message.tool_calls` |
| 调用关联标识 | `call_id` | `tool_call_id`（回传时） |
| 执行结果 | `function_call_output` | `role="tool"` 消息 |

此外，Anthropic Claude、Gemini、DeepSeek、通义千问等模型平台也提供各自的工具调用能力。

在开发多模型应用时，应理解通用调用机制，并通过适配层处理具体供应商的接口差异，而不是假定所有 OpenAI-Compatible API 都具有完全一致的行为。

## 5. 参数验证与输出验证

### 5.1 三层验证机制

结构化输出和函数调用虽然提高了模型结果的可靠性，但应用程序仍然需要建立完整的数据验证机制。

![模型输出的三层验证机制](assets/06-structured-output-and-tool-calling/04-validation-layers.svg)

*图 4　模型输出的三层验证机制*

| 验证层次 | 主要职责 | 示例 |
|---|---|---|
| 模型输出约束 | 保证生成结构符合约定 | `device_id` 必须是字符串 |
| 运行时数据验证 | 检查数据类型、字段和程序约束 | 温度必须是有效数值 |
| 业务语义验证 | 检查实际业务条件及事实依据 | 设备是否真实存在 |

例如，模型生成：

```json
{
  "device_id": "M999"
}
```

该数据完全可能符合 JSON Schema，并通过 Pydantic 验证，但设备 M999 并不一定存在于数据库中。

因此，**格式正确不等于业务正确，业务数据有效也不等于模型结论真实。**

### 5.2 工具执行结果验证

除了验证模型生成的函数参数，还需要验证外部工具返回的结果。

例如，设备温度查询接口可能出现以下情况：

- 查询成功并返回有效温度。
- 设备不存在。
- 传感器数据缺失。
- 外部接口超时。
- 返回的数据类型或结构异常。

建议应用程序使用明确的结果结构区分成功与失败。

成功结果：

```json
{
  "ok": true,
  "data": {
    "device_id": "M001",
    "temperature": 78.5
  }
}
```

失败结果：

```json
{
  "ok": false,
  "error": {
    "code": "SENSOR_UNAVAILABLE",
    "message": "当前无法获取传感器数据"
  }
}
```

这种设计可以使模型正确理解工具执行失败的原因，避免将错误信息当作有效业务数据进行分析。

上述结果结构是应用层设计建议，并非 Function Calling 协议强制要求的格式。

## 6. 常见失败场景与处理方法

结构化输出与 Function Calling 都不是绝对可靠的机制。在实际开发中，需要区分模型生成失败、数据验证失败和工具执行失败。

| 失败场景 | 常见原因 | 处理方法 |
|---|---|---|
| JSON 解析失败 | 输出截断或普通文本混入 | 检查响应状态，必要时重新生成 |
| Schema 不受支持 | 使用供应商不支持的约束 | 简化或修正 Schema |
| 模型拒绝回答 | 模型安全机制 | 识别拒绝状态并正确反馈 |
| 字段语义错误 | 模型理解错误或信息不足 | 业务验证、补充信息 |
| 未调用工具 | 工具描述不明确或模型选择错误 | 优化工具描述和选择策略 |
| 选择错误工具 | 工具职责重叠 | 明确工具名称与功能边界 |
| 参数错误 | 用户信息不完整或模型误判 | 参数验证、请求补充信息 |
| 工具执行失败 | 数据不存在、接口超时等 | 返回明确的错误结果 |
| 重复执行工具 | 重试或重复处理调用请求 | 对有副作用的操作进行幂等设计 |

其中，模型拒绝回答和输出长度不足可能导致模型未能提供符合 Schema 的正常结果，因此严格模式不能替代异常处理。

对于流式模型响应，还应注意函数参数和结构化数据可能分多次增量返回。应用程序应在完整接收相应数据后再进行验证和函数执行，而不是将尚未完成的 JSON 直接交给业务程序。

模型响应状态和流式事件参见 [LM-04《模型 API 与 SDK》](04-model-apis-and-sdks.md)。

## 7. 在 AI 全栈系统中的应用

### 7.1 结构化输出的典型场景

| 应用场景 | 结构化输出内容 |
|---|---|
| 信息提取 | 合同字段、发票信息、设备参数 |
| 文本分类 | 分类标签、问题类型、告警等级 |
| 智能报告 | 报告章节、分析结论、处理建议 |
| 意图识别 | 用户意图、业务对象、任务参数 |
| AI 数据可视化 | 图表类型、字段映射、数据配置 |
| RAG 问答 | 回答内容、证据引用、相关信息 |

如果模型的输出需要交给后端程序、数据库或前端组件处理，通常适合使用结构化输出。

### 7.2 Function Calling 的典型场景

| 应用场景 | 可调用的工具 |
|---|---|
| 企业智能助手 | 查询订单、库存、客户信息 |
| RAG 系统 | 检索企业知识库 |
| 数据分析助手 | 查询数据库、执行统计分析 |
| 工业故障诊断 | 获取传感器数据、调用诊断算法 |
| 智能制造 Copilot | 查询 MES、ERP、生产计划 |
| AI Agent | 调用外部工具完成任务 |

如果任务需要获取模型自身无法提供的实时信息，或者需要调用已有的软件功能，就可以考虑 Function Calling。

对于调用目标与执行顺序已经明确的确定性任务，应用程序也可以直接调用函数，不必额外让模型进行决策。

### 7.3 两者在全栈架构中的结合

以工业设备故障分析系统为例，Function Calling 用于获取设备运行数据，Structured Output 用于生成最终的结构化分析结果。

![结构化输出与 Function Calling 在 AI 全栈架构中的应用](assets/06-structured-output-and-tool-calling/05-fullstack-architecture.svg)

*图 5　结构化输出与 Function Calling 在 AI 全栈架构中的应用*

在这一架构中，模型承担自然语言理解、工具选择和结果组织等任务，后端负责执行实际业务逻辑与验证数据，前端负责消费结构化业务数据并进行展示。

这种职责划分是 AI 全栈开发的重要设计思想：将模型的理解与生成能力，同传统软件系统可验证、可控制的执行能力结合起来。

## 8. 知识自检

以下知识点属于 AI 全栈开发和大模型应用开发岗位需要重点掌握的内容。

| 自检问题 | 应掌握的知识 |
|---|---|
| 为什么不能只通过 Prompt 要求模型输出 JSON？ | 提示词属于软约束，无法保证输出结构 |
| JSON Mode 与 Structured Output 有什么区别？ | JSON 语法约束与 Schema 结构约束 |
| JSON Schema 与 Pydantic 有什么关系？ | 数据契约描述与 Python 数据建模、验证 |
| 结构化输出为什么更加稳定？ | 约束解码及 Schema 约束 |
| Function Calling 的完整流程是什么？ | 工具定义、调用请求、验证执行、结果回传 |
| Function Calling 是否由模型直接执行函数？ | 自定义函数通常由应用程序实际执行 |
| `call_id` 有什么作用？ | 关联函数调用与执行结果 |
| 如何处理多个工具调用？ | 调用标识匹配、依赖判断、串行与并行 |
| 严格模式是否能够消除模型幻觉？ | 不能，结构正确不代表语义正确 |
| 如何处理工具执行失败？ | 明确的失败语义、错误回传及业务处理 |
| Structured Output 与 Function Calling 如何结合？ | 获取外部信息并生成标准化业务结果 |

## 参考资料

| 参考资料 | 主要内容 |
|---|---|
| [OpenAI — Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs) | 结构化输出、JSON Mode、严格模式及异常处理 |
| [OpenAI — Function Calling](https://developers.openai.com/api/docs/guides/function-calling) | 工具定义、调用协议、执行结果回传 |
| [OpenAI — Responses API Reference](https://developers.openai.com/api/reference/python/resources/responses/methods/create) | 模型接口与参数定义 |
| [OpenAI Python SDK](https://github.com/openai/openai-python) | 原生 Python SDK |
| [Understanding JSON Schema](https://json-schema.org/understanding-json-schema/) | JSON Schema 规范与数据约束 |
| [Pydantic — Models](https://docs.pydantic.dev/latest/concepts/models/) | 数据模型与运行时验证 |
| [Pydantic — JSON Schema](https://docs.pydantic.dev/latest/concepts/json_schema/) | JSON Schema 生成机制 |
