---
read_date: null
is_read: false
mastery: null
---

# 关系数据库与 SQL

- **教程 ID：** DB-01
- **学习优先级：** P0（核心）
- **所属模块：** 数据库与数据存储（`03-data`）
- **前置知识：** CS-05 [《数据结构》](../01-foundations/05-data-structures.md)
- **适用范围：** 通用关系数据库理论与 SQL 语言，示例以 PostgreSQL 为主要参考，采用 PostgreSQL 18 官方文档作为版本基准。

## 1. 学习目标与适用范围

关系数据库是现代软件系统最重要的数据基础设施之一。无论是传统 Web 应用，还是大语言模型应用、RAG 知识库、AI Agent 和智能制造系统，都需要对业务数据进行持久化存储、组织、查询和管理。

例如，在一个 AI 对话应用中，用户信息、历史会话、聊天消息、模型调用记录、知识库元数据、工具执行记录等，都可以通过关系数据库进行管理。

本篇教程主要解决以下问题：

- 理解关系数据库的基本概念及关系模型的数学基础。
- 掌握主键、外键、候选键、完整性约束及实体关系建模。
- 理解函数依赖、数据库范式与规范化设计。
- 掌握 SQL 中数据定义、数据操作和数据查询的基本语法。
- 熟练理解 JOIN、聚合查询、子查询、集合运算、CTE 和窗口函数。
- 能够根据业务需求设计合理的关系表，并分析 SQL 查询的正确性。
- 理解关系数据库在 AI 全栈开发中的应用方式。

本篇重点关注**如何组织数据、如何表达数据之间的关系，以及如何使用 SQL 操作数据**。

PostgreSQL 的存储机制、索引、查询执行计划、事务 ACID、MVCC、隔离级别、数据库锁等内容归 [DB-02《PostgreSQL 与数据库原理》](02-postgresql.md)；Python 中的数据库访问、SQLAlchemy、ORM 和数据库迁移归 [BE-04《SQLAlchemy 与数据库访问》](../04-backend/04-orm-and-migrations.md)。

## 2. 数据库基础概念

### 2.1 为什么需要数据库

假设我们开发了一个 AI 对话应用。最简单的方式是使用 Python 的列表和字典保存用户信息与聊天记录：

```python
users = [
    {"id": 1, "name": "Alice"},
    {"id": 2, "name": "Bob"},
]

messages = [
    {"user_id": 1, "content": "什么是 RAG？"},
    {"user_id": 2, "content": "什么是 Agent？"},
]
```

这种方式对于简单的程序是可行的，但当系统逐渐复杂时，会出现许多问题：

- 程序关闭后，内存中的数据会丢失。
- 多个进程或服务难以协调访问和修改共享数据。
- 大量数据的筛选、统计和关联查询需要自行实现。
- 难以统一保证数据的合法性和一致性。
- 缺少成熟的数据访问权限、并发控制和故障恢复机制。

即使将数据保存为 CSV 或 JSON 文件，也只能解决部分持久化问题，并不能自动获得完整的数据管理能力。

数据库管理系统的价值在于提供一套统一的数据组织、查询、修改、约束和管理机制，使应用开发者不必为每一种业务数据重新实现底层存储系统。

### 2.2 数据库、DBMS 与 RDBMS

这三个概念需要区分。

| 概念 | 英文名称 | 含义 |
|---|---|---|
| 数据库 | Database，DB | 按一定方式组织的数据集合 |
| 数据库管理系统 | Database Management System，DBMS | 管理数据库的软件系统 |
| 关系数据库管理系统 | Relational DBMS，RDBMS | 主要基于关系模型组织和管理数据的 DBMS |

PostgreSQL、MySQL、SQLite、Oracle Database 和 SQL Server 都属于关系数据库管理系统。

应用程序一般不会直接操作数据库内部的存储文件，而是通过数据库管理系统提供的接口发送请求。

![应用程序通过 DBMS 访问持久化数据库](assets/01-relational-model-and-sql/01-dbms-architecture.svg)

*图 1：应用程序、数据库管理系统与数据库之间的关系*

### 2.3 关系数据库与非关系数据库

关系数据库主要使用关系表组织数据，并通过约束和关联操作表达数据之间的联系。非关系数据库（NoSQL）则涵盖多种其他数据模型。

| 数据库类型 | 主要数据模型 | 代表技术 | 典型应用 |
|---|---|---|---|
| 关系数据库 | 关系表 | PostgreSQL、MySQL | 用户、订单、会话、业务数据 |
| 键值数据库 | Key-Value | Redis | 缓存、临时状态 |
| 文档数据库 | 文档 | MongoDB | 灵活结构的业务文档 |
| 图数据库 | 节点与边 | Neo4j | 知识图谱、复杂关联分析 |
| 向量检索系统 | 向量及元数据 | Qdrant、Milvus | 语义搜索、RAG |

这些分类并非完全互斥。例如，PostgreSQL 可以存储 JSON 数据，也可以通过 pgvector 扩展支持向量检索。

在 AI 全栈开发中，关系数据库通常承担核心业务数据的管理职责，并根据需要与缓存、向量检索和对象存储等系统配合。

## 3. 关系模型

### 3.1 什么是关系模型

关系模型（Relational Model）由 Edgar F. Codd 于 1970 年提出，其核心思想是使用数学中的关系来表示数据，并通过关系运算处理数据。

关系数据库中的“关系”并不仅仅指两张表之间的关联。**在关系模型中，一张关系表本身就对应一个关系。**

例如，一个用户关系可以表示为：

| user_id | name | email |
|---:|---|---|
| 1 | Alice | alice@example.com |
| 2 | Bob | bob@example.com |
| 3 | Carol | carol@example.com |

关系模型中的基本术语如下。

| 关系模型术语 | 英文 | SQL 中的对应概念 |
|---|---|---|
| 关系 | Relation | 表的逻辑对应 |
| 元组 | Tuple | 行（Row） |
| 属性 | Attribute | 列（Column） |
| 域 | Domain | 属性允许取值的集合 |
| 关系模式 | Relation Schema | 关系的结构定义 |
| 关系实例 | Relation Instance | 某一时刻的关系数据 |
| 度 | Degree | 属性数量 |
| 基数 | Cardinality | 元组数量 |

上面的用户关系包含三个属性、三个元组，因此其度为 3，当前基数也为 3。

需要注意，数据库设计中的关系基数也常用于描述实体之间是一对一、一对多还是多对多关系，应根据语境区分。

### 3.2 关系的数学表示

假设存在三个属性域：

- $D_1$：用户 ID 的允许取值集合。
- $D_2$：用户名称的允许取值集合。
- $D_3$：电子邮箱的允许取值集合。

则用户关系可以形式化表示为：

$$
R\subseteq D_1\times D_2\times D_3
$$

其中，$\times$ 表示笛卡尔积。

一般而言，一个具有 $n$ 个属性的关系满足：

$$
R\subseteq D_1\times D_2\times\cdots\times D_n
$$

关系中的每一个元组，都是满足关系模式及相关约束的一组属性值。

关系模型的核心特征包括：

- 在经典关系模型中，关系是元组的集合，不包含完全重复的元组。
- 元组之间没有固有的排列顺序。
- 每个属性具有明确的名称与取值域。
- 关系可以通过选择、投影、连接等运算得到新的关系。

SQL 表和查询结果在实践中并不完全等同于数学关系。例如，SQL 默认允许重复行，也支持 `NULL`。因此，SQL 经常采用多重集合（Bag/Multiset）语义，而不是严格的集合语义。

### 3.3 关系模式与关系实例

关系模式描述数据的结构，例如：

```text
users(user_id, name, email)
```

更完整的模式还会指定属性的数据类型、主键、唯一性及其他约束。

关系实例则是某一时刻实际存在于该关系中的数据：

```text
(1, Alice, alice@example.com)
(2, Bob, bob@example.com)
(3, Carol, carol@example.com)
```

关系模式通常相对稳定，而关系实例随着数据插入、更新和删除不断变化。

这与编程语言中的类型定义和具体对象存在一定相似性，但数据库模式还需要负责跨记录和跨关系的数据完整性。

### 3.4 关系代数

关系代数（Relational Algebra）是关系模型的理论基础之一。它定义了一组针对关系进行操作并产生新关系的运算。

| 关系运算 | 数学符号 | 含义 | SQL 对应方式 |
|---|---|---|---|
| 选择 | $\sigma$ | 筛选满足条件的元组 | `WHERE` |
| 投影 | $\pi$ | 提取指定属性 | `SELECT DISTINCT` |
| 并集 | $\cup$ | 合并两个关系中的元组 | `UNION` |
| 交集 | $\cap$ | 获取共同元组 | `INTERSECT` |
| 差集 | $-$ | 获取只属于前一个关系的元组 | `EXCEPT` |
| 笛卡尔积 | $\times$ | 构造所有元组组合 | `CROSS JOIN` |
| 连接 | $\bowtie$ | 按条件组合多个关系 | `JOIN` |
| 重命名 | $\rho$ | 对关系或属性重新命名 | `AS` |

例如，查询 ID 大于 1 的用户名称：

$$
\pi_{\text{name}}
\left(
\sigma_{\text{user\_id}>1}(\text{users})
\right)
$$

对应的 SQL 为：

```sql
SELECT DISTINCT name
FROM users
WHERE user_id > 1;
```

其逻辑过程是先对用户关系执行选择运算，再执行投影运算。

关系代数的一个重要特征是封闭性：对关系执行运算后，仍然可以得到一个关系，因此多个运算可以组合，构成复杂查询。

### 3.5 SQL 是声明式语言

SQL（Structured Query Language，结构化查询语言）是一种主要采用声明式（Declarative）表达方式的数据库语言。

例如：

```sql
SELECT name
FROM users
WHERE user_id > 1;
```

这条 SQL 描述的是希望得到什么数据，而不是逐条规定数据库应当如何遍历、比较或读取数据。

相比之下，Python 可以采用命令式方式表达相同需求：

```python
result = []

for user in users:
    if user["id"] > 1:
        result.append(user["name"])
```

SQL 将具体的执行方式交给数据库管理系统选择。数据库可以根据数据分布、索引、查询条件等信息决定如何完成查询。

因此，SQL 的书写顺序、逻辑处理顺序和数据库实际采用的物理执行顺序并不一定相同。

具体的查询优化与执行机制将在 DB-02 中介绍。

## 4. 关系数据库中的键与完整性约束

关系数据库不仅负责存储数据，还需要保证数据符合业务规则。键（Key）和约束（Constraint）是实现数据完整性的核心机制。

### 4.1 超键、候选键与主键

假设存在以下用户表，并且业务规定用户 ID 和电子邮箱分别具有唯一性。

| user_id | name | email |
|---:|---|---|
| 1 | Alice | alice@example.com |
| 2 | Bob | bob@example.com |
| 3 | Carol | carol@example.com |

**超键（Superkey）**是能够唯一标识一个元组的属性集合。

例如，在上述业务约束下，以下属性集合都是超键：

$$
\{\text{user\_id}\}
$$

$$
\{\text{email}\}
$$

$$
\{\text{user\_id},\text{name}\}
$$

超键允许包含多余属性。

**候选键（Candidate Key）**是不存在冗余属性的最小超键。删除候选键中的任意一个属性后，该属性集合将不再具有唯一标识元组的能力。

因此，`user_id` 和 `email` 都可以作为候选键，而 `(user_id, name)` 不是候选键，因为其中的 `name` 是多余的。

**主键（Primary Key，PK）**是从候选键中选出、用于主要标识记录的键。未被选为主键的候选键称为备用键（Alternate Key）。

![超键、候选键、主键与备用键的集合关系](assets/01-relational-model-and-sql/02-key-hierarchy.svg)

*图 2：超键、候选键、主键与备用键的关系*

一张 SQL 表最多声明一个主键约束，但可以具有多个候选键和唯一约束。主键也可以由多个属性共同组成。

在 SQL 中，主键具有唯一性和非空性两个基本要求。

```sql
CREATE TABLE users (
    user_id INTEGER PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE
);
```

需要强调，候选键的判断依据是业务规则和数据约束，而不是当前恰好没有重复的数据。例如，即使目前所有用户的姓名都不同，也不能因此认定姓名是候选键。

### 4.2 自然键与代理键

主键可以采用自然键（Natural Key），也可以采用代理键（Surrogate Key）。

| 类型 | 含义 | 示例 |
|---|---|---|
| 自然键 | 具有实际业务含义的标识 | 身份编号、设备编号、产品编码 |
| 代理键 | 为数据库记录专门创建的标识 | 整数 ID、UUID |

例如：

```sql
user_id INTEGER PRIMARY KEY
```

这里的 `user_id` 通常属于代理键。

代理键的优势是标识通常比较稳定，不需要随着业务属性变化而修改。例如，用户更换电子邮箱时，仍然可以通过原来的用户 ID 标识该用户。

但使用代理键并不意味着可以忽略业务唯一性。即使已经设置了 `user_id` 作为主键，业务要求电子邮箱唯一时，仍然应该设置相应的唯一约束。

### 4.3 复合键

复合键（Composite Key）是由多个属性组成的键。

例如，一个会话可以拥有多个标签，一个标签也可以属于多个会话。可以使用以下关系记录标签关联：

| conversation_id | tag_id |
|---:|---:|
| 101 | 1 |
| 101 | 2 |
| 102 | 1 |

单独的 `conversation_id` 和 `tag_id` 都不具有唯一性，但是两者的组合可以唯一标识一条关联记录。

```sql
PRIMARY KEY (conversation_id, tag_id)
```

复合主键可以直接防止同一个会话被重复关联到同一个标签。

### 4.4 外键

外键（Foreign Key，FK）用于建立关系之间的引用约束。

假设一个 AI 对话系统具有用户表和会话表。

**users**

| user_id（PK） | name |
|---:|---|
| 1 | Alice |
| 2 | Bob |
| 3 | Carol |

**conversations**

| conversation_id（PK） | user_id（FK） | title |
|---:|---:|---|
| 101 | 1 | RAG 学习 |
| 102 | 1 | Agent 学习 |
| 103 | 2 | SQL 学习 |
| 104 | 2 | 新会话 |

`conversations.user_id` 引用 `users.user_id`，表示每个会话所属的用户。

![会话表的外键与用户表主键的记录匹配](assets/01-relational-model-and-sql/03-foreign-key.svg)

*图 3：会话表通过外键引用用户表中的记录*

SQL 定义如下：

```sql
CREATE TABLE conversations (
    conversation_id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL,
    title VARCHAR(200) NOT NULL,

    FOREIGN KEY (user_id)
        REFERENCES users(user_id)
);
```

外键具有以下特点：

- 外键可以重复，因此多个会话可以属于同一个用户。
- 外键通常引用另一张表的主键，也可以引用满足要求的唯一键。
- 外键可以引用当前表自身，用于表达树形结构等关系。
- 外键是否允许为 `NULL` 取决于该列是否具有非空约束等条件。
- 当外键具有非空值时，其引用必须满足数据库定义的参照完整性规则。

例如，数据库中不存在 `user_id = 999` 的用户，那么下面的插入操作会违反外键约束：

```sql
INSERT INTO conversations (
    conversation_id,
    user_id,
    title
)
VALUES (105, 999, '测试会话');
```

### 4.5 完整性约束

关系数据库通常讨论以下几类完整性。

| 完整性 | 含义 | 实现方式 |
|---|---|---|
| 实体完整性 | 每个实体应具有有效、唯一的标识 | `PRIMARY KEY` |
| 参照完整性 | 实体之间的引用关系应当有效 | `FOREIGN KEY` |
| 域完整性 | 属性值应满足规定的取值范围 | 数据类型、`CHECK`、`NOT NULL` |
| 业务完整性 | 数据应满足具体业务规则 | 唯一约束、检查约束及业务逻辑等 |

SQL 中常见的约束和字段定义如下。

| 关键字 | 作用 | 示例 |
|---|---|---|
| `PRIMARY KEY` | 定义主键 | `user_id INTEGER PRIMARY KEY` |
| `FOREIGN KEY` | 定义外键 | `REFERENCES users(user_id)` |
| `UNIQUE` | 限制重复值或重复组合 | `email UNIQUE` |
| `NOT NULL` | 禁止空值 | `name NOT NULL` |
| `CHECK` | 检查指定条件 | `CHECK (token_count >= 0)` |
| `DEFAULT` | 定义字段默认值，不属于完整性约束 | `DEFAULT CURRENT_TIMESTAMP` |

例如：

```sql
CREATE TABLE messages (
    message_id INTEGER PRIMARY KEY,
    conversation_id INTEGER NOT NULL
        REFERENCES conversations(conversation_id),

    role VARCHAR(20) NOT NULL
        CHECK (role IN ('user', 'assistant', 'system')),

    content TEXT NOT NULL,

    token_count INTEGER
        CHECK (token_count >= 0)
);
```

该设计规定：

- 每条消息具有唯一标识。
- 每条消息必须属于存在的会话。
- 消息角色必须在允许范围内。
- 消息内容不能为空值，但仍允许空字符串。
- 已知的 Token 数量不能为负数。

这里的 `token_count` 没有设置 `NOT NULL`，因此允许暂时未知。

在 PostgreSQL 中，`CHECK` 条件为 `FALSE` 时才会拒绝记录，条件为 `UNKNOWN` 时并不会拒绝。因此，`CHECK (token_count >= 0)` 本身无法禁止 `NULL`。（参见 [PostgreSQL 18: Constraints](https://www.postgresql.org/docs/18/ddl-constraints.html)。）

### 4.6 外键的删除与更新规则

当被引用的记录发生删除或键值更新时，需要明确数据库应当如何处理引用它的记录。

例如，删除一个用户后，该用户的历史会话应该如何处理？

| 参照动作 | 含义 |
|---|---|
| `NO ACTION` | 当约束检查发现引用关系失效时拒绝操作 |
| `RESTRICT` | 限制被引用记录的删除或键值更新 |
| `CASCADE` | 将删除或键值更新传播到相关记录 |
| `SET NULL` | 将引用字段设置为 `NULL` |
| `SET DEFAULT` | 将引用字段设置为默认值 |

例如：

```sql
conversation_id INTEGER NOT NULL
    REFERENCES conversations(conversation_id)
    ON DELETE CASCADE
```

这意味着删除某个会话时，其关联消息也将被删除。

`NO ACTION` 与 `RESTRICT` 的区别主要体现在约束检查时机等方面。在 PostgreSQL 中，符合条件的 `NO ACTION` 约束可以延迟检查，而 `RESTRICT` 不能采用这种延迟方式。

级联删除并不是越多越好。对于聊天消息等从属数据，级联删除可能符合业务需求；对于财务记录、工业生产记录、审计日志等需要独立保留的数据，则应谨慎使用级联删除。

## 5. 实体关系模型与数据库设计

### 5.1 实体、属性与关系

实体关系模型（Entity-Relationship Model，ER Model）是数据库概念设计中的重要方法。

- **实体（Entity）**：业务系统中需要描述的对象，例如用户、设备、会话、文档。
- **属性（Attribute）**：实体具有的特征，例如用户姓名、设备型号、文档名称。
- **联系（Relationship）**：实体之间的业务关联，例如用户拥有会话、会话包含消息。

实体关系模型用于描述业务世界，而关系模型用于将这些业务概念映射为关系表及其约束。

### 5.2 一对一关系

一对一（One-to-One，1:1）表示一个实体最多对应另一类实体中的一个实例，反方向也是如此。

例如，每个用户最多具有一个独立的用户设置记录。

![用户与用户设置通过共享主键实现一对一关系](assets/01-relational-model-and-sql/04-one-to-one.svg)

*图 4：用户与用户设置的一对一可选关系*

可以通过共享主键实现：

```sql
CREATE TABLE user_settings (
    user_id INTEGER PRIMARY KEY
        REFERENCES users(user_id),

    theme VARCHAR(20) NOT NULL
        DEFAULT 'light'
);
```

`user_settings.user_id` 同时是主键和外键，因此每个用户最多存在一条设置记录。

需要注意，该约束并不能保证每个用户一定拥有设置记录，只能保证最多一个。

### 5.3 一对多关系

一对多（One-to-Many，1:N）是关系数据库中非常常见的关系。

例如：

- 一个用户可以拥有多个会话。
- 一个会话可以包含多条消息。
- 一个知识库可以包含多个文档。
- 一台设备可以产生多条检测记录。

实现方式是在“多”的一侧设置外键。

![用户、会话和消息之间的两级一对多关系](assets/01-relational-model-and-sql/05-one-to-many.svg)

*图 5：AI 对话系统中的两级一对多关系，图中字段名采用简写*

### 5.4 多对多关系

多对多（Many-to-Many，M:N）表示两类实体之间都允许多个关联。

例如，一个会话可以关联多个标签，一个标签也可以关联多个会话。

不能仅依靠在其中一张表中设置一个普通外键来完整表达这种关系。通常需要引入中间关联表（Junction Table）。

![会话和标签通过中间关联表形成多对多关系](assets/01-relational-model-and-sql/06-many-to-many.svg)

*图 6：通过中间关联表将多对多关系拆分为两个一对多关系*

SQL 定义如下：

```sql
CREATE TABLE tags (
    tag_id INTEGER PRIMARY KEY,
    tag_name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE conversation_tags (
    conversation_id INTEGER NOT NULL
        REFERENCES conversations(conversation_id),

    tag_id INTEGER NOT NULL
        REFERENCES tags(tag_id),

    PRIMARY KEY (conversation_id, tag_id)
);
```

中间关联表也可以保存关系本身的属性，例如关联时间、关联人及关联来源。

### 5.5 关系的基数与可选性

仅仅确定一对一、一对多或多对多还不够，还需要明确关系是否允许不存在。

| 表示方式 | 含义 |
|---|---|
| `0..1` | 可以不存在，最多一个 |
| `1` | 必须存在且恰好一个 |
| `0..N` | 可以不存在，也可以存在多个 |
| `1..N` | 至少存在一个，可以存在多个 |

例如，一个用户可以没有会话，因此用户到会话是 `0..N`；每个会话必须属于一个用户，因此会话到用户是 `1`。

外键配合 `NOT NULL` 可以保证会话必须关联用户，但单靠该外键无法保证每个用户至少拥有一个会话。不同方向的业务约束需要分别考虑。

### 5.6 数据库设计的三个层次

| 设计层次 | 主要内容 | 典型产出 |
|---|---|---|
| 概念设计 | 识别业务实体、属性、关系及规则 | ER 模型 |
| 逻辑设计 | 将概念模型映射为关系表、键和约束 | 关系模式 |
| 物理设计 | 选择存储结构、索引及其他实现策略 | 具体数据库实现 |

例如：

```text
概念设计：用户拥有会话，会话包含消息

逻辑设计：
users(user_id, name, email)
conversations(conversation_id, user_id, title)
messages(message_id, conversation_id, role, content)

物理设计：选择 PostgreSQL、索引及具体存储策略
```

本篇重点是概念设计和逻辑设计，物理设计将在 DB-02 中继续讨论。

## 6. 函数依赖与数据库范式

### 6.1 为什么需要数据库规范化

假设直接使用一张表保存用户、会话和消息信息。

| message_id | conversation_id | user_id | user_name | title | content |
|---:|---:|---:|---|---|---|
| 1001 | 101 | 1 | Alice | RAG 学习 | 什么是 RAG？ |
| 1002 | 101 | 1 | Alice | RAG 学习 | RAG 是…… |
| 1003 | 102 | 1 | Alice | Agent 学习 | 什么是 Agent？ |
| 1004 | 103 | 2 | Bob | SQL 学习 | 什么是 SQL？ |

这种设计可以直接查询完整信息，但存在明显的数据冗余。

当用户 Alice 修改姓名时，需要更新其所有历史消息中的 `user_name`；当一个会话尚未产生消息时，难以在这种以消息为基本记录单位的表中独立保存会话。

这类问题通常称为数据异常（Data Anomalies）。

| 异常类型 | 含义 | 示例 |
|---|---|---|
| 插入异常 | 无法独立插入某类业务事实 | 没有消息时无法正常保存会话 |
| 更新异常 | 同一事实存储多次，修改时容易产生不一致 | 修改用户名需要更新多行 |
| 删除异常 | 删除某类事实时意外丢失其他事实 | 删除最后一条消息时丢失会话信息 |

数据库规范化（Normalization）就是通过分析数据依赖关系，对关系模式进行合理分解，以减少不必要的数据冗余和相关异常。

### 6.2 函数依赖

函数依赖（Functional Dependency，FD）用于描述属性之间的决定关系。

假设关系中存在属性集合 $X$ 和 $Y$。如果任意两个元组的 $X$ 值相同，就必然具有相同的 $Y$ 值，那么称 $X$ 函数决定 $Y$。

表示为：

$$
X\rightarrow Y
$$

对于前面的 AI 对话系统：

$$
\text{user\_id}\rightarrow\text{user\_name}
$$

表示给定用户 ID，可以唯一确定该用户当前的名称。

类似地：

$$
\text{conversation\_id}
\rightarrow
\text{user\_id},\text{title}
$$

$$
\text{message\_id}
\rightarrow
\text{conversation\_id},\text{content}
$$

函数依赖来自实际业务语义，而不是当前数据中偶然出现的规律。

例如，当前所有名称为 Alice 的消息都来自用户 1，并不意味着下面的函数依赖一定成立：

$$
\text{user\_name}\rightarrow\text{user\_id}
$$

因为未来可能出现同名用户。

### 6.3 属性闭包与候选键

给定一组函数依赖，属性集合 $X$ 的闭包（Attribute Closure）记为 $X^+$，表示从 $X$ 出发，根据函数依赖能够推导出的所有属性。

假设：

$$
A\rightarrow B
$$

$$
B\rightarrow C
$$

那么：

$$
A^+=\{A,B,C\}
$$

如果关系模式只有 A、B、C 三个属性，那么 A 可以决定全部属性，因此 A 是超键；如果 A 不包含可删除的冗余属性，它就是候选键。

函数依赖的一些基本推理规则称为 Armstrong 公理：

| 规则 | 含义 |
|---|---|
| 自反律 | 若 $Y\subseteq X$，则 $X\rightarrow Y$ |
| 增广律 | 若 $X\rightarrow Y$，则 $XZ\rightarrow YZ$ |
| 传递律 | 若 $X\rightarrow Y$，且 $Y\rightarrow Z$，则 $X\rightarrow Z$ |

这里的 $XZ$ 和 $YZ$ 表示对应属性集合的并集，而不是数值乘法。

### 6.4 完全依赖、部分依赖与传递依赖

**完全函数依赖（Full Functional Dependency）**：一个属性依赖于整个属性集合，而不依赖于该集合的任何真子集。

例如，假设用户对不同文档的评分具有唯一性，则：

$$
(\text{user\_id},\text{document\_id})
\rightarrow\text{rating}
$$

用户 ID 或文档 ID 单独都不能确定评分，因此评分完全依赖于两者的组合。

**部分函数依赖（Partial Dependency）**：某个属性虽然依赖于整个属性集合，但实际上仅依赖其中一部分。

例如：

$$
(\text{user\_id},\text{document\_id})
\rightarrow\text{user\_name}
$$

而：

$$
\text{user\_id}\rightarrow\text{user\_name}
$$

因此，`user_name` 对上述复合键存在部分依赖。

**传递函数依赖（Transitive Dependency）**：属性之间通过中间属性形成间接决定关系。

例如：

$$
\text{conversation\_id}
\rightarrow
\text{user\_id}
\rightarrow
\text{user\_name}
$$

`user_name` 可以通过 `conversation_id` 间接确定，但其直接业务决定因素是 `user_id`。

### 6.5 第一范式（1NF）

第一范式（First Normal Form，1NF）要求属性按照关系模式所定义的域存储单个值，不在单元格中组织需要作为独立关系事实管理的重复组。

例如：

| conversation_id | title | tags |
|---:|---|---|
| 101 | RAG 学习 | RAG, Embedding, PostgreSQL |
| 102 | Agent 学习 | Agent, MCP |

这里将多个独立标签拼接到一个字符串中，会导致标签查询、唯一性检查及关联管理变得困难。

更合理的关系设计是：

| conversation_id | tag_name |
|---:|---|
| 101 | RAG |
| 101 | Embedding |
| 101 | PostgreSQL |
| 102 | Agent |
| 102 | MCP |

原子性具有业务语义。例如，一个完整地址可以作为一个字符串存储；如果系统需要独立查询省份、城市和街道，则应考虑将它们拆分成独立属性。

同理，现代数据库支持数组和 JSON，并不意味着所有使用数组或 JSON 的设计都必然错误。是否拆分，应结合字段语义、独立查询需求及约束需求进行判断。

### 6.6 第二范式（2NF）

第二范式（Second Normal Form，2NF）要求关系满足 1NF，并且每个非主属性完全依赖于每个候选键。

主属性（Prime Attribute）是属于至少一个候选键的属性。

考虑下面的关系：

```text
conversation_tag_details(
    conversation_id,
    tag_id,
    conversation_title,
    tag_name
)
```

假设唯一候选键为：

$$
(\text{conversation\_id},\text{tag\_id})
$$

但存在以下依赖：

$$
\text{conversation\_id}
\rightarrow\text{conversation\_title}
$$

$$
\text{tag\_id}\rightarrow\text{tag\_name}
$$

两个非主属性分别只依赖于候选键的一部分，因此不满足 2NF。

应将其分解为：

```text
conversations(conversation_id, conversation_title)

tags(tag_id, tag_name)

conversation_tags(conversation_id, tag_id)
```

这样，每张表的属性均围绕相应的实体或关联事实进行组织。

### 6.7 第三范式（3NF）

第三范式（Third Normal Form，3NF）进一步限制不合理的函数依赖。

在常见的单候选键业务表中，可以将其直观理解为：非主属性不应通过另一个非键属性间接依赖于候选键。

例如：

```text
conversations(
    conversation_id,
    title,
    user_id,
    user_name
)
```

假设存在：

$$
\text{conversation\_id}\rightarrow\text{user\_id}
$$

$$
\text{user\_id}\rightarrow\text{user\_name}
$$

那么 `user_name` 通过 `user_id` 传递依赖于会话主键。

应将用户与会话拆分为两个关系：

```text
users(user_id, user_name)

conversations(conversation_id, title, user_id)
```

需要注意，上面的解释是常见业务场景下的简化理解。3NF 的严格定义是，对于任意非平凡函数依赖 $X\rightarrow A$，至少满足以下条件之一：

- $X$ 是超键。
- $A$ 是主属性。

其中，非平凡函数依赖指 $A\notin X$。

### 6.8 BCNF

Boyce-Codd 范式（Boyce-Codd Normal Form，BCNF）比 3NF 更严格。

对于每个非平凡函数依赖：

$$
X\rightarrow A
$$

BCNF 要求 $X$ 必须是超键。

它主要用于处理多个候选键、候选键重叠等情况下，3NF 仍然可能存在的某些冗余问题。

例如，假设某个教学系统满足：

- 每个学生在每门课程中只有一个指导教师。
- 每个指导教师只负责一门课程。
- 一门课程可以拥有多个指导教师。

则关系 `assignments(student, course, instructor)` 存在：

$$
(\text{student},\text{course})
\rightarrow\text{instructor}
$$

$$
\text{instructor}\rightarrow\text{course}
$$

其候选键是 `(student, course)` 和 `(student, instructor)`。由于 `course` 是主属性，该关系可以满足 3NF，但 `instructor` 不是超键，因此不满足 BCNF。

### 6.9 各范式之间的关系

![1NF、2NF、3NF 和 BCNF 的包含关系](assets/01-relational-model-and-sql/07-normal-forms.svg)

*图 7：关系模式满足各级范式的包含关系*

| 范式 | 核心要求 | 主要处理的问题 |
|---|---|---|
| 1NF | 属性按照定义的域组织为单值 | 重复组及不合理的属性组织 |
| 2NF | 非主属性完全依赖于候选键 | 部分依赖 |
| 3NF | 非平凡依赖满足超键或主属性条件 | 常见的传递依赖及相关冗余 |
| BCNF | 非平凡依赖的决定因素必须是超键 | 更严格的函数依赖异常 |

更高级的 4NF 和 5NF 分别涉及多值依赖和连接依赖等问题。在一般 AI 全栈应用的数据库设计中，优先理解 1NF、2NF、3NF 和 BCNF 即可。

### 6.10 无损连接与依赖保持

规范化并不是随意拆分数据库表。

合理的关系模式分解需要关注两个重要性质：

**无损连接（Lossless Join）**：将原关系分解为多个关系后，应能够通过正确的连接重新构造原有关系，不丢失信息，也不产生虚假的元组。

**依赖保持（Dependency Preservation）**：原关系中的函数依赖应尽可能通过分解后的各个关系自身的约束进行检查，而不必每次连接多个关系才能验证。

一般而言，可以构造满足无损连接和依赖保持的 3NF 分解；BCNF 分解虽然能够实现无损连接，但不一定保持全部函数依赖。（参见 [Database Normalization](https://documents.uow.edu.au/~jrg/235/slides/03databasenormalization/03databasenormalization.html) 与 [Database Design — Normalization](https://opentextbc.ca/dbdesign01/chapter/chapter-12-normalization/)。）

这也是实际数据库设计中需要进行范式取舍的原因之一。

### 6.11 反规范化

反规范化（Denormalization）是在明确业务语义和一致性维护机制的前提下，有意识地引入冗余或预计算数据。

例如，在 `conversations` 表中额外保存：

```text
message_count
total_tokens
last_message_at
```

这些信息可以从 `messages` 表计算得到，但为了满足高频查询需求，也可以选择额外保存。

其权衡在于：

| 规范化 | 反规范化 |
|---|---|
| 减少重复存储 | 引入有意的冗余 |
| 更容易维护单一事实来源 | 需要维护派生数据的一致性 |
| 某些查询需要多表连接 | 某些查询可以简化 |
| 适合核心业务数据建模 | 适合有明确查询需求的优化场景 |

还有一种情况是保存历史快照。例如，模型调用记录中保存调用当时的模型价格，即使价格后来发生变化，历史成本也不应改变。这时，历史价格和当前价格代表的是不同的业务事实，不能简单视为需要消除的冗余。

工程上通常应该先建立语义清晰的规范化模型，再根据真实需求决定是否进行反规范化，而不是在设计初期盲目减少 JOIN。

## 7. SQL 语言基础

### 7.1 SQL 的分类

SQL 不仅用于查询数据，还能够定义数据库结构、修改数据、管理权限及控制事务。

根据用途，可以将 SQL 语句进行如下常见分类。这种分类主要用于学习和理解，不同教材的分类方式可能略有差异。

| 分类 | 英文名称 | 作用 | 常见关键字 |
|---|---|---|---|
| DDL | Data Definition Language | 数据定义 | `CREATE`、`ALTER`、`DROP` |
| DML | Data Manipulation Language | 数据操作 | `INSERT`、`UPDATE`、`DELETE` |
| DQL | Data Query Language | 数据查询 | `SELECT` |
| DCL | Data Control Language | 权限控制 | `GRANT`、`REVOKE` |
| TCL | Transaction Control Language | 事务控制 | `BEGIN`、`COMMIT`、`ROLLBACK` |

其中，DQL 有时也被归入广义的 DML。

对于 AI 全栈开发工程师，首先需要熟练掌握 DDL、DML 和 DQL。

### 7.2 SQL 标准与数据库方言

SQL 具有国际标准，但不同关系数据库对标准的支持程度、扩展功能及具体语法存在差异。

例如：

| 功能 | PostgreSQL | MySQL |
|---|---|---|
| 分页查询 | `LIMIT`、`OFFSET` | `LIMIT`、`OFFSET` |
| 自增标识 | `GENERATED ... AS IDENTITY` | `AUTO_INCREMENT` |
| 冲突时插入或更新 | `ON CONFLICT` | `ON DUPLICATE KEY UPDATE` |
| 字符串拼接 | `\|\|` | `CONCAT()` 等 |
| JSON 支持 | `JSON`、`JSONB` | `JSON` |

这些实现差异通常称为 SQL 方言（SQL Dialect）。

学习时应优先掌握通用 SQL 思想，再熟悉主力数据库的特定功能。本篇采用 PostgreSQL 兼容的语法，数据库选型及实现差异在 [DB-07《MySQL 与关系型数据库选型》](07-mysql.md)中介绍。

### 7.3 基础语法约定

SQL 中通常采用以下代码书写方式：

```sql
SELECT user_id, name
FROM users
WHERE user_id = 1;
```

关键字采用大写、表名和列名采用小写，主要是为了提高可读性，并非强制要求。

在 PostgreSQL 中：

```sql
SELECT 'Alice';
```

单引号表示字符串字面量。

```sql
SELECT "user_id"
FROM users;
```

双引号表示引用标识符。

此外，PostgreSQL 会将未加双引号的标识符折叠为小写，而加双引号的标识符保留大小写。因此，工程中通常采用英文小写及下划线命名，避免不必要的标识符引用问题。

SQL 注释可以采用：

```sql
-- 单行注释

/*
多行注释
*/
```

### 7.4 常见数据类型

数据类型定义字段允许存储的数据种类及相关操作。

| 类型 | 用途 | 示例 |
|---|---|---|
| `INTEGER` | 整数 | 用户 ID、消息数量 |
| `BIGINT` | 较大范围的整数 | 大规模记录 ID |
| `NUMERIC(p, s)` | 指定精度和小数位数的数值 | 金额、模型调用费用 |
| `REAL`、`DOUBLE PRECISION` | 浮点数 | 测量值、预测结果 |
| `VARCHAR(n)` | 具有长度限制的字符串 | 用户名称 |
| `TEXT` | 文本 | 聊天内容、文档内容 |
| `BOOLEAN` | 布尔值 | 是否启用 |
| `DATE` | 日期 | 生产日期 |
| `TIMESTAMP` | 日期和时间 | 本地时间记录 |
| `TIMESTAMP WITH TIME ZONE` | 表示时间点 | 跨时区的事件记录 |

数据类型的选择应该反映业务语义。例如，金额通常适合使用精确数值类型，而传感器测量值可以根据精度要求选择浮点类型。

PostgreSQL 特有类型、时间类型语义、UUID、JSONB 和类型选型等内容归 DB-02。

## 8. 数据定义与数据操作

### 8.1 CREATE：创建数据表

接下来的 SQL 示例统一使用一个简化的 AI 对话数据模型。

![SQL 示例的用户、会话、消息关系数据模型](assets/01-relational-model-and-sql/08-example-data-model.svg)

*图 8：后续 SQL 示例使用的关系数据模型*

以下是完整的基础表定义。它替代前文用于解释各个概念的简化建表示例。

```sql
CREATE TABLE users (
    user_id INTEGER PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE
);

CREATE TABLE conversations (
    conversation_id INTEGER PRIMARY KEY,

    user_id INTEGER NOT NULL
        REFERENCES users(user_id)
        ON DELETE RESTRICT,

    title VARCHAR(200) NOT NULL,

    created_at TIMESTAMP WITH TIME ZONE NOT NULL
        DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE messages (
    message_id INTEGER PRIMARY KEY,

    conversation_id INTEGER NOT NULL
        REFERENCES conversations(conversation_id)
        ON DELETE CASCADE,

    role VARCHAR(20) NOT NULL
        CHECK (role IN ('user', 'assistant', 'system')),

    content TEXT NOT NULL,

    token_count INTEGER
        CHECK (token_count >= 0),

    created_at TIMESTAMP WITH TIME ZONE NOT NULL
        DEFAULT CURRENT_TIMESTAMP
);
```

创建表时，需要考虑外键依赖关系。由于会话表引用用户表，消息表引用会话表，因此上述定义按照 `users → conversations → messages` 的顺序创建。

为了便于理解后续示例，这里手动指定整数 ID；实际应用中的自动标识生成将在 DB-02 中介绍。

### 8.2 INSERT：插入数据

插入一条记录：

```sql
INSERT INTO users (user_id, name, email)
VALUES (1, 'Alice', 'alice@example.com');
```

也可以在同一条 SQL 中插入多条记录。

```sql
INSERT INTO users (user_id, name, email)
VALUES
    (2, 'Bob', 'bob@example.com'),
    (3, 'Carol', 'carol@example.com');
```

插入会话：

```sql
INSERT INTO conversations (
    conversation_id, user_id, title, created_at
)
VALUES
    (101, 1, 'RAG 学习', '2026-01-01 09:00:00+00'),
    (102, 1, 'Agent 学习', '2026-01-01 10:00:00+00'),
    (103, 2, 'SQL 学习', '2026-01-01 11:00:00+00'),
    (104, 2, '新会话', '2026-01-01 12:00:00+00');
```

插入消息：

```sql
INSERT INTO messages (
    message_id,
    conversation_id,
    role,
    content,
    token_count,
    created_at
)
VALUES
    (1001, 101, 'user', '什么是 RAG？',
        20, '2026-01-01 09:01:00+00'),

    (1002, 101, 'assistant', 'RAG 是检索增强生成。',
        80, '2026-01-01 09:02:00+00'),

    (1003, 101, 'assistant', '下面进一步解释 RAG。',
        80, '2026-01-01 09:03:00+00'),

    (1004, 102, 'user', '什么是 Agent？',
        30, '2026-01-01 10:01:00+00'),

    (1005, 102, 'assistant', 'Agent 是智能体。',
        NULL, '2026-01-01 10:02:00+00'),

    (1006, 103, 'user', '什么是 SQL？',
        50, '2026-01-01 11:01:00+00');
```

后续查询统一基于以下消息数据，省略部分字段。

| message_id | conversation_id | role | token_count |
|---:|---:|---|---:|
| 1001 | 101 | user | 20 |
| 1002 | 101 | assistant | 80 |
| 1003 | 101 | assistant | 80 |
| 1004 | 102 | user | 30 |
| 1005 | 102 | assistant | NULL |
| 1006 | 103 | user | 50 |

其中，Carol 没有任何会话，会话 104 没有任何消息，消息 1005 的 Token 数量未知。这些数据用于帮助理解外连接、空值及聚合查询的边界情况。

### 8.3 UPDATE：更新数据

更新指定用户的姓名：

```sql
UPDATE users
SET name = 'Alice Chen'
WHERE user_id = 1;
```

同时更新多个字段：

```sql
UPDATE conversations
SET
    title = 'RAG 与向量检索',
    user_id = 2
WHERE conversation_id = 101;
```

更新操作必须满足数据表的相关约束。

尤其需要注意，如果省略 `WHERE`：

```sql
UPDATE users
SET name = 'Unknown';
```

那么所有用户记录都会被更新。

在 PostgreSQL 中，可以使用 `RETURNING` 获取被修改的数据。

```sql
UPDATE messages
SET token_count = 60
WHERE message_id = 1005
RETURNING message_id, token_count;
```

本节及后续的数据修改示例均用于说明语法，独立于第 8.2 节的初始数据。后续查询结果仍然以初始数据为准。

### 8.4 DELETE：删除数据

删除指定消息：

```sql
DELETE FROM messages
WHERE message_id = 1006;
```

删除指定会话的全部消息：

```sql
DELETE FROM messages
WHERE conversation_id = 101;
```

如果省略 `WHERE`，则会删除目标表中的全部记录：

```sql
DELETE FROM messages;
```

删除操作仍然会受到外键约束及级联删除规则的影响。

例如，本篇定义了消息表对会话表的 `ON DELETE CASCADE`，因此删除会话 101 时，它的关联消息也会被删除。

### 8.5 ALTER：修改表结构

增加字段：

```sql
ALTER TABLE conversations
ADD COLUMN archived BOOLEAN NOT NULL DEFAULT FALSE;
```

修改字段名称：

```sql
ALTER TABLE conversations
RENAME COLUMN archived TO is_archived;
```

增加约束：

```sql
ALTER TABLE users
ADD CONSTRAINT users_name_not_empty
CHECK (name <> '');
```

`ALTER TABLE` 用于修改已经存在的数据表结构。

需要注意，表结构修改可能受到已有数据的限制。例如，如果某一列已经存在重复值，则不能直接成功增加唯一约束，除非先解决已有数据的冲突。

数据库版本管理及 Alembic 迁移归 BE-04。

### 8.6 DELETE、TRUNCATE 与 DROP

这三个关键字经常在数据库学习中被混淆。

| 操作 | 作用 | 是否保留表结构 | 是否支持 WHERE |
|---|---|---|---|
| `DELETE` | 删除满足条件的记录 | 是 | 是 |
| `TRUNCATE` | 清空指定表 | 是 | 否 |
| `DROP TABLE` | 删除表及其定义 | 否 | 否 |

例如：

```sql
DELETE FROM messages
WHERE conversation_id = 101;
```

```sql
TRUNCATE TABLE messages;
```

```sql
DROP TABLE messages;
```

这些操作在事务、锁、触发器和依赖处理等方面存在数据库实现差异，不应该仅凭操作名称推断其是否可以回滚。

### 8.7 UPSERT

UPSERT 是 UPDATE 与 INSERT 的组合概念，用于表达：不存在对应记录时插入，发生指定冲突时更新或执行其他预定义行为。

PostgreSQL 提供 `INSERT ... ON CONFLICT` 语法。

```sql
INSERT INTO users (user_id, name, email)
VALUES (1, 'Alice Chen', 'alice@example.com')
ON CONFLICT (user_id)
DO UPDATE SET
    name = EXCLUDED.name,
    email = EXCLUDED.email;
```

`EXCLUDED` 表示本次原本尝试插入的记录。

UPSERT 适用于某些同步数据、保存配置等场景，但必须明确冲突依据以及哪些字段允许被覆盖。它并不自动解决所有业务幂等性问题。

## 9. SELECT 与基础查询

### 9.1 基本查询

查询数据表中的所有列：

```sql
SELECT *
FROM users;
```

查询指定列：

```sql
SELECT user_id, name
FROM users;
```

查询时，可以使用 `AS` 设置结果列的别名。

```sql
SELECT
    user_id AS id,
    name AS user_name
FROM users;
```

别名改变的是查询输出中的列名称，并不会修改原始数据表的结构。

工程中通常建议明确指定需要返回的字段，而不是在所有查询中使用 `SELECT *`。这样可以减少无关数据传输，并使查询结果结构更加明确。

### 9.2 WHERE：条件筛选

查询 Token 数量大于 30 的消息：

```sql
SELECT message_id, token_count
FROM messages
WHERE token_count > 30;
```

SQL 的常见比较运算符包括：

| 运算符 | 含义 |
|---|---|
| `=` | 等于 |
| `<>` | 不等于 |
| `>` | 大于 |
| `<` | 小于 |
| `>=` | 大于或等于 |
| `<=` | 小于或等于 |

多个条件可以使用 `AND`、`OR` 和 `NOT` 组合。

```sql
SELECT message_id, token_count
FROM messages
WHERE role = 'assistant'
    AND token_count >= 50;
```

通常应使用括号明确复杂条件的组合关系。

```sql
SELECT *
FROM messages
WHERE conversation_id = 101
    AND (
        role = 'user'
        OR role = 'assistant'
    );
```

### 9.3 IN、BETWEEN 与 LIKE

`IN` 判断一个值是否属于指定值列表：

```sql
SELECT *
FROM conversations
WHERE conversation_id IN (101, 102);
```

`BETWEEN` 表示包含两个边界的范围判断：

```sql
SELECT *
FROM messages
WHERE token_count BETWEEN 20 AND 50;
```

等价于：

```sql
WHERE token_count >= 20
    AND token_count <= 50
```

`LIKE` 用于字符串模式匹配：

```sql
SELECT *
FROM conversations
WHERE title LIKE '%学习%';
```

其中：

- `%` 匹配任意数量的字符，包括零个字符。
- `_` 匹配一个字符。

PostgreSQL 还提供 `ILIKE`，用于不区分大小写的模式匹配，具体匹配行为与数据库的区域设置等因素有关。

`LIKE` 是字符串匹配，不等同于全文检索，也不等同于基于 Embedding 的语义检索。

### 9.4 NULL 与三值逻辑

`NULL` 表示缺失、未知或不适用的值。

它不同于：

- 数值 `0`。
- 空字符串 `''`。
- 布尔值 `FALSE`。
- 字符串 `'NULL'`。

例如：

```text
token_count = 0
```

表示已经知道 Token 数量为零。

```text
token_count = NULL
```

表示 Token 数量未知或尚未记录。

SQL 的逻辑判断除了 `TRUE` 和 `FALSE`，还存在 `UNKNOWN`，称为三值逻辑（Three-Valued Logic）。

假设某条消息的 `token_count` 为 `NULL`：

| 表达式 | 判断结果 |
|---|---|
| `token_count = 0` | UNKNOWN |
| `token_count > 0` | UNKNOWN |
| `token_count = NULL` | UNKNOWN |
| `token_count <> NULL` | UNKNOWN |
| `token_count IS NULL` | TRUE |
| `token_count IS NOT NULL` | FALSE |

因此，不能使用普通的等号来判断空值。

错误写法：

```sql
SELECT *
FROM messages
WHERE token_count = NULL;
```

正确写法：

```sql
SELECT *
FROM messages
WHERE token_count IS NULL;
```

`WHERE` 只保留条件为 `TRUE` 的记录，条件为 `FALSE` 或 `UNKNOWN` 的记录都会被过滤掉。（参见 [PostgreSQL 18: Comparison Functions and Operators](https://www.postgresql.org/docs/18/functions-comparison.html)。）

常见的三值逻辑关系包括：

| A | B | A AND B | A OR B |
|---|---|---|---|
| TRUE | UNKNOWN | UNKNOWN | TRUE |
| FALSE | UNKNOWN | FALSE | UNKNOWN |
| UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |

同时，`NOT UNKNOWN` 仍然是 `UNKNOWN`。

这也是下面的两个查询不能保证覆盖所有记录的原因：

```sql
WHERE token_count > 50
```

```sql
WHERE NOT (token_count > 50)
```

当 `token_count` 为 `NULL` 时，记录不会出现在任一查询结果中。

### 9.5 COALESCE 与 CASE

`COALESCE` 返回参数列表中第一个非空值。

```sql
SELECT
    message_id,
    COALESCE(token_count, 0) AS displayed_tokens
FROM messages;
```

它可以用于显示默认值，但不应该无条件将未知值解释为零。

例如，如果 Token 数量未知，直接将其按零计算可能导致模型调用成本被低估。

`CASE` 用于条件判断：

```sql
SELECT
    message_id,
    CASE
        WHEN token_count IS NULL THEN '未知'
        WHEN token_count >= 50 THEN '较高'
        ELSE '较低'
    END AS token_level
FROM messages;
```

`CASE` 也可以用于分类统计、条件计算和数据映射。

### 9.6 DISTINCT：去重

查询当前有哪些不同的会话 ID：

```sql
SELECT DISTINCT conversation_id
FROM messages;
```

结果集合包含：

| conversation_id |
|---:|
| 101 |
| 102 |
| 103 |

`DISTINCT` 是针对整个输出行进行去重，而不是分别对每一列进行去重。

例如：

```sql
SELECT DISTINCT conversation_id, role
FROM messages;
```

这里去除的是 `(conversation_id, role)` 完全重复的组合。

在复杂 JOIN 中，不应该为了消除意外的重复行而盲目加入 `DISTINCT`，应当首先检查连接关系及查询目标。

### 9.7 ORDER BY：排序

按照 Token 数量降序排列：

```sql
SELECT message_id, token_count
FROM messages
ORDER BY token_count DESC NULLS LAST;
```

`ASC` 表示升序，`DESC` 表示降序。`NULLS FIRST` 和 `NULLS LAST` 可以明确空值的排序位置。

如果多个记录具有相同排序值，可以指定次级排序字段：

```sql
SELECT message_id, token_count
FROM messages
ORDER BY
    token_count DESC NULLS LAST,
    message_id ASC;
```

在 PostgreSQL 中，如果没有指定空值排序规则，降序排序默认将 `NULL` 放在前面，而升序排序默认将 `NULL` 放在后面。

**没有 `ORDER BY` 的查询不保证结果的排列顺序。**

不能因为记录恰好按照插入顺序或主键顺序返回，就将这种现象当作数据库的行为保证。

### 9.8 LIMIT 与 OFFSET：分页

查询前两条消息：

```sql
SELECT *
FROM messages
ORDER BY message_id
LIMIT 2;
```

跳过前两条消息，再查询两条：

```sql
SELECT *
FROM messages
ORDER BY message_id
LIMIT 2 OFFSET 2;
```

**SQL 分页原理演示**

![每页两条和每页三条时 LIMIT、OFFSET 与记录位置的关系](assets/01-relational-model-and-sql/pagination.svg)

每页记录数为 2 或 3 时，对六条示例记录执行 `SELECT * FROM messages ORDER BY message_id LIMIT ... OFFSET ...;`，结果如下。表中展示消息 ID、会话 ID、Token 数三个字段。

| 每页记录数 | 页码 | LIMIT | OFFSET | 消息 ID | 会话 ID | Token 数 |
|---:|---|---:|---:|---|---|---|
| 2 | 1 / 3 | 2 | 0 | 1001、1002 | 101、101 | 20、80 |
| 2 | 2 / 3 | 2 | 2 | 1003、1004 | 101、102 | 80、30 |
| 2 | 3 / 3 | 2 | 4 | 1005、1006 | 102、103 | NULL、50 |
| 3 | 1 / 2 | 3 | 0 | 1001、1002、1003 | 101、101、101 | 20、80、80 |
| 3 | 2 / 2 | 3 | 3 | 1004、1005、1006 | 102、102、103 | 30、NULL、50 |

这种分页方式通常称为偏移量分页（Offset Pagination）。

其优点是简单、易于理解，并支持按照页码访问数据。但当数据量较大或数据在分页期间发生变化时，可能出现效率下降、重复记录或遗漏记录的问题。

另一种方式是基于上次查询位置继续获取数据，即键集分页（Keyset Pagination）。

例如，上一次查询返回的最后一条消息 ID 为 1002：

```sql
SELECT *
FROM messages
WHERE message_id > 1002
ORDER BY message_id
LIMIT 2;
```

无论采用哪种分页方式，都应该具有明确、稳定的排序规则。

API 层的分页契约归 [BE-01《RESTful API 与接口设计》](../04-backend/01-api-design.md)，相关查询性能归 [DB-02《PostgreSQL 与数据库原理》](02-postgresql.md)。

## 10. 聚合查询

### 10.1 聚合函数

聚合函数（Aggregate Function）对多条记录进行计算，得到汇总结果。

| 函数 | 含义 |
|---|---|
| `COUNT()` | 统计数量 |
| `SUM()` | 求和 |
| `AVG()` | 求平均值 |
| `MAX()` | 求最大值 |
| `MIN()` | 求最小值 |

例如：

```sql
SELECT
    COUNT(*) AS message_count,
    COUNT(token_count) AS known_count,
    SUM(token_count) AS total_tokens,
    AVG(token_count) AS avg_tokens,
    MAX(token_count) AS max_tokens,
    MIN(token_count) AS min_tokens
FROM messages;
```

根据第 8.2 节的示例数据，预期结果为：

| 指标 | 函数 | 结果 |
|---|---|---:|
| 消息数量 | `COUNT(*)` | 6 |
| 已知数量 | `COUNT(token_count)` | 5 |
| 已知 Token 总数 | `SUM()` | 260 |
| 已知值平均数 | `AVG()` | 52 |
| 最大值 | `MAX()` | 80 |
| 最小值 | `MIN()` | 20 |

这里的平均值为：

$$
\frac{20+80+80+30+50}{5}=52
$$

不是除以全部六条消息。

原因在于：

- `COUNT(*)` 统计输入记录数量。
- `COUNT(column)` 统计指定表达式非空的记录数量。
- 常用的 `SUM`、`AVG`、`MAX`、`MIN` 忽略输入中的 `NULL`。
- 在没有输入记录的情况下，`COUNT` 返回 0，而 `SUM` 等通常返回 `NULL`。（参见 [PostgreSQL 18: Aggregate Functions](https://www.postgresql.org/docs/18/functions-aggregate.html)。）

### 10.2 GROUP BY：分组聚合

`GROUP BY` 根据指定字段对记录分组，然后分别对各组计算聚合结果。

例如，统计每个会话的消息数量。

```sql
SELECT
    conversation_id,
    COUNT(*) AS message_count
FROM messages
GROUP BY conversation_id;
```

![分组前的消息记录与分组后的 COUNT 统计结果](assets/01-relational-model-and-sql/09-group-by.svg)

*图 9：GROUP BY 将相同分组键的记录归组，再对各组执行聚合*

输出结果：

| conversation_id | message_count |
|---:|---:|
| 101 | 3 |
| 102 | 2 |
| 103 | 1 |

每个分组产生一条结果记录。

还可以按照多个字段分组：

```sql
SELECT
    conversation_id,
    role,
    COUNT(*) AS message_count
FROM messages
GROUP BY conversation_id, role;
```

此时的分组粒度是“每个会话中的每种消息角色”。

### 10.3 SELECT 中的分组字段限制

考虑以下查询：

```sql
SELECT
    conversation_id,
    content,
    COUNT(*)
FROM messages
GROUP BY conversation_id;
```

这是一个存在语义问题的查询。

因为一个会话可能包含多条消息，聚合后每个会话只有一行，而数据库无法确定应该选择哪条消息的 `content`。

通常，分组查询的输出字段应该是：

- 分组字段。
- 聚合函数计算结果。
- 能够通过合法的分组表达式或数据库支持的函数依赖规则唯一确定的字段。

如果希望保留每条消息，同时计算对应会话的消息数量，应考虑窗口函数，而不是普通分组聚合。

### 10.4 HAVING：分组后的筛选

查询消息数量不少于两条的会话：

```sql
SELECT
    conversation_id,
    COUNT(*) AS message_count
FROM messages
GROUP BY conversation_id
HAVING COUNT(*) >= 2;
```

结果：

| conversation_id | message_count |
|---:|---:|
| 101 | 3 |
| 102 | 2 |

`WHERE` 和 `HAVING` 的核心区别在于：

| WHERE | HAVING |
|---|---|
| 筛选聚合前的记录 | 筛选聚合后的分组 |
| 决定哪些记录参与聚合 | 决定哪些分组保留在结果中 |
| 通常不能直接引用本层聚合函数 | 可以使用聚合函数 |

例如：

```sql
SELECT
    conversation_id,
    SUM(token_count) AS total_tokens
FROM messages
WHERE role = 'assistant'
GROUP BY conversation_id
HAVING SUM(token_count) > 100;
```

该查询首先筛选助手消息，然后按会话分组，最后只保留已知 Token 总数大于 100 的分组。

### 10.5 条件聚合

条件聚合可以在一次查询中统计多个类别。

例如：

```sql
SELECT
    conversation_id,

    SUM(
        CASE WHEN role = 'user' THEN 1 ELSE 0 END
    ) AS user_count,

    SUM(
        CASE WHEN role = 'assistant' THEN 1 ELSE 0 END
    ) AS assistant_count

FROM messages
GROUP BY conversation_id;
```

PostgreSQL 也支持使用 `FILTER` 表达聚合条件。

```sql
SELECT
    conversation_id,

    COUNT(*) FILTER (
        WHERE role = 'user'
    ) AS user_count,

    COUNT(*) FILTER (
        WHERE role = 'assistant'
    ) AS assistant_count

FROM messages
GROUP BY conversation_id;
```

结果：

| conversation_id | user_count | assistant_count |
|---:|---:|---:|
| 101 | 1 | 2 |
| 102 | 1 | 1 |
| 103 | 1 | 0 |

在实际业务中，条件聚合经常用于模型调用状态统计、工业质量分类统计和业务监控报表。

### 10.6 COUNT DISTINCT

统计拥有消息的不同会话数量：

```sql
SELECT COUNT(DISTINCT conversation_id)
FROM messages;
```

结果为 3。

与 `COUNT(*)` 不同，`COUNT(DISTINCT column)` 统计指定表达式中不同的非空值数量。

## 11. JOIN：多表关联查询

### 11.1 为什么需要 JOIN

规范化设计将用户、会话、消息等不同事实存储于不同的关系表中。

当业务需要查询一条消息所属的用户时，需要将这些关系重新组合起来。

例如，希望得到以下信息：

```text
消息 ID、消息内容、会话标题、用户名称
```

这些数据分别位于 `messages`、`conversations` 和 `users` 中。

JOIN（连接）用于按照特定条件组合多个关系中的记录。

### 11.2 INNER JOIN

内连接（Inner Join）仅保留满足连接条件的记录组合。

```sql
SELECT
    u.name,
    c.conversation_id,
    c.title
FROM users AS u
INNER JOIN conversations AS c
    ON u.user_id = c.user_id;
```

结果：

| name | conversation_id | title |
|---|---:|---|
| Alice | 101 | RAG 学习 |
| Alice | 102 | Agent 学习 |
| Bob | 103 | SQL 学习 |
| Bob | 104 | 新会话 |

Carol 没有会话，因此没有出现在结果中。

这里的 `u` 和 `c` 是表别名。连接条件使用两个表中具有对应业务语义的用户 ID。

JOIN 并不要求参与连接的字段一定具有外键约束，但外键通常能够帮助明确关联语义并保证引用完整性。

### 11.3 LEFT JOIN

左外连接（Left Outer Join）保留左表的所有记录。如果右表中没有匹配记录，则用 `NULL` 填充右表对应字段。

```sql
SELECT
    u.name,
    c.conversation_id,
    c.title
FROM users AS u
LEFT JOIN conversations AS c
    ON u.user_id = c.user_id;
```

结果：

| name | conversation_id | title |
|---|---:|---|
| Alice | 101 | RAG 学习 |
| Alice | 102 | Agent 学习 |
| Bob | 103 | SQL 学习 |
| Bob | 104 | 新会话 |
| Carol | NULL | NULL |

LEFT JOIN 常用于查询全部实体及其可选关联数据。

例如，统计所有会话的消息数量，包括尚未产生消息的会话。

### 11.4 RIGHT JOIN 与 FULL OUTER JOIN

RIGHT JOIN 与 LEFT JOIN 的方向相反，保留右表中的所有记录。

FULL OUTER JOIN 则保留两张表中满足连接条件的记录组合，以及两侧所有未匹配的记录。

为了直观理解各种连接，假设存在两个独立的数据集合：

```text
A = {1, 2, 3}
B = {2, 3, 4}
```

**不同 JOIN 的记录匹配演示**

![INNER、LEFT、RIGHT 与 FULL OUTER JOIN 的四种记录匹配方式](assets/01-relational-model-and-sql/join-types.svg)

以连接字段在各表中均唯一为前提，四种连接的查询形式如下：

```sql
SELECT A.id, B.id
FROM A
INNER JOIN B ON A.id = B.id;

SELECT A.id, B.id
FROM A
LEFT JOIN B ON A.id = B.id;

SELECT A.id, B.id
FROM A
RIGHT JOIN B ON A.id = B.id;

SELECT A.id, B.id
FROM A
FULL OUTER JOIN B ON A.id = B.id;
```

| JOIN 类型 | A.id 与 B.id 的输出记录 | 记录数量 |
|---|---|---:|
| INNER JOIN：仅保留匹配记录 | (2, 2)、(3, 3) | 2 |
| LEFT JOIN：保留全部左表记录 | (1, NULL)、(2, 2)、(3, 3) | 3 |
| RIGHT JOIN：保留全部右表记录 | (2, 2)、(3, 3)、(NULL, 4) | 3 |
| FULL OUTER JOIN：保留两侧记录 | (1, NULL)、(2, 2)、(3, 3)、(NULL, 4) | 4 |

JOIN 的实际语义是产生满足条件的记录组合，而不是简单地对两个集合求交集或并集。因此，记录匹配图比传统的 JOIN 韦恩图更适合解释重复键和一对多关系。

### 11.5 CROSS JOIN

交叉连接（Cross Join）生成两个关系的笛卡尔积。

假设 A 表有 3 条记录，B 表有 4 条记录：

$$
|A\times B|=3\times4=12
$$

```sql
SELECT *
FROM A
CROSS JOIN B;
```

CROSS JOIN 适用于需要组合所有可能选项的场景，例如生成设备与检测项目之间的全部组合。

如果在多表查询中意外遗漏连接条件，也可能产生不希望出现的笛卡尔积。

### 11.6 JOIN 类型总结

| 类型 | 保留的记录 |
|---|---|
| `INNER JOIN` | 两侧满足连接条件的记录组合 |
| `LEFT JOIN` | 匹配组合及左表未匹配记录 |
| `RIGHT JOIN` | 匹配组合及右表未匹配记录 |
| `FULL OUTER JOIN` | 匹配组合及两侧未匹配记录 |
| `CROSS JOIN` | 所有可能的记录组合 |

普通的 JOIN 可以使用等值条件，也可以使用其他合法的比较条件。例如按照时间区间、数值范围进行关联。

### 11.7 多表 JOIN

查询每条消息所属的用户和会话：

```sql
SELECT
    m.message_id,
    u.name,
    c.title,
    m.role,
    m.content
FROM messages AS m

JOIN conversations AS c
    ON m.conversation_id = c.conversation_id

JOIN users AS u
    ON c.user_id = u.user_id;
```

其逻辑关联路径为：

```text
messages
    ↓ conversation_id
conversations
    ↓ user_id
users
```

多表连接时，尤其应使用明确的表别名和连接条件，避免同名字段产生歧义。

### 11.8 JOIN 与记录数量

JOIN 后的结果数量不一定等于原表数量。

例如：

| A.key | A.value |
|---:|---|
| 1 | A1 |
| 1 | A2 |

| B.key | B.value |
|---:|---|
| 1 | B1 |
| 1 | B2 |
| 1 | B3 |

按照 `A.key = B.key` 连接后，每条 A 记录都与三条 B 记录匹配，共产生六条记录。

![两个左表记录分别与三个右表记录匹配](assets/01-relational-model-and-sql/10-join-cardinality.svg)

*图 10：连接键重复时，每个满足条件的记录组合都会进入结果*

对于等值内连接，假设连接值 $k$ 在左表出现 $m_k$ 次，在右表出现 $n_k$ 次，则结果记录数量为：

$$
N_{\mathrm{join}}=\sum_k m_k n_k
$$

这里对能够匹配的连接键值求和。

这解释了为什么一对多及多对多连接容易导致结果行数增长，也解释了某些统计查询为什么会出现重复计数问题。

### 11.9 ON 与 WHERE 的区别

`ON` 用于定义连接条件，`WHERE` 用于筛选连接结果。

在内连接中，将某些条件放在 `ON` 或 `WHERE` 中可以得到相同结果，但在外连接中，两者可能具有不同语义。

例如，查询全部会话及其助手消息：

```sql
SELECT
    c.conversation_id,
    m.message_id
FROM conversations AS c

LEFT JOIN messages AS m
    ON c.conversation_id = m.conversation_id
    AND m.role = 'assistant';
```

该查询保留所有会话，包括没有助手消息的会话。

如果改为：

```sql
SELECT
    c.conversation_id,
    m.message_id
FROM conversations AS c

LEFT JOIN messages AS m
    ON c.conversation_id = m.conversation_id

WHERE m.role = 'assistant';
```

没有匹配助手消息的会话将被排除。右表为空时，`m.role = 'assistant'` 的结果为 `UNKNOWN`，无法通过 `WHERE` 筛选。（参见 [PostgreSQL 18: Table Expressions](https://www.postgresql.org/docs/18/queries-table-expressions.html)。）

**外连接条件位置对结果的影响**

![条件位于 ON 与 WHERE 时的左连接结果对比](assets/01-relational-model-and-sql/on-vs-where.svg)

条件放在 ON：

| 会话 ID | 消息 ID |
|---:|---:|
| 101 | 1002 |
| 101 | 1003 |
| 102 | 1005 |
| 103 | NULL |
| 104 | NULL |

没有助手消息的会话 103 和 104 仍被保留。

条件放在 WHERE：

| 会话 ID | 消息 ID |
|---:|---:|
| 101 | 1002 |
| 101 | 1003 |
| 102 | 1005 |

会话 103 和 104 被 WHERE 条件过滤。

### 11.10 JOIN 与聚合的常见问题

假设希望统计每个会话的消息数量，包括空会话。

```sql
SELECT
    c.conversation_id,
    COUNT(m.message_id) AS message_count
FROM conversations AS c

LEFT JOIN messages AS m
    ON c.conversation_id = m.conversation_id

GROUP BY c.conversation_id
ORDER BY c.conversation_id;
```

结果为：

| conversation_id | message_count |
|---:|---:|
| 101 | 3 |
| 102 | 2 |
| 103 | 1 |
| 104 | 0 |

这里不能简单使用 `COUNT(*)`。

因为 LEFT JOIN 会为没有消息的会话 104 生成一条右表字段均为 `NULL` 的结果记录。`COUNT(*)` 会把这条记录计入数量，而 `COUNT(m.message_id)` 不会。

另一个常见问题是多张一对多表连接后发生重复聚合。

例如，一个会话有三条消息和两个标签，如果将消息表、会话表及标签关联表同时连接，可能得到六条记录。此时直接执行 `SUM(token_count)`，可能将每条消息的 Token 数量重复计算。

更稳妥的方式是先按照会话分别聚合消息和标签，再将聚合结果连接起来。

### 11.11 自连接

自连接（Self Join）是将同一张表以不同别名参与连接。

例如，一个部门可以具有父部门：

```sql
CREATE TABLE departments (
    department_id INTEGER PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    parent_id INTEGER REFERENCES departments(department_id)
);
```

查询部门及其父部门名称：

```sql
SELECT
    d.name AS department_name,
    p.name AS parent_name
FROM departments AS d
LEFT JOIN departments AS p
    ON d.parent_id = p.department_id;
```

自连接经常用于组织结构、分类体系、文档层级和其他具有自引用关系的数据模型。

## 12. 子查询与集合运算

### 12.1 子查询

子查询（Subquery）是嵌套在其他 SQL 语句中的查询。

例如，查询 Token 数量大于全部已知消息平均值的消息：

```sql
SELECT
    message_id,
    token_count
FROM messages
WHERE token_count > (
    SELECT AVG(token_count)
    FROM messages
);
```

内部查询计算平均值 52，外部查询筛选大于该值的记录。

结果：

| message_id | token_count |
|---:|---:|
| 1002 | 80 |
| 1003 | 80 |

子查询根据返回结果及使用位置，可以具有不同形式。

| 类型 | 返回形式 | 常见用途 |
|---|---|---|
| 标量子查询 | 单个值 | 比较、计算 |
| 单列子查询 | 一列、零到多行 | `IN`、`ANY`、`ALL` |
| 行子查询 | 一组列组成的单行结果 | 行值比较 |
| 表子查询 | 一个关系形式的结果 | `FROM`、JOIN |

标量子查询如果返回多条记录，通常会产生错误；如果没有返回任何记录，则其结果为 `NULL`。

### 12.2 IN 子查询

查询存在助手消息的会话：

```sql
SELECT
    conversation_id,
    title
FROM conversations
WHERE conversation_id IN (
    SELECT conversation_id
    FROM messages
    WHERE role = 'assistant'
);
```

内部查询返回满足条件的会话 ID，外部查询判断当前会话 ID 是否属于该结果。

本例返回会话 101 和 102。

### 12.3 EXISTS 子查询

`EXISTS` 判断子查询是否至少返回一条记录。

```sql
SELECT
    c.conversation_id,
    c.title
FROM conversations AS c
WHERE EXISTS (
    SELECT 1
    FROM messages AS m
    WHERE m.conversation_id = c.conversation_id
        AND m.role = 'assistant'
);
```

只要存在一条满足条件的消息，当前会话就符合查询要求。

`SELECT 1` 中的 `1` 不表示查询第一条记录，而是表明这里关注的是记录是否存在，而不是其具体输出字段。

对应地，可以使用 `NOT EXISTS` 查询尚未产生任何消息的会话。

```sql
SELECT
    c.conversation_id,
    c.title
FROM conversations AS c
WHERE NOT EXISTS (
    SELECT 1
    FROM messages AS m
    WHERE m.conversation_id = c.conversation_id
);
```

结果为会话 104。

### 12.4 NOT IN 与 NULL

`NOT IN` 具有一个需要特别注意的空值问题。

考虑：

```sql
SELECT 50 NOT IN (20, NULL);
```

它的逻辑相当于判断：

```sql
50 <> 20 AND 50 <> NULL
```

结果为：

```text
TRUE AND UNKNOWN = UNKNOWN
```

因此，如果子查询返回的值集合包含 `NULL`，`NOT IN` 可能无法得到预期结果。（参见 [PostgreSQL 18: Subquery Expressions](https://www.postgresql.org/docs/18/functions-subquery.html)。）

对于表达“某条关联记录不存在”的业务需求，通常优先考虑语义明确的 `NOT EXISTS`。

### 12.5 相关子查询

相关子查询（Correlated Subquery）是引用外层查询字段的子查询。

例如，查询每个会话及其消息数量：

```sql
SELECT
    c.conversation_id,
    c.title,

    (
        SELECT COUNT(*)
        FROM messages AS m
        WHERE m.conversation_id = c.conversation_id
    ) AS message_count

FROM conversations AS c;
```

内部查询依赖外部查询中的 `c.conversation_id`。

![外层会话记录与内部匹配计数的对应关系](assets/01-relational-model-and-sql/11-correlated-subquery.svg)

*图 11：相关子查询的逻辑含义是根据外层记录确定内部查询条件*

这里描述的是查询语义，而不一定是数据库实际采用的执行算法。数据库优化器可能将某些相关子查询转换为其他等价执行方式。

### 12.6 FROM 子查询

子查询也可以作为一个派生表（Derived Table）参与后续查询。

```sql
SELECT
    stats.conversation_id,
    stats.message_count
FROM (
    SELECT
        conversation_id,
        COUNT(*) AS message_count
    FROM messages
    GROUP BY conversation_id
) AS stats
WHERE stats.message_count >= 2;
```

内部查询先生成会话统计结果，外部查询再对该结果进行筛选。

这种方式适合将复杂查询分成多个逻辑层次。

### 12.7 UNION、INTERSECT 与 EXCEPT

SQL 支持对具有兼容输出结构的查询结果执行集合运算。

假设：

```text
A：存在用户消息的会话 = {101, 102, 103}
B：存在助手消息的会话 = {101, 102}
```

| 运算 | 含义 | 结果 |
|---|---|---|
| `UNION` | 合并并去重 | 101、102、103 |
| `INTERSECT` | 获取共同记录 | 101、102 |
| `EXCEPT` | 获取 A 中存在而 B 中不存在的记录 | 103 |

例如：

```sql
SELECT conversation_id
FROM messages
WHERE role = 'user'

EXCEPT

SELECT conversation_id
FROM messages
WHERE role = 'assistant';
```

该查询得到存在用户消息、但不存在助手消息的会话。

### 12.8 UNION 与 UNION ALL

`UNION` 会对合并结果去重，而 `UNION ALL` 保留所有输入记录，包括重复记录。

```sql
SELECT conversation_id
FROM messages
WHERE role = 'user'

UNION ALL

SELECT conversation_id
FROM messages
WHERE role = 'assistant';
```

两者不仅在性能方面可能存在区别，更重要的是其数据语义不同。

- 如果目标是获得不同实体的集合，应考虑 `UNION`。
- 如果目标是合并原始事件、日志或记录，应考虑 `UNION ALL`。

集合运算要求参与运算的查询具有相同的输出列数，而且对应列的数据类型能够兼容。

## 13. 公用表表达式与视图

### 13.1 CTE

公用表表达式（Common Table Expression，CTE）通过 `WITH` 为一个 SQL 语句定义具有名称的查询结果。

例如：

```sql
WITH conversation_stats AS (
    SELECT
        conversation_id,
        COUNT(*) AS message_count,
        SUM(token_count) AS total_tokens
    FROM messages
    GROUP BY conversation_id
)

SELECT
    conversation_id,
    message_count,
    total_tokens
FROM conversation_stats
WHERE message_count >= 2;
```

该查询先定义 `conversation_stats`，然后在主查询中引用它。

与深层嵌套子查询相比，CTE 可以通过具有业务含义的名称组织复杂查询，使逻辑更加清晰。

### 13.2 多阶段 CTE

CTE 特别适合需要多阶段计算的查询。

例如，统计每个用户的消息总数和已知 Token 总数：

```sql
WITH conversation_stats AS (
    SELECT
        conversation_id,
        COUNT(*) AS message_count,
        SUM(token_count) AS total_tokens
    FROM messages
    GROUP BY conversation_id
),

user_stats AS (
    SELECT
        c.user_id,
        SUM(s.message_count) AS message_count,
        SUM(s.total_tokens) AS total_tokens
    FROM conversations AS c
    JOIN conversation_stats AS s
        ON c.conversation_id = s.conversation_id
    GROUP BY c.user_id
)

SELECT
    u.name,
    COALESCE(s.message_count, 0) AS message_count,
    s.total_tokens
FROM users AS u
LEFT JOIN user_stats AS s
    ON u.user_id = s.user_id;
```

![从原始消息到会话统计、用户统计和最终查询的 CTE 数据流](assets/01-relational-model-and-sql/12-multi-stage-cte.svg)

*图 12：通过 CTE 将复杂统计拆分为具有明确数据粒度的多个查询阶段*

预期结果如下：

| name | message_count | total_tokens |
|---|---:|---:|
| Alice | 5 | 210 |
| Bob | 1 | 50 |
| Carol | 0 | NULL |

其中，Alice 的 Token 总数仅包含已知值；Carol 没有消息，因此不存在可汇总的 Token 数量。

这里保留 `total_tokens` 的空值，而将 `message_count` 的空值转换为零，是基于两个指标不同的业务含义。

### 13.3 CTE 是否会创建临时表

CTE 只在当前 SQL 语句的作用范围内有效。它是一种命名查询结构，并不等同于通过 `CREATE TEMP TABLE` 创建临时表。

PostgreSQL 对符合条件的 CTE 可以进行内联等优化，也可以采用物化计算。具体行为取决于查询结构及相关设置。（参见 [PostgreSQL 18: WITH Queries](https://www.postgresql.org/docs/18/queries-with.html)。）

因此，不应该简单认为 CTE 一定比子查询快，或一定会先生成一张独立的物理表。

### 13.4 递归 CTE

递归 CTE（Recursive CTE）可以用于处理层级数据或递归关系，例如组织结构、分类树和任务依赖关系。

一个最简单的递归示例是生成 1 到 5 的整数：

```sql
WITH RECURSIVE numbers(n) AS (
    SELECT 1

    UNION ALL

    SELECT n + 1
    FROM numbers
    WHERE n < 5
)

SELECT n
FROM numbers
ORDER BY n;
```

其逻辑由两个部分组成：

- 初始项（Anchor Term）：提供递归的起始记录。
- 递归项（Recursive Term）：引用前一轮结果，继续产生新记录。

![递归 CTE 从初始值 1 迭代至 5 并终止](assets/01-relational-model-and-sql/13-recursive-cte.svg)

*图 13：递归 CTE 的迭代计算过程*

递归查询必须考虑终止条件。处理具有环路的层级数据时，还需要考虑循环检测，防止查询持续生成记录。

### 13.5 视图

视图（View）是为一条查询定义的、可以像关系表一样引用的数据库对象。

例如：

```sql
CREATE VIEW conversation_message_counts AS
SELECT
    c.conversation_id,
    COUNT(m.message_id) AS message_count
FROM conversations AS c
LEFT JOIN messages AS m
    ON c.conversation_id = m.conversation_id
GROUP BY c.conversation_id;
```

创建视图后：

```sql
SELECT *
FROM conversation_message_counts
WHERE message_count >= 2;
```

普通视图一般保存查询定义，而不是独立保存查询结果。

| 对象 | 生命周期 | 主要用途 |
|---|---|---|
| 子查询 | 当前查询范围 | 嵌套计算 |
| CTE | 当前 SQL 语句 | 组织复杂查询 |
| 普通视图 | 持续存在，直到删除 | 复用查询定义、提供数据抽象 |
| 临时表 | 通常与数据库会话或事务相关 | 保存中间数据 |
| 普通表 | 持续存在，直到删除 | 保存业务数据 |

视图可以简化业务查询，但不应将其直接等同于完整的访问控制机制。

## 14. 窗口函数

### 14.1 为什么需要窗口函数

普通聚合函数会将多条记录汇总为一条记录。

例如：

```sql
SELECT
    conversation_id,
    AVG(token_count)
FROM messages
GROUP BY conversation_id;
```

得到每个会话的平均 Token 数量，但失去了每条消息的独立信息。

假设现在希望同时获取：

- 每条消息的 Token 数量。
- 该消息所在会话的平均 Token 数量。
- 当前消息与会话平均值之间的差异。

这时就可以使用窗口函数（Window Function）。

```sql
SELECT
    message_id,
    conversation_id,
    token_count,

    AVG(token_count) OVER (
        PARTITION BY conversation_id
    ) AS conversation_avg

FROM messages;
```

窗口函数能够在保留原始查询行的同时，对与当前行相关的一组记录进行计算。（参见 [PostgreSQL 18: Window Functions Tutorial](https://www.postgresql.org/docs/18/tutorial-window.html)。）

### 14.2 GROUP BY 与窗口函数的区别

![普通聚合与窗口聚合对相同三条消息的计算结果对比](assets/01-relational-model-and-sql/14-group-by-vs-window.svg)

*图 14：普通聚合改变结果粒度，窗口函数保留查询行的独立性*

| 特征 | GROUP BY | 窗口函数 |
|---|---|---|
| 结果粒度 | 每个分组产生汇总行 | 保留参与计算的查询行 |
| 原始记录 | 聚合后通常不再独立保留 | 保留 |
| 常见用途 | 数量、平均值、分类统计 | 排名、累计值、移动平均、前后记录比较 |
| 关键语法 | `GROUP BY` | `OVER()` |

### 14.3 OVER、PARTITION BY 与 ORDER BY

窗口函数的一般形式为：

```sql
function_name(...) OVER (
    PARTITION BY ...
    ORDER BY ...
    ROWS BETWEEN ... AND ...
)
```

其三个主要组成部分分别是：

| 组成部分 | 作用 |
|---|---|
| `PARTITION BY` | 将输入记录划分为独立计算的分区 |
| `ORDER BY` | 定义分区内部的计算顺序 |
| Window Frame | 定义当前行参与计算的具体记录范围 |

`PARTITION BY` 与 `GROUP BY` 有相似的分组思想，但窗口分区不会将记录合并为一条。

如果不指定 `PARTITION BY`，通常将窗口函数接收到的全部记录作为一个分区。

窗口内部的 `ORDER BY` 与最终查询结果的 `ORDER BY` 是不同的概念。前者决定窗口计算顺序，后者决定最终结果展示顺序。

### 14.4 ROW_NUMBER、RANK 与 DENSE_RANK

这三个函数主要用于排序编号和排名计算。

```sql
SELECT
    message_id,
    token_count,

    ROW_NUMBER() OVER (
        ORDER BY token_count DESC, message_id
    ) AS row_num,

    RANK() OVER (
        ORDER BY token_count DESC
    ) AS rank_num,

    DENSE_RANK() OVER (
        ORDER BY token_count DESC
    ) AS dense_rank_num

FROM messages
WHERE conversation_id = 101

ORDER BY token_count DESC, message_id;
```

结果：

| message_id | token_count | ROW_NUMBER | RANK | DENSE_RANK |
|---:|---:|---:|---:|---:|
| 1002 | 80 | 1 | 1 | 1 |
| 1003 | 80 | 2 | 1 | 1 |
| 1001 | 20 | 3 | 3 | 2 |

三者的区别为：

![同值记录在 ROW_NUMBER、RANK 和 DENSE_RANK 中的编号与排名](assets/01-relational-model-and-sql/ranking-functions.svg)

对于 `ROW_NUMBER`，如果排序字段存在相同值，应该根据需要增加稳定的次级排序字段。

但对于需要保留并列关系的 `RANK` 和 `DENSE_RANK`，不能随意加入唯一字段作为排序依据，否则可能改变原本的并列语义。

### 14.5 分组 Top-K

窗口函数的重要应用之一是查询每个分组中的前 K 条记录。

例如，查询每个会话中最新的一条消息。

```sql
WITH ranked_messages AS (
    SELECT
        message_id,
        conversation_id,
        content,
        created_at,

        ROW_NUMBER() OVER (
            PARTITION BY conversation_id
            ORDER BY created_at DESC, message_id DESC
        ) AS rn

    FROM messages
)

SELECT
    message_id,
    conversation_id,
    content
FROM ranked_messages
WHERE rn = 1
ORDER BY conversation_id;
```

结果：

| conversation_id | message_id |
|---:|---:|
| 101 | 1003 |
| 102 | 1005 |
| 103 | 1006 |

将 `rn = 1` 修改为 `rn <= 3`，即可获取每个会话中最多三条最新消息。

注意，普通的 `LIMIT 3` 只能限制整个查询结果的数量，无法独立限制每个会话的消息数量。

### 14.6 LAG 与 LEAD

`LAG` 用于获取分区中当前记录之前的记录值，`LEAD` 用于获取之后的记录值。

例如，计算某个会话中相邻消息的 Token 数量变化：

```sql
SELECT
    message_id,
    token_count,

    LAG(token_count) OVER (
        PARTITION BY conversation_id
        ORDER BY created_at, message_id
    ) AS previous_tokens,

    token_count - LAG(token_count) OVER (
        PARTITION BY conversation_id
        ORDER BY created_at, message_id
    ) AS token_change

FROM messages
WHERE conversation_id = 101
ORDER BY created_at, message_id;
```

结果：

| message_id | token_count | previous_tokens | token_change |
|---:|---:|---:|---:|
| 1001 | 20 | NULL | NULL |
| 1002 | 80 | 20 | 60 |
| 1003 | 80 | 80 | 0 |

LAG 和 LEAD 特别适合时间序列分析、环比分析和相邻事件比较。

在智能制造领域，可以用于计算相邻传感器读数之差、设备状态变化，以及工艺参数的变化量等。

### 14.7 窗口帧

窗口帧（Window Frame）决定在某个分区内部，当前记录的窗口计算应该使用哪些记录。

常见的窗口边界包括：

| 边界 | 含义 |
|---|---|
| `UNBOUNDED PRECEDING` | 分区起始位置 |
| `n PRECEDING` | 当前行之前的指定范围 |
| `CURRENT ROW` | 当前行或对应的当前值范围 |
| `n FOLLOWING` | 当前行之后的指定范围 |
| `UNBOUNDED FOLLOWING` | 分区结束位置 |

SQL 主要支持 `ROWS`、`RANGE` 和 `GROUPS` 等窗口帧模式。

- `ROWS` 依据记录在排序后的行位置定义范围。
- `RANGE` 依据排序值及其范围定义窗口。
- `GROUPS` 依据具有相同排序键的同值组定义窗口。

**窗口帧计算原理**

![第 4 行作为当前行时，最近三条、累计至当前行和整个分区的窗口范围](assets/01-relational-model-and-sql/window-frames.svg)

使用独立示意数据 20、80、80、30、60、50 说明 ROWS 窗口帧，不使用前面的消息表数据。三种窗口模式的 SQL 分别为：

```sql
-- 最近三条记录
SUM(token_count) OVER (
    ORDER BY message_id
    ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
)

-- 从第一条累积至当前记录
SUM(token_count) OVER (
    ORDER BY message_id
    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
)

-- 整个分区
SUM(token_count) OVER (
    ORDER BY message_id
    ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING
)
```

每一行作为当前行时的窗口帧求和与平均值如下（平均值保留两位小数）。

| 当前行 | Token 数 | 最近三条求和 | 最近三条平均 | 累计求和 | 累计平均 | 整个分区求和 | 整个分区平均 |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 20 | 20 | 20.00 | 20 | 20.00 | 320 | 53.33 |
| 2 | 80 | 100 | 50.00 | 100 | 50.00 | 320 | 53.33 |
| 3 | 80 | 180 | 60.00 | 180 | 60.00 | 320 | 53.33 |
| 4 | 30 | 190 | 63.33 | 210 | 52.50 | 320 | 53.33 |
| 5 | 60 | 170 | 56.67 | 270 | 54.00 | 320 | 53.33 |
| 6 | 50 | 140 | 46.67 | 320 | 53.33 | 320 | 53.33 |

窗口帧与窗口分区不同。

窗口分区决定当前行属于哪一组记录，窗口帧进一步决定该组中的哪些记录参与当前行的计算。

此外，并非所有窗口函数都由窗口帧决定。例如，排名函数和 LAG、LEAD 主要依赖窗口分区及排序关系。

### 14.8 累计求和

例如，计算每个会话中截至当前消息的已知累计 Token 数量：

```sql
SELECT
    message_id,
    conversation_id,
    token_count,

    SUM(token_count) OVER (
        PARTITION BY conversation_id
        ORDER BY created_at, message_id
        ROWS BETWEEN UNBOUNDED PRECEDING
                 AND CURRENT ROW
    ) AS running_total

FROM messages;
```

对于会话 101：

| message_id | token_count | running_total |
|---:|---:|---:|
| 1001 | 20 | 20 |
| 1002 | 80 | 100 |
| 1003 | 80 | 180 |

![会话 101 的当前消息 Token 数与累计 Token 数折线图](assets/01-relational-model-and-sql/running-total.svg)

累计聚合可以用于统计累计调用费用、累计生产数量、累计能耗和其他随事件增加的指标。

### 14.9 移动平均

移动平均（Moving Average）利用当前位置附近的记录计算平均值。

```sql
SELECT
    message_id,
    conversation_id,
    token_count,

    AVG(token_count) OVER (
        PARTITION BY conversation_id
        ORDER BY created_at, message_id
        ROWS BETWEEN 2 PRECEDING
                 AND CURRENT ROW
    ) AS moving_avg

FROM messages;
```

该窗口帧表示当前记录以及之前最多两条记录。

对于具有噪声的工业传感器数据，可以采用类似的窗口计算进行平滑统计。但应注意，最近三条记录并不一定等价于最近三分钟；当采样间隔不均匀时，两种窗口定义具有不同含义。

### 14.10 默认窗口帧的注意事项

在 PostgreSQL 中，如果指定窗口内部的 `ORDER BY`，但没有明确指定窗口帧，那么默认窗口帧通常从分区起始位置延伸至当前排序同值组的最后一行。

因此：

```sql
SUM(token_count) OVER (
    ORDER BY token_count
)
```

并不一定具有逐条记录累加的效果。当排序值相同时，多条记录可能共享相同的累计结果。

对于需要精确控制逐行累计或移动统计的查询，建议明确指定 `ROWS BETWEEN ...`，并根据需要提供能够稳定确定行顺序的排序字段。（参见 [PostgreSQL 18: Window Functions Reference](https://www.postgresql.org/docs/18/functions-window.html)。）

## 15. SQL 查询的逻辑处理顺序

### 15.1 书写顺序与逻辑顺序

理解 SQL 的逻辑处理顺序，是编写复杂查询的重要基础。

一条查询可能写成：

```sql
SELECT
    conversation_id,
    COUNT(*) AS message_count
FROM messages
WHERE role = 'user'
GROUP BY conversation_id
HAVING COUNT(*) >= 1
ORDER BY message_count DESC
LIMIT 10;
```

但是其逻辑处理过程并不是从 `SELECT` 开始。

![单个 SELECT 查询块从 FROM 到 LIMIT 的九个逻辑处理阶段](assets/01-relational-model-and-sql/15-sql-logical-order.svg)

*图 15：单个 SELECT 查询块的简化逻辑处理顺序*

这里的顺序用于理解查询语义。对于包含集合运算、复杂子查询和其他特殊语法的 SQL，需要按照对应查询层次分析。

尤其需要注意，它不等于数据库的实际物理执行顺序。数据库优化器可以对查询进行保持语义等价的转换。（参见 [PostgreSQL 18: SELECT](https://www.postgresql.org/docs/18/sql-select.html)。）

### 15.2 为什么 WHERE 通常不能使用 SELECT 别名

例如：

```sql
SELECT
    token_count * 2 AS doubled_tokens
FROM messages
WHERE doubled_tokens > 100;
```

在 PostgreSQL 中，该查询无法通过 `WHERE` 引用本层 `SELECT` 定义的输出别名。

原因在于，`WHERE` 对输入记录进行筛选时，本层输出别名尚未按照查询语义建立。

可以直接写出相应表达式：

```sql
SELECT
    token_count * 2 AS doubled_tokens
FROM messages
WHERE token_count * 2 > 100;
```

也可以使用子查询或 CTE：

```sql
WITH calculated AS (
    SELECT
        token_count * 2 AS doubled_tokens
    FROM messages
)

SELECT doubled_tokens
FROM calculated
WHERE doubled_tokens > 100;
```

`ORDER BY` 通常可以使用输出别名，但不能因此认为所有 SQL 子句都具有相同的别名可见性规则。

### 15.3 为什么 WHERE 不能直接筛选窗口函数

例如：

```sql
SELECT
    message_id,
    ROW_NUMBER() OVER (
        ORDER BY message_id
    ) AS rn
FROM messages
WHERE rn <= 3;
```

这里的窗口函数结果不能直接被当前查询块的 `WHERE` 使用。

因为窗口函数的计算发生在本层记录筛选及相应分组聚合之后。

解决方式是增加一个查询层次：

```sql
WITH ranked AS (
    SELECT
        message_id,
        ROW_NUMBER() OVER (
            ORDER BY message_id
        ) AS rn
    FROM messages
)

SELECT message_id
FROM ranked
WHERE rn <= 3;
```

理解 SQL 的逻辑处理阶段后，这类问题就不再只是需要记忆的语法限制。

## 16. 关系数据库在 AI 全栈开发中的应用

### 16.1 AI 应用中的核心业务数据

关系数据库可以作为 AI 应用的主要业务事实来源。

一个典型的 AI 应用可能包含以下关系。

| 数据表 | 主要职责 |
|---|---|
| `users` | 用户信息 |
| `workspaces` | 工作空间 |
| `workspace_members` | 用户与工作空间的成员关联 |
| `conversations` | 历史会话 |
| `messages` | 对话消息 |
| `model_calls` | 模型调用记录及使用量 |
| `knowledge_bases` | 知识库定义 |
| `documents` | 文档元数据 |
| `document_chunks` | 文档分块及关联信息 |
| `agent_runs` | Agent 运行记录 |
| `tool_calls` | 工具调用记录 |
| `feedback` | 用户反馈及评价记录 |

这些数据具有不同的基本粒度。例如，`conversations` 的一条记录代表一个会话，而 `messages` 的一条记录代表一条消息。

设计数据库时，应当首先明确每张表的一行究竟表示什么业务事实。

### 16.2 AI 对话系统

在 AI 对话系统中，关系数据库可以支持：

- 根据用户查询历史会话。
- 根据会话查询消息历史。
- 查询最近一次对话时间。
- 统计用户的模型使用量。
- 保存消息反馈及模型调用记录。

例如，查询用户 1 最近的消息：

```sql
SELECT
    m.message_id,
    c.title,
    m.role,
    m.content,
    m.created_at
FROM messages AS m
JOIN conversations AS c
    ON m.conversation_id = c.conversation_id
WHERE c.user_id = 1
ORDER BY
    m.created_at DESC,
    m.message_id DESC
LIMIT 10;
```

需要注意，消息记录不一定与模型调用记录一一对应。一次用户消息可能触发多次模型调用，也可能包含 Agent 工具执行等其他过程。因此，复杂 AI 应用应区分消息、模型调用和运行事件的业务语义。

### 16.3 RAG 知识库

在 RAG 系统中，关系数据库可以管理知识库、文档、分块与检索所需的业务元数据。

例如：

```text
knowledge_bases
    1:N
documents
    1:N
document_chunks
```

其中，文档元数据可能包含：

```text
document_id
knowledge_base_id
file_name
file_type
storage_key
created_at
processing_status
```

数据库保存的可以是文件的位置及管理信息，而不一定是完整文件内容。

原始文件的存储方式归 [DB-04《文件与对象存储》](04-file-and-object-storage.md)；Embedding 向量及向量索引归 [DB-05《向量索引与 pgvector》](05-vector-storage-and-pgvector.md)。

### 16.4 AI Agent 系统

Agent 系统通常需要记录任务执行过程及运行结果。

例如：

```text
agent_runs(
    run_id,
    conversation_id,
    status,
    started_at,
    finished_at
)

tool_calls(
    tool_call_id,
    run_id,
    tool_name,
    status,
    started_at,
    finished_at
)
```

一个 Agent 运行任务可能触发多次工具调用，因此可以采用一对多的数据关系。

利用 SQL 可以完成失败任务查询、工具调用次数统计及执行历史查询等操作。

关系数据库负责保存这些业务记录，而 Agent 的状态生命周期、记忆设计及执行编排机制将在相应 Agent 专题中介绍。

### 16.5 智能制造系统

关系数据库在智能制造领域经常用于管理实体、业务过程和历史事件。

| 业务对象 | 典型关系数据 |
|---|---|
| 设备管理 | 设备编号、设备类型、所属产线 |
| 生产管理 | 工单、产品、批次、生产记录 |
| 质量管理 | 检验项目、检测记录、缺陷类别 |
| 维护管理 | 维修工单、故障记录、备件记录 |
| 工艺管理 | 工艺路线、工艺参数、版本记录 |

例如，设备与故障记录之间可以建立一对多关系：

```text
devices(device_id, device_name, line_id)

fault_records(
    fault_id,
    device_id,
    fault_type,
    occurred_at
)
```

查询每台设备的故障次数：

```sql
SELECT
    d.device_id,
    d.device_name,
    COUNT(f.fault_id) AS fault_count
FROM devices AS d
LEFT JOIN fault_records AS f
    ON d.device_id = f.device_id
GROUP BY d.device_id, d.device_name
ORDER BY fault_count DESC;
```

这里的关系模式是独立的工业场景示意。

对于高频传感器数据、工业文件和大量非结构化信息，是否采用关系数据库以及如何与其他存储系统组合，应根据数据特点和业务需求进行选择。

### 16.6 Text-to-SQL

Text-to-SQL 是将自然语言需求转换为 SQL 查询的技术。

例如，用户提出：

> 统计每个用户的 AI 对话消息数量，按照消息数量从高到低排序。

对应的 SQL 可以是：

```sql
SELECT
    u.user_id,
    u.name,
    COUNT(m.message_id) AS message_count
FROM users AS u

LEFT JOIN conversations AS c
    ON u.user_id = c.user_id

LEFT JOIN messages AS m
    ON c.conversation_id = m.conversation_id

GROUP BY u.user_id, u.name

ORDER BY
    message_count DESC,
    u.user_id;
```

预期结果：

| user_id | name | message_count |
|---:|---|---:|
| 1 | Alice | 5 |
| 2 | Bob | 1 |
| 3 | Carol | 0 |

![Alice、Bob、Carol 的消息数量柱状图](assets/01-relational-model-and-sql/user-message-counts.svg)

一个可靠的 Text-to-SQL 系统不仅需要让模型生成语法正确的 SQL，还需要理解：

- 实际数据库中存在的表、字段及关联关系。
- 业务指标的计算口径。
- NULL 值、重复记录及数据粒度。
- 当前用户允许访问的数据范围。
- 查询结果的正确性及合理性。

模型生成的 SQL 应被视为不可信输入。实际执行时需要结合授权范围、语句限制、只读权限及执行资源限制等机制，而不能直接赋予模型任意数据库操作权限。

AI 安全和工具运行约束的详细机制归相关安全及 Agent 教程。

## 17. 常见工程问题与概念辨析

### 17.1 主键与唯一约束

| 特征 | PRIMARY KEY | UNIQUE |
|---|---|---|
| 唯一性要求 | 是 | 是 |
| 是否禁止 NULL | 是 | 不一定 |
| 每张表的约束数量 | 最多一个 | 可以多个 |
| 是否可包含多个字段 | 可以 | 可以 |
| 主要作用 | 定义主要记录标识 | 保证业务属性或属性组合的唯一性 |

在 PostgreSQL 中，普通的 `UNIQUE` 约束默认允许多个 `NULL` 值，也支持使用 `NULLS NOT DISTINCT` 改变这种行为。

因此，当某个业务字段必须存在且唯一时，通常需要结合 `NOT NULL` 和 `UNIQUE`。

### 17.2 外键与 JOIN

外键属于数据完整性约束，JOIN 属于查询运算，两者不是同一种机制。

- 存在外键不意味着查询时会自动完成 JOIN。
- 没有外键也可以执行 JOIN。
- 外键约束能够保证相关引用满足规定的完整性要求。
- JOIN 根据实际指定的连接条件产生结果。

### 17.3 NULL 与业务默认值

在 AI 应用中，以下三种状态可能具有完全不同的业务含义：

```text
token_count = 0      已知数量为零
token_count = NULL   数量未知
不存在模型调用记录   可能尚未发生调用
```

查询和统计时，应明确区分缺失记录、缺失字段值及实际零值。

### 17.4 WHERE、HAVING 与窗口函数筛选

| 查询需求 | 常用方式 |
|---|---|
| 筛选原始记录 | `WHERE` |
| 筛选分组聚合结果 | `HAVING` |
| 筛选窗口函数计算结果 | 子查询或 CTE 后使用 `WHERE` |
| 判断是否存在关联记录 | `EXISTS` |
| 判断是否不存在关联记录 | `NOT EXISTS` |

这些方式的区别主要体现在数据处理阶段和结果粒度，而不只是语法名称。

### 17.5 JOIN 与子查询如何选择

JOIN 通常适合获取多个关系中的字段，并表达记录之间的关联。

子查询适合表达依赖另一个查询结果的条件，或者将复杂计算分解为独立步骤。

例如：

```sql
SELECT c.conversation_id
FROM conversations AS c
WHERE EXISTS (
    SELECT 1
    FROM messages AS m
    WHERE m.conversation_id = c.conversation_id
);
```

该查询表达的是会话是否存在消息，每个会话最多返回一次。

而直接使用 INNER JOIN：

```sql
SELECT c.conversation_id
FROM conversations AS c
JOIN messages AS m
    ON c.conversation_id = m.conversation_id;
```

同一个会话可能返回多次。

所以，两者并不总是能够直接互换。应该先考虑所需的查询语义，再根据数据库实际执行计划进行性能判断。

### 17.6 查询粒度

查询粒度（Grain）表示查询结果中的一行对应什么业务对象或统计范围。

例如：

| 查询对象 | 数据粒度 |
|---|---|
| `users` | 每个用户一行 |
| `conversations` | 每个会话一行 |
| `messages` | 每条消息一行 |
| 按用户聚合 | 每个用户一行 |
| 按用户和日期聚合 | 每个用户每天一行 |

许多 SQL 统计错误并不是语法问题，而是没有正确理解查询粒度。

例如，统计用户数量时，如果查询已经连接到了消息表，那么 `COUNT(*)` 很可能统计的是消息记录组合的数量，而不是用户数量。

因此，在编写复杂 SQL 前，可以先回答一个问题：**我希望最终查询结果中的每一行表示什么？**

然后再选择相应的 JOIN、GROUP BY、子查询或窗口函数。

### 17.7 参数化查询

应用程序经常需要将用户输入作为 SQL 的查询条件。

错误方式是直接将用户输入拼接到 SQL 字符串中。

```python
# 不安全的示意方式
sql = "SELECT * FROM users WHERE name = '" + name + "'"
```

这会产生 SQL 注入（SQL Injection）风险。

正确的基本思想是将 SQL 结构与参数值分离。

例如，PostgreSQL 服务端预备语句可以使用：

```sql
PREPARE find_user(INTEGER) AS
SELECT user_id, name
FROM users
WHERE user_id = $1;
```

执行时传递参数：

```sql
EXECUTE find_user(1);
```

实际 Python 数据库驱动的参数占位符及传递方式可能与上述服务端语法不同，应根据所使用的驱动进行参数绑定。

参数化查询主要用于安全传递数据值，并不意味着任意表名、列名或 SQL 语法片段都可以作为普通参数传递。需要动态指定这些内容时，应采用受控映射或允许列表等机制。

Python 数据库访问归 [BE-04《SQLAlchemy 与数据库访问》](../04-backend/04-orm-and-migrations.md)，SQL 注入的完整安全机制归 [EN-03《Web 与应用安全》](../09-engineering/03-application-security.md)。

### 17.8 数据库约束与应用层验证

在 FastAPI 等后端框架中，应用层通常也会检查数据是否合法。

例如：

- 请求字段是否存在。
- 参数类型是否正确。
- 电子邮箱格式是否有效。
- 用户是否有权执行当前操作。

但应用层验证不能完全替代数据库约束。

![从用户请求或 AI 工具调用到应用验证与数据库约束的层次关系](assets/01-relational-model-and-sql/16-validation-and-constraints.svg)

*图 16：应用层验证与数据库约束承担不同层次的职责*

例如，应用层在插入用户前查询某个电子邮箱是否已经存在，并不能保证并发情况下其他请求不会同时插入相同邮箱。

真正需要保证唯一性的业务字段，仍然应当由数据库唯一约束负责维护。

### 17.9 常见 SQL 错误汇总

| 常见错误 | 正确思路 |
|---|---|
| 使用 `= NULL` 判断空值 | 使用 `IS NULL` |
| 忽略外连接产生的空值 | 检查 `ON`、`WHERE` 与聚合的语义 |
| 使用 `COUNT(*)` 统计左连接的关联数量 | 统计右表非空标识字段 |
| 将 `GROUP BY` 当成普通去重 | 明确分组粒度及聚合目标 |
| 使用 `LIMIT` 获取每组 Top-K | 使用窗口函数进行分组排名 |
| 认为主键自动决定输出顺序 | 明确指定 `ORDER BY` |
| 盲目使用 `DISTINCT` 消除重复 | 检查 JOIN 是否产生不合理的行组合 |
| 将 `NULL` 一律替换成零 | 根据业务语义决定 |
| 在 `WHERE` 中直接引用窗口函数结果 | 使用子查询或 CTE |
| 认为 CTE 一定会提高性能 | 区分逻辑结构与实际执行方式 |
| 认为增加代理主键就完成了规范化 | 继续检查函数依赖及业务唯一性 |
| 直接拼接用户输入生成 SQL | 使用参数化查询及必要的输入约束 |

## 18. 本篇教程知识体系

![DB-01 的关系模型、完整性约束、数据库设计、规范化、SQL 和工程应用知识体系及后续 DB-02](assets/01-relational-model-and-sql/knowledge-map.svg)

## 19. 知识自检

以下清单用于检查是否掌握本篇教程的核心概念及应用能力，不要求机械记忆所有 SQL 语法。

### DB-01 掌握进度

初始进度：0 / 25 项（0%）。

**关系模型与数据库设计（7 项）**

- [ ] 能够解释关系、元组、属性、域和关系模式
- [ ] 理解关系代数与 SQL 的对应关系
- [ ] 能够区分超键、候选键、主键和外键
- [ ] 能够设计一对一、一对多和多对多关系
- [ ] 理解主键、外键、UNIQUE、CHECK 和 NOT NULL
- [ ] 能够分析函数依赖、部分依赖和传递依赖
- [ ] 能够解释 1NF、2NF、3NF、BCNF 和反规范化

**SQL 基础与聚合查询（5 项）**

- [ ] 掌握 CREATE、INSERT、UPDATE、DELETE、SELECT
- [ ] 理解 NULL 和 SQL 三值逻辑
- [ ] 掌握 WHERE、ORDER BY、DISTINCT 和分页查询
- [ ] 能够解释 COUNT(*) 和 COUNT(column) 的区别
- [ ] 掌握 GROUP BY、HAVING 和条件聚合

**复杂查询（8 项）**

- [ ] 能够解释各种 JOIN 的匹配语义
- [ ] 理解 LEFT JOIN 中 ON 与 WHERE 的区别
- [ ] 能够识别 JOIN 导致的重复统计问题
- [ ] 掌握 IN、EXISTS、NOT EXISTS 和相关子查询
- [ ] 理解 UNION、UNION ALL、INTERSECT 和 EXCEPT
- [ ] 能够使用 CTE 组织多阶段查询
- [ ] 理解 ROW_NUMBER、RANK 和 DENSE_RANK
- [ ] 能够使用窗口函数计算分组 Top-K、累计值及移动平均

**工程理解与应用（5 项）**

- [ ] 能够解释 SQL 的逻辑处理顺序
- [ ] 理解数据库约束与应用层验证的职责区别
- [ ] 能够识别 SQL 注入风险并理解参数化查询
- [ ] 能够设计 AI 会话、文档及 Agent 运行记录的基本关系模型
- [ ] 能够根据业务需求确定查询粒度并判断查询结果是否合理

## 参考资料

| 资料 | 主要内容 |
|---|---|
| E. F. Codd, [A Relational Model of Data for Large Shared Data Banks (1970)](https://doi.org/10.1145/362384.362685) | 关系模型原始论文 |
| University of Wollongong, [Database Normalization](https://documents.uow.edu.au/~jrg/235/slides/03databasenormalization/03databasenormalization.html) | 函数依赖与规范化理论 |
| BCcampus, [Database Design — Normalization](https://opentextbc.ca/dbdesign01/chapter/chapter-12-normalization/) | 数据异常与数据库范式 |
| PostgreSQL 18, [The SQL Language](https://www.postgresql.org/docs/18/tutorial-sql.html) | SQL 基础教程 |
| PostgreSQL 18, [Constraints](https://www.postgresql.org/docs/18/ddl-constraints.html) | 主键、外键与完整性约束 |
| PostgreSQL 18, [SELECT](https://www.postgresql.org/docs/18/sql-select.html) | 查询语法与逻辑处理 |
| PostgreSQL 18, [Table Expressions](https://www.postgresql.org/docs/18/queries-table-expressions.html) | JOIN、分组及筛选 |
| PostgreSQL 18, [Comparison Functions and Operators](https://www.postgresql.org/docs/18/functions-comparison.html) | 比较运算及空值 |
| PostgreSQL 18, [Aggregate Functions](https://www.postgresql.org/docs/18/functions-aggregate.html) | 聚合函数 |
| PostgreSQL 18, [Subquery Expressions](https://www.postgresql.org/docs/18/functions-subquery.html) | 子查询 |
| PostgreSQL 18, [WITH Queries](https://www.postgresql.org/docs/18/queries-with.html) | CTE 与递归查询 |
| PostgreSQL 18, [Window Functions Tutorial](https://www.postgresql.org/docs/18/tutorial-window.html) | 窗口函数教程 |
| PostgreSQL 18, [Window Functions Reference](https://www.postgresql.org/docs/18/functions-window.html) | 窗口函数技术参考 |
