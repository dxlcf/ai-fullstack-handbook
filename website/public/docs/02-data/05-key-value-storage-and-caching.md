---
doc_id: DB-03
read_date: null
is_read: false
mastery: null
---

# 键值存储与缓存

- **教程 ID：** DB-05
- **学习优先级：** P0（核心）
- **所属模块：** 数据库与数据存储（`02-data`）
- **前置知识：** [DB-01《关系数据建模》](01-relational-data-modeling.md)、[DB-02《SQL 查询与数据操作》](02-sql-and-data-operations.md)、[CS-03《计算机网络》](../01-foundations/03-computer-networks.md)
- **适用范围：** 以 Redis Open Source 7.x、8.x 的通用核心机制为主，涉及版本差异时单独说明。参考 Redis 官方文档，查阅日期为 2026 年 11 月 30 日。
- **最后更新日期：** 2026-12-08

## 1. 学习目标与适用范围

在关系数据建模与 SQL 查询专题中，我们学习如何组织、查询与修改业务数据；数据库索引和事务专题则解释如何高效、正确地访问和持久化数据。

然而，在实际的 AI 全栈应用中，并不是所有数据都适合直接存储在关系数据库中，也不是每一次请求都需要重新查询数据库或调用大语言模型。

例如，一个 AI 知识库问答系统可能面临以下问题：

- 大量用户反复读取相同的知识库信息，导致数据库负载增加。
- 用户登录后，需要在多个后端服务之间共享登录状态。
- Agent 执行任务时，需要保存中间执行状态和任务进度。
- 用户频繁调用大模型接口，需要限制请求频率。
- 相同的文本被反复向量化，产生不必要的计算开销。
- 多个请求同时访问已经失效的缓存，导致数据库压力突然增大。

这些问题涉及缓存、内存数据存储、临时状态管理和并发操作。

键值存储（Key-Value Storage）通过键定位值，适用于按标识快速访问的数据；缓存（Cache）则通过复用此前读取或计算的结果降低访问延迟。键值存储是一种数据组织方式，缓存是一种系统优化策略，两者并不等同。Redis 是实现键值存储和分布式缓存的主要案例，本篇以 Redis 为主，理解通用机制及其工程边界。

**PostgreSQL 主要解决业务数据的可靠存储与查询问题，而 Redis 更擅长低延迟的数据访问、临时状态管理和高效的数据结构操作。**

学习本篇教程后，应当能够理解：

- Redis 的数据模型、体系结构及高性能原理。
- String、Hash、List、Set、Sorted Set 等核心数据结构。
- TTL、过期删除机制与内存淘汰策略。
- RDB、AOF 持久化机制及其可靠性边界。
- Cache Aside 等常见缓存设计模式。
- 缓存穿透、缓存击穿与缓存雪崩的产生原因及解决方法。
- Redis 与关系数据库之间的缓存一致性问题。
- 原子操作、事务、Lua 脚本与 Pipeline 的区别。
- Redis 在会话管理、限流、临时状态及 AI 应用中的使用方式。
- Redis 主从复制、Sentinel 和 Cluster 的基本作用。

本篇以键值模型、数据生命周期和缓存设计为主线，使用 Redis 说明具体实现。认证与授权归 [BE-09《认证、授权与会话管理》](../03-backend/09-authentication-and-authorization.md)，任务队列归 [BE-10《后台任务与消息队列》](../03-backend/10-background-jobs.md)，Agent 记忆策略归 [AG-04《状态、检查点与记忆》](../07-agent/04-state-and-memory.md)，分布式一致性与协调归 [SYS-03《分布式系统与微服务》](../09-system-design/03-distributed-systems.md)。

## 2. 键值存储模型与 Redis

### 2.1 什么是 Redis

Redis 是一种以键值模型为基础、主要在内存中处理数据的高性能数据存储系统，属于非关系型数据库（NoSQL）的重要代表。

Redis 最初的名称来自 Remote Dictionary Server，即远程字典服务器。

与普通的键值数据库相比，Redis 的重要特点是它不仅能够存储简单的字符串，还原生支持哈希、列表、集合、有序集合、流等多种数据类型，并提供针对这些数据类型的操作命令。

因此，Redis 也经常被称为**数据结构服务器（Data Structure Server）**。

| 特点 | 说明 |
|---|---|
| 内存数据存储 | 核心数据主要在内存中访问和处理 |
| 键值模型 | 通过 Key 定位对应的 Value |
| 丰富的数据类型 | 支持 String、Hash、List、Set、Sorted Set 等 |
| 低延迟访问 | 适合大量简单的数据读取和修改操作 |
| 数据过期 | 可以为数据设置有效时间 |
| 原子操作 | 支持原子计数、条件写入及脚本执行 |
| 持久化 | 可以通过 RDB、AOF 等方式将数据保存至磁盘 |
| 高可用与扩展 | 支持复制、Sentinel 和 Cluster |

Redis 不仅可以作为缓存使用，还可以承担会话存储、计数器、排行榜、临时状态管理和消息传递等职责。

### 2.2 Redis 的键值模型

Redis 的基本数据组织形式为：

$$
\text{Key} \longrightarrow \text{Value}
$$

其中，Key 是用于定位数据的标识，Value 是该 Key 对应的数据内容，可以是不同类型的数据结构。

例如：

| Key | Value | 数据类型 |
|---|---|---|
| `user:1001:name` | Alice | String |
| `user:1001:profile` | name、email、role 等字段 | Hash |
| `session:abc123` | 登录会话信息 | String |
| `article:1001:views` | 1280 | String |
| `knowledge:1001:tags` | Redis、AI、Python | Set |
| `model:usage:ranking` | 模型名称及调用次数 | Sorted Set |

这种模型类似于 Python 的字典：

```python
data = {
    "user:1001:name": "Alice",
    "article:1001:views": 1280,
}
```

但 Python 字典通常只存在于当前程序的内存中，而 Redis 是一个独立运行的服务器。多个应用进程可以通过网络访问同一个 Redis 实例。

除此之外，Redis 还提供过期管理、原子操作、持久化、复制和权限管理等能力。

### 2.3 Redis 与 PostgreSQL 的区别

| 比较维度 | Redis | PostgreSQL |
|---|---|---|
| 数据模型 | 键值及多种数据结构 | 关系模型 |
| 主要数据访问方式 | Key 和数据结构命令 | SQL |
| 主要存储介质 | 内存 | 持久化存储与内存缓冲区 |
| 复杂关联查询 | 不擅长通用关系查询 | 支持 JOIN 等复杂查询 |
| 数据约束 | 主要由应用程序设计 | 主键、外键、唯一约束等 |
| 事务机制 | 命令组隔离执行，不支持常规事务回滚 | ACID、MVCC、事务回滚 |
| 数据过期 | 原生支持 TTL | 通常由应用或数据库任务管理 |
| 容量成本 | 受内存容量和成本限制 | 更适合大规模持久化数据 |
| 典型应用 | 缓存、计数器、会话、临时状态 | 用户、订单、历史记录、业务数据 |

Redis 并不是 PostgreSQL 的简单替代品。两者在数据模型、查询能力、事务语义和可靠性方面存在显著差异。

例如，在 AI 对话应用中：

- 用户账户和完整对话历史通常保存在 PostgreSQL 中。
- 用户近期访问的对话信息可以缓存在 Redis 中。
- 用户会话和短期请求计数可以由 Redis 管理。
- 必须长期保留的 Agent 执行记录仍应存储在可靠的持久化系统中。

### 2.4 Redis 在 AI 全栈系统中的位置

![图 1　Redis 在 AI 全栈系统的数据存储层中的位置](assets/05-key-value-storage-and-caching/01-system-position.svg)

*图 1　Redis 在 AI 全栈系统的数据存储层中的位置*

在典型的 AI 全栈系统中，Redis 往往与关系数据库、向量数据库、对象存储等组件共同工作。应用程序应当根据数据的生命周期、访问频率、查询方式以及可靠性要求选择存储方案，而不是将所有数据统一放入同一种数据库。

## 3. 缓存的基本原理

### 3.1 什么是缓存

缓存（Cache）是指将已经获取或计算得到的数据保存在访问速度更快的存储位置，以便在后续请求中直接复用，减少重复读取和计算。

例如，用户访问知识库详情时，后端可能需要：

1. 查询 PostgreSQL 中的知识库记录。
2. 统计知识库中的文档数量。
3. 查询相关配置及权限信息。
4. 组织最终返回的数据。

如果同一份数据被频繁读取，并且允许在一定条件下复用之前的结果，就可以将适合缓存的查询结果保存到 Redis 中。

后续请求命中缓存时，便不需要再次执行完整的数据库查询过程。

缓存的核心思想是：

**通过额外的存储空间和一定的数据管理成本，减少重复的数据访问与计算开销。**

### 3.2 局部性原理

缓存能够发挥作用的重要理论基础是局部性原理（Principle of Locality）。

| 类型 | 含义 | 示例 |
|---|---|---|
| 时间局部性 | 最近访问过的数据可能很快再次被访问 | 热门知识库、活跃用户信息 |
| 空间局部性 | 访问某项数据后，可能继续访问与其相关的数据 | 同一设备的相关配置信息 |

CPU 缓存、操作系统页缓存以及应用层缓存都利用了类似的思想。

不过，应用层缓存主要根据业务访问规律设计，不一定具有硬件缓存中物理地址相邻的特征。

如果应用的数据访问完全随机、重复访问极少，或者每次访问都要求绝对最新的数据，那么引入缓存所带来的收益可能十分有限。

### 3.3 缓存命中与缓存未命中

当应用程序读取缓存时，通常存在两种结果。

- 缓存命中（Cache Hit）：缓存中存在可用的数据，可以直接返回。
- 缓存未命中（Cache Miss）：缓存中不存在可用的数据，需要访问原始数据源或重新计算。

缓存命中率（Cache Hit Ratio）的计算方式为：

$$
H=\frac{N_{\text{hit}}}{N_{\text{hit}}+N_{\text{miss}}}
$$

其中，$N_{\text{hit}}$ 表示命中次数，$N_{\text{miss}}$ 表示未命中次数。

例如，在 10 000 次缓存读取中，有 9 500 次成功命中，则缓存命中率为 95%。

### 3.4 缓存对系统性能的影响

假设每个请求首先访问 Redis，未命中时再查询 PostgreSQL，并将查询结果写入 Redis。

简化后的平均访问时间为：

$$
T_{\text{avg}}
=
T_c+(1-H)(T_d+T_w)
$$

其中：

| 符号 | 含义 |
|---|---|
| $T_c$ | 查询缓存的时间 |
| $T_d$ | 查询原始数据库的时间 |
| $T_w$ | 将结果写入缓存的额外时间 |
| $H$ | 缓存命中率 |

当命中率较高、数据库查询成本较大时，缓存通常能够明显降低平均访问时间。

![缓存命中率与平均访问延迟](assets/05-key-value-storage-and-caching/00-cache-hit-latency.svg)

*缓存命中率与平均访问延迟*

简化理论模型：Redis 读取 1 ms，数据库查询 40 ms，缓存回填 1 ms。数值为教学假设，并非实测结果。

| 缓存命中率 | 直接查询数据库 | 引入缓存后的平均延迟 | 理论上的原始数据库访问比例 |
|---|---:|---:|---:|
| 0% | 40 ms | 42.00 ms | 100% |
| 25% | 40 ms | 31.75 ms | 75% |
| 50% | 40 ms | 21.50 ms | 50% |
| 75% | 40 ms | 11.25 ms | 25% |
| 90% | 40 ms | 5.10 ms | 10% |
| 100% | 40 ms | 1.00 ms | 0% |

不考虑并发重建、主动刷新等情况。

如果命中率过低，引入缓存反而可能增加一次额外的网络访问和写入操作。

此外，平均延迟降低不代表 P99 等尾延迟指标一定改善。缓存失效、网络故障、热点请求和数据库排队仍然可能导致部分请求具有较高的响应时间。

因此，评价缓存效果时不能只关注平均延迟或命中率，还应关注数据库负载、尾延迟、内存开销以及数据新鲜度。

### 3.5 本地缓存与远程缓存

缓存不一定需要 Redis。Python 程序可以使用字典或 `functools.lru_cache` 实现进程内的本地缓存。

| 比较维度 | 本地缓存 | Redis 远程缓存 |
|---|---|---|
| 存储位置 | 应用进程内存 | 独立 Redis 服务 |
| 访问延迟 | 无远程网络开销 | 存在通信与序列化开销 |
| 数据共享 | 通常仅当前进程可见 | 多个服务或进程可以共享 |
| 数据一致性 | 多实例之间较难协调 | 共享数据更易集中管理 |
| 生命周期 | 通常随应用进程结束 | 独立于应用进程 |
| 部署复杂度 | 低 | 需要额外基础设施 |

![图 2　本地缓存与 Redis 远程缓存的区别](assets/05-key-value-storage-and-caching/02-local-remote-cache.svg)

*图 2　本地缓存与 Redis 远程缓存的区别*

实际系统还可以构建多级缓存，例如：

```text
L1：应用进程本地缓存
         ↓ 未命中
L2：Redis 共享缓存
         ↓ 未命中
L3：PostgreSQL 或其他数据源
```

多级缓存能够进一步降低访问延迟，但也增加了数据失效和一致性管理的复杂度。应当在单级缓存无法满足性能要求时，再根据实际需求引入多级缓存。

## 4. Redis 的体系结构与高性能原理

### 4.1 客户端与服务端架构

Redis 采用客户端—服务器（Client-Server）架构。

应用程序通过 Redis 客户端建立网络连接，向 Redis 服务端发送命令。服务端执行命令后，将结果返回给客户端。

![图 3　Redis 客户端、服务端与持久化组件的逻辑关系](assets/05-key-value-storage-and-caching/03-client-server.svg)

*图 3　Redis 客户端、服务端与持久化组件的逻辑关系*

Redis 默认使用 TCP 6379 端口，并通过 Redis 序列化协议（Redis Serialization Protocol，RESP）进行通信。RESP 定义了命令参数、字符串、整数、数组、错误等数据的编码方式，目前常见的协议版本为 RESP2 和 RESP3。

在 Python 中，可以通过 `redis-py` 客户端访问 Redis；在命令行中，可以使用 `redis-cli`。

TCP 连接、Socket、网络往返时间等基础知识可参考 [CS-03《计算机网络》](../01-foundations/03-computer-networks.md)。

### 4.2 Redis 为什么采用内存存储

传统关系数据库需要同时考虑磁盘存储、数据页、索引、事务日志以及复杂查询的执行成本。

Redis 的核心数据主要位于内存中，许多操作可以直接通过键或内存数据结构完成，不需要等待磁盘随机读取。

不过，不能简单地认为 PostgreSQL 每次查询都需要访问磁盘。PostgreSQL 同样具有数据库缓冲区，并且可以利用操作系统页缓存。

Redis 的性能优势来自多个因素共同作用，而不仅仅是内存存储。

### 4.3 Redis 是单线程的吗

这是 Redis 学习中最容易产生误解的问题之一。

在经典 Redis Open Source 的核心执行模型中，普通键空间命令主要由主线程串行执行。但是，Redis 并不是整个服务端只有一个线程。

现代 Redis 可以使用其他线程或后台进程处理网络 I/O、异步内存释放、AOF 相关工作以及 RDB 快照等任务，具体行为取决于版本、配置和功能。

| 工作内容 | 典型执行方式 |
|---|---|
| 普通命令执行 | 主线程串行处理 |
| 网络 I/O | 事件循环，可结合 I/O 线程 |
| RDB 后台快照 | 通常由子进程完成 |
| AOF 重写 | 通常由子进程完成 |
| 部分内存释放 | 可由后台线程完成 |
| 部分磁盘同步工作 | 可由后台线程处理 |

Redis 6.0 引入了可配置的网络 I/O 多线程机制，后续版本也不断优化网络处理能力。因此，理解 Redis 的并发模型时，应当区分网络 I/O 并发、命令执行并发以及后台任务并发。参见 [Redis 延迟诊断](https://redis.io/docs/latest/operate/oss_and_stack/management/optimization/latency/) 和 [Redis Persistence](https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/)。

### 4.4 I/O 多路复用

如果一个服务器需要同时处理数千个客户端连接，最简单的方式是为每个连接创建一个线程。

但是，大量线程会带来线程管理、上下文切换和同步等开销。

Redis 使用事件驱动机制和 I/O 多路复用（I/O Multiplexing）来管理大量连接。在 Linux 上，通常可以利用 `epoll` 等机制监听网络事件。

其基本思想是：应用程序不需要为每个连接单独阻塞等待，而是监听多个连接的就绪事件。当某个连接具有可读取或可写入的数据时，再进行对应处理。

![图 4　Redis 通过事件驱动机制处理多个客户端连接](assets/05-key-value-storage-and-caching/04-io-multiplexing.svg)

*图 4　Redis 通过事件驱动机制处理多个客户端连接*

相关的阻塞 I/O、非阻塞 I/O 和 I/O 多路复用原理可参考 [CS-02《操作系统原理》](../01-foundations/02-operating-systems.md)。

### 4.5 Redis 为什么快

Redis 的高性能主要来自以下几个方面。

| 性能机制 | 作用 |
|---|---|
| 内存访问 | 减少普通数据操作中的磁盘访问开销 |
| 高效数据结构 | 针对不同操作选择适合的数据组织形式 |
| 命令串行执行 | 减少核心命令处理过程中的锁竞争 |
| I/O 多路复用 | 高效管理大量网络连接 |
| 相对简单的命令模型 | 减少通用查询解析与优化成本 |
| Pipeline | 减少多次网络往返的开销 |
| 紧凑存储编码 | 减少部分小型数据对象的内存消耗 |

但串行执行也意味着，如果一个命令占用主线程时间过长，后续请求可能受到影响。

例如，对一个包含大量元素的集合执行全量读取，或者运行复杂的 Lua 脚本，都可能造成 Redis 的响应延迟明显增加。

因此，**Redis 的性能优势建立在合理的数据规模、命令复杂度和访问模式之上，并不意味着任意 Redis 操作都很快。**

## 5. Redis 的核心数据结构

### 5.1 Redis 数据结构总览

Redis 的五种经典数据类型是 String、Hash、List、Set 和 Sorted Set。

除此之外，现代 Redis 还提供 Stream、Bitmap、HyperLogLog、Geospatial、JSON、Time Series 等数据类型或数据操作能力。

| 数据类型 | 数据组织形式 | 典型应用 |
|---|---|---|
| String | 字节序列 | 缓存、计数器、验证码 |
| Hash | 字段与值的映射 | 对象属性、设备状态 |
| List | 有序序列 | 最近访问记录、简单队列 |
| Set | 无序且不重复的集合 | 标签、去重、成员判断 |
| Sorted Set | 按分值排序的唯一成员 | 排行榜、时间窗口 |
| Stream | 带消息 ID 的追加式记录 | 事件流、消息处理 |
| Bitmap | 位级操作 | 签到、状态统计 |
| HyperLogLog | 概率基数估计 | 独立访客数量估算 |
| Geospatial | 地理空间位置操作 | 附近位置查询 |

Redis 数据类型的具体能力和命令可参考 [Redis Data Types](https://redis.io/docs/latest/develop/data-types/)。

以下示例均为 Redis 命令，用于说明数据类型和命令语义，不依赖完整业务项目。

### 5.2 String：字符串

String 是 Redis 最基础、最常用的数据类型。

Redis String 是二进制安全的字节序列，因此不仅可以保存普通文本，还可以保存 JSON 序列化结果、数值表示以及二进制数据。

基本操作如下：

```redis
SET user:1001:name "Alice"
GET user:1001:name
```

这里的 `user:1001:name` 是 Key，`Alice` 是 Value。

如果需要存储复杂对象，可以将对象序列化为 JSON 字符串：

```redis
SET user:1001:profile '{"name":"Alice","role":"admin"}'
GET user:1001:profile
```

需要注意，使用普通 `SET` 保存的 JSON 对 Redis 而言仍然只是 String。Redis 不会自动理解其中的 JSON 字段，也不会自动为这些字段建立索引。

String 的另一个重要用途是原子计数。

```redis
SET article:1001:views 100
INCR article:1001:views
INCRBY article:1001:views 10
```

执行后，计数值为 111。

如果原始值能够被解释为合法整数，Redis 就可以通过 `INCR`、`DECR` 等命令直接修改它，而不需要应用程序先读取、计算再写回。

| 常用命令 | 作用 |
|---|---|
| `SET` | 设置字符串 |
| `GET` | 读取字符串 |
| `MSET` | 设置多个字符串 |
| `MGET` | 读取多个字符串 |
| `INCR` | 整数加 1 |
| `INCRBY` | 增加指定整数 |
| `DECR` | 整数减 1 |
| `APPEND` | 追加内容 |

单键 `GET`、普通 `SET` 和整数计数的命令复杂度通常为 $O(1)$。但大字符串的传输、分配和序列化仍然存在与数据大小相关的实际成本。

### 5.3 Hash：哈希

Hash 用于存储字段（Field）和值（Value）的映射，适合表示具有多个属性的对象。

例如，保存一台工业设备的当前状态：

```redis
HSET device:M001 status running
HSET device:M001 temperature 65.2
HSET device:M001 speed 1500
```

读取指定字段：

```redis
HGET device:M001 temperature
```

一次读取多个字段：

```redis
HMGET device:M001 status speed
```

读取整个对象：

```redis
HGETALL device:M001
```

从逻辑上看，Redis Hash 类似于一个嵌套字典。

```python
data = {
    "device:M001": {
        "status": "running",
        "temperature": "65.2",
        "speed": "1500",
    }
}
```

![图 5　Redis Hash 在一个 Key 下组织多个字段](assets/05-key-value-storage-and-caching/05-hash.svg)

*图 5　Redis Hash 在一个 Key 下组织多个字段*

Hash 的优势在于能够直接读取或修改对象中的部分字段，不必每次获取、反序列化和重新写入整个对象。

| 常用命令 | 作用 |
|---|---|
| `HSET` | 设置字段 |
| `HGET` | 读取字段 |
| `HMGET` | 读取多个字段 |
| `HGETALL` | 读取全部字段和值 |
| `HDEL` | 删除字段 |
| `HEXISTS` | 判断字段是否存在 |
| `HINCRBY` | 对整数字段进行增量修改 |
| `HLEN` | 获取字段数量 |

### 5.4 String 与 Hash 如何选择

假设要存储一份用户信息。

采用 String 时：

```redis
SET user:1001 '{"name":"Alice","age":28}'
```

采用 Hash 时：

```redis
HSET user:1001 name Alice age 28
```

两种方式保存的业务信息相似，但操作方式不同。

| 比较维度 | String + JSON | Hash |
|---|---|---|
| 整体读取 | 方便 | 需要读取多个字段 |
| 局部字段更新 | 通常需要反序列化并重新写入 | 原生支持 |
| 嵌套对象 | 由 JSON 表达 | 原生为平面字段映射 |
| 数据类型表达 | JSON 可表达布尔值、数组等 | 字段值通常按字节序列存储 |
| 常见用途 | 完整 API 响应缓存 | 频繁修改的对象状态 |

一般而言，如果一个对象主要被整体读取和替换，可以优先使用 String；如果需要频繁操作其中的独立字段，可以考虑 Hash。

### 5.5 List：列表

List 是由字符串元素组成的有序序列，支持从头部或尾部插入和移除元素，允许重复值。

例如，保存用户最近访问的知识库：

```redis
LPUSH user:1001:recent kb_001
LPUSH user:1001:recent kb_002
LPUSH user:1001:recent kb_003
```

此时列表为：

```text
[kb_003, kb_002, kb_001]
```

读取列表中的前三个元素：

```redis
LRANGE user:1001:recent 0 2
```

如果只希望保存最近 10 条记录：

```redis
LTRIM user:1001:recent 0 9
```

![图 6　Redis List 的双端操作方式](assets/05-key-value-storage-and-caching/06-list.svg)

*图 6　Redis List 的双端操作方式*

| 常用命令 | 作用 |
|---|---|
| `LPUSH` | 从左端插入 |
| `RPUSH` | 从右端插入 |
| `LPOP` | 从左端移除并返回元素 |
| `RPOP` | 从右端移除并返回元素 |
| `LRANGE` | 读取指定下标范围 |
| `LLEN` | 获取列表长度 |
| `LTRIM` | 保留指定范围 |
| `BLPOP` / `BRPOP` | 阻塞式弹出元素 |

通过 `LPUSH` 和 `RPOP` 可以形成先进先出（FIFO）的简单队列，通过 `LPUSH` 和 `LPOP` 则可以形成后进先出（LIFO）的栈。

但 List 本身不提供完整的消息确认、失败重试和任务恢复机制，不应直接将普通 List 等同于可靠任务队列。

### 5.6 Set：集合

Set 是不包含重复成员的无序集合。

例如，管理某个知识库的标签：

```redis
SADD knowledge:1001:tags AI Redis Python
SADD knowledge:1001:tags Redis
```

第二次添加 Redis 不会产生重复成员。

查询集合成员：

```redis
SMEMBERS knowledge:1001:tags
```

判断某个成员是否存在：

```redis
SISMEMBER knowledge:1001:tags Redis
```

Set 还支持集合之间的交集、并集和差集运算。

假设：

```text
A = {AI, Redis, Python}
B = {AI, PostgreSQL, Python}
```

![图 7　Set 的去重与集合运算](assets/05-key-value-storage-and-caching/07-set.svg)

*图 7　Set 的去重与集合运算*

| 常用命令 | 作用 |
|---|---|
| `SADD` | 添加成员 |
| `SREM` | 删除成员 |
| `SISMEMBER` | 判断成员是否存在 |
| `SCARD` | 获取成员数量 |
| `SMEMBERS` | 获取全部成员 |
| `SINTER` | 计算交集 |
| `SUNION` | 计算并集 |
| `SDIFF` | 计算差集 |

Set 适合用户行为去重、标签管理、在线成员集合和快速成员判断等场景。

但它不适合需要稳定顺序或者保存重复元素的业务。

### 5.7 Sorted Set：有序集合

Sorted Set（ZSet）是带有分值（Score）的唯一成员集合。

每个成员对应一个浮点数分值，Redis 根据分值维护成员的顺序。当多个成员的分值相同时，按照成员的字节字典序排列。

例如，统计不同大语言模型的调用次数：

```redis
ZADD model:usage 120 model_a
ZADD model:usage 350 model_b
ZADD model:usage 210 model_c
```

增加某个模型的调用次数：

```redis
ZINCRBY model:usage 1 model_a
```

查询排名前三的模型及其分值：

```redis
ZRANGE model:usage 0 2 REV WITHSCORES
```

![图 8　Sorted Set 根据成员的 Score 维护排序关系](assets/05-key-value-storage-and-caching/08-sorted-set.svg)

*图 8　Sorted Set 根据成员的 Score 维护排序关系*

| 常用命令 | 作用 |
|---|---|
| `ZADD` | 添加成员或更新分值 |
| `ZINCRBY` | 增加成员分值 |
| `ZSCORE` | 查询成员分值 |
| `ZRANK` | 查询升序排名 |
| `ZREVRANK` | 查询降序排名 |
| `ZRANGE` | 按排名或指定条件查询范围 |
| `ZREM` | 删除成员 |
| `ZCARD` | 获取成员数量 |

在常见操作下，Sorted Set 的单成员插入或分值更新复杂度为 $O(\log N)$。

Sorted Set 的典型用途包括排行榜、按时间排序的事件记录、延迟执行任务索引和滑动窗口限流。

例如，可以将请求时间作为 Score，将唯一请求 ID 作为 Member，从而按照时间范围统计请求数量。

需要注意，Sorted Set 的成员是唯一的，但 Score 可以重复。如果将时间戳同时作为成员，发生相同时间戳时可能覆盖之前的记录，因此应根据业务要求使用唯一成员标识。

### 5.8 Stream：流

Redis Stream 是一种带有消息 ID 的追加式日志数据结构，适合保存连续产生的事件。

例如，记录 Agent 的运行事件：

```redis
XADD agent:events * task_id 1001 status running
XADD agent:events * task_id 1001 status completed
```

读取事件：

```redis
XRANGE agent:events - +
```

Stream 中的消息具有可排序的 ID，消费者可以根据 ID 读取历史记录或继续获取后续消息。

与 Redis List 相比，Stream 额外支持消费者组（Consumer Group）、待确认消息和消息确认等机制。

| 命令 | 作用 |
|---|---|
| `XADD` | 追加消息 |
| `XRANGE` | 按 ID 范围读取消息 |
| `XREAD` | 读取消息 |
| `XGROUP` | 管理消费者组 |
| `XREADGROUP` | 消费者组读取 |
| `XACK` | 确认已处理消息 |
| `XTRIM` | 裁剪历史消息 |

Stream 的消费者组机制不意味着业务操作天然具备 exactly-once（恰好一次）执行语义。消费者仍然需要考虑重复处理、异常恢复和幂等性。

相关任务队列与消息处理机制在 [BE-10《后台任务与消息队列》](../03-backend/10-background-jobs.md)中进一步介绍。

### 5.9 Bitmap、HyperLogLog 与其他数据类型

Redis 还提供一些针对特定问题优化的数据操作能力。

| 类型 | 核心思想 | 典型场景 |
|---|---|---|
| Bitmap | 在字符串上进行位操作 | 签到记录、布尔状态 |
| HyperLogLog | 以较小空间估算集合基数 | 独立访客数 |
| Geospatial | 对地理位置进行空间查询 | 附近设备、附近门店 |
| JSON | 结构化 JSON 数据的路径访问和修改 | 文档对象 |
| Time Series | 面向时间序列的数据管理 | 监控指标、传感器数据 |

Bitmap 并不是一个普通的独立集合类型，其位操作建立在 Redis String 之上。HyperLogLog 则适合允许一定误差的去重计数，而不是精确保存和查询全部成员。

JSON 和 Time Series 等能力在 Redis 不同版本、发行形态及部署环境中的可用性存在差异，应查阅实际使用版本的官方文档。

### 5.10 Redis 数据类型与底层编码（了解）

Redis 对外提供逻辑数据类型，但内部可能根据对象规模、元素内容以及配置使用不同的存储编码。

例如，一个只有几个字段的 Hash 没有必要始终为每个字段建立独立的哈希表节点，使用紧凑连续的存储形式可能更加节省内存。

| 逻辑数据类型 | 典型内部编码或结构 |
|---|---|
| String | 整数编码、SDS 动态字符串 |
| Hash | Listpack、哈希表 |
| List | Quicklist、Listpack 等 |
| Set | 整数集合、哈希表、部分版本支持 Listpack |
| Sorted Set | Listpack、跳表与哈希表组合 |
| Stream | Radix Tree 与 Listpack 等 |

SDS（Simple Dynamic String）是 Redis 内部使用的动态字符串结构。Listpack 是一种紧凑的连续内存编码形式。Quicklist 则通过多个紧凑存储节点组织列表数据。

对于规模较大的 Sorted Set，Redis 通常使用跳表（Skip List）维护排序关系，同时通过哈希结构实现成员定位。

![图 9　大型 Sorted Set 的典型内部数据结构示意](assets/05-key-value-storage-and-caching/09-sorted-set-encoding.svg)

*图 9　大型 Sorted Set 的典型内部数据结构示意*

可以使用以下命令观察某个对象的逻辑类型和内部编码：

```redis
TYPE knowledge:1001:tags
OBJECT ENCODING knowledge:1001:tags
```

内部编码属于 Redis 的实现细节，会随着版本、配置和对象规模变化，不应将其视为稳定的业务接口。参见 [OBJECT ENCODING](https://redis.io/docs/latest/commands/object-encoding/)。

### 5.11 Redis 数据结构的选型

| 业务需求 | 优先考虑 |
|---|---|
| 缓存完整 API 响应 | String |
| 缓存 Embedding 计算结果 | String |
| 保存对象的独立属性 | Hash |
| 请求次数统计 | String |
| 最近浏览记录 | List |
| 用户访问行为去重 | Set |
| 模型调用排行榜 | Sorted Set |
| 按时间范围查询临时事件 | Sorted Set |
| 消息流与消费记录 | Stream |
| 大量二值状态 | Bitmap |
| 近似独立访客数 | HyperLogLog |

数据类型的选择应当围绕最常见的操作进行，而不是单纯考虑数据在现实世界中属于什么对象。

## 6. Redis Key 的设计与管理

### 6.1 Key 的命名规范

Redis 的 Key 可以采用具有业务语义的命名方式，通常使用冒号分隔不同层次。

例如：

```text
user:1001:profile
knowledge:2001:detail
session:abc123
agent:task:3001:state
ratelimit:user:1001:chat
cache:embedding:v1:4e074085
```

冒号只是常见的命名约定，并不意味着 Redis 自动创建了目录、表或层级结构。

对于多租户 AI 系统，可以采用更加明确的命名规则：

```text
app:tenant:resource:id:attribute
```

例如：

```text
copilot:tenant_01:device:M001:status
copilot:tenant_02:device:M001:status
```

这样可以避免不同应用、租户和资源之间发生 Key 冲突。

但 Key 前缀不是权限控制机制。真正的访问隔离仍然需要应用层授权、Redis ACL 或独立部署等措施。

### 6.2 常用 Key 管理命令

| 命令 | 作用 |
|---|---|
| `EXISTS key` | 判断 Key 是否存在 |
| `TYPE key` | 查询数据类型 |
| `DEL key` | 删除 Key |
| `UNLINK key` | 将 Key 从键空间移除，并异步释放相关内存 |
| `EXPIRE key seconds` | 设置过期时间 |
| `TTL key` | 查询剩余有效时间 |
| `PERSIST key` | 移除过期时间 |
| `SCAN` | 增量遍历键空间 |
| `DBSIZE` | 查询当前逻辑数据库的 Key 数量 |
| `MEMORY USAGE key` | 估算 Key 的内存使用量 |

对于包含大量元素的对象，删除操作可能带来较高的内存释放成本。在适用情况下，可以使用 `UNLINK` 减轻主线程同步释放内存的压力。

### 6.3 KEYS 与 SCAN 的区别

Redis 可以通过 `KEYS` 查找符合指定模式的 Key：

```redis
KEYS user:*
```

但 `KEYS` 需要遍历整个相关键空间。当数据量较大时，可能长时间占用命令执行线程。

生产环境中一般更适合使用 `SCAN`：

```redis
SCAN 0 MATCH user:* COUNT 100
```

`SCAN` 通过游标逐步遍历键空间，每次返回一部分结果以及下一次遍历所使用的游标，直到游标再次变为 0。

| 比较维度 | KEYS | SCAN |
|---|---|---|
| 遍历方式 | 一次性扫描 | 分批迭代 |
| 完整遍历复杂度 | $O(N)$ | $O(N)$ |
| 单次执行影响 | 可能较大 | 通常更容易控制 |
| 返回结果 | 一次性返回匹配结果 | 多次返回部分结果 |
| 遍历期间数据变化 | 单次命令视角 | 可能出现重复项或不确定结果 |
| 生产环境使用 | 谨慎 | 通常优先考虑 |

`COUNT` 是控制每次扫描工作量的提示，并不保证返回恰好指定数量的 Key。`SCAN` 也不是数据库快照，应用应能处理重复返回以及遍历期间发生的数据变化。参见 [SCAN](https://redis.io/docs/latest/commands/scan/)。

### 6.4 Redis 的逻辑数据库

Redis 单机模式支持多个编号形式的逻辑数据库，可以通过 `SELECT` 切换。

```redis
SELECT 0
```

但这些逻辑数据库仍共享同一个 Redis 服务实例的内存、计算资源和大部分配置，因此不能提供真正的资源隔离或安全隔离。

Redis Cluster 只支持编号为 0 的逻辑数据库。

在应用工程中，通常采用明确的 Key 命名空间，并根据业务可靠性和资源隔离需求选择不同 Redis 实例，而不是大量依赖逻辑数据库编号。

## 7. TTL 与数据过期机制

### 7.1 什么是 TTL

TTL（Time To Live，生存时间）用于描述一个 Key 的剩余有效时间。

例如，用户会话的有效期为 30 分钟，验证码的有效期为 5 分钟，数据库查询缓存的有效期为 60 秒。

这些数据不需要永久保存，Redis 可以为它们设置过期时间。

```redis
SET verification:example 583921 EX 300
```

该命令写入一个字符串，并设置其过期时间为 300 秒。

在有效时间结束之后，Redis 将该 Key 视为不存在。

### 7.2 TTL 的常用命令

| 命令 | 作用 |
|---|---|
| `SET key value EX seconds` | 写入数据，同时设置秒级有效期 |
| `SET key value PX milliseconds` | 写入数据，同时设置毫秒级有效期 |
| `EXPIRE key seconds` | 为已有 Key 设置秒级有效期 |
| `PEXPIRE key milliseconds` | 设置毫秒级有效期 |
| `EXPIREAT key timestamp` | 设置绝对过期时间 |
| `TTL key` | 获取剩余秒数 |
| `PTTL key` | 获取剩余毫秒数 |
| `PERSIST key` | 取消过期设置 |

例如：

```redis
SET cache:knowledge:1001 "knowledge data" EX 60
TTL cache:knowledge:1001
```

`TTL` 可能返回以下结果：

| 返回值 | 含义 |
|---|---|
| 非负整数 | 剩余有效时间，单位为秒 |
| `-1` | Key 存在，但没有设置过期时间 |
| `-2` | Key 不存在 |

### 7.3 更新数据时 TTL 会发生什么

Redis 并不是所有写入操作都会刷新或者保留原来的 TTL。

例如：

```redis
SET cache:user:1001 "Alice" EX 60
SET cache:user:1001 "Bob"
TTL cache:user:1001
```

第二次执行普通 `SET` 后，原有过期时间通常会被清除，`TTL` 返回 `-1`。

如果希望在替换内容时保留已有的过期时间，可以使用：

```redis
SET cache:user:1001 "Bob" KEEPTTL
```

相比之下，`INCR`、`HSET` 等直接修改已有数据结构的操作，一般不会清除整个 Key 的过期时间。

传统 Redis 的 TTL 主要作用于整个 Key。Redis 7.4 起支持通过 `HEXPIRE` 等命令对 Hash 的独立字段设置过期时间，这是需要注意的版本差异。参见 [SET](https://redis.io/docs/latest/commands/set/)、[EXPIRE](https://redis.io/docs/latest/commands/expire/) 和 [HEXPIRE](https://redis.io/docs/latest/commands/hexpire/)。

### 7.4 Redis 如何保存过期时间

从逻辑上看，可以将 Redis 的键空间理解为包含两类信息：

- Key 与 Value 之间的映射关系。
- 具有过期设置的 Key 与绝对过期时间之间的映射关系。

![图 10　Redis 键空间及过期信息的概念模型](assets/05-key-value-storage-and-caching/10-expiration-metadata.svg)

*图 10　Redis 键空间及过期信息的概念模型*

这里是用于理解机制的逻辑示意，并不限定 Redis 各版本具体的内存结构。

由于过期信息与绝对时间有关，Redis 服务停止期间，真实时间仍然会继续流逝。系统时钟发生大幅变化也可能影响过期行为。

### 7.5 惰性过期

惰性过期（Passive Expiration）是指在访问一个 Key 时，Redis 检查它是否已经超过有效期。

如果已经过期，则不再将其作为有效数据返回，并执行相应的过期处理。

![图 11　惰性过期的基本流程](assets/05-key-value-storage-and-caching/11-passive-expiration.svg)

*图 11　惰性过期的基本流程*

惰性过期的优点是不需要持续检查所有 Key，只有实际访问相关数据时才进行过期判断。

缺点是，如果某个已经过期的 Key 长期没有被访问，就可能暂时继续占用内存。

### 7.6 主动过期

为了处理长期不被访问的过期 Key，Redis 还会执行主动过期（Active Expiration）。

Redis 会在运行过程中周期性检查具有过期设置的部分 Key，并根据采样结果和内部时间预算清理过期数据。

它并不是为每个 Key 创建一个独立的定时器，也不是每隔固定时间完整扫描所有 Key。

Redis 将惰性过期与主动过期结合起来，在内存回收效率和命令执行性能之间取得平衡。

### 7.7 TTL 到期是否意味着内存立即释放

不一定。

需要区分两个概念：

- **逻辑过期：** 数据超过有效时间后，不再被正常访问视为有效数据。
- **物理清理：** Redis 实际移除对象及释放相关内存。

这两个过程不一定恰好发生在同一时刻。

因此，不能假设 Key 会在 TTL 到期的精确时刻触发一个可靠的业务事件。对于必须准时执行、必须确认完成的定时任务，需要使用具有相应可靠性保证的调度或任务处理系统。

## 8. Redis 内存管理与淘汰策略

### 8.1 为什么需要内存淘汰

Redis 的主要数据存储介质是内存，而内存容量有限。

如果应用持续写入数据，但从未主动删除旧数据，也没有设置合理的 TTL，Redis 的内存占用可能持续增长。

Redis 可以通过 `maxmemory` 配置内存使用限制，并通过 `maxmemory-policy` 决定内存不足时如何处理数据。

例如，以下为配置文件中的示意配置：

```conf
maxmemory 2gb
maxmemory-policy allkeys-lru
```

其含义是：当用于淘汰判断的内存使用量达到相关限制时，从整个键空间中根据 LRU 策略选择淘汰对象。

`maxmemory` 并不等同于操作系统层面的进程物理内存上限。复制缓冲区、持久化过程、内存碎片等因素可能使实际内存占用高于配置值。

### 8.2 过期与淘汰的区别

| 比较维度 | 过期（Expiration） | 淘汰（Eviction） |
|---|---|---|
| 触发原因 | 数据超过有效时间 | 内存容量压力 |
| 主要目的 | 生命周期管理 | 控制内存使用 |
| 是否要求 TTL | 通常需要 | 取决于策略 |
| 删除依据 | 过期时间 | 访问频率、时间或随机选择等 |
| 是否可能提前删除数据 | 不针对未到期数据 | 可以淘汰尚未过期的数据 |

例如，一个会话 Key 的 TTL 为 30 分钟，但如果实例采用允许淘汰该 Key 的策略，它仍可能在 30 分钟之前被删除。

因此，**TTL 并不保证数据至少能够存活指定时间。**

### 8.3 LRU：最近最少使用

LRU（Least Recently Used，最近最少使用）根据数据最近一次被访问的时间选择淘汰对象。

基本思想是：如果某个数据已经很长时间没有被访问，那么它在未来继续被使用的可能性可能较低。

![图 12　经典 LRU 算法优先淘汰最久未被访问的数据](assets/05-key-value-storage-and-caching/12-lru.svg)

*图 12　经典 LRU 算法优先淘汰最久未被访问的数据*

经典 LRU 可以利用哈希表和双向链表实现，其数据结构原理已在 [CS-05《数据结构》](../01-foundations/05-data-structures.md) 中介绍。

Redis 实际使用的是近似 LRU：通过采样等机制选择淘汰候选对象，而不是维护一个完全精确的全局访问顺序。

近似策略能够减少维护精确访问顺序的额外开销。

### 8.4 LFU：最不经常使用

LFU（Least Frequently Used，最不经常使用）更加关注数据的访问频率。

例如，有三个缓存项：

| 数据 | 最近访问情况 | 历史访问频率 |
|---|---|---:|
| A | 较早 | 高 |
| B | 最近 | 低 |
| C | 中等 | 中等 |

在简化条件下，LRU 可能优先淘汰 A，而 LFU 可能优先淘汰 B。

Redis 的 LFU 使用近似频率统计和衰减机制，而不是永久保存一个精确的累计访问次数。频率衰减可以避免历史热点数据长期占据缓存空间。

### 8.5 Redis 的主要淘汰策略

| 策略 | 候选数据范围 | 淘汰原则 |
|---|---|---|
| `noeviction` | 不主动淘汰 | 拒绝部分需要增加内存的写入 |
| `allkeys-lru` | 所有 Key | 近似 LRU |
| `allkeys-lfu` | 所有 Key | 近似 LFU |
| `allkeys-random` | 所有 Key | 随机淘汰 |
| `volatile-lru` | 设置了 TTL 的 Key | 近似 LRU |
| `volatile-lfu` | 设置了 TTL 的 Key | 近似 LFU |
| `volatile-random` | 设置了 TTL 的 Key | 随机淘汰 |
| `volatile-ttl` | 设置了 TTL 的 Key | 优先淘汰剩余有效期较短的数据 |

其中：

- `allkeys` 表示可以从全部 Key 中选择淘汰对象。
- `volatile` 表示仅从具有过期设置的 Key 中选择。
- `noeviction` 不会因为内存不足主动淘汰现有 Key，但某些写入可能失败，普通过期删除仍然会发生。

如果采用 `volatile` 类策略，但没有符合条件的 Key 可以淘汰，Redis 也可能拒绝相关写入。参见 [Key Eviction](https://redis.io/docs/latest/develop/reference/eviction/)。

### 8.6 如何选择淘汰策略

| 应用场景 | 建议策略或设计思路 |
|---|---|
| 通用数据库查询缓存 | 优先考虑 `allkeys-lru` |
| 热点长期比较稳定的缓存 | 可以考虑 `allkeys-lfu` |
| 纯缓存且访问规律缺少明显特征 | 根据实测比较随机与其他策略 |
| 不允许因内存不足而主动删除业务状态 | 考虑 `noeviction` 并设置容量告警 |
| 同时存放缓存与关键临时状态 | 优先考虑拆分实例 |

例如，数据库查询缓存被淘汰后可以重新查询数据库，但 Agent 的唯一执行状态被淘汰后，可能无法恢复任务。

因此，不应仅仅因为缓存和任务状态都可以保存于 Redis，就将它们放在同一个使用任意 Key 淘汰策略的实例中。

## 9. Redis 持久化机制

### 9.1 为什么内存数据库仍然需要持久化

Redis 的运行数据主要位于内存中。如果没有持久化或其他可靠的数据副本，当 Redis 进程停止、服务器断电或者发生故障时，内存中的数据可能全部丢失。

Redis 提供两种主要的持久化机制：

- RDB（Redis Database）：基于数据集快照的持久化。
- AOF（Append Only File）：基于写操作日志的持久化。

持久化的目的不是提高普通读写速度，而是提高数据恢复能力。

### 9.2 RDB：快照持久化

RDB 会在某个时间点将 Redis 的数据集保存为磁盘快照。

可以将其理解为对某个时刻数据库状态的完整记录。

![图 13　RDB 通过周期性数据快照提供恢复能力](assets/05-key-value-storage-and-caching/13-rdb-snapshots.svg)

*图 13　RDB 通过周期性数据快照提供恢复能力*

Redis 支持通过配置规则或手动命令触发快照。

```redis
BGSAVE
```

`BGSAVE` 通常通过后台子进程生成快照，使主进程能够继续处理客户端请求。

与之对应的 `SAVE` 会同步执行保存操作，可能阻塞正常服务，因此生产环境中需要谨慎使用。

### 9.3 RDB 与写时复制

Redis 后台生成 RDB 快照时，通常会使用操作系统的 `fork()` 机制创建子进程。

如果创建子进程时直接完整复制所有内存，开销会非常大。因此，操作系统可以使用写时复制（Copy-on-Write，COW）机制。

![图 14　后台快照过程中写时复制的简化原理](assets/05-key-value-storage-and-caching/14-copy-on-write.svg)

*图 14　后台快照过程中写时复制的简化原理*

父进程和子进程初始共享相应的物理内存页。当父进程需要修改某个共享页时，操作系统通过写时复制让父进程获得可独立修改的页面，子进程继续读取原来的快照视图。

因此，后台快照不需要一开始就完整复制整个数据集，但在写入频繁、数据集较大的情况下，COW 可能造成明显的额外内存消耗。

### 9.4 AOF：追加日志持久化

AOF 主要记录用于重建数据集的写操作。当 Redis 重新启动时，可以通过加载和重放 AOF 相关文件恢复数据。

例如，执行：

```redis
SET counter 100
INCR counter
INCR counter
```

可以从逻辑上理解为 AOF 保存了这些能够重建状态的操作。

最终恢复结果为：

```text
counter = 102
```

![图 15　AOF 的记录与恢复原理](assets/05-key-value-storage-and-caching/15-aof-replay.svg)

*图 15　AOF 的记录与恢复原理*

实际 AOF 采用 Redis 能够读取的文件编码，并不一定逐字保存用户在命令行输入的文本。

Redis 7.0 起采用多部分 AOF（Multi-Part AOF）机制，可以由基础文件、增量文件和清单文件共同管理持久化数据。

### 9.5 AOF 的磁盘同步策略

将数据写入操作系统缓冲区，并不等同于数据已经可靠写入磁盘。

Redis 可以通过 `appendfsync` 配置 AOF 的同步策略。

| 策略 | 基本行为 | 性能与可靠性特点 |
|---|---|---|
| `always` | 每批相关写入后进行磁盘同步 | 持久化要求较高，开销较大 |
| `everysec` | 通常每秒进行磁盘同步 | 性能与数据恢复能力之间的折中 |
| `no` | 主要由操作系统决定同步时机 | 开销较低，潜在数据丢失窗口较大 |

`everysec` 是常见的工程选择。在典型条件下，突然崩溃可能丢失最近约一秒的写入，但磁盘阻塞、系统故障等情况意味着这一时间不是绝对上限。

任何同步策略都不能单独保证数据在所有硬件故障、文件损坏及灾难场景下完全不丢失。

### 9.6 AOF 重写

如果 AOF 不断追加写操作，其文件体积可能持续增大。

例如，某个计数器执行了一万次增加操作。从恢复最终状态的角度看，未必需要保存所有中间增加过程。

```text
原始操作：

SET counter 0
INCR counter
INCR counter
...
```

可以用等效的当前状态表示：

```text
SET counter 10000
```

AOF 重写（AOF Rewrite）根据当前数据集生成更加紧凑的持久化表示，而不是简单地删除文件中的重复文本。

Redis 支持通过 `BGREWRITEAOF` 触发后台重写。重写期间产生的新写入也需要得到妥善记录，以便最终文件能够恢复正确的数据集。

### 9.7 RDB 与 AOF 的比较

| 比较维度 | RDB | AOF |
|---|---|---|
| 持久化思想 | 保存数据集快照 | 保存可重建数据集的操作与基础状态 |
| 数据丢失窗口 | 取决于最近一次成功快照 | 取决于同步策略等条件 |
| 文件体积 | 通常较紧凑 | 受写入模式、重写和配置影响 |
| 恢复方式 | 加载快照 | 加载基础文件及重放增量记录 |
| 运行开销 | 快照、fork、COW 等 | 日志写入、同步及重写等 |
| 典型用途 | 周期备份、快速加载数据集 | 提高近期写入的恢复能力 |

Redis 支持同时开启 RDB 和 AOF。在两者均启用的常规恢复场景下，Redis 通常优先使用 AOF 恢复，因为它通常包含更新的数据状态。参见 [Redis Persistence](https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/)。

### 9.8 持久化策略如何选择

| 业务场景 | 设计建议 |
|---|---|
| 完全可重新生成的缓存 | 可以考虑关闭持久化，但需评估冷启动压力 |
| 用户会话 | 根据是否允许用户重新登录选择 |
| Agent 临时运行状态 | 依据任务恢复要求选择持久化方式 |
| 重要业务数据 | 优先使用具有合适事务和可靠性保证的持久化数据源 |

持久化、复制和备份解决的是不同问题：

- 持久化用于重启后的数据恢复。
- 复制用于维护其他节点上的数据副本。
- 备份用于应对误删除、数据损坏及更广泛的故障。

Redis 开启 AOF 不意味着它自动具备与 PostgreSQL 相同的事务和可靠性语义。

## 10. 缓存设计模式

缓存设计不仅涉及数据如何存入 Redis，还涉及缓存、业务代码和原始数据源之间的职责关系。

常见的缓存设计模式包括 Cache Aside、Read Through、Write Through 和 Write Behind。

### 10.1 Cache Aside：旁路缓存

Cache Aside 是业务后端中非常常见的缓存模式。

在该模式下，应用程序负责同时访问缓存和原始数据库，并决定何时读取、回填或删除缓存。

读取流程如下：

![图 16　Cache Aside 的读取与缓存回填流程](assets/05-key-value-storage-and-caching/16-cache-aside.svg)

*图 16　Cache Aside 的读取与缓存回填流程*

更新数据时，常见做法是先提交原始数据库事务，再删除相关缓存。

```text
应用修改业务数据
        ↓
更新 PostgreSQL
        ↓
数据库事务提交成功
        ↓
删除对应 Redis 缓存
        ↓
后续读取重新加载最新数据
```

Cache Aside 的主要优势是应用程序可以灵活控制缓存内容、有效时间以及失效策略，缓存故障时还可以根据业务要求直接访问原始数据源。

但它不天然提供跨 Redis 和 PostgreSQL 的原子一致性。

### 10.2 Cache Aside 的基本实现

以下为 Python 风格的教学伪代码，`db` 和 `cache` 代表数据库及缓存访问接口。

```python
def get_knowledge(knowledge_id):
    key = f"knowledge:{knowledge_id}:detail"

    cached = cache.get(key)

    if cached is not None:
        return deserialize(cached)

    data = db.query_knowledge(knowledge_id)

    if data is not None:
        cache.set(
            key,
            serialize(data),
            ex=300,
        )

    return data
```

这段代码表达了最基本的缓存读取与回填逻辑。

它尚未处理并发缓存重建、缓存服务不可用、权限校验、空值缓存及数据更新竞争等工程问题，这些问题需要结合具体业务进一步处理。

### 10.3 Read Through：读穿透式缓存

Read Through 是指应用程序主要通过缓存抽象层读取数据。

当数据不存在时，由缓存抽象层负责调用原始数据源并填充缓存。

```text
应用程序
    ↓
缓存抽象层
    ├── 命中 → 返回数据
    └── 未命中 → 加载数据库 → 回填 → 返回
```

与 Cache Aside 的主要区别在于数据库加载逻辑的归属。

普通 Redis 服务不会自动查询 PostgreSQL，因此 Read Through 通常需要应用程序中的缓存库、数据访问层或者专门的中间件提供加载功能。

### 10.4 Write Through：写直达缓存

Write Through 是指应用通过缓存抽象层执行写入，由该层同步协调缓存与持久化数据源的更新。

其优点是读请求更容易直接获得新写入的数据。

缺点是写入链路更长，而且缓存与原始数据源之间仍然可能出现部分操作失败的问题。

### 10.5 Write Behind：异步回写缓存

Write Behind，又称 Write Back，是指数据首先写入缓存，然后通过异步机制批量写入原始数据库。

这种模式可以降低前台写请求延迟，并提高批量写入效率。

但如果尚未回写的数据发生丢失，原始数据库就可能无法恢复相关写操作。

因此，需要额外考虑日志、持久化、重试、顺序以及故障恢复机制。对于订单、资金和关键设备控制记录等不允许轻易丢失的数据，不能简单使用 Redis 内存写入替代可靠的持久化提交。

### 10.6 缓存模式对比

![图 17　四种典型缓存设计模式的职责关系](assets/05-key-value-storage-and-caching/17-cache-patterns.svg)

*图 17　四种典型缓存设计模式的职责关系*

| 模式 | 核心特点 | 适用场景 |
|---|---|---|
| Cache Aside | 应用主动管理缓存 | 通用业务后端 |
| Read Through | 缓存抽象层加载数据 | 统一的数据访问接口 |
| Write Through | 同步更新持久化数据源 | 需要读取新写入数据的场景 |
| Write Behind | 异步写回数据库 | 可接受异步持久化且具备恢复机制的场景 |

对于以 FastAPI、PostgreSQL 和 Redis 为主要技术栈的 AI 全栈应用，可以优先掌握 Cache Aside，再根据业务需求研究其他模式。

## 11. 缓存与数据库的一致性问题

### 11.1 为什么缓存会产生数据一致性问题

假设 PostgreSQL 中的设备状态为：

```text
device:M001 = running
```

Redis 中缓存了相同的数据：

```text
device:M001 = running
```

当设备停止运行时，PostgreSQL 中的数据被修改为：

```text
device:M001 = stopped
```

但 Redis 中仍然保存原来的 `running`。

此时，如果用户直接从缓存读取设备状态，就可能得到过时的数据。

这种现象称为缓存不一致或陈旧数据（Stale Data）。

### 11.2 为什么通常删除缓存，而不是直接更新缓存

更新数据库时，可以考虑以下两种方式：

| 方式 | 行为 |
|---|---|
| 更新缓存 | 数据库更新后，将新数据写入缓存 |
| 删除缓存 | 数据库更新后，删除缓存，由后续读取重新加载 |

直接更新缓存看起来更加高效，但在复杂业务中，缓存数据不一定与某一条数据库记录完全对应。

例如，知识库详情缓存可能包含知识库配置、文档数量、权限摘要及其他计算结果。修改其中一个数据库字段后，未必能够简单地构造完整、正确的新缓存值。

此外，多个并发写请求可能按照不同顺序完成数据库更新和缓存更新，从而将较旧的数据重新写入缓存。

删除缓存通常更容易维护业务逻辑，也能够使不再被访问的数据自然退出缓存空间。

### 11.3 为什么推荐先更新数据库，再删除缓存

如果采用先删除缓存、再更新数据库的顺序，可能出现以下竞争过程。

![图 18　先删除缓存、再更新数据库可能产生的并发不一致](assets/05-key-value-storage-and-caching/18-delete-before-update.svg)

*图 18　先删除缓存、再更新数据库可能产生的并发不一致*

在写请求 A 删除缓存后、更新数据库之前，读请求 B 访问缓存未命中，并从数据库读取旧数据，然后将旧数据重新写入 Redis。

当 A 最终完成数据库更新后，缓存仍然保留旧值。

因此，Cache Aside 中更常见的更新顺序是：

```text
更新数据库并提交 → 删除缓存
```

### 11.4 先更新数据库再删除缓存是否一定正确

也不一定。

即使采用推荐顺序，仍然可能出现如下竞争条件。

![图 19　先更新数据库再删除缓存仍然存在旧数据回填竞争](assets/05-key-value-storage-and-caching/19-stale-refill.svg)

*图 19　先更新数据库再删除缓存仍然存在旧数据回填竞争*

除此之外，还可能出现数据库更新成功，但 Redis 删除操作由于网络故障而失败的情况。

因此，先更新数据库再删除缓存是一种常见且相对容易管理的工程设计，而不是严格一致性的数学保证。

### 11.5 缓存一致性的常见处理方法

| 方法 | 作用 | 局限 |
|---|---|---|
| 设置 TTL | 限制单次缓存项的有效时间 | 无法阻止过期旧值被重新写入 |
| 更新后删除缓存 | 减少长期保留旧数据 | 存在竞争及删除失败问题 |
| 删除失败重试 | 提高缓存失效成功率 | 需要可靠的重试机制 |
| 延迟双删 | 尝试清除并发产生的旧值 | 延迟时间难以精确确定 |
| 数据版本控制 | 拒绝较旧版本覆盖新版本 | 需要维护可靠的版本判断规则 |
| CDC | 根据数据库变更事件失效缓存 | 引入事件同步链路和延迟 |
| Transactional Outbox | 可靠记录待发送的数据变更事件 | 需要事件处理、去重及恢复机制 |

CDC（Change Data Capture，变更数据捕获）通过获取数据库变更记录，将变更传播给其他系统。

Transactional Outbox（事务性发件箱）则可以在更新业务数据的同一个数据库事务中记录待处理事件，再通过独立机制执行缓存失效。

这些方案能够提高一致性维护能力，但也不能直接等同于跨数据库的强一致事务。

### 11.6 根据业务要求选择一致性级别

并不是所有数据都需要实时一致。

| 数据类型 | 一致性需求 | 缓存建议 |
|---|---|---|
| 知识库文档数量 | 通常允许短暂延迟 | 适合 TTL 缓存 |
| 历史设备统计结果 | 通常允许一定延迟 | 适合缓存 |
| 模型调用排行榜 | 可以接受近似实时 | 适合 Redis |
| 用户显示名称 | 通常允许短暂延迟 | 更新后失效缓存 |
| 用户权限与封禁状态 | 要求及时生效 | 权威校验或严格失效机制 |
| 资金及库存扣减 | 高一致性要求 | 依赖权威数据源的事务机制 |
| 关键工业控制状态 | 要求可靠和及时 | 不依赖普通缓存作为唯一判断依据 |

**缓存设计的核心问题不是如何让所有数据永远一致，而是如何根据业务允许的数据陈旧程度选择合适的机制。**

## 12. 缓存穿透、击穿与雪崩

缓存穿透、缓存击穿和缓存雪崩是后端开发中的三个经典问题。

它们的共同表现是原始数据库负载突然增加，但产生原因不同。

### 12.1 缓存穿透（Cache Penetration）

缓存穿透是指请求查询一个不存在于缓存中、也不存在于原始数据库中的数据，导致请求反复穿过缓存访问数据库。

例如，客户端反复请求一个不存在的知识库：

```text
knowledge:999999999
```

Redis 未命中，PostgreSQL 也没有对应记录。如果应用程序不保存不存在的查询结果，下一次请求仍然会继续访问数据库。

![图 20　缓存穿透：不存在的数据被反复查询](assets/05-key-value-storage-and-caching/20-cache-penetration.svg)

*图 20　缓存穿透：不存在的数据被反复查询*

常见解决方法包括参数合法性校验、空值缓存、布隆过滤器和请求限流。

### 12.2 空值缓存

当数据库确认某个数据不存在时，可以将“不存在”这一结果缓存一小段时间。

例如：

```redis
SET cache:knowledge:999999 "__NOT_FOUND__" EX 30
```

这里的 `__NOT_FOUND__` 是教学示例中的特殊标记，用于区分以下情况：

| 状态 | 含义 |
|---|---|
| Redis 没有 Key | 尚未获得查询结果 |
| 缓存了不存在标记 | 已确认原始记录不存在 |
| 缓存了有效对象 | 原始记录存在 |

实际应用中，可以使用带状态字段的序列化结构来避免特殊字符串与真实业务数据发生冲突。

空值缓存的有效时间通常应比正常数据更短，因为原本不存在的数据可能很快被创建。创建新记录时，也需要使对应的空值缓存失效。

数据库连接失败、查询超时和权限不足等情况不能直接当作“数据不存在”进行缓存。

### 12.3 Bloom Filter：布隆过滤器

布隆过滤器（Bloom Filter）是一种概率型数据结构，用于判断某个元素是否可能属于一个集合。

它由位数组和多个哈希映射组成。

插入元素时，通过多个哈希函数计算位数组中的位置，并将相应位置设置为 1。

查询元素时，再次计算这些位置：

- 如果至少有一个位置为 0，则该元素一定没有被加入过滤器。
- 如果所有对应位置都为 1，则该元素可能已经被加入过滤器。

![图 21　布隆过滤器使用多个哈希映射和位数组记录成员信息](assets/05-key-value-storage-and-caching/21-bloom-filter.svg)

*图 21　布隆过滤器使用多个哈希映射和位数组记录成员信息*

布隆过滤器可能产生假阳性（False Positive），即一个没有被加入的元素被判断为可能存在。

标准布隆过滤器在正确插入、不进行不安全删除且状态完整的条件下，不产生假阴性（False Negative）。

假设位数组长度为 $m$，插入元素数量为 $n$，哈希函数数量为 $k$，在理想化独立均匀哈希假设下，假阳性率近似为：

$$
p\approx \left(1-e^{-kn/m}\right)^k
$$

布隆过滤器适合大量无效查询的预筛选，但不能代替数据库确认，也不能代替权限检查。

在缓存穿透场景中，如果新创建的数据没有及时加入过滤器，过滤器便可能错误地拒绝真实存在的业务记录。因此，数据库与过滤器之间也需要维护同步关系。

### 12.4 缓存击穿（Cache Breakdown）

缓存击穿通常指某个高频访问的热点 Key 失效时，大量并发请求同时未命中缓存，并同时访问原始数据库。

这种现象也常被称为缓存重建风暴（Cache Stampede）或惊群问题（Thundering Herd）。

例如，一个热门知识库详情每秒收到大量请求。当它的 TTL 到期时，所有并发请求可能都尝试重新查询数据库。

![图 22　缓存击穿：单个热点数据失效引发并发访问压力](assets/05-key-value-storage-and-caching/22-cache-breakdown.svg)

*图 22　缓存击穿：单个热点数据失效引发并发访问压力*

### 12.5 互斥重建与请求合并

解决缓存击穿的常见方式之一是限制同一个 Key 的并发重建数量。

基本流程如下：

1. 请求查询 Redis，发现缓存未命中。
2. 尝试取得该 Key 的重建锁。
3. 成功取得锁的请求再次检查缓存，确认仍未命中。
4. 查询数据库并回填缓存。
5. 释放锁。
6. 其他请求通过短暂等待、有限重试或复用正在执行的加载结果获得数据。

![图 23　通过互斥重建减少重复数据库查询](assets/05-key-value-storage-and-caching/23-singleflight.svg)

*图 23　通过互斥重建减少重复数据库查询*

对于单个进程，可以通过 Singleflight（请求合并）等机制，使多个相同请求共享一个正在执行的计算任务。

对于多个后端实例，则需要考虑跨进程的协调机制，例如 Redis 条件写入和具有有效期的锁。

需要注意，即使采用重建锁，也需要限制等待时间，并处理锁过期、重建失败和 Redis 不可用等异常。

### 12.6 逻辑过期与异步刷新

对于访问频率极高、允许短时间读取旧数据的业务，可以采用逻辑过期。

缓存对象中除了数据本身，还包含业务定义的过期时间：

```json
{
  "data": {
    "document_count": 1250
  },
  "expires_at": 1796025600
}
```

当业务判断数据已经逻辑过期时，可以暂时返回原有数据，并由一个受协调的后台任务重新加载缓存。

这种思想也称为 Stale-While-Revalidate（在重新验证期间提供旧数据）。

| 比较维度 | 普通 TTL 失效 | 逻辑过期与刷新 |
|---|---|---|
| 数据到期后 | 缓存未命中 | 可暂时返回旧值 |
| 用户等待 | 可能等待重建 | 通常无需等待完整重建 |
| 数据新鲜度 | 由回填及失效机制决定 | 明确允许一定陈旧时间 |
| 设计复杂度 | 较低 | 较高 |
| 适用场景 | 普通缓存 | 高热点且容许陈旧数据 |

逻辑过期需要设置可接受的最大陈旧时间，并处理刷新持续失败的情况，不能无限期提供过时数据。

### 12.7 缓存雪崩（Cache Avalanche）

缓存雪崩是指大量缓存数据在短时间内同时失效，或者缓存服务整体不可用，使大量原本由缓存承担的请求转移到数据库。

例如，在系统启动时批量加载大量设备配置信息，并为所有缓存设置相同的 TTL：

```text
device:001:config → TTL 3600
device:002:config → TTL 3600
device:003:config → TTL 3600
...
```

如果这些数据在同一时刻写入，就可能在相近的时间一起过期。

### 12.8 TTL 随机化

解决批量过期问题的常见方法是为基础 TTL 增加随机扰动（Jitter）。

例如：

$$
TTL=T_{\text{base}}+U(0,\Delta T)
$$

其中，$U(0,\Delta T)$ 表示指定范围内的随机值。

Python 示例：

```python
import random

ttl = 3600 + random.randint(0, 600)
```

这样，不同数据的有效时间被分散在 3600 至 4200 秒之间。

![图 24　TTL 随机化分散缓存过期时间（概念示意，非实测数据）](assets/05-key-value-storage-and-caching/24-ttl-jitter.svg)

*图 24　TTL 随机化分散缓存过期时间（概念示意，非实测数据）*

TTL 随机化能够减少集中到期，但不能解决 Redis 整体宕机造成的缓存雪崩。

对于缓存服务故障，还需要高可用部署、数据库访问限流、服务降级、缓存预热以及必要的本地缓存等措施。

### 12.9 三种缓存问题的对比

![图 25　三种典型缓存故障的机制区别](assets/05-key-value-storage-and-caching/25-cache-failures.svg)

*图 25　三种典型缓存故障的机制区别*

| 比较维度 | 缓存穿透 | 缓存击穿 | 缓存雪崩 |
|---|---|---|---|
| 原始数据是否存在 | 通常不存在 | 存在 | 通常存在 |
| 影响范围 | 无效查询 | 单个或少数热点 Key | 大量 Key 或整个缓存服务 |
| 主要原因 | 查询不存在的数据 | 热点缓存失效 | 集中到期或服务故障 |
| 主要解决方法 | 空值缓存、布隆过滤器 | 互斥重建、请求合并 | TTL 随机化、高可用、降级 |

## 13. Redis 原子操作、事务与 Pipeline

### 13.1 什么是原子操作

原子操作（Atomic Operation）在并发语境下，表示相关操作不会被其他并发操作在中间插入执行，从而使其他客户端只能观察到操作执行前或执行后的状态。

例如，需要对模型调用次数加 1。

如果应用程序执行：

```python
count = int(redis.get("model:requests"))
redis.set("model:requests", count + 1)
```

那么整个过程包含读取和写入两个独立命令，并不是一个原子操作。

假设初始计数为 100：

![图 26　多个独立命令组成的读—改—写操作可能发生丢失更新](assets/05-key-value-storage-and-caching/26-lost-update.svg)

*图 26　多个独立命令组成的读—改—写操作可能发生丢失更新*

Redis 提供原子的整数增加命令：

```redis
INCR model:requests
```

两个客户端各执行一次 `INCR`，在没有其他修改或故障的情况下，最终结果为 102。

因此，在 Redis 中应优先使用能够直接表达业务操作的原生命令，而不是在应用层拆分为多个读写步骤。

### 13.2 SET NX 与条件写入

`SET` 命令支持条件选项：

| 选项 | 含义 |
|---|---|
| `NX` | 仅当 Key 不存在时写入 |
| `XX` | 仅当 Key 已存在时写入 |
| `EX` | 设置秒级有效期 |
| `PX` | 设置毫秒级有效期 |
| `KEEPTTL` | 保留原来的过期时间 |

例如：

```redis
SET lock:knowledge:1001 owner_a NX PX 5000
```

其含义是：

- 仅当锁 Key 不存在时写入。
- 锁持有者标识为 `owner_a`。
- 锁的有效期为 5000 毫秒。

这里，条件判断、数据写入和有效期设置由同一个命令完成。

相比之下，以下两个命令之间存在失败窗口：

```redis
SETNX lock:knowledge:1001 owner_a
EXPIRE lock:knowledge:1001 5
```

如果第一个命令成功，第二个命令尚未执行时应用崩溃，锁可能长期无法正常释放。

### 13.3 Redis 事务：MULTI 与 EXEC

Redis 支持通过 `MULTI` 和 `EXEC` 将多个命令组成一个事务执行。

```redis
MULTI
INCR model:requests
INCR model:success
EXEC
```

在执行 `EXEC` 之前，相关命令主要进入事务队列。

执行 `EXEC` 后，事务中的命令按顺序执行，其他客户端的普通命令不会插入这些命令之间。

![图 27　Redis 事务在执行阶段隔离其他普通命令](assets/05-key-value-storage-and-caching/27-transaction.svg)

*图 27　Redis 事务在执行阶段隔离其他普通命令*

常见命令包括：

| 命令 | 作用 |
|---|---|
| `MULTI` | 开启事务 |
| `EXEC` | 执行已排队的命令 |
| `DISCARD` | 放弃尚未执行的事务 |
| `WATCH` | 监视指定 Key 的变化 |
| `UNWATCH` | 取消监视 |

### 13.4 Redis 事务与 PostgreSQL 事务的区别

Redis 事务并不是关系数据库事务的直接等价物。

例如：

```redis
SET name "Alice"

MULTI
INCR counter
INCR name
SET status "completed"
EXEC
```

其中，`INCR name` 会因为 `Alice` 不能被解释为合法整数而产生执行错误。

但是，其他能够正常执行的命令不会因此自动回滚。

Redis 会区分事务排队阶段的错误和事务执行阶段的错误。前者在相应情况下可能导致事务不执行，后者通常不会回滚已经执行的其他命令。参见 [Transactions](https://redis.io/docs/latest/develop/using-commands/transactions/)。

| 比较维度 | Redis 事务 | PostgreSQL 事务 |
|---|---|---|
| 执行机制 | 多个命令连续执行 | 数据库事务执行机制 |
| 并发隔离 | 执行阶段不插入其他普通命令 | 多种隔离级别及 MVCC |
| 运行时错误 | 通常不会自动回滚其他命令 | 支持事务回滚 |
| 复杂条件逻辑 | 通常结合 WATCH 或脚本 | SQL、锁及事务控制 |
| 持久性 | 取决于持久化、复制等机制 | 由数据库事务及持久化配置决定 |

PostgreSQL 的事务、ACID 和隔离级别可参考 [DB-04《数据库事务、并发控制与持久化》](04-transactions-and-durability.md)。

### 13.5 WATCH：乐观并发控制

Redis 的 `WATCH` 可以监视指定 Key。

如果这些 Key 在 `WATCH` 之后、`EXEC` 之前被其他操作修改，事务将不会正常执行，客户端可以重新读取并尝试提交。

例如：

```redis
WATCH counter
GET counter

MULTI
SET counter 101
EXEC
```

这里假设 `GET counter` 返回 100，并且应用程序根据该值计算出 101。

如果在此期间其他客户端修改了 `counter`，受监视的事务会被中止。

这种思路属于乐观并发控制（Optimistic Concurrency Control）：先假设竞争不会发生，如果检测到竞争，则放弃并重新尝试。

对于简单计数器，直接使用 `INCR` 更合适；对于无法通过一个原生命令表达的条件修改，可以考虑 `WATCH` 或 Lua 脚本。

### 13.6 Lua 脚本

Redis 支持在服务端执行 Lua 脚本。

Lua 脚本能够将读取、判断和写入等操作组合成一个不可被其他普通命令插入的执行过程。

例如，在释放一个 Redis 锁时，需要先确认锁仍然属于当前持有者，再删除 Key。

如果直接执行：

```redis
DEL lock:knowledge:1001
```

可能发生错误：原有锁已经到期，其他请求获得了新的锁，但之前的持有者又删除了新锁。

可以通过 Lua 将比较和删除组合在一起：

```lua
if redis.call("GET", KEYS[1]) == ARGV[1] then
    return redis.call("DEL", KEYS[1])
else
    return 0
end
```

其中：

- `KEYS[1]` 为锁对应的 Key。
- `ARGV[1]` 为当前锁持有者的唯一标识。

Redis 可以通过 `EVAL`、`EVALSHA` 等方式执行脚本。

Lua 的主要优势是将多步骤条件操作放到服务端完成，从而减少竞争窗口与网络往返次数。

但脚本执行期间可能阻塞其他普通命令，因此应避免复杂计算、长时间循环及超大规模数据访问。脚本产生运行时错误时，也不能假定之前完成的写入会自动回滚。参见 [Scripting with Lua](https://redis.io/docs/latest/develop/programmability/eval-intro/)。

### 13.7 Redis 锁的使用边界

基于 `SET NX PX` 和持有者校验的锁可以用于普通缓存重建协调，但不能直接认为它适合所有分布式锁场景。

例如，持有者因为长时间暂停而没有及时完成业务操作，其锁可能已经到期，另一个客户端获得了新锁。此时两个客户端仍然可能同时执行相关外部操作。

即使旧持有者无法错误删除新锁，也不代表旧持有者一定无法继续写入数据库或调用设备接口。

此外，Redis 异步复制和故障转移也可能影响锁的可靠性。

对于重要业务，需要根据故障模型考虑锁续期、版本校验、隔离令牌（Fencing Token）以及权威数据源的并发控制。

本篇只介绍 Redis 提供的基础协调能力，分布式锁与一致性的通用原理见 [SYS-03《分布式系统与微服务》](../09-system-design/03-distributed-systems.md)。

### 13.8 Pipeline：流水线

Redis 客户端与服务端之间存在网络往返时间（Round-Trip Time，RTT）。

如果客户端连续执行多个命令，并且每执行一个命令都等待返回，那么网络通信可能成为主要性能瓶颈。

例如，需要读取三个用户的数据：

```redis
GET user:1001
GET user:1002
GET user:1003
```

普通逐条调用需要多次请求和响应过程。

Pipeline 可以在不等待每一条命令返回的情况下连续发送多个命令，然后统一读取相应结果。

![图 28　Pipeline 通过批量发送命令降低网络等待开销](assets/05-key-value-storage-and-caching/28-pipeline.svg)

*图 28　Pipeline 通过批量发送命令降低网络等待开销*

假设执行 $N$ 个独立命令，单条命令平均执行时间为 $T_e$，网络往返时间为 $T_r$。

逐条执行的简化时间模型：

$$
T_{\text{normal}}\approx N(T_r+T_e)
$$

理想化的 Pipeline 模型：

$$
T_{\text{pipeline}}\approx T_r+NT_e
$$

实际性能还受到数据传输规模、客户端缓冲、服务器排队和批次大小等因素影响。

### 13.9 Pipeline 是否具有原子性

普通 Pipeline 的主要目的在于提高通信效率，并不天然保证一组命令具有事务隔离性。

| 机制 | 核心目的 |
|---|---|
| 原生命令 | 执行单个原子操作 |
| MULTI / EXEC | 将多个命令隔离执行 |
| WATCH | 检测并发修改 |
| Lua | 在服务端执行复杂条件操作 |
| Pipeline | 减少网络往返次数 |

需要注意，某些客户端库会默认将 Pipeline 包装为事务。

例如，使用 Python 的 `redis-py` 时，如果只希望进行非事务性的批量命令发送，可以明确设置：

```python
with client.pipeline(transaction=False) as pipe:
    pipe.get("user:1001")
    pipe.get("user:1002")
    pipe.get("user:1003")

    values = pipe.execute()
```

Pipeline 不应无限扩大批次，因为服务端和客户端都可能需要缓存大量命令及响应结果。

对于同一种数据类型的多个独立 Key，也可以在适用场景下使用 `MGET`、`MSET` 等多键命令。参见 [Redis Pipelining](https://redis.io/docs/latest/develop/using-commands/pipelining/) 和 [redis-py Guide](https://redis.io/docs/latest/develop/clients/redis-py/)。

## 14. Redis 在会话、限流与临时状态中的应用

### 14.1 会话（Session）存储

Redis 可以作为多个后端实例共享的会话存储，应用通过会话 ID 查找状态，并利用 TTL 控制有效期。与可重新计算的查询缓存不同，若 Redis 是唯一会话存储，数据丢失可能导致用户退出登录。

![图 29　多个后端实例通过 Redis 共享会话状态](assets/05-key-value-storage-and-caching/29-session-store.svg)

*图 29　多个后端实例通过 Redis 共享会话状态*

会话存储还需要区分空闲超时与绝对有效期，不能只依靠持续刷新 TTL。完整的 Cookie、JWT、Session、身份认证和授权机制见 [BE-09《认证、授权与会话管理》](../03-backend/09-authentication-and-authorization.md)。

### 14.2 计数器

Redis 的 String 可以通过原子计数命令维护各种统计信息。

例如：

```redis
INCR model:gpt:requests
INCR model:gpt:errors
INCRBY model:gpt:tokens 1200
```

典型应用包括页面访问量、大模型调用次数、Token 用量、任务完成数量及设备告警次数。

但对于计费、结算等关键统计，需要区分实时计数与权威业务记录。普通 Redis 计数器不应成为缺少审计和恢复机制的唯一计费依据。

### 14.3 限流（Rate Limiting）

限流是指限制用户、租户、IP 地址或者某类资源在指定时间范围内能够执行的请求数量。

例如：

```text
每个用户每分钟最多发送 60 次聊天请求。
```

由于 AI 模型调用可能具有较高计算成本和 API 费用，限流在 AI 全栈应用中尤其重要。

如果有多个后端实例，各自使用本地计数器，就很难统一计算整个系统中的用户请求次数。

Redis 提供共享计数器及原子操作，可以作为统一限流状态的存储基础。

### 14.4 固定窗口限流

固定窗口（Fixed Window）将时间划分为连续且互不重叠的窗口，每个窗口维护独立的计数器。

假设时间窗口长度为 $W$，当前时间为 $t$，则窗口编号可以表示为：

$$
b=\left\lfloor\frac{t}{W}\right\rfloor
$$

应用可以使用包含窗口编号的 Key：

```text
ratelimit:user:1001:chat:window_12345
```

每次请求增加计数器，并通过 TTL 清理旧窗口数据。

如果直接使用 `INCR` 和 `EXPIRE` 两条独立命令，可能出现计数已经增加、但过期设置没有成功的情况。

可以使用 Lua 将操作组合起来：

```lua
local count = redis.call("INCR", KEYS[1])

if count == 1 then
    redis.call("EXPIRE", KEYS[1], ARGV[1])
end

return count
```

其中，`KEYS[1]` 是当前固定窗口的计数器，`ARGV[1]` 是足以覆盖当前窗口剩余时间的清理 TTL。

应用获得计数值之后，再判断是否超过限制。

这种示例统计的是请求尝试次数。不同限流需求可能需要区分已经接受的请求、失败请求和实际消耗的 Token 数量。

### 14.5 固定窗口的边界问题

假设限制为每分钟 60 次请求。

某个用户可以在 12:00:59 发起 60 次请求，又在 12:01:00 发起 60 次请求。

由于它们属于不同窗口，固定窗口计数器可能允许这些请求全部通过。

![图 30　固定窗口限流可能出现窗口边界的请求突发](assets/05-key-value-storage-and-caching/30-fixed-window.svg)

*图 30　固定窗口限流可能出现窗口边界的请求突发*

这是固定窗口算法的设计边界，而不是 Redis 本身发生了错误。

### 14.6 其他限流算法

| 算法 | 核心思想 | Redis 实现思路 |
|---|---|---|
| 固定窗口 | 每个固定时间段分别计数 | String + TTL |
| 滑动窗口日志 | 记录最近一段时间内的请求 | Sorted Set |
| 滑动窗口计数 | 通过相邻窗口估算请求数量 | 多个计数器 |
| 令牌桶 | 按速率补充令牌，消费令牌后放行 | Hash / String + 原子逻辑 |
| 漏桶 | 以受控速率处理请求或输出数据 | 队列或状态记录 |

限流算法的详细比较涉及流量控制和系统可靠性，本篇主要关注 Redis 如何提供计数、时间管理及原子状态修改能力。

Redis 服务不可用时，限流系统还需要明确采用 Fail Open（允许部分请求继续通过）还是 Fail Closed（拒绝相关请求）的策略。选择取决于业务可用性、成本和安全要求。

### 14.7 幂等标记与重复请求检测

客户端可能因为网络超时、重试或重复提交而多次发送相同的业务请求。

Redis 可以通过具有有效期的条件写入保存请求处理标记。

```redis
SET idempotency:request_123 processing NX EX 300
```

当相同请求再次到达时，可以检查已有状态，并根据业务逻辑决定继续等待、返回已有结果或拒绝重复操作。

不过，Redis 幂等标记只能提供一定时间范围内的重复请求协调能力。

如果 Redis 数据丢失、标记过期，或者在记录标记后业务处理失败，系统仍需要相应的恢复逻辑。对于关键业务，通常还需要 PostgreSQL 唯一约束和持久化业务状态共同保证正确性。

### 14.8 Pub/Sub：发布与订阅

Redis 支持发布订阅（Publish/Subscribe，Pub/Sub）模式。

发布者可以将消息发送至一个频道，所有当前订阅该频道的客户端都可以接收消息。

```redis
SUBSCRIBE agent:events
```

另一个客户端执行：

```redis
PUBLISH agent:events "task completed"
```

![图 31　Redis Pub/Sub 的消息广播机制](assets/05-key-value-storage-and-caching/31-pub-sub.svg)

*图 31　Redis Pub/Sub 的消息广播机制*

Pub/Sub 适合即时事件通知和允许消息丢失的实时状态广播。

普通 Redis Pub/Sub 不会为离线订阅者保留历史消息，也不提供消费者确认和自动重试。因此，它不等同于可靠消息队列；可靠投递与任务恢复见 [BE-10《后台任务与消息队列》](../03-backend/10-background-jobs.md)。

| 比较维度 | Pub/Sub | Stream |
|---|---|---|
| 主要用途 | 实时广播 | 可读取的事件记录 |
| 历史消息 | 不保留供后续读取 | 可保留 |
| 离线恢复 | 不支持普通历史重放 | 可根据 ID 继续读取 |
| 消费者组 | 不支持 | 支持 |
| 消息确认 | 不支持 | 支持 |

## 15. Redis 高可用与扩展基础

### 15.1 单机 Redis 的局限

最简单的 Redis 部署只包含一个服务实例。

这种架构易于使用，但存在单点故障：如果该实例宕机，所有依赖它的缓存、会话和临时状态操作都可能受到影响。

随着数据量和请求数量增加，还可能遇到单机内存容量及命令处理能力的限制。

Redis 提供复制、Sentinel 和 Cluster 等机制来改善这些问题。

### 15.2 主从复制（Replication）

Redis 支持主节点（Primary）和副本节点（Replica）。

主节点处理写入操作，并将相关数据变化传输给副本节点。副本可以用于部分读取场景，并为故障转移提供数据基础。

![图 32　Redis 主节点与副本节点的复制关系](assets/05-key-value-storage-and-caching/32-replication.svg)

*图 32　Redis 主节点与副本节点的复制关系*

Redis 默认采用异步复制方式，因此主节点已经确认的写入，不一定已经同步到所有副本。

当应用从副本读取数据时，可能得到稍早的状态。在主节点故障并发生切换时，尚未复制的写入也可能丢失。

复制本身不等同于强一致性，也不等同于独立备份。参见 [Redis Replication](https://redis.io/docs/latest/operate/oss_and_stack/management/replication/)。

### 15.3 Sentinel：哨兵

Sentinel 是 Redis 非集群部署中的高可用管理机制。

其核心职责包括：

- 监控主节点及副本节点。
- 检测节点是否发生故障。
- 在满足故障转移条件时选择并提升新的主节点。
- 为支持 Sentinel 的客户端提供当前主节点信息。

![图 33　Sentinel 的自动故障转移机制](assets/05-key-value-storage-and-caching/33-sentinel.svg)

*图 33　Sentinel 的自动故障转移机制*

Sentinel 主要解决非分片 Redis 的故障检测及主节点切换问题。

它并不会自动将全部数据拆分至多个主节点，因此不能直接突破单个数据节点的容量上限。参见 [Redis Sentinel](https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/)。

### 15.4 Redis Cluster：集群

Redis Cluster 通过数据分片（Sharding）将不同 Key 分布到多个主节点，实现水平扩展。

Redis Cluster 使用 16 384 个哈希槽（Hash Slot）组织键空间。

对于普通 Key，其哈希槽可以表示为：

$$
slot=\operatorname{CRC16}(key)\bmod16384
$$

不同主节点负责不同范围的哈希槽。

![图 34　Redis Cluster 的哈希槽分片与副本结构示例](assets/05-key-value-storage-and-caching/34-cluster.svg)

*图 34　Redis Cluster 的哈希槽分片与副本结构示例*

Cluster 客户端需要理解键与哈希槽之间的关系，并将请求发送到负责该哈希槽的节点。发生槽迁移或节点变化时，还需要处理相应的重定向信息。

需要注意，Redis Cluster 中许多多键命令、事务及脚本操作要求相关 Key 位于同一哈希槽。

可以通过 Hash Tag（哈希标签）让相关 Key 使用相同的哈希输入：

```text
user:{1001}:profile
user:{1001}:settings
```

以上两个 Key 的有效 Hash Tag 均为 `1001`，因此被分配到同一个哈希槽。

但不能为了让所有多键操作方便执行，就将大量无关数据统一放入同一个哈希槽，否则可能造成分片负载不均。参见 [Redis Cluster](https://redis.io/docs/latest/operate/oss_and_stack/management/scaling/)。

### 15.5 三种部署能力的比较

| 比较维度 | 主从复制 | Sentinel | Cluster |
|---|---|---|---|
| 数据副本 | 支持 | 基于复制 | 支持 |
| 自动故障转移 | 单纯复制不提供 | 支持 | 支持 |
| 数据分片 | 不支持 | 不支持 | 支持 |
| 水平扩展数据容量 | 有限 | 有限 | 支持 |
| 客户端复杂度 | 较低 | 中等 | 较高 |
| 适用场景 | 副本、读取扩展 | 非分片高可用 | 大规模数据及请求 |

学习初期应重点理解三者的职责区别，不必立即深入复杂集群的部署和运维操作。

## 16. Python 应用中的 Redis 使用

### 16.1 redis-py 客户端

在 Python 后端应用中，常用 Redis 客户端为 `redis-py`，对应的 Python 包名为 `redis`。

基本使用方式如下：

```python
import redis

client = redis.Redis(
    host="localhost",
    port=6379,
    decode_responses=True,
    socket_connect_timeout=2,
    socket_timeout=2,
)

client.set(
    "cache:knowledge:1001",
    "example data",
    ex=300,
)

data = client.get("cache:knowledge:1001")

client.close()
```

`decode_responses=True` 表示客户端将适合解码的响应转换为字符串。

如果保存的是二进制 Embedding 数据、压缩数据或者其他任意字节序列，则应根据实际序列化方式决定是否使用自动解码。

### 16.2 数据序列化

Redis String 不能直接理解 Python 对象的内部结构，因此需要选择合适的序列化方式。

例如：

```python
import json

data = {
    "id": 1001,
    "name": "Industrial Knowledge Base",
    "document_count": 120,
}

client.set(
    "cache:knowledge:1001",
    json.dumps(data),
    ex=300,
)

raw = client.get("cache:knowledge:1001")

result = json.loads(raw) if raw is not None else None
```

| 序列化方式 | 特点 |
|---|---|
| JSON | 易于阅读，跨语言兼容性好 |
| MessagePack | 紧凑的二进制结构 |
| Protocol Buffers | 明确的数据结构及跨语言支持 |
| NumPy 二进制表示 | 适合数组及向量数据 |
| Pickle | 支持 Python 对象，但不适合反序列化不可信数据 |

对于普通业务对象，可以优先使用 JSON。

对于大型向量及数值数组，可以考虑二进制表示，同时保存数据类型、维度及版本等必要信息。

### 16.3 连接池

每次访问 Redis 都重新建立 TCP 连接会产生额外的网络及资源开销。

`redis-py` 提供连接池机制，可以复用已建立的 Redis 连接。

![图 35　多个应用请求复用 Redis 客户端连接池](assets/05-key-value-storage-and-caching/35-connection-pool.svg)

*图 35　多个应用请求复用 Redis 客户端连接池*

在后端应用中，通常应当在应用生命周期内创建和复用 Redis 客户端，而不是为每个 HTTP 请求重复创建并销毁独立的客户端和连接池。

还需要根据应用并发量、进程数量和 Redis 服务端承载能力限制连接池规模。

### 16.4 异步 Redis 客户端

FastAPI 等异步 Web 框架中，可以使用 `redis.asyncio` 提供的异步客户端。

```python
import asyncio
import redis.asyncio as redis


async def main():
    client = redis.Redis(
        host="localhost",
        port=6379,
        decode_responses=True,
    )

    try:
        await client.set(
            "cache:example",
            "hello",
            ex=60,
        )

        data = await client.get("cache:example")
        print(data)

    finally:
        await client.aclose()


asyncio.run(main())
```

异步客户端的主要作用是避免应用线程在等待 Redis 网络响应时阻塞整个异步事件循环。

它不会直接让 Redis 服务端的普通命令变成并行执行，也不会自动减少 Redis 的单条命令处理时间。

Python 异步机制可参考 [BE-04《并发与异步编程》](../03-backend/04-concurrency.md)。

## 17. Redis 在 AI 全栈开发中的工程应用

### 17.1 AI 对话系统

AI 对话系统通常需要管理用户信息、会话历史、模型配置、实时请求状态等多类数据。

| 数据内容 | 推荐存储方式 |
|---|---|
| 用户账户 | PostgreSQL |
| 完整历史对话 | PostgreSQL |
| 对话列表缓存 | Redis |
| 用户登录会话 | Redis 或其他会话存储 |
| 聊天请求频率 | Redis |
| 模型调用临时状态 | Redis |
| 正式模型调用与费用记录 | PostgreSQL |

需要区分用户登录会话（Session）与 AI 对话（Conversation）。

前者主要服务于身份认证和会话生命周期，后者属于业务数据，往往需要长期保存完整记录。

### 17.2 Embedding 缓存

在 RAG 系统中，相同文本可能被重复提交给 Embedding 模型。如果模型、输入文本和处理参数完全相同，就可以考虑复用之前的向量化结果。

例如，缓存 Key 可以包含以下信息：

```text
embedding:<model_version>:<preprocess_version>:<text_hash>
```

![图 36　Embedding 计算结果的缓存流程](assets/05-key-value-storage-and-caching/36-embedding-cache.svg)

*图 36　Embedding 计算结果的缓存流程*

例如，一个简化的 Key 构建函数：

```python
import hashlib


def embedding_cache_key(
    text: str,
    model_version: str,
    preprocess_version: str,
) -> str:
    digest = hashlib.sha256(
        text.encode("utf-8")
    ).hexdigest()

    return (
        f"embedding:{model_version}:"
        f"{preprocess_version}:{digest}"
    )
```

这只是示意。实际 Key 还应根据需要包含影响输出的模型配置、输入类型、向量维度、租户隔离范围等信息。

使用哈希值作为 Key 的主要目的之一是减少 Key 长度并统一标识输入内容，而不是保证原始文本的机密性。对于敏感、可猜测的文本，应另行考虑隐私和隔离机制。

Embedding 缓存与向量数据库解决的是不同问题：

- Embedding 缓存用于减少重复向量化计算。
- 向量数据库用于保存可检索向量、建立索引并执行相似度查询。

### 17.3 RAG 检索结果缓存

除了 Embedding，RAG 系统还可以缓存部分检索结果。

例如，某个用户反复询问同一个知识库中的相同问题，可以在满足数据一致性和授权条件时复用已有的文档检索结果。

缓存 Key 应考虑：

```text
rag:<tenant_id>:<kb_id>:<kb_version>:<retrieval_config>:<query_hash>
```

此外，权限范围、过滤条件及检索模型版本也可能影响结果。

如果知识库中的文档发生变化，继续复用旧版本检索结果可能导致模型引用已经删除的文档，或者无法访问最新知识。

因此，RAG 缓存不能只根据问题文本构建 Key。

### 17.4 LLM 响应缓存

大语言模型的响应缓存可以减少重复模型调用成本，但其使用条件比普通数据库查询缓存更加复杂。

常见方法包括：

| 方法 | 核心思想 |
|---|---|
| 精确缓存（Exact Cache） | 根据完整请求条件匹配已有结果 |
| 语义缓存（Semantic Cache） | 根据输入语义相似性匹配已有答案 |
| 中间结果缓存 | 复用工具结果、检索结果或 Embedding |

即使两个用户的问题完全相同，其系统提示词、历史对话、知识库权限、模型版本以及工具执行环境也可能不同。

对于依赖最新数据、具有个性化上下文或者涉及实际外部操作的模型请求，不应简单复用历史响应。

语义缓存还需要处理相似问题并不等价、权限泄露以及错误答案重复传播等问题。其相关检索与评测机制由 LLM 和 RAG 专题负责。

### 17.5 Agent 临时状态管理

AI Agent 在执行复杂任务时，可能需要维护各种运行状态：

```json
{
  "task_id": "task_1001",
  "status": "running",
  "current_step": 3,
  "progress": 60
}
```

Redis 可以用于保存：

| 数据内容 | 使用目的 |
|---|---|
| 当前执行状态 | 查询任务运行情况 |
| 临时工具结果 | 减少重复工具调用 |
| 任务进度 | 为前端提供进度信息 |
| 请求去重标记 | 协调重复执行请求 |
| 执行协调锁 | 限制部分并发任务 |
| 短期事件通知 | 通知后端或实时通信组件 |

但必须区分临时状态与持久化执行检查点（Checkpoint）。

如果 Agent 任务需要在进程或服务故障后恢复，或者需要提供完整执行审计，就应选择满足恢复要求的可靠存储方案。

Agent 的状态模型、记忆系统、Checkpoint 和工作流恢复策略由 Agent 模块负责，不应将 Redis 本身等同于 Agent 记忆系统。

### 17.6 智能制造系统

在智能制造领域，Redis 可以用于处理高频访问的设备当前状态及统计结果。

例如，使用 Hash 保存设备最新状态：

```redis
HSET device:M001:latest temperature 65.2
HSET device:M001:latest vibration 0.31
HSET device:M001:latest status running
HSET device:M001:latest updated_at 1796022000
```

对于设备监控系统，需要区分最新状态和完整历史数据。

![图 37　Redis 与持久化数据系统在工业 AI 应用中的职责分工](assets/05-key-value-storage-and-caching/37-industrial-state.svg)

*图 37　Redis 与持久化数据系统在工业 AI 应用中的职责分工*

设备最新状态需要低延迟访问，而历史传感器数据可能需要长期保存、复杂分析和故障追溯。因此，两者通常需要不同的数据存储策略。

对于关键设备运行状态，还必须明确记录采集时间，识别数据陈旧、采集断连等情况。Redis Key 存在并不意味着设备此刻仍处于缓存所描述的运行状态。

## 18. Redis 常见性能问题与工程优化

### 18.1 Big Key：大 Key

Big Key 是指某个 Key 对应的数据对象过大，或者包含过多元素。

例如：

- 一个 String 保存了非常大的 JSON 文档。
- 一个 List 包含数百万条历史记录。
- 一个 Hash 包含大量字段。
- 一个 Set 包含大量成员。

Big Key 不是指 Key 名称过长，而是通常指与该 Key 对应的数据对象规模过大。

Big Key 可能导致网络传输开销、长时间命令执行、大量内存分配与释放以及复制和分片迁移压力。

工程中可以通过拆分大对象、控制集合长度、分页读取和增量扫描等方式减少问题。

没有适用于所有系统的统一 Big Key 阈值，应结合数据类型、业务延迟目标、访问频率及实际内存大小确定。

### 18.2 Hot Key：热点 Key

Hot Key 是指被频繁访问的 Key。

它的数据体积不一定很大，但访问频率可能远高于其他 Key。

![图 38　Big Key 与 Hot Key 的本质区别](assets/05-key-value-storage-and-caching/38-big-hot-key.svg)

*图 38　Big Key 与 Hot Key 的本质区别*

即使 Redis Cluster 包含多个主节点，一个普通热点 Key 仍然只属于某个特定哈希槽。

因此，增加集群节点不一定能够直接解决单个热点 Key 的读写压力。

常见处理方法包括本地缓存、热点数据预加载、只读副本分担读取压力、请求合并，以及在业务允许的情况下进行计数或数据分片。

### 18.3 高复杂度命令

Redis 不是所有命令的复杂度都为 $O(1)$。

例如：

| 命令 | 典型复杂度或成本 |
|---|---|
| `GET` | $O(1)$ |
| `INCR` | $O(1)$ |
| `HGET` | $O(1)$ |
| `HGETALL` | $O(N)$ |
| `SMEMBERS` | $O(N)$ |
| `KEYS` | $O(N)$ |
| `ZADD` | 每个成员通常为 $O(\log N)$ |
| `LRANGE` | 与起始位置及返回元素数量有关 |
| `ZRANGE` | 通常与查找和返回元素数量有关 |

这里的 $N$ 根据命令不同，可能表示对象中的元素数量或整个键空间的规模。

Redis 命令复杂度只描述相关算法成本，真实延迟还受到响应体积、网络速度、持久化和资源竞争等因素影响。

### 18.4 内存碎片

Redis 频繁分配和释放不同大小的内存对象时，可能出现内存碎片。

例如，部分内存已经不再被 Redis 逻辑对象使用，但操作系统观察到的进程常驻内存（Resident Set Size，RSS）并没有立即下降。

Redis 提供相关内存统计及部分版本支持的主动碎片整理机制。

在分析内存问题时，需要区分：

- Redis 数据和内部对象的内存占用。
- 内存分配器实际持有的内存。
- 操作系统统计的进程 RSS。
- RDB 或 AOF 后台操作造成的额外内存。
- 客户端连接和复制等缓冲区。

不能只根据 Key 数量判断 Redis 的实际内存压力。

### 18.5 Redis 常用监控指标

Redis 提供 `INFO` 命令查看服务端状态。

```redis
INFO memory
INFO stats
INFO clients
INFO persistence
INFO replication
```

常见指标如下：

| 指标 | 含义 |
|---|---|
| `used_memory` | Redis 内存分配相关的使用量 |
| `used_memory_rss` | 操作系统视角的进程常驻内存 |
| `maxmemory` | 内存限制配置 |
| `mem_fragmentation_ratio` | 内存碎片相关比值 |
| `keyspace_hits` | 键空间查询命中次数 |
| `keyspace_misses` | 键空间查询未命中次数 |
| `evicted_keys` | 因内存淘汰而删除的 Key 数量 |
| `expired_keys` | 因过期处理而删除的 Key 数量 |
| `connected_clients` | 客户端连接数量 |
| `instantaneous_ops_per_sec` | 当前每秒处理操作数 |

可以通过命中及未命中计数估算 Redis 键空间命中率：

$$
H=\frac{\Delta hits}
{\Delta hits+\Delta misses}
$$

监控时通常应该使用观察时间窗口内的计数增量，而不是只使用服务启动以来的累计值。

此外，一个 Redis 实例可能同时承担缓存、会话和计数器等职责，因此 Redis 的全局键空间命中率不一定等同于某个业务接口的实际缓存命中率。

### 18.6 SLOWLOG 与延迟诊断

Redis 支持慢日志（Slow Log）记录执行耗时超过配置阈值的命令。

```redis
SLOWLOG GET 10
```

慢日志主要关注命令在服务器上的执行时间，并不完整包含客户端排队、网络往返和响应传输等耗时。

因此，当应用程序访问 Redis 变慢时，需要分别分析服务端执行延迟和客户端端到端延迟。

| 问题现象 | 可能原因 | 排查方向 |
|---|---|---|
| 单条命令很慢 | Big Key、高复杂度命令 | SLOWLOG、命令统计 |
| 所有请求突然变慢 | 主线程阻塞、资源压力 | CPU、慢日志、延迟监控 |
| 内存持续增加 | 缓存未过期、数据增长 | INFO memory、TTL |
| 淘汰数量持续增加 | 内存容量不足或工作集过大 | maxmemory、命中率 |
| 周期性延迟波动 | 快照、AOF、集中到期 | 持久化状态、过期统计 |
| 客户端超时但慢日志正常 | 网络、连接池或客户端排队 | 应用延迟、网络与连接统计 |

相关指标和诊断机制可参考 [Redis INFO](https://redis.io/docs/latest/commands/info/) 和 [Redis 延迟诊断](https://redis.io/docs/latest/operate/oss_and_stack/management/optimization/latency/)。

### 18.7 Redis 的基本安全边界

Redis 中可能存储用户会话、业务数据、模型响应和 Agent 执行状态，因此其访问安全十分重要。

生产环境中，应采用合理的网络隔离、认证机制、访问控制列表（Access Control List，ACL）、最小权限及必要的 TLS 加密。

Redis 的 Key 命名规则不等于权限控制，客户端获得 Redis 访问权限也不意味着它应该能够读取所有业务数据。

此外，应用不应直接向普通用户或 AI Agent 暴露任意 Redis 命令执行能力。特别是删除、清空数据库及修改服务配置等操作，应受到明确的权限限制。

## 19. 常见概念辨析

| 概念 | 核心区别 |
|---|---|
| Redis 与 Cache | Redis 是数据存储系统；Cache 是数据复用机制 |
| Redis 与 PostgreSQL | 前者擅长内存数据结构操作，后者擅长关系数据与事务管理 |
| String 与 Hash | String 保存整体字节序列，Hash 支持独立字段操作 |
| List 与 Set | List 有序且允许重复，Set 无序且成员唯一 |
| Set 与 Sorted Set | Sorted Set 额外通过 Score 维护排序 |
| TTL 与淘汰 | TTL 管理数据有效期，淘汰用于应对内存压力 |
| LRU 与 LFU | LRU 关注最近访问时间，LFU 关注访问频率 |
| RDB 与 AOF | 快照持久化与操作日志持久化 |
| 穿透与击穿 | 穿透是数据不存在，击穿通常是热点数据失效 |
| 击穿与雪崩 | 单个热点缓存失效与大量缓存失效 |
| Pipeline 与事务 | 通信优化与命令组隔离执行 |
| Redis 事务与关系数据库事务 | Redis 不提供常规的运行时错误回滚语义 |
| 原子操作与幂等操作 | 原子性关注执行过程，幂等性关注重复执行结果 |
| Pub/Sub 与 Stream | 即时广播与具有历史记录的事件流 |
| 复制与持久化 | 数据副本与重启恢复 |
| Sentinel 与 Cluster | 非分片高可用与分片集群 |
| Big Key 与 Hot Key | 数据对象过大与访问压力过度集中 |
| Embedding 缓存与向量数据库 | 复用计算结果与执行向量检索 |
| Session 与 Conversation | 身份会话状态与 AI 对话业务记录 |
| Agent 临时状态与 Checkpoint | 短期运行信息与满足恢复要求的执行快照 |

## 20. 本篇教程知识体系

![图 39　DB-05 核心知识体系](assets/05-key-value-storage-and-caching/39-knowledge-map.svg)

*图 39　DB-05 核心知识体系*

键值存储与缓存的学习可以归纳为三个层次。

第一层是数据结构和命令，解决如何高效地访问、组织及修改数据的问题。第二层是 TTL、淘汰、持久化、事务与复制等运行机制，解决数据生命周期、资源限制及可靠性问题。第三层是缓存模式、一致性、并发重建、限流和 AI 应用设计，解决如何在真实业务系统中正确使用 Redis 的问题。

对于 AI 全栈开发工程师而言，不仅要掌握 Redis 命令，更重要的是理解每类数据的访问规律、生命周期和可靠性要求，从而决定哪些数据应该缓存、哪些数据应该持久化，以及缓存或 Redis 服务故障时系统应该如何处理。

## 21. 知识自检

### 21.1 Redis 基础原理

**1. Redis 为什么具有较高的读写性能？**

主要原因包括内存存储、高效数据结构、相对简单的命令模型、事件驱动机制以及核心命令执行过程中的较低锁竞争。

**2. Redis 是单线程数据库吗？**

普通键空间命令主要由主线程串行执行，但现代 Redis 还可以使用其他线程和后台进程处理网络 I/O、持久化及内存释放等工作。

**3. 为什么不能将 Redis 理解为一个简单的远程 Python 字典？**

Redis 提供丰富的数据类型、原子操作、过期管理、持久化、复制、网络访问及权限控制等独立数据服务能力。

**4. Redis 为什么不能完全替代 PostgreSQL？**

两者的数据模型、查询能力、事务语义、可靠性机制及存储成本不同。Redis 不适合作为所有复杂关系数据和长期业务记录的统一替代方案。

### 21.2 数据结构与生命周期

**5. String 和 Hash 分别适合什么场景？**

String 适合整体对象缓存、二进制数据及计数器；Hash 适合需要单独读取和修改字段的对象。

**6. Set 和 Sorted Set 有什么区别？**

Set 保存不重复的无序成员；Sorted Set 为唯一成员维护分值和排序关系。

**7. Redis 的逻辑数据类型是否固定对应一种底层结构？**

不是。Redis 可以根据数据规模、内容和配置使用不同内部编码。

**8. TTL 返回 -1 和 -2 分别意味着什么？**

-1 表示 Key 存在但没有设置过期时间；-2 表示 Key 不存在。

**9. 为什么普通 SET 可能导致缓存不再过期？**

普通 SET 替换已有值时通常会清除原有 TTL，需要在写入时重新设置 TTL 或使用适用的 KEEPTTL 选项。

**10. Redis 为什么同时使用惰性过期和主动过期？**

惰性过期减少不必要的检查，主动过期用于清理长期没有被访问的过期数据。

**11. 设置了 TTL 的 Key 是否一定能够存活到 TTL 结束？**

不一定。它可能提前被删除、被内存淘汰或因服务故障而丢失。

**12. Redis 的 LRU 是否就是经典哈希表加双向链表实现的精确 LRU？**

不是。Redis 使用近似 LRU 等机制降低维护精确全局访问顺序的开销。

### 21.3 持久化与缓存设计

**13. RDB 和 AOF 的核心区别是什么？**

RDB 保存某个时刻的数据集快照，AOF 保存可以重建数据集的持久化记录。

**14. 为什么后台 RDB 快照仍然可能造成额外内存消耗？**

因为主进程在子进程生成快照期间修改共享内存页时，可能触发写时复制。

**15. Cache Aside 的典型读取流程是什么？**

先查询缓存，未命中时查询原始数据库，然后将适合缓存的结果回填并设置 TTL。

**16. 为什么更新数据库时通常选择删除缓存，而不是直接更新缓存？**

删除缓存能够减少维护复杂派生数据的成本，并降低并发写请求按照不同顺序更新缓存所产生的问题。

**17. 先更新数据库，再删除缓存，是否能够完全保证一致性？**

不能。仍可能发生旧数据延迟回填、删除失败以及其他并发竞争问题。

**18. 缓存穿透、击穿和雪崩分别是什么？**

穿透通常是请求不存在的数据；击穿是热点缓存失效引发并发重建；雪崩是大量缓存同时失效或缓存服务整体故障。

**19. 布隆过滤器为什么不能证明一个数据一定存在？**

因为多个元素的哈希位置可能发生重叠，所以存在假阳性。

**20. TTL 随机化能否解决 Redis 整体宕机导致的缓存雪崩？**

不能。TTL 随机化主要解决大量缓存集中到期问题。

### 21.4 原子操作与工程应用

**21. 为什么 GET 后再 SET 可能发生并发错误？**

两个客户端可能读取相同旧值，再分别计算并写入，从而导致丢失更新。

**22. Redis 事务发生运行时错误后，是否自动回滚其他命令？**

通常不会。Redis 事务的错误处理方式不同于 PostgreSQL 等关系数据库事务。

**23. Pipeline 为什么能够提高访问效率？**

它通过批量发送命令并读取响应，减少客户端等待网络往返的次数。

**24. 为什么不能直接使用 DEL 释放 Redis 锁？**

锁可能已经过期并被其他客户端重新获得，直接删除可能移除新的持有者所拥有的锁。

**25. Redis Lua 脚本为什么不适合执行复杂长时间计算？**

因为脚本执行过程可能阻塞其他普通命令，从而增加整个 Redis 实例的响应延迟。

**26. 固定窗口限流为什么会产生边界突发问题？**

因为相邻时间窗口独立计数，窗口交界处可能在很短时间内通过两个窗口允许的请求总量。

**27. Redis Sentinel 和 Redis Cluster 的区别是什么？**

Sentinel 主要提供非分片 Redis 的高可用和自动故障转移；Cluster 还提供哈希槽分片及水平容量扩展。

**28. 为什么 Embedding 缓存 Key 不能只使用文本哈希？**

因为 Embedding 模型版本、预处理方式、输入配置及隔离范围等因素也可能影响计算结果和缓存复用的安全性。

**29. Agent 的所有执行状态是否都适合只保存在 Redis 中？**

不是。需要长期审计、可靠恢复或高持久性保证的状态，应选择满足相关要求的持久化存储方案。

**30. Redis 不可用时，后端是否应该直接将所有请求转发给 PostgreSQL？**

不一定。无条件回源可能导致数据库过载，需要结合限流、降级、本地缓存和业务可靠性要求设计故障处理策略。

### 21.5 DB-05 知识掌握清单

- [ ] 理解 Redis 与关系数据库的职责区别
- [ ] 理解 Redis 的事件驱动和命令执行模型
- [ ] 掌握 String、Hash、List、Set、Sorted Set
- [ ] 了解 Stream、Bitmap、HyperLogLog
- [ ] 掌握 Key 命名、TTL 与过期机制
- [ ] 理解 LRU、LFU 和内存淘汰策略
- [ ] 理解 RDB、AOF 与写时复制
- [ ] 掌握 Cache Aside 缓存模式
- [ ] 理解缓存与数据库的一致性问题
- [ ] 能够区分缓存穿透、击穿和雪崩
- [ ] 理解原子操作、事务、WATCH 和 Lua
- [ ] 理解 Pipeline 与网络往返开销
- [ ] 理解 Session、计数器、限流和幂等标记
- [ ] 了解复制、Sentinel 和 Cluster
- [ ] 理解 Embedding 缓存与 Agent 临时状态管理
- [ ] 能够分析 Big Key、Hot Key 和常见性能问题

## 参考资料

以下资料以 Redis 官方文档为主，用于进一步了解具体命令、版本差异与内部机制。

| 编号 | 参考资料 | 主要内容 |
|---|---|---|
| [1] | [Redis Documentation](https://redis.io/docs/latest/) | Redis 官方文档入口 |
| [2] | [Redis Data Types](https://redis.io/docs/latest/develop/data-types/) | 数据类型及操作机制 |
| [3] | [Redis Commands](https://redis.io/docs/latest/commands/) | 命令语义及复杂度 |
| [4] | [Keys and Values](https://redis.io/docs/latest/develop/using-commands/keyspace/) | Key 管理与过期 |
| [5] | [EXPIRE](https://redis.io/docs/latest/commands/expire/) | 过期命令与行为 |
| [6] | [Key Eviction](https://redis.io/docs/latest/develop/reference/eviction/) | 内存淘汰策略 |
| [7] | [Redis Persistence](https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/) | RDB、AOF、持久化 |
| [8] | [Redis Cache Aside](https://redis.io/docs/latest/develop/use-cases/cache-aside/) | 旁路缓存模式 |
| [9] | [Transactions](https://redis.io/docs/latest/develop/using-commands/transactions/) | MULTI、EXEC、WATCH |
| [10] | [Scripting with Lua](https://redis.io/docs/latest/develop/programmability/eval-intro/) | Lua 脚本执行 |
| [11] | [Redis Pipelining](https://redis.io/docs/latest/develop/using-commands/pipelining/) | 流水线及网络性能 |
| [12] | [Redis Session Store](https://redis.io/docs/latest/develop/use-cases/session-store/) | 会话存储 |
| [13] | [Redis Rate Limiter](https://redis.io/docs/latest/develop/use-cases/rate-limiter/) | 限流机制 |
| [14] | [Redis Replication](https://redis.io/docs/latest/operate/oss_and_stack/management/replication/) | 主从复制 |
| [15] | [Redis Sentinel](https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/) | 高可用及故障转移 |
| [16] | [Redis Cluster](https://redis.io/docs/latest/operate/oss_and_stack/management/scaling/) | 哈希槽、数据分片 |
| [17] | [redis-py Guide](https://redis.io/docs/latest/develop/clients/redis-py/) | Python 客户端 |
| [18] | [Diagnosing Latency Issues](https://redis.io/docs/latest/operate/oss_and_stack/management/optimization/latency/) | 性能分析与延迟诊断 |
| [19] | [Redis Security](https://redis.io/docs/latest/operate/oss_and_stack/management/security/) | Redis 安全机制 |
| [20] | [Redis Source Code](https://github.com/redis/redis) | Redis 公开源码 |
