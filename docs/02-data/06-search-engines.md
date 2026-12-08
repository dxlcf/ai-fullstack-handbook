---
read_date: null
is_read: false
mastery: null
---

# 全文搜索与专用向量检索服务

- **教程 ID：** DB-06
- **所属模块：** 数据库与数据存储（`03-data`）
- **学习优先级：** P1（进阶）
- **前置知识：** [DB-05《向量索引与 pgvector》](05-vector-storage-and-pgvector.md)
- **官方资料查阅日期：** 2026-12-01

## 1. 学习目标与适用范围

在 AI 知识库、企业搜索、RAG、Agent 长期记忆等应用中，PostgreSQL + pgvector 能够满足许多项目的数据存储与检索需求。

但是，当系统需要更加丰富的全文搜索能力、更高的向量检索吞吐量，或者需要独立扩展检索服务时，就有必要了解专门的搜索引擎和向量数据库。

本篇主要涉及以下技术：

| 技术类别 | 代表技术 | 主要职责 |
|---|---|---|
| 关系数据库全文搜索 | PostgreSQL Full Text Search | 在关系数据库中实现文本检索 |
| 专用搜索引擎 | Elasticsearch、OpenSearch | 全文搜索、条件过滤、聚合、向量检索 |
| 关系数据库向量扩展 | pgvector | 关系数据与向量的统一存储和检索 |
| 专用向量数据库 | Qdrant、Milvus | 高效向量检索、元数据过滤及独立扩展 |

对于 AI 全栈开发工程师，本篇的学习重点是理解这些技术的工作机制、数据组织方式、适用场景和工程选型，而不是掌握每种产品的全部 API 或集群运维方法。

HNSW、IVF 等向量索引原理归 DB-05；BM25 评分、混合检索与结果融合归 [RAG-03《检索策略与查询改写》](../06-rag/03-retrieval-and-query.md)。

## 2. 全文搜索的基本概念

### 2.1 什么是全文搜索

全文搜索（Full-text Search，FTS）是指对文本内容建立索引，并根据用户输入的词语、短语等条件查找相关文档的技术。

例如，某工业设备知识库包含以下文档：

| 文档 ID | 文档内容 |
|---|---|
| D1 | 主轴过热故障处理方法 |
| D2 | 主轴振动异常检测 |
| D3 | 电机过热故障诊断 |
| D4 | 设备定期维护规范 |

当用户搜索“主轴过热”时，搜索系统可以根据词项匹配和相关性评分返回相关文档，而不必要求文档内容与查询字符串完全一致。

全文搜索广泛应用于企业文档搜索、商品搜索、网站站内搜索、日志检索、技术知识库和 RAG 关键词检索。

### 2.2 不同查询方式的区别

| 查询方式 | 查询示例 | 主要特点 |
|---|---|---|
| SQL 精确查询 | `device_id = 'M001'` | 精确字段匹配 |
| SQL 模糊查询 | `LIKE '%主轴%'` | 字符串模式匹配 |
| 全文搜索 | 搜索“主轴过热” | 词项匹配与相关性排序 |
| 向量检索 | 搜索“设备运行温度异常” | 基于向量相似度查找相关内容 |

全文搜索不等同于 SQL 的 `LIKE` 查询。

`LIKE` 主要解决字符模式匹配问题，而全文搜索通常涉及文本分析、倒排索引、相关性排序、短语匹配等机制。

向量检索则能够补充传统全文搜索在语义匹配方面的不足。

例如：

- 搜索故障代码 `E1024`，适合使用精确字段匹配或关键词检索。
- 搜索“机器运行时温度太高怎么办”，适合使用语义向量检索。
- 搜索“E1024 故障应该如何处理”，可以结合关键词检索与向量检索。

## 3. 倒排索引（Inverted Index）

### 3.1 正排索引与倒排索引

假设有以下三个已经分词的文档：

| 文档 ID | 词项 |
|---|---|
| D1 | 主轴、过热、故障 |
| D2 | 主轴、振动、检测 |
| D3 | 电机、过热、故障 |

从文档出发，可以获得该文档包含的词项。这种映射关系称为正排关系。

倒排索引则反过来建立从词项到文档的映射关系。

![从文档到词项的正排关系，以及从词项到文档的倒排索引](assets/06-search-engines/01-inverted-index.svg)

*图 1　从文档到词项的正排关系，以及从词项到文档的倒排索引*

通过倒排索引，系统可以直接定位包含指定词项的文档，而不必逐篇扫描全部文档内容。

### 3.2 倒排索引的基本组成

倒排索引通常由两个核心部分构成。

| 组成部分 | 英文名称 | 作用 |
|---|---|---|
| 词项字典 | Term Dictionary | 保存索引中的词项 |
| 倒排列表 | Posting List | 保存包含对应词项的文档及相关信息 |

倒排列表除了记录文档 ID，还可以根据索引配置记录词频、词项位置、字符偏移量等信息。

| 信息 | 主要用途 |
|---|---|
| Document ID | 定位匹配文档 |
| Term Frequency | 计算相关性 |
| Position | 支持短语及位置匹配 |
| Offset | 支持搜索结果高亮 |

不同搜索引擎和字段配置实际保存的信息可能不同。

### 3.3 倒排索引的查询过程

假设查询条件是同时包含“主轴”和“过热”。

```text
主轴 → [D1, D2]
过热 → [D1, D3]

AND 交集 → [D1]
OR  并集 → [D1, D2, D3]
```

搜索引擎可以通过倒排列表的交集、并集及其他操作确定候选文档，再计算相关性分数并排序。

现代搜索引擎还会使用压缩、跳跃结构及评分剪枝等技术提高检索效率。

**倒排索引主要解决如何快速找到包含相关词项的文档，BM25 等评分算法则解决如何评价和排序这些文档。**

### 3.4 倒排索引与向量索引的区别

| 对比维度 | 倒排索引 | 向量索引 |
|---|---|---|
| 索引对象 | 离散词项 | 数值向量 |
| 基本映射 | 词项到文档 | 向量空间中的近邻关系等 |
| 检索依据 | 词项匹配 | 向量距离或相似度 |
| 代表结构 | Posting List | HNSW、IVF |
| 主要优势 | 关键词、术语、编号检索 | 语义相似性检索 |
| 主要应用 | 全文搜索 | 语义搜索、推荐、RAG |

两类索引具有互补性，可以同时存在于一个检索系统中。

## 4. 文本分析与分词

### 4.1 Analyzer 的工作机制

原始文本在建立倒排索引之前，通常需要经过文本分析（Text Analysis）。

以 Elasticsearch 的分析器（Analyzer）为例，其基本处理流程如下。

![文本分析器的典型处理流程，以去除 HTML 标签和小写转换为例](assets/06-search-engines/02-text-analysis.svg)

*图 2　文本分析器的典型处理流程，以去除 HTML 标签和小写转换为例*

Elasticsearch 的 Analyzer 由三类组件组成。

| 组件 | 主要职责 | 示例 |
|---|---|---|
| Character Filter | 对原始字符进行预处理 | 去除 HTML 标签 |
| Tokenizer | 将文本拆分为词项 | 拆分英文单词、中文分词 |
| Token Filter | 对词项进行转换 | 小写转换、停用词处理、同义词处理 |

一个 Analyzer 包含一个 Tokenizer，以及零个或多个 Character Filter 和 Token Filter。参见 [Elasticsearch — Anatomy of an Analyzer](https://www.elastic.co/docs/manage-data/data-store/text-analysis/anatomy-of-an-analyzer)。

### 4.2 中文分词

英文文本通常可以根据空格和标点进行初步切分，而中文没有明确的单词分隔符。

例如，“主轴温度异常检测”可以按照不同规则切分为：

```text
按单字切分：
主 / 轴 / 温 / 度 / 异 / 常 / 检 / 测

按词语切分：
主轴 / 温度 / 异常 / 检测
```

切分方式会直接影响索引中的词项及最终搜索结果。

Elasticsearch 中常见的中文分析方案包括 SmartCN、ICU，以及社区提供的 IK Analysis 等。具体可用性需要结合产品版本和部署环境确认。参见 [Elasticsearch — Analysis Plugins](https://www.elastic.co/docs/reference/elasticsearch/plugins/analysis-plugins) 和 [IK Analysis](https://github.com/infinilabs/analysis-ik)。

在工业知识库中，还需要特别关注专业术语、设备型号、故障代码、中英文混合文本以及缩写。

例如，`CNC`、`PLC`、`S7-1200`、`E1024` 等内容不一定适合普通自然语言分词规则。

### 4.3 索引时分析与查询时分析

全文搜索包含两个分析阶段。

| 阶段 | 分析对象 | 目的 |
|---|---|---|
| Index-time Analysis | 待索引文档 | 生成倒排索引中的词项 |
| Search-time Analysis | 用户查询 | 生成用于检索的词项 |

通常需要保证两个阶段的分析规则相互兼容，但不要求完全相同。

如果索引时和查询时的词项处理规则不匹配，可能出现文档明明包含相关内容却无法检索到的问题。

Elasticsearch 提供 `_analyze` API，可以帮助开发者检查文本经过分析器后产生的词项。

修改索引时的分析规则通常需要重新索引已有文档，因为旧文档的倒排索引不会自动按照新规则生成。

## 5. PostgreSQL 全文搜索

在引入独立搜索引擎之前，可以先评估 PostgreSQL 自带的全文搜索能力。

PostgreSQL 提供以下核心数据类型和函数。

| 类型或函数 | 作用 |
|---|---|
| `tsvector` | 保存经过文本处理的词位（Lexeme）及相关信息 |
| `tsquery` | 表示全文搜索查询条件 |
| `to_tsvector()` | 将文本转换为 `tsvector` |
| `plainto_tsquery()` | 将普通文本转换为查询条件 |
| `@@` | 判断文本是否满足全文搜索条件 |
| `ts_rank()` | 计算文本相关性分数 |
| GIN | 加速全文搜索的倒排索引类型 |

PostgreSQL 通常优先使用 GIN 索引加速全文搜索。参见 [PostgreSQL 18 — Full Text Search](https://www.postgresql.org/docs/18/textsearch.html)。

假设已经存在包含 `id` 和 `content` 字段的 `documents` 表，可以创建全文搜索索引：

```sql
CREATE INDEX idx_documents_fts
ON documents
USING GIN (to_tsvector('english', content));
```

执行全文搜索：

```sql
SELECT id, content
FROM documents
WHERE to_tsvector('english', content)
      @@ plainto_tsquery('english', 'motor failure');
```

这里使用英文文本搜索配置演示基本机制。中文全文搜索通常需要额外的分词方案，不能直接将英文配置用于高质量中文检索。

PostgreSQL 全文搜索的主要优势是能够与关系数据、事务、SQL 查询和 pgvector 集成，减少额外服务的维护成本。

如果项目对全文搜索功能的需求相对简单，没有必要一开始就引入 Elasticsearch。

## 6. Elasticsearch 与 OpenSearch

### 6.1 基本概念

Elasticsearch 和 OpenSearch 都是基于 Apache Lucene 构建的搜索与分析引擎。

Lucene 是提供文本索引、搜索和相关性计算等能力的底层搜索库，而 Elasticsearch 和 OpenSearch 在此基础上提供网络接口、分布式存储、集群管理及其他搜索功能。

| 技术 | 定位 |
|---|---|
| Apache Lucene | 底层搜索库 |
| Elasticsearch | 分布式搜索与分析引擎 |
| OpenSearch | 独立发展的分布式搜索与分析引擎 |

OpenSearch 源于 Elasticsearch 7.10.2 的分支，之后形成了独立的技术生态。两者的基本概念相近，但当前版本的 API、插件及功能不应假定完全兼容。

### 6.2 数据组织模型

Elasticsearch 和 OpenSearch 主要以 JSON 文档的形式组织数据。

| 概念 | 说明 | 关系数据库中的近似概念 |
|---|---|---|
| Index | 逻辑文档集合 | Table |
| Document | 单条 JSON 文档 | Row |
| Field | 文档中的字段 | Column |
| Mapping | 字段类型及索引规则 | Schema |
| Document ID | 文档标识 | Primary Key |

这里仅进行概念类比，搜索引擎不具备与关系数据库完全相同的事务、关系约束和查询语义。

例如，一个用于知识库搜索的文档可以表示为：

```json
{
  "chunk_id": "doc001_chunk003",
  "document_id": "doc001",
  "tenant_id": "company_a",
  "title": "主轴维修手册",
  "content": "主轴温度异常时应检查冷却系统。",
  "fault_code": "E1024",
  "category": "maintenance",
  "version": 2
}
```

文档写入搜索引擎后，系统根据 Mapping 为不同字段建立相应的索引结构。

### 6.3 Mapping 与字段类型

Mapping 是搜索引擎中非常重要的数据设计机制，它决定字段如何存储、分析和检索。

| 字段类型 | 用途 |
|---|---|
| `text` | 自然语言全文搜索 |
| `keyword` | 精确匹配、分类、聚合及排序 |
| `integer` / `long` | 整数及范围查询 |
| `float` / `double` | 浮点数 |
| `date` | 时间查询 |
| `boolean` | 布尔条件 |
| `object` | JSON 对象 |
| `nested` | 需要保持对象内部字段关联的对象数组 |

Elasticsearch 中最需要理解的是 `text` 和 `keyword` 的区别。

![text 与 keyword 字段的索引及查询区别](assets/06-search-engines/03-text-and-keyword.svg)

*图 3　text 与 keyword 字段的索引及查询区别（采用默认分析行为）*

一个字符串字段还可以通过 Multi-fields 同时建立 `text` 和 `keyword` 两种索引形式，以满足不同查询需求。参见 [Elasticsearch — Text Field](https://www.elastic.co/docs/reference/elasticsearch/mapping-reference/text) 和 [Keyword Field](https://www.elastic.co/docs/reference/elasticsearch/mapping-reference/keyword)。

下面是一个 Elasticsearch 索引定义示例：

```http
PUT /knowledge_chunks
{
  "mappings": {
    "properties": {
      "chunk_id": {
        "type": "keyword"
      },
      "tenant_id": {
        "type": "keyword"
      },
      "title": {
        "type": "text"
      },
      "content": {
        "type": "text"
      },
      "fault_code": {
        "type": "keyword"
      },
      "version": {
        "type": "integer"
      }
    }
  }
}
```

在实际项目中，还需要根据语言、检索需求和数据特点配置合适的分析器。

### 6.4 集群、节点、分片与副本

Elasticsearch 和 OpenSearch 能够将索引数据分布到多个节点上。

| 概念 | 英文名称 | 职责 |
|---|---|---|
| 集群 | Cluster | 共同提供搜索服务的一组节点 |
| 节点 | Node | 集群中的一个服务实例 |
| 分片 | Shard | 索引数据的一部分 |
| 主分片 | Primary Shard | 承担对应数据的主要写入职责 |
| 副本分片 | Replica Shard | 主分片的冗余副本，支持容错及读取 |

![搜索引擎的分片与副本组织示意](assets/06-search-engines/04-shards-and-replicas.svg)

*图 4　搜索引擎的分片与副本组织示意*

分片和副本承担不同职责。

**分片主要解决数据容量和计算负载的分布问题，副本主要解决数据冗余、可用性及读取能力问题。**

例如，搜索请求到达协调节点后，协调节点通常会将请求分发至相关分片的一份可用副本，收集各分片结果，再合并形成最终搜索结果。参见 [Elasticsearch — Clusters, Nodes and Shards](https://www.elastic.co/docs/deploy-manage/distributed-architecture/clusters-nodes-shards)。

分片数量并不是越多越好。过多分片会增加内存、文件管理、请求分发和结果合并的开销；副本也会增加存储与写入成本。

### 6.5 数据写入与近实时搜索

Elasticsearch 基于 Lucene 的 Segment（段）组织索引数据。

Segment 可以理解为组成搜索索引的、可独立搜索的数据单元。已有 Segment 的索引内容基本不可变，更新和删除通过新增记录、删除标记等机制处理，系统会在后台合并 Segment。

Elasticsearch 的典型写入机制可以简化为：

![索引数据的搜索可见性与 Segment 合并机制](assets/06-search-engines/05-refresh-and-merge.svg)

*图 5　索引数据的搜索可见性与 Segment 合并机制（简化示意，不包含完整持久化流程）*

Elasticsearch 采用近实时搜索（Near Real-Time Search，NRT）机制。

这意味着写入请求成功后，新文档不一定立即能够通过搜索接口查询到，而需要等待 Refresh 操作使索引变化对搜索可见。

Refresh 与数据持久化并不是同一个概念。Elasticsearch 还使用事务日志（Translog）等机制支持数据恢复。

如果业务需要在写入后等待搜索可见，可以考虑使用 `refresh=wait_for`，但不应为了立即可见而对每次写入强制执行 Refresh。参见 [Elasticsearch — Near Real-Time Search](https://www.elastic.co/docs/manage-data/data-store/near-real-time-search) 和 [Refresh Parameter](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/refresh-parameter)。

### 6.6 Query DSL 与基本查询

Elasticsearch 使用基于 JSON 的 Query DSL（Domain-Specific Language，领域专用语言）表达搜索条件。

| 查询类型 | 主要作用 |
|---|---|
| `match` | 经过文本分析的全文搜索 |
| `term` | 精确词项匹配 |
| `match_phrase` | 短语匹配 |
| `range` | 数值或时间范围查询 |
| `bool` | 组合多个查询条件 |

例如，在指定租户的知识库中搜索“主轴过热”：

```http
POST /knowledge_chunks/_search
{
  "size": 10,
  "query": {
    "bool": {
      "must": [
        {
          "match": {
            "content": "主轴过热"
          }
        }
      ],
      "filter": [
        {
          "term": {
            "tenant_id": "company_a"
          }
        }
      ]
    }
  }
}
```

其中：

| 条件 | 作用 |
|---|---|
| `size` | 限制返回结果数量 |
| `must` | 必须满足，并可参与相关性评分 |
| `filter` | 必须满足，但不参与相关性评分 |
| `should` | 用于可选匹配、加分或组合查询 |
| `must_not` | 排除符合指定条件的文档 |

`should` 是否必须满足取决于其他布尔条件以及 `minimum_should_match` 配置。参见 [Elasticsearch — Boolean Query](https://www.elastic.co/docs/reference/query-languages/query-dsl/query-dsl-bool-query)。

在 AI 应用中，全文搜索条件通常负责相关性匹配，而租户、知识库、文档状态等条件通常作为过滤条件。

### 6.7 向量检索与其他能力

现代 Elasticsearch 和 OpenSearch 不再局限于传统全文搜索。

| 能力 | 应用场景 |
|---|---|
| 全文搜索 | 文档、商品、知识库搜索 |
| 搜索结果高亮 | 展示命中的关键词 |
| Aggregation | 分类统计、搜索筛选 |
| 向量检索 | 语义搜索、推荐、RAG |
| 混合检索 | 结合关键词与语义检索 |

Elasticsearch 提供 `dense_vector` 等向量字段及 kNN 查询能力，OpenSearch 也提供专门的向量搜索功能。参见 [Elasticsearch — Dense Vector Field](https://www.elastic.co/docs/reference/elasticsearch/mapping-reference/dense-vector) 和 [OpenSearch — Vector Search](https://docs.opensearch.org/latest/vector-search/)。

因此，如果企业已经使用 Elasticsearch 或 OpenSearch，且现有系统的向量检索能力能够满足要求，可以直接评估其作为 RAG 检索基础设施的可行性，而不必额外部署一个向量数据库。

## 7. 专用向量检索服务

### 7.1 为什么需要专用向量数据库

pgvector 能够在 PostgreSQL 中实现高效的向量存储与检索，但部分 AI 应用的主要计算负载来自向量搜索，而非传统关系查询。

专用向量数据库主要针对这类负载设计，通常在向量索引管理、过滤检索、资源配置、分布式扩展等方面提供更专门的能力。

代表技术包括 Qdrant、Milvus、Weaviate 和 Pinecone 等。

本篇重点介绍 Qdrant 和 Milvus。

### 7.2 通用数据存储模型

专用向量数据库通常采用以下逻辑数据模型。

![专用向量数据库中记录、向量与元数据的组织关系](assets/06-search-engines/06-vector-data-model.svg)

*图 6　专用向量数据库中记录、向量与元数据的组织关系*

| 数据组成 | 主要职责 |
|---|---|
| Collection | 组织一组可检索记录 |
| ID | 唯一定位向量记录 |
| Vector | 保存 Embedding 向量 |
| Metadata | 保存租户、文档、分类等信息 |
| Vector Index | 加速向量相似度检索 |
| Metadata Index | 加速结构化条件过滤 |

不同产品对记录、元数据和集合的具体命名有所不同，但其基本职责相似。

## 8. Qdrant

### 8.1 基本定位

Qdrant 是使用 Rust 开发的向量数据库和检索引擎，提供向量存储、相似度检索、元数据过滤、稀疏向量检索及分布式部署能力。

Qdrant 的核心概念相对直观。

| 概念 | 说明 |
|---|---|
| Collection | Point 的集合 |
| Point | 一条包含 ID、向量及可选 Payload 的记录 |
| Vector | 稠密向量、稀疏向量等 |
| Payload | 与向量关联的 JSON 元数据 |
| Payload Index | 用于加速元数据过滤的索引 |

一个 Collection 可以配置多个命名向量，不同命名向量可以具有各自的维度及距离度量。参见 [Qdrant — Manage Data](https://qdrant.tech/documentation/manage-data/)。

### 8.2 向量记录与查询

例如，Qdrant 中的一条 Point 可以表示为：

```json
{
  "id": 101,
  "vector": [0.12, 0.35, -0.21],
  "payload": {
    "chunk_id": "doc001_chunk003",
    "document_id": "doc001",
    "tenant_id": "company_a",
    "content": "主轴温度异常时应检查冷却系统。"
  }
}
```

这里使用三维向量简化演示，真实 Embedding 的维度由模型决定。

假设已经创建名为 `knowledge_chunks` 的 Collection，配置三维向量与余弦相似度，并写入相关记录，可以执行以下 Qdrant REST API 查询：

```http
POST /collections/knowledge_chunks/points/query
{
  "query": [0.15, 0.31, -0.20],
  "filter": {
    "must": [
      {
        "key": "tenant_id",
        "match": {
          "value": "company_a"
        }
      }
    ]
  },
  "limit": 5,
  "with_payload": true
}
```

该查询在指定租户的数据范围内进行向量检索，并返回最多 5 条相关记录及其 Payload。参见 [Qdrant — Query Points](https://api.qdrant.tech/api-reference/search/query-points)。

在 Python 后端中，可以通过官方 `qdrant-client` SDK 完成 Collection 管理、向量写入、过滤查询和删除等操作。

### 8.3 Payload Index

Qdrant 的重要特点之一是能够将向量索引与 Payload Index 结合起来进行过滤检索。

例如，企业知识库经常需要根据以下字段过滤数据：

| 字段 | 过滤目的 |
|---|---|
| `tenant_id` | 租户隔离 |
| `knowledge_base_id` | 限制知识库范围 |
| `document_id` | 限制文档范围 |
| `category` | 知识分类 |
| `version` | 文档版本控制 |

为频繁使用的过滤字段创建 Payload Index，有助于减少过滤开销，并使查询规划能够结合过滤条件选择合适的检索方式。参见 [Qdrant — Indexing](https://qdrant.tech/documentation/manage-data/indexing/)。

但索引本身需要消耗存储、内存及维护资源，因此应围绕实际查询需求建立索引。

### 8.4 适用场景

Qdrant 适合需要独立向量检索服务、具有较多元数据过滤条件的 RAG 系统、企业语义搜索、推荐系统和 Agent 长期记忆等应用。

它支持单节点部署，也支持通过分片和副本构建分布式服务。参见 [Qdrant — Distributed Deployment](https://qdrant.tech/documentation/scaling/distributed_deployment/)。

对于采用 Python 和 FastAPI 的开发者，在需要从 pgvector 扩展至专用向量服务时，Qdrant 是值得优先评估的方案之一。

## 9. Milvus

### 9.1 基本定位

Milvus 是面向向量数据存储、大规模相似度搜索和分布式检索场景的开源向量数据库。

它支持多种向量索引、标量过滤、稀疏向量检索及混合搜索能力。

Milvus 的核心数据概念包括：

| 概念 | 说明 |
|---|---|
| Collection | 数据集合 |
| Entity | 集合中的一条记录 |
| Schema | 集合字段及数据类型定义 |
| Primary Key | 记录主键 |
| Vector Field | 向量字段 |
| Scalar Field | 字符串、数值等非向量字段 |
| Partition | Collection 内部的数据划分 |
| Segment | 底层数据组织及处理单元 |

与 Qdrant 的 Payload 模型相比，Milvus 更强调 Collection Schema 和字段类型设计。Milvus 也支持动态字段等灵活的数据组织方式。参见 [Milvus — Schema](https://milvus.io/docs/schema.md)。

### 9.2 Milvus 的基本架构

Milvus 的分布式架构强调存储与计算分离。

以 Milvus 2.6 系列的架构为背景，可以将主要职责简化为以下几个层次。

![Milvus 分布式架构的逻辑职责划分](assets/06-search-engines/07-milvus-architecture.svg)

*图 7　Milvus 分布式架构的逻辑职责划分（简化示意，并非实际 RPC 调用拓扑）*

这种架构使数据存储、索引构建、流式写入和历史数据查询等负载能够进行相对独立的资源配置。

其优势是具有较灵活的扩展能力，但同时也增加了系统部署、资源调度和故障诊断的复杂性。参见 [Milvus 2.6 — Architecture Overview](https://milvus.io/docs/v2.6.x/architecture_overview.md)。

### 9.3 数据操作与检索一致性

Milvus 中的典型使用流程包括定义 Collection Schema、创建 Collection、写入数据、建立索引、加载集合及执行向量查询。部分步骤可以由客户端高级接口自动完成。

Python 应用可以通过官方 PyMilvus SDK 使用这些功能。

Milvus 还提供多种查询一致性级别（Consistency Level）。

| 一致性级别 | 基本含义 |
|---|---|
| Strong | 查询等待满足较严格的最新数据可见性要求 |
| Session | 支持同一客户端会话读取自身写入的数据 |
| Bounded | 允许一定范围的数据可见性滞后 |
| Eventually | 允许读取尚未完全同步的数据视图 |

Milvus 2.6 系列默认使用 Bounded 一致性级别。参见 [Milvus 2.6 — Consistency Level](https://milvus.io/docs/v2.6.x/tune_consistency.md)。

对于 AI 知识库，这意味着需要区分数据写入成功与数据能够被在线检索到之间的差异，并根据业务要求设计相应的一致性策略。

这里的一致性级别主要涉及查询的数据可见性，不等同于 PostgreSQL 中的事务隔离级别。

### 9.4 适用场景

Milvus 值得在以下场景中重点评估：大规模企业知识库、大规模图像或多模态向量检索、高并发语义搜索，以及需要独立扩展向量存储和查询计算资源的系统。

Milvus 也提供适用于较轻量场景的运行方式，不是只有超大规模项目才能使用 Milvus。

对于普通 AI 全栈开发岗位，理解其数据模型、基本检索方式、架构特点与技术选型即可，无需深入掌握其分布式组件源码和集群运维细节。

## 10. AI 全栈应用中的检索基础设施

### 10.1 典型存储架构

在企业知识库中，通常没有必要使用同一种数据库处理所有数据。

![采用独立全文搜索与向量检索服务的知识库存储架构](assets/06-search-engines/08-knowledge-storage-architecture.svg)

*图 8　采用独立全文搜索与向量检索服务的知识库存储架构*

上述架构是一种可选方案，并不是所有 AI 应用都必须部署全部组件。

| 存储组件 | 数据职责 |
|---|---|
| PostgreSQL | 用户、租户、权限、知识库、文档元数据及业务状态 |
| 对象存储 | 原始文件及大型二进制数据 |
| Redis | 缓存、临时状态 |
| Elasticsearch / OpenSearch | 文本搜索索引及可检索字段 |
| Qdrant / Milvus | Embedding 向量及检索所需元数据 |

在这种架构下，PostgreSQL 通常作为业务数据的权威来源（Source of Truth），搜索索引与向量索引作为面向检索需求构建的数据副本。

### 10.2 多存储系统的数据一致性

引入独立检索服务后，一个重要问题是如何保证业务数据库与检索索引之间的数据一致性。

例如，用户删除了一份知识库文档：

```text
PostgreSQL：文档已删除
对象存储：原始文件已删除
Elasticsearch：旧文本索引仍然存在
Qdrant：旧向量记录仍然存在
```

此时，RAG 系统仍有可能检索到已删除的知识内容。

由于这些系统是相互独立的服务，PostgreSQL 事务不能直接保证其他系统中的操作同时成功。

常见的解决方式是使用事务性发件箱（Transactional Outbox）模式或可靠的变更事件机制，驱动异步索引同步。

![通过事务性发件箱与异步任务实现跨存储索引同步](assets/06-search-engines/09-outbox-index-sync.svg)

*图 9　通过事务性发件箱与异步任务实现跨存储索引同步*

这种机制仍然存在短暂的数据不一致窗口，但能够降低业务事务成功后索引更新事件丢失的风险。

工程实现中需要关注稳定的记录 ID、幂等更新、失败重试、版本顺序、删除传播及定期对账。

### 10.3 索引版本管理

以下变化可能需要重新建立索引：

| 变化 | 处理方式 |
|---|---|
| 更换文本分词器 | 重新分析并构建受影响的文本索引 |
| 修改不兼容的字段类型 | 创建新的 Mapping 和索引 |
| 更换 Embedding 模型 | 重新计算向量并建立索引 |
| 修改向量维度 | 创建匹配新维度的索引或 Collection |
| 修改部分索引配置 | 根据产品能力调整或重建索引 |

生产系统可以通过版本化索引和别名（Alias）降低索引迁移对在线服务的影响。

```text
knowledge_chunks_v1   ← 当前索引
knowledge_chunks_v2   ← 正在构建的新索引

knowledge_chunks_current
          ↓
         v1
```

新索引完成数据迁移、增量同步和质量验证后，再将别名切换到新索引。

这种方式能够减少迁移期间的服务中断，并在保留旧索引的情况下提供一定的回滚能力。

### 10.4 权限过滤与数据安全

向量检索和全文搜索都可能返回敏感的企业知识，因此检索权限是 AI 应用的重要安全边界。

基本原则是：

- 由可信后端根据认证身份和业务权限生成过滤条件。
- 在全文搜索、向量检索及其他检索渠道统一实施访问控制。
- 不允许用户或 LLM 任意指定、覆盖租户及权限范围。
- 对权限撤销、文档删除等变化及时同步，并在必要时依据权威业务数据再次校验。
- 不将数据库凭据或检索服务管理接口直接暴露给浏览器。

尤其需要注意，不能仅依赖异步索引中的旧权限字段处理权限撤销，也不能让未授权文档进入 LLM 上下文后再尝试删除敏感内容。

## 11. 技术选型

### 11.1 主流方案对比

| 对比维度 | PostgreSQL + pgvector | Elasticsearch / OpenSearch | Qdrant | Milvus |
|---|---|---|---|---|
| 核心定位 | 关系数据与向量检索 | 搜索与分析 | 专用向量检索 | 专用向量检索 |
| 全文搜索 | PostgreSQL FTS | 丰富 | 支持文本及稀疏检索能力 | 支持全文及稀疏检索能力 |
| 向量检索 | 支持 | 支持 | 核心能力 | 核心能力 |
| 元数据过滤 | SQL | Query DSL | Payload Filter | Scalar Filter |
| 复杂关系查询 | 强 | 非主要能力 | 非主要能力 | 非主要能力 |
| 独立检索扩展 | 需结合数据库架构 | 支持 | 支持 | 支持 |
| 初期部署复杂度 | 较低，已有 PostgreSQL 时 | 中等 | 单节点模式较低 | 随部署模式变化 |
| 典型应用 | AI 应用业务数据库及知识库 | 企业搜索、日志、混合检索 | RAG、语义搜索 | 大规模向量检索 |

不同产品的能力正在不断交叉。例如，搜索引擎提供向量检索，向量数据库也提供全文搜索和稀疏检索能力。

因此，不能简单地认为 Elasticsearch 只能进行关键词搜索，或者 Qdrant、Milvus 只能进行向量搜索。

实际选型应基于具体版本、查询负载、检索质量和运维条件。

### 11.2 选型决策

![面向 AI 应用的检索基础设施选型思路](assets/06-search-engines/10-search-selection.svg)

*图 10　面向 AI 应用的检索基础设施选型思路*

对于 AI 全栈开发，可以采用以下技术演进路线。

| 应用阶段 | 推荐评估方案 |
|---|---|
| 原型、小型知识库 | PostgreSQL + pgvector |
| 需要基础全文搜索 | PostgreSQL FTS + pgvector |
| 需要丰富的全文搜索功能 | Elasticsearch / OpenSearch |
| 需要独立向量检索服务 | Qdrant / Milvus |
| 已有成熟搜索引擎基础设施 | 优先评估现有系统的向量检索能力 |
| 单一服务无法满足复杂检索需求 | 组合全文搜索与专用向量检索服务 |

不存在一个固定的向量数量，可以作为 pgvector 与专用向量数据库之间的通用选型分界线。

例如，一百万条向量的存储与检索成本，还取决于向量维度、数据类型、索引结构、过滤条件、并发量、更新频率和硬件资源。

### 11.3 性能评估维度

| 指标 | 主要用途 |
|---|---|
| Recall@K | 评估检索召回能力 |
| P95 / P99 Latency | 评估尾部查询延迟 |
| QPS | 评估查询吞吐量 |
| Indexing Throughput | 评估数据写入与索引构建能力 |
| Indexing Lag | 评估业务变化到检索可见之间的延迟 |
| Memory Usage | 评估向量及索引内存开销 |
| Disk Usage | 评估数据、索引和副本存储成本 |
| Recovery Time | 评估故障恢复能力 |

性能比较应尽量使用相同的数据集、Embedding 模型、检索质量目标和硬件条件，并包含实际业务中的元数据过滤与并发请求。

不能仅根据某个产品公开的峰值 QPS 或单次查询延迟判断其是否适合当前系统。

## 12. 常见工程问题与解决思路

| 问题 | 可能原因 | 解决思路 |
|---|---|---|
| 明明包含关键词却无法搜索到 | 分词规则不匹配 | 检查 Analyzer 和实际索引词项 |
| 故障代码无法精确匹配 | 字段使用了 `text` 类型 | 使用合适的 `keyword` 字段 |
| 新文档写入后无法立即搜索 | Refresh 或查询一致性机制 | 检查搜索可见性及同步状态 |
| 添加过滤条件后查询变慢 | 缺少合适的元数据索引 | 检查字段索引及查询计划 |
| 向量检索结果不准确 | 模型、距离度量或索引参数不合理 | 检查配置并进行检索评测 |
| 更换模型后检索质量下降 | 混用了不同模型的向量空间 | 重新向量化并管理索引版本 |
| 删除文档后仍然能够搜索到 | 跨系统删除传播失败 | 重试、对账及权威状态校验 |
| 检索到其他租户的数据 | 权限过滤错误或缺失 | 实施统一的后端授权机制 |
| 搜索引擎资源占用过高 | 分片过多、索引配置不合理 | 分析负载并调整资源与索引 |
| 多套检索服务维护困难 | 系统过度设计 | 根据实际需求合并或简化技术栈 |

## 13. 面向 AI 全栈开发岗位的掌握要求

本篇属于 P1 进阶知识，不要求达到搜索引擎开发工程师或专业数据库运维工程师的技术深度。

| 知识点 | 建议掌握程度 |
|---|---|
| 全文搜索与倒排索引 | 掌握 |
| Analyzer 与中文分词 | 掌握 |
| `text` 与 `keyword` 的区别 | 掌握 |
| Elasticsearch 基本查询及过滤 | 能够阅读和编写 |
| Cluster、Node、Shard、Replica | 理解 |
| Segment、Refresh、Merge | 理解基本机制 |
| PostgreSQL 全文搜索 | 能够基本使用 |
| Qdrant 数据模型及查询 | 能够基本使用 |
| Milvus 数据模型及架构 | 理解 |
| 多存储系统索引同步 | 掌握设计原则 |
| 检索权限及索引生命周期 | 掌握 |
| 检索基础设施技术选型 | 能够独立分析 |
| Lucene 底层源码 | 暂不深入 |
| 分布式向量数据库集群调优 | 按岗位需求学习 |

建议优先掌握 PostgreSQL + pgvector，在此基础上学习 Elasticsearch 或 OpenSearch 的基本全文搜索机制，以及 Qdrant 的基本向量检索接口。Milvus 则可以根据目标岗位和数据规模进一步学习。

## 14. 知识自检

### DB-06 知识掌握进度

- [ ] 能够解释全文搜索、SQL 模糊查询和向量检索的区别。
- [ ] 能够根据简单文档构建倒排索引并解释 AND、OR 查询过程。
- [ ] 能够解释 Analyzer 的三个基本组成部分。
- [ ] 能够解释 text 与 keyword、match 与 term 的区别。
- [ ] 能够解释 Elasticsearch 中分片和副本的不同职责。
- [ ] 能够解释为什么搜索引擎写入成功后不一定立即搜索可见。
- [ ] 能够说明 Qdrant 的 Collection、Point、Vector 和 Payload 之间的关系。
- [ ] 能够解释 Milvus 存储与计算分离架构的基本价值。
- [ ] 能够设计业务数据库与检索索引之间的数据同步机制。
- [ ] 能够分析多租户知识库中的检索权限和数据泄露风险。
- [ ] 能够根据实际业务需求在 pgvector、Elasticsearch、Qdrant 和 Milvus 之间进行选型。

## 参考资料

| 官方资料 | 主要参考内容 |
|---|---|
| [PostgreSQL 18 — Full Text Search](https://www.postgresql.org/docs/18/textsearch.html) | 全文搜索、词位及 GIN 索引 |
| [Elasticsearch — Text Analysis](https://www.elastic.co/docs/manage-data/data-store/text-analysis) | 文本分析与分词 |
| [Elasticsearch — Anatomy of an Analyzer](https://www.elastic.co/docs/manage-data/data-store/text-analysis/anatomy-of-an-analyzer) | Analyzer 的组成 |
| [Elasticsearch — Text Field](https://www.elastic.co/docs/reference/elasticsearch/mapping-reference/text) | 文本字段及 Mapping |
| [Elasticsearch — Keyword Field](https://www.elastic.co/docs/reference/elasticsearch/mapping-reference/keyword) | 精确匹配字段 |
| [Elasticsearch — Clusters, Nodes and Shards](https://www.elastic.co/docs/deploy-manage/distributed-architecture/clusters-nodes-shards) | 分布式架构 |
| [Elasticsearch — Near Real-Time Search](https://www.elastic.co/docs/manage-data/data-store/near-real-time-search) | 搜索可见性与 Refresh |
| [Elasticsearch — Boolean Query](https://www.elastic.co/docs/reference/query-languages/query-dsl/query-dsl-bool-query) | 组合查询与过滤 |
| [OpenSearch — Introduction](https://docs.opensearch.org/latest/getting-started/intro/) | OpenSearch 基础架构 |
| [OpenSearch — Vector Search](https://docs.opensearch.org/latest/vector-search/) | 向量检索能力 |
| [Qdrant — Manage Data](https://qdrant.tech/documentation/manage-data/) | 向量数据模型 |
| [Qdrant — Indexing](https://qdrant.tech/documentation/manage-data/indexing/) | 向量及 Payload 索引 |
| [Qdrant — Distributed Deployment](https://qdrant.tech/documentation/scaling/distributed_deployment/) | 分布式部署 |
| [Milvus — Schema](https://milvus.io/docs/schema.md) | Collection 数据模型 |
| [Milvus 2.6 — Architecture Overview](https://milvus.io/docs/v2.6.x/architecture_overview.md) | 存储与计算分离架构 |
| [Milvus 2.6 — Consistency Level](https://milvus.io/docs/v2.6.x/tune_consistency.md) | 查询一致性级别 |
