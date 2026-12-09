---
doc_id: DB-14
read_date: null
is_read: false
mastery: null
---

# 向量存储与检索

| 基本信息 | 内容 |
|---|---|
| 教程 ID | DB-07 |
| 永久学习记录 ID | DB-14 |
| 所属模块 | 02. 数据库与数据存储 |
| 学习优先级 | P0（核心） |
| 前置知识 | [DB-02《SQL 查询与数据操作》](02-sql-and-data-operations.md)、[DB-03《数据库索引与查询优化》](03-indexes-and-query-optimization.md)、[LM-07《Embedding 与语义相似度》](../05-llm/07-embeddings.md) |
| 技术体系 | PostgreSQL、pgvector、Qdrant、Milvus |
| 适用范围 | AI 全栈开发、RAG、Agent、语义搜索、多模态检索 |
| 最后更新日期 | 2026-12-08 |

## 1. 向量数据库基础

### 1.1 为什么需要向量数据库

传统关系数据库主要通过结构化条件查询数据，例如根据设备名称、型号、类别、价格及尺寸筛选工业设备。

然而，当用户输入的是“能够将零件从传送带搬运至加工设备的机器人”时，仅依靠字符串匹配和数值过滤，往往难以找到语义相关的设备。

Embedding 模型能够将文本、图像、三维模型等数据映射为高维向量，使数据之间的语义关系能够通过向量距离或相似度进行度量。

向量数据库（Vector Database）则负责这些向量及其关联数据的存储、索引、查询与管理。

![结构化查询与向量检索](assets/07-vector-storage-and-retrieval/01-structured-vs-vector.svg)

*图 1　结构化查询与向量检索。两种查询方式可以组合使用，并不是相互替代的关系。*

向量检索的典型应用包括：

| 应用场景 | 向量检索对象 |
|---|---|
| RAG 知识库 | 文档片段、知识条目 |
| Agent 长期记忆 | 历史经验、任务记录 |
| 语义搜索 | 商品、文章、业务数据 |
| 多模态检索 | 图像、文本、音频、三维模型 |
| 推荐系统 | 用户兴趣、商品特征 |
| 工业资产检索 | 设备描述、工程图纸、CAD 模型 |

### 1.2 向量数据库的核心能力

向量数据库通常具备以下能力。

| 核心能力 | 主要职责 |
|---|---|
| 向量存储 | 保存固定维度的稠密向量等数据 |
| 向量索引 | 构建支持高效相似度搜索的数据结构 |
| 最近邻搜索 | 查找与查询向量距离最近的数据 |
| 元数据过滤 | 根据类别、时间、权限等条件限制检索范围 |
| 数据管理 | 支持插入、更新、删除和批量写入 |
| 持久化与扩展 | 提供数据恢复、容量扩展等能力，具体取决于产品 |

需要注意，Embedding 模型负责生成向量，向量数据库负责存储和搜索向量，两者具有不同的技术职责。

### 1.3 向量检索技术的三个层次

| 层次 | 代表技术 | 定位 |
|---|---|---|
| 向量检索库 | FAISS、hnswlib | 提供向量索引和最近邻搜索算法 |
| 关系数据库向量扩展 | pgvector | 在关系数据库中增加向量类型和索引能力 |
| 专用向量数据库 | Qdrant、Milvus | 提供完整的向量数据管理与检索服务 |

FAISS 等算法库本身不等同于完整的数据库管理系统。pgvector 也不是独立的数据库，而是 PostgreSQL 的扩展。专用向量数据库则主要围绕向量检索场景设计存储、索引及服务架构。

对于 AI 全栈开发工程师，应优先掌握 PostgreSQL + pgvector，再根据实际性能和架构需求考虑专用向量数据库。

## 2. 向量数据模型与存储机制

### 2.1 向量记录的数据结构

向量数据库中的一条记录通常不仅包含向量，还包含唯一标识、原始内容及相关元数据。

![向量记录的数据组成](assets/07-vector-storage-and-retrieval/02-vector-record.svg)

*图 2　向量记录的数据组成*

在不同的数据库中，数据组织方式存在一定差异。

| 数据组成 | PostgreSQL + pgvector | Qdrant | Milvus |
|---|---|---|---|
| 数据集合 | Table | Collection | Collection |
| 数据记录 | Row | Point | Entity |
| 唯一标识 | Primary Key | Point ID | Primary Key |
| 向量字段 | Vector Column | Vector | Vector Field |
| 元数据 | 普通字段、JSONB | Payload | Scalar Field、JSON |
| 向量索引 | Vector Index | Vector Index | Vector Index |

原始内容不一定必须直接保存在向量数据库中，也可以存储在关系数据库或对象存储中，通过唯一标识进行关联。

### 2.2 稠密向量与稀疏向量

向量数据库支持的数据类型并不局限于普通的浮点数数组。

| 向量类型 | 特点 | 典型用途 |
|---|---|---|
| 稠密向量（Dense Vector） | 大部分维度具有非零值 | 文本、图像语义检索 |
| 稀疏向量（Sparse Vector） | 大部分维度为零，只保存非零元素 | 词项检索、学习式稀疏检索 |
| 二进制向量（Binary Vector） | 使用二进制位表示特征 | 压缩检索、汉明距离搜索 |
| 半精度向量（Half-precision Vector） | 使用 FP16 保存浮点数 | 降低存储及索引开销 |

以两个简化向量为例：

![稠密向量与稀疏向量](assets/07-vector-storage-and-retrieval/03-dense-vs-sparse.svg)

*图 3　稠密向量直接保存各个维度的数值，稀疏向量只需保存非零元素的位置及数值。*

目前常见的文本 Embedding 模型主要输出稠密向量，因此本篇以稠密向量存储及检索为主。

### 2.3 向量存储成本

假设系统需要保存 $N$ 个向量，每个向量具有 $d$ 个维度，每个维度占用 $b$ 字节，则原始向量数值的存储空间约为：

$$
S=N\times d\times b
$$

对于 FP32 向量，每个维度占用 4 字节；对于 FP16 向量，每个维度占用 2 字节。

例如，存储 100 万条向量时，不同向量维度对应的理论存储成本如下。

![100 万条向量的理论存储成本](assets/07-vector-storage-and-retrieval/04-vector-storage-cost.svg)

*图 4　不同维度的 FP32 和 FP16 向量理论存储成本（GB）*

上述计算仅包含原始向量数值，不包含数据行结构、原始文本、元数据、向量索引、副本和数据库日志等额外开销。

可以通过下面的计算示例直观理解向量规模、维度及精度对存储成本的影响。

**向量存储容量计算**

| 向量数量 | 向量维度 | 存储精度 | 原始向量理论容量 |
|---:|---:|---|---:|
| 1,000,000 | 1536 | FP32（4 字节） | 6.144 GB（约 5.722 GiB） |
| 1,000,000 | 1536 | FP16（2 字节） | 3.072 GB（约 2.861 GiB） |

换算方法：$S_{\mathrm{GB}}=Ndb/10^9$，$S_{\mathrm{GiB}}=Ndb/2^{30}$。不包含索引及其他数据。

在实际项目中，Embedding 维度不仅影响模型表达能力，也会直接影响数据库存储、内存占用、网络传输和距离计算成本。因此，应综合评估检索质量与资源开销，而不是盲目选择高维向量。

## 3. 向量检索的基本原理

### 3.1 最近邻检索

最近邻检索（Nearest Neighbor Search，NNS）是指在向量集合中，寻找与给定查询向量距离最近的记录。

设数据库中的向量集合为：

$$
V=\{v_1,v_2,\ldots,v_N\}
$$

查询向量为 $q$，向量距离函数为 $D$，则最近邻检索的目标是：

$$
v^*=\arg\min_{v_i\in V}D(q,v_i)
$$

实际业务通常需要返回多个候选结果，因此将其扩展为 K 近邻检索（K-Nearest Neighbor Search，KNN Search），即返回距离最近的 K 条记录。

![Top-5 最近邻检索](assets/07-vector-storage-and-retrieval/05-top-k-neighbors.svg)

*图 5　二维欧氏距离下的 Top-5 最近邻检索示意，实际 Embedding 通常具有数百至数千维。*

向量数据库常用的距离度量包括欧氏距离、余弦距离和内积。相关数学原理已在 [LM-07《Embedding 与语义相似度》](../05-llm/07-embeddings.md) 中介绍。

需要注意，KNN Search 是一种数据检索操作，与机器学习中的 KNN 分类或回归算法有所区别。

### 3.2 精确最近邻检索

精确最近邻检索（Exact Nearest Neighbor Search）要求在指定的候选数据范围内，找到按照目标距离度量计算的真实最近邻。

最直接的实现方法是暴力搜索（Brute-force Search）：遍历所有候选向量，计算距离，然后选取距离最小的 K 个结果。

假设数据库中包含 $N$ 个向量，每个向量具有 $d$ 个维度，则遍历全部向量的距离计算复杂度通常为：

$$
O(Nd)
$$

此外，还需要进行 Top-K 选择操作。实际系统可以使用堆、部分排序、SIMD、并行计算或 GPU 加速，降低计算和选择成本。

精确检索的主要优点是不会因为 ANN 索引而产生近似检索误差。对于数据量较小、结构化条件过滤后候选数量较少的场景，精确检索可能已经能够满足业务要求。

### 3.3 近似最近邻检索

近似最近邻检索（Approximate Nearest Neighbor Search，ANN）通过建立特殊的索引结构，在查询过程中只搜索部分候选数据，从而减少向量距离计算量。

![精确检索与近似检索](assets/07-vector-storage-and-retrieval/06-exact-vs-ann.svg)

*图 6　概念示意：ANN 可能遗漏部分真实最近邻，但通常能够降低查询开销。*

| 对比维度 | 精确检索 | 近似检索 |
|---|---|---|
| 英文名称 | Exact Search | ANN Search |
| 搜索范围 | 全部候选或保证精确性的搜索范围 | 索引选取的候选范围 |
| 最近邻准确性 | 保证精确最近邻 | 不保证全局最优 |
| 查询开销 | 数据量较大时通常较高 | 通常较低 |
| ANN 索引维护 | 不需要 | 需要 |
| 适用场景 | 小规模检索、精确评测 | 大规模、高频向量检索 |

ANN 的核心是允许一定程度的最近邻检索误差，以换取更高的查询效率。

### 3.4 为什么普通数据库索引不适合向量检索

在 [DB-03《数据库索引与查询优化》](03-indexes-and-query-optimization.md) 中介绍的 B+ 树能够按照字段值的大小顺序组织数据，因此非常适合等值查询、范围查询和排序操作。

但是，高维向量不存在能够普遍保持其空间邻近关系的简单一维排序方式。按照向量的某一个维度建立 B+ 树，并不能有效判断两个向量在整个高维空间中的距离。

KD-Tree 等空间索引可以用于低维空间的最近邻检索，但随着维度增加，空间划分和剪枝的效率通常会下降，这与维度灾难（Curse of Dimensionality）有关。

因此，现代高维向量检索主要采用基于近邻图、聚类划分、量化压缩等机制的 ANN 索引。

## 4. 常见向量索引算法

### 4.1 HNSW 索引

HNSW（Hierarchical Navigable Small World，分层可导航小世界图）是目前广泛使用的一种基于图结构的 ANN 索引算法。

其核心思想是将向量组织为图中的节点，在部分相近的节点之间建立连接，并通过多层图结构实现由粗到细的搜索。

![HNSW 多层图结构与搜索过程](assets/07-vector-storage-and-retrieval/07-hnsw-search.svg)

*图 7　HNSW 多层图结构与搜索过程*

HNSW 的索引结构具有以下特点：

- 最底层包含全部参与索引的向量节点。
- 较高层只包含部分节点，形成更稀疏的导航网络。
- 不同层中的图结构对应不同尺度的邻近关系。
- 新向量插入时，需要寻找邻近节点并维护相应的图连接。

查询时，算法从高层入口节点开始，根据距离进行导航，逐层进入更细粒度的图结构，最终在底层维护候选节点集合并返回近似最近邻。

HNSW 并不是简单地沿着一条固定路径进行搜索，实际算法需要管理候选队列、已访问节点和停止条件。其详细机制可参考 Malkov 和 Yashunin 提出的 [HNSW 原始论文](https://arxiv.org/abs/1603.09320)。

HNSW 的优势是通常能够获得较好的查询速度与召回率平衡，并支持增量插入；不足是图结构需要额外的存储空间，索引构建和维护成本相对较高。

### 4.2 IVF 索引

IVF（Inverted File，倒排文件索引）是一类基于空间划分的向量索引技术。

其基本思想是将向量空间划分为多个区域，每个区域包含一组相近的向量。查询时先定位与查询向量接近的区域，再在这些区域中搜索最近邻。

常见 IVF 实现通常使用 K-means 聚类建立聚类中心。

![IVF 聚类划分与候选检索](assets/07-vector-storage-and-retrieval/08-ivf-search.svg)

*图 8　示例：将向量划分为 4 个聚类，仅搜索其中最接近查询向量的 2 个聚类。*

IVF 的检索过程可以分为索引构建和在线查询两个阶段。

| 阶段 | 主要操作 |
|---|---|
| 索引构建 | 对代表性向量进行聚类 |
| 索引构建 | 将向量分配至相应聚类列表 |
| 在线查询 | 计算查询向量与聚类中心的距离 |
| 在线查询 | 选择若干最接近的聚类 |
| 在线查询 | 在选中的聚类内搜索候选向量 |

在 pgvector 中，IVFFlat 是 IVF 的一种实现。其中 Flat 表示使用未进一步量化压缩的向量，在选中的列表中进行距离计算。

IVF 的两个核心参数是聚类列表数量（Lists）和查询时搜索的列表数量（Probes）。

当 Probes 较小时，参与检索的数据较少，查询速度通常较快，但可能遗漏分布在其他聚类中的真实最近邻。当 Probes 增加时，通常能够提高召回率，同时也会增加计算量。

IVF 虽然名称中包含“倒排文件”，但与全文搜索中基于词项的倒排索引不同。前者根据向量空间的聚类组织数据，后者根据词项与文档之间的对应关系组织数据。

### 4.3 HNSW 与 IVFFlat 对比

| 对比维度 | HNSW | IVFFlat |
|---|---|---|
| 核心机制 | 多层近邻图 | 聚类划分 |
| 搜索方式 | 图导航 | 选择聚类并扫描 |
| 索引构建 | 通常较慢 | 通常较快 |
| 额外资源开销 | 通常较高 | 通常较低 |
| 速度与召回率平衡 | 通常较好 | 受聚类质量和搜索范围影响较大 |
| 初始训练 | 不需要聚类训练 | 需要代表性数据 |
| 动态写入 | 支持增量构建 | 支持插入，但需要关注数据分布变化 |
| 主要参数 | m、ef_construction、ef_search | lists、probes |

对于常见的 AI 应用，可以优先评估 HNSW。在索引构建时间、资源开销或数据分布等因素更为重要时，再考虑 IVFFlat。以上是一般性的技术取舍，而不是对所有数据集都成立的性能结论。参见 [pgvector — Indexing](https://github.com/pgvector/pgvector#indexing)。

### 4.4 向量量化与其他索引技术

随着向量规模增大，仅仅减少距离计算次数可能还不够，还需要降低向量及索引本身的存储开销。

向量量化（Vector Quantization）通过低精度或压缩编码表示原始向量，从而减少内存消耗和计算开销。

| 技术 | 基本原理 |
|---|---|
| 半精度存储 | 将 FP32 转换为 FP16 |
| 标量量化（SQ） | 将浮点数映射至较低精度的数值 |
| 乘积量化（PQ） | 将向量划分为多个子空间并分别编码 |
| 二值量化（BQ） | 使用二进制编码近似表示向量 |
| IVF-PQ | 将 IVF 空间划分与 PQ 压缩结合 |
| DiskANN | 面向大规模数据的磁盘友好型近邻图检索技术 |

量化通常会引入额外的近似误差。为了提高最终检索质量，可以先使用压缩向量进行候选搜索，再使用原始高精度向量重新计算距离并排序。

这里的重新排序属于向量数据库内部的距离精排，与 RAG 中使用 Cross-Encoder 进行语义重排序并不完全相同。

对于 AI 全栈开发岗位，重点掌握 HNSW 与 IVFFlat 即可，其他算法主要了解其应用场景和技术取舍。

## 5. PostgreSQL + pgvector

### 5.1 pgvector 的基本定位

pgvector 是 PostgreSQL 的开源向量检索扩展，为 PostgreSQL 增加了向量数据类型、距离计算运算符和 ANN 索引等能力。

![PostgreSQL 与 pgvector 的关系](assets/07-vector-storage-and-retrieval/09-pgvector-architecture.svg)

*图 9　PostgreSQL 与 pgvector 的关系*

pgvector 的主要优势不是单纯提供向量搜索，而是允许开发者在统一的数据库中同时管理关系数据和向量数据。

对于企业知识库、工业资产检索和 Agent 平台，这能够减少额外数据库服务的部署成本，并简化结构化过滤、事务管理及数据一致性维护。

### 5.2 安装与启用

可以通过支持 pgvector 的 PostgreSQL Docker 镜像启动数据库，也可以在已有 PostgreSQL 实例中安装相应扩展。

以下使用 PostgreSQL 18 对应的 pgvector 镜像演示：

```bash
docker run -d \
  --name pgvector \
  -e POSTGRES_PASSWORD=dev_password \
  -e POSTGRES_DB=ai_app \
  -p 127.0.0.1:5432:5432 \
  pgvector/pgvector:pg18
```

该命令用于本地学习环境。生产环境应配置持久化数据卷、独立账号、安全凭据、网络访问限制及明确的镜像版本。

连接数据库后，在目标数据库中启用扩展：

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

查询扩展版本：

```sql
SELECT extname, extversion
FROM pg_extension
WHERE extname = 'vector';
```

需要区分三个概念：

| 名称 | 作用 |
|---|---|
| PostgreSQL | 数据库管理系统 |
| pgvector | PostgreSQL 服务端向量扩展 |
| pgvector-python | Python 端向量类型与数据库访问适配库 |

仅在 Python 环境中安装 `pgvector` 软件包，并不能为 PostgreSQL 服务端自动安装向量扩展。

### 5.3 向量数据类型

pgvector 提供以下主要向量数据类型。

| 数据类型 | 说明 |
|---|---|
| `vector(n)` | n 维单精度浮点向量 |
| `halfvec(n)` | n 维半精度浮点向量 |
| `bit(n)` | n 位二进制向量 |
| `sparsevec(n)` | n 维稀疏向量 |

定义一个 1536 维向量字段：

```sql
embedding vector(1536)
```

pgvector 官方文档中的普通 `vector` 类型支持最多 16,000 维，但其 HNSW 和 IVFFlat 索引对普通 `vector` 的维度限制为 2,000 维，`halfvec` 对应的索引限制为 4,000 维。

**向量类型能够存储的最大维度，与向量索引能够支持的最大维度，是两个不同的限制。** 参见 [pgvector — Indexing](https://github.com/pgvector/pgvector#indexing) 和 [pgvector — Reference](https://github.com/pgvector/pgvector#reference)。

例如，对于 3072 维向量，可以使用普通 `vector(3072)` 存储并执行精确检索；如果需要 ANN 索引，则可以评估半精度索引、量化索引或者模型支持的低维输出方案。

实际使用时应根据安装的 pgvector 版本核对相关限制。

### 5.4 向量存储的表结构设计

以企业知识库中的文档片段为例，可以设计如下数据关系。

![文档与向量片段的数据关系](assets/07-vector-storage-and-retrieval/10-document-chunk-schema.svg)

*图 10　文档与向量片段的数据关系*

简化的文档片段表如下：

```sql
CREATE TABLE document_chunks (
    id bigint GENERATED ALWAYS AS IDENTITY
        PRIMARY KEY,

    tenant_id bigint NOT NULL,
    document_id bigint NOT NULL,
    chunk_index integer NOT NULL,

    content text NOT NULL,
    metadata jsonb NOT NULL DEFAULT '{}',

    embedding vector(1536) NOT NULL,

    embedding_model text NOT NULL,

    created_at timestamptz NOT NULL DEFAULT now(),

    UNIQUE (
        tenant_id,
        document_id,
        chunk_index
    )
);
```

这里省略了文档主表及相关外键约束，正式业务系统应建立相应的引用完整性约束，并保证租户关系一致。

其中，`embedding_model` 用于记录向量对应的模型或编码配置版本。不同模型生成的向量即使具有相同维度，也不代表它们处于可以直接比较的向量空间。

上述表结构假设在线检索使用同一套兼容的向量编码配置。如果需要同时维护多个不兼容的 Embedding 模型，应采用独立向量表、独立字段或其他能够隔离索引的设计，而不是将全部向量混入同一个 ANN 索引。

### 5.5 距离运算符

pgvector 将常见的向量距离计算封装为 SQL 运算符。

| 运算符 | 含义 | 对应索引操作符类 |
|---|---|---|
| `<->` | 欧氏距离（L2） | `vector_l2_ops` |
| `<=>` | 余弦距离 | `vector_cosine_ops` |
| `<#>` | 负内积 | `vector_ip_ops` |
| `<+>` | 曼哈顿距离（L1） | `vector_l1_ops` |

上述 L1 操作符类可用于 HNSW，但并非所有索引类型都支持全部距离度量。

对于余弦距离，有：

$$
\operatorname{cosine\_similarity}
=1-\operatorname{cosine\_distance}
$$

对于内积，pgvector 的 `<#>` 返回的是负内积，因此通过升序排列可以找到内积最大的向量。

选择哪一种距离度量，应优先遵循 Embedding 模型的使用要求，并保证查询运算符与索引操作符类一致。

### 5.6 基本向量查询

为了方便理解 SQL 语法，下面使用三维向量构造一个独立的最小示例。

```sql
CREATE TABLE items (
    id bigint GENERATED ALWAYS AS IDENTITY
        PRIMARY KEY,
    tenant_id bigint NOT NULL,
    content text NOT NULL,
    embedding vector(3) NOT NULL
);
```

插入示例数据：

```sql
INSERT INTO items (
    tenant_id,
    content,
    embedding
)
VALUES
    (10, '主轴过热故障',
        '[0.8,0.2,0.1]'),

    (10, '电机温升异常',
        '[0.7,0.3,0.2]'),

    (10, '设备采购制度',
        '[0.1,0.2,0.9]'),

    (20, '主轴冷却系统',
        '[0.9,0.2,0.1]');
```

执行向量查询：

```sql
SELECT
    id,
    content,
    embedding <=> '[0.9,0.2,0.1]'
        AS distance
FROM items
ORDER BY embedding <=> '[0.9,0.2,0.1]'
LIMIT 2;
```

该查询按照余弦距离从小到大排列，返回距离查询向量最近的两条记录。

如果需要返回更直观的余弦相似度，可以使用：

```sql
SELECT
    id,
    content,
    1 - (
        embedding <=> '[0.9,0.2,0.1]'
    ) AS similarity
FROM items
ORDER BY embedding <=> '[0.9,0.2,0.1]'
LIMIT 2;
```

注意，余弦相似度不是概率，也不代表检索结果正确的百分比。

在未建立 ANN 索引的情况下，上述查询执行的是精确最近邻检索。

### 5.7 创建 HNSW 索引

使用余弦距离创建 HNSW 索引：

```sql
CREATE INDEX items_hnsw_idx
ON items
USING hnsw (
    embedding vector_cosine_ops
)
WITH (
    m = 16,
    ef_construction = 64
);
```

HNSW 需要重点掌握三个参数。

| 参数 | pgvector 默认值 | 含义 |
|---|---:|---|
| `m` | 16 | 控制图中节点的连接规模 |
| `ef_construction` | 64 | 构建索引时的动态候选列表大小 |
| `ef_search` | 40 | 查询时的动态候选列表大小 |

参数的调整影响不同阶段。

| 参数增大 | 主要影响 |
|---|---|
| `m` | 图连接通常更加丰富，但增加索引空间与维护开销 |
| `ef_construction` | 通常改善索引质量，但增加构建和插入成本 |
| `ef_search` | 通常提高查询召回率，但增加查询延迟 |

其中，`m` 和 `ef_construction` 属于索引构建参数，而 `ef_search` 属于查询参数。

可以针对具体查询调整搜索范围：

```sql
BEGIN;

SET LOCAL hnsw.ef_search = 100;

SELECT id, content
FROM items
ORDER BY embedding <=> '[0.9,0.2,0.1]'
LIMIT 2;

COMMIT;
```

使用 `SET LOCAL` 可以将参数配置限制在当前事务内，避免数据库连接池复用时影响其他请求。

上述默认值和配置方式以 [pgvector 官方文档](https://github.com/pgvector/pgvector#hnsw) 为依据。

### 5.8 创建 IVFFlat 索引

假设 `items` 表已经积累约 10 万条具有代表性的向量，可以评估以下 IVFFlat 配置：

```sql
CREATE INDEX items_ivfflat_idx
ON items
USING ivfflat (
    embedding vector_cosine_ops
)
WITH (
    lists = 100
);
```

查询时设置搜索的聚类列表数量：

```sql
BEGIN;

SET LOCAL ivfflat.probes = 10;

SELECT id, content
FROM items
ORDER BY embedding <=> '[0.9,0.2,0.1]'
LIMIT 10;

COMMIT;
```

pgvector 官方文档提供了以下经验性的参数选择起点：

$$
\text{lists}\approx
\begin{cases}
N/1000,&N\leq 10^6\\
\sqrt N,&N>10^6
\end{cases}
$$

$$
\text{probes}\approx\sqrt{\text{lists}}
$$

其中，$N$ 为向量数量，实际配置需要取合法整数并进行性能测试。参见 [pgvector — IVFFlat](https://github.com/pgvector/pgvector#ivfflat)。

**IVFFlat 初始参数估算**

| 向量记录数量 | Lists（聚类列表数量） | Probes（初始搜索的列表数量） |
|---:|---:|---:|
| 100,000 | 100 | 10 |
| 1,000,000 | 1,000 | 约 32 |
| 4,000,000 | 2,000 | 约 45 |

计算时将结果取为不小于 1 的整数，并遵守具体版本允许的参数范围。仅作为性能测试的起始参数，不能替代实际数据集上的调优。

IVFFlat 应当在积累足够的代表性数据后建立索引，不应直接对前面只有四条记录的示例表创建 100 个聚类。

对于使用同一种距离度量的业务查询，通常也没有必要同时维护 HNSW 和 IVFFlat 两种索引。可以分别进行性能评估，再选择适合当前负载的索引。

### 5.9 向量索引的使用条件

已经创建向量索引，并不意味着所有向量查询都会自动使用该索引。

例如，下面的查询能够匹配余弦距离索引：

```sql
SELECT id, content
FROM items
ORDER BY embedding <=> '[0.9,0.2,0.1]'
LIMIT 10;
```

而下面的查询虽然在精确排序意义上等价，却不符合该 ANN 索引要求的排序表达式：

```sql
SELECT id, content
FROM items
ORDER BY
    1 - (embedding <=> '[0.9,0.2,0.1]') DESC
LIMIT 10;
```

pgvector 的典型 ANN 索引查询应满足以下条件：

- 使用与索引操作符类匹配的距离运算符。
- 直接按照距离运算结果进行升序排列。
- 使用 `LIMIT` 限制返回结果数量。

即使满足以上条件，PostgreSQL 查询优化器仍可能选择精确扫描。例如，数据表规模很小时，直接扫描可能比 ANN 索引访问更快。

因此，应使用执行计划确认实际查询方式，而不是只检查索引是否存在。参见 [pgvector — Troubleshooting](https://github.com/pgvector/pgvector#troubleshooting)。

## 6. 元数据过滤与向量检索

### 6.1 什么是元数据过滤

实际 AI 应用很少直接对数据库中的所有向量进行无条件搜索，通常需要同时满足业务条件。

例如，工业资产检索系统需要查找满足以下要求的设备：

> 类别为工业机器人，额定负载不低于 10 kg，且适合机床上下料。

其中，设备类别和负载属于确定性的结构化条件，“适合机床上下料”则可以通过向量语义检索处理。

假设 `assets` 表已经定义相应的字段和向量索引，可以执行：

```sql
SELECT
    id,
    name,
    payload_kg,
    description
FROM assets
WHERE category = 'robot'
  AND payload_kg >= 10
ORDER BY embedding <=> :query_embedding
LIMIT 10;
```

这里的 `:query_embedding` 表示由应用程序绑定的向量参数，而不是直接在 PostgreSQL 命令行中使用的 SQL 字面量。

这种查询结合了两个不同的机制：

| 查询机制 | 作用 |
|---|---|
| 结构化过滤 | 保证结果满足明确的业务条件 |
| 向量检索 | 按照语义或特征相似度对候选结果排序 |

在实际系统中，这种组合方式尤其适合企业知识库、商品搜索、工业设备检索及具有明确权限边界的 AI 应用。

### 6.2 前置过滤与后置过滤

向量检索与条件过滤可以采用不同的执行方式。

![向量检索的过滤机制](assets/07-vector-storage-and-retrieval/11-pre-vs-post-filter.svg)

*图 11　前置过滤与后置过滤示意。实际数据库也可以采用过滤感知索引、迭代扫描等组合执行方式。*

前置过滤（Pre-filtering）先限制搜索范围，再执行最近邻搜索。后置过滤（Post-filtering）则先获取向量候选，再排除不符合条件的记录。

需要注意，SQL 中的逻辑查询条件并不能直接决定数据库内部的物理执行顺序。

对于 pgvector，如果查询计划选择全局 ANN 索引，普通 `WHERE` 条件可能在向量索引产生候选后执行，因此可能出现数据库中明明存在足够的合法记录，最终却返回不足 K 条结果的情况。

### 6.3 pgvector 的过滤问题

考虑一个具有 100 万条向量的多租户系统，目标租户只占全部数据的 1%。

如果 HNSW 的初始搜索范围较小，那么找到的候选向量中可能大部分属于其他租户。在租户条件过滤后，最终留下的记录数量可能不足。

可以通过下面的简化模型理解这一现象。

**ANN 候选范围与过滤结果**

设初始候选数量为 $C$，满足过滤条件的数据比例为 $p$（取值 0 至 1），则预计保留候选数为：

$$
E=C\times p
$$

| 假设初始候选数量 | 满足过滤条件的数据比例 | 预计保留候选数 | 目标 Top-K |
|---:|---:|---:|---:|
| 100 | 5% | 5 | 10 |
| 100 | 1% | 1 | 10 |
| 200 | 5% | 10 | 10 |
| 1000 | 1% | 10 | 10 |

当预计保留候选数小于目标 Top-K 时，候选范围可能不足，需要扩大搜索范围或改变过滤方式；在简化模型下，候选范围可能满足返回数量要求时，仍需验证召回率。

假设候选数据的条件匹配率与整体数据一致。实际 ANN 候选分布可能并不均匀，该估算也不等同于 ef_search 的精确计算模型。

解决过滤后结果不足的问题，主要有以下方法。

| 方法 | 适用场景 |
|---|---|
| 增大 `hnsw.ef_search` | HNSW 初始搜索范围不足 |
| 增大 `ivfflat.probes` | 搜索的聚类列表过少 |
| 迭代索引扫描 | 自动扩大搜索范围 |
| B-Tree 过滤索引 | 过滤后候选很少，可以执行精确检索 |
| 部分向量索引 | 经常按照少量固定类别查询 |
| 分区或独立表 | 存在明确的数据隔离需求 |

### 6.4 迭代索引扫描

从 pgvector 0.8.0 开始，支持迭代索引扫描（Iterative Index Scan）。

当初始 ANN 搜索得到的候选经过过滤后不足时，数据库可以继续扩大搜索范围，直到获得足够的候选结果，或者达到配置的扫描限制。

HNSW 示例：

```sql
BEGIN;

SET LOCAL hnsw.ef_search = 100;
SET LOCAL hnsw.iterative_scan = strict_order;

SELECT id, content
FROM items
WHERE tenant_id = 10
ORDER BY embedding <=> '[0.9,0.2,0.1]'
LIMIT 10;

COMMIT;
```

IVFFlat 可以使用：

```sql
SET LOCAL ivfflat.iterative_scan = relaxed_order;
```

以上 `SET LOCAL` 语句应在事务内执行。

| 模式 | 含义 |
|---|---|
| `strict_order` | 按距离严格排列已找到的结果 |
| `relaxed_order` | 允许一定程度的结果顺序偏差 |

`strict_order` 并不代表 ANN 检索变成了精确最近邻检索，它只保证返回候选结果的距离排序。迭代索引扫描也不能保证一定返回 K 条记录，因为实际合法记录可能不足，或者搜索已经达到扫描上限。参见 [pgvector — Iterative Index Scans](https://github.com/pgvector/pgvector#iterative-index-scans)。

### 6.5 部分索引与结构化索引

对于经常按照固定类别进行检索的场景，可以建立部分向量索引。

例如：

```sql
CREATE INDEX robot_embedding_idx
ON assets
USING hnsw (
    embedding vector_cosine_ops
)
WHERE category = 'robot';
```

该索引只包含类别为机器人的资产。当查询条件能够匹配索引谓词时，可以避免在其他类别的向量中进行无关搜索。

对于选择性很高的过滤条件，也可以首先使用普通 B-Tree 索引。

```sql
CREATE INDEX items_tenant_idx
ON items (tenant_id);
```

如果某个租户只有少量数据，数据库可能首先通过普通索引获取合法记录，再对这些记录执行精确向量距离计算。这种方式可能同时获得较好的查询速度和精确性。

元数据过滤的实现不应只关注检索质量。对于多租户系统，租户条件和访问权限必须由可信后端及数据库安全机制控制，不能由 LLM 自行决定，也不能为了提高召回率而取消权限过滤。

## 7. 专用向量数据库

### 7.1 Qdrant

Qdrant 是使用 Rust 开发的开源向量数据库与检索引擎，重点提供向量索引、元数据过滤、相似度检索及独立检索服务能力。

Qdrant 的核心数据模型包括：

| 概念 | 说明 |
|---|---|
| Collection | 一组可检索记录的集合 |
| Point | 包含 ID、向量及可选元数据的记录 |
| Vector | 稠密向量、稀疏向量等 |
| Payload | 与向量关联的 JSON 元数据 |
| Payload Index | 用于提高元数据过滤效率的索引 |

一条 Qdrant Point 可以表示为：

```json
{
  "id": 101,
  "vector": [0.12, 0.35, -0.21],
  "payload": {
    "tenant_id": 10,
    "document_id": 1001,
    "category": "maintenance",
    "content": "主轴过热时应检查冷却系统。"
  }
}
```

一个 Collection 可以配置多个命名向量。例如，对于工业资产检索，可以分别维护文本描述向量和设备图像向量，根据输入模态选择相应的向量字段进行检索。

假设已经创建 `knowledge_chunks` Collection，配置了三维向量及余弦距离度量，可以通过 REST API 执行查询：

```http
POST /collections/knowledge_chunks/points/query
```

请求体：

```json
{
  "query": [0.15, 0.31, -0.20],
  "filter": {
    "must": [
      {
        "key": "tenant_id",
        "match": {
          "value": 10
        }
      }
    ]
  },
  "limit": 5,
  "with_payload": true
}
```

Qdrant 的 Python 应用通常通过 `qdrant-client` SDK 进行 Collection 管理、数据写入和查询。上述请求结构参见 [Qdrant Query API](https://api.qdrant.tech/api-reference/search/query-points)。

Qdrant 的一个重要特点是可以结合 Payload Index 和向量索引进行查询规划。根据过滤条件的选择性及数据规模，系统可以采用不同的搜索方式，从而改善过滤检索性能。

因此，Qdrant 适合需要独立向量检索服务、复杂元数据过滤、语义搜索及多模态检索的 AI 应用。参见 [Qdrant — Indexing](https://qdrant.tech/documentation/manage-data/indexing/)。

### 7.2 Milvus

Milvus 是面向向量数据管理、大规模相似度搜索和分布式检索的开源向量数据库。

与 Qdrant 的 Point 和 Payload 模型相比，Milvus 更强调数据集合的 Schema 定义。

| 概念 | 说明 |
|---|---|
| Collection | 数据集合 |
| Entity | 一条数据记录 |
| Schema | 字段及数据类型定义 |
| Primary Key | 记录的唯一标识 |
| Vector Field | 向量字段 |
| Scalar Field | 数值、字符串等非向量字段 |
| Partition | 数据集合内部的逻辑划分 |
| Segment | 底层数据存储与处理单元 |

Milvus 的分布式架构强调存储与计算分离，支持根据不同负载进行资源扩展。

![Milvus 分布式架构（逻辑示意）](assets/07-vector-storage-and-retrieval/12-milvus-architecture.svg)

*图 12　Milvus 分布式架构。展示主要逻辑职责，不对应特定版本的完整组件名称及 RPC 调用拓扑。*

这种架构有利于独立扩展数据写入、索引构建和在线查询等能力，但分布式部署也会增加系统运维和故障诊断的复杂性。参见 [Milvus — Architecture Overview](https://milvus.io/docs/v2.6.x/architecture_overview.md)。

Milvus 的过滤检索支持标准过滤和迭代过滤等执行模式，可结合向量检索与结构化条件。参见 [Milvus — Filtered Search](https://milvus.io/docs/filtered-search.md)。

假设已经通过 PyMilvus 创建了相关 Collection，并配置 `embedding` 向量字段，可以执行类似以下查询：

```python
results = client.search(
    collection_name="knowledge_chunks",
    data=[[0.15, 0.31, -0.20]],
    anns_field="embedding",
    filter="tenant_id == 10",
    limit=5,
    output_fields=["content", "document_id"],
)
```

Milvus 还支持不同的查询一致性级别。例如，在 Milvus 2.6 系列中：

| 一致性级别 | 基本含义 |
|---|---|
| Strong | 较严格的最新数据可见性 |
| Session | 同一会话读取自身写入的数据 |
| Bounded | 允许一定范围的数据可见性滞后 |
| Eventually | 允许读取尚未完全同步的数据视图 |

这里的一致性主要涉及数据写入后何时能够被查询看到，并不等同于 PostgreSQL 的事务隔离级别。参见 [Milvus 2.6 — Consistency Level](https://milvus.io/docs/v2.6.x/tune_consistency.md)。

对于规模较大的知识库、多模态数据检索以及需要独立扩展向量检索资源的系统，Milvus 是值得评估的技术方案。

### 7.3 主流向量检索方案对比

| 对比维度 | pgvector | Qdrant | Milvus | FAISS |
|---|---|---|---|---|
| 技术定位 | 数据库扩展 | 向量数据库 | 向量数据库 | 向量检索库 |
| 数据模型 | 关系表 | Point + Payload | Collection + Schema | 向量及索引 |
| 关系查询 | 强 | 非主要能力 | 非主要能力 | 不提供 |
| 元数据过滤 | SQL | Payload Filter | Scalar Filter | 需结合应用实现 |
| ANN 索引 | HNSW、IVFFlat | 以 HNSW 等机制为主 | 多种索引 | 多种索引 |
| 数据事务 | PostgreSQL 事务 | 产品自身的数据一致性机制 | 产品自身的数据一致性机制 | 需由应用管理 |
| 独立服务部署 | 依附 PostgreSQL | 支持 | 支持 | 通常嵌入程序 |
| 分布式扩展 | 依赖 PostgreSQL 生态及系统架构 | 支持 | 支持 | 需额外构建服务 |
| 学习优先级 | P0 | P1 | P1 | 按需 |

对于已经采用 PostgreSQL 的 AI 全栈系统，优先使用 pgvector 通常更加简单。当向量搜索成为主要系统瓶颈、需要独立扩容或专门优化过滤检索时，再考虑 Qdrant 或 Milvus。

此外，Elasticsearch 和 OpenSearch 等搜索引擎也提供向量检索能力。如果系统已有成熟的搜索基础设施，应首先评估现有技术能否满足需求，而不是重复建设向量服务。

相关搜索引擎技术将在 [DB-08《全文检索与搜索引擎》](08-full-text-search.md) 中介绍。

## 8. 向量检索性能评估与优化

### 8.1 ANN 索引召回率

为了判断近似向量索引是否遗漏了真实的最近邻，可以使用精确检索结果作为基准。

假设相同数据范围和距离度量下，精确检索得到的 Top-K 集合为 $E_K$，ANN 检索得到的结果集合为 $A_K$，且至少存在 K 条有效候选记录，则：

$$
\operatorname{Recall@K}
=\frac{|E_K\cap A_K|}{K}
$$

例如，精确检索得到 10 条记录，ANN 检索结果中包含其中 8 条，则：

$$
\operatorname{Recall@10}=\frac{8}{10}=80\%
$$

![ANN Recall@10 示例](assets/07-vector-storage-and-retrieval/13-ann-recall.svg)

*图 13　ANN Recall@10 示例*

需要特别区分两类召回率。

| 指标 | 评价对象 |
|---|---|
| ANN 索引召回率 | 近似检索结果与精确最近邻结果的一致程度 |
| RAG 检索召回率 | 检索结果是否包含能够回答问题的相关知识 |

即使 ANN 索引召回率达到 100%，也不能说明检索结果一定符合用户的真实意图。因为 Embedding 模型本身可能没有正确表达相关语义。

完整的业务检索质量评测参见 [RAG-06《RAG 评测与故障分析》](../06-rag/06-rag-evaluation.md)。

### 8.2 召回率与查询延迟

增大 HNSW 的 `ef_search` 或 IVFFlat 的 `probes`，通常可以提高索引召回率，但也会增加查询成本。

![ANN 检索质量与延迟的典型权衡](assets/07-vector-storage-and-retrieval/14-recall-latency.svg)

*图 14　定性趋势示意，不代表具体数据库的实测性能。*

工程上的目标并不是无限提高召回率，而是在满足质量要求的情况下尽可能降低延迟、资源消耗及运维成本。

### 8.3 常用性能评价指标

| 指标 | 含义 |
|---|---|
| Recall@K | ANN 索引找回真实最近邻的比例 |
| P50 Latency | 查询延迟的中位数 |
| P95 / P99 Latency | 查询尾部延迟 |
| QPS | 每秒处理的查询数量 |
| Index Build Time | 索引构建时间 |
| Indexing Throughput | 数据写入及索引构建吞吐量 |
| Index Size | 索引存储大小 |
| Memory Usage | 内存占用 |
| Indexing Lag | 数据写入至可被检索之间的时间 |

评估向量数据库时，应使用相同的向量数据集、距离度量、硬件条件、查询过滤条件及召回率目标。

如果一个数据库通过大幅降低召回率获得更高 QPS，那么不能仅根据 QPS 判断它比其他数据库性能更好。

### 8.4 使用 EXPLAIN 分析向量查询

可以通过 PostgreSQL 的 `EXPLAIN` 分析查询是否使用向量索引。

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, content
FROM items
WHERE tenant_id = 10
ORDER BY embedding <=> '[0.9,0.2,0.1]'
LIMIT 10;
```

需要关注以下信息。

| 执行计划信息 | 主要用途 |
|---|---|
| Index Scan | 是否执行索引扫描 |
| Seq Scan | 是否执行顺序扫描 |
| Actual Time | 实际执行时间 |
| Actual Rows | 实际返回的记录数量 |
| Rows Removed by Filter | 被过滤掉的候选记录数量 |
| Buffers | 数据页缓存访问情况 |

如果需要获得精确检索结果作为 ANN 评测基准，可以在独立事务中临时关闭普通 Index Scan：

```sql
BEGIN;

SET LOCAL enable_indexscan = off;

SELECT id
FROM items
WHERE tenant_id = 10
ORDER BY embedding <=> '[0.9,0.2,0.1]'
LIMIT 10;

COMMIT;
```

应继续检查实际执行计划，确认没有使用 ANN 索引，并保证精确检索和近似检索使用相同的数据快照、过滤条件、距离度量和 K 值。

通用执行计划分析方法参见 [DB-03《数据库索引与查询优化》](03-indexes-and-query-optimization.md)。

### 8.5 向量检索的性能优化流程

![向量检索的性能优化流程](assets/07-vector-storage-and-retrieval/15-optimization-flow.svg)

*图 15　向量检索的性能优化流程*

常见性能问题及处理方式如下。

| 问题 | 可能原因 | 优化方向 |
|---|---|---|
| 精确检索过慢 | 候选向量太多 | 建立 ANN 索引 |
| ANN 召回率过低 | 搜索范围不足 | 增大搜索参数 |
| 过滤后结果不足 | 初始候选中合法数据太少 | 迭代扫描、部分索引、分区 |
| 向量索引未使用 | 排序表达式不匹配或优化器选择其他计划 | 检查 SQL 与执行计划 |
| 索引构建缓慢 | 数据规模大、构建资源不足 | 批量写入后构建，合理配置维护内存 |
| 内存占用过高 | 向量维度或图索引规模过大 | 半精度、量化及索引选型 |
| 更新后性能下降 | 大量历史行版本、索引膨胀 | 检查 VACUUM 与索引维护 |
| 查询结果缺失 | 零向量、模型配置异常或索引问题 | 验证向量质量与索引覆盖范围 |

## 9. 向量数据库的工程应用

### 9.1 与 Python 后端集成

在 Python + FastAPI + SQLAlchemy 技术栈中，可以通过 `pgvector-python` 使用向量类型及向量查询接口。

安装依赖：

```bash
uv add pgvector sqlalchemy "psycopg[binary]"
```

假设项目已经定义 SQLAlchemy 的 `Base`，可以映射前面的文档片段表：

```python
from pgvector.sqlalchemy import VECTOR
from sqlalchemy import BigInteger, Text
from sqlalchemy.orm import Mapped, mapped_column


class DocumentChunk(Base):
    __tablename__ = "document_chunks"

    id: Mapped[int] = mapped_column(
        BigInteger,
        primary_key=True,
    )

    tenant_id: Mapped[int] = mapped_column(
        BigInteger
    )

    content: Mapped[str] = mapped_column(Text)

    embedding: Mapped[list[float]] = (
        mapped_column(VECTOR(1536))
    )
```

这里仅展示向量查询所需字段，省略其余业务字段。

查询操作：

```python
from sqlalchemy import select


def search_chunks(
    session,
    tenant_id: int,
    query_embedding: list[float],
    limit: int = 10,
):
    distance = (
        DocumentChunk.embedding
        .cosine_distance(query_embedding)
    )

    stmt = (
        select(
            DocumentChunk.id,
            DocumentChunk.content,
            distance.label("distance"),
        )
        .where(
            DocumentChunk.tenant_id == tenant_id
        )
        .order_by(distance)
        .limit(limit)
    )

    return session.execute(stmt).all()
```

在实际系统中，`tenant_id` 应从经过认证的用户身份及授权信息中获得，而不能直接信任客户端或 LLM 提供的值。

SQLAlchemy 负责构建 SQL、绑定参数和管理数据库访问，真正的向量距离计算与索引检索仍然由 PostgreSQL 完成。相关接口参见 [pgvector-python 官方文档](https://github.com/pgvector/pgvector-python#sqlalchemy)。

关于 ORM、Session、连接池及事务管理，参见 [BE-08《数据访问与事务管理》](../03-backend/08-orm-and-migrations.md)。

### 9.2 AI 应用中的向量存储架构

![AI 应用中的数据存储体系](assets/07-vector-storage-and-retrieval/16-ai-storage-architecture.svg)

*图 16　AI 应用中的数据存储体系。pgvector 可以直接与 PostgreSQL 部署在同一数据库实例中，也可以根据需要替换为独立向量服务。*

向量数据库是 AI 应用的数据基础设施之一，而不是所有数据的统一存储系统。

例如，在工业资产检索系统中，设备名称、型号、参数和设备之间的关系可以保存在 PostgreSQL 中；资产描述、图像及几何特征的 Embedding 可以通过 pgvector 或专用向量数据库管理；原始 CAD 模型、GLB 文件和工程图纸则更适合通过文件系统或对象存储保存。

### 9.3 向量数据的一致性

向量通常是由原始业务数据经过 Embedding 模型处理生成的派生数据，因此需要维护原始数据与向量记录之间的一致性。

| 数据变化 | 对应处理 |
|---|---|
| 新增文档 | 生成向量并写入索引 |
| 修改原始文本 | 重新生成对应向量 |
| 删除文档 | 删除或使对应向量失效 |
| 修改业务属性 | 同步更新检索元数据 |
| 更换 Embedding 模型 | 重新向量化，建立独立索引 |
| 修改访问权限 | 同步更新授权及检索过滤条件 |

采用 PostgreSQL + pgvector 时，可以在同一个数据库事务中更新业务记录和已经生成的向量记录。

但需要注意，外部 Embedding API 调用本身不属于 PostgreSQL 事务，也不应为了等待模型调用而长时间占用数据库事务。

当业务数据与向量数据分别保存在 PostgreSQL 和专用向量数据库中时，则需要额外考虑跨系统的数据同步问题。

![业务记录与向量数据库的可靠同步](assets/07-vector-storage-and-retrieval/17-vector-outbox-flow.svg)

*图 17　基于 Transactional Outbox 的向量数据同步流程*

事务发件箱（Transactional Outbox）是实现可靠事件投递的一种常见设计方式。向量写入任务还应包含稳定记录 ID、业务版本及幂等处理机制，防止重复执行或旧任务覆盖新版本。

其完整机制参见 [BE-10《后台任务与消息队列》](../03-backend/10-background-jobs.md)。

### 9.4 Embedding 模型升级与索引迁移

Embedding 模型升级是向量数据库中特有的一类数据迁移问题。

即使新模型与旧模型具有相同维度，也不能直接假设两个模型输出的向量可以进行可靠的相似度比较。

较稳妥的迁移方式是建立独立的新版向量空间和索引。

![Embedding 模型平滑升级](assets/07-vector-storage-and-retrieval/18-embedding-migration.svg)

*图 18　Embedding 模型平滑升级*

在模型迁移过程中，应同时考虑历史数据重新向量化、增量数据同步、检索质量验证和版本回滚，而不是直接覆盖已有向量。

### 9.5 技术选型与演进路线

向量数据库选型不能仅根据向量数量进行判断。例如，一百万条 384 维向量与一百万条 3072 维向量，其存储资源和检索开销存在显著差异。

同时，还需要考虑数据更新频率、过滤条件、查询并发量、召回率目标、硬件资源和运维能力。

![向量检索技术选型与演进路线](assets/07-vector-storage-and-retrieval/19-vector-selection.svg)

*图 19　向量检索技术选型与演进路线*

| 应用需求 | 优先评估方案 |
|---|---|
| AI 应用原型、小型知识库 | pgvector 精确检索 |
| 常规企业知识库 | pgvector + HNSW |
| 复杂关系查询与向量搜索结合 | PostgreSQL + pgvector |
| 独立向量服务、复杂过滤检索 | Qdrant |
| 大规模分布式向量检索 | Milvus |
| 本地算法实验、离线相似度计算 | FAISS |
| 已有成熟搜索引擎基础设施 | 评估现有搜索引擎的向量能力 |

不存在适用于所有业务场景的 pgvector 与专用向量数据库之间的固定容量分界线。上述路线属于面向常见 AI 全栈应用的选型建议，应通过实际性能评测验证。

## 10. 知识自检

### 核心知识掌握要求

**向量数据库基础**

- [ ] 理解 Embedding 模型与向量数据库的职责区别
- [ ] 理解向量数据模型及存储成本
- [ ] 理解精确最近邻检索与 ANN 的区别

**向量索引原理**

- [ ] 理解 HNSW 多层近邻图结构
- [ ] 理解 IVF 聚类划分与搜索过程
- [ ] 掌握 HNSW 与 IVFFlat 的技术取舍
- [ ] 了解向量量化与压缩

**pgvector 使用**

- [ ] 掌握向量数据类型与距离运算符
- [ ] 掌握向量表结构设计
- [ ] 掌握向量 SQL 查询与索引创建
- [ ] 掌握 ef_search、lists、probes 等参数
- [ ] 掌握向量检索与元数据过滤

**工程应用**

- [ ] 掌握 ANN 召回率与查询延迟的权衡
- [ ] 掌握执行计划分析与常见性能优化
- [ ] 理解 Qdrant 与 Milvus 的数据模型
- [ ] 理解向量同步与 Embedding 模型迁移
- [ ] 能够根据业务需求选择向量检索方案

### 常见面试问题

**1. 向量数据库与传统关系数据库有什么区别？**

向量数据库主要围绕高维向量的相似度检索进行优化，关系数据库主要提供关系模型、结构化查询及事务等能力。两者能力并非互斥，pgvector 可以为 PostgreSQL 增加向量检索能力。

**2. 什么是 ANN？为什么需要 ANN？**

ANN 是近似最近邻检索，通过索引缩小搜索范围，以可能存在的最近邻召回损失换取查询效率。它主要解决大规模高维向量精确搜索成本较高的问题。

**3. HNSW 和 IVF 的核心区别是什么？**

HNSW 使用多层近邻图进行导航搜索，IVF 根据聚类中心划分向量空间，只搜索部分相关聚类。HNSW 通常具有较好的速度与召回率平衡，但构建和维护成本较高。

**4. HNSW 的三个核心参数是什么？**

m 控制图连接规模，ef_construction 控制构建索引时的候选范围，ef_search 控制查询时的候选范围。

**5. 为什么 pgvector 中 `<#>` 返回负内积？**

因为向量索引采用距离升序搜索，通过返回负内积，可以将最大内积检索转换为升序排序问题。

**6. 为什么建立 HNSW 索引后仍然可能全表扫描？**

可能是查询运算符、排序表达式或 LIMIT 不匹配，也可能是 PostgreSQL 优化器认为扫描成本更低。应通过 EXPLAIN 确认。

**7. 为什么向量查询加上 WHERE 后可能不足 Top-K？**

全局 ANN 索引可能先产生有限的候选，再执行条件过滤，从而导致合法候选不足。可以通过迭代索引扫描、扩大搜索范围、部分索引或精确检索解决。

**8. ANN 召回率和 RAG 召回率有什么区别？**

ANN 召回率衡量近似结果与精确最近邻结果的一致程度，RAG 召回率衡量检索结果是否包含真实相关的业务知识。

**9. 更换 Embedding 模型后为什么要重新建立向量索引？**

不同模型可能对应不同向量空间，即使向量维度相同也不一定能够直接比较。应重新向量化，建立与新模型匹配的索引。

**10. 什么时候应该从 pgvector 迁移至专用向量数据库？**

当实际测量表明 PostgreSQL 的向量检索能力、独立扩展能力、过滤性能或资源隔离无法满足业务要求时，可以评估 Qdrant、Milvus 等方案。不存在统一的数据量阈值。

## 参考资料

| 参考资料 | 主要内容 |
|---|---|
| [pgvector 官方文档](https://github.com/pgvector/pgvector) | 向量类型、距离运算符、索引创建与性能优化 |
| [pgvector — Indexing](https://github.com/pgvector/pgvector#indexing) | HNSW 与 IVFFlat |
| [pgvector — Filtering](https://github.com/pgvector/pgvector#filtering) | 元数据过滤及迭代索引扫描 |
| [pgvector-python](https://github.com/pgvector/pgvector-python) | Python 与 SQLAlchemy 集成 |
| [PostgreSQL — Using EXPLAIN](https://www.postgresql.org/docs/current/using-explain.html) | 执行计划分析 |
| [HNSW 原始论文](https://arxiv.org/abs/1603.09320) | 分层近邻图检索算法 |
| [FAISS 官方文档](https://faiss.ai/) | 向量检索算法及量化技术 |
| [Qdrant 官方文档](https://qdrant.tech/documentation/) | 向量数据模型、过滤与检索服务 |
| [Qdrant — Indexing](https://qdrant.tech/documentation/manage-data/indexing/) | 向量索引与 Payload Index |
| [Milvus 官方文档](https://milvus.io/docs) | 向量数据库架构与数据管理 |
| [Milvus — Filtered Search](https://milvus.io/docs/filtered-search.md) | 过滤检索机制 |

*示例说明：SQL 与 Python 示例尚未连接实际数据库运行验证；性能趋势图均为原理示意，不是实测结果。*
