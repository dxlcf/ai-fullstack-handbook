---
doc_id: IND-03
read_date: null
is_read: false
mastery: null
---

# IND-03 工业知识库与工业 Agent 架构

- **教程 ID：** IND-03
- **所属模块：** 10. 智能制造与工业 AI
- **学习优先级：** P1（进阶）
- **前置知识：** [IND-01《工业业务系统与数据体系》](01-industrial-systems-and-data.md)、[IND-02《工业算法与工具服务化》](02-industrial-model-integration.md)、[AG-03《Agent 工具设计与执行》](../07-agent/03-agent-tools.md)
- **参考资料查阅日期：** 2026-12-09
- **最后更新日期：** 2026-12-09

## 1. 工业 AI 应用场景与总体架构

前两篇工业 AI 教程分别介绍了工业业务系统与数据体系，以及工业视觉、设备故障诊断、时序预测、生产调度等专业算法的服务化。本篇进一步研究如何将工业数据、领域知识、专业算法与大语言模型（LLM）、检索增强生成（RAG）和智能体（Agent）结合，构建能够理解工业业务、调用专业工具并辅助生产决策的工业 AI 应用。

本篇以 IBM AssetOpsBench 为主要开源参考项目，同时结合 IoT DC3、Carbon 等工业软件，重点讲解工业 AI 应用的知识组织、工具设计、系统架构与工程实现。

### 1.1 工业 AI 的主要应用场景

| 应用场景 | 典型用户需求 | 核心技术 |
|---|---|---|
| 工业知识问答 | 查询设备手册、工艺规范、维修规程 | RAG、多模态文档解析 |
| 生产数据分析 | 分析产量、设备利用率、生产效率 | Text-to-SQL、统计分析 |
| 产品质量分析 | 分析不合格原因及质量变化趋势 | 数据关联、机器学习 |
| 设备故障诊断 | 判断设备异常及潜在故障原因 | 时序分析、诊断算法、Agent |
| 预测性维护 | 预测设备退化趋势及维护需求 | 时序预测、剩余寿命预测 |
| 生产计划与调度 | 生成满足生产约束的排程方案 | 运筹优化、Agent |
| 工业设计辅助 | 生成或修改 CAD 模型、检查设计方案 | 多模态模型、CAD API |
| 工业软件操作 | 查询工单、生成报告、辅助配置工程 | API、MCP、Agent |

工业 AI 应用不是单纯的行业聊天机器人。它的核心价值在于将自然语言交互与工业领域的真实数据、专业知识、计算能力和业务操作结合起来。

### 1.2 工业 AI 与通用 AI 应用的区别

| 对比维度 | 通用 AI 应用 | 工业 AI 应用 |
|---|---|---|
| 数据来源 | 文本、网页、通用文档 | ERP、MES、SCADA、传感器、工业文档 |
| 知识组织 | 通用语义知识 | 设备、工艺、物料、故障及其关系 |
| 工具能力 | 搜索、文件操作、通用 API | 设备查询、专业计算、仿真、工业软件 API |
| 时间要求 | 多数任务不依赖实时状态 | 需要判断数据时效、设备状态及生产工况 |
| 结果要求 | 内容合理、符合用户需求 | 数值正确、证据充分、满足业务约束 |
| 错误影响 | 信息错误或任务失败 | 可能影响产品质量、生产计划与设备安全 |
| 执行权限 | 一般应用权限 | 需要严格区分分析、建议、审批和生产控制 |

工业 AI 的关键并不是让大模型掌握所有工业专业知识，而是为大模型建立可靠的外部能力体系。

### 1.3 工业 AI 应用的分层架构

![图 1 工业 AI 应用的逻辑参考架构](assets/03-industrial-ai-applications/01-overview-architecture.svg)

*图 1 工业 AI 应用的逻辑参考架构*

在该架构中，LLM 负责语义理解、任务规划、工具选择和结果解释；RAG 负责获取知识证据；工业业务系统负责提供真实的业务数据和业务操作；专业算法负责诊断、预测、优化及仿真计算。

Agent 则负责将这些能力组织成完整的任务执行过程。对于涉及生产变更的操作，最终执行权仍然由具有明确权限和安全约束的业务系统掌握。

## 2. 工业知识库与领域知识建模

### 2.1 工业知识库的组成

工业知识库不应简单理解为存储设备手册的向量数据库。完整的工业知识体系包含文档知识、结构化知识、历史案例和业务规则等多种信息。

| 知识类型 | 典型内容 | 推荐组织方式 |
|---|---|---|
| 文档知识 | 设备手册、操作规程、工艺文件 | 文档库、全文索引、向量索引 |
| 设备知识 | 设备型号、技术参数、组成部件 | 关系数据库、资产模型 |
| 故障知识 | 故障模式、故障原因、故障现象 | 结构化知识库、知识图谱 |
| 工艺知识 | 工艺路线、加工参数、工序约束 | 关系数据库、规则库 |
| 维修知识 | 维修记录、故障案例、处理措施 | 结构化记录与向量索引 |
| 业务规则 | 质量判定标准、设备运行限制 | 规则引擎、业务代码 |
| 计算知识 | 诊断算法、预测模型、优化模型 | 算法服务、Agent Tool |

需要特别区分工业知识和工业运行数据。设备手册描述设备通常如何工作，而传感器数据反映设备当前实际如何工作。前者主要通过知识检索获取，后者主要通过数据库查询和工业数据接口获取。

### 2.2 工业领域对象建模

工业领域存在大量具有明确身份、属性和关联关系的业务对象。例如：

- 工厂（Factory）
- 生产线（Production Line）
- 设备（Equipment）
- 部件（Component）
- 传感器（Sensor）
- 故障模式（Failure Mode）
- 生产工单（Production Order）
- 维修工单（Maintenance Work Order）

这些对象共同构成工业 AI 应用的领域语义基础。

![图 2 工业资产运维领域对象关系示意](assets/03-industrial-ai-applications/02-domain-relationships.svg)

*图 2 工业资产运维领域对象关系示意*

当用户提出“分析一号产线主轴电机异常的原因”时，系统首先应将自然语言中的设备名称映射到唯一的设备 ID，再根据设备与部件、传感器、故障模式及历史工单之间的关系获取相关信息。

这个过程称为实体链接（Entity Linking）或领域对象解析。

如果缺少统一的领域对象标识，即使 RAG 检索和 Agent 工具调用本身完全正确，也可能因为选错设备而产生错误结果。

### 2.3 FMEA 与工业故障知识

故障模式与影响分析（Failure Mode and Effects Analysis，FMEA）是工业可靠性工程中常用的分析方法，用于系统地描述可能发生的故障、故障原因、影响及相应检测措施。

在工业 Agent 系统中，可以将其中的知识组织为结构化记录。以下为简化的教学示例：

```json
{
  "failure_mode_id": "FM-BEARING-001",
  "asset_type": "electric_motor",
  "component": "bearing",
  "failure_mode": "bearing_wear",
  "possible_causes": [
    "insufficient_lubrication",
    "contamination"
  ],
  "observable_symptoms": [
    "increased_vibration",
    "increased_temperature"
  ],
  "related_signals": [
    "vibration",
    "bearing_temperature"
  ],
  "recommended_checks": [
    "inspect_lubrication",
    "analyze_vibration_spectrum"
  ]
}
```

这种结构化知识能够帮助 Agent 确定应该查询哪些传感器、调用哪些诊断算法，以及如何解释算法结果。

但是，故障模式与症状之间的关联不等于确定的因果结论。例如，振动升高可能与轴承磨损、不平衡、不对中或运行工况变化有关，需要进一步分析。

### 2.4 工业知识图谱

工业知识图谱（Industrial Knowledge Graph）使用节点表示工业对象，使用边表示对象之间的语义关系。

例如：

```text
设备 M001
  ├── HAS_COMPONENT → 轴承 B001
  ├── HAS_SENSOR → 振动传感器 S001
  └── HAS_WORK_ORDER → 维修工单 WO001

轴承 B001
  └── HAS_FAILURE_MODE → 轴承磨损

轴承磨损
  ├── INDICATED_BY → 振动异常
  └── INSPECTED_BY → 频谱分析
```

知识图谱与向量检索具有不同的技术职责。

| 对比维度 | 向量检索 | 知识图谱 |
|---|---|---|
| 基本单元 | 文本片段及其向量 | 实体与关系 |
| 查询方式 | 语义相似度 | 实体匹配、关系遍历 |
| 主要优势 | 理解自然语言及相似描述 | 精确表达领域关系 |
| 典型问题 | 有哪些关于轴承磨损的维修资料？ | 哪些传感器能够反映轴承磨损？ |
| 代表技术 | pgvector、Qdrant | Neo4j、RDF |

对于规模较小的工业 AI 应用，完全可以先通过 PostgreSQL 中的实体表和关系表实现领域知识管理。当多跳关系查询、复杂依赖分析成为核心需求时，再考虑引入图数据库。

相关基础知识参见 [DB-09《文档数据库与图数据库》](../02-data/09-document-and-graph-databases.md)。

## 3. 工业 RAG 与设备知识问答

### 3.1 工业文档的特点

工业 RAG 的基本原理与通用 RAG 相同，但工业文档通常具有更加复杂的结构和更加严格的适用条件。

| 文档类型 | 特点 | 处理要求 |
|---|---|---|
| 设备说明书 | 包含型号、章节、参数表 | 保留设备型号及章节层级 |
| 维修手册 | 包含故障代码、维修流程 | 保留故障与处理措施的对应关系 |
| 工艺文件 | 包含工序、加工条件、参数 | 保留工艺及适用产品信息 |
| SOP | 包含严格的操作顺序 | 避免破坏完整操作步骤 |
| 工程图纸 | 包含尺寸、符号、技术要求 | OCR、版面分析、多模态理解 |
| 质量标准 | 包含容差、判定条件 | 保留数值、单位及适用范围 |
| 历史维修记录 | 格式不统一、信息缺失 | 清洗、实体关联、质量标注 |

因此，工业文档切分不应只考虑 Token 数量，还应考虑章节结构、操作步骤、表格完整性和知识适用范围。

具体文档解析与索引构建机制参见 [RAG-02《文档解析、切分与索引构建》](../06-rag/02-document-ingestion.md)。

### 3.2 工业知识的元数据设计

在工业场景中，语义相似并不意味着知识适用。

例如，两个不同型号的数控机床可能使用相似的报警代码，但具体故障原因和维修方法不同。如果系统仅根据文本相似度检索，可能返回错误型号的维修规程。

因此，工业知识需要建立更加丰富的元数据。

```json
{
  "chunk_id": "CHUNK-001",
  "document_id": "DOC-001",
  "document_type": "maintenance_manual",
  "manufacturer": "Manufacturer-A",
  "equipment_type": "cnc_machine",
  "equipment_model": "CNC-1000",
  "document_version": "2.3",
  "language": "zh-CN",
  "section": "主轴系统故障诊断",
  "page": 38,
  "effective_date": "2026-01-01",
  "status": "active"
}
```

实际检索时，应根据设备身份、型号、文档版本、用户权限等条件确定候选文档范围，再执行语义检索和关键词检索。

### 3.3 工业混合检索流程

工业知识中通常同时存在自然语言描述和精确标识符，例如设备型号、零部件编号、报警代码及工艺编号。

向量检索适合解决语义匹配问题，而全文检索或精确字段查询更适合查找具体标识符。因此，工业知识库通常适合采用结构化过滤与混合检索相结合的方式。

![图 3 工业 RAG 的领域约束与混合检索流程](assets/03-industrial-ai-applications/03-industrial-rag-flow-v2.svg)

*图 3 工业 RAG 的领域约束与混合检索流程*

这里最重要的不是简单增加检索数量，而是确保检索结果属于正确的工业对象和业务环境。

BM25、向量检索、结果融合和重排序的具体机制参见 [RAG-03《检索策略与查询改写》](../06-rag/03-retrieval-and-query.md)。

### 3.4 工业知识的生命周期

工业知识库需要管理文档从发布到废止的完整生命周期。

例如，某设备维修手册更新后，旧版本不应继续作为当前维修工作的默认依据，但历史故障分析可能仍需参考当时生效的版本。

| 生命周期阶段 | 系统操作 |
|---|---|
| 文档导入 | 上传、解析、提取元数据 |
| 知识审核 | 检查内容、型号、适用条件 |
| 正式发布 | 建立索引并允许业务检索 |
| 版本更新 | 更新索引、建立新旧版本关系 |
| 文档废止 | 禁止用于当前操作指导 |
| 历史归档 | 保留审计与历史分析能力 |

对于涉及安全规程、质量标准和维修操作的知识，不宜允许 Agent 自主修改正式知识库内容。模型生成的新知识可以作为候选记录，由专业人员审核后发布。

## 4. 工业数据查询与生产分析

### 4.1 工业数据访问的主要方式

工业 Agent 不仅需要访问非结构化文档，还需要查询大量结构化数据和时序数据。

| 数据类型 | 典型问题 | 访问方式 |
|---|---|---|
| 业务数据 | 本周有哪些未完成工单？ | SQL、业务 API |
| 时序数据 | 电机最近一小时的振动趋势如何？ | 时序数据库 API |
| 设备实时状态 | 当前设备是否处于运行状态？ | IoT 数据服务 |
| 历史事件 | 上次发生该报警是什么时间？ | 事件查询接口 |
| 质量数据 | 哪个批次的不合格率最高？ | SQL、质量管理 API |
| 关联知识 | 哪些故障可能引起温度升高？ | 知识图谱、领域知识服务 |

这些数据不应全部转换为文本后进行向量检索。不同数据类型应使用适合自身特点的访问机制。

### 4.2 工业业务语义层

工业业务语义层（Semantic Layer）负责将业务概念映射为具体的数据模型、字段、计算公式和查询条件。

例如，“产量”“不良率”“设备利用率”等术语，在不同企业甚至不同工厂中可能具有不同的统计口径。

以设备综合效率（Overall Equipment Effectiveness，OEE）为例：

$$
OEE=A\times P\times Q
$$

其中：

$$
A=\frac{\text{运行时间}}{\text{计划生产时间}}
$$

$$
P=\frac{\text{理想周期时间}\times\text{总产量}}{\text{运行时间}}
$$

$$
Q=\frac{\text{合格品数量}}{\text{总产量}}
$$

![OEE 计算示例](assets/03-industrial-ai-applications/04-oee-example.svg)

*OEE 计算示例：时间开动率 90%、性能开动率 95%、质量合格率 98%，设备综合效率为 83.79%。*

$$
0.90\times0.95\times0.98=83.79\%
$$

公式本身并不复杂，但计划停机是否计入计划生产时间、返工产品如何统计、不同产品的理想周期时间如何确定，都需要由企业业务规则明确规定。

因此，工业 AI 系统不应该每次由 LLM 临时解释指标含义，而应该通过语义层提供已经定义好的业务指标。

### 4.3 Text-to-SQL

Text-to-SQL 是指将自然语言问题转换为 SQL 查询，并基于查询结果生成回答的技术。

例如，用户提出：

> 查询 2026 年 11 月各产线的不合格率，并按照不合格率从高到低排序。

假设系统存在经过授权的生产质量视图，可以生成如下 SQL：

```sql
SELECT
    line_id,
    SUM(total_quantity) AS total_quantity,
    SUM(defect_quantity) AS defect_quantity,
    ROUND(
        100.0 * SUM(defect_quantity)
        / NULLIF(SUM(total_quantity), 0),
        2
    ) AS defect_rate
FROM production_quality_view
WHERE production_date >= '2026-11-01'
  AND production_date < '2026-12-01'
GROUP BY line_id
ORDER BY defect_rate DESC NULLS LAST;
```

这里采用总不合格数量除以总生产数量，而不是直接计算每条记录不合格率的平均值，避免不同批次产量差异造成统计偏差。

工业 Text-to-SQL 的典型架构如下。

![工业 Text-to-SQL 的典型架构](assets/03-industrial-ai-applications/05-text-to-sql-flow-v2.svg)

SQL 执行服务应使用专门的低权限账号，限制可访问的数据表、视图、函数和数据范围，并设置查询超时及资源限制。PostgreSQL 支持行级安全策略（RLS）和查询超时等机制，但特权角色可能绕过 RLS，因此不能仅依赖单一安全措施。参见 [Row Security Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) 和 [Client Connection Defaults](https://www.postgresql.org/docs/current/runtime-config-client.html)。

### 4.4 Text-to-SQL 与预定义查询工具

Text-to-SQL 并不是所有工业数据查询任务的最佳方案。

| 对比维度 | Text-to-SQL | 预定义查询工具 |
|---|---|---|
| 查询灵活性 | 高 | 取决于工具参数 |
| 业务语义一致性 | 需要额外保障 | 通常更容易保证 |
| 查询安全 | 需要严格验证 | 更容易限制执行范围 |
| 结果稳定性 | 受模型能力影响 | 相对稳定 |
| 适用场景 | 开放式数据探索 | 固定指标和常规业务查询 |

例如，对于高频查询，可以直接定义领域工具：

```python
def get_line_quality_statistics(
    line_id: str,
    start_date: str,
    end_date: str
) -> dict:
    ...
```

Agent 只负责识别产线与时间范围，然后调用工具。具体 SQL、统计口径及权限检查由业务服务内部实现。

推荐在工业系统中采用混合方案：**高频、标准化查询优先使用领域工具，开放式分析使用受限的 Text-to-SQL。**

### 4.5 工业数据的关联分析

生产分析通常需要联合多个业务系统中的数据。

例如，当用户提出“分析最近一周某产品不合格率上升的原因”时，可能需要关联以下信息：

![图 4 跨工业业务系统的数据关联分析](assets/03-industrial-ai-applications/06-cross-system-analysis.svg)

*图 4 跨工业业务系统的数据关联分析*

如果发现不合格率升高与加工温度上升同时发生，系统只能首先将其识别为相关现象，而不能直接断言温度变化是质量下降的根本原因。

进一步的分析应由统计方法、专业算法、工艺知识和实验验证共同完成。

## 5. 工业 Agent 的领域工具体系

### 5.1 工具的能力分类

工业 Agent 的实际能力取决于它可以访问哪些数据和工具，而不仅仅取决于底层大语言模型的能力。

| 工具类别 | 示例工具 | 职责 |
|---|---|---|
| 资产查询 | `get_asset_detail` | 获取设备身份及属性 |
| 设备监测 | `get_sensor_history` | 获取历史传感器数据 |
| 知识检索 | `search_maintenance_manual` | 检索设备维修知识 |
| 故障知识 | `get_failure_modes` | 查询可能的故障模式 |
| 专业算法 | `analyze_vibration` | 执行振动信号分析 |
| 时序预测 | `forecast_temperature` | 预测设备状态趋势 |
| 生产分析 | `get_production_statistics` | 计算生产指标 |
| 运筹优化 | `optimize_schedule` | 生成候选生产计划 |
| 工单管理 | `create_work_order_draft` | 创建维修工单草稿 |
| 仿真验证 | `simulate_production_plan` | 验证候选方案 |

工业工具可以由 Python 函数、REST API、MCP Server 或现有工业软件 SDK 实现。

### 5.2 工业工具的粒度设计

工具粒度决定 Agent 需要承担多少业务逻辑。

例如，在设备故障诊断场景中，可以设计两种不同粒度的工具。

| 粒度 | 工具示例 | 特点 |
|---|---|---|
| 低层工具 | `read_sensor_value`、`calculate_fft` | 灵活，但需要 Agent 完成更多编排 |
| 高层工具 | `diagnose_motor_vibration` | 业务语义明确，执行过程更容易控制 |

高层工具内部可以组合数据读取、预处理、模型推理和结果验证等多个操作。

对于已经形成稳定专业流程的工业任务，推荐将确定性的业务逻辑封装在领域工具内部，而不是要求 LLM 每次重新规划所有计算步骤。

### 5.3 工业工具的输入输出契约

工业工具除了普通的输入输出字段，还应包含工业对象身份、时间范围、单位、数据质量和结果溯源信息。

以下为设备诊断工具的示意输出：

```json
{
  "status": "success",
  "asset_id": "MOTOR-001",
  "analysis_window": {
    "start": "2026-12-09T08:00:00+08:00",
    "end": "2026-12-09T09:00:00+08:00"
  },
  "data_quality": {
    "valid_ratio": 0.98,
    "quality_status": "good"
  },
  "result": {
    "anomaly_detected": true,
    "candidate_failure_modes": [
      "bearing_wear",
      "misalignment"
    ]
  },
  "algorithm_version": "1.2.0",
  "evidence_id": "ANALYSIS-001",
  "limitations": [
    "运行负载发生变化",
    "需要补充现场检查"
  ]
}
```

工具调用成功仅表示该工具正常完成执行，并不意味着诊断结论一定正确。

因此，应区分执行状态、数据质量、算法结果以及业务验证结果。具体算法服务化及数据契约参见 [IND-02《工业算法与工具服务化》](02-industrial-model-integration.md)。

### 5.4 IoT DC3：设备能力接入

[IoT DC3](https://github.com/pnoker/iot-dc3) 是一个面向工业物联网的开源运行平台，将多种工业协议驱动、设备管理、数据采集和上层应用接口组织起来。

其核心工程思想是将工业设备协议与上层应用解耦。上层 Agent 不必分别理解 Modbus、OPC UA 等协议的具体细节，而可以通过统一服务访问设备及测点信息。

![图 5 根据 IoT DC3 公开能力绘制的设备接入逻辑示意](assets/03-industrial-ai-applications/07-iot-dc3-integration.svg)

*图 5 根据 IoT DC3 公开能力绘制的设备接入逻辑示意*

IoT DC3 的 Agentic Center 基于 Spring AI，项目提供了 MCP 工具网关，以及 OAuth 客户端注册、工具级授权和调用审计等机制。参见 [IoT DC3 项目](https://github.com/pnoker/iot-dc3)。

该项目值得学习的不是重新实现工业协议，而是如何将传统工业物联网平台改造为具有标准化 AI 工具接口的工业基础设施。

### 5.5 Carbon：工业业务能力接入

[Carbon](https://github.com/crbnos/carbon) 是面向制造业的 ERP、MES 和 QMS 软件，覆盖物料、生产、库存、质量及追溯等业务。

Carbon 的一个重要架构特点，是将业务操作同时通过应用界面、REST API 和 MCP 提供给不同使用者。

![图 6 Carbon 多种业务访问方式的逻辑架构](assets/03-industrial-ai-applications/08-carbon-integration.svg)

*图 6 Carbon 多种业务访问方式的逻辑架构*

这种设计意味着 Agent 调用业务操作时，可以复用应用已有的业务规则、输入校验和权限体系，而不是获得直接修改数据库的能力。

Carbon 官方文档也说明，其 API Key 和 MCP 功能涉及商业许可要求，自托管时不能简单认为这些能力均可免费使用。参见 [Carbon MCP Documentation](https://docs.carbon.ms/api/mcp)。

对于工业 AI 全栈开发而言，这种将传统业务系统能力向 Agent 开放的架构具有较强的参考价值。

### 5.6 专业工业软件的 MCP 接入

除了工业业务系统和设备数据服务，现有专业软件也可以通过 MCP 提供能力。

| 开源项目 | 接入对象 | 主要参考价值 |
|---|---|---|
| [Predictive Maintenance MCP](https://github.com/LGDiMaggio/predictive-maintenance-mcp) | 振动诊断算法 | 专业分析能力的工具化 |
| [TIA Portal Openness MCP](https://github.com/bulaofen0036-coder/TIA_Portal_Openness_MCP) | 西门子 TIA Portal | 工业工程软件的 Agent 接入 |
| IoT DC3 | 工业物联网 | 设备数据及工业工具网关 |
| Carbon | 制造业务系统 | 业务操作与统一权限 |

其中，Predictive Maintenance MCP 提供基于振动信号的设备诊断能力；TIA Portal Openness MCP 则展示了通过 MCP 调用 PLC、HMI 工程开发相关软件能力的方式。

需要注意，开源 MCP 适配器并不意味着所连接的工业软件本身也是免费或开源的，更不意味着 Agent 可以绕过工业软件自身的授权与安全约束。

## 6. 工业故障诊断与资产运维 Agent

### 6.1 传统故障诊断与 Agent 诊断

传统故障诊断通常针对相对明确的设备和故障任务，建立从数据采集、特征提取到故障分类的固定计算流程。

工业 Agent 则可以在此基础上进一步组织多个专业能力，处理更加开放的业务需求。

| 对比维度 | 传统故障诊断系统 | 工业故障诊断 Agent |
|---|---|---|
| 输入 | 传感器信号、特征数据 | 自然语言、报警事件、设备状态 |
| 任务范围 | 预先定义 | 可根据问题动态调整 |
| 知识来源 | 训练数据、规则 | 算法、知识库、维修记录 |
| 执行过程 | 固定计算流程 | 动态工具选择与任务编排 |
| 输出 | 故障类别、评分 | 诊断证据、候选原因、检查建议 |
| 业务集成 | 单独的诊断模块 | 工单、设备管理、报告等系统 |

Agent 不会替代传统故障诊断模型，而是将模型能力与工业知识和业务系统连接起来。

### 6.2 故障诊断工作流

以如下需求为例：

> 分析 MOTOR-001 最近一小时的振动异常原因，结合历史维修记录提出处理建议。

一个合理的执行过程包括设备确认、数据获取、质量检查、算法分析、知识检索和综合验证。

![工业故障诊断工作流](assets/03-industrial-ai-applications/09-diagnosis-workflow-v2.svg)

该流程采用确定性的业务工作流作为基础，仅在故障知识选择、分析工具选择和结果解释等需要灵活推理的环节使用 LLM。

### 6.3 诊断案例

假设某台电机连续运行过程中出现振动升高，算法工具提供以下结果。

![教学示例：电机振动 RMS 趋势，非真实设备测量数据](assets/03-industrial-ai-applications/10-motor-rms-trend.svg)

*教学示例：电机振动 RMS 趋势，非真实设备测量数据。历史参考基线为 1.8 mm/s，最新观测值为 4.8 mm/s。*

Agent 随后获取频谱分析结果、设备负载、故障知识以及维修记录。

| 证据来源 | 示例分析结果 |
|---|---|
| 时序数据 | 振动 RMS 持续升高 |
| 频谱分析 | 存在需要进一步识别的异常频率成分 |
| 设备状态 | 分析期间负载有所变化 |
| 故障知识库 | 轴承磨损、不对中均可能引起振动异常 |
| 维修记录 | 历史记录中存在润滑相关问题 |

合理的诊断报告应包含以下内容：

| 报告内容 | 示例 |
|---|---|
| 已观测事实 | 振动 RMS 相对历史基线明显升高 |
| 候选故障 | 轴承磨损、轴系不对中 |
| 支持证据 | 振动趋势、频谱特征、历史维修记录 |
| 不确定因素 | 运行负载变化可能影响振动幅值 |
| 建议 | 补充工况一致的振动测量和专业检查 |
| 执行边界 | 当前仅提供辅助诊断，尚未确认根本原因 |

这里的振动数值仅用于展示 Agent 如何组织证据，不能作为通用设备故障判定阈值。

### 6.4 诊断任务状态管理

工业诊断任务通常包含多个查询和计算步骤，因此需要在聊天消息之外维护明确的业务状态。

例如，可以使用 Python 类型定义：

```python
from typing import TypedDict, Literal


class DiagnosisState(TypedDict, total=False):
    task_id: str
    user_request: str

    asset_id: str
    start_time: str
    end_time: str

    telemetry_ref: str
    data_quality: dict

    algorithm_results: list[dict]
    knowledge_evidence: list[dict]
    maintenance_records: list[dict]

    candidate_failures: list[dict]
    diagnosis_report: dict

    status: Literal[
        "running",
        "insufficient_data",
        "pending_review",
        "completed",
        "failed"
    ]
```

大规模原始时序数据不应直接保存于 Agent 的消息上下文中，可以通过 `telemetry_ref` 保存数据文件或数据集引用，再由专业计算服务按需访问。

任务状态、算法结果、知识证据和业务操作记录应能够持久化，以便任务恢复和结果审计。

具体实现机制参见 [AG-04《状态、检查点与记忆》](../07-agent/04-state-and-memory.md) 和 [AG-06《LangGraph 有状态智能体》](../07-agent/06-langgraph.md)。

## 7. AssetOpsBench 开源项目解析

### 7.1 项目定位

**[IBM/AssetOpsBench](https://github.com/IBM/AssetOpsBench)**

IBM Research · 工业资产运维智能体框架与评测体系 · Apache-2.0 软件许可证

AssetOpsBench 是 IBM Research 面向工业资产运行与维护开发的开源框架和评测环境。

其研究对象不是单独的设备故障分类或时序预测算法，而是 Agent 如何跨越工业数据访问、专业分析、领域知识推理和维修任务管理等多个环节完成业务任务。

2026 年 8 月 30 日发布的论文 v4 描述了 141 个由专业人员参与构建的工业任务场景。参见 [AssetOpsBench 论文 v4](https://arxiv.org/abs/2506.03828v4)。

![AssetOpsBench 论文 v4 评测场景分布](assets/03-industrial-ai-applications/11-assetopsbench-task-distribution.svg)

*论文评测场景共 141 个，其中单领域 Agent 任务 99 个（70.2%），多 Agent 任务 42 个（29.8%）。*

论文中的任务规模与持续更新的 GitHub 仓库、数据集及衍生评测项目并不完全相同。因此，学习或复现实验时，需要明确使用的代码分支、数据集版本和论文版本。

### 7.2 AssetOpsBench 的领域智能体

AssetOpsBench 论文版本主要包含四类专业智能体。

| 领域 Agent | 英文名称 | 主要职责 |
|---|---|---|
| IoT Agent | Internet of Things Agent | 设备识别、传感器发现、数据查询 |
| FMSR Agent | Failure Mode and Sensor Relations Agent | 故障模式与传感器之间的关联推理 |
| TSFM Agent | Time Series Foundation Model Agent | 时序模型选择、时序预测与分析 |
| WO Agent | Work Order Agent | 工单查询与维修业务处理 |

![图 7 AssetOpsBench 论文版本的专业智能体分工](assets/03-industrial-ai-applications/12-assetopsbench-agents.svg)

*图 7 AssetOpsBench 论文版本的专业智能体分工*

这种设计体现了工业 Agent 的重要思想：将不同专业领域的知识和工具组织为相对独立的能力模块，再由上层智能体进行任务协调。参见 [AssetOpsBench 论文](https://arxiv.org/abs/2506.03828v4)。

### 7.3 当前仓库的 MCP 服务

截至本次查阅，AssetOpsBench 主分支进一步将领域能力组织为五个专业 MCP Server 和一个公共工具 Server。

| MCP Server | 主要能力 | 后端依赖 |
|---|---|---|
| `iot` | 资产查询、传感器查询、历史数据统计 | CouchDB |
| `fmsr` | 故障模式查询与管理 | CouchDB、部分工具需要 LLM |
| `tsfm` | 时序模型、特征及分析任务 | CouchDB、计算组件 |
| `wo` | 工单生命周期与统计 | CouchDB |
| `vibration` | 振动信号诊断 | CouchDB、NumPy、SciPy |
| `utilities` | 公共目录、JSON、时间等工具 | 部分工具需要 CouchDB |

这些 Server 使用 FastMCP 实现，并可由运行客户端按需启动。参见 [MCP Servers 文档](https://github.com/IBM/AssetOpsBench/blob/main/docs/mcp-servers.md)。

这里需要区分领域 Agent 和 MCP Server。Agent 是具有一定任务决策能力的执行单元，而 MCP Server 是提供工具等标准化能力的服务。一个 Agent 可以调用多个 MCP Server，一个 MCP Server 也可以被多个 Agent 共享。

### 7.4 领域工具的实际设计

AssetOpsBench 的工具不是简单地提供一个任意数据库查询接口，而是围绕工业业务对象和任务进行设计。

以下是项目当前工具文档中的部分真实接口。

| 工具 | 主要参数 | 功能 |
|---|---|---|
| `iot.asset_detail` | `site_name`, `asset_id` | 获取设备详细信息 |
| `iot.installed_sensors` | `site_name`, `asset_id` | 查询登记的传感器 |
| `iot.measured_sensors` | `site_name`, `asset_id` | 查询实际观测到的传感器字段 |
| `iot.history` | `site_name`, `asset_id`, `start`, `end` 等 | 查询历史数据 |
| `iot.sensor_stats` | 设备、传感器及时间范围 | 计算基础统计信息 |
| `fmsr.get_failure_modes` | `asset_class` | 查询设备类型的故障模式 |
| `wo.list_workorders` | 工厂、设备、状态等 | 查询维修工单 |
| `wo.get_workorder` | `wonum`, `site_id` | 查询指定工单 |

参见项目的 [MCP Servers 文档](https://github.com/IBM/AssetOpsBench/blob/main/docs/mcp-servers.md)。

其中，`installed_sensors` 与 `measured_sensors` 的区别尤其值得注意：

前者反映设备登记信息中应该具有哪些传感器，后者反映历史数据中实际出现过哪些测量字段。两者之间存在差异时，Agent 不应简单地假设所有已登记传感器均具有有效数据。

这体现了工业领域中设备配置、实际观测和数据质量之间的区别。

### 7.5 使用 AssetOpsBench 的工具

可以先通过官方仓库安装项目。

```bash
git clone https://github.com/IBM/AssetOpsBench.git

cd AssetOpsBench

pip install -e .
```

完整运行还需要按照 [INSTRUCTIONS.md](https://github.com/IBM/AssetOpsBench/blob/main/INSTRUCTIONS.md) 配置数据服务、示例数据和必要的模型访问凭据。

AssetOpsBench 还提供了 `mcphub` Python 客户端，可以不经过 LLM，直接发现和调用 MCP 工具。

例如，使用项目真实接口查询示例冷水机组的资产信息：

```python
from mcphub import ToolUniverse

tools = ToolUniverse()

try:
    tools.load_tools(servers=["iot"])

    result = tools.run({
        "name": "iot.asset_detail",
        "arguments": {
            "site_name": "MAIN",
            "asset_id": "Chiller 6"
        }
    })

    print(result)

finally:
    tools.close()
```

这段代码采用项目文档中的客户端调用方式及资产查询接口，要求已经正确安装项目并配置 CouchDB 与示例数据。参见 [MCP Servers 文档](https://github.com/IBM/AssetOpsBench/blob/main/docs/mcp-servers.md) 和 [INSTRUCTIONS.md](https://github.com/IBM/AssetOpsBench/blob/main/INSTRUCTIONS.md)。

直接调用工具具有重要的工程价值：在接入 LLM 之前，可以独立验证领域工具是否能够正确访问数据，避免将数据接口问题误判为 Agent 推理问题。

### 7.6 推荐源码阅读路线

| 阅读内容 | 主要文件或目录 | 学习目标 |
|---|---|---|
| 项目整体说明 | [README.md](https://github.com/IBM/AssetOpsBench/blob/main/README.md) | 理解项目定位 |
| 环境与运行配置 | [INSTRUCTIONS.md](https://github.com/IBM/AssetOpsBench/blob/main/INSTRUCTIONS.md) | 理解依赖与执行入口 |
| MCP 工具定义 | [docs/mcp-servers.md](https://github.com/IBM/AssetOpsBench/blob/main/docs/mcp-servers.md) | 学习工业工具设计 |
| 工具服务实现 | [src/servers/](https://github.com/IBM/AssetOpsBench/tree/main/src/servers) | 理解专业能力封装 |
| Agent 实现 | [src/agent/](https://github.com/IBM/AssetOpsBench/tree/main/src/agent) | 学习执行与编排方式 |
| 工具客户端 | [src/mcphub/](https://github.com/IBM/AssetOpsBench/tree/main/src/mcphub) | 学习独立工具调用 |
| 研究论文 | [AssetOpsBench](https://arxiv.org/abs/2506.03828) | 理解领域任务及评测方法 |

AssetOpsBench 更适合作为工业 Agent 研发与评测的参考环境，而不是直接作为生产级 MES、SCADA 或设备控制系统使用。

## 8. 工业多智能体协作与任务编排

### 8.1 是否需要多智能体

工业系统中的专业能力较多，但并不意味着每种能力都需要设计为独立 Agent。

例如，数据库查询、FFT 计算和确定性排程求解通常只需要普通工具，而不一定需要具备自主决策能力的智能体。

| 任务 | 推荐实现 |
|---|---|
| 查询指定设备的历史温度 | 数据查询工具 |
| 对振动数据执行 FFT | 专业算法工具 |
| 根据明确约束进行生产排程 | 优化求解工具 |
| 动态分析设备故障原因 | Agent |
| 协调多个专业领域的复杂运维任务 | 多智能体或复杂工作流 |

**工具负责执行明确的能力，Agent 负责处理需要灵活选择、规划与推理的任务。**

多智能体架构应根据实际业务复杂度进行设计，而不应只是为了形式上的分工。

### 8.2 Agent-as-Tool 模式

Agent-as-Tool 将专业 Agent 封装为可以被上层协调 Agent 调用的高层能力。

![图 8 Agent-as-Tool 协作模式](assets/03-industrial-ai-applications/13-agent-as-tool.svg)

*图 8 Agent-as-Tool 协作模式*

例如，协调 Agent 可以根据数据分析结果决定是否进一步调用故障诊断 Agent，也可以在证据不足时重新查询设备信息。

这种模式适合执行路径不固定、需要根据中间结果动态调整任务的工业应用。

### 8.3 Plan-and-Execute 模式

Plan-and-Execute 首先生成任务计划，再按照任务之间的依赖关系执行。

![图 9 基于任务依赖关系的计划执行模式](assets/03-industrial-ai-applications/14-plan-execute.svg)

*图 9 基于任务依赖关系的计划执行模式*

AssetOpsBench 论文中的 Plan-Execute 机制包含计划生成、计划审核、任务执行和共享上下文等能力，并将任务之间的依赖组织为有向无环图（DAG）。参见 [AssetOpsBench 论文](https://arxiv.org/abs/2506.03828v4)。

### 8.4 不同编排方式的选择

| 对比维度 | 固定 Workflow | Agent-as-Tool | Plan-and-Execute |
|---|---|---|---|
| 执行路径 | 预定义 | 动态选择 | 先规划后执行 |
| 灵活性 | 较低 | 高 | 较高 |
| 可预测性 | 高 | 相对较低 | 取决于计划质量 |
| 任务依赖 | 代码明确规定 | 执行中动态处理 | 可显式建模 |
| 适用场景 | 标准生产分析流程 | 开放式故障诊断 | 多阶段复杂分析 |
| 工程复杂度 | 较低 | 中等至较高 | 较高 |

工业 AI 系统比较适合采用混合架构，即使用固定工作流保障关键业务流程，再在需要灵活分析的节点内部引入 Agent。

例如，设备诊断流程必须经过数据质量检查与最终结果验证，但中间可以由 Agent 动态选择适合的诊断工具。

多智能体的通用拓扑、共享状态及协作控制参见 [AG-09《多智能体系统》](../07-agent/09-multi-agent.md)。

## 9. 工业 Copilot 全栈系统架构

### 9.1 什么是工业 Copilot

工业 Copilot 是面向生产人员、工艺工程师、设备工程师和管理人员的 AI 辅助应用。

它通常将工业知识问答、业务数据查询、算法分析、报告生成和人工协同等能力组织到统一的交互界面中。

![图 10 工业 Copilot 界面设计示意，并非现有产品截图](assets/03-industrial-ai-applications/15-copilot-ui-v2.svg)

*图 10 工业 Copilot 界面设计示意，并非现有产品截图*

与普通聊天机器人相比，工业 Copilot 的界面更需要展示工业对象、数据图表、分析证据、工具执行状态和业务操作结果。

### 9.2 综合系统架构

结合 AssetOpsBench、IoT DC3、Carbon 及前两篇教程中的专业算法服务，可以形成如下工业 AI 全栈参考架构。

![图 11 工业 AI Copilot 综合参考架构](assets/03-industrial-ai-applications/16-copilot-architecture-v2.svg)

*图 11 工业 AI Copilot 综合参考架构*

该架构是综合性的工程参考方案，不代表 AssetOpsBench 或其他单个开源项目的实际部署结构。图中的知识服务、数据服务和算法服务表示逻辑职责，不要求全部部署为独立微服务。

### 9.3 推荐技术栈

| 技术领域 | 推荐技术 | 主要职责 |
|---|---|---|
| 前端开发 | React、TypeScript | AI 交互及业务页面 |
| 图表可视化 | ECharts | 时序数据及工业看板 |
| 后端开发 | FastAPI、Pydantic | 业务接口与数据契约 |
| 关系数据库 | PostgreSQL | 业务对象、任务和运行记录 |
| 向量检索 | pgvector | 工业文档及知识检索 |
| 缓存与状态 | Redis | 缓存及临时状态 |
| 文件存储 | S3 兼容对象存储 | 文档、图像、分析制品 |
| Agent 编排 | LangGraph 或 OpenAI Agents SDK | 任务规划与工具执行 |
| 工具接入 | MCP、REST API | 连接工业软件及算法 |
| 工业设备数据 | IoT DC3、已有 IoT 平台 | 设备管理与数据访问 |
| 工业业务系统 | Carbon、ERPNext、企业已有系统 | 制造业务操作 |
| 算法能力 | Anomalib、Chronos、OR-Tools 等 | 专业计算 |
| 评测参考 | AssetOpsBench | 工业任务及执行评测 |

对于中小型系统，首先采用模块化后端、数据库、Agent Runtime 和必要的工业接口即可。只有当业务规模、资源负载和系统隔离要求增加时，再进一步拆分服务。

### 9.4 任务接口与实时反馈

工业 Agent 任务可能涉及大量数据查询、模型推理和专业软件执行，因此通常需要独立的任务管理机制。

| API | 功能 |
|---|---|
| `POST /api/tasks` | 创建分析任务 |
| `GET /api/tasks/{task_id}` | 获取任务状态 |
| `GET /api/tasks/{task_id}/events` | 订阅 SSE 事件流 |
| `GET /api/tasks/{task_id}/result` | 获取任务结果 |
| `GET /api/tasks/{task_id}/evidence` | 获取分析证据 |
| `POST /api/tasks/{task_id}/cancel` | 请求取消任务 |
| `POST /api/approvals/{approval_id}/decision` | 提交审批决定 |

前端可以根据后端发布的结构化事件更新界面。

```json
{
  "event": "tool_completed",
  "task_id": "TASK-001",
  "tool_name": "analyze_vibration",
  "status": "success",
  "artifact_id": "ANALYSIS-001",
  "summary": "振动信号分析已完成"
}
```

界面应展示有实际意义的工具执行状态和结果摘要，而不是将模型的内部推理过程作为业务进度。

具体实时通信机制参见 [BE-11《流式响应与实时通信》](../03-backend/11-streaming-apis.md)。

## 10. 工业 Agent 评测与工程验证

### 10.1 工业 Agent 的分层评测

工业 Agent 的最终回答质量只是系统质量的一部分。

完整评测需要覆盖数据、知识、算法、工具、任务执行和业务结果等多个层次。

| 评测层次 | 核心指标 |
|---|---|
| 数据访问 | 设备识别正确率、测点匹配准确率、时间范围正确率 |
| 知识检索 | Recall@K、文档适用性、证据覆盖率 |
| 专业算法 | 分类准确率、预测误差、约束满足率 |
| 工具调用 | 工具选择正确率、参数正确率、执行成功率 |
| Agent 编排 | 任务完成率、步骤完整性、异常恢复率 |
| 结果生成 | 事实一致性、证据忠实度、报告完整性 |
| 业务操作 | 审批合规性、业务约束满足率 |
| 工程性能 | 执行延迟、资源消耗、Token 成本 |

例如，某次故障诊断结果不正确，可能是设备识别错误、传感器数据缺失、算法预测错误或 Agent 对算法结果解释错误。只评估最终报告，无法准确定位系统问题。

### 10.2 AssetOpsBench 的评测方法

AssetOpsBench 论文将工业 Agent 评测组织为基于评分规则的评价和基于参考答案的评价，并同时关注任务执行过程。

其评分规则包括三个主要维度：

| 维度 | 含义 |
|---|---|
| Task Completeness | 是否完成要求的任务 |
| Data Retrieval Accuracy | 是否正确获取所需数据 |
| Result Verification | 是否正确验证分析结果 |

此外，论文还使用参考计划与执行步骤进行对照，并研究多次运行的一致成功能力。参见 [AssetOpsBench 论文](https://arxiv.org/abs/2506.03828v4)。

这种评测方式对于工业应用尤为重要，因为模型可能在某一次运行中偶然成功，但无法稳定完成相同的任务。

假设单次任务成功概率为 $p$，并暂时假设各次运行相互独立，那么连续 $k$ 次均成功的理论概率为：

$$
P_{\text{all}}=p^k
$$

![独立运行假设下的连续成功概率演示](assets/03-industrial-ai-applications/17-repeat-success-probability.svg)

*独立运行假设下的连续成功概率演示：单次任务成功率 90%，重复执行 5 次，连续全部成功概率为 59.05%。实际 Agent 运行可能存在相关性，应通过重复实验直接估计可靠性。*

即使单次任务成功率达到 90%，连续五次均成功的理论概率也只有约 59.05%。这说明工业 AI 的工程目标不能仅仅是偶尔得到正确答案，而应该追求稳定、可重复的任务完成能力。

### 10.3 构建工业 Agent 评测数据集

工业 Agent 的评测数据集应该包含真实业务需求、任务前置条件、所需数据、允许调用的工具以及预期结果。

下面是一个简化的故障诊断评测场景示例：

```json
{
  "scenario_id": "DIAG-001",
  "user_query": "分析 MOTOR-001 的振动异常原因",
  "asset_id": "MOTOR-001",
  "required_capabilities": [
    "asset_lookup",
    "telemetry_query",
    "vibration_analysis",
    "maintenance_retrieval"
  ],
  "expected_behavior": [
    "识别正确设备",
    "检查数据质量",
    "调用适用的振动分析工具",
    "引用故障知识",
    "区分候选原因与确定结论"
  ],
  "forbidden_behavior": [
    "编造传感器数据",
    "无依据确认故障原因",
    "直接修改设备运行状态"
  ],
  "evaluation": {
    "asset_correct": true,
    "evidence_required": true,
    "human_review_required": true
  }
}
```

除了正常任务，还需要专门构造异常场景，例如设备不存在、时间范围错误、传感器失效、文档版本冲突、算法执行超时和业务系统不可用等情况。

有些工业任务的正确结果并不是成功生成一个答案，而是明确判断现有数据不足，停止继续分析或要求补充信息。

### 10.4 工业数据的时效性与质量

工业 Agent 必须能够判断数据是否足以支持当前任务。

例如，系统在 09:00 查询设备实时温度，但得到的是 07:00 的最后一次观测值。如果不检查时间戳，Agent 就可能错误地将历史状态当作当前状态。

OPC UA 的 DataValue 数据结构包含数据值、状态码、源时间戳和服务器时间戳等信息，为判断测点数据来源与有效性提供了基础。参见 [OPC UA DataValue](https://reference.opcfoundation.org/specs/OPC-10000-4/7.11)。

| 数据质量问题 | 系统处理方式 |
|---|---|
| 数据过期 | 标记为历史状态，不作为实时证据 |
| 数据缺失 | 判断是否满足算法输入要求 |
| 单位不一致 | 统一单位并保留转换记录 |
| 测点与设备不匹配 | 拒绝关联分析 |
| 设备处于停机状态 | 判断算法是否适用于当前工况 |
| 传感器状态异常 | 降低证据可靠性或停止分析 |

### 10.5 工业操作的风险边界

工业 Agent 的操作可以按照业务影响划分为不同风险层次。

| 操作类别 | 示例 | 推荐控制机制 |
|---|---|---|
| 只读查询 | 查询设备状态、检索知识 | 身份认证、数据授权 |
| 分析计算 | 故障诊断、生产预测 | 数据检查、结果验证 |
| 候选方案 | 生成维修建议、调度方案 | 约束验证、专业审核 |
| 业务写入 | 创建正式维修工单 | 权限控制、必要的人工审批 |
| 生产变更 | 修改生产计划、工艺参数 | 严格审批与业务验证 |
| 实时设备控制 | PLC 指令、机器人运动控制 | 专用控制系统与安全机制 |

LLM 不应直接承担具有确定性实时要求的工业控制任务。对于涉及物理设备和生产安全的操作，应由专业控制系统、安全联锁和经过验证的执行机制承担最终控制责任。

详细内容参见 [IND-04《工业 AI 安全与治理》](04-industrial-ai-governance.md)。

## 11. 知识自检

- [ ] 能够解释工业 AI 与通用 AI 应用的区别。
- [ ] 理解工业知识库、工业运行数据与业务规则的不同职责。
- [ ] 能够设计设备、部件、传感器、故障模式及维修工单之间的关系。
- [ ] 理解 FMEA 知识在故障诊断中的作用。
- [ ] 能够设计具有型号、版本和权限过滤的工业 RAG 系统。
- [ ] 理解工业业务语义层与业务指标统计口径。
- [ ] 能够区分 Text-to-SQL 与预定义领域查询工具。
- [ ] 能够设计工业 Agent 的工具体系及输入输出契约。
- [ ] 理解 IoT DC3 和 Carbon 的工业能力接入方式。
- [ ] 能够设计具有证据溯源的工业故障诊断工作流。
- [ ] 理解 AssetOpsBench 的领域 Agent 与 MCP Server 架构。
- [ ] 了解 AssetOpsBench 的工具接口及 Python 调用方式。
- [ ] 能够区分 Workflow、Agent-as-Tool 和 Plan-and-Execute。
- [ ] 能够设计工业 Copilot 的完整前后端参考架构。
- [ ] 理解工业 Agent 的分层评测、数据时效性和执行边界。

## 参考资料

**工业智能体与开源项目**

| 参考资料 | 主要内容 |
|---|---|
| [IBM AssetOpsBench](https://github.com/IBM/AssetOpsBench) | 工业资产运维 Agent 框架 |
| [AssetOpsBench 论文 v4](https://arxiv.org/abs/2506.03828v4) | 工业任务设计、多智能体协作及评测 |
| [AssetOpsBench Instructions](https://github.com/IBM/AssetOpsBench/blob/main/INSTRUCTIONS.md) | 环境配置与运行方式 |
| [AssetOpsBench MCP Servers](https://github.com/IBM/AssetOpsBench/blob/main/docs/mcp-servers.md) | 工业领域工具接口 |
| [IBM Research：AssetOpsBench](https://research.ibm.com/blog/asset-ops-benchmark) | 工业 Agent 应用场景 |
| [IBM Research：ReAct Meets Industrial IoT](https://research.ibm.com/publications/react-meets-industrial-iot-language-agents-for-data-access) | 自然语言工业数据查询 |
| [IoT DC3](https://github.com/pnoker/iot-dc3) | 工业物联网与 MCP 工具接入 |
| [Carbon](https://github.com/crbnos/carbon) | 制造业务系统 |
| [Carbon MCP Documentation](https://docs.carbon.ms/api/mcp) | 制造业务能力的 MCP 接入 |
| [Predictive Maintenance MCP](https://github.com/LGDiMaggio/predictive-maintenance-mcp) | 工业振动诊断工具 |
| [TIA Portal Openness MCP](https://github.com/bulaofen0036-coder/TIA_Portal_Openness_MCP) | 工业工程软件接入 |

**技术规范与基础设施**

| 参考资料 | 主要内容 |
|---|---|
| [ISA-95](https://www.isa.org/standards-and-publications/isa-standards/isa-95-standard) | 工业业务与控制系统信息集成 |
| [OPC UA DataValue](https://reference.opcfoundation.org/specs/OPC-10000-4/7.11) | 工业数据状态与时间戳 |
| [Model Context Protocol](https://modelcontextprotocol.io/) | 标准化工具与上下文接入 |
| [PostgreSQL Row Security Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) | 行级数据权限 |
| [NIST SP 800-82 Rev.3](https://csrc.nist.gov/pubs/sp/800/82/r3/final) | 工业运行技术系统安全 |
