# 每日 AI 简报与学术论文筛选规范

> 面向 AI 算法、AI 应用与全栈开发、工业 AI 及数字孪生研究；与正式教程相互补充，不纳入课程编号和个人学习进度。

## 1. 时间与收录原则

- 每日北京时间 09:00，覆盖前一日 09:00（含）至当日 09:00（不含）；以首次公开发布或有实质技术变化的更新为准，统一换算时区。arXiv 按实际公告批次及[公告排期](https://info.arxiv.org/help/availability.html#announcement-schedule)判断，不以投稿时间、列表标签或搜索引擎更新时间代替公开时刻。
- 独立检索国内、国际、开源工程与论文四组。已有简报只能作候选、对照和去重，不免除补查。至少分别使用中英文关键词与多条查询，覆盖不同领域；再次搜索遗漏较大的领域。
- 以技术实质、可验证性、岗位或研究相关性排序，而非厂商名气、转发量或关键词命中量。AI 动态通常 8–15 条，论文通常 5–8 篇；无可靠结果时如实说明，不为了数量收录旧闻。
- 排除营销转载、单纯融资与无技术细节的宣传、常规小修（除非影响安全、兼容性或可靠性）、未核验传闻、同一事件的重复报道、招聘帖。日期只有日级精度或首次公开时间未核实的材料单列观察，不计为 24 小时确认项。
- 每条提供时间或批次、原始链接、核心技术变化、实际意义和必要边界。区分权重开放与开源许可、预览与正式发布、厂商自报与独立复现、论文提出的方法与实测结论。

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
| 开源工程 | GitHub Releases/Trending；Codex、Claude Code、Qwen Code、Copilot、OpenHands、Crush、Hermes、OpenClaw；OpenAI/Anthropic/Google SDK；LangChain/LangGraph、LlamaIndex、Pydantic AI；MCP/ACP/A2A/AG-UI；vLLM、SGLang、llama.cpp、Ollama、Transformers、PyTorch；Crawl4AI、Langfuse、Agenta、向量数据库、检索框架与模型网关。 |
| 论文一手来源 | arXiv（cs.AI、CL、CV、LG、RO、GR、IR、SE、系统控制与计算工程等）、OpenReview、作者项目页、IEEE Xplore、ACM DL、ScienceDirect、Springer、Crossref 及出版社在线发表记录。重点期刊包括 Journal of Manufacturing Systems、Journal of Intelligent Manufacturing、Robotics and Computer-Integrated Manufacturing、Advanced Engineering Informatics；用在线发表时间找候选，再回出版社核验。 |
| 发现渠道 | Hugging Face Daily Papers/Trending Models、The Deploy Log、ToolStack、Hacker News、X、Reddit、量子位、机器之心、智东西、新智元、IT之家、智源社区、RSS 与其他行业媒体。仅作线索，回到一手来源验证，不使用转载日期代替事件日期。 |

来源池不是必须每天逐站访问的机械清单；按主题变化扩展，存在访问限制时尝试具体项目、模型卡、作者或发布记录。报告末尾列出实际查过的来源及代表性检索词，区分“核查后无符合窗口的结果”和“无法访问/核验”。

## 5. 输出与原图

- 日报采用中文 Markdown：统计窗口 → 今日重点 2–3 项 → 国内 AI 动态 → 国际 AI 动态 → 开源框架/AI 工程 → 论文快讯 → 实际检索与缺口。按主贡献归类一次，不添加关联教程。
- 每篇论文快讯使用统一卡片：论文信息（英文标题、中文标题、机构、公告日期/批次、方向、论文版本）→ 原始资源（论文、项目、代码、数据集或权重；仅列可核实项）→ 研究问题 → 核心方法 → 原始总体框架图（中文图注、图号、作者、原文链接和许可）→ 实验结果（基准、指标、对照、结果）→ 价值与局限。每篇正文通常 200–350 字，必要时略增。没有总体框架图时选能体现整体方法的原图；无法取得或许可不明时标明，不虚构、不非法转载。
- 论文每期选择至多一篇最相关且值得细读的论文，阅读原文，按“问题 → 方法 → 实验证据 → 局限 → 工程或研究启发”撰写独立学术博客；标注 arXiv ID/DOI、版本、原文/项目链接。建议或试验设计明确属于推论，不冒充复现结果。
- 同步提取必要的原始架构图、流程图、基准对比图、消融图、生成效果图、真实产品截图。AI 动态按需提取图；论文快讯每篇一张原论文总体框架图，不以 2–5 张为总上限；论文精读按需要另选。图下注明中文解读、作者/来源、图号、原始链接和许可，保留坐标、单位和指标口径；不使用无信息量的装饰图、不伪造图片。
- 许可允许时保存原图并使用相对路径；否则提供公开原文链接/图号。避免临时鉴权地址、无来源截图或重复存储。需要时链接同一份图像资源，无需在两处保存副本。
- 仅有可靠、公开、获准发布的内容进入公开仓库，不披露个人项目的非公开数据、学习记录、密钥或私有仓库路径。

## 6. 目录与更新

```text
daily/
├── README.md                         # 筛选规范、日报索引
└── YYYY/
    ├── YYYY-MM-DD.md                 # 每日 AI 早报
    └── assets/YYYY-MM-DD/            # 日报原图
shares/
├── YYYY-MM-DD-paper-slug.md           # 论文精读（category 与 tags 分类）
└── assets/<paper-slug>/                # 论文原图
```

日报 YAML 使用 `doc_id: DAILY-YYYY-MM-DD`、`title`、`date`、`summary`、`tags`、`highlights`；论文精读 YAML 使用稳定 `SHARE-` ID、`title`、`date`、`category`、`tags`、`summary`、项目链接等。论文按主要贡献设 category（学术论文 · Agent/Harness、3D/CAD、工程图纸检索、装配体生成、仿真就绪模型、数字孪生与仿真、通用 AI），跨主题使用 tags；同一 DOI/arXiv ID 只保留一篇。目录遵循现有网站自动索引契约，`daily/` 和 `shares/` 为唯一内容源，`website/public/` 由索引脚本生成，不手动编辑生成副本。新增时校验相对链接及图片，提交后读回核验，不改变正式教程 ID 或个人学习记录。

## 7. 日报索引

- [2026-12-25：混元 Hy4.1 flash、Agent Runtime 与程序化三维生成](2026/2026-12-25.md) · [Code2Object 精读](../shares/2026-12-25-code2object.md)
