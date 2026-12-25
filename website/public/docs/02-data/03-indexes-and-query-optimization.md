---
doc_id: DB-12
read_date: null
is_read: false
mastery: null
---

# 数据库索引与查询优化

| 基本信息 | 内容 |
|---|---|
| 教程 ID | DB-03 |
| 永久学习记录 ID | DB-12 |
| 所属模块 | 02. 数据库与数据存储 |
| 学习优先级 | P0（核心） |
| 前置知识 | [CS-05《数据结构》](../01-foundations/05-data-structures.md)、[DB-02《SQL 查询与数据操作》](02-sql-and-data-operations.md) |
| 技术体系 | PostgreSQL 18、MySQL 8.4 LTS |
| 适用范围 | 后端开发、LLM 应用、RAG、Agent、工业 AI |
| 最后更新日期 | 2026-12-08 |

## 1. 数据库查询性能与学习目标

### 1.1 为什么需要数据库索引

在前两篇教程中，我们已经学习了如何设计关系数据库，以及如何使用 SQL 查询和操作数据。但是，能够正确地查询数据，并不意味着能够高效地查询数据。

假设一个 AI 应用的 `messages` 表保存了 1000 万条历史消息，现在需要查询某个会话最近的 20 条消息。

```sql
SELECT id, role, content, created_at
FROM messages
WHERE conversation_id = 1001
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

如果没有适当的索引，数据库可能需要扫描整张表，筛选出满足条件的记录，然后进行排序，最终返回 20 条消息。

如果建立了与查询匹配的索引，数据库就有机会直接定位目标会话，并按所需顺序读取少量记录。

![图 1　全表扫描与索引访问的原理对比（示意）](assets/03-indexes-and-query-optimization/01-scan-vs-index.svg)

*图 1　全表扫描与索引访问的原理对比（示意）*

索引（Index）是一种辅助数据结构，通过额外组织部分数据及其定位信息，减少查找、排序或关联数据时需要执行的工作。

索引的核心思想是**使用额外的存储空间和数据维护成本，换取更高的数据访问效率**。

### 1.2 数据库性能优化的知识体系

数据库查询性能不仅取决于是否建立了索引，还取决于数据的物理存储方式、查询优化器、SQL 写法、数据分布以及系统资源。

![图 2　数据库查询执行的知识层次](assets/03-indexes-and-query-optimization/02-query-layers.svg)

*图 2　数据库查询执行的知识层次*

本篇教程主要解决以下问题：

- 数据库如何在磁盘和内存中组织数据？
- B+ 树为什么适合实现数据库索引？
- PostgreSQL 和 MySQL 的索引机制有什么区别？
- 如何设计单列索引、复合索引、覆盖索引和部分索引？
- 数据库如何选择 SQL 的执行方式？
- 如何使用 EXPLAIN 分析执行计划？
- 如何定位并解决实际工程中的慢查询问题？

事务隔离、MVCC、WAL 与崩溃恢复由 [DB-04](04-transactions-and-durability.md) 负责讲解；ORM 加载策略和应用层数据库访问由 [BE-08《数据访问与事务管理》](../03-backend/08-orm-and-migrations.md)负责讲解。

## 2. 数据库的物理存储原理

### 2.1 从逻辑表到物理存储

关系数据库向开发者提供的是逻辑上的表、行和列，但这些数据最终需要保存在物理存储设备中。

数据库通常以数据页（Page）为基本存储和访问单位，而不是每次单独从磁盘读取一条记录。

![图 3　逻辑表、物理数据页与元组之间的关系](assets/03-indexes-and-query-optimization/03-heap-storage.svg)

*图 3　逻辑表、物理数据页与元组之间的关系*

| 概念 | 含义 |
|---|---|
| Table | 逻辑数据表 |
| Row / Tuple | 数据记录或物理元组 |
| Page / Block | 数据库固定大小的存储单元 |
| Data File | 保存数据页的物理文件 |
| Buffer | 内存中的数据页缓存 |

PostgreSQL 默认使用 8 KiB 的数据页，MySQL InnoDB 默认使用 16 KiB 的数据页，两者都可以通过相应的构建或初始化配置采用其他支持的页大小。

例如，一张表包含 100 万条记录，假设每条记录占用 200 字节，那么仅记录内容就需要约 200 MB 的存储空间。实际占用还需要考虑元组头、页管理信息、空闲空间和索引等额外开销。

### 2.2 数据页的内部结构

以 PostgreSQL 普通堆表的数据页为例，一个数据页主要包含页头、行指针、空闲空间以及实际元组等区域。

![图 4　PostgreSQL 普通堆表的数据页结构（简化）](assets/03-indexes-and-query-optimization/04-page-layout.svg)

*图 4　PostgreSQL 普通堆表的数据页结构（简化）*

行指针记录元组在页内的位置和长度，因此即使元组在数据页内部移动，也可以在一定条件下通过原有行指针访问它。PostgreSQL 中的物理元组标识 TID（Tuple Identifier）主要由数据块编号和页内行指针编号组成。

需要注意，TID 并不是业务主键。更新记录或重新组织数据可能导致物理位置变化，因此不能将 `ctid` 作为稳定的业务标识使用。参见 [PostgreSQL — Database Page Layout](https://www.postgresql.org/docs/18/storage-page-layout.html) 和 [System Columns](https://www.postgresql.org/docs/18/ddl-system-columns.html)。

### 2.3 缓冲区与磁盘 I/O

直接访问磁盘的成本通常高于访问内存，因此数据库会将访问过的数据页缓存在内存中。

![图 5　数据库数据页的典型读取路径](assets/03-indexes-and-query-optimization/05-buffer-read.svg)

*图 5　数据库数据页的典型读取路径*

PostgreSQL 使用 Shared Buffers 缓存数据库数据页，同时还会利用操作系统的文件缓存。MySQL InnoDB 则主要使用 Buffer Pool 管理数据页和索引页的内存缓存。

因此，同一条 SQL 第一次执行与再次执行的耗时可能存在较大差异，这通常与缓存状态有关。

### 2.4 顺序访问与随机访问

| 对比维度 | 顺序访问（Sequential Access） | 随机访问（Random Access） |
|---|---|---|
| 数据位置 | 连续或相邻 | 分散在不同位置 |
| 典型场景 | 全表扫描 | 根据索引逐条读取记录 |
| 磁盘访问局部性 | 较好 | 较差 |
| 适用情况 | 读取大量记录 | 定位少量记录 |

SSD 显著降低了随机 I/O 的访问成本，但没有消除不同访问模式之间的性能差异。

当查询需要返回表中的大部分数据时，直接顺序扫描可能比使用索引逐条访问数据更加高效。这也是数据库有时不使用已有索引的原因之一。

### 2.5 PostgreSQL 与 MySQL 的数据组织方式

PostgreSQL 和 MySQL InnoDB 在普通数据表的物理组织方式上存在重要区别。

PostgreSQL 普通表采用堆表（Heap Table）结构，数据记录与索引分别存储。即使为某个字段建立主键索引，数据行也不会因此始终按照主键顺序存放。

InnoDB 通常采用主键聚簇索引（Clustered Index）组织表数据，聚簇索引的叶子节点保存完整记录；二级索引的叶子记录则包含二级索引键及定位聚簇索引所需的主键等信息。

![图 6　PostgreSQL 与 InnoDB 的数据组织方式对比](assets/03-indexes-and-query-optimization/06-heap-vs-clustered.svg)

*图 6　PostgreSQL 与 InnoDB 的数据组织方式对比*

| 对比维度 | PostgreSQL | MySQL InnoDB |
|---|---|---|
| 普通表组织 | 堆表 | 聚簇索引 |
| 主键索引 | 独立于表数据 | 通常即聚簇索引 |
| 普通索引定位信息 | TID | 聚簇索引键，通常为主键 |
| 非覆盖查询 | 根据 TID 访问堆表 | 二级索引定位后访问聚簇索引 |
| 主键长度对其他索引的影响 | 不直接作为其他索引的行定位键 | 较长主键通常会增大二级索引 |

InnoDB 如果没有显式主键，会选择合适的非空唯一索引作为聚簇索引；如果也不存在这样的索引，则生成内部隐藏聚簇索引。参见 [MySQL 8.4 — Clustered and Secondary Indexes](https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html)。

这一差异也解释了为什么 InnoDB 通常建议采用较短、稳定的主键，以及为什么 PostgreSQL 的主键索引扫描与 InnoDB 的主键索引访问具有不同的物理路径。

### 2.6 大字段存储与 TOAST

AI 应用经常需要保存长文本、JSON 数据、模型响应以及 Agent 工具执行结果。这些字段的大小可能超过普通数据页能够容纳的范围。

PostgreSQL 通过 TOAST（The Oversized-Attribute Storage Technique）机制处理大型可变长度字段。根据字段类型及存储策略，数据库可以对数据进行压缩，或者将大型字段拆分后存储到关联的 TOAST 表中。

这一机制对应用开发者基本透明，但读取大型字段可能产生额外的数据访问和解压成本。参见 [PostgreSQL 18 — TOAST](https://www.postgresql.org/docs/18/storage-toast.html)。

因此，在 AI 应用的列表查询中，应尽量避免不必要的 `SELECT *`。例如，会话列表只需要展示标题、时间和状态，就不应该同时读取完整的对话内容。

## 3. 数据库索引的核心原理

### 3.1 B 树与 B+ 树

数据库中最常见的通用索引结构是 B-Tree 类索引。其基本数据结构原理已在 [CS-05《数据结构》](../01-foundations/05-data-structures.md) 中介绍，这里重点分析它在数据库中的应用。

B+ 树是一种多路平衡搜索树，具有以下特点：

- 一个节点可以保存多个搜索键及子节点指针。
- 所有叶子节点位于相同深度。
- 非叶子节点主要用于导航。
- 叶子节点保存索引键及相应的数据或定位信息。
- 相邻叶子节点之间通常具有链接关系，便于范围扫描。

![图 7　B+ 树的点查询与范围查询机制](assets/03-indexes-and-query-optimization/07-bplus-tree.svg)

*图 7　B+ 树的点查询与范围查询机制*

PostgreSQL 官方将其默认索引称为 B-tree，其实际结构具有 B+ 树式的层级导航和叶页扫描特征。MySQL InnoDB 的普通索引也采用 B-Tree 类结构。

### 3.2 为什么数据库不采用普通二叉搜索树

假设一棵搜索树需要保存 $N$ 个索引项，每个内部节点平均具有 $m$ 个分支，则其层级数量大致为：

$$
h=O(\log_m N)
$$

对于保存 1000 万个索引项的理想化搜索树，不同分支数量对应的对数规模如下。

![1000 万个索引项的理论对数规模。数值为 logₘ(N) 向上取整，仅用于说明分支数量对树高度的影响，并非实际数据库索引测量结果。](assets/03-indexes-and-query-optimization/25-tree-height-comparison.svg)

*1000 万个索引项的理论对数规模。数值为 logₘ(N) 向上取整，仅用于说明分支数量对树高度的影响，并非实际数据库索引测量结果。*

数据库可以将一个树节点组织在一个数据页中。由于每个数据页能够保存大量索引键，因此一个节点可以具有大量子节点，使整棵树保持较低的高度。

相比普通二叉搜索树，B+ 树能够显著减少层级访问次数，更符合数据库以数据页为单位进行 I/O 的特点。

对于返回 $K$ 个索引项的范围查询，可以将其抽象复杂度理解为：

$$
O(\log_m N+K)
$$

实际查询成本还取决于数据页分布、缓存命中情况、是否需要访问原始数据表以及结果传输成本。

### 3.3 B-Tree 索引的建立与使用

PostgreSQL 默认创建 B-Tree 索引。

```sql
CREATE INDEX idx_messages_conversation
ON messages (conversation_id);
```

上述语句等价于：

```sql
CREATE INDEX idx_messages_conversation
ON messages USING btree (conversation_id);
```

以下是普通 B-Tree 索引能够服务的典型查询。

| 查询条件 | 适用性 |
|---|---|
| `id = 100` | 等值查询 |
| `price > 100` | 范围查询 |
| `price BETWEEN 100 AND 200` | 范围查询 |
| `status IN ('pending', 'running')` | 多个等值条件 |
| `deleted_at IS NULL` | NULL 值查询 |
| `ORDER BY created_at` | 有序访问 |
| `LIKE 'robot%'` | 满足排序规则及操作符类等条件时可利用 |
| `LIKE '%robot%'` | 普通 B-Tree 通常不适用 |

B-Tree 能够同时支持等值查询、范围查询和有序访问，因此是关系数据库中最重要、最通用的索引类型。

### 3.4 Hash 索引

Hash 索引通过哈希函数将索引键映射到哈希桶，适合等值查询。

```sql
CREATE INDEX idx_users_email_hash
ON users USING hash (email);
```

![图 8　Hash 索引的基本定位机制](assets/03-indexes-and-query-optimization/08-hash-index.svg)

*图 8　Hash 索引的基本定位机制*

Hash 索引不保留索引键之间的排序关系，因此不能像 B-Tree 一样支持范围查询和有序扫描。

| 对比维度 | B-Tree | Hash |
|---|---|---|
| 等值查询 | 支持 | 支持 |
| 范围查询 | 支持 | 不支持 |
| 排序访问 | 支持 | 不支持 |
| 通用性 | 高 | 较低 |
| PostgreSQL 默认索引 | 是 | 否 |

虽然 Hash 索引在某些等值查询负载中具有优势，但对于普通业务系统，优先使用 B-Tree 通常更加合理。

### 3.5 GIN 索引

GIN（Generalized Inverted Index，通用倒排索引）适合一个数据项内部包含多个可检索元素的场景，例如数组、JSONB 和全文检索数据。

假设工业资产表中保存了以下标签：

| asset_id | tags |
|---|---|
| 101 | robot, welding |
| 102 | conveyor, transport |
| 103 | robot, assembly |
| 104 | welding, safety |

GIN 索引可以将这种由记录到标签的映射，转化为从标签到匹配记录的映射。

![图 9　GIN 索引的倒排映射思想](assets/03-indexes-and-query-optimization/09-gin-mapping.svg)

*图 9　GIN 索引的倒排映射思想*

对于 PostgreSQL 数组字段，可以建立：

```sql
CREATE INDEX idx_assets_tags
ON assets USING gin (tags);
```

查询同时包含 `robot` 和 `welding` 标签的资产：

```sql
SELECT id, name
FROM assets
WHERE tags @> ARRAY['robot', 'welding']::text[];
```

对于 JSONB 字段，可以建立：

```sql
CREATE INDEX idx_assets_metadata
ON assets USING gin (metadata);
```

查询满足指定属性的资产：

```sql
SELECT id, name
FROM assets
WHERE metadata @> '{"mounting": "floor"}'::jsonb;
```

GIN 支持哪些查询操作，取决于具体的数据类型及操作符类（Operator Class）。

例如，JSONB 常用的两种 GIN 操作符类：

| 操作符类 | 特点 |
|---|---|
| `jsonb_ops` | 默认方式，支持较广泛的 JSONB 查询操作 |
| `jsonb_path_ops` | 支持的操作较少，但对于特定包含查询通常更加紧凑、高效 |

```sql
CREATE INDEX idx_assets_metadata_path
ON assets USING gin (metadata jsonb_path_ops);
```

不应无条件同时创建这两种 GIN 索引，而应根据实际查询模式进行选择。

### 3.6 GiST 与 SP-GiST 索引

GiST（Generalized Search Tree，通用搜索树）是一种可扩展的索引框架，可用于实现空间关系、范围重叠、距离查询等不同类型的检索。

例如，在安装 PostGIS 扩展后，可以为空间字段建立 GiST 索引：

```sql
CREATE INDEX idx_assets_geometry
ON assets USING gist (geometry);
```

典型应用包括地理空间查询、几何对象相交检测以及时间区间重叠查询。

SP-GiST（Space-Partitioned Generalized Search Tree）适合使用空间划分思想组织的数据，可以支持 Trie、四叉树、KD 树等不同类型的结构。

对于 AI 全栈开发岗位，现阶段理解两者的用途即可，不需要深入学习其内部接口实现。

### 3.7 BRIN 索引

BRIN（Block Range Index，块范围索引）不为每条记录建立单独的索引项，而是为一组连续数据块保存摘要信息，例如最小值和最大值。

假设工业传感器记录按照采集时间持续写入数据库。

![图 10　BRIN 利用块范围摘要跳过无关数据页](assets/03-indexes-and-query-optimization/10-brin-block-ranges.svg)

*图 10　BRIN 利用块范围摘要跳过无关数据页*

建立时间字段的 BRIN 索引：

```sql
CREATE INDEX idx_sensor_records_time
ON sensor_records USING brin (recorded_at);
```

BRIN 的主要特点是索引空间开销较小，适合数据量巨大且索引字段与物理存储顺序具有较强相关性的表。

典型场景包括：

- 工业传感器历史数据。
- 系统运行日志。
- 模型调用记录。
- Agent 执行事件记录。

BRIN 只能确定某个数据块范围是否可能包含目标记录，因此仍需要读取候选数据页并检查实际记录。如果数据值在物理存储中分布非常随机，其过滤效果可能较差。

### 3.8 PostgreSQL 索引类型总结

| 索引类型 | 核心机制 | 主要用途 | 掌握要求 |
|---|---|---|---|
| B-Tree | 有序多路搜索树 | 等值、范围、排序 | 深入掌握 |
| Hash | 哈希映射 | 等值查询 | 熟悉 |
| GIN | 倒排索引 | JSONB、数组、文本 | 熟练使用 |
| GiST | 通用搜索树框架 | 空间、区间、距离 | 了解 |
| SP-GiST | 空间划分结构 | 特定空间及树形检索 | 了解 |
| BRIN | 数据块范围摘要 | 大规模时序数据 | 熟悉 |

上述索引是 PostgreSQL 提供的主要内置索引类型，不同索引方法支持的操作与数据类型有所区别。参见 [PostgreSQL 18 — Index Types](https://www.postgresql.org/docs/18/indexes-types.html)。

HNSW、IVFFlat 等专用向量索引将在 [DB-07《向量存储与检索》](07-vector-storage-and-retrieval.md) 中介绍；全文检索中的倒排索引、分词及相关性计算将在 [DB-08《全文检索与搜索引擎》](08-full-text-search.md) 中介绍。

## 4. 索引设计与工程应用

索引设计并不是简单地为每个字段建立索引，而是根据业务系统的实际访问模式，组织合适的索引键、索引类型和索引覆盖范围。

### 4.1 单列索引与复合索引

单列索引（Single-column Index）只包含一个索引键。

```sql
CREATE INDEX idx_messages_conversation
ON messages (conversation_id);
```

复合索引（Composite Index）包含多个索引键。

```sql
CREATE INDEX idx_messages_conversation_time
ON messages (conversation_id, created_at);
```

复合 B-Tree 索引按照多个字段的组合顺序组织数据。例如 `(conversation_id, created_at)` 首先按照会话 ID 排序，再在相同会话 ID 内按照时间排序。

![图 11　复合索引中索引键的排列方式，绿色部分为会话 1002 对应的连续索引范围](assets/03-indexes-and-query-optimization/11-composite-index.svg)

*图 11　复合索引中索引键的排列方式，绿色部分为会话 1002 对应的连续索引范围*

复合索引不是将多个独立的单列索引简单组合，而是一种具有明确字段顺序的数据组织方式。

### 4.2 最左前缀原则

假设建立以下复合 B-Tree 索引：

```sql
CREATE INDEX idx_example_abc
ON example_table (a, b, c);
```

该索引首先按照 `a` 排序，在相同 `a` 值内部按照 `b` 排序，最后按照 `c` 排序。

| 查询条件 | 索引适用性 |
|---|---|
| `a = 1` | 较好 |
| `a = 1 AND b = 2` | 较好 |
| `a = 1 AND b = 2 AND c = 3` | 较好 |
| `a = 1 AND c = 3` | 可以利用，可能需要检查较大的索引范围 |
| `a = 1 AND b > 2 AND c = 3` | 可以利用，但后续列不一定缩小连续扫描范围 |
| `b = 2` | 通常效率较低 |
| `c = 3` | 通常效率较低 |

通常，前导列上的等值条件，加上第一个非等值约束列上的范围条件，能够有效限制需要扫描的索引范围。

需要注意两个容易产生误解的问题。

第一，最左前缀原则指的是**索引定义中的字段顺序**，而不是 SQL 中 `WHERE` 条件的书写顺序。下面两种写法对于索引的匹配通常没有本质区别。

```sql
WHERE a = 1 AND b = 2
```

```sql
WHERE b = 2 AND a = 1
```

第二，最左前缀原则并不是绝对限制。PostgreSQL 18 支持 B-Tree Skip Scan（跳跃扫描）优化，当缺少前导列的约束但前导列不同取值较少时，优化器可能通过多次索引搜索利用后续列条件。参见 [PostgreSQL 18 — Multicolumn Indexes](https://www.postgresql.org/docs/18/indexes-multicolumn.html)。

因此，不应该将复合索引的使用规律简单记忆为“没有最左列就一定无法使用索引”。

### 4.3 如何确定复合索引的字段顺序

假设 AI 对话系统经常执行以下查询：

```sql
SELECT id, role, content, created_at
FROM messages
WHERE conversation_id = 1001
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

可以建立与查询模式匹配的索引：

```sql
CREATE INDEX idx_messages_history
ON messages (
    conversation_id,
    created_at DESC,
    id DESC
);
```

这个索引同时满足三个需求：

- 根据 `conversation_id` 定位目标会话。
- 根据 `created_at` 按时间顺序访问消息。
- 使用 `id` 解决多个消息具有相同时间戳时的排序问题。

当优化器选择该索引时，数据库可能无需额外排序，并且在取得足够的记录后提前结束扫描。

复合索引设计通常优先考虑等值过滤字段、范围过滤字段、排序要求以及查询模式的复用程度，而不是机械地按照字段的不同取值数量排序。

例如：

| 查询场景 | 推荐考虑的索引 |
|---|---|
| 查询某个用户的会话 | `(user_id)` |
| 查询用户最近的会话 | `(user_id, updated_at DESC)` |
| 查询会话最近的消息 | `(conversation_id, created_at DESC, id DESC)` |
| 查询租户的指定状态任务 | `(tenant_id, status, created_at)` |
| 查询设备在某时间段内的数据 | `(device_id, recorded_at)` |

这些索引是针对典型访问模式的设计示例，实际是否需要建立，应通过工作负载和执行计划判断。

### 4.4 唯一索引

唯一索引（Unique Index）既能够加速查找，也能够约束索引键的唯一性。

```sql
CREATE UNIQUE INDEX idx_users_email_unique
ON users (email);
```

在 PostgreSQL 中，主键约束和唯一约束通常通过自动建立唯一 B-Tree 索引实现。因此，如果一个字段已经定义为主键或唯一约束，一般不需要再手动建立相同的索引。

需要特别区分主键和外键的索引行为。

```sql
CREATE TABLE messages (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    conversation_id BIGINT NOT NULL
        REFERENCES conversations(id),
    content TEXT NOT NULL
);
```

PostgreSQL 会为 `id` 主键建立索引，但不会仅因为定义了外键，就自动为引用方的 `conversation_id` 建立索引。

对于经常进行关联查询的外键字段，通常需要根据实际查询需求建立合适的索引。

MySQL InnoDB 则要求外键引用方具备满足要求的索引，必要时会自动创建。

### 4.5 表达式索引

表达式索引（Expression Index）保存字段经过某种表达式计算之后的结果。

例如，系统需要根据不区分大小写的邮箱查询用户：

```sql
SELECT id, email
FROM users
WHERE lower(email) = 'user@example.com';
```

普通 `email` 字段索引通常无法直接支持针对 `lower(email)` 的高效定位，可以建立表达式索引。

```sql
CREATE INDEX idx_users_lower_email
ON users (lower(email));
```

表达式索引也适用于 JSONB 内部确定字段的查询。

```sql
CREATE INDEX idx_tool_calls_device_id
ON tool_calls ((arguments->>'device_id'));
```

对应查询：

```sql
SELECT id, arguments
FROM tool_calls
WHERE arguments->>'device_id' = 'robot_001';
```

表达式索引适合经常查询少量固定 JSONB 属性的场景，而 GIN 更适合多种包含关系和元素检索场景。

PostgreSQL 对索引表达式中的函数具有不可变性（Immutable）等要求，以确保相同输入能够得到稳定的索引值。

### 4.6 部分索引

部分索引（Partial Index）只为满足指定谓词的记录建立索引。

例如，一个 Agent 任务表包含大量已完成任务，但系统主要查询少量等待执行的任务。

![图 12　部分索引只包含满足指定条件的记录](assets/03-indexes-and-query-optimization/12-partial-index.svg)

*图 12　部分索引只包含满足指定条件的记录*

建立部分索引：

```sql
CREATE INDEX idx_agent_tasks_pending
ON agent_tasks (created_at, id)
WHERE status = 'pending';
```

对应查询：

```sql
SELECT id
FROM agent_tasks
WHERE status = 'pending'
ORDER BY created_at, id
LIMIT 10;
```

由于索引不包含已经完成的任务，因此可能显著减少索引体积及维护开销。

部分索引的典型应用包括未删除的数据、尚未处理的任务、有效配置和异常状态记录。

使用部分索引的前提是，优化器能够证明查询条件蕴含索引的谓词。对于某些参数化查询的通用执行计划，优化器可能无法在规划阶段确定参数满足该条件，因此仍需要通过执行计划验证。参见 [PostgreSQL 18 — Partial Indexes](https://www.postgresql.org/docs/18/indexes-partial.html)。

MySQL 8.4 不具备与 PostgreSQL `WHERE` 部分索引完全等价的原生机制。

### 4.7 覆盖索引与仅索引扫描

在普通索引扫描中，数据库通常先通过索引获得记录的位置，再读取原始数据。

如果一个索引包含某条查询所需的全部字段，则该索引能够覆盖这条查询，称为覆盖索引（Covering Index）。

例如，消息列表页面只需要查询角色和创建时间，不需要加载完整消息内容。

```sql
SELECT id, role, created_at
FROM messages
WHERE conversation_id = 1001
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

PostgreSQL 可以建立：

```sql
CREATE INDEX idx_messages_covering
ON messages (
    conversation_id,
    created_at DESC,
    id DESC
)
INCLUDE (role);
```

`INCLUDE` 中的字段作为额外数据存储在索引中，但不是该索引用于导航和排序的键列。

![图 13　普通索引扫描与仅索引扫描的区别](assets/03-indexes-and-query-optimization/13-index-only-scan.svg)

*图 13　普通索引扫描与仅索引扫描的区别*

在 PostgreSQL 中，即使查询需要的全部字段均包含在索引中，也不意味着一定能够完全避免堆表访问。

原因在于普通索引并不保存完整的 MVCC 可见性信息。数据库可以利用 Visibility Map（可见性映射）中的 all-visible 标记判断是否能够跳过相应的堆表访问。

因此，需要区分：

**覆盖索引是索引设计方式，Index Only Scan 是数据库的物理执行方式。**

在执行计划中，可以通过 `Heap Fetches` 判断仅索引扫描过程中实际发生的堆表访问情况。参见 [PostgreSQL 18 — Index-Only Scans and Covering Indexes](https://www.postgresql.org/docs/18/indexes-index-only-scans.html)。

### 4.8 多个独立索引与位图扫描

假设 Agent 任务表已经建立两个独立索引：

```sql
CREATE INDEX idx_tasks_status
ON agent_tasks (status);

CREATE INDEX idx_tasks_created
ON agent_tasks (created_at);
```

执行：

```sql
SELECT id, status, created_at
FROM agent_tasks
WHERE status = 'failed'
  AND created_at >= '2026-11-01T00:00:00Z';
```

PostgreSQL 有时可以分别使用两个索引获得候选记录位置，再对候选集合进行交集计算。

![图 14　多个索引通过位图运算组合查询条件（简化示意）](assets/03-indexes-and-query-optimization/14-bitmap-and.svg)

*图 14　多个索引通过位图运算组合查询条件（简化示意）*

相关执行计划可能包含：

```text
Bitmap Heap Scan
  -> BitmapAnd
       -> Bitmap Index Scan
       -> Bitmap Index Scan
```

位图扫描能够根据候选记录所在的数据页集中访问堆表，从而降低分散访问的成本。

但是，位图扫描通常不保留原始索引的排序顺序，因此多个独立索引不一定能够替代针对固定查询模式设计的复合索引。

### 4.9 索引的不同分类维度

需要注意，B-Tree、复合索引、唯一索引、覆盖索引等概念并不处于同一个分类层次。

| 分类维度 | 典型类型 |
|---|---|
| 数据组织结构 | B-Tree、Hash、GIN、GiST、BRIN |
| 索引键数量 | 单列索引、复合索引 |
| 唯一性约束 | 唯一索引、非唯一索引 |
| 索引键来源 | 普通列索引、表达式索引 |
| 数据覆盖范围 | 全量索引、部分索引 |
| 对查询的覆盖情况 | 覆盖索引、非覆盖索引 |
| 表数据组织方式 | 聚簇索引、非聚簇索引 |

例如，一个索引可以同时是 B-Tree 索引、复合索引、唯一索引和部分索引。

### 4.10 索引的维护成本

索引不是越多越好。

每建立一个索引，数据库都需要维护额外的数据结构，并可能产生以下成本。

| 成本 | 说明 |
|---|---|
| 存储成本 | 额外占用磁盘空间 |
| 内存成本 | 索引页与表数据竞争缓存空间 |
| 插入成本 | 新增记录时维护索引项 |
| 更新成本 | 更新索引相关字段可能需要修改索引 |
| 删除成本 | 需要清理失效索引项 |
| 日志成本 | 索引变化可能增加 WAL 等日志写入 |
| 维护成本 | 索引膨胀、重建及日常维护 |

对于高频写入的模型调用日志、Agent 事件表和工业传感器数据表，应特别关注索引数量对写入性能的影响。

## 5. SQL 查询的执行原理

### 5.1 一条 SQL 的执行过程

SQL 是声明式语言。开发者描述需要什么数据，而数据库负责选择如何获得这些数据。

以 PostgreSQL 为例，一条 SQL 从提交到执行通常经过以下阶段。

![图 15　PostgreSQL 查询处理流程，执行器在执行过程中访问索引、缓冲区和数据文件](assets/03-indexes-and-query-optimization/15-query-path.svg)

*图 15　PostgreSQL 查询处理流程，执行器在执行过程中访问索引、缓冲区和数据文件*

DB-02 中介绍的 SQL 逻辑处理顺序，描述的是查询的语义；这里介绍的内部执行流程，描述的是数据库如何实现这些语义。

两者并不相同。

### 5.2 基于成本的查询优化

查询优化器（Query Optimizer）的主要目标是在保证查询语义正确的前提下，选择估算成本较低的执行计划。

对于同一条 SQL，数据库可能存在多种执行方案。例如：

![图 16　基于成本的执行计划选择，数值为假设示例](assets/03-indexes-and-query-optimization/16-cost-based-optimizer.svg)

*图 16　基于成本的执行计划选择，数值为假设示例*

PostgreSQL 使用基于成本的优化（Cost-Based Optimization，CBO）。可以将其基本思想简化为：

$$
C \approx C_{\mathrm{I/O}}+
C_{\mathrm{CPU}}+
C_{\mathrm{other}}
$$

其中：

- $C_{\mathrm{I/O}}$ 表示数据页访问成本。
- $C_{\mathrm{CPU}}$ 表示比较、过滤、计算等处理成本。
- $C_{\mathrm{other}}$ 表示其他执行开销。

实际 PostgreSQL 中，不同执行节点具有不同的成本计算模型。

| 常见成本参数 | 含义 |
|---|---|
| `seq_page_cost` | 顺序访问数据页的估算成本 |
| `random_page_cost` | 非顺序访问数据页的估算成本 |
| `cpu_tuple_cost` | 处理数据元组的估算成本 |
| `cpu_index_tuple_cost` | 处理索引元组的估算成本 |
| `cpu_operator_cost` | 执行操作符或函数的估算成本 |

这些成本是用于比较执行方案的相对单位，不等同于实际执行时间。

优化器也不保证一定找到全局最优执行计划，因为复杂查询可能具有数量巨大的候选方案。

### 5.3 基数估计与选择率

基数估计（Cardinality Estimation）是数据库优化器对某个执行操作预计输出多少行的估计。

选择率（Selectivity）描述满足某个查询条件的记录所占比例。

假设一张表包含 $N$ 条记录，满足条件的比例为 $s$，则可以简化表示为：

$$
\widehat{N}_{result}=N\times s
$$

假设 Agent 任务表保存了 100 万条记录，且状态分布如下。

![图 17　假设的 Agent 任务状态分布](assets/03-indexes-and-query-optimization/17-task-status-distribution.svg)

*图 17　假设的 Agent 任务状态分布*

对于以下查询：

```sql
SELECT *
FROM agent_tasks
WHERE status = 'pending';
```

只需要返回约 0.1% 的记录，索引可能非常有效。

而对于：

```sql
SELECT *
FROM agent_tasks
WHERE status = 'completed';
```

需要返回约 95% 的记录，数据库可能选择顺序扫描。

因此，即使查询使用的是同一个字段和相同的操作符，不同的查询参数也可能导致完全不同的执行计划。

### 5.4 数据库统计信息

查询优化器需要通过统计信息了解数据规模和分布。

PostgreSQL 常见统计信息包括：

| 统计信息 | 用途 |
|---|---|
| 表记录数估计 | 评估数据规模 |
| 数据页数量 | 估算 I/O 成本 |
| NULL 比例 | 估算空值条件匹配数量 |
| 不同值数量 | 估算等值查询结果 |
| 高频值及其频率 | 识别不均匀的数据分布 |
| 直方图 | 估算范围查询 |
| 物理顺序相关性 | 评估索引访问的局部性 |

可以通过 `ANALYZE` 更新优化器使用的统计信息。

```sql
ANALYZE messages;
```

查看统计信息：

```sql
SELECT
    attname,
    null_frac,
    n_distinct,
    most_common_vals,
    most_common_freqs,
    correlation
FROM pg_stats
WHERE schemaname = 'public'
  AND tablename = 'messages';
```

当多个字段之间存在较强相关性时，单列统计信息可能不足以正确估计联合条件的结果数量。

例如，某种类型的工业设备只出现在指定生产线上。如果优化器简单地将设备类型和生产线的选择率视为独立分布，就可能产生错误的估算结果。

PostgreSQL 支持扩展统计信息（Extended Statistics）：

```sql
CREATE STATISTICS stats_device_line
    (dependencies, ndistinct, mcv)
ON device_type, production_line
FROM devices;

ANALYZE devices;
```

扩展统计信息有助于改善某些多列条件和分组操作的基数估计，但并不能解决所有统计误差问题。参见 [PostgreSQL 18 — Statistics Used by the Planner](https://www.postgresql.org/docs/18/planner-stats.html)。

## 6. 查询执行计划

### 6.1 常见扫描方式

扫描（Scan）是数据库从数据表或索引中获取数据的物理操作。

PostgreSQL 常见扫描方式如下。

| 扫描方式 | 工作机制 | 典型场景 |
|---|---|---|
| Seq Scan | 顺序扫描数据表 | 小表或大比例数据读取 |
| Index Scan | 利用索引定位，再访问堆表 | 少量匹配记录 |
| Index Only Scan | 尽可能直接从索引获得结果 | 查询字段被索引覆盖 |
| Bitmap Heap Scan | 根据位图集中访问候选数据页 | 中等数量的匹配记录 |
| Parallel Seq Scan | 多个执行进程协作扫描 | 大规模扫描任务 |

扫描方式不存在绝对的性能排名。数据库需要根据返回数据量、缓存状态、数据分布以及索引结构选择适当的访问方式。

### 6.2 JOIN 的物理执行算法

在 DB-02 中，INNER JOIN、LEFT JOIN 和 FULL JOIN 描述的是连接语义，而 Nested Loop、Hash Join 和 Merge Join 描述的是连接的物理实现方式。

![图 18　三种常见物理连接算法](assets/03-indexes-and-query-optimization/18-join-algorithms.svg)

*图 18　三种常见物理连接算法*

**Nested Loop Join（嵌套循环连接）**：逐条读取外表记录，并在内表中查找匹配记录。内表具有高效索引时通常很有价值。

**Hash Join（哈希连接）**：使用其中一个输入构建哈希表，再扫描另一个输入进行匹配，适合较大规模的等值连接。

**Merge Join（归并连接）**：对两个有序输入进行同步扫描，适合输入已经有序或排序成本合理的连接场景。

假设两个输入的数据量分别为 $N$ 和 $M$。

| 算法 | 简化时间复杂度 | 典型适用场景 |
|---|---|---|
| Nested Loop | 朴素实现为 $O(NM)$ | 外表较小，内表具备索引 |
| Hash Join | 理想条件下为 $O(N+M)$ | 大规模等值连接 |
| Merge Join | 输入已排序时为 $O(N+M)$ | 有序输入、排序成本合理 |

上述复杂度未计入连接结果输出规模。实际性能还需要考虑内存、磁盘溢出、重复键和索引访问成本。

对于大多数应用开发者，不需要手动指定连接算法，但应能够在执行计划中识别它们，并理解优化器为什么选择对应算法。

### 6.3 EXPLAIN：查看执行计划

PostgreSQL 使用 `EXPLAIN` 查看数据库为一条 SQL 选择的执行计划。

```sql
EXPLAIN
SELECT id, content
FROM messages
WHERE conversation_id = 1001;
```

假设得到如下执行计划：

```text
Index Scan using idx_messages_conversation on messages
  (cost=0.43..85.20 rows=80 width=256)
  Index Cond: (conversation_id = 1001)
```

上述输出是教学示例，并非实际数据库测试结果。

| 字段 | 含义 |
|---|---|
| `Index Scan` | 执行节点类型 |
| `idx_messages_conversation` | 选择的索引 |
| `cost=0.43..85.20` | 估算启动成本与总成本 |
| `rows=80` | 预计输出行数 |
| `width=256` | 预计每条输出记录的平均字节数 |
| `Index Cond` | 用于索引访问的条件 |
| `Filter` | 执行节点需要进一步检查的条件 |

普通 `EXPLAIN` 主要提供估算执行计划，不执行被分析的查询。

### 6.4 EXPLAIN ANALYZE：分析实际执行情况

如果希望获取实际执行时间、实际行数以及缓冲区访问情况，可以使用：

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, role, created_at
FROM messages
WHERE conversation_id = 1001
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

假设数据库返回以下结构（执行计划教学示例，非实际测试结果）：

```text
Limit (cost=0.43..4.85 rows=20 width=24)
  (actual time=0.021..0.038 rows=20 loops=1)
  -> Index Only Scan using idx_messages_covering on messages
       Index Cond: (conversation_id = 1001)
       实际输出：20 行
       Heap Fetches: 0
       Buffers: shared hit=4 read=0
Planning Time: 0.150 ms
Execution Time: 0.065 ms
```

常见运行信息包括：

| 字段 | 含义 |
|---|---|
| `actual time` | 实际启动时间与完成时间 |
| `actual rows` | 每次循环平均输出行数 |
| `loops` | 执行节点的循环次数 |
| `Rows Removed by Filter` | 每次循环中被过滤的记录数 |
| `shared hit` | 共享缓冲区命中的块访问次数 |
| `shared read` | 需要读入共享缓冲区的块数 |
| `Heap Fetches` | 仅索引扫描中发生的堆表访问次数 |
| `Planning Time` | 查询规划时间 |
| `Execution Time` | 查询执行相关总时间 |

当某个执行节点的 `loops` 大于 1 时，需要结合循环次数分析总工作量。

另外，`shared read` 不一定意味着数据来自物理磁盘，因为相应数据可能已经位于操作系统的文件缓存中。父节点的缓冲区计数通常也包含子节点的工作，不能直接将所有节点的数值相加。

**特别注意：EXPLAIN ANALYZE 会真正执行 SQL。** 如果分析的是 INSERT、UPDATE 或 DELETE，可能实际修改数据库。对生产环境中的高成本查询也应谨慎使用。参见 [PostgreSQL 18 — Using EXPLAIN](https://www.postgresql.org/docs/18/using-explain.html)。

### 6.5 如何阅读执行计划

假设查询某个用户的历史会话，数据库生成如下计划：

```text
Limit
  -> Sort
       -> Nested Loop
            -> Index Scan on users
            -> Seq Scan on conversations
```

执行计划需要按照树形结构理解。

![图 19　执行计划树与数据流方向](assets/03-indexes-and-query-optimization/19-plan-tree.svg)

*图 19　执行计划树与数据流方向*

分析执行计划时，应重点关注以下问题：

1. 是否存在扫描大量数据后只返回少量结果的情况？
2. 估算行数和实际行数是否存在明显差异？
3. 某个执行节点是否进行了大量重复循环？
4. 是否存在大量额外排序或过滤操作？
5. 排序和哈希操作是否因内存不足而发生磁盘溢出？
6. 实际耗时较长的原因是 CPU、I/O、锁等待还是其他资源竞争？

不能仅根据是否出现 `Seq Scan` 判断 SQL 的性能好坏，也不能仅根据成本最高的节点判断实际性能瓶颈。

### 6.6 MySQL 中的 EXPLAIN

MySQL 同样提供 `EXPLAIN` 和 `EXPLAIN ANALYZE`。

```sql
EXPLAIN
SELECT id, status
FROM agent_tasks
WHERE tenant_id = 20
  AND status = 'running';
```

MySQL 传统表格形式的执行计划包含以下字段：

| 字段 | 含义 |
|---|---|
| `type` | 表访问方式 |
| `possible_keys` | 候选索引 |
| `key` | 实际选择的索引 |
| `key_len` | 使用的索引键长度 |
| `rows` | 预计检查的行数 |
| `filtered` | 预计通过过滤的记录比例 |
| `Extra` | 其他执行信息 |

常见访问方式包括：

| type | 含义 |
|---|---|
| `const` | 通过主键或满足条件的唯一索引定位至多一行 |
| `eq_ref` | 连接中通过唯一键匹配一条记录 |
| `ref` | 根据索引键等值匹配多条记录 |
| `range` | 索引范围扫描 |
| `index` | 扫描索引 |
| `ALL` | 全表扫描 |

`Extra` 中的常见信息：

| 信息 | 含义 |
|---|---|
| `Using index` | 查询所需字段可以由索引提供 |
| `Using where` | 需要进一步执行过滤 |
| `Using filesort` | 需要额外排序，不一定发生磁盘 I/O |
| `Using temporary` | 使用内部临时表 |
| `Using index condition` | 使用索引条件下推 |

MySQL 8.4 也支持：

```sql
EXPLAIN ANALYZE
SELECT id, status
FROM agent_tasks
WHERE tenant_id = 20;
```

该命令会实际执行查询，并展示执行时间、行数和循环次数。参见 [MySQL 8.4 — EXPLAIN Statement](https://dev.mysql.com/doc/refman/8.4/en/explain.html)。

## 7. SQL 查询优化方法

### 7.1 索引没有被使用的常见原因

| 原因 | 说明 |
|---|---|
| 表的数据量较小 | 顺序扫描可能更便宜 |
| 查询返回大量数据 | 索引定位与回表成本较高 |
| 复合索引设计不合理 | 无法有效限制扫描范围 |
| 对索引字段执行函数 | 查询表达式与普通索引不匹配 |
| 不适当的隐式类型转换 | 可能影响索引匹配 |
| 前置通配符 | 普通 B-Tree 无法有效定位 |
| 统计信息不准确 | 优化器错误估算查询成本 |
| 操作符不匹配 | 索引类型不支持该查询操作 |
| 参数与数据分布差异 | 通用执行计划可能不适合当前参数 |

数据库没有使用某个索引，并不一定意味着索引失效，也可能是优化器主动选择了成本更低的方案。

### 7.2 保持查询条件的可索引性

可索引搜索条件（SARGability）是指查询条件能够被数据库有效转换为索引访问条件。

例如，需要查询某天的模型调用记录。

不推荐直接对时间字段执行日期转换：

```sql
SELECT *
FROM model_calls
WHERE DATE(created_at) = DATE '2026-12-01';
```

可以改写为范围查询：

```sql
SELECT *
FROM model_calls
WHERE created_at >= TIMESTAMPTZ '2026-12-01 00:00:00+00'
  AND created_at <  TIMESTAMPTZ '2026-12-02 00:00:00+00';
```

上述示例假设需要查询 UTC 日期对应的记录。如果业务按照其他时区划分日期，需要将当地日期边界转换为对应时间点。

这种写法能够直接利用 `created_at` 上的普通 B-Tree 索引。

类似的优化方式还包括：

| 原条件 | 可以考虑的优化 |
|---|---|
| `lower(email) = ...` | 建立对应表达式索引 |
| `amount + 10 > 100` | 在语义等价的前提下改为 `amount > 90` |
| `DATE(created_at) = ...` | 改写为时间范围 |
| `LIKE '%robot%'` | 考虑 `pg_trgm` 扩展或专门的文本检索机制 |
| 字段与参数类型不一致 | 使用匹配的数据类型 |

这些改写必须保持查询语义正确，不能仅为了使用索引而改变查询结果。

### 7.3 减少不必要的数据读取

不推荐：

```sql
SELECT *
FROM messages
WHERE conversation_id = 1001;
```

如果页面只需要消息摘要，则应该明确查询所需字段：

```sql
SELECT id, role, created_at
FROM messages
WHERE conversation_id = 1001;
```

减少不必要字段具有多个好处，包括减少数据库数据读取、降低大型字段处理成本、减少网络传输以及提高使用覆盖索引的可能性。

### 7.4 优化深分页查询

传统 OFFSET 分页：

```sql
SELECT id, content, created_at
FROM messages
WHERE conversation_id = 1001
ORDER BY created_at DESC, id DESC
LIMIT 20 OFFSET 100000;
```

虽然最终只返回 20 条记录，但数据库通常仍需要处理前面大量被跳过的记录。

可以使用游标分页（Keyset Pagination）。

```sql
SELECT id, content, created_at
FROM messages
WHERE conversation_id = 1001
  AND (created_at, id) < (
      TIMESTAMPTZ '2026-12-01 10:00:00+00',
      123456
  )
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

结合索引：

```sql
CREATE INDEX idx_messages_history
ON messages (
    conversation_id,
    created_at DESC,
    id DESC
);
```

![OFFSET 与游标分页的工作量对比（静态示意：每页 20 条记录，假设索引与查询匹配）](assets/03-indexes-and-query-optimization/24-pagination-comparison.svg)

*OFFSET 与游标分页的工作量对比（静态示意：每页 20 条记录，假设索引与查询匹配）*

假设每页 20 条记录，目标页码为第 75 页，OFFSET 分页的理想化估计为处理 1500 条记录，包括被跳过的记录以及当前页记录；游标分页在已知游标位置时，通过索引定位后读取当前页，约处理 20 条记录。对于第 $p$ 页，OFFSET 分页理想化处理量为 $20p$ 条，游标分页约为 20 条，两者处理量之比为 $p$ 倍。不包含索引导航、可见性检查及其他过滤成本，不代表实际耗时倍数。

游标分页非常适合聊天历史、日志列表、Agent 执行事件等连续向后加载的场景。

需要注意，游标分页依赖稳定的排序键以及前一页或已有的边界游标，不适合直接跳转到任意页码。并发更新时的数据可见性与分页一致性也需要根据业务要求进行设计。

### 7.5 优化关联查询

例如：

```sql
SELECT c.id, m.content
FROM conversations AS c
JOIN messages AS m
    ON m.conversation_id = c.id
WHERE c.user_id = 1001;
```

该查询可以考虑以下索引：

```sql
CREATE INDEX idx_conversations_user
ON conversations (user_id);

CREATE INDEX idx_messages_conversation
ON messages (conversation_id);
```

第一个索引用于定位用户的会话，第二个索引用于查找相关消息。

但如果目标用户拥有大量会话和消息，优化器仍可能选择 Hash Join 或其他访问方式。

关联查询优化的重点在于关联字段的数据类型、索引、连接输入规模以及最终输出规模，而不是强制使用某种连接算法。

ORM 中的 N+1 查询问题、批量预加载和关系加载策略由 [BE-08《数据访问与事务管理》](../03-backend/08-orm-and-migrations.md) 负责介绍。

### 7.6 排序与聚合优化

`ORDER BY`、`GROUP BY` 和 `DISTINCT` 都可能产生额外的排序或哈希计算。

例如：

```sql
SELECT user_id, COUNT(*)
FROM model_calls
GROUP BY user_id;
```

即使 `user_id` 上存在索引，如果查询需要统计整张表，仍然可能需要处理大量记录。

索引主要用于减少不必要的数据访问，而不能消除业务本身所要求的计算。

对于高频执行且计算成本较高的统计查询，可以考虑物化视图（Materialized View）或预聚合表。

```sql
CREATE MATERIALIZED VIEW daily_model_usage AS
SELECT
    (created_at AT TIME ZONE 'UTC')::date AS usage_date,
    model_name,
    COUNT(*) AS call_count,
    SUM(cost_usd) AS total_cost
FROM model_calls
GROUP BY 1, 2;
```

更新物化视图：

```sql
REFRESH MATERIALIZED VIEW daily_model_usage;
```

与普通视图不同，物化视图保存查询结果，因此读取时不需要重新执行完整的聚合查询，但数据可能不是实时的。

对于模型费用看板、Agent 任务统计和工业设备历史指标分析，可以根据数据实时性要求选择预聚合方案。

## 8. 数据库性能诊断与维护

### 8.1 慢查询诊断流程

数据库性能优化应该以测量和证据为基础，而不是直接增加索引或调整配置。

![图 20　数据库性能优化的工程流程](assets/03-indexes-and-query-optimization/20-performance-workflow.svg)

*图 20　数据库性能优化的工程流程*

优化后需要重新测量整体系统性能。某个索引可能显著加速查询，但也可能降低写入吞吐量，因此不能仅以单条查询的耗时作为优化依据。

### 8.2 使用 pg_stat_statements 定位高成本查询

`pg_stat_statements` 是 PostgreSQL 提供的查询统计扩展，可以聚合记录不同 SQL 的调用次数、执行时间、行数及缓冲区访问等信息。

首先，需要在服务端配置中启用模块：

```ini
shared_preload_libraries = 'pg_stat_statements'
```

如果已有其他预加载模块，需要保留原有配置，并在列表中添加该模块。

重新启动 PostgreSQL 后，在需要使用该扩展的数据库中执行：

```sql
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;
```

查看累计执行时间较长的查询：

```sql
SELECT
    query,
    calls,
    total_exec_time,
    mean_exec_time,
    rows
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 10;
```

| 指标 | 含义 |
|---|---|
| `calls` | 查询调用次数 |
| `total_exec_time` | 累计执行时间 |
| `mean_exec_time` | 平均执行时间 |
| `max_exec_time` | 最大执行时间 |
| `rows` | 累计处理的结果行数 |
| `shared_blks_hit` | 共享缓冲区命中次数 |
| `shared_blks_read` | 共享缓冲区读取块数 |

该扩展需要相应的服务端配置和访问权限，托管数据库的启用方式可能有所不同。参见 [PostgreSQL 18 — pg_stat_statements](https://www.postgresql.org/docs/18/pgstatstatements.html)。

定位性能问题时，需要同时关注单次耗时和累计耗时。

例如，某条 SQL 每次只执行 10 毫秒，但每天执行 100 万次，则累计资源消耗可能高于每天只执行数次的复杂查询。

### 8.3 查看数据库活动与等待事件

PostgreSQL 可以通过 `pg_stat_activity` 查看数据库连接和当前活动。

```sql
SELECT
    pid,
    state,
    wait_event_type,
    wait_event,
    now() - query_start AS duration,
    query
FROM pg_stat_activity
WHERE state = 'active'
  AND pid <> pg_backend_pid()
ORDER BY duration DESC;
```

| 等待类型 | 可能原因 |
|---|---|
| `Lock` | 等待数据库锁 |
| `IO` | 等待输入输出操作 |
| `Client` | 等待客户端读写 |
| `LWLock` | 等待数据库内部轻量级锁 |

有时一条 SQL 的执行逻辑本身并不复杂，但由于其他事务持有锁而长时间无法完成。这种情况不应该首先通过建立索引解决。

锁和并发控制的具体机制由 [DB-04](04-transactions-and-durability.md) 负责介绍。

### 8.4 查看索引使用情况

```sql
SELECT
    relname,
    indexrelname,
    idx_scan,
    idx_tup_read,
    idx_tup_fetch
FROM pg_stat_user_indexes
ORDER BY idx_scan DESC;
```

查看索引空间占用：

```sql
SELECT
    relname,
    indexrelname,
    pg_size_pretty(
        pg_relation_size(indexrelid)
    ) AS index_size,
    idx_scan
FROM pg_stat_user_indexes
ORDER BY pg_relation_size(indexrelid) DESC;
```

这些信息可以帮助识别使用频率较低、空间占用较大或可能重复的索引。

但不能因为 `idx_scan = 0` 就直接删除索引。统计信息可能刚刚重置，索引可能用于低频但重要的查询，也可能承担唯一性约束等职责。

### 8.5 VACUUM、ANALYZE 与索引维护

PostgreSQL 采用多版本并发控制机制，更新和删除操作可能产生不再需要的旧版本记录。

VACUUM 可以清理允许回收的无效元组及相关索引项，并帮助数据库管理可复用空间。

| 操作 | 主要职责 |
|---|---|
| `VACUUM` | 清理可回收的旧版本记录及相关索引项 |
| `ANALYZE` | 更新查询优化器使用的统计信息 |
| `VACUUM ANALYZE` | 执行清理并更新统计信息 |
| `REINDEX` | 重新构建索引 |
| `VACUUM FULL` | 重写数据表以回收空间，具有较大的锁定和维护开销 |

```sql
VACUUM ANALYZE messages;
```

重建指定索引：

```sql
REINDEX INDEX CONCURRENTLY idx_messages_history;
```

正常情况下，PostgreSQL 通过 Autovacuum 自动执行常规维护任务，不需要应用程序在每次更新或删除数据后主动执行 VACUUM。

大量数据变更、长时间运行的事务、维护速度不足等情况，都可能造成表膨胀与索引膨胀。参见 [PostgreSQL 18 — Routine Vacuuming](https://www.postgresql.org/docs/18/routine-vacuuming.html)。

### 8.6 生产环境中的索引创建

对于较大的生产数据表，直接创建索引可能长时间阻塞写入。

PostgreSQL 支持并发创建索引：

```sql
CREATE INDEX CONCURRENTLY idx_messages_history
ON messages (
    conversation_id,
    created_at DESC,
    id DESC
);
```

`CONCURRENTLY` 可以允许正常的插入、更新和删除操作在索引构建期间继续进行，但需要更多工作，构建时间可能更长，而且不能在普通显式事务块中执行。构建失败时还可能留下无效索引，需要检查并处理。参见 [PostgreSQL 18 — CREATE INDEX](https://www.postgresql.org/docs/18/sql-createindex.html)。

因此，在生产环境中进行索引迁移时，需要考虑表规模、当前负载、锁影响、额外磁盘空间和失败恢复方式。

与 Alembic 等数据库迁移工具的集成属于 BE-08 的知识范围。

### 8.7 数据库分区

分区（Partitioning）是将一张逻辑表的数据划分到多个物理子表中。

例如，模型调用记录和工业时序数据可以按照月份进行范围分区。

![图 21　时间范围分区与分区裁剪](assets/03-indexes-and-query-optimization/21-partition-pruning.svg)

*图 21　时间范围分区与分区裁剪*

当查询只涉及某个月份时，数据库可能通过分区裁剪（Partition Pruning）排除不相关的分区，再利用该分区中的索引读取数据。

分区和索引是两个不同层次的优化方式：

| 对比维度 | 分区 | 索引 |
|---|---|---|
| 优化对象 | 数据表的物理划分 | 数据的访问路径 |
| 核心作用 | 排除无关分区、便于数据管理 | 减少记录查找与访问成本 |
| 是否可以结合 | 可以 | 可以 |
| 典型应用 | 大型日志表、时序数据表 | 等值查询、范围查询、排序 |

分区不等同于分布式分片，也不一定能够提高所有查询的性能。只有当数据规模、查询模式和生命周期管理需求适合时，才需要引入分区。

分布式数据库的分片和数据复制机制由 [SYS-03《分布式系统与微服务》](../09-system-design/03-distributed-systems.md) 负责介绍。

## 9. AI 全栈开发中的索引设计

### 9.1 AI 对话系统

典型数据表包括 `users`、`conversations`、`messages` 和 `model_calls`。

| 数据表 | 索引设计示例 | 用途 |
|---|---|---|
| users | `UNIQUE (email)` | 用户查询与唯一性 |
| conversations | `(user_id, updated_at DESC)` | 最近会话列表 |
| messages | `(conversation_id, created_at DESC, id DESC)` | 历史消息与分页 |
| model_calls | `(conversation_id, created_at)` | 会话调用记录 |
| model_calls | `(tenant_id, created_at)` | 租户调用与费用统计 |

对于高频调用的历史会话接口，索引应同时考虑用户过滤、时间排序以及分页方式。

不建议将完整聊天内容或模型响应直接作为普通 B-Tree 的覆盖字段，因为大型字段可能显著增加索引空间，甚至超过单个索引项允许的大小。

### 9.2 RAG 知识库系统

RAG 系统通常同时涉及关系数据检索、元数据过滤、向量检索与全文检索。

![图 22　RAG 系统中的三类索引能力，实际执行方式取决于查询和数据库实现](assets/03-indexes-and-query-optimization/22-rag-indexes.svg)

*图 22　RAG 系统中的三类索引能力，实际执行方式取决于查询和数据库实现*

典型关系数据索引设计如下：

| 数据表 | 索引设计示例 | 用途 |
|---|---|---|
| knowledge_bases | `(tenant_id)` | 租户知识库查询 |
| documents | `(knowledge_base_id, status)` | 文档管理 |
| chunks | `(document_id, chunk_index)` | 文档分块定位 |
| chunks | `GIN (metadata)` | 元数据过滤 |

向量索引和全文索引的构建机制分别由 [DB-07](07-vector-storage-and-retrieval.md)、[DB-08](08-full-text-search.md) 负责介绍；不同检索结果的融合、查询改写和混合检索策略由 [RAG-03《检索策略与查询改写》](../06-rag/03-retrieval-and-query.md) 负责介绍。

### 9.3 Agent 系统

Agent 系统需要维护任务、运行实例、工具调用、检查点和执行事件。

| 数据表 | 索引设计示例 | 用途 |
|---|---|---|
| agent_tasks | `(tenant_id, status, created_at)` | 任务筛选 |
| agent_tasks | `(created_at, id) WHERE status = 'pending'` | 待执行任务发现 |
| agent_runs | `(task_id, created_at DESC)` | 历史运行记录 |
| tool_calls | `(run_id, created_at)` | 工具调用追踪 |
| agent_events | `(run_id, sequence)` | 事件顺序读取与恢复 |
| checkpoints | `(thread_id, created_at DESC)` | 检查点查询 |

对于 Agent 任务表，部分索引特别适合访问少量活跃任务。

但索引只能提高任务定位效率，不能保证多个 Worker 不会同时领取同一个任务。任务的并发获取还需要事务、锁和原子状态更新机制。

### 9.4 工业资产检索系统

工业资产检索通常同时涉及固定结构化属性、动态属性、标签以及语义描述。

例如，采用关系数据库保存以下资产数据：

```text
assets
├── id
├── name
├── category_id
├── manufacturer_id
├── model_number
├── metadata       JSONB
└── tags           TEXT[]

asset_attribute_values
├── asset_id
├── attribute_definition_id
├── value_number
├── value_text
└── ...
```

典型索引包括：

```sql
CREATE INDEX idx_assets_category
ON assets (category_id);
```

```sql
CREATE INDEX idx_assets_category_manufacturer
ON assets (category_id, manufacturer_id);
```

```sql
CREATE INDEX idx_assets_metadata
ON assets USING gin (metadata);
```

```sql
CREATE INDEX idx_assets_tags
ON assets USING gin (tags);
```

对于采用动态属性表保存的数值属性，可以建立：

```sql
CREATE INDEX idx_asset_attribute_number
ON asset_attribute_values (
    attribute_definition_id,
    value_number,
    asset_id
)
WHERE value_number IS NOT NULL;
```

假设最大负载属性的定义 ID 为 12，需要查询额定负载不低于 20 kg 的资产：

```sql
SELECT a.id, a.name
FROM assets AS a
JOIN asset_attribute_values AS av
    ON av.asset_id = a.id
WHERE av.attribute_definition_id = 12
  AND av.value_number >= 20;
```

上述查询假设属性值已经按照统一的规范单位保存。

![图 23　工业资产结构化检索中的索引设计示意](assets/03-indexes-and-query-optimization/23-industrial-asset-indexes.svg)

*图 23　工业资产结构化检索中的索引设计示意*

这种设计体现了关系数据库在工业 AI 应用中的重要价值：通过索引高效完成确定性的类别过滤、属性比较和标签匹配，再根据实际需求结合语义检索。

如果所有工业资产属性都保存到一个大型 JSONB 字段中，虽然建模更加灵活，但对于频繁执行范围比较、单位转换和聚合统计的工程属性，独立的类型化属性字段及对应索引通常更加合适。

### 9.5 PostgreSQL 与 MySQL 索引能力总结

| 对比维度 | PostgreSQL 18 | MySQL 8.4 InnoDB |
|---|---|---|
| 普通表存储 | 堆表 | 聚簇索引 |
| 通用索引结构 | B-Tree | B-Tree 类索引 |
| 二级索引定位 | TID | 聚簇索引键 |
| 单列与复合索引 | 支持 | 支持 |
| 唯一索引 | 支持 | 支持 |
| 表达式索引 | 支持 | 支持函数索引 |
| 部分索引 | 支持 | 无直接等价机制 |
| 覆盖索引 | 支持 `INCLUDE` 等方式 | 通过索引列及隐含主键等方式 |
| JSON 索引 | GIN、表达式索引 | 生成列、函数索引、多值索引 |
| 空间索引 | GiST 等 | SPATIAL |
| 块范围摘要索引 | BRIN | 无直接等价机制 |
| 执行计划分析 | EXPLAIN、EXPLAIN ANALYZE | EXPLAIN、EXPLAIN ANALYZE |

对于 AI 全栈开发，PostgreSQL 的多种索引类型、JSONB 支持及扩展机制能够很好地适应关系数据、动态属性和多种检索需求。MySQL 的 B-Tree 索引、聚簇存储结构和查询优化能力同样值得掌握。

## 10. 知识自检

### 物理存储原理

- [ ] 理解逻辑表、数据页、元组和物理文件之间的关系
- [ ] 理解数据库缓冲区、顺序 I/O 与随机 I/O
- [ ] 能够解释 PostgreSQL 堆表与 InnoDB 聚簇索引的区别
- [ ] 理解 PostgreSQL 的 TID 与 MySQL 的回表机制

### 索引原理

- [ ] 能够解释数据库为什么采用 B+ 树类结构
- [ ] 理解 B-Tree 与 Hash 索引的适用场景
- [ ] 理解 GIN 在数组与 JSONB 查询中的作用
- [ ] 了解 GiST、SP-GiST 与 BRIN 索引

### 索引设计

- [ ] 能够根据查询模式设计复合索引
- [ ] 理解最左前缀原则及 Skip Scan 的例外情况
- [ ] 能够区分唯一索引、表达式索引与部分索引
- [ ] 理解覆盖索引与 Index Only Scan 的区别
- [ ] 理解索引对写入性能和存储空间的影响

### 查询执行与性能分析

- [ ] 理解 SQL 从解析到执行的主要阶段
- [ ] 理解基于成本的优化、基数估计与统计信息
- [ ] 能够区分 Seq Scan、Index Scan 与 Bitmap Scan
- [ ] 理解 Nested Loop、Hash Join 和 Merge Join
- [ ] 能够使用 EXPLAIN ANALYZE 分析查询性能

### 工程应用

- [ ] 能够分析索引没有被使用的原因
- [ ] 能够利用索引优化排序、范围查询与游标分页
- [ ] 能够通过 pg_stat_statements 定位高成本 SQL
- [ ] 理解 VACUUM、ANALYZE 和索引维护的作用
- [ ] 能够为对话系统、RAG、Agent 和工业资产设计索引

对于 AI 全栈开发岗位，本篇需要重点掌握的是 **B-Tree 索引、复合索引设计、索引访问机制、查询优化器、执行计划分析以及慢查询诊断**。暂时不需要深入数据库索引源码、查询优化器搜索算法、自定义索引访问方法或数据库内核开发。

## 参考资料

| 参考资料 | 主要内容 |
|---|---|
| [PostgreSQL 18 — Database Physical Storage](https://www.postgresql.org/docs/18/storage.html) | 物理存储与数据页 |
| [PostgreSQL 18 — TOAST](https://www.postgresql.org/docs/18/storage-toast.html) | 大字段存储 |
| [PostgreSQL 18 — Indexes](https://www.postgresql.org/docs/18/indexes.html) | 索引类型与设计 |
| [PostgreSQL 18 — Multicolumn Indexes](https://www.postgresql.org/docs/18/indexes-multicolumn.html) | 复合索引与 Skip Scan |
| [PostgreSQL 18 — Partial Indexes](https://www.postgresql.org/docs/18/indexes-partial.html) | 部分索引 |
| [PostgreSQL 18 — Index-Only Scans](https://www.postgresql.org/docs/18/indexes-index-only-scans.html) | 覆盖索引与仅索引扫描 |
| [PostgreSQL 18 — JSON Types](https://www.postgresql.org/docs/18/datatype-json.html) | JSONB 索引 |
| [PostgreSQL 18 — The Path of a Query](https://www.postgresql.org/docs/18/query-path.html) | 查询处理过程 |
| [PostgreSQL 18 — Using EXPLAIN](https://www.postgresql.org/docs/18/using-explain.html) | 执行计划分析 |
| [PostgreSQL 18 — Planner Statistics](https://www.postgresql.org/docs/18/planner-stats.html) | 统计信息与基数估计 |
| [PostgreSQL 18 — pg_stat_statements](https://www.postgresql.org/docs/18/pgstatstatements.html) | 查询性能统计 |
| [PostgreSQL 18 — Routine Vacuuming](https://www.postgresql.org/docs/18/routine-vacuuming.html) | 数据库日常维护 |
| [PostgreSQL 18 — Table Partitioning](https://www.postgresql.org/docs/18/ddl-partitioning.html) | 数据表分区 |
| [MySQL 8.4 — Clustered and Secondary Indexes](https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html) | 聚簇索引与二级索引 |
| [MySQL 8.4 — EXPLAIN Statement](https://dev.mysql.com/doc/refman/8.4/en/explain.html) | MySQL 执行计划 |
