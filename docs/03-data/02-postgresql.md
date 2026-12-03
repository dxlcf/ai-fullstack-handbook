---
read_date: null
is_read: false
mastery: null
---

# PostgreSQL 与数据库原理

- **教程 ID：** DB-02
- **学习优先级：** P0（核心）
- **所属模块：** 数据库与数据存储（`03-data`）
- **前置知识：** [DB-01《关系数据库与 SQL》](01-relational-model-and-sql.md)、[CS-02《操作系统原理》](../01-foundations/02-operating-systems.md)
- **适用版本：** PostgreSQL 18，与 DB-01 的版本基准保持一致。

## 1. 学习目标与适用范围

在关系数据库与 SQL 中，我们已经学习了如何设计关系表、组织数据、建立数据之间的关联，以及如何通过 SQL 完成数据查询和修改。

然而，仅仅掌握 SQL 并不意味着真正理解了数据库。

为什么同一条 SQL 在数据量较小时执行很快，而数据量增加后却变得非常缓慢？为什么创建索引能够提高查询效率？为什么多个用户同时修改同一条数据时可能出现错误？为什么数据库突然断电后，已经提交的数据通常仍然能够恢复？为什么后端服务需要数据库连接池？

这些问题涉及数据库管理系统的内部运行机制。

**SQL 解决的是如何表达数据操作需求，而数据库原理解决的是如何高效、正确、可靠地执行这些操作。**

学习本篇教程后，应当能够理解：

- PostgreSQL 的体系结构、进程模型与数据存储机制。
- PostgreSQL 的数据类型及工程建模方法。
- B-Tree、Hash、GIN、GiST、BRIN 等数据库索引。
- 查询优化器、物理执行计划与 SQL 性能分析。
- 数据库事务、ACID 特性和并发异常。
- 事务隔离级别、MVCC、数据库锁及死锁。
- WAL 日志、数据持久化、崩溃恢复与 VACUUM。
- 数据库连接管理、连接池及常见性能问题。
- PostgreSQL 在 AI 全栈开发中的工程应用。

本篇重点关注 PostgreSQL 的运行原理与工程使用机制，不重复 DB-01 中的关系模型、范式和 SQL 基础语法。

SQLAlchemy、ORM 和数据库迁移归 [BE-04《SQLAlchemy 与数据库访问》](../04-backend/04-orm-and-migrations.md)；向量存储、HNSW、IVF 和 pgvector 归 [DB-05《向量索引与 pgvector》](05-vector-storage-and-pgvector.md)；MySQL 与 PostgreSQL 的技术比较归 [DB-07《MySQL 与关系型数据库选型》](07-mysql.md)。

## 2. PostgreSQL 概述

### 2.1 什么是 PostgreSQL

PostgreSQL 是一种开源的对象关系型数据库管理系统（Object-Relational Database Management System，ORDBMS）。

它以关系模型和 SQL 为基础，同时支持复杂数据类型、自定义函数、自定义数据类型、扩展机制以及丰富的索引结构。

PostgreSQL 具有以下核心特点：

| 特点 | 说明 |
|---|---|
| 关系数据管理 | 支持关系表、主外键、完整性约束及复杂 SQL |
| 事务支持 | 提供完整的 ACID 事务机制 |
| 并发控制 | 使用 MVCC 管理并发数据访问 |
| 数据类型丰富 | 支持 JSONB、UUID、数组、范围等类型 |
| 索引丰富 | 支持 B-Tree、Hash、GIN、GiST、SP-GiST、BRIN |
| 可扩展性 | 支持扩展、自定义函数、类型及索引访问方法 |
| 数据可靠性 | 支持 WAL、崩溃恢复、备份与复制 |
| 权限管理 | 支持角色、对象权限及行级安全策略 |

PostgreSQL 不仅能够存储传统的用户、订单、设备和生产记录，还能够处理 AI 应用中的对话消息、模型调用记录、半结构化工具参数和知识库元数据。

### 2.2 PostgreSQL 在 AI 全栈开发中的位置

![PostgreSQL 在 AI 全栈应用数据存储架构中的位置](assets/02-postgresql/01-ai-data-architecture.svg)

*图 1　PostgreSQL 在 AI 全栈应用数据存储架构中的位置。*

在典型 AI 应用中，PostgreSQL 通常作为核心业务数据的持久化存储系统。

| 应用场景 | PostgreSQL 管理的数据 |
|---|---|
| 用户系统 | 用户、组织、角色、权限关联 |
| AI 对话系统 | 会话、聊天消息、模型调用记录 |
| RAG 系统 | 知识库、文档元数据、文本片段 |
| Agent 系统 | 任务记录、工具调用记录、持久化状态 |
| 模型管理 | 模型配置、调用次数、Token 消耗 |
| 工业 AI 系统 | 设备信息、生产记录、质量数据、故障记录 |
| 系统管理 | 审计日志、业务配置、操作历史 |

一个重要的工程设计原则是：**根据数据的生命周期、查询方式和一致性要求选择存储系统，而不是将所有数据无差别地放入同一种数据库。**

例如，核心业务数据适合 PostgreSQL；允许重新生成的缓存数据可以交给 Redis；原始 PDF、图片和大型模型文件通常更适合文件或对象存储。

## 3. PostgreSQL 体系结构

### 3.1 客户端与服务端架构

PostgreSQL 采用客户端—服务端（Client-Server）架构。

客户端可以是：

- Python 后端程序。
- `psql` 命令行工具。
- DBeaver、pgAdmin 等数据库管理工具。
- 其他能够使用 PostgreSQL 通信协议的应用程序。

服务端负责接收客户端请求、解析 SQL、执行查询、管理事务及访问底层数据文件。

![PostgreSQL 服务端的主要进程与存储组件](assets/02-postgresql/02-server-architecture.svg)

*图 2　PostgreSQL 服务端的主要进程与存储组件。图中展示逻辑关系，实际读写也可由 Backend 进程直接发起。*

PostgreSQL 通常为每个建立的客户端连接分配一个专门的后端进程（Backend Process）。

不同后端进程可以共享数据库缓冲区和其他共享内存结构，同时拥有各自的私有工作内存和会话状态。

这也是 PostgreSQL 不适合无限增加数据库连接数量的重要原因之一。连接不仅是网络通信通道，还对应一定的进程和资源管理成本。

### 3.2 PostgreSQL 的主要进程

| 进程 | 核心职责 |
|---|---|
| 主服务进程（Postmaster） | 监听连接请求、管理子进程 |
| Backend | 处理客户端 SQL、事务和查询 |
| Checkpointer | 执行检查点相关操作 |
| Background Writer | 提前写出部分脏数据页 |
| WAL Writer | 周期性写出 WAL 缓冲区中的日志 |
| Autovacuum Launcher | 调度自动清理任务 |
| Autovacuum Worker | 执行自动 VACUUM 和 ANALYZE |
| Parallel Worker | 参与符合条件的并行查询等操作 |
| WAL Sender / Receiver | 在配置复制时传输或接收 WAL |

这些进程并非在所有配置下都会同时存在。例如，WAL Sender 和 WAL Receiver 与具体复制配置有关。

### 3.3 PostgreSQL 的逻辑组织结构

PostgreSQL 中的数据按照多个层次进行组织。

```text
PostgreSQL Database Cluster
│
├── Database: ai_app
│   ├── Schema: public
│   │   ├── Table: users
│   │   ├── Table: conversations
│   │   └── Table: messages
│   │
│   └── Schema: knowledge
│       ├── Table: documents
│       └── Table: chunks
│
└── Database: manufacturing
    ├── Schema: production
    │   ├── Table: production_orders
    │   └── Table: quality_records
    │
    └── Schema: equipment
        └── Table: devices
```

| 层次 | 含义 |
|---|---|
| Database Cluster | 一组由同一 PostgreSQL 服务实例管理的数据库 |
| Database | 相对独立的数据库 |
| Schema | 数据库内部的对象命名空间 |
| Table | 组织业务数据的关系表 |
| Row | 表中的逻辑数据记录 |
| Column | 数据记录的属性 |
| Index | 辅助访问数据的索引对象 |

需要注意，PostgreSQL 中的 Database Cluster 并不一定意味着由多台机器组成的分布式集群。它首先是 PostgreSQL 中一组数据库的管理概念。

### 3.4 Database 与 Schema 的区别

Schema 主要用于同一个数据库内部的对象分类和命名隔离。

例如：

```sql
CREATE SCHEMA knowledge;

CREATE TABLE knowledge.documents (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title text NOT NULL
);
```

查询时可以使用完整的限定名称：

```sql
SELECT * FROM knowledge.documents;
```

PostgreSQL 通过 `search_path` 决定未指定 Schema 的对象名称如何解析。

| 比较维度 | Database | Schema |
|---|---|---|
| 隔离层次 | 数据库级别 | 数据库内部 |
| 连接方式 | 连接时指定数据库 | 在当前连接中访问 |
| 跨对象 JOIN | 不直接支持普通跨数据库 JOIN | 支持跨 Schema JOIN |
| 主要用途 | 应用或数据的较强逻辑隔离 | 业务模块、命名空间划分 |

对于一个中小型 AI 应用，可以使用一个 Database 管理核心业务数据，再根据实际需要使用 Schema 划分业务模块，而不必为每一种数据建立独立数据库。

Schema 不是天然的安全边界。是否允许用户访问某个 Schema 或其中的数据，还需要通过角色和对象权限配置来决定。

参考：[PostgreSQL 18 — Architectural Fundamentals](https://www.postgresql.org/docs/18/tutorial-arch.html)。

## 4. PostgreSQL 数据类型与工程建模

数据库中的数据类型不仅影响数据如何存储，还影响查询行为、索引效率、业务约束和应用程序的数据转换。

### 4.1 常用数据类型

| 类型类别 | PostgreSQL 类型 | 典型用途 |
|---|---|---|
| 整数 | `smallint`、`integer`、`bigint` | ID、数量、Token 数 |
| 精确数值 | `numeric`、`decimal` | 金额、计费、精确计算 |
| 浮点数 | `real`、`double precision` | 传感器数据、模型评分 |
| 字符串 | `text`、`varchar(n)` | 消息、名称、文档文本 |
| 布尔值 | `boolean` | 是否启用、是否完成 |
| 日期 | `date` | 生产日期、统计日期 |
| 时间戳 | `timestamp`、`timestamptz` | 事件发生时间 |
| 时间间隔 | `interval` | 时间跨度 |
| 唯一标识符 | `uuid` | 分布式生成的业务 ID |
| JSON | `json`、`jsonb` | 工具参数、模型配置、元数据 |
| 数组 | `text[]`、`integer[]` 等 | 简单同类型集合 |
| 枚举 | `enum` | 相对稳定的状态集合 |
| 二进制 | `bytea` | 小型二进制数据 |
| 范围 | `int4range`、`tstzrange` 等 | 数值或时间范围 |

### 4.2 整数类型

| 类型 | 存储大小 | 有符号数值范围 |
|---|---:|---|
| `smallint` | 2 字节 | −32,768 至 32,767 |
| `integer` | 4 字节 | 约 −21 亿至 21 亿 |
| `bigint` | 8 字节 | 约 −9.22×10¹⁸ 至 9.22×10¹⁸ |

在 AI 应用中，消息数量、模型调用日志和事件记录可能持续增长。

对于长期使用的核心业务表，`bigint` 通常是合理的整数主键选择。不过，更宽的主键也会占用更多索引和外键存储空间，因此应结合实际数据规模决定。

### 4.3 精确数值与浮点数

精确数值类型 `numeric(p, s)` 中：

- `p` 表示精度（Precision），即有效数字的总位数。
- `s` 表示小数位数（Scale）。

例如：

```sql
cost numeric(12, 6)
```

对于这个定义，数值最多具有 12 位有效数字，其中小数部分为 6 位。

`numeric` 使用十进制精确数值表示，适合金额和模型调用计费。

浮点数采用有限精度的二进制浮点表示，可以高效地处理科学计算，但不能精确表示所有十进制小数。

| 特点 | numeric | double precision |
|---|---|---|
| 数值表示 | 十进制精确数值 | 二进制近似浮点数 |
| 运算性能 | 通常较慢 | 通常较快 |
| 存储空间 | 随数值变化 | 8 字节 |
| 金额与费用 | 适合 | 通常不推荐 |
| 传感器测量 | 按精度需求选择 | 适合 |
| 模型相似度或置信度 | 通常没有必要 | 适合 |

例如，大模型 API 的调用费用可以使用 `numeric` 或最小货币单位的整数表示；模型推理评分、预测误差和设备振动测量值则通常可以使用浮点类型。

### 4.4 text、varchar 与 char

PostgreSQL 常用的字符类型包括：

| 类型 | 说明 |
|---|---|
| `text` | 可变长度字符串 |
| `varchar(n)` | 最多允许 n 个字符的可变长度字符串 |
| `char(n)` | 固定长度、具有空格填充语义的字符类型 |

PostgreSQL 中，`text` 与不限制长度的 `varchar` 通常没有本质的性能优势差异。

因此：

- 聊天内容、提示词、文档文本等使用 `text`。
- 具有明确业务长度限制的字段可以使用 `varchar(n)` 或 `CHECK` 约束。
- 只有需要固定长度和相应语义时，才考虑 `char(n)`。

不应认为 `varchar(255)` 一定比 `text` 查询更快。

### 4.5 timestamp 与 timestamptz

时间类型是后端开发中非常容易发生错误的部分。

| 类型 | 语义 |
|---|---|
| `timestamp without time zone` | 不带时区语义的日期时间 |
| `timestamp with time zone` | 表示一个确定时间点，简称 `timestamptz` |

假设用户位于新加坡，记录时间为：

```text
2026-11-30 14:00:00+08:00
```

它和 UTC 时间：

```text
2026-11-30 06:00:00+00:00
```

表示同一个时间点。

![不同本地时间表示对应同一个 timestamptz 时间点](assets/02-postgresql/03-timestamptz.svg)

*图 3　不同本地时间表示可以对应同一个 timestamptz 时间点。*

PostgreSQL 的 `timestamptz` 在内部以统一时间基准保存时间点，输出时根据当前会话的时区设置转换显示。它不会保留输入时使用的原始时区名称。

工程中通常推荐：

```sql
created_at timestamptz NOT NULL DEFAULT now()
```

适用于聊天消息创建时间、Agent 执行时间、日志记录时间和设备数据采集时间。

如果业务需要保留“每天当地时间 08:00 开始生产”之类的日历调度语义，则应根据业务需求保存本地时间以及对应时区，而不是仅仅保存一个绝对时间点。

另外，PostgreSQL 的 `now()` 和 `CURRENT_TIMESTAMP` 返回当前事务开始时间，不会在同一事务中持续变化。需要真实当前时钟时间时，可以使用 `clock_timestamp()`。

参考：[PostgreSQL 18 — Date/Time Types](https://www.postgresql.org/docs/18/datatype-datetime.html)。

### 4.6 自增主键与 Identity Column

PostgreSQL 支持通过序列（Sequence）生成整数标识符。

传统写法：

```sql
id bigserial PRIMARY KEY
```

现代 SQL 标准形式：

```sql
id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY
```

另一种形式是：

```sql
id bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY
```

两种 Identity Column 的主要区别是：

| 定义 | 行为 |
|---|---|
| `GENERATED ALWAYS` | 默认由数据库生成 ID，显式覆盖需要特殊语法 |
| `GENERATED BY DEFAULT` | 默认自动生成，但允许直接指定 ID |

对于新设计的 PostgreSQL 数据表，可以优先考虑 Identity Column。

需要注意：

- Identity Column 本身并不保证唯一性，仍需主键或唯一约束。
- 序列生成的 ID 不保证连续。
- 事务回滚后，已经分配的序列值通常不会被回收。
- ID 大小不能严格代表事务提交顺序。

因此，不能使用自增主键推断准确的业务事件顺序，也不应该将其作为无缺号的财务编号机制。

### 4.7 UUID

UUID（Universally Unique Identifier，通用唯一标识符）是一种 128 位标识符。

例如：

```text
550e8400-e29b-41d4-a716-446655440000
```

PostgreSQL 提供原生的 `uuid` 数据类型。PostgreSQL 18 支持内置的 UUID v4 和 UUID v7 生成函数，例如：

```sql
id uuid PRIMARY KEY DEFAULT uuidv7()
```

UUID v4 主要基于随机信息生成；UUID v7 包含时间相关信息，通常具有更好的时间顺序局部性。

| 比较维度 | bigint 自增主键 | UUID v4 | UUID v7 |
|---|---|---|---|
| 大小 | 8 字节 | 16 字节 | 16 字节 |
| 生成方式 | 通常依赖序列 | 随机生成 | 时间相关与随机信息 |
| 跨系统独立生成 | 不直接适合 | 适合 | 适合 |
| B-Tree 插入局部性 | 通常较好 | 通常较差 | 通常优于 v4 |
| ID 可预测性 | 较高 | 较低 | 具有时间信息 |

对于单一数据库管理的普通业务表，自增 `bigint` 通常已经足够。对于多服务独立生成的标识符、外部任务 ID 或需要跨系统汇聚的数据，可以考虑 UUID。

UUID 不等于访问权限凭证。即使 ID 难以猜测，也必须执行正常的身份认证和数据授权检查。

参考：[PostgreSQL 18 — UUID Type](https://www.postgresql.org/docs/18/datatype-uuid.html)、[Identity Columns](https://www.postgresql.org/docs/18/ddl-identity-columns.html)。

### 4.8 JSON 与 JSONB

PostgreSQL 支持两种主要 JSON 数据类型：`json` 和 `jsonb`。

例如，一条 Agent 工具调用的参数可以表示为：

```json
{
  "device_id": "CNC-001",
  "sensor": "vibration",
  "duration_seconds": 60
}
```

两种类型的区别如下。

| 比较维度 | json | jsonb |
|---|---|---|
| 内部表示 | JSON 文本 | 解析后的二进制结构 |
| 输入格式保留 | 保留原始空白、键顺序等 | 不保留原始文本格式 |
| 重复对象键 | 可保留 | 保留最后一个对应值 |
| 查询处理 | 通常需要重新解析 | 可以直接处理内部结构 |
| GIN 索引 | 不直接支持相同的 JSONB 索引能力 | 支持 |
| 常见用途 | 需要保留原始 JSON 文本 | 需要查询和分析的半结构化数据 |

对于 AI 应用中的模型配置、工具调用参数、文档元数据及结构化模型输出，通常优先考虑 `jsonb`。

```sql
CREATE TABLE tool_calls (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tool_name text NOT NULL,
    arguments jsonb NOT NULL,
    result jsonb,
    created_at timestamptz NOT NULL DEFAULT now()
);
```

JSONB 提供了专门的访问和查询操作符。

| 操作符 | 含义 |
|---|---|
| `->` | 获取 JSON 字段或数组元素 |
| `->>` | 获取字段对应的文本值 |
| `#>` | 按路径获取 JSON 数据 |
| `#>>` | 按路径获取文本 |
| `@>` | 判断 JSONB 是否包含指定结构 |
| `?` | 判断顶层键或相应字符串元素是否存在 |

例如：

```sql
SELECT *
FROM tool_calls
WHERE arguments->>'device_id' = 'CNC-001';
```

也可以使用 JSONB 包含操作符：

```sql
SELECT *
FROM tool_calls
WHERE arguments @> '{"device_id": "CNC-001"}';
```

还需要区分 SQL 的 `NULL`、JSON 的 `null` 以及 JSON 字段不存在这三种情况。它们在存储、访问和业务含义上并不完全相同。

### 4.9 关系字段与 JSONB 如何选择

JSONB 的灵活性不意味着所有字段都应该放入 JSONB。

假设设计一个模型调用记录表：

```text
model_invocations
├── id
├── user_id
├── model_name
├── input_tokens
├── output_tokens
├── cost
├── status
├── created_at
└── metadata (JSONB)
```

其中，`user_id`、`model_name`、`cost` 和 `created_at` 是常用的关联、查询或统计字段，适合使用明确的关系字段。

而不同模型供应商返回的扩展属性，例如推理配置、供应商特有统计信息，则可以保存在 `metadata` 中。

| 业务特征 | 推荐方式 |
|---|---|
| 经常用于 JOIN | 独立关系字段 |
| 需要外键约束 | 独立关系字段 |
| 经常用于排序、筛选及统计 | 优先独立关系字段 |
| 结构稳定且需要强类型约束 | 独立关系字段 |
| 不同供应商返回不同属性 | JSONB |
| 工具调用输入结构动态变化 | JSONB |
| 扩展配置及低频元数据 | JSONB |

**合理的建模方式通常是稳定的核心关系字段与灵活的 JSONB 扩展字段相结合。**

JSONB 保证数据符合 JSON 类型要求，但不自动保证每一个业务字段具有正确的类型、取值和必填约束，必要时仍需增加数据库约束和应用层验证。

参考：[PostgreSQL 18 — JSON Types](https://www.postgresql.org/docs/18/datatype-json.html)。

### 4.10 数组、枚举与范围类型

PostgreSQL 原生支持数组，例如：

```sql
tags text[]
```

它适合保存简单的同类型值集合。但如果标签本身具有独立属性、权限、生命周期和复杂关联，则应按照 DB-01 中的多对多建模方法设计关联表。

枚举类型可以约束字段只能采用预定义状态：

```sql
CREATE TYPE task_status AS ENUM (
    'pending',
    'running',
    'completed',
    'failed'
);
```

枚举适合稳定的状态集合。如果业务状态经常调整，使用文本与 `CHECK` 约束，或者独立状态表，通常更灵活。

范围类型则可以直接表示连续或离散区间，例如：

```sql
maintenance_period tstzrange
```

它适用于设备维护时间段、预约时间段和资源占用区间，并支持范围重叠等专用操作。配合合适的 GiST 索引和排斥约束，还能够实现某些防止时间区间重叠的业务规则。

### 4.11 数据类型选型原则

数据类型的设计应当体现业务语义，而不只是能够保存某个值。

| 数据 | 推荐类型 |
|---|---|
| 消息 ID | `bigint` 或 `uuid` |
| 聊天内容 | `text` |
| 模型调用费用 | `numeric` |
| Token 数量 | `integer` 或 `bigint` |
| 传感器测量值 | `double precision` |
| 文档元数据 | `jsonb` |
| 工具调用参数 | `jsonb` |
| 数据创建时间 | `timestamptz` |
| 是否启用 | `boolean` |
| 设备维修时间段 | `tstzrange` |

好的数据建模既要保证数据正确性，又要为后续查询、索引和演进提供合理基础。

## 5. PostgreSQL 的数据存储原理

### 5.1 从逻辑表到物理存储

在 SQL 中，我们看到的是由行和列组成的逻辑表。

但在实际存储过程中，PostgreSQL 需要将这些数据转换为能够被操作系统、内存和磁盘处理的物理结构。

PostgreSQL 普通表默认采用堆表（Heap Table）存储方式。这里的 Heap 指记录不必按照主键顺序排列的存储结构，而不是 CS-05 中用于优先队列的堆数据结构。

数据的物理组织可以简化为：

![逻辑数据表、数据页与物理元组之间的关系](assets/02-postgresql/04-heap-storage.svg)

*图 4　逻辑数据表、数据页与物理元组之间的关系。*

| 概念 | 含义 |
|---|---|
| Relation | 数据库内部的关系对象，例如表和索引 |
| Page | 数据存储与缓冲管理的基本单位 |
| Tuple | 堆表中的物理元组，通常对应某一行的一个版本 |
| Heap | 普通表的数据存储区域 |
| Index | 独立于堆表的辅助访问结构 |

PostgreSQL 的默认数据页大小为 8 KiB，即 8192 字节。实际页大小可以在编译 PostgreSQL 时配置，但不能在普通查询中随意改变。

### 5.2 数据页的内部结构

PostgreSQL 的数据页不仅存放业务字段，还需要保存页级管理信息、元组定位信息等内容。

![PostgreSQL 普通堆表数据页的简化结构](assets/02-postgresql/05-page-layout.svg)

*图 5　PostgreSQL 普通堆表数据页的简化结构。*

页头保存页级管理信息，Item Identifiers 保存元组在页内的位置和长度等信息，实际元组则保存事务相关元数据与业务字段。

PostgreSQL 使用 TID（Tuple Identifier，元组标识符）定位物理元组，主要由页编号和页内项目编号组成。

通过系统列 `ctid` 可以观察当前行版本的物理位置：

```sql
SELECT ctid, id
FROM messages;
```

可能得到类似 `(42,7)` 的值，表示第 42 号块中的第 7 个项目位置。

`ctid` 并不是稳定的业务标识符。行被更新或表被重写后，物理位置可能发生变化，因此不能使用 `ctid` 代替主键。

参考：[PostgreSQL 18 — Database Page Layout](https://www.postgresql.org/docs/18/storage-page-layout.html)。

### 5.3 TOAST：如何存储大型字段

8 KiB 的默认数据页显然无法直接容纳任意长度的文本、JSON 或二进制字段。

PostgreSQL 使用 TOAST（The Oversized-Attribute Storage Technique，超大属性存储技术）解决这一问题。

对于较大的可变长度字段，数据库可以根据其存储策略：

- 对字段进行压缩。
- 将大型字段拆分并保存在独立的 TOAST 表中。
- 在原始元组中保存相应的引用信息。

这一过程对 SQL 使用者通常是透明的。

```text
messages 堆表
┌─────────────────────────────────────┐
│ id │ role │ content 的 TOAST 引用   │
└─────────────────────┬───────────────┘
                      │
                      ▼
TOAST 表
┌─────────────────────────────────────┐
│ 数据块 1 │ 数据块 2 │ 数据块 3 ...  │
└─────────────────────────────────────┘
```

TOAST 使 PostgreSQL 能够存储较长的聊天内容、知识库文本和 JSONB 数据，而不要求所有字段都完整保存在主表的同一个数据页中。

不过，大型字段仍可能带来额外 I/O、解压和网络传输成本。因此，在只需要消息 ID、时间和状态的列表查询中，不应无条件读取完整的消息正文和工具结果。

参考：[PostgreSQL 18 — TOAST](https://www.postgresql.org/docs/18/storage-toast.html)。

### 5.4 Free Space Map 与 Visibility Map

PostgreSQL 为数据存储维护辅助信息。

| 结构 | 全称 | 主要作用 |
|---|---|---|
| FSM | Free Space Map | 记录数据页等位置的可用空间 |
| VM | Visibility Map | 记录堆页是否对所有相关事务可见，以及是否全部冻结 |

FSM 可以帮助 PostgreSQL 在插入新元组时寻找具有足够剩余空间的数据页，而不必每次遍历整张表。

VM 则主要服务于 VACUUM 和 Index Only Scan。例如，当某个堆页被标记为 all-visible 时，符合条件的仅索引扫描可以跳过针对该页的元组可见性检查。

### 5.5 Shared Buffers 与数据库缓冲区

磁盘访问的成本通常高于内存访问。为了减少重复的存储访问，PostgreSQL 使用 Shared Buffers（共享缓冲区）保存数据页和索引页。

![数据库数据页的典型读取路径](assets/02-postgresql/06-buffer-read.svg)

*图 6　数据库数据页的典型读取路径。数据库缓冲区未命中不一定意味着发生了物理磁盘读取。*

当数据库读取数据页时，如果该页已经存在于 Shared Buffers 中，就可以直接使用缓冲区中的内容；否则需要通过底层 I/O 路径读取数据。

PostgreSQL 通常还会利用操作系统的文件页缓存，因此数据库缓冲区与操作系统缓存共同影响读取性能。

### 5.6 脏页与数据写入

当事务修改缓冲区中的数据页，而修改尚未同步到数据文件时，该页称为脏页（Dirty Page）。

数据库并不需要在每条 UPDATE 语句完成时立即将对应数据页同步写入磁盘。它可以暂时保留脏页，由后端进程或后台维护机制在适当时机写出。

但是，延迟写出数据页不能以牺牲数据可靠性为代价。PostgreSQL 通过后文介绍的 WAL 机制保证日志与数据页的持久化顺序。

---

## 6. 数据库索引原理

### 6.1 为什么需要索引

假设 `messages` 表中保存了大量聊天消息，需要根据消息 ID 查找某条记录。

```sql
SELECT *
FROM messages
WHERE id = 100001;
```

如果数据库没有可以使用的索引，就可能需要遍历数据表中的所有数据页，并检查其中的记录。

索引（Index）是一种辅助数据结构，它通过预先组织字段值与数据位置之间的映射关系，减少查询需要访问的数据范围。

可以将索引类比为书籍目录：目录不需要重新保存整本书，却能够帮助读者快速定位内容。

索引能够改善查询效率，但它本身也需要存储空间，并且在数据写入、更新和删除时产生维护成本。

### 6.2 B-Tree 索引

B-Tree 是 PostgreSQL 默认的索引访问方法，也是关系数据库最常用的索引之一。

关于 B 树和 B+ 树的基本数据结构，可参考 [CS-05《数据结构》](../01-foundations/05-data-structures.md) 第 9.11 节。

PostgreSQL 的 B-Tree 索引采用多层平衡树结构，具有类似 B+ 树的组织方式。内部页用于导航，叶子页保存索引键及对应的堆元组定位信息等数据。

![B-Tree 索引定位过程](assets/02-postgresql/07-btree-index.svg)

*图 7　B-Tree 索引定位过程。堆表记录不需要按照索引键顺序存储；图中省略了真实索引页的部分内部细节。*

B-Tree 适合以下类型的查询：

```sql
WHERE id = 100
WHERE created_at >= '2026-01-01'
WHERE score BETWEEN 60 AND 100
ORDER BY created_at
```

在满足相应操作符和排序条件的情况下，B-Tree 可以支持等值查询、范围查询和有序结果读取。

### 6.3 为什么数据库索引采用多路树

普通二叉搜索树的每个节点最多具有两个子节点，而数据库中的多路平衡树可以在一个索引页中保存较多的键和子页指针。

假设索引树的有效分支因子为 $b$，需要索引的数据规模为 $N$，在简化的平衡树模型中，树的高度数量级为：

$$
h=O(\log_b N)
$$

由于一个索引页可以组织多个分支，树通常不需要很深就可以覆盖大量记录。

这对于数据库具有重要意义：数据库不只关心比较次数，还关心需要读取多少个数据页，以及这些数据页是否已经位于缓冲区中。

B-Tree 查找单个索引键的时间复杂度通常可以表示为 $O(\log N)$，但这不代表所有索引查询都能在对数时间内完成。如果范围查询返回 $K$ 条记录，还必须读取和处理这些记录。

简化分析可以写为：

$$
O(\log N+K)
$$

实际开销还取决于堆表访问、缓存命中、数据分布、MVCC 可见性等因素。

### 6.4 Hash 索引

Hash 索引通过哈希函数将索引键映射到相应的桶。

```sql
CREATE INDEX idx_users_email_hash
ON users USING hash (email);
```

Hash 索引主要支持等值查询，例如：

```sql
WHERE email = 'user@example.com'
```

它不支持 B-Tree 的一般范围扫描和有序结果读取。

Hash 索引的理论查找特性并不意味着它在真实 PostgreSQL 工作负载中必然比 B-Tree 更快。对于大多数普通业务查询，B-Tree 具有更加全面的适用性，因此应作为默认考虑的索引类型。

### 6.5 GIN 索引

GIN（Generalized Inverted Index，通用倒排索引）适合一个数据项内部包含多个可检索元素的场景。

例如：

| 文档 ID | tags |
|---|---|
| 1 | Python、RAG |
| 2 | PostgreSQL、RAG |
| 3 | Python、Agent |

GIN 可以按照元素建立反向映射：

| 元素 | 对应记录 |
|---|---|
| Python | 1、3 |
| PostgreSQL | 2 |
| RAG | 1、2 |
| Agent | 3 |

这种组织方式适用于数组包含查询、JSONB 包含查询和全文搜索等场景。

例如，为前文的工具调用参数建立 GIN 索引：

```sql
CREATE INDEX idx_tool_calls_arguments
ON tool_calls USING gin (arguments);
```

对应查询：

```sql
SELECT *
FROM tool_calls
WHERE arguments @> '{"device_id": "CNC-001"}';
```

GIN 能够显著改善某些包含或存在性查询，但其结构可能需要为单条记录维护多个索引项，因此写入和索引维护成本需要特别关注。

JSONB 常见的 GIN 操作符类包括：

| 操作符类 | 特点 |
|---|---|
| `jsonb_ops` | 默认方式，支持较丰富的查询操作符 |
| `jsonb_path_ops` | 支持的操作符范围较窄，对某些包含和 JSON 路径查询具有更高效率及更小索引体积的可能性 |

操作符类（Operator Class）定义一种数据类型如何通过特定索引访问方法支持相应的比较与检索操作。

因此，索引选型不能只看字段的数据类型，还需要看实际查询使用了什么操作符。

### 6.6 GiST 与 SP-GiST 索引

GiST（Generalized Search Tree，通用搜索树）并不是只对应一种固定的经典树算法，而是一套可扩展的索引框架。

它适用于需要按照特定关系组织和检索数据的场景，例如：

- 几何数据与空间查询。
- 时间范围重叠查询。
- 某些距离或近邻查询。
- 排斥约束所需要的索引支持。

SP-GiST（Space-Partitioned Generalized Search Tree，空间划分通用搜索树）则适合能够按照空间或键值结构进行划分的数据。

它可以支持某些 Trie、四叉树和 k-d 树式的索引组织方式。

普通 AI 应用中的用户、消息、任务和调用记录通常不需要优先学习这些索引的底层实现，但在工业空间数据、设备位置和特殊范围查询中，它们可能具有价值。

### 6.7 BRIN 索引

BRIN（Block Range Index，块范围索引）通过记录一组连续数据块的摘要信息来减少需要访问的数据范围。

假设设备采集记录大致按照时间顺序追加：

![BRIN 的块范围摘要与数据块筛选机制](assets/02-postgresql/08-brin-index.svg)

*图 8　BRIN 的块范围摘要与数据块筛选机制。实际访问的候选块仍需检查其中的记录。*

例如，为大型工业传感器历史表建立索引：

```sql
CREATE INDEX idx_sensor_readings_time
ON sensor_readings USING brin (recorded_at);
```

BRIN 通常具有较小的索引体积，尤其适用于超大型、按时间或其他具有物理相关性的字段追加的数据表。

其关键条件不是单纯的数据量大，而是索引字段值与数据的物理存储顺序存在较强相关性。如果数据随机分布，块范围摘要可能无法有效排除大量数据块。

### 6.8 PostgreSQL 索引类型总结

| 索引类型 | 核心机制 | 典型用途 |
|---|---|---|
| B-Tree | 多层平衡树 | 等值、范围、排序、主键 |
| Hash | 哈希桶 | 等值查询 |
| GIN | 倒排组织 | JSONB、数组、全文检索 |
| GiST | 通用搜索树框架 | 几何、范围及特殊查询 |
| SP-GiST | 空间划分框架 | 特殊空间或键值划分 |
| BRIN | 数据块范围摘要 | 超大型有序或相关性较强的数据 |

索引的适用性取决于查询条件、数据分布、写入频率、存储布局以及索引所支持的操作符。

参考：[PostgreSQL 18 — Index Types](https://www.postgresql.org/docs/18/indexes-types.html)。

## 7. 索引设计与工程应用

### 7.1 单列索引与多列索引

单列索引：

```sql
CREATE INDEX idx_messages_conversation
ON messages (conversation_id);
```

多列索引（Multicolumn Index），也常称复合索引：

```sql
CREATE INDEX idx_messages_conversation_time
ON messages (conversation_id, created_at);
```

多列 B-Tree 索引按照索引列的组合顺序组织数据。它不是将两个独立索引简单地放在一起。

假设索引为 `(conversation_id, created_at)`：

| conversation_id | created_at |
|---:|---|
| 10 | 08:00 |
| 10 | 09:00 |
| 10 | 10:00 |
| 20 | 08:30 |
| 20 | 09:30 |

首先按照 `conversation_id` 排序，再在相同 `conversation_id` 内按照 `created_at` 排序。

因此，下面的查询非常适合使用该索引：

```sql
SELECT *
FROM messages
WHERE conversation_id = 10
  AND created_at >= '2026-11-01T00:00:00Z'
ORDER BY created_at;
```

### 7.2 最左前缀原则

多列 B-Tree 索引通常在查询条件能够约束前导列时具有更高效率，这一特性经常被概括为最左前缀原则。

假设存在：

```sql
CREATE INDEX idx_abc
ON example_table (a, b, c);
```

| 查询条件 | 一般适用性 |
|---|---|
| `a = 1` | 较好 |
| `a = 1 AND b = 2` | 较好 |
| `a = 1 AND b = 2 AND c = 3` | 较好 |
| `a = 1 AND b >= 2 AND c = 3` | 可以利用，具体扫描范围取决于条件 |
| `b = 2` | 可能效率较低 |
| `c = 3` | 可能效率较低 |

通常，前导列的等值条件，加上第一个没有等值约束的列上的范围条件，能够限制需要扫描的索引范围。后续列条件还可以在索引层过滤记录，但不一定能进一步缩小连续扫描范围。

需要特别注意 PostgreSQL 18 中的 B-Tree Skip Scan（跳跃扫描）优化。当缺少前导列查询条件，但其不同取值较少等条件成立时，优化器可能通过多次索引搜索有效利用后续列条件。

因此，**最左前缀原则是多列索引设计的重要规律，而不是“没有最左列就绝对不能使用索引”的硬性规则。**

参考：[PostgreSQL 18 — Multicolumn Indexes](https://www.postgresql.org/docs/18/indexes-multicolumn.html)。

### 7.3 如何确定复合索引的字段顺序

索引字段顺序应该根据常见查询模式确定，而不是简单地把所有字段按照基数从高到低排列。

假设 AI 对话系统最常用的查询为：

```sql
SELECT id, role, content, created_at
FROM messages
WHERE conversation_id = 42
ORDER BY created_at DESC, id DESC
LIMIT 50;
```

可以考虑：

```sql
CREATE INDEX idx_messages_history
ON messages (
    conversation_id,
    created_at DESC,
    id DESC
);
```

该索引可以同时帮助：

- 定位目标会话。
- 按时间读取最新消息。
- 利用 ID 作为相同时间戳下的排序补充条件。
- 在适合的执行计划中减少额外排序工作。

其中，字段顺序来自真实的查询模式：先根据会话 ID 筛选，再根据时间和 ID 排序。

### 7.4 唯一索引

唯一索引（Unique Index）能够约束索引键值的唯一性。

```sql
CREATE UNIQUE INDEX idx_users_email_unique
ON users (email);
```

PostgreSQL 通常通过自动创建唯一 B-Tree 索引实现主键和唯一约束，因此已经定义为主键或唯一约束的字段，一般不需要再手动创建一个完全相同的索引。

另一方面，**定义外键并不会自动为引用方字段创建索引。**

例如：

```sql
conversation_id bigint REFERENCES conversations(id)
```

如果经常按照 `conversation_id` 查询消息，或者需要高效处理被引用记录的删除和更新检查，则通常应根据工作负载为引用方字段设计合适的索引。

### 7.5 表达式索引

表达式索引（Expression Index）保存由字段经过表达式计算得到的结果。

例如，经常按照忽略大小写的邮箱进行查询：

```sql
SELECT *
FROM users
WHERE lower(email) = 'user@example.com';
```

可以建立：

```sql
CREATE INDEX idx_users_lower_email
ON users (lower(email));
```

类似地，经常查询 JSONB 内的某个确定字段时：

```sql
CREATE INDEX idx_tool_calls_device_id
ON tool_calls ((arguments->>'device_id'));
```

这可能比为整个 JSONB 对象创建 GIN 索引更直接地服务于该字段的等值查询。

索引表达式所使用的函数和操作符必须满足 PostgreSQL 对不可变性等方面的要求。

### 7.6 部分索引

部分索引（Partial Index）只为满足特定条件的记录建立索引。

例如，Agent 任务表中大量任务已经完成，只有少量任务处于待执行状态。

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

![部分索引仅覆盖满足谓词的记录](assets/02-postgresql/09-partial-index.svg)

*图 9　部分索引仅覆盖满足谓词的记录。*

如果查询的条件能够被优化器证明满足部分索引的谓词，就有可能使用该索引。

参数化查询在生成通用执行计划时，可能因为无法证明参数必然满足索引谓词而无法使用部分索引，具体应通过执行计划验证。

部分索引适用于具有明确、相对稳定筛选条件的高频查询，例如：

- 尚未处理的任务。
- 未删除的业务记录。
- 当前有效的配置。
- 状态为异常的少量记录。

参考：[PostgreSQL 18 — Partial Indexes](https://www.postgresql.org/docs/18/indexes-partial.html)。

### 7.7 覆盖索引与 Index Only Scan

假设某个消息列表页面只需要读取：

```sql
SELECT id, role, created_at
FROM messages
WHERE conversation_id = 42
ORDER BY created_at DESC, id DESC
LIMIT 50;
```

可以考虑创建包含全部必要字段的索引：

```sql
CREATE INDEX idx_messages_covering
ON messages (
    conversation_id,
    created_at DESC,
    id DESC
)
INCLUDE (role);
```

`INCLUDE` 中的字段作为附加数据保存在索引中，但不是该索引用于搜索和排序的键列。

如果查询所需的信息可以从索引中取得，并且满足索引访问方法和 MVCC 可见性条件，PostgreSQL 就可能执行 Index Only Scan（仅索引扫描）。

但需要注意，PostgreSQL 的普通索引并不完整保存每个堆元组的事务可见性信息。

因此，即使所有查询字段都位于索引中，数据库也可能需要访问堆表检查记录是否对当前事务可见。Visibility Map 的 all-visible 标记可以帮助避免这部分访问。

覆盖索引是索引设计方式，Index Only Scan 是数据库可能选择的执行方式，两者不是同一个概念。

参考：[PostgreSQL 18 — Index-Only Scans and Covering Indexes](https://www.postgresql.org/docs/18/indexes-index-only-scans.html)。

### 7.8 多个独立索引与 Bitmap Scan

假设已经建立：

```sql
CREATE INDEX idx_tasks_status
ON agent_tasks (status);

CREATE INDEX idx_tasks_created
ON agent_tasks (created_at);
```

对于同时包含状态和时间条件的查询，PostgreSQL 有时可以分别利用两个索引得到候选记录位置，再进行位图的 AND 或 OR 运算。

相关执行计划可能包含：

```text
Bitmap Heap Scan
  -> BitmapAnd
       -> Bitmap Index Scan
       -> Bitmap Index Scan
```

Bitmap Scan 可以按照数据块组织堆表访问，减少大量分散的随机访问。

不过，多个独立索引的组合并不一定能够替代一个针对固定查询模式设计的复合索引，尤其是同时要求排序和 LIMIT 的场景。

### 7.9 索引为什么没有被使用

已经建立索引，并不意味着查询一定会使用它。

常见原因包括：

| 原因 | 说明 |
|---|---|
| 数据表很小 | 直接扫描可能更便宜 |
| 返回的数据比例很高 | 通过索引逐行定位可能成本更高 |
| 索引列顺序不匹配 | 无法有效缩小扫描范围 |
| 查询使用函数或转换 | 普通列索引可能不匹配表达式 |
| 查询操作符不受支持 | 索引访问方法与操作不匹配 |
| 模糊匹配方式不合适 | 普通 B-Tree 通常不适合前置通配符查询 |
| 统计信息过时 | 优化器可能错误估计结果数量 |
| 隐式类型转换 | 某些转换使索引条件无法有效使用 |

例如：

```sql
WHERE date(created_at) = DATE '2026-11-30'
```

直接对 `created_at` 进行函数转换，可能无法有效利用普通时间索引。

如果目标是查询 UTC 时间中的某一天，可以将条件改写为范围查询：

```sql
WHERE created_at >= TIMESTAMPTZ '2026-11-30 00:00:00+00'
  AND created_at <  TIMESTAMPTZ '2026-12-01 00:00:00+00'
```

对于其他业务时区，需要先确定相应当地日期的起止时间点。

这种将查询条件表达为索引能够直接利用的形式的思想，常称为 SARGability（Search Argument Ability，可索引搜索条件能力）。

### 7.10 索引的成本

索引不是越多越好。

创建索引会带来以下成本：

| 成本 | 影响 |
|---|---|
| 存储空间 | 需要额外的数据文件 |
| 写入成本 | INSERT、UPDATE、DELETE 可能需要维护索引 |
| 内存压力 | 索引页与数据页竞争缓冲空间 |
| WAL 开销 | 索引修改可能产生额外日志 |
| 维护成本 | 需要清理无效条目、处理膨胀等问题 |
| DDL 成本 | 创建或重建大型索引可能消耗大量资源 |

在生产数据库中，普通 `CREATE INDEX` 可能阻塞并发写入；`CREATE INDEX CONCURRENTLY` 能够降低建索引对正常写入的阻塞，但需要承担更复杂、通常更耗时的构建过程，并且不能在普通事务块中执行。

应当依据真实查询模式和执行计划决定是否添加索引，而不是为每个字段机械地建立索引。

---

## 8. SQL 查询的执行原理

### 8.1 一条 SQL 的执行过程

在 DB-01 中，我们学习的是 SQL 的逻辑处理顺序。但是，SQL 的逻辑处理顺序不等于数据库内部的实际执行流程。

以查询某个会话中的最新消息为例：

```sql
SELECT id, content
FROM messages
WHERE conversation_id = 42
ORDER BY created_at DESC
LIMIT 20;
```

数据库需要将声明式 SQL 转换为具体的数据访问和计算操作。

![典型 SQL 查询的处理过程](assets/02-postgresql/10-query-path.svg)

*图 10　典型 SQL 查询的处理过程。存储访问是执行器在执行计划期间使用的服务，而不是独立完成后才开始返回结果的阶段。*

| 阶段 | 核心职责 |
|---|---|
| Parser | 解析 SQL 语法并生成语法结构 |
| Analyzer | 解析表、字段、函数、类型等语义 |
| Rewriter | 按照数据库规则进行查询重写 |
| Planner / Optimizer | 搜索和比较候选执行方案 |
| Executor | 按照选定计划执行物理操作 |
| Storage Manager | 提供底层数据访问能力 |

参考：[PostgreSQL 18 — The Path of a Query](https://www.postgresql.org/docs/18/query-path.html)。

### 8.2 查询优化器

查询优化器（Query Optimizer）的核心目标，是在保持查询语义正确的前提下，寻找估算成本较低的执行方案。

例如，对于多表 JOIN，数据库可能考虑：

- 首先扫描哪张表。
- 哪些条件可以提前筛选。
- 是否使用索引。
- 使用哪种连接算法。
- 是否需要排序或哈希结构。
- 是否能够使用并行查询。

不同的执行方案可能产生完全相同的查询结果，但其 CPU、内存、I/O 和执行时间开销存在较大差异。

### 8.3 基于成本的优化

PostgreSQL 使用基于成本的优化（Cost-Based Optimization）。

优化器根据统计信息与成本参数，对不同执行方案进行估算。

为了理解这一思想，可以将查询成本简化为：

$$
C \approx C_{\mathrm{I/O}}+C_{\mathrm{CPU}}+C_{\mathrm{其他}}
$$

这只是概念模型，并不是 PostgreSQL 内部所有执行节点的统一计算公式。

例如，顺序读取大量连续数据页，与通过索引随机读取大量分散数据页，具有不同的估算成本。

常见成本参数包括：

| 参数 | 含义 |
|---|---|
| `seq_page_cost` | 顺序访问一个数据页的估算成本 |
| `random_page_cost` | 非顺序访问一个数据页的估算成本 |
| `cpu_tuple_cost` | 处理一个元组的估算 CPU 成本 |
| `cpu_index_tuple_cost` | 处理索引元组的估算 CPU 成本 |
| `cpu_operator_cost` | 执行操作符或函数等操作的估算成本 |

这些成本通常是相对单位，不等同于毫秒。它们主要用于帮助优化器比较不同执行方案。

### 8.4 基数估计与选择率

基数估计（Cardinality Estimation）是优化器对某个操作预计输出多少行的估计。

选择率（Selectivity）是预计满足某个查询条件的记录所占比例。

如果一张表有 $N$ 条记录，条件选择率为 $s$，则最简单的结果行数估算为：

$$
\widehat{N}_{\mathrm{result}}=N\times s
$$

选择率越小，意味着条件筛选出的记录比例越低，索引通常越有可能发挥作用。

例如，一张表中存在一百万条任务记录：

| 查询条件 | 假设匹配记录 | 选择率 |
|---|---:|---:|
| `id = 100` | 1 | 0.0001% |
| `status = 'pending'` | 1,000 | 0.1% |
| `status = 'completed'` | 950,000 | 95% |

以上为说明机制而假设的数据分布，并非性能测试结果。

同一个状态索引对少量 `pending` 记录和大量 `completed` 记录可能具有完全不同的查询价值。

### 8.5 数据库统计信息

PostgreSQL 通过统计信息估算数据分布。

常用统计信息包括：

- 表的大致记录数量。
- 字段中 NULL 值的比例。
- 不同字段值的数量估计。
- 高频值及相应频率。
- 数据分布直方图。
- 字段值与物理存储顺序之间的相关性。

`ANALYZE` 可以更新查询优化器使用的统计信息：

```sql
ANALYZE messages;
```

也可以通过系统视图查看部分统计信息：

```sql
SELECT attname, null_frac, n_distinct
FROM pg_stats
WHERE schemaname = 'public'
  AND tablename = 'messages';
```

如果多个字段高度相关，分别估算条件选择率可能产生较大误差。

例如，某些 `device_type` 只能出现在特定 `production_line` 中，优化器若不掌握这两个字段之间的关系，就可能错误估算联合筛选条件的结果数量。

PostgreSQL 支持扩展统计信息（Extended Statistics），用于改善某些多列相关性估算：

```sql
CREATE STATISTICS stats_device_line
    (dependencies, ndistinct, mcv)
ON device_type, production_line
FROM devices;

ANALYZE devices;
```

这类统计信息能够帮助特定的基数估算问题，但并不能保证所有复杂查询都获得准确估算。

参考：[PostgreSQL 18 — Statistics Used by the Planner](https://www.postgresql.org/docs/18/planner-stats.html)。

### 8.6 常见的数据扫描方式

| 扫描方式 | 工作原理 | 典型场景 |
|---|---|---|
| Seq Scan | 顺序扫描堆表 | 小表、大比例数据查询 |
| Index Scan | 使用索引定位，再访问堆表 | 少量匹配数据 |
| Index Only Scan | 尽可能直接从索引获得结果 | 查询字段被索引覆盖 |
| Bitmap Heap Scan | 根据位图集中访问候选数据页 | 中等比例的匹配数据 |
| Parallel Seq Scan | 多个执行进程协作扫描 | 符合条件的大型扫描任务 |

不同扫描方式并不存在绝对的性能排名。

顺序扫描对于需要读取大量数据的查询可能比普通 Index Scan 更高效，因为它不必通过索引定位大量分散的堆元组。

### 8.7 JOIN 的物理执行算法

DB-01 中介绍的 INNER JOIN、LEFT JOIN 和 FULL JOIN 描述的是连接语义，即查询应该返回什么结果。

而 Nested Loop、Hash Join 和 Merge Join 描述的是物理执行算法，即数据库如何得到这些结果。

![三种常见物理连接算法的工作机制](assets/02-postgresql/11-join-algorithms.svg)

*图 11　三种常见物理连接算法的工作机制。*

假设两个输入分别有 $N$ 和 $M$ 条记录。

| 算法 | 简化计算特性 | 典型适用条件 |
|---|---|---|
| Nested Loop | 无索引的朴素方式约为 $O(NM)$ | 外表较小、内表有高效访问路径 |
| Hash Join | 理想哈希条件下约为 $O(N+M)$，另计输出 | 较大的等值连接 |
| Merge Join | 已有序时约为 $O(N+M)$，另计输出 | 输入有序或排序成本合理 |

实际复杂度和性能还受到连接输出规模、重复键、内存不足导致的磁盘溢出、索引及缓存等因素影响。

### 8.8 EXPLAIN：查看执行计划

`EXPLAIN` 用于查看 PostgreSQL 为 SQL 选择的执行计划。

```sql
EXPLAIN
SELECT id, content
FROM messages
WHERE conversation_id = 42;
```

执行计划中通常包含以下信息：

| 字段 | 含义 |
|---|---|
| Scan / Join 等节点名称 | 所选择的物理执行操作 |
| `cost` | 估算启动成本与总成本 |
| `rows` | 预计输出行数 |
| `width` | 预计每条输出记录的平均宽度，单位为字节 |
| `Index Cond` | 用于索引访问的条件 |
| `Filter` | 需要进一步检查的过滤条件 |

`EXPLAIN` 展示估算执行计划，通常不会真正执行被解释的查询。

### 8.9 EXPLAIN ANALYZE：分析真实执行过程

如果需要查看实际执行情况，可以使用：

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, role, created_at
FROM messages
WHERE conversation_id = 42
ORDER BY created_at DESC, id DESC
LIMIT 50;
```

假设得到如下形式的计划：

```text
Limit
  -> Index Only Scan using idx_messages_covering
       Index Cond: (conversation_id = 42)
       Heap Fetches: ...
       Buffers: shared hit=... read=...
Planning Time: ...
Execution Time: ...
```

以上为结构示意，省略了取决于实际数据和执行环境的测量值，不是实际运行结果。

执行计划会提供实际时间、行数、循环次数和缓冲区访问情况等信息。

| 字段 | 含义 |
|---|---|
| `actual time` | 执行节点的实际时间信息，单位为毫秒 |
| `actual rows` | 节点实际输出的平均行数 |
| `loops` | 节点被执行的次数 |
| `Rows Removed by Filter` | 被过滤的记录数 |
| `shared hit` | 在共享缓冲区中命中的块访问次数 |
| `shared read` | 需要读入共享缓冲区的块数 |
| `Heap Fetches` | 仅索引扫描中发生的堆表访问次数 |
| `Planning Time` | 计划生成相关时间 |
| `Execution Time` | 执行相关总时间 |

当节点执行多次时，实际行数和时间通常以单次循环的平均值展示，需要结合 `loops` 理解总工作量。

`shared read` 并不一定意味着物理磁盘读取，因为数据仍可能位于操作系统文件页缓存中。

还需要特别注意，**EXPLAIN ANALYZE 会真正执行 SQL。** 如果用于 UPDATE、INSERT 或 DELETE，就可能真实修改数据。即使在事务回滚保护下进行分析，也仍需注意序列分配及外部副作用等不能简单撤销的行为。

### 8.10 如何阅读执行计划

阅读执行计划时，应按照树形结构理解各节点如何产生和消费数据，而不是只看最上方的执行时间。

可以按照以下思路分析：

1. 查看扫描方式是否与预期数据规模匹配。
2. 比较估算行数和实际行数是否存在较大差异。
3. 查看哪些节点消耗了主要时间和缓冲区访问。
4. 检查是否存在大量过滤、重复扫描或过多循环。
5. 检查排序和哈希操作是否发生磁盘溢出。
6. 判断问题主要来自索引、统计信息、SQL 结构、锁等待还是资源不足。

数据库的优化目标不是让所有查询都使用索引，而是以合理的资源消耗完成正确的数据访问。

参考：[PostgreSQL 18 — Using EXPLAIN](https://www.postgresql.org/docs/18/using-explain.html)。

## 9. 数据库事务与 ACID

### 9.1 什么是事务

事务（Transaction）是数据库中一个逻辑上的工作单元，它可以包含一条或多条 SQL 语句。

假设 AI 应用需要从用户账户中扣除模型调用额度，并同时创建调用记录。

如果扣除额度成功，但调用记录创建失败，就可能造成业务数据不一致。

因此，这两个数据库操作应当根据业务要求被组织成一个事务。

假设以下示例中的账户与计费记录表已经存在：

```sql
BEGIN;

UPDATE accounts
SET credits = credits - 10
WHERE id = 42;

INSERT INTO billing_records (account_id, amount)
VALUES (42, 10);

COMMIT;
```

如果事务执行过程中发生错误，可以通过 `ROLLBACK` 撤销该事务中尚未提交的数据库修改。

这里的示例主要用于解释事务边界；实际扣费还需要验证余额是否充足，以及 UPDATE 是否确实修改了目标记录。

### 9.2 ACID 四大特性

ACID 是数据库事务的四项核心特性。

| 特性 | 含义 |
|---|---|
| A — Atomicity · 原子性 | 事务中的操作作为整体生效，或者整体撤销。 |
| C — Consistency · 一致性 | 事务应当将数据库从一个满足完整性规则的状态转换到另一个合法状态。 |
| I — Isolation · 隔离性 | 控制并发事务之间的数据可见性与相互影响。 |
| D — Durability · 持久性 | 在相应可靠性配置和故障模型下，已提交的事务结果能够被持久保存。 |

### 9.3 原子性（Atomicity）

原子性强调事务的不可分割性。

假设一次账户转账包含两个操作：

```text
账户 A 扣除 100
账户 B 增加 100
```

如果第一个操作完成后，第二个操作失败，那么事务不能只保留第一个操作的业务结果。

![事务提交与回滚的原子性语义](assets/02-postgresql/12-atomicity.svg)

*图 12　事务提交与回滚的原子性语义。*

需要注意，原子性主要针对数据库事务所管理的操作。并非所有副作用都能够随数据库事务回滚，例如已经发送的电子邮件、外部 API 请求以及序列值分配。

### 9.4 一致性（Consistency）

一致性强调数据满足数据库约束与业务规则。

例如：

- 主键必须唯一。
- 外键必须引用合法的记录。
- 某些账户余额不能为负数。
- 转账过程中的资金总额应当保持不变。
- 已完成的 Agent 任务应当符合业务状态转换规则。

数据库能够通过主键、外键、唯一约束、CHECK 约束以及其他机制维护声明式完整性规则。

但是，数据库并不知道所有业务规则。复杂业务不变量通常还需要应用程序设计正确的事务逻辑和并发控制方式。

因此，ACID 中的一致性并不表示数据库能够自动保证任意应用业务逻辑正确。

它也不同于分布式系统中讨论的副本一致性，两者关注的问题不同。

### 9.5 隔离性（Isolation）

隔离性用于控制多个事务并发执行时彼此能够观察到哪些数据，以及如何处理相互冲突的操作。

例如，两个 Agent 请求同时扣除同一账户的可用额度，如果没有适当的并发控制，就可能导致额度计算错误。

不同隔离级别提供不同程度的并发执行保证，并具有不同的性能、等待和重试成本。

PostgreSQL 通过 MVCC、数据库锁及 Serializable Snapshot Isolation 等机制提供事务隔离。

### 9.6 持久性（Durability）

持久性强调事务提交后的结果在相应故障模型下不应因数据库进程崩溃或系统重启而丢失。

PostgreSQL 主要通过 WAL、可靠的文件同步机制及崩溃恢复实现本地持久性。

持久性不代表数据在任何情况下都不会丢失。例如，存储设备物理损毁、错误删除、错误配置或禁用关键持久化机制，都可能造成数据损失。

因此，事务持久性、备份以及高可用复制是相关但不同的概念。

### 9.7 事务控制语句

| SQL 语句 | 含义 |
|---|---|
| `BEGIN` | 开始显式事务 |
| `COMMIT` | 提交事务 |
| `ROLLBACK` | 回滚事务 |
| `SAVEPOINT` | 在事务中设置保存点 |
| `ROLLBACK TO SAVEPOINT` | 回滚到指定保存点 |
| `RELEASE SAVEPOINT` | 释放保存点 |
| `SET TRANSACTION` | 设置当前事务的相关属性 |

保存点允许事务撤销部分操作，而不需要回滚整个事务。

```sql
BEGIN;

UPDATE agent_tasks
SET status = 'running'
WHERE id = 100;

SAVEPOINT before_optional_update;

-- 其他允许单独撤销的数据库操作

ROLLBACK TO SAVEPOINT before_optional_update;

COMMIT;
```

对于 PostgreSQL 中普通显式事务，如果某条 SQL 执行失败，事务通常会进入失败状态，后续普通 SQL 不能直接继续执行。

客户端可能收到错误：

```text
SQLSTATE 25P02
current transaction is aborted
```

此时需要回滚事务，或者在已有合适保存点的情况下回滚到保存点。

### 9.8 自动提交与显式事务

没有显式事务块时，PostgreSQL 仍然通过事务执行数据库语句。客户端工具和驱动的自动提交设置则决定是否会在应用层自动开启或保持事务。

| 方式 | 适用场景 |
|---|---|
| 自动提交（Autocommit） | 相互独立的单条数据库操作 |
| 显式事务 | 多个操作需要共同满足一致性要求 |

需要注意，多条 SQL 分别成功，不代表它们共同构成一个原子操作。

---

## 10. 并发事务与隔离级别

### 10.1 为什么并发执行会产生问题

假设一个用户的剩余额度为 100，两个请求分别需要扣除 10 和 20。

如果两个请求先读取余额，在应用程序中分别计算新值，再写回数据库，就可能产生以下问题。

| 执行步骤 | 事务 T1 | 事务 T2 | 数据库余额 |
|---|---|---|---:|
| 1 | 读取 100 | — | 100 |
| 2 | — | 读取 100 | 100 |
| 3 | 计算 100−10 | — | 100 |
| 4 | — | 计算 100−20 | 100 |
| 5 | 写入 90 并提交 | — | 90 |
| 6 | — | 写入 80 并提交 | 80 |

正确结果应当为 70，但最终结果为 80。

这就是典型的丢失更新问题。

### 10.2 常见并发异常

**脏读（Dirty Read）**

事务读取到了另一个尚未提交事务的修改。

例如，T1 修改账户余额后尚未提交，T2 已经读取了新余额。如果 T1 随后回滚，T2 就使用了实际上未生效的数据。

PostgreSQL 不允许这种普通事务脏读，即使声明使用 Read Uncommitted 隔离级别也是如此。

**不可重复读（Non-repeatable Read）**

一个事务中，两次读取同一条记录得到不同结果，原因是另一个事务在两次查询之间提交了修改。

**幻读（Phantom Read）**

一个事务中，两次执行相同的范围或条件查询，符合条件的记录集合发生变化，例如另一个事务插入了满足查询条件的新记录。

**丢失更新（Lost Update）**

两个事务读取同一旧值并分别计算新值，后提交的写入覆盖了前一个事务的修改。

**写偏差（Write Skew）**

两个事务基于各自观察到的数据快照做出看似正确的判断，并修改不同记录，但联合结果违反了跨记录的业务规则。

### 10.3 SQL 标准的事务隔离级别

SQL 标准定义了四种事务隔离级别。

| 隔离级别 | 脏读 | 不可重复读 | 幻读 | 序列化异常 |
|---|---|---|---|---|
| Read Uncommitted | 可能 | 可能 | 可能 | 可能 |
| Read Committed | 不允许 | 可能 | 可能 | 可能 |
| Repeatable Read | 不允许 | 不允许 | 标准允许 | 可能 |
| Serializable | 不允许 | 不允许 | 不允许 | 不允许 |

这张表描述的是 SQL 标准规定的保证，不代表所有数据库的具体实现完全一致。

### 10.4 PostgreSQL 的事务隔离级别

PostgreSQL 18 的实现如下：

| 隔离级别 | PostgreSQL 实际行为 |
|---|---|
| Read Uncommitted | 实际按照 Read Committed 处理 |
| Read Committed | 每条普通查询使用新的语句级快照 |
| Repeatable Read | 使用稳定的事务级快照，不允许普通幻读 |
| Serializable | 在快照隔离基础上检测可能破坏可串行化的并发依赖 |

PostgreSQL 默认隔离级别为 `READ COMMITTED`。

可以通过以下语句查看当前隔离级别：

```sql
SHOW transaction_isolation;
```

也可以在事务中指定：

```sql
BEGIN ISOLATION LEVEL REPEATABLE READ;

-- 执行数据库操作

COMMIT;
```

### 10.5 Read Committed

在 Read Committed（读已提交）隔离级别下，每条普通 SELECT 语句会获得相应的语句级数据快照。

假设某条记录初始余额为 100：

| 时刻 | 事务 T1 | 事务 T2 |
|---|---|---|
| t1 | `BEGIN` | — |
| t2 | 查询余额，得到 100 | — |
| t3 | — | 更新余额为 80 并提交 |
| t4 | 再次查询，得到 80 | — |
| t5 | `COMMIT` | — |

T1 的两次查询读取到了不同的已提交状态。

对于单条普通查询而言，它不会读取其他未提交事务的修改，但同一事务中的后续查询可以观察到新提交的数据。

对于 UPDATE、DELETE 和锁定查询等操作，PostgreSQL 还可能等待并发修改，并按照该隔离级别的规则重新检查目标行是否满足操作条件。因此，不能简单地把所有写入行为理解成只针对语句开始时固定的旧版本进行操作。

Read Committed 适合许多普通业务场景，但应用程序仍需正确处理读—改—写操作和跨记录一致性问题。

### 10.6 Repeatable Read

Repeatable Read（可重复读）为事务提供稳定的数据快照。

在 PostgreSQL 中，事务快照通常在该事务执行第一个需要快照的非事务控制语句时建立，而不是机械地在执行 `BEGIN` 的瞬间建立。

假设仍然存在两个事务：

![Repeatable Read 中的稳定快照](assets/02-postgresql/13-repeatable-read.svg)

*图 13　Repeatable Read 中的稳定快照：T1 两次普通查询仍然看到最初的余额。*

由于 T1 持有稳定快照，所以即使 T2 提交修改，T1 的后续普通查询仍可能读取旧版本。

与 SQL 标准允许的最低保证相比，PostgreSQL 的 Repeatable Read 还阻止普通幻读，其实现属于快照隔离（Snapshot Isolation）。

但快照隔离并不等同于完全可串行化。即使每个事务都读取到稳定且内部一致的数据快照，不同事务的联合行为仍可能违反跨记录业务不变量。

此外，在 Repeatable Read 中，如果尝试修改或锁定一个在事务快照建立后已经被其他事务修改并提交的目标行，可能收到序列化失败错误，需要重试整个事务。

### 10.7 写偏差：为什么快照隔离仍然不够

假设工业生产系统有一条业务规则：同一条生产线至少需要一台备用设备保持可用。

初始状态：

| 备用设备 | 可用状态 |
|---|---|
| A | 可用 |
| B | 可用 |

两个维护事务分别希望将设备 A 和设备 B 设置为不可用。

![Write Skew：两个事务修改不同记录但违反共同业务规则](assets/02-postgresql/14-write-skew.svg)

*图 14　Write Skew：两个事务修改不同记录，但共同破坏跨记录业务规则。*

由于两个事务修改的是不同记录，所以未必产生直接的同行写入冲突。在快照隔离下，两个事务可能同时成功提交。

解决此类问题，可以考虑：

- 使用 Serializable 隔离级别并处理序列化失败。
- 锁定参与业务判断的相关记录。
- 通过额外的统一资源记录，使竞争操作产生明确的锁冲突。
- 在可行时将业务不变量转换为数据库可以直接维护的约束。

关键在于保护整个业务判断，而不只是保护某一条最终被写入的记录。

### 10.8 Serializable

Serializable（可串行化）是 SQL 标准中保证最强的事务隔离级别。

它要求成功提交的并发事务整体效果能够等价于某种逐个执行的串行顺序。

这并不意味着数据库必须禁止事务并发执行。

PostgreSQL 通过 SSI（Serializable Snapshot Isolation，可串行化快照隔离）在快照隔离基础上跟踪事务之间的读写依赖。

当数据库判断某些并发依赖可能造成无法等价于合法串行顺序的执行结果时，可以中止相关事务，并返回序列化失败错误：

```text
SQLSTATE 40001
serialization_failure
```

应用程序需要从头重新执行整个事务，包括重新读取数据和重新进行业务判断，而不是只重复最后一条 UPDATE。

### 10.9 隔离级别的工程选择

| 业务场景 | 常见选择思路 |
|---|---|
| 普通单条查询 | Read Committed |
| 常规 CRUD | Read Committed，结合约束和正确的更新方式 |
| 多次查询需要稳定数据视图 | Repeatable Read |
| 跨记录复杂一致性判断 | Serializable 或经过验证的显式加锁方案 |
| 长时间只读分析 | 按快照一致性要求选择，并控制事务持续时间 |

隔离级别越高，不一定意味着整体性能越差；隔离级别越低，也不一定意味着性能越好。应根据业务正确性、竞争程度、锁等待和事务重试成本进行判断。

参考：[PostgreSQL 18 — Transaction Isolation](https://www.postgresql.org/docs/18/transaction-iso.html)。

---

## 11. MVCC：多版本并发控制

### 11.1 为什么需要 MVCC

MVCC（Multi-Version Concurrency Control，多版本并发控制）是 PostgreSQL 并发控制的核心机制。

假设：

- 事务 T1 正在读取某条消息。
- 事务 T2 同时需要修改该消息。

如果数据库始终只保存一个数据版本，那么为了防止读取过程中数据发生不一致变化，可能需要通过相互阻塞的锁控制读写。

MVCC 的基本思想是：**保留多个数据版本，并根据事务快照判断当前事务能够看到哪个版本。**

这样，在普通数据访问场景中，读事务可以读取符合其快照的数据版本，而写事务可以创建新版本，从而降低读写之间的阻塞。

### 11.2 PostgreSQL 的行版本

PostgreSQL 普通堆表中的 UPDATE 通常不会直接覆盖原始行版本，而是创建一个新的物理元组版本。

例如：

```sql
UPDATE agent_tasks
SET status = 'completed'
WHERE id = 100;
```

从逻辑层看，任务仍然是同一个任务。

从物理层看，数据库可能同时存在：

| 物理版本 | id | status |
|---|---:|---|
| 旧版本 | 100 | running |
| 新版本 | 100 | completed |

这些版本不会都作为普通查询结果返回。PostgreSQL 会判断每个版本对于当前事务是否可见。

![PostgreSQL 的行版本及不同事务快照的可见性](assets/02-postgresql/15-mvcc-versions.svg)

*图 15　PostgreSQL 的行版本及不同事务快照的可见性示意。*

### 11.3 事务 ID 与系统列

PostgreSQL 通过事务标识和元组头中的相关信息辅助判断版本的可见性。

| 概念 | 含义 |
|---|---|
| XID | Transaction ID，事务标识符 |
| `xmin` | 创建该元组版本的事务标识 |
| `xmax` | 与删除、更新或行锁等操作有关的事务标识信息 |
| `ctid` | 当前物理元组的位置 |
| Snapshot | 描述事务可以观察哪些事务效果的快照 |

可以通过系统列观察部分元组元数据：

```sql
SELECT
    xmin,
    xmax,
    ctid,
    id,
    status
FROM agent_tasks
WHERE id = 100;
```

需要注意，实际 `xmax` 还可能包含行锁或 MultiXact 相关信息，不应将它简单地理解成一个明确的“删除时间”。

同样，事务 ID 也不是普通业务时间戳，不能仅通过比较事务 ID 的数值大小判断所有事务的提交顺序和元组可见性。

### 11.4 数据快照

数据快照（Snapshot）不是每个事务都复制一份完整数据库。

它是用于判断事务版本可见性的一组信息与规则。

概念上，一个 PostgreSQL 快照需要考虑：

- 在快照建立前已经完成的事务。
- 快照建立时尚在执行的事务。
- 快照建立后产生的其他事务。
- 当前事务自己的修改。
- 创建和删除元组版本的事务状态。

数据库结合快照及事务提交、回滚等状态判断一个元组版本是否能够被当前操作读取。

### 11.5 INSERT、UPDATE 和 DELETE 的版本行为

| 操作 | 简化的 MVCC 行为 |
|---|---|
| INSERT | 创建新元组版本 |
| UPDATE | 创建新版本，并标记旧版本受到更新 |
| DELETE | 标记目标版本受到删除，不一定立即移除物理数据 |
| SELECT | 根据快照选择可见版本 |

因此，执行 DELETE 后，表文件不一定立即缩小；执行 UPDATE 后，数据库也可能占用额外的物理存储空间。

这正是 PostgreSQL 需要 VACUUM 机制的重要原因。

### 11.6 MVCC 与事务隔离级别的关系

MVCC 提供多个版本的存储和可见性机制，而隔离级别决定事务如何使用这些版本及如何处理并发冲突。

| 隔离级别 | 快照使用方式 |
|---|---|
| Read Committed | 每条普通查询获得相应的新快照 |
| Repeatable Read | 事务保持稳定快照 |
| Serializable | 稳定快照，并额外检查可能产生序列化异常的依赖 |

因此，MVCC 本身不能直接等同于某个具体隔离级别。

### 11.7 MVCC 是否完全不需要锁

不是。

MVCC 主要减少普通读写之间的冲突，但以下场景仍可能发生锁等待：

- 多个事务同时修改同一行。
- 执行 `SELECT FOR UPDATE` 等锁定查询。
- 数据库表结构修改与其他数据访问冲突。
- 唯一性约束检查与并发插入冲突。
- 其他需要显式资源互斥的操作。

因此，PostgreSQL 的并发控制是多版本机制、事务隔离和锁管理共同作用的结果。

### 11.8 HOT Update

普通 UPDATE 创建新的元组版本时，可能还需要产生相应的索引条目。

PostgreSQL 提供 HOT（Heap-Only Tuple）优化，在满足条件时减少更新带来的索引维护工作。

通常需要满足：

- 没有修改被普通非摘要型索引引用的字段。
- 旧版本所在的数据页有足够空间保存新版本。

在符合 HOT 条件时，可以通过页内的版本关联减少新增普通索引条目的需要。PostgreSQL 18 中 BRIN 这类摘要索引具有特殊处理规则。

这也是给频繁变化但不参与查询的字段添加索引需要谨慎的原因之一：它不仅增加直接索引维护成本，还可能影响 HOT 优化的适用性。

参考：[PostgreSQL 18 — MVCC Introduction](https://www.postgresql.org/docs/18/mvcc-intro.html)、[Heap-Only Tuples](https://www.postgresql.org/docs/18/storage-hot.html)。

---

## 12. PostgreSQL 锁与并发控制

### 12.1 为什么还需要锁

数据库锁（Lock）用于控制多个事务对共享资源的访问，避免相互冲突的操作破坏数据或数据库内部结构。

关于锁、互斥和死锁的一般原理，可参考 [CS-02《操作系统原理》](../01-foundations/02-operating-systems.md)。

PostgreSQL 中的锁包括多个层次。

| 锁类别 | 主要作用 |
|---|---|
| 表级锁 | 控制事务对整个关系对象的操作兼容性 |
| 行级锁 | 控制事务对特定行的修改与锁定 |
| 页级及内部轻量锁 | 保护数据库内部的数据结构和短期操作 |
| Advisory Lock | 由应用定义用途的协作锁 |
| Predicate Lock | 在 Serializable 隔离中跟踪相应的读取依赖 |

这些锁的生命周期、冲突规则和作用并不完全相同。

### 12.2 表级锁

PostgreSQL 的很多 SQL 操作都会自动获取适当的表级锁。

例如：

| 操作 | 典型表级锁模式 |
|---|---|
| 普通 SELECT | `ACCESS SHARE` |
| `SELECT FOR UPDATE` | `ROW SHARE` |
| INSERT、UPDATE、DELETE | `ROW EXCLUSIVE` |
| 普通 VACUUM | `SHARE UPDATE EXCLUSIVE` |
| 普通 CREATE INDEX | `SHARE` |
| DROP TABLE、TRUNCATE 及部分 ALTER TABLE | `ACCESS EXCLUSIVE` |

虽然某些名称包含 ROW，但这里列出的仍然是表级锁模式。

其中 `ACCESS EXCLUSIVE` 是限制最强的表级锁模式，与所有其他表级锁模式冲突，因此可以阻塞普通 SELECT。

这意味着在业务高峰期间执行某些 DDL 操作可能不仅影响写入，还会影响正常查询。

### 12.3 行级锁

行级锁主要用于协调针对同一行的并发修改或锁定操作。

PostgreSQL 支持四种显式行锁定模式：

| 锁模式 | 主要作用 |
|---|---|
| `FOR UPDATE` | 最强的行级锁定，阻止冲突的行修改或锁定 |
| `FOR NO KEY UPDATE` | 较弱的更新锁定，允许某些仅保护键值的操作 |
| `FOR SHARE` | 共享式行锁定 |
| `FOR KEY SHARE` | 保护行不被删除或进行冲突的键值修改 |

最常见的应用方式是：

```sql
BEGIN;

SELECT credits
FROM accounts
WHERE id = 42
FOR UPDATE;

-- 基于锁定后的账户余额进行业务判断和修改

COMMIT;
```

其他事务如果尝试对同一行执行冲突的锁定或修改，通常需要等待当前事务释放锁。

普通 SELECT 不会仅仅因为目标行被行级锁锁定而阻塞，它通常仍可以通过 MVCC 读取可见版本。

### 12.4 悲观锁与乐观并发控制

悲观锁（Pessimistic Locking）假设并发冲突值得提前防范，因此在操作前锁定相应数据。

```sql
BEGIN;

SELECT credits
FROM accounts
WHERE id = 42
FOR UPDATE;

-- 检查并修改额度

COMMIT;
```

乐观并发控制（Optimistic Concurrency Control）则允许操作先基于已有数据进行，在写入时检查该数据是否已经被其他操作修改。

例如，为任务表设置一个应用维护的整数 `version` 字段：

```sql
UPDATE agent_tasks
SET status = 'completed',
    version = version + 1
WHERE id = 100
  AND version = 7;
```

如果当前版本仍然是 7，则可以成功更新。

如果版本已经被其他事务修改，UPDATE 可能不会影响任何行。应用程序需要检查受影响行数，并根据业务规则重新读取、重试或报告冲突。

这种方式仍然会使用数据库内部必要的写入锁。“乐观锁”并不意味着数据库完全不加锁。

| 比较维度 | 悲观锁 | 乐观并发控制 |
|---|---|---|
| 核心思想 | 提前锁定资源 | 写入时检测版本冲突 |
| 冲突处理 | 等待或失败 | 检测冲突后重试或拒绝 |
| 持锁时间 | 取决于事务持续时间 | 通常不需要在应用计算期间持锁 |
| 典型场景 | 高竞争、短事务 | 冲突较少、状态版本更新 |
| 主要风险 | 阻塞、死锁 | 频繁冲突与重试 |

### 12.5 使用原子 SQL 避免丢失更新

对于简单的计数器、余额或库存修改，很多情况下不需要先 SELECT，再由应用程序计算新值。

不安全的方式是：

```text
读取旧余额 → 在应用中计算 → 将计算结果写回
```

可以直接使用数据库中的相对更新：

```sql
UPDATE accounts
SET credits = credits - 10
WHERE id = 42
  AND credits >= 10
RETURNING credits;
```

这里把余额检查和扣除操作合并在一条 SQL 中。

在 PostgreSQL 默认的 Read Committed 下，如果并发事务正在更新同一目标行，后续更新通常会等待并根据新的目标行版本重新检查相应条件。

应用程序仍需检查 `RETURNING` 是否返回记录，以判断扣除是否成功。

对于这种简单且明确的单行不变量，原子 SQL 往往比手动实现读—改—写流程更可靠。

### 12.6 NOWAIT 与 SKIP LOCKED

默认情况下，当请求无法立即获得冲突锁时，事务通常需要等待。

PostgreSQL 支持：

```sql
SELECT *
FROM agent_tasks
WHERE id = 100
FOR UPDATE NOWAIT;
```

`NOWAIT` 表示无法立即获得所需的行锁时直接报错，而不是等待。

另一种方式是：

```sql
SELECT id
FROM agent_tasks
WHERE status = 'pending'
ORDER BY created_at, id
LIMIT 1
FOR UPDATE SKIP LOCKED;
```

`SKIP LOCKED` 可以跳过已经被其他事务以冲突模式锁定的记录。

这适合多个工作进程竞争获取待执行任务的场景。

但是，`SKIP LOCKED` 可能跳过符合条件的真实记录，因此不能将其当作需要完整、一致查询结果的普通查询策略。任务领取也必须与相应状态修改结合，才能形成完整的并发控制。

### 12.7 死锁

死锁（Deadlock）是多个事务相互等待对方持有的锁，导致彼此无法继续执行。

![数据库事务死锁](assets/02-postgresql/16-deadlock.svg)

*图 16　数据库事务死锁：T1 持有 A 并等待 B，T2 持有 B 并等待 A。*

PostgreSQL 具有死锁检测机制。当检测到死锁时，会中止其中一个相关事务以打破循环等待，并返回：

```text
SQLSTATE 40P01
deadlock_detected
```

减少死锁的常用方法包括：

- 多个事务按照一致的顺序获取资源。
- 尽可能缩短事务持续时间。
- 减少事务中不必要的加锁操作。
- 避免持有锁时执行长时间计算和外部网络请求。
- 对适合重试的死锁失败实施有限次数的完整事务重试。

### 12.8 Advisory Lock

Advisory Lock（建议锁）是一种由应用程序自行约定用途的锁机制。

例如，应用程序可以约定某个整数键代表某项后台同步任务，然后使用：

```sql
SELECT pg_try_advisory_xact_lock(10001);
```

该函数尝试获取事务级建议锁，并返回是否成功。

与普通行锁不同，建议锁不会自动保护某一张表或某一条业务记录。只有相关程序都遵守相同的加锁约定，它才能发挥协调作用。

PostgreSQL 支持会话级与事务级建议锁。事务级建议锁在事务结束时释放，而会话级建议锁可能跨越事务持续存在，因此尤其需要注意与连接池之间的配合。

### 12.9 锁等待与事务重试

在 PostgreSQL 中，可以使用多种超时配置控制数据库操作的等待时间。

| 参数 | 作用 |
|---|---|
| `statement_timeout` | 限制单条语句的执行时间 |
| `lock_timeout` | 限制每次等待获取锁的时间 |
| `idle_in_transaction_session_timeout` | 限制事务内会话保持空闲的时间 |
| `transaction_timeout` | 限制事务持续时间，适用行为以具体 PostgreSQL 版本为准 |

对于 PostgreSQL 的并发异常，应当区分暂时性冲突与永久性业务错误。

| SQLSTATE | 含义 | 常见处理思路 |
|---|---|---|
| `40001` | 序列化失败 | 重试完整事务 |
| `40P01` | 死锁 | 根据场景重试完整事务 |
| `55P03` | 无法取得锁 | 等待、有限重试或返回繁忙 |
| `23505` | 唯一约束冲突 | 检查是否为重复操作或业务冲突 |
| `23503` | 外键约束冲突 | 检查关联数据 |
| `25P02` | 当前事务已失败 | 回滚事务或恢复到适当保存点 |

重试不应该无限进行，也不应该对所有数据库错误使用同一策略。

尤其是在事务中包含外部 API 请求、支付、工具执行等副作用时，直接重试整个应用流程可能造成重复调用。

参考：[PostgreSQL 18 — Explicit Locking](https://www.postgresql.org/docs/18/explicit-locking.html)、[Serialization Failure Handling](https://www.postgresql.org/docs/18/mvcc-serialization-failure-handling.html)。

## 13. WAL 与数据库持久化

### 13.1 数据库崩溃时会发生什么

假设 PostgreSQL 已经完成了一次数据修改，但修改后的数据页仍然保存在内存缓冲区中，尚未同步到磁盘。

此时，如果服务器突然断电，内存中的数据就可能丢失。

一种直接的解决方法是：每次事务提交时，都将该事务修改的所有数据页同步写入磁盘。

但是，这种方式可能产生大量分散的磁盘写入，严重影响事务处理性能。

PostgreSQL 使用 WAL 机制解决数据库性能与持久性之间的矛盾。

### 13.2 什么是 WAL

WAL（Write-Ahead Logging，预写式日志）的核心原则是：

**在修改后的数据页被持久化之前，必须先持久化能够描述该修改的 WAL 记录。**

这样，即使修改后的数据页还没有写入磁盘，数据库也可以在崩溃后通过已经持久化的 WAL 记录重新执行必要的修改。

![WAL 预写式日志与数据页持久化之间的关系](assets/02-postgresql/17-wal-write-ahead.svg)

*图 17　WAL 预写式日志与数据页持久化之间的关系。*

WAL 的优势在于，事务提交时通常只需要保证相应 WAL 记录已经持久化，而不需要同时将所有被修改的数据页同步到磁盘。

WAL 记录通常采用顺序追加方式组织，相比频繁同步大量分散的数据页，这种方式更有利于高效的事务处理。

多个事务的日志还可以通过 Group Commit（组提交）等机制共享部分持久化开销。

### 13.3 WAL 与事务提交

在正常持久化配置下，一个普通写事务的处理过程可以简化为：

1. 事务修改数据。
2. PostgreSQL 生成对应的 WAL 记录。
3. 数据缓冲区中形成脏页。
4. 事务提交时生成相应提交记录。
5. 将必要的 WAL 记录持久化。
6. 向客户端确认事务提交成功。

数据页本身可以在之后适当的时机完成写入。

需要注意，真实的 WAL 生成、数据页修改及后台写入操作可能相互交错。这里最重要的是理解持久化顺序，而不是将上述步骤视为所有内部操作的严格执行顺序。

### 13.4 Checkpoint：检查点

如果数据库需要从最早的 WAL 记录开始恢复，那么随着数据库运行时间增加，恢复成本可能变得越来越高。

Checkpoint（检查点）用于建立可以作为崩溃恢复参考的日志位置。

在检查点过程中，PostgreSQL 按照相应机制写出并同步必要的数据页，并记录恢复所需的 WAL 位置。

![检查点与 WAL 恢复起始位置的关系](assets/02-postgresql/18-checkpoint.svg)

*图 18　检查点与 WAL 恢复起始位置的关系。*

检查点越频繁，通常意味着崩溃恢复时需要处理的日志范围可以更小，但也可能增加数据页写入及 WAL 产生等开销。

因此，检查点需要在正常运行性能与恢复成本之间进行权衡。

### 13.5 崩溃恢复

当 PostgreSQL 因异常断电或进程崩溃而重新启动时，可以根据检查点信息和相应 WAL 记录执行恢复。

这一过程称为 Crash Recovery（崩溃恢复）。

简化过程为：

```text
数据库异常关闭
        ↓
读取检查点及恢复信息
        ↓
从相应位置读取 WAL
        ↓
重放必要的数据修改
        ↓
根据事务状态维护数据可见性
        ↓
恢复数据库正常服务
```

PostgreSQL 的普通堆表采用多版本机制，因此不能简单地将其恢复过程理解为“对所有未提交事务逐条执行反向 SQL”。

未提交事务的元组版本可以通过事务状态与可见性机制保持不可见，并由后续清理机制处理。

### 13.6 WAL 相关参数

| 参数 | 主要作用 |
|---|---|
| `wal_buffers` | WAL 缓冲区大小 |
| `wal_level` | WAL 中记录的信息级别 |
| `fsync` | 是否执行必要的数据持久化同步 |
| `synchronous_commit` | 事务提交时等待 WAL 持久化或相应同步复制确认的方式 |
| `checkpoint_timeout` | 自动检查点的时间条件 |
| `max_wal_size` | 影响自动检查点的 WAL 规模软限制 |

尤其需要区分 `fsync` 与 `synchronous_commit`。

在 `fsync` 等可靠性机制正常启用的情况下，将 `synchronous_commit` 设置为 `off`，可能使最近已经向客户端确认的事务在异常崩溃后丢失，但不会因此直接破坏数据库内部一致性。

而关闭 `fsync` 会带来更严重的风险，在异常关闭时可能导致数据库不可恢复的数据损坏。

因此，不应仅仅为了提高基准测试中的写入速度，就在保存关键业务数据的生产系统中关闭持久化保障。

参考：[PostgreSQL 18 — Write-Ahead Logging](https://www.postgresql.org/docs/18/wal-intro.html)、[WAL Configuration](https://www.postgresql.org/docs/18/wal-configuration.html)、[Write Ahead Log Settings](https://www.postgresql.org/docs/18/runtime-config-wal.html)。

---

## 14. VACUUM 与数据库维护

### 14.1 为什么需要 VACUUM

在 MVCC 机制下，UPDATE 和 DELETE 并不总是立即删除旧数据版本。

只要仍然存在可能读取旧版本的事务，数据库就不能贸然清理这些版本。

当某个旧版本已经不再可能被相关事务使用时，数据库就可以清理相应的物理存储。

VACUUM 是 PostgreSQL 用于维护这些数据版本和相关存储结构的重要机制。

### 14.2 VACUUM 的工作原理

![VACUUM 清理不再需要的行版本并回收空间](assets/02-postgresql/19-vacuum.svg)

*图 19　VACUUM 清理不再需要的行版本，并使相应空间可以被重新利用。*

普通 VACUUM 的主要职责包括：

- 清理不再需要的旧元组版本及相关索引条目。
- 回收可供后续操作重新利用的存储空间。
- 更新 Visibility Map。
- 通过事务冻结等机制防止事务 ID 回卷问题。

VACUUM 并不是删除所有历史版本，而是按照事务可见性规则判断哪些版本可以安全清理。

### 14.3 VACUUM、VACUUM FULL 与 ANALYZE

| 操作 | 主要职责 | 典型特点 |
|---|---|---|
| `VACUUM` | 清理不再需要的行版本 | 通常允许普通读写继续进行 |
| `VACUUM FULL` | 重写数据表以回收更多物理空间 | 需要较强的排他锁和额外空间 |
| `ANALYZE` | 更新查询优化器统计信息 | 改善查询计划估算 |
| `VACUUM ANALYZE` | 执行清理并更新统计信息 | 结合两种维护操作 |

例如：

```sql
VACUUM messages;
```

更新优化器统计信息：

```sql
ANALYZE messages;
```

同时执行两者：

```sql
VACUUM ANALYZE messages;
```

普通 VACUUM 通常使空间可以在数据库内部重新利用，而不一定将这些空间归还给操作系统。

`VACUUM FULL` 会重写数据表，通常能够归还更多磁盘空间，但它可能严重影响并发访问，因此不应该将其作为日常维护的默认操作。

### 14.4 Autovacuum

PostgreSQL 提供 Autovacuum（自动清理）机制，能够根据数据表的变化情况自动调度 VACUUM 和 ANALYZE。

可以将其理解为数据库的持续维护机制。

它对于以下类型的数据表尤其重要：

| 数据表 | 变化特点 |
|---|---|
| Agent 任务表 | 频繁更新任务状态 |
| 用户额度表 | 高频计数或余额修改 |
| 会话状态表 | 持续修改 |
| 临时业务记录表 | 频繁删除 |
| 模型调用日志表 | 大量追加写入 |

一般不应随意关闭 Autovacuum。对于高频更新或数据量较大的表，应结合真实负载判断默认维护策略是否足够。

### 14.5 表膨胀与索引膨胀

表膨胀（Table Bloat）是指表的物理存储空间明显大于有效数据实际需要的空间。

例如：

```text
大量 UPDATE / DELETE
          ↓
产生大量旧元组版本
          ↓
清理不足或存储空间利用率下降
          ↓
表和索引占用空间增加
          ↓
更多 I/O 与内存压力
```

索引也可能因为频繁的修改及空间利用问题发生膨胀。

膨胀可能带来：

- 更大的数据与索引文件。
- 更低的缓冲区利用效率。
- 更多的数据页访问。
- 更高的维护与备份成本。

解决问题时，应首先分析更新模式、长事务、Autovacuum 和索引设计，而不是简单地周期性重建所有表或索引。

### 14.6 长事务为什么会影响 VACUUM

假设某个事务持有一个较早的数据快照，并且很长时间没有结束。

即使其他事务已经更新或删除了大量数据，某些旧版本仍然可能需要为该快照保留。

因此，长事务可能延迟旧版本清理，造成空间不断增长。

AI 应用中尤其容易出现这种问题：某个请求开启事务后，调用大语言模型、等待外部工具执行或持续进行流式输出，却一直不提交或回滚事务。

这些外部操作可能耗费较长时间，数据库事务却不一定需要在整个过程中保持开启。

### 14.7 事务 ID 回卷与冻结

PostgreSQL 的传统事务 ID 使用有限长度的标识空间。

随着事务不断执行，事务 ID 最终会发生回卷（Transaction ID Wraparound）。如果不进行处理，数据库可能无法正确判断非常早期的事务与当前事务之间的关系。

VACUUM 可以对足够旧的元组执行冻结（Freeze）等处理，使数据库能够安全地继续使用循环的事务 ID 空间。

因此，VACUUM 不仅关系到磁盘空间和查询性能，也是 PostgreSQL 长期正确运行的重要保障。

参考：[PostgreSQL 18 — Routine Vacuuming](https://www.postgresql.org/docs/18/routine-vacuuming.html)。

---

## 15. 数据库连接与连接池

### 15.1 数据库连接

数据库连接（Database Connection）是客户端与数据库服务端之间建立的通信通道。

建立 PostgreSQL 连接通常涉及网络连接、身份验证、会话初始化以及后端进程和资源准备等操作。

一个连接可以在其生命周期内执行多条 SQL 和多个事务。

需要区分三个概念：

| 概念 | 含义 |
|---|---|
| Connection | 客户端与数据库之间的物理通信连接 |
| Session | 连接所对应的数据库会话及其状态 |
| Transaction | 具有明确边界的逻辑数据库工作单元 |

一个数据库会话可以依次执行多个事务。事务结束并不意味着数据库连接必须立即关闭。

### 15.2 为什么需要连接池

如果每次 HTTP 请求都建立一个新的数据库连接，执行完 SQL 后立即关闭连接，那么高并发服务就可能产生大量重复的连接建立和资源初始化工作。

连接池（Connection Pool）通过预先建立或按需创建一组数据库连接，并在多个应用任务之间重复使用这些连接，减少重复开销。

![连接池复用有限数量的数据库连接](assets/02-postgresql/20-connection-pool.svg)

*图 20　连接池通过复用有限数量的数据库连接服务多个应用请求。*

连接池的主要职责包括：

- 创建并管理数据库连接。
- 为请求分配空闲连接。
- 在连接不足时进行等待或限制。
- 处理失效连接。
- 在连接归还时清理必要的事务或会话状态。

### 15.3 数据库连接池的生命周期

一个应用使用数据库连接的典型过程如下：

```text
应用请求到达
      ↓
从连接池获取连接
      ↓
执行 SQL / 开启事务
      ↓
提交或回滚事务
      ↓
归还连接
      ↓
其他请求重复使用该连接
```

归还连接池通常不意味着关闭实际数据库连接。

连接归还前，需要确保未结束的事务及不应该泄漏到下一个请求的会话状态得到适当处理。具体行为取决于连接池实现与配置。

### 15.4 连接数量为什么不是越多越好

PostgreSQL 通常为客户端连接维护相应的后端进程，因此大量连接可能带来：

| 资源成本 | 影响 |
|---|---|
| 进程资源 | 更多后端进程 |
| 内存 | 会话与查询工作内存增加 |
| CPU | 调度和上下文切换开销 |
| 锁竞争 | 更多事务可能同时访问热点数据 |
| I/O 竞争 | 大量并发查询争用存储资源 |

`max_connections` 用于控制数据库所允许的连接规模。

但是，提高 `max_connections` 不等于提高数据库吞吐量。当 CPU、内存、磁盘或锁已经成为瓶颈时，更多连接可能进一步增加等待和延迟。

### 15.5 多进程部署中的连接池规模

假设一个 FastAPI 服务部署了多个副本，每个副本包含多个应用工作进程。

如果每个工作进程分别维护独立连接池，那么数据库实际可能面对的最大应用连接数量可以近似表示为：

$$
C_{\max}=R\times W\times(P+O)
$$

其中：

| 符号 | 含义 |
|---|---|
| $R$ | 应用副本数量 |
| $W$ | 每个副本的工作进程数量 |
| $P$ | 每个进程连接池的基础容量 |
| $O$ | 每个连接池允许的额外连接数量 |

例如，一个应用有 3 个副本，每个副本包含 4 个工作进程，每个进程最多维持 10 个数据库连接，则其理论连接上限为：

$$
C_{\max}=3\times4\times10=120
$$

这还没有计算后台任务服务、管理工具、监控以及其他业务系统所使用的连接。

因此，连接池容量应该从整个系统的角度设计，而不是只观察单个应用进程。

### 15.6 应用连接池与 PgBouncer

连接池可以存在于不同层次。

| 连接池类型 | 所在位置 | 主要职责 |
|---|---|---|
| 应用连接池 | Python 等应用程序内部 | 复用应用所需的数据库连接 |
| PgBouncer | 应用与 PostgreSQL 之间 | 集中复用和控制服务端连接 |

PgBouncer 是 PostgreSQL 生态中的轻量级数据库连接池代理。

![PgBouncer 位于多个应用服务与 PostgreSQL 之间](assets/02-postgresql/21-pgbouncer.svg)

*图 21　PgBouncer 位于多个应用服务与 PostgreSQL 之间。*

PgBouncer 主要支持以下连接池模式。

| 模式 | 服务端连接分配周期 |
|---|---|
| Session Pooling | 整个客户端会话 |
| Transaction Pooling | 单个事务 |
| Statement Pooling | 单条语句 |

Transaction Pooling 可以在一个事务完成后，将服务端连接重新分配给其他客户端，从而提高复用能力。

不过，这也意味着同一个客户端在不同事务中不一定获得同一个服务端会话。因此，某些依赖会话状态的功能需要特别关注，例如临时表、会话级设置和会话级建议锁等。

应用层 SQLAlchemy 连接池的具体使用方式在 [BE-04《SQLAlchemy 与数据库访问》](../04-backend/04-orm-and-migrations.md)中介绍。

参考：[PostgreSQL 18 — Connections and Authentication](https://www.postgresql.org/docs/18/runtime-config-connection.html)、[PgBouncer Features](https://www.pgbouncer.org/features.html)。

---

## 16. PostgreSQL 性能优化与问题诊断

### 16.1 数据库性能的主要影响因素

数据库查询性能通常由多个因素共同决定。

$$
T_{\mathrm{request}}
\approx
T_{\mathrm{pool}}
+
T_{\mathrm{network}}
+
T_{\mathrm{planning}}
+
T_{\mathrm{execution}}
+
T_{\mathrm{transfer}}
$$

其中，查询执行时间还可能包含 CPU 计算、存储访问和锁等待等开销。

这个公式用于解释应用请求延迟的主要组成，不是 PostgreSQL 内部的精确计时公式。

例如，一个 API 请求总耗时较长，可能并不是因为 SQL 执行很慢，而是因为应用程序长时间等待连接池分配连接。

### 16.2 常用内存配置

| 配置参数 | 含义 |
|---|---|
| `shared_buffers` | PostgreSQL 共享数据缓冲区 |
| `work_mem` | 单个相关排序或哈希操作等使用的基础工作内存限制 |
| `maintenance_work_mem` | VACUUM、建索引等维护操作使用的内存设置 |
| `effective_cache_size` | 优化器对可利用缓存规模的估算参数 |

特别需要注意 `work_mem`。

它并不是一个数据库实例只能使用一次的全局内存限制。一个复杂查询可能包含多个排序和哈希节点，多个连接还可能同时运行查询，并行工作进程也可能产生额外的内存开销。

因此，盲目提高 `work_mem` 可能造成系统内存不足。

同样，`effective_cache_size` 只是查询优化器使用的估算参数，并不会直接分配对应大小的内存。

### 16.3 查看当前数据库活动

PostgreSQL 提供 `pg_stat_activity` 系统视图，用于观察数据库后端进程和会话状态。

```sql
SELECT
    pid,
    state,
    wait_event_type,
    wait_event,
    xact_start,
    query_start,
    query
FROM pg_stat_activity
WHERE datname = current_database();
```

常见会话状态包括：

| 状态 | 含义 |
|---|---|
| `active` | 正在执行查询 |
| `idle` | 等待新的客户端命令 |
| `idle in transaction` | 事务仍然开启，但当前没有执行查询 |
| `idle in transaction (aborted)` | 事务已经失败，正在等待后续处理 |

需要结合 `wait_event_type` 和 `wait_event` 判断当前会话是在执行计算，还是在等待锁、I/O 或其他事件。

`active` 不一定意味着该进程正在持续使用 CPU，它也可能正在等待某种资源。

### 16.4 查看阻塞关系

PostgreSQL 提供 `pg_locks` 视图以及 `pg_blocking_pids()` 函数。

例如：

```sql
SELECT
    pid,
    pg_blocking_pids(pid) AS blocking_pids,
    wait_event_type,
    query
FROM pg_stat_activity
WHERE cardinality(pg_blocking_pids(pid)) > 0;
```

这可以帮助识别哪些数据库会话正在等待其他会话持有的锁。

当数据库出现大量阻塞时，应首先定位阻塞源以及事务持续时间，而不是直接将所有等待中的连接终止。

### 16.5 查看表维护状态

```sql
SELECT
    relname,
    n_live_tup,
    n_dead_tup,
    last_autovacuum,
    last_autoanalyze
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC;
```

其中：

| 字段 | 含义 |
|---|---|
| `n_live_tup` | 活跃元组数量估计 |
| `n_dead_tup` | 死元组数量估计 |
| `last_autovacuum` | 最近自动 VACUUM 时间 |
| `last_autoanalyze` | 最近自动 ANALYZE 时间 |

这些数据适合辅助识别维护问题，但部分统计值是估计值，不能直接当作精确的存储膨胀测量结果。

### 16.6 pg_stat_statements

`pg_stat_statements` 是 PostgreSQL 提供的扩展，用于统计 SQL 的规划和执行情况。

在按照官方文档完成模块预加载及扩展启用后，可以观察：

```sql
SELECT
    query,
    calls,
    total_exec_time,
    mean_exec_time,
    rows
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 20;
```

常见分析维度包括：

- 单条 SQL 的平均执行时间。
- SQL 的调用次数。
- 累积执行时间。
- 返回或影响的记录数量。
- 缓冲区和临时文件使用等统计信息。

有时，一条平均执行时间不长、但被高频调用的 SQL，可能比一条偶尔执行的慢 SQL 消耗更多整体资源。

因此，性能优化不能只关注最慢的单条查询，还应关注数据库工作负载的整体构成。

### 16.7 常见性能问题与排查方向

| 现象 | 可能原因 | 优先检查 |
|---|---|---|
| 查询随着数据增长变慢 | 缺少适合的索引 | EXPLAIN |
| 已建立索引但仍然很慢 | 选择率低、统计信息过时 | 扫描方式与实际行数 |
| CPU 使用率过高 | 大量扫描、排序、连接或高频查询 | 查询统计与执行计划 |
| 磁盘 I/O 过高 | 大范围读取、临时文件、频繁写入 | 缓冲区、临时块、WAL |
| 大量请求超时 | 锁等待、连接池耗尽 | 会话状态、阻塞关系 |
| 内存持续增加 | 高并发查询、工作内存设置 | 连接数、`work_mem` |
| 数据表越来越大 | 旧版本清理不足 | VACUUM、长事务 |
| 同一 SQL 性能变化明显 | 数据分布、缓存或计划变化 | 统计信息与真实执行计划 |

合理的性能优化过程应该首先建立证据，再决定是否调整 SQL、索引、事务、连接池或数据库参数。

参考：[PostgreSQL 18 — Resource Consumption](https://www.postgresql.org/docs/18/runtime-config-resource.html)、[Monitoring Statistics](https://www.postgresql.org/docs/18/monitoring-stats.html)、[pg_stat_statements](https://www.postgresql.org/docs/18/pgstatstatements.html)。

---

## 17. 大规模数据管理与可靠性基础

本节介绍 PostgreSQL 数据管理的相关进阶概念，以理解其作用和使用边界为主，不展开完整的数据库运维部署流程。

### 17.1 表分区

表分区（Table Partitioning）是将一个逻辑上的大型数据表划分为多个物理存储部分。

例如，工业传感器历史数据可以按照时间进行分区：

![基于时间的范围分区及分区裁剪](assets/02-postgresql/22-partitioning.svg)

*图 22　基于时间的范围分区及分区裁剪。*

PostgreSQL 支持主要的声明式分区方式：

| 分区方式 | 依据 |
|---|---|
| Range Partitioning | 数值或时间范围 |
| List Partitioning | 离散取值集合 |
| Hash Partitioning | 分区键的哈希结果 |

例如：

```sql
CREATE TABLE sensor_readings (
    device_id bigint NOT NULL,
    recorded_at timestamptz NOT NULL,
    value double precision NOT NULL
)
PARTITION BY RANGE (recorded_at);
```

当查询条件能够确定某些分区不可能包含目标数据时，PostgreSQL 可以进行 Partition Pruning（分区裁剪）。

分区特别适合具有明显时间边界和历史数据保留策略的大型日志、模型调用记录及工业采集数据。

但是，分区会增加数据库结构和维护复杂度。分区数量过多也可能增加查询规划与管理成本，因此不应在所有普通业务表上提前使用分区。

### 17.2 分区与索引的区别

| 比较维度 | 分区 | 索引 |
|---|---|---|
| 核心机制 | 将表拆分为多个物理部分 | 建立辅助访问结构 |
| 主要作用 | 减少需要访问的分区 | 减少查找目标记录的工作量 |
| 数据组织 | 改变物理组织方式 | 通常不改变主表逻辑结构 |
| 能否同时使用 | 可以 | 可以 |

分区并不是索引的替代品。在大型时间序列表中，可以同时使用时间分区，以及分区内部的 B-Tree 或 BRIN 索引。

### 17.3 数据库复制

Replication（复制）用于将数据库变化传递到其他数据库实例。

PostgreSQL 主要支持两类复制机制：

| 复制类型 | 核心思想 |
|---|---|
| 物理复制 | 基于 WAL 等机制复制数据库物理层变化 |
| 逻辑复制 | 基于逻辑数据变化复制选定的数据对象 |

物理流复制可以用于构建主库与备用数据库，逻辑复制则可以用于某些数据同步、迁移及集成场景。

```text
Primary PostgreSQL
        │
        │ WAL / Streaming Replication
        ▼
Standby PostgreSQL
```

异步复制可能出现复制延迟。因此，即使主库已经确认写入成功，立即从异步备用库查询也不一定能够读取最新数据。

同步复制能够在相应配置下等待备用库的特定确认，但可能增加事务提交延迟，并引入新的可用性权衡。

复制与故障切换、分布式一致性及系统级高可用设计属于后续系统设计专题的内容。

### 17.4 备份与恢复

数据库复制不能代替备份。

例如，如果用户错误地删除了一批业务数据，这个删除操作也可能被复制到备用数据库。

PostgreSQL 常见备份方式包括：

| 方式 | 说明 |
|---|---|
| 逻辑备份 | 使用 `pg_dump` 等工具导出数据库逻辑结构与数据 |
| 物理备份 | 按照数据库一致性要求备份物理数据文件 |
| 连续归档 | 将基础备份与 WAL 归档结合 |
| PITR | Point-in-Time Recovery，恢复到指定时间点 |

可靠的数据库备份不仅需要生成备份文件，还需要验证备份是否能够成功恢复，以及实际恢复效果是否符合业务要求。

参考：[PostgreSQL 18 — Table Partitioning](https://www.postgresql.org/docs/18/ddl-partitioning.html)、[Backup and Restore](https://www.postgresql.org/docs/18/backup.html)。

---

## 18. PostgreSQL 在 AI 全栈开发中的工程应用

### 18.1 AI 对话系统

AI 对话系统中的数据库工作负载通常包括：

| 操作 | 数据库设计关注点 |
|---|---|
| 创建会话 | 主键、用户关联与创建时间 |
| 获取历史消息 | 会话 ID 与时间复合索引 |
| 保存长文本 | `text`、TOAST 与查询字段选择 |
| 统计模型费用 | 精确数值与聚合查询 |
| 获取会话列表 | 用户 ID、更新时间与分页 |
| 更新消息状态 | 事务、并发更新与状态约束 |

例如，历史消息查询通常具有明确的会话范围和排序方式，因此应该依据 `conversation_id`、`created_at` 和必要的排序补充字段设计索引。

### 18.2 RAG 知识库

RAG 系统中的 PostgreSQL 主要负责管理：

- 知识库与用户之间的关联。
- 文档元数据及处理状态。
- 文本片段与原始文档之间的关联。
- 检索过滤条件。
- 数据权限与生命周期。
- 通过扩展存储的向量数据。

其中，文档状态、知识库 ID、所有者和时间等稳定字段适合关系建模；变化较大的文档解析元数据可以考虑 JSONB。

向量索引与相似度检索在 [DB-05《向量索引与 pgvector》](05-vector-storage-and-pgvector.md)中系统介绍。

### 18.3 Agent 任务管理

Agent 系统通常包含大量状态转换，例如：

```text
pending → running → completed
                  → failed
                  → cancelled
```

数据库需要确保这些状态修改具有明确的并发控制语义。

例如，两个 Worker 同时尝试领取同一个任务，可以使用原子条件更新，或者在短事务中使用行锁与 `SKIP LOCKED` 完成任务竞争。

任务管理还应当关注：

| 业务需求 | 对应数据库知识 |
|---|---|
| 避免多个 Worker 同时领取任务 | 行锁、条件更新 |
| 防止任务状态被意外覆盖 | 乐观版本控制 |
| 防止重复创建任务 | 唯一约束 |
| 快速获取待执行任务 | 部分索引 |
| 保存工具参数和结果 | JSONB |
| 查询任务执行历史 | 复合索引 |
| 避免长时间占用连接 | 短事务、连接池 |

### 18.4 LLM 与 Agent 调用中的事务边界

这是 AI 应用区别于普通短时 CRUD 服务的重要问题之一。

大语言模型推理、RAG 检索以及外部工具调用可能需要较长时间。如果应用在整个调用期间持有数据库事务，就可能持续占用连接、持有锁或保留快照。

不推荐的方式：

![在外部模型调用期间持续持有数据库事务](assets/02-postgresql/23-long-transaction.svg)

*图 23　不合理的长事务：在外部模型调用期间持续持有数据库事务。*

更合理的方式通常是将数据库操作组织为多个短事务，并通过明确的业务状态衔接外部调用。

![短事务与外部模型调用分离](assets/02-postgresql/24-short-transactions.svg)

*图 24　短事务与外部模型调用分离的设计思路。*

但是，拆分事务也意味着整个流程不再由单个数据库事务提供原子性。

如果模型调用成功，但保存结果失败，应用程序仍然需要处理状态恢复、重复执行与幂等问题。

这些跨服务和外部副作用的可靠性机制属于后续 Agent Harness、后台任务及系统设计相关教程的职责。

### 18.5 智能制造数据管理

在智能制造场景中，不同数据具有不同的数据库访问模式。

| 数据类型 | 建模与索引思路 |
|---|---|
| 设备档案 | 关系字段、主键与唯一约束 |
| 工艺参数 | 精确数值或浮点类型、版本管理 |
| 生产订单 | 外键、事务与状态约束 |
| 质量检测记录 | 时间及设备相关复合索引 |
| 高频传感器数据 | 根据规模考虑时间分区与 BRIN |
| 故障诊断报告 | `text`、JSONB 或外部文件引用 |
| 算法预测结果 | 浮点数、模型版本和时间记录 |
| 维护计划 | 时间类型、范围类型及相关约束 |

PostgreSQL 可以承担工业 AI 应用中的大量业务数据管理职责，但对于极高频的时序写入、复杂工业实时控制或专门的大规模分析任务，仍需要根据实际工作负载评估其他存储系统。

### 18.6 AI 生成 SQL 的数据库安全边界

Text-to-SQL 和 Agent 工具可能根据模型输出动态生成 SQL。

这种应用不能仅仅依赖模型按照提示词遵守规则。

数据库层应当提供必要的强制约束，例如：

- 为查询工具使用最小权限数据库角色。
- 将读数据与修改数据的权限分离。
- 限制可访问的数据库对象及数据范围。
- 根据业务需要使用行级安全策略（Row-Level Security，RLS）。
- 设置合理的查询超时与资源限制。
- 避免将不受约束的模型输出直接交给具有高权限的数据库连接执行。

模型负责生成数据操作意图，应用负责验证和授权，数据库负责实施相应权限与完整性约束。

工业场景中的设备控制、生产参数调整等高风险操作，还需要独立于数据库查询权限的业务审核与执行保护机制。

---

## 19. 常见概念辨析

| 容易混淆的概念 | 核心区别 |
|---|---|
| Database 与 Schema | 独立数据库与数据库内部命名空间 |
| Heap Table 与 Heap 数据结构 | 普通堆表存储方式与优先队列数据结构 |
| 主键与索引 | 逻辑完整性约束与物理访问结构 |
| B-Tree 与 BRIN | 有序树索引与数据块范围摘要 |
| 单列索引与复合索引 | 独立字段访问结构与组合键有序结构 |
| 覆盖索引与 Index Only Scan | 索引设计方式与实际执行方式 |
| SQL 逻辑顺序与执行计划 | 查询语义与物理执行过程 |
| EXPLAIN 与 EXPLAIN ANALYZE | 估算计划与真实执行分析 |
| 事务与连接 | 逻辑工作单元与通信资源 |
| MVCC 与隔离级别 | 多版本机制与并发执行保证 |
| MVCC 与锁 | 版本可见性控制与资源冲突控制 |
| Repeatable Read 与 Serializable | 稳定快照与可串行化保证 |
| 乐观并发控制与悲观锁 | 冲突检测与提前锁定 |
| WAL 与数据文件 | 修改日志与实际数据存储 |
| WAL 与 VACUUM | 持久化恢复机制与旧版本维护机制 |
| VACUUM 与 ANALYZE | 空间及版本维护与统计信息更新 |
| 分区与索引 | 数据物理划分与辅助数据访问 |
| 复制与备份 | 数据变化同步与独立恢复保障 |

## 20. 本篇教程知识体系

![PostgreSQL 与数据库原理核心知识体系及其工程衔接关系](assets/02-postgresql/25-knowledge-map.svg)

*图 25　DB-02 核心知识体系及其工程衔接关系。*

从整体上看，数据库系统需要同时解决四类核心问题：

| 核心问题 | 对应机制 |
|---|---|
| 如何组织与保存数据 | 数据类型、堆表、数据页、TOAST |
| 如何高效访问数据 | 索引、缓冲区、查询优化器、执行计划 |
| 如何保证并发操作正确 | 事务、隔离级别、MVCC、锁 |
| 如何长期可靠地运行 | WAL、检查点、VACUUM、连接池及备份 |

对于 AI 全栈开发工程师而言，重点不是记住 PostgreSQL 的全部配置参数，而是能够根据业务的数据访问模式、并发特性及可靠性要求，选择合理的数据库设计，并对出现的问题进行分析。

## 21. 知识自检

以下问题用于检查是否真正理解了 PostgreSQL 的核心机制。建议在能够独立解释原理、比较技术取舍以及分析常见异常后，再进入 ORM 和后端数据库访问相关知识的学习。

### DB-02 知识掌握进度

**PostgreSQL 与数据建模**

- [ ] 能够解释 PostgreSQL 的客户端—服务端架构和进程模型。
- [ ] 理解 Database、Schema、Table、Page 和 Tuple 的区别。
- [ ] 能够合理选择 bigint、UUID、numeric、text 和 timestamptz。
- [ ] 理解 JSON 与 JSONB 的区别，以及关系字段与 JSONB 的选型原则。
- [ ] 能够解释 TOAST 和 Shared Buffers 的作用。

**索引与查询优化**

- [ ] 能够解释 B-Tree 索引的工作原理及其适用条件。
- [ ] 能够比较 Hash、GIN、GiST、BRIN 等索引。
- [ ] 理解复合索引、最左前缀原则及 Skip Scan。
- [ ] 能够解释唯一索引、部分索引、表达式索引和覆盖索引。
- [ ] 能够分析为什么某条 SQL 没有使用索引。
- [ ] 理解 Nested Loop、Hash Join 和 Merge Join 的区别。
- [ ] 能够阅读 EXPLAIN ANALYZE 中的成本、行数、循环次数和缓冲区信息。

**事务与并发控制**

- [ ] 能够完整解释 ACID 四大特性。
- [ ] 能够区分脏读、不可重复读、幻读、丢失更新和写偏差。
- [ ] 理解 PostgreSQL 默认隔离级别及各隔离级别的行为。
- [ ] 能够解释 Repeatable Read 为什么不等于 Serializable。
- [ ] 理解 MVCC 如何通过行版本和快照实现并发读取。
- [ ] 能够解释 xmin、xmax 与 ctid 的基本含义。
- [ ] 理解表级锁、行级锁及 SELECT FOR UPDATE。
- [ ] 能够使用原子更新或版本检查解决简单的并发更新问题。
- [ ] 理解死锁、序列化失败及完整事务重试。

**持久化与工程管理**

- [ ] 能够解释 WAL 为什么需要先于数据页持久化。
- [ ] 理解 Checkpoint 与崩溃恢复的关系。
- [ ] 能够解释 VACUUM、VACUUM FULL、ANALYZE 的区别。
- [ ] 理解长事务为什么可能导致旧版本无法及时清理。
- [ ] 能够区分连接、会话、事务与连接池。
- [ ] 能够分析多进程部署中的数据库连接数量。
- [ ] 了解 pg_stat_activity、pg_locks 和 pg_stat_statements 的用途。
- [ ] 理解分区、复制和备份的基本区别。
- [ ] 能够解释为什么 LLM 和 Agent 调用不宜无必要地占用长事务。

## 参考资料

本篇以 PostgreSQL 18 官方文档为技术版本基准，主要参考以下资料。

| 参考资料 | 对应知识 |
|---|---|
| [PostgreSQL 18 Documentation](https://www.postgresql.org/docs/18/) | 官方文档总入口 |
| [Architectural Fundamentals](https://www.postgresql.org/docs/18/tutorial-arch.html) | 数据库体系结构 |
| [Data Types](https://www.postgresql.org/docs/18/datatype.html) | 数据类型 |
| [JSON Types](https://www.postgresql.org/docs/18/datatype-json.html) | JSON 与 JSONB |
| [Date/Time Types](https://www.postgresql.org/docs/18/datatype-datetime.html) | 时间类型 |
| [UUID Type](https://www.postgresql.org/docs/18/datatype-uuid.html) | UUID |
| [Identity Columns](https://www.postgresql.org/docs/18/ddl-identity-columns.html) | 自增标识符 |
| [Database Physical Storage](https://www.postgresql.org/docs/18/storage.html) | 物理存储机制 |
| [Indexes](https://www.postgresql.org/docs/18/indexes.html) | 索引及设计 |
| [The Path of a Query](https://www.postgresql.org/docs/18/query-path.html) | SQL 执行过程 |
| [Using EXPLAIN](https://www.postgresql.org/docs/18/using-explain.html) | 执行计划分析 |
| [Statistics Used by the Planner](https://www.postgresql.org/docs/18/planner-stats.html) | 查询优化器统计信息 |
| [Concurrency Control](https://www.postgresql.org/docs/18/mvcc.html) | 并发控制与 MVCC |
| [Transaction Isolation](https://www.postgresql.org/docs/18/transaction-iso.html) | 事务隔离级别 |
| [Explicit Locking](https://www.postgresql.org/docs/18/explicit-locking.html) | 数据库锁 |
| [Serialization Failure Handling](https://www.postgresql.org/docs/18/mvcc-serialization-failure-handling.html) | 事务异常与重试 |
| [Reliability and the Write-Ahead Log](https://www.postgresql.org/docs/18/wal.html) | WAL 与数据可靠性 |
| [Routine Vacuuming](https://www.postgresql.org/docs/18/routine-vacuuming.html) | VACUUM |
| [Connections and Authentication](https://www.postgresql.org/docs/18/runtime-config-connection.html) | 连接管理 |
| [Resource Consumption](https://www.postgresql.org/docs/18/runtime-config-resource.html) | 资源配置 |
| [Monitoring Database Activity](https://www.postgresql.org/docs/18/monitoring.html) | 数据库监控 |
| [Table Partitioning](https://www.postgresql.org/docs/18/ddl-partitioning.html) | 表分区 |
| [Backup and Restore](https://www.postgresql.org/docs/18/backup.html) | 备份与恢复 |
| [PgBouncer Documentation](https://www.pgbouncer.org/features.html) | 数据库连接池代理 |
