---
doc_id: DB-10
read_date: null
is_read: false
mastery: null
---

# 关系数据建模

- **教程 ID：** DB-01
- **所属模块：** 02. 数据库与数据存储
- **学习优先级：** P0（核心）
- **前置知识：** [CS-05《数据结构》](../01-foundations/05-data-structures.md)
- **适用范围：** 通用关系数据库理论与工程建模，以 PostgreSQL 18 为主要技术参考，结合 MySQL 8.4 LTS 说明实现差异。
- **最后更新日期：** 2026-12-08

## 1. 数据库基础与学习目标

### 1.1 为什么需要数据库

在现代软件系统中，数据不仅需要被存储，还需要被有效组织、查询、修改和管理。

例如，在一个 AI 对话系统中，需要保存用户信息、历史会话、聊天消息、模型调用记录、知识库信息以及 Agent 任务执行记录。这些数据不仅具有各自的结构，还存在复杂的关联关系。

如果仅使用 Python 字典、JSON 文件或者 CSV 文件保存这些数据，随着系统规模扩大，就会面临数据重复、查询困难、关联关系不明确、并发访问冲突以及数据完整性难以保证等问题。

数据库管理系统（Database Management System，DBMS）提供统一的数据组织、访问、约束和管理机制，使应用开发者不必自行实现这些基础能力。

需要区分以下几个概念。

| 概念 | 英文 | 含义 |
|---|---|---|
| 数据库 | Database | 按一定方式组织的数据集合 |
| 数据库管理系统 | DBMS | 用于管理、查询和维护数据库的软件 |
| 关系数据库管理系统 | RDBMS | 以关系模型为基础的数据库管理系统 |
| 数据模型 | Data Model | 描述数据结构、联系、约束和操作的抽象模型 |
| 数据库模式 | Database Schema | 对具体数据库的数据结构与约束的定义 |
| 数据库实例 | Database Instance | 在关系模型语境下，某一时刻数据库中的实际数据状态 |

PostgreSQL、MySQL、SQLite、Oracle Database 和 SQL Server 都属于关系数据库管理系统。

### 1.2 关系数据库在 AI 全栈开发中的位置

现代 AI 应用通常同时使用多种数据存储技术。不同存储系统具有不同的数据组织方式和适用场景，并非所有数据都需要存入关系数据库。

![图 1　关系数据库与其他数据存储能力的协作关系](assets/01-relational-data-modeling/01-data-storage-collaboration.svg)

*图 1　关系数据库与其他数据存储能力的协作关系*

关系数据库通常用于管理具有明确业务语义、需要维护关联关系和完整性约束的核心业务数据。其他存储技术则根据缓存、文件保存、向量检索等需求提供补充能力。它们不一定对应独立部署的系统，例如 pgvector 可以作为 PostgreSQL 的扩展使用。

### 1.3 本篇学习目标

关系数据库的学习可以分为四项核心能力。

| 知识专题 | 解决的问题 |
|---|---|
| DB-01 关系数据建模 | 如何组织数据、描述关系和定义约束？ |
| DB-02 SQL 查询与数据操作 | 如何查询、插入、修改和删除数据？ |
| DB-03 数据库索引与查询优化 | 如何高效地访问数据？ |
| DB-04 数据库事务、并发控制与持久化 | 如何正确、可靠地访问和保存数据？ |

本篇重点研究第一项能力，即如何将实际业务需求转换为结构合理、语义明确、能够保证数据完整性的关系数据库模式。

## 2. 关系模型

### 2.1 关系模型的基本概念

关系模型（Relational Model）由 Edgar F. Codd 于 1970 年提出，其核心思想是使用数学中的关系来表示数据，并通过关系运算处理数据。

在关系模型中，**关系并不是专指两张表之间的关联，一张关系表本身就对应一个关系。**

例如，下面是一张用户表 `users`。

| user_id | name | email |
|---:|---|---|
| 1 | Alice | alice@example.com |
| 2 | Bob | bob@example.com |
| 3 | Carol | carol@example.com |

关系模型中的基本术语如下。

![图 2　关系模型的基本组成](assets/01-relational-data-modeling/02-relational-model.svg)

*图 2　关系模型的基本组成*

| 术语 | 英文 | 含义 |
|---|---|---|
| 关系 | Relation | 由元组构成的数据集合 |
| 元组 | Tuple | 表中的一条记录 |
| 属性 | Attribute | 表中的一个字段 |
| 域 | Domain | 属性允许的取值集合 |
| 度 | Degree | 关系包含的属性数量 |
| 基数 | Cardinality | 关系当前包含的元组数量 |

例如，上述用户关系的度为 3，当前基数也为 3。

### 2.2 关系的数学表示

假设用户关系包含用户 ID、姓名和电子邮箱三个属性，其对应的取值域分别为 $D_1$、$D_2$ 和 $D_3$，则用户关系可以表示为：

$$
R\subseteq D_1\times D_2\times D_3
$$

一般而言，包含 $n$ 个属性的关系满足：

$$
R\subseteq D_1\times D_2\times\cdots\times D_n
$$

其中，$\times$ 表示笛卡尔积。关系中的每个元组都是满足相应模式及约束的一组属性值。

经典关系模型具有以下特点：

- 关系是元组的集合，不包含完全重复的元组。
- 元组之间没有固有排列顺序。
- 每个属性具有明确的名称和取值域。
- 对关系执行关系运算后，可以得到新的关系。

需要注意，实际 SQL 表并不完全等同于数学关系。SQL 允许未设置唯一性约束的表存在重复行，也支持 `NULL`，查询结果默认通常采用多重集合（Multiset）语义。

因此，不能简单地将关系代数中的所有性质直接套用到 SQL 查询中。

### 2.3 关系模式与关系实例

关系模式（Relation Schema）描述一个关系的结构，包括关系名称、属性、数据类型以及完整性约束。

例如：

```text
users(user_id, name, email)
```

关系实例（Relation Instance）则表示某一时刻实际存在于该关系中的数据。

```text
(1, Alice, alice@example.com)
(2, Bob, bob@example.com)
(3, Carol, carol@example.com)
```

关系模式通常相对稳定，而关系实例会随着数据插入、更新和删除不断变化。

![补充图：关系模式与关系实例](assets/01-relational-data-modeling/02a-schema-and-instance.svg)

*补充图：关系模式与关系实例*

关系模式与编程语言中的类型定义具有一定相似性，但数据库模式不仅需要描述单条记录的结构，还需要维护多条记录之间以及不同数据表之间的完整性约束。

### 2.4 关系代数

关系代数（Relational Algebra）定义了一组针对关系执行操作并产生新关系的运算，是关系数据库查询的重要理论基础。

| 运算 | 符号 | 含义 |
|---|---|---|
| 选择 | $\sigma$ | 筛选满足条件的元组 |
| 投影 | $\pi$ | 选择指定属性 |
| 连接 | $\bowtie$ | 按照关联条件组合关系 |
| 笛卡尔积 | $\times$ | 组合两个关系中的所有元组 |
| 并集 | $\cup$ | 合并满足相容条件的两个关系 |
| 交集 | $\cap$ | 获取两个关系共有的元组 |
| 差集 | $\setminus$ | 获取一个关系中不属于另一个关系的元组 |

例如，查询用户 ID 大于 1 的用户姓名：

$$
\pi_{\text{name}}\left(
\sigma_{\text{user\_id}>1}(\text{users})
\right)
$$

![图 3　关系代数中的选择与投影](assets/01-relational-data-modeling/03-selection-and-projection.svg)

*图 3　关系代数中的选择与投影*

对应的 SQL 为：

```sql
SELECT DISTINCT name
FROM users
WHERE user_id > 1;
```

关系代数的重要性质是封闭性，即对关系进行运算后仍然可以得到关系，因此不同关系运算能够不断组合。

具体的 SQL 查询语法将在 [DB-02《SQL 查询与数据操作》](02-sql-and-data-operations.md) 中介绍。

## 3. 键与数据完整性约束

关系数据库与普通二维表格的重要区别之一，在于关系数据库不仅保存数据，还能够通过键和约束保证数据符合预先定义的业务规则。

### 3.1 超键、候选键与主键

假设存在一张用户表，并且业务规定用户 ID 和电子邮箱分别具有唯一性。

| user_id | name | email |
|---:|---|---|
| 1 | Alice | alice@example.com |
| 2 | Bob | bob@example.com |
| 3 | Alice | alice2@example.com |

**超键（Superkey）**是能够唯一标识一个元组的属性集合。例如，`user_id`、`email`、`(user_id, name)` 都属于超键。超键可以包含多余的属性。

**候选键（Candidate Key）**是不包含冗余属性的最小超键。删除候选键中的任何一个属性后，该属性集合将不再具有唯一标识记录的能力。

在上述用户表中，`user_id` 和 `email` 都是候选键，而 `(user_id, name)` 不是候选键，因为其中的 `name` 是多余的。

**主键（Primary Key，PK）**是从候选键中选择的、用于主要标识数据记录的键。未被选为主键的其他候选键称为备用键（Alternate Key）。

![图 4　超键、候选键、主键与备用键之间的关系](assets/01-relational-data-modeling/04-key-hierarchy.svg)

*图 4　超键、候选键、主键与备用键之间的关系*

在 SQL 中，可以采用以下方式定义用户表：

```sql
CREATE TABLE users (
    user_id bigint PRIMARY KEY,
    name text NOT NULL,
    email text NOT NULL UNIQUE
);
```

一张表最多声明一个主键约束，但可以存在多个候选键和唯一约束。主键必须满足唯一性和非空性。

候选键的判断依据是业务规则，而不是当前数据中是否恰好没有重复值。

### 3.2 自然键与代理键

根据键的业务含义，可以将其划分为自然键和代理键。

| 比较维度 | 自然键（Natural Key） | 代理键（Surrogate Key） |
|---|---|---|
| 来源 | 业务自身已有的标识 | 系统生成的标识 |
| 业务含义 | 通常具有业务含义 | 通常没有直接业务含义 |
| 示例 | 设备编号、商品编码 | 自增整数、UUID |
| 稳定性 | 可能随业务变化 | 通常比较稳定 |
| 外部关联 | 容易与外部业务系统对应 | 通常需要额外映射 |

例如，用户的电子邮箱具有业务含义，但邮箱可能发生变更。如果直接将邮箱作为主键，其变更可能影响其他关联表。

采用代理键 `user_id` 后，即使用户修改邮箱，用户的身份标识也不需要发生变化。

```sql
CREATE TABLE users (
    user_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name text NOT NULL,
    email text NOT NULL UNIQUE
);
```

工程中通常推荐为核心业务实体使用稳定的代理键，并通过 `UNIQUE` 约束维护自然键的业务唯一性。

**代理键不能代替业务唯一性约束。**

例如，即使每台设备都拥有独立的自增 ID，如果业务规定设备编号不能重复，仍然需要为设备编号设置唯一约束。

### 3.3 复合键

复合键（Composite Key）是由多个属性共同组成的键。

例如，一个会话可以关联多个标签，一个标签也可以关联多个会话。

| conversation_id | tag_id |
|---:|---:|
| 101 | 1 |
| 101 | 2 |
| 102 | 1 |
| 103 | 3 |

单独的 `conversation_id` 和 `tag_id` 都可能重复，但两者的组合可以唯一标识一条关联记录。

可以定义复合主键：

```sql
PRIMARY KEY (conversation_id, tag_id)
```

这种设计能够直接防止同一个会话重复关联同一个标签。

复合键常用于中间关联表、业务组合标识以及具有明确作用域的唯一约束。

例如：

```sql
UNIQUE (tenant_id, device_code)
```

表示设备编号只需要在所属租户内部唯一，而不需要在整个数据库中全局唯一。

### 3.4 外键

外键（Foreign Key，FK）用于建立关系之间的引用约束，保证被引用的数据确实存在。

例如，一个 AI 对话系统包含用户表和会话表。

![图 5　主键与外键之间的引用关系](assets/01-relational-data-modeling/05-primary-and-foreign-keys.svg)

*图 5　主键与外键之间的引用关系*

SQL 定义如下：

```sql
CREATE TABLE conversations (
    conversation_id bigint
        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id bigint NOT NULL
        REFERENCES users(user_id),

    title text NOT NULL
);
```

其中：

- `users` 是被引用表。
- `conversations` 是引用表。
- `conversations.user_id` 是外键。
- 多个会话可以引用同一个用户，因此外键不要求唯一。
- 外键可以引用主键，也可以引用满足数据库要求的唯一键。

如果数据库中不存在 ID 为 999 的用户，那么下面的操作将违反外键约束。

```sql
INSERT INTO conversations (user_id, title)
VALUES (999, '测试会话');
```

外键还可以引用当前表自身。例如，文件夹可以通过 `parent_id` 引用另一个文件夹，从而表达树形结构。但自引用外键本身不能保证树中不存在循环。

### 3.5 数据完整性约束

数据完整性（Data Integrity）是指数据库中的数据满足其定义的结构和业务规则。

关系数据库主要关注以下几类完整性。

| 完整性类型 | 含义 | 实现方式 |
|---|---|---|
| 实体完整性 | 每条记录具有明确且唯一的标识 | 主键 |
| 参照完整性 | 引用的关联记录符合引用规则 | 外键 |
| 域完整性 | 字段取值符合规定的类型和范围 | 数据类型、CHECK |
| 用户定义完整性 | 数据满足特定业务约束 | UNIQUE、CHECK 等 |

常见的 SQL 约束如下。

| 约束或字段规则 | 作用 |
|---|---|
| `PRIMARY KEY` | 保证记录标识唯一且非空 |
| `FOREIGN KEY` | 保证引用关系合法 |
| `UNIQUE` | 保证字段或字段组合唯一 |
| `NOT NULL` | 禁止字段为空值 |
| `CHECK` | 限制字段或同一记录中的多个字段取值 |
| `DEFAULT` | 未提供字段值时使用默认值 |

严格而言，`DEFAULT` 是默认值规则，并不是完整性约束。默认值同样需要满足其他约束。

例如：

```sql
CREATE TABLE messages (
    message_id bigint
        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    conversation_id bigint NOT NULL
        REFERENCES conversations(conversation_id),

    role text NOT NULL
        CHECK (role IN ('user', 'assistant', 'system', 'tool')),

    content text NOT NULL,

    token_count integer
        CHECK (token_count >= 0),

    created_at timestamptz NOT NULL DEFAULT now()
);
```

该定义不仅描述了消息的数据结构，还规定消息必须属于一个存在的会话、角色必须合法、已知的 Token 数量不能为负数。

需要注意，在 PostgreSQL 中，`CHECK` 表达式计算结果为 `TRUE` 或 `NULL` 时均可通过检查。因此，`CHECK (token_count >= 0)` 并不禁止 `NULL`，如果字段必须具有具体数值，还需要增加 `NOT NULL`。此外，普通 `CHECK` 不适合维护涉及其他行或其他表的持续性约束。参见 [PostgreSQL 18 — Constraints](https://www.postgresql.org/docs/18/ddl-constraints.html)。

### 3.6 NULL、空字符串与默认值

`NULL` 表示缺失、未知或不适用的值，它与零值、空字符串和布尔值 `false` 不同。

例如，对于模型调用记录：

| 字段值 | 业务含义 |
|---|---|
| `output_tokens = 0` | 已知输出 Token 数为零 |
| `output_tokens = NULL` | 输出 Token 数未知或暂未获得 |
| `content = ''` | 内容是空字符串 |
| `content = NULL` | 内容缺失或未知 |
| 不存在调用记录 | 没有对应的调用记录 |

如果模型服务尚未返回 Token 用量，就不应该直接使用 `0` 代替未知值，否则后续统计可能产生错误。

还需要注意以下区别：

- `NOT NULL` 不会禁止空字符串。
- 普通 `UNIQUE` 在 PostgreSQL 中默认允许多个 `NULL`。
- 当业务字段必须存在且唯一时，需要同时定义 `NOT NULL` 和 `UNIQUE`。
- `DEFAULT` 通常在插入时未提供该列值的情况下生效，不会自动将显式传入的 `NULL` 替换成默认值。

涉及 `NULL` 的 SQL 三值逻辑将在 DB-02 中详细介绍。

### 3.7 外键的删除与更新规则

当被引用记录被删除或修改时，需要明确关联记录应当如何处理。

例如，删除一个会话后，其中的消息是否应该同步删除？

![图 6　不同外键删除规则的行为](assets/01-relational-data-modeling/06-foreign-key-delete-actions.svg)

*图 6　不同外键删除规则的行为*

| 演示规则 | 删除前 | 执行删除后 |
|---|---|---|
| CASCADE：级联删除 | 会话 101，消息 1001、1002、1003 均引用会话 101 | 父记录及其从属消息一同删除。 |
| RESTRICT：禁止删除 | 会话 101，消息 1001、1002、1003 均引用会话 101 | 由于仍存在关联消息，数据库拒绝删除会话。 |
| SET NULL：解除引用 | 会话 101，消息 1001、1002、1003 均引用会话 101 | 消息继续保留，但不再引用原会话；要求字段允许 NULL。 |

常见的外键引用动作如下。

| 引用动作 | 含义 |
|---|---|
| `NO ACTION` | 检查时若仍存在不合法的引用，则拒绝操作 |
| `RESTRICT` | 禁止删除或修改仍被引用的记录，不允许延迟检查 |
| `CASCADE` | 自动删除关联记录或同步更新其外键值 |
| `SET NULL` | 将关联记录的外键设置为 NULL |
| `SET DEFAULT` | 将外键设置为默认值，且结果仍须满足约束 |

例如：

```sql
conversation_id bigint NOT NULL
    REFERENCES conversations(conversation_id)
    ON DELETE CASCADE
```

表示删除会话时，其关联消息也会被删除。

`ON UPDATE` 则用于指定被引用键发生修改时的处理方式。

在工程中，级联删除应依据数据的生命周期决定，而不是为了方便而统一使用。聊天消息等从属数据可以考虑级联删除，但财务记录、审计日志和工业生产记录等具有独立保留要求的数据应谨慎处理。

## 4. 实体关系模型与数据库设计

### 4.1 实体、属性与联系

实体关系模型（Entity-Relationship Model，ER Model）是数据库概念设计中常用的建模方法。

| 概念 | 英文 | 示例 |
|---|---|---|
| 实体 | Entity | 用户、会话、文档、设备 |
| 属性 | Attribute | 用户姓名、设备型号、文档名称 |
| 联系 | Relationship | 用户拥有会话、会话包含消息 |
| 标识符 | Identifier | 用户 ID、设备编号 |

ER 模型用于描述业务世界中的对象及其联系，而关系模型用于将这些业务概念映射为具体的关系表、字段和约束。

例如：

![图 7　AI 对话系统的概念模型](assets/01-relational-data-modeling/07-conceptual-er-model.svg)

*图 7　AI 对话系统的概念模型*

### 4.2 一对一、一对多与多对多关系

实体之间的联系主要可以划分为三种类型。

![图 8　三种基本实体联系](assets/01-relational-data-modeling/08-relationship-cardinalities.svg)

*图 8　三种基本实体联系*

**一对一关系**

例如，每个用户最多对应一条用户设置记录。

可以采用共享主键的方式：

```sql
CREATE TABLE user_settings (
    user_id bigint PRIMARY KEY
        REFERENCES users(user_id)
        ON DELETE CASCADE,

    theme text NOT NULL DEFAULT 'light'
);
```

`user_settings.user_id` 同时作为主键和外键，保证每个用户最多只有一条设置记录。

需要注意，这并不能保证每个用户一定存在设置记录。

**一对多关系**

例如，一个用户拥有多个会话，一个会话包含多条消息。

实现方式是在多的一侧设置外键。

```text
users
    └── conversations.user_id

conversations
    └── messages.conversation_id
```

一对多是业务系统中最常见的关系类型。

**多对多关系**

例如，一个会话可以关联多个标签，一个标签也可以属于多个会话。

通常需要引入中间关联表（Junction Table）。

![图 9　通过中间关联表实现多对多关系](assets/01-relational-data-modeling/09-junction-table.svg)

*图 9　通过中间关联表实现多对多关系*

SQL 定义如下：

```sql
CREATE TABLE tags (
    tag_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name text NOT NULL UNIQUE
);

CREATE TABLE conversation_tags (
    conversation_id bigint
        REFERENCES conversations(conversation_id)
        ON DELETE CASCADE,

    tag_id bigint
        REFERENCES tags(tag_id)
        ON DELETE CASCADE,

    created_at timestamptz NOT NULL DEFAULT now(),

    PRIMARY KEY (conversation_id, tag_id)
);
```

中间关联表不仅可以表达联系，还可以保存联系本身的属性，例如关联时间、成员角色、关联来源、使用数量等。

例如，在用户与工作空间的多对多关系中，中间表 `workspace_members` 还可以记录用户在工作空间中的角色。

### 4.3 关系的基数与可选性

数据库设计不能只确定关系是一对一还是一对多，还需要明确关系是否允许不存在。

| 表示方式 | 含义 |
|---|---|
| `0..1` | 零个或一个 |
| `1..1` | 有且仅有一个 |
| `0..N` | 零个或多个 |
| `1..N` | 至少一个 |

例如，在 AI 对话系统中，一个用户可以尚未创建任何会话，因此从用户到会话的基数为 `0..N`；每个会话必须属于一个用户，因此从会话到用户的基数为 `1..1`。

在关系表中，可以通过外键、非空约束和唯一约束组合表达部分业务基数要求。

| 外键定义方式 | 能够表达的约束 |
|---|---|
| 普通外键 | 引用方可以不关联记录，也可以关联一个存在的记录 |
| 外键 + NOT NULL | 引用方必须关联一个存在的记录 |
| 外键 + UNIQUE | 一个被引用记录最多被引用一次 |
| 外键 + UNIQUE + NOT NULL | 引用方必须关联一个记录，被引用方最多被引用一次 |

需要特别注意，在一对多关系中，普通外键无法保证父记录至少拥有一条子记录。例如，外键可以保证每条消息都属于一个会话，但无法保证每个会话至少包含一条消息。

这样的业务约束需要结合其他数据库机制或应用事务设计实现。

### 4.4 数据库设计的三个层次

数据库设计通常划分为概念设计、逻辑设计和物理设计三个层次。

![图 10　数据库设计的三个层次](assets/01-relational-data-modeling/10-design-levels.svg)

*图 10　数据库设计的三个层次*

本篇主要关注概念设计、逻辑设计，以及将逻辑模型转换为 PostgreSQL 表结构时的数据类型和约束选择。

物理存储、索引和执行计划将在 [DB-03《数据库索引与查询优化》](03-indexes-and-query-optimization.md) 中介绍。

## 5. 函数依赖与数据库范式

### 5.1 为什么需要数据库规范化

假设我们不区分用户、会话和消息，而是直接使用一张表保存全部信息。

| message_id | conversation_id | title | user_id | user_name | content |
|---:|---:|---|---:|---|---|
| 1 | 101 | RAG 学习 | 1 | Alice | 什么是 RAG？ |
| 2 | 101 | RAG 学习 | 1 | Alice | RAG 是…… |
| 3 | 102 | Agent 学习 | 1 | Alice | 什么是 Agent？ |
| 4 | 103 | SQL 学习 | 2 | Bob | 什么是 SQL？ |

这种设计虽然便于直接读取完整信息，但用户名称、会话标题等内容会被重复存储，并产生以下三类问题。

| 数据异常 | 英文 | 示例 |
|---|---|---|
| 插入异常 | Insertion Anomaly | 尚未产生消息时，无法独立保存会话 |
| 更新异常 | Update Anomaly | 用户修改姓名，需要更新所有相关消息记录 |
| 删除异常 | Deletion Anomaly | 删除会话最后一条消息时，可能同时丢失会话信息 |

数据库规范化（Normalization）就是通过分析数据之间的依赖关系，合理分解关系模式，从而减少不必要的数据冗余以及相关的数据异常。

### 5.2 函数依赖

函数依赖（Functional Dependency，FD）用于描述一个属性集合对另一个属性集合的决定关系。

假设关系中存在属性集合 $X$ 和 $Y$，如果任意两个元组的 $X$ 值相同，则其 $Y$ 值也必然相同，那么称 $X$ 函数决定 $Y$。

表示为：

$$
X\rightarrow Y
$$

在上述 AI 对话系统中：

$$
\text{user\_id}\rightarrow\text{user\_name}
$$

表示给定用户 ID，可以确定该用户当前的姓名。

类似地：

$$
\text{conversation\_id}\rightarrow
\text{user\_id},\text{title}
$$

$$
\text{message\_id}\rightarrow
\text{conversation\_id},\text{content}
$$

函数依赖来源于业务语义，而不是数据库中偶然出现的数据规律。

例如，即使当前每个用户的姓名都不同，也不能认为姓名能够唯一决定用户 ID，因为未来可能出现同名用户。

### 5.3 完全依赖、部分依赖与传递依赖

**完全函数依赖（Full Functional Dependency）**是指某个属性依赖于整个属性集合，而不能仅由该集合的某个真子集决定。

例如，假设每个用户对同一个文档只能提交一个当前评分：

$$
(\text{user\_id},\text{document\_id})
\rightarrow\text{rating}
$$

用户 ID 或文档 ID 单独都无法决定评分，因此评分完全依赖于两者的组合。

**部分函数依赖（Partial Dependency）**是指某个属性虽然依赖于整个属性集合，但实际上仅需要其中一部分就能够决定。

例如：

$$
(\text{user\_id},\text{document\_id})
\rightarrow\text{user\_name}
$$

实际上，只需要 `user_id` 就能确定 `user_name`，因此存在部分依赖。

**传递函数依赖（Transitive Dependency）**是指属性之间通过中间属性形成间接决定关系。

例如：

$$
\text{conversation\_id}
\rightarrow\text{user\_id}
\rightarrow\text{user\_name}
$$

用户姓名可以通过会话 ID 间接确定，但直接决定用户姓名的属性实际上是用户 ID。

![图 11　三种函数依赖的区别](assets/01-relational-data-modeling/11-functional-dependencies.svg)

*图 11　三种函数依赖的区别*

函数依赖是判断关系模式是否满足数据库范式的重要依据。

在理论分析中，还可以利用属性闭包（Attribute Closure）判断候选键。例如，若存在 $A\rightarrow B$、$B\rightarrow C$，则 $A$ 的属性闭包为：

$$
A^+=\{A,B,C\}
$$

对于只有 A、B、C 三个属性的关系，A 可以决定全部属性，因此 A 是候选键。实际应用中，应重点掌握通过业务语义识别数据依赖的能力，不必过度深入形式化推导。

### 5.4 第一范式（1NF）

第一范式（First Normal Form，1NF）要求属性按照定义的域存储单个值，不在字段中组织需要作为独立关系事实管理的重复组。

例如，使用逗号拼接的方式保存会话标签：

| conversation_id | title | tags |
|---:|---|---|
| 101 | RAG 学习 | AI,RAG,LLM |
| 102 | Agent 学习 | AI,Agent |

这种设计不利于标签的独立查询、唯一性检查、属性管理和关联维护。

更合理的方式是将标签及其关联分别存储。

**tags**

| tag_id | name |
|---:|---|
| 1 | AI |
| 2 | RAG |
| 3 | LLM |
| 4 | Agent |

**conversation_tags**

| conversation_id | tag_id |
|---:|---:|
| 101 | 1 |
| 101 | 2 |
| 101 | 3 |
| 102 | 1 |
| 102 | 4 |

需要注意，原子性具有业务语义。一个完整地址可以作为一个字符串保存，如果需要独立查询省份、城市和街道，则可以将其拆分。

现代数据库支持数组、JSON 和其他复合类型，并不意味着使用这些类型就是错误的设计。关键在于其中的数据是否需要作为独立的业务事实管理和约束。

### 5.5 第二范式（2NF）

第二范式（Second Normal Form，2NF）要求关系满足第一范式，并且每个非主属性都完全依赖于每个候选键。

主属性是属于至少一个候选键的属性。

例如，设计以下会话标签详情表：

| conversation_id | tag_id | conversation_title | tag_name |
|---:|---:|---|---|
| 101 | 1 | RAG 学习 | AI |
| 101 | 2 | RAG 学习 | RAG |
| 102 | 1 | Agent 学习 | AI |

假设唯一候选键为：

$$
(\text{conversation\_id},\text{tag\_id})
$$

但存在以下函数依赖：

$$
\text{conversation\_id}
\rightarrow\text{conversation\_title}
$$

$$
\text{tag\_id}\rightarrow\text{tag\_name}
$$

两个非主属性分别依赖于复合键的一部分，因此不满足第二范式。

应当分解为：

```text
conversations(
    conversation_id,
    conversation_title
)

tags(
    tag_id,
    tag_name
)

conversation_tags(
    conversation_id,
    tag_id
)
```

![图 12　通过关系分解满足第二范式](assets/01-relational-data-modeling/12-second-normal-form.svg)

*图 12　通过关系分解满足第二范式*

### 5.6 第三范式（3NF）

第三范式（Third Normal Form，3NF）进一步限制不合理的函数依赖。

在常见的单候选键业务表中，可以直观理解为：非键属性不应通过另一个非键属性间接依赖于候选键。

例如：

| conversation_id | title | user_id | user_name |
|---:|---|---:|---|
| 101 | RAG 学习 | 1 | Alice |
| 102 | Agent 学习 | 1 | Alice |
| 103 | SQL 学习 | 2 | Bob |

由于：

$$
\text{conversation\_id}
\rightarrow\text{user\_id}
\rightarrow\text{user\_name}
$$

因此 `user_name` 存在对会话主键的传递依赖。

应当将用户信息与会话信息进行分离。

![图 13　通过消除传递依赖减少数据冗余](assets/01-relational-data-modeling/13-third-normal-form.svg)

*图 13　通过消除传递依赖减少数据冗余*

这样，用户修改姓名时，只需要更新 `users` 表中的一条记录。

第三范式的严格定义是，对于任意非平凡函数依赖 $X\rightarrow A$，至少满足以下条件之一：

- $X$ 是超键。
- $A$ 是主属性。

其中，非平凡函数依赖是指 $A$ 不属于 $X$。

### 5.7 BCNF

Boyce-Codd 范式（Boyce-Codd Normal Form，BCNF）比第三范式更加严格。

对于每一个非平凡函数依赖：

$$
X\rightarrow A
$$

BCNF 要求决定因素 $X$ 必须是超键。

BCNF 主要解决存在多个候选键、候选键之间重叠等情况下，第三范式仍然可能存在的数据冗余问题。

例如，在一个教学系统中，每个学生在每门课程中只有一名指导教师，每名教师只负责一门课程，但一门课程可以拥有多名教师。

关系模式为：

```text
assignments(student, course, instructor)
```

存在以下函数依赖：

$$
(\text{student},\text{course})
\rightarrow\text{instructor}
$$

$$
\text{instructor}\rightarrow\text{course}
$$

该关系的候选键为 `(student, course)` 和 `(student, instructor)`。

其中 `course` 属于候选键，因此第二个函数依赖不一定违反 3NF。但 `instructor` 不能唯一决定整条记录，因此该关系不满足 BCNF。

### 5.8 范式之间的关系

![图 14　数据库范式逐步增强的约束要求](assets/01-relational-data-modeling/14-normal-form-hierarchy.svg)

*图 14　数据库范式逐步增强的约束要求*

| 范式 | 主要解决的问题 | 学习要求 |
|---|---|---|
| 1NF | 不合理的重复组和属性组织 | 熟练掌握 |
| 2NF | 部分函数依赖 | 熟练掌握 |
| 3NF | 不合理的传递依赖等 | 熟练掌握 |
| BCNF | 3NF 中仍可能存在的依赖问题 | 理解原理 |
| 4NF | 多值依赖 | 了解 |
| 5NF | 连接依赖 | 了解 |

数据库规范化并不是随意拆分数据表。合理的分解还需要考虑两个重要性质。

**无损连接（Lossless Join）**：关系分解后，应当能够通过正确的连接恢复原有关系，不丢失数据，也不产生虚假的元组。

**依赖保持（Dependency Preservation）**：原有函数依赖应尽可能通过分解后各关系自身的约束进行检查，而不必每次连接多个表才能验证。

一般可以构造同时满足无损连接和依赖保持的 3NF 分解；BCNF 分解则不一定能够保持全部函数依赖。

对于大部分 AI 全栈业务系统，以第三范式作为常规设计起点已经能够满足主要需求。

### 5.9 反规范化

反规范化（Denormalization）是在明确业务语义和一致性维护机制的前提下，有意识地保存冗余数据或预计算结果。

例如，在会话表中额外保存以下字段：

```text
message_count
total_tokens
last_message_at
```

这些字段原本可以通过消息表进行统计，但如果会话列表频繁需要展示相关信息，也可以在会话表中保存计算结果。

![补充图：规范化与反规范化的统计字段设计](assets/01-relational-data-modeling/14a-normalization-and-denormalization.svg)

*补充图：规范化与反规范化的统计字段设计*

| 比较维度 | 规范化 | 反规范化 |
|---|---|---|
| 数据冗余 | 较少 | 较多 |
| 一致性维护 | 相对简单 | 相对复杂 |
| 查询 | 可能需要关联或聚合 | 可能更简单 |
| 写入 | 通常维护原始事实 | 可能需要同时维护派生数据 |

此外，需要区分冗余字段和历史快照。

例如，模型调用记录中保存调用当时的模型价格，即使模型价格后来发生变化，历史记录中的价格也不应改变。历史价格与当前价格代表不同的业务事实，不应简单地视为不合理冗余。

工程中通常应该先建立语义清晰的规范化模型，再根据实际性能需求决定是否进行反规范化，而不是在设计初期盲目避免多表关联。

## 6. PostgreSQL 数据类型与字段设计

### 6.1 数据库的逻辑组织结构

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
│   ├── Schema: knowledge
│   │   ├── Table: documents
│   │   └── Table: document_chunks
│   │
│   └── Schema: agent
│       ├── Table: agent_runs
│       └── Table: tool_calls
│
└── Database: manufacturing
    ├── Schema: production
    └── Schema: equipment
```

| 层次 | 含义 |
|---|---|
| Database Cluster | 由同一 PostgreSQL 服务实例管理的一组数据库 |
| Database | 相对独立的数据库 |
| Schema | 数据库内部的对象命名空间 |
| Table | 数据关系 |
| Row | 数据记录 |
| Column | 数据属性 |

PostgreSQL 中的 Database Cluster 并不一定意味着多台机器组成的分布式集群。

Schema 主要用于数据库内部的逻辑分类和命名空间划分。例如：

```sql
CREATE SCHEMA knowledge;

CREATE TABLE knowledge.documents (
    document_id bigint
        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    title text NOT NULL
);
```

不同 Schema 可以拥有名称相同的数据表，通过完整限定名称进行区分。同一个数据库内的不同 Schema 可以直接进行关联查询，而普通 SQL 连接不能直接访问其他 PostgreSQL Database 中的数据。参见 [PostgreSQL 18 — Schemas](https://www.postgresql.org/docs/18/ddl-schemas.html)。

对于中小型 AI 应用，通常可以使用一个 Database 管理核心业务数据，并根据实际需求使用不同 Schema 组织业务模块。

Schema 的命名空间隔离不等于安全隔离，仍然需要正确配置数据库角色和访问权限。

### 6.2 常用数据类型

数据类型决定字段能够保存什么样的数据，也影响后续查询、约束、存储空间及程序中的数据转换。

| 类型类别 | PostgreSQL 类型 | 典型用途 |
|---|---|---|
| 整数 | `smallint`、`integer`、`bigint` | ID、数量、Token 数 |
| 精确数值 | `numeric`、`decimal` | 金额、模型调用费用 |
| 浮点数 | `real`、`double precision` | 相似度、传感器测量值 |
| 字符串 | `text`、`varchar(n)` | 消息、名称、文档内容 |
| 布尔值 | `boolean` | 是否启用、是否完成 |
| 日期 | `date` | 生产日期、统计日期 |
| 时间戳 | `timestamp`、`timestamptz` | 创建时间、事件时间 |
| 时间间隔 | `interval` | 时间跨度 |
| 标识符 | `uuid` | 跨系统业务标识 |
| JSON | `json`、`jsonb` | 工具参数、扩展元数据 |
| 数组 | `text[]`、`integer[]` | 简单同类型集合 |
| 枚举 | `enum` | 稳定的状态集合 |
| 二进制 | `bytea` | 二进制数据 |
| 范围 | `int4range`、`tstzrange` 等 | 数值范围、时间区间 |

PostgreSQL 提供较丰富的原生数据类型，应根据数据的业务语义进行选择，而不只是考虑能否存储某个值。参见 [PostgreSQL 18 — Data Types](https://www.postgresql.org/docs/18/datatype.html)。

### 6.3 整数、精确小数与浮点数

PostgreSQL 的常用整数类型如下。

| 类型 | 存储大小 | 有符号数值范围 |
|---|---:|---|
| `smallint` | 2 字节 | −32,768 至 32,767 |
| `integer` | 4 字节 | 约 −21 亿至 21 亿 |
| `bigint` | 8 字节 | 约 ±9.22×10¹⁸ |

对于持续增长的消息记录、模型调用日志和 Agent 事件，`bigint` 通常是合理的主键类型。

对于金额及费用等需要十进制精确表示的数据，应优先考虑 `numeric`。

```sql
cost_usd numeric(12, 6)
```

其中，12 表示总精度，6 表示小数位数。因此可以保存最多六位整数和六位小数。

相比之下，浮点数使用有限精度的二进制表示，无法精确表示所有十进制小数。

| 比较维度 | numeric | double precision |
|---|---|---|
| 数值表示 | 十进制精确数值 | 二进制近似数值 |
| 常见用途 | 金额、计费、精确计算 | 模型评分、传感器数据 |
| 运算速度 | 通常较慢 | 通常较快 |
| 存储空间 | 根据数值变化 | 8 字节 |

例如，大模型 API 的调用费用可以使用 `numeric`，Embedding 相似度、模型置信度以及设备振动测量值则通常可以使用浮点类型。

### 6.4 字符串类型

PostgreSQL 主要提供以下字符串类型。

| 类型 | 含义 |
|---|---|
| `text` | 可变长度字符串 |
| `varchar(n)` | 具有最大字符数限制的可变长度字符串 |
| `char(n)` | 具有固定长度和空格填充语义的字符类型 |

通常推荐使用 `text` 保存聊天内容、提示词、文档内容等不具有明确业务长度限制的数据。

对于具有明确长度要求的字段，例如某些设备编码或业务名称，可以使用 `varchar(n)` 或相应的 `CHECK` 约束。

在 PostgreSQL 中，没有必要为了获得性能优势而将所有字符串定义为 `varchar(255)`。字段长度限制应当来自业务规则。

### 6.5 日期与时间类型

时间字段在 AI 全栈开发中非常重要，尤其是聊天消息、模型调用记录、Agent 执行历史和工业数据采集记录。

| 类型 | 语义 |
|---|---|
| `date` | 日期 |
| `time` | 一天中的时间 |
| `timestamp` | 不带时区的日期时间 |
| `timestamptz` | 表示确定时间点的日期时间 |
| `interval` | 时间跨度 |

例如：

![图 15　绝对时间点与时区显示之间的关系](assets/01-relational-data-modeling/15-time-zone-semantics.svg)

*图 15　绝对时间点与时区显示之间的关系*

PostgreSQL 的 `timestamptz` 按统一时间基准保存时间点，并根据当前数据库会话的时区设置进行显示转换。它不会保留输入时使用的原始时区名称。参见 [PostgreSQL 18 — Date/Time Types](https://www.postgresql.org/docs/18/datatype-datetime.html)。

工程中通常推荐：

```sql
created_at timestamptz NOT NULL DEFAULT now()
```

对于设备每日定时启动、定期任务等具有本地日历语义的需求，则可能需要同时保存本地时间和时区名称，例如 `Asia/Shanghai`，而不是只保存一个绝对时间点。

另外，`now()` 返回当前事务开始时的时间，并不是在同一个事务中持续变化的时钟。需要真实当前时钟时间时，可以使用 `clock_timestamp()`。

### 6.6 自增主键与 UUID

PostgreSQL 提供多种主键生成方式。

传统的自增写法是：

```sql
id bigserial PRIMARY KEY
```

新建数据表可以优先使用 SQL 标准形式的 Identity Column：

```sql
id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY
```

或者：

```sql
id bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY
```

两者的区别在于，`ALWAYS` 默认不允许直接指定生成值，显式覆盖需要特殊语法；`BY DEFAULT` 则允许插入时提供指定值。

Identity 负责生成值，主键约束负责保证唯一性和非空性，两者并不是同一种机制。参见 [PostgreSQL 18 — Identity Columns](https://www.postgresql.org/docs/18/ddl-identity-columns.html)。

需要注意，自增 ID 不保证连续，也不能严格代表事务提交顺序，因此不能直接用于推断精确的业务事件顺序。

除了自增整数，还可以采用 UUID（Universally Unique Identifier，通用唯一标识符）。

```sql
id uuid PRIMARY KEY DEFAULT uuidv7()
```

PostgreSQL 18 支持原生 UUID v4 和 UUID v7 生成函数，其中 UUID v7 包含时间相关信息，具有时间排序特征。参见 [PostgreSQL 18 — UUID Functions](https://www.postgresql.org/docs/18/functions-uuid.html)。

| 比较维度 | bigint 自增 ID | UUID v4 | UUID v7 |
|---|---|---|---|
| 数据大小 | 8 字节 | 16 字节 | 16 字节 |
| 生成方式 | 通常依赖数据库序列 | 随机生成 | 时间相关信息与随机信息 |
| 跨系统独立生成 | 不直接适合 | 适合 | 适合 |
| 索引插入局部性 | 通常较好 | 通常较差 | 通常优于 UUID v4 |
| 可预测性 | 较高 | 较低 | 包含时间信息 |

对于单一数据库管理的普通业务表，自增 `bigint` 通常已经足够。

对于多个服务需要独立生成 ID、跨系统数据汇聚或客户端需要提前生成标识的场景，可以考虑 UUID。

无论采用何种主键，都不能将 ID 的不可预测性当作权限控制机制。

### 6.7 JSON 与 JSONB

AI 应用中经常需要保存结构灵活的数据，例如工具调用参数、模型推理配置、文档元数据及结构化输出。

PostgreSQL 提供两种主要的 JSON 数据类型。

| 比较维度 | json | jsonb |
|---|---|---|
| 存储形式 | JSON 文本 | 分解后的二进制结构 |
| 原始格式 | 保留空白与键顺序 | 不保留原始文本格式 |
| 重复对象键 | 可以保留 | 保留最后一个对应值 |
| 查询处理 | 通常需要重新解析 | 可以直接处理内部结构 |
| 索引能力 | 相对有限 | 支持多种 JSONB 索引 |
| 适用场景 | 保留原始 JSON 文本 | 半结构化数据查询与管理 |

对于 AI 应用中的常规半结构化数据，通常优先使用 `jsonb`。参见 [PostgreSQL 18 — JSON Types](https://www.postgresql.org/docs/18/datatype-json.html)。

例如，一条 Agent 工具调用参数：

```json
{
    "device_id": "CNC-001",
    "sensor": "vibration",
    "duration_seconds": 60
}
```

可以采用以下方式保存：

```sql
CREATE TABLE tool_calls (
    tool_call_id bigint
        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    tool_name text NOT NULL,

    arguments jsonb NOT NULL,

    result jsonb,

    created_at timestamptz NOT NULL DEFAULT now(),

    CHECK (jsonb_typeof(arguments) = 'object')
);
```

JSONB 能够保证数据具有合法的 JSON 结构，但不会自动保证每个业务字段都符合预期的数据类型和取值要求。

还需要区分 SQL 的 `NULL`、JSON 中的 `null` 和 JSON 字段不存在三种情况。

### 6.8 关系字段与 JSONB 如何选择

JSONB 虽然灵活，但并不意味着可以将所有业务数据都放在一个 JSON 字段中。

例如，在模型调用记录表中，模型名称、用户 ID、调用费用、调用状态和创建时间经常参与业务查询、关联及统计，适合定义为独立关系字段。

不同模型供应商特有的推理参数和返回属性，则可以使用 JSONB 保存。

![图 16　稳定关系字段与灵活 JSONB 字段相结合的建模方式](assets/01-relational-data-modeling/16-relational-fields-and-jsonb.svg)

*图 16　稳定关系字段与灵活 JSONB 字段相结合的建模方式*

| 数据特征 | 推荐设计 |
|---|---|
| 需要外键约束 | 独立关系字段 |
| 经常参与关联查询 | 独立关系字段 |
| 需要唯一性或强类型约束 | 独立关系字段 |
| 经常参与排序、过滤与聚合 | 优先考虑独立关系字段 |
| 不同模型供应商特有属性 | JSONB |
| 不同工具的动态输入参数 | JSONB |
| 低频访问的扩展配置 | JSONB |
| 具有独立生命周期的对象集合 | 独立关系表 |

可以通过以下练习理解不同字段的设计选择。

**数据建模练习**

判断不同业务数据适合采用何种存储结构。每题在以下三种设计方式中选择：独立关系字段、JSONB 字段、独立关系表或关联表。

1. 模型调用费用
2. 不同 MCP 工具的动态调用参数
3. 知识库包含的全部文档
4. 用户所属的多个工作空间
5. 模型调用时的供应商扩展配置
6. Agent 任务的执行状态

**参考答案与解析**

| 题目 | 推荐方式 | 解析 |
|---|---|---|
| 模型调用费用 | 独立关系字段 | 需要精确数值、范围约束和聚合统计，适合 numeric 类型的独立字段。 |
| 不同 MCP 工具的动态调用参数 | JSONB 字段 | 不同工具的参数结构存在差异，适合使用 JSONB，并结合工具 Schema 验证。 |
| 知识库包含的全部文档 | 独立关系表或关联表 | 文档具有独立标识、处理状态、权限及生命周期，应建立文档表，通过外键关联知识库。 |
| 用户所属的多个工作空间 | 独立关系表或关联表 | 属于多对多关系，应建立成员关联表，并保存角色等关系属性。 |
| 模型调用时的供应商扩展配置 | JSONB 字段 | 不同供应商的扩展字段可能不同，适合 JSONB。 |
| Agent 任务的执行状态 | 独立关系字段 | 需要明确的取值约束，并频繁参与过滤和状态管理。 |

合理的设计通常不是完全关系化，也不是完全 JSON 化，而是让稳定的核心业务数据与灵活的扩展数据各自采用适合的组织方式。

### 6.9 数组、枚举与其他数据类型

PostgreSQL 支持数组类型，例如：

```sql
supported_languages text[]
```

对于简单的同类型值集合，可以考虑数组。如果集合中的元素具有独立属性、权限、生命周期或多对多关联需求，则应优先考虑独立关系表。

枚举类型可以限制字段只能采用预定义的值。

```sql
CREATE TYPE task_status AS ENUM (
    'pending',
    'running',
    'completed',
    'failed'
);
```

枚举适用于相对稳定的状态集合。如果状态经常发生变化，也可以使用 `text` 与 `CHECK` 约束，或者采用独立状态表。

范围类型可以直接表示数值区间和时间区间，例如：

```sql
maintenance_period tstzrange
```

适合设备维修时间段、预约时间段以及资源占用区间等场景。配合排斥约束等机制，还可以表达部分区间不可重叠的业务规则。

## 7. PostgreSQL 与 MySQL 的建模差异

### 7.1 数据类型对比

PostgreSQL 和 MySQL 都以关系模型为基础，因此实体关系建模、主外键、规范化等理论知识基本通用。

但在具体的数据类型和实现方式上存在差异。

| 数据用途 | PostgreSQL 18 | MySQL 8.4 |
|---|---|---|
| 整数 | `integer`、`bigint` | `INT`、`BIGINT` |
| 无符号整数 | 无原生对应类型 | `UNSIGNED` |
| 精确小数 | `numeric` | `DECIMAL` |
| 双精度浮点 | `double precision` | `DOUBLE` |
| 布尔值 | 原生 `boolean` | `BOOLEAN`，为 `TINYINT(1)` 的别名 |
| 长文本 | `text` | `TEXT`、`LONGTEXT` 等 |
| 日期时间 | `timestamp`、`timestamptz` | `DATETIME`、`TIMESTAMP` |
| JSON | `json`、`jsonb` | `JSON` |
| UUID | 原生 `uuid` | 常用 `CHAR(36)` 或 `BINARY(16)` |
| 数组 | 原生数组类型 | 通常使用 JSON 数组或关联表 |
| 二进制 | `bytea` | `BLOB`、`VARBINARY` 等 |
| 自增主键 | Identity Column | `AUTO_INCREMENT` |

例如，在 PostgreSQL 中定义用户表：

```sql
CREATE TABLE users (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name text NOT NULL,
    email varchar(255) NOT NULL UNIQUE,
    metadata jsonb
);
```

MySQL 中对应的写法为：

```sql
CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name TEXT NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    metadata JSON
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

两种数据库实现相同的业务模型，但使用的数据类型和具体语法并不完全相同。

### 7.2 JSON 数据处理

MySQL 提供原生 `JSON` 类型，可以验证 JSON 格式并采用内部二进制形式保存。它并不是简单地将 JSON 保存为普通文本。

PostgreSQL 的 JSONB 和 MySQL 的 JSON 都能够满足常见 AI 应用中的半结构化数据存储需求，但具体查询操作符、索引实现和优化方式不同。参见 [MySQL 8.4 — JSON Data Type](https://dev.mysql.com/doc/refman/8.4/en/json.html) 和 [PostgreSQL 18 — JSON Types](https://www.postgresql.org/docs/18/datatype-json.html)。

因此，在设计跨数据库系统时，除了考虑字段类型，还需要考虑后续对 JSON 字段的查询和索引需求。

相关查询语法和索引机制分别由 DB-02 与 DB-03 负责介绍。

### 7.3 字符集与排序规则

字符集（Character Set）决定字符如何编码和存储；排序规则（Collation）决定字符串如何比较、排序以及判断是否相等。

对于需要处理中文、英文、Emoji 及多语言文档的 AI 应用，MySQL 通常推荐采用 `utf8mb4` 字符集。

例如：

```sql
CREATE DATABASE ai_app
CHARACTER SET utf8mb4
COLLATE utf8mb4_0900_ai_ci;
```

其中，`ai` 表示不区分重音，`ci` 表示不区分大小写。参见 [MySQL 8.4 — Collation Naming Conventions](https://dev.mysql.com/doc/refman/8.4/en/charset-collation-names.html)。

排序规则可能影响业务唯一性。例如，在不区分大小写的排序规则下，`Alice` 和 `alice` 可能被判定为相等。

因此，用户名、邮箱、API Key、外部系统标识符等字段应根据业务语义明确比较规则。

### 7.4 日期时间处理

| 类型 | 时间语义 |
|---|---|
| PostgreSQL `timestamp` | 不带时区的日期时间 |
| PostgreSQL `timestamptz` | 绝对时间点，根据会话时区显示 |
| MySQL `DATETIME` | 保存日期时间值，不自动进行时区转换 |
| MySQL `TIMESTAMP` | 写入和读取时根据会话时区与 UTC 进行转换 |

MySQL 的 `TIMESTAMP` 还存在约至 2038 年的取值范围限制。参见 [MySQL 8.4 — Date and Time Types](https://dev.mysql.com/doc/refman/8.4/en/datetime.html)。

因此，在跨数据库设计中，不应仅根据类型名称判断时间字段是否具有相同的语义。对于业务事件时间，应明确采用统一时间基准，并由应用层根据用户时区展示。

### 7.5 关系数据库选型

| 数据库 | 主要适用场景 |
|---|---|
| PostgreSQL | 综合业务系统、复杂数据查询、AI 应用 |
| MySQL | Web 应用、企业业务系统、存量系统集成 |
| SQLite | 本地工具、桌面应用、轻量原型 |
| SQL Server | Microsoft 技术生态中的企业系统 |
| Oracle Database | 已采用其技术体系的大型企业核心业务 |

对于从零建设的 AI 应用，本知识体系优先选择 PostgreSQL。其数据类型、JSONB、行级安全策略以及 pgvector 扩展能够满足多种 AI 应用需求，并在适当规模下减少独立存储服务数量。

但对于已经采用 MySQL 的 ERP、MES、CRM 等企业系统，没有必要仅仅为了接入大模型或 Agent 而迁移整个业务数据库。

数据库选型需要综合考虑业务需求、现有技术栈、团队能力、部署成本和实际负载，而不能简单地认为某个数据库在所有场景下都优于另一个数据库。

## 8. AI 全栈应用中的关系数据建模

### 8.1 数据建模的基本流程

实际数据库设计应当从业务需求出发，而不是从创建数据表出发。

![图 17　关系数据库设计的基本流程](assets/01-relational-data-modeling/17-modeling-workflow.svg)

*图 17　关系数据库设计的基本流程*

其中一个非常重要的设计原则是：**首先明确每张表的一行究竟代表什么业务事实。**

例如：

- `conversations` 中的一行代表一个会话。
- `messages` 中的一行代表一条消息。
- `model_calls` 中的一行代表一次实际的模型调用。

一条用户消息可能触发多次模型调用，因此不能简单地将消息记录与模型调用记录合并为同一张表。

### 8.2 AI 对话系统的数据模型

假设需要设计一个支持以下功能的 AI 对话系统：

- 用户管理与历史会话。
- 会话中的多轮消息。
- 会话标签管理。
- 大模型调用记录与费用统计。

可以设计六张核心关系表。

![图 18　AI 对话系统的核心关系数据模型（主要字段）](assets/01-relational-data-modeling/18-chat-system-er-model.svg)

*图 18　AI 对话系统的核心关系数据模型（主要字段）*

| 数据表 | 记录粒度 | 主要职责 |
|---|---|---|
| `users` | 一个用户 | 用户基本信息 |
| `conversations` | 一个会话 | 历史会话管理 |
| `messages` | 一条消息 | 对话内容及顺序 |
| `model_calls` | 一次模型调用 | 模型用量、费用与执行记录 |
| `tags` | 一个标签 | 标签定义 |
| `conversation_tags` | 一次会话标签关联 | 多对多关系管理 |

以下给出完整的核心表结构。示例假设会话由单个用户拥有，标签为系统内共享标签，模型调用记录属于允许随会话删除的业务记录，而不是必须独立保留的审计记录。

**用户与会话表**

```sql
CREATE TABLE users (
    user_id bigint
        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    name text NOT NULL,

    email text NOT NULL UNIQUE,

    is_active boolean NOT NULL DEFAULT true,

    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE conversations (
    conversation_id bigint
        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id bigint NOT NULL
        REFERENCES users(user_id)
        ON DELETE RESTRICT,

    title text NOT NULL DEFAULT '新会话',

    created_at timestamptz NOT NULL DEFAULT now()
);
```

**消息表**

```sql
CREATE TABLE messages (
    message_id bigint
        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    conversation_id bigint NOT NULL
        REFERENCES conversations(conversation_id)
        ON DELETE CASCADE,

    message_no integer NOT NULL
        CHECK (message_no > 0),

    role text NOT NULL
        CHECK (
            role IN ('user', 'assistant', 'system', 'tool')
        ),

    content text NOT NULL,

    created_at timestamptz NOT NULL DEFAULT now(),

    UNIQUE (conversation_id, message_no)
);
```

这里使用 `message_no` 表达消息在会话中的业务顺序，并通过复合唯一约束避免同一个会话出现重复的消息序号。

`message_id` 负责标识记录，`message_no` 负责表达会话内部的顺序，两者具有不同职责。

唯一约束只保证序号不重复，并不保证序号连续。并发情况下如何安全分配消息序号，需要结合事务与并发控制机制设计。

**模型调用记录表**

```sql
CREATE TABLE model_calls (
    call_id bigint
        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    conversation_id bigint NOT NULL
        REFERENCES conversations(conversation_id)
        ON DELETE CASCADE,

    provider text NOT NULL,

    model_name text NOT NULL,

    status text NOT NULL DEFAULT 'pending'
        CHECK (
            status IN (
                'pending',
                'running',
                'completed',
                'failed'
            )
        ),

    input_tokens integer
        CHECK (input_tokens >= 0),

    output_tokens integer
        CHECK (output_tokens >= 0),

    cost_usd numeric(18, 8)
        CHECK (cost_usd >= 0),

    metadata jsonb NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(metadata) = 'object'),

    started_at timestamptz,

    finished_at timestamptz,

    created_at timestamptz NOT NULL DEFAULT now(),

    CHECK (
        finished_at IS NULL
        OR (
            started_at IS NOT NULL
            AND finished_at >= started_at
        )
    )
);
```

该表将模型名称、调用状态、Token 数量和费用设计为独立字段，而将不同供应商特有的配置与扩展属性放入 JSONB。

其中，Token 数量和费用允许为 `NULL`，以表达尚未获得用量信息的情况。

**标签与关联表**

```sql
CREATE TABLE tags (
    tag_id bigint
        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    name text NOT NULL UNIQUE
);

CREATE TABLE conversation_tags (
    conversation_id bigint
        REFERENCES conversations(conversation_id)
        ON DELETE CASCADE,

    tag_id bigint
        REFERENCES tags(tag_id)
        ON DELETE CASCADE,

    created_at timestamptz NOT NULL DEFAULT now(),

    PRIMARY KEY (conversation_id, tag_id)
);
```

通过上述设计，用户、会话、消息、模型调用和标签分别具有明确的数据粒度，并通过外键建立关联。

实际产品还可以进一步增加多模态消息内容、会话分支、消息反馈、调用重试记录、工作空间和访问权限等数据模型，但没有必要在初始设计阶段一次性引入所有功能。

### 8.3 RAG 知识库的数据模型

RAG 系统通常需要管理知识库、原始文档、文档分块以及相应的检索索引。

![图 19　RAG 知识库的基本数据模型](assets/01-relational-data-modeling/19-rag-knowledge-base-model.svg)

*图 19　RAG 知识库的基本数据模型*

一个知识库可以包含多个文档，一个文档可以包含多个文本分块。

原始文档不一定需要直接保存到关系数据库中。通常可以将大型文档、图片和其他文件保存到对象存储，关系数据库则保存文件名称、存储位置、文件类型、处理状态等元数据。

文档重新解析或重新切分时，如果需要保留历史版本，还可以引入文档版本实体，使分块关联到对应的文档版本，而不是直接覆盖旧分块。

文件存储方式参见 [DB-06《文件与对象存储》](06-file-and-object-storage.md)，向量与索引设计参见 [DB-07《向量存储与检索》](07-vector-storage-and-retrieval.md)。

### 8.4 Agent 系统的数据模型

Agent 系统的数据建模需要区分任务运行、模型调用、工具调用、运行事件和状态检查点等不同业务事实。

![图 20　Agent 执行记录的数据组织方式](assets/01-relational-data-modeling/20-agent-run-model.svg)

*图 20　Agent 执行记录的数据组织方式*

例如，可以使用以下简化关系模式。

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
    arguments,
    result,
    status
)

run_events(
    event_id,
    run_id,
    event_type,
    sequence_no,
    payload,
    created_at
)
```

其中，一个 Agent 运行任务可以包含多次工具调用和多个运行事件。

关系数据库负责持久化这些业务记录。至于 Agent 的运行状态如何组织、检查点如何恢复以及记忆如何管理，则由 [AG-04《状态、检查点与记忆》](../07-agent/04-state-and-memory.md) 负责介绍。

### 8.5 多租户数据建模

企业级 AI 应用通常允许多个组织或工作空间共享同一套应用系统，但不同租户的数据需要保持隔离。

一种常见的关系数据模型如下。

![图 21　基于租户与成员关联的多租户数据模型](assets/01-relational-data-modeling/21-multi-tenant-model.svg)

*图 21　基于租户与成员关联的多租户数据模型*

在业务表中保存 `tenant_id` 可以明确数据所属租户，但仅仅增加该字段并不能保证数据隔离。

例如，文档分块与文档的关联如果只校验 `document_id`，就可能允许一个租户的分块错误地关联另一个租户的文档。

可以采用复合外键加强数据库层的完整性约束。

```sql
CREATE TABLE documents (
    document_id bigint PRIMARY KEY,
    tenant_id bigint NOT NULL,
    title text NOT NULL,

    UNIQUE (tenant_id, document_id)
);

CREATE TABLE document_chunks (
    chunk_id bigint PRIMARY KEY,

    tenant_id bigint NOT NULL,

    document_id bigint NOT NULL,

    content text NOT NULL,

    FOREIGN KEY (tenant_id, document_id)
        REFERENCES documents(tenant_id, document_id)
);
```

这里的复合外键不仅检查文档是否存在，还检查文档是否属于对应租户。

但跨租户引用完整性与访问权限属于不同问题。系统仍然需要通过应用层授权、数据库权限或 PostgreSQL 行级安全策略（Row-Level Security，RLS）限制数据访问。

完整的认证、授权与租户隔离机制参见 [BE-09《认证、授权与会话管理》](../03-backend/09-authentication-and-authorization.md)。

### 8.6 智能制造与工业资产的数据模型

工业 AI 应用通常需要管理设备、产线、工单、工艺参数、质量记录以及数字孪生资产等业务对象。

例如，对于一个工业资产管理系统，不同类别的资产可能具有不同的属性。

| 资产类别 | 共有属性 | 类别特有属性 |
|---|---|---|
| 工业机器人 | 名称、型号、厂家 | 自由度、负载、工作半径 |
| 传送带 | 名称、型号、厂家 | 长度、宽度、输送速度 |
| 数控机床 | 名称、型号、厂家 | 主轴转速、加工行程 |
| 传感器 | 名称、型号、厂家 | 测量范围、采样频率 |

可以采用以下三种设计方式。

| 设计方式 | 特点 | 适用场景 |
|---|---|---|
| 类别独立属性表 | 每类资产具有专用表结构 | 类别及属性长期稳定 |
| JSONB 扩展字段 | 灵活存储不同类别属性 | 属性变化较多、约束相对简单 |
| 实体-属性-值模型（EAV） | 将属性定义与属性值独立管理 | 动态属性、统一筛选、属性配置 |

EAV（Entity-Attribute-Value）是一种用于管理动态属性的数据建模方式。

![图 22　工业资产动态属性的 EAV 数据模型](assets/01-relational-data-modeling/22-eav-asset-model.svg)

*图 22　工业资产动态属性的 EAV 数据模型*

例如：

| asset_id | attribute_id | value_number | value_text |
|---:|---:|---:|---|
| 101 | 1（负载） | 10 | NULL |
| 101 | 2（工作半径） | 1.5 | NULL |
| 102 | 3（输送速度） | 0.8 | NULL |
| 102 | 4（安装方式） | NULL | floor |

这种设计允许系统动态定义新的资产属性，而不必每增加一种属性就修改资产主表。

但 EAV 也会增加类型验证、属性约束、查询和聚合的复杂性。对于数值属性，还需要统一单位和数据精度；对于不同类别的资产，还需要明确哪些属性允许使用、哪些属性必须填写。

因此，EAV 不适合作为所有业务字段的通用存储方式。名称、类别、厂家、型号等稳定核心属性仍应优先采用独立关系字段。

## 9. 工程建模中的常见问题

### 9.1 数据库模型与应用数据模型

在 AI 全栈开发中，同一业务对象通常存在多种模型表示。

![图 23　三种数据模型的职责区别](assets/01-relational-data-modeling/23-data-model-layers.svg)

*图 23　三种数据模型的职责区别*

例如，用户创建接口可能包含明文密码字段，但数据库只应保存安全的密码哈希结果；用户响应模型则不应该返回密码哈希。

API 模型、ORM 模型和关系数据库模型不一定具有完全相同的字段结构。

应用数据模型与验证参见 [BE-06《数据建模与数据验证》](../03-backend/06-pydantic.md)，ORM 与数据库迁移参见 [BE-08《数据访问与事务管理》](../03-backend/08-orm-and-migrations.md)。

### 9.2 数据库约束与应用层验证

应用层验证主要用于判断外部输入是否符合业务要求，例如电子邮箱格式、字段类型和参数范围等。

数据库约束则负责维护持久化数据的完整性。

例如，两个并发请求可能同时查询一个电子邮箱是否已经注册，并且都得到尚未注册的结果。如果仅依靠应用层判断，就可能产生重复用户。

因此，电子邮箱的唯一性最终应由数据库的唯一约束保证。

对于跨记录统计、复杂业务状态转换、外部服务调用等规则，则需要结合应用逻辑、数据库事务及其他机制共同实现。

### 9.3 物理删除与逻辑删除

| 比较维度 | 物理删除（Hard Delete） | 逻辑删除（Soft Delete） |
|---|---|---|
| 实现方式 | 删除数据库记录 | 标记记录为已删除 |
| 数据是否继续保留 | 否 | 是 |
| 查询复杂度 | 相对简单 | 需要过滤已删除记录 |
| 数据恢复 | 通常依赖备份 | 可以根据规则恢复 |
| 适用场景 | 临时数据、无需保留的数据 | 可恢复业务对象、历史记录 |

常见的逻辑删除字段为：

```sql
deleted_at timestamptz
```

当字段为 `NULL` 时表示未删除，否则记录删除时间。

但逻辑删除并不意味着外键会自动识别记录已经被删除，也不会触发普通的级联删除行为。相关查询、业务权限、唯一性约束和子记录处理规则都需要额外考虑。

同时，逻辑删除不能代替具有真实数据清除要求的物理删除流程。

### 9.4 字段命名与数据生命周期

良好的关系数据库模式应具有一致的命名规则，并明确每个字段的业务含义。

| 字段设计 | 推荐做法 |
|---|---|
| 表名与字段名 | 统一使用英文小写和下划线 |
| 主键 | 使用 `id` 或 `实体名_id`，保持项目内部一致 |
| 外键 | 使用明确的引用对象名称 |
| 布尔字段 | 使用 `is_active`、`has_joints` 等具有明确语义的名称 |
| 创建时间 | `created_at` |
| 修改时间 | `updated_at` |
| 删除时间 | `deleted_at` |
| 状态字段 | 使用 `status` 并限制合法值 |
| 金额与测量值 | 明确货币或单位，例如 `cost_usd` |
| 扩展属性 | 使用具有明确职责的 `metadata`、`config` 等字段 |

需要注意，`updated_at DEFAULT now()` 只定义插入时的默认时间，不意味着每次更新记录时都会自动修改该字段。需要通过应用层或数据库触发器等机制维护。

### 9.5 常见的数据库设计错误

| 错误设计 | 主要问题 |
|---|---|
| 一张大表保存全部业务信息 | 冗余、更新异常与职责混乱 |
| 将所有属性都定义为字符串 | 丢失类型约束，增加查询和转换成本 |
| 使用逗号拼接保存独立实体集合 | 难以维护关联和完整性 |
| 使用代理键后忽略业务唯一性 | 允许业务重复数据 |
| 将所有数据存入 JSONB | 弱化关系约束与字段语义 |
| 使用零值代替未知值 | 统计结果与实际业务语义不一致 |
| 仅依靠应用层保证唯一性 | 并发情况下可能产生冲突 |
| 为所有外键设置级联删除 | 可能误删需要保留的历史数据 |
| 使用自增 ID 推断精确业务顺序 | 可能与实际发生或提交顺序不一致 |
| 在设计阶段盲目反规范化 | 增加一致性维护成本 |
| 直接将 ORM 对象作为 API 响应 | 容易暴露内部字段与敏感信息 |

## 10. 知识自检

本篇教程的知识主线可以概括为：从业务对象及其联系出发，利用关系模型组织数据，通过键和约束表达完整性要求，通过规范化分析减少不合理的数据冗余，最终结合具体数据库的数据类型完成表结构设计。

**DB-01 知识掌握进度**

### 关系模型

- [ ] 理解数据库、DBMS 与 RDBMS 的区别
- [ ] 理解关系、元组、属性、域、关系模式与关系实例
- [ ] 理解关系代数中的选择、投影和连接

### 键与完整性约束

- [ ] 区分超键、候选键、主键与备用键
- [ ] 区分自然键、代理键和复合键
- [ ] 理解外键及参照完整性
- [ ] 掌握 PRIMARY KEY、UNIQUE、NOT NULL、CHECK 和 DEFAULT
- [ ] 理解 NULL 与零值、空字符串的区别
- [ ] 理解 CASCADE、RESTRICT 和 SET NULL 等引用动作

### 实体关系建模

- [ ] 理解 ER 模型中的实体、属性与联系
- [ ] 能够设计一对一、一对多和多对多关系
- [ ] 理解关系的基数与可选性
- [ ] 能够从概念模型推导关系模式

### 数据库规范化

- [ ] 理解数据冗余与三种数据异常
- [ ] 理解函数依赖、部分依赖和传递依赖
- [ ] 能够判断常见关系是否满足 1NF、2NF 和 3NF
- [ ] 理解 BCNF、无损连接与依赖保持
- [ ] 理解反规范化的适用场景和成本

### 数据类型与工程设计

- [ ] 理解 PostgreSQL 的 Database 与 Schema
- [ ] 掌握常用数值、字符串、日期时间类型
- [ ] 理解 Identity Column 与 UUID 的区别
- [ ] 理解 JSON 与 JSONB 的区别
- [ ] 能够合理选择独立字段、JSONB 和独立关系表
- [ ] 了解 PostgreSQL 与 MySQL 的主要建模差异

### AI 应用建模

- [ ] 能够设计用户、会话和消息关系表
- [ ] 能够设计知识库、文档和分块关系表
- [ ] 能够区分 Agent 运行、模型调用与工具调用记录
- [ ] 理解多租户数据模型与复合外键
- [ ] 理解 EAV 动态属性模型的适用场景
- [ ] 区分数据库模型、ORM 模型与 API 数据模型

## 参考资料

| 参考资料 | 主要内容 |
|---|---|
| [A Relational Model of Data for Large Shared Data Banks](https://doi.org/10.1145/362384.362685) | Codd 的关系模型原始论文 |
| [Database Design – Normalization](https://opentextbc.ca/dbdesign01/chapter/chapter-12-normalization/) | 函数依赖与数据库规范化 |
| [PostgreSQL 18 — Data Definition](https://www.postgresql.org/docs/18/ddl.html) | 数据表定义、默认值与约束 |
| [PostgreSQL 18 — Constraints](https://www.postgresql.org/docs/18/ddl-constraints.html) | 主键、外键、唯一性及检查约束 |
| [PostgreSQL 18 — Schemas](https://www.postgresql.org/docs/18/ddl-schemas.html) | 数据库命名空间 |
| [PostgreSQL 18 — Data Types](https://www.postgresql.org/docs/18/datatype.html) | PostgreSQL 数据类型 |
| [PostgreSQL 18 — Identity Columns](https://www.postgresql.org/docs/18/ddl-identity-columns.html) | 自增标识符 |
| [PostgreSQL 18 — UUID Functions](https://www.postgresql.org/docs/18/functions-uuid.html) | UUID 生成函数 |
| [PostgreSQL 18 — Date/Time Types](https://www.postgresql.org/docs/18/datatype-datetime.html) | 日期、时间及时区 |
| [PostgreSQL 18 — JSON Types](https://www.postgresql.org/docs/18/datatype-json.html) | JSON 与 JSONB |
| [MySQL 8.4 — Data Types](https://dev.mysql.com/doc/refman/8.4/en/data-types.html) | MySQL 数据类型 |
| [MySQL 8.4 — JSON Data Type](https://dev.mysql.com/doc/refman/8.4/en/json.html) | MySQL JSON 存储 |
| [MySQL 8.4 — Date and Time Types](https://dev.mysql.com/doc/refman/8.4/en/datetime.html) | MySQL 日期时间类型 |
