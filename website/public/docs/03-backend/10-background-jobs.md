---
doc_id: BE-06
read_date: null
is_read: false
mastery: null
---

# 后台任务与消息队列

| 基本信息 | 内容 |
|---|---|
| 教程 ID | BE-10 |
| 所属模块 | 03. 后端开发 |
| 学习优先级 | P0（核心） |
| 前置知识 | [BE-04 并发与异步编程](04-concurrency.md)、[BE-07 Web 服务开发](07-fastapi.md)、[BE-08 数据访问与事务管理](08-orm-and-migrations.md)、[DB-05《键值存储与缓存》](../02-data/05-key-value-storage-and-caching.md) |
| 技术体系 | FastAPI、Celery、Redis、RabbitMQ |
| 适用范围 | 后端开发、大模型应用、RAG、Agent 开发 |
| 最后更新日期 | 2026-12-08 |

## 1. 基本概念与知识体系

在 Web 服务开发中，通常由客户端发起 HTTP 请求，服务器完成相应的业务处理，然后返回结果。然而，在 AI 应用中，很多业务操作无法在较短时间内完成。

例如，用户上传一份设备手册后，系统可能需要进行文档解析、文本切分、向量化和索引构建；用户提交一个 Agent 任务后，系统可能需要进行多轮模型调用、工具执行和结果验证。

如果这些操作全部在 HTTP 请求的生命周期内执行，就会增加请求等待时间、占用服务资源，并使长时间任务的恢复与管理更加困难。

后台任务（Background Task）是指与原始请求的响应过程相分离、能够在后台继续执行的工作。消息队列（Message Queue）则是一种在不同执行组件之间传递和暂存消息的机制。

在后端系统中，应当区分以下三种执行方式。

![图 1　三种后端任务执行方式](assets/10-background-jobs/01-execution-models.svg)

*图 1　三种后端任务执行方式（独立 Worker 也可能在 HTTP 响应返回前开始执行）*

| 执行方式 | 典型技术 | 主要特点 |
|---|---|---|
| 请求内执行 | FastAPI、async/await | 业务处理完成后返回结果 |
| 进程内后台任务 | BackgroundTasks | 响应发送后，在 Web 服务进程内继续执行 |
| 独立任务队列 | Celery | 由独立 Worker 消费任务，可支持持久化、重试与恢复 |

需要特别注意，**异步编程与后台任务属于不同层次的概念。** `async/await` 主要解决程序如何在等待 I/O 时提高并发能力；后台任务则主要解决业务执行如何脱离原始请求的生命周期。

本篇教程负责后台执行模型、任务队列、消息确认、业务任务状态、重复执行处理及任务恢复。Python 并发机制由 [BE-04](04-concurrency.md) 负责，接口契约由 [BE-05](05-api-design.md) 负责，实时事件传输由 [BE-11](11-streaming-apis.md) 负责，通用可靠性设计由 [SYS-02](../09-system-design/02-reliability-and-performance.md) 负责。

## 2. 消息队列的基本原理

### 2.1 消息队列的核心组件

消息队列通过引入独立的消息中间件，将任务的提交者与执行者分离。任务提交者不需要直接调用执行服务，也不需要知道任务最终由哪个 Worker 完成。

![图 2　分布式任务队列的基本架构](assets/10-background-jobs/02-task-queue-architecture.svg)

*图 2　分布式任务队列的基本架构*

| 组件 | 英文名称 | 主要职责 |
|---|---|---|
| 生产者 | Producer | 创建和发送任务消息 |
| 消息代理 | Message Broker | 接收、路由、存储和交付消息 |
| 队列 | Queue | 暂存等待消费的消息 |
| 消费者 | Consumer | 接收消息并进行消费确认 |
| 工作进程或服务 | Worker | 加载并执行具体任务逻辑 |
| 结果后端 | Result Backend | 保存任务框架的执行状态及返回值 |
| 调度器 | Scheduler | 根据时间或周期触发任务 |
| 业务数据库 | Business Database | 持久保存业务任务、执行状态及最终结果 |

其中，Broker 负责消息传递，Worker 负责实际计算。Celery 是任务队列框架，而 Redis 和 RabbitMQ 可以作为 Celery 使用的消息代理。

### 2.2 生产者与消费者模型

生产者与消费者模型（Producer-Consumer Model）通过队列在生产速度与消费速度之间建立缓冲。

假设某个知识库系统同时收到 100 个文档解析任务，但只有 4 个 Worker 执行单元。系统可以先将任务写入队列，再由 Worker 根据自身处理能力逐步获取任务。

这种设计具有以下价值：

- **业务解耦：** Web 服务与任务执行服务可以独立开发和部署。
- **削峰填谷：** 短时间内集中到达的任务可以排队处理。
- **独立扩展：** 根据计算需求增加 Worker，而不必同步增加 Web 服务实例。
- **故障隔离：** 部分任务执行失败不必直接导致 Web 服务不可用。
- **可靠执行：** 结合持久化、消息确认和业务恢复机制，提高任务可靠性。

但是，消息队列不能直接提高单个任务的计算速度，也不能解决长期处理能力不足的问题。

### 2.3 任务队列与发布订阅

消息系统中的两种常见通信模式是工作队列（Work Queue）和发布订阅（Publish/Subscribe）。

![图 3　工作队列与发布订阅模式](assets/10-background-jobs/05-work-queue-pubsub.svg)

*图 3　工作队列与发布订阅模式*

| 对比维度 | 工作队列 | 发布订阅 |
|---|---|---|
| 核心目的 | 分配工作负载 | 传播事件信息 |
| 消费方式 | 多个消费者竞争获取 | 多个独立订阅者接收 |
| 消息含义 | 请求执行某个操作 | 通知某件事情已经发生 |
| AI 应用 | 文档解析、模型推理 | 索引完成通知、统计更新 |

例如，`index_document` 表示要求 Worker 执行文档索引任务，而 `document_indexed` 表示文档索引已经完成的业务事件。

一次工作队列交付通常由一个消费者处理，但在故障恢复时，消息可能被再次交付，不能据此推断任务一定只执行一次。

### 2.4 任务消息的数据结构

任务消息本质上是可序列化的数据，而不是一个正在运行的 Python 函数。

例如，文档索引任务的应用层消息可以设计为：

```json
{
  "message_id": "msg_001",
  "task_id": "task_001",
  "task_type": "index_document",
  "schema_version": 1,
  "tenant_id": "tenant_001",
  "payload": {
    "document_id": 42,
    "document_version": 3
  }
}
```

Worker 收到消息后，根据任务类型找到对应的处理函数，并根据参数读取实际数据。

消息中通常只保存执行任务所需的标识和少量参数，不直接传递大型文件、数据库连接、ORM Session、模型实例或用户访问令牌。大型数据应通过数据库、文件系统或对象存储传递。

## 3. 消息投递与确认机制

### 3.1 消息的生命周期

一次典型的消息交付过程包含发布、排队、交付、处理和确认等阶段。

![图 4　采用延迟确认的典型消息处理过程](assets/10-background-jobs/06-message-lifecycle.svg)

*图 4　采用延迟确认的典型消息处理过程*

在消息系统中，需要区分两类确认。

| 确认机制 | 英文名称 | 含义 |
|---|---|---|
| 发布者确认 | Publisher Confirm | Broker 确认生产者的消息发布 |
| 消费者确认 | Consumer Acknowledgement | 消费者确认该次消息交付可以结束 |

以 RabbitMQ 为例，这两种确认机制相互独立。发布确认不代表 Worker 已经成功执行任务，消费者确认也不能代替应用程序的业务事务。消息持久性和路由成功还需要相应的配置与检查。（[RabbitMQ：Consumer Acknowledgements and Publisher Confirms](https://www.rabbitmq.com/docs/confirms)）

### 3.2 提前确认与延迟确认

消费者在什么时候确认消息，会直接影响故障恢复行为。

![图 5　不同确认时机产生的故障窗口](assets/10-background-jobs/03-ack-failure-windows.svg)

*图 5　不同确认时机产生的故障窗口*

提前确认是在任务开始执行前确认消息。如果 Worker 在确认后崩溃，消息可能无法重新交付。

延迟确认是在任务处理结束后确认消息。如果 Worker 已经完成业务操作，却在发送 ACK 之前崩溃，Broker 可能将消息重新交付给其他 Worker。

因此，延迟确认能够减少某些任务丢失风险，但也引入了重复执行问题。

### 3.3 消息投递语义

| 投递语义 | 英文名称 | 特点 |
|---|---|---|
| 至多一次 | At-most-once | 可能丢失，但同一消息不会被重复交付 |
| 至少一次 | At-least-once | 在约定的故障条件下保证至少交付一次，可能重复 |
| 恰好一次 | Exactly-once | 在特定系统边界内保证一次处理效果 |

在实际后端系统中，通常采用以下设计思想：

**可恢复的至少一次消息投递 + 幂等的业务处理 + 持久化任务状态。**

恰好一次必须明确其保证范围。消息中间件即使能够保证某个事务范围内的处理效果，也不代表调用外部模型、发送邮件、修改外部系统等操作天然具有恰好一次的语义。

### 3.4 消息持久化与顺序

消息持久化（Message Persistence）用于降低 Broker 重启或故障导致的消息丢失风险。其实际可靠性取决于消息存储方式、刷盘策略、副本机制和发布确认等配置。

消息顺序同样需要注意。即使队列按照先进先出（FIFO）的顺序交付任务，多个 Worker 并行执行时，任务的完成顺序仍可能不同。

例如，先提交文档版本 2 的索引任务，再提交版本 3 的索引任务，版本 3 可能更早完成。因此，需要通过业务版本号、条件更新或按资源串行执行等方式，防止旧任务覆盖新结果。

## 4. 任务状态与可靠执行

### 4.1 业务任务状态

消息队列中的消息状态不能完整描述业务任务的执行过程。例如，消息已经被消费，并不代表索引已经成功构建。

因此，具有查询、恢复和审计需求的后台任务，通常需要在业务数据库中独立建立任务记录。

![图 6　后台任务的业务状态模型](assets/10-background-jobs/07-task-states.svg)

*图 6　后台任务的业务状态模型*

| 状态 | 含义 |
|---|---|
| accepted | 任务已经被可靠受理，但可能尚未发布 |
| queued | 任务已满足约定的入队条件，等待执行 |
| running | 某次有效执行正在进行 |
| retry_wait | 暂时失败，等待下一次重试 |
| cancelling | 已经请求取消，等待执行侧停止 |
| succeeded | 业务结果已经成功提交 |
| failed | 任务无法继续或重试次数耗尽 |
| cancelled | 任务已经按照取消约定停止 |

这些是应用层定义的业务状态，不是 Celery 的内置状态。

### 4.2 任务记录的数据模型

一个相对完整的任务记录可以包含以下字段。

| 字段 | 数据类型示例 | 用途 |
|---|---|---|
| id | UUID | 业务任务唯一标识 |
| task_type | String | 任务类型 |
| tenant_id | UUID | 所属租户 |
| owner_id | UUID | 所属用户 |
| payload | JSONB | 任务参数或输入引用 |
| status | String | 当前状态 |
| stage | String | 当前执行阶段 |
| progress | Integer | 可选的进度百分比 |
| attempt_no | Integer | 已执行次数 |
| attempt_id | UUID | 当前执行尝试标识 |
| lease_expires_at | DateTime | 当前执行权的有效期 |
| idempotency_key | String | 业务幂等键 |
| result_ref | String | 业务结果引用 |
| error | JSONB | 结构化错误信息 |
| created_at | DateTime | 创建时间 |
| started_at | DateTime | 开始时间 |
| finished_at | DateTime | 结束时间 |

对于 Agent 等执行路径动态变化的任务，通常无法提前确定总步骤数，此时记录 `stage` 和真实的执行事件比提供不准确的百分比更合理。

还需要区分四类标识。

| 标识 | 作用 |
|---|---|
| Task ID | 标识一次完整的业务任务 |
| Message ID | 标识一条任务消息 |
| Attempt ID | 标识一次实际执行尝试 |
| Idempotency Key | 标识不应重复产生副作用的逻辑操作 |

同一个任务可以对应多条消息和多次执行尝试。框架生成的任务 ID 也不一定等于业务任务 ID。

### 4.3 任务领取与执行租约

在多个 Worker 并发工作的情况下，不能仅通过查询任务状态来判断自己是否有权执行任务，因为多个 Worker 可能同时查询到同一个待执行任务。

可以通过数据库条件更新原子地获取执行资格。

```sql
UPDATE tasks
SET
    status = 'running',
    attempt_id = :attempt_id,
    attempt_no = attempt_no + 1,
    lease_expires_at = NOW() + INTERVAL '5 minutes'
WHERE id = :task_id
  AND status IN ('accepted', 'queued')
RETURNING id;
```

只有成功更新记录的 Worker 才获得本次执行资格。

执行租约（Execution Lease）用于限制 Worker 持有任务执行权的有效时间。对于长时间运行的任务，Worker 可以通过心跳周期性延长租约。恢复程序则负责检查过期租约，并按照业务规则重新安排失联任务。

但是，租约过期并不能证明原来的 Worker 已经停止。因此，保存最终结果时还需要校验执行尝试标识。

```sql
UPDATE tasks
SET
    status = 'succeeded',
    result_ref = :result_ref,
    finished_at = NOW()
WHERE id = :task_id
  AND status = 'running'
  AND attempt_id = :attempt_id
RETURNING id;
```

如果更新失败，说明该 Worker 已经失去有效执行资格，不能继续提交结果。实际业务结果写入与上述状态更新应尽可能置于同一事务中。

上述机制是对 [BE-08](08-orm-and-migrations.md) 中短事务设计的进一步扩展。模型调用、文件解析等长时间操作在事务之外执行，而任务领取和结果提交使用独立的短事务。

### 4.4 幂等性与重复执行

后台任务可能因为以下原因被重复执行：客户端重复提交、生产者重复发布消息、Worker 执行失败后重试、消费者确认丢失或执行租约过期。

幂等性（Idempotency）是指重复执行同一个逻辑操作时，不会额外产生不期望的业务副作用。

例如，在文档索引任务中，可以使用稳定的分块标识：

```sql
UNIQUE (
    tenant_id,
    document_id,
    document_version,
    chunk_index
)
```

这样，同一版本文档的同一个分块被重复处理时，可以使用 UPSERT 更新已有记录，而不是不断创建重复数据。

不同层面的重复问题需要分别处理。

| 层次 | 重复原因 | 处理方式 |
|---|---|---|
| 接口层 | 用户重复提交 | 幂等键、数据库唯一约束 |
| 消息层 | 消息重复发布或交付 | 消息去重、持久处理记录 |
| 执行层 | 多个 Worker 同时处理 | 原子领取、租约、执行标识 |
| 数据层 | 重复写入业务结果 | 唯一约束、UPSERT、事务 |
| 外部系统 | 重复调用工具或服务 | 外部幂等键、结果核对、补偿 |

需要注意，Redis 中的 `SET NX` 可以辅助实现短期去重，但不能单独保证可靠的业务执行。如果 Worker 写入去重标记后、完成业务操作前崩溃，后续任务可能被错误跳过。

对于 LLM 应用，即使数据库结果已经实现幂等，重复模型调用仍然可能产生额外 Token 成本。因此，业务结果幂等与执行成本控制也需要分别考虑。

### 4.5 数据库与消息队列的一致性

创建任务时，通常需要执行两个操作：向数据库写入任务记录，以及向消息队列发布任务消息。

这两个操作属于不同的系统，不能通过普通数据库事务自动实现原子性。这就是双写问题（Dual Write Problem）。

| 执行顺序 | 潜在问题 |
|---|---|
| 先提交数据库，再发布消息 | 数据库提交后进程崩溃，任务永远没有入队 |
| 先发布消息，再提交数据库 | Worker 可能读取到不存在的任务，或执行已经回滚的业务操作 |

一种常见的解决方式是事务发件箱模式（Transactional Outbox）。

![图 7　Transactional Outbox 模式](assets/10-background-jobs/04-transactional-outbox.svg)

*图 7　Transactional Outbox 模式*

其核心思想是：在同一个数据库事务内，同时创建业务任务记录和待发送消息记录。独立发布器随后读取 Outbox，将消息发送给 Broker，并根据发布结果更新发送状态。（[AWS：Transactional Outbox Pattern](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html)）

这样，即使 API 服务在数据库提交后立即退出，待发送消息也已经持久保存。

Outbox 并不能彻底消除重复消息。例如，发布器成功发送消息后、标记发送完成前崩溃，恢复时仍可能重复发送。因此，消费者依然需要实现幂等处理。

对于个人项目和简单应用，可以直接发布任务，并明确处理发布失败及异常任务恢复。对于要求可靠受理、不能接受任务静默丢失的系统，则更适合引入 Outbox 或其他可靠投递机制。

## 5. FastAPI 进程内后台任务

### 5.1 BackgroundTasks

FastAPI 提供了 `BackgroundTasks`，用于在响应发送之后执行附加任务。其底层使用 Starlette 的后台任务机制。（[FastAPI：Background Tasks](https://fastapi.tiangolo.com/tutorial/background-tasks/)、[Starlette：Background Tasks](https://www.starlette.io/background/)）

```python
import logging

from fastapi import BackgroundTasks, FastAPI

app = FastAPI()
logger = logging.getLogger(__name__)


def write_log(event_id: str) -> None:
    logger.info("Processing event: %s", event_id)


@app.post("/events/{event_id}")
async def create_event(
    event_id: str,
    background_tasks: BackgroundTasks,
):
    background_tasks.add_task(
        write_log,
        event_id,
    )

    return {"scheduled": True}
```

调用接口后，FastAPI 先发送响应，再执行注册的 `write_log()`。

`BackgroundTasks` 支持同步函数和异步函数，但不会自动创建独立的任务服务，也不提供持久消息存储和故障恢复能力。同一个响应中注册的多个后台任务按顺序执行，前一个任务抛出异常时，后续任务可能不会执行。

### 5.2 BackgroundTasks 与 asyncio.create_task

| 对比维度 | BackgroundTasks | asyncio.create_task |
|---|---|---|
| 所属层次 | Web 框架 | Python asyncio |
| 执行时机 | 响应发送后 | 事件循环调度时 |
| 执行对象 | 同步或异步函数 | 协程 |
| 执行位置 | 当前 Web 服务进程 | 当前事件循环 |
| 生命周期 | 与响应附加任务机制关联 | 由应用程序负责管理 |
| 持久化与恢复 | 不提供 | 不提供 |

二者都不能替代独立任务队列。

此外，后台任务不应直接复用原始请求中的数据库 Session 等临时资源，而应根据自身生命周期重新获取必要资源。

### 5.3 适用场景

`BackgroundTasks` 适合执行短小、非关键且允许偶尔失败或丢失的附加操作，例如诊断日志、非关键缓存更新、临时文件清理和可重新生成的辅助数据。

对于 RAG 文档索引、大规模 Embedding、耗时模型推理以及需要持久状态的 Agent 任务，应优先考虑独立任务执行机制。

## 6. Celery 分布式任务队列

### 6.1 Celery 的技术体系

Celery 是 Python 生态中的分布式任务队列框架，主要提供任务定义、任务发布、Worker 执行、消息路由、重试、结果查询及周期任务调度等能力。

![图 8　Celery 技术体系](assets/10-background-jobs/08-celery-architecture.svg)

*图 8　Celery 技术体系*

本节以 Celery 5.6 系列官方文档为参考基线。

### 6.2 安装与初始化

使用 uv 安装 Celery 及 Redis 支持：

```bash
uv add "celery[redis]>=5.6,<5.7"
```

假设本地已经运行 Redis 服务，创建 `tasks.py`：

```python
import os

from celery import Celery

celery_app = Celery(
    "ai_backend",
    broker=os.getenv(
        "CELERY_BROKER_URL",
        "redis://localhost:6379/0",
    ),
    backend=os.getenv(
        "CELERY_RESULT_BACKEND",
        "redis://localhost:6379/1",
    ),
)

celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    task_track_started=True,
    result_expires=3600,
)
```

其中，Redis 的 0 号逻辑数据库用于消息传输，1 号逻辑数据库用于保存任务框架结果。这种划分适合本地学习，但不构成生产环境中的资源、权限或故障隔离。

### 6.3 定义与提交任务

通过 `@celery_app.task` 注册任务：

```python
@celery_app.task
def count_words(text: str) -> int:
    return len(text.split())
```

启动 Worker：

```bash
uv run celery -A tasks:celery_app worker \
    --loglevel=INFO \
    --concurrency=4
```

上述命令以 Linux 等支持相应执行池的平台为例。

在另一个 Python 进程中提交任务：

```python
from tasks import count_words

result = count_words.delay(
    "AI fullstack development"
)

print(result.id)
print(result.state)
```

此时，`delay()` 并不直接在调用进程中执行 `count_words()`，而是将任务消息发送给 Broker，再由 Worker 执行。

Celery 提供三种需要重点区分的调用方式。（[Celery：Calling Tasks](https://docs.celeryq.dev/en/stable/userguide/calling.html)）

| 调用方式 | 行为 |
|---|---|
| `count_words(text)` | 当前进程直接执行 |
| `count_words.delay(text)` | 发布任务消息 |
| `count_words.apply_async(...)` | 发布任务，并支持额外执行选项 |

例如：

```python
result = count_words.apply_async(
    args=["AI fullstack development"],
    countdown=10,
)
```

`countdown=10` 表示任务最早在约 10 秒后执行，并不保证精确的执行时刻。

### 6.4 FastAPI 与 Celery 集成

可以将任务提交操作封装为 HTTP 接口。

```python
# main.py

from fastapi import FastAPI, Response
from pydantic import BaseModel, Field

from tasks import count_words

app = FastAPI()


class TaskRequest(BaseModel):
    text: str = Field(
        min_length=1,
        max_length=10000,
    )


@app.post("/tasks", status_code=202)
def create_task(
    body: TaskRequest,
    response: Response,
):
    result = count_words.delay(body.text)

    response.headers["Location"] = (
        f"/tasks/{result.id}"
    )

    return {
        "id": result.id,
        "status": "submitted",
    }
```

这里使用同步路由函数，因为 Celery 的任务发布操作本身可能涉及阻塞网络 I/O。

通过 Celery 的 `AsyncResult` 可以查询框架状态：

```python
from tasks import celery_app

result = celery_app.AsyncResult(task_id)

print(result.state)

if result.successful():
    print(result.result)
```

这两个示例只展示 Web 服务与任务队列的技术连接方式，尚未实现业务任务表、状态查询接口、权限检查、幂等提交及可靠投递。

在生产系统中，用户任务应具有独立的业务记录及业务 ID，而不是仅依赖 Celery 返回的框架任务 ID。

### 6.5 Celery 的任务状态

| 状态 | 含义 |
|---|---|
| PENDING | 当前结果后端没有已知执行状态 |
| STARTED | 已开始执行，需要启用相应状态跟踪 |
| RETRY | 已安排重试 |
| SUCCESS | 任务函数成功返回 |
| FAILURE | 任务执行失败 |
| REVOKED | 任务被撤销 |

其中，`PENDING` 不一定代表任务已经进入队列，也可能是任务 ID 不存在，或者历史结果已经过期。

因此，Celery 状态适合作为运行信息和故障诊断依据，但不应直接代替用户可见的业务状态。

同时，不应在提交接口中调用 `result.get()` 阻塞等待长任务完成，否则会重新将 HTTP 请求与任务执行过程耦合起来。

### 6.6 消息确认配置

Celery 默认采用提前确认机制。对于已经实现幂等处理的任务，可以启用延迟确认。

```python
@celery_app.task(acks_late=True)
def count_words(text: str) -> int:
    return len(text.split())
```

相关配置包括：

| 配置项 | 作用 |
|---|---|
| `task_acks_late` | 启用任务延迟确认 |
| `task_acks_on_failure_or_timeout` | 控制延迟确认任务失败或超时时的确认行为 |
| `task_reject_on_worker_lost` | 在特定 Worker 子进程异常退出时允许消息重新入队 |

需要注意，即使启用了 `acks_late`，Celery 在某些子进程异常终止场景下仍可能确认消息。是否重新交付与其他配置及具体故障条件有关，因此不能仅凭开启延迟确认就宣称实现可靠的至少一次执行。（[Celery：Tasks](https://docs.celeryq.dev/en/stable/userguide/tasks.html)、[Celery：Configuration](https://docs.celeryq.dev/en/stable/userguide/configuration.html)）

当 Redis 作为 Broker 时，还需要关注可见性超时（Visibility Timeout）。Celery 5.6 的 Redis 传输文档给出的默认值为 3600 秒。如果未确认交付超过该时间，消息可能被重新交付，即使原 Worker 仍在执行。（[Celery：Using Redis](https://docs.celeryq.dev/en/stable/getting-started/backends-and-brokers/redis.html)）

对于耗时较长的任务，应结合执行时间限制、任务分块、可见性超时和业务租约共同设计。

### 6.7 任务路由与 Worker 资源管理

不同 AI 任务的资源需求存在明显差异。例如，文档解析主要占用 CPU，模型 API 调用主要涉及网络 I/O，本地模型推理则可能需要 GPU。

可以通过不同队列实现执行资源隔离。

```python
celery_app.conf.task_routes = {
    "tasks.parse_document": {
        "queue": "cpu",
    },
    "tasks.generate_embedding": {
        "queue": "io",
    },
    "tasks.run_inference": {
        "queue": "gpu",
    },
}
```

启动订阅不同队列的 Worker：

```bash
# CPU Worker
uv run celery -A tasks:celery_app worker \
    -Q cpu -c 4 -n cpu@%h

# I/O Worker
uv run celery -A tasks:celery_app worker \
    -Q io -c 8 -n io@%h

# GPU Worker
uv run celery -A tasks:celery_app worker \
    -Q gpu -c 1 -n gpu@%h
```

上述命令仅表示队列订阅与并发配置。其中 GPU Worker 还需要由部署环境分配 GPU 资源，并根据模型加载方式设置执行池；并发数为 1 并不会自动解决 CUDA 多进程初始化等问题。

![图 9　面向不同计算资源的任务路由](assets/10-background-jobs/09-resource-routing.svg)

*图 9　面向不同计算资源的任务路由*

Celery 默认采用 prefork 进程池模式，也支持其他执行池。普通 Celery 任务不能仅通过改写为 `async def`，就假定 Worker 会像 FastAPI 一样自动执行协程。

此外，Worker 可以通过预取（Prefetch）提前保留待执行消息。适当的预取有助于减少消费等待，但对于长耗时任务，过多预取可能导致任务分配不均衡。相关配置为 `worker_prefetch_multiplier`。（[Celery：Workers Guide](https://docs.celeryq.dev/en/stable/userguide/workers.html)、[Celery：Optimizing](https://docs.celeryq.dev/en/stable/userguide/optimizing.html)）

### 6.8 定时任务与周期任务

Celery Beat 是 Celery 提供的周期任务调度器，负责按照时间计划发布任务，实际执行仍由 Worker 完成。

```python
from celery.schedules import crontab

celery_app.conf.timezone = "Asia/Shanghai"

celery_app.conf.beat_schedule = {
    "daily-cleanup": {
        "task": "tasks.cleanup_expired_data",
        "schedule": crontab(
            hour=3,
            minute=0,
        ),
    },
}
```

启动调度器：

```bash
uv run celery -A tasks:celery_app beat \
    --loglevel=INFO
```

该示例假设已经注册 `cleanup_expired_data` 任务。

对于同一套周期任务计划，应避免多个未经协调的 Beat 实例重复发布任务。同时，前一次周期任务尚未执行完成时，下一次任务仍可能被触发，因此需要根据业务需求控制任务重叠。（[Celery：Periodic Tasks](https://docs.celeryq.dev/en/stable/userguide/periodic-tasks.html)）

## 7. 任务重试、取消与故障恢复

### 7.1 重试与重新投递

重试（Retry）与重新投递（Redelivery）是两个不同的机制。

| 机制 | 触发者 | 典型场景 |
|---|---|---|
| Retry | 应用或任务框架 | 模型 API 暂时不可用 |
| Redelivery | 消息系统 | 未确认交付失效 |
| 人工重新执行 | 用户或管理员 | 修复错误后重新处理 |

例如，Worker 调用 Embedding 服务时收到限流响应，可以由应用安排重试。如果 Worker 在执行过程中崩溃，则可能由 Broker 重新交付未确认消息。

Celery 支持针对特定异常自动重试。

```python
import httpx


@celery_app.task(
    autoretry_for=(
        httpx.ConnectError,
        httpx.ConnectTimeout,
    ),
    retry_backoff=True,
    retry_backoff_max=60,
    retry_jitter=True,
    max_retries=3,
)
def fetch_document_metadata(document_id: str):
    response = httpx.get(
        f"http://document-service/documents/{document_id}",
        timeout=10.0,
    )
    response.raise_for_status()

    return response.json()
```

上述示例需要安装 `httpx`，并假设文档服务已经存在。初次执行失败后最多安排三次框架重试，不包括 Broker 可能触发的异常重投递。

这里仅选择可以安全重试的部分连接异常。其他错误应根据业务语义单独分类，而不是捕获所有异常后无限重试。

| 错误类型 | 处理策略 |
|---|---|
| 临时网络故障 | 有界重试 |
| 模型 API 限流 | 根据限流信号延迟重试 |
| 参数不合法 | 直接失败 |
| 文件损坏 | 终止任务，等待输入修正 |
| 权限不足 | 终止执行 |
| 持续内存溢出 | 隔离任务并检查资源配置 |

指数退避、随机抖动、重试预算等通用可靠性策略由 [SYS-02](../09-system-design/02-reliability-and-performance.md) 统一讲解。

### 7.2 任务超时

后台任务可能涉及多个层次的时间约束。

| 超时机制 | 控制对象 |
|---|---|
| 网络请求超时 | 单次外部服务调用 |
| 任务执行超时 | 单次 Worker 执行 |
| 可见性超时 | 消息保持未确认状态的时间 |
| 执行租约超时 | Worker 的业务执行权 |
| 业务截止时间 | 整个任务允许持续的时间 |

例如，调用模型 API 最长允许 60 秒，单次后台任务最长允许 10 分钟，而整个业务任务包含排队及重试在内最长允许 30 分钟。

Celery 可以设置任务的软时间限制和硬时间限制：

```python
@celery_app.task(
    soft_time_limit=55,
    time_limit=60,
)
def process_document(document_id: str):
    return parse_document(document_id)
```

这里的 `parse_document()` 为业务实现。时间限制的支持情况与执行池及平台有关。

硬时间限制可能直接终止执行进程，因此不能替代网络超时、资源清理和业务状态恢复。外部请求已经发出时，本地超时也不意味着远程操作一定没有执行成功。

### 7.3 任务取消

取消 HTTP 请求与取消后台任务不是同一个操作。

独立后台任务已经脱离原始 HTTP 请求的生命周期，因此前端关闭页面、网络断开或停止等待，通常不会自动停止 Worker。

Celery 提供任务撤销功能：

```python
celery_app.control.revoke(task_id)
```

这主要用于要求 Worker 跳过尚未开始执行的指定任务，不保证正在执行的任务立即停止。

对于长时间 Agent 或 RAG 任务，更合理的方式是协作式取消（Cooperative Cancellation）。当用户请求取消时，系统先持久化取消意图，Worker 在合适的执行阶段检查状态，并在安全位置停止。

```python
# 业务逻辑示意

def process_documents(task_id, documents):
    for document in documents:
        if is_cancellation_requested(task_id):
            mark_cancelled(task_id)
            return

        process_document(document)

    mark_succeeded(task_id)
```

实际实现中的状态更新需要同时校验当前执行尝试，避免取消与成功提交发生竞争。

强制终止 Worker 不适合作为普通业务取消操作，因为可能造成中间数据不完整、外部操作结果不确定或资源无法正常释放。

### 7.4 死信与异常任务处理

对于持续失败、无法正常消费的消息，可以通过死信（Dead Letter）机制或应用层异常任务记录进行隔离。

RabbitMQ 支持死信交换机（Dead Letter Exchange），可以根据拒绝、过期等条件将消息转移到指定的异常处理队列。

不过，Celery 任务重试耗尽并不意味着消息一定自动进入死信队列，具体行为取决于 Broker、确认策略和应用实现。

对于进入最终失败状态的业务任务，应保存错误类型、输入版本、执行次数、失败阶段和必要的诊断信息，供后续排查与受控重新执行。

### 7.5 检查点与任务恢复

长时间任务通常不应该在发生任何错误后都从头执行。

例如，一个 RAG 文档索引任务已经完成文档解析和文本切分，但 Embedding 服务暂时不可用。如果这些阶段的结果已经持久保存，重新执行时就可以复用已有结果。

![图 10　基于检查点的阶段恢复](assets/10-background-jobs/10-checkpoint-recovery.svg)

*图 10　基于检查点的阶段恢复*

需要保存的检查点通常包括已完成阶段、中间结果引用、输入数据版本、必要的配置以及执行尝试信息。

Celery 本身并不自动理解业务函数内部的执行进度。复杂 Agent 的推理状态、工作流检查点和恢复语义，需要由 Agent 框架或业务系统进一步实现，相关内容见 [AG-04](../07-agent/04-state-and-memory.md) 和 [AG-06](../07-agent/06-langgraph.md)。

## 8. 消息中间件与技术选型

### 8.1 常见消息系统

| 技术 | 核心机制 | 典型用途 |
|---|---|---|
| Redis List | 列表与阻塞读取 | 简单任务队列 |
| Redis Streams | 消息流、消费者组、确认机制 | 可恢复的事件消费 |
| Redis Pub/Sub | 即时发布订阅 | 临时通知、在线事件 |
| RabbitMQ | Exchange、Queue、消息路由与确认 | 可靠任务分发、业务消息 |
| Apache Kafka | 分区日志、消费者组、历史保留 | 大规模事件流、数据管道 |

Redis 的数据结构和持久化机制已经在 [DB-05《键值存储与缓存》](../02-data/05-key-value-storage-and-caching.md) 中介绍，本篇重点理解其作为消息系统时的应用边界。

Redis List 的直接弹出操作可能导致消费者崩溃后任务丢失；Redis Streams 支持消费者组和待确认记录，可以对异常消费进行重新领取；Redis Pub/Sub 则主要用于实时通知，不提供离线消息历史恢复。

### 8.2 RabbitMQ 的核心模型

RabbitMQ 与简单队列的重要区别是引入了消息交换机（Exchange）。生产者可以将消息发送给 Exchange，由其根据绑定规则路由至一个或多个 Queue。

![图 11　RabbitMQ 的消息路由模型](assets/10-background-jobs/11-rabbitmq-routing.svg)

*图 11　RabbitMQ 的消息路由模型*

常见的 Exchange 类型包括：

| 类型 | 路由方式 |
|---|---|
| Direct | 根据 Routing Key 精确匹配 |
| Fanout | 广播至所有绑定队列 |
| Topic | 根据模式匹配路由键 |
| Headers | 根据消息首部属性匹配 |

对于 AI 全栈开发岗位，能够理解 RabbitMQ 的组件职责、消息路由、发布确认和消费确认即可，暂时不必深入其内部存储及集群一致性算法。

### 8.3 Celery 与 Redis、RabbitMQ 的关系

Celery 是上层任务执行框架，Redis 和 RabbitMQ 是其可选的消息代理。

| 对比维度 | Celery + Redis | Celery + RabbitMQ |
|---|---|---|
| 部署复杂度 | 相对较低 | 相对较高 |
| 消息机制 | Redis 传输适配 | 专用消息协议与路由 |
| 可靠性设计 | 依赖传输、持久化及可见性配置 | 提供较丰富的消息确认与路由机制 |
| 适用场景 | Python AI 应用、中小型任务系统 | 复杂业务消息、较丰富的投递控制需求 |

Celery 使用 Redis 作为 Broker，并不意味着其底层使用 Redis Streams。具体消息机制由 Celery 所使用的 Kombu 传输实现决定。

### 8.4 后台执行框架选型

| 方案 | 适用场景 | 学习优先级 |
|---|---|---|
| FastAPI BackgroundTasks | 轻量进程内后台任务 | P0 |
| Celery | 通用 Python 分布式任务 | P0 |
| Redis Queue（RQ） | 简单 Redis 任务队列 | P2 |
| Dramatiq | Python 后台任务处理 | P2 |
| Taskiq | 偏异步 Python 的任务处理 | P2 |
| Temporal | 持久化长周期工作流 | P1，按需了解 |
| Kafka | 高吞吐事件流与数据管道 | P1，按需了解 |

对于以 Python、FastAPI、PostgreSQL 和 Redis 为主的 AI 应用，建议优先掌握 **BackgroundTasks 和 Celery + Redis**，同时理解 RabbitMQ 的基本消息模型。

对于涉及长周期执行、人工审批和跨阶段恢复的复杂工作流，可以进一步评估持久化工作流系统，但没有必要在普通后台任务中直接引入复杂平台。

## 9. AI 全栈应用中的后台任务设计

### 9.1 RAG 文档入库

RAG 系统中的文档入库通常适合采用独立后台任务。

![图 12　RAG 文档入库的后台任务流程](assets/10-background-jobs/12-rag-ingestion.svg)

*图 12　RAG 文档入库的后台任务流程*

Web 服务负责上传文件、参数校验和任务受理，Worker 负责真正的解析与索引构建。

在工程实现中，应重点关注文档版本、中间结果复用、分块稳定标识、重复向量化成本及索引发布的一致性，避免旧任务覆盖新版文档索引，或者让用户检索到尚未完整构建的索引。

文档解析、切分和检索算法由 RAG 相关专题负责，本篇只关注执行机制。

### 9.2 Agent 长时间任务

Agent 的执行过程可能包含多轮模型调用、工具执行、结果验证、等待人工审批等操作。

![图 13　独立后台执行的 Agent 服务架构](assets/10-background-jobs/13-agent-runtime.svg)

*图 13　独立后台执行的 Agent 服务架构*

这里有三个相互独立的机制。

| 机制 | 负责解决的问题 |
|---|---|
| 任务队列与 Worker | Agent 任务如何提交、调度和执行 |
| Agent Runtime | Agent 如何规划、推理、调用工具和维护运行状态 |
| SSE / WebSocket | Agent 的执行事件如何传递给客户端 |

Celery 不能替代 LangGraph 等 Agent 编排框架，LangGraph 也不会仅凭状态图自动提供完整的分布式任务调度能力。

对于等待人工审批的 Agent，可以保存当前检查点，释放 Worker 执行资源，待审批完成后再提交继续执行的任务，而不是始终占用一个 Worker 等待。

### 9.3 后台任务与流式响应的组合

独立任务队列和流式通信并不冲突。

例如，一个 Agent 任务通过 `POST /tasks` 提交之后，可以通过以下接口与客户端交互。

| 接口 | 功能 |
|---|---|
| `POST /tasks` | 提交任务 |
| `GET /tasks/{id}` | 查询任务状态 |
| `GET /tasks/{id}/events` | 订阅执行事件 |
| `GET /tasks/{id}/result` | 获取最终结果 |
| `POST /tasks/{id}/cancel` | 请求取消任务 |

典型情况下，客户端提交任务后获得任务 ID，再建立 SSE 连接订阅执行事件。

如果 SSE 连接断开，只要后台任务仍处于有效执行状态，Worker 就可以继续执行。客户端重新连接时，可以根据任务状态及持久化事件恢复展示。

这也是后台任务与普通请求内流式响应的重要区别。具体的事件协议、断线重连与流式传输实现由 [BE-11《流式响应与实时通信》](11-streaming-apis.md) 负责。

### 9.4 任务吞吐量与积压

假设每个任务占用一个 Worker 执行单元，同时可用的执行单元数量为 $c$，平均任务耗时为 $T$，则理想情况下的处理能力可以近似表示为：

$$
\mu=\frac{c}{T}
$$

其中，$\mu$ 表示单位时间内能够处理的任务数量。

若任务到达速率为 $\lambda$，则简化模型下，系统需要满足：

$$
\lambda < \mu
$$

才能为长期稳定处理任务留出余量。

**任务队列容量估算**

假设任务平均耗时稳定，每个任务占用一个执行单元，忽略通信、重试及资源竞争开销。

| 输入参数 | 示例值 | 原交互范围 |
|---|---:|---:|
| 并行执行单元数量 | 4 个 | 1–32 个 |
| 平均任务耗时 | 10 秒 | 1–60 秒 |
| 任务到达速率 | 30 个/分钟 | 1–120 个/分钟 |

当 $T$ 以秒为单位，$\lambda$ 以任务/分钟为单位时，理论处理能力为 $60c/T$，执行资源需求率为 $\lambda/(60c/T)\times100\%$，理论积压速度为 $\max(0,\lambda-60c/T)$ 个/分钟。

![任务队列容量估算：默认参数下的结果](assets/10-background-jobs/14-capacity-estimate.svg)

当到达速率超过理论处理能力时，队列持续积压；二者相等时，缺少应对流量波动的余量；到达速率低于处理能力时，理论处理能力高于任务到达速率。

例如，4 个并行执行单元，每个任务平均耗时 10 秒，则理论处理能力为每分钟 24 个任务。如果每分钟持续提交 30 个任务，队列中的任务将不断积压。

此时，单纯增加队列容量只能延缓问题出现，并不能从根本上解决处理能力不足。

### 9.5 任务监控与故障定位

后台任务系统应重点关注队列等待、执行耗时、任务失败和恢复能力，而不仅仅是 Web 接口的响应时间。

| 监控指标 | 主要用途 |
|---|---|
| 队列深度 | 判断待执行任务是否积压 |
| 最老任务等待时间 | 判断是否出现长期滞留 |
| 排队耗时 | 衡量调度效率 |
| 执行耗时 | 衡量任务处理性能 |
| 任务成功率 | 衡量执行质量 |
| 重试率 | 判断依赖服务或程序是否异常 |
| Worker 活跃数量 | 判断实际执行资源 |
| 租约过期数量 | 识别失联任务 |
| Outbox 滞留数量 | 识别消息发布故障 |

常见故障及定位方法如下。

| 故障现象 | 优先检查内容 |
|---|---|
| 任务长期处于 accepted | 发布器、Outbox、Broker 连接 |
| 任务长期处于 queued | Worker、队列路由、任务积压 |
| 任务长期处于 running | 外部调用超时、心跳、执行租约 |
| 同一任务多次执行 | 确认策略、重投递、幂等控制 |
| Worker 内存不断增加 | 模型副本、文件大小、执行池配置 |
| Celery 显示 PENDING | 结果后端、任务 ID、结果过期 |
| 取消后仍然执行 | 取消检查点、远程操作状态 |
| 重试次数持续增长 | 错误分类、重试预算、外部服务状态 |

通用日志、指标及分布式追踪体系由 [EN-02](../08-engineering/02-observability.md) 负责。

## 10. 知识自检

**BE-10 知识掌握进度（0 / 18）**

### 后台任务与消息队列

- [ ] 理解请求内异步、进程内后台任务和独立任务队列的区别
- [ ] 理解 Producer、Broker、Queue、Consumer 和 Worker 的职责
- [ ] 理解工作队列与发布订阅模式的区别

### 可靠执行机制

- [ ] 理解发布确认、消费确认、提前确认和延迟确认
- [ ] 理解至多一次、至少一次及恰好一次的保证边界
- [ ] 能够设计业务任务状态和执行尝试标识
- [ ] 理解任务租约及过期 Worker 的处理方法
- [ ] 理解幂等性、重复消费和事务发件箱模式

### 技术实现

- [ ] 能够使用 FastAPI BackgroundTasks
- [ ] 能够配置 Celery 与 Redis 并提交任务
- [ ] 理解 Celery 的状态、确认配置与可见性超时
- [ ] 能够按队列配置 Worker 执行资源
- [ ] 理解 Celery Beat 的周期任务调度机制

### AI 应用工程

- [ ] 理解任务重试、取消、超时与检查点恢复
- [ ] 能够设计 RAG 文档入库的后台执行流程
- [ ] 理解 Agent Runtime 与后台任务队列的关系
- [ ] 理解后台执行与 SSE 实时通信的组合方式
- [ ] 能够分析任务积压、重复执行与 Worker 故障

## 参考资料

| 资料 | 主要内容 |
|---|---|
| [FastAPI：Background Tasks](https://fastapi.tiangolo.com/tutorial/background-tasks/) | 进程内后台任务 |
| [Starlette：Background Tasks](https://www.starlette.io/background/) | 响应附加任务机制 |
| [Celery：First Steps](https://docs.celeryq.dev/en/stable/getting-started/first-steps-with-celery.html) | Celery 入门 |
| [Celery：Tasks](https://docs.celeryq.dev/en/stable/userguide/tasks.html) | 任务定义、确认及重试 |
| [Celery：Calling Tasks](https://docs.celeryq.dev/en/stable/userguide/calling.html) | 任务提交与执行选项 |
| [Celery：Configuration](https://docs.celeryq.dev/en/stable/userguide/configuration.html) | 配置参数 |
| [Celery：Using Redis](https://docs.celeryq.dev/en/stable/getting-started/backends-and-brokers/redis.html) | Redis 传输与结果后端 |
| [Celery：Workers Guide](https://docs.celeryq.dev/en/stable/userguide/workers.html) | Worker 管理 |
| [Celery：Optimizing](https://docs.celeryq.dev/en/stable/userguide/optimizing.html) | 预取及执行性能 |
| [Celery：Periodic Tasks](https://docs.celeryq.dev/en/stable/userguide/periodic-tasks.html) | 周期任务调度 |
| [RabbitMQ：Consumer Acknowledgements and Publisher Confirms](https://www.rabbitmq.com/docs/confirms) | 消息确认机制 |
| [RabbitMQ：Dead Letter Exchanges](https://www.rabbitmq.com/docs/dlx) | 死信处理 |
| [AWS：Transactional Outbox Pattern](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html) | 可靠消息投递 |
