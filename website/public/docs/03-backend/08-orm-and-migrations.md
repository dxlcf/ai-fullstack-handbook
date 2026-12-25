---
doc_id: BE-04
read_date: null
is_read: false
mastery: null
---

# 数据访问与事务管理

| 基本信息 | 内容 |
|---|---|
| 教程 ID | BE-08 |
| 所属模块 | 03. 后端开发 |
| 学习优先级 | P0（核心） |
| 前置知识 | [BE-07《Web 服务开发》](07-fastapi.md)、[DB-02《SQL 查询与数据操作》](../02-data/02-sql-and-data-operations.md)、[DB-04《数据库事务、并发控制与持久化》](../02-data/04-transactions-and-durability.md) |
| 技术体系 | Python、SQLAlchemy 2.0、PostgreSQL、Alembic |
| 适用范围 | 后端开发、LLM 应用、RAG、Agent 开发 |
| 最后更新日期 | 2026-12-08 |

## 1. 学习目标与知识体系

在关系数据库相关教程中，我们已经学习了如何设计数据表、使用 SQL 操作数据，以及数据库如何通过事务、索引和并发控制机制保证数据访问的正确性与效率。

但是，对于后端应用而言，还需要解决一系列应用层问题：如何建立和复用数据库连接？如何将数据库记录转换为程序中的对象？如何管理一次业务操作中的多条 SQL 语句？如何在多个并发请求中安全地访问数据库？如何随着应用版本迭代更新数据库结构？

数据访问（Data Access）与事务管理（Transaction Management）就是连接应用程序和数据库系统的核心技术。

![数据访问技术在后端系统中的位置](assets/08-orm-and-migrations/be04-01-data-access-position.svg)

*图 1　数据访问技术在后端系统中的位置*

本篇主要涉及六个方面：

- 数据访问技术与对象关系映射。
- Engine、Connection、Session 及连接池。
- ORM 模型定义与数据库操作。
- 工作单元、对象状态与事务边界。
- FastAPI 集成与异步数据库访问。
- 查询性能优化与数据库版本迁移。

本篇关注应用层数据库访问机制，不重新展开关系数据库设计、SQL 语法、ACID、MVCC、事务隔离级别及索引内部原理。

## 2. 数据访问技术与对象关系映射

### 2.1 数据访问的不同方式

应用程序通常通过数据库驱动（Database Driver）与数据库服务器建立连接、发送 SQL 语句，并接收查询结果。

在数据库驱动之上，可以进一步建立不同层次的数据访问抽象。

![不同抽象层次的数据库访问方式](assets/08-orm-and-migrations/be04-02-access-abstractions.svg)

*图 2　不同抽象层次的数据库访问方式*

| 访问方式 | 基本机制 | 代表技术 | 适用场景 |
|---|---|---|---|
| 数据库驱动 | 直接建立连接、执行 SQL | psycopg、asyncpg | 底层访问、高度定制化操作 |
| 原生 SQL | 手动编写 SQL，通过访问接口执行 | SQLAlchemy `text()` | 复杂统计、数据库特有功能 |
| SQL 构建器 | 使用程序对象构建 SQL 表达式 | SQLAlchemy Core | 动态查询、批量数据处理 |
| ORM | 建立对象与关系表之间的映射 | SQLAlchemy ORM、Django ORM | 业务数据管理、常规 CRUD |

这些方式并非相互排斥。同一个后端应用完全可以使用 ORM 管理用户和会话，使用 SQL 构建器完成动态检索，使用原生 SQL 实现复杂的工业数据分析。

### 2.2 ORM 的基本原理

对象关系映射（Object-Relational Mapping，ORM）是一种将关系数据库中的数据映射为面向对象程序中的对象的技术。

| 关系数据库 | ORM |
|---|---|
| 数据表 | 映射类 |
| 数据行 | 对象实例 |
| 数据列 | 对象属性 |
| 主键 | 对象持久化身份 |
| 外键及关联关系 | 对象之间的引用或集合 |
| INSERT | 新增对象并持久化 |
| UPDATE | 修改对象并持久化 |
| DELETE | 删除持久化对象 |

例如，在 AI 对话应用中，可以使用 `Conversation` 类表示会话，使用 `Message` 类表示消息。

程序可以通过如下方式操作数据：

```python
conversation.title = "设备故障诊断"
session.commit()
```

ORM 会跟踪对象属性的变化，在适当时机生成并执行类似下面的 SQL：

```sql
UPDATE conversations
SET title = '设备故障诊断'
WHERE id = 1;
```

ORM 的价值不仅在于减少 SQL 编写工作，还在于提供对象映射、状态跟踪、关联管理和事务协调能力。

但是，ORM 并不会消除数据库本身的复杂性。对象操作最终仍然需要转换为 SQL，开发者依然需要理解查询性能、数据库约束及事务行为。

### 2.3 SQLAlchemy 的体系结构

SQLAlchemy 是 Python 生态中的数据库访问工具，主要由 SQLAlchemy Core 和 SQLAlchemy ORM 两部分组成。

![SQLAlchemy 的技术架构](assets/08-orm-and-migrations/be04-03-sqlalchemy-architecture.svg)

*图 3　SQLAlchemy 的技术架构*

| 核心组件 | 主要职责 |
|---|---|
| SQL Expression Language | 构建 SQL 表达式 |
| MetaData | 管理数据表及结构定义 |
| Mapper | 建立 Python 类与数据表的映射 |
| Session | 管理 ORM 对象、工作单元和事务 |
| Engine | 提供数据库访问及连接管理入口 |
| Dialect | 适配不同数据库及驱动的行为 |
| Connection Pool | 管理和复用数据库连接 |

SQLAlchemy ORM 建立在 Core 基础设施之上，因此使用 ORM 时仍然可以直接执行 Core 表达式或者原生 SQL。

## 3. 数据库连接与访问上下文

### 3.1 Engine、Connection 与 Session

这是理解 SQLAlchemy 运行机制最重要的一组概念。

| 对象 | 含义 | 推荐生命周期 |
|---|---|---|
| Engine | 数据库访问引擎 | 应用进程级 |
| Connection Pool | 底层连接资源池 | 随 Engine 管理 |
| Connection | 数据库连接的访问封装 | 短期使用 |
| Session | ORM 对象管理及事务上下文 | 请求级或工作单元级 |
| sessionmaker | Session 创建工厂 | 应用进程级 |
| Transaction | 一组数据库操作的事务边界 | 业务操作级 |

Engine 并不是一条具体的数据库连接，而是数据库访问基础设施的管理入口。Session 也不是数据库连接本身，而是一个具有状态的 ORM 工作上下文。

Session 通常在实际执行数据库操作时才通过 Engine 获取连接，并在事务结束时释放相应的连接资源。

![多个请求通过独立 Session 共享数据库连接池](assets/08-orm-and-migrations/be04-04-session-pool.svg)

*图 4　多个请求通过独立 Session 共享数据库连接池*

**Engine 可以长期共享，而 Session 不应在多个并发请求之间共享。**

### 3.2 初始化数据库访问环境

使用 uv 安装相关依赖：

```bash
uv add "sqlalchemy[asyncio]>=2.0,<2.1" "psycopg[binary]" alembic
```

其中，SQLAlchemy 提供数据访问抽象，psycopg 是 PostgreSQL 驱动，Alembic 用于数据库结构迁移。

创建数据库访问基础设施：

```python
import os

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

DATABASE_URL = os.environ["DATABASE_URL"]

engine = create_engine(
    DATABASE_URL,
    pool_size=5,
    max_overflow=10,
    pool_timeout=30,
    pool_pre_ping=True,
)

SessionLocal = sessionmaker(bind=engine)


class Base(DeclarativeBase):
    pass
```

数据库连接地址采用如下格式：

```text
postgresql+psycopg://user:password@localhost:5432/ai_app
```

其中：

- `postgresql` 表示数据库方言。
- `psycopg` 表示数据库驱动。
- 后续部分表示用户、密码、主机、端口及数据库名称。

实际项目应通过环境变量或安全的配置管理机制提供数据库连接信息。

`SessionLocal` 是创建 Session 的工厂，而不是 Session 实例本身。每次调用 `SessionLocal()` 都会创建新的 Session。

### 3.3 数据库连接池

建立数据库连接通常涉及网络通信、身份验证及数据库会话初始化。如果每次 API 请求都重新建立物理连接，会产生不必要的资源开销。

连接池（Connection Pool）通过复用已经建立的连接解决这一问题。

![连接池的连接复用机制](assets/08-orm-and-migrations/be04-05-pool-reuse.svg)

*图 5　连接池的连接复用机制*

SQLAlchemy 常用连接池参数如下：

| 参数 | 含义 |
|---|---|
| `pool_size` | 连接池可以长期保留的连接数量 |
| `max_overflow` | 超过基础容量后允许额外创建的连接数量 |
| `pool_timeout` | 等待连接的最长时间 |
| `pool_recycle` | 连接达到指定年龄后，在再次获取时回收 |
| `pool_pre_ping` | 获取连接时检查其有效性 |

对于普通的 QueuePool 配置，单个 Engine 的最大并发连接数为：

$$
C_{\max}=C_{\text{pool}}+C_{\text{overflow}}
$$

如果应用包含多个独立 Worker 进程，每个进程拥有独立 Engine，则应用的理论最大连接数为：

$$
C_{\text{total}}=N_{\text{worker}}\times C_{\max}
$$

**数据库连接池容量计算示例**

| Worker 进程数量 | pool_size | max_overflow | 单个 Worker 最大连接数 | 全部 Worker 最大连接数 |
|---|---|---|---|---|
| 4 | 5 | 10 | 15 | 60 |

假设每个 Worker 只有一个独立 Engine，不包含其他服务及数据库管理连接。

例如，4 个 Worker，每个连接池的 `pool_size=5`、`max_overflow=10`，理论上最多可能占用 60 条数据库连接。

连接池并不是越大越好。过大的连接池会增加数据库资源竞争，而连接池耗尽通常需要结合慢查询、长事务、资源泄漏及请求并发量进行分析。

另外，`pool_pre_ping` 只能帮助检测获取连接时的失效连接，不能保证事务执行过程中不会断开，也不能自动恢复已经失败的事务。多进程部署时，不应跨进程复用已经建立的底层数据库连接。参见 [Connection Pooling](https://docs.sqlalchemy.org/en/20/core/pooling.html)。

## 4. ORM 模型与数据库操作

### 4.1 声明式模型定义

SQLAlchemy 2.0 推荐使用 `DeclarativeBase`、`Mapped` 和 `mapped_column()` 定义 ORM 模型。

以 AI 对话系统为例，定义会话和消息两个实体。

```python
from __future__ import annotations

from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship


class Conversation(Base):
    __tablename__ = "conversations"

    id: Mapped[int] = mapped_column(primary_key=True)

    title: Mapped[str] = mapped_column(String(200))

    messages: Mapped[list[Message]] = relationship(
        back_populates="conversation",
        cascade="all, delete-orphan",
    )


class Message(Base):
    __tablename__ = "messages"

    id: Mapped[int] = mapped_column(primary_key=True)

    conversation_id: Mapped[int] = mapped_column(
        ForeignKey("conversations.id"),
        index=True,
    )

    role: Mapped[str] = mapped_column(String(20))

    content: Mapped[str] = mapped_column(Text)

    conversation: Mapped[Conversation] = relationship(
        back_populates="messages"
    )
```

这里的 `Base` 为前文定义的声明式基类。

![会话与消息的 ORM 一对多映射](assets/08-orm-and-migrations/be04-06-orm-relationships.svg)

*图 6　会话与消息的 ORM 一对多映射*

常用模型声明方式如下：

| 声明 | 作用 |
|---|---|
| `__tablename__` | 指定数据库表名 |
| `Mapped[T]` | 声明映射属性及类型 |
| `mapped_column()` | 定义数据库列 |
| `primary_key=True` | 声明主键 |
| `unique=True` | 声明唯一性约束 |
| `nullable=True` | 允许存储 NULL |
| `index=True` | 声明索引 |
| `ForeignKey()` | 声明外键约束 |
| `relationship()` | 定义 ORM 对象关联 |

`Mapped[str]` 与 `Mapped[str | None]` 还可以在未显式指定 `nullable` 时参与列可空性的推断。

需要注意，修改 Python ORM 模型不会自动修改已经存在的数据库表。实际结构变更需要通过数据库迁移完成。

### 4.2 ForeignKey 与 relationship

这两个概念容易混淆，但其职责完全不同。

`ForeignKey` 属于数据库结构定义，用于约束某一列引用另一张表中的记录。

`relationship` 属于 ORM 对象映射定义，用于描述 Python 对象之间的关联以及关联数据的加载和持久化行为。

例如：

```python
message.conversation
conversation.messages
```

开发者可以直接通过对象属性访问关联对象，而不必每次手动编写 JOIN 语句。

| 对比维度 | ForeignKey | relationship |
|---|---|---|
| 所属层次 | 数据库结构 | ORM 对象模型 |
| 主要职责 | 引用完整性约束 | 对象关联访问 |
| 是否定义数据库外键 | 是 | 否 |
| 是否提供关联对象属性 | 否 | 是 |
| 是否控制 ORM 加载策略 | 否 | 是 |

同样，ORM 的 `cascade` 与数据库外键的 `ON DELETE CASCADE` 也不是同一个机制。前者控制 ORM 对象操作的传播，后者控制数据库执行删除时的关联行为。

在本例中，`delete-orphan` 表示当消息从其所属会话的集合中解除关联时，ORM 可以将该消息作为孤立对象删除。

### 4.3 新增数据

```python
with SessionLocal.begin() as session:
    conversation = Conversation(
        title="设备故障诊断"
    )

    conversation.messages.append(
        Message(
            role="user",
            content="分析设备振动异常的原因",
        )
    )

    session.add(conversation)
    session.flush()

    conversation_id = conversation.id
```

这里不仅创建了会话，也创建了与之关联的初始消息。

SQLAlchemy 会根据对象之间的依赖关系组织 INSERT 操作，并在事务成功时统一提交。如果其中任意一项操作失败，事务可以整体回滚。

### 4.4 查询数据

SQLAlchemy 2.0 主要使用 `select()` 构建查询。

```python
from sqlalchemy import select

with SessionLocal() as session:
    conversation = session.get(Conversation, 1)

    stmt = (
        select(Conversation)
        .where(Conversation.title == "设备故障诊断")
        .order_by(Conversation.id)
        .limit(20)
    )

    conversations = session.scalars(stmt).all()
```

常用结果访问接口如下：

| 方法 | 含义 |
|---|---|
| `session.get(Model, id)` | 根据主键获取 ORM 对象 |
| `session.execute(stmt)` | 执行语句，返回 Result |
| `session.scalars(stmt)` | 获取结果第一列的标量元素 |
| `all()` | 获取全部结果 |
| `first()` | 获取第一个结果，没有则返回 None |
| `one()` | 要求结果恰好有一条 |
| `one_or_none()` | 要求结果最多有一条 |
| `mappings()` | 以映射形式访问结果行 |

其中，`first()` 并不自动为 SQL 添加 `LIMIT 1`。如果只需要数据库返回一条记录，应在查询表达式中显式使用 `.limit(1)`。

### 4.5 修改与删除数据

对于已经由 Session 管理的对象，可以直接修改其属性。

```python
with SessionLocal.begin() as session:
    conversation = session.get(Conversation, 1)

    if conversation is not None:
        conversation.title = "设备异常诊断报告"
```

删除对象：

```python
with SessionLocal.begin() as session:
    conversation = session.get(Conversation, 1)

    if conversation is not None:
        session.delete(conversation)
```

也可以通过 SQL 表达式直接执行批量更新：

```python
from sqlalchemy import update

with SessionLocal.begin() as session:
    stmt = (
        update(Message)
        .where(Message.role == "human")
        .values(role="user")
    )

    session.execute(stmt)
```

对于大规模批量操作，直接执行集合式 SQL 通常比逐个加载 ORM 对象再修改属性更加合适。不过，这类操作不能简单等同于逐对象操作，尤其需要注意 ORM 对象状态同步、级联及事件行为的区别。

### 4.6 关联查询与原生 SQL

SQLAlchemy 可以通过表达式构建 JOIN、聚合及其他复杂查询。

例如，统计每个会话包含的消息数量：

```python
from sqlalchemy import func, select

stmt = (
    select(
        Conversation.id,
        Conversation.title,
        func.count(Message.id).label("message_count"),
    )
    .outerjoin(Message)
    .group_by(
        Conversation.id,
        Conversation.title,
    )
)

with SessionLocal() as session:
    rows = session.execute(stmt).mappings().all()
```

对于更加复杂的 SQL，也可以使用 `text()`：

```python
from sqlalchemy import text

stmt = text("""
    SELECT id, role, content
    FROM messages
    WHERE conversation_id = :conversation_id
    ORDER BY id
""")

with SessionLocal() as session:
    rows = session.execute(
        stmt,
        {"conversation_id": 1},
    ).mappings().all()
```

应使用参数绑定传递外部数据，不要使用字符串拼接或 f-string 将用户输入直接嵌入 SQL。

SQL 表达式的语义及查询原理参见 [DB-02《SQL 查询与数据操作》](../02-data/02-sql-and-data-operations.md)。

## 5. Session 与事务管理

### 5.1 Session 的核心运行机制

Session 主要包含两项重要机制：身份映射（Identity Map）和工作单元（Unit of Work）。

**身份映射**用于在同一个 Session 中维护 ORM 实体的身份一致性。对于同一个已经加载且仍被持有的数据库实体，Session 通常返回同一个 Python 对象。

```python
with SessionLocal() as session:
    a = session.get(Conversation, 1)
    b = session.get(Conversation, 1)

    print(a is b)
```

假设对应记录存在且对象未失效，这里的结果为 `True`。

身份映射可以避免在同一个工作上下文中为相同数据库实体维护多个相互独立的对象，但它不是通用查询结果缓存，也不能保证对象始终反映数据库中的最新数据。

**工作单元**负责跟踪对象的新增、修改及删除，并在需要时组织数据库写入操作。

![Session 的对象跟踪与工作单元机制](assets/08-orm-and-migrations/be04-07-unit-of-work.svg)

*图 7　Session 的对象跟踪与工作单元机制*

因此，直接修改 ORM 对象属性，并不代表修改已经立即提交到数据库。对象状态变化、SQL 执行和事务提交是三个不同的阶段。

### 5.2 ORM 对象的生命周期

SQLAlchemy 中的 ORM 对象主要具有五种状态。

| 状态 | 英文名称 | 含义 |
|---|---|---|
| 临时态 | Transient | 新创建，尚未加入 Session |
| 待持久化态 | Pending | 已加入 Session，尚未完成插入 |
| 持久化态 | Persistent | 对应数据库实体，由 Session 管理 |
| 删除态 | Deleted | 删除操作已经 flush，事务尚未结束 |
| 游离态 | Detached | 具有持久化身份，但不再关联 Session |

![ORM 对象的典型状态转换](assets/08-orm-and-migrations/be04-08-object-states.svg)

*图 8　ORM 对象的典型状态转换*

对象状态可以通过 `inspect()` 进行检查：

```python
from sqlalchemy import inspect

conversation = Conversation(title="新会话")

print(inspect(conversation).transient)
```

了解这些状态，有助于理解为什么对象已经创建却尚未插入数据库，以及为什么 Session 关闭后访问某些未加载属性会产生异常。

### 5.3 flush、commit 与 rollback

| 操作 | 主要职责 |
|---|---|
| `add()` | 将对象加入 Session 管理 |
| `flush()` | 将待处理变化转换为 SQL 并发送到当前事务 |
| `commit()` | 执行必要的 flush，然后提交事务 |
| `rollback()` | 回滚当前事务 |
| `refresh()` | 重新读取数据库中当前事务可见的对象数据 |
| `expire()` | 将对象属性标记为过期，后续访问时重新加载 |
| `close()` | 结束相关事务资源并解除 ORM 对象关联 |

`flush()` 与 `commit()` 的区别尤其重要。

```python
with SessionLocal() as session:
    conversation = Conversation(title="临时会话")

    session.add(conversation)

    session.flush()

    print(conversation.id)

    session.rollback()
```

在这个例子中，执行 `flush()` 后，数据库已经执行了 INSERT，程序通常已经取得数据库生成的主键。但是事务尚未提交，执行 `rollback()` 后，本次插入会被回滚。

![对象变化、SQL 执行与事务提交的区别](assets/08-orm-and-migrations/be04-09-flush-commit.svg)

*图 9　对象变化、SQL 执行与事务提交的区别*

SQLAlchemy 默认启用 Autoflush，因此某些 ORM 查询之前可能自动执行尚未写入的对象变化。

此外，如果 flush 因数据库约束冲突等原因失败，需要执行 rollback 后才能继续正常使用相应 Session。

### 5.4 自动开启事务与上下文管理

SQLAlchemy 2.0 默认支持 Autobegin，即在 Session 需要执行相关操作时自动进入事务状态，不必每次手动执行 BEGIN。

不过，在执行完整业务操作时，推荐显式使用上下文管理器组织事务。

```python
with SessionLocal.begin() as session:
    conversation = Conversation(title="设备分析")

    session.add(conversation)

    session.flush()

    conversation_id = conversation.id
```

其基本行为是：

| 执行情况 | 处理结果 |
|---|---|
| 正常离开代码块 | 提交事务并关闭 Session |
| 发生异常 | 回滚事务并关闭 Session |

需要区分以下两种写法：

```python
with SessionLocal() as session:
    ...
```

```python
with SessionLocal.begin() as session:
    ...
```

第一种主要管理 Session 的资源生命周期，并不会因为代码块正常结束而自动提交业务修改；第二种同时管理 Session 和事务生命周期。

对于已经通过其他方式创建的 Session，也可以使用：

```python
with session.begin():
    ...
```

但应保证该 Session 尚未进入需要独立管理的外层事务。否则可能因为 Autobegin 已经开启事务而发生冲突。参见 [Session Basics](https://docs.sqlalchemy.org/en/20/orm/session_basics.html)。

### 5.5 事务边界的设计

事务边界应根据完整业务操作确定，而不是根据单个数据库函数确定。

例如，创建 AI 会话及初始消息应当属于一个事务。

```python
def create_conversation(
    session,
    title: str,
    content: str,
) -> int:
    conversation = Conversation(title=title)

    conversation.messages.append(
        Message(
            role="user",
            content=content,
        )
    )

    session.add(conversation)
    session.flush()

    return conversation.id
```

在调用方组织事务：

```python
with SessionLocal.begin() as session:
    conversation_id = create_conversation(
        session,
        title="设备诊断",
        content="分析设备异常振动",
    )
```

这里的 `create_conversation()` 只负责完成数据库操作，不自行提交事务。事务由外层调用方管理，这样能够将多个数据访问操作组合成一个完整的业务事务。

如果每个数据访问函数都自行调用 `commit()`，业务层便很难保证多个操作的整体原子性。

### 5.6 并发更新与约束冲突

多个请求同时操作相同数据时，不能仅依赖 Python 对象状态判断数据库中的实际状态。

例如，Agent 任务只能从 `pending` 状态进入 `running` 状态。可以使用带条件的原子更新，而不是先查询状态、再无条件更新。

假设 `AgentRun` 是已经定义的 ORM 模型：

```python
stmt = (
    update(AgentRun)
    .where(
        AgentRun.id == run_id,
        AgentRun.status == "pending",
    )
    .values(status="running")
    .returning(AgentRun.id)
)

with SessionLocal.begin() as session:
    claimed_id = session.execute(
        stmt
    ).scalar_one_or_none()
```

如果返回 `None`，说明不存在满足条件的记录，当前请求没有成功获得任务执行资格。

其他常见方式包括：

| 机制 | 应用场景 |
|---|---|
| 唯一约束 | 防止重复创建任务、重复业务记录 |
| 条件 UPDATE | 保证状态转换满足前置条件 |
| `SELECT FOR UPDATE` | 锁定需要进行后续读写操作的记录 |
| 版本字段 | 实现乐观并发控制 |
| Savepoint | 在事务内部建立局部回滚点 |
| 事务重试 | 处理允许重试的死锁或序列化冲突 |

数据库锁、MVCC、事务隔离及并发异常的详细机制参见 [DB-04《数据库事务、并发控制与持久化》](../02-data/04-transactions-and-durability.md)。

## 6. FastAPI 集成与异步数据库访问

### 6.1 数据库资源的生命周期

将 SQLAlchemy 集成到 FastAPI 时，首先应明确不同资源的生命周期。

| 资源 | 生命周期 |
|---|---|
| Engine | 应用进程 |
| sessionmaker | 应用进程 |
| Session | 单次请求或业务工作单元 |
| Transaction | 单次完整业务操作 |
| ORM 对象 | Session 管理期间，或显式转换后使用 |
| API 响应模型 | 独立于数据库访问上下文 |

FastAPI 可以通过依赖注入为请求创建 Session，并在使用完成后自动释放资源。

```python
from collections.abc import Iterator
from typing import Annotated

from fastapi import Depends
from sqlalchemy.orm import Session


def get_db() -> Iterator[Session]:
    with SessionLocal() as session:
        yield session


DBSession = Annotated[
    Session,
    Depends(get_db),
]
```

这里的依赖函数负责 Session 创建与清理，但不默认提交业务事务。

### 6.2 ORM 模型与 API 数据模型

ORM 模型负责持久化，Pydantic 模型负责接口数据契约。这两类模型应当保持职责分离。

```python
from pydantic import BaseModel, ConfigDict, Field


class ConversationCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)


class ConversationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
```

定义查询接口：

```python
from fastapi import FastAPI, HTTPException

app = FastAPI()


@app.get(
    "/conversations/{conversation_id}",
    response_model=ConversationResponse,
)
def get_conversation(
    conversation_id: int,
    db: DBSession,
):
    conversation = db.get(
        Conversation,
        conversation_id,
    )

    if conversation is None:
        raise HTTPException(
            status_code=404,
            detail="Conversation not found",
        )

    return ConversationResponse.model_validate(
        conversation
    )
```

定义创建接口：

```python
@app.post(
    "/conversations",
    response_model=ConversationResponse,
    status_code=201,
)
def create_conversation_endpoint(
    data: ConversationCreate,
    db: DBSession,
):
    with db.begin():
        conversation = Conversation(
            title=data.title
        )

        db.add(conversation)
        db.flush()

        response = ConversationResponse.model_validate(
            conversation
        )

    return response
```

这里在事务内部构建独立响应模型，在事务成功提交后才返回接口结果。

这种设计具有两个优势：一是避免在返回成功响应后才发现数据库提交失败，二是避免响应序列化阶段意外访问已经失效或未加载的 ORM 属性。

![FastAPI 写入接口的事务执行顺序](assets/08-orm-and-migrations/be04-10-fastapi-transaction.svg)

*图 10　FastAPI 写入接口的事务执行顺序*

FastAPI 的 `yield` 依赖还涉及 `request` 和 `function` 作用域。默认请求级依赖的清理代码可能在响应发送后执行，因此不建议依赖清理阶段隐式完成关键业务提交。相关框架机制参见 [BE-07《Web 服务开发》](07-fastapi.md) 及 [FastAPI Dependencies with yield](https://fastapi.tiangolo.com/tutorial/dependencies/dependencies-with-yield/)。

以上接口仅用于说明数据库访问机制，实际业务还需加入身份认证、资源归属检查及异常处理。

### 6.3 同步与异步数据库访问

SQLAlchemy 同时提供同步和异步数据库访问方式。

| 同步访问 | 异步访问 |
|---|---|
| `create_engine()` | `create_async_engine()` |
| `Engine` | `AsyncEngine` |
| `Session` | `AsyncSession` |
| `sessionmaker()` | `async_sessionmaker()` |
| `with` | `async with` |
| `session.execute()` | `await session.execute()` |
| `session.flush()` | `await session.flush()` |
| `session.commit()` | `await session.commit()` |

对于大量涉及 LLM API 调用、网络工具调用及数据库访问的 AI 应用，可以根据整体执行方式采用异步数据库访问。

psycopg 3 同时提供同步和异步支持。使用 `postgresql+psycopg` 方言时，SQLAlchemy 会根据 Engine 的创建方式选择相应实现；也可以使用 asyncpg 等其他异步驱动。参见 [PostgreSQL Dialect](https://docs.sqlalchemy.org/en/20/dialects/postgresql.html)。

初始化异步数据库基础设施：

```python
from sqlalchemy.ext.asyncio import (
    create_async_engine,
    async_sessionmaker,
)

async_engine = create_async_engine(
    DATABASE_URL,
    pool_size=5,
    max_overflow=10,
    pool_pre_ping=True,
)

AsyncSessionLocal = async_sessionmaker(
    async_engine,
    expire_on_commit=False,
)
```

执行异步数据库查询：

```python
async def list_conversations():
    async with AsyncSessionLocal() as session:
        stmt = (
            select(Conversation)
            .order_by(Conversation.id)
            .limit(20)
        )

        result = await session.scalars(stmt)

        return [
            ConversationResponse.model_validate(item)
            for item in result.all()
        ]
```

在 FastAPI 中，可以进一步通过异步依赖函数提供 AsyncSession：

```python
from collections.abc import AsyncIterator
from sqlalchemy.ext.asyncio import AsyncSession


async def get_async_db() -> AsyncIterator[AsyncSession]:
    async with AsyncSessionLocal() as session:
        yield session


AsyncDBSession = Annotated[
    AsyncSession,
    Depends(get_async_db),
]
```

### 6.4 AsyncSession 的并发限制

AsyncSession 虽然支持异步数据库 I/O，但它仍然是具有内部状态的事务上下文，并不意味着多个协程可以同时使用同一个 AsyncSession。

下面的方式是不合适的：

```python
async with AsyncSessionLocal() as session:
    await asyncio.gather(
        query_a(session),
        query_b(session),
    )
```

如果两个查询需要并发执行，应为每个任务提供独立 Session：

```python
async def load_conversation(conversation_id: int):
    async with AsyncSessionLocal() as session:
        obj = await session.get(
            Conversation,
            conversation_id,
        )

        if obj is None:
            return None

        return ConversationResponse.model_validate(obj)


results = await asyncio.gather(
    load_conversation(1),
    load_conversation(2),
)
```

但这意味着两个操作拥有独立的数据库事务。如果它们必须属于同一个事务，应在同一个 Session 中顺序执行，而不是为了并发而破坏事务边界。

异步 ORM 还需要特别注意隐式 I/O。例如，访问尚未加载的 `conversation.messages` 可能尝试执行数据库查询，而普通属性访问本身没有 `await`。

解决方式包括使用预加载策略、显式刷新属性，或者通过 `AsyncAttrs` 提供可等待的属性访问。

`expire_on_commit=False` 可以避免提交后已加载属性因自动过期而触发重新查询，但不会自动加载尚未加载的关联数据，也不保证数据始终是最新状态。参见 [Asynchronous I/O](https://docs.sqlalchemy.org/en/20/orm/extensions/asyncio.html)。

**异步访问主要改善等待 I/O 时的并发处理能力，并不会直接提高单条 SQL 的执行速度。**

协程调度与并发控制的基础知识参见 [BE-04《并发与异步编程》](04-concurrency.md)。

## 7. 查询性能与数据加载策略

### 7.1 N+1 查询问题

ORM 的关联访问虽然方便，但可能产生大量隐式 SQL 查询。

例如：

```python
with SessionLocal() as session:
    conversations = session.scalars(
        select(Conversation)
    ).all()

    for conversation in conversations:
        print(conversation.messages)
```

假设查询返回 N 个会话，并且每个会话的消息集合尚未加载，则第一次查询获取会话，后续每次访问消息集合又可能产生一次 SQL 查询。

查询次数约为：

$$
Q=1+N
$$

这就是典型的 N+1 查询问题。

![N+1 查询与批量预加载的对比](assets/08-orm-and-migrations/be04-11-n-plus-one.svg)

*图 11　N+1 查询与批量预加载的对比*

### 7.2 ORM 加载策略

SQLAlchemy 提供多种关联对象加载策略。

| 加载策略 | 基本机制 | 适用场景 |
|---|---|---|
| Lazy Loading | 访问属性时执行查询 | 关联对象不一定需要访问 |
| `joinedload()` | 使用 JOIN 加载关联对象 | 多对一、小规模关联 |
| `selectinload()` | 使用额外的批量 IN 查询 | 常见的一对多关联 |
| `raiseload()` | 阻止意外的关联延迟加载 | 控制隐式数据库访问 |
| `load_only()` | 仅加载指定列及必要字段 | 大字段、列表查询 |

使用 `selectinload()` 预加载消息：

```python
from sqlalchemy.orm import selectinload

stmt = (
    select(Conversation)
    .options(
        selectinload(Conversation.messages)
    )
    .limit(20)
)

with SessionLocal() as session:
    conversations = session.scalars(stmt).all()

    for conversation in conversations:
        print(conversation.messages)
```

对于规模较小的简单一对多查询，这通常只需要两次 SQL 查询：第一次加载会话，第二次批量加载关联消息。较大的关联集合可能需要分批查询。

使用 `joinedload()`：

```python
from sqlalchemy.orm import joinedload

stmt = select(Conversation).options(
    joinedload(Conversation.messages)
)

with SessionLocal() as session:
    conversations = (
        session.scalars(stmt)
        .unique()
        .all()
    )
```

对于一对多集合的 JOIN 预加载，同一个会话可能在 SQL 结果中重复出现，因此需要使用 `unique()` 对 ORM 实体去重。参见 [Relationship Loading Techniques](https://docs.sqlalchemy.org/en/20/orm/queryguide/relationships.html)。

两种预加载策略不存在绝对优劣。`joinedload()` 可以减少查询往返次数，但可能增加结果行数量；`selectinload()` 可以减少主表数据重复传输，但需要额外查询。

### 7.3 查询规模与数据传输

对于数据量较大的 AI 应用，不应该默认加载完整的 ORM 对象及其全部关联数据。

例如，会话列表页通常只需要会话 ID、标题和时间，而不需要加载所有历史消息。

可以直接查询必要字段：

```python
stmt = select(
    Conversation.id,
    Conversation.title,
).order_by(
    Conversation.id.desc()
).limit(20)
```

这种方式可以减少数据库数据传输、Python 对象构建及响应序列化开销。

对于大量记录的批处理，还可以使用分批查询、`yield_per` 或适用的流式结果接口，避免一次性将所有记录加载到内存。

需要注意，流式读取可能在读取期间持续占用数据库连接及事务资源，因此应根据处理任务的实际耗时选择读取方式。

### 7.4 数据库性能问题的定位

当 API 响应变慢时，需要区分数据库实际执行 SQL 的耗时与应用访问数据库的额外开销。

| 问题 | 常见表现 | 排查方向 |
|---|---|---|
| N+1 查询 | SQL 数量随对象数量增长 | ORM 加载策略 |
| 慢 SQL | 单次查询耗时较长 | 执行计划、索引 |
| 连接池耗尽 | 请求等待连接或连接超时 | Session 生命周期、池容量 |
| 长事务 | 连接占用时间长、锁等待 | 事务边界 |
| 数据加载过多 | 内存占用、序列化耗时高 | 字段裁剪、分页、批处理 |
| 频繁提交 | 大量小事务、网络往返增加 | 事务合并、批量操作 |
| 同步 I/O 阻塞 | 异步请求整体并发能力下降 | 驱动及调用方式 |

排查时首先应确认实际执行了哪些 SQL、执行了多少次、每条 SQL 的耗时以及连接等待时间，而不是仅凭 ORM 代码推测数据库性能。

数据库执行计划与索引优化参见 [DB-03《数据库索引与查询优化》](../02-data/03-indexes-and-query-optimization.md)，日志与指标监控参见 [EN-02《日志、监控与可观测性》](../08-engineering/02-observability.md)。

## 8. 数据库结构迁移

### 8.1 为什么需要数据库迁移

后端系统在持续开发过程中，数据库结构也需要不断演进。例如，知识库系统可能需要增加文档解析状态，Agent 系统可能需要增加任务执行耗时，LLM 应用可能需要增加 Token 消耗记录。

虽然 SQLAlchemy 提供：

```python
Base.metadata.create_all(engine)
```

但是该方法主要用于根据元数据创建缺失的数据表，不会完整地更新已经存在的数据表结构。

数据库迁移（Database Migration）通过版本化脚本记录并执行数据库结构及必要的数据变化，使数据库结构能够与应用版本协调演进。

Alembic 是 SQLAlchemy 生态中的数据库迁移工具。

### 8.2 Alembic 的工作机制

![Alembic 数据库迁移流程](assets/08-orm-and-migrations/be04-12-alembic-migration.svg)

*图 12　Alembic 数据库迁移流程*

初始化迁移环境：

```bash
uv run alembic init migrations
```

随后在迁移环境的 `env.py` 中导入 ORM 模型，使相应数据表注册到 `Base.metadata`，并配置：

```python
target_metadata = Base.metadata
```

同时配置数据库连接地址。

生成候选迁移脚本：

```bash
uv run alembic revision --autogenerate -m "add conversations"
```

检查生成的脚本后执行迁移：

```bash
uv run alembic upgrade head
```

常用命令如下：

| 命令 | 作用 |
|---|---|
| `alembic init migrations` | 初始化迁移环境 |
| `alembic revision -m "message"` | 创建空白迁移版本 |
| `alembic revision --autogenerate` | 比较结构并生成候选迁移脚本 |
| `alembic upgrade head` | 升级到最新迁移版本 |
| `alembic downgrade -1` | 回退一个迁移步骤 |
| `alembic current` | 查看数据库当前迁移版本 |
| `alembic history` | 查看迁移历史 |

### 8.3 迁移版本与迁移脚本

每个 Alembic 迁移脚本包含独立的版本标识，以及它所依赖的上一版本。

例如，为会话表新增 `summary` 字段：

```python
from alembic import op
import sqlalchemy as sa

revision = "002_add_summary"
down_revision = "001_create_conversations"


def upgrade():
    op.add_column(
        "conversations",
        sa.Column(
            "summary",
            sa.Text(),
            nullable=True,
        ),
    )


def downgrade():
    op.drop_column(
        "conversations",
        "summary",
    )
```

其中：

- `revision` 表示当前迁移版本。
- `down_revision` 表示依赖的上一版本。
- `upgrade()` 定义数据库升级操作。
- `downgrade()` 定义数据库回退操作。

Alembic 通常通过数据库中的 `alembic_version` 表记录当前迁移版本，并根据迁移脚本之间的依赖关系确定执行顺序。

需要注意，自动生成的迁移脚本只是候选结果。字段重命名、复杂约束调整及数据转换等操作可能需要人工编写或修订。参见 [Alembic Autogenerate](https://alembic.sqlalchemy.org/en/latest/autogenerate.html)。

### 8.4 生产环境中的迁移策略

数据库迁移不仅是修改表结构，还需要考虑已有数据、应用版本兼容性、锁竞争以及故障恢复。

例如，需要为已经包含大量记录的表新增一个最终不允许为 NULL 的字段，可以根据业务情况采用分阶段迁移：

| 阶段 | 操作 |
|---|---|
| 1. 扩展结构 | 新增暂时允许 NULL 的字段 |
| 2. 应用适配 | 发布能够处理新旧数据的应用 |
| 3. 数据回填 | 分批填充已有记录 |
| 4. 增加约束 | 检查数据后添加 NOT NULL 等约束 |
| 5. 清理兼容逻辑 | 移除不再需要的旧逻辑 |

这种先扩展、再收缩的方式通常称为 Expand and Contract，可以降低数据库结构与应用版本不兼容的风险。

实际生产环境还应避免让多个应用 Worker 同时执行同一数据库迁移。更合理的方式是将迁移作为独立部署步骤执行，并在迁移完成后启动或更新应用实例。

`downgrade()` 也不一定能够恢复数据。例如，删除列之后重新创建该列，并不能自动恢复已经丢失的历史值。

## 9. AI 全栈开发中的数据访问设计

### 9.1 不同 AI 应用的数据访问需求

| 应用场景 | 持久化数据 | 关键技术 |
|---|---|---|
| AI 对话系统 | 会话、消息、用户反馈 | ORM 关系、分页、事务 |
| RAG 知识库 | 文档、文本块、索引状态 | 批量写入、状态更新 |
| Agent 系统 | 任务、执行步骤、工具调用 | 事务边界、并发更新 |
| 模型调用管理 | Token、费用、响应延迟 | 聚合查询、批量记录 |
| 工业 AI 系统 | 设备、工单、诊断报告 | 关联查询、数据一致性 |
| Text-to-SQL | 企业业务数据 | 参数化查询、受限数据库访问 |

SQLAlchemy 主要用于管理结构化业务数据，并不意味着所有 AI 应用数据都应通过 ORM 进行存储和处理。

例如，文件本体可以存储在对象存储中，文本向量可以使用 pgvector 管理，高频传感器数据可以根据数据规模采用批量写入或专用存储方案。

### 9.2 LLM 与 Agent 调用中的事务边界

AI 应用与传统 CRUD 应用的重要区别之一，是业务操作经常包含耗时较长且具有不确定性的外部调用。

例如，一个设备故障诊断 Agent 可能需要读取设备信息、查询历史记录、调用大模型、执行诊断工具，最后保存诊断结果。

不合适的方式是在整个 Agent 执行过程中一直保持数据库事务。

```python
with SessionLocal.begin() as session:
    run = session.get(AgentRun, run_id)

    # 外部调用可能持续数十秒甚至更长
    result = call_llm(run.prompt)

    run.result = result
```

这种方式可能长期占用数据库连接，并在已经获取锁或执行写入时延长锁持有时间，同时增加长事务相关的数据库维护开销。

更合理的方式是将业务操作拆分为多个短事务。

![AI 应用中的长事务与短事务设计](assets/08-orm-and-migrations/be04-13-llm-transaction-boundaries.svg)

*图 13　AI 应用中的长事务与短事务设计*

对应的程序逻辑可以表示为：

```python
# 事务 A：原子获取任务执行资格
with SessionLocal.begin() as session:
    stmt = (
        update(AgentRun)
        .where(
            AgentRun.id == run_id,
            AgentRun.status == "pending",
        )
        .values(status="running")
        .returning(AgentRun.prompt)
    )

    claimed = session.execute(stmt).one_or_none()

    if claimed is None:
        raise RuntimeError("Task unavailable")

    prompt = claimed[0]


# 外部模型调用，不持有数据库事务
try:
    result = call_llm(prompt)
except Exception:
    with SessionLocal.begin() as session:
        session.execute(
            update(AgentRun)
            .where(
                AgentRun.id == run_id,
                AgentRun.status == "running",
            )
            .values(status="failed")
        )
    raise


# 事务 B：保存执行结果
with SessionLocal.begin() as session:
    stmt = (
        update(AgentRun)
        .where(
            AgentRun.id == run_id,
            AgentRun.status == "running",
        )
        .values(
            status="completed",
            result=result,
        )
        .returning(AgentRun.id)
    )

    completed = session.execute(
        stmt
    ).scalar_one_or_none()

    if completed is None:
        raise RuntimeError("Task state changed")
```

上述代码展示了短事务、原子状态转换及结果写入的基本思想。

但拆分事务也意味着整个任务不再具有单一数据库事务的原子性。例如，模型已经执行成功，但数据库结果写入失败，或者 Worker 在模型执行过程中意外退出，都可能造成任务状态不一致。

生产系统需要进一步引入任务执行标识、幂等机制、任务租约、超时恢复及持久化状态管理。如果同一个任务允许被重新领取，还需要校验具体执行尝试的标识，防止旧 Worker 覆盖新 Worker 的执行结果。这些机制将在 [BE-10《后台任务与消息队列》](10-background-jobs.md) 和 Agent 运行机制相关教程中展开。

### 9.3 数据库事务与外部系统的边界

数据库事务只能直接保证其所管理的数据操作，无法自动回滚已经发生的外部操作。

例如：

- LLM API 已经产生的调用费用。
- 已经发送的消息或邮件。
- 已经上传的对象存储文件。
- 已经执行的外部工具操作。
- 已经提交的其他系统请求。

一个 SQLAlchemy `rollback()` 无法撤销上述操作。

因此，当 AI 应用涉及数据库和外部系统之间的协作时，需要结合幂等处理、任务状态、补偿机制、事务发件箱（Transactional Outbox）等方式保证系统的整体可靠性，而不是试图通过一个数据库长事务解决所有一致性问题。

### 9.4 常见工程问题

| 常见错误 | 推荐做法 |
|---|---|
| 每个请求重新创建 Engine | 在应用进程内复用 Engine |
| 全局共享 Session 实例 | 每个请求或工作单元独立创建 |
| 每个数据库函数自行 commit | 由业务操作的外层统一组织事务 |
| 认为 flush 等同于 commit | 区分 SQL 执行和事务提交 |
| 使用 ORM 对象替代所有 API 模型 | 分离持久化模型与接口数据契约 |
| 在异步接口中直接调用阻塞式数据库方法 | 使用异步驱动或合理隔离同步操作 |
| 多个并发协程共享 AsyncSession | 每个并发工作单元独立使用 Session |
| 忽略 ORM 产生的隐式查询 | 使用合理的预加载和查询策略 |
| 在数据库事务中长时间调用 LLM | 将外部调用与短事务分离 |
| 使用 create_all 更新生产数据库 | 使用经过审查的数据库迁移脚本 |
| 直接执行模型生成的任意 SQL | 使用受限权限、语句检查及资源限制 |

对于 Text-to-SQL 场景，尤其不能将 LLM 生成的 SQL 视为可信指令。参数化查询可以保护数据参数，但不能自动保证模型生成的整条 SQL 安全。此类系统应通过只读数据库角色、访问范围限制、查询超时等机制控制执行风险。

## 10. 知识自检

![数据访问与事务管理知识体系](assets/08-orm-and-migrations/be04-14-knowledge-map.svg)

针对 AI 全栈开发岗位，建议达到以下知识掌握程度。

### BE-08 知识掌握进度

**数据访问基础**

- [ ] 能够解释原生 SQL、SQL 构建器与 ORM 的区别
- [ ] 能够解释 Engine、Connection、Session 与连接池的关系
- [ ] 能够使用 SQLAlchemy 2.0 定义 ORM 模型及关联关系

**事务管理**

- [ ] 理解 Identity Map 与 Unit of Work 的运行机制
- [ ] 能够区分 add、flush、commit、rollback 和 refresh
- [ ] 理解 ORM 对象的生命周期
- [ ] 能够根据业务操作确定合理的事务边界
- [ ] 能够处理常见数据库约束冲突与并发状态更新

**框架集成与性能**

- [ ] 能够通过 FastAPI 依赖注入管理 Session
- [ ] 能够区分 ORM 模型与 Pydantic 数据模型
- [ ] 理解 AsyncSession 的并发限制及隐式 I/O 问题
- [ ] 能够分析连接池耗尽和 N+1 查询问题
- [ ] 能够根据查询场景选择合理的加载策略

**数据库迁移与 AI 应用**

- [ ] 能够使用 Alembic 管理数据库迁移版本
- [ ] 理解生产环境数据库迁移的兼容性问题
- [ ] 能够设计 LLM 和 Agent 应用中的短事务
- [ ] 理解数据库事务无法回滚外部系统操作

对于现阶段的学习，不需要深入 SQLAlchemy 内部源码、自定义数据库方言、复杂继承映射及高级 ORM 事件系统。应重点掌握 **Session 生命周期、工作单元、事务边界、异步数据库访问、查询性能和数据库迁移**，这些是 AI 后端应用开发最常使用的数据库工程能力。

## 参考资料

| 官方资料 | 推荐阅读内容 |
|---|---|
| [SQLAlchemy Unified Tutorial](https://docs.sqlalchemy.org/en/20/tutorial/index.html) | SQLAlchemy 核心机制 |
| [ORM Quick Start](https://docs.sqlalchemy.org/en/20/orm/quickstart.html) | 声明式模型与基础操作 |
| [Session Basics](https://docs.sqlalchemy.org/en/20/orm/session_basics.html) | Session、工作单元与事务 |
| [State Management](https://docs.sqlalchemy.org/en/20/orm/session_state_management.html) | ORM 对象状态管理 |
| [Transactions and Connection Management](https://docs.sqlalchemy.org/en/20/orm/session_transaction.html) | 事务与连接管理 |
| [Connection Pooling](https://docs.sqlalchemy.org/en/20/core/pooling.html) | 数据库连接池 |
| [Relationship Loading Techniques](https://docs.sqlalchemy.org/en/20/orm/queryguide/relationships.html) | ORM 关联加载策略 |
| [Asynchronous I/O](https://docs.sqlalchemy.org/en/20/orm/extensions/asyncio.html) | 异步数据库访问 |
| [PostgreSQL Dialect](https://docs.sqlalchemy.org/en/20/dialects/postgresql.html) | PostgreSQL 方言与驱动 |
| [FastAPI Dependencies with yield](https://fastapi.tiangolo.com/tutorial/dependencies/dependencies-with-yield/) | 请求级数据库资源管理 |
| [Alembic Tutorial](https://alembic.sqlalchemy.org/en/latest/tutorial.html) | 数据库迁移基础 |
| [Alembic Autogenerate](https://alembic.sqlalchemy.org/en/latest/autogenerate.html) | 自动生成迁移脚本 |
