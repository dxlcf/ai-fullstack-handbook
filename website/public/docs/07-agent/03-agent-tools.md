---
read_date: null
is_read: false
mastery: null
---

# Agent 工具设计与执行

- **教程 ID：** AG-03
- **所属模块：** AI Agent、MCP 与智能体工程
- **学习优先级：** P0（核心）
- **前置知识：** [AG-01《Agent 基本原理》](01-agent-fundamentals.md)、[BE-05《RESTful API 与接口设计》](../03-backend/05-api-design.md)
- **技术路线：** Python + Pydantic + Agent 工具执行器
- **最后更新日期：** 2026-12-01

## 1. 学习目标与适用范围

工具（Tool）是 Agent 与外部环境进行交互的重要载体。大语言模型主要负责理解用户需求、分析信息和生成决策，而工具使 Agent 能够访问数据库、调用业务接口、执行算法以及操作外部系统。

在 AI 全栈开发中，工具设计不仅涉及如何让模型调用一个函数，还涉及如何将已有的软件功能封装为模型能够理解、正确选择、安全执行的能力。

本篇重点掌握以下知识：

- Agent Tool 的基本概念、组成及其与函数、API 的关系。
- 工具的职责划分、命名、描述与参数契约设计。
- 工具注册、发现与执行器的运行机制。
- 工具执行结果标准化与异常处理。
- 工具的副作用、幂等性、并发执行与安全边界。

本篇侧重应用层工具设计与执行机制。模型层的调用协议参见 [LM-06《结构化输出与 Function Calling》](../05-llm/06-structured-output-and-tool-calling.md)，不重复介绍具体模型 API、MCP 传输协议及 Agent 框架接口。

## 2. Agent Tool 的基本概念

### 2.1 什么是 Tool

Agent Tool 是向 Agent 暴露的、具有明确功能和调用契约的外部能力。Agent 可以根据任务需求选择工具、生成调用参数，并利用工具执行结果完成后续决策。

例如，在工业设备故障诊断 Agent 中，可以提供以下工具：

| 工具名称 | 功能 |
|---|---|
| `get_device_status` | 查询设备当前运行状态 |
| `query_sensor_data` | 查询历史传感器数据 |
| `detect_anomaly` | 执行异常检测算法 |
| `search_maintenance_docs` | 检索设备维修知识 |
| `generate_diagnostic_report` | 生成设备诊断报告 |
| `create_maintenance_ticket` | 创建设备维修工单 |

工具的底层实现可以是普通 Python 函数、数据库查询、HTTP API、机器学习模型、RAG 检索服务，或者通过 MCP 接入的外部服务。

**Tool 本质上是 Agent 对外部能力的一种统一抽象，而不是某一种具体的技术实现。**

### 2.2 Tool、Function、API 与 Function Calling 的区别

| 概念 | 含义 | 主要职责 |
|---|---|---|
| Function | 编程语言中的函数 | 执行具体程序逻辑 |
| API | 软件组件之间的交互接口 | 提供标准化访问方式 |
| Tool | 面向 Agent 的能力封装 | 使模型理解和使用外部能力 |
| Function Calling | 模型生成结构化调用请求的机制 | 连接模型决策与程序执行 |
| Tool Executor | 工具执行器 | 验证、调度并实际执行工具 |
| MCP | 模型上下文协议 | 标准化外部工具等能力的接入 |

例如，一个后端系统已经提供了查询设备状态的 REST API。开发者可以在此基础上封装一个 `get_device_status` 工具，向模型提供工具描述和参数定义，由执行器负责调用实际 API。

因此，Agent Tool 通常不需要重新实现已有业务逻辑，而是通过封装或适配复用已有系统能力。

![图 1　Agent Tool 与底层业务能力的关系](assets/03-agent-tools/01-tool-abstraction.svg)

*图 1　Agent Tool 与底层业务能力的关系*

### 2.3 工具的基本组成

从工程角度看，一个完整的 Agent Tool 通常包含三个部分。

| 组成部分 | 主要内容 | 面向对象 |
|---|---|---|
| 工具定义（Definition） | 名称、描述、输入参数 Schema | LLM |
| 执行实现（Implementation） | Python 函数、API 客户端或其他业务逻辑 | 执行器 |
| 运行配置（Runtime Configuration） | 权限要求、超时、重试策略、副作用类型等 | Agent 运行时 |

其中，工具定义告诉模型可以做什么，执行实现决定如何完成操作，运行配置决定在什么条件下允许执行。

工具定义与实际实现应当保持一致，否则模型可能依据错误的能力描述生成不合理的调用请求。

## 3. Agent 工具设计

工具设计的核心目标，是让模型能够准确理解工具的用途，生成正确的调用参数，并让程序能够稳定地执行相应操作。

### 3.1 工具的职责划分与粒度

工具粒度（Tool Granularity）是指单个工具所封装的功能范围。

| 工具粒度 | 示例 | 特点 |
|---|---|---|
| 细粒度 | `get_device_temperature` | 功能明确，组合灵活，但可能增加调用次数 |
| 中等粒度 | `get_device_status` | 封装相关业务操作，兼顾灵活性与效率 |
| 粗粒度 | `diagnose_device` | 减少调用次数，但降低 Agent 对中间过程的控制能力 |

工具粒度并非越细越好。对于始终需要连续执行的固定业务逻辑，可以在工具内部完成；对于需要根据中间结果动态决策的操作，则适合拆分为多个工具。

例如，数据库连接、SQL 执行和连接释放属于确定性程序逻辑，不需要分别设计成三个 Agent Tool。设备数据查询与故障诊断算法则可以设计为两个独立工具，由 Agent 根据实际情况决定是否执行诊断。

**确定性逻辑交给程序，具有不确定性的决策交给 Agent。**

### 3.2 工具命名与描述

模型主要依据工具名称、描述和参数定义判断何时调用工具，因此工具描述直接影响工具选择的准确性。

工具名称通常采用 `snake_case` 风格，并使用明确的动词与业务对象。

| 不推荐的命名 | 推荐的命名 |
|---|---|
| `query` | `query_sensor_data` |
| `search` | `search_maintenance_docs` |
| `process` | `detect_vibration_anomaly` |
| `update` | `update_maintenance_ticket` |
| `run` | `run_process_simulation` |

工具描述应当说明工具的功能、适用场景、使用限制、参数含义以及返回结果。

例如，不推荐使用过于简单的描述：

```text
查询设备数据。
```

更合理的描述是：

```text
查询指定设备在最近一段时间内的历史传感器数据，
适用于设备运行分析与故障诊断。
返回采样时间、测量数值及测量单位。
不用于获取实时设备状态，也不会修改设备参数。
```

OpenAI 和 Anthropic 的官方文档均强调，清晰的工具名称、描述和参数说明是提高工具调用质量的重要手段。参见 [OpenAI — Function Calling](https://developers.openai.com/api/docs/guides/function-calling) 和 [Anthropic — Define Tools](https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools)。

### 3.3 参数契约设计

参数契约（Input Contract）规定工具接受哪些输入，以及这些输入必须满足什么条件。

一个良好的参数契约应当明确数据类型、必填字段、可选字段、默认值、取值范围、枚举值及业务含义。

以设备传感器数据查询工具为例，使用 Pydantic v2 定义参数：

```python
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field


class SensorQueryInput(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    device_id: str = Field(
        min_length=1,
        description="设备唯一标识，例如 M001"
    )

    sensor_type: Literal[
        "temperature",
        "vibration",
        "pressure"
    ] = Field(description="传感器类型")

    hours: int = Field(
        ge=1,
        le=168,
        description="查询最近多少小时的数据"
    )
```

通过以下方法可以生成 JSON Schema：

```python
schema = SensorQueryInput.model_json_schema()
```

生成的 Schema 可经过适配后提供给模型，作为工具定义的一部分；同一个 Pydantic 模型也可以在实际执行前用于参数验证。

参数设计需要特别注意以下问题：

- 使用枚举值代替任意字符串，减少无效输入。
- 对查询范围、返回数量等参数设置合理限制。
- 明确时间、长度、温度等物理量的单位。
- 避免让模型填写程序已经掌握的信息。
- 用户身份、租户 ID、访问令牌等可信运行信息应由后端注入，而不是由模型生成。

需要注意，Pydantic 生成的 JSON Schema 不一定直接满足所有模型供应商的工具定义要求，实际接入时需要进行适配。模型侧的严格 Schema 约束也不能代替执行端的验证。

Pydantic 的具体机制参见 [BE-06《Pydantic 与数据验证》](../03-backend/06-pydantic.md)。

## 4. 工具注册与管理

### 4.1 Tool Registry：工具注册表

工具注册表（Tool Registry）用于集中管理 Agent 可以使用的工具，以及工具定义与实际执行函数之间的映射关系。

在不使用 Agent 框架的情况下，可以通过 Python 字典实现最基本的工具注册机制：

```python
TOOLS = {
    "get_device_status": {
        "description": "查询设备当前运行状态",
        "input_model": DeviceStatusInput,
        "handler": get_device_status,
        "timeout": 5,
        "side_effect": "read"
    },
    "query_sensor_data": {
        "description": "查询历史传感器数据",
        "input_model": SensorQueryInput,
        "handler": query_sensor_data,
        "timeout": 10,
        "side_effect": "read"
    }
}
```

上述代码为结构示例，其中 `handler` 指向已经实现的业务函数，`input_model` 指向参数验证模型，`timeout` 表示执行超时配置，单位为秒。

工具注册表通常承担以下职责：

| 职责 | 说明 |
|---|---|
| 工具注册 | 保存工具定义、实现及运行配置 |
| 工具发现 | 获取当前系统支持的工具 |
| 工具查找 | 根据工具名称定位实际执行函数 |
| Schema 管理 | 生成提供给模型的参数契约 |
| 工具过滤 | 根据用户、任务及运行状态筛选工具 |
| 版本管理 | 管理工具接口与契约的兼容性 |

工具注册表是应用层的一种设计方式，并非所有 Agent 框架都必须具有一个名为 Tool Registry 的独立组件。

### 4.2 静态注册与动态工具选择

静态注册是指在应用启动或 Agent 初始化时确定可用工具，适合工具数量较少、业务范围固定的系统。

动态工具选择（Dynamic Tool Selection）则是在运行过程中，根据任务类型、用户权限、业务场景和当前状态调整提供给模型的工具集合。

![图 2　动态工具选择机制](assets/03-agent-tools/02-dynamic-tool-selection.svg)

*图 2　动态工具选择机制*

动态工具选择具有三个主要作用：减少模型需要理解的工具数量，降低工具定义所占用的上下文开销，以及缩小当前任务可以访问的能力范围。对于规模较大的工具集合，还可以采用分类、语义检索或分阶段加载等方式发现相关工具。

LangChain 等 Agent 框架也支持根据运行上下文动态调整工具集合。参见 [LangChain — Tools](https://docs.langchain.com/oss/python/langchain/tools)。

但是，工具筛选并不能代替执行端的权限验证。

## 5. Tool Executor：工具执行器

### 5.1 工具执行流程

工具执行器是负责将模型生成的调用请求转化为实际程序操作的组件，也是连接 Agent 决策层与业务执行层的关键环节。

![图 3　工具执行器的基本运行流程](assets/03-agent-tools/03-tool-execution-flow.svg)

*图 3　工具执行器的基本运行流程*

工具执行器不应该直接信任模型生成的工具名称和参数，而应当将它们视为需要验证的调用请求。

### 5.2 工具执行器的基本实现逻辑

以下是与具体模型供应商及 Agent 框架无关的执行器伪代码：

```python
def execute_tool(call, context):
    try:
        # 查找已注册的工具
        tool = registry.get(call.name)

        if tool is None:
            return failure("TOOL_NOT_FOUND")

        # 验证模型生成的参数
        args = tool.input_model.model_validate(
            call.arguments
        )

        # 验证可信运行上下文与操作条件
        authorize(context, tool, args)
        validate_business_rules(tool, args, context)

        # 执行实际业务逻辑
        result = run_with_policy(
            tool,
            args,
            context
        )

        # 验证并标准化返回结果
        return normalize_result(tool, result)

    except Exception as exc:
        return normalize_error(exc)
```

其中，`run_with_policy()` 代表具有超时、副作用控制及必要重试策略的执行逻辑，`normalize_result()` 和 `normalize_error()` 分别负责标准化结果和异常。

实际系统还需要保留调用标识，将执行结果与相应的模型调用请求关联起来，并记录必要的执行轨迹。

通过这种设计，模型调用逻辑、工具管理逻辑和具体业务实现可以相互分离。

## 6. 工具结果标准化与异常处理

### 6.1 输出契约设计

输出契约（Output Contract）规定工具返回的数据结构及其语义。

工具返回结果不仅要满足程序处理需求，还需要便于模型理解。对于业务工具，建议采用统一的结构化结果格式。

例如，设备状态查询成功后返回：

```json
{
  "ok": true,
  "data": {
    "device_id": "M001",
    "temperature": 78.5,
    "temperature_unit": "°C",
    "status": "running",
    "timestamp": "2026-12-01T10:00:00+08:00"
  }
}
```

执行失败时返回：

```json
{
  "ok": false,
  "error": {
    "code": "DEVICE_NOT_FOUND",
    "message": "指定设备不存在，请检查设备编号",
    "retryable": false
  }
}
```

这种结果结构是应用层的设计约定，并非模型 API 或 MCP 强制要求的统一标准。

工具输出应尽量具有明确的字段语义。对于查询类工具，可以根据需要附带数据来源、采样时间、物理单位、分页信息及数据完整性说明；对于算法工具，可以附带模型版本、计算条件和置信度等信息。

同时，应避免直接向模型返回完整数据库表、大量原始时序数据、异常堆栈或敏感信息。对于大型结果，可以返回摘要、统计值、分页结果或受控的数据资源标识。

### 6.2 工具异常分类

不同类型的工具异常应该采用不同的处理策略，而不是统一交给模型重新尝试。

| 异常类型 | 示例 | 处理策略 |
|---|---|---|
| 工具不存在 | 模型选择了未注册工具 | 返回错误，重新选择 |
| 参数错误 | 缺少字段、超出取值范围 | 修正参数或补充信息 |
| 业务错误 | 设备不存在、数据缺失 | 返回明确的业务原因 |
| 权限错误 | 用户无权访问目标资源 | 拒绝执行 |
| 临时服务异常 | 网络故障、服务暂不可用 | 满足安全条件时有限重试 |
| 执行结果未知 | 写入请求超时，无法确认是否成功 | 查询实际执行状态 |
| 程序内部异常 | 代码缺陷、返回结构异常 | 记录日志并报告失败 |

其中，错误代码主要用于程序判断，错误描述主要用于模型理解和用户反馈，`retryable` 表示执行策略是否允许考虑重试，而不是要求模型无条件重新调用。

对于不可恢复的错误，应当停止相应操作，而不是让 Agent 陷入反复调用同一个工具的循环。

### 6.3 超时与重试

每个可能长时间运行的工具都应当具有明确的超时和资源限制。对于网络请求等临时异常，可以在满足幂等性等条件时采用有限次数重试与退避策略。

需要区分两种情况：

- **执行器重试：** 参数不变，对临时性异常重新发起操作。
- **Agent 重新决策：** 根据错误原因修改参数、选择其他工具或调整任务方案。

前者属于程序层的可靠性机制，后者属于 Agent 层的决策机制。二者不加区分可能导致多层重复重试，增加延迟与成本。

## 7. 工具副作用与执行可靠性

### 7.1 只读工具与写入工具

副作用（Side Effect）是指函数执行过程中，除了返回结果之外，对外部状态产生的影响，例如修改数据库、创建文件、发送消息或改变设备运行参数。

根据业务影响，可以将工具划分为以下类型：

| 工具类型 | 示例 | 主要特点 |
|---|---|---|
| 只读工具 | 查询设备数据、检索知识库 | 不修改目标业务状态 |
| 计算工具 | 异常检测、统计分析、仿真计算 | 主要消耗计算资源 |
| 写入工具 | 创建工单、更新记录、保存报告 | 改变外部业务状态 |
| 高风险操作工具 | 删除业务数据、修改生产参数 | 可能产生严重或不可逆影响 |

高风险操作工具通常是写入工具中的特殊类别，需要更严格的执行条件。

只读工具也并非没有风险，它仍可能涉及敏感数据泄露、访问成本及外部服务负载。

### 7.2 幂等性与重复执行

幂等性（Idempotency）是指相同操作重复执行时，其预期业务效果与执行一次相同。

例如，Agent 调用 `create_maintenance_ticket` 创建维修工单，服务器已经完成写入，但返回响应时发生网络超时。如果 Agent 直接再次调用该工具，就可能重复创建工单。

![图 4　基于幂等键避免工具重复产生副作用](assets/03-agent-tools/04-idempotency.svg)

*图 4　基于幂等键避免工具重复产生副作用*

一种常见解决方式是为同一次逻辑业务操作生成稳定的幂等键（Idempotency Key）。业务服务通过原子去重机制识别重复请求，避免重复写入。

需要注意：

- 模型的工具调用标识不一定等同于业务幂等键。
- Agent 重新规划后，即使产生了新的调用标识，也可能仍然是在执行同一次业务操作。
- 请求超时不意味着操作没有成功。
- 仅生成幂等键而没有服务端去重机制，不能真正保证幂等性。

接口幂等语义参见 [BE-05《RESTful API 与接口设计》](../03-backend/05-api-design.md)。

### 7.3 串行、并行与异步执行

工具执行方式应根据数据依赖、资源冲突和业务耗时进行选择。

| 执行方式 | 适用场景 |
|---|---|
| 串行执行 | 后一个工具依赖前一个工具的结果 |
| 并行执行 | 多个工具之间不存在依赖及资源冲突 |
| 异步 I/O | 网络请求、数据库查询等等待型任务 |
| 后台任务 | 长时间仿真、批量数据处理、报告生成 |

例如，设备状态查询和维修知识检索通常可以并行执行，而故障诊断算法需要先获取设备传感器数据，因此存在执行依赖。

对于耗时较长的工具，可以先提交后台任务并返回任务 ID，再通过状态查询接口获取结果。此时必须区分任务已受理、运行中和实际完成，不能将成功提交任务误认为任务已经执行成功。

具体的并发与编排机制参见 [AG-02《任务规划与工作流编排》](02-planning-and-workflows.md) 和 [BE-10《异步任务与消息队列》](../03-backend/10-background-jobs.md)。

## 8. 工具安全与执行边界

Agent 工具与普通后端接口的一个重要区别是，调用决策及部分输入参数由具有非确定性的大语言模型生成。因此，工具执行器必须建立明确的信任边界。

**模型可以提出操作请求，但不能自行授予操作权限。**

| 安全原则 | 工程措施 |
|---|---|
| 最小权限 | 只提供完成当前任务所需的能力 |
| 参数验证 | 检查模型生成的全部输入 |
| 身份与授权 | 使用后端可信身份进行权限判断 |
| 数据隔离 | 防止跨用户、跨租户访问数据 |
| 执行环境隔离 | 限制代码、文件及网络工具的访问范围 |
| 人工审批 | 对高风险写入操作增加确认环节 |
| 审计记录 | 记录工具调用、执行状态和实际操作结果 |

在工业 AI 场景中，设备数据查询、算法分析与实际设备控制应当具有不同的权限边界。Agent 可以辅助分析并提出控制建议，但涉及生产参数修改、设备启停等操作时，必须受到确定性安全规则与必要的人工审批约束。

此外，工具返回的网页、文档和数据库文本也可能包含恶意指令。这些内容应当被视为外部数据，而不是能够改变 Agent 权限或系统规则的可信指令。

更完整的安全机制在 [EN-04《AI 应用安全》](../08-engineering/04-ai-security.md)和 [AG-07《Agent Harness 与人机协同》](07-agent-harness.md)中介绍。

## 9. 工具在 AI 全栈系统中的应用

在 AI 全栈开发中，Agent 工具通常位于后端 Agent 服务与具体业务服务之间。

![图 5　Agent 工具在 AI 全栈系统中的架构位置](assets/03-agent-tools/05-tool-system-architecture.svg)

*图 5　Agent 工具在 AI 全栈系统中的架构位置*

对于具体业务能力，可以根据执行需求选择不同的接入方式。

| 接入方式 | 适用场景 |
|---|---|
| 本地 Python 函数 | 轻量计算、数据转换、简单业务逻辑 |
| HTTP API | 独立部署的算法服务、已有企业业务系统 |
| MCP Tool | 需要标准化接入、跨 Agent 应用复用的外部能力 |
| 后台任务服务 | 耗时较长、需要独立调度的业务操作 |

这些方式并不互斥。例如，一个 MCP Tool 的底层实现仍然可以是 Python 函数或者 HTTP API。

在开发过程中，还应对工具本身进行单元测试、参数契约测试和集成测试，并记录工具调用耗时、错误代码、调用标识及执行状态。这样才能区分问题究竟来自模型选择错误、参数生成错误，还是实际业务服务执行失败。

对于工业 AI 应用，设备故障诊断、质量预测、生产调度、数字孪生和仿真计算等已有算法，都可以通过工具封装转化为 Agent 可使用的业务能力，而不需要重新训练一个具备全部专业能力的大语言模型。

## 10. 知识自检

学习完成后，应当能够独立解释以下问题。

| 问题 | 核心知识点 |
|---|---|
| Agent Tool 与普通 Python 函数有什么区别？ | 能力抽象、工具定义、参数契约 |
| Function Calling 与 Tool Executor 有什么区别？ | 模型决策与程序执行分离 |
| 如何设计一个高质量的 Agent Tool？ | 职责粒度、名称、描述、输入输出契约 |
| Tool Registry 有什么作用？ | 工具注册、查找、管理与筛选 |
| 为什么需要动态工具选择？ | 上下文开销、选择准确性、能力范围 |
| 为什么模型生成的参数仍然需要验证？ | 数据合法性、业务有效性、授权 |
| 如何处理工具执行失败？ | 错误分类、重试、重新决策 |
| 如何避免 Agent 重复创建工单？ | 副作用、幂等键、服务端去重 |
| 多个工具在什么条件下可以并行执行？ | 数据依赖、资源冲突、并发安全 |
| 如何防止 Agent 越权操作？ | 可信运行上下文、权限验证、人工审批 |

## 参考资料

官方资料查阅日期：2026 年 12 月 1 日。

1. [OpenAI — Function Calling](https://developers.openai.com/api/docs/guides/function-calling)
2. [Anthropic — Define Tools](https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools)
3. [LangChain — Tools](https://docs.langchain.com/oss/python/langchain/tools)
4. [Pydantic — Strict Mode](https://docs.pydantic.dev/latest/concepts/strict_mode/)
