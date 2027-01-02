# 每日 AI 早报生成规范与标准模板

> 面向 AI 算法、AI 应用与全栈开发、工业 AI 及数字孪生研究；与正式教程相互补充，不纳入课程编号和个人学习进度。

## 1. 时间窗口与收录原则

- **统计窗口：** 每日北京时间 09:00，覆盖前一日 09:00（含）至当日 09:00（不含）；以首次公开发布或有实质技术变化的官方公告/版本为准，统一换算至 UTC+8。arXiv 按实际公告批次及[公告排期](https://info.arxiv.org/help/availability.html#announcement-schedule)判断，不以投稿时间或搜索引擎更新时间代替首次公开时刻。
- **独立检索：** 分别使用中英文关键词与多条查询，覆盖国内外主流厂商、开源框架及学术论文；已有二手简报仅作线索去重，须回溯一手来源核验。
- **开源项目只收大版本：** 开源框架/工具**仅收录大版本（Major）或具备架构级/破坏性变更的里程碑版本**；常规小版本迭代、补丁（Patch，如 `v0.31.1`、`v0.40.26`、`v1.1.1`）与日常小修默认过滤，不再提及。
- **宁缺毋滥：** 按技术实质、工程影响和研究价值排序，不为了凑条数收录营销转载、单纯融资、无细节预热、常规小修、渠道搬运或未核实时间线的内容。动态通常 2–6 条（大事件较多时再按主题分组），论文通常 4–6 篇（2–4 篇重点拆解 + 2–3 篇速递）。
- **严谨克制的表达口径：** 时间核验、来源交叉验证与自报/实测区分在采编阶段完成；正文中自然交代口径（如“官方自报”“预印本”），不写入过程性审计话术或说教句，删除时间窗口判断、额外计数说明等无实际信息的括号备注；不在博客正文展示实际检索、来源覆盖或检索缺口日志。必要的技术参数、指标口径和原始出处仍应保留。

## 2. AI 技术检索范围

| 主题 | 检索关键词（非穷举） |
| --- | --- |
| 大模型与算法 | LLM、SLM、VLM、MLLM、foundation model、reasoning、world model、视觉/语音/音频/视频、生成式 AI、3D/4D、具身智能、VLA |
| 训练与对齐 | pretraining、post-training、SFT、RL、RLVR、DPO、偏好优化、蒸馏、数据合成、数据清洗、评测、benchmark、鲁棒性、安全、可复现性 |
| 推理与基础设施 | MoE、attention、KV Cache、长上下文、量化、推理加速、speculative decoding、模型部署、推理服务、GPU/国产算力、分布式推理、吞吐、成本、延迟 |
| Agent 与 Harness | Agent、agent harness、agent runtime、agent infra、coding agent、computer use、planning、tool calling、memory、checkpoint、orchestration、multi-agent、MCP、ACP、A2A、AG-UI、Skills、人机协同、权限、安全、评测 |
| RAG 与多模态应用 | embedding、reranker、hybrid search、GraphRAG、Agentic RAG、OCR、document parsing、知识库、结构化输出、grounding、文档/图纸理解 |
| AI 全栈与系统工程 | API、SDK、前后端框架、Web/流式交互、数据库、异步任务、模型网关、工作流、可观测性、评测平台、部署、成本治理、可靠性、测试与安全 |
| 工业 AI | 工业视觉、设备诊断、时序基础模型、工业 Agent、智能制造、机器人、工业软件、CAD/CAE、数字孪生、仿真、虚拟调试 |

## 3. 学术论文检索范围

通用 AI 论文独立覆盖前表的模型、训练、推理、检索、智能体、评测、软件工程及多模态，不要求命中工业方向。工程方向另设独立检索簇：

| 方向 | 中英文检索词（非穷举） |
| --- | --- |
| 3D/4D 生成与重建 | text/image/video-to-3D、multiview reconstruction、点云、mesh、B-rep、3D Gaussian Splatting、几何与拓扑学习、scene reconstruction |
| CAD 生成与编辑 | Text-to-CAD、image/sketch/drawing-to-CAD、parametric CAD、constraint solving、procedural modeling、CAD program generation/editing、STEP、可编辑设计意图 |
| 工程图纸检索与理解 | engineering drawing retrieval、technical drawing search、blueprint retrieval、CAD retrieval、跨模态零件检索、尺寸标注、BOM、OCR、PLM、证据溯源 |
| 装配体生成 | CAD assembly generation、assembly planning、mating、connection prediction、part layout、joint/kinematic topology、articulated object generation |
| 仿真就绪模型 | simulation-ready asset generation、physics-aware 3D、碰撞体、关节、质量/惯性、材料、部件分割、URDF/MJCF/USD、物理模型验证 |
| 数字孪生与制造仿真 | digital twin generation、automatic construction、discrete-event simulation、manufacturing simulation、生产线构建与重构、工艺/资源建模、仿真校准、虚拟调试、simulation agent、闭环验证 |

论文筛选同时考察：问题重要性、方法创新、基准与样本量、指标含义、对照组是否公平、代码/数据可获得性、局限与潜在复现价值。优先可执行、可编辑、可检验的工程产物与行为证据，不把视觉相似当作功能正确，不把 token 减少直接等同于成本或时延降低。

## 4. 来源池

| 来源簇 | 优先查找 |
| --- | --- |
| 国内发布者 | DeepSeek；Qwen/阿里云百炼；腾讯混元/WorkBuddy；字节豆包/火山方舟；智谱 GLM；Kimi；MiniMax；阶跃星辰；百度文心/千帆；商汤；蚂蚁 inclusionAI/百灵；小米 MiMo；面壁 MiniCPM；华为盘古；科大讯飞；快手可灵；美团；智源、上海 AI Lab/InternLM、高校与机器人/3D 团队。查官方博客、变更日志、Hugging Face、魔搭、GitHub、AtomGit/GitCode 模型卡及发布记录。 |
| 国际发布者 | OpenAI、Anthropic、Google/DeepMind、Meta、Microsoft Research、AWS、NVIDIA、Apple、Mistral、Cohere、xAI、Hugging Face、Ai2、Thinking Machines、Prime Intellect、Nous、Sakana AI，以及亚洲、欧洲及独立团队；查官方博客、模型卡、产品日志和研究项目。 |
| 开源工程 | GitHub Releases（仅关注大版本或架构级里程碑）；Codex、Claude Code、Qwen Code、Copilot、OpenHands、Crush、Hermes、OpenClaw；OpenAI/Anthropic/Google SDK；LangChain/LangGraph、LlamaIndex、Pydantic AI；MCP/ACP/A2A/AG-UI；vLLM、SGLang、llama.cpp、Ollama、Transformers、PyTorch；Crawl4AI、Langfuse、Agenta、向量数据库、检索框架与模型网关。 |
| 论文一手来源 | arXiv（cs.AI、CL、CV、LG、RO、GR、IR、SE、系统控制与计算工程等）、OpenReview、作者项目页、IEEE Xplore、ACM DL、ScienceDirect、Springer、Crossref 及出版社在线发表记录。重点期刊包括 Journal of Manufacturing Systems、Journal of Intelligent Manufacturing、Robotics and Computer-Integrated Manufacturing、Advanced Engineering Informatics。 |
| 发现渠道 | Hugging Face Daily Papers/Trending Models、The Deploy Log、ToolStack、Hacker News、X、Reddit、量子位、机器之心、智东西、新智元、IT之家、智源社区、RSS 与其他行业媒体。仅作线索，必须回到一手来源核验，不使用转载日期代替事件日期。 |

来源池按主题变化灵活使用，不需要机械逐站遍历。

## 5. 早报标准模板与写作规范

### 5.1 YAML 元数据规范

- **避免重复日期：** YAML 仅保留 1 处 `date: YYYY-MM-DD`。无需手写 `doc_id`，网站索引脚本会自动生成稳定 ID `DAILY-YYYY-MM-DD`。
- **主题式标题：** `title` 与正文一级标题 `#` 均使用**不含日期与“每日 AI 早报｜”前缀的主题标题**（列表页左侧和阅读器面包屑已自动展示日期）。
- **核心摘要字段：** `summary` 用 1 句话概括本期主线；`highlights` 写 3 条带分类前缀（如 `【模型】`、`【框架】`、`【论文】`）的核心速览，供网站早报列表页直接展示；`tags` 保留 4–7 个精准标签；如需期号可加可选字段 `issue`。

### 5.2 标准 Markdown 模板

````markdown
---
date: YYYY-MM-DD
title: 当日核心主题标题（不含日期与“每日 AI 早报”前缀）
summary: 一句话概括本期主线（30–60 字，用于搜索与摘要）。
tags: [标签1, 标签2, 标签3, 标签4]
highlights:
  - 【模型】一句话核心事实与看点。
  - 【框架】一句话核心事实与看点。
  - 【论文】一句话核心事实与看点。
---

# 当日核心主题标题

> **今日主线：** 用 2–3 句话串联当天模型、工程与学术侧最值得关注的脉络。  
> **统计窗口：** MM-DD 09:00 – MM-DD 09:00（UTC+8）｜ **本期收录：** X 条重要动态 · Y 篇论文（[本期长文精读：论文简称 →](../../shares/YYYY-MM-DD-paper-slug.md)）

## 一、今日动态

### 1. 事件名称：一句话点明核心变化

- **核心变化：** 2–3 句讲清发布了什么、关键参数/能力与权威口径（如“官方自报”）。
- **工程关注：** 面向开发与架构落地的具体评估点、兼容边界或迁移建议。
- **一手来源：** [官方链接](https://...) · [代码/模型卡](https://...) · `国内/国际 · MM-DD HH:MM`

### 2. 事件名称：一句话点明核心变化
...

## 二、论文前沿

> 以下均来自 MM 月 DD 日 arXiv 公告批次预印本，实验指标为作者自报。

### 本期速览

| # | 论文 | 方向 | 一句话核心看点 | 资源 | 推荐 |
| --- | --- | --- | --- | --- | --- |
| 1 | **论文简称** | 方向标签 | 一句话提炼方法与核心数据 | [论文](https://...) · [代码](https://...) · [精读](../../shares/YYYY-MM-DD-paper-slug.md) | 精读 |
| 2 | **论文简称** | 方向标签 | 一句话提炼方法与核心数据 | [论文](https://...) | 重点 |
| 3 | **论文简称** | 方向标签 | 一句话提炼方法与核心数据 | [论文](https://...) | 速览 |

### 重点拆解

#### 1. 论文简称：中文副标题

> **论文：** *English Title*（第一作者等 · 机构 · arXiv:XXXX.XXXXX）  
> **资源：** [arXiv](https://...) · [项目主页](https://...) · [代码](https://...) · **[查看完整学术精读 →](../../shares/YYYY-MM-DD-paper-slug.md)**

- **解决什么问题：** 1–2 句点明现有方法痛点。
- **方法亮点：** 1–2 句讲清核心架构或机制设计。
- **关键结果：** 基准规模、核心指标变化与对照结果（标清口径）。
- **工程启发与边界：** 可落地的启发与客观局限。

![图注描述](assets/YYYY-MM-DD/paper-framework.png)

*图：中文一句话图解（作者，[原论文图 X](https://...)，CC BY 4.0）。*

### 论文速递

- **论文简称（方向 · 机构）**：2–3 句精简概括方法、核心数据与关键边界，不占大篇幅，也不强制配图。[arXiv](https://...) · [代码](https://...)
````

### 5.3 版式、原图与精读约定

- **固定两大板块：** 正文统一采用**「导读 → 一、今日动态 → 二、论文前沿（本期速览 + 重点拆解 + 论文速递）」**，所有动态项与重点论文均使用 `###` / `####`，确保网站右侧目录（TOC）可直接跳转；不混用长表格和无序列表，不添加关联教程，不设末尾检索日志章节。
- **原图与许可：** **重点拆解**论文（通常 2–4 篇）每篇配一张原论文总体框架图（无总体图时选最能体现方法的原图），**论文速递**不配图。许可允许时下载保存至 `daily/YYYY/assets/YYYY-MM-DD/` 并用相对路径引用（若已有精读文章存图于 `shares/assets/<paper-slug>/`，直接相对路径复用，不存重复副本）；图下注明简洁中文图解、作者、原图链接与许可，不写裁图/铺底等制作备注；许可不明时仅保留原文链接，不伪造图片。
- **配套学术精读：** 每期至多挑选 1 篇最值得细读的论文，按“问题 → 方法 → 实验证据 → 局限 → 工程或研究启发”撰写独立文章存入 `shares/YYYY-MM-DD-paper-slug.md`，并在早报导读、速览表与重点拆解中双向互链。 精读的核心方法结合论文总体框架图，按 3–5 个小节解释输入输出、具体工作流程、关键模块机制及约束或评价策略，结合原文实例或关键公式帮助理解；方法部分通常约 600–1000 中文字，按技术复杂度调整，不用概览表代替具体机制。
- **公开安全底线：** 仅有可靠、公开、获准发布的内容进入公开仓库，不披露个人项目的非公开数据、学习记录、密钥或私有仓库路径。

## 6. 生成流程、目录与发布步骤

### 目录约定

```text
daily/
├── README.md                         # 早报生成规范、标准模板与日报索引
└── YYYY/
    ├── YYYY-MM-DD.md                 # 每日 AI 早报
    └── assets/YYYY-MM-DD/            # 当期重点拆解原图（仅存正文实际引用的图片）
shares/
├── YYYY-MM-DD-paper-slug.md          # 配套论文精读（可选，每期至多 1 篇）
└── assets/<paper-slug>/              # 精读原图（早报可直接相对路径复用）
```

### 标准生成与入库步骤

1. **检索与筛选：** 按第 1–4 节在目标时间窗口内独立检索并回溯一手来源，剔除开源小版本迭代与低信噪比消息，确定当日重要动态（通常 2–6 条）和论文清单（2–4 篇重点 + 2–3 篇速递）。
2. **提取原图：** 为重点拆解论文获取合法许可的总体框架图，保存至 `daily/YYYY/assets/YYYY-MM-DD/`（与 `shares/` 共用时直接复用相对路径），避免遗留未引用图片。
3. **按模板成文：** 在 `daily/YYYY/YYYY-MM-DD.md` 按第 5 节标准模板撰写正文；若同期有深度精读，写入 `shares/YYYY-MM-DD-paper-slug.md` 并核对双向相对链接。
4. **更新索引目录：** 在本文件第 7 节「日报索引」顶部追加当期条目。
5. **重建网站索引并校验：** `daily/` 和 `shares/` 为唯一内容源，`website/public/` 由脚本自动同步，**不要手动编辑 `website/public/` 下的副本**。在 `website/` 目录依次执行：
   ```bash
   npm run index
   npm test
   npm run build
   ```
   确认 YAML 解析、相对链接、图片路径与构建全部通过后再提交。

## 7. 日报索引

- [2027-01-02：稀疏基础模型与持久化 Agent，物理仿真走向自主演化](2027/2027-01-02.md) · [多智能体演化物理仿真器精读](../shares/2027-01-02-evolving-physics-simulators.md)

- [2027-01-01：Grok 5 进入内测，仿真 Agent 走向可执行工作流与独立验收](2027/2027-01-01.md) · [材料仿真 Agent 精读](../shares/2027-01-01-materials-simulation-agents.md)

- [2026-12-31：千问升级音频与图像模型，Agent 运行治理与空间反馈成为重点](2026/2026-12-31.md) · [SceneRecode 精读](../shares/2026-12-31-scenerecode.md)

- [2026-12-30：全双工智能体开放权重，仿真资产与 CAD 走向闭环验证](2026/2026-12-30.md) · [ABot-Sim 0 精读](../shares/2026-12-30-abot-sim-0.md)

- [2026-12-29：DT-OCR 开放文档识别模型，制造过程验证关注证据与参考值](2026/2026-12-29.md) · [铸造记录可信性分析精读](../shares/2026-12-29-investment-casting-record-plausibility.md)

- [2026-12-28：Langfuse 推进会话级评估，LLM 辅助产品族工程设计](2026/2026-12-28.md) · [情景驱动产品族工程精读](../shares/2026-12-28-scenario-driven-product-line-engineering.md)

- [2026-12-27：Qwen Code 重构 Skills 执行，全景图像生成构件级 BIM](2026/2026-12-27.md) · [全景图像到 BIM 精读](../shares/2026-12-27-panorama-to-bim.md)

- [2026-12-26：Dify 开放 Agent 工作流构建，CADFlow 推进专业工程验收](2026/2026-12-26.md) · [CADFlow 精读](../shares/2026-12-26-cadflow.md)
- [2026-12-25：混元 Hy4.1 flash 开放权重，Agent 聚焦运行态控制与独立验收](2026/2026-12-25.md) · [Code2Object 精读](../shares/2026-12-25-code2object.md)
