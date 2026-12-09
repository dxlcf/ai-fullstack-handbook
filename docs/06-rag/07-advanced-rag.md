---
read_date: null
is_read: false
mastery: null
---

# 高级 RAG 架构

- **教程 ID：** RAG-07
- **所属模块：** 检索增强生成（RAG）
- **学习优先级：** P2（拓展）
- **前置知识：** [RAG-06《RAG 评测与故障分析》](06-rag-evaluation.md)、[AG-01《Agent 基本原理》](../07-agent/01-agent-fundamentals.md)
- **官方资料查阅日期：** 2026-12-01
- **最后更新日期：** 2026-12-01

## 1. 学习目标与适用范围

基础 RAG 系统通常采用相对固定的处理流程，通过查询改写、知识检索、重排序、上下文构建和答案生成，实现基于外部知识的问答。

然而，当用户的问题涉及多个文档、多个实体、复杂关系、跨知识库信息或者多步骤推理时，一次检索可能无法获得完整的回答证据。

高级 RAG（Advanced RAG）通过引入更丰富的知识组织方式、检索策略和动态执行机制，提升系统处理复杂知识任务的能力。

对于 AI 全栈开发工程师，本篇重点掌握以下内容：

- 多跳检索与查询分解。
- 层次检索与多粒度知识组织。
- GraphRAG 的基本原理与适用场景。
- 迭代检索与检索结果验证。
- Agentic RAG 的运行机制。
- 高级 RAG 的工程架构、技术选型与复杂度控制。

本篇以架构理解和工程应用为主，不深入研究图算法、学术模型训练方法及具体 Agent 框架 API。

## 2. 从基础 RAG 到高级 RAG

### 2.1 基础 RAG 的局限

经过混合检索、Reranker 和上下文优化的基础 RAG，已经能够满足大量企业知识库和文档问答需求。

但不同类型的问题，对知识检索提出了不同要求。

| 用户问题 | 主要挑战 |
|---|---|
| 某设备的额定功率是多少？ | 单一事实检索 |
| 比较 A、B 两款设备的技术参数 | 多文档证据整合 |
| 某设备的供应商提供哪些维修服务？ | 存在前后依赖的多步检索 |
| 总结过去一年的主要设备故障类型 | 跨文档全局归纳 |
| 某零部件故障可能影响哪些生产设备？ | 实体关系与关联路径检索 |
| 结合维修手册和实时设备状态分析故障 | 多数据源与工具协同 |

后四类问题通常需要比固定的单轮检索更复杂的处理机制。

### 2.2 高级 RAG 的核心优化方向

![高级 RAG 的主要架构优化方向](assets/07-advanced-rag/01-advanced-rag-directions.svg)

*图 1　高级 RAG 的主要架构优化方向*

高级 RAG 可以从三个维度理解。

| 优化维度 | 核心问题 | 代表技术 |
|---|---|---|
| 知识组织 | 如何组织和表示知识？ | 层次索引、知识图谱 |
| 检索过程 | 如何获取完整证据？ | 查询分解、多跳检索、迭代检索 |
| 执行控制 | 如何决定下一步操作？ | 条件路由、Agentic RAG |

这些技术并非互斥，可以根据业务需求组合使用。

**高级 RAG 不意味着必须采用 Agent 或图数据库，而是根据问题复杂度选择合适的知识组织与检索架构。**

## 3. 多跳检索（Multi-hop Retrieval）

### 3.1 基本原理

多跳检索是指通过多个具有逻辑依赖关系的检索步骤，逐步获取回答复杂问题所需要的证据。

例如，用户提出问题：

> 设备 A 的生产厂家提供哪些售后维修服务？

知识库中可能存在两份独立文档：

- 设备档案：设备 A 由厂家 B 生产。
- 供应商服务协议：厂家 B 提供定期巡检、故障维修和备件更换服务。

系统需要先确定设备 A 的生产厂家，再根据厂家名称检索维修服务。

![具有前后依赖关系的多跳检索](assets/07-advanced-rag/02-multi-hop-retrieval.svg)

*图 2　具有前后依赖关系的多跳检索*

多跳检索的关键在于，后续检索条件可能依赖前一次检索获得的信息。IRCoT 等研究进一步探索了检索与推理交替执行的机制。([IRCoT 论文](https://aclanthology.org/2023.acl-long.557/))

### 3.2 查询分解（Query Decomposition）

查询分解是将复杂问题拆分为多个相对简单的子问题，再分别获取证据并综合回答的过程。

子问题之间主要存在两种关系。

![并行查询分解与顺序查询分解](assets/07-advanced-rag/03-query-decomposition.svg)

*图 3　并行查询分解与顺序查询分解*

| 分解方式 | 特点 | 典型场景 |
|---|---|---|
| 并行分解 | 子问题相互独立，可以并发检索 | 产品比较、多个指标查询 |
| 顺序分解 | 后续子问题依赖前一步结果 | 多跳问答、实体关系追踪 |
| 混合分解 | 同时存在并行与顺序依赖 | 复杂知识分析 |

查询分解与多查询检索并不相同。

多查询检索通常从不同表达角度检索同一个信息需求，目的是提高召回率；查询分解则将信息需求拆分为不同组成部分，目的是获得完整证据。

多查询检索参见 [RAG-03《检索策略与查询改写》](03-retrieval-and-query.md)。

### 3.3 多跳检索的工程问题

多跳检索容易产生错误累积。如果第一跳错误识别了实体，后续检索可能沿着错误方向继续执行，最终形成看似合理但事实错误的答案。

常用控制方法包括保留中间证据及其来源、验证实体标识、对不确定的中间结果保留多个合理候选，以及限制最大检索深度。

对于存在明确外键或实体关系的结构化数据，应优先考虑 SQL JOIN、业务 API 或确定性的关系查询，而不是让 LLM 通过多次文本检索重新推断这些关系。

## 4. 层次检索（Hierarchical Retrieval）

### 4.1 基本原理

普通 RAG 通常将知识组织为大量处于同一层级的 Chunk，而层次检索进一步利用文档、章节、段落、摘要等不同粒度的知识结构。

![多粒度知识组织与层次检索](assets/07-advanced-rag/04-hierarchical-retrieval.svg)

*图 4　多粒度知识组织与层次检索*

层次检索的主要目标是解决检索精度与上下文完整性之间的矛盾，同时支持不同抽象层次的信息需求。

### 4.2 常见层次检索方式

| 方式 | 工作机制 | 适用场景 |
|---|---|---|
| 父子文档检索 | 检索较小的子片段，按需获取较大的父片段 | 技术手册、合同 |
| 自顶向下检索 | 先定位文档或章节，再检索内部细节 | 大型文档集合 |
| 自底向上合并 | 多个子片段命中后，按条件合并至父节点 | 长篇文档问答 |
| 多层摘要检索 | 对不同抽象层次的摘要及原文进行检索 | 跨章节总结、复杂问答 |

父子文档的切分和存储机制参见 [RAG-02《文档解析、切分与索引构建》](02-document-ingestion.md)。

### 4.3 RAPTOR

RAPTOR（Recursive Abstractive Processing for Tree-Organized Retrieval）是一种具有代表性的树形知识组织方法。

其基本思想是对文本片段进行向量化、聚类和摘要生成，再对生成的摘要递归执行类似操作，构建不同抽象层次的知识树。查询阶段可以从树中获取适合当前问题的知识节点。([RAPTOR 论文](https://arxiv.org/abs/2401.18059))

与普通父子文档结构不同，RAPTOR 的上层节点可以基于语义相关内容生成，而不局限于原始文档的章节关系。

对于 AI 全栈开发岗位，理解其设计思想即可，无需深入聚类算法和论文实验细节。

### 4.4 工程取舍

层次检索需要额外维护节点关系、摘要内容和索引版本。生成式摘要还可能丢失关键事实或引入错误，因此重要结论仍应能够追溯至原始文档。

对于结构清晰的企业技术文档，通常可以优先采用简单的父子文档结构，而不必直接引入复杂的递归摘要树。

## 5. GraphRAG

### 5.1 什么是 GraphRAG

GraphRAG（Graph-based Retrieval-Augmented Generation）是利用图结构组织和检索知识，并将相关实体、关系、路径、摘要或原始文本提供给大语言模型的 RAG 方法。

传统向量检索主要关注文本之间的语义相关性，而 GraphRAG 可以进一步利用知识之间的显式关系。

例如，在工业知识库中可以建立如下关系：

![工业知识图谱示例](assets/07-advanced-rag/05-industrial-knowledge-graph.svg)

*图 5　工业知识图谱示例*

利用这些关系，系统可以围绕设备、零部件、供应商、故障和生产线展开关联检索。

需要注意，GraphRAG 是一类架构方法，并不特指某一个开源项目。

### 5.2 GraphRAG 的知识构建过程

GraphRAG 通常需要在基础文档入库流程之外，建立额外的图结构。

| 处理阶段 | 主要任务 |
|---|---|
| 文档解析 | 获取文本、表格和业务数据 |
| 实体抽取 | 识别设备、人员、组织、故障等实体 |
| 关系抽取 | 识别实体之间的关联 |
| 实体消歧与归一化 | 合并同一实体的不同名称，区分同名实体 |
| 图结构构建 | 建立节点、边、属性和来源映射 |
| 图索引与摘要 | 根据具体方案建立检索索引或社区摘要 |

知识图谱既可以来自 LLM 对非结构化文档的抽取，也可以来自已有的业务数据库和领域知识模型。

在企业应用中，应优先利用具有明确标识和可信关系的业务数据，减少由模型自动抽取造成的关系错误。

### 5.3 GraphRAG 的在线检索流程

![融合图检索与文本检索的 GraphRAG 架构](assets/07-advanced-rag/06-graphrag-architecture.svg)

*图 6　融合图检索与文本检索的 GraphRAG 架构*

GraphRAG 并不需要替代传统向量检索。实际系统可以将图关系与文本检索相结合，以兼顾关系推理和原始证据获取。

### 5.4 Microsoft GraphRAG

Microsoft GraphRAG 是 GraphRAG 领域具有代表性的开源实现。

其标准索引流程包括实体与关系抽取、图社区发现、多层级社区摘要生成和文本向量化。社区（Community）是图中联系较为紧密的一组节点。([Microsoft GraphRAG — Indexing](https://microsoft.github.io/graphrag/index/overview/))

Microsoft GraphRAG 提供以下主要查询方式：

| 查询方式 | 基本机制 | 适用问题 |
|---|---|---|
| Local Search | 围绕相关实体检索关联知识及原文 | 特定实体的详细信息 |
| Global Search | 基于社区报告进行全局信息综合 | 整体趋势、主要主题总结 |
| DRIFT Search | 结合局部实体信息与社区信息扩展检索 | 兼具局部细节和全局背景的问题 |
| Basic Search | 基于文本向量的基础检索 | 普通事实问答 |

其中，Global Search 可以通过 Map-Reduce 式处理汇总多个社区报告中的相关内容。([查询概览](https://microsoft.github.io/graphrag/query/overview/)、[Global Search](https://microsoft.github.io/graphrag/query/global_search/)、[DRIFT Search](https://microsoft.github.io/graphrag/query/drift_search/))

社区发现及社区摘要是 Microsoft GraphRAG 的代表性设计，但并不是所有 GraphRAG 系统的必要组成部分。

### 5.5 GraphRAG 与传统 RAG 对比

| 对比维度 | 基础文本 RAG | GraphRAG |
|---|---|---|
| 知识组织 | 文档、Chunk、向量 | 实体、关系、图结构及文本 |
| 检索依据 | 语义相似度、关键词 | 实体关联、关系及文本相关性 |
| 单一事实问答 | 通常适合 | 不一定有额外优势 |
| 复杂关系查询 | 可能需要多次检索 | 具有显式关系时更有优势 |
| 全局知识归纳 | 容易受局部检索范围限制 | 可利用社区摘要等结构 |
| 入库成本 | 相对较低 | 通常较高 |
| 更新与维护 | 相对简单 | 需要维护实体、关系及派生索引 |

### 5.6 GraphRAG 与图数据库的关系

GraphRAG 是 AI 应用架构，图数据库是数据存储与查询基础设施，两者并不是同一个概念。

GraphRAG 可以使用 Neo4j 等图数据库，也可以使用关系数据库、文件表或其他图数据处理方案。

例如，Microsoft GraphRAG 默认将索引流水线的结构化输出保存为 Parquet 表，并不强制依赖 Neo4j。

图数据库的相关知识参见 [DB-09《文档数据库与图数据库》](../02-data/09-document-and-graph-databases.md)。

## 6. 迭代检索（Iterative Retrieval）

### 6.1 基本原理

迭代检索是在一次检索之后，根据当前获得的证据及其质量，决定是否继续检索的过程。

普通 RAG 往往只执行一轮知识检索，而迭代检索具有反馈机制。

![具有证据反馈与终止条件的迭代检索流程](assets/07-advanced-rag/07-iterative-retrieval.svg)

*图 7　具有证据反馈与终止条件的迭代检索流程*

每轮检索结束后，系统可以判断证据是否相关、是否完整、是否存在冲突，以及还需要补充哪些信息。

### 6.2 迭代检索与多跳检索的区别

| 对比维度 | 多跳检索 | 迭代检索 |
|---|---|---|
| 核心目标 | 解决多步骤知识依赖 | 改善证据质量与完整性 |
| 后续查询依据 | 已获得的中间事实 | 证据评估与信息缺口 |
| 是否需要多个子问题 | 通常需要 | 不一定 |
| 是否包含反馈循环 | 不一定 | 通常包含 |
| 终止依据 | 完成知识依赖链 | 证据充分或预算耗尽 |

一个多跳检索系统可以同时具有迭代检索机制。例如，当某一跳检索失败时，系统可以先改写该子问题并重新检索，再继续下一跳。

### 6.3 最小实现逻辑

以下为 Python 风格伪代码，展示有限轮次的迭代检索机制：

```python
async def iterative_rag(question, scope, max_rounds=3):
    evidence = []
    query = question

    for _ in range(max_rounds):
        documents = await retrieve(query, scope=scope)
        ranked = await rerank(question, documents)

        evidence = merge_evidence(evidence, ranked)

        assessment = await assess_evidence(
            question, evidence
        )

        if assessment.sufficient:
            return await generate_grounded_answer(
                question, evidence
            )

        query = await rewrite_query(
            question,
            missing_information=assessment.missing
        )

    return await partial_answer_or_abstain(
        question, evidence
    )
```

其中，`scope` 表示由服务端确定并强制执行的知识访问范围；`max_rounds` 用于限制最大检索轮次。

实际工程中，还需要增加总超时、Token 预算、重复查询检测、证据验证及异常处理。

上述代码仅用于说明架构逻辑，并非可以直接运行的完整实现。

### 6.4 自适应 RAG（Adaptive RAG）

自适应 RAG 根据问题复杂度、证据质量或业务要求，选择不同的检索策略，而不是让所有问题执行同样复杂的流程。

例如：

| 问题类型 | 执行策略 |
|---|---|
| 简单问候 | 直接回答 |
| 普通知识库问答 | 单轮检索 |
| 多文档比较 | 查询分解与并行检索 |
| 证据不足 | 迭代检索 |
| 复杂关系问题 | 多跳检索或 GraphRAG |
| 开放式知识任务 | Agentic RAG |

Adaptive-RAG 研究展示了根据问题复杂度选择不同检索与生成策略的思路。([Adaptive-RAG 论文](https://aclanthology.org/2024.naacl-long.389/))

需要注意，对于企业知识、实时信息或其他必须依据外部证据回答的问题，不能仅因为问题看起来简单就跳过检索。

## 7. Agentic RAG

### 7.1 什么是 Agentic RAG

Agentic RAG（智能体式检索增强生成）是将 RAG 检索能力与 Agent 的动态决策能力相结合的架构。

在普通 RAG 中，系统通常预先定义检索流程；在 Agentic RAG 中，模型可以在运行时参与决定：

- 是否需要检索，以及检索哪个知识库。
- 如何拆分问题、生成查询和调用检索工具。
- 当前获得的证据是否足够。
- 是否需要查询数据库或调用其他只读业务工具。
- 何时结束检索并生成回答。

Agent 的基本运行机制参见 [AG-01《Agent 基本原理》](../07-agent/01-agent-fundamentals.md)。

### 7.2 Agentic RAG 的系统架构

![Agentic RAG 的典型系统架构](assets/07-advanced-rag/08-agentic-rag.svg)

*图 8　Agentic RAG 的典型系统架构*

其核心组件包括：

| 组件 | 主要职责 |
|---|---|
| LLM | 分析问题并参与检索决策 |
| Retriever Tools | 提供不同知识检索能力 |
| State | 保存中间证据、查询记录和执行状态 |
| Evidence Evaluator | 判断证据质量与信息缺口 |
| Runtime | 执行工具、控制权限、预算与终止条件 |
| Answer Generator | 根据有效证据生成可信回答 |

LangGraph 官方的自定义 RAG Agent 示例采用了模型决策、检索、相关性判断、查询改写和重新检索的执行模式。([LangGraph — Build a custom RAG agent](https://docs.langchain.com/oss/python/langgraph/agentic-rag))

### 7.3 多数据源检索

Agentic RAG 的一个重要应用场景是对异构知识源进行统一查询。

例如，工业 AI 助手可以访问：

| 数据来源 | 检索工具 | 获取的信息 |
|---|---|---|
| 设备维修手册 | 文本 RAG Retriever | 维修知识 |
| 设备关系图谱 | Graph Retriever | 设备关联关系 |
| 设备管理系统 | 业务查询 API | 设备档案 |
| 历史维修记录 | SQL 查询工具 | 历史故障与维修数据 |
| 时序数据库 | 指标查询工具 | 运行状态与历史趋势 |

当用户询问某台设备的异常原因时，系统可以结合运行状态、维修历史及技术文档形成分析结果，而不局限于单一向量知识库。

这里的结构化业务查询与文本 RAG 属于不同的信息获取方式，但可以在同一 Agentic RAG 系统中协同工作。

### 7.4 Agentic RAG 与固定工作流

| 对比维度 | 固定 RAG 工作流 | Agentic RAG |
|---|---|---|
| 执行路径 | 由开发者预先设计 | 模型在允许范围内动态选择 |
| 检索次数 | 固定或规则控制 | 根据任务动态变化 |
| 数据源选择 | 预设或规则路由 | 可由模型参与决策 |
| 可预测性 | 较高 | 相对较低 |
| 延迟与成本 | 较容易控制 | 波动通常较大 |
| 调试难度 | 较低 | 较高 |
| 适用场景 | 标准知识问答 | 开放式、多步骤知识任务 |

固定工作流同样可以包含条件分支、循环和并行检索，并不意味着所有复杂 RAG 都必须采用 Agent。

对于流程明确的企业业务，通常应优先使用可控的工作流；只有当任务路径难以提前确定时，才考虑增加模型的自主决策能力。

## 8. 高级 RAG 的工程架构

### 8.1 分层与混合架构

在实际 AI 全栈系统中，可以将多种检索方式封装为独立组件，通过查询路由和检索编排实现统一的知识服务。

![面向 AI 全栈应用的混合 RAG 架构](assets/07-advanced-rag/09-hybrid-rag-architecture.svg)

*图 9　面向 AI 全栈应用的混合 RAG 架构*

这一架构的核心思想是让不同检索方式共享统一的检索接口、证据表示和可信生成机制，而不是为每种 RAG 方法单独建设一套完整系统。

### 8.2 技术栈选型

结合 AI 全栈开发的主力技术栈，可以采用以下方案。

| 技术层 | 推荐或可选方案 |
|---|---|
| 应用服务 | Python、FastAPI |
| 业务数据 | PostgreSQL |
| 向量与全文检索 | pgvector、PostgreSQL 全文检索 |
| 缓存与临时状态 | Redis |
| 基础检索编排 | Python 函数、异步任务 |
| 复杂状态工作流 | LangGraph |
| 层次检索组件 | 自定义实现、LlamaIndex |
| GraphRAG | 自定义图检索、Microsoft GraphRAG |
| 图数据存储 | PostgreSQL、Neo4j 等 |
| 前端交互 | React、SSE |

LlamaIndex 提供 Auto Merging Retriever 等层次检索组件，可以根据子节点的命中情况将上下文合并至父节点。([LlamaIndex — Auto Merging Retriever](https://developers.llamaindex.ai/python/framework/integrations/retrievers/auto_merging_retriever/))

框架和专用数据库均为可选实现，不是高级 RAG 的必要依赖。

### 8.3 高级 RAG 的统一状态设计

多步骤 RAG 系统需要维护比普通单轮 RAG 更丰富的执行状态。

| 状态字段 | 作用 |
|---|---|
| `original_query` | 保存原始用户问题 |
| `sub_queries` | 保存子问题及其依赖关系 |
| `retrieval_history` | 记录已经执行的检索 |
| `evidence` | 保存当前有效证据及来源 |
| `missing_information` | 记录尚未解决的信息需求 |
| `access_scope` | 服务端确定的知识访问范围 |
| `round_count` | 已执行的检索轮次 |
| `remaining_budget` | 剩余时间、Token 或调用预算 |
| `status` | 当前执行与终止状态 |

合理的状态设计有助于实现故障定位、重复检索检测、执行恢复和证据溯源。

具体 Agent 状态管理与框架实现分别参见 [AG-04《Agent 状态与记忆》](../07-agent/04-state-and-memory.md) 和 [AG-06《LangGraph 有状态智能体》](../07-agent/06-langgraph.md)。

### 8.4 性能与成本控制

高级 RAG 可能引入更多模型调用、检索请求及中间推理过程，因此必须建立明确的资源控制机制。

| 控制策略 | 主要作用 |
|---|---|
| 最大检索轮次 | 避免无限循环 |
| 最大图遍历深度 | 避免子图规模过度膨胀 |
| 总超时限制 | 控制端到端响应延迟 |
| Token 与调用预算 | 限制模型使用成本 |
| 并行子查询 | 减少独立查询的串行等待 |
| 查询去重 | 避免重复检索 |
| 按权限和版本隔离的缓存 | 减少重复计算并防止数据串用 |
| 降级机制 | 在部分组件不可用时提供受限服务 |

尤其需要注意，迭代检索与 Agentic RAG 的终止条件应由运行程序负责强制执行，而不是仅依赖 Prompt 要求模型主动停止。

### 8.5 安全与可信性

高级 RAG 扩大了系统可以访问的知识范围，同时增加了间接 Prompt Injection、越权查询、错误关系传播及敏感信息泄露的风险。

工程实现应重点保证：

- 每次检索和工具调用都执行服务端权限检查。
- 图关系、派生摘要和缓存不能绕过原始数据的访问权限。
- 将检索到的文档与工具输出作为不可信数据处理。
- 优先使用只读知识检索工具。
- 保留中间证据来源及最终答案引用。
- 在证据不足或冲突无法解决时，允许部分回答或拒答。

相关安全机制参见 [EN-04《AI 应用安全》](../08-engineering/04-ai-security.md) 和 [AG-07《Agent Harness 与人机协同》](../07-agent/07-agent-harness.md)。

## 9. 高级 RAG 的技术选型与评测

### 9.1 不同 RAG 架构的适用场景

| 架构 | 主要解决的问题 | 相对工程复杂度 |
|---|---|---|
| 基础 RAG | 常规文档问答 | 低 |
| 混合检索 + Reranker | 召回与排序质量 | 较低 |
| 层次检索 | 长文档与多粒度上下文 | 中 |
| 多跳检索 | 跨文档知识依赖 | 中 |
| 迭代检索 | 首轮检索证据不足 | 中 |
| GraphRAG | 实体关系与全局知识分析 | 较高 |
| Agentic RAG | 动态、多步骤、多数据源任务 | 较高 |

以上复杂度是一般性的工程判断，实际情况取决于数据规模、已有基础设施和业务要求。

这些架构不构成严格的技术演进等级，也不意味着越复杂的架构效果越好。

### 9.2 渐进式架构升级

![评测驱动的 RAG 架构升级路径](assets/07-advanced-rag/10-progressive-upgrade.svg)

*图 10　评测驱动的 RAG 架构升级路径*

推荐首先构建具有良好文档质量、混合检索、重排序、可信回答和评测能力的基础 RAG。

当评测发现特定类型的问题仍然无法有效解决时，再有针对性地增加对应架构能力。

例如，如果正确文档根本没有被解析或入库，引入 GraphRAG 或 Agentic RAG 通常不能从根本上解决问题。

### 9.3 高级 RAG 的评测指标

除 [RAG-06《RAG 评测与故障分析》](06-rag-evaluation.md) 中介绍的检索与生成指标之外，高级 RAG 还应关注以下指标。

| 指标 | 评测目的 |
|---|---|
| 多跳证据完整率 | 是否获得回答所需的全部关键事实 |
| 中间事实正确率 | 每一步检索产生的中间结论是否准确 |
| 实体与关系正确率 | 图知识是否符合原始事实 |
| 查询路由正确率 | 是否选择了合适的检索路径 |
| 平均检索轮次 | 是否存在不必要的重复检索 |
| 任务成功率 | 是否完成完整知识查询任务 |
| P95 响应延迟 | 绝大部分请求的响应时间是否可接受 |
| 单次请求成本 | 架构升级是否带来合理的质量收益 |

Agent 执行行为的进一步评测参见 [AG-10《Agent 评测与故障分析》](../07-agent/10-agent-evaluation.md)。

### 9.4 评测驱动的优化决策

架构升级应通过对照实验验证，而不是仅依据技术流行程度进行判断。

例如，可以针对相同的评测数据集比较：

| 实验方案 | 评测目的 |
|---|---|
| A：基础混合检索 + Reranker | 建立基准 |
| B：A + 层次检索 | 验证长文档问答改善情况 |
| C：A + 多跳检索 | 验证多步骤问答改善情况 |
| D：A + 迭代检索 | 验证证据不足问题的改善情况 |
| E：A + GraphRAG | 验证复杂关系查询的改善情况 |

评测时应按问题类型分别分析正确率、证据质量、延迟和成本，避免总体平均指标掩盖某些场景下的性能退化。

只有当质量收益能够覆盖新增的开发、运行和维护成本时，复杂架构才具有实际工程价值。

## 10. 常见工程问题与解决思路

| 常见问题 | 可能原因 | 解决思路 |
|---|---|---|
| 多跳检索方向错误 | 中间事实错误 | 验证中间证据、保留来源 |
| 层次检索上下文过大 | 无条件扩展父节点 | 设置扩展条件和 Token 预算 |
| 图检索结果过多 | 遍历范围过大 | 限制深度、关系类型与节点数量 |
| GraphRAG 回答错误 | 实体或关系抽取错误 | 实体归一化、关系验证、原文溯源 |
| 图数据与文档不一致 | 索引更新不同步 | 版本管理、增量更新与一致性检查 |
| 迭代检索不断重复 | 缺少终止和去重机制 | 查询去重、轮次限制、无进展检测 |
| Agent 选择错误的知识源 | 工具职责不清晰 | 明确工具契约、限制路由范围 |
| 响应速度过慢 | 多次串行检索与模型调用 | 并行处理、预算管理、简单问题分流 |
| 知识检索发生越权 | 权限只在入口检查 | 每轮检索和关系扩展均进行授权 |
| 架构复杂但效果没有提升 | 缺少明确的优化目标 | 使用基准评测与消融实验 |

## 11. 知识自检

完成本篇学习后，应能够回答以下问题。

| 自检问题 | 应掌握的核心知识 |
|---|---|
| 为什么单轮检索难以处理部分复杂问题？ | 知识依赖、证据覆盖范围 |
| 多查询检索与查询分解有什么区别？ | 表达扩展与信息需求拆分 |
| 多跳检索与迭代检索有什么区别？ | 知识依赖与反馈机制 |
| 层次检索解决了什么问题？ | 检索粒度与上下文粒度的权衡 |
| RAPTOR 的核心设计思想是什么？ | 多层递归摘要与树形知识组织 |
| GraphRAG 相比基础 RAG 有什么优势和局限？ | 显式关系、全局归纳及维护成本 |
| GraphRAG 是否必须使用图数据库？ | 应用架构与存储基础设施的区别 |
| Agentic RAG 与固定工作流有什么区别？ | 动态决策与执行控制 |
| 如何防止迭代检索无限循环？ | 轮次、超时、预算和无进展检测 |
| 如何判断是否值得引入高级 RAG？ | 分层评测、质量收益与工程成本 |

对于 AI 全栈开发岗位，本篇的能力目标不是掌握所有高级 RAG 研究方法，而是能够针对具体业务问题，分析基础 RAG 的局限，设计适当的检索架构，并通过评测判断其有效性。

## 参考资料

**官方文档**

1. [Microsoft GraphRAG — 官方文档](https://microsoft.github.io/graphrag/)
2. [Microsoft GraphRAG — Indexing](https://microsoft.github.io/graphrag/index/overview/)
3. [Microsoft GraphRAG — Local Search](https://microsoft.github.io/graphrag/query/local_search/)
4. [Microsoft GraphRAG — Global Search](https://microsoft.github.io/graphrag/query/global_search/)
5. [LlamaIndex — Auto Merging Retriever](https://developers.llamaindex.ai/python/framework/integrations/retrievers/auto_merging_retriever/)
6. [LangGraph — Build a custom RAG agent](https://docs.langchain.com/oss/python/langgraph/agentic-rag)

**代表性论文**

7. Trivedi et al. (2023). [Interleaving Retrieval with Chain-of-Thought Reasoning for Knowledge-Intensive Multi-Step Questions](https://aclanthology.org/2023.acl-long.557/). ACL 2023.
8. Sarthi et al. (2024). [RAPTOR: Recursive Abstractive Processing for Tree-Organized Retrieval](https://arxiv.org/abs/2401.18059). ICLR 2024.
9. Jeong et al. (2024). [Adaptive-RAG: Learning to Adapt Retrieval-Augmented Large Language Models through Question Complexity](https://aclanthology.org/2024.naacl-long.389/). NAACL 2024.
