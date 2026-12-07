---
read_date: null
is_read: false
mastery: null
---

# Agent Skills 与能力组织

- **教程 ID：** AG-11
- **所属模块：** AI Agent、MCP 与智能体工程
- **学习优先级：** P0（核心）
- **前置知识：** [AG-03《Agent 工具设计与执行》](03-agent-tools.md)、[AG-07《Agent Harness 与人机协同》](07-agent-harness.md)、[LM-08《Context Engineering》](../06-llm/08-context-engineering.md)
- **官方资料查阅日期：** 2026-12-07

## 1. 学习目标与适用范围

Agent Skills 将完成一类任务所需的操作方法、领域知识及配套资源组织为可复用的能力模块。本教程面向通用 Agent 应用开发，重点理解 Skills 的技术定位、开放规范、渐进式披露、运行机制、能力组合、管理、安全与评测，不展开具体框架的完整实现或各平台的安装操作。

## 2. Agent Skills 的基本概念

### 2.1 什么是 Agent Skills

**Agent Skill（智能体技能）是一种封装可复用任务指导与配套资源，并在任务需要时供智能体使用的能力组织方式。** Agent Skills 由 Anthropic 推动并形成开放规范，兼容该规范的 Agent 可以读取技能文件、利用相关资源完成任务。

例如，设备诊断 Skill 可以规定如何收集运行数据、检索维修手册、调用诊断算法及验证诊断结论。它不是独立的 Agent，也不需要修改大模型权重；它通过上下文和已有执行能力影响 Agent 的行为。

将所有业务方法写入 System Prompt，容易导致无关指令占用上下文、维护困难和指令冲突。Skills 将任务方法模块化，使 Agent 按需选择和加载。其核心价值是模块化、复用、渐进式披露（Progressive Disclosure）、可维护性、可组合性及跨兼容环境的可移植性。可移植性仍取决于运行环境、脚本依赖及工具是否可用。

### 2.2 Skills 与其他能力组织机制

| 机制 | 核心职责 | 示例 |
| --- | --- | --- |
| System Prompt | 定义全局角色、目标和约束 | 你是工业分析助手 |
| Rules / AGENTS.md | 提供项目或环境级规范 | 代码修改后必须测试 |
| Tools | 执行具体操作 | 查询数据库、读取文件 |
| Skills | 封装任务方法与资源 | 设备故障诊断流程 |
| MCP | 标准化接入外部能力 | 连接 MES、算法服务 |
| RAG | 获取相关知识与证据 | 检索维修手册 |
| Memory | 保存和利用历史信息 | 用户偏好、历史诊断经验 |
| Workflow | 组织可由程序约束的执行流程 | 固定审批步骤 |
| Subagents | 委派任务、分工与上下文隔离 | 数据分析子智能体 |
| Hooks | 在指定事件触发操作 | 编辑文件后运行检查 |
| Plugins | 打包、分发或接入扩展组件 | 包含工具、Skills 的集成插件 |
| Harness | 管理执行、权限、状态及验证 | Agent 运行控制系统 |

**Tools 提供操作能力，MCP 提供连接方式，Skills 提供任务方法，Harness 提供运行控制。** 这些机制可以互相配合，并非互相替代。Plugin、Rules、Hooks 的具体形式因平台而异；MCP 的协议机制见 [AG-08《Model Context Protocol（MCP）》](08-mcp.md)，多智能体架构可选读 [AG-09《多智能体系统》](09-multi-agent.md)，编程场景可选读 [EN-10《AI 辅助开发与代码审查》](../09-engineering/10-ai-assisted-development.md)。

## 3. Agent Skills 开放规范

### 3.1 文件组织与格式

根据 [Agent Skills 规范](https://agentskills.io/specification)，一个 Skill 至少包含一个 SKILL.md 文件，其他资源按需要组织。

```text
data-analysis/
├── SKILL.md
├── scripts/         # 可执行程序
├── references/      # 详细知识与参考文档
└── assets/          # 模板、图片等资源
```

SKILL.md 由 YAML Front Matter 和 Markdown 正文组成。

| 元数据字段 | 必需 | 作用与约束 |
| --- | --- | --- |
| `name` | 是 | 技能名，最长 64 字符；仅小写字母、数字和连字符，与目录名一致；连字符不能位于首尾或连续出现 |
| `description` | 是 | 非空，最长 1024 字符，说明功能及适用场景 |
| `license` | 否 | 许可证或许可证文件 |
| `compatibility` | 否 | 环境、依赖等要求，最长 500 字符 |
| `metadata` | 否 | 字符串键值映射，如作者、版本 |
| `allowed-tools` | 否 | 空格分隔的预批准工具声明（实验性） |

正文没有强制章节结构，一般包括适用范围、操作步骤、约束、异常处理、输出要求与资源引用。以下为简化示例：

```markdown
---
name: data-analysis
description: 分析 CSV 或 Excel 数据，进行清洗、统计与趋势分析，并生成报告。
metadata:
  version: "1.0.0"
---

# 数据分析

1. 检查数据来源、字段和用户目标。
2. 识别缺失值与异常值，选择合适的统计方法。
3. 生成统计结果并验证计算。
4. 按报告模板组织结论，说明数据局限。

参考资料：references/statistics.md
报告模板：assets/report-template.md

不得编造缺失数据；无法确认的结论应明确标注。
```

### 3.2 技能的常见组成

按工程用途可区分指令型（纯 SKILL.md）、知识型（配合 references）、脚本型（配合 scripts）、模板型（配合 assets）和组合型技能。这不是开放规范定义的正式类型。确定性计算、转换和格式校验宜交给脚本或工具，语义理解、方法选择和综合判断宜由模型结合指导完成。

## 4. Agent Skills 的核心运行机制

### 4.1 渐进式披露（Progressive Disclosure）

![渐进式披露与按需加载](assets/11-agent-skills/01-progressive-disclosure.svg)

Skills 通常分三个层级向模型提供信息：

| 层级 | 内容 | 时机 |
| --- | --- | --- |
| Metadata | 名称与描述 | 发现技能时 |
| Instructions | 完整任务指导 | 激活相关技能时 |
| Resources | 参考文档、脚本、模板 | 执行过程中需要时 |

规范建议 SKILL.md 控制在 500 行以内，将详细内容移入附属文件。执行脚本可以只向模型返回必要结果，无须把全部源代码纳入上下文。渐进式披露是按需加载（Just-in-Time Context）在能力组织中的应用。

例如，假设 50 个技能各有 100 Tokens 元数据和 2000 Tokens 正文，仅需其中一个技能。全量加载约需 105000 Tokens，而分阶段加载约需 7000 Tokens（不计其他上下文与辅助资源），说明这种方式能够降低技能相关上下文开销。这只是理论示例，并非平台实测数据。

### 4.2 发现、选择、激活与采用

| 阶段 | 职责 |
| --- | --- |
| Discovery | 从内置、用户、项目、组织或远程技能来源发现合法技能，解析元数据并建立技能目录 |
| Selection | 根据用户指定、模型判断、规则或检索选出相关技能 |
| Activation | 读取 SKILL.md，向模型提供正文及资源入口 |
| Execution | 模型根据任务和指导调用已注册的工具，按需读取资料、运行脚本、使用模板 |
| Adoption | 通过实际操作和任务产物验证技能指导是否真正被采用 |

技能较少时可向模型提供全部获准使用的技能目录；技能很多时可先通过分类、关键词或向量检索缩小候选范围，再由模型选择。安装路径、同名技能优先级、发现方式和激活方式由具体平台决定，而非开放规范统一规定。

![技能加载的消息级运行机制](assets/11-agent-skills/02-skill-activation.svg)

以专用 `load_skill` 工具为例，Harness 初始提供技能目录，模型发出工具请求，执行器读取对应 SKILL.md，将内容作为工具结果传入下一轮模型调用。文件读取工具和程序主动注入也是可行方式。

**加载不等于采用。** 技能文件读取成功只能证明模型获得了指导，不能证明模型按要求执行。例如，Skill 要求保存后回读文件，应从实际工具记录及最终产物验证，而不是仅检查 `load_skill` 是否被调用。技能中提到某工具也不会自动注册工具或赋予权限。

### 4.3 上下文生命周期与版本一致性

技能已进入会话历史，不代表后续每次模型调用都能看到它。运行程序需要决定是否保留相关指导、去重、压缩、移出或重新加载。上下文压缩时应保护关键指导，或保留可靠的定位入口；任务切换时可移出无关技能，委派子任务时按需传递。

![技能重载、历史回读与版本一致性](assets/11-agent-skills/04-version-and-history.svg)

重新加载当前技能文件与读取历史归档原文是不同操作：若磁盘上的 v1 已更新为 v2，前者可能读到 v2，后者用于核查此前采用的 v1。修改文件不会自动更新已经进入模型上下文的文本。系统应区分来源、版本及加载时间，必要时保存内容快照或哈希，长任务可固定版本，以便恢复、审计和复现。

## 5. 能力组织与工程设计

### 5.1 Skills 在 Agent Harness 中的定位

![能力解耦、统一组装与执行](assets/11-agent-skills/03-capability-assembly.svg)

| 逻辑组件 | 核心职责 |
| --- | --- |
| Skill Store / Registry | 存储技能资源、元数据、版本与可用状态 |
| Skill Manager / Selector / Loader | 发现、过滤、选择、加载并管理技能 |
| Context Manager | 组装模型输入，管理技能内容与上下文预算 |
| Agent Loop / State Manager | 决策、执行迭代，记录激活技能及任务状态 |
| Tool Registry / Executor | 统一登记并执行本地工具、MCP 工具及技能加载入口 |

以上是参考职责划分，并不要求分别部署独立服务。Local Tools、MCP、Skills 应能够独立配置和组装，共享统一的工具登记、上下文构建、Agent Loop 和执行反馈链路；外部连接由 Harness 统一管理生命周期。技能激活既可通过普通工具节点完成，也可由工作流独立控制，不必为每个 Skill 创建执行循环。

多个技能可通过任务计划、共享状态及中间产物组合。例如，经营分析报告可依次使用 Data Analysis Skill（统计结果）、Visualization Skill（图表）和 Report Writing Skill（最终报告）。严格依赖顺序应由 Workflow 约束；确需分工或上下文隔离时再引入 Subagents。选择原则是：新增操作用 Tool，接入外部系统用 MCP/API，复用任务方法用 Skill，固定步骤用 Workflow，独立委派用 Subagent。

### 5.2 技能设计原则

- **粒度合理：** 围绕相对完整、边界清晰的任务，不将全部软件开发流程塞进一个 Skill，也不将单条检查规则拆为独立技能。
- **描述准确：** description 明确做什么、何时使用，减少漏触发和误触发。
- **内容精炼：** 沉淀真实专业知识、常见错误、判断条件、验证步骤及必要模板，省略模型已掌握的通用知识。
- **约束分层：** 通用方法、可调整默认策略与硬性规则应分开；具体数据、对象、目标及限制从当前任务获取，不能把一次任务的特殊条件当作通用事实。
- **指令与程序分离：** 自然语言适合指导判断，关键计算、权限校验、版本检查及验收门禁由程序强制执行。

例如，文档 Skill 默认合并重复内容，而本次用户要求逐字保留时，应遵循当前任务的具体要求（仍须满足更高优先级的系统和安全约束）。对于必须执行的回读、检查或审批，仅在 SKILL.md 中写出要求并不能保证模型一定遵守。

### 5.3 技能注册、治理与安全

企业技能库通常维护稳定 ID、名称、版本、来源、分类、依赖、授权范围和发布状态。这些属于管理层扩展信息，并非全部都是规范字段。

生命周期通常为：创建 → 评测 → 审核 → 发布 → 监控 → 修订或停用。更新时保留旧版本及检查记录，支持回滚。技能版本回退只改变后续任务使用的指导，不会自动撤销已经执行的工具操作或业务变更。

| 风险 | 防护措施 |
| --- | --- |
| 恶意指令、提示词注入 | 可信来源、内容审查、指令信任边界 |
| 脚本和供应链风险 | 固定版本、完整性校验、沙箱及资源限制 |
| 工具越权 | 服务端授权、最小权限、必要时人工审批 |
| 文件访问越界 | 路径校验、工作区隔离 |
| 敏感数据泄露 | 密钥隔离、网络与数据访问限制 |
| 多技能冲突 | 明确职责、适用范围与优先级 |

`allowed-tools` 是实验性字段，支持程度因平台而异，不能替代真实权限控制。**Skill 可以指导权限内的操作，但不能自行授予权限。** 相关运行控制与安全机制见 [AG-07《Agent Harness 与人机协同》](07-agent-harness.md)、[EN-04《AI 应用安全》](../09-engineering/04-ai-security.md)。

## 6. 技能评测与持续优化

### 6.1 评测维度

| 指标 | 核心问题 |
| --- | --- |
| Trigger Recall / Precision | 需要技能时是否触发；触发时是否确有必要 |
| Loading Success Rate | 技能能否正确加载 |
| Instruction Adherence | 是否实际遵循适用指导和约束 |
| Task Success Rate | 最终任务是否成功 |
| Generalization | 能否处理未见任务、不同表达和边界条件 |
| Token Cost / Latency | 上下文、推理成本及执行延迟是否合理 |
| Safety Violation Rate | 是否发生越权或其他安全违规 |

触发精确率为 TP/(TP+FP)，召回率为 TP/(TP+FN)。TP 是正确触发，FP 是误触发，FN 是漏触发。

对照评测应在相同任务、模型、工具和尽可能一致的环境下，比较启用与不启用 Skill 的表现，并进行重复试验。先检查任务产物，再核对实际工具请求及执行轨迹，区分技能选择错误、加载失败、指导未采用、工具缺陷和最终验收失败。Skill 并不必然提高表现。

### 6.2 版本评测与进阶方向

改进技能时，应根据失败原因分别优化描述、正文、参考资源或执行工具。新版不仅需要满足新场景，还应在旧场景及未见任务上进行回归与泛化检查，避免过拟合或把局部规则错误推广到其他任务。候选未通过验收则保留旧版。

进阶的技能自进化将执行经验沉淀为可复用方法，并在不改变基础模型权重的情况下提出、验证和采纳技能候选。例如，MemSkill 将记忆操作与选择策略学习结合，SkillOpt 探索技能文档的有界编辑，AutoSkill 探索经验驱动的技能生成与更新，GEPA 则利用轨迹反馈及互补候选优化指令。这些属于记忆与自进化专题的延伸，本教程仅了解其定位，不展开算法实现。技能选择策略、技能内容更新和模型参数训练应分别评估。

通用评测方法参见 [AG-10《Agent 评测与故障分析》](10-agent-evaluation.md)。

## 7. 知识自检

1. Skills 与 System Prompt、Tools、MCP、Workflow 和 Subagents 各自解决什么问题？
2. SKILL.md 的必需字段、可选字段及目录结构是什么？
3. 渐进式披露如何降低上下文开销？技能发现、选择、激活和采用如何区分？
4. 如何让 Tools、MCP 和 Skills 共享同一个 Agent Loop？
5. 技能重新加载与历史原文回读有什么区别？何时需要固定版本？
6. 为什么 Skill 不能自动注册工具或授予权限？哪些要求应由程序强制保障？
7. 如何验证技能真正被采用？如何评价其效果和新版的回归风险？

## 参考资料

- [Agent Skills：开放规范](https://agentskills.io/specification)
- [Agent Skills：为 Agent 添加 Skills 支持](https://agentskills.io/client-implementation/adding-skills-support)
- [Agent Skills：技能设计最佳实践](https://agentskills.io/skill-creation/best-practices)
- [Anthropic：Agent Skills 概述](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview)
- [OpenAI：Skills API](https://developers.openai.com/api/docs/guides/tools-skills)
- [OpenAI：Testing Agent Skills Systematically with Evals](https://developers.openai.com/blog/eval-skills)
- [Datawhale：How-Agentic 第 2 章，工具与执行（2.5 节）](https://github.com/datawhalechina/how-agentic/blob/main/docs/zh/part01/chapter02.md)
- [Datawhale：How-Agentic 第 3 章，理解上下文（3.2.4 节）](https://github.com/datawhalechina/how-agentic/blob/main/docs/zh/part01/chapter03.md)
- [Datawhale：How-Agentic 第 5 章，智能体记忆（5.4.2、5.4.4 节）](https://github.com/datawhalechina/how-agentic/blob/main/docs/zh/part02/chapter05.md)
- [Datawhale：How-Agentic 第 7 章，自进化智能体（7.3、7.5 节）](https://github.com/datawhalechina/how-agentic/blob/main/docs/zh/part02/chapter07.md)
