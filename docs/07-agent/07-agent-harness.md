---
read_date: null
is_read: false
mastery: null
---

# Agent Harness 与人机协同

- **教程 ID：** AG-07
- **所属模块：** AI Agent、MCP 与智能体工程
- **学习优先级：** P0（核心）
- **前置知识：** [AG-02《任务规划与工作流编排》](02-planning-and-workflows.md)、[AG-03《Agent 工具设计与执行》](03-agent-tools.md)、[EN-04《AI 应用安全》](../08-engineering/04-ai-security.md)
- **官方资料查阅日期：** 2026-12-01
- **最后更新日期：** 2026-12-01

## 1. 学习目标与适用范围

在前面的教程中，我们已经学习了 Agent 的基本原理、任务规划、工具调用、状态管理和记忆机制。这些技术使 Agent 具备自主完成复杂任务的能力，但要将 Agent 应用于真实业务系统，还需要解决一系列工程问题：如何限制 Agent 的操作范围？如何防止越权调用工具？如何控制运行成本？如何验证任务是否真正完成？如何在必要时引入人工干预？

这些问题属于智能体运行支撑体系（Agent Harness）与人机协同（Human-in-the-Loop，HITL）的研究和工程实践范畴。

对于 AI 全栈开发工程师，本篇重点掌握以下知识：

- Agent Harness 的基本概念、组成及其与 LLM、Agent 框架的关系。
- Harness Engineering 的核心思想。
- 沙箱、工具权限、运行预算与终止机制。
- Guardrails 与任务结果验证机制。
- 人工介入、审批、中断与恢复机制。
- Agent Harness 在 AI 全栈系统中的设计与应用。

本篇重点讲解通用工程机制，不深入操作系统级沙箱实现、通用 AI 攻击与防御、复杂安全治理体系以及具体 Agent 框架的 API。

## 2. Agent Harness 的基本概念

### 2.1 为什么需要 Agent Harness

大语言模型能够理解任务、生成执行计划、选择工具并提出操作请求，但模型本身并不是一个完整的软件执行系统。

例如，用户要求 Agent 分析某台工业设备的异常振动，并生成维修建议。模型可以提出查询传感器数据、调用故障诊断算法和检索维修手册的计划，但还需要其他程序负责：

| 工程问题 | 所需机制 |
|---|---|
| 如何获取设备数据？ | 工具注册与执行 |
| 如何组织多步骤分析？ | Agent Loop 与工作流编排 |
| 如何记录执行进度？ | 状态管理与检查点 |
| 如何防止查询其他企业的数据？ | 权限控制与数据隔离 |
| 如何防止执行恶意代码？ | 沙箱与运行环境隔离 |
| 如何避免反复调用模型？ | 预算与终止控制 |
| 如何确认诊断报告正确？ | 结果验证与反馈 |
| 是否允许修改设备参数？ | 业务规则与人工审批 |

如果缺少这些机制，即使模型具有很强的推理能力，也难以构建稳定、可靠且可控的生产级 Agent 系统。

### 2.2 什么是 Agent Harness

**智能体运行支撑体系（Agent Harness）是围绕大语言模型构建的、用于支持、组织、约束和验证 Agent 执行过程的一组软件机制与运行设施。**

它负责将模型产生的决策转化为受控的软件行为，并将执行结果反馈给模型，推动任务持续进行。

从工程角度，可以采用以下简化关系理解 Agent：

$$
\text{Agent}=\text{LLM}+\text{Harness}
$$

其中，LLM 提供理解、推理和决策能力，Harness 提供实际运行所需的工具、环境、状态、控制与反馈机制。

这是一种便于理解的工程抽象，而不是严格的行业标准定义。不同厂商和框架对 Harness 的具体职责划分可能有所不同。例如，OpenAI 将 Codex Harness 描述为负责上下文管理、工具使用、执行边界、审批及持续任务执行的底层系统。参见 [OpenAI — Unlocking the Codex harness](https://openai.com/index/unlocking-the-codex-harness/)。

### 2.3 Agent Harness 的核心组成

![图 1　Agent Harness 的概念架构](assets/07-agent-harness/01-harness-architecture.svg)

*图 1　Agent Harness 的概念架构*

| 组成模块 | 英文术语 | 核心职责 |
|---|---|---|
| 执行控制 | Runtime Control | 管理 Agent Loop、执行顺序和终止条件 |
| 上下文管理 | Context Management | 为模型提供当前任务所需的信息 |
| 状态管理 | State Management | 保存运行状态、检查点和记忆 |
| 工具执行 | Tool Execution | 将模型的工具请求转化为实际操作 |
| 权限控制 | Policy Enforcement | 判断操作是否允许执行 |
| 沙箱环境 | Sandbox | 隔离代码运行、文件和网络访问 |
| 人机协同 | Human-in-the-Loop | 支持人工确认、审批和干预 |
| 结果验证 | Validation | 判断操作及任务结果是否满足要求 |
| 可观测性 | Observability | 记录执行轨迹、异常和资源消耗 |

这些模块是逻辑上的职责划分，并不意味着必须分别实现为独立服务。简单 Agent 可以在一个 Python 进程中实现大部分机制，复杂 Agent 则可能需要独立的任务服务、执行环境及审批系统。

### 2.4 Agent Harness 与相关概念的区别

| 概念 | 核心职责 |
|---|---|
| LLM | 理解、推理、生成内容与提出决策 |
| Agent | 根据任务目标与环境反馈执行行动 |
| Agent Loop | 组织模型决策、工具执行与反馈循环 |
| Agent Runtime | 实际运行 Agent 的执行机制与运行时组件 |
| Agent Harness | 提供 Agent 执行所需的完整支撑、约束和验证机制 |
| Agent Framework | 提供构建 Agent 的软件抽象、接口和开发工具 |
| Sandbox | 提供受限、隔离的执行环境 |

Agent Runtime 与 Agent Harness 在实际技术资料中存在一定的概念重叠。通常可以将 Runtime 理解为执行核心，而 Harness 更强调围绕模型建立的整体工程支撑体系。

LangChain、LangGraph 和 OpenAI Agents SDK 都能够提供构建 Harness 所需的部分能力，但使用这些框架并不意味着系统已经具备完整的权限控制、业务审批和安全隔离机制。

## 3. Harness Engineering

### 3.1 什么是 Harness Engineering

Harness Engineering（智能体运行支撑体系工程）是指通过设计和改进 Agent 的执行环境、工具、上下文、约束规则与反馈机制，使模型能够更加可靠地完成实际任务的工程方法。

它关注的核心问题不是如何训练一个能力更强的模型，而是**如何让现有模型在合理的环境和约束下充分发挥能力。**

例如，一个代码 Agent 无法正确修复软件缺陷，原因不一定是模型推理能力不足，也可能是：

- 无法获得项目的架构和接口说明。
- 缺少运行代码及测试程序的工具。
- 无法观察应用程序的实际运行结果。
- 缺少明确的任务验收标准。
- 修改代码后没有执行自动化验证。

Harness Engineering 就是通过完善这些条件，提高 Agent 完成任务的可靠性。

### 3.2 Prompt Engineering、Context Engineering 与 Harness Engineering

| 对比维度 | Prompt Engineering | Context Engineering | Harness Engineering |
|---|---|---|---|
| 中文名称 | 提示词工程 | 上下文工程 | 智能体运行支撑体系工程 |
| 主要对象 | 模型指令 | 模型输入的信息环境 | Agent 的完整执行系统 |
| 核心问题 | 如何表达任务？ | 应向模型提供哪些信息？ | 如何让 Agent 可靠地完成任务？ |
| 主要手段 | 指令、示例、输出格式 | 检索、选择、压缩、记忆 | 工具、沙箱、权限、验证、审批 |
| 典型目标 | 改善模型输出 | 提升信息利用效率 | 提升任务执行的可靠性与可控性 |

![图 2　三种工程方法的关注范围（概念性示意，非严格分类）](assets/07-agent-harness/02-engineering-scope.svg)

*图 2　三种工程方法的关注范围（概念性示意，非严格分类）*

三者并不是相互替代的技术。在 Agent 应用中，提示词和上下文工程通常都是 Harness Engineering 的重要组成部分。

### 3.3 Harness Engineering 的核心设计思想

| 设计原则 | 说明 |
|---|---|
| 环境可理解（Legibility） | 让 Agent 能够理解项目结构、业务规则及工具用途 |
| 操作可执行（Executability） | 提供完成任务所需的工具和运行环境 |
| 行为可约束（Controllability） | 通过程序规则限制权限、操作范围和资源消耗 |
| 结果可验证（Verifiability） | 使用测试、业务规则或实际环境反馈验证结果 |
| 任务可恢复（Recoverability） | 保存执行进度，支持中断后继续运行 |
| 过程可观测（Observability） | 记录执行行为、失败原因及资源使用情况 |

OpenAI 在 2026 年发布的 Harness Engineering 工程案例中，通过完善代码仓库知识、自动化测试、架构约束和反馈机制，提高了 Codex 执行软件开发任务的能力。Anthropic 的长任务 Agent 研究也强调了进度记录、增量执行以及端到端测试的重要性。参见 [OpenAI — Harness engineering](https://openai.com/index/harness-engineering/) 和 [Anthropic — Effective harnesses for long-running agents](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents)。

这些案例体现了一个重要的工程思想：当 Agent 无法可靠完成任务时，除了调整模型和提示词，还应检查其工具、环境、执行约束和反馈机制是否存在不足。

## 4. Agent 的运行时控制机制

运行时控制（Runtime Control）的主要目标是保证 Agent 在明确的权限、资源和任务边界内运行。

### 4.1 Sandbox：沙箱与执行环境

沙箱（Sandbox）是一种受限制的隔离执行环境，用于控制程序能够访问的资源及执行的操作。

当 Agent 具有代码执行、Shell 命令、文件操作或浏览器操作能力时，其行为可能直接影响计算机环境，因此需要建立独立的执行边界。

| 限制维度 | 控制方式 |
|---|---|
| 文件系统 | 限制可读、可写目录 |
| 网络访问 | 限制可访问的网络和外部服务 |
| 进程权限 | 限制系统操作与特权命令 |
| 计算资源 | 限制 CPU、内存和磁盘使用量 |
| 执行时间 | 设置命令和任务超时 |
| 数据与凭证 | 隔离不同用户的数据，限制密钥访问 |

常见的隔离方式包括受限进程、容器和虚拟机（VM）。具体选择取决于执行代码的可信程度、隔离强度要求和运行成本。

需要注意，Docker 容器并不天然等同于安全沙箱。如果容器具有过高权限、挂载宿主机敏感目录或可以访问宿主机 Docker Socket，隔离效果可能被破坏。

在生产系统中，可以进一步将 Agent 的控制逻辑和实际执行环境分离。

![图 3　Agent 控制平面与沙箱执行平面分离](assets/07-agent-harness/03-sandbox-planes.svg)

*图 3　Agent 控制平面与沙箱执行平面分离*

这种架构能够减少模型生成的代码对身份认证、审批记录和核心业务服务的直接影响。OpenAI Agents SDK 的 Sandbox Agents 也采用了类似的控制与计算环境分离设计。参见 [OpenAI — Sandbox Agents](https://developers.openai.com/api/docs/guides/agents/sandboxes)。

对于仅通过受控 API 查询数据的 Agent，不一定需要额外的代码执行沙箱，但仍需要工具权限和数据访问控制。

### 4.2 工具权限与操作许可

模型能够生成某个工具的调用请求，并不意味着它具有执行该工具的权限。

工具权限控制通常包含三个层次：

| 层次 | 控制内容 | 示例 |
|---|---|---|
| 工具级权限 | 是否允许使用某个工具 | 普通用户不能使用删除设备工具 |
| 资源级权限 | 是否允许访问指定资源 | 用户只能查询所属工厂的数据 |
| 操作级权限 | 是否允许执行具体操作 | 可以查询生产参数，但不能修改 |

实际权限应当根据用户身份、任务范围、业务规则及当前运行环境，由后端可信程序进行判断，而不是由 LLM 自行决定。

一种常见的权限策略是将工具调用划分为三类：

| 策略 | 英文 | 处理方式 |
|---|---|---|
| 允许 | Allow | 通过检查后自动执行 |
| 需要审批 | Require Approval | 暂停任务，等待授权人员确认 |
| 拒绝 | Deny | 禁止执行并返回原因 |

例如：

| Agent 工具 | 示例权限策略 |
|---|---|
| `query_device_status` | 授权范围内自动执行 |
| `search_maintenance_manual` | 授权范围内自动执行 |
| `run_diagnosis_model` | 在资源预算内自动执行 |
| `create_maintenance_order` | 根据业务规则要求审批 |
| `delete_production_records` | 默认拒绝 |
| `modify_plc_parameters` | 禁止 Agent 直接执行，交由专门控制系统处理 |

工具注册时的筛选、执行前的权限检查和目标业务系统自身的授权控制应共同发挥作用。

**人工审批不能替代权限检查，也不能突破系统规定的硬性安全边界。**

身份认证与授权基础参见 [BE-09《认证、授权与会话管理》](../03-backend/09-authentication-and-authorization.md)，工具执行机制参见 [AG-03《Agent 工具设计与执行》](03-agent-tools.md)。

### 4.3 Guardrails：运行护栏

运行护栏（Guardrails）是用于检查、限制或阻止 Agent 不符合预期的输入、输出和操作行为的机制。

按照检查位置，可以划分为以下类型：

| 类型 | 检查对象 | 示例 |
|---|---|---|
| Input Guardrail | 用户输入 | 检查输入范围及敏感信息 |
| Tool Input Guardrail | 工具调用参数 | 检查 SQL 操作类型、文件路径 |
| Tool Output Guardrail | 工具返回结果 | 检查敏感数据、异常结果 |
| Output Guardrail | 模型最终输出 | 检查输出格式、隐私及业务约束 |

护栏可以通过确定性规则、数据验证程序、分类模型或其他审核机制实现。

例如，Pydantic 可以检查工具参数的数据类型和取值范围，业务代码可以验证资源访问权限，审核模型可以辅助判断操作是否符合任务意图。

但是，模型审核存在误判风险。权限、数据隔离和禁止操作等硬性约束应当由可信程序强制执行，而不能仅依赖提示词或另一个大语言模型。

对于具有外部副作用的工具，必须在执行前完成相关检查，而不是等操作完成后再进行审核。

### 4.4 Budget：运行预算

Agent 通常需要多次调用模型和工具。如果缺少预算控制，可能出现无限循环、成本过高或任务长时间占用系统资源等问题。

| 预算类型 | 控制目标 |
|---|---|
| Step Budget | 最大执行步数 |
| Model Call Budget | 最大模型调用次数 |
| Token Budget | 累计 Token 消耗 |
| Tool Call Budget | 最大工具调用次数 |
| Time Budget | 最大执行时间 |
| Cost Budget | 最大预计费用 |
| Resource Budget | CPU、内存等计算资源 |

例如，一个工业故障诊断 Agent 可以设置如下运行预算：

```json
{
  "max_steps": 20,
  "max_model_calls": 15,
  "max_tool_calls": 30,
  "max_total_tokens": 50000,
  "timeout_seconds": 180,
  "max_cost_usd": 0.5
}
```

这是应用层运行配置的示意，而不是某个框架的标准参数。具体数值应根据业务需求、模型价格和任务复杂度确定。

预算控制需要注意两个问题：

首先，模型上下文窗口限制与任务累计 Token 预算并不相同。Agent 可以通过多次模型调用累计消耗远超单次上下文窗口容量的 Token。

其次，仅在调用完成后统计成本不能严格限制支出。系统应在执行前检查剩余预算，必要时为即将执行的调用预留资源，并在并发调用之间统一管理预算。

### 4.5 终止与异常控制

Agent Harness 应当明确区分不同的任务结束状态。

| 状态 | 含义 |
|---|---|
| `completed` | 任务达到验收条件 |
| `failed` | 执行失败且无法继续 |
| `budget_exceeded` | 达到资源预算上限 |
| `timed_out` | 达到任务执行时间上限 |
| `cancelled` | 用户或系统取消任务 |
| `waiting_for_approval` | 等待人工审批，尚未结束 |
| `waiting_for_input` | 等待用户补充信息，尚未结束 |

除了固定的执行次数限制，还可以通过无进展检测（No-progress Detection）识别异常循环，例如连续调用同一工具、重复获得相同错误或任务状态长期没有有效变化。

当达到限制时，系统应当返回已有结果和明确的停止原因，而不是将未完成任务标记为成功。

此外，取消 Agent 任务不代表已经执行的外部操作会自动撤销。例如，已创建的工单不会因为 Agent 停止运行而自动消失，相关操作仍需按照业务规则处理。

## 5. 结果验证与反馈机制

### 5.1 为什么需要结果验证

模型输出的内容可能在形式上正确，但不一定真正完成了任务。

例如，代码 Agent 声称已经修复缺陷，不代表测试一定通过；设备诊断 Agent 给出了故障结论，也不代表该结论具有充分的数据和知识证据。

因此，需要将模型生成结果与任务实际完成情况区分开来。

| 验证层次 | 验证内容 | 示例 |
|---|---|---|
| 格式验证 | 是否符合输出契约 | JSON Schema、Pydantic |
| 业务验证 | 是否符合领域规则 | 参数范围、数据完整性 |
| 执行验证 | 外部操作是否成功 | 查询工单创建结果 |
| 证据验证 | 结论是否具有可靠依据 | 检查数据、文献及引用 |
| 目标验证 | 是否满足任务验收条件 | 自动化测试、需求检查 |
| 人工验证 | 是否满足专业判断要求 | 专家审核诊断报告 |

结构化输出只能保证一定程度的格式正确性，不能直接保证事实正确性或业务正确性。

### 5.2 Verification Loop：验证反馈循环

验证反馈循环（Verification Loop）是在 Agent 执行任务后，通过外部验证机制检查结果，并将错误信息反馈给 Agent，使其进行修正或停止执行。

![图 4　具有预算限制的验证反馈循环](assets/07-agent-harness/04-verification-loop.svg)

*图 4　具有预算限制的验证反馈循环*

验证器不一定是大语言模型。在实际工程中，应优先使用能够直接检查真实结果的确定性验证方式，例如单元测试、数据库约束、接口响应检查和业务规则。

对于难以通过程序直接判断的内容，可以使用 LLM-as-a-Judge 辅助评价，但不能将模型自我评价作为任务正确完成的唯一依据。

这里讨论的是单次任务执行过程中的结果验证。针对大量 Agent 任务进行系统化评测、回归分析和性能比较，则属于 [AG-10《Agent 评测与故障分析》](10-agent-evaluation.md)的职责。

## 6. Human-in-the-Loop：人机协同

### 6.1 什么是 Human-in-the-Loop

人机协同（Human-in-the-Loop，HITL）是指在 Agent 的任务执行过程中，将人工判断、反馈、审批或干预引入执行流程，使人类能够参与关键决策。

HITL 并不意味着每一步都必须由人工确认，而是根据任务风险、结果不确定性和业务需求，确定适当的人工介入位置。

| 介入方式 | 作用 |
|---|---|
| Clarification | 补充信息、澄清需求 |
| Approval | 审批即将执行的操作 |
| Review | 审核生成的结果 |
| Correction | 修改计划、参数或执行结果 |
| Intervention | 暂停、接管或终止任务 |

例如，Agent 可以自主完成设备状态查询、历史记录分析和诊断报告生成，但在创建正式维修工单前，需要由具有相应权限的人员确认。

### 6.2 人机协同的自主程度

按照人类参与程度，可以将系统大致划分为以下三种运行模式。这是一种常用的工程理解方式，并非统一的行业分级标准。

| 模式 | 英文 | 特点 |
|---|---|---|
| 人在回路中 | Human-in-the-Loop | 在指定节点等待人工决策 |
| 人在回路之上 | Human-on-the-Loop | Agent 自主运行，人类负责监督并可随时干预 |
| 人在回路之外 | Human-out-of-the-Loop | 在既定边界内自动完成任务，无需逐次人工确认 |

自主程度越高，通常越有利于提高执行效率，但也要求更加完善的权限控制、结果验证和异常处理机制。

生产级系统应当追求**受控的自主性（Bounded Autonomy）**，而不是无条件的完全自主。

### 6.3 人工审批机制

人工审批（Human Approval）是 HITL 最常见的实现方式之一，主要用于具有外部副作用或较高风险的操作。

一个完整的审批过程通常包含操作提议、权限检查、任务暂停、人工决策、恢复执行和结果验证。

![图 5　Agent 工具调用与人工审批流程](assets/07-agent-harness/05-human-approval-flow.svg)

*图 5　Agent 工具调用与人工审批流程*

常见的审批决策包括：

| 决策 | 含义 |
|---|---|
| Approve | 批准原始操作 |
| Reject | 拒绝执行操作 |
| Edit | 修改操作参数后确认执行 |

LangChain 的 HITL Middleware 提供类似的决策机制，并支持用于人工补充信息的 `respond` 类型。OpenAI Agents SDK 也支持暂停敏感工具调用、保存运行状态并在审批后恢复。参见 [LangChain — Human-in-the-loop](https://docs.langchain.com/oss/python/langchain/human-in-the-loop) 和 [OpenAI Agents SDK — Human-in-the-loop](https://openai.github.io/openai-agents-python/human_in_the_loop/)。

人工审批应发生在具有副作用的操作执行之前。审批内容必须明确展示实际操作对象、参数、影响范围及可能产生的风险，不能仅展示一个缺少上下文的“是否允许执行”按钮。

### 6.4 Interrupt 与 Resume：中断与恢复

中断（Interrupt）是指 Agent 在指定执行位置主动暂停，等待外部输入或审批结果。

恢复（Resume）是指在获得外部输入后，基于已经保存的运行状态继续原有任务。

对于可能等待数分钟甚至数小时的审批，不应让 Python 线程、HTTP 请求或数据库事务持续阻塞。更合理的方式是保存检查点和待审批操作，释放执行资源，等待后续请求触发恢复。

![图 6　基于持久化状态的中断与恢复](assets/07-agent-harness/06-interrupt-and-resume.svg)

*图 6　基于持久化状态的中断与恢复*

一个待审批操作通常需要记录：

| 字段 | 作用 |
|---|---|
| `run_id` | 所属 Agent 任务 |
| `approval_id` | 审批请求唯一标识 |
| `tool_name` | 待执行工具 |
| `arguments` | 待执行操作的具体参数 |
| `status` | 当前审批状态 |
| `reviewer_id` | 审批人员身份 |
| `expires_at` | 审批有效期限 |
| `decision` | 最终审批结果 |

恢复执行时，应当验证审批人员权限、审批有效期、待执行参数以及当前业务状态，防止重复审批、过期审批和未经批准的参数修改。

还需要特别注意恢复时的重复执行问题。例如，LangGraph 在恢复被中断的节点时会从节点开头重新执行，因此应尽量将有副作用的操作放在审批之后，并使用幂等机制防止重复写入。参见 [LangGraph — Interrupts](https://docs.langchain.com/oss/python/langgraph/interrupts)。

检查点与恢复的通用原理参见 [AG-04《状态、检查点与记忆》](04-state-and-memory.md)。具体框架接口在 [AG-06《LangGraph 有状态智能体》](06-langgraph.md)中介绍。

## 7. Agent Harness 在 AI 全栈系统中的应用

### 7.1 典型系统架构

以 React、FastAPI 和 LangGraph 为主要技术栈，可以构建以下具有运行控制和人机协同能力的 Agent 系统。

![图 7　具有 Harness 与 HITL 机制的 AI 全栈系统架构](assets/07-agent-harness/07-fullstack-architecture.svg)

*图 7　具有 Harness 与 HITL 机制的 AI 全栈系统架构*

其中，前端负责人机交互与执行状态展示，FastAPI 负责身份认证、业务接口和任务管理，LangGraph 提供有状态工作流执行能力，而 Harness 将运行约束、审批、验证和恢复等机制组织起来。

### 7.2 后端接口与前端交互

在支持人工审批的 Agent 应用中，可以采用以下 REST API 设计。

| 接口 | 用途 |
|---|---|
| `POST /runs` | 创建 Agent 任务 |
| `GET /runs/{id}` | 查询任务状态 |
| `GET /runs/{id}/events` | 获取 SSE 流式执行事件 |
| `GET /runs/{id}/approvals` | 获取待审批操作 |
| `POST /approvals/{id}/decision` | 提交审批决策 |
| `POST /runs/{id}/cancel` | 请求取消任务 |

后端接收到审批决策后，完成身份验证和审批状态更新，再触发原有任务的恢复执行。审批提交接口需要具备并发控制和重复提交保护。

前端可以通过 SSE 接收如下应用层事件：

| 事件 | 用途 |
|---|---|
| `tool_started` | 工具开始执行 |
| `tool_completed` | 工具执行完成 |
| `approval_required` | 显示人工审批界面 |
| `run_resumed` | 任务恢复运行 |
| `run_completed` | 展示最终结果 |
| `run_failed` | 展示失败原因 |

这些接口及事件名称均为应用设计示例，并非框架统一规范。相关机制参见 [BE-11《流式响应与实时通信》](../03-backend/11-streaming-apis.md) 和 [FE-08《AI 产品交互与流式界面》](../04-frontend/08-ai-product-ui.md)。

### 7.3 可观测性与审计

Agent Harness 还应当记录关键执行事件，使开发者能够定位问题，并在必要时追溯操作责任。

| 记录内容 | 主要用途 |
|---|---|
| 任务与执行步骤标识 | 关联完整执行过程 |
| 模型和工具调用记录 | 分析任务执行轨迹 |
| 权限检查结果 | 定位越权或拒绝原因 |
| 审批人员与决策 | 追溯操作授权 |
| Token、时间和费用 | 分析资源消耗 |
| 验证结果与停止原因 | 判断任务是否真正完成 |

执行轨迹（Trace）主要服务于调试和性能分析，审计日志（Audit Log）则主要用于记录重要操作及其责任归属。

日志应当进行必要的敏感信息过滤和访问控制，不能为了方便调试而完整记录用户凭证、密钥或未经授权的业务数据。

### 7.4 常见工程问题

| 常见问题 | 解决思路 |
|---|---|
| 仅通过 Prompt 限制 Agent 权限 | 使用后端强制权限检查 |
| Agent 可以执行任意命令 | 限制工具能力并使用隔离环境 |
| 模型反复调用工具 | 设置预算和无进展检测 |
| 人工审批期间服务长期阻塞 | 持久化检查点并异步恢复 |
| 审批后执行了不同的操作 | 将审批与具体工具参数绑定 |
| 恢复时重复创建工单 | 使用业务幂等键和执行记录 |
| Agent 自行宣称任务成功 | 建立独立的任务验收机制 |
| 每个操作都要求人工审批 | 按风险分级，提高低风险操作的自主性 |

## 8. 知识自检

面向 AI 全栈开发岗位，应当能够独立解释以下问题。

| 自检问题 | 应掌握的核心知识 |
|---|---|
| 什么是 Agent Harness？ | 模型之外的运行支撑、约束和反馈体系 |
| Harness Engineering 与 Context Engineering 有什么区别？ | 完整执行系统与模型输入环境 |
| Agent Harness 是否等同于 LangGraph？ | 工程体系与具体框架的区别 |
| Sandbox 与工具权限有什么区别？ | 环境隔离与操作授权 |
| 如何防止 Agent 无限执行？ | 预算、终止条件与无进展检测 |
| 为什么不能只依靠 Prompt 进行安全控制？ | 模型行为的不确定性与可信程序约束 |
| 如何判断 Agent 是否真正完成任务？ | 外部验证、证据检查与验收条件 |
| 什么情况下需要 HITL？ | 高风险操作、信息缺失及专业判断 |
| 如何实现人工审批后的任务恢复？ | Interrupt、Checkpoint、Resume |
| 如何防止恢复时重复产生副作用？ | 执行记录、幂等性与状态检查 |

## 参考资料

1. OpenAI. [Harness engineering: leveraging Codex in an agent-first world](https://openai.com/index/harness-engineering/). 2026.
2. OpenAI. [Unlocking the Codex harness: how we built the App Server](https://openai.com/index/unlocking-the-codex-harness/). 2026.
3. Anthropic. [Effective harnesses for long-running agents](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents). 2025.
4. OpenAI Agents SDK. [Guardrails](https://openai.github.io/openai-agents-python/guardrails/).
5. OpenAI Agents SDK. [Human-in-the-loop](https://openai.github.io/openai-agents-python/human_in_the_loop/).
6. OpenAI. [Sandbox Agents](https://developers.openai.com/api/docs/guides/agents/sandboxes).
7. LangChain. [Human-in-the-loop](https://docs.langchain.com/oss/python/langchain/human-in-the-loop).
8. LangGraph. [Interrupts](https://docs.langchain.com/oss/python/langgraph/interrupts).
