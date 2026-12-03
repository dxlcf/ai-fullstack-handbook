---
read_date: null
is_read: false
mastery: null
---

# 向量索引与 pgvector

- **教程 ID：** DB-05
- **所属模块：** 数据存储与数据库
- **学习优先级：** P0（核心）
- **前置知识：** [DB-02《PostgreSQL 与数据库原理》](02-postgresql.md)、[LM-07《Embedding 与语义相似度》](../06-llm/07-embeddings.md)
- **适用版本：** pgvector 0.8.6
- **官方资料查阅日期：** 2026-12-01

## 1. 学习目标与适用范围

在 RAG 知识库、Agent 长期记忆、语义搜索等 AI 应用中，系统通常需要存储大量 Embedding 向量，并根据用户输入快速查找相关内容。

当向量数量不断增加时，逐一计算所有向量的相似度会产生较大的计算开销，因此需要通过向量索引提高检索效率。

对于 AI 全栈开发工程师，本篇需要重点掌握以下知识：

- 向量数据库与向量存储模型。
- 精确最近邻检索与近似最近邻检索。
- HNSW 和 IVFFlat 向量索引的基本原理。
- pgvector 的数据类型、查询语法与索引配置。
- 向量检索与结构化条件过滤。
- 检索召回率、查询延迟及资源开销之间的权衡。

本篇主要从数据库与工程应用角度讲解向量存储和检索，不重复 Embedding 模型及相似度的数学原理，也不深入讨论索引算法的数学证明、底层源码和完整 RAG 检索策略。

## 2. 向量数据库的基本概念

### 2.1 什么是向量数据库

向量数据库（Vector Database）是以向量存储、相似度计算和高效检索为主要能力的数据库系统。

传统关系数据库主要通过字段值、范围条件和关系运算查询数据，而向量数据库能够根据向量之间的距离或相似度查找相关记录。

例如，在设备维修知识库中：

| 文档 ID | 文本内容 | Embedding 向量 |
|---|---|---|
| 1 | 主轴过热故障处理方法 | [0.12, 0.35, …] |
| 2 | 电机温升异常排查 | [0.15, 0.32, …] |
| 3 | 设备采购管理制度 | [-0.23, 0.08, …] |

当用户询问“设备异常发热应该如何处理”时，系统首先生成问题对应的向量，然后在数据库中查找与该向量最接近的文档记录。

向量数据库通常具有以下能力：

| 核心能力 | 说明 |
|---|---|
| 向量存储 | 保存高维数值向量 |
| 相似度计算 | 支持余弦距离、欧氏距离、点积等度量 |
| 最近邻检索 | 返回距离查询向量最近的若干记录 |
| 向量索引 | 减少检索时需要计算的向量数量 |
| 元数据过滤 | 按照类别、时间、用户、知识库等条件限制查询范围 |
| 数据管理 | 支持向量的新增、更新和删除 |

需要注意，**向量数据库通常负责存储和检索向量，Embedding 模型负责生成向量，LLM 负责生成回答。** 三者承担不同的职责。

### 2.2 向量数据库在 AI 系统中的位置

![图 1　向量数据库在 AI 系统中的职责](assets/05-vector-storage-and-pgvector/01-vector-database-role.svg)

*图 1　向量数据库在 AI 系统中的职责*

向量存储与检索可以通过多种技术实现。

| 技术类型 | 代表技术 | 特点 |
|---|---|---|
| 关系数据库向量扩展 | PostgreSQL + pgvector | 关系数据与向量统一管理 |
| 专用向量检索服务 | Milvus、Qdrant | 围绕向量检索构建 |
| 搜索引擎 | Elasticsearch、OpenSearch | 支持全文搜索及向量检索 |
| 向量检索算法库 | FAISS | 提供向量索引算法，不等同于完整数据库 |

对于采用 PostgreSQL 作为主要业务数据库的 AI 应用，pgvector 是值得优先掌握的技术，因为它能够在现有数据库体系内实现向量检索，不必在项目初期额外引入专用向量服务。

## 3. 向量检索的基本原理

### 3.1 最近邻检索

最近邻检索（Nearest Neighbor Search，NNS）是指在向量集合中，查找与给定查询向量距离最近的向量。

实际应用通常不是只返回一条记录，而是返回距离最近的 K 条记录，即 Top-K 检索，也称 K 近邻检索（K-Nearest Neighbor Search，KNN Search）。

![图 2　以欧氏距离为例的二维 Top-3 最近邻检索示意](assets/05-vector-storage-and-pgvector/02-top-k-neighbors.svg)

*图 2　以欧氏距离为例的二维 Top-3 最近邻检索示意*

最近邻检索的核心问题是：如何从大量高维向量中，快速找到与查询向量最接近的若干向量。

### 3.2 精确最近邻检索

精确最近邻检索（Exact Nearest Neighbor Search）要求按照指定的距离度量，返回实际距离最近的 K 条记录。

对于普通向量集合，最直接的方式是暴力搜索（Brute Force）：

1. 计算查询向量与所有候选向量之间的距离。
2. 根据距离确定最近的 K 条记录。
3. 返回检索结果。

假设数据库包含 $N$ 个向量，每个向量具有 $d$ 个维度，那么遍历全部向量的距离计算复杂度通常为：

$$
O(Nd)
$$

随着向量数量和维度增加，计算开销也会随之增长。

精确检索的优势是结果不存在近似索引造成的召回损失，因此适用于数据量较小、过滤后候选数量较少的场景，也可以作为评估近似检索效果的基准。

### 3.3 近似最近邻检索

近似最近邻检索（Approximate Nearest Neighbor Search，ANN）通过预先构建的索引结构，缩小查询时的搜索范围。

与精确检索不同，ANN 不保证每次都能找到全局距离最近的 K 条记录，但通常可以减少大量距离计算，从而降低查询延迟。

![图 3　精确检索与近似检索的搜索范围对比，属于概念示意](assets/05-vector-storage-and-pgvector/03-exact-vs-ann.svg)

*图 3　精确检索与近似检索的搜索范围对比，属于概念示意*

| 对比维度 | 精确检索 | 近似检索（ANN） |
|---|---|---|
| 搜索范围 | 全部候选向量或其他保证精确的搜索方式 | 索引选择的部分候选 |
| 结果 | 精确最近邻 | 近似最近邻 |
| 查询开销 | 通常随候选数量增长 | 通常较低 |
| 索引维护成本 | 不需要 ANN 索引 | 需要构建和维护索引 |
| 适用场景 | 小规模数据、精确性要求高 | 较大规模、高频检索 |

**ANN 的核心思想是以一定的召回损失换取查询效率。** HNSW、IVFFlat 等技术都是实现这一思想的不同方式。

## 4. 常见向量索引

### 4.1 HNSW 索引

HNSW（Hierarchical Navigable Small World，分层可导航小世界图）是一种基于多层近邻图结构的近似最近邻检索算法。

HNSW 将向量组织为图中的节点，并在部分相近节点之间建立连接。查询时，不需要遍历所有节点，而是沿着图中的连接逐步接近目标向量。

![图 4　HNSW 多层图结构与查询过程示意](assets/05-vector-storage-and-pgvector/04-hnsw-search.svg)

*图 4　HNSW 多层图结构与查询过程示意*

HNSW 的查询过程可以概括为：

1. 从高层图的入口节点开始搜索，快速定位到接近查询向量的区域。
2. 逐层下降，在更密集的图中进一步缩小搜索范围。
3. 在最底层图中探索多个候选节点，返回近似最近邻结果。

高层图用于粗粒度导航，底层图用于细粒度搜索。HNSW 的优势在于通常能够获得较好的查询速度与召回率平衡。参见 [HNSW 原始论文](https://arxiv.org/abs/1603.09320)。

其主要特点包括：

- 查询性能较好，通常能够实现较高的召回率。
- 不需要预先执行聚类训练，可以在空表上建立索引。
- 索引构建相对较慢，内存及存储开销较大。
- 支持增量写入，但插入和更新存在索引维护成本。

### 4.2 IVF 与 IVFFlat 索引

IVF（Inverted File，倒排文件索引）是一类通过向量聚类缩小搜索范围的索引方法。

IVF 首先将向量划分为多个聚类，并为每个聚类建立对应的向量列表。查询时，先寻找距离查询向量较近的聚类中心，再搜索这些聚类中的向量。

IVFFlat 是 IVF 的一种实现方式，其中 Flat 表示在选中的聚类内部直接计算候选向量的距离，而不进一步压缩向量。

![图 5　IVFFlat 聚类划分与近似检索原理](assets/05-vector-storage-and-pgvector/05-ivfflat-search.svg)

*图 5　IVFFlat 聚类划分与近似检索原理*

IVFFlat 主要包括两个阶段。

**索引构建阶段：** 对向量进行聚类，确定聚类中心，并将向量分配到相应的列表。

**索引查询阶段：** 计算查询向量与聚类中心的距离，选择部分列表，在这些列表中进行距离计算，返回最近的 K 条记录。

如果真正的最近邻位于未搜索的聚类中，就可能发生召回损失。因此，搜索的聚类数量会直接影响检索质量和查询速度。

### 4.3 HNSW 与 IVFFlat 对比

| 对比维度 | HNSW | IVFFlat |
|---|---|---|
| 核心结构 | 多层近邻图 | 聚类与向量列表 |
| 查询方式 | 图遍历 | 搜索部分聚类 |
| 聚类训练 | 不需要 | 需要 |
| 索引构建速度 | 通常较慢 | 通常较快 |
| 内存开销 | 通常较高 | 通常较低 |
| 速度与召回率平衡 | 通常较好 | 对参数和数据分布较敏感 |
| 空表建索引 | 支持 | 建议积累代表性数据后建立 |
| 典型场景 | 高频、高召回向量检索 | 资源受限、批量构建索引 |

对于 AI 全栈开发中的常规 RAG 知识库，如果精确检索已经不能满足性能要求，可以优先考虑 HNSW；如果索引构建时间或内存资源受到较大限制，可以进一步评估 IVFFlat。

实际性能取决于数据规模、向量维度、数据分布、硬件资源及查询参数，不存在适用于所有场景的最优索引。

## 5. pgvector 基础

### 5.1 什么是 pgvector

pgvector 是 PostgreSQL 的开源向量检索扩展，为 PostgreSQL 提供向量数据类型、距离运算符、精确最近邻检索以及近似最近邻索引。

pgvector 不是一个独立运行的数据库，而是运行在 PostgreSQL 内部的扩展。因此，可以直接使用 SQL 查询向量，并结合 PostgreSQL 的事务、JOIN、约束、权限管理和数据恢复机制。

![图 6　PostgreSQL 与 pgvector 的关系](assets/05-vector-storage-and-pgvector/06-postgresql-pgvector.svg)

*图 6　PostgreSQL 与 pgvector 的关系*

这种统一管理方式能够减少业务数据库与独立向量数据库之间的数据同步问题，降低 AI 应用的架构复杂度。

### 5.2 启用 pgvector

首先需要在 PostgreSQL 服务端安装 pgvector 扩展。安装完成后，在目标数据库中执行：

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

查询当前数据库中的扩展版本：

```sql
SELECT extversion
FROM pg_extension
WHERE extname = 'vector';
```

需要区分 PostgreSQL 服务端的 pgvector 扩展与 Python 环境中的 `pgvector` 软件包。前者提供数据库向量检索能力，后者主要提供 Python 数据类型及数据库访问库的集成支持。

仅执行 `pip install pgvector` 并不能使 PostgreSQL 服务端自动具备向量检索能力。

### 5.3 向量数据类型

| 数据类型 | 说明 | 典型用途 |
|---|---|---|
| `vector` | 单精度浮点向量（Float32） | 常规文本 Embedding |
| `halfvec` | 半精度浮点向量（Float16） | 降低存储和索引开销 |
| `sparsevec` | 稀疏向量 | 稀疏表示检索 |
| `bit` | 二进制位向量 | 二值化表示与检索 |

对于一般的 RAG 应用，优先掌握 `vector` 类型即可。

例如：

```sql
embedding vector(1536)
```

表示该字段只能保存 1536 维向量。

需要特别区分**向量存储维度上限与向量索引维度上限**。在 pgvector 0.8.6 中：

| 数据类型 | 存储维度上限 | HNSW / IVFFlat 索引维度上限 |
|---|---:|---:|
| `vector` | 16000 | 2000 |
| `halfvec` | 16000 | 4000 |

因此，3072 维的 Float32 向量可以使用 `vector(3072)` 保存，但不能直接使用该字段建立常规的 `vector` 类型 HNSW 或 IVFFlat 索引。可根据业务需求选择调整模型输出维度、使用半精度向量或半精度表达式索引等方式。参见 [pgvector — Indexing](https://github.com/pgvector/pgvector/tree/v0.8.6#indexing) 和 [pgvector — Reference](https://github.com/pgvector/pgvector/tree/v0.8.6#reference)。

### 5.4 向量存储的数据模型

以 RAG 知识库中的文档片段表为例：

```sql
CREATE TABLE document_chunks (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id bigint NOT NULL,
    document_id bigint NOT NULL,
    chunk_index integer NOT NULL,
    content text NOT NULL,
    metadata jsonb NOT NULL DEFAULT '{}',
    embedding vector(1536) NOT NULL,
    UNIQUE (tenant_id, document_id, chunk_index)
);
```

各字段的作用如下：

| 字段 | 作用 |
|---|---|
| `id` | 文档片段唯一标识 |
| `tenant_id` | 所属租户，用于数据隔离 |
| `document_id` | 所属原始文档 |
| `chunk_index` | 文档片段在原文中的顺序 |
| `content` | 文档片段原文 |
| `metadata` | 页码、来源、文档类别等扩展信息 |
| `embedding` | 文档片段对应的向量 |

该示例假设所有向量来自同一种兼容的 Embedding 编码体系。实际系统还应管理模型版本、文档版本，并根据业务关系建立外键约束。

**向量通常需要与原始内容及元数据关联保存。** 因为向量主要用于检索，而 RAG 最终需要使用原始文本构造上下文，并根据元数据实现引用溯源和权限控制。

## 6. pgvector 向量查询

### 6.1 距离运算符

pgvector 将常用的向量距离计算封装为 SQL 运算符。

| 运算符 | 含义 | 最近邻排序 | 对应索引操作符类 |
|---|---|---|---|
| `<->` | 欧氏距离（L2） | 升序 | `vector_l2_ops` |
| `<=>` | 余弦距离 | 升序 | `vector_cosine_ops` |
| `<#>` | 负内积 | 升序 | `vector_ip_ops` |
| `<+>` | L1 距离 | 升序 | `vector_l1_ops`（HNSW） |

其中，`<#>` 返回的是负内积，而不是普通内积。这是为了使最大内积检索能够转换为 PostgreSQL 向量索引支持的升序查询。

对于余弦距离，需要注意：

$$
\text{余弦相似度}=1-\text{余弦距离}
$$

距离与相似度的数学原理参见 [LM-07《Embedding 与语义相似度》](../06-llm/07-embeddings.md)。

### 6.2 基本向量查询

为了便于说明 SQL 语法，以下使用三维向量构造最小示例，实际应用中应使用 Embedding 模型生成的完整向量。

```sql
CREATE TABLE items (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    content text NOT NULL,
    embedding vector(3) NOT NULL
);

INSERT INTO items (content, embedding)
VALUES
    ('主轴过热故障', '[0.8,0.2,0.1]'),
    ('电机温升异常', '[0.7,0.3,0.2]'),
    ('设备采购制度', '[0.1,0.2,0.9]');
```

根据余弦距离查询最接近的两条记录：

```sql
SELECT id, content,
       embedding <=> '[0.9,0.2,0.1]' AS distance
FROM items
ORDER BY embedding <=> '[0.9,0.2,0.1]'
LIMIT 2;
```

核心查询逻辑为：

| SQL 表达式 | 作用 |
|---|---|
| `embedding <=> ...` | 计算余弦距离 |
| `ORDER BY` | 按照距离从小到大排序 |
| `LIMIT 2` | 返回最近的两条记录 |

如果希望同时返回余弦相似度，可以修改查询字段：

```sql
SELECT id, content,
       1 - (embedding <=> '[0.9,0.2,0.1]')
           AS similarity
FROM items
ORDER BY embedding <=> '[0.9,0.2,0.1]'
LIMIT 2;
```

在未建立 ANN 索引时，pgvector 默认执行精确最近邻检索。

## 7. pgvector 索引创建与参数配置

### 7.1 创建 HNSW 索引

```sql
CREATE INDEX items_hnsw_idx
ON items
USING hnsw (embedding vector_cosine_ops)
WITH (
    m = 16,
    ef_construction = 64
);
```

其中，`vector_cosine_ops` 表示该索引按照余弦距离组织和搜索向量。

HNSW 有三个需要重点掌握的参数。

| 参数 | 默认值 | 作用 | 增大参数的影响 |
|---|---:|---|---|
| `m` | 16 | 控制图中节点的连接规模 | 通常增加索引大小及构建开销，可能改善召回 |
| `ef_construction` | 64 | 控制构建图时的候选搜索规模 | 通常提高索引质量，但构建和插入变慢 |
| `ef_search` | 40 | 控制查询时的候选搜索规模 | 通常提高召回率，但查询延迟增加 |

前两个属于索引构建参数，修改时通常需要重新构建相应的索引结构。`ef_search` 属于查询参数，可以根据业务需求动态调整。

例如：

```sql
BEGIN;

SET LOCAL hnsw.ef_search = 100;

SELECT id, content
FROM items
ORDER BY embedding <=> '[0.9,0.2,0.1]'
LIMIT 2;

COMMIT;
```

使用 `SET LOCAL` 可以将参数修改限制在当前事务内，避免连接池复用时影响其他请求。

### 7.2 创建 IVFFlat 索引

```sql
CREATE INDEX items_ivfflat_idx
ON items
USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);
```

IVFFlat 主要有两个参数。

| 参数 | 作用 | 增大参数的影响 |
|---|---|---|
| `lists` | 构建索引时的聚类列表数量 | 划分更加细致，在固定 probes 时可能降低召回率 |
| `probes` | 查询时初始搜索的列表数量 | 通常提高召回率，但查询变慢 |

查询时可以设置：

```sql
SET ivfflat.probes = 10;
```

pgvector 官方文档给出了经验性的参数选择起点：

$$
\text{lists}\approx
\begin{cases}
N/1000, & N\leq 10^6\\
\sqrt{N}, & N>10^6
\end{cases}
$$

$$
\text{probes}\approx\sqrt{\text{lists}}
$$

其中，$N$ 为向量记录数量。参数需要取合法整数，并结合实际数据进行调整。

例如，具有约 10 万条向量的表，可以从 `lists = 100`、`probes = 10` 开始评估。这不是固定的最优参数。

上述 IVFFlat 建索引语句用于展示语法，不适合直接在前面只有三条记录的示例表上执行。IVFFlat 应在积累足够的代表性数据后建立索引。HNSW 与 IVFFlat 也不需要在正常业务中同时建立，应根据实际需要选择。参见 [pgvector — IVFFlat](https://github.com/pgvector/pgvector/tree/v0.8.6#ivfflat)。

### 7.3 为什么创建索引后查询仍然很慢

向量查询能否使用索引，与查询中的距离运算符、排序方式和执行计划有关。

例如，以下查询可以匹配余弦距离索引：

```sql
SELECT *
FROM items
ORDER BY embedding <=> '[0.9,0.2,0.1]'
LIMIT 5;
```

而以下写法虽然具有相同的精确排序含义，却不符合该 ANN 索引要求的排序表达式：

```sql
SELECT *
FROM items
ORDER BY
    1 - (embedding <=> '[0.9,0.2,0.1]') DESC
LIMIT 5;
```

pgvector 的 ANN 索引查询通常要求：

- 查询使用与索引操作符类匹配的距离运算符。
- 直接按照距离运算结果升序排列。
- 使用 `LIMIT` 限制返回数量。

例如，使用 `vector_cosine_ops` 创建的索引，应通过 `<=>` 进行检索。

即使 SQL 写法正确，PostgreSQL 优化器也可能认为全表扫描的成本更低，尤其是在数据量较小时。因此，应通过执行计划确认索引是否被使用，而不是仅凭是否创建索引进行判断。参见 [pgvector — Troubleshooting](https://github.com/pgvector/pgvector/tree/v0.8.6#troubleshooting)。

## 8. 向量检索与元数据过滤

### 8.1 结构化条件与向量查询

实际业务中的向量检索通常不是在全部数据中搜索，而是需要限制知识库、用户、租户、文档类型等条件。

例如：

```sql
SELECT id, content
FROM items
WHERE tenant_id = 10
ORDER BY embedding <=> '[0.9,0.2,0.1]'
LIMIT 5;
```

该示例假设 `items` 表已经增加 `tenant_id` 字段。

这种将结构化条件与向量距离查询结合的方式，是 pgvector 在 AI 全栈开发中的重要优势。

### 8.2 过滤条件对 ANN 检索的影响

当查询使用 pgvector 的 ANN 索引时，普通 `WHERE` 条件通常在向量索引产生候选记录后执行过滤。这可能导致最终返回的记录数量不足。

![图 7　ANN 候选记录经过条件过滤后数量减少的示意](assets/05-vector-storage-and-pgvector/07-ann-filtering.svg)

*图 7　ANN 候选记录经过条件过滤后数量减少的示意*

需要注意，这并不代表数据库中的合法记录不足，而可能是索引搜索范围不够大，导致符合条件的记录没有进入候选集合。

### 8.3 常见解决方法

| 解决方法 | 适用场景 |
|---|---|
| 增大 `hnsw.ef_search` | HNSW 候选范围不足 |
| 增大 `ivfflat.probes` | IVFFlat 搜索的聚类过少 |
| 启用迭代索引扫描 | 过滤后返回记录数量不足 |
| 为过滤字段建立 B-Tree 索引 | 过滤后只剩少量候选记录，适合精确检索 |
| 建立部分向量索引 | 经常按照少量固定类别查询 |
| 表分区或独立表 | 需要隔离不同数据集合 |

从 pgvector 0.8.0 开始，支持迭代索引扫描（Iterative Index Scan），可以在初始检索结果不足时自动扩大索引搜索范围，直到获得足够的记录或达到扫描限制。

例如，启用 HNSW 严格距离排序模式：

```sql
SET hnsw.iterative_scan = strict_order;
```

IVFFlat 可以使用：

```sql
SET ivfflat.iterative_scan = relaxed_order;
```

其中，`strict_order` 保证返回候选按照距离严格排序，但不代表结果变成全局精确最近邻；`relaxed_order` 允许返回结果存在少量顺序偏差，以改善召回表现。参见 [pgvector — Iterative Index Scans](https://github.com/pgvector/pgvector/tree/v0.8.6#iterative-index-scans)。

对于多租户 AI 系统，**不能为了提高检索召回率而取消租户过滤或权限检查。** 数据访问权限必须由可信的后端和数据库机制控制，不能由 LLM 自行决定。

## 9. 向量检索的性能评估与优化

### 9.1 召回率 Recall@K

在评估 ANN 索引时，可以将相同查询条件下的精确最近邻结果作为基准，判断 ANN 找回了多少真正的最近邻。

设精确检索结果集合为 $E_K$，近似检索结果集合为 $A_K$，在具有至少 K 条有效记录的情况下：

$$
\operatorname{Recall@K}
=\frac{|E_K\cap A_K|}{K}
$$

例如，精确检索得到 10 条最近邻记录，而 ANN 检索结果包含其中 8 条，则：

$$
\operatorname{Recall@10}
=\frac{8}{10}=0.8
$$

即索引召回率为 80%。

这里衡量的是 ANN 结果与精确向量检索结果的一致程度，而不是文档的真实业务相关性。完整的 RAG 检索质量评测在 [RAG-06《RAG 评测与故障分析》](../07-rag/06-rag-evaluation.md)中介绍。

### 9.2 召回率与查询延迟

![图 8　扩大 ANN 搜索范围时召回率与延迟的典型权衡](assets/05-vector-storage-and-pgvector/08-recall-latency-tradeoff.svg)

*图 8　扩大 ANN 搜索范围时召回率与延迟的典型权衡*

实际系统不应只追求最高召回率，也不应只追求最低查询延迟，而应在满足业务质量要求的前提下控制资源开销。

常见评估指标如下：

| 指标 | 含义 |
|---|---|
| Recall@K | ANN 索引找回精确最近邻的比例 |
| P50 延迟 | 查询延迟的中位数 |
| P95 延迟 | 95% 的查询能够在该时间内完成 |
| QPS | 每秒能够处理的查询数量 |
| 索引大小 | 向量索引占用的存储空间 |
| 构建时间 | 建立或重建向量索引所需时间 |

### 9.3 使用 EXPLAIN 分析向量查询

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, content
FROM items
ORDER BY embedding <=> '[0.9,0.2,0.1]'
LIMIT 5;
```

通过执行计划可以判断：

- 是否使用了 HNSW 或 IVFFlat 索引。
- 查询的实际执行时间。
- 扫描过程中访问的数据页数量。
- 过滤条件是否排除了大量候选记录。

如果需要获得精确检索结果作为评估基准，可以按照官方文档的方法，在独立事务内临时禁用 Index Scan：

```sql
BEGIN;

SET LOCAL enable_indexscan = off;

SELECT id
FROM items
ORDER BY embedding <=> '[0.9,0.2,0.1]'
LIMIT 5;

COMMIT;
```

应进一步通过执行计划确认实际未使用 ANN 索引，并在相同数据、查询条件及距离度量下比较结果。

通用执行计划分析方法参见 [DB-02《PostgreSQL 与数据库原理》](02-postgresql.md)。

### 9.4 常见性能优化方向

| 性能问题 | 优化方向 |
|---|---|
| 精确检索延迟过高 | 建立合适的 ANN 索引 |
| ANN 召回率不足 | 增大搜索范围，调整索引参数 |
| 向量索引占用空间过大 | 合理降低向量维度、评估半精度索引 |
| 索引构建速度过慢 | 批量写入后建索引，合理配置维护内存 |
| 过滤后返回记录不足 | 启用迭代扫描或调整过滤索引设计 |
| 大量更新和删除后性能下降 | 检查 VACUUM、索引膨胀及重建需求 |

性能优化应建立在实际测量基础上，不能仅根据向量数量或某个索引参数决定技术方案。

## 10. pgvector 在 AI 全栈开发中的应用

### 10.1 与 SQLAlchemy 集成

在 Python + FastAPI + SQLAlchemy 技术栈中，可以使用 pgvector-python 提供的向量类型和距离计算接口。

安装 Python 软件包：

```bash
pip install pgvector
```

假设已经通过 SQLAlchemy 定义好 `Base`，可以在 ORM 模型中声明向量字段：

```python
from pgvector.sqlalchemy import VECTOR
from sqlalchemy.orm import Mapped, mapped_column

class DocumentChunk(Base):
    __tablename__ = "document_chunks"

    id: Mapped[int] = mapped_column(primary_key=True)
    content: Mapped[str]
    embedding: Mapped[list[float]] = mapped_column(
        VECTOR(1536)
    )
```

以上为省略其他业务字段的 ORM 映射示例。

向量查询可以通过 `cosine_distance()` 完成：

```python
from sqlalchemy import select

stmt = (
    select(DocumentChunk)
    .order_by(
        DocumentChunk.embedding.cosine_distance(
            query_embedding
        )
    )
    .limit(5)
)

results = session.scalars(stmt).all()
```

其中，`query_embedding` 为 Embedding 模型生成的查询向量，`session` 为已建立的同步 SQLAlchemy Session。

ORM 主要负责将 Python 操作转换为数据库查询，实际向量计算和索引检索仍由 PostgreSQL 执行。参见 [pgvector-python — SQLAlchemy](https://github.com/pgvector/pgvector-python#sqlalchemy)。

SQLAlchemy 的完整使用方法参见 [BE-04《SQLAlchemy 与数据库访问》](../04-backend/04-orm-and-migrations.md)。

### 10.2 典型应用场景

| AI 应用 | pgvector 的作用 |
|---|---|
| RAG 知识库 | 检索相关文档片段 |
| Agent 长期记忆 | 检索与当前任务相关的历史记忆 |
| 语义缓存 | 查找语义相近的历史请求 |
| 智能推荐 | 检索具有相近特征的内容 |
| 工业知识问答 | 检索设备手册、维修记录和工艺文件 |

在这些应用中，需要特别注意向量及原始数据之间的一致性。当原始文本发生修改时，对应向量通常也需要重新生成；更换不兼容的 Embedding 模型时，则需要重新向量化并维护对应的索引。

### 10.3 pgvector 与专用向量数据库的选型

| 对比维度 | pgvector | 专用向量数据库 |
|---|---|---|
| 代表技术 | PostgreSQL + pgvector | Milvus、Qdrant |
| 数据管理 | 关系数据与向量统一管理 | 以向量检索为主要设计目标 |
| SQL 与 JOIN | 原生支持 | 取决于具体产品 |
| 系统复杂度 | 已使用 PostgreSQL 时较低 | 通常需要引入额外服务 |
| 扩展方式 | PostgreSQL 生态及相关扩展 | 通常提供专门的向量扩展机制 |
| 典型场景 | 企业知识库、常规 AI 应用 | 大规模向量检索、独立检索服务 |

对于以 PostgreSQL 为主要业务数据库的 AI 全栈项目，建议优先采用以下技术演进路线：

![从 pgvector 精确检索到 ANN 索引，再按需评估专用向量检索服务的技术演进路线](assets/05-vector-storage-and-pgvector/09-vector-storage-evolution.svg)

没有一个固定的向量数量能够作为从 pgvector 迁移至专用向量数据库的通用分界线。技术选型应综合考虑查询延迟、召回率、并发量、写入频率、硬件资源和运维成本。

专用向量检索服务在 [DB-06《全文搜索与专用向量检索服务》](06-search-engines.md)中进一步介绍。

## 11. 面向 AI 全栈开发岗位的掌握要求

| 知识点 | 掌握深度 |
|---|---|
| 向量数据库的概念与职责 | 熟练掌握 |
| KNN 与 ANN 的区别 | 熟练掌握 |
| HNSW 多层图结构 | 理解原理 |
| IVFFlat 聚类检索机制 | 理解原理 |
| HNSW 与 IVFFlat 的选型 | 熟练掌握 |
| pgvector 数据类型与距离运算符 | 熟练掌握 |
| 向量 SQL 查询与索引创建 | 熟练掌握 |
| 向量索引参数配置 | 熟练掌握 |
| 元数据过滤与召回率问题 | 熟练掌握 |
| 召回率与延迟的权衡 | 熟练掌握 |
| SQLAlchemy 向量查询 | 熟练掌握 |
| 半精度与向量量化 | 了解即可 |
| HNSW、IVF 底层算法实现 | 按需拓展 |
| 大规模分布式向量数据库设计 | 按需拓展 |

对于 AI 全栈开发岗位，重点不是从零实现一个向量数据库，而是能够正确使用现有向量检索技术，设计合理的数据模型，并解决检索质量与性能问题。

## 12. 知识自检

| 核心问题 | 参考答案 |
|---|---|
| pgvector 是独立的向量数据库吗？ | 不是，它是 PostgreSQL 的向量检索扩展。 |
| 精确检索与 ANN 有什么区别？ | 精确检索保证最近邻结果，ANN 通过缩小搜索范围换取查询效率。 |
| HNSW 为什么能够提高检索速度？ | 通过多层近邻图导航，避免遍历全部向量。 |
| IVFFlat 如何缩小搜索范围？ | 将向量划分为多个聚类，只搜索部分接近查询向量的列表。 |
| HNSW 和 IVFFlat 如何选择？ | 通常优先考虑 HNSW 的速度与召回率平衡；资源受限时评估 IVFFlat。 |
| `ef_construction` 与 `ef_search` 有什么区别？ | 前者控制索引构建时的搜索规模，后者控制查询时的搜索规模。 |
| `lists` 与 `probes` 有什么区别？ | 前者控制聚类列表数量，后者控制查询时初始搜索的列表数量。 |
| 为什么 pgvector 的内积运算符返回负数形式？ | 将最大内积搜索转换为距离升序搜索。 |
| 为什么创建向量索引后仍然可能执行全表扫描？ | 查询形式不匹配索引，或优化器认为全表扫描成本更低。 |
| 为什么使用 WHERE 后可能返回不足 K 条记录？ | ANN 索引产生的候选记录经过过滤后数量可能不足。 |
| 如何评价 ANN 索引的召回率？ | 比较 ANN 检索结果与相同条件下的精确最近邻结果。 |
| 为什么优先在 PostgreSQL 中使用 pgvector？ | 可以统一管理关系数据与向量，减少额外服务和数据同步成本。 |

## 参考资料

| 资料 | 主要参考内容 |
|---|---|
| [pgvector 0.8.6 官方文档](https://github.com/pgvector/pgvector/tree/v0.8.6) | 向量类型、查询语法、索引、参数及性能优化 |
| [pgvector — Indexing](https://github.com/pgvector/pgvector/tree/v0.8.6#indexing) | HNSW 与 IVFFlat 索引机制 |
| [pgvector — Filtering](https://github.com/pgvector/pgvector/tree/v0.8.6#filtering) | 条件过滤与迭代索引扫描 |
| [pgvector-python — SQLAlchemy](https://github.com/pgvector/pgvector-python#sqlalchemy) | Python 与 SQLAlchemy 向量查询 |
| [PostgreSQL — Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html) | 查询执行计划分析 |
| [HNSW 原始论文](https://arxiv.org/abs/1603.09320) | 分层近邻图与近似最近邻检索原理 |

*示例说明：本篇 SQL 和 Python 示例依据官方文档编写，未连接实际数据库运行验证。*
