---
read_date: null
is_read: false
mastery: null
---

# Coding Agent 与项目开发方法论

- **教程 ID：** EN-10
- **所属模块：** 工程化、部署与安全
- **学习优先级：** P1（进阶）
- **前置知识：** [CS-07《Git 与版本控制》](../01-foundations/07-git.md)、[BE-03《开发环境与依赖管理》](../03-backend/03-environment-and-dependencies.md)、[EN-01《软件测试与质量保障》](01-software-testing.md)
- **官方资料查阅日期：** 2026-12-09
- **最后更新日期：** 2026-12-09

## 1. Agent-First 软件开发模式

在 Coding Agent（如 Codex、Claude Code）能够自主分析仓库、修改代码、运行程序和验证结果的情况下，软件开发者的工作重点逐渐从直接编写代码，转向需求定义、架构设计、任务组织、工程环境建设和交付质量控制。

OpenAI 在 [Harness Engineering](https://openai.com/index/harness-engineering/) 的工程实践中，将这一模式概括为：

> Humans steer. Agents execute.
>
> 人负责引导，Agent 负责执行。

人与 Agent 的职责可以按照以下方式划分。

| 开发活动 | 人的职责 | Agent 的职责 |
|---|---|---|
| 产品设计 | 确定目标、业务需求 | 调研、分析、提出方案 |
| 系统设计 | 确认架构与关键决策 | 技术选型、设计文档、可行性验证 |
| 项目规划 | 确定优先级与里程碑 | 任务分解、依赖分析 |
| 功能开发 | 确认需求与重要变更 | 编码、重构、调试 |
| 质量保障 | 确定验收标准 | 测试、审查、修复 |
| 软件交付 | 控制发布及重大风险 | 构建、集成、部署准备 |
| 持续维护 | 确定演进方向 | 文档维护、技术债务清理 |

本篇结合以下四种工程思想，形成一套适用于个人开发者及中小型研发团队的项目开发方法。

| 方法 | 核心作用 |
|---|---|
| Spec-Driven Development | 通过规格定义明确开发目标 |
| Context Engineering | 组织 Agent 所需的项目知识 |
| Harness Engineering | 提供执行环境、约束与验证能力 |
| Compound Engineering | 沉淀开发经验，持续改善后续开发 |

![Coding Agent 驱动的软件开发生命周期](assets/10-ai-assisted-development/01-agent-first-lifecycle.svg)

*图 1：Coding Agent 驱动的软件开发生命周期*

这一流程不是要求所有项目都采用严格的瀑布式开发，而是要求每个开发阶段具有明确的输入、输出及验证条件，并允许根据实际结果持续迭代。

## 2. 需求分析与技术调研

### 2.1 从产品想法到明确需求

对于从零开始的项目，不宜直接向 Coding Agent 提出“帮我开发一个完整系统”，而应首先通过 Agent 完成产品分析和技术调研。

以开发 AI 知识库系统为例：

| 开发准备工作 | 主要产出 |
|---|---|
| 产品需求分析 | 目标用户、使用场景、核心功能、产品边界 |
| 竞品调研 | 功能设计、用户交互及产品参考 |
| 开源项目调研 | 可复用模块、实现方式、许可证及技术限制 |
| 技术选型 | 技术栈、选型理由及替代方案 |
| 可行性验证 | 关键技术的最小原型（PoC） |
| 需求确认 | 产品需求文档（PRD） |

此阶段可以使用 Coding Agent、具备联网调研能力的 Agent 或其他研究工具协同完成，暂不开展正式业务代码开发。

例如：

```text
我准备开发一个面向企业的 AI 知识库系统。

请先进行产品与技术调研：
1. 分析目标用户、业务场景及核心功能。
2. 调研代表性的商业产品和开源项目。
3. 阅读相关项目的官方文档与关键源码。
4. 分析可复用的组件及技术实现方案。
5. 明确 MVP 范围、技术风险和待确认事项。

暂不编写正式代码，先形成产品需求与技术选型方案。
```

对于技术不确定性较高的功能，应允许 Agent 构建独立的验证原型。例如验证文档解析效果、三维渲染性能或仿真引擎接口，而不是在未经验证的技术假设上直接构建完整系统。

### 2.2 明确 MVP 与产品边界

Coding Agent 容易在开发过程中自行增加功能和技术组件。因此，在项目初期应明确最小可行产品（Minimum Viable Product，MVP）的范围。

例如，AI 知识库系统的第一阶段只需要实现：

- 文档上传与管理。
- 文档解析及向量索引。
- 知识检索与问答。
- 答案引用与来源展示。

暂不开发多租户管理、复杂权限体系、知识图谱和多 Agent 协作等非必要功能。

**先形成可运行的业务闭环，再根据实际需求扩展系统。**

## 3. 系统设计与规范驱动开发

### 3.1 Spec-Driven Development

规范驱动开发（Spec-Driven Development，SDD）强调先明确软件的预期行为，再以规格作为设计、实现及验收的依据。

GitHub 的 [Spec Kit](https://github.com/github/spec-kit) 和 [OpenSpec](https://github.com/Fission-AI/OpenSpec) 均提供了面向 Coding Agent 的规格化开发工作流。

![规范驱动开发流程](assets/10-ai-assisted-development/02-spec-driven-development.svg)

*图 2：规范驱动开发流程*

规格、计划和任务应当相互区分。

| 文档 | 回答的问题 | 内容 |
|---|---|---|
| Specification | 做什么 | 功能、行为、约束、验收条件 |
| Implementation Plan | 怎么做 | 技术方案、模块修改、实现路径 |
| Tasks | 按什么顺序做 | 子任务、依赖关系、执行状态 |
| Tests | 是否做对 | 可执行的行为验证 |

规格不应过度限制代码的具体实现。在系统边界和业务规则得到满足的前提下，应允许 Agent 自主选择合理的实现方式。

### 3.2 项目设计文档

对于中大型项目，建议在正式开发前建立以下核心设计文档。

| 设计文档 | 主要内容 |
|---|---|
| `product.md` | 产品定位、功能范围、用户场景 |
| `architecture.md` | 系统总体架构、组件关系、技术栈 |
| `modules/` | 各业务模块的职责及设计 |
| `data-model.md` | 核心数据实体、关系及约束 |
| `api/` | API 接口、数据契约、错误与事件定义 |
| `ui/` | 前端页面布局、用户交互流程 |
| `adr/` | 重要架构决策及选型依据 |

对于具有特殊领域要求的项目，还可以增加 DSL 规范、算法接口、领域对象模型等文档。

设计文档需要满足两个条件：

**第一，关键设计应当具有明确的权威来源。** 同一个业务规则不应在多份文档中分别定义，其他文档应通过引用建立关联。

**第二，优先使用可机器验证的契约。** 例如使用 OpenAPI、JSON Schema、TypeScript 类型和数据库约束表达接口及数据规则，避免仅依赖自然语言描述。

如果开发过程中发现现有代码与已批准的规格不一致，应先判断属于实现缺陷还是规格变更，而不是让 Agent 擅自修改规格以适应代码。

系统设计的通用方法参见 [SYS-01《系统设计基础与架构思维》](../09-system-design/01-system-design-foundations.md)。

## 4. Agent-Friendly Repository：面向 Agent 的仓库建设

OpenAI 的 Harness Engineering 实践强调，项目的重要知识应当能够被 Agent 从仓库中直接获取，而不是依赖聊天记录或开发人员的个人记忆。

### 4.1 推荐仓库结构

以下是一个适合 AI 全栈项目的参考结构。

```text
project/
├── README.md
├── AGENTS.md
├── docs/
│   ├── product.md
│   ├── architecture.md
│   ├── design/
│   │   ├── modules/
│   │   ├── data-model.md
│   │   └── ui/
│   ├── specs/
│   ├── adr/
│   ├── roadmap.md
│   ├── plans/
│   │   ├── active/
│   │   └── completed/
│   └── solutions/
├── backend/
│   ├── AGENTS.md
│   ├── app/
│   └── tests/
├── frontend/
│   ├── AGENTS.md
│   ├── src/
│   └── tests/
├── contracts/
├── scripts/
├── .agents/
│   └── skills/
├── .github/
│   └── workflows/
└── compose.yaml
```

其中，`docs/` 负责项目知识与开发状态，`contracts/` 负责需要独立维护的共享契约，`scripts/` 负责可重复执行的工程操作，`skills/` 负责可复用的 Agent 工作流程。

该结构是推荐方案，并非所有目录都必须创建。Skills 的实际存放路径应遵循所使用的 Coding Agent 的发现规则。

### 4.2 AGENTS.md：项目开发入口

`AGENTS.md` 不应成为一份包含全部项目知识的巨型文档，而应当作为 Agent 的开发指南和知识导航。

示例：

```markdown
# Project Instructions

## 项目知识

- 产品需求：docs/product.md
- 系统架构：docs/architecture.md
- 功能规格：docs/specs/
- 接口契约：contracts/
- 开发路线：docs/roadmap.md
- 当前计划：docs/plans/active/

## 开发约束

- 遵循已有模块职责及依赖关系。
- 优先复用已有模块和公共组件。
- 未经确认不得变更公共接口和核心架构。
- 不修改与当前任务无关的代码。
- 不擅自增加依赖或访问生产环境。

## 开发命令

- scripts/setup.sh：初始化开发环境
- scripts/dev.sh：启动应用
- scripts/test.sh：运行测试
- scripts/check.sh：执行质量检查

## 完成条件

- 满足功能规格与验收标准。
- 相关测试及质量检查通过。
- 同步更新受影响的设计文档。
- 报告实际验证结果及未解决问题。
```

上述命令为示例，必须在具体项目中实现后才能使用。

对于采用 Claude Code 的项目，可以通过 `CLAUDE.md` 引用共享项目规范，避免维护两套内容重复、容易产生冲突的指令文件。

### 4.3 项目知识的分层管理

![项目知识组织与按需加载](assets/10-ai-assisted-development/03-project-knowledge-context.svg)

*图 3：项目知识组织与按需加载*

Agent 启动时只需要获取全局规则及当前任务，然后根据知识导航检索相关设计、代码、测试和技能。

这种方式既能保持项目知识完整，又能避免每次执行任务都加载大量无关内容。参见 [OpenAI — Harness Engineering](https://openai.com/index/harness-engineering/) 和 [Cursor — Best Practices for Coding with Agents](https://cursor.com/blog/agent-best-practices)。

通用上下文管理机制参见 [LM-08《Context Engineering》](../05-llm/08-context-engineering.md)。

## 5. Harness Engineering：建设 Agent 开发环境

### 5.1 让 Agent 能够独立完成开发闭环

如果 Agent 只能阅读和修改代码，而无法启动应用、观察运行结果及验证功能，就仍然需要开发者频繁进行人工反馈。

因此，项目初期的重要任务之一，是建设一个能够支持 Agent 自主开发的工程环境。

![面向 Coding Agent 的开发 Harness](assets/10-ai-assisted-development/04-coding-agent-harness.svg)

*图 4：面向 Coding Agent 的开发 Harness*

### 5.2 项目应具备的工程能力

| 工程能力 | 推荐实现 |
|---|---|
| 环境初始化 | 依赖锁定文件、初始化脚本、Docker Compose |
| 应用启动 | 统一的启动与停止命令 |
| 代码检索 | 文件搜索、符号搜索及仓库导航 |
| 后端验证 | API 调用、集成测试、测试数据库 |
| 前端验证 | Playwright、浏览器操作、截图及控制台日志 |
| 运行观察 | 应用日志、错误堆栈、请求追踪 |
| 静态检查 | Lint、类型检查、架构依赖检查 |
| 自动化测试 | 单元测试、契约测试、端到端测试 |
| 持续集成 | GitHub Actions、构建检查、质量门禁 |
| 安全隔离 | 沙箱、权限管理、独立开发数据 |

例如，在前端开发中，应让 Agent 能够实际访问页面、操作按钮、检查请求结果，并根据界面反馈进行修复，而不是仅生成代码后等待用户提供截图。

在后端开发中，应让 Agent 能够启动服务、访问测试数据库、调用 API 并分析错误日志。

### 5.3 Rules、Skills、MCP 与 Hooks 的实际使用

这些扩展机制应根据开发过程中遇到的具体问题逐步引入。

| 机制 | 适合解决的开发问题 | 示例 |
|---|---|---|
| Rules | 需要长期遵循的项目约束 | 模块边界、代码规范 |
| Skills | 反复执行的复杂工作流程 | 功能开发、代码审查、数据库迁移 |
| MCP | 需要访问的外部工具与数据 | 浏览器、GitHub、技术文档 |
| Hooks | 需要确定性触发的自动化操作 | 编辑后格式化、完成前检查 |
| Subagents | 独立分析、执行或审查 | 代码调研、漏洞检查 |
| Sandbox | 限制实际执行权限 | 隔离文件、网络与敏感资源 |

需要注意，Rules 和 Skills 只能指导 Agent 行为，不能保证规则一定被遵守。能够强制执行的约束应尽量转化为程序检查、访问权限或 CI 门禁。

通用机制参见 [AG-07《Agent Harness 与人机协同》](../07-agent/07-agent-harness.md) 和 [AG-11《Agent Skills 与能力组织》](../07-agent/11-agent-skills.md)。

## 6. 开发路线与任务分解

### 6.1 制定项目开发路线

项目总体设计完成后，应让 Agent 根据系统架构、功能规格及模块依赖关系制定 Roadmap，而不是直接按照文档目录逐个开发模块。

以 AI 知识库系统为例：

| 阶段 | 建设内容 | 阶段验收目标 |
|---|---|---|
| M0 | 项目初始化与工程环境 | 应用能够启动，测试及 CI 正常运行 |
| M1 | 核心数据模型、接口契约 | 前后端具有统一的数据结构 |
| M2 | 文档上传、存储与管理 | 用户能够管理文档 |
| M3 | 文档解析与向量索引 | 上传的文档能够被检索 |
| M4 | RAG 问答与引用展示 | 形成完整知识问答闭环 |
| M5 | 系统完善 | 权限、异常处理、性能及交互优化 |
| M6 | 集成与发布 | 满足发布条件 |

推荐采用垂直切片（Vertical Slice）的开发方式，即每个阶段尽可能交付一个可实际使用和验证的业务能力，而不是先生成全部后端，再生成全部前端。

### 6.2 根据任务依赖组织开发

![根据任务依赖关系组织开发](assets/10-ai-assisted-development/05-task-dependency-roadmap.svg)

*图 5：根据任务依赖关系组织开发*

任务分解的核心原则是：

- 存在依赖关系的任务顺序执行。
- 接口明确且修改范围独立的任务并行执行。
- 每个任务具有独立的验收条件。
- 每次交付尽量保持系统处于可运行状态。

### 6.3 将任务转化为执行契约

每个开发任务至少应包含目标、设计依据、修改范围、约束和验收条件。

例如：

```markdown
# TASK-012：实现文档上传功能

## 目标

实现文档上传、文件存储、元数据保存及解析任务提交。

## 设计依据

- docs/specs/document-management.md
- docs/design/data-model.md
- contracts/openapi.yaml

## 依赖任务

- TASK-003：文件存储服务
- TASK-005：文档数据模型

## 约束

- 遵循已有模块边界。
- 不改变已定义的 API 契约。
- 不修改无关功能。

## 验收条件

- 支持 PDF 文件上传。
- 文件及元数据正确保存。
- 非法文件类型能够被拒绝。
- 解析任务能够正常提交。
- 上传失败时不存在不一致的残留数据。
- 相关自动化测试通过。

## 状态

pending
```

任务不一定需要单独创建 Markdown 文件，也可以使用 GitHub Issue、Linear 或其他任务管理系统维护。

关键是使任务具有稳定的记录、明确的依赖关系和可追踪的完成状态。

## 7. Coding Agent 的迭代开发工作流

### 7.1 标准开发循环

对于一般功能开发，推荐使用以下工作流。

![Coding Agent 的迭代开发循环](assets/10-ai-assisted-development/06-agent-development-loop.svg)

*图 6：Coding Agent 的迭代开发循环*

| 阶段 | Agent 的主要工作 |
|---|---|
| Explore | 阅读相关设计、代码和测试，分析现有系统 |
| Plan | 确定实现方案、影响范围及验证方法 |
| Implement | 按照计划实现功能，补充必要测试 |
| Verify | 实际运行程序，验证验收条件 |
| Review | 检查需求一致性、架构、安全及代码质量 |
| Integrate | 修复审查发现的问题，重新验证并集成 |

Anthropic 的 [Claude Code 最佳实践](https://code.claude.com/docs/en/best-practices)、[Cursor 的 Agent 开发指南](https://cursor.com/blog/agent-best-practices)以及 [Superpowers](https://github.com/obra/superpowers) 工作流均采用了类似的开发思想。

### 7.2 根据任务复杂度选择工作流

并非每项开发任务都需要完整的规格和计划。

| 任务类型 | 推荐执行方式 |
|---|---|
| 简单样式或文字修改 | 直接修改、验证 |
| 一般功能开发 | 分析、规划、实现、验证 |
| 复杂跨模块功能 | 规格设计、计划、实现、独立审查 |
| Bug 修复 | 复现、根因分析、修复、回归测试 |
| 架构重构 | 明确不变量、分阶段迁移、回归验证 |

对于复杂任务，可以先使用 Coding Agent 的 Plan Mode，审查其实现方案后再授权执行。

对于简单且目标明确的任务，则应避免不必要的规划和反复确认。

### 7.3 目标驱动的自主开发

当任务需要多次尝试才能完成时，应当向 Agent 提供明确的最终目标，而不是频繁发送下一步操作指令。

例如：

```text
完成 TASK-012 中定义的文档上传功能。

按照已有规格与接口契约执行开发，
运行相关测试及实际接口验证。

如果发现问题，自行分析、修复并重新验证，
直到满足全部验收条件。

如果涉及公共接口变更、重大架构调整，
或者无法在现有权限与资源下完成，则停止并报告。

不得通过降低测试要求来实现测试通过。
```

支持持久化目标的 Codex 版本还可以通过 `/goal` 建立持续执行目标。

```text
/goal 完成 TASK-012，以实际接口测试和验收清单
作为完成依据，保持现有 API 契约不变。
```

这种方式适合复杂功能开发、性能优化、故障排查及迁移任务。仍需设置合理的执行预算、停止条件和权限边界。参见 [OpenAI — Using Goals in Codex](https://developers.openai.com/cookbook/examples/codex/using_goals_in_codex)。

### 7.4 基于证据的 Bug 修复

不要在出现问题后反复要求 Agent“继续修改”，而应让 Agent 根据证据定位根本原因。

```text
复现问题
   ↓
收集日志、请求响应及错误信息
   ↓
提出并验证根因假设
   ↓
建立能够复现问题的测试
   ↓
修复代码
   ↓
回归验证
```

当 Agent 多次尝试仍无法解决问题时，应重新检查问题定义、相关上下文、实现计划和技术假设，而不是无限延长当前会话。

必要时保留有效证据，通过新会话或独立 Agent 重新分析。

## 8. 多 Agent 并行开发

### 8.1 基于 Git Worktree 的任务隔离

多个 Coding Agent 可以同时操作同一个项目，但不宜直接修改同一个工作目录。

推荐使用独立的 Git 分支与 Worktree。

![多 Agent 并行开发与集成](assets/10-ai-assisted-development/07-parallel-agent-worktrees.svg)

*图 7：多 Agent 并行开发与集成*

假设本地 `main` 分支已经同步到预期的开发基线，可以通过以下命令创建独立工作区：

```bash
git worktree add ../app-api -b feature/api main
git worktree add ../app-ui -b feature/ui main
git worktree add ../app-parser -b feature/parser main
```

随后分别在三个工作目录中启动 Coding Agent。

Claude Code 创建者 Boris Cherny 在 2026 年分享的开发实践中，也采用了多个独立会话并行执行开发任务、共享项目经验和自动验证等方式。参见 [Boris Cherny — X 原帖](https://x.com/bcherny/status/2007179833990885678) 和 [InfoQ — Inside the Development Workflow of Claude Code's Creator](https://www.infoq.com/news/2026/01/claude-code-creator-workflow/)。

Git Worktree 的具体机制参见 [CS-07《Git 与版本控制》](../01-foundations/07-git.md)。

### 8.2 多 Agent 的职责分工

| Agent | 主要职责 |
|---|---|
| Planning Agent | 分析需求、设计方案、分解任务 |
| Coding Agent | 实现指定功能、执行测试 |
| Review Agent | 独立审查代码及规格一致性 |
| Integration Agent | 处理集成问题、执行系统测试 |

这些职责不一定需要不同的 Agent 框架，也可以由同一个 Coding Agent 工具的不同独立会话承担。

对于个人开发者，通常可以先采用一个主开发 Agent、若干并行开发会话及一个独立审查 Agent，不必构建复杂的虚拟研发组织。

### 8.3 并行开发的约束

Git Worktree 只能隔离代码工作区，不能自动解决业务逻辑和运行环境冲突。

开展并行开发前，需要明确共享接口、数据结构及模块边界，同时隔离数据库、端口、临时文件和测试环境。

如果多个任务需要同时修改核心数据模型、公共接口或同一个模块，应优先协调设计或调整任务执行顺序。

## 9. 长周期项目的持续开发

### 9.1 将开发状态持久化

复杂项目通常无法在单个 Agent 会话中完成。随着上下文不断增长，Agent 可能出现重复开发、遗忘设计决策或错误判断任务状态等问题。

应将关键状态保存在仓库或项目任务管理系统中。

| 信息 | 持久化方式 |
|---|---|
| 长期产品目标 | Product Spec |
| 已确认的系统设计 | Architecture、Design Docs |
| 重要技术决策 | ADR |
| 功能需求及验收条件 | Feature Spec |
| 项目建设进度 | Roadmap、Issue |
| 当前任务执行状态 | Execution Plan |
| 已完成的代码 | Git Commit、PR |
| 已验证的解决方案 | Solutions、Skills |

Anthropic 在长周期 Agent 开发实验中使用功能清单、进度文件、Git 历史及启动脚本来帮助不同会话之间恢复工作状态。参见 [Effective Harnesses for Long-running Agents](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents)。

### 9.2 执行计划（Execution Plan）

对于需要跨多个会话完成的复杂任务，应将实施计划作为可持续更新的工程文件。

例如：

```markdown
# PLAN-012：文档管理模块

## 目标

实现文档管理及异步解析任务。

## 执行进度

- [x] 数据模型与存储接口
- [x] 文档上传 API
- [ ] 异步解析任务
- [ ] 前端文档管理页面
- [ ] 端到端测试

## 已确认决策

- 文件通过对象存储保存。
- 文档元数据保存在 PostgreSQL。
- 解析过程通过后台任务执行。

## 当前状态

上传接口已实现并通过接口测试。

## 下一步

实现解析任务的创建、状态更新和失败处理。

## 待解决问题

需要验证解析任务重复提交时的幂等行为。
```

新会话启动时，Agent 根据当前计划、相关设计文档、Git 状态及实际测试结果恢复工作。

执行计划应描述真实状态，不能仅因为 Agent 声称已完成，就将任务标记为通过。

### 9.3 会话管理

| 情况 | 推荐操作 |
|---|---|
| 正在迭代同一个功能 | 延续当前会话 |
| 开始独立的新功能 | 创建新会话 |
| Agent 出现重复错误 | 保存证据，使用新会话重新分析 |
| 任务涉及大量独立调研 | 使用 Subagent |
| 达到阶段性交付目标 | 保存计划、提交代码、开启下一阶段 |

**项目的持续性应由仓库、规格、计划和 Git 历史保证，而不是依赖某个长期不关闭的聊天窗口。**

## 10. 自动化验证、代码审查与集成

### 10.1 让 Agent 提供交付证据

Agent 的任务完成报告不能只包含“已完成开发”，还应提供能够支持该结论的验证证据。

| 开发内容 | 必要的验证方式 |
|---|---|
| 后端 API | 接口测试、实际请求响应 |
| 前端页面 | 浏览器交互测试、截图 |
| 数据库变更 | 迁移测试、数据完整性检查 |
| 业务逻辑 | 单元测试、异常及边界测试 |
| Prompt 修改 | 模型输出回归评测 |
| RAG 功能 | 检索与生成效果评测 |
| Agent 工作流 | 任务成功率、工具调用及终止行为 |

对于关键业务逻辑，可以采用测试驱动开发（TDD），先建立预期行为，再进行代码实现。

软件测试的具体方法参见 [EN-01《软件测试与质量保障》](01-software-testing.md)。

### 10.2 使用独立 Agent 进行代码审查

开发 Agent 对自身实现可能存在错误假设，因此复杂任务完成后，推荐使用独立会话进行审查。

审查 Agent 应读取原始需求、相关设计和实际 Git Diff，而不是仅阅读开发 Agent 的总结。

审查任务示例：

```text
作为独立代码审查 Agent，审查当前分支相对于
主分支的全部变更。

重点检查：
1. 是否满足原始功能规格及验收条件。
2. 是否违反系统架构和模块职责。
3. 是否存在业务逻辑及安全缺陷。
4. 是否遗漏异常场景和边界条件。
5. 测试是否真正验证了预期行为。
6. 是否引入不必要的复杂度和无关修改。

暂不修改代码。
报告问题的位置、严重程度、证据及修复建议。
```

开发 Agent 根据审查结果完成修复，并重新执行验证。

重要业务规则、安全边界和架构决策仍需要人工负责，独立 Agent 审查不能完全替代人工判断。

### 10.3 建立 Definition of Done

项目应建立统一的完成标准（Definition of Done，DoD）。

**任务交付检查清单**

- [ ] 满足已确认的功能规格及验收条件
- [ ] 相关自动化测试、静态检查和构建通过
- [ ] 完成必要的实际应用运行验证
- [ ] 重要审查问题已经处理
- [ ] 受影响的设计文档和接口契约已同步
- [ ] 未引入无关修改或未经授权的操作
- [ ] 明确记录未验证内容及剩余风险
- [ ] 满足要求后进入代码合并流程

能够自动执行的检查应尽量纳入 CI/CD 流水线，减少对 Agent 自我报告的依赖。

具体机制参见 [EN-07《CI/CD 与 GitHub Actions》](07-ci-cd.md)。

## 11. Compound Engineering：持续改善开发体系

### 11.1 将开发经验转化为工程能力

传统开发过程中，修复一个 Bug 通常意味着解决当前问题。

在 Agent 驱动的开发体系中，还应分析能否通过完善项目知识、工具和约束，使后续 Agent 不再出现同类问题。

Every 提出的 [Compound Engineering](https://github.com/EveryInc/compound-engineering-plugin) 将开发经验的持续沉淀纳入工程工作流。

![开发经验与工程环境的持续改进循环](assets/10-ai-assisted-development/08-compound-engineering-loop.svg)

*图 8：开发经验与工程环境的持续改进循环*

### 11.2 根据问题选择沉淀方式

| 开发过程中出现的问题 | 推荐解决机制 |
|---|---|
| Agent 不理解业务需求 | 完善功能规格 |
| Agent 违反架构约束 | 增加架构检查 |
| Agent 使用错误的 API | 完善接口契约及契约测试 |
| Agent 不知道如何启动项目 | 完善启动脚本 |
| Agent 经常遗漏边界条件 | 增加回归测试 |
| Agent 反复执行相同复杂流程 | 封装为 Skill |
| Agent 无法验证用户界面 | 提供浏览器操作工具 |
| Agent 重复出现同类故障 | 沉淀已验证的解决方案 |
| 设计与代码逐渐不一致 | 定期进行文档一致性检查 |

不应把所有开发经验都添加到 `AGENTS.md` 中。

能够通过测试、脚本、类型系统及架构检查解决的问题，应优先使用这些确定性机制；已经过时的规则应及时删除。

### 11.3 定期维护项目质量

随着 Agent 持续开发，项目可能出现重复实现、技术债务累积、文档过时及模块边界退化。

可以定期使用 Agent 开展独立维护任务，包括：

- 检查重复代码与公共组件复用情况。
- 检查架构约束及模块依赖关系。
- 检查设计文档、接口与实际实现的一致性。
- 检查测试覆盖及已知技术债务。
- 清理过时的项目规则和无效文档。

维护任务应形成范围明确的变更，不应借维护之名随意重构整个项目。

评价开发效率时，也应关注功能验收通过率、任务交付周期、缺陷数量、人工干预次数和返工成本，而不是 Agent 生成的代码行数。

## 12. 开源开发工作流与工程实践

### 12.1 代表性开源项目

以下项目不是单纯的 Coding Agent，而是运行在 Coding Agent 之上的项目开发工作流、技能体系或任务编排机制。

| 开源项目 | 核心方法 | 适用场景 |
|---|---|---|
| [GitHub Spec Kit](https://github.com/github/spec-kit) | Spec、Plan、Tasks、Implement、Converge | 规范驱动的功能开发 |
| [OpenSpec](https://github.com/Fission-AI/OpenSpec) | 变更提案、规格、设计、实施与归档 | 已有项目持续迭代 |
| [Superpowers](https://github.com/obra/superpowers) | 需求讨论、实施计划、TDD、Worktree、审查 | 日常高质量代码开发 |
| [BMAD Method](https://github.com/bmad-code-org/BMAD-METHOD) | 产品分析、角色分工、架构与敏捷开发 | 复杂产品规划与开发 |
| [GSD](https://github.com/gsd-build/get-shit-done) | 上下文管理、规格化开发 | 长周期项目建设 |
| [Compound Engineering](https://github.com/EveryInc/compound-engineering-plugin) | 开发、审查与经验复用 | 持续改善开发工作流 |
| [OpenAI Symphony](https://github.com/openai/symphony) | 任务驱动、隔离执行及 Agent 调度 | 自动化任务执行与编排 |

这些项目的侧重点不同，并不需要全部安装使用。

### 12.2 推荐的工程实践组合

![Agent 驱动的项目开发体系及可选工具](assets/10-ai-assisted-development/09-agent-development-stack.svg)

*图 9：Agent 驱动的项目开发体系及可选工具*

对于个人开发者及中小型研发团队，推荐分阶段建设开发体系。

| 项目阶段 | 建议采用的开发方式 |
|---|---|
| 项目初期 | Codex 或 Claude Code + AGENTS.md + 核心设计文档 |
| 功能持续增加 | 引入 SDD、执行计划和标准开发工作流 |
| 项目规模扩大 | 完善 Harness、自动化测试、架构检查及独立审查 |
| 多任务并行 | 引入 Git Worktree、任务依赖及多 Agent 协作 |
| 工程体系成熟 | 引入自动化任务调度和持续维护机制 |

例如，个人开发者可以直接使用 Codex 作为主力 Coding Agent，借鉴 OpenSpec 管理功能规格、Superpowers 组织开发流程，并采用 OpenAI Harness Engineering 的思想建设项目仓库。

当项目已经具备完善的任务管理、隔离执行及验证机制后，再考虑引入 Symphony 等自动化编排工具。Symphony 官方仍将其定位为面向可信环境的工程预览项目。参见 [OpenAI Symphony](https://github.com/openai/symphony)。

**Coding Agent 开发的关键不在于使用多少工具，而在于建立一个需求明确、知识可获取、执行可约束、结果可验证、经验可积累的软件工程体系。**

## 参考资料

### 官方工程实践

| 资料 | 主要内容 |
|---|---|
| [OpenAI — Harness Engineering](https://openai.com/index/harness-engineering/) | Agent-First 项目开发、仓库知识、架构约束与自动化反馈 |
| [OpenAI — Using Goals in Codex](https://developers.openai.com/cookbook/examples/codex/using_goals_in_codex) | 目标驱动的持续自主开发 |
| [Anthropic — Effective Harnesses for Long-running Agents](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents) | 长周期任务及跨会话开发 |
| [Anthropic — Harness Design for Long-running Application Development](https://www.anthropic.com/research/harness-design-long-running-apps) | 复杂应用自主开发与独立评价 |
| [Anthropic — Best Practices for Claude Code](https://code.claude.com/docs/en/best-practices) | Agent 开发工作流与上下文管理 |
| [Cursor — Best Practices for Coding with Agents](https://cursor.com/blog/agent-best-practices) | 开发计划、上下文、并行执行与验证 |

### 社区实践

| 资料 | 主要内容 |
|---|---|
| [Boris Cherny — X](https://x.com/bcherny) | Claude Code 实际开发经验 |
| [InfoQ — Inside the Development Workflow of Claude Code's Creator](https://www.infoq.com/news/2026/01/claude-code-creator-workflow/) | 并行开发、自动验证及经验沉淀 |
| [Claude Code Playbook](https://skzl-ai.github.io/boris-cherny-claude-code-playbook/) | 社区整理的 Claude Code 开发实践 |
