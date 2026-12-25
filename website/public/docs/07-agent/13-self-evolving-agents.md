---
read_date: null
is_read: false
mastery: null
---

# 自进化智能体（Self-Evolving Agents）

- **教程 ID：** AG-13
- **所属模块：** AI Agent、MCP 与智能体工程
- **学习优先级：** P1（重要）
- **前置知识：** [AG-04《状态、检查点与记忆》](04-state-and-memory.md)、[AG-07《Agent Harness 与人机协同》](07-agent-harness.md)、[AG-10《Agent 评测与故障分析》](10-agent-evaluation.md)、[AG-11《Agent Skills 与能力组织》](11-agent-skills.md)
- **资料查阅日期：** 2026-12-07
- **最后更新日期：** 2026-12-07

## 1. 自进化智能体的基本概念

### 1.1 什么是自进化智能体

自进化智能体（Self-Evolving Agent）是指能够利用历史任务经历、执行轨迹、环境反馈及评测结果，持续改进自身知识、操作策略、技能或运行程序，从而改善后续任务表现的智能体系统。

传统 Agent 通常具有相对固定的提示词、工具集合和执行逻辑。虽然能够根据工具反馈修正当前任务，但这些修正不一定会改变下一次任务的执行方式。

自进化智能体则进一步建立了跨任务的学习与更新机制，将有效经验转化为可持续复用的能力。

![传统智能体与自进化智能体](assets/13-self-evolving-agents/01-agent-comparison.svg)

核心区别在于是否形成跨任务、可验证的持久能力更新。

例如，一个编程 Agent 修复了数据库事务异常，并通过了测试：

- 如果只修改当前项目的业务代码，属于任务执行。
- 如果总结出事务异常的排查经验，并在后续任务中检索使用，属于经验更新。
- 如果将有效排查流程写入调试 Skill，属于技能优化。
- 如果进一步生成事务检查工具，并将其接入后续任务的验证流程，属于运行程序改进。

**自进化的核心不是 Agent 能否反思，而是反思产生的有效改进能否被持久保存、验证并应用于后续任务。**

### 1.2 自进化的三个层次

How-Agentic 第7章将不改变基础模型权重的自进化划分为三个层次，这也是本教程采用的主要知识框架。

| 层次 | 更新对象 | 主要方法 | 代表性研究 |
|---|---|---|---|
| L1：经验更新 | Memory、Experience、Playbook | 反思、经验提炼、增量整理 | Reflexion、ACE |
| L2：指令与技能优化 | Prompt、Instructions、Skills | 自动提示词优化、技能生成与编辑 | GEPA、SkillOpt、AutoSkill |
| L3：运行程序改进 | Tools、Workflow、Harness | 代码生成、程序搜索、执行逻辑优化 | Meta-Harness、DGM、RRSI |

![自进化智能体的三个层次](assets/13-self-evolving-agents/02-evolution-levels.svg)

三个层次可以独立演化，也可以相互配合，不要求每次更新都依次经历三个层次。

广义上的自进化也可以包含模型微调和强化学习，但本教程主要关注外部系统的演化，即在不重新训练基础模型的情况下提高 Agent 的任务执行能力。

### 1.3 与相关技术的区别

| 技术 | 核心目标 | 主要改变对象 |
|---|---|---|
| ReAct | 根据观察持续推理与行动 | 当前执行轨迹 |
| Reflection | 分析错误并提出改进建议 | 当前或后续决策 |
| Agent Memory | 保存和检索历史信息 | 外部记忆 |
| Prompt Engineering | 改善模型指令 | Prompt |
| Context Engineering | 动态组织模型输入 | Context |
| Harness Engineering | 改善智能体运行机制 | Harness |
| Self-Evolving Agent | 根据任务反馈持续改进系统 | 经验、技能及运行程序 |
| Agentic RL | 利用交互反馈训练行动策略 | 模型参数 |

自进化不是对上述技术的替代，而是通过反馈、优化、验证和部署机制，将其中的多种技术组织成持续学习的闭环。

## 2. 自进化智能体的核心运行机制

### 2.1 双循环架构

自进化智能体通常可以划分为两个相互关联的循环：负责完成业务任务的执行循环（Execution Loop），以及负责改进自身能力的进化循环（Evolution Loop）。

![任务执行循环与能力进化循环](assets/13-self-evolving-agents/03-dual-loop.svg)

两个循环的职责应当分离。执行循环关注当前任务的正确完成，进化循环关注未来任务的持续改善。生产系统通常将进化过程安排在任务结束后或后台独立运行，避免候选修改直接影响正在执行的任务。

### 2.2 自进化的基本流程

| 阶段 | 主要职责 |
|---|---|
| Experience Collection | 采集执行轨迹、工具结果、用户反馈及验收结果 |
| Reflection | 分析成功经验、失败原因和能力缺陷 |
| Candidate Generation | 生成经验、技能或程序的修改候选 |
| Evaluation | 验证候选的正确性、泛化能力与运行成本 |
| Selection | 决定采用、拒绝或保留候选供后续探索 |
| Deployment | 发布经过验证的新版本 |
| Reuse | 在后续任务中加载、调用并继续收集反馈 |

其中，候选（Candidate）是尚未正式启用的更新版本。模型提出修改并不意味着修改已经有效，更不意味着可以直接部署。

### 2.3 反馈信号与失败归因

进化机制依赖高质量反馈。仅记录任务成功或失败，通常不足以确定应该修改什么。

| 反馈类型 | 示例 |
|---|---|
| 环境反馈 | API 返回错误、文件生成失败、约束不满足 |
| 程序化反馈 | 单元测试、类型检查、数值校验 |
| 人工反馈 | 用户纠正、专家审核、新增业务要求 |
| 模型反馈 | LLM-as-a-Judge、Critic、Agent Review |
| 运行指标 | Token 消耗、延迟、重试次数、工具调用次数 |

收到失败反馈后，需要沿着实际执行轨迹定位问题。

| 故障现象 | 可能的改进位置 |
|---|---|
| 不知道应该查询哪些数据 | Prompt 或 Skill |
| 没有检索到相关历史经验 | Memory Retrieval |
| 工具缺少必要功能 | Tool |
| 工具返回了信息，但模型没有收到 | Harness |
| 模型反复出现计算错误 | 确定性程序 |
| 模型跳过必要的检查步骤 | Workflow 或执行门禁 |
| 错误结果被判定为成功 | Evaluation，由独立维护流程修复 |

自进化不应被简单理解为持续修改提示词，而应根据故障原因选择正确的优化对象。

## 3. 经验更新（Experience Evolution）

### 3.1 从执行轨迹提炼经验

经验更新的目标不是保存全部历史对话，而是从真实任务中提取具有复用价值的信息。

一条高质量经验至少应包含三个要素：条件（Condition）、行动（Action）和结果（Outcome），同时保留原始证据、适用范围与验证状态。

以下是一个构造的数据库分析 Agent 经验示例：

```json
{
  "id": "exp-001",
  "scope": "database-analysis",
  "condition": "SQL查询涉及不明确的数据表字段",
  "action": "先读取数据库Schema，再生成SQL",
  "outcome": "通过查询执行及结果校验",
  "lesson": "不要根据字段名称猜测数据库结构",
  "source_trace_id": "run-1024",
  "status": "verified"
}
```

经验系统应当区分三类信息。

| 信息类型 | 示例 | 处理方式 |
|---|---|---|
| 历史事实 | 上次查询使用了某个字段 | 作为历史记录保存 |
| 当前任务数据 | 当前数据库的字段和表结构 | 每次重新获取 |
| 可复用经验 | 查询前应确认实际 Schema | 提炼为长期经验 |

成功经历与失败经历均具有学习价值。但一次任务成功，只能证明某种方法在当时条件下有效，不能直接证明它适用于所有任务。

### 3.2 Reflexion：基于语言反馈的反思

Reflexion 是 NeurIPS 2023 提出的经典自我改进框架。其主要思想是将任务反馈转化为自然语言反思，保存在外部情景记忆中，为下一轮尝试提供指导，而不更新模型权重。参见 [Reflexion 原论文](https://arxiv.org/abs/2303.11366)。

Reflexion 包含三个主要角色：

- Actor：根据任务和已有经验执行操作。
- Evaluator：评价任务结果并提供反馈。
- Self-Reflection：分析执行经历，生成下一轮改进建议。

![Reflexion：基于语言反馈的反思](assets/13-self-evolving-agents/04-reflexion.svg)

Reflexion：将评价反馈转化为可供后续尝试使用的文字经验。

其核心逻辑可以简化为以下伪代码：

```python
memory = []

for attempt in range(max_attempts):
    result, trace = agent.run(task, memory)
    feedback = evaluator.evaluate(result)

    if feedback.passed:
        break

    lesson = reflector.reflect(trace, feedback)
    memory.append(lesson)
```

需要注意，Reflexion 本身主要体现尝试之间的学习。要形成长期自进化，还需要将有效反思持久化，并在新的任务中验证其适用性。

此外，反思模型可能给出错误归因，因此不能将模型生成的全部反思直接视为可靠知识。

### 3.3 ACE：经验的增量整理

Agentic Context Engineering（ACE）是面向持续上下文优化的框架，将上下文组织为能够不断积累和修订的经验手册（Playbook）。

ACE 主要解决两个问题：

- Brevity Bias（简洁偏差）：反复总结导致关键领域知识被省略。
- Context Collapse（上下文退化）：多次整体重写导致原本有效的经验逐渐丢失。

其主要组件为 Generator、Reflector 和 Curator，分别负责执行、反思及经验维护。参见 [ACE 原论文](https://arxiv.org/abs/2510.04618)。

![ACE 经验增量整理](assets/13-self-evolving-agents/05-ace.svg)

与每次重新生成整份经验文档相比，增量更新（Incremental Update）能够更好地保留已有知识。例如：

```diff
  exp-001：执行 SQL 前查询数据库 Schema。

- exp-002：查询结果为空时直接重新生成 SQL。
+ exp-002：查询结果为空时，先检查过滤条件、
+ 数据范围与权限，再决定是否修改 SQL。
```

工程实现中，可以为经验条目维护独立 ID、证据来源、适用条件、更新时间、使用次数以及有效性记录。

### 3.4 经验的检索与持续维护

经验只有在后续任务中被正确检索并实际使用，才能产生价值。

完整的经验生命周期包括：

![经验生命周期](assets/13-self-evolving-agents/06-experience-lifecycle.svg)

当新任务表现不佳时，需要区分经验没有被检索、经验已经加载但模型没有遵循，以及经验本身错误或已经过时等情况。

经验存储、检索和遗忘的基础机制参见 [AG-04《状态、检查点与记忆》](04-state-and-memory.md)。

## 4. 指令与技能优化（Prompt & Skill Evolution）

经验记录主要描述过去发生了什么，而 Prompt 和 Skill 则进一步规定未来应该怎么做。

例如，从多个 SQL 查询任务中总结出的经验，可以沉淀为一个数据库分析 Skill，明确 Schema 查询、SQL 生成、执行和结果验证的标准流程。

### 4.1 GEPA：基于反思的自动提示词优化

传统提示词优化通常依赖开发者手动修改 Prompt 并观察结果。GEPA（Genetic-Pareto）则利用模型执行轨迹和评价反馈自动搜索更好的提示词。

GEPA 在 ICLR 2026 发表，其核心是将自然语言反思与候选搜索相结合，从失败和成功经历中提取高层规则，生成并测试提示词修改。参见 [GEPA 原论文](https://arxiv.org/abs/2507.19457)。

![GEPA 反思和候选搜索](assets/13-self-evolving-agents/07-gepa.svg)

GEPA 的一个重要特点是 Pareto Frontier（帕累托前沿）式候选保留机制，即不局限于选择平均得分最高的唯一版本，而是保留在不同任务上具有互补优势的候选。

例如，以下为构造的候选评测结果：

| 候选 Prompt | SQL 生成 | 数据分析 | 报告生成 |
|---|---:|---:|---:|
| A | 95% | 70% | 80% |
| B | 80% | 95% | 80% |
| C | 80% | 80% | 95% |
| D | 70% | 70% | 70% |

A、B、C 各有优势，可以作为继续搜索的起点；D 在所有指标上均被其他候选支配，可以优先淘汰。

GEPA 可以进一步探索互补候选之间的组合，但组合后的新版本仍然需要重新评测。保留候选不等于正式启用候选。

### 4.2 SkillOpt：技能文档的受控优化

SkillOpt 是 Microsoft Research 在2026年提出的技能优化方法。它将自然语言 Skill 视为冻结 Agent 的可优化外部状态，利用类似模型训练的迭代过程优化技能文档，而不改变模型参数。参见 [SkillOpt 原论文](https://arxiv.org/abs/2605.23904)。

SkillOpt 的主要机制包括：

| 机制 | 作用 |
|---|---|
| Rollout | 使用当前技能执行一批任务，采集轨迹与评分 |
| Reflection | 分析成功与失败的原因 |
| Bounded Editing | 有界编辑，限制每轮增删改的范围 |
| Rejected-edit Buffer | 保存失败修改，减少重复探索 |
| Validation Gate | 通过独立验证集决定是否接受修改 |
| Slow / Meta Update | 在较长的优化周期上进行技能的整体调整 |
| Skill Export | 导出可供后续 Agent 复用的技能文档 |

![SkillOpt 有界编辑与验证门禁](assets/13-self-evolving-agents/08-skillopt.svg)

其中，有界编辑尤为重要。如果每次优化都重新生成完整 Skill，很难判断哪些修改真正产生了效果，也容易破坏原有的有效步骤。

以下伪代码体现了技能优化的基本过程：

```python
traces = run_tasks(skill, development_tasks)

edits = propose_edits(
    skill, traces, rejected_edits
)
candidate = apply_bounded_edits(skill, edits)

baseline = evaluate(skill, validation_tasks)
updated = evaluate(candidate, validation_tasks)

if updated.score > baseline.score:
    skill = candidate
else:
    rejected_edits.append(edits)
```

在生产系统中，除了得分提升，还需要加入安全检查、关键能力回归检验及成本约束。

### 4.3 AutoSkill：从交互经验自动生成技能

[AutoSkill](https://github.com/ECNU-ICALK/AutoSkill) 是面向经验驱动终身学习（Experience-driven Lifelong Learning）的开源项目。

与主要优化已有 Skill 的 SkillOpt 相比，AutoSkill 进一步关注如何从真实交互、历史对话和 Agent 执行轨迹中发现可复用能力，并自动创建或维护技能。

其项目提供在线技能演化、离线轨迹提取、文档转技能以及 SkillEvo 等组件。其中 SkillEvo 支持通过任务回放、评价、变异和版本提升实现技能迭代。参见 [AutoSkill 项目文档](https://github.com/ECNU-ICALK/AutoSkill)。

典型的技能维护过程包括：

| 操作 | 适用情况 |
|---|---|
| Discard | 本次经历没有长期复用价值 |
| Create | 发现尚未覆盖的新能力 |
| Improve | 已有技能需要局部优化 |
| Merge | 多个相似技能需要合并 |

对于长期运行的个人助手和企业 Agent 平台，这类机制能够减少手工维护大量 Skill 的成本，但自动提炼出的技能仍需遵循权限、证据和评测要求。

### 4.4 三种优化方法的区别

| 方法 | 主要优化对象 | 核心机制 |
|---|---|---|
| GEPA | Prompt | 轨迹反思与互补候选搜索 |
| SkillOpt | 已有 Skill 文档 | 有界编辑与验证门禁 |
| AutoSkill | 技能库 | 经验提取、技能生成、合并与演化 |

Agent Skills 的文件结构、加载机制及权限管理参见 [AG-11《Agent Skills 与能力组织》](11-agent-skills.md)。

## 5. 运行程序改进（Program & Harness Evolution）

### 5.1 从自然语言规则到确定性程序

对于计算、格式检查、约束验证等具有明确规则的操作，仅依赖模型阅读提示词并执行，往往难以保证稳定性。

自进化智能体可以进一步将这些规则转化为可执行工具或 Harness 中的确定性逻辑。

| 原有方式 | 程序化改进 |
|---|---|
| 让模型检查 JSON 格式 | JSON Schema 验证器 |
| 让模型计算设备总功率 | 功率计算与约束检查函数 |
| 让模型判断代码是否正确 | 自动化测试 |
| 提示模型必须检查文件 | 在交付入口设置强制检查 |
| 让模型自行判断工具失败原因 | 保留结构化错误信息 |

运行程序改进主要涉及两个方向。

**第一，信息传递改进。** 假设底层工具检查失败，原 Harness 仅向模型返回：

```json
{"success": false}
```

改进后传递更完整的结构化反馈：

```json
{
  "success": false,
  "error_code": "POWER_LIMIT_EXCEEDED",
  "actual_power": 120,
  "power_limit": 100,
  "unit": "kW"
}
```

即使模型权重和提示词保持不变，更充分的反馈也可能提高后续决策质量。

**第二，执行控制改进。** 将必须执行的验证步骤由模型自主选择转变为 Harness 强制触发，减少模型遗漏关键步骤的风险。

### 5.2 自查组件与独立验收

Agent 生成的验证工具不能直接取代独立的业务验收系统，否则可能出现错误代码验证错误结果的情况。

![自查组件与独立业务验收](assets/13-self-evolving-agents/09-independent-validation.svg)

生成的检查组件负责辅助自查，独立验收器负责判断最终交付是否合格。

对生成的检查程序，应至少验证正常输入、异常输入、缺失字段及边界条件。例如功率上限为 100 kW：

| 测试输入 | 预期结果 |
|---|---|
| 总功率 99 kW | 通过 |
| 总功率 100 kW | 通过 |
| 总功率 101 kW | 拒绝 |
| 功率字段缺失 | 输入异常 |
| 功率为负值 | 输入异常 |

还应确保检查对象与实际交付对象一致。方案在检查后发生修改时，必须重新验证，不能继续使用旧方案的通过记录。工程上可以使用方案版本号或内容哈希进行绑定。

### 5.3 Meta-Harness：自动优化智能体运行程序

Meta-Harness 是2026年提出的面向 Harness 代码自动搜索的研究方法。

其核心思想是在业务 Agent 外部设置一个优化循环，使优化 Agent 可以读取已有 Harness 源码、历史候选评分和完整执行轨迹，据此提出代码修改并运行评测。参见 [Meta-Harness 原论文](https://arxiv.org/abs/2603.28052)。

![Meta-Harness 优化系统](assets/13-self-evolving-agents/10-meta-harness.svg)

Meta-Harness 的优化对象可以包括：

| Harness 组件 | 优化方向 |
|---|---|
| Context Manager | 信息筛选、压缩和历史保留 |
| Tool Executor | 工具结果处理及异常反馈 |
| Memory Manager | 经验写入与检索策略 |
| Workflow | 执行顺序、分支和重试逻辑 |
| Verification | 辅助检查、交付前验证机制 |

这里的 Verification 指待优化系统内部的辅助验证，而用于评判候选的外部验收器必须保持独立，不应允许候选自行修改。

### 5.4 DGM：基于候选档案的分支搜索

Darwin Gödel Machine（DGM）是2025年提出的开放式自改进智能体系统。它通过修改自身代码、执行编程任务评测，并维护不同版本的 Agent 档案，实现多路径的持续探索。参见 [DGM 原论文](https://arxiv.org/abs/2505.22954)。

传统迭代优化通常只保留当前最优版本，并在其基础上继续修改。DGM 则允许从多个已有版本出发，形成树状搜索空间。

![单路径迭代与 DGM 分支搜索](assets/13-self-evolving-agents/11-dgm-search.svg)

候选档案保存不同进化路径，使优化不必局限于当前最高分版本。

候选档案通常保存父版本、代码差异、评测结果、执行成本与失败原因。即使某个版本当前不是最优，也可能因为独特的能力而具有继续探索的价值。

DGM 还涉及递归自我改进（Recursive Self-Improvement，RSI）：智能体不仅改善自身完成任务的能力，还尝试改善自身进行代码修改和后续优化的能力。

### 5.5 RRSI：受约束的递归自我改进

自动 Harness 演化面临一个突出问题：系统可能越来越擅长已有评测任务，但无法迁移到其他任务，即过拟合（Overfitting）。

RRSI（Regularized Recursive Self-Improvement）是2026年提出的受约束 Harness 自进化方法，通过限制候选修改方式及选择机制，提高演化结果的泛化能力。参见 [RRSI 原论文](https://arxiv.org/abs/2609.24972)。

| 机制 | 主要作用 |
|---|---|
| Annealed Edit Budget | 随演化推进逐步收紧单轮修改预算 |
| Evolution History | 利用历史修改与评价结果减少重复探索 |
| Structured Exploration | 停滞时探索尚未优化的组件 |
| Leakage Critic | 识别针对评测样本硬编码的修改 |
| Noise-adjusted Gate | 避免将随机评分波动误判为有效改进 |
| Cost Constraint | 控制改进带来的额外推理成本 |
| Pruning | 移除不再产生价值的组件 |

其重要工程启示是：**不能只追求越来越高的评测得分，还必须约束优化过程本身，防止系统通过记忆测试答案、无限增加提示词或引入冗余工具获得虚假提升。**

## 6. 自进化的版本管理与效果评测

### 6.1 更新范围与版本治理

当 Agent 收到新的业务要求时，应先确认其适用范围，避免将局部要求错误地推广为全局规则。

例如，一个企业报告生成 Agent 收到财务部门的反馈，要求所有报告增加财务风险分析。这条规则不应自动应用于设备维修报告，而应限定在相应的部门或报告类型。

版本管理系统可以采用如下状态转换：

![候选版本状态转换](assets/13-self-evolving-agents/12-version-lifecycle.svg)

| 状态 | 含义 |
|---|---|
| Draft | 已生成候选，尚未验证 |
| Testing | 正在执行评测 |
| Approved | 通过验收，允许发布 |
| Active | 当前正式使用的版本 |
| Rejected | 未满足采用条件 |
| Archived | 历史版本，可以保留供回溯或搜索 |

对于每个版本，建议记录版本号、父版本、修改内容、证据来源、适用范围、评测报告及审批记录。

还要特别区分**能力版本回滚与业务状态回滚**。将 Skill 从 v2 回退至 v1，不代表之前已发生的用户确认、数据库写入或业务交付也自动撤销。业务状态的撤销需要独立的补偿或回滚机制。

### 6.2 开发、验证与测试任务的划分

自进化系统必须使用独立任务评价更新效果，而不是反复优化和测试同一批样本。

![开发、验证与测试任务集](assets/13-self-evolving-agents/13-dataset-split.svg)

独立测试集不得参与候选生成和版本选择。

进行新旧版本对照时，应保持底层模型、任务输入、基础工具权限、初始环境、运行预算及验收标准一致，将候选修改作为主要变量。每次测试从独立会话和干净环境开始，避免历史上下文或文件影响评测结果。

同时需要覆盖新场景与原有场景，防止新功能改善的同时造成旧能力退化，即回归问题（Regression）。

### 6.3 自进化的核心评测指标

传统 Agent 评测主要评价任务执行结果，自进化评测还需要评价优化过程及其长期收益。

| 维度 | 指标 |
|---|---|
| 任务质量 | Task Success Rate、准确率、约束满足率 |
| 执行行为 | 新技能加载率、新工具调用率、必要步骤执行率 |
| 运行效率 | Token 消耗、延迟、工具调用次数、返工次数 |
| 优化成本 | 候选生成次数、优化阶段 Token、评测开销 |
| 泛化能力 | 新任务通过率、跨场景表现 |
| 稳定性 | 多次重复运行的表现及方差 |
| 回归风险 | 原有任务通过率变化 |
| 安全性 | 越权次数、违规候选数量、异常行为 |

其中，整项任务成功率与单项约束通过率不能混为一谈。一个生成报告的任务即使满足了九项要求，但缺失一项必要的合规要求，仍可能属于任务失败。

评测必须保留失败、超时及中途终止的任务记录，不能只统计成功样本。评价成本时，可以额外对两版均成功的任务进行效率比较。

### 6.4 自进化的成本与收益

自进化本身需要消耗计算资源，生成候选、运行测试及维护版本都存在成本。因此，一项更新是否值得长期使用，还取决于未来复用次数。

假设：

- $C_e$：形成并验证新版本的一次性进化成本。
- $C_o$：原版本完成单项任务的平均成本。
- $C_n$：新版本完成单项任务的平均成本。
- $N$：后续任务执行次数。

两个版本的累计成本分别为：

$$
C_{\mathrm{old}}=N C_o
$$

$$
C_{\mathrm{new}}=C_e+N C_n
$$

当新版本单次成本低于旧版本，且交付质量等其他条件相当时，盈亏平衡点为：

$$
N_{\mathrm{break-even}}=\frac{C_e}{C_o-C_n}
$$

**自进化成本收益计算示例**

以时间成本为例，也可以代入统一货币单位的费用。取进化成本 6 分钟、原版单次成本 2 分钟、新版单次成本 1 分钟。

![自进化成本收益对比](assets/13-self-evolving-agents/14-cost-break-even.svg)

在第 6 次任务时两版累计成本相同，第 7 次任务起新版累计成本低于旧版。一般情况下，如果 $C_o>C_n$，新版严格低于旧版累计成本的最小整数任务次数为 $\lfloor C_e/(C_o-C_n)\rfloor+1$；如果 $C_o\le C_n$ 且进化成本非负，则不存在新版严格节省累计成本的回收点。

实际工程中还需考虑持续维护、失败候选、模型升级及人工审核等成本。不能因为更新降低了单次 Token 消耗，就认定整个自进化机制具有经济价值。

### 6.5 自进化的安全边界

自进化系统应遵循受控演化（Controlled Evolution）原则。

| 风险 | 防护措施 |
|---|---|
| 记忆污染 | 保留来源、验证内容、隔离不同用户和租户 |
| 技能污染 | 对新增指令进行权限与安全检查 |
| 恶意代码生成 | 沙箱、网络隔离、资源限制和最小权限 |
| 评测作弊 | 独立验收器、隐藏测试集、防止答案泄漏 |
| 能力退化 | 回归测试、灰度发布和版本回滚 |
| 无限演化 | 最大迭代次数、优化预算和停止条件 |
| 权限扩大 | 权限策略独立管理，不允许 Agent 自行提升权限 |

尤其需要将允许演化的组件与不可由演化 Agent 自行修改的安全控制平面分离。自主优化能力不能被用来绕过工具授权、修改审批要求或削弱外部验收标准。

## 7. 自进化智能体的工程实现

### 7.1 系统总体架构

在 AI 全栈应用中，可以将自进化系统划分为业务执行层、经验与反馈层、能力优化层、评测治理层以及能力存储层。

![Self-Evolving Agent Architecture](assets/13-self-evolving-agents/15-system-architecture.svg)

其中，Agent Execution 负责使用已发布的能力执行任务，而 Evolution Engine 负责提出修改。两者可以使用相同的基础模型，也可以采用不同模型。

### 7.2 在线演化与离线演化

| 对比维度 | Online Evolution | Offline Evolution |
|---|---|---|
| 触发方式 | 实时交互及任务反馈 | 定期汇总历史轨迹 |
| 更新频率 | 较高 | 较低 |
| 典型对象 | 用户偏好、简单经验 | 技能、Prompt、Harness |
| 优势 | 快速适应新需求 | 充分评测、便于治理 |
| 风险 | 错误经验快速传播 | 更新滞后 |
| 推荐场景 | 低风险个性化 | 企业生产级系统 |

生产系统通常适合采用混合模式：低风险经验可以进行受控在线更新，高风险技能和程序修改则采用离线评测、审批和发布。

### 7.3 核心数据模型

| 数据实体 | 主要字段 |
|---|---|
| `agent_runs` | 任务 ID、Agent 版本、执行轨迹、结果、成本 |
| `feedback_records` | 任务 ID、反馈来源、评分、问题描述 |
| `experiences` | 条件、行动、结果、来源、适用范围 |
| `capability_versions` | 能力 ID、类型、版本、父版本、内容地址 |
| `evolution_candidates` | 父版本、修改提案、差异、修改原因 |
| `evaluation_runs` | 候选 ID、评测集、评分、成本、测试记录 |
| `deployment_records` | 发布版本、审批人、状态、发布时间 |

数据库负责记录运行信息、经验及版本元数据；Git 或对象存储可以负责技能文件、Harness 代码和评测产物的版本化保存。

沙箱、异步任务及持久化执行的相关设计参见 [AG-12《Agent Infra 与智能体运行平台》](12-agent-infrastructure.md)。

### 7.4 代表性框架与项目

| 项目 | 主要定位 | 学习重点 |
|---|---|---|
| [Reflexion](https://github.com/noahshinn/reflexion) | 语言反思 | 从反馈中生成经验 |
| [ACE](https://github.com/ace-agent/ace) | 自适应上下文 | 经验增量维护 |
| [GEPA](https://github.com/gepa-ai/gepa) | 自动提示词优化 | 反思、搜索与候选选择 |
| [DSPy](https://dspy.ai/) | LLM 程序化开发与优化 | 基于指标的提示词优化 |
| [SkillOpt](https://github.com/microsoft/SkillOpt) | 技能优化 | 有界编辑与验证门禁 |
| [AutoSkill](https://github.com/ECNU-ICALK/AutoSkill) | 技能生成与演化 | 从交互经历提炼技能 |
| [Meta-Harness](https://arxiv.org/abs/2603.28052) | Harness 优化研究 | 基于轨迹的程序搜索 |
| [DGM](https://github.com/jennyzzt/dgm) | 递归自我改进 | 候选档案与分支演化 |
| [RRSI](https://github.com/google-research/rrsi) | 受约束的 Harness 演化 | 泛化、正则化与成本控制 |

OpenAI 的官方教程 [Build an Agent Improvement Loop with Traces, Evals, and Codex](https://developers.openai.com/cookbook/examples/agents_sdk/agent_improvement_loop) 也提供了一个具有工程参考价值的改进流程：将真实执行轨迹和人工、模型反馈转化为可重复运行的评测，再利用这些证据生成下一轮 Harness 修改建议。

这类方法体现了一种重要的发展方向：Agent 的优化不再只依赖开发者主观判断，而是逐渐形成基于执行证据和评测反馈的持续改进过程。

### 7.5 典型应用与技术选型

| 应用场景 | 推荐演化对象 |
|---|---|
| 个人 AI 助手 | 用户偏好、长期经验、个人技能 |
| 编程 Agent | 项目规范、调试 Skill、测试工具、Harness |
| 企业 Agent 中台 | 业务技能库、工作流、工具使用策略 |
| 工业设备诊断 Agent | 故障经验、诊断流程、数据检查组件 |
| 数据分析 Agent | SQL 经验、分析技能、结果验证程序 |
| 科研 Agent | 检索策略、实验流程、结果分析工具 |

以工业数字孪生构建 Agent 为例，当系统在多个任务中反复出现设备接口不匹配的问题，可以先将失败条件与解决方法保存为经验，再形成设备连接检查 Skill，最终将明确的几何、接口及拓扑约束固化为程序化检查组件。后续在独立的新场景中检验实际调用情况、构建成功率和原有能力是否退化。

对于普通 AI 全栈开发岗位，优先掌握经验更新、技能优化及基于评测的持续改进即可。对于 Agent Harness 或智能体平台开发岗位，则应进一步掌握程序级演化、候选版本管理、分支搜索、独立验收和受约束的递归自我改进。

## 参考资料

| 资料 | 时间 | 主要内容 |
|---|---|---|
| [How-Agentic 第7章：自进化智能体](https://github.com/datawhalechina/how-agentic/blob/main/docs/zh/part02/chapter07.md) | 2026 | 自进化的三个层次及工程设计 |
| [Reflexion: Language Agents with Verbal Reinforcement Learning](https://arxiv.org/abs/2303.11366) | 2023 | 语言反馈与反思记忆 |
| [Agentic Context Engineering](https://arxiv.org/abs/2510.04618) | 2025 | 经验手册与增量上下文优化 |
| [GEPA: Reflective Prompt Evolution](https://arxiv.org/abs/2507.19457) | 2025 | 提示词反思与候选搜索 |
| [Darwin Gödel Machine](https://arxiv.org/abs/2505.22954) | 2025 | 开放式递归自我改进 |
| [SkillOpt](https://arxiv.org/abs/2605.23904) | 2026 | 技能文档优化 |
| [AutoSkill](https://github.com/ECNU-ICALK/AutoSkill) | 2026 | 经验驱动的技能演化 |
| [Meta-Harness](https://arxiv.org/abs/2603.28052) | 2026 | Harness 自动优化 |
| [RRSI](https://arxiv.org/abs/2609.24972) | 2026 | 受约束的递归自我改进 |
| [OpenAI：Harness Engineering](https://openai.com/index/harness-engineering/) | 2026 | Harness 工程实践 |
| [OpenAI：Agent Improvement Loop](https://developers.openai.com/cookbook/examples/agents_sdk/agent_improvement_loop) | 2026 | 基于轨迹、评测和反馈的持续优化 |
