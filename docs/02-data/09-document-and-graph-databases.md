---
doc_id: DB-08
read_date: null
is_read: false
mastery: null
---

# 文档数据库与图数据库

- **教程 ID：** DB-09
- **所属模块：** 数据库与数据存储（`02-data`）
- **学习优先级：** P2（拓展）
- **前置知识：** [DB-01《关系数据建模》](01-relational-data-modeling.md)、[DB-03《数据库索引与查询优化》](03-indexes-and-query-optimization.md)
- **官方资料查阅日期：** 2026-12-01
- **最后更新日期：** 2026-12-01

## 1. 学习目标与适用范围

在 AI 全栈开发中，PostgreSQL、Redis 和 pgvector 能够满足大多数应用的数据存储、缓存与检索需求。

但在某些业务场景中，关系数据库并不一定是最自然的数据组织方式。例如：

- 不同模型供应商返回的结果具有不同的数据结构。
- 不同类型的 Agent 任务具有不同的执行参数和结果。
- 企业知识库需要表达设备、零部件、故障、工艺之间的复杂关系。
- 应用需要查询多个实体之间的间接关联及依赖路径。

文档数据库（Document Database）和图数据库（Graph Database）分别为这些问题提供了不同的数据建模方式。

本篇以 MongoDB 和 Neo4j 为代表，重点掌握：

- 文档数据库与图数据库的基本数据模型。
- MongoDB 的嵌入式建模、引用建模及基本查询。
- Neo4j 的属性图模型、Cypher 查询语言及关系遍历。
- 两种数据库与 Python 后端的集成方式。
- 在 AI、Agent 和工业知识管理中的应用。
- 与 PostgreSQL 等关系数据库之间的选型权衡。

本篇属于拓展知识，不要求掌握两种数据库的完整产品 API、分布式集群运维或底层存储引擎实现。GraphRAG 架构归 [RAG-07《高级 RAG 架构》](../06-rag/07-advanced-rag.md)。

## 2. NoSQL 数据库概述

### 2.1 什么是 NoSQL

NoSQL（Not Only SQL）通常指采用非传统关系模型组织数据的一类数据库。

它并不是一种统一的数据库技术，而是多种数据模型和存储技术的统称。

| 数据库类型 | 数据组织方式 | 代表技术 | 典型用途 |
|---|---|---|---|
| 关系数据库 | 表、行、列 | PostgreSQL、MySQL | 业务数据、事务处理 |
| 键值数据库 | Key-Value | Redis | 缓存、临时状态 |
| 文档数据库 | JSON 类文档 | MongoDB | 半结构化数据 |
| 宽列数据库 | 分区、行、列族 | Cassandra、HBase | 大规模分布式数据 |
| 图数据库 | 节点、关系、属性 | Neo4j | 复杂关系查询 |

NoSQL 并不意味着不支持事务、没有数据结构约束，或者一定比关系数据库性能更高。

不同数据库的核心区别在于数据模型、查询方式、约束机制和针对特定工作负载的优化方式。

### 2.2 三种数据模型的比较

以工业设备及其零部件为例，同一业务对象可以采用不同的数据模型进行表达。

![关系模型、文档模型与图模型的数据组织方式](assets/09-document-and-graph-databases/01-data-models.svg)

*图 1　关系模型、文档模型与图模型的数据组织方式*

关系数据库强调结构化关系与完整性约束，文档数据库强调业务对象的整体组织，图数据库强调实体之间的连接关系。

这三种模型并不是相互排斥的，而是适用于不同的数据访问需求。

## 3. MongoDB 与文档数据模型

### 3.1 什么是 MongoDB

MongoDB 是一种以文档为主要数据存储单位的数据库。

与关系数据库采用固定的表结构不同，MongoDB 允许同一个集合中的文档具有不同的字段及嵌套结构。

其逻辑组织层次如下：

```text
MongoDB
└── Database（数据库）
    ├── Collection（集合）
    │   ├── Document（文档）
    │   ├── Document
    │   └── Document
    └── Collection
```

| MongoDB 概念 | 关系数据库中的近似概念 |
|---|---|
| Database | 数据库 |
| Collection | 表 |
| Document | 行或记录 |
| Field | 字段 |
| `_id` | 主键 |
| Index | 索引 |

这里是概念上的近似对应，并不意味着两者具有完全相同的数据组织和约束机制。

### 3.2 BSON 数据格式

MongoDB 使用 BSON（Binary JSON）作为文档的数据表示格式。

BSON 支持 JSON 风格的对象、数组和嵌套结构，同时提供日期、二进制数据、ObjectId、Decimal128 等额外数据类型。

例如，一个 Agent 运行记录可以采用以下文档结构：

```json
{
  "_id": "run_001",
  "tenant_id": "tenant_01",
  "agent_type": "diagnostic_agent",
  "status": "completed",
  "input": {
    "device_id": "M001",
    "fault_code": "E1024"
  },
  "result": {
    "diagnosis": "主轴温度异常",
    "confidence": 0.92
  },
  "metrics": {
    "tokens": 1800,
    "duration_ms": 3200
  },
  "version": 1
}
```

上述示例使用 JSON 展示文档的逻辑结构，实际存储时由驱动程序进行 BSON 编解码。

普通 MongoDB 集合中的文档具有唯一的 `_id` 标识。如果应用没有提供该字段，通常由驱动程序自动生成 ObjectId。应用也可以使用自定义业务 ID。参见 [MongoDB Documents](https://www.mongodb.com/docs/manual/core/document/)。

### 3.3 灵活 Schema

MongoDB 的一个重要特点是灵活的数据结构（Flexible Schema）。

例如，不同类型的 Agent 任务可以拥有不同的 `result` 字段结构：

```json
{
  "agent_type": "diagnostic_agent",
  "result": {
    "fault": "电机过热",
    "confidence": 0.92
  }
}
```

```json
{
  "agent_type": "report_agent",
  "result": {
    "report_id": "R001",
    "format": "pdf",
    "sections": 5
  }
}
```

这种方式能够适应不同业务对象之间的结构差异，而不必为每种结果设计完全相同的字段集合。

但是，**灵活 Schema 不等于没有 Schema。**

生产系统仍然需要：

- 使用 Pydantic 等工具验证应用层数据。
- 使用 MongoDB Schema Validation 约束关键字段。
- 保持业务标识、状态、租户等字段的类型一致。
- 使用 `schema_version` 等字段管理需要演进的数据结构。

MongoDB 支持通过集合级验证规则限制字段类型、取值及必填属性。参见 [Schema Validation](https://www.mongodb.com/docs/manual/core/schema-validation/)。

## 4. MongoDB 数据建模

MongoDB 数据建模的核心问题是：相关数据应该存储在同一文档中，还是拆分为多个文档？

### 4.1 嵌入式建模（Embedding）

将关联对象直接存储在父文档内部。

例如，将设备的基本零部件信息嵌入设备文档：

```json
{
  "_id": "M001",
  "name": "数控机床",
  "components": [
    {
      "id": "C001",
      "name": "主轴"
    },
    {
      "id": "C002",
      "name": "电机"
    }
  ]
}
```

这种方式适用于相关数据经常一起读取、从属关系明确、子对象数量有限的场景。

主要优势是能够通过一次文档查询获得相关数据，并利用单文档原子更新修改多个关联字段。

不足是可能产生数据冗余、更新成本增加及文档持续膨胀等问题。

### 4.2 引用式建模（Referencing）

将不同业务对象存储在独立文档中，通过 ID 建立关联。

例如，设备集合：

```json
{
  "_id": "M001",
  "name": "数控机床"
}
```

零部件集合：

```json
{
  "_id": "C001",
  "device_id": "M001",
  "name": "主轴"
}
```

引用式建模适用于子对象数量较多、需要独立查询或更新，以及存在复杂多对多关系的场景。

引用字段本身通常不会像关系数据库外键一样自动保证引用完整性，应用需要维护相关对象之间的一致性。

![MongoDB 嵌入式建模与引用式建模](assets/09-document-and-graph-databases/02-embedding-and-referencing.svg)

*图 2　MongoDB 嵌入式建模与引用式建模*

### 4.3 两种建模方式的选择

| 比较维度 | 嵌入式建模 | 引用式建模 |
|---|---|---|
| 数据组织 | 同一文档 | 多个独立文档 |
| 关联数据读取 | 通常一次查询 | 多次查询或聚合关联 |
| 更新方式 | 文档内更新 | 独立更新 |
| 数据冗余 | 可能较高 | 通常较低 |
| 子对象数量 | 适合数量有限 | 适合大量子对象 |
| 原子操作 | 单文档内天然支持 | 跨文档时可能需要事务 |
| 典型场景 | 配置、属性、结果快照 | 用户、消息、设备、执行记录 |

MongoDB 单个 BSON 文档的最大大小为 16 MiB，因此应特别注意无限增长的嵌套数组。参见 [MongoDB Documents](https://www.mongodb.com/docs/manual/core/document/) 和 [Data Modeling Best Practices](https://www.mongodb.com/docs/manual/data-modeling/best-practices/)。

例如，不建议将一个长期运行的 Agent 的全部历史消息、工具调用及执行日志持续追加到同一个文档中。

更合理的方式是将运行记录和执行步骤分别存储，通过 `run_id` 建立关联。

**MongoDB 的数据建模应从实际读写模式出发，而不是机械地追求规范化或反规范化。**

## 5. MongoDB 查询与 Python 后端集成

### 5.1 PyMongo

PyMongo 是 MongoDB 官方 Python 驱动程序。

安装依赖：

```bash
pip install pymongo
```

创建数据库连接：

```python
import os
from pymongo import MongoClient

client = MongoClient(os.environ["MONGODB_URI"])

db = client["ai_app"]
runs = db["agent_runs"]
```

其中：

- `client`：MongoDB 客户端。
- `db`：数据库对象。
- `runs`：Agent 运行记录集合。

### 5.2 CRUD 基本操作

插入文档：

```python
runs.insert_one({
    "_id": "run_002",
    "tenant_id": "tenant_01",
    "status": "running",
    "agent_type": "diagnostic_agent",
    "version": 1
})
```

查询单个文档：

```python
run = runs.find_one({
    "_id": "run_002",
    "tenant_id": "tenant_01"
})
```

查询多个文档：

```python
results = runs.find({
    "tenant_id": "tenant_01",
    "status": "completed",
    "metrics.duration_ms": {"$gte": 1000}
}).limit(100)

for run in results:
    print(run)
```

MongoDB 支持通过点号访问嵌套字段，例如 `metrics.duration_ms`。

更新文档：

```python
runs.update_one(
    {
        "_id": "run_002",
        "tenant_id": "tenant_01"
    },
    {
        "$set": {"status": "completed"}
    }
)
```

删除文档：

```python
runs.delete_one({
    "_id": "run_002",
    "tenant_id": "tenant_01"
})
```

常见查询和更新操作符如下：

| 操作符 | 作用 |
|---|---|
| `$gt` / `$gte` | 大于 / 大于等于 |
| `$lt` / `$lte` | 小于 / 小于等于 |
| `$in` | 匹配给定集合中的值 |
| `$and` / `$or` | 逻辑与 / 逻辑或 |
| `$exists` | 判断字段是否存在 |
| `$set` | 设置字段值 |
| `$inc` | 增加或减少数值 |
| `$push` | 向数组追加元素 |

### 5.3 聚合管道（Aggregation Pipeline）

聚合管道是 MongoDB 用于过滤、转换、分组和统计文档的机制。

多个处理阶段依次执行，每个阶段的输出作为下一阶段的输入。

例如，统计不同 Agent 类型成功完成的任务数量：

```python
pipeline = [
    {
        "$match": {
            "tenant_id": "tenant_01",
            "status": "completed"
        }
    },
    {
        "$group": {
            "_id": "$agent_type",
            "count": {"$sum": 1}
        }
    },
    {
        "$sort": {"count": -1}
    }
]

results = list(runs.aggregate(pipeline))
```

![MongoDB 聚合管道的处理过程](assets/09-document-and-graph-databases/03-aggregation-pipeline.svg)

*图 3　MongoDB 聚合管道的处理过程*

常见聚合阶段包括：

| 阶段 | 作用 | 类似的 SQL 功能 |
|---|---|---|
| `$match` | 条件过滤 | WHERE |
| `$project` | 字段选择与转换 | SELECT |
| `$group` | 分组聚合 | GROUP BY |
| `$sort` | 排序 | ORDER BY |
| `$limit` | 限制数量 | LIMIT |
| `$lookup` | 集合间关联 | LEFT OUTER JOIN |
| `$unwind` | 展开数组 | 数组展开 |

MongoDB 并非完全不支持关联查询，`$lookup` 就可以实现集合间的关联操作。但如果业务大量依赖复杂关联，应重新评估数据模型及数据库选型。参见 [Aggregation Operations](https://www.mongodb.com/docs/manual/aggregation/) 和 [$lookup](https://www.mongodb.com/docs/manual/reference/operator/aggregation/lookup/)。

### 5.4 索引

MongoDB 支持单字段索引、复合索引、唯一索引、多键索引（Multikey Index）等。

例如，为租户和任务状态建立复合索引：

```python
runs.create_index([
    ("tenant_id", 1),
    ("status", 1)
])
```

为嵌套字段创建索引：

```python
runs.create_index([
    ("metrics.duration_ms", 1)
])
```

如果索引字段包含数组，MongoDB 会自动使用多键索引，使数组元素能够参与索引查询。参见 [Multikey Indexes](https://www.mongodb.com/docs/manual/core/indexes/index-types/index-multikey/)。

在 MongoDB Shell（`mongosh`）中，可以通过 `explain()` 分析查询计划：

```javascript
db.agent_runs.find({
  tenant_id: "tenant_01",
  status: "completed"
}).explain("executionStats")
```

重点关注：

| 指标 | 含义 |
|---|---|
| `COLLSCAN` | 集合扫描 |
| `IXSCAN` | 索引扫描 |
| `totalDocsExamined` | 检查的文档数量 |
| `totalKeysExamined` | 检查的索引键数量 |
| `nReturned` | 返回的文档数量 |

索引设计的通用原理参见 [DB-03《数据库索引与查询优化》](03-indexes-and-query-optimization.md)。

### 5.5 原子操作与事务

MongoDB 支持单文档原子写入。

例如，可以通过版本字段实现简单的乐观并发控制：

```python
result = runs.update_one(
    {
        "_id": "run_002",
        "tenant_id": "tenant_01",
        "version": 1
    },
    {
        "$set": {"status": "completed"},
        "$inc": {"version": 1}
    }
)

if result.matched_count == 0:
    raise RuntimeError("记录不存在或发生版本冲突")
```

状态修改和版本号递增属于同一次单文档原子操作。

MongoDB 也支持多文档 ACID 事务，包括副本集及分片集群中的事务操作，但跨文档事务通常需要承担额外开销。

因此，在满足业务一致性要求的前提下，应优先考虑合理的数据建模，而不是所有操作都使用多文档事务。参见 [Atomicity and Transactions](https://www.mongodb.com/docs/manual/core/write-operations-atomicity/)。

### 5.6 复制与分片

MongoDB 支持两种重要的分布式部署机制：

| 机制 | 英文名称 | 主要目的 |
|---|---|---|
| 副本集 | Replica Set | 数据冗余、故障转移、高可用 |
| 分片 | Sharding | 数据分布、水平扩展 |

副本集通过多个节点保存数据副本，分片则通过分片键将数据分布到不同分片。

两种机制可以组合使用。

复制、分片与分布式一致性的通用原理参见 [SYS-03《分布式系统与微服务》](../09-system-design/03-distributed-systems.md)。

## 6. Neo4j 与图数据模型

### 6.1 什么是图数据库

图数据库是以实体及实体之间的关系为主要建模对象的数据库。

Neo4j 采用属性图模型（Property Graph Model），主要包含：

| 基本概念 | 英文名称 | 作用 |
|---|---|---|
| 节点 | Node | 表示实体 |
| 关系 | Relationship | 表示实体之间的连接 |
| 标签 | Label | 标识节点类别 |
| 关系类型 | Relationship Type | 表示关系的语义 |
| 属性 | Property | 描述节点或关系的信息 |
| 路径 | Path | 由相连节点和关系组成的序列 |

在 Neo4j 中，节点可以具有多个标签，关系具有确定的方向和一个关系类型，节点和关系都可以保存属性。参见 [Graph Database Concepts](https://neo4j.com/docs/getting-started/appendix/graphdb-concepts/)。

### 6.2 属性图模型

以工业设备知识管理为例，可以建立以下实体及关系。

![工业设备知识的属性图模型](assets/09-document-and-graph-databases/04-property-graph.svg)

*图 4　工业设备知识的属性图模型（示意）*

其中：

- Device：设备实体。
- Component：零部件实体。
- Fault：故障类型实体。
- HAS_PART：设备包含某零部件。
- DEPENDS_ON：零部件依赖另一零部件。
- HAS_FAULT：零部件与某故障类型存在已记录的关联。

关系也可以具有属性，例如证据来源、确认状态、数量、生效时间等。

这种建模方式便于表达设备之间的复杂关联，而不必将所有关系压缩到单个文档或固定层级的树形结构中。

### 6.3 图数据库为什么适合关系查询

关系数据库通常通过主键、外键及 JOIN 建立数据之间的关联。

图数据库则将连接关系直接作为数据模型的一部分进行管理。在典型图查询中，数据库先定位起始节点，再沿符合条件的关系访问相邻节点。

![从起始节点出发的多跳关系遍历](assets/09-document-and-graph-databases/05-graph-traversal.svg)

*图 5　从起始节点出发的多跳关系遍历*

例如：

- 某设备包含哪些零部件？一跳查询。
- 某设备包含的零部件关联哪些故障？两跳查询。
- 某零部件故障可能涉及哪些间接依赖？多跳查询。

图数据库的优势主要体现在关系密集、路径长度变化以及多跳遍历频繁的场景。

但关系数据库同样可以使用多表 JOIN 或递归 CTE 处理图结构，因此不能简单认为图数据库在所有关系查询中都更快。

## 7. Cypher 图查询语言

Cypher 是 Neo4j 使用的声明式图查询语言。

SQL 主要描述表及其关联操作，而 Cypher 主要描述需要匹配的图结构模式。

### 7.1 基本语法

```cypher
(d:Device)-[:HAS_PART]->(c:Component)
```

上述模式表示：

| 表达式 | 含义 |
|---|---|
| `(d:Device)` | 标签为 Device 的节点，变量为 d |
| `(c:Component)` | 标签为 Component 的节点，变量为 c |
| `[:HAS_PART]` | 类型为 HAS_PART 的关系 |
| `->` | 关系方向 |

Cypher 使用类似图形连接的语法表达节点、关系和路径。参见 [Cypher Patterns](https://neo4j.com/docs/cypher-manual/current/patterns/)。

### 7.2 创建约束与数据

首先为节点建立业务标识唯一性约束：

```cypher
CREATE CONSTRAINT device_id_unique IF NOT EXISTS
FOR (d:Device)
REQUIRE d.id IS UNIQUE;
```

```cypher
CREATE CONSTRAINT component_id_unique IF NOT EXISTS
FOR (c:Component)
REQUIRE c.id IS UNIQUE;
```

```cypher
CREATE CONSTRAINT fault_id_unique IF NOT EXISTS
FOR (f:Fault)
REQUIRE f.id IS UNIQUE;
```

创建节点及关系：

```cypher
MERGE (d:Device {id: 'M001'})
SET d.name = '数控机床'

MERGE (c:Component {id: 'C001'})
SET c.name = '主轴'

MERGE (f:Fault {id: 'F001'})
SET f.name = '主轴过热'

MERGE (d)-[:HAS_PART]->(c)
MERGE (c)-[:HAS_FAULT]->(f);
```

`MERGE` 用于匹配已有模式，若模式不存在则创建。

对于需要唯一身份的节点，应使用稳定业务 ID 配合唯一性约束，避免重复导入时产生多个代表同一实体的节点。

注意，唯一性约束并不自动要求每个节点必须拥有相应属性；属性必填等约束需要另外设计，部分约束能力还受 Neo4j 产品版本或版本类型限制。参见 [Constraints](https://neo4j.com/docs/cypher-manual/current/constraints/) 和 [MERGE](https://neo4j.com/docs/cypher-manual/current/clauses/merge/)。

### 7.3 单跳查询

查询设备包含的零部件：

```cypher
MATCH (d:Device {id: 'M001'})
      -[:HAS_PART]->(c:Component)
RETURN c.id, c.name;
```

### 7.4 多跳查询

查询某设备相关零部件的故障：

```cypher
MATCH (d:Device {id: 'M001'})
      -[:HAS_PART]->(c:Component)
      -[:HAS_FAULT]->(f:Fault)
RETURN c.name AS component,
       f.name AS fault;
```

### 7.5 可变长度路径查询

查询零部件一至三跳范围内的依赖对象：

```cypher
MATCH (c:Component {id: 'C001'})
      -[:DEPENDS_ON*1..3]->(target:Component)
RETURN DISTINCT target.id, target.name
LIMIT 100;
```

其中 `*1..3` 表示匹配长度为一至三条关系的路径。

可变长度路径是图数据库的重要查询能力，但需要特别关注遍历深度、节点连接数量和结果规模。

不限制关系类型与遍历深度的查询，可能产生大量候选路径，造成较大的计算和内存开销。

`LIMIT` 可以限制返回结果数量，但不能保证底层遍历的计算量足够小。

### 7.6 常用 Cypher 语句

| Cypher 语句 | 主要作用 |
|---|---|
| `MATCH` | 匹配图模式 |
| `OPTIONAL MATCH` | 可选模式匹配 |
| `WHERE` | 条件过滤 |
| `RETURN` | 返回查询结果 |
| `CREATE` | 创建节点或关系 |
| `MERGE` | 匹配或创建模式 |
| `SET` | 更新属性或标签 |
| `DELETE` | 删除对象 |
| `DETACH DELETE` | 删除节点及其关联关系 |
| `WITH` | 传递中间结果 |
| `UNWIND` | 将列表展开为多行 |

### 7.7 索引与查询优化

Neo4j 支持对节点或关系的属性建立索引。

例如：

```cypher
CREATE INDEX device_name_index IF NOT EXISTS
FOR (d:Device)
ON (d.name);
```

索引常用于快速定位起始节点，随后数据库执行关系遍历。

可以使用 `EXPLAIN` 查看执行计划：

```cypher
EXPLAIN
MATCH (d:Device {id: 'M001'})
      -[:HAS_PART]->(c:Component)
RETURN c.name;
```

使用 `PROFILE` 可以实际执行查询并获得运行统计。因此，分析写操作时不能把 `PROFILE` 当作不执行修改的检查工具。

图查询优化的主要思路是：

- 利用索引定位起始节点。
- 限定节点标签与关系类型。
- 控制遍历深度和结果规模。
- 尽早应用有效过滤条件。
- 避免意外的笛卡尔积和大量中间路径。

## 8. Neo4j 与 Python 后端集成

### 8.1 Neo4j Python Driver

安装官方驱动程序：

```bash
pip install neo4j
```

创建驱动并执行参数化查询：

```python
import os
from neo4j import GraphDatabase

driver = GraphDatabase.driver(
    os.environ["NEO4J_URI"],
    auth=(
        os.environ["NEO4J_USER"],
        os.environ["NEO4J_PASSWORD"]
    )
)

def get_device_faults(device_id: str):
    records, _, _ = driver.execute_query(
        """
        MATCH (d:Device {id: $device_id})
              -[:HAS_PART]->(c:Component)
              -[:HAS_FAULT]->(f:Fault)
        RETURN c.name AS component,
               f.name AS fault
        LIMIT 100
        """,
        device_id=device_id,
        database_="neo4j",
        routing_="r"
    )

    return [record.data() for record in records]
```

其中 `$device_id` 是 Cypher 查询参数。

参数化查询能够避免通过字符串拼接直接将外部输入插入查询语句，并有利于执行计划复用。

`routing_="r"` 表示采用读取路由策略，但它不是安全权限控制机制。真正的只读限制应通过数据库账户权限等机制实现。参见 [Neo4j Python Driver: Query the Database](https://neo4j.com/docs/python-manual/current/query-simple/)。

### 8.2 FastAPI 集成原则

MongoDB 和 Neo4j 在后端系统中的集成方式，与其他数据库客户端基本一致。

![多种数据库与 Python 后端的集成方式](assets/09-document-and-graph-databases/06-backend-integration.svg)

*图 6　多种数据库与 Python 后端的集成方式（可选组合）*

实际开发中应注意以下原则：

- 在应用生命周期内复用数据库客户端及连接池，而不是每次请求都创建新客户端。
- 在 Repository 或数据访问层封装数据库相关操作。
- 使用 Pydantic 定义 API 输入与输出结构。
- 在应用关闭时释放 MongoDB 客户端及 Neo4j Driver。
- 为数据库查询设置适当的超时和结果数量限制。

对于 FastAPI 异步接口，可以使用 PyMongo 提供的 `AsyncMongoClient` 和 Neo4j 提供的 `AsyncGraphDatabase`。

新建 MongoDB 异步应用可优先考虑 PyMongo 原生异步 API，而不是继续采用 Motor 作为默认方案。同步数据库调用则不应直接阻塞异步事件循环。参见 [PyMongo Driver Documentation](https://www.mongodb.com/docs/languages/python/pymongo-driver/current/) 和 [Neo4j Python Driver: Concurrency](https://neo4j.com/docs/python-manual/current/concurrency/)。

本篇代码使用同步驱动说明核心接口，不构建完整的异步后端工程。

## 9. AI 全栈开发中的应用

### 9.1 MongoDB 的典型应用

| 应用场景 | 存储内容 | 文档模型的优势 |
|---|---|---|
| LLM 调用记录 | 请求、响应、模型参数 | 适应不同供应商的数据结构 |
| Agent 运行记录 | 任务参数、执行结果 | 支持不同类型的任务对象 |
| 动态表单 | 字段定义、提交结果 | 适应动态业务结构 |
| 模型配置 | 参数、工具配置、运行策略 | 支持复杂嵌套结构 |
| 文档元数据 | 来源、章节、扩展属性 | 适应不同文档类别 |
| 工业算法结果 | 诊断、预测、仿真结果 | 支持不同算法输出格式 |

MongoDB 比较适合以完整业务对象为主要读写单位、对象内部结构复杂且变化频繁的应用。

但上述场景通常也可以使用 PostgreSQL 的 JSONB 实现，并不意味着必须引入 MongoDB。

另外，文档数据库中的“文档”是指 BSON 等结构化数据记录，不等同于 PDF、Word、图片等文件。

大型文件仍可优先采用对象存储，参见 [DB-06《文件与对象存储》](06-file-and-object-storage.md)。

### 9.2 Neo4j 的典型应用

| 应用场景 | 节点 | 关系 |
|---|---|---|
| 企业知识图谱 | 人员、部门、项目 | 隶属、参与 |
| 工业知识图谱 | 设备、工艺、故障 | 包含、依赖、关联 |
| 软件依赖分析 | 模块、服务、软件包 | 调用、依赖 |
| 推荐系统 | 用户、商品 | 浏览、购买、收藏 |
| Agent 关系记忆 | 用户、实体、事件 | 偏好、参与、关联 |
| 供应链分析 | 企业、物料、产品 | 供应、组成 |

对于工业 AI 应用，图数据库能够为复杂关联查询提供直接的数据基础。

例如，用户提出以下问题：

> 哪些设备包含与当前故障相关的零部件？

传统向量检索主要查找语义上相似的文本，而图查询能够依据已经建立的设备、零部件和故障之间的关系返回相关实体。

不过，图中的关联关系不一定代表真实因果关系。例如，某设备与某故障存在关联，并不能单凭该关系认定它一定是故障根因。

### 9.3 图数据库、知识图谱与 GraphRAG 的区别

这三个概念在 AI 应用中经常同时出现，但属于不同层次。

![图数据库、知识图谱与 GraphRAG 的职责关系](assets/09-document-and-graph-databases/07-graph-knowledge-graphrag.svg)

*图 7　三者在典型图知识检索应用中的职责关系*

| 概念 | 主要解决的问题 |
|---|---|
| 图数据库 | 如何存储和查询图结构 |
| 知识图谱 | 如何表达实体、关系及领域知识 |
| GraphRAG | 如何利用图结构改善检索增强生成 |

Neo4j 是图数据库，可以用于存储知识图谱，但知识图谱并不必须采用 Neo4j。

GraphRAG 也不一定要求使用专用图数据库，其图结构可以采用其他存储方式实现。

GraphRAG 的构建、检索和生成架构在 [RAG-07《高级 RAG 架构》](../06-rag/07-advanced-rag.md)中介绍。

## 10. 数据库技术选型

### 10.1 PostgreSQL、MongoDB 与 Neo4j 对比

| 比较维度 | PostgreSQL | MongoDB | Neo4j |
|---|---|---|---|
| 数据模型 | 关系模型 | 文档模型 | 属性图模型 |
| 查询方式 | SQL | 文档查询、聚合管道 | Cypher |
| Schema | 显式表结构，可结合 JSONB | 灵活文档结构 | 灵活节点与关系结构 |
| 数据关联 | JOIN、递归 CTE | 嵌入、引用、`$lookup` | 图模式匹配、路径遍历 |
| 事务 | ACID | 单文档原子写入、多文档事务 | ACID |
| 主要优势 | 通用业务及完整性约束 | 半结构化对象存储 | 复杂关系及路径查询 |
| 典型局限 | 复杂多跳查询可能较繁琐 | 大量跨文档关联可能不自然 | 普通关系业务未必有选型收益 |
| 本知识体系定位 | 主力数据库 | 按需引入 | 按需引入 |

### 10.2 MongoDB 与 PostgreSQL JSONB 如何选择

PostgreSQL 的 JSONB 能够保存嵌套对象和数组，并支持 JSON 查询与索引。

因此，业务存在动态字段，并不足以成为引入 MongoDB 的理由。

| 需求特点 | 优先考虑 |
|---|---|
| 结构化核心业务与少量动态字段 | PostgreSQL + JSONB |
| 用户、权限、订单等强关联业务 | PostgreSQL |
| 大量以独立嵌套对象为单位的数据 | MongoDB 可作为候选 |
| 文档结构频繁演进且整体读写较多 | MongoDB 可作为候选 |
| 希望统一管理业务数据与向量数据 | PostgreSQL + pgvector |

对于普通 AI 全栈项目，通常可以先采用 PostgreSQL 的关系字段保存稳定业务属性，使用 JSONB 保存灵活配置及附加数据。

当文档型工作负载成为主要需求，并且能够通过实际性能与维护成本评估证明其价值时，再考虑 MongoDB。

### 10.3 Neo4j 与关系数据库如何选择

关系数据库可以通过关联表表示图中的边，并通过递归 CTE 实现多跳查询。

例如：

```text
entities
├── id
├── type
└── name

relationships
├── source_id
├── target_id
└── relation_type
```

这种方式已经能够满足许多简单的关系管理需求。

当业务具有以下特点时，可以重点考虑 Neo4j：

- 实体之间存在大量复杂连接。
- 多跳关联和路径查询是核心业务。
- 查询路径的长度经常变化。
- 实体及关系类型持续演进。
- 采用 SQL 表达图查询较为复杂，维护成本较高。

最终是否采用图数据库，仍需结合真实图规模、节点连接度、查询复杂度及性能测试进行判断。

### 10.4 AI 应用的数据存储架构

一个较复杂的 AI 应用可以采用多模型数据存储架构，但并不需要同时引入所有数据库。

![AI 全栈系统中的多模型数据存储架构](assets/09-document-and-graph-databases/08-polyglot-storage.svg)

*图 8　AI 全栈系统中的多模型数据存储架构*

如果同一业务数据同时出现在 PostgreSQL、MongoDB 和 Neo4j 中，还需要明确：

- 哪个数据库是该业务数据的权威来源（Source of Truth）。
- 哪些数据是由权威数据派生的查询视图。
- 如何执行增量同步、失败重试和数据删除。
- 如何处理同步延迟及跨数据库一致性问题。

例如，可以将 PostgreSQL 作为设备业务数据的权威来源，将 Neo4j 作为由业务数据和知识事实构建的关系查询视图。

不应假定不同数据库之间能够自动提供统一的 ACID 事务。

## 11. 常见工程问题与解决思路

| 常见问题 | 解决思路 |
|---|---|
| MongoDB 文档无限增长 | 拆分消息、日志、历史记录等集合 |
| 文档字段类型不一致 | 应用层验证、Schema Validation、版本管理 |
| MongoDB 查询性能下降 | 检查索引、查询计划和数据访问模式 |
| 重复创建图节点 | 使用稳定业务 ID、唯一性约束和合理的 MERGE |
| 图查询路径数量爆炸 | 限制关系类型、遍历深度、查询范围及超时 |
| 知识图谱出现错误事实 | 保存证据来源、审核状态并支持更新纠错 |
| 多数据库数据不一致 | 明确权威数据源，设计可靠的同步与补偿机制 |
| AI 生成数据库查询导致越权 | 使用受控查询接口、参数化查询及最小权限账户 |

对于 LLM 或 Agent 访问 MongoDB 和 Neo4j 的场景，需要特别关注以下安全问题：

**NoSQL Injection（NoSQL 注入）**：不能将用户或模型提供的任意 JSON 对象直接作为 MongoDB 查询过滤器。例如，原本预期字符串的字段不能未经验证便接受包含 `$ne` 等查询操作符的对象。

**Cypher Injection（Cypher 注入）**：不能通过字符串拼接执行外部提供的任意 Cypher 内容，应优先使用固定查询模板与参数化查询。

**数据越权**：多租户应用应在服务端强制注入租户查询条件。对于图查询，还需要确保遍历路径中的中间节点及关系不会跨越未经授权的数据边界。

**Agent 查询失控**：模型不应默认拥有任意数据库查询和写入权限。应通过受控工具接口限制操作类型、查询范围、运行时间及返回数据规模。

相关安全原理参见 [EN-03《Web 与应用安全》](../08-engineering/03-application-security.md) 与 [EN-04《AI 应用安全》](../08-engineering/04-ai-security.md)。

## 12. 面向 AI 全栈开发岗位的掌握要求

由于 DB-09 属于 P2 拓展教程，学习重点应放在数据模型、基本使用能力和技术选型上。

| 知识点 | 掌握程度 |
|---|---|
| NoSQL 基本分类 | 理解 |
| MongoDB 文档模型与 BSON | 掌握 |
| 嵌入式与引用式建模 | 掌握 |
| MongoDB CRUD | 能够使用 |
| 聚合管道、索引与事务 | 基本掌握 |
| Neo4j 属性图模型 | 掌握 |
| Cypher 基本查询 | 能够使用 |
| 多跳关系与路径查询 | 掌握 |
| Python 数据库驱动集成 | 基本掌握 |
| 知识图谱与图数据库的区别 | 掌握 |
| PostgreSQL、MongoDB、Neo4j 选型 | 重点掌握 |
| 数据库集群部署与运维 | 了解即可 |
| 图算法与数据库底层实现 | 暂不深入 |

对于以 LLM 应用、RAG 和 Agent 开发为主要方向的工程师，应优先掌握 PostgreSQL、Redis 和 pgvector。

MongoDB 与 Neo4j 作为拓展技术，在具体业务确实存在复杂文档建模或图关系查询需求时，再进行深入学习。

## 13. 知识自检

### DB-09 知识掌握进度

- [ ] 文档数据库、关系数据库和图数据库的数据模型有什么区别？
- [ ] MongoDB 的灵活 Schema 是否意味着不需要数据结构约束？
- [ ] 什么情况下应该使用嵌入式建模，什么情况下应该使用引用式建模？
- [ ] MongoDB 的单文档原子操作与多文档事务有什么区别？
- [ ] 聚合管道的主要作用是什么？
- [ ] Neo4j 的节点、关系、标签、属性和路径分别是什么？
- [ ] 如何使用 Cypher 实现单跳与多跳关系查询？
- [ ] 为什么图查询需要限制遍历深度？
- [ ] 知识图谱、图数据库和 GraphRAG 有什么区别？
- [ ] 什么情况下 PostgreSQL JSONB 足以替代 MongoDB？
- [ ] 为什么 AI 全栈项目不应该默认引入多种数据库？
- [ ] 如何限制 Agent 对 MongoDB 和 Neo4j 的访问权限？

## 参考资料

**MongoDB 官方资料**

- [MongoDB Documentation](https://www.mongodb.com/docs/manual/)
- [MongoDB Data Modeling Best Practices](https://www.mongodb.com/docs/manual/data-modeling/best-practices/)
- [MongoDB Schema Validation](https://www.mongodb.com/docs/manual/core/schema-validation/)
- [MongoDB Atomicity and Transactions](https://www.mongodb.com/docs/manual/core/write-operations-atomicity/)
- [MongoDB Aggregation Operations](https://www.mongodb.com/docs/manual/aggregation/)
- [PyMongo Driver Documentation](https://www.mongodb.com/docs/languages/python/pymongo-driver/current/)

**Neo4j 官方资料**

- [Neo4j Graph Database Concepts](https://neo4j.com/docs/getting-started/appendix/graphdb-concepts/)
- [Cypher Manual](https://neo4j.com/docs/cypher-manual/current/)
- [Cypher Patterns](https://neo4j.com/docs/cypher-manual/current/patterns/)
- [Neo4j Python Driver Manual](https://neo4j.com/docs/python-manual/current/)
- [Neo4j GraphAcademy](https://graphacademy.neo4j.com/)

**PostgreSQL 官方资料**

- [PostgreSQL JSON Types](https://www.postgresql.org/docs/current/datatype-json.html)
- [PostgreSQL WITH Queries](https://www.postgresql.org/docs/current/queries-with.html)

本文中的数据库操作及 Python 示例依据官方文档编写，未实际连接数据库运行。
