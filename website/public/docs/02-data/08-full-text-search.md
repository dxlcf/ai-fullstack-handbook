---
doc_id: DB-15
read_date: null
is_read: false
mastery: null
---

# 全文检索与搜索引擎

- **教程 ID：** DB-08
- **所属模块：** 02. 数据库与数据存储（`02-data`）
- **学习优先级：** P1（进阶）
- **前置知识：** [DB-02《SQL 查询与数据操作》](02-sql-and-data-operations.md)、[DB-03《数据库索引与查询优化》](03-indexes-and-query-optimization.md)
- **最后更新日期：** 2026-12-08

## 1. 全文检索基础

### 1.1 什么是全文检索

全文检索（Full-text Search，FTS）是对文本内容进行分析、建立索引，并根据用户查询快速查找和排序相关文档的技术。

传统关系数据库主要面向结构化数据查询，例如根据设备编号、生产日期、用户 ID 等条件筛选记录。但是，在企业知识库、工业设备手册、技术文档、日志系统以及 AI 应用中，用户经常需要根据自然语言检索大量文本内容。

例如，一个工业知识库包含以下文档：

| 文档 ID | 文档内容 |
|---|---|
| D1 | 主轴过热故障处理方法 |
| D2 | 主轴振动异常检测 |
| D3 | 电机过热故障诊断 |
| D4 | 设备定期维护规范 |

当用户搜索“主轴过热”时，全文检索系统可以根据文本中的词项匹配程度，将相关文档返回并排序，而不要求查询字符串与文档内容完全一致。

### 1.2 不同数据检索方式的区别

| 检索方式 | 核心机制 | 典型场景 |
|---|---|---|
| 精确查询 | 字段值比较 | 用户 ID、设备编号 |
| 字符串匹配 | LIKE、正则表达式 | 名称包含指定字符串 |
| 全文检索 | 文本分析、倒排索引 | 文档、关键词、专业术语 |
| 向量检索 | 向量距离与近邻搜索 | 语义检索、相似内容搜索 |

例如，在工业设备检索系统中：

- 查询型号为 `S7-1200` 的设备，适合精确查询。
- 查询名称包含“传送带”的资产，适合字符串匹配。
- 搜索“传送带电机过热故障”，适合全文检索。
- 搜索“能够自动运输工件的设备”，适合语义向量检索。

全文检索与向量检索并不是相互替代的技术。全文检索擅长处理关键词、专业术语和词项约束，向量检索擅长处理语义相似性。

### 1.3 全文检索系统的基本架构

![全文检索系统的索引构建与在线查询流程](assets/08-full-text-search/01-full-text-search-flow.svg)

*图 1　全文检索系统的索引构建与在线查询流程*

全文检索系统主要包含两个阶段：

**索引构建阶段（Indexing）：** 将原始文档进行分词、规范化等文本处理，生成可用于快速查找的倒排索引。

**在线查询阶段（Searching）：** 对用户查询进行文本分析，利用倒排索引确定候选文档，并根据查询条件和相关性评分返回搜索结果。

索引构建解决数据如何组织的问题，在线查询解决如何高效找到相关内容的问题。

## 2. 倒排索引

### 2.1 倒排索引的基本原理

倒排索引（Inverted Index）是全文检索系统最核心的数据结构。它建立从词项（Term）到文档（Document）的映射关系。

假设有以下三个已经完成分词的文档：

| 文档 | 词项 |
|---|---|
| D1 | 主轴、过热、故障 |
| D2 | 主轴、振动、检测 |
| D3 | 电机、过热、故障 |

原始文档按照文档 ID 组织数据，可以根据文档 ID 找到相应内容。而倒排索引反过来组织数据，可以根据词项找到包含该词项的文档。

![倒排索引中的词项与文档映射关系](assets/08-full-text-search/02-inverted-index.svg)

*图 2　倒排索引中的词项与文档映射关系*

当用户搜索“过热”时，搜索引擎只需要找到该词项对应的倒排列表，即可定位 D1 和 D3，而不需要逐篇扫描所有文档。

### 2.2 倒排索引的数据结构

倒排索引通常包含两个核心组成部分。

| 组成部分 | 英文名称 | 作用 |
|---|---|---|
| 词项字典 | Term Dictionary | 保存索引中的词项及其倒排列表定位信息 |
| 倒排列表 | Posting List | 保存包含指定词项的文档及相关信息 |

实际搜索引擎中的倒排列表除了记录文档 ID，还可以保存以下信息：

| 信息 | 作用 |
|---|---|
| Document ID | 定位匹配文档 |
| Term Frequency | 记录词项在文档中的出现次数 |
| Position | 记录词项位置，支持短语检索 |
| Offset | 记录字符偏移量，可辅助文本高亮 |

例如，某个词项的倒排列表可以抽象表示为：

```text
motor
  ├── D1: frequency=2, positions=[3, 8]
  ├── D3: frequency=1, positions=[5]
  └── D7: frequency=3, positions=[2, 6, 9]
```

具体保存哪些信息，取决于搜索引擎的字段类型和索引配置。

### 2.3 倒排索引的查询过程

假设用户查询同时包含“主轴”和“过热”的文档。

搜索引擎首先获取对应的倒排列表：

```text
主轴 → [D1, D2]
过热 → [D1, D3]
```

然后根据查询逻辑执行集合运算。

![倒排列表的 AND、OR 和 AND NOT 集合运算](assets/08-full-text-search/03-posting-list-operations.svg)

| 运算 | 匹配文档 | 含义 |
|---|---|---|
| AND（交集） | D1 | 同时包含两个词项 |
| OR（并集） | D1、D2、D3 | 包含任意一个词项 |
| AND NOT（差集） | D2 | 包含“主轴”，但不包含“过热” |

倒排列表通常按照内部文档 ID 有序组织，从而可以高效执行交集、并集等操作。实际搜索引擎还会采用数据压缩、跳跃结构和评分剪枝等优化机制。

### 2.4 短语检索与位置索引

仅仅判断文档是否包含多个词项，并不能确定这些词项是否按照指定顺序出现。

例如：

```text
D1: motor failure detected
D2: failure detected in motor
```

两个文档都包含 `motor` 和 `failure`，但是只有 D1 包含连续短语 `motor failure`。

通过保存词项在文档中的位置，搜索引擎可以进一步判断词项之间的顺序与距离，从而支持短语查询（Phrase Query）和邻近查询（Proximity Query）。

### 2.5 不同索引结构的区别

| 对比维度 | B+ 树索引 | 倒排索引 | 向量索引 |
|---|---|---|---|
| 索引对象 | 有序字段值 | 离散词项 | 数值向量 |
| 典型结构 | 多路平衡树 | 词项字典、倒排列表 | HNSW、IVF |
| 查询依据 | 相等、范围、顺序 | 词项匹配 | 距离与相似度 |
| 典型用途 | 结构化查询 | 全文检索 | 语义检索 |

三种索引分别解决不同类型的数据访问问题，可以同时存在于一个数据库或搜索系统中。

B+ 树及通用数据库索引机制参见 [DB-03《数据库索引与查询优化》](03-indexes-and-query-optimization.md)，向量索引机制参见 [DB-07《向量存储与检索》](07-vector-storage-and-retrieval.md)。

## 3. 文本分析与相关性评分

### 3.1 文本分析器

原始文本通常需要经过文本分析（Text Analysis），才能生成适合建立倒排索引的词项。

以 Elasticsearch 为例，一个分析器（Analyzer）由字符过滤器、分词器和词项过滤器组成。

![包含 HTML 清理、小写转换和英文词干提取的示例分析流程](assets/08-full-text-search/04-text-analysis.svg)

*图 3　包含 HTML 清理、小写转换和英文词干提取的示例分析流程*

| 组件 | 主要职责 | 常见操作 |
|---|---|---|
| Character Filter | 预处理原始字符 | HTML 清理、字符替换 |
| Tokenizer | 将文本拆分为 Token | 单词切分、中文分词 |
| Token Filter | 转换 Token 序列 | 小写转换、停用词处理、词干提取 |

Elasticsearch 的分析器必须包含一个分词器，并可以包含零个或多个字符过滤器和词项过滤器。参见 [Elasticsearch — Anatomy of an Analyzer](https://www.elastic.co/docs/manage-data/data-store/text-analysis/anatomy-of-an-analyzer)。

这里的 Token 与大语言模型中的 Token 并不是同一个概念。全文检索中的 Token 主要服务于词项匹配，大语言模型中的 Token 主要服务于模型的数值化输入与生成。

### 3.2 文本规范化

文本规范化（Normalization）的目的是减少不同文本表示形式对检索结果的影响。

| 处理方式 | 示例 | 作用 |
|---|---|---|
| 小写转换 | Motor → motor | 减少大小写差异 |
| 停用词处理 | 移除 the、a | 减少低信息量词项 |
| 词干提取 | running → run | 合并部分词形变化 |
| 同义词处理 | spindle ↔ main shaft | 扩展相关词项 |
| 字符规范化 | ＡＢＣ → ABC | 统一字符表示 |

并不是所有文本都适合相同的规范化规则。例如，设备型号和程序变量可能区分大小写，故障描述中的否定词也可能包含重要信息。因此，应当根据字段含义和业务需求选择分析规则。

### 3.3 中文分词

英文通常具有明确的单词分隔符，而中文没有天然的词语边界。

例如，“主轴温度异常检测”可以采用不同的切分方式。

```text
单字切分：
主 / 轴 / 温 / 度 / 异 / 常 / 检 / 测

词语切分：
主轴 / 温度 / 异常 / 检测

二元字符切分：
主轴 / 轴温 / 温度 / 度异 / 异常 / 常检 / 检测
```

不同的分词策略会影响词项数量、检索召回率、匹配精度及索引大小。

常见中文文本分析方案包括：

| 方案 | 特点 |
|---|---|
| SmartCN | 面向简体中文的语言分析 |
| ICU Analysis | Unicode 规范化及多语言文本分析 |
| IK Analysis | 社区中文分词插件，支持自定义词典 |
| CJK Bigram | 基于相邻字符组合进行匹配 |
| 应用层分词 | 通过 Jieba 等工具自行控制分词过程 |

对于工业知识库，需要特别关注专业术语、设备型号、缩写以及中英文混合文本。

例如，“伺服电机”“滚珠丝杠”“S7-1200”和“E1024”都可能需要特殊的分析或字段设计。设备编号等具有严格匹配要求的数据，更适合单独存放在精确匹配字段中，而不是仅依靠分词后的正文检索。

### 3.4 索引时分析与查询时分析

全文检索包含两个文本分析阶段。

| 阶段 | 分析对象 | 目的 |
|---|---|---|
| Index-time Analysis | 待存储文档 | 生成用于建立索引的词项 |
| Search-time Analysis | 用户输入 | 生成用于查询索引的词项 |

两个阶段的分析规则通常应当兼容，但不必完全相同。

例如，自动补全功能可以在索引时生成多个前缀词项：

```text
原始文本：motor

索引时：
mo / mot / moto / motor

查询时：
mot
```

这样，即使用户没有输入完整单词，系统也可以匹配相关记录。

修改索引时的分词或文本规范化规则后，已有文档通常需要重新索引。仅修改配置不会自动改变已经建立的倒排列表。

### 3.5 相关性评分

倒排索引解决的是如何找到匹配文档，而相关性评分（Relevance Scoring）解决的是如何对这些文档进行排序。

传统全文检索通常考虑以下因素：

| 因素 | 含义 |
|---|---|
| TF（Term Frequency） | 查询词项在文档中出现的频率 |
| IDF（Inverse Document Frequency） | 查询词项在整个文档集合中的稀有程度 |
| 文档长度 | 避免长文档仅因词项数量多而获得过高分数 |
| 字段权重 | 标题匹配可能比正文匹配更重要 |
| 词项位置 | 查询词项的顺序和距离 |

常见评分算法包括 TF-IDF 和 BM25。BM25 引入词频饱和和文档长度归一化机制，是 Elasticsearch、OpenSearch 中常用的默认文本相关性评分模型。

需要注意，**BM25 是相关性评分算法，倒排索引是数据组织结构，两者属于不同层次。**

评分通常也不是概率。例如，某个文档的 BM25 得分为 12.5，并不意味着该文档具有某个固定比例的相关性。

BM25 的详细公式、稀疏检索及混合检索策略参见 [RAG-03《检索策略与查询改写》](../06-rag/03-retrieval-and-query.md)。

## 4. PostgreSQL 全文检索

PostgreSQL 内置全文检索能力，不需要额外部署搜索引擎。对于中小型知识库、企业内部搜索以及基于 PostgreSQL + pgvector 的 AI 应用，可以优先考虑这一方案。

### 4.1 核心数据类型与函数

PostgreSQL 全文检索主要围绕 `tsvector` 和 `tsquery` 两种数据类型展开。

| 类型或函数 | 作用 |
|---|---|
| `tsvector` | 保存规范化后的词位、位置及权重信息 |
| `tsquery` | 表示全文检索条件 |
| `to_tsvector()` | 将原始文本转换为 `tsvector` |
| `to_tsquery()` | 将具有明确查询语法的字符串转换为 `tsquery` |
| `plainto_tsquery()` | 将普通文本转换为 AND 查询 |
| `phraseto_tsquery()` | 构建短语查询 |
| `websearch_to_tsquery()` | 将类似网页搜索语法的输入转换为查询 |
| `@@` | 判断文档是否满足全文检索条件 |
| `ts_rank()` | 计算文本相关性 |
| `ts_rank_cd()` | 计算考虑词项邻近程度的相关性 |
| `ts_headline()` | 生成包含匹配内容的文本摘要 |

其中，`tsvector` 虽然名称中包含 vector，但它不是 Embedding 向量，而是面向全文检索的词位集合。

### 4.2 文本转换与查询匹配

将英文文本转换为全文检索数据：

```sql
SELECT to_tsvector(
    'english',
    'Motor failures and motor overheating'
);
```

结果类似于：

```text
'failur':2 'motor':1,4 'overh':5
```

可以看到，原始文本经过词干提取、停用词处理及位置记录，形成了用于全文检索的数据结构。

接下来构建查询条件：

```sql
SELECT plainto_tsquery(
    'english',
    'motor failure'
);
```

结果为：

```text
'motor' & 'failur'
```

通过 `@@` 运算符判断是否匹配：

```sql
SELECT
    to_tsvector('english', 'Motor failures')
    @@
    plainto_tsquery('english', 'motor failure');
```

返回：

```text
true
```

虽然原始文本使用了复数 `failures`，而查询使用了单数 `failure`，但经过相同的英文文本分析规则后，两者可以成功匹配。

### 4.3 文档表与全文索引设计

以企业知识库为例，建立文档表，并为标题和正文生成全文检索字段。

```sql
CREATE TABLE documents (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tenant_id BIGINT NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),

    search_vector TSVECTOR GENERATED ALWAYS AS (
        setweight(to_tsvector('english', title), 'A')
        ||
        setweight(to_tsvector('english', content), 'D')
    ) STORED
);
```

其中：

- `search_vector` 是存储型生成列，随标题和正文的更新自动计算。
- `setweight()` 为不同来源的词位设置权重标签。
- 标题使用 `A` 权重，正文使用 `D` 权重，使标题中的词项在默认评分配置下具有更高的重要性。

然后建立 GIN 索引。

```sql
CREATE INDEX idx_documents_search
ON documents
USING GIN (search_vector);
```

同时为租户字段建立普通索引。

```sql
CREATE INDEX idx_documents_tenant
ON documents (tenant_id);
```

![PostgreSQL 文档表及全文检索索引](assets/08-full-text-search/05-postgresql-fts-indexes.svg)

*图 4　PostgreSQL 文档表及全文检索索引*

GIN 是 PostgreSQL 全文检索通常优先采用的索引类型。它能够根据词位快速定位匹配的记录，但并不直接按照相关性分数组织结果，因此匹配后仍可能需要读取数据并进行评分、排序。参见 [PostgreSQL — Preferred Index Types for Text Search](https://www.postgresql.org/docs/18/textsearch-indexes.html)。

### 4.4 执行全文检索

插入示例数据：

```sql
INSERT INTO documents (tenant_id, title, content)
VALUES
    (1, 'Motor failure', 'Motor overheating causes failure.'),
    (1, 'Spindle maintenance', 'Regular spindle inspection.'),
    (1, 'Motor inspection', 'Inspect motor failures regularly.'),
    (2, 'Motor failure', 'Private maintenance document.');
```

执行查询：

```sql
SELECT
    id,
    title,
    ts_rank(search_vector, q.query) AS score
FROM documents
CROSS JOIN websearch_to_tsquery(
    'english',
    'motor failure'
) AS q(query)
WHERE tenant_id = 1
  AND search_vector @@ q.query
ORDER BY score DESC, id
LIMIT 10;
```

这条 SQL 同时完成了租户过滤、全文匹配、相关性评分和结果排序。

对于普通用户输入，`websearch_to_tsquery()` 通常比要求用户直接输入 `tsquery` 语法更加方便。

需要特别注意，PostgreSQL 原生的 `ts_rank()` 和 `ts_rank_cd()` 并不是标准 BM25 评分函数。不能简单地将 PostgreSQL 原生全文检索称为 BM25 检索。参见 [PostgreSQL — Text Search Functions and Operators](https://www.postgresql.org/docs/18/functions-textsearch.html)。

### 4.5 GIN 与 GiST 全文索引

PostgreSQL 支持使用 GIN 和 GiST 加速全文检索。

| 对比维度 | GIN | GiST |
|---|---|---|
| 基本机制 | 倒排索引 | 基于签名等方式组织数据 |
| 全文匹配 | 根据词位定位记录 | 可能产生需要重新检查的候选记录 |
| 典型特点 | 适合频繁全文查询 | 可根据特定工作负载选择 |
| 学习优先级 | 重点掌握 | 了解即可 |

对于常规知识库和文档检索，可以优先使用 GIN，再通过 `EXPLAIN ANALYZE` 检查实际查询性能。

### 4.6 PostgreSQL 中文检索与模糊匹配

PostgreSQL 原生全文检索可以通过文本搜索配置、解析器和词典进行扩展，但不能直接依靠英文配置实现高质量中文分词。

常见解决方案包括使用适配版本的中文分词扩展，或者在应用层完成中文分词，将分词结果存入独立字段，再使用 `simple` 文本搜索配置建立索引。

此外，PostgreSQL 提供 `pg_trgm` 扩展，可以基于三元字符组（Trigram）进行字符串相似度匹配，并加速部分 `LIKE`、`ILIKE` 和正则表达式查询。

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX idx_documents_title_trgm
ON documents
USING GIN (title gin_trgm_ops);
```

执行字符串匹配：

```sql
SELECT id, title
FROM documents
WHERE title ILIKE '%motor%';
```

执行相似度查询：

```sql
SELECT
    title,
    similarity(title, 'motor failur') AS score
FROM documents
WHERE title % 'motor failur'
ORDER BY score DESC;
```

`pg_trgm` 特别适用于名称搜索、拼写错误匹配和字符串包含查询，但不能替代完整的自然语言文本分析和全文相关性评分机制。参见 [PostgreSQL — pg_trgm](https://www.postgresql.org/docs/18/pgtrgm.html)。

| PostgreSQL 检索能力 | 典型用途 |
|---|---|
| B-Tree | 精确匹配、范围查询 |
| pg_trgm | 字符串模糊匹配 |
| Full Text Search | 关键词与全文检索 |
| pgvector | 向量与语义检索 |

这四种能力可以共同构成一个 AI 应用的数据检索基础设施。

## 5. Elasticsearch 与 OpenSearch

### 5.1 专用搜索引擎

Elasticsearch 和 OpenSearch 都是基于 Apache Lucene 构建的分布式搜索与分析引擎。

Lucene 是底层搜索库，提供倒排索引、文本分析、相关性评分和查询执行等核心能力。Elasticsearch 和 OpenSearch 在此基础上提供网络访问、分布式存储、集群管理、数据写入及查询 API。

![搜索引擎与底层搜索库的关系](assets/08-full-text-search/06-search-engine-lucene.svg)

*图 5　搜索引擎与底层搜索库的关系*

相较于直接使用 PostgreSQL 全文检索，专用搜索引擎通常提供更加丰富的文本分析、查询表达、聚合分析、高亮、自动补全和分布式检索能力。

### 5.2 数据组织模型

Elasticsearch 使用 JSON 文档组织数据。

例如，一条工业设备文档可以表示为：

```json
{
  "id": "doc-001",
  "tenant_id": "tenant-001",
  "title": "Motor overheating failure",
  "content": "Inspect the motor cooling system.",
  "device_model": "M-102",
  "category": "maintenance",
  "tags": ["motor", "failure"],
  "created_at": "2026-12-01T10:00:00Z"
}
```

搜索引擎与关系数据库中的概念可以进行近似对照。

| 关系数据库 | Elasticsearch / OpenSearch |
|---|---|
| 表（Table） | 索引（Index） |
| 行（Row） | 文档（Document） |
| 列（Column） | 字段（Field） |
| 表结构（Schema） | 字段映射（Mapping） |
| SQL | Query DSL |

需要注意，这些概念并非完全等价。

搜索引擎中的 Index 是包含多个文档的逻辑数据集合，而不只是关系数据库中用于加速查询的辅助索引结构。

### 5.3 Mapping 与字段类型

Mapping 用于定义文档字段的数据类型和索引方式。

在全文检索中，最重要的是理解 `text` 与 `keyword` 两种字段类型。

| 对比维度 | text | keyword |
|---|---|---|
| 文本分析 | 通常进行分词 | 通常作为单个词项处理 |
| 查询方式 | `match` | `term` |
| 主要用途 | 全文检索 | 精确过滤、排序、聚合 |
| 示例 | 设备描述、文章正文 | 设备型号、用户 ID、分类标签 |

例如，对于字符串 `Motor Failure`：

![text 与 keyword 字段的索引方式](assets/08-full-text-search/07-text-keyword.svg)

*图 6　text 与 keyword 字段的索引方式*

同一个字段也可以建立多种索引表示。例如，标题既需要全文检索，也需要精确匹配或排序，此时可以使用 Multi-fields。

```json
{
  "title": {
    "type": "text",
    "fields": {
      "keyword": {
        "type": "keyword"
      }
    }
  }
}
```

其中 `title` 用于全文检索，`title.keyword` 用于精确查询等操作。参见 [Elasticsearch — Multi-fields](https://www.elastic.co/docs/reference/elasticsearch/mapping-reference/multi-fields)。

### 5.4 创建索引与写入数据

以下示例使用 Elasticsearch REST API 风格，也可作为理解 OpenSearch 基本接口的参考。

创建文档索引：

```http
PUT /documents_v1
{
  "mappings": {
    "properties": {
      "tenant_id": {
        "type": "keyword"
      },
      "title": {
        "type": "text",
        "fields": {
          "keyword": {
            "type": "keyword"
          }
        }
      },
      "content": {
        "type": "text"
      },
      "device_model": {
        "type": "keyword"
      },
      "category": {
        "type": "keyword"
      },
      "created_at": {
        "type": "date"
      }
    }
  }
}
```

写入文档：

```http
PUT /documents_v1/_doc/doc-001?refresh=wait_for
{
  "tenant_id": "tenant-001",
  "title": "Motor overheating failure",
  "content": "Inspect the motor cooling system.",
  "device_model": "M-102",
  "category": "maintenance",
  "created_at": "2026-12-01T10:00:00Z"
}
```

在实际项目中，通常使用 Bulk API 批量写入数据，以减少网络请求和索引构建开销。

### 5.5 检查文本分析结果

Elasticsearch 提供 `_analyze` API，可以检查文本经过分析器之后产生的 Token。

```http
POST /_analyze
{
  "analyzer": "english",
  "text": "Motor failures and overheating"
}
```

返回结果中包含词项、位置和字符偏移量等信息。

在排查中文分词、专业术语匹配、同义词处理等问题时，`_analyze` 是非常重要的调试接口。

对于中文应用，应根据实际语料测试分析器，而不是直接假定某种中文插件一定能够取得更好的检索效果。

## 6. 搜索引擎查询语言

### 6.1 Query DSL

Query DSL（Domain Specific Language）是 Elasticsearch 和 OpenSearch 使用的基于 JSON 的查询语言。

它支持全文检索、精确查询、范围过滤、布尔组合以及其他复杂查询。

| 查询类型 | 作用 |
|---|---|
| `match` | 单字段全文检索 |
| `multi_match` | 多字段全文检索 |
| `match_phrase` | 短语检索 |
| `term` | 精确词项匹配 |
| `terms` | 匹配多个指定词项中的任意一个 |
| `range` | 范围查询 |
| `bool` | 组合多个查询条件 |
| `exists` | 查询存在指定索引值的文档 |
| `prefix` | 词项前缀匹配 |
| `fuzzy` | 基于编辑距离的词项匹配 |

### 6.2 全文检索与精确查询

全文检索：

```http
GET /documents_v1/_search
{
  "query": {
    "match": {
      "content": "motor failure"
    }
  }
}
```

`match` 会分析输入文本，然后根据生成的词项执行查询。默认情况下，多词项查询通常采用 OR 逻辑，也可以通过 `operator` 设置 AND 逻辑。

精确查询：

```http
GET /documents_v1/_search
{
  "query": {
    "term": {
      "device_model": "M-102"
    }
  }
}
```

`term` 主要用于匹配索引中已经存在的具体词项，不执行普通全文分词。

这也是为什么不应该直接使用 `term` 查询未经适当规范化的自然语言 `text` 字段。参见 [Elasticsearch — Match query](https://www.elastic.co/docs/reference/query-languages/query-dsl/query-dsl-match-query) 与 [Term query](https://www.elastic.co/docs/reference/query-languages/query-dsl/query-dsl-term-query)。

### 6.3 多字段查询与字段权重

实际文档通常包含标题、摘要、正文等多个可检索字段。

```http
GET /documents_v1/_search
{
  "query": {
    "multi_match": {
      "query": "motor overheating",
      "fields": [
        "title^3",
        "content"
      ]
    }
  }
}
```

这里通过 `title^3` 提高标题字段的评分权重，使标题匹配在相关性计算中具有更大的影响。

这种方式适合知识库、商品检索、技术文档检索等场景。

### 6.4 布尔查询

`bool` 查询用于组合多个查询条件，是实际工程中最常用的查询结构之一。

| 子句 | 含义 | 是否参与相关性评分 |
|---|---|---|
| `must` | 必须满足 | 是 |
| `should` | 可选匹配，或根据配置必须满足一定数量 | 是 |
| `filter` | 必须满足 | 否 |
| `must_not` | 必须不满足 | 否 |

例如，检索指定租户下的设备维护文档，同时要求匹配电机故障相关内容。

```http
GET /documents_v1/_search
{
  "size": 10,
  "query": {
    "bool": {
      "must": [
        {
          "multi_match": {
            "query": "motor failure",
            "fields": ["title^3", "content"]
          }
        }
      ],
      "filter": [
        {
          "term": {
            "tenant_id": "tenant-001"
          }
        },
        {
          "term": {
            "category": "maintenance"
          }
        }
      ]
    }
  }
}
```

这里将业务条件放在 `filter` 中，将需要计算相关性的全文检索条件放在 `must` 中。

需要注意，如果 `bool` 同时包含 `must` 或 `filter`，`should` 子句默认可以不匹配。对于必须满足一定数量的可选条件，应明确设置 `minimum_should_match`。

**Query Context 与 Filter Context 是搜索引擎查询设计的重要概念。** 前者关注文档是否匹配以及匹配程度，后者只关注文档是否满足条件。参见 [Elasticsearch — Query and filter context](https://www.elastic.co/docs/reference/query-languages/query-dsl/query-filter-context) 与 [Boolean query](https://www.elastic.co/docs/reference/query-languages/query-dsl/query-dsl-bool-query)。

### 6.5 搜索结果高亮

搜索引擎可以返回包含匹配词项的文本片段。

```http
GET /documents_v1/_search
{
  "query": {
    "match": {
      "content": "motor"
    }
  },
  "highlight": {
    "fields": {
      "content": {}
    }
  }
}
```

返回的高亮片段可能类似于：

```html
Inspect the <em>motor</em> cooling system.
```

前端可以使用高亮片段帮助用户快速定位相关文本。

但是，展示搜索结果时仍应进行必要的 HTML 安全处理，不能将来源不可信的内容直接插入网页 DOM。

### 6.6 搜索结果聚合

Aggregation（聚合）用于对数据进行分组、统计和分析，功能上与 SQL 的 `GROUP BY` 存在一定相似性。

例如，统计指定租户下各类别的文档数量：

```http
GET /documents_v1/_search
{
  "size": 0,
  "query": {
    "term": {
      "tenant_id": "tenant-001"
    }
  },
  "aggs": {
    "category_counts": {
      "terms": {
        "field": "category"
      }
    }
  }
}
```

聚合功能常用于分类导航、搜索结果筛选、日志分析和数据统计。

对于普通字符串分类字段，通常使用 `keyword` 类型进行聚合。在分布式环境中，部分聚合结果可能存在截断或近似误差，不应直接将其视为完全精确的 SQL 分组统计。

## 7. 搜索引擎的存储与分布式架构

### 7.1 Segment 与 Lucene 索引

Lucene 不会将所有文档长期保存在一个持续原地修改的倒排索引文件中，而是使用多个段（Segment）组织索引。

每个 Segment 包含一组文档及其对应的索引数据。Segment 的主体结构具有不可变特性，新文档可以通过建立新 Segment 加入索引。

![Lucene 索引段的生成与合并机制](assets/08-full-text-search/08-lucene-segments.svg)

*图 7　Lucene 索引段的生成与合并机制*

搜索引擎会在后台根据合并策略将部分较小的 Segment 合并为较大的 Segment，并逐步清理已经删除的文档。

因此，大规模文档更新、删除和索引合并都会产生额外的磁盘 I/O 和计算开销。

### 7.2 近实时搜索

Elasticsearch 和 OpenSearch 通常采用近实时搜索（Near Real-Time Search，NRT）机制。

当文档写入成功后，新数据不一定立即能够通过 `_search` 查询到。

这是因为新文档需要经过 Refresh 操作，使相应的索引数据对搜索请求可见。

![近实时搜索中的数据可见性](assets/08-full-text-search/09-near-real-time.svg)

*图 8　近实时搜索中的数据可见性*

写入、Refresh 和持久化属于不同的机制。

| 操作 | 主要作用 |
|---|---|
| Indexing | 接收并处理文档写入 |
| Refresh | 使新的索引内容对搜索可见 |
| Flush | 执行 Lucene 提交并推进事务日志管理 |
| Merge | 合并索引段，优化索引结构 |

例如，写入接口可以使用：

```text
refresh=wait_for
```

使请求等待相应的 Refresh，确保返回后文档已经能够被搜索。

实际系统不应为了追求每次写入后立即可见而频繁强制 Refresh，因为这会增加小 Segment 的数量和索引维护开销。Refresh 间隔及默认行为还会随产品和部署环境而有所不同。参见 [Elasticsearch — Near Real-Time Search](https://www.elastic.co/docs/manage-data/data-store/near-real-time-search)。

### 7.3 集群、节点、分片与副本

Elasticsearch 的分布式数据组织主要涉及以下概念。

| 概念 | 含义 |
|---|---|
| Cluster | 由多个节点组成的逻辑集群 |
| Node | 运行搜索引擎的服务实例 |
| Index | 逻辑文档集合 |
| Primary Shard | 保存部分文档的主分片 |
| Replica Shard | 主分片的数据副本 |
| Segment | 分片内部的 Lucene 索引段 |

假设一个索引具有三个主分片，每个主分片配置一个副本。

![三个主分片及其副本在不同节点上的示例分布](assets/08-full-text-search/10-shards-replicas.svg)

*图 9　三个主分片及其副本在不同节点上的示例分布*

分片（Sharding）主要用于拆分数据和分散计算负载，副本（Replication）主要用于提高数据可用性，并在适当情况下分担读取负载。

两者属于不同的分布式机制。增加副本不会自动将原有数据拆分成更多主分片，而增加分片也不一定能够提升性能。

每个分片本身可以视为一个独立的 Lucene 索引。参见 [Elasticsearch — Clusters, nodes and shards](https://www.elastic.co/docs/deploy-manage/distributed-architecture/clusters-nodes-shards)。

### 7.4 分布式查询过程

分布式搜索通常包含查询（Query）和获取（Fetch）两个主要阶段。

![分布式搜索的 Query Then Fetch 过程](assets/08-full-text-search/11-query-then-fetch.svg)

*图 10　分布式搜索的 Query Then Fetch 过程*

基本过程如下：

1. 协调节点接收客户端查询。
2. 将查询发送到相关分片的可用分片副本。
3. 各分片执行本地检索和评分，返回候选结果。
4. 协调节点合并局部结果，确定最终文档排名。
5. 从相关分片获取实际文档内容并返回客户端。

在默认分布式评分模式下，相关性计算可能受到各分片局部词项统计信息的影响。对于 AI 全栈开发岗位，了解这种影响及分布式检索的基本过程即可，不需要深入 Lucene 的底层执行优化。

## 8. AI 应用中的搜索基础设施设计

### 8.1 PostgreSQL 与专用搜索引擎的协作

在 AI 全栈应用中，PostgreSQL 通常用于保存核心业务数据，而 Elasticsearch 或 OpenSearch 可以作为独立的搜索索引服务。

![关系数据库与独立搜索引擎的协作架构](assets/08-full-text-search/12-search-infrastructure.svg)

*图 11　关系数据库与独立搜索引擎的协作架构*

对于这类系统，应该明确两个数据存储组件的职责：

| 组件 | 主要职责 |
|---|---|
| PostgreSQL | 保存业务事实、权限关系和事务数据 |
| Elasticsearch / OpenSearch | 保存面向搜索优化的数据副本 |
| 对象存储 | 保存原始文件、图片等大型数据 |
| 同步 Worker | 将业务数据变更同步至搜索引擎 |

这种设计意味着搜索引擎的数据通常可以根据权威数据源重新构建。

例如，当设备信息发生修改时，应先完成 PostgreSQL 中的业务事务，再通过可靠的数据同步机制更新搜索索引。

### 8.2 搜索索引的数据一致性

同时使用关系数据库和搜索引擎后，需要处理跨存储系统的数据一致性问题。

例如：

```text
PostgreSQL 更新成功
        ↓
Elasticsearch 更新失败
        ↓
搜索结果仍然显示旧数据
```

常见同步方式如下。

| 同步方式 | 基本机制 | 特点 |
|---|---|---|
| 应用层双写 | 后端分别写入两个存储系统 | 简单，但容易出现部分成功 |
| 定时同步 | 周期性读取变化数据 | 实现简单，存在同步延迟 |
| Transactional Outbox | 业务数据与变更事件在同一事务中写入 | 可靠性较高 |
| CDC | 通过数据库变更日志捕获数据变化 | 适合持续增量同步 |

对于具有可靠性要求的业务系统，可以采用 Transactional Outbox 或 CDC，并结合幂等更新、失败重试、版本控制和定期数据校验。

搜索索引中的文档 ID 应尽量使用稳定的业务标识，以便重复执行写入操作时能够更新同一文档，而不是不断产生重复记录。

可靠消息投递和事务一致性的详细机制参见 [BE-10《后台任务与消息队列》](../03-backend/10-background-jobs.md) 和 [SYS-03《分布式系统与微服务》](../09-system-design/03-distributed-systems.md)。

### 8.3 索引版本管理与重建

修改字段类型、索引时分析器或数据组织结构时，经常需要重新构建搜索索引。

生产环境可以通过索引版本和别名（Alias）降低迁移对业务的影响。

![基于索引版本和别名的索引迁移](assets/08-full-text-search/13-index-alias-migration.svg)

*图 12　基于索引版本和别名的索引迁移*

应用程序只需要访问逻辑名称 `documents`，而不需要直接依赖 `documents_v1` 或 `documents_v2`。

例如，在完成新索引构建、增量数据追平以及查询验证后，可以通过一次别名更新完成切换。

```http
POST /_aliases
{
  "actions": [
    {
      "remove": {
        "index": "documents_v1",
        "alias": "documents"
      }
    },
    {
      "add": {
        "index": "documents_v2",
        "alias": "documents"
      }
    }
  ]
}
```

这要求 `documents` 已经是指向旧索引的别名。

需要注意，别名切换只解决访问入口切换问题，并不会自动解决重建期间的增量数据同步问题。切换前必须确保新索引的数据达到业务要求。

### 8.4 数据隔离与权限过滤

企业知识库通常包含多个用户、部门或组织的数据，因此检索时必须考虑权限隔离。

常见的权限字段包括：

| 字段 | 含义 |
|---|---|
| `tenant_id` | 租户标识 |
| `owner_id` | 数据所有者 |
| `department_id` | 所属部门 |
| `allowed_roles` | 允许访问的角色 |
| `visibility` | 数据可见范围 |

例如，可以在全文检索查询中附加租户过滤条件。

```json
"filter": [
  {
    "term": {
      "tenant_id": "tenant-001"
    }
  }
]
```

权限条件必须由可信后端根据已经认证的用户身份生成，而不能直接信任客户端或 LLM 提供的租户 ID。

对于权限可能发生变化的系统，还需要考虑搜索索引中的权限数据同步延迟。必要时应在返回文档内容之前依据权威权限数据进行二次校验，防止旧索引导致越权访问。

### 8.5 检索性能与故障分析

搜索性能不仅取决于文档数量，还受到文本长度、词项数量、查询复杂度、分片配置、写入频率、硬件资源和并发负载等因素影响。

| 常见问题 | 排查方向 |
|---|---|
| 明明包含关键词却无法搜索 | 检查 Analyzer、字段 Mapping、查询类型 |
| 新增文档无法立即检索 | 检查 Refresh 与数据同步状态 |
| 设备型号匹配不准确 | 使用 keyword 字段及 term 查询 |
| 查询延迟过高 | 检查分片、候选结果数量和复杂查询 |
| 索引体积过大 | 检查冗余字段、分词方式和索引配置 |
| 写入吞吐量过低 | 批量写入、Refresh 频率、Segment 合并 |
| 深分页消耗资源 | 使用 `search_after` 等游标式分页 |
| 分页出现重复或遗漏 | 检查稳定排序，必要时结合 PIT |
| 搜索结果存在旧数据 | 检查同步任务、事件版本及失败重试 |

其中 PIT（Point in Time）用于在一定时间内保持相对稳定的搜索视图，可以配合 `search_after` 实现更稳定的深分页。参见 [Elasticsearch — Paginate search results](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/paginate-search-results)。

常见性能评价指标包括：

| 指标 | 含义 |
|---|---|
| QPS | 每秒处理的查询数量 |
| P95 / P99 Latency | 高百分位查询延迟 |
| Indexing Throughput | 文档索引写入吞吐量 |
| Index Size | 索引所占存储空间 |
| Indexing Lag | 数据变更至可检索之间的延迟 |
| Recall@K | 前 K 个结果覆盖相关文档的程度 |
| NDCG@K | 考虑相关性等级与排名位置的检索质量 |

全文检索优化不能只关注响应速度，还需要同时考虑检索质量、数据新鲜度和运行成本。

## 9. 搜索技术选型

### 9.1 主流方案对比

| 对比维度 | PostgreSQL FTS | Elasticsearch | OpenSearch |
|---|---|---|---|
| 技术定位 | 关系数据库内置全文检索 | 分布式搜索与分析引擎 | 分布式搜索与分析引擎 |
| 底层机制 | PostgreSQL 文本搜索与 GIN 等索引 | Apache Lucene | Apache Lucene |
| 默认文本评分 | PostgreSQL 原生评分 | BM25 | BM25 |
| 文本分析 | 支持配置、解析器与词典扩展 | 丰富的 Analyzer 体系 | 丰富的 Analyzer 体系 |
| 关系数据事务 | 原生支持 | 不适合替代关系数据库事务 | 不适合替代关系数据库事务 |
| 搜索聚合 | SQL 聚合 | 专用搜索聚合 | 专用搜索聚合 |
| 分布式搜索 | 非原生通用搜索集群模式 | 原生支持 | 原生支持 |
| 向量检索 | pgvector 扩展 | 支持 | 支持 |
| 系统维护复杂度 | 较低 | 相对较高 | 相对较高 |
| 典型场景 | 中小型知识库、业务系统 | 企业搜索、日志分析、大规模检索 | 企业搜索、日志分析、大规模检索 |

Elasticsearch 与 OpenSearch 具有共同的 Lucene 技术基础，许多核心概念和查询接口相似，但已经形成不同的产品生态，不能假定所有 API、插件、客户端及版本之间完全兼容。

对于 AI 全栈开发岗位，深入理解其中一种搜索引擎的核心机制即可，不需要分别系统学习两套高度相似的技术。

### 9.2 选型决策

![文本检索技术选型流程](assets/08-full-text-search/14-search-technology-selection.svg)

*图 13　文本检索技术选型流程*

是否需要引入独立搜索引擎，并不存在统一的文档数量阈值。

即使只有几十万条数据，如果需要复杂的中文分析、自动补全、多维聚合或者高并发搜索，也可能适合采用 Elasticsearch。反过来，如果业务查询相对简单，PostgreSQL 也可以处理规模较大的全文检索数据。

技术选型应依据实际功能需求和性能测试，而不是仅根据数据量决定。

### 9.3 AI 全栈应用的推荐演进路线

**第一阶段：统一存储架构**

![统一存储架构](assets/08-full-text-search/15-unified-storage.svg)

对于初期 AI 应用，可以使用 PostgreSQL 同时处理关系数据、全文检索和向量检索。这种架构能够减少独立服务数量，简化部署、权限管理和数据一致性维护。

**第二阶段：独立搜索服务架构**

![独立搜索服务架构](assets/08-full-text-search/16-independent-search.svg)

当全文搜索需求进一步复杂化时，可以引入独立搜索引擎，将搜索索引从核心业务数据库中分离。

后续如果向量检索也出现独立扩展需求，可以继续评估 Qdrant、Milvus，或者直接使用搜索引擎本身的向量检索能力。

但不应该为了技术栈的完整性，同时部署 PostgreSQL、Redis、Elasticsearch、Qdrant 和 Milvus。每引入一个独立存储系统，都意味着更多的资源消耗、数据同步问题和维护成本。

不同检索服务返回的结果如何进行融合，由 [RAG-03《检索策略与查询改写》](../06-rag/03-retrieval-and-query.md) 负责介绍。

## 10. 知识自检

### 10.1 核心知识掌握要求

**全文检索原理**

- [ ] 理解全文检索、字符串匹配与向量检索的区别
- [ ] 理解倒排索引、词项字典与倒排列表
- [ ] 理解短语检索与词项位置
- [ ] 理解 Analyzer、中文分词及文本规范化
- [ ] 区分倒排索引与 BM25 相关性评分

**PostgreSQL 全文检索**

- [ ] 掌握 tsvector、tsquery 和 @@ 运算符
- [ ] 能够建立 GIN 全文索引
- [ ] 能够执行带过滤条件和相关性排序的全文查询
- [ ] 理解 pg_trgm 的用途与适用边界

**Elasticsearch 与 OpenSearch**

- [ ] 理解 Index、Document、Mapping 等核心概念
- [ ] 掌握 text 与 keyword 字段的区别
- [ ] 能够使用 match、term、bool 等基本查询
- [ ] 理解 Query Context 与 Filter Context
- [ ] 理解 Segment、Refresh、Shard 和 Replica

**工程应用与技术选型**

- [ ] 理解业务数据库与搜索索引的职责分离
- [ ] 理解数据同步与最终一致性问题
- [ ] 理解索引版本管理和 Alias 切换
- [ ] 理解权限过滤与数据隔离
- [ ] 能够根据业务需求选择全文检索技术

### 10.2 常见面试问题

| 面试问题 | 核心回答要点 |
|---|---|
| 什么是倒排索引？ | 建立从词项到文档的映射关系，通过倒排列表快速定位文档 |
| 全文检索与 LIKE 有什么区别？ | 文本分析、词项匹配、相关性评分与字符模式匹配 |
| BM25 和倒排索引是什么关系？ | BM25 负责评分，倒排索引负责索引组织与候选检索 |
| PostgreSQL 如何实现全文检索？ | tsvector、tsquery、GIN、@@、相关性评分函数 |
| PostgreSQL 原生全文检索是 BM25 吗？ | 不是，原生提供 ts_rank 和 ts_rank_cd 等评分函数 |
| text 和 keyword 有什么区别？ | 是否进行全文分析，分别面向全文检索与精确匹配 |
| match 和 term 有什么区别？ | match 对输入进行全文分析，term 查询具体索引词项 |
| must 和 filter 有什么区别？ | 两者均可限制匹配结果，但 filter 不参与相关性评分 |
| 为什么搜索引擎写入成功后不一定立即可搜索？ | 近实时搜索，需要 Refresh 使索引内容可见 |
| 分片和副本有什么区别？ | 分片用于拆分数据，副本用于数据冗余及读取扩展 |
| 为什么需要 Segment Merge？ | 减少索引段数量、清理删除记录及优化索引结构 |
| 如何保证 PostgreSQL 与 Elasticsearch 数据一致？ | Outbox、CDC、幂等更新、版本控制、失败重试 |
| 如何无中断重建搜索索引？ | 新版本索引、全量重建、增量同步、验证、别名切换 |
| 什么情况下需要 Elasticsearch？ | PostgreSQL 无法满足高级搜索功能、性能或独立扩展需求时 |

## 参考资料

**PostgreSQL**

- [Full Text Search](https://www.postgresql.org/docs/18/textsearch.html)
- [Text Search Types](https://www.postgresql.org/docs/18/datatype-textsearch.html)
- [Text Search Functions and Operators](https://www.postgresql.org/docs/18/functions-textsearch.html)
- [Preferred Index Types for Text Search](https://www.postgresql.org/docs/18/textsearch-indexes.html)
- [pg_trgm](https://www.postgresql.org/docs/18/pgtrgm.html)

**Elasticsearch、OpenSearch 与 Lucene**

- [Elasticsearch：Text Analysis](https://www.elastic.co/docs/manage-data/data-store/text-analysis)
- [Elasticsearch：Mapping](https://www.elastic.co/docs/manage-data/data-store/mapping)
- [Elasticsearch：Query DSL](https://www.elastic.co/docs/reference/query-languages/querydsl)
- [Elasticsearch：Near Real-Time Search](https://www.elastic.co/docs/manage-data/data-store/near-real-time-search)
- [Elasticsearch：Clusters, Nodes and Shards](https://www.elastic.co/docs/deploy-manage/distributed-architecture/clusters-nodes-shards)
- [Elasticsearch：Paginate Search Results](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/paginate-search-results)
- [OpenSearch 官方文档](https://docs.opensearch.org/latest/)
- [Apache Lucene](https://lucene.apache.org/)
- [IK Analysis 开源项目](https://github.com/infinilabs/analysis-ik)
