---
read_date: null
is_read: false
mastery: null
---

# 异步任务与消息队列

- **教程 ID：** BE-06
- **所属模块：** 04-backend（后端开发）
- **学习优先级：** P0（核心）
- **前置知识：** [BE-03《FastAPI 与 Web 服务》](03-fastapi.md)、[DB-03《Redis 与缓存》](../03-data/03-redis.md)
- **适用版本：** FastAPI 与 Starlette 现代版本、Celery 5.6 系列（官方文档查阅日期：2026-11-30）；通用原理不依赖具体框架版本。

## 1. 学习目标与适用范围

在 AI 全栈应用中，Web 服务经常需要处理远比普通数据库查询更耗时的操作。例如，用户上传设备手册后，系统需要解析文件、切分文档、调用 Embedding 服务并建立索引；用户发起一项 Agent 任务后，系统可能需要连续调用模型、检索资料、执行工具和验证结果。这些操作可能持续数秒、数分钟甚至更久，而且可能遭遇网络超时、服务限流或执行进程退出。

如果所有操作都放在一次 HTTP 请求中完成，客户端可能长时间等待，连接断开后也难以可靠恢复任务。即使将接口改为 `async def`，也不能自动解决这些问题。

本篇主要解决如何将耗时工作从请求生命周期中分离，如何通过消息队列组织独立的执行资源，以及如何在部分失败、重复投递和系统重启的情况下保持业务结果正确。读完后，应能够解释：

- 请求内异步、进程内后台任务和独立任务队列的区别。
- Producer、Broker、Queue、Consumer、Worker 与 Result Backend 的职责。
- 消息投递、确认、重投递及任务生命周期。
- 幂等性、任务去重、重试、超时、取消和异常恢复。
- FastAPI BackgroundTasks、Celery 与不同消息中间件的适用范围。
- 长时间运行的 AI 任务如何设计提交接口、状态查询及结果存储。

Python 的线程、进程、协程与事件循环机制见 [PY-04《Python 并发与异步编程》](../02-python/04-concurrency.md)；Redis 数据结构及持久化原理见 [DB-03《Redis 与缓存》](../03-data/03-redis.md)。本篇不重复这些基础，不展开通用分布式可靠性总论（[SYS-02《系统可靠性与性能设计》](../10-system-design/02-reliability-and-performance.md)），也不讲 SSE/WebSocket 的服务端实现（[BE-07《流式响应与实时通信》](07-streaming-apis.md)）或 Agent 的工作流编排（[AG-02《任务规划与工作流编排》](../08-agent/02-planning-and-workflows.md)、[AG-06《LangGraph 有状态智能体》](../08-agent/06-langgraph.md)）。

## 2. 为什么需要后台任务

### 2.1 请求内异步与业务异步

“异步”在不同层次具有不同含义。

Python 异步编程中的异步主要描述程序在等待 I/O 时如何让出执行权。例如，FastAPI 接口通过 `await` 等待模型 API 时，事件循环可以处理其他请求，但当前请求仍需等待模型调用结束才能返回完整结果。

业务层的异步处理，则意味着提交请求与最终结果不再保持同一个请求生命周期。客户端先获得任务标识，后端独立完成工作，客户端随后查询结果或接收通知。

| 处理方式 | HTTP 响应何时返回 | 任务在哪里执行 | 故障恢复能力 |
| --- | --- | --- | --- |
| 请求内执行（同步函数或异步协程） | 所需工作完成后 | Web 请求处理环境 | 由请求与业务实现决定 |
| 进程内后台任务 | 响应发送后执行附加工作 | Web 服务进程 | 不自带持久化和重投递 |
| 独立任务队列 | 可靠受理任务后即可返回 | 独立 Worker | 可结合持久化、确认、重试及状态恢复 |

![图 1　请求内执行、进程内后台任务与独立任务队列的生命周期](assets/06-background-jobs/01-execution-models.svg)

图 1 的时间轴只表示相对顺序，不表示实际耗时。请求内执行可以是异步 I/O；独立 Worker 内部也可以采用线程、进程或其他并发机制。关键区别在于**业务任务是否独立于原始 HTTP 请求和 Web 进程的生命周期**。

### 2.2 后台任务解决什么问题

后台任务的价值不只是让接口更快返回，而是分离受理与执行，让系统能够独立扩展 CPU、GPU 或 I/O 资源，在负载突增时暂存工作，按业务策略重试、恢复或人工处理，并持久化任务身份和状态。

但队列不会提高单个算法本身的计算速度；它还会引入消息传输、序列化、排队延迟、额外服务和新的故障边界。如果任务能够快速完成且调用者必须立即获得结果，直接请求内执行通常更简单。需要逐步展示 LLM 输出时，还应区分流式响应与后台任务：二者可以组合，但不能相互替代。

## 3. 消息队列的基本架构

### 3.1 核心组件及职责

消息队列（Message Queue）是用于在生产者与消费者之间传递、暂存消息的机制。任务队列（Task Queue）则在消息传输基础上表达待执行的工作，并通常提供任务注册、调度、结果管理与重试等抽象。

| 组件 | 英文 | 主要职责 |
| --- | --- | --- |
| 生产者 | Producer | 创建并发布消息，通常是 API 服务或调度器 |
| 消息代理 | Message Broker | 接收、路由、暂存和交付消息 |
| 队列 | Queue | 存放待消费消息，是 Broker 管理的逻辑资源之一 |
| 消费者 | Consumer | 获取消息并按协议确认或拒绝 |
| 工作进程或服务 | Worker | 加载处理逻辑，管理执行资源并执行任务；通常包含消费者 |
| 结果后端 | Result Backend | 保存框架层任务状态、返回值或异常信息（可选） |
| 业务数据库 | Business Database | 持久保存用户任务、权限归属、业务结果和审计记录 |
| 调度器 | Scheduler | 在指定时间或周期触发任务发布，不负责实际执行 |

Broker 不执行 Python 函数，Worker 才运行任务代码。Result Backend 与 Broker 也不同：前者服务于执行结果查询，后者服务于消息传输。二者可以使用同一种基础设施，但不能因此将待处理消息、业务记录与临时执行结果混为一谈。

### 3.2 一次后台任务的完整调用链

![图 2　API、任务队列、Worker 与业务状态存储](assets/06-background-jobs/02-task-queue-architecture.svg)

典型流程如下：

1. 客户端请求创建任务，API 完成参数校验和权限检查，分配业务任务 ID。
2. API 将任务记录及可靠投递所需的信息持久化；满足受理约定后返回任务 ID，而不是等待工作完成。
3. 生产者将消息发布到 Broker，由 Broker 按路由配置交给相应队列。
4. Worker 消费消息，校验任务与业务状态，申请执行资源并完成工作。
5. Worker 提交业务结果、更新任务状态，并按所选确认策略处理消息。
6. 客户端通过查询接口获取状态及结果；Result Backend 可以作为补充的运行信息来源。

第二步与第三步并非天然原子操作。数据库与 Broker 是独立系统，如何可靠连接两者将在第 7 节讨论。

### 3.3 消息的数据契约

任务消息是可序列化的数据，而不是正在运行的函数、数据库连接或 HTTP 请求对象。一种简化的应用层消息格式如下（不代表 Celery 内部协议）：

```json
{
  "message_id": "msg-001",
  "job_id": "job-001",
  "task_type": "index_document",
  "schema_version": 1,
  "tenant_id": "tenant-001",
  "payload": {
    "document_id": "doc-001",
    "document_version": 3
  }
}
```

消息通常只传递执行所需的稳定标识与少量参数。大文件、原始模型输出和大型向量数组应放在合适的存储系统中，由 Worker 按标识读取。不要将数据库 Session、打开的文件对象、完整用户 JWT 或密钥作为消息参数。任务名称和参数 Schema 应保持生产者与 Worker 的兼容性；滚动升级时考虑旧消息仍可能在队列中。

| 标识 | 用途 |
| --- | --- |
| job_id（业务任务 ID） | 用户可查询的工作单元，贯穿整个生命周期 |
| message_id（消息 ID） | 标识一条发布消息，供投递追踪与消费去重使用 |
| attempt_id（执行尝试 ID） | 标识一次实际执行，用于日志、租约及故障诊断 |
| idempotency_key（业务幂等键） | 标识逻辑上不应重复产生副作用的一次操作 |

这些标识不要求全部相同。一次文档索引任务重试时可以保持 job_id 不变，但产生不同的执行尝试；同一业务操作也可能被不同消息触发。具体框架的任务 ID 与这些应用层标识之间需要建立明确映射。

### 3.4 工作队列、发布订阅与事件

工作队列（Work Queue）一般由多个消费者竞争获取工作，目的是分摊负载。通常一个消息在一次交付中只由一个消费者处理，但故障恢复可能使其交付多次。

发布订阅（Publish/Subscribe）面向一条信息的多个订阅者，例如文档索引完成后分别触发通知与统计更新。消息系统可以将事件路由至多个队列，或通过独立消费者组维护消费进度。

任务消息通常表达“请执行某个操作”的命令（Command），事件消息则表达“某件事情已经发生”的事实（Event）。两者都可使用消息中间件，但执行责任、订阅范围、失败处理和重放语义不同。

RabbitMQ 中生产者通常向 Exchange 发布，由绑定决定目标队列；Redis Streams 则通过流与消费者组消费。不要将某一种中间件的内部抽象当成所有消息系统的统一协议。

## 4. 消息投递、确认与故障恢复

### 4.1 发布者确认与消费者确认

从消息发布到业务处理完成，至少有两类确认：

- **发布者确认（Publisher Confirm）**：生产者获得 Broker 对消息受理的确认；具体持久性取决于队列类型、消息属性及复制等配置。
- **消费者确认（Consumer Acknowledgement，ACK）**：消费者向 Broker 表示该次交付可以按协议结束。

以 RabbitMQ AMQP 0-9-1 为例，两类确认分别服务于生产者到 Broker、Broker 到消费者的传递过程。发布确认不证明 Worker 已完成业务操作；消费者 ACK 也不自动证明业务写入成功，程序必须选择合适的确认时机。对于无法路由的消息，还应结合路由返回机制或正确的绑定配置检查，不能仅凭发布确认推断目标队列一定存在。

未确认的消息在连接断开、消费者丢失或租约超时等情况下，可能根据具体消息系统的规则再次交付。消费者也可按协议拒绝消息；拒绝后是否重新入队、丢弃或进入异常处理通道，由协议和配置决定。

### 4.2 提前确认与延迟确认

- 提前确认（Early ACK）：在实际执行之前确认消息。若确认后进程退出，尚未完成的工作可能丢失。
- 延迟确认（Late ACK）：在执行处理后确认消息，未确认工作有机会被重新交付；但业务结果提交成功到 ACK 完成之间仍存在故障窗口，重投递可能导致重复执行。

![图 3　提前确认的丢失风险与延迟确认的重复风险](assets/06-background-jobs/03-ack-failure-windows.svg)

图 3 是抽象的消息协议模型，假定 Broker 保留未确认消息并能在消费者故障后重新交付。具体框架可能对异常、超时、执行进程退出设置额外的确认规则，不能把该图当成 Celery 某个配置的全部行为。

### 4.3 投递语义

| 语义 | 含义（在约定的系统边界与故障假设下） | 主要风险 |
| --- | --- | --- |
| At-most-once（至多一次） | 消息被交付零次或一次 | 允许丢失 |
| At-least-once（至少一次） | 在所声明的可恢复故障条件下，消息至少被交付一次 | 可能重复交付与执行 |
| Exactly-once（恰好一次） | 在规定范围内，一条逻辑消息只产生一次所承诺的处理结果 | 实现边界与成本较高 |

必须明确“恰好一次”针对什么：消息接收、框架记录、事务提交，还是外部业务副作用。中间件在自身事务或消费协议范围内提供去重能力，不意味着调用外部模型、发送邮件或写入另一数据库也天然恰好一次。

例如，Worker 已成功写入索引，随后在 ACK 前崩溃。Broker 无法仅凭连接断开判断业务是否成功，只能按恢复策略再次交付。即使一条消息只交付一次，客户端重复提交或发布者因确认超时重发，也可能导致同一逻辑任务出现多份消息。

工程中常采用**可恢复的至少一次投递 + 幂等业务处理 + 持久状态核对**。这里的至少一次以消息已可靠受理、存储与恢复机制满足故障假设为前提，而不是无条件保证最终成功。

### 4.4 持久化与消息顺序

可靠性取决于完整链路：生产者如何确认发布结果，Broker 如何保存与复制数据，消费者如何确认，以及业务结果如何提交。持久队列并不意味着所有消息都已持久化；持久消息也不能消除磁盘故障、错误配置、过期删除或运维风险。

队列一般定义消息取出顺序，但多个 Worker 并发处理、预取、优先级与重投递均可能使完成顺序不同于入队顺序。如果同一设备、文档或会话的操作必须按顺序生效，应按业务实体划分执行通道、控制并发或使用版本号及条件更新，而不是依靠 FIFO 名称推导严格的业务顺序。

## 5. 任务生命周期与业务状态

### 5.1 独立的业务任务记录

消息系统内部的队列状态不足以表达用户真正关心的问题，例如文档解析完成了多少、是否等待审批、当前处理的是哪个文档版本，以及失败后能否继续。

对于需要查询、恢复、授权或审计的工作，建议在 PostgreSQL 等持久存储中建立业务任务记录。下面是一种示意模型，具体命名应由应用契约确定，不是 Celery 的内置状态。

| 业务状态 | 含义 |
| --- | --- |
| ACCEPTED | 请求已被可靠受理，但可能尚未发布消息 |
| QUEUED | 消息已满足约定的入队条件，等待执行或被预取 |
| RUNNING | 某次有效执行尝试正在处理任务 |
| RETRY_WAIT | 当前尝试失败，等待下一次重试 |
| CANCEL_REQUESTED | 已收到取消请求，仍需执行侧确认 |
| SUCCEEDED | 所需业务结果已经成功提交 |
| FAILED | 已终止重试，任务以失败结束 |
| CANCELLED | 任务已经按取消契约停止或不再启动 |

正常路径为 ACCEPTED → QUEUED → RUNNING → SUCCEEDED；暂时故障可从 RUNNING 进入 RETRY_WAIT，再返回 QUEUED 或由有效尝试恢复 RUNNING；永久故障或重试耗尽进入 FAILED。未开始任务也可取消，正在执行的任务先标记 CANCEL_REQUESTED，由执行端在安全点确认；结果已经成功提交时，应依据预先定义的竞争规则判定是否保持 SUCCEEDED。

状态更新应使用条件写入，例如只有持有当前 attempt_id 的 Worker 才能将 RUNNING 改为 SUCCEEDED，防止过期 Worker 覆盖新尝试的结果。发布确认与 Worker 开始执行也可能发生竞争，生产者不可无条件用 QUEUED 覆盖已经进入 RUNNING 或终态的记录。

### 5.2 任务记录的典型字段

| 字段 | 作用 |
| --- | --- |
| job_id、tenant_id、owner_id | 任务身份、租户归属与授权查询 |
| task_type、payload_ref、payload_version | 任务类型及输入引用，便于复现 |
| status、stage、progress | 整体状态、阶段及可选进度 |
| idempotency_key、request_fingerprint | 防止重复提交，检查同一键是否用于不同请求 |
| attempt_no、attempt_id、lease_expires_at | 当前执行尝试、所有权与失联检测 |
| created_at、started_at、finished_at | 计算排队及执行耗时 |
| next_retry_at、last_error_code | 下一次重试时间及结构化错误信息 |
| result_ref | 已提交业务结果的引用 |
| updated_at 或 version | 并发状态更新控制 |

任务进度可以使用已处理分块数与总分块数，也可以记录离散阶段。对于无法事先知道总步骤数的 Agent，不应虚构百分比，应报告真实阶段、已完成步骤及等待资源等信息。

### 5.3 业务状态与框架状态

Celery 的 Result Backend 可以帮助了解执行情况，但它不应自动成为业务数据库的替代品。框架状态可能过期、不完整或只反映最近一次框架记录。框架任务成功也不一定意味着业务整体成功，例如一个索引子任务成功但整个文档尚未构建完成。

后端应从持久业务记录返回明确的用户状态，将框架状态用于诊断或受控映射。特别要区分不存在的任务 ID 与已排队任务，不能把所有未知任务都显示为等待执行。

## 6. 幂等性、重复提交与重复执行

### 6.1 去重与幂等性

一个逻辑任务可能因客户端网络重试、生产者重发、调度器重复触发、消费者未确认或 Worker 重试而执行多次。去重（Deduplication）试图识别并过滤已处理的消息或请求；幂等性（Idempotency）强调同一逻辑操作被重复执行时，不会额外产生不期望的业务副作用。

例如，将文档版本 3 的固定分块写入索引，可以按稳定的分块标识覆盖更新，最终只保存一份逻辑结果。无条件向数据库插入一行或向用户发送通知，执行两次则可能产生两份副作用。

去重可以减少无谓计算和成本，但不能替代幂等逻辑。执行者可能在登记去重标记后、完成工作前崩溃；此时后续执行若全部跳过，工作就会丢失。

### 6.2 防止重复创建任务

创建任务通常使用 POST。客户端可在一次逻辑提交的多次网络尝试中携带相同的应用约定幂等键，例如 `Idempotency-Key` 请求头。服务端按租户、操作类型和幂等键建立唯一约束，并保存请求内容的规范化摘要。

- 相同键、相同逻辑请求：返回已有 job_id，不再次创建工作。
- 相同键、不同请求：拒绝冲突，例如返回 409。
- 不同键：按业务规则视为新请求；若文档版本本身也需去重，应另设业务约束。

仅执行“查询是否存在，然后插入”会有并发竞争，应让数据库唯一约束及事务参与决策。HTTP 幂等方法及 API 契约见 [BE-01《RESTful API 与接口设计》](01-api-design.md)。

### 6.3 防止重复产生业务副作用

有效的策略是让最终业务结果具有稳定的唯一身份，并尽量将处理记录与业务写入放在同一个事务中。例如索引分块表设置 `UNIQUE (tenant_id, document_id, document_version, chunk_id)`，使用受控 UPSERT 写入同一版本的分块。全部分块写入并验证后，再原子更新该版本的可用索引指针及任务状态，避免用户看到部分构建的索引。

下列 SQL 仅说明“处理记录与数据库副作用同一事务”的原理；假设相关表、唯一约束和参数已定义，省略连接及错误处理。外部计算和模型调用不包含在此事务中。

```sql
BEGIN;

INSERT INTO processed_operations (operation_id)
VALUES (:operation_id)
ON CONFLICT (operation_id) DO NOTHING
RETURNING operation_id;

-- 应用仅在 RETURNING 返回新记录时执行本事务内的业务写入。
-- 如果已经处理，则跳过重复写入。
-- 业务写入及成功状态更新与去重记录一起提交。

COMMIT;
```

如果业务写入失败，事务回滚时去重记录也回滚，后续重试仍有机会完成。该模式只覆盖同一事务内的副作用。真实系统还需处理并发控制、输入版本、去重记录保留期限与事务错误，参见 [DB-02《PostgreSQL 与数据库原理》](../03-data/02-postgresql.md)、[BE-04《SQLAlchemy 与数据库访问》](04-orm-and-migrations.md)。

对于长任务，不能为了去重而在调用外部服务期间一直持有数据库事务或锁。可以先用短事务申请租约，在事务之外计算，再以 attempt_id 或递增的所有权版本进行条件提交。租约过期不证明旧 Worker 已停止，因此仅有租约仍不足以避免重复副作用。

### 6.4 Redis 去重标记的限制

Redis 的 `SET NX` 配合有效期可用于短时协调、记录临时去重标记或减少重复请求，但需要考虑过期、实例故障、缓存淘汰与持久性。它与 PostgreSQL 不是同一个原子事务。

例如 Worker 写入 Redis 标记但尚未更新数据库就退出。如果其他 Worker 看到标记后永久跳过，结果可能始终缺失。因此 Redis 标记适合作为协调和优化手段；必须可靠完成的工作仍需持久业务记录、唯一约束及恢复机制。

### 6.5 外部副作用

发送邮件、调用计费 API、启动外部计算或修改外部系统时，本地事务无法直接控制对方。如果远程请求超时，调用方可能不知道操作是否已成功。

优先使用对方支持的稳定幂等键、请求标识及结果查询。对缺乏这些能力的服务，应根据风险选择对账、人工确认或业务补偿，而非无条件重试。不可逆的工业设备操作尤其不能因为进入后台队列而绕过授权与人工审批。

即使最终结果写入实现幂等，重复调用 LLM 或 Embedding 服务仍可能增加成本，输出也可能不同。应明确幂等覆盖的范围，并保存必要的中间结果与输入版本。

## 7. 数据库与消息队列的一致性

### 7.1 双写问题

创建后台任务一般涉及两类写入：在数据库创建业务记录，以及向 Broker 发布消息。

若先提交数据库再发布，进程可能在提交后、发布前退出，任务便长期停留在已受理状态。若先发布再提交，Worker 可能提前执行尚未提交的任务；数据库回滚后还可能留下孤立消息。

在数据库事务中直接调用 Broker，也不会让 Broker 的状态自动随本地事务回滚。调整两条语句的先后顺序不能消除双写故障窗口。

### 7.2 Transactional Outbox（事务发件箱）

一种解决思路是将待发布消息先作为 Outbox 记录写入业务数据库，与任务记录使用同一个本地事务。独立发布器负责持续将未发送的 Outbox 投递到 Broker。

![图 4　事务 Outbox 将任务记录与待投递消息合并为一个本地事务](assets/06-background-jobs/04-transactional-outbox.svg)

1. API 在同一事务中创建 job 与 outbox 记录。只有两者都提交成功，才按契约返回 ACCEPTED。
2. 发布器通过轮询数据库或受控变更数据捕获（CDC）领取待投递记录，按照稳定的 message_id 发布。
3. 得到符合约定的 Broker 确认后，发布器标记 outbox 已发送，并使用条件更新推进任务状态。
4. Worker 接收消息并执行幂等业务处理。发布器及恢复程序持续检查滞留记录，必要时重新发布或标记异常。

Outbox 将“业务记录与待发送意图”纳入本地事务，消除了两者分开提交的特定故障窗口，但不会让数据库与 Broker 成为一个事务。

例如发布器已成功发送，却在更新 outbox 前退出，恢复后可能再次发送同一 message_id。因此消费者仍需幂等。Outbox 还需要领取协调、退避、清理及滞留监控。

对于简单、失败可由用户重新提交的任务，直接发布也可能合理；此时接口必须明确受理失败与投递不确定的处理方式，而不是在发布失败时仍声称可靠受理。Outbox 是可靠异步受理的工程选项，不是每个 Web 接口必需的模式。

## 8. 重试、超时、死信与取消

### 8.1 重试与重新投递

重新投递（Redelivery）一般由消息系统在未确认交付失效等情况下触发。应用重试（Retry）由执行逻辑在检测到失败后，根据策略安排新的尝试。

例如 Worker 调用 Embedding API 收到临时限流错误，可以记录原因并安排稍后重试；如果 Worker 处理消息时突然失联，消息系统可能按确认或可见性机制重新交付。应用应分别跟踪执行次数与业务重试预算，不能只依赖框架 retry 计数限制所有异常重投递。

### 8.2 重试策略

| 错误类型 | 一般处理原则 |
| --- | --- |
| 短暂网络故障、服务端暂时不可用 | 有界重试；结果不确定时先考虑幂等与查询 |
| API 限流（如 429） | 尊重 Retry-After 等信号并控制整体速率 |
| 参数无效、文件损坏、不支持的格式 | 通常直接失败，等待修正输入 |
| 权限撤销、资源删除或版本过期 | 终止或进入明确定义的业务处理 |
| 程序缺陷、反复 OOM、持续崩溃 | 隔离并人工分析，防止重投递风暴 |

重试应设置最大次数或整体时间预算。常见退避方式是指数退避（Exponential Backoff）与随机抖动（Jitter）。例如第 k 次重试的延迟上界设为 min(60, 2 × 2^(k−1)) 秒，k 从 1 开始，前几次上界为 2、4、8、16 秒，直到 60 秒封顶。全抖动方式可在 0 至该上界间随机选择实际延迟。这些是示意参数，实际值需依据服务限流、截止时间和业务风险确定。

### 8.3 不同层次的超时

| 超时类型 | 控制对象 |
| --- | --- |
| HTTP 客户端或上游 API 超时 | 单次网络调用允许等待的时间 |
| Worker 软／硬时间限制 | 单次执行允许使用的时间，具体能力依赖执行池 |
| 可见性超时（Visibility Timeout） | 部分传输中未确认消息重新可交付的时间 |
| 执行租约（Execution Lease） | 某次尝试持有业务执行权的有效期 |
| 业务截止时间（Deadline） | 整个任务含排队、执行及重试的允许周期 |

可见性超时与执行限制是不同机制。可见性超时到达时，消息可能被另一个 Worker 再处理，原 Worker 未必已经停止。如果长任务超过可见性超时，可能出现并发重复执行；设置过长又会延迟故障恢复。应结合任务分块、确认机制及恢复目标选择。

外部操作一旦发出，即使本地超时或被强制终止，也不能保证对方停止执行。结果不确定时应采用第 6 节的处理方法。

### 8.4 死信与异常恢复

死信（Dead Letter）是按消息系统或应用策略转移到异常处理通道的消息，例如被拒绝且不重新入队、达到过期条件或超过某些队列限制的消息。死信队列（Dead Letter Queue，DLQ）常用于隔离异常消息。

不是所有 Broker 都提供原生 DLQ；即使提供，也不代表任务框架的每次业务失败都会自动进入该队列。RabbitMQ 可通过 Dead Letter Exchange 及路由配置实现相关机制；Celery 重试耗尽后的处理仍取决于确认策略与应用逻辑。

异常任务需要保留可追踪的身份、原因、输入版本与尝试历史。人工重放应先修正原因，重新检查权限与数据版本，继续使用合适的幂等键。不能无限重放，也不应将 DLQ 视为无限存储。

### 8.5 取消与检查点

取消后台任务不是撤销 HTTP 请求或删除记录。未开始的任务可记录取消状态，让 Worker 领取时检查；运行中的任务宜采用协作式取消（Cooperative Cancellation），在阶段之间或安全点读取请求、释放资源并更新最终状态。

强制杀死 Worker 可能使数据库、临时文件与外部操作处于不确定状态，不宜作为普通取消的默认方式。取消与成功提交可能同时发生，应定义竞争规则；已经成功提交的不可逆副作用不能仅凭 CANCELLED 标签被视为撤销。

对于文档解析、向量化等可分阶段恢复的工作，应持久保存必要的阶段结果或检查点。Worker 失联时由受控程序重新领取过期任务，从可验证的位置继续。心跳超时只能提示失联，不能证明旧尝试停止，恢复仍需所有权校验与幂等处理。

## 9. FastAPI 进程内后台任务

### 9.1 BackgroundTasks 的使用

FastAPI 提供 `BackgroundTasks`，基于 Starlette 的响应附加任务机制，使不需要阻塞客户端的工作在响应发送后执行。下面是教学用最小示例，展示将非关键诊断信息写入本地日志系统，不提供可靠审计存储。

```python
import logging
from fastapi import BackgroundTasks, FastAPI

app = FastAPI()
logger = logging.getLogger(__name__)


def write_diagnostic(event_id: str) -> None:
    logger.info("event_id=%s", event_id)


@app.post("/events/{event_id}/diagnostic")
async def record_diagnostic(
    event_id: str,
    background_tasks: BackgroundTasks,
):
    background_tasks.add_task(write_diagnostic, event_id)
    return {"scheduled": True}
```

`add_task()` 注册响应发送后的工作，而不是启动独立任务服务。`scheduled` 仅表达本进程已安排工作，不承诺崩溃后恢复。Starlette 的同步后台函数使用线程池，异步函数可被等待执行；不会自动获得独立进程资源。

同一响应的多个附加任务按注册顺序执行，前一个抛出异常会阻止后续任务执行。已经发送的响应不能改写为后台任务失败的响应。

### 9.2 适用场景与限制

它适合短小、允许偶尔丢失、无需持久状态的辅助操作，例如非关键诊断信息或可重新生成的辅助数据。不宜直接用于可靠订单处理、必须送达的通知、耗时 GPU 推理或需要跨服务恢复的 Agent 工作。

后台任务应自行获取与其生命周期匹配的数据库 Session 及其他资源，而不是保存已经结束的请求依赖；传递稳定标识而非请求中的临时对象。

`asyncio.create_task()` 则是事件循环的进程内调度机制，需要自行管理引用、异常、关闭与取消。它和 BackgroundTasks 都不提供持久化任务投递。

## 10. Celery 分布式任务队列

### 10.1 组件与工作机制

Celery 是 Python 生态中的任务队列框架。应用注册任务函数，生产者按照任务名称及参数发送消息，Worker 根据注册表找到相应处理函数并执行。

Celery 本身并不是消息代理，通常与 Redis 或 RabbitMQ 等传输后端组合。需要框架级状态与结果时，可配置 Result Backend；需要周期触发时可使用 Celery beat 等调度器。

### 10.2 最小任务定义与提交

下面以 Celery 5.6 和 Redis 为背景，仅展示任务定义、提交及执行的接口映射，不构建完整项目。依赖为 `celery[redis]`，假定本地已有可访问的 Redis 服务。

```python
# tasks.py
import os
from celery import Celery

celery_app = Celery(
    "handbook",
    broker=os.getenv("CELERY_BROKER_URL", "redis://localhost:6379/0"),
    backend=os.getenv("CELERY_RESULT_BACKEND", "redis://localhost:6379/1"),
)


@celery_app.task
def count_words(text: str) -> int:
    return len(text.split())
```

启动 Worker 的示意命令：

```bash
celery -A tasks:celery_app worker --loglevel=INFO
```

在生产者进程中提交任务：

```python
from tasks import count_words

result = count_words.delay("AI fullstack handbook")
print(result.id)
print(result.state)
```

`result` 是用于跟踪框架任务的 AsyncResult，而不是已经计算出来的整数。查询状态或结果需配置对应后端，并考虑结果过期等限制。

| 调用方式 | 含义 |
| --- | --- |
| `count_words("hello")` | 在当前进程直接调用，不发送消息 |
| `count_words.delay("hello")` | 提交任务消息的便捷方式 |
| `count_words.apply_async(args=["hello"], queue="text", countdown=5)` | 带路由与调度选项的提交，假设队列和消费者已配置 |
| `celery_app.AsyncResult(task_id)` | 按框架任务 ID 构造结果查询对象 |

不要在 Web 请求中调用 `result.get()` 阻塞等待长任务，否则会重新耦合请求与任务生命周期。也不应在普通 Worker 任务中同步等待同一受限执行池的子任务，以免资源耗尽或死锁。

示例中的 Redis URL 是本地教学默认值，非生产配置；真实环境需配置访问控制、安全连接及存储隔离。普通 Redis 缓存的淘汰策略也不一定适合保存可靠任务消息或状态。

### 10.3 内置状态及其边界

常见 Celery 状态包括 PENDING、STARTED、RETRY、SUCCESS、FAILURE 和 REVOKED。

PENDING 既可能表示等待执行，也可能是 Result Backend 不认识该 task_id；STARTED 默认不报告，可根据需要配置 `task_track_started`。因此不能将 PENDING 直接解释为“消息已经进入队列”，也不能用它证明任务存在。用户任务的权威状态应依据第 5 节的业务契约。

### 10.4 确认策略与 Redis 可见性超时

Celery 5.6 默认在任务执行前确认消息。通过任务级 `acks_late=True` 或应用配置 `task_acks_late=True` 可以改为延迟确认。采用该配置前，应确保任务能安全应对重复执行。

以下是 Celery 5.6 的特定行为，不能直接推广至所有队列：

- 延迟确认不等于失败自动重试。默认启用的 `task_acks_on_failure_or_timeout` 会影响失败或超时情况下的确认。
- 执行任务的子进程异常退出时，即使启用延迟确认也可能确认消息。若希望在这类情况下重新入队，应评估 `task_reject_on_worker_lost`；盲目启用可能形成持续崩溃的消息循环。
- Redis Broker 传输具有 visibility timeout 设置。未确认交付超过该时间可能重新投递，长任务或等待时间较长的 ETA 任务尤其需要关注。Celery 5.6 Redis 文档给出的默认值为 3600 秒，并不是 Redis 所有消息机制的统一默认值。

生产配置应按 Broker、Worker 执行池和版本重新核对，不能只开启一个参数便宣称实现至少一次或恰好一次业务执行。

### 10.5 重试与时间限制

Celery 可通过显式 `self.retry()` 或指定异常类型自动安排重试。下面片段复用前面的 celery_app；`fetch_text()` 是业务代码实现的读取函数，假定仅在可安全重试的暂时故障时抛出 TransientServiceError。

```python
class TransientServiceError(Exception):
    pass


@celery_app.task(
    autoretry_for=(TransientServiceError,),
    retry_backoff=True,
    retry_backoff_max=60,
    retry_jitter=True,
    max_retries=4,
)
def fetch_preview(document_id: str) -> str:
    return fetch_text(document_id)  # 业务函数，示意
```

该策略最多安排四次重试（含初次最多五次，未计入 Broker 重投递），并不意味着应捕获所有异常。真正的网络访问还需要设置连接及读取超时。

Celery 支持软、硬时间限制等机制，具体能力取决于执行池与平台。硬限制可能终止执行进程，因此仍需要业务清理、幂等及恢复策略。

### 10.6 Worker 并发、预取与调度

Worker 可以使用多个执行单元处理任务。Celery 的默认 prefork 模式常用于进程级并发；实际选型应根据 CPU、I/O、GPU 以及库兼容性决定。不要将普通 Celery 任务直接定义成 `async def` 并假定 Worker 像 FastAPI 一样自动运行协程，应核对执行池或适配方案。

预取（Prefetch）允许 Worker 提前保留消息以减少取消息等待，但可能造成长任务占据大量预留工作、其他 Worker 空闲或短任务等待。`worker_prefetch_multiplier` 等设置会影响预留行为，实际数量还与并发数、确认模式及传输实现有关。

对于长短耗时差异大的工作，可按队列划分资源，例如 text_io 用于调用模型，cpu_parse 用于文档解析，gpu_inference 用于受控 GPU 推理。不能无限增加进程数，进程级模型副本、连接数、GPU 显存和模型 API 配额均是约束。

定期任务由 Celery beat 等调度器发布。对同一计划需协调有效调度器实例，防止重复触发；前一次周期任务也可能尚未完成，应按需求限制重叠。短期延迟可使用 countdown/ETA；远期任务不宜无限提前保留在 Worker 中，通常更适合持久调度记录及到期投递。

### 10.7 撤销与结果后端

Celery revoke 可要求 Worker 跳过尚未执行的指定任务，但不会自动中止已经运行的任务。撤销依赖 Worker 接收控制信息与保存状态，不应作为唯一业务取消机制。terminate 可能终止执行进程，不适合作为普通用户取消的默认方式。

Result Backend 应设置合理保留期限，避免存储过大或敏感结果。长期业务结果应保存在业务数据库、文件或其他受控存储中。结果过期、后端不可用或未报告 STARTED，均不能直接推断业务失败。

本节示例用于解释机制，未进行实际 Broker 与 Worker 联调验证；使用前需根据官方文档和实际版本测试。

## 11. 消息中间件与执行方案选型

### 11.1 Redis List、Streams 与 RabbitMQ

| 方案 | 机制 | 适用条件与限制 |
| --- | --- | --- |
| Redis List | 列表及阻塞弹出等原语 | 简单队列；直接弹出后崩溃可能丢失工作，可靠消费需额外实现 |
| Redis Streams | 追加日志及消费者组 | 支持消费进度、待确认记录、确认与重新领取；持久性、重试与保留仍需配置 |
| Redis Pub/Sub | 即时发布订阅 | 允许丢失的临时通知；离线订阅者不能依赖历史消息恢复 |
| RabbitMQ | Exchange、Queue、消费者确认、发布确认及路由 | 需要较丰富交付控制与路由的场景；需部署和可靠性配置 |
| Celery + Redis/RabbitMQ | Python 任务抽象与底层传输的组合 | 需要任务注册、Worker、重试与结果查询的 Python 服务；需理解传输差异 |

Redis Streams 消费者组会记录尚未确认的交付。XACK 移除该组相应的待确认记录，并不等于删除 Stream 中的消息；通过 XAUTOCLAIM（Redis 6.2 起）等机制可以重新领取满足空闲时间条件的消息。还需考虑 Stream 裁剪、待确认消息及持久化配置。

Celery 的 Redis Broker 不是 Redis Streams 的同义词；它使用 Celery/Kombu 定义的传输机制，确认、可见性超时与路由应依据该传输文档理解。Redis 的数据结构及缓存原理仍归 DB-03。

### 11.2 如何选择后台执行方式

| 场景 | 建议方案 |
| --- | --- |
| 短耗时查询且必须立即返回结果 | 普通请求处理或请求内异步 |
| 可丢失的少量辅助操作 | FastAPI BackgroundTasks |
| 需持久跟踪但规模较小、工作模式简单 | 持久任务表与独立执行器，需自行设计领取、租约及恢复 |
| 大量独立 Python 任务，需要重试、队列与独立 Worker | Celery 等任务队列框架 |
| 高吞吐事件流、多独立消费者组和历史重放 | 评估日志型消息系统或 Streams |
| 跨阶段、长周期、等待人工审批的复杂业务 | 在任务执行机制之外引入持久化工作流或 Agent 编排 |

Celery 并非每个 AI 应用的必需组件。选择时应关注可靠性承诺、任务规模、运维能力、失败恢复成本与延迟要求，而不是单纯比较框架知名度。

## 12. AI 应用异步任务接口设计

### 12.1 提交与查询任务

| 接口 | 职责 |
| --- | --- |
| POST /documents/{document_id}/index-jobs | 创建文档索引任务 |
| GET /jobs/{job_id} | 查询状态、阶段、错误或结果引用 |
| POST /jobs/{job_id}/cancel | 请求取消 |
| GET /jobs/{job_id}/result | 查询已完成结果，或返回明确的未就绪状态 |

提交接口可使用 HTTP 202 Accepted，表达系统已经受理但尚未完成处理。RFC 9110 第 15.3.3 节说明 202 本身不保证最终执行成功，后续状态监视需由应用契约提供。也可在创建任务资源的语义下使用 201；这里选择 202 表达异步处理。

```http
HTTP/1.1 202 Accepted
Content-Type: application/json
Location: /jobs/job-001

{
  "job_id": "job-001",
  "status": "ACCEPTED",
  "status_url": "/jobs/job-001"
}
```

该响应假设 API 已成功提交任务与 Outbox，后续发布由独立程序完成。Location 在此为应用定义的任务资源链接，并非 202 强制要求的首部。若受理未成功，不应返回声称已可靠受理的响应。

客户端查询时可得到：

```json
{
  "job_id": "job-001",
  "status": "RUNNING",
  "stage": "embedding",
  "progress": {
    "completed_chunks": 40,
    "total_chunks": 100
  },
  "result_ref": null
}
```

状态可定期查询或通过 SSE 等方式推送。推送改善交互，不应是唯一状态来源；断线或刷新后仍应能查询持久状态。服务端实时通信归 [BE-07《流式响应与实时通信》](07-streaming-apis.md)。

所有状态、结果和取消操作都必须检查用户是否有权操作对应租户任务。Worker 也应验证资源归属、输入版本及必要的当前授权，不能因为消息来自内部 Broker 就默认可信。参见 [BE-05《认证、授权与会话管理》](05-authentication-and-authorization.md)。

### 12.2 RAG 文档入库任务

例如将设备手册入库拆为文件验证与解析、切分、Embedding、索引写入及版本发布。提交时记录 document_id、document_version、必要处理配置及模型版本引用。

各阶段保存可复用的中间结果，失败后仅重做无法验证的阶段；索引写入采用稳定分块标识与受控版本发布。如果用户在执行期间上传新版或删除文件，旧 Worker 不得覆盖更新版本的索引指针。对外可见的索引就绪状态应建立在完整业务结果提交之上，而非某条消息已 ACK。

这里只说明后台执行与可靠性边界，文档解析和向量检索在 [RAG-02《文档解析、切分与索引构建》](../07-rag/02-document-ingestion.md)、[DB-05《向量索引与 pgvector》](../03-data/05-vector-storage-and-pgvector.md) 等教程介绍。

### 12.3 长时间运行的 Agent

队列解决 Agent 工作如何受理、分配执行资源、重试及恢复；它不决定 Agent 如何规划、选择工具或完成推理。对于跨阶段、等待人工审批的 Agent，应持久保存必要的执行状态，避免长期占用 Worker 等待审批，审批完成后可以发起继续执行的任务。

恢复前要检查工具调用是否已经发生、结果是否可查询、是否允许重试及当前权限。不能简单重复整个 Agent Loop 来恢复所有故障，因为其中可能包含已经执行的外部副作用和模型成本。

## 13. 任务容量、监控与异常分析

### 13.1 排队与执行能力

在简化假设下，设 Worker 集群同时可执行 c 个任务，平均单任务占用一个执行单元 S 秒，理想处理能力约为 c/S 个任务每秒。

例如 4 个执行单元、每个任务平均耗时 2 秒，理论处理能力约为每秒 2 个任务。若持续以每秒 3 个任务提交，在不考虑其他限制的理想条件下，积压大致每秒增加 1 个任务。真实系统受到执行时间分布、资源竞争、外部限流、重试与消息处理开销影响，不能将此估算视为实测结果。

队列只能吸收有限的突发流量，不能解决长期能力不足。当入队速率持续不小于完成速率时，应减少提交、限制并发、增加有效处理能力、合并重复工作或优化任务耗时。也要避免无上限入队，为积压量、单租户并发和截止时间设置约束。

### 13.2 关键观测信号

| 指标 | 主要用途 |
| --- | --- |
| 待消费、未确认或预留消息数 | 判断积压和分配情况 |
| 最老待处理任务年龄、排队时间分布 | 判断等待是否过久 |
| 执行耗时与端到端耗时 | 区分计算慢、排队慢及重试延迟 |
| 成功率、失败率、重试率、异常重投递数 | 定位逻辑或依赖故障 |
| Worker 心跳、活跃并发、CPU／GPU／内存 | 判断执行资源与存活状态 |
| Outbox 滞留数、租约过期数、死信数 | 识别发布停滞与恢复异常 |
| 外部 API 请求量、限流与调用成本 | 防止重复执行及超额并发 |

排队时间与执行时间应分别记录。只监控队列深度可能遗漏已被预取却长期未完成的工作。日志可关联 job_id、message_id、attempt_id 和 trace_id，但不应记录敏感输入、密钥或完整文档内容。

### 13.3 常见故障定位

| 现象 | 优先检查 |
| --- | --- |
| 一直 ACCEPTED | Outbox 待发布记录、发布器、Broker 连通性 |
| 一直 QUEUED | 队列路由、Worker 订阅、资源、预取及积压 |
| 长期 RUNNING | 执行租约、心跳、外部调用超时和资源占用 |
| 同一任务产生多次结果 | 客户端幂等键、发布重试、未确认重投递、并发更新及唯一约束 |
| 重试或重投递持续增长 | 错误分类、重试预算、可见性超时、Worker 崩溃 |
| 框架显示 PENDING，业务已有结果 | Result Backend 配置、结果过期、ID 映射及业务状态 |
| 取消后仍发生外部操作 | 取消安全点、租约及已经发出的远程请求 |

测试应覆盖正常成功之外的失败窗口：消息重复发布、Worker 在数据库提交后但 ACK 前退出、外部服务超时、输入版本变更、取消与成功竞争、发布器在 Broker 确认后退出。测试框架及通用监控归 [EN-01《软件测试与质量保障》](../09-engineering/01-software-testing.md)、[EN-02《日志、监控与可观测性》](../09-engineering/02-observability.md)。

## 14. 知识自检

- 能否解释 `async def`、`asyncio.create_task()`、FastAPI BackgroundTasks 与独立任务队列的差异？
- 能否画出 Producer、Broker、Queue、Worker、Result Backend 和业务数据库的数据流？
- 为什么发布确认不能证明业务成功？提前 ACK 与延迟 ACK 各有哪些故障窗口？
- 为什么至少一次投递往往要求业务幂等？消息 ID 与业务幂等键有何区别？
- 如何解决业务记录创建与消息发布之间的双写问题？为何 Outbox 仍可能产生重复消息？
- Worker 写入结果后、确认消息前崩溃，如何避免重复产生副作用？
- 为什么网络超时不一定代表外部操作没有执行？重试、重投递与可见性超时有何区别？
- 为什么 Celery PENDING 不能证明任务已入队？如何设计可查询且可恢复的业务状态？
- 如何为 RAG 文档入库与长时间 Agent 任务设计提交、资源、查询及取消边界？
- 当入队速率长期超过处理能力，队列为什么不能从根本上解决积压？

掌握本篇的核心判断是：**请求内并发优化资源利用，后台任务改变业务生命周期，消息队列负责交付，Worker 负责执行，而最终结果的正确性需要业务状态、事务与幂等设计共同保证。**

## 参考资料

以下官方文档与规范查阅于 2026-11-30；涉及 API 或配置的描述以本文所列版本范围为准。

- [FastAPI：Background Tasks](https://fastapi.tiangolo.com/tutorial/background-tasks/)
- [Starlette：Background Tasks](https://www.starlette.io/background/)
- [Celery 5.6：First Steps with Celery](https://docs.celeryq.dev/en/stable/getting-started/first-steps-with-celery.html)
- [Celery 5.6：Tasks](https://docs.celeryq.dev/en/stable/userguide/tasks.html)
- [Celery 5.6：Calling Tasks](https://docs.celeryq.dev/en/stable/userguide/calling.html)
- [Celery 5.6：Configuration and Defaults](https://docs.celeryq.dev/en/stable/userguide/configuration.html)
- [Celery 5.6：Using Redis](https://docs.celeryq.dev/en/stable/getting-started/backends-and-brokers/redis.html)
- [Celery 5.6：Workers Guide](https://docs.celeryq.dev/en/stable/userguide/workers.html)
- [Celery 5.6：Optimizing](https://docs.celeryq.dev/en/stable/userguide/optimizing.html)
- [Celery 5.6：Periodic Tasks](https://docs.celeryq.dev/en/stable/userguide/periodic-tasks.html)
- [RabbitMQ：Consumer Acknowledgements and Publisher Confirms](https://www.rabbitmq.com/docs/confirms)
- [RabbitMQ：Reliability Guide](https://www.rabbitmq.com/docs/reliability)
- [RabbitMQ：Dead Letter Exchanges](https://www.rabbitmq.com/docs/dlx)
- [Redis：XACK](https://redis.io/docs/latest/commands/xack/)
- [Redis：XAUTOCLAIM](https://redis.io/docs/latest/commands/xautoclaim/)
- [AWS Prescriptive Guidance：Transactional Outbox Pattern](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html)
- [RFC 9110：HTTP Semantics，15.3.3 202 Accepted](https://www.rfc-editor.org/rfc/rfc9110.html#name-202-accepted)
