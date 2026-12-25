---
read_date: null
is_read: false
mastery: null
---

# LangGraph 有状态智能体

- **教程 ID：** AG-06
- **所属模块：** AI Agent、MCP 与智能体工程
- **学习优先级：** P0（核心）
- **前置知识：** [AG-04《状态、检查点与记忆》](04-state-and-memory.md)、[AG-05《LangChain 组件与抽象》](05-langchain.md)、[AG-07《Agent Harness 与人机协同》](07-agent-harness.md)
- **适用版本：** LangGraph Python 1.2.24
- **官方资料查阅日期：** 2026-12-01
- **最后更新日期：** 2026-12-01

本文采用截至查阅日期，PyPI 和 GitHub 官方发布记录中最新的 LangGraph 稳定版本 1.2.24，该版本发布于 2026 年 11 月 20 日，要求 Python 3.10 及以上版本。参见 [PyPI](https://pypi.org/project/langgraph/)、[GitHub 1.2.24 发布记录](https://github.com/langchain-ai/langgraph/releases/tag/1.2.24)。

## 1. 学习目标与适用范围

LangGraph 是 AI Agent 开发中的重要工作流编排框架。它通过图结构描述智能体的执行过程，并提供状态管理、条件路由、持久化执行、中断恢复和流式输出等能力。

对于 AI 全栈开发工程师，需要重点掌握以下内容：

- LangGraph 的基本定位与运行机制。
- State、Node、Edge 与 Reducer 核心抽象。
- StateGraph 的构建、编译与执行。
- 条件分支、循环、并行执行和动态路由。
- 基于 LangGraph 构建工具调用型 Agent。
- Checkpointer、Thread 与 Store 的使用。
- Interrupt 与 Command 实现人工介入和任务恢复。
- 流式事件、异常处理、调试及全栈应用集成。

本篇重点介绍 LangGraph 的框架机制与核心接口，不重复介绍 Agent 基本原理、任务规划、记忆系统和人机协同的通用理论，也不深入分析其底层分布式计算实现。

## 2. LangGraph 概述

### 2.1 什么是 LangGraph

LangGraph 是一个用于构建、管理和运行有状态智能体及复杂工作流的底层编排框架。

它的核心思想是将复杂任务表示为一个由节点、边和共享状态组成的图，在运行过程中，根据程序逻辑、当前状态以及大模型的决策，动态确定下一步执行的操作。

例如，一个设备故障诊断 Agent 可以包含数据查询、知识检索、故障分析、结果验证和报告生成等节点。如果诊断证据不足，则重新检索相关资料；如果涉及高风险操作，则进入人工审批环节。

![基于共享状态、条件分支与循环的 LangGraph 工作流示意](assets/06-langgraph/01-stateful-workflow.svg)

*图 1：基于共享状态、条件分支与循环的 LangGraph 工作流示意*

LangGraph 不要求所有节点都使用大语言模型。普通 Python 函数、数据库查询、RAG 检索、机器学习算法以及外部 API 都可以成为图中的执行节点。

因此，**LangGraph 的主要职责不是提供模型智能，而是组织和控制智能体的执行过程。**

### 2.2 LangGraph 的核心能力

| 核心能力 | 说明 |
|---|---|
| Stateful Execution | 有状态执行，在多个节点之间传递和更新状态 |
| Graph Orchestration | 通过图结构组织任务执行流程 |
| Conditional Routing | 根据状态动态选择执行路径 |
| Durable Execution | 持久化执行，支持从已保存的进度恢复 |
| Human-in-the-Loop | 支持任务暂停、人工输入及恢复 |
| Streaming | 实时输出模型内容和工作流执行事件 |
| Parallel Execution | 支持多个独立节点并行执行 |
| Subgraph | 将复杂工作流拆分为可组合的子图 |

### 2.3 LangGraph、LangChain 与 LangSmith

三者在 AI 应用开发中承担不同的职责。

![LangChain 高层 Agent、LangGraph 运行时与 LangSmith 可观测性之间的关系](assets/06-langgraph/02-ecosystem.svg)

*图 2：LangChain 高层 Agent、LangGraph 运行时与 LangSmith 可观测性之间的关系*

| 框架或平台 | 主要定位 |
|---|---|
| LangChain | 大模型应用组件抽象与高层 Agent 构建 |
| LangGraph | 底层有状态工作流与 Agent 编排运行时 |
| LangSmith | 执行追踪、调试、评测与监控等工程能力 |

LangChain 的 `create_agent()` 基于 LangGraph 运行时实现。如果业务需要通用工具调用型 Agent，可以使用 LangChain 提供的高层接口；如果需要自行定义节点、控制执行路径和管理复杂状态，则可以直接使用 LangGraph。

LangGraph 也能够独立使用，并不要求所有节点都采用 LangChain 组件。参见 [LangGraph Overview](https://docs.langchain.com/oss/python/langgraph/overview)。

### 2.4 Graph API 与 Functional API

LangGraph 提供两种主要的工作流构建方式。

| 接口 | 实现方式 | 适用场景 |
|---|---|---|
| Graph API | 显式定义 State、Node 和 Edge | 复杂分支、循环、可视化工作流 |
| Functional API | 使用 `@entrypoint`、`@task` 组织 Python 函数 | 为现有程序引入持久化、中断与恢复能力 |

两种方式共享 LangGraph 的底层运行时能力。

对于 AI 全栈开发岗位，建议优先掌握 **Graph API**，因为显式图结构更有利于理解复杂 Agent 的执行机制、状态变化和控制流程。Functional API 作为补充了解即可。

## 3. LangGraph 的核心抽象

### 3.1 State：共享状态

State（状态）是工作流在执行过程中维护的数据结构。各个节点通过读取 State 获取任务信息，并通过返回状态更新将执行结果传递给后续节点。

通常使用 Python 的 `TypedDict` 定义状态结构，也可以使用 dataclass 或 Pydantic 模型。

```python
from typing import TypedDict

class AgentState(TypedDict):
    question: str
    documents: list[str]
    answer: str
    retry_count: int
```

这里定义了一个知识问答 Agent 的状态，其中：

| 字段 | 作用 |
|---|---|
| `question` | 用户问题 |
| `documents` | 检索到的文档 |
| `answer` | 生成的回答 |
| `retry_count` | 当前重试次数 |

State 不仅可以保存对话消息，也可以保存任务进度、工具执行结果、检索证据、审批结果以及其他业务数据。

需要注意，`TypedDict` 主要用于描述字段类型，并不自动完成运行时数据验证。

### 3.2 Node：执行节点

Node（节点）是工作流中的基本执行单元，通常由普通 Python 函数或异步函数实现。

一个节点读取当前状态，完成特定任务，并返回需要更新的字段。

```python
def retrieve(state: AgentState):
    question = state["question"]

    # 模拟知识检索
    documents = [f"与 {question} 相关的知识文档"]

    return {"documents": documents}
```

节点不需要返回完整的 State，只需要返回发生变化的字段。LangGraph 会根据状态更新规则，将节点返回的数据合并到当前状态。

常见节点包括模型调用节点、知识检索节点、工具执行节点、条件判断节点、结果验证节点和人工审批节点。

### 3.3 Edge：连接边

Edge（边）用于定义节点之间的执行关系，决定完成当前节点后应当执行哪些节点。

LangGraph 中主要有两类边。

![普通边与条件边的区别](assets/06-langgraph/03-edge-types.svg)

*图 3：普通边与条件边的区别*

普通边通过 `add_edge()` 添加，条件边通过 `add_conditional_edges()` 添加。

此外，LangGraph 提供两个特殊节点标识：

- `START`：工作流的虚拟入口。
- `END`：工作流的虚拟出口。

### 3.4 Reducer：状态更新规则

Reducer（归约函数）用于定义节点返回的更新数据如何与已有状态合并。

这是 LangGraph 状态管理中非常重要的机制。

默认情况下，对于同一个状态字段，新的更新值会替换原来的值。如果希望保留历史数据并进行累积，则需要指定 Reducer。

```python
import operator
from typing import Annotated, TypedDict

class State(TypedDict):
    status: str
    results: Annotated[list[str], operator.add]
```

上述状态中，`status` 使用默认覆盖规则，而 `results` 使用列表拼接规则。

![状态字段采用不同 Reducer 时的更新结果](assets/06-langgraph/04-reducer.svg)

*图 4：状态字段采用不同 Reducer 时的更新结果*

Reducer 在并行执行时尤其重要。当多个并行节点同时更新同一个不支持多写入的字段时，LangGraph 可能抛出 `InvalidUpdateError`。开发者需要设计合理的合并规则，或者让不同节点更新不同字段。

### 3.5 MessagesState：消息状态

对于对话型 Agent，最常见的状态是消息历史。LangGraph 提供了预定义的 `MessagesState`。

```python
from langgraph.graph import MessagesState

class AgentState(MessagesState):
    task_id: str
    retry_count: int
```

其核心相当于定义一个使用 `add_messages` 作为 Reducer 的消息字段。

```python
from typing import Annotated, TypedDict
from langchain_core.messages import AnyMessage
from langgraph.graph.message import add_messages

class State(TypedDict):
    messages: Annotated[list[AnyMessage], add_messages]
```

`add_messages` 不只是简单拼接消息列表，还支持根据消息 ID 更新已有消息，并处理相应的消息转换。

因此，对话型 Agent 通常优先使用 `MessagesState`，再根据业务需求扩展其他状态字段。参见 [Graph API](https://docs.langchain.com/oss/python/langgraph/graph-api)。

## 4. StateGraph 的构建与执行

### 4.1 安装 LangGraph

为了保证学习示例的版本一致性，可以指定依赖版本。

```bash
pip install langgraph==1.2.24
```

LangGraph 的核心工作流可以直接使用 Python 函数实现。只有在涉及具体模型、数据库等外部服务时，才需要安装对应的集成软件包。

### 4.2 构建最小工作流

使用 LangGraph 构建工作流通常包括五个步骤。

![LangGraph 工作流构建过程](assets/06-langgraph/05-graph-construction.svg)

*图 5：LangGraph 工作流构建过程*

下面是一个不依赖大语言模型的最小示例。

```python
from typing import TypedDict
from langgraph.graph import StateGraph, START, END

class State(TypedDict):
    number: int

def add_one(state: State):
    return {"number": state["number"] + 1}

def multiply_two(state: State):
    return {"number": state["number"] * 2}

builder = StateGraph(State)

builder.add_node("add_one", add_one)
builder.add_node("multiply_two", multiply_two)

builder.add_edge(START, "add_one")
builder.add_edge("add_one", "multiply_two")
builder.add_edge("multiply_two", END)

graph = builder.compile()

result = graph.invoke(
    {"number": 3},
    version="v2"
)

print(result.value)
```

预期输出：

```python
{"number": 8}
```

整个工作流的执行过程如下。

![节点执行与 State 更新过程](assets/06-langgraph/06-state-updates.svg)

*图 6：节点执行与 State 更新过程*

`StateGraph` 负责描述工作流结构，`compile()` 将其转换为可执行的图对象。编译后的图可以在服务中重复使用，而不需要每次请求都重新构建。

### 4.3 常用执行接口

| 接口 | 作用 |
|---|---|
| `invoke()` | 同步执行并返回结果 |
| `ainvoke()` | 异步执行并返回结果 |
| `stream()` | 同步输出图运行事件 |
| `astream()` | 异步输出图运行事件 |
| `stream_events()` | 同步事件流与类型化数据视图 |
| `astream_events()` | 异步事件流与类型化数据视图 |

对于基于 FastAPI 的 AI 后端服务，通常优先采用异步执行接口。

### 4.4 State、Config 与 Runtime Context

LangGraph 中存在三类需要明确区分的运行数据。

| 数据类型 | 主要用途 | 典型内容 |
|---|---|---|
| State | 随工作流执行而变化的数据 | 消息、检索结果、任务进度 |
| Config | 图运行配置 | `thread_id`、`recursion_limit`、Tracing 标签 |
| Runtime Context | 本次执行所需的上下文和依赖 | 用户 ID、模型配置、数据库服务 |

Runtime Context 可以通过 `context_schema` 定义，并在节点中通过 `Runtime` 访问。

```python
from dataclasses import dataclass
from langgraph.runtime import Runtime

@dataclass
class Context:
    user_id: str

def process(state: State, runtime: Runtime[Context]):
    user_id = runtime.context.user_id
    # 执行与当前用户相关的业务逻辑
    return {"number": state["number"] + 1}

builder = StateGraph(State, context_schema=Context)
```

执行编译后的图时，可以通过 `context` 参数传入上下文。

```python
graph.invoke(
    {"number": 3},
    context=Context(user_id="user_001")
)
```

数据库连接、服务对象等运行时依赖通常不应该直接保存在需要持久化的 State 中。用户身份及权限信息也应由可信的后端服务提供，而不是由大模型决定。

## 5. 图编排与运行机制

### 5.1 Super-step：超步

LangGraph 的底层图运行时借鉴了 Pregel 的图计算执行模型，将工作流的运行划分为多个超步（Super-step）。

在一个超步内，可以有一个或多个满足执行条件的节点运行。节点产生的状态更新在该超步结束后进行合并，并供后续超步使用。

![超步、并行节点与状态合并机制](assets/06-langgraph/07-super-step.svg)

*图 7：超步、并行节点与状态合并机制*

例如，节点 B 和节点 C 在同一个超步中并行执行。它们通常读取该超步开始时可见的状态，而不是直接读取彼此尚未提交的更新结果。

理解这一机制有助于分析并行状态冲突、检查点保存粒度以及任务恢复行为。对于应用开发岗位，不需要进一步研究 Pregel 的底层源码或分布式计算理论。

### 5.2 条件路由

通过 `add_conditional_edges()`，可以根据当前状态选择后续节点。

```python
from typing import Literal

def route(state: AgentState) -> Literal["retry", "finish"]:
    if not state["documents"] and state["retry_count"] < 3:
        return "retry"

    return "finish"

builder.add_conditional_edges(
    "retrieve",
    route,
    {
        "retry": "rewrite_query",
        "finish": "generate_answer"
    }
)
```

条件路由函数负责选择路径，具体任务仍由对应的节点完成。路由条件既可以来自普通业务规则，也可以来自经过验证的模型结构化输出。

### 5.3 循环与终止控制

LangGraph 支持有环图，因此可以实现 Agent Loop、反复检索、答案优化和任务重规划等机制。

例如：

![Evaluator-Optimizer 循环工作流](assets/06-langgraph/08-evaluator-optimizer.svg)

*图 8：Evaluator-Optimizer 循环工作流*

实际开发中，循环必须具有明确的退出条件。此外，可以通过 `recursion_limit` 限制一次图执行所允许的最大超步数。

```python
graph.invoke(
    inputs,
    config={"recursion_limit": 30}
)
```

超过限制时，LangGraph 会抛出 `GraphRecursionError`。

需要注意，`recursion_limit` 限制的是图的超步数，并不是 Python 函数递归深度，也不等同于模型调用次数或 Token 预算。

### 5.4 并行执行

对于没有直接依赖关系的节点，可以使用多条边进行并行编排。

```python
builder.add_edge(START, "search_documents")
builder.add_edge(START, "query_database")

builder.add_edge(
    ["search_documents", "query_database"],
    "generate_report"
)
```

这里的 `generate_report` 会等待两个前置节点完成后再执行。

对于分别执行知识检索和业务数据库查询的 Agent，这种模式可以减少不必要的串行等待。

如果需要根据运行时数据动态创建数量不确定的并行任务，则可以使用 `Send`。

### 5.5 Send、Command 与 Subgraph

除了普通边和条件边之外，LangGraph 还提供几个重要的编排机制。

| 机制 | 主要用途 |
|---|---|
| `Send` | 动态向指定节点发送任务及输入 |
| `Command` | 同时更新状态和控制后续执行路径 |
| `Subgraph` | 将复杂工作流拆分为可复用的子图 |

例如，使用 `Command` 可以将节点执行结果与路由决策放在一起。

```python
from typing import Literal
from langgraph.types import Command

def review(state) -> Command[Literal["finish", "retry"]]:
    if state["score"] >= 0.8:
        return Command(
            update={"status": "passed"},
            goto="finish"
        )

    return Command(
        update={"status": "retrying"},
        goto="retry"
    )
```

需要注意，`Command(goto=...)` 不会自动取消该节点已有的普通边。应避免无意中混用两种出边方式，导致多个后续节点同时执行。参见 [Graph API](https://docs.langchain.com/oss/python/langgraph/graph-api)、[Use the Graph API](https://docs.langchain.com/oss/python/langgraph/use-graph-api)。

对于求职学习，优先熟练掌握普通边、条件边、循环和固定并行编排；能够理解 `Send`、`Command` 和 Subgraph 的用途即可。

## 6. 使用 LangGraph 构建 Agent

### 6.1 工具调用型 Agent 的结构

最典型的 LangGraph Agent 是由模型节点和工具执行节点组成的循环工作流。

![基于 LangGraph 实现工具调用型 Agent](assets/06-langgraph/09-tool-calling-agent.svg)

*图 9：基于 LangGraph 实现工具调用型 Agent*

执行过程为：模型读取消息历史并产生回答或工具调用请求。如果存在工具调用请求，则进入工具节点，执行完成后将工具结果添加到消息状态，再次调用模型。如果模型不再请求工具，工作流结束。

### 6.2 ToolNode 与 tools_condition

LangGraph 提供了两个预构建组件，用于简化工具调用型 Agent 的实现。

| 组件 | 作用 |
|---|---|
| `ToolNode` | 执行模型请求的工具，并组织工具执行结果 |
| `tools_condition` | 根据模型消息是否包含工具调用请求进行路由 |

这两个组件可以与 LangChain 的模型及工具抽象直接配合使用。参见 [Workflows and Agents](https://docs.langchain.com/oss/python/langgraph/workflows-agents)。

下面展示核心实现。假设已经按照 AG-05 配置好了支持工具调用的聊天模型 `model`。

```python
from langchain_core.tools import tool
from langgraph.graph import StateGraph, MessagesState, START
from langgraph.prebuilt import ToolNode, tools_condition

@tool
def get_device_status(device_id: str) -> str:
    """查询指定设备的运行状态。"""
    return f"设备 {device_id} 当前正常运行"

tools = [get_device_status]

model_with_tools = model.bind_tools(tools)

def call_model(state: MessagesState):
    response = model_with_tools.invoke(state["messages"])
    return {"messages": [response]}

builder = StateGraph(MessagesState)

builder.add_node("agent", call_model)
builder.add_node("tools", ToolNode(tools))

builder.add_edge(START, "agent")
builder.add_conditional_edges("agent", tools_condition)
builder.add_edge("tools", "agent")

agent = builder.compile()
```

调用智能体：

```python
result = agent.invoke(
    {
        "messages": [
            {
                "role": "user",
                "content": "查询设备 A001 的状态"
            }
        ]
    },
    version="v2"
)

print(result.value["messages"][-1].content)
```

这个示例实现了完整的模型决策、工具执行和结果反馈循环。

其中，`model.bind_tools()` 向模型提供工具信息，`ToolNode` 才负责实际执行工具。工具调用能力的底层原理参见 [AG-03《Agent 工具设计与执行》](03-agent-tools.md)。

## 7. Checkpoint 与持久化执行

### 7.1 Checkpointer

Checkpointer（检查点保存器）负责将图运行过程中的状态和恢复所需的信息保存下来。

通过在编译工作流时配置 Checkpointer，可以支持多轮对话、任务恢复、人工中断和历史状态调试。

```python
from langgraph.checkpoint.memory import InMemorySaver

checkpointer = InMemorySaver()

agent = builder.compile(
    checkpointer=checkpointer
)
```

常见的 Checkpointer 实现包括：

| 实现 | 存储方式 | 适用场景 |
|---|---|---|
| `InMemorySaver` | 进程内存 | 开发、调试、测试 |
| `SqliteSaver` | SQLite | 本地应用、小型工作流 |
| `PostgresSaver` | PostgreSQL | 持久化服务 |
| `AsyncPostgresSaver` | PostgreSQL 异步访问 | 异步 AI 后端服务 |

对于生产环境中的 FastAPI 应用，可以优先考虑 PostgreSQL 持久化方案。

### 7.2 Thread 与 thread_id

配置 Checkpointer 后，执行工作流时需要提供 `thread_id`。

```python
config = {
    "configurable": {
        "thread_id": "conversation_001"
    }
}
```

同一个 `thread_id` 对应一个执行线程的累计状态和检查点历史。

例如：

```python
agent.invoke(
    {
        "messages": [
            {"role": "user", "content": "我正在检查设备 A001"}
        ]
    },
    config=config
)

agent.invoke(
    {
        "messages": [
            {"role": "user", "content": "查询这台设备的运行状态"}
        ]
    },
    config=config
)
```

第二次调用可以利用之前保存在该线程中的消息状态。

![Thread、Run 与 Checkpoint 的关系](assets/06-langgraph/10-thread-run-checkpoint.svg)

*图 10：Thread、Run 与 Checkpoint 的关系*

在实际系统中，`thread_id` 通常由后端与业务会话或任务建立映射。它不是操作系统线程，也不等同于用户 ID。一个用户可以拥有多个独立的 Thread。

### 7.3 检查点保存与恢复

LangGraph 通常以超步为完整检查点的保存边界，并支持记录已经成功完成的节点写入，以减少异常恢复时的重复计算。

LangGraph 支持以下持久化模式：

| Durability 模式 | 保存方式 | 特点 |
|---|---|---|
| `sync` | 下一超步执行前完成持久化 | 持久化可靠性较高 |
| `async` | 保存操作与后续执行重叠 | 兼顾性能与可靠性 |
| `exit` | 图执行退出时保存 | 开销较小，但无法保证中途崩溃后的进度恢复 |

```python
agent.invoke(
    inputs,
    config=config,
    durability="sync"
)
```

检查点能够恢复工作流状态，但无法保证外部工具产生的副作用恰好执行一次。例如，数据库写入已经成功，但对应检查点尚未保存时，恢复执行可能再次触发该写入。

因此，涉及外部系统修改的节点仍需要业务幂等机制。参见 [Checkpointers](https://docs.langchain.com/oss/python/langgraph/checkpointers)、[Durable execution](https://docs.langchain.com/oss/python/langgraph/durable-execution)。

### 7.4 状态查询与历史调试

配置 Checkpointer 后，可以通过以下接口查看和管理状态。

| 接口 | 作用 |
|---|---|
| `get_state()` | 获取当前状态快照 |
| `get_state_history()` | 查询历史状态快照 |
| `update_state()` | 写入新的状态更新 |
| `invoke(None, config)` | 在适当的恢复场景下继续已有图执行 |

例如：

```python
snapshot = agent.get_state(config)

print(snapshot.values)
print(snapshot.next)
```

其中，`values` 表示当前状态数据，`next` 表示后续待执行节点。

通过历史检查点，还可以实现 Time Travel（时间旅行），即从历史状态重新执行后续工作流，用于调试和分析不同执行路径。重新执行可能再次调用模型和工具，并不保证产生完全相同的结果。

### 7.5 Store 与长期记忆

LangGraph 将检查点保存和跨线程数据存储分别抽象为 Checkpointer 与 Store。

![线程内状态持久化与跨线程记忆存储](assets/06-langgraph/11-checkpointer-and-store.svg)

*图 11：线程内状态持久化与跨线程记忆存储*

Store 通常通过 Namespace（命名空间）和 Key（键）组织数据。

```python
from langgraph.store.memory import InMemoryStore

store = InMemoryStore()

namespace = ("user_001", "preferences")

store.put(
    namespace,
    "language",
    {"value": "zh-CN"}
)

item = store.get(namespace, "language")
```

可以在编译工作流时同时传入两个组件。

```python
graph = builder.compile(
    checkpointer=checkpointer,
    store=store
)
```

节点可以通过 `Runtime.store` 访问 Store。

**Checkpointer 负责保存 Thread 的执行状态，Store 负责保存可以跨 Thread 使用的数据。** Store 本身并不自动决定什么信息应该被记住，也不自动实现记忆检索策略和用户权限控制。参见 [Persistence](https://docs.langchain.com/oss/python/langgraph/persistence)、[Stores](https://docs.langchain.com/oss/python/langgraph/stores)。

## 8. Interrupt 与人工介入

### 8.1 interrupt()：动态中断

LangGraph 提供 `interrupt()` 函数，用于在节点内部暂停工作流，等待外部输入。

这使得工作流可以在需要审批、补充信息或人工修正时暂停，而不需要持续占用一个正在等待用户输入的 Python 执行线程。

动态中断需要配置 Checkpointer，并使用稳定的 `thread_id`。

### 8.2 Command(resume=...)：恢复执行

下面通过一个报告审批工作流说明中断与恢复机制。

```python
from typing import TypedDict
from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.types import interrupt, Command

class ReviewState(TypedDict):
    report: str
    approved: bool

def review(state: ReviewState):
    approved = interrupt({
        "type": "approval",
        "report": state["report"]
    })

    return {"approved": approved is True}

builder = StateGraph(ReviewState)

builder.add_node("review", review)
builder.add_edge(START, "review")
builder.add_edge("review", END)

review_graph = builder.compile(
    checkpointer=InMemorySaver()
)
```

首次执行工作流：

```python
config = {
    "configurable": {"thread_id": "review_001"}
}

result = review_graph.invoke(
    {"report": "设备诊断报告"},
    config=config,
    version="v2"
)

if result.interrupts:
    print(result.interrupts[0].value)
```

此时工作流进入中断状态，后端可以将审批内容返回前端。

收到用户的审批结果后，调用：

```python
result = review_graph.invoke(
    Command(resume=True),
    config=config,
    version="v2"
)

print(result.value)
```

预期结果：

```python
{
    "report": "设备诊断报告",
    "approved": True
}
```

![LangGraph 中断、人工审批与恢复流程](assets/06-langgraph/12-interrupt-resume.svg)

*图 12：LangGraph 中断、人工审批与恢复流程*

### 8.3 中断恢复的重要约束

LangGraph 在恢复被中断的节点时，会从该节点的开头重新执行，而不是直接从原来暂停的 Python 代码行继续。

因此，开发时需要注意以下规则：

| 规则 | 原因 |
|---|---|
| 恢复时使用相同的 `thread_id` | 定位原有的执行状态 |
| 中断数据应能够 JSON 序列化 | 便于持久化和前后端传递 |
| 不使用宽泛的异常捕获吞掉中断 | 中断依赖框架内部控制机制 |
| 不随意改变节点内中断调用顺序 | 避免恢复值匹配错误 |
| 中断前的副作用需要满足幂等要求 | 恢复时可能重复执行 |

对于多个同时存在的中断，也可以通过中断 ID 指定各自对应的恢复值。

人机协同的业务权限、审批规则及审计机制参见 [AG-07《Agent Harness 与人机协同》](07-agent-harness.md)。LangGraph 提供的是中断和恢复能力，而不是完整的业务审批系统。参见 [Interrupts](https://docs.langchain.com/oss/python/langgraph/interrupts)。

## 9. Streaming：流式事件

### 9.1 为什么 Agent 需要流式事件

普通 LLM 应用的流式输出主要关注模型生成的文本，而 Agent 应用还需要向用户反馈当前执行阶段、工具调用状态、检索进度、人工审批请求以及任务是否结束。

因此，LangGraph 的流式能力不仅用于生成聊天文本，还用于观察整个工作流的运行过程。

### 9.2 Stream Mode

LangGraph 提供多种图运行事件输出模式。

| Stream Mode | 输出内容 |
|---|---|
| `values` | 状态快照 |
| `updates` | 节点产生的状态更新 |
| `messages` | 模型消息块及相关元数据 |
| `custom` | 节点自定义事件 |
| `checkpoints` | 检查点相关事件 |
| `tasks` | 任务开始、结束及异常等事件 |
| `debug` | 更详细的运行调试信息 |

例如：

```python
for event in graph.stream(
    inputs,
    stream_mode=["updates", "messages"],
    version="v2"
):
    event_type = event["type"]
    data = event["data"]

    print(event_type, data)
```

`custom` 模式还允许节点通过 `get_stream_writer()` 主动发送业务进度事件。

### 9.3 Event Streaming

当前 LangGraph 官方文档推荐新应用采用 Event Streaming（事件流）接口。

它通过类型化的数据视图组织图执行事件，使应用能够分别消费模型消息、状态快照、子图信息以及最终结果。

```python
stream = agent.stream_events(
    inputs,
    config=config,
    version="v3"
)

for message in stream.messages:
    for token in message.text:
        print(token, end="", flush=True)

final_state = stream.output
```

主要访问接口如下：

| 接口 | 用途 |
|---|---|
| `stream.messages` | 消费模型消息和文本增量 |
| `stream.values` | 消费状态快照 |
| `stream.subgraphs` | 观察子图执行 |
| `stream.output` | 获取最终输出 |
| `stream.interrupted` | 判断是否发生人工中断 |
| `stream.interrupts` | 获取中断信息 |

这里的 `version="v3"` 表示事件流接口的协议版本，而不是 LangGraph 软件包版本。参见 [Event Streaming](https://docs.langchain.com/oss/python/langgraph/event-streaming)。

### 9.4 与 FastAPI 和 SSE 的集成

![LangGraph 事件流与 AI 全栈应用的连接](assets/06-langgraph/13-streaming-architecture.svg)

*图 13：LangGraph 事件流与 AI 全栈应用的连接*

实际开发中，后端通常需要将 LangGraph 事件转换为统一的业务事件，例如：

```json
{
    "type": "node_completed",
    "run_id": "run_001",
    "node": "retrieve",
    "data": {
        "document_count": 5
    }
}
```

不建议将所有 LangGraph 内部事件和完整 State 直接发送给浏览器，否则可能暴露系统提示词、用户隐私数据、内部配置或工具执行细节。

SSE 服务端实现和前端流式渲染分别参见 [BE-11《流式响应与实时通信》](../03-backend/11-streaming-apis.md) 与 [FE-08《AI 产品交互与流式界面》](../04-frontend/08-ai-product-ui.md)。

## 10. 异常处理、调试与工程设计

### 10.1 节点重试与异常处理

LangGraph 提供 `RetryPolicy`，用于配置节点异常时的自动重试策略。

```python
from langgraph.types import RetryPolicy

builder.add_node(
    "retrieve",
    retrieve,
    retry_policy=RetryPolicy(
        max_attempts=3,
        retry_on=ConnectionError
    )
)
```

这里允许节点在发生指定异常时最多尝试三次，包括首次执行。

对于异步节点，还可以配置 `timeout` 限制单次节点调用的执行时间，并使用节点级 `error_handler` 实现失败后的补偿或备用路径。

工程原则：重试适用于暂时性的网络和服务异常。权限错误、非法参数及其他确定性业务错误通常不应该盲目重试。

节点重试策略同样需要考虑外部副作用和幂等性。参见 [Fault tolerance](https://docs.langchain.com/oss/python/langgraph/fault-tolerance)。

### 10.2 工作流可视化与调试

LangGraph 支持将工作流结构导出为 Mermaid 图描述。

```python
print(graph.get_graph().draw_mermaid())
```

也可以通过 LangSmith Studio 等工具观察工作流结构、执行路径和节点状态。

常见调试手段包括：

| 调试方式 | 主要作用 |
|---|---|
| Graph Visualization | 检查节点连接关系 |
| State Snapshot | 查看当前状态与待执行节点 |
| State History | 分析状态变化过程 |
| Debug Streaming | 查看详细运行事件 |
| Time Travel | 从历史检查点重新执行 |
| LangSmith Tracing | 分析模型、工具、节点的执行轨迹 |

需要区分图结构与实际执行轨迹。图结构描述所有可能的路径，而执行轨迹记录某次运行实际经过的路径。

### 10.3 常见工程问题

| 问题 | 常见原因 | 解决思路 |
|---|---|---|
| Agent 无限循环 | 缺少终止条件 | 设置业务退出条件和超步限制 |
| 消息历史被覆盖 | Reducer 配置错误 | 使用 `MessagesState` 或 `add_messages` |
| 并行节点更新冲突 | 多节点同时写入同一字段 | 设计 Reducer 或拆分字段 |
| 服务重启后状态丢失 | 使用内存型 Checkpointer | 采用持久化 Checkpointer |
| 不同用户会话混乱 | Thread 标识或授权设计错误 | 建立独立线程及服务端授权 |
| 恢复后工具重复执行 | 节点重新运行 | 幂等设计、拆分副作用操作 |
| Checkpoint 体积不断增长 | State 或消息历史过大 | 控制状态规模和历史保留策略 |
| 中断恢复失败 | Thread ID 错误或状态不匹配 | 检查线程与中断标识 |
| 部署新代码后旧任务无法继续 | 节点名称或状态结构不兼容 | 管理工作流版本及状态迁移 |

## 11. LangGraph 在 AI 全栈开发中的应用

### 11.1 典型系统架构

LangGraph 通常作为 AI 后端中的 Agent 编排层，与前端、业务服务、模型服务以及数据存储共同构成完整系统。

![基于 LangGraph 的 AI 全栈系统架构](assets/06-langgraph/14-fullstack-architecture.svg)

*图 14：基于 LangGraph 的 AI 全栈系统架构*

在这一架构中，FastAPI 负责处理身份认证、业务请求、任务管理及流式响应；LangGraph 负责组织 Agent 内部执行过程；数据库负责业务数据及状态的持久化；React 负责展示消息、任务状态和人工审批界面。

对于长时间运行的 Agent 任务，还可以结合后台任务队列。LangGraph 本身并不等同于通用的分布式任务调度系统，也不自动提供完整的用户管理、多租户隔离和业务安全机制。

### 11.2 典型应用场景

| 应用场景 | LangGraph 的主要作用 |
|---|---|
| 企业知识库 Agent | 动态检索、答案验证、失败后重新检索 |
| 数据分析 Agent | SQL 查询、数据分析、报告生成 |
| 智能客服 | 意图路由、知识查询、人工转接 |
| 工业故障诊断 Agent | 数据查询、诊断算法调用、证据分析 |
| 企业业务自动化 | 多步骤流程、审批和任务恢复 |
| Research Agent | 搜索、资料分析、结果验证、迭代优化 |

### 11.3 什么时候应该使用 LangGraph

LangGraph 并不是所有 AI 应用的必需组件。是否使用它，应根据业务流程的复杂程度及状态管理需求决定。

| 应用需求 | 建议方案 |
|---|---|
| 单次模型调用 | 模型 SDK |
| 简单 RAG 问答 | 普通 Python 或 LangChain 组件 |
| 固定的线性处理流程 | Python 函数或 LCEL |
| 通用工具调用型 Agent | LangChain `create_agent()` |
| 复杂条件分支与循环 | LangGraph |
| 多阶段任务及异常恢复 | LangGraph + Checkpointer |
| 需要人工审批的 Agent | LangGraph + Interrupt |
| 分布式后台任务 | 任务队列，按需结合 LangGraph |

对于复杂 AI 系统，可以使用确定性的 Python 业务节点控制关键流程，并只在确实需要模型决策的节点中引入 LLM，从而兼顾智能化程度、可靠性和可维护性。

## 12. 知识自检

以下知识点是 AI 全栈开发及 Agent 开发岗位应重点掌握的内容。

- [ ] LangGraph 的定位是什么？——有状态工作流与 Agent 编排运行时
- [ ] State、Node、Edge 分别承担什么职责？——共享数据、任务执行、执行路径
- [ ] Reducer 有什么作用？——定义已有状态与节点更新的合并方式
- [ ] MessagesState 为什么适合对话型 Agent？——预定义消息状态及消息合并规则
- [ ] Super-step 是什么？——图运行、并行节点执行及状态合并的基本阶段
- [ ] 如何实现分支、循环和并行执行？——普通边、条件边、汇聚边及终止控制
- [ ] 如何使用 LangGraph 构建工具调用型 Agent？——模型节点、ToolNode、tools_condition 和循环
- [ ] Checkpointer 与 Store 有什么区别？——线程执行状态与跨线程数据存储
- [ ] thread_id 有什么作用？——标识执行线程及其持久化状态
- [ ] 如何实现人工审批与任务恢复？——interrupt()、Checkpointer 与 Command(resume=...)
- [ ] 为什么恢复任务时可能重复执行工具？——中断节点重新执行及外部副作用
- [ ] 如何向前端实时展示 Agent 执行过程？——事件流、后端事件适配和 SSE
- [ ] 什么时候应直接使用 LangGraph？——复杂有状态流程、动态编排、中断及恢复

## 参考资料

以下资料均来自 LangGraph 官方文档、官方源码仓库及软件包发布平台。

| 参考资料 | 主要内容 |
|---|---|
| [LangGraph — PyPI](https://pypi.org/project/langgraph/) | 软件包版本及依赖要求 |
| [LangGraph — GitHub](https://github.com/langchain-ai/langgraph) | 官方源码 |
| [LangGraph — Releases](https://github.com/langchain-ai/langgraph/releases) | 官方版本发布记录 |
| [LangGraph Overview](https://docs.langchain.com/oss/python/langgraph/overview) | 框架定位与核心能力 |
| [Graph API](https://docs.langchain.com/oss/python/langgraph/graph-api) | State、Node、Edge 与图运行机制 |
| [Use the Graph API](https://docs.langchain.com/oss/python/langgraph/use-graph-api) | 图构建、路由、并行与异常处理 |
| [Functional API](https://docs.langchain.com/oss/python/langgraph/functional-api) | 函数式工作流接口 |
| [Workflows and Agents](https://docs.langchain.com/oss/python/langgraph/workflows-agents) | 工作流模式与工具调用型 Agent |
| [Persistence](https://docs.langchain.com/oss/python/langgraph/persistence) | 持久化机制 |
| [Checkpointers](https://docs.langchain.com/oss/python/langgraph/checkpointers) | 检查点、状态查询与恢复 |
| [Stores](https://docs.langchain.com/oss/python/langgraph/stores) | 跨线程记忆存储 |
| [Interrupts](https://docs.langchain.com/oss/python/langgraph/interrupts) | 中断与恢复 |
| [Streaming](https://docs.langchain.com/oss/python/langgraph/streaming) | 图运行流式输出 |
| [Event Streaming](https://docs.langchain.com/oss/python/langgraph/event-streaming) | 类型化事件流接口 |
