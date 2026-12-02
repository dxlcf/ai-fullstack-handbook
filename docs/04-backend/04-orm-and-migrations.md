---
read_date: null
is_read: false
mastery: null
---

# SQLAlchemy 与数据库访问

- **教程 ID：** BE-04
- **学习优先级：** P0（核心）
- **前置知识：** [BE-03《FastAPI 与 Web 服务》](./03-fastapi.md)、[DB-02《PostgreSQL 与数据库原理》](../03-data/02-postgresql.md)
- **适用版本：** SQLAlchemy 2.0 系列、Pydantic 2.x

## 1. 学习目标与适用范围

在 AI 全栈应用中，后端服务需要将用户信息、历史对话、知识库文档、Agent 执行状态、模型调用记录等数据持久化到数据库。SQLAlchemy 是 Python 生态中常用的数据库访问工具，也是 FastAPI 与 PostgreSQL 组合开发的重要组成部分。

本篇教程重点掌握以下知识：

- SQLAlchemy 的基本架构与 ORM 映射。
- Engine、Session、连接池及其生命周期。
- 数据库的增删改查与关联查询。
- 事务管理及 FastAPI 中的数据库访问。
- 异步数据库访问与 Alembic 数据库迁移。
- 数据库访问中的常见性能问题和工程规范。

本篇不重复介绍 SQL 语法、索引、ACID、MVCC 和事务隔离级别等数据库原理，而是关注 Python 后端如何正确、高效地访问关系数据库。

## 2. SQLAlchemy 基本原理

### 2.1 什么是 ORM

ORM（Object-Relational Mapping，对象关系映射）是一种将编程语言中的对象与关系数据库中的数据建立映射关系的技术。

传统数据库访问方式需要编写 SQL 语句、执行查询，并手动将查询结果转换为 Python 对象。ORM 则允许开发者通过操作 Python 对象完成许多常见的数据库操作。

| 关系数据库 | Python ORM |
|---|---|
| 数据表（Table） | 模型类（Model Class） |
| 数据行（Row） | 对象实例（Instance） |
| 数据列（Column） | 对象属性（Attribute） |
| 外键关系 | 对象关联关系 |
| INSERT | 添加对象 |
| SELECT | 查询对象 |
| UPDATE | 修改对象属性 |
| DELETE | 删除对象 |

例如，创建一个 `User` 对象并通过 SQLAlchemy 将其保存到数据库，SQLAlchemy 会在适当时机生成并执行对应的 `INSERT` 语句。

ORM 可以减少重复代码，提高业务逻辑的可维护性，但它并没有消除 SQL。开发者仍然需要理解实际执行的 SQL、查询成本和事务行为。

### 2.2 SQLAlchemy 的体系结构

SQLAlchemy 不仅是 ORM 框架，也提供了较底层的 SQL 构建和执行能力，主要分为 SQLAlchemy Core 和 SQLAlchemy ORM 两部分。

![SQLAlchemy 的分层架构与数据库访问关系](assets/04-orm-and-migrations/01-sqlalchemy-architecture.svg)

*图 1　SQLAlchemy 的分层架构与数据库访问关系*

| 组件 | 主要职责 |
|---|---|
| ORM | 对象映射、对象状态跟踪、关联关系管理 |
| Core | SQL 表达式构建、SQL 编译和执行 |
| Engine | 管理数据库连接相关的基础设施 |
| Dialect | 适配不同数据库及驱动的语法和行为 |
| Connection Pool | 管理和复用数据库连接 |
| Driver | 实际与数据库服务器进行通信 |

ORM 建立在 Core 提供的基础设施之上，两种方式可以在同一个应用中配合使用。参见 [SQLAlchemy Unified Tutorial](https://docs.sqlalchemy.org/en/20/tutorial/index.html)。

对于 AI 全栈开发，普通业务数据的增删改查适合使用 ORM，复杂统计分析、大规模批量操作等场景则可以根据需要使用 Core 或原生 SQL。

## 3. Engine、Connection 与 Session

这是 SQLAlchemy 中最重要的一组概念，也是后端开发面试的常见考点。

### 3.1 核心组件

| 组件 | 含义 | 生命周期建议 |
|---|---|---|
| `Engine` | 数据库访问引擎，持有连接池和数据库方言等基础设施 | 每个应用进程长期复用 |
| `Connection` | 对数据库连接的封装，负责执行 SQL | 按需获取、及时释放 |
| `Session` | ORM 对象管理和事务操作的入口 | 每个请求或工作单元独立创建 |
| `sessionmaker` | 用于创建 Session 的工厂 | 长期复用 |
| `Base` | 声明式 ORM 模型的基类 | 全局定义 |

Engine 并不是一条具体的数据库连接，Session 也不是数据库连接本身。Session 通常在实际需要访问数据库时，通过 Engine 获取连接，并在事务结束或 Session 关闭时释放相关资源。

### 3.2 初始化数据库访问环境

安装 SQLAlchemy 和 PostgreSQL 驱动 psycopg：

```bash
pip install "sqlalchemy>=2.0,<2.1" "psycopg[binary]"
```

建立数据库访问基础设施：

```python
import os

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

DATABASE_URL = os.environ["DATABASE_URL"]

engine = create_engine(
    DATABASE_URL,
    pool_size=5,
    max_overflow=10,
    pool_pre_ping=True
)

SessionLocal = sessionmaker(bind=engine)


class Base(DeclarativeBase):
    pass
```

其中，`DATABASE_URL` 对应的格式为：

```text
postgresql+psycopg://user:password@localhost:5432/ai_app
```

数据库密码等敏感配置应通过环境变量或专用配置管理机制注入，而不是直接写入源代码。

`SessionLocal()` 每次调用都会创建一个新的 Session，但这些 Session 可以通过同一个 Engine 复用底层数据库连接。

### 3.3 Session 的运行机制

Session 不仅负责执行查询，还包含两个重要机制：

**身份映射（Identity Map）：** 在同一个 Session 中，同一个数据库主键对应的 ORM 实体通常由同一个 Python 对象表示。这有助于维持对象状态的一致性，但不意味着 Session 是通用查询缓存。

**工作单元（Unit of Work）：** Session 跟踪对象的新增、修改和删除，并在适当时机将这些变化转换为 SQL 语句发送给数据库。

![Session 的对象变更跟踪与事务提交机制](assets/04-orm-and-migrations/02-session-unit-of-work.svg)

*图 2　Session 的对象变更跟踪与事务提交机制*

因此，修改一个 ORM 对象的属性，并不意味着数据库立即完成了更新。

## 4. ORM 模型与关系映射

### 4.1 定义 ORM 模型

SQLAlchemy 2.0 推荐使用 `Mapped` 和 `mapped_column` 定义具有类型注解的 ORM 模型。

以 AI 对话系统中的用户和会话为例：

```python
from __future__ import annotations

from sqlalchemy import String, ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)

    email: Mapped[str] = mapped_column(
        String(255), unique=True
    )

    conversations: Mapped[list[Conversation]] = relationship(
        back_populates="user"
    )


class Conversation(Base):
    __tablename__ = "conversations"

    id: Mapped[int] = mapped_column(primary_key=True)

    title: Mapped[str] = mapped_column(String(200))

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"), index=True
    )

    user: Mapped[User] = relationship(
        back_populates="conversations"
    )
```

常用配置包括：

| 配置 | 作用 |
|---|---|
| `__tablename__` | 指定数据库表名 |
| `Mapped[T]` | 声明 ORM 映射属性及其类型 |
| `mapped_column()` | 定义数据库列 |
| `primary_key=True` | 设置主键 |
| `unique=True` | 设置唯一性约束 |
| `nullable=True` | 允许 NULL |
| `index=True` | 创建索引 |
| `ForeignKey()` | 定义外键约束 |
| `relationship()` | 定义 ORM 对象之间的关联 |

### 4.2 ForeignKey 与 relationship 的区别

`ForeignKey` 负责定义数据库层面的引用关系，`relationship` 负责定义 Python 对象层面的关联访问。

例如：

```python
conversation.user
user.conversations
```

通过 `relationship`，开发者可以直接访问关联对象，而不必每次手动编写 JOIN 查询。

![数据库外键与 ORM 一对多关系映射](assets/04-orm-and-migrations/03-orm-relationships.svg)

*图 3　数据库外键与 ORM 一对多关系映射*

ORM 中常见的关系类型包括一对一（One-to-One）、一对多（One-to-Many）和多对多（Many-to-Many）。其中多对多通常需要借助中间关联表。

还需要注意，ORM 的级联操作（Cascade）与数据库外键的 `ON DELETE CASCADE` 属于不同层次的机制，不能混为一谈。参见 [SQLAlchemy Cascades](https://docs.sqlalchemy.org/en/20/orm/cascades.html)。

## 5. CRUD 与数据库查询

CRUD 分别代表 Create、Read、Update、Delete，即数据的增删改查。

SQLAlchemy 2.0 推荐使用 `select()` 和 `Session.execute()`、`Session.scalars()` 等接口，而不是以旧版 `session.query()` 作为主要查询方式。

### 5.1 新增数据

```python
with SessionLocal.begin() as session:
    user = User(email="alice@example.com")
    session.add(user)

    session.flush()
    user_id = user.id
```

`SessionLocal.begin()` 会创建 Session 并管理事务，代码块正常结束时提交，发生异常时回滚，最后关闭 Session。

### 5.2 查询数据

```python
from sqlalchemy import select

with SessionLocal() as session:
    # 根据主键查询
    user = session.get(User, 1)

    # 根据条件查询
    stmt = select(User).where(
        User.email == "alice@example.com"
    )

    user = session.scalars(stmt).one_or_none()

    # 分页查询
    stmt = (
        select(User)
        .order_by(User.id)
        .offset(0)
        .limit(20)
    )

    users = session.scalars(stmt).all()
```

常见查询接口：

| 方法 | 作用 |
|---|---|
| `get()` | 根据主键获取对象 |
| `execute()` | 执行 SQL 表达式，返回 Result |
| `scalars()` | 提取结果中的第一列元素，例如 ORM 对象 |
| `all()` | 获取所有结果 |
| `first()` | 获取第一个结果，没有则返回 None |
| `one()` | 要求结果恰好有一条 |
| `one_or_none()` | 要求结果最多有一条 |

### 5.3 修改与删除数据

```python
# 修改数据
with SessionLocal.begin() as session:
    user = session.get(User, 1)

    if user is not None:
        user.email = "new@example.com"


# 删除数据
with SessionLocal.begin() as session:
    conversation = session.get(Conversation, 1)

    if conversation is not None:
        session.delete(conversation)
```

SQLAlchemy 会跟踪对象属性变化，并在 flush 时生成相应 SQL。

### 5.4 JOIN 与聚合查询

```python
from sqlalchemy import select, func

stmt = (
    select(
        User.email,
        func.count(Conversation.id).label("total")
    )
    .outerjoin(Conversation, Conversation.user_id == User.id)
    .group_by(User.id, User.email)
)

with SessionLocal() as session:
    rows = session.execute(stmt).all()
```

SQLAlchemy 支持 JOIN、聚合函数、子查询、CTE、窗口函数等 SQL 表达式。相关 SQL 原理参见 [DB-01《关系数据库与 SQL》](../03-data/01-relational-model-and-sql.md)。

### 5.5 执行原生 SQL

对于复杂工业数据分析、统计查询等场景，也可以直接执行原生 SQL。

```python
from sqlalchemy import text

stmt = text("""
    SELECT id, email
    FROM users
    WHERE id = :user_id
""")

with SessionLocal() as session:
    result = session.execute(
        stmt, {"user_id": 1}
    ).mappings().all()
```

应使用参数化查询，不要通过字符串拼接或 f-string 将外部输入直接拼入 SQL。

## 6. Session 与事务管理

### 6.1 常用事务操作

| 方法 | 作用 |
|---|---|
| `add()` | 将对象加入 Session 管理 |
| `flush()` | 将待处理的对象变化同步到当前数据库事务 |
| `commit()` | 先执行必要的 flush，再提交事务 |
| `rollback()` | 回滚当前未提交的事务 |
| `refresh()` | 从当前事务可见的数据中重新加载对象属性 |
| `close()` | 释放 Session 持有的事务和连接资源 |

**flush 与 commit 的区别尤其重要。**

`flush()` 可以让 INSERT 语句真正执行，并获取数据库生成的主键，但此时事务尚未提交，仍然可以回滚。

`commit()` 则完成事务提交，使修改按照数据库的事务语义正式生效。

SQLAlchemy 默认启用 Autoflush（自动刷新），因此某些查询操作之前也可能自动执行待处理的写入语句。如果 flush 失败，应先执行 rollback，再继续使用该 Session。参见 [Session Basics](https://docs.sqlalchemy.org/en/20/orm/session_basics.html)。

### 6.2 ORM 对象的生命周期

![ORM 对象的典型状态转换](assets/04-orm-and-migrations/04-orm-object-states.svg)

*图 4　ORM 对象的典型状态转换（省略部分回滚与重新关联路径）*

理解这些状态有助于分析对象为什么尚未写入数据库，以及为什么在 Session 关闭后访问未加载的属性可能报错。

### 6.3 如何确定事务边界

一个事务应尽量对应一个完整的业务操作，而不是一条独立的 SQL 语句。

例如，在 AI 对话系统中，同时创建会话及其初始消息时，应当将两项数据库写入放在同一个事务中。如果消息写入失败，会话创建也应回滚。

推荐使用上下文管理器管理事务：

```python
with SessionLocal.begin() as session:
    session.add(object_a)
    session.add(object_b)

    # 两项操作属于同一个事务
```

对于 AI 应用，尤其要避免在数据库事务中等待耗时的大模型调用。

![LLM 应用中的数据库事务边界设计](assets/04-orm-and-migrations/05-llm-transaction-boundaries.svg)

*图 5　LLM 应用中的数据库事务边界设计*

通常应先读取必要数据并结束事务，再调用 LLM，最后通过新的短事务保存结果。如果业务要求跨阶段的数据一致性，则需要结合版本检查、幂等机制和任务状态管理，而不是简单依赖长事务。

## 7. FastAPI 与 SQLAlchemy 集成

### 7.1 通过依赖注入管理 Session

FastAPI 可以通过带有 `yield` 的依赖函数管理 Session 的生命周期。

```python
from collections.abc import Iterator
from typing import Annotated

from fastapi import FastAPI, Depends, HTTPException
from sqlalchemy.orm import Session

app = FastAPI()


def get_db() -> Iterator[Session]:
    with SessionLocal() as session:
        yield session


DBSession = Annotated[Session, Depends(get_db)]
```

在 API 接口中使用数据库依赖：

```python
@app.get("/users/{user_id}")
def get_user(user_id: int, db: DBSession):
    user = db.get(User, user_id)

    if user is None:
        raise HTTPException(404, "User not found")

    return {"id": user.id, "email": user.email}
```

FastAPI 负责创建和清理请求所需的 Session，业务代码负责确定事务边界。对于写入操作，应在返回成功响应之前完成必要的事务提交。参见 [FastAPI Dependencies with yield](https://fastapi.tiangolo.com/tutorial/dependencies/dependencies-with-yield/)。

### 7.2 ORM 模型与 Pydantic 模型

在实际项目中，应区分数据库模型和 API 数据模型。

| 对比维度 | SQLAlchemy Model | Pydantic Model |
|---|---|---|
| 主要职责 | 数据库持久化 | 数据验证与序列化 |
| 对应对象 | 数据表 | API 数据契约 |
| 字段内容 | 数据库存储字段 | 对外输入、输出字段 |
| 是否管理事务 | 通过 Session 管理 | 否 |

Pydantic 2.x 可以通过 `from_attributes=True` 从 ORM 对象属性中读取数据。

```python
from pydantic import BaseModel, ConfigDict


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
```

转换 ORM 对象：

```python
response = UserResponse.model_validate(user)
```

分离两种模型有助于避免将密码哈希、内部配置、权限字段等不应该公开的数据返回给客户端。

Pydantic 的详细机制参见 [BE-02《Pydantic 与数据验证》](./02-pydantic.md)。

## 8. 异步数据库访问

AI 全栈应用通常包含大量网络 I/O，例如调用大模型 API、访问数据库和请求外部工具，因此异步数据库访问是值得掌握的知识。

SQLAlchemy 提供 `AsyncEngine` 和 `AsyncSession` 支持异步访问。

### 8.1 同步与异步接口对比

| 同步接口 | 异步接口 |
|---|---|
| `create_engine()` | `create_async_engine()` |
| `Session` | `AsyncSession` |
| `sessionmaker()` | `async_sessionmaker()` |
| `with` | `async with` |
| `session.execute()` | `await session.execute()` |
| `session.commit()` | `await session.commit()` |

### 8.2 异步访问示例

安装异步 PostgreSQL 驱动：

```bash
pip install asyncpg
```

初始化异步数据库访问环境：

```python
import os

from sqlalchemy.ext.asyncio import (
    create_async_engine,
    async_sessionmaker
)

async_engine = create_async_engine(
    os.environ["ASYNC_DATABASE_URL"],
    pool_pre_ping=True
)

AsyncSessionLocal = async_sessionmaker(
    async_engine,
    expire_on_commit=False
)
```

异步数据库连接地址格式：

```text
postgresql+asyncpg://user:password@localhost:5432/ai_app
```

执行异步查询：

```python
from sqlalchemy import select


async def get_users():
    async with AsyncSessionLocal() as session:
        stmt = select(User)
        result = await session.scalars(stmt)

        return result.all()
```

在 FastAPI 中，可以将 `AsyncSession` 通过异步依赖函数注入 `async def` 接口。

需要注意：

- 异步数据库访问需要支持异步 I/O 的数据库驱动。
- 不应在 `async def` 中直接执行阻塞式数据库操作。
- 多个并发任务不能共享同一个 AsyncSession。
- 应避免访问 ORM 属性时隐式触发数据库 I/O。
- 异步可以提高 I/O 密集型应用的并发处理能力，但不会直接加快单条 SQL 的执行速度。

异步场景中通常设置 `expire_on_commit=False`，避免提交后读取已加载属性时触发隐式 I/O，但仍需注意数据可能不是数据库中的最新状态。参见 [Asynchronous I/O](https://docs.sqlalchemy.org/en/20/orm/extensions/asyncio.html)。

## 9. 数据库连接池

连接池（Connection Pool）用于复用数据库连接，避免每次请求都重新建立 TCP 连接并完成数据库认证。

SQLAlchemy 在常规 PostgreSQL 同步连接配置下使用 QueuePool，异步 Engine 则使用相应的异步适配连接池。

常用连接池配置：

| 参数 | 含义 |
|---|---|
| `pool_size` | 连接池可长期保留的连接数量上限 |
| `max_overflow` | 超出基础容量后允许创建的额外连接数 |
| `pool_timeout` | 等待可用连接的超时时间 |
| `pool_recycle` | 连接达到指定使用时间后，在再次取出时进行回收 |
| `pool_pre_ping` | 获取连接时检查连接是否仍然有效 |

例如，`pool_size=5`、`max_overflow=10` 表示在常规配置下，单个连接池最多允许同时使用 15 条连接。

需要避免以下问题：

- 每次 API 请求都重新创建 Engine。
- Session 使用完毕后没有关闭。
- 长事务长期占用连接。
- 多个工作进程的连接池容量之和超过数据库承载能力。

连接池可以改善连接管理效率，但无法解决慢 SQL、锁竞争和数据库资源不足等问题。`pool_pre_ping` 也不能自动恢复执行到一半的失败事务。参见 [Connection Pooling](https://docs.sqlalchemy.org/en/20/core/pooling.html)。

## 10. 关联查询与 N+1 问题

### 10.1 什么是 N+1 问题

假设需要查询 100 个用户及其历史会话：

```python
users = session.scalars(select(User)).all()

for user in users:
    print(user.conversations)
```

如果 `conversations` 尚未加载，且采用默认的延迟加载策略，那么第一次查询获取所有用户，之后访问每个用户的会话时又可能执行一次查询。

![典型 N+1 查询与批量预加载的对比](assets/04-orm-and-migrations/06-n-plus-one.svg)

*图 6　典型 N+1 查询与批量预加载的对比（示意查询次数）*

### 10.2 常见加载策略

| 加载策略 | 原理 | 适用场景 |
|---|---|---|
| Lazy Loading | 访问关联属性时再查询 | 不一定需要关联数据 |
| `joinedload()` | 通过 JOIN 预加载关联数据 | 多对一、小规模关联 |
| `selectinload()` | 通过 IN 等方式批量查询关联数据 | 常见的一对多关系 |
| `raiseload()` | 阻止意外的延迟关联加载 | 控制隐式查询 |

使用 `selectinload()` 解决上述问题：

```python
from sqlalchemy.orm import selectinload

stmt = select(User).options(
    selectinload(User.conversations)
)

users = session.scalars(stmt).all()
```

`selectinload()` 通常可以显著减少逐对象查询，但数据量较大时可能分批执行关联查询。`joinedload()` 则需要注意结果行膨胀，并在加载集合关系时使用 `unique()` 对 ORM 结果去重。参见 [Relationship Loading Techniques](https://docs.sqlalchemy.org/en/20/orm/queryguide/relationships.html)。

## 11. Alembic 与数据库迁移

### 11.1 为什么需要数据库迁移

随着系统迭代，数据库结构也会不断变化。例如：

- 为用户表增加角色字段。
- 为知识库表增加文档解析状态。
- 为 Agent 任务表增加执行耗时。
- 为模型调用记录增加 Token 消耗字段。

`Base.metadata.create_all(engine)` 可以创建尚不存在的数据表，但不能作为已有数据库的完整结构迁移机制。

Alembic 是 SQLAlchemy 生态中的数据库迁移工具，用于记录、管理和执行数据库结构的版本变化。

### 11.2 数据库迁移流程

![Alembic 数据库迁移工作流程](assets/04-orm-and-migrations/07-alembic-migration.svg)

*图 7　Alembic 数据库迁移工作流程*

### 11.3 常用命令

```bash
pip install alembic

# 初始化迁移环境
alembic init migrations
```

初始化后，需要配置数据库连接地址，并在 `env.py` 中导入相关 ORM 模型，将 `Base.metadata` 设置为 `target_metadata`。

随后可以使用以下命令：

| 命令 | 作用 |
|---|---|
| `alembic revision --autogenerate -m "add users"` | 自动生成候选迁移脚本 |
| `alembic upgrade head` | 迁移到最新版本 |
| `alembic downgrade -1` | 回退一个迁移版本 |
| `alembic current` | 查看当前数据库迁移版本 |
| `alembic history` | 查看迁移历史 |

Alembic 的自动生成能力并不是完全可靠的。例如，它通常无法自动识别字段重命名的真实意图，可能将其识别为删除旧列和新增列。

因此，迁移脚本必须经过人工检查。生产环境中的迁移还需要考虑已有数据、锁表风险、应用版本兼容性和备份。执行 downgrade 也不保证能够恢复已经删除的数据。参见 [Alembic Tutorial](https://alembic.sqlalchemy.org/en/latest/tutorial.html) 和 [Alembic Autogenerate](https://alembic.sqlalchemy.org/en/latest/autogenerate.html)。

## 12. AI 全栈开发中的工程应用

SQLAlchemy 在 AI 系统中主要负责结构化业务数据的持久化。

| 应用场景 | 典型数据 | 关键知识 |
|---|---|---|
| AI 对话系统 | 用户、会话、消息 | ORM 关系、CRUD |
| RAG 知识库 | 文档、文本块、索引状态 | 模型设计、批量写入 |
| Agent 系统 | 任务、工具调用、执行记录 | 事务、状态更新 |
| LLM 调用管理 | Token、费用、延迟 | 聚合查询 |
| 多租户 AI 平台 | 用户、组织、资源归属 | 查询权限、数据隔离 |
| 工业 AI 系统 | 设备、工单、诊断报告 | 关联查询、数据一致性 |
| Text-to-SQL | 生产数据、质量数据 | 原生 SQL、安全执行 |

实际开发中，应特别关注以下工程问题。

| 常见错误 | 正确做法 |
|---|---|
| 全局共享一个 Session | 按请求或工作单元创建 Session |
| 在异步接口中执行同步数据库 I/O | 使用异步驱动，或合理隔离同步操作 |
| 每次写入都单独 commit | 根据完整业务操作确定事务边界 |
| 在事务中等待 LLM 响应 | 尽量拆分为短事务 |
| 将所有数据加载到内存 | 使用分页、批量查询或流式读取 |
| ORM 关联产生大量隐式查询 | 使用合理的预加载策略 |
| 直接执行 LLM 生成的任意 SQL | 使用只读权限、语句限制、超时和结果数量限制 |
| 修改模型后直接操作生产表 | 使用经过审核的 Alembic 迁移 |

对于高频工业传感器数据的大规模写入，不宜逐条创建 ORM 对象。应根据数据规模考虑批量 INSERT、PostgreSQL COPY 或更合适的数据存储方案。

ORM 是业务数据访问的一种抽象工具，而不是所有数据库操作的最优方案。

## 13. 知识自检

针对 AI 全栈开发、AI 后端开发及 Agent 开发岗位，建议达到以下掌握程度。

### BE-04 知识掌握进度

**基础概念**

- [ ] 能够解释 ORM 的原理、优缺点及适用场景
- [ ] 能够区分 Core、ORM、Engine、Connection 和 Session

**模型映射**

- [ ] 能够使用 Mapped、mapped_column 和 relationship 定义模型
- [ ] 能够解释 ForeignKey 与 relationship 的区别

**数据库访问**

- [ ] 能够阅读和编写 CRUD、JOIN、聚合及参数化查询代码

**事务管理**

- [ ] 能够解释 add、flush、commit、rollback、refresh 和 close 的区别
- [ ] 能够解释 Identity Map 和 Unit of Work
- [ ] 能够合理设计 LLM 与 Agent 应用中的事务边界

**框架集成**

- [ ] 能够通过 FastAPI 依赖注入管理 Session
- [ ] 能够区分 SQLAlchemy 模型与 Pydantic 模型

**异步访问**

- [ ] 能够解释 AsyncSession 的使用方式及并发限制

**性能优化**

- [ ] 能够解释连接池参数及连接池耗尽的原因
- [ ] 能够分析和解决 N+1 查询问题

**数据库迁移**

- [ ] 能够解释 Alembic 的用途及基本迁移流程

现阶段不必深入 SQLAlchemy 的内部源码、复杂继承映射、自定义方言、ORM 事件系统等高级特性。对于 AI 全栈开发岗位，**Session 生命周期、事务边界、异步数据库访问和查询性能**是最值得重点掌握的内容。

## 参考资料

| 官方资料 | 推荐阅读内容 |
|---|---|
| [SQLAlchemy Unified Tutorial](https://docs.sqlalchemy.org/en/20/tutorial/index.html) | SQLAlchemy 基础架构 |
| [ORM Quick Start](https://docs.sqlalchemy.org/en/20/orm/quickstart.html) | ORM 模型与基础操作 |
| [Session Basics](https://docs.sqlalchemy.org/en/20/orm/session_basics.html) | Session 与事务管理 |
| [Relationship Loading Techniques](https://docs.sqlalchemy.org/en/20/orm/queryguide/relationships.html) | 关联加载与 N+1 问题 |
| [Asynchronous I/O](https://docs.sqlalchemy.org/en/20/orm/extensions/asyncio.html) | 异步数据库访问 |
| [Connection Pooling](https://docs.sqlalchemy.org/en/20/core/pooling.html) | 连接池管理 |
| [FastAPI Dependencies with yield](https://fastapi.tiangolo.com/tutorial/dependencies/dependencies-with-yield/) | 数据库依赖注入 |
| [Alembic Tutorial](https://alembic.sqlalchemy.org/en/latest/tutorial.html) | 数据库迁移 |
| [Alembic Autogenerate](https://alembic.sqlalchemy.org/en/latest/autogenerate.html) | 自动生成迁移脚本 |

> 代码采用 SQLAlchemy 2.0 风格，属于知识讲解示例，未进行实际数据库运行测试。
