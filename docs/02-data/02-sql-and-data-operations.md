---
doc_id: DB-11
read_date: null
is_read: false
mastery: null
---

# SQL 查询与数据操作

| 基本信息 | 内容 |
|---|---|
| 教程 ID | DB-02 |
| 所属模块 | 02. 数据库与数据存储 |
| 学习优先级 | P0（核心） |
| 前置知识 | [DB-01《关系数据建模》](01-relational-data-modeling.md) |
| 技术体系 | SQL、PostgreSQL 18、MySQL 8.4 LTS |
| 适用范围 | 后端开发、LLM 应用、RAG、Agent、工业 AI |
| 最后更新日期 | 2026-12-08 |

## 1. SQL 基础与学习目标

### 1.1 什么是 SQL

SQL（Structured Query Language，结构化查询语言）是用于定义、查询、操作和管理关系数据库的标准语言。

在上一篇《关系数据建模》中，我们学习了如何通过关系模型、主外键、完整性约束和数据库范式组织业务数据。本篇进一步研究如何使用 SQL 对这些数据进行访问和操作。

例如，在一个 AI 对话系统中，SQL 可以用于查询用户的历史会话、保存聊天消息、统计模型调用费用、更新 Agent 任务状态以及筛选符合特定条件的知识库文档。

SQL 最重要的特点是它属于**声明式语言（Declarative Language）**。

在 Python 等命令式编程语言中，开发者通常需要描述数据处理的具体步骤。而在 SQL 中，开发者主要描述需要获得什么样的数据，由数据库管理系统决定如何执行查询。

例如，查询所有费用超过 0.01 美元的模型调用记录：

```sql
SELECT call_id, model_name, cost_usd
FROM model_calls
WHERE cost_usd > 0.01;
```

开发者不需要指定如何遍历数据、是否使用索引以及如何访问磁盘。这些工作由数据库的查询优化器和执行引擎完成。

![图 1　SQL 声明式查询与数据库内部执行机制](assets/02-sql-and-data-operations/01-declarative-query.svg)

*图 1　SQL 声明式查询与数据库内部执行机制*

SQL 的内部执行机制将在 [DB-03《数据库索引与查询优化》](03-indexes-and-query-optimization.md) 中深入介绍。

### 1.2 SQL 的分类

按照语言功能，SQL 通常可以划分为以下几类。

| 分类 | 英文全称 | 主要功能 | 常用语句 |
|---|---|---|---|
| DDL | Data Definition Language | 定义数据库结构 | CREATE、ALTER、DROP、TRUNCATE |
| DML | Data Manipulation Language | 操作数据 | INSERT、UPDATE、DELETE、MERGE |
| DQL | Data Query Language | 查询数据 | SELECT |
| DCL | Data Control Language | 管理访问权限 | GRANT、REVOKE |
| TCL | Transaction Control Language | 控制事务 | BEGIN、COMMIT、ROLLBACK、SAVEPOINT |

这种划分主要用于学习和理解 SQL 的功能，并非所有数据库文档都采用完全相同的分类方式。例如，SELECT 也经常被归入广义的 DML。

在实际开发中，最常见的数据库操作被概括为 CRUD。

| 操作 | 含义 | SQL 语句 |
|---|---|---|
| Create | 新增记录 | INSERT |
| Read | 查询记录 | SELECT |
| Update | 修改记录 | UPDATE |
| Delete | 删除记录 | DELETE |

需要注意，CRUD 中的 Create 指新增数据记录，而不是创建数据表。

### 1.3 SQL 标准与数据库方言

SQL 具有国际标准，但不同数据库产品在标准基础上提供了各自的扩展语法，这些差异称为 SQL 方言（SQL Dialect）。

PostgreSQL、MySQL、SQLite、SQL Server 等数据库共享大量基础 SQL 语法，但在自增字段、JSON 查询、日期函数、数据冲突处理等方面存在差异。

本篇统一采用 PostgreSQL 18 作为主要讲解对象，在必要时对比 MySQL 8.4 LTS 的实现方式。重点掌握通用 SQL 能力，而不是分别学习两套数据库语言。

### 1.4 本篇学习目标

| 知识模块 | 掌握要求 |
|---|---|
| DDL 与 DML | 熟练掌握 |
| SELECT、条件查询与排序 | 熟练掌握 |
| 聚合函数与分组查询 | 熟练掌握 |
| JOIN 多表关联 | 熟练掌握 |
| 子查询与集合运算 | 熟练掌握 |
| CTE 与视图 | 熟练掌握 |
| 窗口函数 | 掌握常用场景 |
| JSONB 与日期时间查询 | 掌握常用操作 |
| 参数化查询与数据操作安全 | 熟练掌握 |
| 递归 CTE | 理解并能够使用 |

## 2. 数据定义与数据操作

### 2.1 SQL 基础语法

SQL 通常采用以下书写规范：

```sql
-- 单行注释

/* 多行注释 */

SELECT user_id, name
FROM users
WHERE is_active = true;
```

SQL 关键字通常不区分大小写，但为了提高可读性，推荐使用大写关键字和小写下划线形式的表名、字段名。

在 PostgreSQL 中，单引号用于表示字符串，双引号用于引用标识符。未加双引号的标识符会被转换为小写。

```sql
SELECT 'Alice';     -- 字符串

SELECT "name"
FROM users;         -- 字段标识符
```

### 2.2 CREATE：创建数据表

延续 DB-01 中的 AI 对话系统数据模型，本篇主要使用以下四张关系表作为示例。

![图 2　贯穿本篇教程的 AI 对话系统关系模型（主要字段）](assets/02-sql-and-data-operations/02-chat-data-model.svg)

*图 2　贯穿本篇教程的 AI 对话系统关系模型（主要字段）*

为了便于学习，下面使用简化后的临时表结构，显式指定主键值。临时表仅在当前数据库会话中使用，不会永久保存。完整的生产级表结构和约束设计参见 [DB-01](01-relational-data-modeling.md)。

```sql
CREATE TEMP TABLE users (
    user_id bigint PRIMARY KEY,
    name text NOT NULL,
    email text NOT NULL UNIQUE,
    is_active boolean NOT NULL DEFAULT true
);

CREATE TEMP TABLE conversations (
    conversation_id bigint PRIMARY KEY,
    user_id bigint NOT NULL REFERENCES users(user_id),
    title text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TEMP TABLE messages (
    message_id bigint PRIMARY KEY,
    conversation_id bigint NOT NULL
        REFERENCES conversations(conversation_id),
    message_no integer NOT NULL CHECK (message_no > 0),
    role text NOT NULL
        CHECK (role IN ('user', 'assistant', 'system', 'tool')),
    content text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (conversation_id, message_no)
);

CREATE TEMP TABLE model_calls (
    call_id bigint PRIMARY KEY,
    conversation_id bigint NOT NULL
        REFERENCES conversations(conversation_id),
    model_name text NOT NULL,
    status text NOT NULL
        CHECK (status IN ('pending', 'running', 'completed', 'failed')),
    input_tokens integer CHECK (input_tokens >= 0),
    output_tokens integer CHECK (output_tokens >= 0),
    cost_usd numeric(18, 8) CHECK (cost_usd >= 0),
    metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at timestamptz NOT NULL DEFAULT now()
);
```

数据类型、主键、外键及约束的设计属于关系数据建模，本篇不再重复展开。

### 2.3 INSERT：插入数据

INSERT 用于向数据表中新增记录。

```sql
INSERT INTO users (user_id, name, email)
VALUES
    (1, 'Alice', 'alice@example.com'),
    (2, 'Bob', 'bob@example.com'),
    (3, 'Carol', 'carol@example.com');
```

推荐显式指定需要插入的字段名称，而不是依赖数据表的字段排列顺序。未指定的字段使用数据库定义的默认值；没有默认值时使用 NULL，但仍然需要满足相关约束。

继续初始化示例数据：

```sql
INSERT INTO conversations
    (conversation_id, user_id, title, created_at)
VALUES
    (101, 1, 'SQL 学习', '2026-12-01 08:00:00+00'),
    (102, 1, 'Agent 开发', '2026-12-02 08:00:00+00'),
    (103, 2, 'RAG 系统', '2026-12-03 08:00:00+00'),
    (104, 2, '新会话', '2026-12-04 08:00:00+00');

INSERT INTO messages
    (message_id, conversation_id, message_no, role, content)
VALUES
    (1001, 101, 1, 'user', '什么是 SQL？'),
    (1002, 101, 2, 'assistant', 'SQL 是结构化查询语言。'),
    (1003, 101, 3, 'user', '如何使用 JOIN？'),
    (1004, 102, 1, 'user', '什么是 Agent？'),
    (1005, 102, 2, 'assistant', 'Agent 是一种智能体系统。'),
    (1006, 103, 1, 'user', '如何构建 RAG？');

INSERT INTO model_calls
    (call_id, conversation_id, model_name, status,
     input_tokens, output_tokens, cost_usd, metadata, created_at)
VALUES
    (1, 101, 'model-a', 'completed',
     100, 50, 0.002, '{"temperature": 0.7}', '2026-12-01 08:01:00+00'),
    (2, 101, 'model-b', 'completed',
     200, 100, 0.004, '{"temperature": 0.3}', '2026-12-01 08:02:00+00'),
    (3, 102, 'model-a', 'failed',
     NULL, NULL, NULL, '{}', '2026-12-02 08:01:00+00'),
    (4, 103, 'model-a', 'completed',
     80, 40, 0.001, '{"temperature": 0.5}', '2026-12-03 08:01:00+00');
```

初始化后的业务数据关系如下。

| 用户 | 会话 | 消息数量 | 模型调用次数 |
|---|---|---:|---:|
| Alice | 101：SQL 学习 | 3 | 2 |
| Alice | 102：Agent 开发 | 2 | 1 |
| Bob | 103：RAG 系统 | 1 | 1 |
| Bob | 104：新会话 | 0 | 0 |
| Carol | 无会话 | 0 | 0 |

后续查询示例均以这组初始数据为基础。修改数据的示例建议独立执行，必要时使用事务回滚，以免影响后续查询结果。

除了直接插入指定值，INSERT 还可以通过 `INSERT INTO ... SELECT ...` 将查询结果写入目标表。

PostgreSQL 还支持通过 `RETURNING` 返回实际插入的记录。这在后端接口需要获取数据库生成的主键、默认值等信息时非常有用。

```sql
INSERT INTO users (user_id, name, email)
VALUES (4, 'David', 'david@example.com')
RETURNING user_id, name, is_active;
```

### 2.4 UPDATE：修改数据

UPDATE 用于修改已经存在的数据。

```sql
UPDATE users
SET name = 'Alice Chen',
    is_active = false
WHERE user_id = 1
RETURNING user_id, name, is_active;
```

UPDATE 可以同时修改多个字段，也可以基于字段原有的值计算新值。

```sql
UPDATE model_calls
SET output_tokens = output_tokens + 10
WHERE call_id = 1;
```

必须特别注意 WHERE 条件。如果省略 WHERE，UPDATE 将尝试修改表中的所有记录。

对于具有明确状态转换规则的业务，可以将当前状态作为更新条件。

```sql
UPDATE model_calls
SET status = 'running'
WHERE call_id = 5
  AND status = 'pending'
RETURNING call_id, status;
```

如果记录不存在，或者已经不处于 pending 状态，该语句不会更新任何记录。

这种条件更新对于 Agent 任务领取、任务状态转换等场景非常重要。应用程序应检查实际受影响的行数或返回结果，而不能仅根据 SQL 是否成功执行判断业务操作是否成功。

### 2.5 DELETE：删除数据

DELETE 用于删除满足指定条件的数据记录。

```sql
DELETE FROM messages
WHERE message_id = 1006
RETURNING message_id;
```

同样，如果省略 WHERE，DELETE 将尝试删除全部记录。

删除操作还必须满足外键约束。例如，本篇示例表中的会话被消息引用时，直接删除该会话可能失败。不同的外键删除规则，如 CASCADE、RESTRICT、SET NULL，已经在 DB-01 中介绍。

### 2.6 ALTER、TRUNCATE 与 DROP

ALTER 用于修改数据库对象的结构。

```sql
ALTER TABLE users
ADD COLUMN avatar_url text;

ALTER TABLE users
RENAME COLUMN avatar_url TO profile_image_url;

ALTER TABLE users
DROP COLUMN profile_image_url;
```

实际软件系统通常通过数据库迁移工具管理表结构变化，相关内容参见 [BE-08《数据访问与事务管理》](../03-backend/08-orm-and-migrations.md)。

DELETE、TRUNCATE 和 DROP 的区别如下。

| 对比项 | DELETE | TRUNCATE | DROP TABLE |
|---|---|---|---|
| 操作对象 | 数据记录 | 整张表的数据 | 数据表对象 |
| 支持 WHERE | 是 | 否 | 否 |
| 保留表结构 | 是 | 是 | 否 |
| 清空全部数据 | 可以 | 可以 | 同时删除表 |
| 典型用途 | 按条件删除 | 清空测试表 | 删除不再使用的表 |

```sql
DELETE FROM messages WHERE conversation_id = 101;

TRUNCATE TABLE messages;

DROP TABLE messages;
```

以上是三个独立的语法示例，不应依次在本篇示例数据上执行。

PostgreSQL 中通常可以在显式事务内回滚 TRUNCATE 和 DROP TABLE 等操作，而 MySQL 中许多 DDL 操作会隐式提交事务。不能将一种数据库的事务行为直接推广到所有数据库。

### 2.7 UPSERT：插入或更新

在实际开发中，经常需要实现以下逻辑：如果目标记录不存在则插入，如果已经存在则更新。

这种操作通常称为 UPSERT。

PostgreSQL 使用 `INSERT ... ON CONFLICT` 实现：

```sql
INSERT INTO users (user_id, name, email)
VALUES (5, 'Alice Chen', 'alice@example.com')
ON CONFLICT (email)
DO UPDATE SET name = EXCLUDED.name
RETURNING user_id, name;
```

其中，`email` 具有唯一约束，`EXCLUDED` 表示原本尝试插入的数据。如果邮箱已经存在，则更新已有用户的名称，而不改变其主键。

如果发生冲突时不需要任何操作，可以使用：

```sql
INSERT INTO users (user_id, name, email)
VALUES (5, 'Alice', 'alice@example.com')
ON CONFLICT (email)
DO NOTHING;
```

MySQL 则提供 `ON DUPLICATE KEY UPDATE`：

```sql
INSERT INTO users (user_id, name, email)
VALUES (5, 'Alice Chen', 'alice@example.com') AS incoming
ON DUPLICATE KEY UPDATE
    name = incoming.name;
```

两者的核心区别是 PostgreSQL 可以明确指定冲突处理目标，MySQL 的该语法则由主键或唯一键冲突触发。

UPSERT 适合文档重复导入、外部系统数据同步、配置保存以及幂等记录创建等场景。不过，UPSERT 并不自动保证整个业务流程具有幂等性。

相比应用层先 SELECT 再决定 INSERT 或 UPDATE，数据库原生 UPSERT 能够避免部分并发竞争问题。具体并发语义将在 [DB-04](04-transactions-and-durability.md) 中深入介绍。（参见 [PostgreSQL 18 — INSERT](https://www.postgresql.org/docs/18/sql-insert.html) 与 [MySQL 8.4 — INSERT ... ON DUPLICATE KEY UPDATE](https://dev.mysql.com/doc/refman/8.4/en/insert-on-duplicate.html)。）

## 3. SELECT 与基础查询

### 3.1 SELECT 的基本结构

SELECT 是 SQL 中最重要、使用频率最高的语句，用于从一张或多张表中获取数据。

```sql
SELECT column1, column2
FROM table_name
WHERE condition
GROUP BY column1
HAVING group_condition
ORDER BY column1
LIMIT 10
OFFSET 0;
```

不同子句具有不同的职责。

| 子句 | 作用 |
|---|---|
| SELECT | 指定输出字段和表达式 |
| FROM | 指定数据来源 |
| JOIN | 关联其他数据表 |
| WHERE | 筛选记录 |
| GROUP BY | 对记录进行分组 |
| HAVING | 筛选分组结果 |
| ORDER BY | 对查询结果排序 |
| LIMIT | 限制返回记录数量 |
| OFFSET | 跳过指定数量的记录 |

最简单的查询如下：

```sql
SELECT *
FROM users;
```

其中，`*` 表示查询所有字段。

在正式业务接口中，通常推荐明确指定所需字段，避免读取无关数据或意外暴露敏感字段。

```sql
SELECT user_id, name, email
FROM users;
```

使用 AS 可以为字段或数据表设置别名（Alias）。

```sql
SELECT
    u.user_id AS id,
    u.name AS username
FROM users AS u;
```

别名不仅可以改善查询结果的字段命名，还可以简化复杂的多表查询。

### 3.2 WHERE：条件筛选

WHERE 用于筛选满足条件的记录。

```sql
SELECT call_id, model_name, cost_usd
FROM model_calls
WHERE status = 'completed'
  AND cost_usd >= 0.002;
```

常见条件操作符如下。

| 操作符 | 含义 | 示例 |
|---|---|---|
| `=` | 等于 | `status = 'completed'` |
| `<>`、`!=` | 不等于 | `status <> 'failed'` |
| `>`、`<` | 大于、小于 | `cost_usd > 0.01` |
| `>=`、`<=` | 大于等于、小于等于 | `input_tokens >= 100` |
| `AND` | 逻辑与 | 同时满足两个条件 |
| `OR` | 逻辑或 | 至少满足一个条件 |
| `NOT` | 逻辑非 | 对条件取反 |
| `IN` | 属于指定集合 | `status IN ('pending', 'running')` |
| `BETWEEN` | 位于闭区间内 | `input_tokens BETWEEN 100 AND 500` |
| `LIKE` | 字符串模式匹配 | `title LIKE '%SQL%'` |
| `IS NULL` | 判断空值 | `cost_usd IS NULL` |

AND 的优先级高于 OR。对于包含多个逻辑条件的查询，推荐使用括号明确业务语义。

```sql
SELECT *
FROM model_calls
WHERE model_name = 'model-a'
  AND (status = 'completed' OR status = 'running');
```

### 3.3 IN、BETWEEN 与 LIKE

IN 用于判断一个值是否属于指定集合。

```sql
SELECT *
FROM model_calls
WHERE status IN ('pending', 'running');
```

BETWEEN 用于区间查询，包含上下两个边界。

```sql
SELECT *
FROM model_calls
WHERE input_tokens BETWEEN 100 AND 200;
```

等价于：

```sql
WHERE input_tokens >= 100
  AND input_tokens <= 200
```

LIKE 用于字符串模式匹配，其中 `%` 匹配任意数量的字符，`_` 匹配单个字符。

```sql
-- 以 SQL 开头
SELECT * FROM conversations
WHERE title LIKE 'SQL%';

-- 包含 Agent
SELECT * FROM conversations
WHERE title LIKE '%Agent%';
```

PostgreSQL 还提供不区分大小写的 ILIKE：

```sql
SELECT *
FROM conversations
WHERE title ILIKE '%agent%';
```

LIKE 适合简单的字符串匹配，但不等于全文检索或语义检索。复杂文本检索将在 [DB-07《向量存储与检索》](07-vector-storage-and-retrieval.md) 和 [DB-08《全文检索与搜索引擎》](08-full-text-search.md) 中介绍。

### 3.4 NULL 与三值逻辑

NULL 表示缺失、未知或不适用的值，并不等于数字 0、空字符串或者布尔值 false。

例如，模型调用失败时，系统可能无法获得实际调用费用，此时 `cost_usd` 可以为 NULL。

SQL 的逻辑运算包含三种结果：

- TRUE：真。
- FALSE：假。
- UNKNOWN：未知。

例如：

| SQL 表达式 | 计算结果 |
|---|---|
| `10 = 10` | TRUE |
| `10 = 20` | FALSE |
| `10 = NULL` | UNKNOWN |
| `NULL = NULL` | UNKNOWN |
| `NULL IS NULL` | TRUE |
| `NOT UNKNOWN` | UNKNOWN |
| `TRUE AND UNKNOWN` | UNKNOWN |
| `FALSE AND UNKNOWN` | FALSE |
| `TRUE OR UNKNOWN` | TRUE |
| `FALSE OR UNKNOWN` | UNKNOWN |

WHERE 只保留条件计算结果为 TRUE 的记录，FALSE 和 UNKNOWN 都会被过滤。

因此，下面的写法无法正确查询空值：

```sql
SELECT *
FROM model_calls
WHERE cost_usd = NULL;
```

正确写法是：

```sql
SELECT *
FROM model_calls
WHERE cost_usd IS NULL;
```

查询非空值：

```sql
SELECT *
FROM model_calls
WHERE cost_usd IS NOT NULL;
```

PostgreSQL 还支持 `IS DISTINCT FROM` 和 `IS NOT DISTINCT FROM`，用于需要将 NULL 纳入明确相等或不等判断的场景。（参见 [PostgreSQL 18 — Comparison Functions and Operators](https://www.postgresql.org/docs/18/functions-comparison.html)。）

### 3.5 常用函数与条件表达式

SQL 支持在查询过程中进行字符串处理、数值计算、类型转换和条件判断。

| 函数或表达式 | 作用 |
|---|---|
| `UPPER()`、`LOWER()` | 大小写转换 |
| `LENGTH()` | 计算字符串长度 |
| `TRIM()` | 去除首尾指定字符，默认空格 |
| `CONCAT()` | 拼接字符串 |
| `ROUND()` | 数值舍入 |
| `ABS()` | 绝对值 |
| `CAST()` | 类型转换 |
| `COALESCE()` | 返回第一个非 NULL 的值 |
| `NULLIF()` | 两个值相等时返回 NULL |
| `CASE WHEN` | 条件判断 |

**COALESCE：空值处理**

```sql
SELECT
    call_id,
    COALESCE(input_tokens, 0) AS input_tokens
FROM model_calls;
```

COALESCE 只改变表达式的计算结果，不会修改数据库中的原始数据。

需要注意的是，将 NULL 转换为 0 必须符合业务语义。例如，费用未知不一定代表调用免费，不能随意将未知费用解释为零费用。

**CASE WHEN：条件表达式**

```sql
SELECT
    call_id,
    status,
    CASE
        WHEN status = 'completed' THEN '已完成'
        WHEN status = 'failed' THEN '失败'
        WHEN status = 'running' THEN '执行中'
        ELSE '等待执行'
    END AS status_label
FROM model_calls;
```

CASE 可以用于状态转换、数据分类、条件统计以及报表生成。

**类型转换**

```sql
SELECT CAST('123' AS integer);
```

PostgreSQL 还支持简写形式：

```sql
SELECT '123'::integer;
```

对于比例计算，需要注意整数除法和除零问题。

```sql
SELECT
    call_id,
    output_tokens::numeric
        / NULLIF(input_tokens, 0) AS output_input_ratio
FROM model_calls;
```

NULLIF 可以避免分母为 0 时产生除零错误。

### 3.6 DISTINCT：结果去重

DISTINCT 用于删除查询结果中的重复记录。

```sql
SELECT DISTINCT model_name
FROM model_calls;
```

结果：

| model_name |
|---|
| model-a |
| model-b |

如果指定多个字段，则按照多个字段的组合进行去重。

```sql
SELECT DISTINCT model_name, status
FROM model_calls;
```

DISTINCT 不会删除原表中的重复记录，只影响本次查询结果。

在复杂 JOIN 查询中，不应通过盲目添加 DISTINCT 掩盖错误的关联条件或数据粒度问题。

### 3.7 ORDER BY：排序

```sql
SELECT conversation_id, title, created_at
FROM conversations
ORDER BY created_at DESC;
```

ASC 表示升序，DESC 表示降序，默认采用 ASC。

也可以按照多个字段依次排序：

```sql
SELECT conversation_id, title, created_at
FROM conversations
ORDER BY created_at DESC, conversation_id DESC;
```

当多个记录的 `created_at` 相同时，再按照 `conversation_id` 排序。

**如果没有 ORDER BY，数据库不保证返回记录的顺序。**

对于 NULL 值，PostgreSQL 支持显式指定排序位置。

```sql
SELECT call_id, cost_usd
FROM model_calls
ORDER BY cost_usd DESC NULLS LAST;
```

### 3.8 LIMIT、OFFSET 与分页查询

分页是后端列表接口中最常见的 SQL 应用之一。

**偏移量分页（Offset Pagination）**

```sql
SELECT conversation_id, title, created_at
FROM conversations
WHERE user_id = 1
ORDER BY created_at DESC, conversation_id DESC
LIMIT 20 OFFSET 0;
```

假设每页显示 20 条记录，则：

| 页码 | LIMIT | OFFSET |
|---:|---:|---:|
| 1 | 20 | 0 |
| 2 | 20 | 20 |
| 3 | 20 | 40 |
| 4 | 20 | 60 |

偏移量计算公式为：

$$
offset=(page-1)\times page\_size
$$

偏移量分页实现简单，但当 OFFSET 很大时，数据库可能需要处理大量最终不会返回的记录。同时，在数据不断插入或删除的情况下，相邻页面可能出现重复或遗漏。

**游标分页（Cursor Pagination）**

游标分页也称为键集分页（Keyset Pagination），根据上一页最后一条记录的排序字段继续查询。

假设上一页最后一条会话的创建时间为 2026 年 12 月 2 日 08:00 UTC，ID 为 102：

```sql
SELECT conversation_id, title, created_at
FROM conversations
WHERE user_id = 1
  AND (created_at, conversation_id)
      < ('2026-12-02 08:00:00+00'::timestamptz, 102)
ORDER BY created_at DESC, conversation_id DESC
LIMIT 20;
```

![图 3　偏移量分页与游标分页的查询语义](assets/02-sql-and-data-operations/03-pagination.svg)

*图 3　偏移量分页与游标分页的查询语义*

| 对比维度 | 偏移量分页 | 游标分页 |
|---|---|---|
| 实现方式 | LIMIT + OFFSET | WHERE + ORDER BY + LIMIT |
| 支持直接跳页 | 方便 | 通常不方便 |
| 深分页性能 | 可能较差 | 配合适当索引通常较好 |
| 数据变化影响 | 容易重复或遗漏 | 通常更加稳定 |
| 适用场景 | 管理后台、小规模列表 | 聊天历史、消息流、执行日志 |

游标分页需要稳定且具有唯一性的排序组合，但也不等于获得跨请求的一致数据库快照。分页接口设计参见 [BE-05《RESTful API 与接口设计》](../03-backend/05-api-design.md)。（参见 [PostgreSQL 18 — LIMIT and OFFSET](https://www.postgresql.org/docs/18/queries-limit.html)。）

## 4. 聚合查询

### 4.1 聚合函数

前面的查询主要用于获取具体记录，而聚合查询（Aggregation）用于对多条记录进行统计计算。

| 聚合函数 | 作用 |
|---|---|
| COUNT() | 统计数量 |
| SUM() | 求和 |
| AVG() | 计算平均值 |
| MAX() | 获取最大值 |
| MIN() | 获取最小值 |
| STRING_AGG() | 将多个字符串聚合为字符串（PostgreSQL） |
| ARRAY_AGG() | 将多个值聚合为数组（PostgreSQL） |
| JSONB_AGG() | 将多个值聚合为 JSONB 数组（PostgreSQL） |

例如，统计模型调用次数及费用：

```sql
SELECT
    COUNT(*) AS call_count,
    COUNT(cost_usd) AS known_cost_count,
    SUM(cost_usd) AS known_total_cost,
    AVG(cost_usd) AS avg_known_cost
FROM model_calls;
```

结果如下。

| 统计指标 | 结果 |
|---|---:|
| 调用总次数 | 4 |
| 已知费用记录数 | 3 |
| 已知费用总额 | 0.007 USD |
| 已知费用平均值 | 约 0.002333 USD |

这里需要重点区分：

- `COUNT(*)` 统计结果中的全部记录。
- `COUNT(column)` 只统计该字段非 NULL 的记录。
- SUM、AVG、MAX、MIN 等常用聚合函数会忽略 NULL。
- 对于没有输入记录的情况，COUNT 返回 0，而 SUM、AVG 等通常返回 NULL。

因此，已知费用总额并不一定等于实际费用总额。统计业务数据时，必须明确缺失值的处理规则。（参见 [PostgreSQL 18 — Aggregate Functions](https://www.postgresql.org/docs/18/functions-aggregate.html)。）

### 4.2 GROUP BY：分组聚合

GROUP BY 按照指定字段对数据分组，然后分别计算每个分组的统计结果。

例如，统计不同模型的调用次数及已知费用。

```sql
SELECT
    model_name,
    COUNT(*) AS call_count,
    SUM(cost_usd) AS total_cost
FROM model_calls
GROUP BY model_name
ORDER BY model_name;
```

![图 4　GROUP BY 分组与聚合过程](assets/02-sql-and-data-operations/04-group-by.svg)

*图 4　GROUP BY 分组与聚合过程*

GROUP BY 可以同时按照多个字段进行分组。

```sql
SELECT
    model_name,
    status,
    COUNT(*) AS call_count
FROM model_calls
GROUP BY model_name, status;
```

其结果粒度不再是一次模型调用，而是一个模型与调用状态的组合。

这是学习聚合查询时非常重要的概念：**分组字段决定聚合结果中每一行所代表的业务含义。**

通常情况下，SELECT 中引用的非聚合字段必须出现在 GROUP BY 中，或者能够由分组字段唯一确定，并且这种函数依赖能够被数据库识别。

### 4.3 HAVING：分组后的条件筛选

WHERE 用于聚合之前的记录筛选，HAVING 用于聚合之后的分组筛选。

例如，查询调用次数大于 2 的模型：

```sql
SELECT
    model_name,
    COUNT(*) AS call_count
FROM model_calls
GROUP BY model_name
HAVING COUNT(*) > 2;
```

查询已完成调用次数大于 1 的模型：

```sql
SELECT
    model_name,
    COUNT(*) AS call_count
FROM model_calls
WHERE status = 'completed'
GROUP BY model_name
HAVING COUNT(*) > 1;
```

![图 5　WHERE、GROUP BY 与 HAVING 的逻辑关系](assets/02-sql-and-data-operations/05-where-group-having.svg)

*图 5　WHERE、GROUP BY 与 HAVING 的逻辑关系*

### 4.4 条件聚合

在数据看板中，经常需要同时统计不同状态的数量，而不是为每个状态分别执行一次查询。

```sql
SELECT
    COUNT(*) AS total_calls,
    SUM(CASE
        WHEN status = 'completed' THEN 1
        ELSE 0
    END) AS completed_calls,
    SUM(CASE
        WHEN status = 'failed' THEN 1
        ELSE 0
    END) AS failed_calls
FROM model_calls;
```

PostgreSQL 还支持更简洁的 FILTER 语法。

```sql
SELECT
    COUNT(*) AS total_calls,
    COUNT(*) FILTER (
        WHERE status = 'completed'
    ) AS completed_calls,
    COUNT(*) FILTER (
        WHERE status = 'failed'
    ) AS failed_calls
FROM model_calls;
```

查询结果：

| 调用总次数 | 成功次数 | 失败次数 |
|---:|---:|---:|
| 4 | 3 | 1 |

条件聚合广泛用于模型调用监控、Agent 执行统计、文档处理进度、生产质量分析等业务场景。

### 4.5 COUNT DISTINCT：去重统计

例如，统计使用过的不同模型数量。

```sql
SELECT COUNT(DISTINCT model_name)
FROM model_calls;
```

结果为 2。

需要区分 DISTINCT 与 COUNT DISTINCT：前者用于获取去重后的记录集合，后者用于统计不同非 NULL 值的数量。

## 5. JOIN 多表关联查询

### 5.1 为什么需要 JOIN

关系数据建模通过数据库规范化将不同业务实体组织到不同数据表中，以减少数据冗余并维护数据完整性。

然而，应用层通常需要同时获得多个实体的信息。例如，在会话列表中展示会话标题及所属用户名称。

用户名称位于 `users` 表，会话标题位于 `conversations` 表，因此需要通过 JOIN 将两张表关联起来。

```sql
SELECT
    c.conversation_id,
    c.title,
    u.name AS username
FROM conversations AS c
JOIN users AS u
    ON c.user_id = u.user_id;
```

这里，ON 定义了两张表之间的匹配条件。

外键与 JOIN 具有不同的职责。外键用于维护数据完整性，JOIN 用于查询时关联记录。JOIN 并不要求连接字段必须具有外键约束。

### 5.2 JOIN 的主要类型

![图 6　四种主要 JOIN 的结果语义](assets/02-sql-and-data-operations/06-join-types.svg)

*图 6　四种主要 JOIN 的结果语义。以连接键相等为例，蓝色行表示参与输出的记录，虚线位置表示未匹配一侧以 NULL 补齐。*

| JOIN 类型 | 主要含义 |
|---|---|
| INNER JOIN | 只返回两侧满足连接条件的记录组合 |
| LEFT JOIN | 保留左表所有记录 |
| RIGHT JOIN | 保留右表所有记录 |
| FULL OUTER JOIN | 保留两侧全部匹配及未匹配记录 |
| CROSS JOIN | 返回两张表的笛卡尔积 |

**INNER JOIN：内连接**

查询已经存在会话的用户及其会话。

```sql
SELECT u.name, c.title
FROM users AS u
INNER JOIN conversations AS c
    ON u.user_id = c.user_id;
```

结果中不会出现没有会话的 Carol。

**LEFT JOIN：左连接**

查询全部用户及其会话，即使用户尚未创建会话，也需要返回用户信息。

```sql
SELECT u.name, c.title
FROM users AS u
LEFT JOIN conversations AS c
    ON u.user_id = c.user_id
ORDER BY u.user_id, c.conversation_id;
```

结果如下：

| name | title |
|---|---|
| Alice | SQL 学习 |
| Alice | Agent 开发 |
| Bob | RAG 系统 |
| Bob | 新会话 |
| Carol | NULL |

当右表不存在匹配记录时，右表字段使用 NULL 补齐。

RIGHT JOIN 可以通过交换左右表并使用 LEFT JOIN 表达，因此实际开发中通常以 INNER JOIN 和 LEFT JOIN 为主。

**CROSS JOIN：交叉连接**

```sql
SELECT u.name, m.model_name
FROM users AS u
CROSS JOIN (
    SELECT DISTINCT model_name
    FROM model_calls
) AS m;
```

如果有 3 个用户和 2 种模型，则结果包含 6 条记录。

CROSS JOIN 适合生成组合数据，但误用时可能造成查询结果数量急剧增长。

### 5.3 多表 JOIN

例如，查询每条消息及其所属会话、所属用户：

```sql
SELECT
    u.name AS username,
    c.title,
    m.role,
    m.content
FROM messages AS m
JOIN conversations AS c
    ON m.conversation_id = c.conversation_id
JOIN users AS u
    ON c.user_id = u.user_id
ORDER BY c.conversation_id, m.message_no;
```

多表 JOIN 的关键是理解每张表的记录粒度、主外键关系及连接条件，而不是简单地按照表的数量拼接 SQL。

当查询涉及多张数据表时，推荐通过表别名明确字段来源。

### 5.4 JOIN 与结果数量

对于一对多关系，JOIN 会产生多条匹配记录。对于多对多关系，JOIN 后的结果数量可能进一步增长。

例如，两张表按照相同的 key 连接：

![图 7　连接键重复时的记录组合](assets/02-sql-and-data-operations/07-join-cardinality.svg)

*图 7　连接键重复时的记录组合*

对于等值内连接，设连接键值 $k$ 在左表出现 $m_k$ 次，在右表出现 $n_k$ 次，则连接结果数量为：

$$
N_{\mathrm{join}}=\sum_k m_k n_k
$$

其中只对满足等值匹配条件的键值求和。

这一性质是理解复杂关联查询、重复计数和错误聚合的基础。

### 5.5 ON 与 WHERE 的区别

ON 用于定义记录之间的匹配条件，WHERE 用于筛选连接完成后的结果。

对于内连接，部分筛选条件放在 ON 或 WHERE 中具有相同的查询语义；但对于外连接，条件位置可能改变最终结果。

例如，需要查询所有会话及其助手消息。

```sql
SELECT c.conversation_id, m.message_id
FROM conversations AS c
LEFT JOIN messages AS m
    ON c.conversation_id = m.conversation_id
    AND m.role = 'assistant';
```

如果将条件移到 WHERE 中：

```sql
SELECT c.conversation_id, m.message_id
FROM conversations AS c
LEFT JOIN messages AS m
    ON c.conversation_id = m.conversation_id
WHERE m.role = 'assistant';
```

两种方式的结果如下。

**条件位于 ON**

| 会话 ID | 消息 ID |
|---:|---:|
| 101 | 1002 |
| 102 | 1005 |
| 103 | NULL |
| 104 | NULL |

保留全部会话。

**条件位于 WHERE**

| 会话 ID | 消息 ID |
|---:|---:|
| 101 | 1002 |
| 102 | 1005 |

没有助手消息的会话被过滤。

因为 WHERE 中的 `m.role = 'assistant'` 不接受 NULL 产生的 UNKNOWN 结果，所以第二种写法无法保留没有助手消息的会话。（参见 [PostgreSQL 18 — Table Expressions](https://www.postgresql.org/docs/18/queries-table-expressions.html)。）

### 5.6 JOIN 与聚合中的重复计数问题

首先考虑统计每个会话的消息数量，包括没有消息的空会话。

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

| conversation_id | message_count |
|---:|---:|
| 101 | 3 |
| 102 | 2 |
| 103 | 1 |
| 104 | 0 |

这里不能使用 COUNT(*)，因为 LEFT JOIN 会为空会话生成一条右表字段均为 NULL 的记录。

更加复杂的情况是同时连接两张一对多关系表。例如，统计每个会话的消息数量及模型调用费用。

下面是一种错误写法：

```sql
SELECT
    c.conversation_id,
    COUNT(m.message_id) AS message_count,
    SUM(mc.cost_usd) AS total_cost
FROM conversations AS c
LEFT JOIN messages AS m
    ON c.conversation_id = m.conversation_id
LEFT JOIN model_calls AS mc
    ON c.conversation_id = mc.conversation_id
GROUP BY c.conversation_id;
```

会话 101 包含 3 条消息和 2 次模型调用，连接后产生 6 条记录。

**会话 101 的连接结果**

| 消息 ID | 调用 ID | 调用费用 |
|---:|---:|---:|
| 1001 | 1 | 0.002 |
| 1001 | 2 | 0.004 |
| 1002 | 1 | 0.002 |
| 1002 | 2 | 0.004 |
| 1003 | 1 | 0.002 |
| 1003 | 2 | 0.004 |

| 错误统计 | 正确统计 |
|---|---|
| 6 条 / 0.018 USD | 3 条 / 0.006 USD |

正确的解决方案是先对消息表和模型调用表分别按照会话进行聚合，再将聚合结果与会话表连接。

```sql
WITH message_stats AS (
    SELECT
        conversation_id,
        COUNT(*) AS message_count
    FROM messages
    GROUP BY conversation_id
),
call_stats AS (
    SELECT
        conversation_id,
        SUM(cost_usd) AS total_cost
    FROM model_calls
    GROUP BY conversation_id
)
SELECT
    c.conversation_id,
    COALESCE(ms.message_count, 0) AS message_count,
    cs.total_cost
FROM conversations AS c
LEFT JOIN message_stats AS ms
    ON c.conversation_id = ms.conversation_id
LEFT JOIN call_stats AS cs
    ON c.conversation_id = cs.conversation_id
ORDER BY c.conversation_id;
```

需要特别注意，使用 `SUM(DISTINCT cost_usd)` 也不是正确的通用解决方案，因为两次独立的模型调用完全可能具有相同的费用。

**正确的聚合查询首先依赖正确的数据粒度，其次才是聚合函数的选择。**

## 6. 子查询、集合运算与 CTE

### 6.1 子查询（Subquery）

子查询是嵌套在另一条 SQL 语句中的查询。

例如，查询费用高于平均费用的模型调用记录：

```sql
SELECT call_id, model_name, cost_usd
FROM model_calls
WHERE cost_usd > (
    SELECT AVG(cost_usd)
    FROM model_calls
);
```

内部查询用于计算平均费用，外部查询使用该结果进行筛选。

根据子查询返回的数据形式，可以分为：

| 类型 | 返回结果 | 常用场景 |
|---|---|---|
| 标量子查询 | 一个值，至多一行一列 | 比较平均值、最大值 |
| 单列子查询 | 一列多行 | IN、NOT IN |
| 表子查询 | 多行多列 | FROM 中的派生表 |
| 相关子查询 | 引用外层查询字段 | EXISTS、逐组条件判断 |

### 6.2 IN 与 EXISTS

查询存在已完成模型调用的会话，可以使用 IN 子查询。

```sql
SELECT conversation_id, title
FROM conversations
WHERE conversation_id IN (
    SELECT conversation_id
    FROM model_calls
    WHERE status = 'completed'
);
```

也可以使用 EXISTS：

```sql
SELECT c.conversation_id, c.title
FROM conversations AS c
WHERE EXISTS (
    SELECT 1
    FROM model_calls AS mc
    WHERE mc.conversation_id = c.conversation_id
      AND mc.status = 'completed'
);
```

EXISTS 用于判断子查询是否能够返回至少一条记录。这里的 SELECT 1 不代表返回一个业务字段，其具体值并不重要。

查询没有任何消息的会话：

```sql
SELECT c.conversation_id, c.title
FROM conversations AS c
WHERE NOT EXISTS (
    SELECT 1
    FROM messages AS m
    WHERE m.conversation_id = c.conversation_id
);
```

结果为会话 104。

需要特别注意 NOT IN 与 NULL 的关系。例如：

```sql
SELECT 2 NOT IN (1, NULL);
```

该表达式结果为 UNKNOWN，而不是 TRUE。

当子查询结果可能包含 NULL 时，NOT EXISTS 通常更容易正确表达“不存在匹配记录”的业务语义。

### 6.3 JOIN 与子查询如何选择

JOIN 和子查询在部分情况下可以实现相同的业务功能，但它们所表达的查询语义不同。

| 查询需求 | 推荐方式 |
|---|---|
| 同时获取多张表的字段 | JOIN |
| 判断某条关联记录是否存在 | EXISTS |
| 判断某条关联记录是否不存在 | NOT EXISTS |
| 与单个统计值比较 | 标量子查询 |
| 将中间查询结果作为数据表 | FROM 子查询或 CTE |
| 将复杂查询拆分为多个阶段 | CTE |

不应简单认为 JOIN 一定比子查询快。现代数据库优化器可以对某些子查询进行等价转换，实际性能应结合执行计划判断。

### 6.4 集合运算

SQL 可以通过 UNION、INTERSECT 和 EXCEPT 对多个查询结果进行集合运算。

![集合运算：UNION、INTERSECT、EXCEPT 与 UNION ALL](assets/02-sql-and-data-operations/13-set-operations.svg)

*UNION：并集；INTERSECT：交集；EXCEPT：差集 A − B；UNION ALL：合并并保留重复记录。*

例如，查询具有消息记录或模型调用记录的所有会话 ID：

```sql
SELECT conversation_id
FROM messages

UNION

SELECT conversation_id
FROM model_calls;
```

集合运算要求参与合并的查询具有相同的输出列数，且对应字段的数据类型兼容。

| 操作 | 是否默认去重 | 含义 |
|---|---|---|
| UNION | 是 | 合并两个查询结果 |
| UNION ALL | 否 | 保留所有输出记录 |
| INTERSECT | 是 | 返回共同存在的记录 |
| EXCEPT | 是 | 返回左侧存在、右侧不存在的记录 |

UNION ALL 不需要执行集合去重。如果业务需要保留全部记录，或者可以确定不存在重复，应优先考虑 UNION ALL。

需要区分 JOIN 与 UNION：JOIN 主要通过匹配条件组合不同来源的字段，UNION 主要将结构兼容的结果纵向合并。（参见 [PostgreSQL 18 — Combining Queries](https://www.postgresql.org/docs/18/queries-union.html)。）

### 6.5 CTE：公用表表达式

CTE（Common Table Expression，公用表表达式）用于将复杂 SQL 拆分为多个具有名称的中间查询。

其基本语法如下：

```sql
WITH cte_name AS (
    SELECT ...
)
SELECT *
FROM cte_name;
```

例如，查询模型费用总额超过 0.002 美元的模型。

```sql
WITH model_stats AS (
    SELECT
        model_name,
        COUNT(*) AS call_count,
        SUM(cost_usd) AS total_cost
    FROM model_calls
    GROUP BY model_name
)
SELECT *
FROM model_stats
WHERE total_cost > 0.002;
```

相比多层嵌套子查询，CTE 更适合表达具有多个处理阶段的业务逻辑。

例如，统计每个用户的累计模型调用费用，并筛选高费用用户：

```sql
WITH conversation_costs AS (
    SELECT
        conversation_id,
        SUM(cost_usd) AS total_cost
    FROM model_calls
    GROUP BY conversation_id
),
user_costs AS (
    SELECT
        c.user_id,
        SUM(cc.total_cost) AS total_cost
    FROM conversations AS c
    JOIN conversation_costs AS cc
        ON c.conversation_id = cc.conversation_id
    GROUP BY c.user_id
)
SELECT
    u.name,
    uc.total_cost
FROM user_costs AS uc
JOIN users AS u
    ON uc.user_id = u.user_id
WHERE uc.total_cost > 0.005;
```

![图 8　使用多个 CTE 组织分阶段查询](assets/02-sql-and-data-operations/08-multi-stage-cte.svg)

*图 8　使用多个 CTE 组织分阶段查询*

CTE 只在当前 SQL 语句的作用范围内有效，并不等价于创建一张真实的临时表。数据库可以根据查询情况将部分 CTE 内联到主查询中，也可以物化中间结果。（参见 [PostgreSQL 18 — WITH Queries](https://www.postgresql.org/docs/18/queries-with.html)。）

### 6.6 递归 CTE

递归 CTE 使用 `WITH RECURSIVE`，适合处理树形结构、层级关系及图遍历等问题。

递归 CTE 通常包含两个部分：初始查询提供递归起点，递归查询根据上一次结果继续计算，直至满足终止条件。

例如，生成 1 至 5 的整数序列：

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

在实际 AI 应用中，递归 CTE 可以用于查询知识库目录树、组织结构、Agent 父子任务、工业设备装配层级等数据。

如果业务关系可能形成循环，需要设置循环检测、访问路径检查或合理的递归深度限制。

### 6.7 视图（View）

视图是具有名称的查询定义，可以像普通数据表一样进行查询。

例如，为模型调用统计创建视图：

```sql
CREATE TEMP VIEW model_usage_summary AS
SELECT
    model_name,
    COUNT(*) AS call_count,
    SUM(cost_usd) AS total_cost
FROM model_calls
GROUP BY model_name;
```

由于本篇采用临时表，这里也使用临时视图。正式业务数据库通常使用 `CREATE VIEW` 创建持久存在的视图定义。

之后可以直接查询：

```sql
SELECT *
FROM model_usage_summary;
```

| 对比维度 | CTE | 普通视图 | 物化视图 |
|---|---|---|---|
| 作用范围 | 当前 SQL | 数据库对象 | 数据库对象 |
| 是否保存查询定义 | 不持久保存 | 是 | 是 |
| 是否持久保存查询结果 | 否 | 否 | 是 |
| 是否需要刷新数据 | 否 | 否 | 通常需要 |
| 典型用途 | 拆分复杂查询 | 复用查询、封装业务语义 | 预计算统计结果 |

PostgreSQL 支持通过 `CREATE MATERIALIZED VIEW` 创建物化视图，并使用 `REFRESH MATERIALIZED VIEW` 更新结果。

普通视图可用于封装复杂的业务查询，为报表系统、数据分析工具和 Text-to-SQL 系统提供更加清晰的数据访问接口。但创建视图本身并不自动保证访问权限或数据安全。

## 7. 窗口函数

### 7.1 为什么需要窗口函数

窗口函数（Window Function）用于在保留查询结果记录的同时，对与当前记录相关的一组记录进行计算。

普通 GROUP BY 会将多个记录聚合为一条结果，而窗口函数通常不会改变输入结果的记录粒度。

例如，统计每个模型的调用次数。

```sql
SELECT
    model_name,
    COUNT(*) AS call_count
FROM model_calls
GROUP BY model_name;
```

如果希望保留每次调用的记录，同时显示该模型的总调用次数，则需要使用窗口函数。

```sql
SELECT
    call_id,
    model_name,
    COUNT(*) OVER (
        PARTITION BY model_name
    ) AS model_call_count
FROM model_calls
ORDER BY call_id;
```

![图 9　GROUP BY 与窗口函数的结果粒度对比](assets/02-sql-and-data-operations/09-group-by-vs-window.svg)

*图 9　GROUP BY 与窗口函数的结果粒度对比*

### 7.2 OVER、PARTITION BY 与 ORDER BY

窗口函数的基本语法如下：

```sql
window_function(...) OVER (
    PARTITION BY column
    ORDER BY column
    ROWS BETWEEN ... AND ...
)
```

| 组成部分 | 作用 |
|---|---|
| Window Function | 指定需要执行的计算 |
| OVER | 定义窗口函数的计算范围 |
| PARTITION BY | 将记录划分为不同的窗口分区 |
| ORDER BY | 定义分区内部的计算顺序 |
| Window Frame | 定义当前记录所对应的具体计算范围 |

PARTITION BY 与 GROUP BY 都具有分组作用，但 PARTITION BY 不会将同组记录合并。

窗口内部的 ORDER BY 用于定义计算顺序，不保证最终查询结果的输出顺序。如果需要对最终结果排序，仍然应在外层查询使用 ORDER BY。

### 7.3 常用窗口函数

| 函数 | 作用 |
|---|---|
| ROW_NUMBER() | 为分区内记录生成连续序号 |
| RANK() | 生成排名，相同值共享名次并产生跳号 |
| DENSE_RANK() | 生成排名，相同值共享名次但不跳号 |
| LAG() | 获取前面记录的值 |
| LEAD() | 获取后面记录的值 |
| FIRST_VALUE() | 获取窗口帧中的第一个值 |
| LAST_VALUE() | 获取窗口帧中的最后一个值 |
| SUM() OVER | 窗口求和 |
| AVG() OVER | 窗口平均值 |
| COUNT() OVER | 窗口计数 |

参见 [PostgreSQL 18 — Window Functions](https://www.postgresql.org/docs/18/functions-window.html)。

### 7.4 ROW_NUMBER、RANK 与 DENSE_RANK

假设需要根据模型调用延迟对记录进行排名，可以使用以下三种窗口函数。

```sql
WITH samples(call_id, latency_ms) AS (
    VALUES (1, 100), (2, 200),
           (3, 200), (4, 400)
)
SELECT
    call_id,
    latency_ms,
    ROW_NUMBER() OVER (
        ORDER BY latency_ms, call_id
    ) AS row_no,
    RANK() OVER (
        ORDER BY latency_ms
    ) AS rank_no,
    DENSE_RANK() OVER (
        ORDER BY latency_ms
    ) AS dense_rank_no
FROM samples
ORDER BY latency_ms, call_id;
```

| 延迟 | ROW_NUMBER | RANK | DENSE_RANK |
|---:|---:|---:|---:|
| 100 ms | 1 | 1 | 1 |
| 200 ms | 2 | 2 | 2 |
| 200 ms | 3 | 2 | 2 |
| 400 ms | 4 | 4 | 3 |

ROW_NUMBER 为每条记录生成唯一序号；RANK 的名次可以跳号；DENSE_RANK 的名次保持连续。

### 7.5 分组 Top-K 查询

分组 Top-K 是窗口函数最常见的应用场景之一。

例如，查询每个用户最近创建的两条会话：

```sql
WITH ranked_conversations AS (
    SELECT
        conversation_id,
        user_id,
        title,
        created_at,
        ROW_NUMBER() OVER (
            PARTITION BY user_id
            ORDER BY created_at DESC, conversation_id DESC
        ) AS rn
    FROM conversations
)
SELECT
    conversation_id,
    user_id,
    title,
    created_at
FROM ranked_conversations
WHERE rn <= 2
ORDER BY user_id, rn;
```

![分组 Top-K 查询演示](assets/02-sql-and-data-operations/14-top-k.svg)

*扩展示例数据。比较 K = 1、2、3，观察 ROW_NUMBER 如何从每个分组中选取指定数量的记录。*

这种查询广泛用于获取每个用户最近的会话、每个设备最新的传感器记录、每个 Agent 最近的执行任务以及每个类别的热门文档。

### 7.6 LAG 与 LEAD

LAG 用于获取前面记录的值，LEAD 用于获取后面记录的值。

例如，获取同一会话中当前消息的上一条消息：

```sql
SELECT
    conversation_id,
    message_no,
    content,
    LAG(content) OVER (
        PARTITION BY conversation_id
        ORDER BY message_no
    ) AS previous_message
FROM messages
ORDER BY conversation_id, message_no;
```

在工业数据分析中，还可以利用 LAG 计算相邻时刻的设备温度差、产量变化或能耗变化。

```sql
WITH readings(ts, temperature) AS (
    VALUES (1, 65.0), (2, 66.5), (3, 69.0)
)
SELECT
    ts,
    temperature,
    temperature - LAG(temperature) OVER (
        ORDER BY ts
    ) AS temperature_change
FROM readings
ORDER BY ts;
```

结果：

| ts | temperature | temperature_change |
|---:|---:|---:|
| 1 | 65.0 | NULL |
| 2 | 66.5 | 1.5 |
| 3 | 69.0 | 2.5 |

第一条记录没有上一条记录，因此变化量为 NULL。

### 7.7 窗口帧（Window Frame）

窗口分区确定当前记录所属的记录集合，窗口帧进一步确定具体参与计算的记录范围。

常见的窗口帧边界如下。

| 边界表达式 | 含义 |
|---|---|
| UNBOUNDED PRECEDING | 从分区起点开始 |
| n PRECEDING | 当前记录之前 n 行（ROWS 模式） |
| CURRENT ROW | 当前行（ROWS 模式） |
| n FOLLOWING | 当前记录之后 n 行（ROWS 模式） |
| UNBOUNDED FOLLOWING | 直到分区末尾 |

窗口帧主要包括 ROWS、RANGE 和 GROUPS 三种模式。其中，ROWS 按照记录位置定义范围，RANGE 根据排序值及其相等关系定义范围，GROUPS 则根据排序值相等的记录组定义范围。

**累计求和**

```sql
SELECT
    call_id,
    created_at,
    cost_usd,
    SUM(cost_usd) OVER (
        ORDER BY created_at, call_id
        ROWS BETWEEN UNBOUNDED PRECEDING
                 AND CURRENT ROW
    ) AS cumulative_cost
FROM model_calls
WHERE cost_usd IS NOT NULL
ORDER BY created_at, call_id;
```

**移动平均值**

```sql
SELECT
    call_id,
    cost_usd,
    AVG(cost_usd) OVER (
        ORDER BY created_at, call_id
        ROWS BETWEEN 2 PRECEDING
                 AND CURRENT ROW
    ) AS moving_avg
FROM model_calls
WHERE cost_usd IS NOT NULL
ORDER BY created_at, call_id;
```

![窗口帧演示：累计窗口与最近 3 行](assets/02-sql-and-data-operations/15-window-frame.svg)

*窗口帧演示：当前行为第 5 行，比较累计窗口与最近 3 行两种模式。*

下面列出原演示中所有当前行位置对应的窗口内数值之和及平均值，以便在静态文档中完整查看两种模式的结果。

| 当前行 | 数值 | 累计窗口求和 | 累计窗口平均值 | 最近 3 行求和 | 最近 3 行平均值 |
|---:|---:|---:|---:|---:|---:|
| 1 | 10 | 10 | 10.00 | 10 | 10.00 |
| 2 | 20 | 30 | 15.00 | 30 | 15.00 |
| 3 | 15 | 45 | 15.00 | 45 | 15.00 |
| 4 | 30 | 75 | 18.75 | 65 | 21.67 |
| 5 | 25 | 100 | 20.00 | 70 | 23.33 |
| 6 | 35 | 135 | 22.50 | 90 | 30.00 |
| 7 | 20 | 155 | 22.14 | 80 | 26.67 |
| 8 | 40 | 195 | 24.38 | 95 | 31.67 |

在 PostgreSQL 中，指定窗口 ORDER BY 但未明确指定窗口帧时，默认行为与 RANGE 模式有关，相同排序值的记录可能同时进入计算范围。因此，在实现逐行累计和移动平均等业务逻辑时，推荐显式定义窗口帧。

## 8. SQL 查询的逻辑处理顺序

SQL 的书写顺序与逻辑处理顺序并不相同。理解这一点，有助于解释字段别名、聚合函数和窗口函数的使用限制。

![图 10　SQL 的书写顺序与简化逻辑处理顺序](assets/02-sql-and-data-operations/10-logical-query-order.svg)

*图 10　SQL 的书写顺序与简化逻辑处理顺序。窗口表达式通常书写在 SELECT 列表或 ORDER BY 中，并非独立的查询子句。*

对于常见 SELECT 查询，可以将其逻辑过程理解为：

| 阶段 | 操作 |
|---:|---|
| 1 | FROM、JOIN：确定数据来源及连接结果 |
| 2 | WHERE：筛选记录 |
| 3 | GROUP BY：分组并计算聚合结果 |
| 4 | HAVING：筛选分组 |
| 5 | Window Functions：计算窗口函数 |
| 6 | SELECT：生成输出字段 |
| 7 | DISTINCT：结果去重 |
| 8 | ORDER BY：结果排序 |
| 9 | LIMIT、OFFSET：限制输出范围 |

这里描述的是用于理解查询语义的简化逻辑顺序，而不是数据库实际采用的物理执行顺序。数据库优化器可以进行谓词下推、连接重排等保持查询语义的优化。

**为什么 WHERE 不能直接使用 SELECT 别名？**

例如：

```sql
SELECT
    input_tokens + output_tokens AS total_tokens
FROM model_calls
WHERE total_tokens > 200;
```

在 PostgreSQL 中，该写法通常会报错，因为 WHERE 无法引用这一层 SELECT 列表中刚定义的输出别名。

可以改为：

```sql
SELECT
    input_tokens + output_tokens AS total_tokens
FROM model_calls
WHERE input_tokens + output_tokens > 200;
```

或者使用 CTE：

```sql
WITH usage_stats AS (
    SELECT
        call_id,
        input_tokens + output_tokens AS total_tokens
    FROM model_calls
)
SELECT *
FROM usage_stats
WHERE total_tokens > 200;
```

同样，WHERE 不能直接筛选窗口函数的计算结果。分组 Top-K 查询之所以需要使用子查询或 CTE，就是因为窗口函数计算发生在 WHERE 过滤之后。

## 9. PostgreSQL 常用扩展查询与 MySQL 方言差异

### 9.1 JSONB 数据查询

AI 应用经常需要保存模型供应商扩展配置、Agent 工具参数、任务执行结果等动态结构数据。PostgreSQL 的 JSONB 类型提供了专门的查询操作符。

假设 `metadata` 字段包含：

```json
{
    "temperature": 0.7,
    "stream": true,
    "provider_options": {
        "timeout": 60
    }
}
```

常见操作如下。

| 操作符 | 作用 |
|---|---|
| `->` | 获取 JSON 对象中的值，保留 JSON 类型 |
| `->>` | 获取 JSON 对象中的值，转换为文本 |
| `#>` | 按路径提取 JSON 值 |
| `#>>` | 按路径提取文本值 |
| `@>` | 判断是否包含指定 JSON 结构 |
| `?` | 判断顶层键或字符串数组元素是否存在 |

例如，获取模型调用的 temperature 参数：

```sql
SELECT
    call_id,
    metadata->>'temperature' AS temperature
FROM model_calls;
```

进行数值条件筛选：

```sql
SELECT call_id, metadata
FROM model_calls
WHERE (metadata->>'temperature')::numeric >= 0.5;
```

这里假设 temperature 字段保存的是有效数值。对于外部动态数据，应在写入时验证 JSON 结构，避免类型转换失败。

使用 JSONB 包含操作符：

```sql
SELECT *
FROM model_calls
WHERE metadata @> '{"temperature": 0.7}'::jsonb;
```

判断某个配置是否存在：

```sql
SELECT *
FROM model_calls
WHERE metadata ? 'temperature';
```

修改 JSONB 中的指定字段：

```sql
UPDATE model_calls
SET metadata = jsonb_set(
    metadata,
    '{temperature}',
    '0.5'::jsonb
)
WHERE call_id = 1;
```

此外，SQL NULL、JSON 中的 null 和 JSON 键不存在并不是完全相同的概念，必要时需要分别判断。

JSONB 的索引机制将在 DB-03 中进一步介绍。（参见 [PostgreSQL 18 — JSON Functions and Operators](https://www.postgresql.org/docs/18/functions-json.html)。）

### 9.2 日期与时间查询

日期时间查询广泛应用于历史记录、任务监控、模型费用统计和工业时序数据分析。

| PostgreSQL 表达式 | 作用 |
|---|---|
| `now()` | 当前事务开始时的时间 |
| `CURRENT_DATE` | 当前日期 |
| `INTERVAL '7 days'` | 时间间隔 |
| `EXTRACT()` | 提取时间字段 |
| `DATE_TRUNC()` | 截断至指定时间粒度 |
| `AT TIME ZONE` | 时间与时区转换 |

查询最近 7 天内的模型调用：

```sql
SELECT *
FROM model_calls
WHERE created_at >= now() - INTERVAL '7 days';
```

查询指定日期范围内的数据：

```sql
SELECT *
FROM model_calls
WHERE created_at >= '2026-12-01 00:00:00+00'
  AND created_at <  '2026-12-08 00:00:00+00';
```

对于连续的时间范围，推荐使用左闭右开区间：

$$
[start,\ end)
$$

这样可以避免相邻时间区间发生重复统计，也不需要构造类似 `23:59:59.999999` 的结束时间。

按照北京时间的自然日统计模型费用：

```sql
SELECT
    DATE_TRUNC(
        'day',
        created_at AT TIME ZONE 'Asia/Shanghai'
    ) AS call_date,
    COUNT(*) AS call_count,
    SUM(cost_usd) AS total_cost
FROM model_calls
GROUP BY call_date
ORDER BY call_date;
```

对于多时区业务系统，应明确时间统计所采用的业务时区。数据库的时间存储方式与报表的自然日划分属于两个不同的问题。（参见 [PostgreSQL 18 — Date/Time Functions and Operators](https://www.postgresql.org/docs/18/functions-datetime.html)。）

### 9.3 PostgreSQL 与 MySQL 的 SQL 方言差异

| 功能 | PostgreSQL 18 | MySQL 8.4 |
|---|---|---|
| 分页 | LIMIT、OFFSET | LIMIT、OFFSET |
| 自增字段 | GENERATED AS IDENTITY | AUTO_INCREMENT |
| UPSERT | ON CONFLICT | ON DUPLICATE KEY UPDATE |
| 写入结果返回 | RETURNING | 通常需要其他方式获取 |
| 不区分大小写匹配 | ILIKE | 根据排序规则使用 LIKE 等方式 |
| 字符串聚合 | STRING_AGG | GROUP_CONCAT |
| 类型转换 | CAST、`::` | CAST、CONVERT |
| JSON 字段提取 | `->`、`->>`、路径操作符 | JSON_EXTRACT、`->`、`->>` |
| 条件聚合 | FILTER、CASE WHEN | CASE WHEN |
| FULL OUTER JOIN | 原生支持 | 无原生支持 |
| CTE、递归 CTE | 支持 | 支持 |
| 窗口函数 | 支持 | 支持 |
| 物化视图 | 原生支持 | 无通用原生物化视图 |

例如，PostgreSQL 查询 JSON 参数：

```sql
SELECT metadata->>'temperature'
FROM model_calls;
```

MySQL 中可以使用：

```sql
SELECT metadata->>'$.temperature'
FROM model_calls;
```

因此，即使使用 SQLAlchemy 等 ORM 框架，不同数据库之间的 SQL 方言、数据类型和查询能力差异也不会完全消失。

## 10. AI 全栈开发中的 SQL 工程应用

### 10.1 SQL 与后端业务接口

在 AI 全栈应用中，前端通常不会直接操作数据库，而是通过后端 API 间接执行数据库查询。

![图 11　SQL 在全栈应用数据访问链路中的位置](assets/02-sql-and-data-operations/11-fullstack-data-access.svg)

*图 11　SQL 在全栈应用数据访问链路中的位置*

常见 AI 应用功能与 SQL 技术的对应关系如下。

| 业务场景 | 主要 SQL 技术 |
|---|---|
| 获取用户历史会话 | WHERE、ORDER BY、分页 |
| 加载会话消息 | WHERE、ORDER BY |
| 知识库文档筛选 | WHERE、JOIN、JSONB |
| 获取每个 Agent 最新任务 | ROW_NUMBER、CTE |
| 模型 Token 用量统计 | SUM、GROUP BY |
| 模型调用成功率 | COUNT、FILTER、CASE WHEN |
| 模型费用趋势 | DATE_TRUNC、SUM |
| 外部系统数据同步 | UPSERT |
| 检查是否存在关联数据 | EXISTS |
| Agent 任务状态更新 | 条件 UPDATE、RETURNING |
| 工业设备运行数据分析 | LAG、窗口聚合 |

数据库擅长执行具有明确计算规则的数据筛选、关联与统计。对于精确数值计算，应该优先使用 SQL 或其他确定性计算程序，而不是让大语言模型直接计算大量原始记录。

### 10.2 参数化查询与 SQL 注入

SQL 注入（SQL Injection）是指不可信输入改变了原本预期的 SQL 语句结构，导致越权查询、数据修改或其他非预期行为。

例如，在 Python 中直接使用字符串拼接构造 SQL：

```python
sql = f"SELECT * FROM users WHERE email = '{email}'"
```

这种写法将外部输入直接作为 SQL 语法文本的一部分，存在安全风险。

正确方式是使用参数化查询（Parameterized Query），由数据库驱动或数据访问框架完成参数绑定。

以 SQLAlchemy 2.0 为例：

```python
from sqlalchemy import text

stmt = text("""
    SELECT user_id, name, email
    FROM users
    WHERE email = :email
""")

result = session.execute(
    stmt,
    {"email": email}
)
```

![字符串拼接与参数化查询对比](assets/02-sql-and-data-operations/16-parameterized-query.svg)

*字符串拼接：外部输入可能改变 SQL 语句结构。参数化查询：参数值不会被解释为新的 SQL 语法结构。*

参数化查询与预处理语句（Prepared Statement）关系密切，但不是完全相同的概念。参数化强调语句结构与数据值分离；预处理还涉及语句分析及执行计划等机制。

还需要注意，参数绑定通常用于绑定数据值，而不能直接绑定表名、列名或 ASC、DESC 等 SQL 关键字。对于动态排序字段，应在应用层使用明确的允许列表进行控制。

完整的数据访问方式及安全机制分别参见 [BE-08《数据访问与事务管理》](../03-backend/08-orm-and-migrations.md) 和 [EN-03《Web 与应用安全》](../08-engineering/03-application-security.md)。

### 10.3 事务控制语句

多条 SQL 语句有时需要共同完成一个业务操作。例如，新增会话并保存该会话的第一条消息，两项操作应作为一个整体提交。

```sql
BEGIN;

INSERT INTO conversations
    (conversation_id, user_id, title)
VALUES
    (105, 1, '新的 AI 对话');

INSERT INTO messages
    (message_id, conversation_id,
     message_no, role, content)
VALUES
    (1007, 105, 1, 'user', '你好');

COMMIT;
```

| 事务控制语句 | 作用 |
|---|---|
| BEGIN | 开始事务 |
| COMMIT | 提交事务 |
| ROLLBACK | 回滚事务 |
| SAVEPOINT | 创建事务保存点 |
| ROLLBACK TO SAVEPOINT | 回滚到指定保存点 |

本篇只要求能够使用基本事务控制语句。ACID、隔离级别、MVCC、锁机制和并发更新等数据库原理，由 [DB-04《数据库事务、并发控制与持久化》](04-transactions-and-durability.md) 负责深入介绍。

### 10.4 Text-to-SQL

Text-to-SQL 是将用户的自然语言问题转换为 SQL 查询的技术，是工业 AI、企业数据分析和智能报表中的重要应用方式。

例如，用户提出：

> 统计每个模型的调用次数、成功率以及已知调用费用，并按照费用从高到低排序。

大语言模型可以生成如下 SQL：

```sql
SELECT
    model_name,
    COUNT(*) AS total_calls,
    ROUND(
        100.0 * COUNT(*) FILTER (
            WHERE status = 'completed'
        ) / NULLIF(COUNT(*), 0),
        2
    ) AS success_rate,
    SUM(cost_usd) AS total_known_cost
FROM model_calls
GROUP BY model_name
ORDER BY total_known_cost DESC NULLS LAST;
```

| 模型 | 调用次数 | 成功率 | 已知费用 |
|---|---:|---:|---:|
| model-b | 1 | 100% | 0.004 USD |
| model-a | 3 | 66.67% | 0.003 USD |

![图 12　Text-to-SQL 的基本执行流程](assets/02-sql-and-data-operations/12-text-to-sql.svg)

*图 12　Text-to-SQL 的基本执行流程*

在实际系统中，不能直接将大语言模型生成的任意 SQL 交给拥有完整数据库权限的连接执行。

通常需要设置以下安全边界：

| 安全措施 | 主要作用 |
|---|---|
| 只读数据库角色 | 限制数据修改能力 |
| 表和字段允许列表 | 控制模型能够访问的数据范围 |
| SQL 语法树校验 | 检查语句类型、访问对象及危险结构 |
| 数据隔离 | 防止跨用户、跨租户访问 |
| 查询超时与结果限制 | 控制资源消耗 |
| 业务语义定义 | 避免错误的统计口径 |
| 日志与审计 | 追踪生成和执行的 SQL |

仅判断 SQL 是否以 SELECT 开头是不够的，限制返回记录数也不能保证查询的资源消耗始终较低。需要综合利用数据库权限、语句校验和资源控制。

Text-to-SQL 的行业应用架构参见 [IND-03《工业知识库与工业 Agent 架构》](../10-industrial-ai/03-industrial-ai-applications.md)。

### 10.5 常见 SQL 错误与工程问题

| 常见错误 | 问题原因或解决方式 |
|---|---|
| 使用 `column = NULL` | 应使用 IS NULL |
| UPDATE 或 DELETE 遗漏 WHERE | 可能影响整张数据表 |
| 分页时没有 ORDER BY | 无法保证结果顺序 |
| 排序字段不唯一 | 相同排序值可能导致分页不稳定 |
| LEFT JOIN 后错误使用 WHERE | 未匹配记录可能被过滤 |
| 对 LEFT JOIN 使用 COUNT(*) | 可能错误统计空关联记录 |
| 多张一对多表直接聚合 | 可能产生重复计数 |
| 使用 NOT IN 查询含 NULL 的结果 | 可能产生 UNKNOWN |
| WHERE 中使用聚合函数 | 应根据需求使用 HAVING 或子查询 |
| WHERE 中直接使用窗口函数 | 应使用外层查询或 CTE |
| 盲目使用 DISTINCT | 可能掩盖数据粒度或连接条件错误 |
| 直接拼接用户输入 | 存在 SQL 注入风险 |
| 无限制返回全部数据 | 增加数据库及网络传输负担 |
| 将所有 NULL 转换为 0 | 可能改变业务统计含义 |
| 时间区间边界处理不当 | 可能导致重复或遗漏统计 |
| 直接执行 LLM 生成的任意 SQL | 存在越权及资源消耗风险 |

## 11. 知识自检

### SQL 基础与数据操作

- [ ] 理解 SQL 的声明式特征及 DDL、DML、DQL、DCL、TCL 的区别
- [ ] 能够使用 CREATE、ALTER、INSERT、UPDATE、DELETE
- [ ] 理解 DELETE、TRUNCATE、DROP 的区别
- [ ] 能够使用 UPSERT 和 RETURNING

### 基础查询与聚合

- [ ] 熟练使用 WHERE、IN、BETWEEN、LIKE
- [ ] 理解 NULL 与 SQL 三值逻辑
- [ ] 熟练使用 CASE、COALESCE、DISTINCT
- [ ] 能够实现偏移量分页与游标分页
- [ ] 掌握 COUNT、SUM、AVG、GROUP BY、HAVING
- [ ] 能够使用条件聚合完成统计查询

### 复杂查询

- [ ] 理解 INNER JOIN、LEFT JOIN 等连接类型
- [ ] 理解 JOIN 记录数量及重复聚合问题
- [ ] 能够解释 ON 与 WHERE 的区别
- [ ] 能够使用子查询、EXISTS 和集合运算
- [ ] 能够使用 CTE 拆分复杂查询
- [ ] 理解普通视图与物化视图的区别

### 窗口函数与查询逻辑

- [ ] 理解 GROUP BY 与窗口函数的区别
- [ ] 掌握 OVER、PARTITION BY、ORDER BY
- [ ] 掌握 ROW_NUMBER、RANK、DENSE_RANK
- [ ] 能够实现分组 Top-K 查询
- [ ] 能够使用 LAG、LEAD 和窗口帧
- [ ] 理解 SQL 查询的逻辑处理顺序

### 工程应用

- [ ] 能够使用 PostgreSQL 查询 JSONB 与日期时间字段
- [ ] 了解 PostgreSQL 与 MySQL 的常见方言差异
- [ ] 理解参数化查询及 SQL 注入防御
- [ ] 能够使用基本事务控制语句
- [ ] 理解 Text-to-SQL 的查询及权限边界

## 参考资料

| 官方资料 | 主要内容 |
|---|---|
| [PostgreSQL 18 — The SQL Language](https://www.postgresql.org/docs/18/sql.html) | SQL 语言完整文档 |
| [PostgreSQL 18 — SQL Commands](https://www.postgresql.org/docs/18/sql-commands.html) | SQL 命令参考 |
| [PostgreSQL 18 — Queries](https://www.postgresql.org/docs/18/queries.html) | 查询、连接、分组与排序 |
| [PostgreSQL 18 — INSERT](https://www.postgresql.org/docs/18/sql-insert.html) | INSERT、UPSERT、RETURNING |
| [PostgreSQL 18 — Aggregate Functions](https://www.postgresql.org/docs/18/functions-aggregate.html) | 聚合函数 |
| [PostgreSQL 18 — WITH Queries](https://www.postgresql.org/docs/18/queries-with.html) | CTE 与递归查询 |
| [PostgreSQL 18 — Window Functions](https://www.postgresql.org/docs/18/functions-window.html) | 窗口函数 |
| [PostgreSQL 18 — JSON Functions and Operators](https://www.postgresql.org/docs/18/functions-json.html) | JSON 查询及修改 |
| [PostgreSQL 18 — Date/Time Functions](https://www.postgresql.org/docs/18/functions-datetime.html) | 日期与时间函数 |
| [MySQL 8.4 Reference Manual](https://dev.mysql.com/doc/refman/8.4/en/) | MySQL 语法与数据库方言 |
| [SQLAlchemy 2.0 Documentation](https://docs.sqlalchemy.org/en/20/) | Python 数据访问与参数绑定 |
