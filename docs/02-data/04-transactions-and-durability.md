---
doc_id: DB-13
read_date: null
is_read: false
mastery: null
---

# 数据库事务、并发控制与持久化

| 基本信息 | 内容 |
|---|---|
| 教程 ID | DB-04 |
| 永久学习记录 ID | DB-13 |
| 所属模块 | 02. 数据库与数据存储 |
| 学习优先级 | P0（核心） |
| 前置知识 | [CS-02《操作系统原理》](../01-foundations/02-operating-systems.md)、[DB-02《SQL 查询与数据操作》](02-sql-and-data-operations.md)、[DB-03《数据库索引与查询优化》](03-indexes-and-query-optimization.md) |
| 技术体系 | PostgreSQL 18、MySQL 8.4 LTS |
| 适用范围 | 后端开发、LLM 应用、RAG、Agent、工业 AI |
| 最后更新日期 | 2026-12-08 |

## 1. 数据库事务与学习目标

### 1.1 为什么需要数据库事务

在前面的教程中，我们已经学习了如何组织关系数据、使用 SQL 操作数据，以及如何通过索引提高查询效率。但是，在真实的软件系统中，仅仅能够高效地读写数据还远远不够。

例如，在一个 AI 应用平台中，用户发起一次模型调用，系统需要扣除用户账户额度、保存模型调用记录，并更新相关业务状态。如果数据库只完成额度扣除，却没有成功保存调用记录，就可能产生数据不一致问题。

类似地，当多个 Worker 同时尝试领取同一个 Agent 任务时，如果缺少正确的并发控制机制，也可能导致任务重复执行。

数据库需要解决三个核心问题：

| 核心问题 | 对应机制 |
|---|---|
| 如何保证多个数据操作作为一个整体执行？ | 事务与原子性 |
| 如何保证多个请求同时操作数据时不会产生错误？ | 隔离级别、MVCC、锁 |
| 如何保证系统崩溃后已提交的数据不会丢失？ | 日志、持久化与崩溃恢复 |

这些机制共同构成关系数据库可靠运行的基础。

### 1.2 本篇知识体系

![数据库事务、并发控制与持久化知识体系](assets/04-transactions-and-durability/00-transaction-overview.svg)

本篇重点研究单个关系数据库内部的事务机制。应用层的事务边界、SQLAlchemy Session 和连接池由 [BE-08《数据访问与事务管理》](../03-backend/08-orm-and-migrations.md) 负责介绍；跨数据库及跨服务的数据一致性由 [SYS-03《分布式系统与微服务》](../09-system-design/03-distributed-systems.md) 负责介绍。

## 2. 数据库事务与 ACID

### 2.1 什么是事务

事务（Transaction）是数据库中一个逻辑上的工作单元，由一条或多条 SQL 语句组成。

事务的核心作用是将多个具有业务关联的数据操作组织为一个整体，使这些操作能够按照统一的规则提交、回滚和参与并发控制。

例如，一次账户转账包含两个操作：

```sql
BEGIN;

UPDATE accounts
SET balance = balance - 100
WHERE id = 1;

UPDATE accounts
SET balance = balance + 100
WHERE id = 2;

COMMIT;
```

如果其中一个操作失败，应用可以回滚整个事务，而不是只保留已经成功执行的部分操作。

这里的 SQL 主要用于说明事务边界。实际转账还需要检查账户是否存在、余额是否充足，以及两条更新语句是否成功修改了对应记录。

### 2.2 ACID 四大特性

ACID 是关系数据库事务的四项核心特性。

| 特性 | 英文 | 核心含义 |
|---|---|---|
| 原子性 | Atomicity | 事务中的数据库操作作为整体生效或撤销 |
| 一致性 | Consistency | 事务执行前后应当满足数据约束与业务规则 |
| 隔离性 | Isolation | 控制并发事务之间的相互影响 |
| 持久性 | Durability | 在相应可靠性配置和故障模型下，已提交的数据能够持久保存 |

**原子性（Atomicity）**

原子性强调事务的不可分割性。例如，账户 A 扣除 100 元、账户 B 增加 100 元，两个操作必须共同生效，不能只完成其中一个。

![图 1　数据库事务的提交与回滚](assets/04-transactions-and-durability/01-atomicity.svg)

*图 1　数据库事务的提交与回滚*

需要注意，原子性只覆盖数据库事务管理范围内的操作。已经发送的邮件、已经执行的外部 API 调用、已经产生的大模型调用费用等，不能通过数据库的 `ROLLBACK` 自动撤销。PostgreSQL 序列（Sequence）已经分配的值通常也不会因为事务回滚而被收回。

**一致性（Consistency）**

一致性要求数据库从一个符合完整性规则的状态转换到另一个符合规则的状态。

例如，账户余额不能为负数、用户名不能重复、消息必须关联合法的会话、转账前后的账户资金总额保持不变。

数据库通过主键、外键、唯一约束、CHECK 约束及事务机制维护部分规则，但数据库并不知道应用程序中的全部业务逻辑。因此，一致性还依赖开发者正确设计数据模型、事务操作和并发控制策略。

ACID 中的一致性与分布式系统中的副本一致性不是同一个概念。

**隔离性（Isolation）**

隔离性控制多个并发事务之间的数据可见性及执行冲突。它需要解决的问题包括：一个事务是否能够看到其他事务尚未提交的数据、两次查询是否能够看到相同的数据版本，以及多个事务能否同时修改同一条记录。

数据库通过事务隔离级别、多版本并发控制和锁机制实现不同程度的隔离保证。

**持久性（Durability）**

持久性要求事务成功提交后，即使数据库进程崩溃或服务器异常重启，在正常持久化配置及存储设备可靠的条件下，已提交的数据仍能够恢复。

PostgreSQL 主要通过 WAL、文件同步和崩溃恢复机制实现持久性。

持久性并不意味着数据永远不会丢失。例如，磁盘物理损坏、错误删除数据或不安全的持久化配置，仍可能造成数据损失。

### 2.3 事务控制语句

| SQL 语句 | 作用 |
|---|---|
| `BEGIN` | 开启事务 |
| `COMMIT` | 提交事务 |
| `ROLLBACK` | 回滚事务 |
| `SAVEPOINT` | 创建事务保存点 |
| `ROLLBACK TO SAVEPOINT` | 回滚到指定保存点 |
| `RELEASE SAVEPOINT` | 释放保存点 |
| `SET TRANSACTION` | 设置事务属性 |

保存点（Savepoint）允许事务撤销部分操作，而不必回滚整个事务。

```sql
BEGIN;

UPDATE agent_tasks
SET status = 'running'
WHERE id = 100;

SAVEPOINT before_optional_operation;

-- 执行可选的数据操作

ROLLBACK TO SAVEPOINT before_optional_operation;

COMMIT;
```

回滚到保存点之后，保存点之前的修改仍然保留在当前事务中，并在最终提交时生效。

保存点不是独立事务。外层事务发生回滚时，保存点之前和之后尚未提交的数据库修改都可能被撤销。

### 2.4 自动提交与事务失败

即使没有显式编写 `BEGIN`，数据库中的 SQL 语句通常仍然在事务上下文中执行。

在自动提交（Autocommit）模式下，一条独立的 SQL 语句成功执行后通常会自动提交。而显式事务允许多个语句共享一个事务边界。

在 PostgreSQL 中，显式事务内部的 SQL 语句发生错误后，事务通常会进入失败状态。继续执行普通 SQL 时可能出现：

```text
SQLSTATE 25P02
current transaction is aborted
```

此时需要通过 `ROLLBACK` 结束失败事务，或者回滚到此前建立的合适保存点。

在 Python 后端中，数据库驱动和 ORM 可能自动开启事务。因此，应用层是否显式编写 `BEGIN`，并不能直接决定数据库是否存在活跃事务。

## 3. 并发事务与隔离级别

### 3.1 为什么需要并发控制

数据库通常需要同时处理多个客户端连接。不同用户、后端服务和 Worker 可以并行执行 SQL 语句。

并发执行能够提高系统吞吐量，但也可能产生数据访问冲突。

假设某个账户当前剩余额度为 100，两个并发请求分别需要扣除 10 和 20。两个请求都采用先读取余额、在应用程序中计算新余额、再写入数据库的方式。

| 执行顺序 | 事务 T1 | 事务 T2 | 已提交余额 |
|---|---|---|---:|
| 1 | 读取余额 100 | | 100 |
| 2 | | 读取余额 100 | 100 |
| 3 | 计算新余额 90 | | 100 |
| 4 | | 计算新余额 80 | 100 |
| 5 | 写入 90 并提交 | | 90 |
| 6 | | 写入 80 并提交 | 80 |

正确的结果应该是 70，但最终余额为 80，事务 T1 的扣减操作被事务 T2 覆盖。

这种问题被称为丢失更新（Lost Update）。

### 3.2 常见的并发异常

数据库并发控制主要需要处理以下几种异常。

![图 2　典型数据库并发异常](assets/04-transactions-and-durability/02-concurrency-anomalies.svg)

*图 2　典型数据库并发异常*

除此之外，还有一种比较重要的并发异常，即写偏差（Write Skew）。写偏差涉及多个记录之间的业务约束，将在后面单独介绍。

### 3.3 SQL 标准的事务隔离级别

SQL 标准定义了四种事务隔离级别（Transaction Isolation Level）。

| 隔离级别 | 脏读 | 不可重复读 | 幻读 | 序列化异常 |
|---|---|---|---|---|
| Read Uncommitted（读未提交） | 可能 | 可能 | 可能 | 可能 |
| Read Committed（读已提交） | 禁止 | 可能 | 可能 | 可能 |
| Repeatable Read（可重复读） | 禁止 | 禁止 | 可能 | 可能 |
| Serializable（可串行化） | 禁止 | 禁止 | 禁止 | 禁止 |

这张表表示 SQL 标准规定的最低隔离保证。不同数据库可以采用更严格的实现方式，因此不能仅根据隔离级别的名称推断具体行为。

### 3.4 PostgreSQL 的隔离级别

PostgreSQL 支持上述四种隔离级别名称，但实际上提供三种不同的隔离行为。

| 隔离级别 | PostgreSQL 的实现 |
|---|---|
| Read Uncommitted | 实际按照 Read Committed 执行 |
| Read Committed | 每条普通查询获得新的语句级快照 |
| Repeatable Read | 使用稳定的事务级快照，防止普通幻读 |
| Serializable | 在快照隔离基础上检测可能破坏可串行化的并发依赖 |

PostgreSQL 默认使用 `READ COMMITTED`。（参见 [PostgreSQL 18 — Transaction Isolation](https://www.postgresql.org/docs/18/transaction-iso.html)。）

查看当前事务隔离级别：

```sql
SHOW transaction_isolation;
```

开启指定隔离级别的事务：

```sql
BEGIN ISOLATION LEVEL REPEATABLE READ;

SELECT *
FROM accounts
WHERE id = 1;

COMMIT;
```

也可以开启只读事务：

```sql
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
```

只读事务限制普通持久化数据的修改，但不能替代数据库账户权限控制。

### 3.5 Read Committed

Read Committed 是 PostgreSQL 的默认隔离级别。在该级别下，一条普通 SELECT 语句读取语句开始时已经提交的数据，并能够看到当前事务此前执行的修改。

同一个事务内，不同 SQL 查询可能获得不同的快照。

例如：

| 执行顺序 | 事务 T1 | 事务 T2 |
|---|---|---|
| 1 | BEGIN | |
| 2 | 读取余额，得到 100 | |
| 3 | | 将余额更新为 80 |
| 4 | | COMMIT |
| 5 | 再次读取余额，得到 80 | |
| 6 | COMMIT | |

虽然 T1 的两次查询位于同一事务内，但是它们观察到的数据状态不同。

对于 `UPDATE`、`DELETE` 和 `SELECT FOR UPDATE` 等操作，数据库还可能等待并发事务完成，并按照 Read Committed 的规则重新检查目标记录及查询条件。因此，这些操作不能简单地等同于普通快照读。

### 3.6 Repeatable Read

Repeatable Read 为事务提供稳定的数据快照。

在 PostgreSQL 中，事务快照通常在执行第一条需要快照的非事务控制语句时建立，而不是在执行 `BEGIN` 的瞬间建立。

![图 3　Repeatable Read 下的稳定事务快照](assets/04-transactions-and-durability/03-repeatable-read.svg)

*图 3　Repeatable Read 下的稳定事务快照*

即使 T2 已经提交了更新，T1 的后续普通查询仍然能够看到原来的数据版本。

PostgreSQL 的 Repeatable Read 实际采用快照隔离（Snapshot Isolation），其保证比 SQL 标准规定的最低要求更强，不允许普通幻读。

但是，快照隔离不等于完全可串行化。如果事务尝试更新一个在自身快照建立后已经被其他事务修改并提交的目标行，还可能发生序列化失败，需要重新执行事务。

### 3.7 写偏差（Write Skew）

假设一条工业生产线拥有两台备用设备，业务规则要求至少一台设备始终保持可用。

初始状态为：

| 设备 | 可用状态 |
|---|---|
| 设备 A | 可用 |
| 设备 B | 可用 |

两个维护事务分别尝试将设备 A 和设备 B 设置为不可用，并且都先检查是否还有其他可用设备。

![图 4　快照隔离下的写偏差问题](assets/04-transactions-and-durability/04-write-skew.svg)

*图 4　快照隔离下的写偏差问题*

两个事务分别修改不同的记录，因此不会产生直接的同行写入冲突。在快照隔离下，两个事务可能同时成功提交，但最终结果违反了跨记录的业务规则。

解决写偏差的常用方式包括：

- 使用 Serializable 隔离级别，并正确处理事务重试。
- 按照统一的协议锁定参与业务判断的相关记录。
- 引入共同的资源记录，使竞争操作产生明确的锁冲突。
- 在可行时，将业务约束转换为数据库能够直接维护的完整性约束。

其核心是保护整个业务判断过程，而不仅仅是最终被修改的单条记录。

### 3.8 Serializable

Serializable（可串行化）是 SQL 标准中保证最强的隔离级别。

可串行化要求一组成功提交的并发事务，其整体执行效果等价于这些事务按照某种顺序逐个执行的结果。

需要区分：

| 概念 | 含义 |
|---|---|
| 串行执行（Serial Execution） | 事务实际上依次执行，不发生并行 |
| 可串行化（Serializability） | 允许并发执行，但整体效果等价于某种串行顺序 |

PostgreSQL 采用 SSI（Serializable Snapshot Isolation，可串行化快照隔离）机制，在快照隔离的基础上跟踪事务之间的读写依赖。

当数据库检测到可能破坏可串行化的并发依赖时，会中止相关事务，应用程序可能收到：

```text
SQLSTATE 40001
serialization_failure
```

应用需要回滚并重新执行整个事务，包括重新读取数据、重新进行业务判断以及重新执行更新操作，而不是仅仅重复最后一条 SQL。（参见 [PostgreSQL 18 — Transaction Isolation](https://www.postgresql.org/docs/18/transaction-iso.html)。）

### 3.9 如何选择事务隔离级别

| 应用场景 | 常见选择 |
|---|---|
| 普通业务查询 | Read Committed |
| 常规增删改查 | Read Committed，结合数据库约束 |
| 并发扣减账户额度 | 原子条件更新或显式加锁 |
| 多次查询需要一致的数据视图 | Repeatable Read |
| 涉及复杂的跨记录业务约束 | Serializable 或正确设计的显式锁机制 |
| 一致性报表与数据导出 | Repeatable Read，控制事务持续时间 |

隔离级别并不是越高越好，也不是越低性能就一定越好。实际选择取决于业务不变量、并发冲突程度、事务持续时间、锁等待和事务重试成本。

## 4. MVCC：多版本并发控制

### 4.1 为什么需要 MVCC

假设数据库只保存一条记录的最新版本，并且所有读写操作都通过互斥锁进行协调，那么当一个事务正在修改数据时，其他事务可能需要等待才能读取数据。

随着并发请求数量增加，大量读写操作相互阻塞，会严重影响数据库吞吐量。

MVCC（Multi-Version Concurrency Control，多版本并发控制）通过维护数据的多个版本，使不同事务能够根据自身的可见性规则读取不同版本的数据。

![图 5　MVCC 的多版本读取机制](assets/04-transactions-and-durability/05-mvcc-versions.svg)

*图 5　MVCC 的多版本读取机制*

MVCC 的核心思想是：**通过额外维护数据版本，减少读写操作之间的相互阻塞，同时根据事务可见性规则保证读取结果的正确性。**

### 4.2 PostgreSQL 的行版本机制

在 PostgreSQL 的普通堆表中，数据更新通常不是直接覆盖原来的行版本，而是创建新的元组（Tuple）版本。

例如：

```sql
UPDATE accounts
SET balance = 80
WHERE id = 1;
```

假设原来的余额为 100，更新后的数据可能同时存在两个物理行版本。

| 行版本 | id | balance | 逻辑状态 |
|---|---:|---:|---|
| V1 | 1 | 100 | 旧版本 |
| V2 | 1 | 80 | 新版本 |

不同事务根据自身快照判断哪个版本可见。

当旧版本不再被任何相关事务需要时，数据库才能够回收其存储空间。

这意味着 PostgreSQL 的逻辑记录与物理行版本之间并不总是一一对应。

### 4.3 事务 ID 与系统列

PostgreSQL 使用事务 ID（Transaction ID，XID）等信息管理事务状态和行版本可见性。

普通表中的元组包含一些由 PostgreSQL 维护的系统列。

| 系统列 | 主要作用 |
|---|---|
| `xmin` | 创建当前行版本的事务 ID |
| `xmax` | 与删除、更新或锁定当前行版本相关的事务信息 |
| `ctid` | 当前物理行版本在表中的位置 |

可以通过以下 SQL 观察部分系统列：

```sql
SELECT
    xmin,
    xmax,
    ctid,
    id,
    balance
FROM accounts;
```

假设事务 101 创建了某条记录，事务 102 更新了这条记录，则可以简化表示为：

![图 6　PostgreSQL 行版本与事务 ID（简化示意）](assets/04-transactions-and-durability/06-tuple-xid.svg)

*图 6　PostgreSQL 行版本与事务 ID（简化示意）*

实际可见性判断还需要考虑事务提交状态、快照、当前事务自身的操作以及元组内部标记等信息。

`xmax` 不为零并不一定表示记录已被成功删除，因为它还可能涉及行锁或尚未提交的事务。

`ctid` 也不能作为稳定的业务主键，因为数据更新和物理重组可能改变它。

### 4.4 数据快照（Snapshot）

快照并不是数据库在某个时刻复制出的一份完整数据，而是一组用于判断事务可见性的信息。

为了简化理解，一个 PostgreSQL MVCC 快照可以抽象为：

| 快照信息 | 含义 |
|---|---|
| `xmin` | 快照的事务 ID 下界 |
| `xmax` | 快照的事务 ID 上界 |
| `xip_list` | 快照建立时位于相关范围内、仍在运行的事务 |

数据库结合快照信息、事务提交状态及行版本信息，判断当前事务能够读取哪些版本。

例如，某个事务在快照建立时尚未提交，那么它之后产生并提交的数据，不一定对持有该快照的事务可见。

因此，MVCC 不需要为每个事务完整复制数据库，就可以提供不同的数据视图。

PostgreSQL 可以通过以下函数观察当前快照：

```sql
SELECT pg_current_snapshot();
```

### 4.5 INSERT、UPDATE 和 DELETE 的版本行为

| 操作 | PostgreSQL 中的简化行为 |
|---|---|
| INSERT | 创建新的行版本 |
| UPDATE | 创建新的行版本，并标记旧版本 |
| DELETE | 标记原行版本已被删除，但不一定立即清除物理数据 |
| SELECT | 根据事务快照和可见性规则选择可见版本 |

这种机制也解释了为什么 PostgreSQL 执行大量 UPDATE 和 DELETE 后，表文件的大小不一定立即减少。

### 4.6 MVCC 与事务隔离级别的关系

MVCC 提供了多版本数据管理机制，而事务隔离级别决定数据库如何使用这些版本。

![图 7　不同事务隔离级别的快照使用方式](assets/04-transactions-and-durability/07-snapshot-isolation.svg)

*图 7　不同事务隔离级别的快照使用方式*

| 隔离级别 | 快照及并发控制方式 |
|---|---|
| Read Committed | 每条普通查询获取新的快照 |
| Repeatable Read | 在事务中复用稳定快照 |
| Serializable | 稳定快照与额外的并发依赖检测 |

### 4.7 MVCC 与锁的关系

MVCC 可以减少读写阻塞，但并不意味着数据库完全不需要锁。

例如，两个事务同时更新同一个账户余额，数据库仍然需要协调这两个写入操作。删除表、修改表结构、维护唯一约束等操作也需要相应的锁或其他同步机制。

| 并发操作 | PostgreSQL 中的典型行为 |
|---|---|
| 普通 SELECT 与 SELECT | 通常不相互阻塞 |
| 普通 SELECT 与 UPDATE | 通常可以通过 MVCC 并发执行 |
| UPDATE 与 UPDATE 同一行 | 通常需要等待或发生事务冲突 |
| SELECT FOR UPDATE 与 UPDATE 同一行 | 可能发生锁等待 |
| 普通 SELECT 与 DROP TABLE | 可能因表级锁发生阻塞 |

因此，MVCC 主要解决数据版本管理和可见性问题，锁主要解决冲突操作之间的协调问题。两者共同构成数据库的并发控制体系。

## 5. 数据库锁与并发控制

### 5.1 锁的基本概念

数据库锁（Database Lock）是一种协调多个事务访问共享数据资源的机制。

数据库中的锁可以从不同维度进行分类。

| 分类维度 | 常见类型 |
|---|---|
| 锁定粒度 | 表级锁、页级锁、行级锁 |
| 访问权限 | 共享锁、排他锁 |
| 获取方式 | 隐式加锁、显式加锁 |
| 并发控制策略 | 悲观并发控制、乐观并发控制 |
| 应用协调机制 | Advisory Lock（咨询锁）等 |

这些分类维度并不是相互排斥的。例如，一个锁可以同时属于行级锁和排他性质的锁。

### 5.2 共享锁与排他锁

共享锁（Shared Lock，S Lock）与排他锁（Exclusive Lock，X Lock）是理解锁兼容性的基础概念。

| 已持有的锁 | 申请共享锁 | 申请排他锁 |
|---|---|---|
| 共享锁 | 兼容 | 冲突 |
| 排他锁 | 冲突 | 冲突 |

共享锁允许多个事务共同访问某个资源，排他锁则限制其他事务获取与之冲突的锁。

需要注意，这只是通用的锁模型。PostgreSQL 实际提供的表级锁和行级锁模式更加细化，不能将所有 SELECT 简单理解为获取共享行锁，也不能将所有 UPDATE 理解为锁定整张表。

### 5.3 PostgreSQL 的表级锁

PostgreSQL 提供八种常见表级锁模式。

| 锁模式 | 常见获取场景 |
|---|---|
| ACCESS SHARE | 普通 SELECT |
| ROW SHARE | SELECT FOR UPDATE、SELECT FOR SHARE |
| ROW EXCLUSIVE | INSERT、UPDATE、DELETE |
| SHARE UPDATE EXCLUSIVE | 普通 VACUUM、ANALYZE、CREATE INDEX CONCURRENTLY |
| SHARE | 普通 CREATE INDEX |
| SHARE ROW EXCLUSIVE | CREATE TRIGGER、部分 ALTER TABLE |
| EXCLUSIVE | REFRESH MATERIALIZED VIEW CONCURRENTLY |
| ACCESS EXCLUSIVE | DROP TABLE、TRUNCATE、许多 ALTER TABLE 操作 |

这些名称容易引起误解。例如，`ROW EXCLUSIVE` 虽然包含 ROW，但它仍然是一种**表级锁模式**。

不同模式之间具有不同的兼容关系。

![图 8　PostgreSQL 表级锁的冲突关系](assets/04-transactions-and-durability/08-table-lock-matrix.svg)

*图 8　PostgreSQL 表级锁的冲突关系。纵轴为申请的锁，横轴为其他事务已经持有的锁。*

例如，普通 SELECT 获取的 ACCESS SHARE 锁与 UPDATE 获取的 ROW EXCLUSIVE 表级锁并不冲突。

但是，当执行需要 ACCESS EXCLUSIVE 锁的表结构操作时，可能会阻塞普通查询，或者等待已有查询结束。（参见 [PostgreSQL 18 — Explicit Locking](https://www.postgresql.org/docs/18/explicit-locking.html)。）

这也是生产数据库中修改表结构需要谨慎安排的原因之一。

### 5.4 PostgreSQL 的行级锁

行级锁主要用于协调多个事务对同一条记录的修改或锁定访问。

PostgreSQL 提供以下四种显式行锁定模式。

| 锁模式 | 典型作用 |
|---|---|
| FOR KEY SHARE | 防止删除记录或修改相关键值 |
| FOR SHARE | 防止其他事务修改或删除记录 |
| FOR NO KEY UPDATE | 获取较弱的排他性质行锁 |
| FOR UPDATE | 获取较强的排他性质行锁 |

最常见的是 `SELECT FOR UPDATE`。

```sql
BEGIN;

SELECT id, balance
FROM accounts
WHERE id = 1
FOR UPDATE;

-- 根据读取到的余额执行业务判断

UPDATE accounts
SET balance = balance - 10
WHERE id = 1;

COMMIT;
```

事务读取账户信息时，同时锁定目标记录。其他事务如果尝试获取冲突的行级锁或修改该记录，通常需要等待当前事务完成。

但普通 SELECT 仍然可以根据 MVCC 规则读取可见版本。

### 5.5 悲观并发控制

悲观并发控制（Pessimistic Concurrency Control）假设并发冲突可能发生，因此在执行业务操作前主动锁定相关资源。

典型实现就是 `SELECT FOR UPDATE`。

![图 9　悲观并发控制中的锁等待](assets/04-transactions-and-durability/09-pessimistic-locking.svg)

*图 9　悲观并发控制中的锁等待*

悲观并发控制适用于竞争较为激烈、业务判断复杂且需要明确保护目标资源的场景。

它的缺点是可能产生锁等待、死锁和吞吐量下降。因此，应当尽可能缩短持锁时间。

### 5.6 乐观并发控制

乐观并发控制（Optimistic Concurrency Control，OCC）假设大多数操作不会发生冲突，因此不提前锁定整个业务操作，而是在最终提交修改时检测数据是否发生变化。

应用层常见的实现方式是在表中增加版本字段 `version`。

```sql
CREATE TABLE documents (
    id BIGINT PRIMARY KEY,
    content TEXT NOT NULL,
    version INTEGER NOT NULL DEFAULT 1
);
```

读取数据：

```sql
SELECT content, version
FROM documents
WHERE id = 100;
```

假设读取到的版本为 3，则更新时需要验证版本：

```sql
UPDATE documents
SET content = '更新后的内容',
    version = version + 1
WHERE id = 100
  AND version = 3
RETURNING id, version;
```

如果返回一条记录，说明版本匹配，修改成功，版本变为 4。

如果没有返回记录，则表示目标不存在或版本已经变化，需要重新读取并处理冲突。

![图 10　基于版本字段的乐观并发控制](assets/04-transactions-and-durability/10-optimistic-locking.svg)

*图 10　基于版本字段的乐观并发控制*

应用层通常将这种版本检查机制称为乐观锁，但数据库内部在真正执行 UPDATE 时仍然可能获取行级锁。

| 对比维度 | 悲观并发控制 | 乐观并发控制 |
|---|---|---|
| 核心策略 | 提前获取锁 | 更新时检测冲突 |
| 典型实现 | SELECT FOR UPDATE | version 条件更新 |
| 冲突处理 | 等待、超时或失败 | 重新读取、重试或提示冲突 |
| 适用情况 | 高竞争、复杂业务判断 | 低竞争、文档编辑、资源版本管理 |
| 主要风险 | 锁等待与死锁 | 更新失败与重复计算 |

### 5.7 使用原子 SQL 避免丢失更新

对于简单的计数器更新和额度扣减，通常没有必要先读取数据再写回计算结果。

错误的方式是：

```sql
SELECT balance
FROM accounts
WHERE id = 1;
```

在应用程序中计算：

```python
new_balance = balance - 10
```

然后将计算结果写回：

```sql
UPDATE accounts
SET balance = 90
WHERE id = 1;
```

如果其他事务在读取和写入之间修改了余额，就可能发生丢失更新。

更合理的方式是直接使用数据库中的当前值完成原子更新：

```sql
UPDATE accounts
SET balance = balance - 10
WHERE id = 1
  AND balance >= 10
RETURNING balance;
```

在 PostgreSQL 默认 Read Committed 隔离级别下，并发 UPDATE 会通过数据库内部的并发控制协调对同一行的修改，并在必要时重新检查更新条件。

如果余额不足或者目标账户不存在，就不会更新任何记录。

**示例：并发额度扣减**

![并发额度扣减对比](assets/04-transactions-and-durability/atomic-credit-deduction.svg)

初始额度为 100，假设 T1 先提交，T2 后执行最终写入。T1、T2 的扣减量分别为 10 和 20 时，错误的读取旧值后覆盖方式最终余额为 80，T1 的 10 额度扣减被覆盖；正确的原子条件更新最终余额为 70，两次扣减均成功。

原交互示例的参数范围为 T1、T2 各扣减 5 至 100，步长 5。记扣减量为 $a$ 和 $b$，错误方式结果为 $100-b$；正确方式在 $100-a\ge b$ 时为 $100-a-b$，否则 T2 更新失败，结果为 $100-a$。

对于简单的同行数值更新、库存扣减、任务状态转换等场景，应优先考虑数据库原子条件更新，而不是引入不必要的显式加锁逻辑。

### 5.8 NOWAIT 与 SKIP LOCKED

普通锁定查询遇到冲突的行锁时，可能需要等待其他事务释放锁。

PostgreSQL 提供两种特殊方式。

| 方式 | 行为 |
|---|---|
| 默认方式 | 等待冲突的行锁释放 |
| NOWAIT | 无法立即获取相关行锁时返回错误 |
| SKIP LOCKED | 跳过无法立即锁定的记录 |

例如：

```sql
SELECT *
FROM agent_tasks
WHERE id = 100
FOR UPDATE NOWAIT;
```

当目标行已经被其他事务锁定时，查询会立即失败，而不是等待该行锁释放。

而 `SKIP LOCKED` 特别适合多个 Worker 并发领取待处理任务。

```sql
SELECT id
FROM agent_tasks
WHERE status = 'pending'
ORDER BY created_at, id
LIMIT 1
FOR UPDATE SKIP LOCKED;
```

不同 Worker 可以跳过已经被其他事务锁定的任务记录，继续选择其他可用任务。

不过，SKIP LOCKED 不保证获得完整一致的数据集合，也不保证严格的先进先出顺序，因此不适合用于需要完整查询结果的普通业务场景。

## 6. 死锁与事务冲突处理

### 6.1 什么是死锁

死锁（Deadlock）是指多个事务分别持有对方需要的资源，并相互等待，导致这些事务都无法继续执行。

假设两个事务需要修改账户 A 和账户 B。

![图 11　两个事务形成循环等待](assets/04-transactions-and-durability/11-deadlock.svg)

*图 11　两个事务形成循环等待*

执行过程如下：

| 顺序 | 事务 T1 | 事务 T2 |
|---|---|---|
| 1 | 锁定账户 A | |
| 2 | | 锁定账户 B |
| 3 | 请求账户 B，等待 | |
| 4 | | 请求账户 A，等待 |

此时 T1 等待 T2 释放 B，T2 等待 T1 释放 A。

PostgreSQL 会检测数据库锁中的死锁，并选择中止其中一个事务，以打破循环等待。被中止的事务可能收到：

```text
SQLSTATE 40P01
deadlock_detected
```

### 6.2 如何减少死锁

减少死锁的重要方法是让多个事务按照一致的顺序获取锁。

例如，所有涉及两个账户的操作都按照账户 ID 从小到大的顺序加锁：

```sql
BEGIN;

SELECT id, balance
FROM accounts
WHERE id IN (1, 2)
ORDER BY id
FOR UPDATE;

-- 执行后续业务操作

COMMIT;
```

这里需要确保其他涉及这些资源的并发事务也遵循相同的加锁协议，并尽量避免在事务中改变用于确定锁顺序的字段。

其他工程方法包括缩短事务持续时间、减少不必要的锁定记录、避免事务持锁期间执行网络请求，以及为数据库操作设置合理的等待超时。

### 6.3 锁等待、死锁与序列化失败

| 问题 | 产生原因 | 典型处理方式 |
|---|---|---|
| 锁等待 | 其他事务持有冲突的锁 | 等待、超时或调整执行策略 |
| 死锁 | 多个事务形成循环等待 | 回滚失败事务并按需重试 |
| 序列化失败 | 并发执行无法满足隔离保证 | 重新执行整个事务 |
| 乐观锁冲突 | 业务版本字段已经变化 | 重新读取或提示用户解决冲突 |
| 唯一约束冲突 | 写入了重复的唯一键值 | 根据业务语义拒绝、去重或执行 UPSERT |

这几种情况不能统一理解为数据库故障，也不能采用无条件重试的方式处理。

例如，唯一约束冲突可能表示用户名已存在，这属于正常业务冲突，而不是需要持续重试的临时故障。

### 6.4 事务重试

PostgreSQL 中常见的事务相关错误码如下。

| SQLSTATE | 含义 | 处理建议 |
|---|---|---|
| 40001 | 序列化失败 | 回滚并重试整个事务 |
| 40P01 | 死锁 | 回滚并按需重试整个事务 |
| 55P03 | 无法获得锁 | 根据业务策略等待或重试 |
| 23505 | 唯一约束冲突 | 根据业务语义处理 |
| 25P02 | 当前事务已失败 | 先回滚事务 |

事务重试应该设置最大重试次数、退避时间和随机抖动。

更重要的是，事务执行期间不能随意夹杂不可重复的外部副作用。例如，在数据库事务中调用付费大模型 API，如果事务失败后完整重试，可能导致模型调用费用重复产生。

应用层的异常捕获、事务上下文管理以及重试机制，参见 [BE-08《数据访问与事务管理》](../03-backend/08-orm-and-migrations.md)。

### 6.5 Advisory Lock

PostgreSQL 还提供 Advisory Lock（咨询锁），允许应用程序使用自定义资源标识实现数据库内部的协作式互斥。

例如：

```sql
BEGIN;

SELECT pg_advisory_xact_lock(1001);

-- 执行与业务资源 1001 相关的操作

COMMIT;
```

这个锁并不自动对应某张表或某条记录，而是由应用程序定义其业务含义。

PostgreSQL 提供会话级与事务级 Advisory Lock。其中事务级咨询锁会随着事务结束自动释放。

咨询锁适用于统一协调某个业务资源、避免特定操作并行执行等场景，但只有所有相关执行者都遵循同一锁协议时才有效，不能替代唯一约束、外键约束等数据库完整性机制。

## 7. WAL 与数据库持久化

### 7.1 为什么需要日志机制

在 DB-03《数据库索引与查询优化》中，我们已经学习了数据库通过数据页和内存缓冲区管理物理数据。

当 PostgreSQL 执行 UPDATE 时，修改后的数据页可能暂时保存在 Shared Buffers（共享缓冲区）中，并未立即写入持久化存储设备。

已经被修改但尚未完成相应磁盘写入的数据页称为脏页（Dirty Page）。

如果每次事务提交时，都必须将该事务修改的所有数据页同步写入磁盘，那么数据库将面临大量分散的数据写入操作，严重影响事务处理效率。

但如果只修改内存而不提供其他持久化机制，服务器异常断电时，已经提交的数据就可能丢失。

数据库需要一种兼顾写入效率与数据可靠性的机制，这就是预写式日志。

### 7.2 WAL：预写式日志

WAL（Write-Ahead Logging，预写式日志）的核心原则是：

**在修改后的数据页被持久化之前，必须先持久化能够描述相应修改的日志记录。**

![图 12　WAL 与数据页持久化的关系（正常同步提交配置）](assets/04-transactions-and-durability/12-wal-write-ahead.svg)

*图 12　WAL 与数据页持久化的关系（正常同步提交配置）*

只要日志已经可靠保存，即使某些修改后的数据页尚未写入磁盘，数据库仍然能够在崩溃后通过日志重放恢复必要的数据修改。

WAL 的主要优势在于，数据库不必在每次事务提交时同步写入所有相关数据页，而是可以利用通常更适合顺序写入的日志完成持久化保障。（参见 [PostgreSQL 18 — Write-Ahead Logging](https://www.postgresql.org/docs/18/wal-intro.html)。）

### 7.3 WAL 与事务提交

在 PostgreSQL 正常同步提交配置下，一次普通写事务可以简化为以下过程。

1. 执行 SQL，修改内存中的数据页。
2. 生成相应的 WAL 记录。
3. 事务提交时生成提交记录。
4. 将必要的 WAL 记录同步到持久化存储。
5. 向客户端确认事务提交成功。
6. 尚未写入的脏页在后续适当时机完成写入。

实际运行过程中，WAL 生成、数据页修改、后台写入和事务执行可能相互交错。这里需要掌握的是持久化顺序，而不是将上述过程理解为每个内部操作都严格按照固定顺序执行。

数据库还可以采用 Group Commit（组提交）机制，使多个事务共享部分日志同步开销，从而提高并发写入效率。

### 7.4 LSN：日志序列号

LSN（Log Sequence Number，日志序列号）用于标识 WAL 日志流中的位置。

PostgreSQL 利用 LSN 等信息协调日志生成、数据页写入、崩溃恢复和数据库复制。

例如：

```sql
SELECT pg_current_wal_lsn();
```

返回值可能类似：

```text
0/16B3748
```

数据页也记录与其修改状态相关的 LSN 信息。恢复过程中，数据库可以据此结合 WAL 记录判断哪些修改需要重放。

对于 AI 全栈开发工程师而言，只需要理解 LSN 是日志位置标识，不需要深入 WAL 二进制记录格式和底层日志解析过程。

### 7.5 Checkpoint：检查点

随着数据库持续运行，WAL 日志会不断增长。如果每次数据库崩溃后都必须从最早的日志开始恢复，那么恢复成本将非常高。

Checkpoint（检查点）用于建立数据库崩溃恢复时可以使用的日志起始参考位置。

检查点过程中，PostgreSQL 会按照相关机制写出并同步必要的数据页，并记录恢复所需的日志位置信息。

![图 13　检查点与 WAL 恢复范围（简化示意）](assets/04-transactions-and-durability/13-checkpoint.svg)

*图 13　检查点与 WAL 恢复范围（简化示意）*

需要注意，检查点记录的位置与恢复所需的 REDO 起始位置不一定相同。

检查点也不意味着所有正在运行的事务都已经提交。数据库仍然需要结合事务状态判断数据版本的可见性。

检查点过于频繁，可能增加数据页写入和 WAL 写入开销；检查点间隔过长，则可能增加崩溃恢复所需的时间及日志存储压力。

### 7.6 Crash Recovery：崩溃恢复

当 PostgreSQL 因为进程异常、操作系统崩溃或突然断电而重新启动时，会根据检查点和 WAL 日志执行崩溃恢复。

![图 14　PostgreSQL 崩溃恢复流程](assets/04-transactions-and-durability/14-crash-recovery.svg)

*图 14　PostgreSQL 崩溃恢复流程*

假设数据库中存在两个事务。

| 事务 | 崩溃前状态 | 恢复后的逻辑结果 |
|---|---|---|
| T1 | 已提交，必要 WAL 已持久化 | 已提交的数据修改应当能够恢复 |
| T2 | 尚未提交 | 未提交的业务数据修改不能作为已提交结果出现 |

PostgreSQL 的普通堆表使用 MVCC 管理行版本，因此它不需要简单地对未提交事务逐条执行反向 SQL。未提交事务产生的元组版本可以通过事务状态和可见性机制保持不可见，并由后续清理机制处理。

### 7.7 WAL 与持久化相关参数

| PostgreSQL 参数 | 主要作用 |
|---|---|
| `wal_buffers` | WAL 缓冲区大小 |
| `wal_level` | WAL 中记录的信息级别 |
| `fsync` | 是否执行必要的持久化同步 |
| `synchronous_commit` | 事务提交时等待持久化或相应同步复制确认的方式 |
| `full_page_writes` | 防止崩溃导致部分数据页写入不完整等问题 |
| `checkpoint_timeout` | 自动检查点的时间条件 |
| `max_wal_size` | 影响自动检查点的 WAL 规模软限制 |

其中，需要重点区分 `fsync` 与 `synchronous_commit`。

当 `synchronous_commit = off` 时，在其他可靠性机制正常启用的条件下，数据库可能在 WAL 尚未持久化时提前向客户端确认事务成功。这可以降低部分事务的提交延迟，但最近已经确认成功的事务可能在异常崩溃后丢失。

关闭 `fsync` 的风险更严重，可能导致异常关闭后出现无法可靠恢复的数据损坏。（参见 [PostgreSQL 18 — Write Ahead Log Settings](https://www.postgresql.org/docs/18/runtime-config-wal.html)。）

对于用户账户、计费记录、Agent 执行状态等关键业务数据，不应单纯为了提高数据库写入速度而关闭必要的持久化保障。

### 7.8 持久化、备份与高可用

这三个概念需要明确区分。

| 机制 | 主要解决的问题 | 典型技术 |
|---|---|---|
| 事务持久化 | 数据库异常关闭后恢复已提交数据 | WAL、Redo Log |
| 数据备份 | 误删除、磁盘损坏、历史数据恢复 | pg_dump、基础备份、WAL 归档 |
| 高可用 | 数据库节点故障后的服务连续性 | 主从复制、故障切换 |

PostgreSQL 提供多种备份与恢复方式。

| 方式 | 含义 |
|---|---|
| 逻辑备份 | 使用 `pg_dump` 等工具导出数据库结构和逻辑数据 |
| 物理备份 | 使用 `pg_basebackup` 等机制保存数据库物理文件 |
| WAL 归档 | 将 WAL 文件保存到独立的归档存储 |
| PITR | Point-in-Time Recovery，结合基础备份和连续 WAL 恢复到指定历史时间点 |

数据库复制不能替代独立备份。例如，主库上的错误 DELETE 操作也可能被复制到从库。

## 8. VACUUM 与多版本数据维护

### 8.1 为什么需要 VACUUM

MVCC 通过保存多个数据版本提高并发访问效率，但也会产生一个新的问题：旧版本什么时候能够被清除？

假设同一个账户被连续更新三次。

![图 15　MVCC 旧版本的回收机制](assets/04-transactions-and-durability/15-vacuum-versions.svg)

*图 15　MVCC 旧版本的回收机制*

对于 PostgreSQL，如果旧版本已经不再被任何需要它的事务使用，则可以通过 VACUUM 机制进行清理和空间回收。

VACUUM 的主要职责包括回收不再需要的元组空间、维护可见性映射，以及防止事务 ID 回卷导致的数据可见性问题。

### 8.2 VACUUM、ANALYZE 与 Autovacuum

| 机制 | 主要作用 |
|---|---|
| VACUUM | 清理旧版本，使相应空间能够被重新利用 |
| VACUUM FULL | 重写表并回收更多物理存储空间 |
| ANALYZE | 收集数据分布统计信息，辅助查询优化器 |
| Autovacuum | 自动执行必要的 VACUUM 和 ANALYZE |
| Freeze | 维护旧事务相关信息，防止事务 ID 回卷问题 |

普通 VACUUM 通常不会显著缩小表文件，而是使空间能够被后续数据写入复用。

VACUUM FULL 需要重写表，并取得 ACCESS EXCLUSIVE 锁，因此可能长时间阻塞业务访问，不适合不加评估地在生产环境执行。

正常情况下，应当保持 Autovacuum 启用。（参见 [PostgreSQL 18 — Routine Vacuuming](https://www.postgresql.org/docs/18/routine-vacuuming.html)。）

### 8.3 长事务与表膨胀

假设某个 Agent 在开始执行时开启数据库事务，并在事务中读取了部分数据。之后，该 Agent 持续调用多个外部工具，直到几十分钟后才结束事务。

如果这个事务持有较旧的快照，数据库就可能无法及时清理仍然需要保留的旧版本。

![图 16　持有旧快照的长事务阻碍旧版本清理](assets/04-transactions-and-durability/16-long-transaction.svg)

*图 16　持有旧快照的长事务阻碍旧版本清理*

长期积累可能导致表膨胀（Table Bloat）、索引膨胀、磁盘占用增加以及查询性能下降。

这也是 AI 应用开发中需要特别避免在数据库事务内部等待大模型推理、外部工具响应和人工审批的原因之一。

关于 VACUUM 对查询性能的影响，以及 ANALYZE 和索引维护，参见 [DB-03《数据库索引与查询优化》](03-indexes-and-query-optimization.md)。

## 9. PostgreSQL 与 MySQL InnoDB 的实现差异

PostgreSQL 和 MySQL InnoDB 都支持 ACID 事务及 MVCC，但它们的历史版本组织方式、默认隔离级别、锁机制和日志系统存在明显差异。

### 9.1 MVCC 实现方式

PostgreSQL 主要通过普通堆表中的多个元组版本保存数据历史，而 InnoDB 主要通过 Undo Log（撤销日志）重建历史版本。

![图 17　PostgreSQL 与 InnoDB 的历史版本组织方式](assets/04-transactions-and-durability/17-mvcc-comparison.svg)

*图 17　PostgreSQL 与 InnoDB 的历史版本组织方式*

| 对比维度 | PostgreSQL | MySQL InnoDB |
|---|---|---|
| 历史版本 | 堆表中的旧元组版本 | 主要通过 Undo Log 重建 |
| 可见性判断 | Snapshot 与事务信息 | Read View 与事务信息 |
| 旧版本清理 | VACUUM | Purge |
| 长事务影响 | 阻碍旧元组清理 | 阻碍 Undo 历史版本清理 |

两者都通过数据版本及事务可见性实现 MVCC，只是底层组织方式不同。（参见 [InnoDB Multi-Versioning](https://dev.mysql.com/doc/refman/8.4/en/innodb-multi-versioning.html)。）

### 9.2 默认隔离级别差异

| 隔离级别 | PostgreSQL | MySQL InnoDB |
|---|---|---|
| Read Uncommitted | 按 Read Committed 实现 | 支持 |
| Read Committed | 默认 | 支持 |
| Repeatable Read | 支持 | 默认 |
| Serializable | 基于 SSI 等机制 | 基于相应的锁定机制 |

这意味着同样的应用代码，使用两种数据库的默认隔离级别时，可能得到不同的查询结果。

例如：

| 事务 A 中的普通查询 | PostgreSQL 默认配置 | MySQL 默认配置 |
|---|---|---|
| 第一次读取任务状态 | pending | pending |
| 事务 B 更新状态为 running 并提交 | | |
| A 在同一事务内再次读取 | running | pending |

在这里，假设事务 A 没有自行修改目标记录，并且两次查询均为普通非锁定查询。

MySQL InnoDB 默认的 Repeatable Read 隔离级别下，普通一致性读与锁定读可能观察到不同的数据版本，因此不能认为同一个事务中的所有 SQL 都必然读取同一份快照。（参见 [InnoDB Transaction Isolation Levels](https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html)。）

### 9.3 InnoDB 的记录锁、间隙锁与临键锁

InnoDB 的行锁与索引记录密切相关，并提供针对索引范围的加锁机制。

| 锁类型 | 英文 | 含义 |
|---|---|---|
| 记录锁 | Record Lock | 锁定索引记录 |
| 间隙锁 | Gap Lock | 限制向索引记录之间的间隙插入新记录 |
| 临键锁 | Next-Key Lock | 记录锁与其前方间隙锁的组合 |
| 意向锁 | Intention Lock | 在表级表示事务获取行级锁的意图 |

![图 18　InnoDB 不同索引锁的作用范围](assets/04-transactions-and-durability/18-innodb-index-locks.svg)

*图 18　InnoDB 不同索引锁的作用范围*

在 InnoDB 默认的 Repeatable Read 隔离级别下，范围锁定读和相关写入操作通常会利用间隙锁或临键锁，防止其他事务向相关索引区间插入数据。

对于使用完整唯一索引键值查找已存在记录的操作，通常只需要锁定目标索引记录。

Read Committed 隔离级别通常不会对普通索引搜索和扫描使用间隙锁，但外键检查和重复键检查等情况除外。（参见 [InnoDB Locking](https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html)。）

工程上需要注意：InnoDB 的索引设计不仅影响查询性能，还可能影响 SQL 的加锁范围。

### 9.4 日志系统差异

MySQL InnoDB 和 MySQL Server 层具有多种不同的日志。

| 日志 | 所属层次 | 主要作用 |
|---|---|---|
| Redo Log | InnoDB | 持久化数据修改信息，支持崩溃恢复 |
| Undo Log | InnoDB | 支持事务回滚和 MVCC 历史版本读取 |
| Binary Log（Binlog） | MySQL Server | 记录数据库变更，支持复制和时间点恢复 |
| Slow Query Log | MySQL Server | 记录慢查询，辅助性能分析 |

PostgreSQL 的 WAL 同时承担崩溃恢复、物理复制等职责，并可结合基础备份支持时间点恢复。

因此，PostgreSQL WAL 与 MySQL Redo Log 的主要功能存在相似之处，但并不能完全等同；Binlog 也不能简单替代 InnoDB Redo Log。

### 9.5 DDL 事务行为差异

PostgreSQL 支持将大多数常规 DDL 操作纳入事务并回滚。

例如：

```sql
BEGIN;

CREATE TABLE demo (
    id BIGINT PRIMARY KEY
);

ROLLBACK;
```

回滚之后，`demo` 表不会被保留。

但 PostgreSQL 也存在不允许放在普通事务块内执行的命令，例如 `CREATE DATABASE` 和 `CREATE INDEX CONCURRENTLY`。

MySQL 中很多 DDL 语句会引发隐式提交，例如 CREATE TABLE、ALTER TABLE 和 DROP TABLE。

MySQL 支持原子 DDL（Atomic DDL），但原子 DDL 不等于支持将任意 DDL 与业务 DML 放在同一事务中统一回滚。

### 9.6 PostgreSQL 与 MySQL 对比总结

| 比较维度 | PostgreSQL | MySQL InnoDB |
|---|---|---|
| 默认隔离级别 | Read Committed | Repeatable Read |
| MVCC 版本组织 | 堆表多版本 | Undo 版本链 |
| 可见性机制 | Snapshot | Read View |
| 并发锁定 | 表级锁、行级锁等 | 记录锁、间隙锁、临键锁等 |
| 可串行化机制 | SSI | 相应的锁定机制 |
| 崩溃恢复日志 | WAL | Redo Log |
| 回滚与历史版本 | 事务状态、行版本等 | Undo Log |
| 旧版本清理 | VACUUM | Purge |
| 常规 DDL 回滚 | 大多数支持 | 多数 DDL 隐式提交 |

对于 AI 全栈开发岗位，重点掌握一套主力数据库的事务机制，再理解其他数据库的关键实现差异即可，不需要分别学习两套完整的数据库理论。

## 10. 数据库事务诊断与维护

### 10.1 查看当前事务与等待状态

PostgreSQL 提供 `pg_stat_activity` 系统视图，用于查看当前数据库会话、执行状态、事务开始时间、等待事件及 SQL 语句等信息。

```sql
SELECT
    pid,
    usename,
    state,
    xact_start,
    now() - xact_start AS transaction_age,
    wait_event_type,
    wait_event,
    query
FROM pg_stat_activity
WHERE xact_start IS NOT NULL
ORDER BY xact_start;
```

重点关注以下字段。

| 字段 | 含义 |
|---|---|
| pid | 后端进程 ID |
| state | 当前会话状态 |
| xact_start | 当前事务的开始时间 |
| wait_event_type | 等待事件类型 |
| wait_event | 具体等待事件 |
| query | 当前或最近执行的 SQL |

常见会话状态包括：

| 状态 | 含义 |
|---|---|
| active | 正在执行查询 |
| idle | 等待客户端发出下一条命令 |
| idle in transaction | 事务尚未结束，但没有正在执行的 SQL |
| idle in transaction (aborted) | 事务已失败，仍等待客户端处理 |

其中，`idle in transaction` 特别值得关注，因为应用可能已经停止使用数据库，却仍然保持事务打开，持有锁或影响旧版本清理。

### 10.2 查看事务阻塞关系

使用 `pg_blocking_pids()` 可以查看阻塞某个会话的其他数据库进程。

```sql
SELECT
    pid,
    pg_blocking_pids(pid) AS blocking_pids,
    wait_event_type,
    wait_event,
    query
FROM pg_stat_activity
WHERE cardinality(pg_blocking_pids(pid)) > 0;
```

也可以查看数据库锁信息：

```sql
SELECT
    pid,
    locktype,
    relation::regclass AS relation,
    mode,
    granted
FROM pg_locks
ORDER BY granted, pid;
```

其中 `granted = false` 表示相关锁请求尚未获得批准。

需要注意，锁等待不一定直接表现为 `pg_locks` 中的普通行锁记录。例如，事务等待其他行修改完成时，可能表现为对相关事务 ID 的等待。因此，诊断阻塞关系时应结合多个系统视图与等待事件。

### 10.3 查看旧版本积累情况

```sql
SELECT
    relname,
    n_live_tup,
    n_dead_tup,
    last_vacuum,
    last_autovacuum
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC;
```

其中：

| 字段 | 含义 |
|---|---|
| n_live_tup | 估算的存活元组数量 |
| n_dead_tup | 估算的死亡元组数量 |
| last_vacuum | 最近一次手动普通 VACUUM 时间 |
| last_autovacuum | 最近一次自动 VACUUM 时间 |

这些统计信息可以用于初步发现旧版本积累问题，但死亡元组数量是估算值，不能直接等同于表膨胀的精确大小。

### 10.4 设置合理的事务超时

PostgreSQL 提供多种超时控制参数。

| 参数 | 作用 |
|---|---|
| `statement_timeout` | 限制单条语句的执行时间 |
| `lock_timeout` | 限制每次获取锁的等待时间 |
| `idle_in_transaction_session_timeout` | 限制事务内部空闲时间 |
| `transaction_timeout` | 限制相关会话中的事务持续时间 |

例如，在当前事务中设置锁等待时间：

```sql
BEGIN;

SET LOCAL lock_timeout = '2s';

SELECT *
FROM accounts
WHERE id = 1
FOR UPDATE;

COMMIT;
```

超时参数应当根据实际业务延迟要求设置。对于需要长时间执行的迁移、数据导出等操作，应采用与普通在线业务不同的超时策略。

### 10.5 常见事务问题的诊断思路

| 问题现象 | 优先排查方向 |
|---|---|
| SQL 查询长时间无响应 | 等待事件、锁阻塞、执行计划 |
| 多个更新请求相互阻塞 | 热点记录、持锁时间、事务范围 |
| 频繁出现死锁 | 不一致的加锁顺序、多资源访问 |
| 偶尔出现序列化失败 | 隔离级别、并发竞争、重试逻辑 |
| 表占用空间持续增长 | 长事务、Autovacuum、旧版本积累 |
| 数据库磁盘空间异常增长 | 表和索引膨胀、WAL 保留、归档状态 |
| 数据库提交延迟较高 | 存储 I/O、WAL 同步、同步复制配置 |

诊断数据库性能问题时，需要先区分查询计算耗时、磁盘 I/O 耗时和锁等待耗时，而不是遇到慢 SQL 就直接增加索引。

## 11. AI 全栈开发中的事务设计

### 11.1 AI 对话系统

AI 对话系统通常需要保存用户消息、模型回复、会话状态和模型调用记录。

大模型调用可能持续数秒甚至数分钟，因此不适合将完整的模型生成过程放入一个持续开启的数据库事务中。

![图 19　AI 对话系统的短事务设计](assets/04-transactions-and-durability/19-chat-short-transactions.svg)

*图 19　AI 对话系统的短事务设计*

如果模型调用失败，则通过新的事务记录错误状态，而不是试图利用数据库事务回滚已经发生的外部模型调用。

### 11.2 模型调用额度扣减

对于 AI 应用的额度管理，账户扣减和本地计费记录的创建应当具有原子性。

例如，在 `accounts` 和 `billing_records` 已经建立的情况下，可以利用 PostgreSQL 的数据修改 CTE，将扣减余额和创建记录组织为一条原子执行的 SQL。

```sql
WITH deducted AS (
    UPDATE accounts
    SET credits = credits - 10
    WHERE id = 42
      AND credits >= 10
    RETURNING id
)
INSERT INTO billing_records (
    account_id,
    request_id,
    amount
)
SELECT
    id,
    'request-001',
    10
FROM deducted
RETURNING account_id, request_id;
```

该操作只有在余额扣减成功的情况下才会创建计费记录。

实际系统还应当为 `request_id` 建立适当的唯一约束，例如按账户与请求 ID 组成复合唯一约束。如果重复请求导致计费记录插入发生唯一约束冲突，整条语句的修改也会回滚。

需要注意，不应在此处随意增加 `ON CONFLICT DO NOTHING`，否则可能出现计费记录没有插入，但账户额度已经再次被扣减的问题。

此外，如果模型调用是否成功、实际 Token 消耗等信息只能在外部调用结束后获知，则还需要设计额度预留、结算、释放及幂等处理机制。

### 11.3 Agent 任务领取

假设 `agent_tasks` 表保存待执行任务，多个 Worker 同时从数据库中获取任务。

简单的先查询再更新方式可能导致多个 Worker 同时获取同一个任务。

对于已知任务 ID 的情况，可以使用条件更新：

```sql
UPDATE agent_tasks
SET status = 'running'
WHERE id = 100
  AND status = 'pending'
RETURNING id;
```

如果任务更新成功，则当前 Worker 获得本次任务执行资格；如果没有返回记录，则表示任务不存在或已经不处于待执行状态。

对于多个 Worker 从一批待执行任务中选择任务的场景，可以结合 `FOR UPDATE SKIP LOCKED`：

```sql
BEGIN;

WITH candidate AS (
    SELECT id
    FROM agent_tasks
    WHERE status = 'pending'
    ORDER BY created_at, id
    LIMIT 1
    FOR UPDATE SKIP LOCKED
)
UPDATE agent_tasks AS t
SET status = 'running',
    started_at = now()
FROM candidate
WHERE t.id = candidate.id
RETURNING t.id, t.status;

COMMIT;
```

事务提交后，Worker 再执行实际的模型推理、工具调用和业务操作。

这个例子仅解决任务领取过程中的数据库并发竞争。对于 Worker 崩溃、任务超时、重新领取以及旧 Worker 覆盖新执行结果等问题，还需要任务租约、执行尝试标识、幂等控制和状态恢复机制。

相关知识由 [BE-10《后台任务与消息队列》](../03-backend/10-background-jobs.md) 和 [AG-04《状态、检查点与记忆》](../07-agent/04-state-and-memory.md) 负责介绍。

### 11.4 RAG 知识库索引更新

在 RAG 系统中，一个文档入库任务可能包含文档上传、解析、切分、Embedding 计算和向量索引写入等多个阶段。

如果在开始解析文档时就开启数据库事务，并一直等待 Embedding 计算完成再提交，将产生不必要的长事务。

更合理的方式是通过短事务维护任务和文档状态，将耗时计算放在数据库事务之外。

![图 20　RAG 文档索引的分阶段持久化](assets/04-transactions-and-durability/20-rag-index-updates.svg)

*图 20　RAG 文档索引的分阶段持久化*

当关系数据和向量数据都存储在同一个 PostgreSQL 数据库中时，可以利用数据库本地事务，原子地保存相关数据并切换文档可用状态。

如果系统采用独立的向量数据库、对象存储或外部搜索引擎，则 PostgreSQL 的本地事务无法直接保证这些系统之间的原子性，需要额外的状态管理、失败补偿或可靠事件投递机制。

### 11.5 工业 AI 与资产管理

在工业资产管理系统中，并发控制通常涉及资产版本、设备状态、参数配置、资源分配以及工艺任务管理。

例如：

| 应用场景 | 适用机制 |
|---|---|
| 多个用户同时修改数字孪生资产 | 乐观版本控制 |
| 多个任务竞争同一设备资源 | 条件更新或悲观锁 |
| 设备维护中的跨记录约束 | Serializable 或统一资源加锁 |
| 创建资产及其关联属性 | 原子事务 |
| 批量导入资产数据 | 分批事务 |
| 保存 Agent 任务检查点 | 短事务与执行版本检查 |
| 数据分析与一致性报告 | Repeatable Read 只读事务 |

例如，对于数字孪生资产的并发编辑，可以为资产增加版本字段，并通过条件更新防止旧版本覆盖新版本。

```sql
UPDATE assets
SET metadata = '{"name": "工业机器人"}'::jsonb,
    version = version + 1,
    updated_at = now()
WHERE id = 1001
  AND version = 5
RETURNING id, version;
```

如果两个用户同时基于版本 5 编辑同一个资产，只有一个用户能够成功完成该版本的更新，另一个用户需要重新读取并处理版本冲突。

这里的数据库事务只能保证数据库中的逻辑状态正确，不能自动保证物理设备已经完成相应操作。工业控制命令仍然需要独立的执行确认、安全校验和故障处理机制。

### 11.6 数据库事务设计原则

| 工程原则 | 说明 |
|---|---|
| 优先使用数据库约束 | 使用主键、唯一约束、外键等保证基本数据完整性 |
| 优先使用原子 SQL | 简单状态更新和计数器修改不必拆分为多条操作 |
| 保持事务简短 | 减少锁等待、快照滞留和旧版本积累 |
| 正确选择隔离级别 | 根据业务正确性要求，而不是盲目使用最高隔离级别 |
| 统一加锁顺序 | 降低多资源操作中的死锁概率 |
| 正确处理并发冲突 | 区分业务冲突与可重试的数据库错误 |
| 避免长时间外部调用 | 不在持锁事务中等待 LLM、工具或人工审批 |
| 考虑幂等性 | 防止请求重试产生重复写入和重复副作用 |
| 保留持久化保障 | 不能单纯为追求性能牺牲关键业务数据可靠性 |

## 12. 核心概念辨析与知识自检

### 12.1 容易混淆的核心概念

| 概念 A | 概念 B | 核心区别 |
|---|---|---|
| 原子性 | 隔离性 | 前者保证操作整体性，后者约束并发影响 |
| ACID 一致性 | 分布式一致性 | 前者关注数据规则，后者主要关注分布式数据状态 |
| MVCC | 锁 | 前者管理版本与可见性，后者协调冲突访问 |
| 快照 | 备份 | 快照用于判断数据可见性，备份用于数据恢复 |
| Repeatable Read | Serializable | 稳定快照不一定能够防止所有序列化异常 |
| 悲观锁 | 乐观锁 | 提前协调冲突与更新时检测冲突 |
| 锁等待 | 死锁 | 普通等待可能自行结束，死锁存在循环等待 |
| WAL | Undo Log | WAL 主要记录可用于重放的修改，Undo 主要支持回滚及历史版本读取 |
| Checkpoint | COMMIT | 前者服务于持久化与恢复，后者表示事务提交 |
| VACUUM | DELETE | 前者维护和清理旧版本，后者执行逻辑数据删除 |
| 持久化 | 高可用 | 前者保障数据可靠保存，后者保障服务连续性 |
| 本地事务 | 分布式事务 | 前者局限于数据库事务边界，后者涉及多个独立参与者 |

### 12.2 本篇知识体系

![数据库事务、并发控制与持久化知识体系总结](assets/04-transactions-and-durability/21-knowledge-summary.svg)

### 12.3 知识掌握进度

#### 事务基础

- [ ] 理解 ACID 四大特性的含义及边界
- [ ] 理解 BEGIN、COMMIT、ROLLBACK 和 SAVEPOINT
- [ ] 理解自动提交与事务失败状态

#### 事务隔离

- [ ] 能够解释脏读、不可重复读、幻读和丢失更新
- [ ] 理解 SQL 标准的四种隔离级别
- [ ] 理解 PostgreSQL 的实际隔离行为
- [ ] 能够解释写偏差及 Serializable 的作用

#### MVCC

- [ ] 理解 PostgreSQL 的多版本数据组织方式
- [ ] 理解事务 ID、行版本和数据快照的关系
- [ ] 理解 MVCC 为什么可以减少读写阻塞
- [ ] 理解 VACUUM 与长事务之间的关系

#### 锁与并发控制

- [ ] 理解共享锁、排他锁、表级锁与行级锁
- [ ] 能够使用 SELECT FOR UPDATE
- [ ] 理解悲观并发控制与乐观并发控制
- [ ] 能够使用原子条件更新避免丢失更新
- [ ] 理解 NOWAIT 和 SKIP LOCKED
- [ ] 能够分析死锁及事务重试问题

#### 持久化

- [ ] 理解 WAL 预写式日志原则
- [ ] 理解 Checkpoint 与崩溃恢复
- [ ] 能够区分 fsync 与 synchronous_commit
- [ ] 理解持久化、备份和高可用之间的区别

#### 数据库实现差异与工程应用

- [ ] 理解 PostgreSQL 与 MySQL 的 MVCC 实现差异
- [ ] 理解 InnoDB 的记录锁、间隙锁及临键锁
- [ ] 能够诊断数据库锁等待与长事务
- [ ] 能够设计 AI 应用中的短事务
- [ ] 能够正确处理 Agent 任务领取及计费并发问题

## 参考资料

**PostgreSQL 官方文档**

| 资料 | 主要内容 |
|---|---|
| [Concurrency Control](https://www.postgresql.org/docs/18/mvcc.html) | 并发控制与 MVCC |
| [Transaction Isolation](https://www.postgresql.org/docs/18/transaction-iso.html) | 事务隔离级别与 SSI |
| [Explicit Locking](https://www.postgresql.org/docs/18/explicit-locking.html) | 表级锁、行级锁、死锁及咨询锁 |
| [Serialization Failure Handling](https://www.postgresql.org/docs/18/mvcc-serialization-failure-handling.html) | 序列化失败与重试 |
| [System Columns](https://www.postgresql.org/docs/18/ddl-system-columns.html) | xmin、xmax、ctid |
| [Write-Ahead Logging](https://www.postgresql.org/docs/18/wal-intro.html) | WAL 的基本原理 |
| [WAL Configuration](https://www.postgresql.org/docs/18/wal-configuration.html) | WAL 与检查点配置 |
| [Write Ahead Log Settings](https://www.postgresql.org/docs/18/runtime-config-wal.html) | 日志及持久化参数 |
| [Routine Vacuuming](https://www.postgresql.org/docs/18/routine-vacuuming.html) | VACUUM、Autovacuum 与事务 ID 回卷 |
| [Monitoring Database Activity](https://www.postgresql.org/docs/18/monitoring-stats.html) | 数据库事务、活动与等待事件监控 |
| [Backup and Restore](https://www.postgresql.org/docs/18/backup.html) | 数据库备份与恢复 |

**MySQL 官方文档**

| 资料 | 主要内容 |
|---|---|
| [InnoDB Multi-Versioning](https://dev.mysql.com/doc/refman/8.4/en/innodb-multi-versioning.html) | InnoDB 多版本机制 |
| [Transaction Isolation Levels](https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html) | InnoDB 隔离级别 |
| [InnoDB Locking](https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html) | 记录锁、间隙锁、临键锁 |
| [Redo Log](https://dev.mysql.com/doc/refman/8.4/en/innodb-redo-log.html) | 重做日志 |
| [Undo Logs](https://dev.mysql.com/doc/refman/8.4/en/innodb-undo-logs.html) | 撤销日志 |
| [The Binary Log](https://dev.mysql.com/doc/refman/8.4/en/binary-log.html) | Binlog |
| [Atomic DDL](https://dev.mysql.com/doc/refman/8.4/en/atomic-ddl.html) | 原子 DDL |

**经典技术资料**

- Martin Kleppmann, *Designing Data-Intensive Applications*，数据密集型应用系统设计。
- H. Berenson et al., [A Critique of ANSI SQL Isolation Levels](https://doi.org/10.1145/223784.223785), SIGMOD 1995.
- D. R. K. Ports and K. Grittner, [Serializable Snapshot Isolation in PostgreSQL](https://arxiv.org/abs/1208.4179), VLDB 2012.
