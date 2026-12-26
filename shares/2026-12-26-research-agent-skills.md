---
doc_id: SHARE-2026-12-26-research-agent-skills
title: 科研 Agent Skills 选型指南：论文写作与可复现绘图
date: 2026-12-26
category: AI Agent · 开源工具
tags: [Agent Skills, 科研写作, 学术绘图, Codex, Claude Code]
summary: 比较科研写作与绘图的热门 Agent Skills，深入分析七项代表性方案的工作流、交付物、适用条件和局限。
featured: false
---

# 科研 Agent Skills 选型指南：论文写作与可复现绘图

科研 Agent 的价值不只是生成一段正文或一张图片，而是把研究材料、论文主张、实验数据和可编辑交付物连接起来。一个可复用的 Skill 通常由 `SKILL.md`、参考规范、模板及可选脚本组成，由 Agent 在相应任务中加载执行。它有助于固化方法，却不等同于完成了学术研究，也不保证成果质量。

本文筛选三个科研论文写作 Skill、一个中文学位论文写作 Skill，以及三个论文绘图 Skill。选择依据是工作流的完整性、与真实证据的绑定、交付物的可编辑性及移植成本，而非单纯 Star 排名。

## 一、热门科研论文写作 Skills

以下榜单按 GitHub 仓库 Star 降序排列，数据截至 2026-12-26。最近更新指默认分支最后一次提交的日期，采用北京时间，而非单项 Skill 的最后修改时间、Star 增长或 Issue 活动日期。同一仓库内不同 Skill 共用 Star，不能相加。本文为源码与文档调研，未对各项目开展端到端实测。

| 仓库 | Star | 最近更新 | 主要定位 |
| --- | ---: | --- | --- |
| [Academic Research Skills](https://github.com/Imbad0202/academic-research-skills) | 61,845 | 2026-12-26 | 科研写作、文献核查与多轮审改 |
| [Scientific Agent Skills](https://github.com/K-Dense-AI/scientific-agent-skills) | 61,758 | 2026-12-21 | 综合科研工具库，含 scientific-writing |
| [Nature Skills](https://github.com/Yuan1z0825/nature-skills) | 58,293 | 2026-12-25 | 高水平期刊写作和绘图 |
| [ARIS](https://github.com/wanshuiyin/Auto-claude-code-research-in-sleep) | 21,337 | 2026-12-24 | 自动化科研、写作与审阅 |
| [Academic Research Skills for Codex](https://github.com/Imbad0202/academic-research-skills-codex) | 16,128 | 2026-12-25 | 同作者 Codex 原生适配版 |
| [Orchestra AI Research Skills](https://github.com/Orchestra-Research/AI-Research-SKILLs) | 15,459 | 2026-06-16 | ML 论文与研究工程 |
| [Research Paper Writing Skills](https://github.com/Master-cai/Research-Paper-Writing-Skills) | 9,232 | 2026-06-23 | 论文论证、章节结构与段落重构 |
| [Codex Claude Academic Skills](https://github.com/zLanqing/codex-claude-academic-skills) | 6,920 | 2026-05-14 | 中文科研写作与科学计算 |
| [Research Writing Assistant](https://github.com/Norman-bury/research-writing-skill) | 3,821 | 2026-12-22 | 中文学位论文与跨章一致性 |
| [Claude Scientific Writer](https://github.com/K-Dense-AI/claude-scientific-writer) | 2,676 | 2026-11-08 | 独立科学写作工作流 |
| [Best Paper Writing Skill](https://github.com/gulucaptain/Best-Paper-Writing-Skill) | 2,025 | 2026-11-26 | 顶会获奖论文的写作规律 |
| [PaperOrchestra](https://github.com/Ar9av/PaperOrchestra) | 854 | 2026-12-15 | 研究材料到 LaTeX/PDF 的多角色流程 |

## 二、三个值得重点研究的科研论文写作 Skill

### 2.1 Academic Research Skills：系统化写作与独立审改

**资源：** [Codex Skill](https://github.com/Imbad0202/academic-research-skills-codex/blob/2eb5af7dccefe0aa272eb2968ad7ebbf0ba7a8d5/skills/academic-research-suite/SKILL.md) · [写作工作流](https://github.com/Imbad0202/academic-research-skills-codex/blob/2eb5af7dccefe0aa272eb2968ad7ebbf0ba7a8d5/skills/academic-research-suite/ars/academic-paper/WORKFLOW.md) · [项目说明](https://github.com/Imbad0202/academic-research-skills-codex/blob/2eb5af7dccefe0aa272eb2968ad7ebbf0ba7a8d5/README.md)

- **输入：** 研究主题、已有文献与实验、原始手稿、审稿意见、可选的历史写作样本。
- **工作流：** 统一入口按任务路由至深度调研、学术写作或论文评审。写作子流程定义 11 种模式、12 个逻辑角色和 8 个阶段；完整管线进一步组织研究、起草、诚信检查、审稿、修订、复审与终检。生成与评价分工，借助检查点和材料传递记录控制长任务。
- **交付物：** 论文大纲、章节草稿、参考文献检查、多轮审改记录，以及 LaTeX、DOCX 或 PDF。
- **工程条件：** Codex 版可按项目文档安装插件或完整 Skill 目录。DOCX 转换、PDF 编译需要相应工具；跨模型评审须额外配置模型后端、权限和成本预算。默认的本模型评审不能视为独立跨模型审阅。

**评价：** 适合希望建立完整科研写作工作流、需要严肃审稿与修订的团队。代价是流程较重，实际并发角色与评审独立性受 Agent 运行时限制。仓库提供路由和质量门禁测试命令，不意味着已经独立证明发表质量。上游与 Codex 版均采用 CC BY-NC 4.0；商业集成须另外核查许可。

### 2.2 Nature Writing：以证据组织论文论证

**资源：** [Skill](https://github.com/Yuan1z0825/nature-skills/blob/f8896bc3cd762aedb1cd5297174574ea9e36da18/skills/nature-writing/SKILL.md) · [章节工作流](https://github.com/Yuan1z0825/nature-skills/blob/f8896bc3cd762aedb1cd5297174574ea9e36da18/skills/nature-writing/static/core/workflow.md) · [使用示例](https://github.com/Yuan1z0825/nature-skills/blob/f8896bc3cd762aedb1cd5297174574ea9e36da18/skills/nature-writing/README.md)

- **输入：** 作者确认的研究主张、原始结果、图表、引用、目标期刊、章节与篇幅限制。
- **工作流：** 先建立论证主线与术语表，再按任务、论文类型、章节、语言和投稿目标选择对应写作规范。段落锚定具体的论证职责；结果按核心发现、支持证据、稳健性与局限等分类，决定放入正文、图注或补充材料的位置。形成主张与证据对应表，并据证据强弱调整表述。
- **交付物：** 章节正文、结构提纲、主张与证据映射、尚待补充的信息，以及可选的首投材料清单。
- **工程条件：** 核心是 Markdown/YAML 规则与参考文件，无须独立模型 API；安装需保留共享目录及相对路径。

**评价：** 它适合已有科研事实，希望提升论文叙事与论证质量的作者，不是单纯的英文润色器，也不会从零运行实验。仓库将该 Skill 标为 Draft，不能把工作流示例理解为期刊录用效果。项目采用 Apache-2.0，引用材料遵从各自许可；并非 Nature 官方工具。

### 2.3 ARIS：从研究报告到可编译论文

**资源：** [完整写作 Skill](https://github.com/wanshuiyin/Auto-claude-code-research-in-sleep/blob/d2d74840ad3f5937f4c7b0a16492a1438b5d6a49/skills/paper-writing/SKILL.md) · [项目说明](https://github.com/wanshuiyin/Auto-claude-code-research-in-sleep/blob/d2d74840ad3f5937f4c7b0a16492a1438b5d6a49/README.md)

- **输入：** 包含研究主张、实际实验结果和图表说明的研究报告，或已完成的论文规划。
- **工作流：** `paper-plan` 建立文章结构和图表计划，`paper-figure` 生成真实结果图，`paper-write` 逐节写作，`paper-compile` 编译 LaTeX，最后进入自动改进循环。可在写作前后开展主张、引用和诚信审计，进行评审、修复与重编译，并设置人工检查点。
- **交付物：** TeX 源文件、BibTeX、图表及生成代码、编译后的 PDF、评审和检查报告。
- **工程条件：** 需要 Git、Python、Bash、Agent CLI 和 TeX 工具链。Codex 适配有专用安装脚本，Claude Code 外接 Codex reviewer 需配置对应 MCP；Windows 用户要确认 Bash 与 TeX 环境兼容。图像生成服务另需模型权限或额度。

**评价：** 优势是把已有科研成果真正转为可编译、可迭代的论文工程，适合实验成果较完整的 AI 或工程研究。维护者的自动评审分数提升案例属于项目自述，不能等同真实同行评审或录用。模型自动迭代还存在迎合评价器的风险。项目采用 MIT 许可。

## 三、中文学位论文：Research Writing Assistant

**资源：** [逐章写作 Skill](https://github.com/Norman-bury/research-writing-skill/blob/4839eab8698a94be0438af17be66cfeacffe02c9/skills/writing-chapters/SKILL.md) · [终稿交付 Skill](https://github.com/Norman-bury/research-writing-skill/blob/4839eab8698a94be0438af17be66cfeacffe02c9/skills/manuscript-delivery/SKILL.md) · [Codex 安装说明](https://github.com/Norman-bury/research-writing-skill/blob/4839eab8698a94be0438af17be66cfeacffe02c9/.codex/INSTALL.md)

长篇学位论文并非把期刊论文简单扩写。重要的工程问题包括多章内容的逻辑连贯、实验数字与术语一致、引用编号稳定、学校模板合规，以及任务中断后的恢复。

- **输入：** 本地文献与笔记、真实实验数据和源码、历史原稿、学校 Word 或 LaTeX 模板。
- **工作流：** 先建立事实与文献知识库，维护唯一的实验数字、术语、章节记忆和写作风格。根据论文类型与学科载入规则，按照研究现状、方法、实验等职责逐章推进并回写记忆，最终再组织中英文摘要、结论和全文核查；按照 GB/T 7714 管理引用编号。
- **交付物：** Markdown、LaTeX 或经过学校模板适配的 DOCX 论文工程，以及知识库、检查报告和章节状态记录。
- **工程条件：** 主要管理脚本基于 Python 标准库；联网引用核查还需网络，离线只能进行相应结构检查。最终文档还需要 Pandoc 或 TeX 等格式转换工具、正确的学校模板，以及 Word 域和交叉引用核对。Codex 安装应保留整个技能及共享脚本目录。

**评价：** 相比以单篇期刊文章为中心的 Skill，这一方案更重视长文档状态管理、跨章节事实约束和可恢复流程。仓库有回归测试与图表示例，但未证明能自动产出合格的学位论文。项目采用 MIT 许可，学校具体体例、学术诚信、成果真实性和导师确认仍需独立核验。

## 四、热门科研论文自动绘图 Skills

科研绘图至少包含三类不同任务：从已知算法说明绘制方法框架图；从真实数据绘制实验结果图；从研究概念规划图形摘要或装置示意图。前两类宜以可编辑结构与可复现代码为主，生成式插图主要适合概念构图或经确认的非定量示意。

| 仓库 / Skill | Star | 最近更新 | 主要定位 |
| --- | ---: | --- | --- |
| [K-Dense Scientific Visualization](https://github.com/K-Dense-AI/scientific-agent-skills/blob/main/skills/scientific-visualization/SKILL.md) | 61,758 | 2026-12-21 | 真实数据图与不确定性展示 |
| [Nature Figure](https://github.com/Yuan1z0825/nature-skills/blob/main/skills/nature-figure/SKILL.md) | 58,293 | 2026-12-25 | Python/R 投稿图与矢量示意图 |
| [ARIS Figure Spec](https://github.com/wanshuiyin/Auto-claude-code-research-in-sleep/blob/main/skills/figure-spec/SKILL.md) | 21,337 | 2026-12-24 | 可编辑 SVG 方法框架图 |
| [Orchestra Academic Plotting](https://github.com/Orchestra-Research/AI-Research-SKILLs/blob/main/20-ml-paper-writing/academic-plotting/SKILL.md) | 15,459 | 2026-06-16 | ML 实验图与方法图 |
| [PaperBanana](https://github.com/dwzhu-pku/PaperBanana/blob/main/skill/SKILL.md) | 8,150 | 2026-12-24 | 多智能体生成式学术概念图 |
| [Scientific Toolkit](https://github.com/zLanqing/codex-claude-academic-skills/blob/main/scientific-toolkit-skill/SKILL.md) | 6,920 | 2026-05-14 | MATLAB/Python 科研计算与数据图 |
| [SciPilot Figure](https://github.com/Haojae/scipilot-figure-skill/blob/main/SKILL.md) | 3,213 | 2026-06-15 | 数据驱动选图与中文排版 |
| [Codex Visio Paper Figure](https://github.com/pengjunchi0/codex-visio-paper-figure-skill/blob/main/SKILL.md) | 1,458 | 2026-11-12 | 重绘可编辑 Visio 图，需 Windows/Visio |
| [Vivid Illustration](https://github.com/yjz211/vivid-illustration-skill/blob/main/SKILL.md) | 1,368 | 2026-11-22 | 数据图与架构模板，限个人非商业使用 |
| [Academic Figure Skill](https://github.com/TingxiYu/academic-figure-skill/blob/main/SKILL.md) | 881 | 2026-07-12 | 期刊级数据图的版式与导出 |
| [Sci-box](https://github.com/jihe520/sci-box/blob/main/skills/scibox-diagram/SKILL.md) | 320 | 2026-08-17 | 可编辑 Draw.io 路线图与框架图 |
| [Iris](https://github.com/JLSteenwyk/iris/blob/main/skills/iris/SKILL.md) | 285 | 2026-12-23 | 配对与分层数据的科学表达 |
| [Schematic Figure](https://github.com/lgwrightlab/schematic-figure/blob/main/.claude/skills/schematic-figure/SKILL.md) | 253 | 2026-10-14 | 装置、物理机制与三维示意 |
| [Scientific Figure Design](https://github.com/qhy991/Scientific-Figure-Design/blob/main/SKILL.md) | 69 | 2026-12-18 | 可编辑 Draw.io 与矢量校验 |

## 五、三个值得重点研究的论文绘图 Skill

### 5.1 Nature Figure：从科研问题到可复现的数据图

**资源：** [Skill](https://github.com/Yuan1z0825/nature-skills/blob/f8896bc3cd762aedb1cd5297174574ea9e36da18/skills/nature-figure/SKILL.md) · [质量规范](https://github.com/Yuan1z0825/nature-skills/blob/f8896bc3cd762aedb1cd5297174574ea9e36da18/skills/nature-figure/references/qa-contract.md) · [模板目录](https://github.com/Yuan1z0825/nature-skills/blob/f8896bc3cd762aedb1cd5297174574ea9e36da18/skills/nature-figure/references/template-catalog.md)

- **输入：** 原始实验数据、已有图表、研究问题、目标版面尺寸，以及 Python 或 R 绘图环境。
- **科学表达设计：** 为一张多面板图确定一个核心问题，为子图分配主证据、对照、独立验证、机制解释或适用边界等职责，再根据观测数据选择合适的图表模板。若排除数据，需要保留规则与前后样本量，不以美化为名修改数据。
- **工程实现：** 通过配置按需加载对应绘图库。Python 可采用 Matplotlib/Seaborn，R 可采用 ggplot2、patchwork 等。完成绘图后检查面板轴框对齐、实际出版尺寸字号、文字与图形碰撞，再进行人工审阅。源码中的 PDF 审计和面板对齐测试提供客观排版检查，而不是统计正确性证明。
- **输出：** Python/R 源代码、数据映射、多面板矢量 SVG/PDF、PNG/TIFF，以及质量检查记录。默认数据绘图不调用外部生成模型；另有手工矢量示意图与明确请求时才启用的外部生成式草稿路线。

**评价：** 优势在于以科研问题而非模板驱动图表，侧重真实数据和最终出版尺度的可读性。流程相对复杂，原始数据质量、统计方法、显著性检验和科学结论仍需要研究者独立把关。项目采用 Apache-2.0，第三方参考材料另有许可。

### 5.2 ARIS Figure Spec：确定性、可编辑的论文方法框架图

**资源：** [Figure Spec](https://github.com/wanshuiyin/Auto-claude-code-research-in-sleep/blob/d2d74840ad3f5937f4c7b0a16492a1438b5d6a49/skills/figure-spec/SKILL.md) · [Codex 适配 Skill](https://github.com/wanshuiyin/Auto-claude-code-research-in-sleep/blob/d2d74840ad3f5937f4c7b0a16492a1438b5d6a49/skills/skills-codex/figure-spec/SKILL.md) · [Paper Figure 数据绘图 Skill](https://github.com/wanshuiyin/Auto-claude-code-research-in-sleep/blob/d2d74840ad3f5937f4c7b0a16492a1438b5d6a49/skills/paper-figure/SKILL.md)

- **输入：** 论文规划、方法文字说明或研究报告，包括研究模块、数据流、连接关系和层级。
- **中间表示：** Agent 将方法说明转化为 FigureSpec JSON，明确画布尺寸、节点 ID、标签、几何形状、位置、边的起点终点、箭头类型、分组与视觉样式。科研含义与图形渲染分离，方便验证和局部修改。
- **生成与校验：** 先检查 ID、连接、颜色与重叠等结构约束，再由确定性 Python 渲染器生成 SVG。查看成图中的标签、箭头与视觉层次后，回到 JSON 修改并重新渲染，而不是仅修改最终图片。可选渲染工具用于转换 PDF 或 PNG；基础渲染不需要外部图像模型 API。
- **输出：** 结构化 JSON 和可编辑 SVG，可进一步导出 PDF、PNG。实验定量图则交给独立的 Paper Figure Skill。

**评价：** 结构化源文件让方法图可复现、可审查，特别适合算法架构、多阶段流程、Agent 工具调用和系统关系图。SVG 并不是 Draw.io 原生节点文件，复杂图形、精细装置和中文文本宽度仍有布局挑战。项目提供自身迭代评审示例，不代表所有图都通过独立科学审查。采用 MIT 许可。

### 5.3 PaperBanana：基于多智能体协作的学术概念图

**资源：** [Skill](https://github.com/dwzhu-pku/PaperBanana/blob/a167e5bbca68b48d3d4778917e49b676d86b04ef/skill/SKILL.md) · [原始论文](https://arxiv.org/abs/2601.23265) · [论文方法与实验](https://arxiv.org/html/2601.23265v1)

PaperBanana 是参考驱动的多智能体学术插图框架。它适合从方法描述到图形构图的探索，不应与确定性绘图脚本混为一谈。

- **输入：** 论文方法正文及目标图注。
- **核心方法：** Retriever 检索参考图，Planner 规划信息与结构，Stylist 调整学术图的视觉表达，Visualizer 通过图像生成模型渲染，Critic 根据源材料检查生成图并反馈给下一轮。Skill 默认生成 10 个候选方案，最多进行 3 轮批评与改图，可配置更小的任务范围以控制成本。
- **工程条件：** 当前 Skill 的图示生成入口需要完整项目代码、Python 3.12 环境和配置的 OpenRouter 或 Google API 授权。运行成本由模型、候选数量和迭代次数决定。不能未经授权将未公开论文或实验数据发送给外部服务。
- **输出：** PNG 候选图，而不是原生可逐节点编辑的 SVG 或 Draw.io。原论文还探索了基于代码的统计图绘制，但此处核验的 Skill 入口明确面向 diagram。

在原论文的 PaperBananaBench 评测中，Nano-Banana-Pro 直接生成的综合相对评分为 43.2，结合 PaperBanana 工作流后为 60.2，人类参考图的基准为 50。但内容忠实度仍为 45.8，低于人类参考基准。该评分不是准确率；论文还报告了 50 个案例的人工盲评，并展示 Critic 未能发现部分连接错误的失败案例。

**评价：** PaperBanana 的价值是快速产生学术插图构图草案，而不是替代研究者验证方法细节。最终成果如需修改文字、拓扑或机械关系，宜依据确认后的内容重建为矢量图；不应从生成图读取实验数值。仓库采用 Apache-2.0，Skill 元数据另标 MIT-0，参考图的使用遵从其独立许可，生成的概念图能否投稿还取决于目标期刊的 AI 图像政策。

## 六、选型建议：按任务组合，而非堆叠 Skill

| 任务 | 优先选择 | 最终需要验证的交付物 |
| --- | --- | --- |
| 完整科研写作与多轮审改 | Academic Research Skills | 正文、引用及审改记录 |
| 高质量英文论文章节 | Nature Writing | 主张与证据对应的稿件 |
| 从实测结果生成完整论文工程 | ARIS Paper Writing | 可编译 TeX、BibTeX、PDF |
| 中文学位论文 | Research Writing Assistant | 跨章一致、遵循学校模板的文档 |
| 定量实验数据图 | Nature Figure | 可复现代码、真实数据、矢量图和审校结果 |
| 方法架构与流程图 | ARIS Figure Spec | 可编辑 SVG 和结构化 JSON |
| 学术概念插图 | PaperBanana | 经过事实核对的构图候选 |

一套实用的科研 Agent 工作流首先整理真实文献与实验结果，明确论文要支持的主张；其次选择写作 Skill 生成章节及论证结构；然后按图表性质使用确定性代码、可编辑矢量源或概念插图，最后独立核查引用、数据、图文一致性及目标出版方规范。通用科研工具库中的科学写作与引用核查可以作为补充，但没有必要把多个同类写作工作流全部装入 Agent。

**学术成果由证据决定，而不是由出图质量、自动审稿分数或 GitHub Star 决定。** 对第三方 Skill，应先阅读源文件和脚本、检查网络访问与数据去向、核对许可证，先用非敏感材料进行小范围验证，然后将其用于真实科研项目。
