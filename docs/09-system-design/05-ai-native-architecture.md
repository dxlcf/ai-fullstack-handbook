---
doc_id: SYS-05
read_date: null
is_read: false
mastery: null
---

# AI 原生系统与软件架构演进

- **教程 ID：** SYS-05
- **所属模块：** 系统设计与架构（`09-system-design`）
- **学习优先级：** P1（进阶）
- **前置知识：** [SYS-04《AI 全栈系统架构设计》](04-ai-system-architecture.md)、[LM-08《Context Engineering》](../05-llm/08-context-engineering.md)、[AG-07《Agent Harness 与人机协同》](../07-agent/07-agent-harness.md)、[AG-08《Model Context Protocol（MCP）》](../07-agent/08-mcp.md)、[EN-10《Coding Agent 与项目开发方法论》](../08-engineering/10-ai-assisted-development.md)
- **官方资料查阅日期：** 2026-12-24
- **最后更新日期：** 2026-12-24

## 1. 学习目标与适用范围

**AI 原生（AI-Native）**并非在传统软件旁挂载一个聊天侧边栏，也不是简单封装几个大模型 API，而是**以基础模型的概率性推理与工具执行为核心，自底向上重构软件的控制流、交互界面、数据记忆层与工程研发流程**。

前序专题 [SYS-04《AI 全栈系统架构设计》](04-ai-system-architecture.md) 侧重于如何将前后端、RAG、Agent 与基础设施集成为一个可运行系统；本篇则从行业演进与架构范式视角出发，系统梳理「什么是真正的 AI 原生」，帮助工程师区分「AI 赋能 / 套壳（AI+）」与「AI 原生（AI-Native）」，并掌握主流大厂实践、思想演进脉络、开源生态图谱与生产级架构选型边界。

本篇教程主要掌握以下知识：

- 传统软件、AI 赋能（AI+）与 AI 原生（AI-Native）在控制流、交互、数据、验收及商业指标上的本质差异。
- System of Record（记录系统）向 System of Action（行动系统）与 System of Reasoning（推理系统）演进的架构逻辑。
- 全球 AI 实验室、云厂商与国内科技大厂对 AI 原生的核心定义与工程实践。
- 2025—2026 年技术社区从 Prompt/RAG 走向 Context Engineering、Ambient Agents 与 Harness Engineering 的范式演进。
- GitHub 高 Star AI 原生开源技术栈的分层图谱与工程取舍。
- 生产级 AI 原生系统的四条核心架构判据，以及「何时不该使用 Agent」的选型边界。

本篇不重复上下文构建、MCP 协议细节、Agent Harness 实现或 Coding Agent 研发流程的具体操作，相关实现细节请直接阅读对应前置专题。

## 2. 什么是 AI 原生：三代软件范式的本质对比

在工程实践中，判断一个产品或系统是否属于「AI 原生」，不能看它是否接入了大模型，而要看**基础模型与 Agent 是「外挂的功能按钮」，还是「决定系统数据结构、控制流和交互形态的一等公民」**。

| 对比维度 | 传统软件 | AI 赋能（AI+ / 套壳） | AI 原生（AI-Native） |
|---|---|---|---|
| 核心控制流 | 100% 确定性代码与状态机 | 固定业务流 + 局部 LLM 问答/摘要 | 确定性护栏包裹的自主推理与工具循环 |
| 交互范式 | 人类点击表单与菜单（GUI） | 原 GUI 旁挂载 Copilot 聊天框 | 意图驱动、后台并发（Ambient）与自主权滑块 |
| 数据与记忆 | 刚性 Schema 的记录系统（SoR） | 外挂向量库做静态文档检索（RAG） | 动态上下文策划 + 语义/图/时序混合记忆 |
| 系统定位 | System of Record（记录数据） | 辅助人类查询与填写 SoR | System of Action（跨系统端到端执行） |
| 工程与验收 | 人工编码 + 单元测试 | AI 补全代码 + 人工逐行审查 | 规范驱动 + 沙箱自动验证 + 复利沉淀 |
| 商业与指标 | 按席位收费 / DAU | 增值订阅 / Token 消耗量 | 按结果收费（Outcome）/ 日活智能体（DAA） |

### 2.1 从 System of Record 到 System of Action

顶级投资机构与架构社区（a16z、Foundation Capital、Sequoia）在 2025—2026 年形成了一项核心共识：企业软件的价值重心正从 **System of Record（SoR，记录系统）** 转向 **System of Action（SoA，行动系统）**。

- **存量 SoR 不必被直接推翻**：Salesforce、Workday、ERP、MES 与关系型数据库仍承担权威数据记录与合规审计职责。
- **AI 原生层架设在 SoR 之上**：它承接自然语言意图，通过标准化工具协议读写多个存量系统，协调人与软件处理长尾异常，并将审批、覆盖和解决路径沉淀为**决策轨迹（Decision Traces）**，形成越用越强的数据飞轮。
- **典型商业验证**：客户服务 Agent 独角兽 Sierra 采用 SoA 架构与按结果付费（Outcome-based Pricing）模式，不替换客户原有 CRM，而是直接端到端完成退款、改签与核验动作，2026 年初 ARR 突破 1.5 亿美元、估值超 150 亿美元。

### 2.2 AI 原生系统分层参考架构

综合 Anthropic、OpenAI、Microsoft、Meta 及开源社区的生产实践，一个典型的 AI 原生系统可以抽象为五层加一列横切治理：

![AI 原生系统分层参考架构](assets/05-ai-native-architecture/01-ai-native-architecture-stack.svg)

*图 1：AI 原生系统分层参考架构*

各层职责与已有专题对应关系如下：

- **L5 意图交互与工作空间层**：突破单一聊天框限制，引入自主权滑块（Autonomy Sliders）、事件驱动的后台收件箱（Ambient Inbox）与人工审批节点，详见 [FE-08《AI 产品交互与流式界面》](../04-frontend/08-ai-product-ui.md)。
- **L4 确定性护栏与编排层**：通过状态机、Hooks 门禁、权限边界、预算上限与沙箱自动验收约束模型行为，详见 [AG-07《Agent Harness 与人机协同》](../07-agent/07-agent-harness.md)。
- **L3 上下文工程与推理循环层**：把上下文窗口视为有限的「注意力预算」，通过按需检索、压缩（Compaction）与子智能体隔离对抗长上下文退化，详见 [LM-08《Context Engineering》](../05-llm/08-context-engineering.md)。
- **L2 协议、记忆与隔离执行层**：由 MCP/A2A 标准化工具与协作协议、混合记忆底座以及容器/浏览器沙箱组成，详见 [AG-08《Model Context Protocol（MCP）》](../07-agent/08-mcp.md) 与 [AG-12《Agent Infra 与智能体运行平台》](../07-agent/12-agent-infrastructure.md)。
- **L1 模型底座与存量 SoR**：向下对接多模型网关与推理服务（[LM-11《模型网关与模型路由》](../05-llm/11-model-gateway.md)），并安全读写存量业务系统。

## 3. 头部科技公司与顶级机构的 AI 原生实践

### 3.1 AI 前沿实验室

| 机构 | 核心框架与代表文献 | AI 原生核心定义与机制 | 明确警示的反模式 |
|---|---|---|---|
| **Anthropic** | *Building effective AI agents*（2024.12）、*Effective context engineering*（2025.09）、*Claude Code Best Practices*（2026.12） | 严格区分 **Workflow**（预设代码路径）与 **Agent**（自主工具循环）；提出 **ACI（Agent-Computer Interface）** 防呆工具设计、**MCP** 协议与 **Context Engineering**；将非确定性指令（`CLAUDE.md`/Skills）与确定性护栏（Hooks/沙箱）分离 | 反对简单场景盲目上重型黑盒 Agent 框架；反对重叠模糊的工具集；反对把零容错硬规则塞进提示词而非确定性 Hook |
| **OpenAI** | *A practical guide to building agents*（2026.01）、*Harness engineering*（2026.02）、*AI-native company workflows*（2026.09） | 定义 AI 原生组织为「从辅助转向执行」（头部 10% 企业人均输出 Token 为普通企业的 8.3 倍）；推崇代码优先的 **Agents SDK**、分层并发护栏与「仓库即 Agent 可读单一事实源」的 **Harness Engineering** | 反对用 Agent 替代确定性规则流；反对过早引入多 Agent 或僵化的声明式图 DSL；警示单体巨型 `AGENTS.md` 必然腐化 |
| **Google Cloud** | *ADK, Agent Engine & A2A*（2025.05—2026） | 强调开放互操作的多厂商智能体生态：开源 **ADK**、托管运行时 **Vertex AI Agent Engine**，并将 **A2A（Agent2Agent）协议**捐赠给 Linux 基金会以统一跨系统认证与任务委派 | 反对构建封闭孤岛式 Agent；反对将缺乏会话追踪与生命周期管理的原型直接上线生产 |

### 3.2 全球云与科技巨头

- **Microsoft（Azure）**：在 Cosmos Conf 2026 明确提出数据平台必须从被动的 **System of Record** 演进为主动的 **System of Reasoning**。向量检索与混合语义排序应作为数据库原生算子而非外部拼装件，结合无刚性 Schema、事件流（Change Feed）与乐观并发，构建支撑亚百毫秒多 Agent 交接的 **Agent Memory Fabric**。
- **AWS**：提出开源方法论 **AI-DLC（AI-Driven Development Life Cycle）**，核心理念是 **"AI proposes, humans decide"**（区别于传统 AI 补全与无监督全自动生成）。用小时/天级的 **Bolts** 取代周级 Sprint，并在代码仓库中持久化需求与架构上下文，按任务类型（新功能、重构、修 Bug）动态裁剪工作流。
- **Meta**：在 2026 年 10 月披露的 *How Meta Built Forum With AI-Native Engineering* 中，将工程模式从 **Human-In-The-Loop** 推进至 **Human-On-The-Loop**，以「循环内可自动验证的生产结果」而非代码量为核心指标。其总结出 **Rules / Skills / Agents / Commands / Hooks** 五要素模型，强调**「给 Agent 实时检查工具而非冗长文字描述」**，并通过独立构建变体实现原型代码与生产包的编译级隔离。

### 3.3 国内科技大厂的 Agent-Native 转向（2026）

2026 年，国内头部大厂普遍完成了从「消费级聊天流量战」向「企业级 Agent-Native 与 AgentOps」的战略转向：

- **百度**：提出用 **DAA（Daily Active Agents，日活智能体）** 取代移动互联网时代的 DAU，直指免费聊天用户空烧推理算力的「DAU 负债陷阱」，并通过「芯-云-模-体」全栈与 Token Factory 重构面向短周期、突发态智能体任务的云调度体系。
- **阿里云**：明确划分 **AI-Native Cloud**（算力与推理效率层，如 TokenWorks）与 **Agent-Native Cloud**（智能大规模治理层），推出 **AgentRun（运行时）+ AgentLoop（评测追踪）+ AgentTeams（多智能体协同）** 与 Agent 安全中心，着力解决企业「敢做 Demo 不敢量产」的安全与治理瓶颈。
- **字节跳动**：在经历春节高额补贴拉新但留存下滑的消费级探索后，于 2026 年 8 月将飞书、TRAE 与 Coze 深度整合进豆包生态推出 **Doubao Work**（「飞书退居数据层，豆包走向前台」），转向跨软件执行的办公数字员工。
- **腾讯云**：升级企业级 **AgentOps 平台（ADP 4.0）**，提出确定性 **Workflow 与云沙箱自主循环（Claw Mode）双向互调**（固定规则走工作流控成本，开放步骤调 Agent），并在 Skill 发布前强制执行静态代码、数据权限与出网安全审查门禁。

### 3.4 权威研究与咨询机构共识

- **Thoughtworks**：在 2025 年 11 月 Technology Radar 中正式确立 **Context Engineering 取代 Prompt Engineering** 成为核心工程技能；同时结合 Google DORA（2025—2026）研究提醒团队注意 AI 的「放大器效应」与 **J 曲线**——缺乏测试、CI 与平台工程基础的团队引入 AI 反而会放大质量债务。
- **Gartner**：将 **AI-Native Development Platforms** 列为 2026 年核心战略技术趋势，预测到 2030 年企业应用组合中将有 **40%** 的定制应用由 AI 原生开发平台构建（2025 年仅 2%）。

## 4. 技术社区与思想领袖的范式演进（2025 → 2026）

从 X 平台、Substack 及一线工程师博客的讨论来看，AI 原生工程认知在两年内经历了清晰收敛：

1. **2023—2024**：*Prompt Engineering*、朴素 *RAG*、*CHOP（Chat-Oriented Programming）*。
2. **2025 上半年**：*Ambient Agents*（Harrison Chase）、*Vibe Coding*（Karpathy）、*12-Factor Agents*（Dexter Horthy）。
3. **2025 下半年**：*Software 3.0*（Karpathy）、*Context Engineering*（Karpathy / Chase / Swyx / Anthropic）。
4. **2025 底—2026**：*Spec-Driven Development*（Birgitta Böckeler）、*Compound Engineering*（Dan Shipper）、*Harness Engineering*（OpenAI / Anthropic）、*Agentic Engineering Patterns*（Simon Willison）。

下表汇总了最具代表性的观点及其揭示的生产级陷阱：

| 作者与出处 | 代表概念与文献 | 对「真 AI 原生」的判据 | 警示的生产级陷阱 |
|---|---|---|---|
| **Andrej Karpathy**<br>(`@karpathy`) | **Software 3.0**、**自主权滑块**、**第三类数字消费者**（2025.06 YC 演讲） | 把 Agent 视作与人类（GUI）、机器（API）并列的数字消费者（如 `llms.txt`），围绕人机生成-验证闭环设计部分自主权界面 | **锯齿状智能（Jagged Intelligence）**；Demo 与产品的鸿沟（`works.any()` vs `works.all()`） |
| **Dexter Horthy**<br>(`@dexhorthy`) | **[12-Factor Agents](https://github.com/humanlayer/12-factor-agents)**（2025.04，27.8k Stars） | 生产级 Agent 大多不是无限自主循环，而是**以确定性软件为主体、在关键节点嵌入 LLM**，由工程师完全掌控 Prompt、上下文与控制流 | **70—80% 质量悬崖**：套用重型黑盒框架能快速做到 70%，但跨过生产门槛时往往被迫逆向拆解甚至重写 |
| **Harrison Chase**<br>(`@hwchase17`) | **Ambient Agents** 与 **Agent Inbox**（2025.01 / 06） | 摆脱人类单线程对话发起模式，转向事件流驱动、后台并发运行、支持 Notify/Question/Review 三级人机介入的智能体体验 | 原始 JSON 粗暴塞入上下文；僵化框架阻断对 LLM 输入的精确控制；Slack 通知过载 |
| **Simon Willison**<br>(`@simonw`) | **Agentic Engineering Patterns**（2026 持续更新） | 严格区分玩具级 Vibe Coding 与专业级 Agentic Engineering：编写并自动运行测试、红绿 TDD、浏览器实测与代码导读 | 「写代码变便宜」不等于「好代码零成本」；严禁把未经审查的 AI 代码直接甩给协作者 |
| **Dan Shipper**<br>(`every.to`) | **Compound Engineering（复利工程）**（2025.12） | `Plan → Work → Review → Compound` 闭环；环境对等（人能看日志/跑测试，Agent 也必须能）；把工程品味沉淀到 `CLAUDE.md` 与审查 Agent | 跳过 Compound 环节只会导致复杂度线性累积；停留在逐行人工兜底阶段无法规模化 |
| **Birgitta Böckeler**<br>(`martinfowler.com`) | **Spec-Driven Development** 与上下文接口分类法（2025.10 / 2026.02） | 明确区分概率性上下文引导（Instructions/Skills）与确定性约束（Hooks/工具），按任务规模控制规范粒度 | **控制幻觉**：冗长 Markdown 规范不提供确定性保证，反而造成审查过载与「越改越糟」 |
| **Swyx & Steve Yegge** | **Context Engineering**（2025.08）；**6 波编码演进至 Agent Fleets**（2025—2026） | 检索与记忆是主线架构而非外挂；从 IDE 补全迈向终端/云端编码 Agent 集群 | 盲目上下文塞填 + 缓存无法解决注意力退化；任务切分过粗与集群级 Token 成本失控 |
| **中文技术社区代表** | **宝玉（`@dotey`）**「从聊天到干活」与三件套；**归藏** 实战构建 Agent；**阮一峰** AI-Native Workspace | 以「工具调用 + 上下文工程 + 多步推理」驱动真实任务交付，脱离孤立对话框走向工作空间级集成 | 试图仅靠提示词技巧解决系统级可靠性问题；脱离一线构建空谈概念 |

## 5. GitHub 高 Star AI 原生开源生态图谱（2026）

按技术栈五层划分，以下开源项目代表了当前 AI 原生工程生态的事实标准与主流路线（Star 数据核实于 2026 年公开快照，实际数值随社区动态变化）：

| 技术分层 | 代表项目 | 2026 Star | 核心 AI 原生机制 | 工程取舍与避坑提示 |
|---|---|---|---|---|
| **L1 应用与工作流编排** | [n8n-io/n8n](https://github.com/n8n-io/n8n) | 213k+ | 确定性业务流与 AI Agent 节点原生融合，强于跨系统触发与连接 | 复杂多 Agent 循环控制不如代码级状态图灵活 |
| **L1 应用与工作流编排** | [langgenius/dify](https://github.com/langgenius/dify) | 163k+ | 可视化 LLMOps 全链路（工作流、知识库、插件生态、观测评估） | 深度定制底层控制流与状态机制时易受平台抽象限制 |
| **L1 应用与工作流编排** | [infiniflow/ragflow](https://github.com/infiniflow/ragflow) | 92k+ | 深度版面文档理解（DeepDoc）结合 Agent 检索内核 | 资源占用偏高，需针对垂直文档版式调优切片策略 |
| **L2 编码与软件工程 Agent** | [anomalyco/opencode](https://github.com/anomalyco/opencode) | 235.7k | MIT 协议终端原生编码 Agent，多模型无关，完整工具/文件/终端闭环 | 稳定性高度依赖所选底座模型的工具调用能力 |
| **L2 编码与软件工程 Agent** | [OpenHands/OpenHands](https://github.com/OpenHands/openhands) | 96.2k | 原 `All-Hands-AI/OpenHands`，Docker/VM 沙箱内自主改代码、跑命令、逛网页，支持 Agent Canvas | 开源版面向单用户环境，企业多租户隔离需额外建设或采用商业云版 |
| **L2 编码与软件工程 Agent** | [openai/codex](https://github.com/openai/codex) / [cline/cline](https://github.com/cline/cline) / [Aider-AI/aider](https://github.com/Aider-AI/aider) | 66k+ / 59k+ / 49.9k | 分别代表终端 CLI Agent、IDE 审批流协作与 Git 感知代码图谱编辑 | 需配套仓库级 `AGENTS.md` 与自动测试门禁防代码漂移 |
| **L3 协议与编排框架** | [modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers) | 93k | MCP 官方参考实现；衍生出 `Context7`（65k）、`Chrome DevTools MCP`（58k）、`Playwright MCP`（39.8k）等高频工具 | 一次性挂载过多工具会撑爆上下文并降低工具选择准确率 |
| **L3 协议与编排框架** | [crewAIInc/crewAI](https://github.com/crewaiinc/crewai) | 46k—51k | **Crews**（角色协同团队）+ **Flows**（事件驱动确定性编排）双模式 | 无内置常驻守护进程，生产持久化需自行配套 |
| **L3 协议与编排框架** | [langchain-ai/langgraph](https://github.com/langchain-ai/langgraph) | 26.4k+ | 基于 StateGraph 的有状态循环图，原生支持 Checkpointing 持久化、断点恢复与 HITL | 上手门槛较高，深度可观测性偏向 LangSmith 生态 |
| **L3 协议与编排框架** | [microsoft/autogen](https://github.com/microsoft/autogen) *（已归档）* | ~62k | 早期多 Agent 对话与代码沙箱代表项目 | **2026 年底已官方归档只读不再维护**，新项目应迁移至其继任者 Microsoft Agent Framework 1.0+ |
| **L4 推理、记忆与执行基建** | [ollama/ollama](https://github.com/ollama/ollama) / [vllm-project/vllm](https://github.com/vllm-project/vllm) | 191.2k / 86k+ | 分别为本地隐私优先推理运行时与生产级高吞吐 GPU 推理引擎事实标准 | 单机开发与离线演示选 Ollama，高并发服务集群选 vLLM |
| **L4 推理、记忆与执行基建** | [browser-use/browser-use](https://github.com/browser-use/browser-use) | 92k+ | 面向 Agent 的浏览器自动化控制层，打通无 API 系统的端到端操作 | 网页 DOM 变动与反爬机制仍易导致长链路任务脆弱 |
| **L4 推理、记忆与执行基建** | [mem0ai/mem0](https://github.com/mem0ai/mem0) | 70.9k | 独立 Agent 记忆层，支持多级作用域与语义+BM25+实体多路召回 | v3 改为纯追加（ADD-only）模式需应用层处理新旧事实冲突，图记忆与企业审计偏向商业版 |
| **L5 终端工作空间** | [open-webui/open-webui](https://github.com/open-webui/open-webui) | 162k | 自托管 AI 平台，已演进为含 Open Terminal、知识库增量同步与浏览器内电脑环境的 Agent 宿主 | 二次商业分发须遵守 Open WebUI License 品牌保留条款 |
| **L5 终端工作空间** | [Mintplex-Labs/anything-llm](https://github.com/mintplex-labs/anything-llm) / [CherryHQ/cherry-studio](https://github.com/cherryhq/cherry-studio) | 69.5k / 50.2k+ | 端侧全能工作站：多模型统一网关、本地知识库、内置 Agent 与工具集成（同类见 `lobehub/lobe-chat` 64k+） | Cherry Studio 社区版为 AGPL-3.0，企业闭源商用需评估协议合规 |

## 6. AI 原生架构设计原则与选型边界

### 6.1 四条生产级架构判据

1. **系统管模型，而非模型管一切**：生产可靠性来自用确定性外壳（状态机、Hooks、Linter、编译/测试沙箱、最大重试与 Token 预算上限）包裹概率性推理内核，而不是给 LLM 无限自由度。
2. **环境可读性与防呆工具契约优先于「堆砌提示词」**：与其把数千字业务说明硬塞进 System Prompt，不如把领域状态、日志查询与业务动作封装为低歧义、强校验的 MCP 工具或结构化接口，让 Agent 按需查询并获得真实环境反馈。
3. **将上下文作为有限的「注意力预算」治理**：避免原始 JSON 与全量历史无差别堆积，通过分层索引、按需检索、阶段性压缩（Compaction）与子智能体隔离控制噪声。
4. **把人工经验沉淀为系统复利**：当 Agent 重复犯同一类错误超过两次，应将其固化为仓库规范、确定性校验脚本、回归评测集或可复用 Skill，而不是依赖人工在每次对话中重复纠偏。

### 6.2 选型边界：何时不该构建自主 Agent

AI 原生架构并非银弹，存在清晰的决策反转条件：

- **优先采用传统确定性代码或固定工作流（如状态机、n8n、Prompt Chaining）**：当业务规则完全明确、输入输出高度结构化、容错率为零、或对毫秒级延迟与极低单次成本有硬性约束时。
- **优先采用「确定性外壳 + 受控 Agentic 循环」**：当任务涉及非结构化意图理解、跨多个存量系统（SoR）的动态协同、长尾异常处理、或在可验证沙箱内进行迭代探索（如编码、数据分析、仿真调试）时。

### SYS-05 知识掌握进度

**概念与范式**

- [ ] 能够从控制流、交互、数据、验收与商业指标五个维度区分传统软件、AI+ 与 AI 原生。
- [ ] 能够解释 System of Record（SoR）向 System of Action（SoA）演进的逻辑与价值。
- [ ] 能够绘制 AI 原生系统五层架构与横切治理图，并说明各层职责。

**行业实践与思想演进**

- [ ] 能够说明 Anthropic（Workflow vs Agent / Context Engineering / MCP）与 OpenAI（Harness Engineering / Agents SDK）的核心架构差异与共识。
- [ ] 能够解释 12-Factor Agents、Ambient Agents、Compound Engineering 与 Agentic Engineering 解决的核心工程问题。
- [ ] 能够结合大厂与开源社区案例，列举至少三种常见反模式（如 70—80% 框架质量悬崖、DAU 负债陷阱、控制幻觉）。

**开源选型与架构边界**

- [ ] 能够按五层技术栈合理选型开源项目，并识别归档风险（如 AutoGen）与协议/商业化约束。
- [ ] 能够针对具体业务场景判断应采用确定性代码、固定工作流还是受控 Agent 闭环。

## 参考资料

| 参考资料 | 主要内容 |
|---|---|
| [Anthropic — Building effective AI agents](https://www.anthropic.com/research/building-effective-agents) | Workflow 与 Agent 边界、组合模式与 ACI 工具设计 |
| [Anthropic — Effective context engineering for AI agents](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) | 注意力预算、Context Rot、按需检索、压缩与子智能体隔离 |
| [Anthropic — Best practices for Claude Code](https://www.anthropic.com/engineering/claude-code-best-practices) | 非确定性指令与确定性 Hooks/沙箱分离实践 |
| [OpenAI — A practical guide to building agents](https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/) | 代码优先编排、单/多 Agent 演进与分层护栏 |
| [OpenAI — Harness engineering](https://openai.com/index/harness-engineering/) | Agent-First 仓库设计、可读性约束与低质代码治理 |
| [Google Developers — ADK, Agent Engine & A2A](https://developers.googleblog.com/agents-adk-agent-engine-a2a-enhancements-google-io/) | 跨厂商多智能体互操作协议 A2A 与托管运行时 |
| [Microsoft Azure — Build AI apps with Azure Cosmos DB (2026)](https://azure.microsoft.com/en-us/blog/build-ai-apps-with-azure-cosmos-db-key-trends-from-cosmos-conf-2026/) | System of Reasoning 与 Agent Memory Fabric |
| [AWS — AI-Driven Development Life Cycle (AI-DLC)](https://aws.amazon.com/blogs/devops/ai-driven-development-life-cycle/) | AI 提议、人决策的端到端研发周期与 Bolts 节奏 |
| [Meta Engineering — How Meta Built Forum With AI-Native Engineering](https://engineering.fb.com/2026/10/15/ml-applications/how-meta-built-forum-ai-native-engineering/) | Human-On-The-Loop、五要素模型与构建级沙箱隔离 |
| [Alibaba Cloud — Agent-Native Innovations at WAIC 2026](https://www.alibabacloud.com/blog/alibaba-cloud-unveils-agent-native-innovations-at-waic-2026_603377) | AI-Native Cloud 与 Agent-Native Cloud 双层架构及治理 |
| [HumanLayer — 12-Factor Agents](https://github.com/humanlayer/12-factor-agents) | 生产级可靠 LLM 应用的 12 条工程原则 |
| [Simon Willison — Agentic Engineering Patterns](https://simonwillison.net/guides/agentic-engineering-patterns/) | 生产级编码 Agent 工程实践与质量底线 |
| [Martin Fowler — Context Engineering for Coding Agents](https://martinfowler.com/articles/exploring-gen-ai/context-engineering-coding-agents.html) | 编码 Agent 上下文接口分类法与工程反思 |
| [Latent Space — Software 3.0 (Karpathy Annotated Transcript)](https://latent.space/p/s3/) | Software 3.0、自主权滑块与面向 Agent 构建 |
| [Every — Compound Engineering](https://every.to/chain-of-thought/compound-engineering-how-every-codes-with-agents) | Plan-Work-Review-Compound 复利工程闭环 |
| [LangChain — Introducing Ambient Agents](https://www.langchain.com/blog/introducing-ambient-agents) | 事件流驱动的后台并发智能体与 Agent Inbox 交互 |
