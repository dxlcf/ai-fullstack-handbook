---
read_date: null
is_read: false
mastery: null
---

# 多智能体系统

- **教程 ID：** AG-09
- **所属模块：** AI Agent、MCP 与智能体工程
- **学习优先级：** P1（进阶）
- **前置知识：** [AG-04《状态、检查点与记忆》](04-state-and-memory.md)、[AG-07《Agent Harness 与人机协同》](07-agent-harness.md)
- **官方资料查阅日期：** 2026-12-01
- **最后更新日期：** 2026-12-01

## 1. 学习目标与适用范围

在前面的教程中，我们已经学习了单个智能体（Agent）的运行机制、任务规划、工具调用、状态管理以及运行时控制。

对于复杂的 AI 应用，单个 Agent 可能需要处理大量工具、领域知识和任务步骤，导致上下文膨胀、工具选择困难、职责复杂以及执行效率下降。

多智能体系统（Multi-Agent System，MAS）通过多个具有不同职责和能力的 Agent 协同工作，为解决这些问题提供了一种架构方案。

对于 AI 全栈开发工程师，需要重点掌握以下内容：

- 多智能体系统的基本概念、组成及适用场景。
- Agent 的角色分工、任务委派与控制权交接。
- 常见的多智能体协作模式与拓扑结构。
- 多 Agent 之间的通信、上下文传递与共享状态。
- 协作冲突、运行成本、异常处理及安全控制。
- 单 Agent 与多 Agent 系统的架构选型。

本教程聚焦基于大语言模型（LLM）的多智能体应用开发，不深入讨论传统多智能体系统中的博弈论、群体智能、多智能体强化学习（MARL）以及复杂的分布式协商算法。

## 2. 多智能体系统的基本概念

### 2.1 什么是多智能体系统

**多智能体系统（Multi-Agent System，MAS）是由多个具有一定独立决策和执行能力的智能体组成，通过任务分工、信息交换和协作机制完成任务的系统。**

在 LLM 应用中，不同 Agent 通常拥有各自的角色指令、工具集合、上下文和执行过程，并在系统编排机制的约束下完成共同的业务目标。

例如，在一个企业经营分析助手中，可以设计以下 Agent：

| Agent | 主要职责 | 可用工具 |
|---|---|---|
| Supervisor Agent | 理解需求、分配任务、汇总结果 | 子 Agent 调用工具 |
| Data Agent | 查询业务数据、计算统计指标 | SQL 查询、统计分析工具 |
| Research Agent | 检索企业文档和外部资料 | RAG 检索、搜索工具 |
| Report Agent | 整理分析结果、生成报告 | 文档生成工具 |
| Review Agent | 检查报告中的事实和数据 | 数据验证、证据查询工具 |

不同 Agent 可以使用同一个大语言模型，也可以使用不同模型。是否构成多智能体系统，主要取决于智能体的职责、决策能力及协作机制，而不是使用了多少个模型。

### 2.2 单 Agent 与多 Agent 的区别

![单 Agent 架构与基于监督者的多 Agent 架构对比](assets/09-multi-agent/01-single-vs-multi-agent.svg)

*图 1：单 Agent 架构与基于监督者的多 Agent 架构对比。箭头表示调用及任务委派方向。*

| 比较维度 | 单 Agent 系统 | 多 Agent 系统 |
|---|---|---|
| 决策主体 | 一个 Agent | 多个 Agent |
| 任务处理 | 集中处理 | 分工协作 |
| 上下文管理 | 相对集中 | 按角色划分，可共享部分状态 |
| 工具管理 | 集中在一个 Agent 中 | 按职责分配 |
| 并行能力 | 可并行调用工具 | 可并行执行相对独立的子任务 |
| 系统复杂度 | 相对较低 | 相对较高 |
| 运行成本 | 通常较低 | 容易因额外调用和通信而增加 |
| 调试难度 | 较低 | 需要追踪跨 Agent 执行过程 |

多 Agent 并不天然比单 Agent 更智能。它的主要价值在于**能力分工、上下文隔离、任务并行以及职责和权限边界的划分**。

### 2.3 多智能体系统与工作流的关系

多智能体系统与工作流（Workflow）并不是相互排斥的概念。

工作流主要描述任务的执行顺序、依赖关系和控制流程；多智能体系统主要描述任务由哪些具有独立决策能力的 Agent 完成，以及它们如何协作。

例如：

```text
数据查询函数 → 统计计算函数 → LLM 生成报告
```

这是一个 AI 工作流，不一定包含 Agent。

```text
数据分析 Agent → 报告生成 Agent → 报告审核 Agent
```

如果每个 Agent 都具有独立的任务决策和执行能力，那么这既是一个工作流，也是一个多智能体系统。

因此，多次调用 LLM、设置多个 Prompt，或者在 LangGraph 中创建多个 Node，并不意味着已经构建了多智能体系统。

工作流的通用编排原理参见 [AG-02《任务规划与工作流编排》](02-planning-and-workflows.md)。

## 3. 多智能体协作模式与拓扑结构

多智能体系统的核心设计问题是：**如何分配任务、由谁决定下一步行动，以及由谁负责最终结果。**

根据 Agent 之间的控制关系，可以采用以下几种常见的协作模式。

### 3.1 监督者模式（Supervisor Pattern）

监督者模式采用集中式管理架构，由一个监督者 Agent 负责任务分配、执行协调和结果汇总，其他 Agent 作为具有专业能力的子智能体（Subagent）。

![监督者统一管理子 Agent，子 Agent 执行任务后返回结果](assets/09-multi-agent/02-supervisor-pattern.svg)

*图 2：监督者统一管理子 Agent，子 Agent 执行任务后返回结果。*

典型执行过程如下：

1. Supervisor 理解用户需求，确定需要完成的子任务。
2. 根据各个子 Agent 的能力分配任务。
3. 子 Agent 独立执行任务，并返回执行结果。
4. Supervisor 根据结果决定是否继续委派任务。
5. 满足完成条件后，汇总结果并回复用户。

一种常见的实现方式是 **Agents as Tools（将 Agent 封装为工具）**。

主 Agent 将子 Agent 视为可调用的高级工具。与普通工具不同，子 Agent 在内部可以进行多轮模型调用、自主选择工具和执行复杂任务。

```text
Supervisor
    ├── call_data_agent(task)
    ├── call_research_agent(task)
    └── call_report_agent(task)
```

在该模式中，主 Agent 保留整体控制权，子 Agent 完成局部任务后将结果返回主 Agent。LangChain 的 Subagents 模式和 OpenAI Agents SDK 的 Agents as Tools 均支持这种设计。参见 [LangChain — Subagents](https://docs.langchain.com/oss/python/langchain/multi-agent/subagents) 和 [OpenAI Agents SDK — Agent Orchestration](https://openai.github.io/openai-agents-python/multi_agent/)。

| 优点 | 局限 |
|---|---|
| 职责清晰，便于统一管理 | Supervisor 可能成为性能瓶颈 |
| 便于实施统一权限和预算控制 | 增加任务分配和汇总开销 |
| 支持子任务并行执行 | 任务分配错误可能影响整个系统 |
| 子 Agent 易于独立维护 | 依赖 Supervisor 的协调能力 |

监督者模式适用于综合研究助手、企业数据分析助手、复杂知识问答以及具有多个专业能力的 AI 应用。

对于多数需要多 Agent 协作的 AI 全栈应用，可以优先考虑这种相对容易控制和调试的架构。

### 3.2 交接模式（Handoff Pattern）

交接（Handoff）是指当前 Agent 根据任务需求，将后续处理的控制权转移给另一个 Agent。

![接待 Agent 根据用户需求，将后续交互交给对应的专业 Agent](assets/09-multi-agent/03-handoff-pattern.svg)

*图 3：接待 Agent 根据用户需求，将后续交互交给对应的专业 Agent。*

例如，在智能客服系统中，接待 Agent 识别出用户希望申请退款，便将当前任务交接给售后 Agent，由售后 Agent 继续收集信息、查询订单并处理退款请求。

交接通常涉及以下信息：

- 目标 Agent。
- 交接原因及待处理任务。
- 必要的会话上下文。
- 已收集的业务数据和任务进度。
- 后续处理所需的权限及约束。

监督者模式与交接模式最重要的区别在于控制权的归属。

| 比较维度 | Agents as Tools | Handoff |
|---|---|---|
| 控制权 | 保留在调用方 | 转移给接收方 |
| 子任务结果 | 返回调用方 | 由接收方继续处理 |
| 用户交互 | 通常由主 Agent 负责 | 可由当前活动 Agent 负责 |
| 典型场景 | 综合分析、任务委派 | 智能客服、专业业务接待 |

交接并不意味着必须传递完整的历史消息，也不意味着接收方自动继承调用方的工具权限。具体的上下文和权限应由应用运行时明确控制。

### 3.3 路由模式（Router Pattern）

路由模式通过规则、分类模型或 LLM 判断任务类型，并将请求分发给合适的 Agent。

```text
用户请求
    ↓
  Router
    ├── 知识问答 Agent
    ├── 数据分析 Agent
    └── 业务办理 Agent
```

Router 与 Supervisor 的区别在于：

| 组件 | 主要职责 |
|---|---|
| Router | 判断任务应该交给谁 |
| Supervisor | 持续协调多个 Agent 完成整体任务 |

Router 通常只负责一次或少量路由决策，不一定具备完整的 Agent Loop，也不一定承担结果汇总职责。

对于业务分类明确的系统，优先采用规则或结构化分类结果进行路由，往往比引入自主决策的 Supervisor 更简单。

### 3.4 对等协作模式（Peer-to-Peer Pattern）

对等协作模式不要求所有任务都经过一个中心 Agent。不同 Agent 可以根据需要直接交换信息、委派任务或协调执行。

![对等 Agent 之间可以直接进行通信与协作](assets/09-multi-agent/04-peer-to-peer-pattern.svg)

*图 4：对等 Agent 之间可以直接进行通信与协作。*

这种模式具有较高的灵活性和自治程度，但任务协调、状态一致性、循环控制以及故障定位更加困难。

需要注意，Agent 层面的去中心化并不意味着系统不存在统一的运行时、消息服务、权限管理或安全控制机制。

对于大多数企业 AI 应用，不建议在没有明确业务需求的情况下采用完全自由的对等协作架构。

### 3.5 常见任务协作拓扑

除了 Agent 之间的控制关系，还需要考虑任务的执行顺序和依赖关系。

![串行、并行和反馈循环三种任务协作拓扑](assets/09-multi-agent/05-collaboration-topologies.svg)

*图 5：串行、并行和反馈循环是三种常见的任务协作拓扑。*

| 拓扑结构 | 工作机制 | 适用场景 |
|---|---|---|
| 串行（Sequential） | 前一个 Agent 的输出作为后一个 Agent 的输入 | 报告生成、分阶段处理 |
| 并行（Parallel） | 多个 Agent 同时执行相互独立的子任务 | 多来源检索、独立数据分析 |
| 反馈循环（Feedback Loop） | 执行 Agent 根据审核反馈修改结果 | 代码审查、报告质量检查 |
| 层级（Hierarchical） | 多层管理 Agent 分别协调各自的子 Agent | 大规模、复杂的任务组织 |

这些结构可以组合使用。例如，一个 Supervisor 可以并行调用数据分析 Agent 和资料检索 Agent，再串行调用报告生成 Agent，最后通过审核 Agent 形成有限次数的反馈循环。

任务拓扑属于工作流编排层，而监督、委派和交接属于智能体之间的协作机制，两者应当区分。

## 4. 多智能体之间的通信与状态管理

### 4.1 Agent 间通信

Agent 之间需要交换任务描述、执行结果、状态变化和异常信息。

在工程实现中，Agent 间通信通常采用以下方式。

| 通信方式 | 实现机制 | 适用场景 |
|---|---|---|
| 直接调用 | Python 函数、框架调用接口 | 同一应用内部 |
| 共享状态 | 通过统一 State 交换信息 | LangGraph 等有状态工作流 |
| 服务接口 | HTTP API、RPC | 独立部署的 Agent 服务 |
| 异步消息 | 消息队列、事件机制 | 长时间运行、异步任务处理 |
| 标准化协议 | Agent2Agent（A2A） | 跨框架、跨系统的 Agent 协作 |

对于运行在同一个 Python 应用中的多个 Agent，通常不需要额外引入网络通信协议或消息中间件。

**多智能体架构不等于微服务架构。** 多个 Agent 完全可以作为同一个后端应用中的独立模块运行。

### 4.2 任务与消息契约

如果 Agent 之间只使用无约束的自然语言进行通信，可能产生任务理解偏差、字段缺失、结果格式不一致以及错误传播等问题。

因此，应当在必要的位置建立结构化通信契约。

例如，Supervisor 向 Data Agent 发送任务：

```json
{
  "task_id": "task_002",
  "sender": "supervisor",
  "receiver": "data_agent",
  "objective": "统计11月各产品线的产量",
  "constraints": {
    "read_only": true
  }
}
```

Data Agent 返回结果：

```json
{
  "task_id": "task_002",
  "agent_id": "data_agent",
  "status": "completed",
  "result": {
    "product_a": 1200,
    "product_b": 850
  },
  "artifact_id": "production_report_001"
}
```

以上为示意性的应用层消息契约，并非某个标准协议的消息格式。

实际开发中可以使用 Pydantic 定义和验证消息结构，使任务分配、执行结果、异常状态及产物引用能够被程序可靠处理。

尤其需要注意，消息中的 `read_only` 只是任务约束，真正的只读权限必须由工具执行器、数据库账号或服务端授权机制强制实施。

### 4.3 共享状态与私有状态

多 Agent 系统通常同时具有共享状态（Shared State）和私有状态（Private State）。

![Agent 保留独立的局部状态，并通过受控接口读写共享状态](assets/09-multi-agent/06-shared-private-state.svg)

*图 6：Agent 保留独立的局部状态，并通过受控接口读写共享状态。*

| 状态类型 | 典型内容 |
|---|---|
| 共享状态 | 用户目标、任务计划、执行进度、公共事实、子任务结果、产物引用 |
| 私有状态 | 局部消息历史、工具执行中间结果、局部计划、专业领域上下文 |

私有状态不一定需要持久化，是否保存取决于子任务的生命周期和恢复需求。

共享状态也不意味着所有 Agent 都具有相同的读写权限。应当明确字段的所有者、可访问范围以及更新规则。

例如：

```python
from typing import TypedDict, Any


class MultiAgentState(TypedDict):
    task_id: str
    user_goal: str
    active_agent: str
    task_status: dict[str, str]
    agent_results: dict[str, Any]
    artifacts: list[str]
```

这是一个简化的共享状态类型定义，用于说明多 Agent 系统需要管理哪些公共信息，并不包含并发控制和持久化实现。

State、Checkpoint 和 Memory 的基本原理参见 [AG-04《状态、检查点与记忆》](04-state-and-memory.md)。

### 4.4 上下文隔离与传递

多智能体系统的重要价值之一是上下文隔离（Context Isolation）。

如果每个 Agent 都接收完整的用户历史、其他 Agent 的全部消息和所有工具返回结果，不仅会增加 Token 消耗，还可能使当前 Agent 难以聚焦自身任务。

合理的设计是根据职责为每个 Agent 提供必要的信息。

| 信息类型 | 处理方式 |
|---|---|
| 全局任务目标 | 提供必要的目标和约束 |
| 其他 Agent 的执行结果 | 传递结构化结果或摘要 |
| 工具返回的大量数据 | 保存到外部存储，按需读取 |
| 无关的局部消息 | 通常不传递 |
| 敏感信息 | 根据权限过滤 |

例如，Report Agent 通常只需要数据分析结果、资料引用和报告要求，不需要读取 Data Agent 执行过的每一条 SQL 查询。

这种设计能够降低上下文开销，同时减少 Agent 之间不必要的耦合。

上下文的通用组织方法参见 [LM-08《Context Engineering》](../05-llm/08-context-engineering.md)。

### 4.5 A2A 与 MCP 的区别

Agent2Agent Protocol（A2A）是一种面向智能体之间通信与互操作的开放协议，主要用于不同 Agent 系统之间的能力发现、任务委派、状态交换及结果传递。

它与模型上下文协议（Model Context Protocol，MCP）具有不同的职责。

![A2A 侧重 Agent 间协作，MCP 侧重 Agent 与外部工具及资源的连接](assets/09-multi-agent/07-a2a-and-mcp.svg)

*图 7：A2A 侧重 Agent 间协作，MCP 侧重 Agent 与外部工具及资源的连接。*

| 比较维度 | MCP | A2A |
|---|---|---|
| 核心目标 | 外部能力接入 | Agent 之间的互操作 |
| 主要交互对象 | 工具、资源等 | 其他 Agent |
| 典型用途 | 查询数据库、访问文件、调用工具 | 跨系统委派任务、交换执行结果 |
| 所属层次 | 能力接入层 | 智能体协作通信层 |

两种协议可以组合使用，而不是相互替代。参见 [A2A Protocol — A2A and MCP](https://a2a-protocol.org/latest/topics/a2a-and-mcp/)。

对于同一应用内部的多 Agent 协作，直接使用框架接口或 Python 函数即可，通常无须引入 A2A。

MCP 的详细机制参见 [AG-08《Model Context Protocol（MCP）》](08-mcp.md)。

## 5. 协作冲突与运行时控制

### 5.1 任务冲突与结果冲突

多个 Agent 独立执行任务时，可能产生相互矛盾的行为或结果。

| 冲突类型 | 示例 | 处理方法 |
|---|---|---|
| 任务重复 | 两个 Agent 检索相同资料 | 明确子任务边界、任务去重 |
| 事实冲突 | 两个 Agent 得到不同的统计数据 | 核对数据来源、统计口径和时间范围 |
| 状态冲突 | 多个 Agent 同时修改同一状态字段 | 明确写入所有权、定义合并规则 |
| 操作冲突 | 多个 Agent 重复修改同一订单 | 幂等控制、事务及授权检查 |
| 目标冲突 | 执行 Agent 追求速度，审核 Agent 追求质量 | 统一业务目标和验收条件 |

对于事实冲突，不能简单地认为多个 Agent 投票得出的结果一定正确。

多个 Agent 可能使用相同的模型、相同的知识来源，从而产生相关性错误。对于重要事实，应优先通过原始数据、权威来源或确定性程序进行验证。

### 5.2 并发状态更新

当多个 Agent 并行执行任务时，共享状态可能出现并发写入问题。

例如，Agent A 和 Agent B 同时读取原始状态，然后分别写入各自的结果。如果系统直接覆盖整个状态，较早写入的结果可能被后续更新覆盖。

![错误方式：覆盖式更新；正确方式：按规则合并增量](assets/09-multi-agent/08-concurrent-state-merge.svg)

*图 8：并行执行时，应避免直接覆盖共享状态。*

常见的处理方式包括独立结果字段、追加式更新、Reducer 合并函数、数据库事务和版本控制。

例如，在 LangGraph 中可以使用 Reducer 定义同一状态字段的更新合并规则。对于涉及数据库和外部业务系统的并发写入，则仍需依赖相应的事务和并发控制机制。参见 [LangGraph — Graph API](https://docs.langchain.com/oss/python/langgraph/use-graph-api)。

框架中的状态合并不等同于数据库事务，也不能自动解决外部业务操作的冲突。

### 5.3 循环协作与终止控制

多 Agent 之间可能出现无限委派、反复交接或重复审核。

```text
Agent A → Agent B → Agent A → Agent B → ...
```

因此，除了单个 Agent 的运行限制，还应设置全局协作限制。

| 控制机制 | 作用 |
|---|---|
| 最大委派深度 | 防止子 Agent 不断创建或调用下级 Agent |
| 最大交接次数 | 防止 Agent 之间反复转移控制权 |
| 最大审核轮次 | 防止生成与审核无限循环 |
| 全局 Token 预算 | 限制所有 Agent 的总消耗 |
| 全局执行超时 | 避免系统长期无法结束 |
| 任务完成条件 | 明确成功、失败、部分完成及人工介入条件 |

这些限制应当由运行时程序实施，而不是仅依靠 Prompt 要求 Agent 自行遵守。

### 5.4 权限控制与故障恢复

多 Agent 架构进一步扩大了系统的执行路径和信任边界，需要关注以下问题。

| 工程问题 | 设计原则 |
|---|---|
| 权限继承 | 子 Agent 不应自动获得父 Agent 的全部权限 |
| 间接提示词注入 | 其他 Agent 的输出同样可能包含不可信指令 |
| 局部执行失败 | 区分必要子任务与可选子任务，决定重试、降级或终止 |
| 重复执行 | 对具有副作用的业务操作实施幂等和去重 |
| 人工审批 | 高风险操作必须经过统一审批，不得通过委派绕过 |
| 运行恢复 | 保存子任务状态和产物，避免恢复时重复执行已完成任务 |

需要特别注意的是，Supervisor 本身也是一个可能产生错误决策的 Agent，不能将其视为可信的安全控制器。

真正的权限校验、预算控制、审批、结果验证和恢复机制应由 Agent Harness 及外部业务系统负责。

相关机制参见 [AG-07《Agent Harness 与人机协同》](07-agent-harness.md)。

## 6. 多智能体系统的性能与成本

### 6.1 Token 消耗与通信开销

多 Agent 系统的模型调用总成本近似为所有 Agent 的模型调用成本之和：

$$
C_{\mathrm{total}}=\sum_{i=1}^{N}C_i
$$

其中：

- $N$ 为参与本次任务的 Agent 数量。
- $C_i$ 为第 $i$ 个 Agent 在本次任务中的全部模型调用成本。

这里仅计算模型调用成本，实际系统还需要考虑工具服务、存储和计算资源等开销。

多 Agent 架构通常会引入额外的系统指令、任务委派消息、执行结果传递以及汇总和审核过程。

因此，即使每个子 Agent 的上下文较小，系统整体 Token 消耗也可能高于单 Agent。

上下文隔离能够降低不必要的重复输入，但不能保证总成本一定下降。

### 6.2 并行执行与响应延迟

假设多个子任务之间相互独立，不考虑资源竞争、限流以及额外的调度开销。

串行执行的耗时近似为：

$$
T_{\mathrm{serial}}=\sum_{i=1}^{N}T_i
$$

并行执行的耗时近似为：

$$
T_{\mathrm{parallel}}=\max(T_1,T_2,\ldots,T_N)
$$

考虑任务分发和结果汇总后：

$$
T_{\mathrm{total}}\approx
T_{\mathrm{dispatch}}
+\max_i(T_i)
+T_{\mathrm{merge}}
$$

**串行与并行执行耗时对比**

假设任务 A、B、C 分别耗时 4、6、3 秒，暂不计调度与汇总开销。

![串行执行共 13 秒，并行执行共 6 秒的耗时对比](assets/09-multi-agent/09-serial-parallel-latency.svg)

*图 9：并行执行可以缩短独立子任务的等待时间，但不一定降低模型调用总成本。图中为假设数据，并非实际性能测试结果。*

实际系统的延迟还会受到 API 限流、网络请求、工具响应时间、并发数量以及任务依赖关系的影响。

对于存在依赖关系的复杂任务，整体耗时主要取决于执行图中的关键路径及额外的调度开销。

Anthropic 公开的多智能体研究系统也是利用多个 Agent 独立检索和并行探索的典型案例，同时其工程经验指出，多智能体系统会带来较大的 Token 消耗与协调成本。参见 [Anthropic — How we built our multi-agent research system](https://www.anthropic.com/research/multi-agent-research-system)。

### 6.3 性能优化原则

多 Agent 系统的性能优化应围绕实际任务需求进行，而不是盲目增加 Agent 数量。

| 优化方法 | 主要目的 |
|---|---|
| 减少不必要的 Agent | 降低模型调用次数 |
| 精简跨 Agent 消息 | 降低通信和上下文消耗 |
| 并行独立子任务 | 降低响应延迟 |
| 按任务复杂度分配模型 | 平衡模型能力与成本 |
| 限制最大并发数量 | 避免资源竞争和 API 限流 |
| 使用普通程序替代简单 Agent | 提高确定性和运行效率 |

例如，统计求和、格式转换、字段校验等具有确定性规则的操作，应优先通过普通函数完成，而不是分别创建专门的 Agent。

## 7. 多智能体系统的工程实现

### 7.1 基于 LangChain 与 LangGraph 实现

在 Python 技术栈中，可以使用 LangChain 构建专业 Agent，并使用 LangGraph 管理多个 Agent 之间的状态及执行流程。

| 系统设计概念 | LangChain / LangGraph 实现方式 |
|---|---|
| 专业 Agent | 独立的 Agent 实例 |
| Agent as Tool | 将子 Agent 的调用封装为工具 |
| Supervisor | 主 Agent 或包含协调逻辑的 Node |
| 共享状态 | State |
| Agent 间路由 | 条件边、Command 等 |
| 动态并行任务 | Send 等机制 |
| 子 Agent 工作流 | Subgraph |
| 状态合并 | Reducer |
| 暂停与恢复 | Interrupt、Checkpoint |

LangGraph 本身是有状态执行与编排框架，并不要求图中的所有节点都是 Agent。一个节点可以是普通函数、模型调用、工具执行器，也可以是具有独立执行过程的 Agent。

因此，可以将多 Agent 与确定性工作流组合在同一个执行图中。

具体框架接口和运行机制参见 [AG-05《LangChain 组件与抽象》](05-langchain.md) 和 [AG-06《LangGraph 有状态智能体》](06-langgraph.md)。

### 7.2 多智能体编排示例

以企业经营分析助手为例，系统需要完成以下任务：

- 查询业务数据库，获取经营指标。
- 检索企业知识库，获取相关业务背景。
- 综合信息生成经营分析报告。
- 检查报告内容与原始数据是否一致。

采用并行分析、串行生成和有限审核循环的组合架构。

![企业经营分析多智能体工作流](assets/09-multi-agent/10-business-analysis-workflow.svg)

*图 10：企业经营分析多智能体工作流。审核未通过时有限次返回修改，超过限制则转人工或终止。*

其编排逻辑可以表示为以下 Python 风格伪代码：

```python
async def run_workflow(user_goal):
    plan = await supervisor.plan(user_goal)

    data, research = await asyncio.gather(
        data_agent.run(plan.data_task),
        research_agent.run(plan.research_task),
    )

    report = await report_agent.run(data, research)

    for attempt in range(3):
        review = await review_agent.run(report, data, research)

        if review.passed:
            return report

        if attempt < 2:
            report = await report_agent.revise(
                report, review.feedback
            )

    return {"status": "needs_review"}
```

该示例展示了以下设计特点：

- 使用 Supervisor 负责初始任务规划。
- 将独立的子任务并行执行。
- 由专业 Agent 负责各自的局部任务。
- 通过程序控制执行顺序和审核上限。
- 无法达到验收条件时进入人工处理状态。

其中 `plan()`、`run()`、`revise()` 为示意性的自定义接口，不是特定框架的实际 API。该伪代码省略了状态持久化、异常处理、权限校验及全局预算控制。

这个架构结合了 Agent 的自主决策能力与程序化编排的确定性，是企业 AI 应用中值得优先掌握的设计思路。

### 7.3 在 AI 全栈系统中的集成

多智能体系统通常位于后端应用的业务编排层，通过统一的 API 向前端提供服务。

![多智能体系统在典型 AI 全栈应用中的架构位置](assets/09-multi-agent/11-fullstack-integration.svg)

*图 11：多智能体系统在典型 AI 全栈应用中的架构位置。*

前端通常不需要直接与每个 Agent 通信，而是通过统一的后端接口提交任务，并接收整体任务的状态变化。

例如，后端可以通过 SSE 返回以下业务事件：

| 事件 | 含义 |
|---|---|
| `task_started` | 整体任务开始 |
| `agent_started` | 某个 Agent 开始执行 |
| `agent_completed` | 某个 Agent 完成子任务 |
| `agent_failed` | 某个 Agent 执行失败 |
| `approval_required` | 任务等待人工审批 |
| `task_completed` | 整体任务完成 |

以上事件名称为应用层契约示例，不是 SSE 或 LangGraph 的标准事件名称。

通过统一事件接口，前端能够展示多个 Agent 的任务进度、执行结果及审批状态，而不需要暴露内部 Prompt、敏感数据或模型私有推理过程。

相关前后端机制参见 [BE-11《流式响应与实时通信》](../03-backend/11-streaming-apis.md) 和 [FE-08《AI 产品交互与流式界面》](../04-frontend/08-ai-product-ui.md)。

### 7.4 主流实现方案

对于 AI 全栈开发岗位，不需要同时掌握大量多智能体框架。重点是理解通用协作机制，并掌握一种主力实现方案。

| 技术方案 | 主要特点 | 学习建议 |
|---|---|---|
| Python + LLM SDK | 自定义 Agent 及协作逻辑，控制粒度高 | 理解底层实现 |
| LangChain + LangGraph | 专业 Agent、有状态工作流、显式编排 | 主力技术路线 |
| OpenAI Agents SDK | 提供 Agent、Agents as Tools、Handoff 等抽象 | 了解替代方案 |

框架的选择主要取决于模型生态、状态管理需求、任务控制复杂度以及系统的可维护性。

不应因为采用了某个多 Agent 框架，就默认应用必须使用多智能体架构。

## 8. 多智能体系统的评测与架构选型

### 8.1 多 Agent 特有的评测问题

除了单 Agent 的任务成功率、执行成本和工具调用正确率，多 Agent 系统还应关注协作层面的表现。

| 评测维度 | 主要检查内容 |
|---|---|
| 任务分配 | 是否选择了正确的 Agent |
| 任务交接 | 上下文是否完整，控制权是否正确转移 |
| 协作效率 | 是否存在重复执行、无效委派 |
| 结果汇总 | 是否遗漏或错误合并子任务结果 |
| 冲突处理 | 是否能够发现并处理相互矛盾的结果 |
| 故障隔离 | 单个 Agent 失败是否导致不必要的整体失败 |
| 全局成本 | 协作收益是否足以抵消额外开销 |

故障分析时，应当为整体任务、各个子任务及工具调用建立可关联的执行轨迹，以区分问题发生在任务分配、局部执行、通信传递还是结果汇总阶段。

评测的通用方法参见 [AG-10《Agent 评测与故障分析》](10-agent-evaluation.md)。

### 8.2 什么时候需要多 Agent

以下情况适合考虑多智能体架构：

- 任务可以分解为多个相对独立的专业子任务。
- 不同任务需要明显不同的工具、知识、指令或权限。
- 单 Agent 管理大量工具时出现明显的选择困难。
- 单 Agent 的上下文过于复杂，且可以通过职责划分有效隔离。
- 多个子任务可以并行执行，并能够带来实际的性能或质量收益。
- 不同业务能力需要由不同团队独立开发和维护。

相反，如果任务流程明确、工具数量较少、各步骤强依赖相同上下文，或者主要操作能够通过确定性程序完成，通常没有必要引入多 Agent。

### 8.3 架构复杂度的选择

![从低复杂度到高复杂度的 AI 应用架构选型思路](assets/09-multi-agent/12-architecture-selection.svg)

*图 12：从低复杂度到高复杂度的 AI 应用架构选型思路。*

| 业务场景 | 建议架构 |
|---|---|
| 固定规则的数据统计 | 普通程序 |
| 文档解析、信息提取与格式转换 | AI Workflow |
| 企业知识库问答 | RAG，必要时结合单 Agent |
| 需要自主调用多个工具的业务助手 | 单 Agent |
| 复杂、多来源的综合研究 | Supervisor + Subagents |
| 多专业领域的客服系统 | Router 或 Handoff |
| 跨独立系统的 Agent 协作 | 服务接口或 A2A |

架构选型应当以业务任务为出发点，从能够满足需求的最简单方案开始，再根据真实的评测结果逐步引入多 Agent。

**多智能体系统的目标不是增加智能体数量，而是在可控的成本和复杂度下，通过合理分工提高整体任务的完成能力。**

## 9. 知识自检

完成本教程后，应能够回答以下问题：

1. 什么是多智能体系统？多个 LLM 调用为什么不一定构成多智能体系统？
2. Supervisor、Router、Agents as Tools 和 Handoff 有什么区别？
3. 串行、并行和反馈循环分别适用于什么任务？
4. 为什么多 Agent 系统需要进行上下文隔离？
5. 多个 Agent 并发更新共享状态时，如何避免结果丢失？
6. A2A 与 MCP 分别解决什么问题？
7. 为什么多 Agent 系统可能缩短执行时间，却增加运行成本？
8. 如何防止无限委派、权限扩大及重复执行？
9. 如何使用 LangChain 和 LangGraph 组织多个专业 Agent？
10. 什么情况下应该选择多 Agent，而不是继续优化单 Agent？

## 参考资料

| 资料 | 主要参考内容 |
|---|---|
| [LangChain — Multi-agent](https://docs.langchain.com/oss/python/langchain/multi-agent) | 多智能体架构与模式选型 |
| [LangChain — Subagents](https://docs.langchain.com/oss/python/langchain/multi-agent/subagents) | 监督者模式、子 Agent 与上下文隔离 |
| [LangChain — Handoffs](https://docs.langchain.com/oss/python/langchain/multi-agent/handoffs) | 控制权交接与状态驱动的行为切换 |
| [LangGraph — Graph API](https://docs.langchain.com/oss/python/langgraph/use-graph-api) | 状态管理与图编排 |
| [OpenAI Agents SDK — Agent Orchestration](https://openai.github.io/openai-agents-python/multi_agent/) | Agents as Tools、Handoff 与程序化编排 |
| [Anthropic — How we built our multi-agent research system](https://www.anthropic.com/research/multi-agent-research-system) | 多智能体系统的工程实践、并行与成本 |
| [A2A Protocol — A2A and MCP](https://a2a-protocol.org/latest/topics/a2a-and-mcp/) | 智能体通信协议及其与 MCP 的关系 |
