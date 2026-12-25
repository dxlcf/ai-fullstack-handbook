---
read_date: null
is_read: false
mastery: null
---

# Agent 基本原理

- **教程 ID：** AG-01
- **所属模块：** AI Agent、MCP 与智能体工程
- **学习优先级：** P0（核心）
- **前置知识：** [LM-06《结构化输出与 Function Calling》](../05-llm/06-structured-output-and-tool-calling.md)、[LM-08《Context Engineering》](../05-llm/08-context-engineering.md)
- **官方资料查阅日期：** 2026-12-01
- **最后更新日期：** 2026-12-01

## 1. 学习目标与适用范围

智能体（Agent）是大语言模型应用开发的重要方向。普通 LLM 应用主要利用模型完成内容生成，而 Agent 进一步利用模型进行任务决策、工具调用和多步骤任务执行，使 AI 系统能够根据外部环境的反馈动态调整行为。

对于 AI 全栈开发工程师，需要重点掌握以下知识：

- Agent 的基本概念、核心组件和系统架构。
- Agent 与普通 LLM 应用、RAG 和 Workflow 的区别。
- 感知、决策、行动与反馈机制。
- Agent Loop 的运行原理。
- ReAct 的基本思想与执行过程。
- Agent 的终止条件、技术局限及适用场景。

本篇重点建立 Agent 的基础知识体系，不深入展开任务规划算法、工具设计、记忆管理、MCP 协议和 LangGraph 框架 API，这些内容由后续专题负责。

## 2. Agent 的基本概念

### 2.1 为什么需要 Agent

普通大语言模型应用通常采用请求—响应模式：用户提出问题，应用程序调用大语言模型，模型生成回答。

这种模式适合文本生成、信息总结、翻译和知识问答等任务，但对于需要获取实时信息、执行外部操作以及根据中间结果动态调整步骤的复杂任务，仅依靠一次模型调用往往是不够的。

例如，用户向工业 AI 系统提出以下任务：

> 分析设备 M001 最近出现异常振动的原因，并生成故障诊断报告。

完成这一任务可能需要查询设备运行数据、获取历史维修记录、调用故障诊断算法、检索设备技术手册、判断证据是否充分，最终生成诊断报告。

其中，部分操作是否需要执行，以及执行顺序如何安排，可能只有在获得前面的执行结果之后才能确定。

Agent 的价值就在于让大语言模型参与这一动态任务执行过程，而不仅仅是生成最终答案。

### 2.2 什么是 Agent

在大语言模型应用开发语境下，智能体（Agent）是指一种以大语言模型为核心决策组件，围绕任务目标，利用上下文信息和外部工具，在运行时约束下动态执行任务的软件系统。

Agent 通常能够根据当前任务状态选择下一步行动，并利用行动产生的结果继续进行决策。Anthropic 和 LangChain 的相关资料均强调了模型驱动决策、工具使用与迭代执行的重要性。参见 [Anthropic — Building Effective Agents](https://www.anthropic.com/engineering/building-effective-agents) 和 [LangChain — Agents](https://docs.langchain.com/oss/python/langchain/agents)。

从工程角度，可以将 Agent 的组成简化为：

$$
\text{Agent}=\text{LLM}+\text{Harness}
$$

其中，LLM 负责理解任务和生成决策，智能体运行支撑体系（Agent Harness）负责组织上下文、提供工具、管理状态、执行操作及约束运行过程。

这是一种工程上的概念表达，而不是严格的数学定义或统一的行业标准。

需要注意，**Agent 不是一种新的大语言模型，而是一种围绕模型构建的应用系统架构。** 同一个大语言模型既可以用于普通问答系统，也可以作为 Agent 的核心决策组件。

### 2.3 Agent 的基本特征

| 特征 | 含义 |
|---|---|
| 目标导向（Goal-oriented） | 围绕特定任务目标开展操作 |
| 自主性（Autonomy） | 在允许的范围内动态选择下一步行动 |
| 工具使用（Tool Use） | 借助外部工具获取信息或执行操作 |
| 交互性（Interaction） | 与外部环境、业务系统或用户交互 |
| 反馈驱动（Feedback-driven） | 根据执行结果调整后续决策 |
| 迭代执行（Iteration） | 通过多轮决策与行动推进任务 |

Agent 的自主性并不意味着完全脱离程序控制。实际系统中的可用工具、操作权限、执行范围和终止条件仍然由开发者及运行环境决定。

## 3. Agent 的核心组成与系统架构

### 3.1 核心组件

![典型 LLM Agent 的系统架构](assets/01-agent-fundamentals/01-agent-architecture.svg)

*图 1　典型 LLM Agent 的系统架构*

一个典型的 Agent 系统涉及以下组件：

| 组件 | 英文 | 核心职责 |
|---|---|---|
| 大语言模型 | LLM | 理解任务、选择行动、分析结果 |
| 任务目标 | Goal | 定义需要完成的任务及要求 |
| 上下文 | Context | 向模型提供当前决策所需的信息 |
| 工具 | Tools | 提供查询、计算及业务操作能力 |
| 状态 | State | 记录当前任务的执行进度及中间结果 |
| 记忆 | Memory | 保存和获取需要在后续决策中复用的信息 |
| 执行器 | Executor | 验证并执行模型提出的工具调用请求 |
| 运行控制 | Runtime Control | 管理执行循环、权限、预算及终止条件 |
| 外部环境 | Environment | 提供 Agent 可以访问或操作的外部资源 |

这些组件是逻辑上的职责划分，不一定对应独立的软件服务。简单 Agent 可以通过一个 Python 程序实现，并不一定需要独立的长期记忆系统或任务规划模块。

### 3.2 LLM 与 Agent 运行程序的职责划分

这是理解 Agent 工程实现时最重要的知识之一。

| LLM 负责什么 | Agent 运行程序负责什么 |
|---|---|
| 理解用户任务 | 初始化任务状态 |
| 判断下一步需要做什么 | 构建模型上下文 |
| 选择工具并生成参数 | 验证参数和操作权限 |
| 分析工具返回的结果 | 实际执行工具 |
| 生成任务结果 | 管理循环与验证终止条件 |

例如，模型可以提出查询设备运行数据的工具调用请求，但真正连接数据库、执行 SQL 查询并返回数据的是应用程序或受控工具服务，而不是模型本身。

因此，Agent 开发不仅涉及 Prompt 设计和模型调用，还涉及传统的软件工程、业务逻辑和系统架构设计。

## 4. Agent 与其他 LLM 应用架构的区别

### 4.1 Agent 与普通 LLM 应用

![普通 LLM 应用与 Agent 应用的执行机制](assets/01-agent-fundamentals/02-llm-vs-agent.svg)

*图 2　普通 LLM 应用与 Agent 应用的执行机制*

普通 LLM 应用主要关注如何根据输入生成合适的输出，而 Agent 更关注如何通过一系列行动完成任务。

普通聊天机器人即使支持多轮对话，也不一定属于 Agent，因为每轮对话仍可能完全由用户驱动，而不是由系统自主推进任务。

### 4.2 Agent 与 Workflow

工作流（Workflow）是指通过预先定义的执行步骤、条件和依赖关系完成任务的程序组织方式。

Agent 和 Workflow 最重要的区别在于：**任务执行路径主要由开发者预先规定，还是由模型根据任务状态动态决定。**

![固定执行路径与模型驱动的动态执行路径](assets/01-agent-fundamentals/03-workflow-vs-agent.svg)

*图 3　固定执行路径与模型驱动的动态执行路径*

| 对比维度 | Workflow | Agent |
|---|---|---|
| 控制主体 | 预定义程序逻辑 | 模型参与动态决策 |
| 执行路径 | 提前定义 | 根据任务状态动态选择 |
| 自主性 | 相对较低 | 相对较高 |
| 可预测性 | 较高 | 相对较低 |
| 测试与调试 | 相对容易 | 相对复杂 |
| 成本与延迟 | 相对可控 | 可能随执行过程变化 |
| 适用任务 | 流程明确、规则稳定 | 路径不确定、需要动态决策 |

这一划分参考了 [Anthropic — Building Effective Agents](https://www.anthropic.com/engineering/building-effective-agents) 中的架构分类。

Workflow 并不意味着只能线性执行，它同样可以包含条件分支、循环、并行执行和模型参与的路由判断。两者并非绝对互斥，而是体现了不同程度的模型自主性。

实际工程中经常采用混合架构：由 Workflow 控制整体业务流程，在需要灵活判断的环节引入 Agent。

### 4.3 Agent 与 RAG、Function Calling、MCP

| 技术 | 核心解决的问题 | 与 Agent 的关系 |
|---|---|---|
| RAG | 如何获取外部知识并增强生成 | 可以作为 Agent 的知识检索能力 |
| Function Calling | 如何让模型提出工具调用请求 | 为 Agent 提供模型与工具之间的调用机制 |
| Context Engineering | 如何组织模型决策所需的信息 | 为 Agent 的每轮决策提供上下文 |
| MCP | 如何标准化连接外部工具和资源 | 可以作为 Agent 接入外部能力的方式 |
| Agent | 如何动态决策并执行任务 | 将上述能力按需组织成任务执行系统 |

这些技术解决的是不同层次的问题。Agent 不一定需要 RAG 或 MCP，也不需要依赖特定的 Agent 框架才能实现。

RAG 的具体原理参见 [RAG-01《RAG 原理与系统架构》](../06-rag/01-rag-architecture.md)。

## 5. Agent Loop：智能体执行循环

### 5.1 基本运行机制

Agent Loop 是 Agent 最核心的执行机制。它通过持续进行感知、决策、行动和反馈，逐步推进任务，直至满足终止条件。

其基本过程可以概括为四个阶段：

| 阶段 | 英文 | 主要职责 |
|---|---|---|
| 感知 | Perception | 获取用户任务、当前状态和环境信息 |
| 决策 | Decision | 判断当前需要执行什么操作 |
| 行动 | Action | 执行所选工具或其他允许的操作 |
| 反馈 | Feedback | 获取执行结果并更新任务状态 |

![Agent Loop 的基本执行流程](assets/01-agent-fundamentals/04-agent-loop.svg)

*图 4　Agent Loop 的基本执行流程*

在每一轮循环中，模型都可以根据最新的任务状态和工具结果重新选择行动，而不是机械地执行固定步骤。

### 5.2 Agent Loop 的最小实现逻辑

不依赖任何 Agent 框架，可以通过以下 Python 风格伪代码理解 Agent Loop：

```python
state = initialize_state(user_task)

for step in range(max_steps):
    context = build_context(state)
    response = call_llm(context, tools)

    if response.is_final:
        return validate_final_result(response, state)

    if not response.tool_calls:
        return handle_unexpected_response(response, state)

    for tool_call in response.tool_calls:
        result = validate_and_execute(tool_call)
        state = update_state(state, tool_call, result)

return handle_step_limit(state)
```

上述代码仅用于展示运行机制，并非可以直接运行的完整程序。

其中，`call_llm()` 负责调用模型，`validate_and_execute()` 负责实际执行工具，`update_state()` 将工具结果纳入任务状态，而 `build_context()` 根据最新状态构建下一轮模型所需的上下文。

实际系统还需要处理超时、取消、权限、人工审批、异常恢复和结果验证等问题。

**从实现角度看，Agent Loop 本质上是一个由模型参与决策、由程序控制执行的反馈循环。**

### 5.3 状态与上下文在循环中的作用

Agent 的每轮决策都需要利用之前的执行结果，因此必须区分任务状态与模型上下文。

例如，Agent 在第一轮调用工具获取设备振动数据，在第二轮调用故障诊断算法时，就需要获得第一轮的数据或对应的数据引用。

- **State（状态）：** 系统保存的任务进度、工具结果及其他运行信息。
- **Context（上下文）：** 从状态及其他信息来源中选取并提供给当前模型调用的信息。

状态不必全部放入上下文。对于较长的任务，系统可以仅提供当前决策所需的信息，以减少 Token 消耗和无关信息干扰。

上下文管理机制参见 [LM-08《Context Engineering》](../05-llm/08-context-engineering.md)。状态持久化和记忆管理在 [AG-04《状态、检查点与记忆》](04-state-and-memory.md)中详细介绍。

## 6. ReAct：推理与行动相结合

### 6.1 什么是 ReAct

ReAct（Reasoning and Acting）是一种将推理与行动交替结合的方法，由 Yao 等人在 2022 年首次公开的论文《ReAct: Synergizing Reasoning and Acting in Language Models》中提出，后发表于 ICLR 2023。

ReAct 的核心思想是让模型在任务执行过程中通过行动获取外部信息，并根据这些信息调整后续判断，而不是仅依靠模型内部知识完成全部推理。参见 [Yao et al. — ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/abs/2210.03629)。

经典 ReAct 通常使用三个概念描述执行过程：

| 阶段 | 含义 |
|---|---|
| Thought | 对当前任务进行分析，确定下一步方向 |
| Action | 选择并调用外部工具 |
| Observation | 获取工具执行结果或环境反馈 |

![ReAct 的推理、行动与观察循环](assets/01-agent-fundamentals/05-react-loop.svg)

*图 5　ReAct 的推理、行动与观察循环*

### 6.2 ReAct 执行示例

以设备异常振动诊断为例，假设 Agent 可以访问设备数据、诊断算法和知识库。以下是一个使用模拟数据的执行过程。

| 轮次 | 决策摘要 | Action | Observation |
|---|---|---|---|
| 1 | 首先获取设备运行数据 | `get_device_data()` | 振动幅值和轴承温度升高 |
| 2 | 需要分析振动异常特征 | `analyze_vibration()` | 检测到轴承故障相关频率成分 |
| 3 | 需要查询历史维修情况 | `get_maintenance_history()` | 发现近期润滑维护记录缺失 |
| 4 | 查询设备手册确认维护要求 | `search_knowledge_base()` | 获取轴承润滑与检查规范 |
| 5 | 汇总证据，生成诊断结果 | 结束工具调用 | 返回疑似故障及检查建议 |

最终，Agent 可以根据获取的证据生成诊断报告，并明确区分已确认的异常现象、推测的故障原因和需要进一步验证的事项。

如果第二轮诊断没有发现明显的轴承故障特征，Agent 也可以选择其他诊断方向。这体现了 ReAct 的反馈驱动特征。

### 6.3 ReAct 与现代工具调用机制

早期 ReAct 实现通常通过 Prompt 引导模型生成具有 Thought、Action、Observation 格式的文本，再由程序解析并执行相关操作。

现代大语言模型通常提供原生 Function Calling 能力，开发者可以直接接收结构化的工具调用请求，并将工具结果回传给模型。

| 对比维度 | 经典 ReAct 实现 | 基于原生工具调用的实现 |
|---|---|---|
| 行动表达 | 特定格式的文本 | 结构化工具调用 |
| 请求解析 | 自定义文本解析 | 模型 API 或 SDK |
| 格式可靠性 | 依赖模型遵守文本格式 | 可通过结构化契约进行约束 |
| 执行机制 | 推理、行动、观察循环 | 模型调用、工具执行、结果反馈循环 |

现代 Agent 不要求模型显式输出 Thought，也不需要获取模型完整的内部推理过程。开发者可以通过工具调用记录、任务状态、决策摘要和执行结果分析系统行为。

ReAct 是一种经典的 Agent 决策模式，但并非所有 Agent 都必须采用 ReAct。

## 7. Agent 的终止条件

Agent Loop 不能无限执行。系统必须设置明确的终止条件，以控制资源消耗并防止重复操作。

| 终止或暂停条件 | 说明 |
|---|---|
| 任务完成 | 已获得满足业务要求的结果 |
| 模型请求结束 | 模型返回最终结果，由运行程序判断是否接受 |
| 最大执行轮数 | 达到预设的循环次数限制 |
| Token 或费用预算 | 达到允许的资源消耗上限 |
| 超时 | 超过任务允许的执行时间 |
| 重复执行或无进展 | 持续调用相同工具，未获得有效的新信息 |
| 无法继续 | 缺少必要数据、权限或可用工具 |
| 人工介入 | 需要用户补充信息或批准操作，暂停执行 |
| 用户取消 | 用户主动终止任务 |

其中，达到预算限制、发生异常和任务成功是不同的结束状态，不能统一视为任务完成。

例如，模型生成了一份设备故障诊断报告，并不代表诊断任务一定成功。如果报告缺少关键证据，系统应当明确标注证据不足，或者根据实际情况继续执行、请求人工介入。

**模型负责提出行动与完成判断，运行程序负责实施最终的执行控制和业务约束。**

更完整的运行时控制机制在 [AG-07《Agent Harness 与人机协同》](07-agent-harness.md)中介绍。

## 8. Agent 在 AI 全栈系统中的应用

### 8.1 典型系统架构

![Agent 在 AI 全栈应用中的典型位置](assets/01-agent-fundamentals/06-fullstack-agent-architecture.svg)

*图 6　Agent 在 AI 全栈应用中的典型位置*

Agent 通常是 AI 全栈系统后端的核心任务执行模块，而不是整个应用系统本身。

| 系统层次 | 主要职责 |
|---|---|
| 前端 | 用户交互、任务提交、执行进度展示、结果呈现 |
| 后端 | API、身份认证、任务管理、流式响应 |
| Agent 执行层 | 模型调用、动态决策、工具选择、执行循环 |
| 工具与业务层 | 知识检索、业务查询、算法执行 |
| 数据与基础设施层 | 数据存储、状态持久化、外部系统连接 |

例如，当用户通过前端提交复杂任务时，后端可以启动 Agent 执行过程，并通过 SSE 向前端发送工具执行状态和任务结果等事件。

这种架构可以将 Agent 的动态决策能力与传统全栈开发中的确定性业务逻辑结合起来。

### 8.2 典型应用场景

| 应用场景 | Agent 的主要能力 |
|---|---|
| AI Coding Agent | 阅读代码、修改文件、执行测试、分析错误 |
| Deep Research Agent | 搜索资料、交叉验证、迭代研究、生成报告 |
| 企业 AI 助手 | 查询业务系统、分析数据、执行授权操作 |
| 数据分析 Agent | 查询数据库、执行分析代码、生成分析报告 |
| 工业故障诊断 Agent | 获取设备数据、调用诊断算法、检索维修知识 |
| 智能客服 Agent | 理解需求、查询订单、处理业务请求 |

这些场景的共同特点是任务通常涉及多种工具、多个执行步骤，以及根据中间结果动态调整后续操作。

## 9. Agent 的技术局限与选型原则

### 9.1 常见工程问题

| 问题 | 产生原因 | 基本解决思路 |
|---|---|---|
| 工具选择错误 | 模型误解任务或工具用途 | 优化工具描述、限制可用工具 |
| 参数生成错误 | 模型输出不符合业务要求 | 参数验证与业务规则检查 |
| 无限循环 | 缺少有效的终止条件 | 设置步数限制和无进展检测 |
| 错误传播 | 后续决策依赖错误的中间结果 | 验证关键执行结果 |
| 成本过高 | 多轮模型调用和上下文增长 | 控制执行预算与任务范围 |
| 执行不稳定 | 模型输出具有非确定性 | 约束关键业务步骤、开展回归评测 |
| 越权操作 | 模型请求超出用户权限 | 在工具执行端实施授权控制 |
| 重复产生副作用 | 工具重试或重复调用写入操作 | 幂等设计、执行记录与人工审批 |

Agent 并不会自动消除大语言模型的幻觉问题。相反，错误决策还可能通过多轮执行被放大，因此需要对关键结果进行独立验证。

### 9.2 什么时候应该使用 Agent

Agent 并非所有 AI 应用的最佳架构。应根据任务复杂度和执行路径的不确定性选择合适的实现方式。

![不同 LLM 应用架构的选型层次](assets/01-agent-fundamentals/07-architecture-selection.svg)

*图 7　不同 LLM 应用架构的选型层次（概念示意，非量化关系）*

| 任务需求 | 优先考虑的架构 |
|---|---|
| 文本翻译、摘要、分类 | 普通 LLM 调用 |
| 企业文档知识问答 | RAG |
| 单次业务数据查询 | Function Calling |
| 固定流程的报告生成 | Workflow |
| 开放式研究与复杂故障分析 | Agent |
| 包含动态判断的标准业务流程 | Workflow + Agent |

实际工程中，应优先采用能够满足需求的最简单架构。只有当预定义流程难以覆盖任务变化，并且动态决策带来的收益足以抵消额外的成本和风险时，才有必要引入更高程度的 Agent 自主性。

对于设备控制、资金交易、生产参数修改等高风险操作，应当由确定性业务逻辑、权限控制及人工审批约束，而不是直接交由模型自主决定。

## 10. 知识自检

以下知识点属于 AI 全栈开发与 Agent 开发岗位需要重点掌握的内容。

| 自检问题 | 应掌握的核心知识 |
|---|---|
| 什么是 Agent？ | 以模型为决策核心、动态执行任务的软件系统 |
| Agent 与普通 LLM 应用有什么区别？ | 内容生成与任务执行的区别 |
| Agent 与 Workflow 有什么区别？ | 模型驱动的动态决策与预定义执行路径 |
| Agent 和 Function Calling 是什么关系？ | 完整任务执行系统与工具调用机制的关系 |
| Agent Loop 如何运行？ | 感知、决策、行动、反馈与终止判断 |
| ReAct 的核心思想是什么？ | 将推理与行动交替结合，利用外部反馈推进任务 |
| 谁真正执行 Agent 的工具调用？ | 应用程序或受控工具服务，而不是模型本身 |
| State 与 Context 有什么区别？ | 系统保存的任务状态与模型当前可访问的信息 |
| 如何防止 Agent 无限执行？ | 步数、时间、费用预算及无进展检测 |
| Agent 必须使用 LangChain 或 LangGraph 吗？ | 不需要，原生模型 API 和普通程序即可实现 |
| 为什么不应将所有 AI 应用设计成 Agent？ | 需要权衡自主性、可靠性、成本和维护复杂度 |

## 参考资料

| 参考资料 | 主要内容 |
|---|---|
| [Anthropic — Building Effective Agents](https://www.anthropic.com/engineering/building-effective-agents) | Agent 与 Workflow 的区别、智能体架构及选型原则 |
| [Yao et al. — ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/abs/2210.03629) | ReAct 原始论文，推理与行动相结合的基本方法 |
| [LangChain — Agents](https://docs.langchain.com/oss/python/langchain/agents) | Agent 执行循环、核心组件与 Harness |
| [Anthropic — Effective Context Engineering for AI Agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) | Agent 上下文管理与动态信息组织 |
