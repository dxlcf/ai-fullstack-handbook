---
read_date: null
is_read: false
mastery: null
---

# MySQL 与关系型数据库选型

- **教程 ID：** DB-07
- **所属模块：** 数据库与数据存储（`03-data`）
- **学习优先级：** P1（进阶）
- **前置知识：** [DB-02《PostgreSQL 与数据库原理》](02-postgresql.md)
- **适用版本：** MySQL 8.4 LTS、PostgreSQL 18
- **官方资料查阅日期：** 2026-12-01

## 1. 学习目标与适用范围

MySQL 和 PostgreSQL 都是广泛应用的关系型数据库管理系统，能够满足 Web 应用、企业业务系统和 AI 应用中的结构化数据存储需求。

对于 AI 全栈开发工程师，虽然本知识体系以 PostgreSQL 为主力关系数据库，但仍然需要了解 MySQL。实际工作中，AI 应用经常需要接入企业已有的电商系统、ERP、MES、CRM 等业务系统，而这些系统可能已经采用 MySQL。

本篇重点掌握：

- MySQL 的基本架构与 InnoDB 存储引擎。
- MySQL 与 PostgreSQL 的数据类型及 SQL 方言差异。
- InnoDB 的聚簇索引、二级索引与回表机制。
- 两种数据库在 MVCC、事务隔离级别及锁机制方面的区别。
- MySQL 与 Python 后端的集成。
- 面向不同业务场景的关系型数据库选型。

本篇不重复 [DB-01《关系数据库与 SQL》](01-relational-model-and-sql.md) 和 DB-02 中的关系模型、SQL 基础、索引通用原理及事务理论，也不深入 MySQL 源码、集群运维和数据库内核调优。

## 2. MySQL 概述

### 2.1 什么是 MySQL

MySQL 是一种采用客户端—服务端架构的关系型数据库管理系统（Relational Database Management System，RDBMS）。

MySQL 的主要特点包括：

| 特点 | 说明 |
|---|---|
| 成熟的关系数据库能力 | 支持 SQL、事务、索引、约束和关联查询 |
| 可插拔存储引擎 | 不同存储引擎具有不同的数据存储与管理机制 |
| 丰富的应用生态 | 广泛应用于 Web 后端和企业业务系统 |
| 成熟的高可用方案 | 支持复制、故障转移及相关集群方案 |
| 多语言支持 | 支持 Python、Java、PHP、Go、Node.js 等开发语言 |

MySQL 采用长期支持版本（Long-Term Support，LTS）和创新版本（Innovation）两种发布路线。生产环境通常优先选择仍受支持的 LTS 版本。本篇选用 MySQL 8.4 LTS 作为稳定的学习基准。参见 [MySQL Releases: Innovation and LTS](https://dev.mysql.com/doc/refman/8.4/en/mysql-releases.html)。

### 2.2 MySQL 的基本架构

MySQL 可以从逻辑上划分为服务层和存储引擎层。

![MySQL 基本架构：客户端、服务层、InnoDB 存储引擎与持久化存储](assets/07-mysql/01-mysql-architecture.svg)

图 1：MySQL 基本架构（以 InnoDB 为例，简化示意）

| 层次 | 主要职责 |
|---|---|
| 客户端 | 建立连接、发送 SQL、接收执行结果 |
| 服务层 | 身份验证、权限检查、SQL 解析、查询优化和执行 |
| 存储引擎层 | 数据读写、索引管理、事务、锁和存储恢复 |
| 持久化存储 | 保存数据页、索引和相关日志 |

MySQL 的一个重要特点是，SQL 处理逻辑与具体的数据存储机制具有相对独立的边界。

### 2.3 InnoDB 存储引擎

InnoDB 是现代 MySQL 默认使用的存储引擎，也是业务应用开发中需要重点掌握的存储引擎。

| 存储引擎 | 主要特点 | 适用场景 |
|---|---|---|
| InnoDB | 支持事务、MVCC、行级锁、外键和崩溃恢复 | 常规业务系统、AI 应用 |
| MyISAM | 不支持事务，主要使用表级锁 | 部分历史遗留系统 |
| MEMORY | 数据主要保存在内存中，重启后数据丢失 | 特定临时数据场景 |

创建数据表时，可以显式指定存储引擎：

```sql
CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) NOT NULL
) ENGINE=InnoDB;
```

对于新建的 MySQL 业务系统，通常直接采用 InnoDB。本篇后续有关存储、索引和事务的讨论，均以 InnoDB 为基础。

## 3. 数据类型与 SQL 方言差异

### 3.1 常用数据类型对比

MySQL 与 PostgreSQL 支持大量相同的 SQL 数据类型，但在类型体系和具体实现方面存在差异。

| 数据用途 | MySQL 8.4 | PostgreSQL 18 |
|---|---|---|
| 整数 | `INT`、`BIGINT` | `integer`、`bigint` |
| 无符号整数 | `INT UNSIGNED` 等 | 无对应原生无符号整数类型 |
| 精确小数 | `DECIMAL` | `numeric`、`decimal` |
| 浮点数 | `FLOAT`、`DOUBLE` | `real`、`double precision` |
| 布尔值 | `BOOLEAN`，实际为 `TINYINT(1)` 的别名 | 原生 `boolean` |
| 字符串 | `VARCHAR`、`CHAR`、`TEXT` | `varchar`、`char`、`text` |
| 长文本 | `MEDIUMTEXT`、`LONGTEXT` | `text` |
| 日期时间 | `DATETIME`、`TIMESTAMP` | `timestamp`、`timestamptz` |
| JSON | `JSON` | `json`、`jsonb` |
| UUID | 通常使用 `CHAR(36)` 或 `BINARY(16)` | 原生 `uuid` |
| 二进制数据 | `BLOB`、`VARBINARY` 等 | `bytea` |
| 数组 | 通常使用 JSON 数组或关联表 | 原生数组类型 |
| 自增主键 | `AUTO_INCREMENT` | `GENERATED ... AS IDENTITY` |

PostgreSQL 提供更加丰富的原生数据类型，而 MySQL 的数据类型也足以满足绝大多数常规业务系统的需求。

### 3.2 JSON 数据存储与查询

AI 应用中经常需要保存模型配置、工具调用参数、结构化输出和文档元数据。

MySQL 支持原生 `JSON` 类型，能够验证 JSON 格式并采用内部二进制格式存储。

例如，设计一张 AI 模型调用记录表：

```sql
CREATE TABLE model_runs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    tenant_id BIGINT NOT NULL,
    status VARCHAR(20) NOT NULL,
    metadata JSON NOT NULL,
    created_at DATETIME(6) NOT NULL
        DEFAULT CURRENT_TIMESTAMP(6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

假设 `metadata` 中保存以下内容：

```json
{
    "provider": "openai",
    "model": "example-model",
    "temperature": 0.7
}
```

查询指定模型供应商的调用记录：

**MySQL：**

```sql
SELECT *
FROM model_runs
WHERE metadata->>'$.provider' = 'openai';
```

**PostgreSQL：**

```sql
SELECT *
FROM model_runs
WHERE metadata->>'provider' = 'openai';
```

两种数据库在 JSON 查询语法和索引能力上有所不同。

| 比较维度 | MySQL JSON | PostgreSQL JSONB |
|---|---|---|
| 存储形式 | 内部二进制格式 | 分解后的二进制格式 |
| 查询方式 | JSON Path、JSON 函数 | JSON 操作符、JSON Path 等 |
| 指定字段索引 | 生成列、函数索引 | 表达式索引 |
| 多字段灵活检索 | 根据查询路径设计索引 | 可使用 GIN 索引支持多种查询 |
| JSON 数组索引 | 支持特定形式的多值索引 | 支持 GIN 等索引方式 |

MySQL 的 JSON 列不能直接创建普通 B-Tree 索引。对于频繁查询的 JSON 属性，可以通过生成列（Generated Column）建立索引。参见 [MySQL JSON 数据类型](https://dev.mysql.com/doc/refman/8.4/en/json.html) 和 [PostgreSQL JSON 类型](https://www.postgresql.org/docs/18/datatype-json.html)。

```sql
ALTER TABLE model_runs
ADD COLUMN provider VARCHAR(64)
    GENERATED ALWAYS AS (
        JSON_UNQUOTE(
            JSON_EXTRACT(metadata, '$.provider')
        )
    ) STORED,
ADD INDEX idx_provider (provider);
```

随后可以直接查询生成列：

```sql
SELECT *
FROM model_runs
WHERE provider = 'openai';
```

工程上，如果某个属性长期参与过滤、排序、关联或业务约束，通常应优先考虑将其设计为独立关系字段，而不是把所有属性都放入 JSON。

### 3.3 字符集与排序规则

MySQL 中需要区分两个概念：

| 概念 | 作用 |
|---|---|
| 字符集（Character Set） | 决定字符如何编码和存储 |
| 排序规则（Collation） | 决定字符串如何比较、排序及判断相等 |

对于 AI 聊天应用、知识库和国际化应用，建议统一采用 `utf8mb4` 字符集，它能够支持完整的 Unicode 字符，包括 Emoji。MySQL 旧有的 `utf8mb3` 无法存储部分 Unicode 字符。参见 [MySQL utf8mb4 字符集](https://dev.mysql.com/doc/refman/8.4/en/charset-unicode-utf8mb4.html)。

```sql
CREATE DATABASE ai_app
CHARACTER SET utf8mb4
COLLATE utf8mb4_0900_ai_ci;
```

其中：

- `ai`：Accent Insensitive，不区分重音。
- `ci`：Case Insensitive，不区分大小写。

这意味着在相应排序规则下，`Alice` 和 `alice` 可能被视为相等，从而影响唯一约束与查询结果。

用户名、普通文本和 API Key、外部系统标识符等字段可能需要不同的比较规则。数据库迁移时也必须检查这些差异。

### 3.4 日期时间处理

| 类型 | 主要特点 |
|---|---|
| MySQL `DATETIME` | 保存日期时间值，不自动执行时区转换 |
| MySQL `TIMESTAMP` | 写入和读取时根据会话时区与 UTC 进行转换，取值范围相对有限 |
| PostgreSQL `timestamp` | 不带时区的日期时间 |
| PostgreSQL `timestamptz` | 表示时间点，根据会话时区显示 |

对于模型调用时间、聊天消息时间、Agent 执行时间等事件记录，建议统一采用 UTC 时间，并在展示层转换为用户所在时区。

使用 MySQL 的 `DATETIME` 时，需要通过应用和数据库连接配置保证写入的是 UTC 时间；`DATETIME` 本身不会保存时区信息。MySQL 的 `TIMESTAMP` 还需要注意其约至 2038 年的取值范围限制。参见 [MySQL DATE、DATETIME 和 TIMESTAMP 类型](https://dev.mysql.com/doc/refman/8.4/en/datetime.html)。

### 3.5 常见 SQL 方言差异

SQL 方言（SQL Dialect）是不同数据库在 SQL 标准基础上提供的语法、函数及扩展特性。

| 功能 | MySQL 8.4 | PostgreSQL 18 |
|---|---|---|
| 标识符引用 | 反引号 | 双引号 |
| 自增主键 | `AUTO_INCREMENT` | `IDENTITY` |
| UPSERT | `ON DUPLICATE KEY UPDATE` | `ON CONFLICT` |
| 返回新增记录 | 通常通过驱动获取生成的主键等方式 | 支持 `INSERT ... RETURNING` |
| 完全外连接 | 无原生 `FULL OUTER JOIN` | 原生支持 |
| 不区分大小写匹配 | 取决于排序规则等 | `ILIKE` 等 |
| Schema | 与 Database 基本同义 | Database 内部可包含多个 Schema |
| CTE 与窗口函数 | 支持 | 支持 |

例如，假设 `model_configs` 表中的 `name` 具有唯一约束，需要在模型配置不存在时新增，存在时更新。

**MySQL：**

```sql
INSERT INTO model_configs (name, temperature)
VALUES ('assistant', 0.7) AS incoming
ON DUPLICATE KEY UPDATE
    temperature = incoming.temperature;
```

**PostgreSQL：**

```sql
INSERT INTO model_configs (name, temperature)
VALUES ('assistant', 0.7)
ON CONFLICT (name)
DO UPDATE SET temperature = EXCLUDED.temperature;
```

两种语法都能够实现 UPSERT，但冲突处理语义不同。MySQL 的操作可以由主键或任意唯一键冲突触发，而 PostgreSQL 可以明确指定冲突目标。参见 [MySQL INSERT ... ON DUPLICATE KEY UPDATE](https://dev.mysql.com/doc/refman/8.4/en/insert-on-duplicate.html) 和 [PostgreSQL INSERT](https://www.postgresql.org/docs/18/sql-insert.html)。

因此，数据库迁移并不是简单地修改连接字符串。

## 4. InnoDB 的数据存储与索引

### 4.1 聚簇索引

聚簇索引（Clustered Index）是 InnoDB 最重要的存储结构之一。

在 InnoDB 中，表数据组织在聚簇索引中，其叶子节点保存完整的行记录或相关外部存储引用。通常情况下，主键就是聚簇索引的索引键。

PostgreSQL 默认采用堆表（Heap Table）组织数据，普通主键索引与表数据是相对独立的结构。

这是两种数据库在物理存储方面的重要区别。

### 4.2 二级索引与回表

除聚簇索引之外，InnoDB 的其他索引称为二级索引（Secondary Index）。

二级索引记录不仅包含索引字段，还包含对应记录的主键值。当查询需要读取二级索引中不包含的字段时，InnoDB 通常需要根据主键再次访问聚簇索引，这个过程称为回表。参见 [Clustered and Secondary Indexes](https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html)。

![InnoDB 二级索引通过主键访问聚簇索引取得完整记录](assets/07-mysql/02-secondary-index-lookup.svg)

图 2：InnoDB 通过二级索引获得主键，再访问聚簇索引取得完整记录

例如：

```sql
CREATE INDEX idx_tenant
ON model_runs (tenant_id);
```

执行以下查询：

```sql
SELECT status
FROM model_runs
WHERE tenant_id = 20;
```

如果优化器选择使用 `idx_tenant`，通常需要先找到符合条件的主键，再通过聚簇索引读取 `status`。

### 4.3 覆盖索引

如果查询所需要的全部字段都能够从索引中获得，该索引就能够覆盖此次查询，从而通常避免为了读取额外字段而回表。

例如：

```sql
CREATE INDEX idx_tenant_status
ON model_runs (tenant_id, status);
```

下面的查询具备使用覆盖索引的条件：

```sql
SELECT id, status
FROM model_runs
WHERE tenant_id = 20;
```

虽然索引定义中没有显式包含 `id`，但 InnoDB 的二级索引记录包含主键，因此仍然可以覆盖查询所需字段。

需要注意，MVCC 可见性检查等情况仍可能要求访问聚簇索引，是否实际避免回表应结合执行计划和运行情况判断。

### 4.4 MySQL 主键设计

由于二级索引需要保存主键，InnoDB 的主键设计会影响整个表的存储效率。

| 主键设计 | 工程特点 |
|---|---|
| 自增 `BIGINT` | 紧凑、插入局部性较好，适合常规业务系统 |
| 随机 UUID | 便于分布式生成，但可能增加索引空间、随机写入和页分裂 |
| 有序 UUID | 改善时间顺序上的插入局部性，需要合理选择编码方式 |
| 长字符串主键 | 可能显著增加多个二级索引的存储开销 |

对于普通 AI 应用，使用自增 `BIGINT` 作为内部主键通常是合理的选择。如果需要对外暴露不可轻易枚举的资源标识，可以额外设置 UUID 等公开标识，并建立唯一约束。

公开标识的不可预测性不能替代访问权限检查。

### 4.5 MySQL 与 PostgreSQL 索引对比

| 索引能力 | MySQL InnoDB | PostgreSQL |
|---|---|---|
| 默认通用索引 | B-Tree 类索引 | B-Tree |
| 主键与表数据组织 | 聚簇索引 | 默认堆表与独立索引 |
| 表达式索引 | 支持 | 支持 |
| 部分索引（Partial Index） | 无直接等价的原生机制 | 支持 |
| JSON 索引 | 生成列、函数索引、多值索引 | GIN、表达式索引等 |
| 全文索引 | `FULLTEXT` | GIN、GiST 等 |
| 空间索引 | `SPATIAL` | GiST 等，可结合 PostGIS |
| 其他专用索引 | 存储引擎相关能力 | GIN、BRIN、SP-GiST 等 |

PostgreSQL 的多种索引类型和扩展机制，使其在复杂数据模型及多样化查询场景中具有较大的灵活性。参见 [PostgreSQL Index Types](https://www.postgresql.org/docs/18/indexes-types.html)。

### 4.6 使用 EXPLAIN 分析查询

MySQL 同样支持使用 `EXPLAIN` 查看执行计划。

```sql
EXPLAIN
SELECT *
FROM model_runs
WHERE tenant_id = 20
  AND status = 'running';
```

常见输出字段包括：

| 字段 | 含义 |
|---|---|
| `type` | 表访问方式 |
| `possible_keys` | 可能使用的索引 |
| `key` | 实际选中的索引 |
| `key_len` | 使用的索引键长度 |
| `rows` | 估计需要检查的行数 |
| `filtered` | 估计满足过滤条件的记录比例 |
| `Extra` | 额外的执行信息 |

常见的 `Extra` 信息包括：

| 信息 | 含义 |
|---|---|
| `Using index` | 所需数据可由索引提供 |
| `Using where` | 需要应用过滤条件 |
| `Using filesort` | 需要额外的排序处理，不一定使用磁盘 |
| `Using temporary` | 需要内部临时表 |

MySQL 还支持：

```sql
EXPLAIN ANALYZE
SELECT *
FROM model_runs
WHERE tenant_id = 20;
```

`EXPLAIN ANALYZE` 会实际执行查询，并输出实际运行时间、行数和循环次数等信息。它有助于发现优化器估计与真实执行情况之间的差异。参见 [MySQL EXPLAIN Statement](https://dev.mysql.com/doc/refman/8.4/en/explain.html)。

索引和执行计划分析的通用方法参见 DB-02。

## 5. 事务、MVCC 与锁机制

MySQL 和 PostgreSQL 都支持 ACID 事务和多版本并发控制，但底层实现及默认行为存在差异。

### 5.1 MVCC 实现方式

MVCC（Multi-Version Concurrency Control，多版本并发控制）允许并发事务根据自身的数据可见性规则读取不同的数据版本。

两种数据库主要区别在于历史版本的组织方式。

![InnoDB 通过 Undo Log 重建历史版本与 PostgreSQL 堆表多版本对比](assets/07-mysql/03-mvcc-versions.svg)

图 3：InnoDB 通过 Undo Log 重建历史版本；PostgreSQL 在堆表中保存多个行版本

| 比较维度 | MySQL InnoDB | PostgreSQL |
|---|---|---|
| 历史版本 | 主要通过 Undo Log 重建 | 表中的旧行版本 |
| 可见性判断 | 事务信息与 Read View | 事务信息与 Snapshot |
| 旧版本清理 | Purge 机制 | VACUUM 机制 |
| 长事务的影响 | 阻碍 Undo 历史版本清理 | 阻碍旧行版本回收 |

InnoDB 的 Undo Log 不仅用于事务回滚，也用于提供 MVCC 所需的历史数据版本。参见 [InnoDB Multi-Versioning](https://dev.mysql.com/doc/refman/8.4/en/innodb-multi-versioning.html)。

对于 AI 应用，两种数据库都应避免在等待大语言模型推理、外部工具调用和人工审批期间持续持有数据库事务。

### 5.2 默认事务隔离级别

| 隔离级别 | MySQL InnoDB | PostgreSQL |
|---|---|---|
| Read Uncommitted | 支持 | 实际按 Read Committed 处理 |
| Read Committed | 支持 | 默认级别 |
| Repeatable Read | 默认级别 | 支持 |
| Serializable | 支持 | 支持，采用 SSI 等机制 |

假设两个并发事务操作同一条 Agent 任务记录：

1. 事务 A 查询任务状态，结果为 `pending`。
2. 事务 B 将状态更新为 `running` 并提交。
3. 事务 A 再次执行相同的普通查询。

在默认配置、同一显式事务内，且事务 A 没有自行修改该记录的情况下：

| 查询结果 | MySQL | PostgreSQL |
|---|---|---|
| 第一次查询 | `pending` | `pending` |
| B 提交后的第二次查询 | `pending` | `running` |
| 原因 | 继续使用原有一致性读快照 | 每条语句获取新的快照 |

因此，相同的业务代码在两种数据库默认配置下，可能观察到不同的数据状态。参见 [InnoDB Transaction Isolation Levels](https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html) 和 [PostgreSQL Transaction Isolation](https://www.postgresql.org/docs/18/transaction-iso.html)。

### 5.3 快照读与锁定读

在 InnoDB 中，需要区分两类读取操作。

| 读取方式 | 示例 | 主要行为 |
|---|---|---|
| 快照读 | `SELECT ...` | 根据 MVCC 可见性规则读取数据 |
| 锁定读 | `SELECT ... FOR UPDATE` | 读取并锁定相关记录，以支持后续修改 |
| 锁定读 | `SELECT ... FOR SHARE` | 读取并施加共享锁 |

在 MySQL 默认的 Repeatable Read 隔离级别中，普通查询和锁定读可能观察到不同的数据版本。

因此，不应简单认为同一个事务中的所有 SQL 都基于完全相同的数据快照。

### 5.4 InnoDB 的锁机制

InnoDB 的几个重要锁类型如下：

| 锁类型 | 作用 |
|---|---|
| Record Lock（记录锁） | 锁定索引记录 |
| Gap Lock（间隙锁） | 限制向索引记录之间的间隙插入数据 |
| Next-Key Lock（临键锁） | 记录锁与其前方间隙锁的组合 |
| Intention Lock（意向锁） | 在表级表示事务的行级加锁意图 |

![InnoDB 记录锁、间隙锁与临键锁的逻辑范围](assets/07-mysql/04-innodb-locks.svg)

图 4：记录锁、间隙锁与临键锁的逻辑范围示意

假设索引中已有键值 10、20 和 30，临键锁可以锁定区间 (10, 20]，既锁定记录 20，也限制在前方间隙插入新记录。

在 InnoDB 默认的 Repeatable Read 隔离级别中，范围锁定读和相关写操作通常会使用间隙锁或临键锁，以限制某些幻读情况。

而当使用唯一索引进行完整键值等值查询，且目标记录存在时，通常只需要记录锁。Read Committed 隔离级别通常不使用间隙锁进行普通搜索和扫描，但外键检查、重复键检查等情况除外。参见 [InnoDB Locking](https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html) 和 [Transaction Isolation Levels](https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html)。

工程上需要重点理解：**InnoDB 的行锁实际上与索引记录相关，SQL 的查询条件和索引访问路径会影响加锁范围。**

缺少合适索引的更新操作，可能扫描并锁定比预期更多的记录。

### 5.5 事务与并发控制的工程应用

例如，多个 Worker 同时尝试领取一个 Agent 任务时，可以使用条件更新：

```sql
UPDATE agent_tasks
SET status = 'running'
WHERE id = 100
  AND status = 'pending';
```

应用根据受影响的行数判断：

| 受影响行数 | 业务含义 |
|---|---|
| 1 | 成功取得任务 |
| 0 | 任务不存在或已经不处于待执行状态 |

这种方式适用于 MySQL 和 PostgreSQL，避免了先查询任务状态、再无条件更新所产生的部分并发问题。

事务提交后再执行 LLM 调用或外部工具，执行结束后使用新的短事务更新结果。完整的任务恢复、重试和去重机制参见 [BE-06《异步任务与消息队列》](../04-backend/06-background-jobs.md)。

### 5.6 DDL 的事务行为差异

MySQL 中很多 DDL（Data Definition Language，数据定义语言）语句会引发隐式提交，例如常见的 `CREATE TABLE`、`ALTER TABLE` 和 `DROP TABLE`。

PostgreSQL 则支持将大多数常规 DDL 纳入事务并回滚，但也存在不允许在事务块内执行的操作。

MySQL 支持原子 DDL（Atomic DDL），但这不意味着可以将任意 DDL 和业务 DML 放入同一事务，再通过一次 `ROLLBACK` 撤销所有操作。参见 [MySQL Atomic Data Definition Statement Support](https://dev.mysql.com/doc/refman/8.4/en/atomic-ddl.html) 和 [Statements That Cause an Implicit Commit](https://dev.mysql.com/doc/refman/8.4/en/implicit-commit.html)。

这一差异对 Alembic 数据库迁移及迁移失败后的恢复方式具有实际影响。

## 6. 日志、复制与可靠性

### 6.1 MySQL 的主要日志

| 日志 | 所属层次 | 主要职责 |
|---|---|---|
| Redo Log | InnoDB | 记录数据页修改相关信息，支持崩溃恢复 |
| Undo Log | InnoDB | 支持事务回滚和历史版本读取 |
| Binary Log（Binlog） | MySQL Server | 记录数据库变更，支持复制及时间点恢复 |
| Slow Query Log | MySQL Server | 记录符合条件的慢查询，辅助性能分析 |

Redo Log 和 Binlog 都与数据库变更有关，但其主要用途不同。

PostgreSQL 的 WAL（Write-Ahead Log，预写日志）也承担崩溃恢复及物理复制等职责，并可结合基础备份实现时间点恢复。不能简单地将 WAL 与 MySQL 某一种日志完全等同。

### 6.2 复制与高可用

MySQL 和 PostgreSQL 都具有成熟的复制与高可用生态。

| 能力 | MySQL | PostgreSQL |
|---|---|---|
| 常见物理或日志复制方案 | 基于 Binlog 的复制等 | 基于 WAL 的流复制 |
| 逻辑数据变更复制 | Binlog 行事件等 | 逻辑复制 |
| 高可用方案 | InnoDB Cluster 等 | Patroni 等 |
| 备份工具 | mysqldump、MySQL Shell 等 | pg_dump、pg_basebackup 等 |

对于 AI 全栈开发工程师，更重要的是理解：

- 读副本可能存在复制延迟，刚写入的数据不一定能够立即从副本读取。
- 数据库复制不能替代独立备份。
- 应根据业务要求确定恢复目标、备份策略和故障切换方案。

不需要在本阶段深入数据库集群部署、日志格式和复制协议。

## 7. MySQL 与 Python 后端集成

### 7.1 数据库驱动

在 Python 全栈开发中，可以继续使用 FastAPI + SQLAlchemy 构建 MySQL 后端应用。

| 驱动 | 访问方式 | 特点 |
|---|---|---|
| PyMySQL | 同步 | 纯 Python 实现，安装方便 |
| mysqlclient | 同步 | 基于 C 扩展 |
| mysql-connector-python | 同步 | MySQL 官方提供的 Python 驱动 |
| asyncmy | 异步 | 支持 asyncio |
| aiomysql | 异步 | 支持 asyncio |

SQLAlchemy 提供对应的 MySQL 方言及驱动适配能力。参见 [SQLAlchemy 2.0 — MySQL and MariaDB](https://docs.sqlalchemy.org/en/20/dialects/mysql.html)。

### 7.2 使用 SQLAlchemy 连接 MySQL

安装依赖：

```bash
pip install sqlalchemy pymysql
```

建立同步数据库引擎：

```python
import os
from sqlalchemy import create_engine

engine = create_engine(
    os.environ["DATABASE_URL"],
    pool_pre_ping=True,
    pool_recycle=1800,
)
```

连接字符串格式：

```text
mysql+pymysql://user:password@localhost:3306/ai_app?charset=utf8mb4
```

对于异步 FastAPI 应用，可以使用 `asyncmy`：

```bash
pip install sqlalchemy asyncmy
```

```python
import os
from sqlalchemy.ext.asyncio import create_async_engine

engine = create_async_engine(
    os.environ["DATABASE_URL"],
    pool_pre_ping=True,
    pool_recycle=1800,
)
```

对应的连接字符串格式：

```text
mysql+asyncmy://user:password@localhost:3306/ai_app?charset=utf8mb4
```

其中：

| 参数 | 作用 |
|---|---|
| `pool_pre_ping` | 在取出连接时检查连接是否有效 |
| `pool_recycle` | 在连接超过指定使用时间后，于下次取出时进行回收 |
| `charset=utf8mb4` | 指定客户端连接使用的字符集 |

`pool_recycle` 的具体值应根据数据库连接超时设置和部署环境确定，1800 秒仅作为示例。

ORM 模型、Session、事务管理、连接池和 Alembic 数据库迁移参见 [BE-04《SQLAlchemy 与数据库访问》](../04-backend/04-orm-and-migrations.md)。

### 7.3 ORM 能否消除数据库差异

SQLAlchemy 能够屏蔽大量数据库访问接口的差异，但不能完全消除数据库之间的行为差异。

以下内容仍然需要针对目标数据库进行验证：

- 数据类型及字段取值范围。
- JSON 查询与索引。
- UPSERT 等数据库专用语法。
- 字符串比较规则。
- 事务隔离级别与并发行为。
- DDL 迁移及回滚机制。

**ORM 提供的是统一的数据库访问抽象，而不是完全一致的数据库语义。**

如果生产环境使用 MySQL，集成测试也应尽量使用相同版本和关键配置的 MySQL，而不是仅使用 SQLite 替代。

## 8. AI 全栈开发中的关系型数据库选型

### 8.1 MySQL 与 PostgreSQL 综合比较

| 比较维度 | MySQL | PostgreSQL |
|---|---|---|
| 常规 CRUD | 成熟 | 成熟 |
| OLTP 业务事务 | 成熟 | 成熟 |
| 复杂 SQL 查询 | 支持 | 支持，具有丰富的扩展能力 |
| JSON 数据处理 | 原生 JSON | JSONB 与丰富的查询、索引能力 |
| 数据类型丰富度 | 满足常规业务需求 | 更丰富 |
| 索引灵活性 | 较丰富 | 更丰富 |
| 行级安全策略 | 通常通过应用层等方式实现 | 原生支持 RLS |
| 向量检索 | 普通 MySQL 8.4 部署通常结合外部检索服务 | 可使用 pgvector 扩展 |
| 地理空间数据 | 支持空间类型与索引 | 可结合 PostGIS |
| Python 开发生态 | 成熟 | 成熟 |
| 企业存量系统集成 | 取决于现有技术栈 | 取决于现有技术栈 |
| 高可用与云服务 | 成熟 | 成熟 |

MySQL 与 PostgreSQL 都能够承担大型业务系统的核心数据存储任务。

两者不存在脱离业务场景的绝对性能排名。查询模式、索引设计、数据规模、并发程度、事务配置、硬件资源和持久化要求都会影响性能表现。

### 8.2 为什么 AI 应用优先考虑 PostgreSQL

对于从零建设的 AI 应用，PostgreSQL 的主要优势在于能够在同一个数据库系统中整合多种数据管理能力。

![PostgreSQL 统一支持关系数据、JSONB、pgvector、全文搜索及 RLS](assets/07-mysql/05-postgresql-ai-capabilities.svg)

图 5：PostgreSQL 在 AI 应用中的多种数据管理能力

例如，在一个中小规模 RAG 应用中，PostgreSQL 可以同时管理用户、知识库、文档元数据、文本分块和 Embedding 向量，并结合结构化条件执行向量查询。

PostgreSQL 的行级安全（Row-Level Security，RLS）还能作为多租户数据隔离的数据库层防护机制，但仍然需要正确配置数据库角色、访问策略及应用层权限。参见 [PostgreSQL Row Security Policies](https://www.postgresql.org/docs/18/ddl-rowsecurity.html) 和 [pgvector](https://github.com/pgvector/pgvector)。

这种统一存储方案能够在适当规模下减少独立服务数量及跨存储系统的数据同步成本。

向量检索相关知识参见 [DB-05《向量索引与 pgvector》](05-vector-storage-and-pgvector.md)。

### 8.3 哪些情况下适合使用 MySQL

| 应用场景 | 选择 MySQL 的理由 |
|---|---|
| 企业已有 MySQL 业务系统 | 避免不必要的数据迁移 |
| 电商、订单、库存、会员系统 | 成熟的事务处理与应用生态 |
| 已有成熟 MySQL 运维体系 | 降低维护和技术切换成本 |
| AI 应用主要负责调用模型和处理业务流程 | 常规关系数据库能力已经足够 |
| 独立向量检索服务已经部署 | 不需要关系数据库同时承担向量检索 |
| ERP、MES 等存量系统的 AI 集成 | 保持与原有业务系统兼容 |

例如，一个工业设备维修 Agent 需要查询企业 MES 中的设备、工单和生产记录。如果企业已有成熟的 MySQL 数据库，没有必要仅仅为了开发 Agent 而迁移整个业务数据库。

可以采用以下架构：

![工业设备维修 Agent 接入现有 MySQL、向量检索服务与 Redis](assets/07-mysql/06-industrial-agent-storage.svg)

图 6：基于现有 MySQL 业务系统构建工业 AI Agent

在这种架构下，MySQL 仍然是相关业务数据的权威来源，AI 检索服务负责知识检索，两者承担不同职责。

### 8.4 其他关系型数据库

作为 AI 全栈开发工程师，还需要简单了解其他关系型数据库的定位。

| 数据库 | 主要适用场景 |
|---|---|
| SQLite | 本地工具、桌面应用、轻量原型 |
| MySQL | Web 应用、企业业务系统 |
| PostgreSQL | 综合业务系统、复杂查询、AI 应用 |
| MariaDB | MySQL 相关生态，但需核对实际兼容性 |
| SQL Server | Microsoft 技术生态、企业应用 |
| Oracle Database | 大型企业核心业务及既有商业数据库体系 |

SQLite 不需要独立数据库服务，适合本地应用和轻量原型，但单个数据库文件同一时间只允许一个写事务，不适合许多需要高度并发写入的服务端场景。参见 [Appropriate Uses For SQLite](https://sqlite.org/whentouse.html)。

### 8.5 数据库选型决策

![关系型数据库选型参考流程：根据存量系统、本地应用、扩展能力和运维生态决策](assets/07-mysql/07-database-selection.svg)

图 7：面向 AI 全栈应用的关系数据库选型参考流程

实际选型还需要综合团队技术能力、现有系统兼容性、云服务支持、运维成本、安全要求及真实业务负载。

对于本知识体系，主力数据存储技术栈仍然保持为：

| 技术 | 定位 |
|---|---|
| PostgreSQL | 主力关系数据库 |
| Redis | 缓存与临时状态 |
| pgvector | 主力向量检索扩展 |
| MySQL | 企业业务系统及关系数据库替代方案 |
| S3 / MinIO | 文件与对象存储 |
| Elasticsearch / OpenSearch | 专用搜索服务 |
| Qdrant / Milvus | 专用向量检索服务 |

## 9. 常见工程问题与解决思路

| 问题 | 常见原因 | 解决思路 |
|---|---|---|
| 查询时出现乱码或 Emoji 写入失败 | 字符集不一致 | 统一客户端与数据库的 `utf8mb4` 配置 |
| JSON 查询速度慢 | 缺少合适索引 | 使用生成列、函数索引或独立关系字段 |
| 二级索引体积过大 | 主键过长、索引冗余 | 优化主键与索引设计 |
| 更新操作长时间阻塞 | 锁竞争、长事务、扫描范围过大 | 检查执行计划和事务边界 |
| 发生死锁 | 多事务以不同顺序获取锁 | 统一加锁顺序，缩短事务并进行有限重试 |
| 数据库连接失效 | 空闲连接超时 | 配置连接池检测与回收 |
| 主库写入后副本查不到数据 | 复制延迟 | 对关键读操作访问主库或使用一致性策略 |
| 数据库迁移后查询结果不同 | 方言、排序规则、隔离级别不同 | 针对目标数据库进行兼容性测试 |
| LLM 调用导致事务长期占用 | 将外部调用放入数据库事务 | 拆分为独立的短事务 |

## 10. 面向 AI 全栈开发岗位的掌握要求

DB-07 属于 P1 进阶教程，应以理解数据库差异、具备基本使用能力和能够完成合理选型为目标。

| 知识点 | 掌握程度 |
|---|---|
| MySQL 与 InnoDB 基本架构 | 理解 |
| 常用数据类型与 SQL 方言差异 | 熟悉 |
| 聚簇索引、二级索引、回表 | 重点掌握 |
| 覆盖索引与 EXPLAIN | 能够应用 |
| MySQL 与 PostgreSQL 的 MVCC 差异 | 重点理解 |
| 默认事务隔离级别差异 | 重点掌握 |
| 记录锁、间隙锁、临键锁 | 理解 |
| Redo Log、Undo Log、Binlog | 理解职责 |
| SQLAlchemy 连接 MySQL | 能够应用 |
| 关系型数据库选型 | 重点掌握 |
| MySQL 内核源码 | 暂不要求 |
| 复杂集群部署与数据库运维 | 按岗位需要选学 |

对于 AI 全栈开发岗位，不必按照数据库管理员（Database Administrator，DBA）的要求深入学习 MySQL。应当能够利用已有的 SQL 和 PostgreSQL 知识，快速适应 MySQL 项目的开发环境。

## 11. 知识自检

1. MySQL 服务层与 InnoDB 存储引擎分别承担什么职责？
2. 为什么 InnoDB 的主键长度会影响二级索引的存储空间？
3. 什么是回表？覆盖索引为什么能够减少回表？
4. MySQL JSON 与 PostgreSQL JSONB 的主要差异是什么？
5. MySQL 与 PostgreSQL 默认采用什么事务隔离级别？
6. InnoDB 和 PostgreSQL 分别如何管理历史数据版本？
7. 记录锁、间隙锁与临键锁有什么区别？
8. Redo Log、Undo Log 和 Binlog 分别解决什么问题？
9. 使用 SQLAlchemy 后，为什么仍然需要考虑数据库方言及事务行为差异？
10. 为什么新建 RAG 应用通常优先考虑 PostgreSQL + pgvector？
11. 如果企业已经拥有成熟的 MySQL 业务系统，是否需要为了引入 AI Agent 而迁移数据库？

### DB-07 知识掌握进度

- [ ] MySQL 架构与 InnoDB
- [ ] 数据类型与 SQL 方言
- [ ] JSON、字符集与日期时间
- [ ] 聚簇索引、二级索引与回表
- [ ] 覆盖索引与执行计划
- [ ] MVCC 与事务隔离级别
- [ ] 锁机制与并发控制
- [ ] 日志、复制与可靠性
- [ ] Python 与 SQLAlchemy 集成
- [ ] 关系型数据库技术选型

## 参考资料

**MySQL 官方文档**

1. [MySQL 8.4 Reference Manual](https://dev.mysql.com/doc/refman/8.4/en/)
2. [MySQL Releases: Innovation and LTS](https://dev.mysql.com/doc/refman/8.4/en/mysql-releases.html)
3. [The InnoDB Storage Engine](https://dev.mysql.com/doc/refman/8.4/en/innodb-storage-engine.html)
4. [Clustered and Secondary Indexes](https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html)
5. [InnoDB Multi-Versioning](https://dev.mysql.com/doc/refman/8.4/en/innodb-multi-versioning.html)
6. [InnoDB Locking and Transaction Model](https://dev.mysql.com/doc/refman/8.4/en/innodb-locking-transaction-model.html)
7. [Transaction Isolation Levels](https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html)
8. [The JSON Data Type](https://dev.mysql.com/doc/refman/8.4/en/json.html)
9. [EXPLAIN Statement](https://dev.mysql.com/doc/refman/8.4/en/explain.html)
10. [Statements That Cause an Implicit Commit](https://dev.mysql.com/doc/refman/8.4/en/implicit-commit.html)

**PostgreSQL 及其他官方资料**

11. [PostgreSQL 18 Documentation](https://www.postgresql.org/docs/18/)
12. [PostgreSQL Index Types](https://www.postgresql.org/docs/18/indexes-types.html)
13. [PostgreSQL Transaction Isolation](https://www.postgresql.org/docs/18/transaction-iso.html)
14. [PostgreSQL Row Security Policies](https://www.postgresql.org/docs/18/ddl-rowsecurity.html)
15. [pgvector](https://github.com/pgvector/pgvector)
16. [SQLAlchemy 2.0 — MySQL and MariaDB](https://docs.sqlalchemy.org/en/20/dialects/mysql.html)
17. [Appropriate Uses For SQLite](https://sqlite.org/whentouse.html)
