---
read_date: null
is_read: false
mastery: null
---

# Agent Skills 与能力组织

- **教程 ID：** AG-11
- **所属模块：** AI Agent、MCP 与智能体工程
- **学习优先级：** P0（核心）
- **前置知识：** [AG-03《Agent 工具设计与执行》](03-agent-tools.md)、[AG-07《Agent Harness 与人机协同》](07-agent-harness.md)、[LM-08《Context Engineering》](../05-llm/08-context-engineering.md)
- **官方资料查阅日期：** 2026-12-07
- **最后更新日期：** 2026-12-07

## 1. 学习目标与适用范围

随着 Agent 应用逐渐复杂化，智能体需要掌握越来越多的领域知识、业务流程、操作规范和工具使用方法。

传统做法是将这些信息全部写入 System Prompt，但随着能力增加，容易出现上下文膨胀、指令冲突、维护困难以及工具选择错误等问题。

Agent Skills 提供了一种模块化的能力组织方式，使智能体能够根据当前任务，动态获取所需的专业知识、操作指导和配套资源，而不是一次性加载所有信息。

本教程重点掌握以下内容：

- Agent Skills 的基本概念与技术定位。
- Agent Skills 开放规范与文件结构。
- 渐进式披露、技能发现、选择与加载机制。
- Skills、Tools、MCP、Plugins、Subagents 等能力组织方式的区别。
- Agent Skills 的工程实现原理、管理、安全与评测。

本教程聚焦通用 Agent 应用开发，不局限于 Codex、Claude Code 等编程智能体。以理解知识点和技术原理为主，不要求完成独立实战项目或深入具体框架 API。

## 2. Agent Skills 的基本概念

### 2.1 什么是 Agent Skills

**Agent Skill（智能体技能）是一种将任务操作指导、领域知识及配套资源封装为可复用模块，并在需要时提供给智能体的能力组织方式。**

Agent Skills 最初由 Anthropic 推动，随后形成开放规范，目前已有多种智能体产品及开发框架支持这一能力组织方式。

一个 Skill 可以包含任务处理流程、专业知识、操作规范、参考文档、可执行脚本以及输出模板等内容。

例如，一个通用 Agent 可以通过加载不同的 Skills，完成不同类型的任务。

![通用 Agent 与可复用技能](assets/11-agent-skills/05-agent-and-skills.svg)

Skills 不需要修改大模型的参数，也不一定需要创建新的 Agent。其核心机制是将完成特定任务所需的信息动态引入模型上下文，并通过运行环境提供必要的执行能力。

### 2.2 为什么需要 Skills

假设一个企业智能体需要支持以下业务：

| 业务能力 | 需要掌握的知识与流程 |
| --- | --- |
| 数据分析 | 数据清洗、统计方法、图表生成规范 |
| 代码开发 | 项目架构、编码规范、测试要求 |
| 合同审查 | 审查流程、风险分类、输出模板 |
| 设备诊断 | 故障分析方法、设备知识、诊断流程 |
| 生产报告 | 指标计算方法、数据来源、报告格式 |

如果将所有业务流程都写入 System Prompt，即使用户只要求生成一份生产报告，模型也需要接收合同审查、代码开发等无关指令。

Skills 将这些能力独立组织，由 Agent 根据任务选择和加载。

![集中式 Prompt 与模块化 Skills 对比](assets/11-agent-skills/06-prompt-vs-skills.svg)

Skills 的主要价值包括：

| 特性 | 说明 |
| --- | --- |
| Modularization | 模块化组织不同领域的任务能力 |
| Reusability | 同一个技能可以用于不同任务和应用 |
| Progressive Disclosure | 按需加载信息，降低上下文开销 |
| Maintainability | 独立修改业务流程，无须重写整个 Prompt |
| Composability | 组合多个 Skills 完成复杂任务 |
| Portability | 在兼容开放规范的运行环境之间复用 |

其中，可移植性并不意味着所有 Skill 都能够直接跨平台执行。脚本依赖、文件访问方式、工具名称及权限机制仍需适配目标运行环境。

### 2.3 Skills、Tools、MCP 与其他机制的区别

Skills 并不是一种新的工具调用协议，也不能替代 Agent Harness。它在智能体系统中主要承担任务知识与操作方法的组织职责。

| 机制 | 核心职责 | 示例 |
| --- | --- | --- |
| System Prompt | 定义全局角色、目标与行为约束 | 你是一个工业分析助手 |
| Rules / AGENTS.md | 提供项目或环境级规范 | 修改代码后必须测试 |
| Tools | 执行具体操作 | 查询数据库、读取文件 |
| Skills | 封装完成一类任务的方法与资源 | 设备故障诊断流程 |
| MCP | 标准化连接外部能力 | 连接 MES 系统、数据库 |
| RAG | 检索任务相关的知识与证据 | 检索设备维修手册 |
| Memory | 保存和利用历史信息 | 用户偏好、历史诊断经验 |
| Workflow | 组织程序化的执行流程 | 固定的审批流程 |
| Subagents | 委派任务与隔离执行上下文 | 数据分析子智能体 |
| Hooks | 在特定运行事件发生时触发操作 | 编辑文件后执行检查 |
| Plugins | 打包和分发一种或多种扩展能力 | GitHub 集成插件 |
| Harness | 负责整体执行、权限、状态与验证 | Agent 运行控制系统 |

其中，Plugin 的具体组成和含义取决于平台，可以包含 Skills、MCP 服务、工具及其他扩展组件，并没有统一的跨平台实现方式。

以设备故障诊断为例：

- **Tool** 负责查询振动数据、调用诊断算法等具体操作。
- **MCP** 负责连接设备数据服务和算法服务。
- **RAG** 负责检索维修手册及历史故障案例。
- **Skill** 负责指导 Agent 如何收集信息、判断异常、调用算法并生成诊断报告。
- **Harness** 负责控制工具权限、运行预算、异常恢复及结果验证。

可以概括为：**Tools 提供操作能力，MCP 提供连接方式，Skills 提供任务方法，Harness 提供运行控制。**

相关知识参见 [AG-08《Model Context Protocol（MCP）》](08-mcp.md)、[AG-04《状态、检查点与记忆》](04-state-and-memory.md)。多智能体架构与编程场景可以分别选读 [AG-09《多智能体系统》](09-multi-agent.md)、[EN-10《AI 辅助开发与代码审查》](../08-engineering/10-ai-assisted-development.md)，不作为本教程的前置依赖。

## 3. Agent Skills 开放规范

### 3.1 Skill 的目录结构

根据 [Agent Skills 开放规范](https://agentskills.io/specification)，一个 Skill 至少需要包含 SKILL.md 文件，也可以包含其他辅助资源。

```text
skill-name/
├── SKILL.md
├── scripts/
│   └── process.py
├── references/
│   └── domain-guide.md
└── assets/
    └── report-template.md
```

| 文件或目录 | 是否必需 | 作用 |
| --- | --- | --- |
| `SKILL.md` | 是 | 技能元数据及核心任务指导 |
| `scripts/` | 否 | Python、Shell 等可执行程序 |
| `references/` | 否 | 领域知识、详细规范、API 文档 |
| `assets/` | 否 | 模板、图片及其他输出资源 |

这些辅助目录是约定的组织方式，并不意味着 Skill 必须包含脚本。一个纯 Markdown 指导文件也可以构成完整的 Skill。

### 3.2 SKILL.md 的文件格式

SKILL.md 由 YAML Front Matter 和 Markdown 正文两部分组成。

```markdown
---
name: data-analysis
description: 分析 CSV 和 Excel 数据，执行数据清洗、
  描述性统计和趋势分析，并生成结构化分析报告。
  当用户要求数据分析、表格分析或统计报告时使用。
metadata:
  version: "1.0.0"
  author: example-team
---

# 数据分析

## 执行流程

1. 检查数据来源、字段及数据类型。
2. 识别缺失值、重复值和异常值。
3. 根据用户目标选择统计分析方法。
4. 生成统计结果和必要的图表。
5. 验证计算结果并生成分析报告。

## 参考资料

- 统计分析方法：references/statistics.md
- 报告模板：assets/report-template.md

## 约束

- 不得编造缺失数据。
- 说明数据清洗和异常值处理方法。
- 无法确定的结论应明确标注。
```

**YAML Front Matter** 用于描述技能的身份、用途和相关元数据。

| 字段 | 必需 | 说明 |
| --- | --- | --- |
| `name` | 是 | 技能名称，1 至 64 个字符 |
| `description` | 是 | 技能用途与触发条件，1 至 1024 个字符 |
| `license` | 否 | 许可证信息或许可证文件引用 |
| `compatibility` | 否 | 运行环境及依赖要求，最长 500 个字符 |
| `metadata` | 否 | 自定义字符串键值映射，如作者、版本 |
| `allowed-tools` | 否 | 空格分隔的预批准工具声明（实验性） |

name 应由小写字母、数字和连字符组成，与技能目录名一致，不能以连字符开头或结尾，也不能包含连续连字符。工程中通常采用英文小写 kebab-case 名称以保证兼容性。

allowed-tools 的支持情况因运行环境而异，不能将其视为可靠的权限隔离机制。

**Markdown 正文** 则用于指导智能体如何完成任务，包括操作步骤、判断条件、异常处理、参考资料以及输出要求。开放规范并未强制规定正文的章节格式。文件引用宜采用相对于技能目录的路径，尽量减少多层引用；技能发布前可使用规范提供的校验工具检查结构。

### 3.3 技能的设计类型

根据任务性质，可以将 Skill 的实现方式划分为以下几种。需要注意，这是一种工程设计分类，并非 Agent Skills 开放规范定义的正式类型。

| 类型 | 组成 | 适用场景 |
| --- | --- | --- |
| 指令型 Skill | SKILL.md | 代码审查、论文解读、业务流程指导 |
| 知识型 Skill | SKILL.md + references | 行业规范、框架知识、专业术语 |
| 脚本型 Skill | SKILL.md + scripts | 数据转换、统计计算、文件处理 |
| 模板型 Skill | SKILL.md + assets | 报告、文档、代码模板生成 |
| 组合型 Skill | 指令、知识、脚本、模板 | 复杂业务任务 |

对于确定性较高的操作，例如数据计算、文件格式转换和结构验证，应优先使用脚本或工具，而不是要求模型直接生成计算结果。

对于需要理解用户意图、选择方法和综合判断的任务，则更适合由 Skill 指导模型进行决策。

## 4. Skills 的核心运行机制

### 4.1 Progressive Disclosure：渐进式披露

渐进式披露（Progressive Disclosure）是 Agent Skills 最核心的设计思想，即根据任务需要，分阶段向模型提供不同层次的信息。

Agent Skills 通常采用三级加载机制。

![渐进式披露与按需加载](assets/11-agent-skills/01-progressive-disclosure.svg)

| 加载层级 | 加载内容 | 加载时机 | Token 开销 |
| --- | --- | --- | --- |
| Level 1 | 名称与描述 | 技能发现阶段 | 较低 |
| Level 2 | SKILL.md 正文 | 技能激活阶段 | 中等 |
| Level 3 | 详细资料与资源 | 实际需要时 | 取决于访问内容 |

第一层使模型知道有哪些技能及其用途；第二层提供操作流程、判断条件与输出要求；第三层才按需读取专业资料、执行脚本或使用模板。

官方规范建议将 SKILL.md 控制在 500 行以内，详细内容拆分到独立参考文件中。这是控制上下文开销的建议，而不是文件有效性的强制行数限制。

假设一个 Agent 拥有 50 个 Skills，每个 Skill 的元数据平均占用 100 Tokens，完整正文平均占用 2000 Tokens。当任务仅需要其中一个 Skill 时，全量加载元数据与正文约需 105000 Tokens，而渐进式加载约需 7000 Tokens，减少约 93.3% 的技能相关上下文。这里不计其他上下文和辅助资源。

![全量加载与渐进式加载的 Token 开销对比（假设示例）](assets/11-agent-skills/07-token-budget.svg)

上述数值仅用于说明机制，不是平台实际测试结果。对于技能库非常大的系统，元数据目录本身也会占用上下文，因此还需要候选筛选。

渐进式披露本质上是 Context Engineering 中按需加载（Just-in-Time Context）思想在能力组织方面的具体应用，相关原理见 [LM-08《Context Engineering》](../05-llm/08-context-engineering.md)。

### 4.2 Skill Discovery：技能发现

技能发现是运行程序识别当前有哪些可用 Skills 的过程。

Agent 可以从以下来源发现技能：

| 来源 | 说明 |
| --- | --- |
| 内置技能 | Agent 应用预先提供的技能 |
| 用户技能 | 用户个人安装或创建的技能 |
| 项目技能 | 与特定项目或代码仓库关联的技能 |
| 组织技能 | 企业统一维护和分发的技能 |
| 远程技能 | 从技能仓库或管理服务获取的技能 |

发现技能后，运行程序解析 SKILL.md 的元数据，并建立技能目录（Skill Catalog）。

例如，一个技能目录可以表示为：

```json
[
  {
    "name": "data-analysis",
    "description": "分析表格数据并生成统计报告"
  },
  {
    "name": "code-review",
    "description": "检查代码质量、安全风险和潜在缺陷"
  },
  {
    "name": "equipment-diagnosis",
    "description": "分析设备异常并生成故障诊断报告"
  }
]
```

这里保存的是用于技能选择的简要信息，而不是完整的 Skill 正文。运行程序内部还可以保存文件定位、来源、权限及版本等信息，但不必全部发送给模型。

开放规范主要定义 Skill 目录内部的组织格式，并未强制规定所有平台使用相同的安装路径、发现方式和同名技能优先级。实际系统需要处理无效元数据、同名冲突、来源信任及用户授权。

### 4.3 Skill Selection：技能选择

技能选择是判断当前任务需要哪些 Skills 的过程，常见方式如下。

| 选择方式 | 实现机制 | 适用场景 |
| --- | --- | --- |
| 显式选择 | 用户指定技能 | 明确的专业任务 |
| 模型自主选择 | LLM 根据技能描述判断 | 通用 Agent |
| 规则匹配 | 根据关键词、任务类型等规则匹配 | 业务流程明确的系统 |
| 检索式选择 | 使用关键词或向量检索召回候选技能 | 大规模技能库 |
| 混合选择 | 检索召回候选技能，再由 LLM 判断 | 企业 Agent 平台 |

对于技能数量较少的 Agent，可以直接将所有已获准使用的技能元数据提供给 LLM。

对于拥有数百甚至数千个技能的系统，可以采用分层分类、关键词检索或 Embedding 检索，先筛选候选技能，再由模型进行选择。

检索式技能选择属于可选的工程优化方案，并不是 Agent Skills 开放规范规定的必要机制。权限过滤应在技能暴露和实际加载时由运行程序检查。

### 4.4 Skill Activation：技能激活与加载

当 Agent 选择某个 Skill 后，需要将其完整指导引入模型上下文。常见实现有以下几种：

| 实现方式 | 工作原理 |
| --- | --- |
| 文件读取 | Agent 使用文件读取工具访问对应的 SKILL.md |
| 专用加载工具 | Agent 调用 load_skill 或 activate_skill，由运行程序返回技能内容 |
| 程序主动注入 | 用户显式指定或业务规则命中时，由运行程序直接加入指导 |

这些方式的本质相同，都是将技能指导提供给模型。专用加载工具则更便于权限检查、版本管理和使用记录。

![技能发现与激活的典型时序](assets/11-agent-skills/02-skill-activation.svg)

以 How-Agentic 第 2.5 节的加载工具方案为例，其消息级运行机制如下：

| 阶段 | 消息或运行操作 |
| --- | --- |
| 第一次模型调用 | System Message 包含通用指令和技能目录，User Message 包含当前任务 |
| 模型提出加载请求 | Assistant 发出 load_skill("data-analysis") 工具调用 |
| 工具执行 | Harness 检查请求，读取技能文件，返回完整指导 |
| 第二次模型调用 | 在原始任务及必要消息历史之外，提供加载请求和对应 Tool Result |
| 后续执行 | 模型结合指导继续调用业务工具、读取资源并完成任务 |

这是典型的工具加载实现，并非所有平台都采用相同的消息注入方式。工具请求和结果的配对应由 Harness 正确维护。

加载 Skill 并不意味着立即执行其中的所有步骤。模型需要结合用户任务理解技能指导，再决定后续操作。

**技能加载与技能采用（Skill Adoption）是两个不同的概念。** 前者表示模型获取了指导，后者表示模型实际按照相关指导完成了任务。

例如，Skill 要求保存文件后重新读取并验证内容。即使执行记录显示 Skill 已加载，也不能证明 Agent 确实进行了回读操作，仍然需要通过工具调用记录和任务产物进行验证。

这一点在 [How-Agentic 第 2.5 节](https://github.com/datawhalechina/how-agentic/blob/main/docs/zh/part01/chapter02.md) 的能力组织实验中也得到了重点强调。技能加载和实际采用应分别记录和评估。

### 4.5 Skill Execution：技能执行与资源访问

Skill 本身不是一个独立运行的程序。其执行仍然依赖 Agent Loop、LLM 和工具执行器。

Skill 中的不同内容具有不同的处理方式。

| 内容 | 处理方式 |
| --- | --- |
| 操作指令 | 进入模型上下文，由 LLM 理解 |
| 参考文档 | 根据需要读取并提供给模型 |
| Python / Shell 脚本 | 通过受控执行环境运行 |
| 输出模板 | 通过文件工具读取、填充或复制 |
| 外部工具说明 | 指导模型调用已经接入的工具 |

例如，数据分析 Skill 中包含一个统计计算脚本。Agent 可以调用代码执行工具运行该脚本，并获取计算结果，而不需要将脚本的全部源代码都提供给模型。

需要特别注意，**Skill 中提到某个工具，并不代表 Agent 自动获得了该工具或相应权限。** 工具的实际注册、执行和授权仍由 Harness 负责。

## 5. Agent Skills 的工程实现

### 5.1 支持 Skills 的 Agent 系统架构

从工程角度看，可以在 Agent Harness 中引入 Skill Manager（技能管理器），统一负责技能的发现、注册、加载和管理。

![支持 Agent Skills 的通用智能体系统参考架构](assets/11-agent-skills/08-skill-system-architecture.svg)

其中，与 Skills 直接相关的组件包括：

| 组件 | 核心职责 |
| --- | --- |
| Skill Store | 保存技能文件及配套资源 |
| Skill Registry | 维护技能元数据、版本及可用状态 |
| Skill Selector | 筛选与当前任务相关的技能，可由 LLM 承担 |
| Skill Loader | 读取技能正文及相关资源 |
| Skill Manager | 统一协调技能发现、注册、加载与生命周期 |
| Context Manager | 管理技能内容在模型上下文中的保留和移除 |
| Tool Executor | 执行技能涉及的工具及脚本 |

上述组件是逻辑上的职责划分，并不要求每个组件都实现为独立服务。对于简单 Agent，可以仅实现一个 Skill Manager。

### 5.2 技能管理器的基本实现逻辑

下面使用简化的 Python 伪代码说明 Skill Manager 如何集成到 Agent Loop 中。

```python
# 1. 发现并注册技能
skill_manager = SkillManager()
skill_manager.discover("./skills")

# 2. 获取当前用户有权使用的技能
catalog = skill_manager.get_catalog(user)

# 3. 将技能目录加入模型上下文
context_manager.set_skill_catalog(catalog)

# 4. 注册技能加载工具
def load_skill(name: str):
    skill = skill_manager.get_authorized_skill(
        name=name,
        user=user,
    )

    return {
        "name": skill.name,
        "version": skill.version,
        "instructions": skill.read_instructions(),
    }

tool_registry.register(
    name="load_skill",
    handler=load_skill,
)

# 5. 运行统一的 Agent Loop
agent.run(
    context=context_manager,
    tools=tool_registry,
)
```

上述代码展示的是架构原理，并非某个框架的真实 API。

Skill Manager 与原有工具系统相结合，使 load_skill 成为 Agent 可以调用的一种工具。模型通过该工具获取指导后，仍然在原有 Agent Loop 中继续执行任务，不需要为每个 Skill 单独建立执行循环。

**能力解耦与统一组装。** Local Tools、MCP 和 Skills 可以作为相对独立的组件，通过配置按需启用，共享同一个工具登记表、上下文构建流程和 Agent Loop。各组件不需要互相导入，也不需要分别维护执行循环。外部 MCP 连接的创建、复用和释放应由 Harness 统一管理。

![能力解耦、统一组装与执行](assets/11-agent-skills/03-capability-assembly.svg)

这一设计与 How-Agentic 第 2.5.3 节一致：本地工具负责直接操作，MCP 提供外部服务入口，Skill 负责补充任务方法。启用其中一种能力，并不意味着必须启用其他能力。

### 5.3 Skills 与 LangGraph 的集成

在 LangGraph 中，Skills 可以通过状态管理、工具节点和条件路由实现。

![基于状态图的技能加载与任务执行流程](assets/11-agent-skills/09-langgraph-skill-flow.svg)

Agent State 中可以增加 available_skills、active_skills 和 skill_versions 等字段，用于记录可用技能、已激活技能及其版本。

技能加载也可以直接由普通 Tool Node 完成，不一定需要独立的 Skill Loader 节点。具体实现取决于系统是否需要对技能加载进行独立控制。状态图和持久化机制参见 [AG-06《LangGraph 有状态智能体》](06-langgraph.md)。这里的状态字段与图结构均为参考设计，而非 LangGraph 内置接口。

### 5.4 技能与上下文生命周期

Skill 的内容进入上下文后，不应被无限期保留。

| 场景 | 推荐处理方式 |
| --- | --- |
| 同一任务重复调用技能 | 避免重复注入相同内容 |
| 当前任务仍在执行 | 保留必要的技能指导 |
| 上下文压缩 | 保护关键指导或保留重新加载入口 |
| 切换到无关任务 | 移除不再需要的技能内容 |
| 技能发生版本更新 | 明确当前任务使用的版本 |
| 任务委派给 Subagent | 根据子任务选择性传递技能 |

例如，一个 Agent 在同一次会话中先进行数据分析，再进行代码审查。完成数据分析后，可以将数据分析 Skill 从后续模型上下文中移除，但保留其产生的分析结果及必要的历史记录。

这种处理方式可以减少上下文污染，并避免不同技能的指导相互干扰。

需要区分两个环节：渐进式披露决定信息何时进入会话，上下文组装决定后续每次模型调用保留哪些信息。技能已经存在于历史记录，不代表本轮模型一定能看到它。

**技能重载、历史回读与版本一致性。** 假设任务首次加载 Skill v1，随后源文件被更新为 v2。重新读取当前文件可能获取 v2；从历史归档读取原文则用于核查过去实际提供给模型的 v1。修改源文件不会自动替换已进入上下文的文字。

![技能重新加载与历史原文回读](assets/11-agent-skills/04-version-and-history.svg)

因此，生产系统可以记录 Skill ID、版本、来源、加载时间及内容哈希或快照。在长时间运行的任务中固定技能版本，有助于恢复、审计与复现。若需要升级，应明确切换时机和上下文处理策略，避免同一任务无意混用两个版本。相关机制见 [How-Agentic 第 3.2.4 节](https://github.com/datawhalechina/how-agentic/blob/main/docs/zh/part01/chapter03.md)。

## 6. Skills 的设计原则与能力管理

### 6.1 如何设计高质量的 Skill

Skill 的质量主要取决于任务边界是否清晰、技能描述是否准确、执行指导是否有效，以及最终结果是否可验证。

**技能粒度。** 一个 Skill 应围绕一类相对完整的任务进行组织。过大的 Skill 容易产生上下文膨胀，过小的 Skill 则会增加技能选择和组合的复杂度。

| 粒度 | 示例 | 评价 |
| --- | --- | --- |
| 过大 | software-development | 包含需求、架构、开发、测试、部署等大量职责 |
| 合理 | code-review | 具有明确的任务目标和执行方法 |
| 过小 | check-python-variable-name | 更适合作为检查规则或脚本 |

**技能描述。** description 是技能选择的重要依据，应明确说明技能能够完成什么任务，以及在什么情况下使用。

不推荐：

```yaml
description: Helps with code.
```

推荐：

```yaml
description: 审查新增代码及代码变更，识别逻辑错误、
  安全漏洞、性能问题和测试缺陷。
  当用户要求代码审查、PR Review 或检查代码质量时使用。
```

**指令与代码分离。** 对于必须准确执行的计算、格式校验或其他确定性操作，应使用脚本或工具实现；对于依赖语义理解、分析判断的任务，则使用自然语言指导。

**明确验收条件。** Skill 不仅需要说明如何执行，还应该说明如何判断任务是否完成，以及遇到信息不足、执行失败等情况时如何处理。

**技能指导与当前任务约束。** Skill 描述的是一类任务的通用处理方法，而不是某一次任务的全部具体要求。例如，文档处理 Skill 默认要求删除重复内容，但用户本次明确要求逐字保留原文，那么 Agent 就不能机械执行删除操作。

| 信息类型 | 职责 |
| --- | --- |
| Skill | 提供可复用的任务处理方法 |
| User Request | 提供当前任务的具体要求 |
| Runtime Context | 提供当前任务的实际数据 |
| System Policy | 提供不可违反的全局约束 |
| Programmatic Validation | 强制检查必须满足的条件 |

技能设计应明确区分通用流程、可调整策略与硬性约束，不能把一次任务中的特殊数据直接固化为通用规则。用户要求仍须满足上层系统与安全约束。对于权限检查、版本检查、必须执行的验收等硬性要求，应由程序落实，不能只依赖模型阅读文字后主动遵循。

高质量技能应来自真实专业经验，例如项目规范、实际执行轨迹、失败案例及人工纠正，避免重复模型已掌握的通用知识。更详细的设计建议见 [Agent Skills 官方最佳实践](https://agentskills.io/skill-creation/best-practices)。

### 6.2 多 Skills 的组合与能力组织

对于复杂任务，一个 Agent 可以同时或依次加载多个 Skills。

例如，生成一份企业经营分析报告，可能涉及数据分析、图表生成和报告编写三种技能。

![多个 Skills 通过中间产物实现任务能力组合](assets/11-agent-skills/10-skill-composition.svg)

在此过程中，仍然可以由一个 Agent 完成全部操作，而不需要构建三个独立的子智能体。

当多个 Skill 存在依赖关系时，可以通过任务计划、共享状态和中间产物进行协调。对于必须严格执行的顺序和依赖关系，应使用 Workflow 在程序层面进行约束。

不同能力组织方式的选择原则如下：

| 需求 | 优先选择 |
| --- | --- |
| 增加一种具体操作能力 | Tool |
| 接入外部系统及服务 | MCP / API |
| 增加一类任务处理方法 | Skill |
| 强制执行固定步骤 | Workflow |
| 隔离上下文或委派复杂任务 | Subagent |
| 统一打包、安装多种扩展能力 | Plugin |

### 6.3 技能注册与版本管理

在企业级 Agent 平台中，Skills 可以作为独立的可管理资产，与模型、工具及 Agent 配置共同维护。

典型的技能管理信息包括：

| 属性 | 说明 |
| --- | --- |
| Skill ID | 平台内部的稳定标识 |
| Name | 技能名称 |
| Description | 技能用途及适用条件 |
| Version | 技能版本 |
| Category | 技能分类 |
| Source | 来源及发布者 |
| Dependencies | 所需工具、脚本和运行环境 |
| Permissions | 技能访问及执行权限 |
| Status | 草稿、审核、发布、停用等状态 |

这些属于平台管理层的扩展属性，并不是开放规范要求的全部 Front Matter 字段。

技能管理平台通常具有如下生命周期：

![Skill 生命周期](assets/11-agent-skills/11-skill-lifecycle.svg)

技能可以通过 Git、文件系统或对象存储进行维护。对于生产环境，应支持版本追踪、评测记录及回滚，避免技能更新导致原本稳定的 Agent 任务出现性能退化。

技能候选与正式启用版本应区分：候选需要评测通过才可发布，未通过则保留旧版。技能版本的回滚只改变后续采用的操作指导，并不会自动撤销已经执行的工具操作、用户确认或业务变更。

### 6.4 Skills 的安全机制

第三方 Skill 本质上可能同时包含自然语言指令、可执行代码和外部资源，因此具有提示词注入及软件供应链风险。

| 安全风险 | 防护措施 |
| --- | --- |
| 恶意技能指令 | 来源审核、内容审查、指令信任边界 |
| 恶意脚本 | 沙箱执行、代码审计、资源限制 |
| 越权工具调用 | 工具白名单、服务端权限校验 |
| 文件访问越界 | 路径校验、工作区隔离 |
| 敏感数据泄露 | 密钥隔离、网络访问限制 |
| 技能版本污染 | 固定版本、完整性校验、发布审核 |
| 高风险业务操作 | 人工审批与执行前验证 |

最重要的安全原则是：**Skill 可以指导 Agent 如何使用已有权限，但不能自行授予权限。**

例如，一个工业设备诊断 Skill 即使包含修改设备参数的步骤，Harness 仍必须检查用户是否具备相应权限，以及操作是否需要人工审批。

相关安全机制参见 [AG-07《Agent Harness 与人机协同》](07-agent-harness.md) 和 [EN-04《AI 应用安全》](../08-engineering/04-ai-security.md)。

## 7. Agent Skills 的评测与优化

### 7.1 技能评测的核心维度

Skills 的评测不能只检查 SKILL.md 是否编写正确，还需要判断 Agent 是否能够正确选择、加载、采用技能，以及技能是否真正提升了任务完成质量。

| 评测指标 | 说明 |
| --- | --- |
| Trigger Recall | 应使用技能的任务中，正确触发的比例 |
| Trigger Precision | 已触发技能的任务中，确实需要该技能的比例 |
| Loading Success Rate | 技能加载成功率 |
| Instruction Adherence | 对技能相关指导和约束的遵循程度 |
| Task Success Rate | 最终任务成功率 |
| Generalization | 对不同任务描述及输入的泛化能力 |
| Token Cost | 技能引入的上下文及推理成本 |
| Execution Latency | 技能加载与使用对执行时间的影响 |
| Safety Violation Rate | 技能使用过程中违反安全约束的比例 |

其中，技能触发精确率与召回率分别为：

$$
Precision=\frac{TP}{TP+FP}
$$

$$
Recall=\frac{TP}{TP+FN}
$$

TP 表示正确触发，FP 表示错误触发，FN 表示应该触发但未触发。评测前需要定义任务是否适用目标技能的标准；分母为零时应按评测约定报告不可计算或采取明确的处理策略。

### 7.2 对照评测

判断一个 Skill 是否有效，最直接的方法是对比启用 Skill 和未启用 Skill 时的任务表现。

![Skill 对照评测示例（假设数据）](assets/11-agent-skills/12-skill-evaluation.svg)

图中数值为假设数据，仅用于说明评测方法，不代表实际实验结论。

评测时，应保持模型、任务、可用工具和执行环境尽可能一致，仅改变 Skill 的启用状态，并通过多次重复执行减少模型随机性的影响。

Skill 的引入并不一定能够提升任务表现。如果技能指导冗余、过时或与当前任务不匹配，反而可能降低执行质量。

How-Agentic 的实验 2-4 将同一个路线规划任务分别在启用与不启用 Skill 的条件下运行，检查是否实际核对步行距离限制、是否保留指定地点、超限后是否重新查询。该实验强调先核查最终产物，再依据执行轨迹判断指导是否被采用；不能仅凭 load_skill 调用成功就认为技能有效。

**新旧技能版本的回归与泛化评测。** 修订技能时，可以使用开发任务定位问题并提出修改，使用独立验证任务比较候选和旧版；还应预留未见任务进行泛化检查，避免反复围绕同一批错误案例修改而过拟合。针对新业务场景新增局部规则时，应同时验证旧场景不会受到影响。只有满足既定质量、安全及成本门槛的候选才进入正式版本。

### 7.3 常见问题与优化方法

| 问题 | 可能原因 | 优化方法 |
| --- | --- | --- |
| 技能未被触发 | description 不明确 | 补充用途和触发场景 |
| 技能频繁误触发 | 技能适用范围过宽 | 收窄任务边界 |
| 加载后未遵循指导 | 指令模糊或存在冲突 | 明确流程及验收条件 |
| Token 开销过大 | SKILL.md 内容冗长 | 将详细资料移至 references |
| 多技能产生冲突 | 职责重叠、约束不一致 | 明确技能职责和组合关系 |
| 脚本运行失败 | 环境或依赖不满足 | 检查兼容性与执行环境 |
| 技能更新后效果下降 | 新版本引入行为退化 | 回归评测与版本回滚 |

因此，Skills 的建设不应停留在编写提示词层面，而应形成编写、评测、分析、优化和发布的完整工程闭环。通用评测方法参见 [AG-10《Agent 评测与故障分析》](10-agent-evaluation.md)。

### 7.4 进阶方向：技能自进化

技能的持续优化可以进一步扩展为自动化过程，即从成功或失败的执行经历中提炼有效方法，生成或修订技能候选，再经过独立评测决定是否采纳。

| 进阶方向 | 核心思想 |
| --- | --- |
| MemSkill | 将记忆提取、整合、修订等操作封装为技能，并学习选择策略 |
| SkillOpt | 利用执行轨迹和评分反馈，对技能文档进行有界编辑及验证 |
| AutoSkill | 利用交互经历生成和持续迭代技能 |
| GEPA | 根据轨迹反馈优化指令，并保留具有互补优势的候选以供搜索 |

这些方法主要涉及自进化智能体与记忆系统的进一步研究，而不是 Skills 开放规范的必需组成。应区分技能选择策略的学习、技能内容更新和基础模型参数训练。自动生成的技能不能直接获得权限，也不能绕过验证、审核和版本控制。

相关知识见 How-Agentic 第 5.4 节与第 7.3 节，本教程仅介绍进阶方向的定位，不展开具体优化算法。

## 8. 知识自检

完成本教程后，应能够独立回答以下问题。

1. 什么是 Agent Skills？它与普通 Prompt 有什么区别？
2. Skills、Tools、MCP、Workflow 和 Subagents 分别解决什么问题？
3. SKILL.md 的标准结构是什么？有哪些必需字段？
4. 渐进式披露的三级加载机制是什么？
5. 技能发现、技能选择、技能激活和技能采用有什么区别？
6. 如何在已有 Agent Harness 中实现 Skills 支持？
7. Skill 能否自动赋予 Agent 新的工具权限？
8. 如何组织大规模技能库及多个 Skills 的组合？
9. 如何评测一个 Skill 是否真正提升了 Agent 的任务执行质量？
10. 为什么重新加载技能与回读历史原文可能得到不同内容？如何保持版本一致性？
11. 如何区分当前任务要求、通用技能指导和程序强制约束？
12. 如何进行新旧技能版本的回归与泛化评测？

## 参考资料

1. [Agent Skills：开放规范](https://agentskills.io/specification)
2. [Agent Skills：如何为 Agent 添加 Skills 支持](https://agentskills.io/client-implementation/adding-skills-support)
3. [Agent Skills：技能设计最佳实践](https://agentskills.io/skill-creation/best-practices)
4. [Anthropic：Agent Skills 官方文档](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview)
5. [OpenAI：Agent Skills API 官方文档](https://developers.openai.com/api/docs/guides/tools-skills)
6. [OpenAI：Testing Agent Skills Systematically with Evals](https://developers.openai.com/blog/eval-skills)
7. [Datawhale：How-Agentic 第 2 章，工具与执行（2.5 节）](https://github.com/datawhalechina/how-agentic/blob/main/docs/zh/part01/chapter02.md)
8. [Datawhale：How-Agentic 第 3 章，理解上下文（3.2.4 节）](https://github.com/datawhalechina/how-agentic/blob/main/docs/zh/part01/chapter03.md)
9. [Datawhale：How-Agentic 第 5 章，智能体记忆（5.4.2、5.4.4 节）](https://github.com/datawhalechina/how-agentic/blob/main/docs/zh/part02/chapter05.md)
10. [Datawhale：How-Agentic 第 7 章，自进化智能体（7.3、7.5 节）](https://github.com/datawhalechina/how-agentic/blob/main/docs/zh/part02/chapter07.md)
11. [How-Agentic：实验 2-4，Skill Adoption](https://github.com/datawhalechina/how-agentic/blob/main/code/chapter02/2-4_skill_adoption/README.md)
