---
read_date: null
is_read: false
mastery: null
---

# Python 并发与异步编程

- **教程 ID：** PY-04
- **所属模块：** Python 与软件开发
- **学习优先级：** P0
- **前置知识：** [PY-03《Python 进阶机制》](03-advanced-python.md)、[CS-02《操作系统原理》](../01-foundations/02-operating-systems.md)
- **适用版本：** Python 3，以 Python 3.14 官方文档为参考基线（查阅日期：2026-11-30），涉及不同版本的解释器机制及 API 时单独说明。
- **适用范围：** AI 全栈开发、后端开发、大模型应用、RAG、Agent 开发及通用 Python 软件工程。

## 1. 学习目标与适用范围

在科研编程中，我们通常关注如何正确完成一次计算，例如训练模型、处理实验数据、执行仿真或进行故障诊断。而在 AI 应用开发中，一个程序往往需要同时处理多个任务。

例如，一个 AI 后端服务可能需要同时调用多个大语言模型、查询数据库、检索知识库、执行 Agent 工具，以及持续接收模型生成的内容。如果所有操作都按照严格的顺序执行，那么大量时间将消耗在网络通信、磁盘访问和远程服务响应的等待过程中。

Python 并发编程主要解决以下问题：如何组织多个任务的执行，如何利用等待时间，如何利用多核计算资源，以及如何保证任务之间的正确协作。

本篇教程主要涉及三个核心技术体系：

| 技术体系 | Python 实现 | 主要解决的问题 |
|---|---|---|
| 多线程（Multithreading） | `threading` | 在同一进程中组织多个执行流 |
| 多进程（Multiprocessing） | `multiprocessing` | 利用多个进程实现计算并行与资源隔离 |
| 异步编程（Asynchronous Programming） | `asyncio`、`async/await` | 高效管理大量需要等待的任务 |

学习完成后，应能够理解 Python 的全局解释器锁（GIL）、线程与进程的执行机制、协程和事件循环、任务调度、并发同步、超时和取消机制，并根据实际工作负载选择合适的并发方案。

操作系统中的进程调度、内存隔离、死锁及 I/O 模型已由 [CS-02《操作系统原理》](../01-foundations/02-operating-systems.md) 系统讲解，本篇重点讨论这些机制在 Python 中的具体实现。FastAPI 请求生命周期归 [BE-03《FastAPI 与 Web 服务》](../04-backend/03-fastapi.md)，后台任务与消息队列归 [BE-06《异步任务与消息队列》](../04-backend/06-background-jobs.md)，流式 API 归 [BE-07《流式响应与实时通信》](../04-backend/07-streaming-apis.md)，JavaScript 异步机制归 [FE-02《JavaScript 语言与异步机制》](../05-frontend/02-javascript.md)。

## 2. 并发编程的核心概念

### 2.1 并发与并行

并发（Concurrency）是指多个任务在同一时间段内交错推进；并行（Parallelism）是指多个任务在同一时刻实际执行。

![图 1　串行、并发与并行的执行方式](assets/04-concurrency/01-execution-models.svg)

*图 1　串行、单执行流上的并发与多核并行的区别。色块表示任务实际执行的时间片。*

并发关注任务如何被组织和推进，并行关注任务是否能够同时占用多个计算资源。并发不一定需要多个 CPU 核心，而计算并行通常需要多个可同时工作的执行资源。

对于 Python 程序而言，多线程、多进程和异步编程都可以用于组织并发任务，但它们提供计算并行的条件不同。

### 2.2 CPU 密集型与 I/O 密集型任务

选择 Python 并发模型之前，首先需要判断任务的主要瓶颈。

**CPU 密集型任务（CPU-bound Task）**主要消耗计算资源，其执行时间主要取决于 CPU 的计算能力和算法复杂度。

**I/O 密集型任务（I/O-bound Task）**主要消耗在等待外部资源的过程中，例如等待网络响应、数据库查询结果或文件读写完成。

| 任务 | 典型类型 |
|---|---|
| 纯 Python 数值计算 | CPU 密集型 |
| 组合优化与复杂搜索 | CPU 密集型 |
| 本地数据解析与复杂文本处理 | 可能是 CPU 密集型 |
| 调用远程 LLM API | I/O 密集型 |
| 查询远程数据库 | I/O 密集型 |
| 调用 MCP 远程工具 | I/O 密集型 |
| 读取大型文件 | 可能是 I/O 密集型 |
| 本地深度学习模型推理 | 取决于 CPU、GPU 及运行时实现 |

实际应用通常是混合负载。例如，RAG 文档入库既涉及文件读取和远程 Embedding API 调用，也涉及文档解析、文本切分和数据转换。不能仅根据应用名称判断其负载类型，而应分析各个执行阶段的实际瓶颈。

![图 2　不同类型任务的时间构成](assets/04-concurrency/02-workload-types.svg)

*图 2　计算时间与等待时间的示意分布，比例不代表实际性能测量结果。*

对于 CPU 密集型任务，优化重点通常是算法效率、多核并行和硬件加速；对于 I/O 密集型任务，优化重点通常是让不同任务的等待过程重叠，提高资源利用率。

### 2.3 同步、异步、阻塞与非阻塞

这四个概念相互关联，但不是完全等价的。

| 概念 | 含义 |
|---|---|
| 同步（Synchronous） | 调用与结果返回按照当前执行流程组织 |
| 异步（Asynchronous） | 任务的发起与完成可以分离，结果随后获得 |
| 阻塞（Blocking） | 当前执行线程需要停下来等待操作满足返回条件 |
| 非阻塞（Non-blocking） | 操作不具备完成条件时，不要求调用线程持续等待 |

例如：

```python
import time

time.sleep(2)
print("完成")
```

`time.sleep()` 会阻塞调用它的线程。在这段时间内，该线程不能继续执行后续 Python 代码。

而下面的代码采用异步等待：

```python
import asyncio

async def main():
    await asyncio.sleep(2)
    print("完成")

asyncio.run(main())
```

当前协程需要等待两秒才能继续，但在等待期间，事件循环可以调度其他已经就绪的异步任务。

需要特别注意，`await` 并不意味着当前协程不需要等待结果。它的关键价值是：**等待期间可以将执行机会交给其他任务，而不是占据事件循环线程。**

这里讨论的是 Python 应用层的异步执行模型，不应与操作系统层面的异步 I/O 完成机制完全等同。底层 I/O 模型参见 CS-02 第 11 节。

## 3. Python 的并发执行模型与 GIL

### 3.1 进程、线程与协程的关系

在理解 Python 并发编程时，需要区分三个不同层次：

- 进程（Process）：操作系统进行资源隔离和管理的重要单位。
- 线程（Thread）：操作系统可以调度执行的执行流。
- 协程（Coroutine）：能够暂停和恢复执行、通常由语言运行时管理的程序抽象。

![图 3　Python 进程、线程、事件循环与协程的关系](assets/04-concurrency/03-process-thread-coroutine.svg)

*图 3　Python 进程、线程、事件循环与协程的一种典型组织方式。*

一个 Python 进程可以创建多个线程，其中某个线程可以运行一个 `asyncio` 事件循环，并由该事件循环调度大量协程。同时，Python 程序还可以创建其他进程，承担独立的计算任务。

因此，多进程、多线程和异步编程不是相互排斥的技术。实际工程中，经常将它们组合使用。

### 3.2 什么是 GIL

全局解释器锁（Global Interpreter Lock，GIL）是 CPython 的一种解释器运行机制。

在传统启用 GIL 的 CPython 构建中，同一个解释器内，线程通常需要持有 GIL 才能执行 Python 字节码或访问受其保护的 Python 对象。

因此，即使一个进程中存在多个 Python 线程，它们通常也不能同时执行同一个解释器中的纯 Python 字节码。

![图 4　传统 CPython 中多个线程竞争 GIL](assets/04-concurrency/04-gil.svg)

*图 4　传统 CPython 中多个线程竞争 GIL 的概念示意，不包含释放 GIL 的原生代码执行路径。*

这里必须明确：GIL 属于特定 Python 解释器及其构建方式的实现机制，而不是 Python 语言规范要求所有实现必须具备的机制。

### 3.3 为什么 CPython 需要 GIL

传统 CPython 广泛使用引用计数（Reference Counting）管理对象生命周期，并维护对象、内存分配器以及解释器内部的各种状态。

假设两个线程同时修改同一个对象的引用计数：

```text
初始引用计数：10

线程 A：读取引用计数 10
线程 B：读取引用计数 10
线程 A：写入引用计数 11
线程 B：写入引用计数 11

最终结果：11
逻辑上的正确结果：12
```

如果运行时缺少适当的同步机制，就可能产生错误的引用计数，进而导致内存管理问题。

传统 GIL 设计通过较粗粒度的互斥机制，简化了解释器内部状态保护和部分 C 扩展的开发。

不过，GIL 并不是实现 Python 内存安全的唯一方案。自由线程（Free-threaded）CPython 通过调整引用计数、对象访问同步和其他内部机制，实现不依赖传统 GIL 的执行模式。

### 3.4 GIL 为什么不影响所有多线程场景

GIL 限制的是特定条件下 Python 代码的并行执行，并不意味着 Python 线程始终无法并行。

在传统 CPython 中，以下情况通常可以释放 GIL：

| 操作 | 执行特点 |
|---|---|
| 等待网络 I/O | 其他线程可以获得执行机会 |
| 等待部分文件 I/O | 其他线程可以继续运行 |
| `time.sleep()` | 休眠期间释放 GIL |
| 主动释放 GIL 的 C/C++ 扩展 | 原生代码可能并行执行 |
| 部分 NumPy 数值运算 | 计算可能在释放 GIL 后进行 |
| GPU 计算 | 实际计算主要由 GPU 执行 |

例如，一个线程向远程模型服务发起请求并等待响应时，其他线程可以继续执行 Python 代码。这使得多线程在 I/O 密集型场景中仍然具有实际价值。

对于 NumPy、PyTorch 等科学计算或深度学习库，还需要检查具体算子、数据类型和底层运行时的实现。有些运算会释放 GIL，有些则不会；部分库内部已经具有自己的线程池。

因此，不能简单认为使用 Python 的所有计算任务都无法通过线程获得并行加速。

### 3.5 不同 Python 版本中的 GIL

Python 的并发机制正在随着解释器的发展发生变化。学习 GIL 时，需要避免将过去的实现限制当作永远不变的语言特性。

| CPython 版本 | GIL 与自由线程机制 |
|---|---|
| Python 3.12 及以前 | 常规构建采用传统 GIL；3.12 引入支持每解释器 GIL 的相关机制 |
| Python 3.13 | 根据 PEP 703，引入实验性的可选自由线程构建 |
| Python 3.14 | 根据 PEP 779，自由线程构建成为正式支持的可选构建方式 |
| 常规启用 GIL 的构建 | 仍遵循传统 GIL 执行模型 |

Python 3.14 正式支持自由线程，并不意味着所有 Python 3.14 程序都已经移除了 GIL。自由线程仍然是一种可选构建方式，部分尚未适配的第三方扩展还可能重新启用 GIL。（参见 [Free-threaded Python](https://docs.python.org/3.14/howto/free-threading-python.html)、[PEP 779](https://peps.python.org/pep-0779/) 及 [What's New in Python 3.14](https://docs.python.org/3.14/whatsnew/3.14.html)。）

在 Python 3.13 及以上的 CPython 中，可以通过以下方式检查当前运行状态：

```python
import sys
import sysconfig

print(sys.version)

# 当前解释器是否为支持自由线程的构建
print(sysconfig.get_config_var("Py_GIL_DISABLED") == 1)

# 当前运行时是否实际启用了 GIL
print(sys._is_gil_enabled())
```

构建是否支持自由线程，与当前运行时是否启用 GIL，是两个不同的问题。

在自由线程模式下，多个 Python 线程可以在多个 CPU 核心上同时执行，但这并不意味着程序会自动加速，也不意味着共享状态自动变得安全。

### 3.6 GIL 不等于线程安全

这是 Python 并发编程中非常重要的一个知识点。

GIL 主要保护解释器内部运行机制，不负责保证业务操作的完整性。

例如：

```python
if account["balance"] >= amount:
    account["balance"] -= amount
```

这个逻辑包含余额检查、计算和更新等多个操作。其他线程可能在相关操作之间改变余额，使之前的判断失效。

即使某些内置对象操作在特定 CPython 版本中具有原子性，也不应据此认为由多个操作组成的业务逻辑具有原子性。

**解释器内部安全与业务逻辑线程安全是两个不同的层次。** 业务共享状态仍然需要锁、不可变对象、消息传递或其他明确的同步机制。

## 4. Python 多线程编程

### 4.1 threading 模块

Python 标准库中的 `threading` 模块提供线程创建、生命周期管理以及线程间同步能力。

基本用法如下：

```python
import threading
import time


def worker(name: str) -> None:
    print(f"{name} 开始")

    # 模拟阻塞式 I/O
    time.sleep(1)

    print(f"{name} 完成")


thread_a = threading.Thread(
    target=worker,
    args=("任务 A",),
)

thread_b = threading.Thread(
    target=worker,
    args=("任务 B",),
)

thread_a.start()
thread_b.start()

thread_a.join()
thread_b.join()

print("全部任务完成")
```

在这个示例中，两个线程分别执行 `worker()`。当一个线程等待时，另一个线程可以继续推进。

| 方法或属性 | 作用 |
|---|---|
| `Thread(target=...)` | 创建线程对象 |
| `start()` | 启动新的线程 |
| `run()` | 执行线程目标逻辑 |
| `join()` | 等待目标线程结束 |
| `is_alive()` | 判断线程是否仍在运行 |
| `current_thread()` | 获取当前线程对象 |
| `daemon` | 设置或查询守护线程属性 |

需要注意，直接调用 `thread.run()` 并不会启动新的操作系统线程，它只是在当前线程中执行相应的方法。

`join()` 也不会启动线程，而是阻塞调用者，等待目标线程结束。

### 4.2 线程的生命周期

![图 5　线程的生命周期](assets/04-concurrency/05-thread-lifecycle.svg)

*图 5　Thread 对象生命周期与底层线程运行状态的简化关系。*

一个 `Thread` 对象只能启动一次。如果需要再次执行相同任务，应创建新的线程对象，或者使用可复用工作线程的线程池。

另外，线程目标函数中的未捕获异常不会自动通过 `join()` 传播给调用线程。若希望方便地获取返回值和处理任务异常，通常更适合使用后面介绍的 `Future`。

### 4.3 守护线程与非守护线程

Python 线程可以设置为守护线程（Daemon Thread）。

```python
thread = threading.Thread(
    target=worker,
    args=("监控任务",),
    daemon=True,
)
```

当程序中只剩下守护线程时，解释器可以退出，不必等待这些线程正常完成。

这类线程适合某些允许随程序结束而终止的辅助工作，但不适合必须完成的任务，例如数据库写入、重要文件保存和关键资源清理。

守护线程可能在解释器关闭过程中被突然停止，不能将其视为可靠的后台任务机制。

### 4.4 线程间共享内存

同一个进程中的多个线程通常共享 Python 堆对象，因此可以直接访问共同的数据结构。

```python
import threading

results = []


def worker(value: int) -> None:
    results.append(value)


threads = [
    threading.Thread(target=worker, args=(i,))
    for i in range(3)
]

for thread in threads:
    thread.start()

for thread in threads:
    thread.join()

print(results)
```

共享内存降低了线程之间传递数据的成本，但也增加了状态管理的复杂性。

上述示例不能保证元素的追加顺序。更复杂的共享状态操作还可能产生竞态条件。

在工程中，应首先明确对象的所有权：

| 状态类型 | 建议处理方式 |
|---|---|
| 只读配置 | 可以共享，保证不被意外修改 |
| 单次任务的中间变量 | 优先使用局部变量 |
| 线程独立的运行状态 | 可使用 `threading.local()` |
| 需要共同修改的状态 | 使用锁或消息传递 |
| 跨线程任务和结果传递 | 使用线程安全队列 |

### 4.5 竞态条件

竞态条件（Race Condition）指程序结果依赖多个任务的执行顺序，而该顺序无法得到可靠控制。

例如，两个线程分别尝试更新同一个计数器：

```python
current = counter
counter = current + 1
```

其可能的交错执行过程如下。

![图 6　竞态条件中的更新丢失](assets/04-concurrency/06-race-condition.svg)

*图 6　缺少同步保护时可能出现的更新丢失问题。*

这只是可能的交错执行过程，并不意味着任意 CPython 版本中的所有简单整数更新都必然产生这个结果。实际表现与解释器实现、字节码和调度时机有关。

并发正确性不能依赖某次测试恰好得到正确结果。

### 4.6 Lock：互斥锁

Python 使用 `threading.Lock` 对临界区进行保护。

```python
import threading

counter = 0
lock = threading.Lock()


def increment() -> None:
    global counter

    for _ in range(10_000):
        with lock:
            counter += 1


threads = [
    threading.Thread(target=increment)
    for _ in range(4)
]

for thread in threads:
    thread.start()

for thread in threads:
    thread.join()

print(counter)
```

在所有线程均正常完成的情况下，最终计数应为 `40000`。

这里的 `with lock` 利用了 PY-03 中介绍的上下文管理协议。进入代码块时获取锁，退出代码块时释放锁，即使中间发生异常，也可以正常执行释放操作。

下面两种形式在基本锁管理语义上等价：

```python
lock.acquire()

try:
    # 临界区
    pass
finally:
    lock.release()
```

```python
with lock:
    # 临界区
    pass
```

工程中应优先采用 `with lock`，减少因异常或提前返回导致的锁泄漏。

锁的范围既不能过小，以至于无法保护完整的业务操作，也不宜过大，否则可能降低并发效率。

### 4.7 RLock 与其他线程同步机制

可重入锁（Reentrant Lock，RLock）允许拥有该锁的线程重复获取它，并在对应次数的释放之后真正解除锁定。

例如：

```python
import threading

lock = threading.RLock()


def inner() -> None:
    with lock:
        print("inner")


def outer() -> None:
    with lock:
        inner()


outer()
```

如果将这里的 `RLock` 替换为普通 `Lock`，同一个线程第二次获取尚未释放的锁时就可能永久等待。

除了互斥锁，`threading` 还提供其他同步原语：

| 同步原语 | 主要作用 | 典型场景 |
|---|---|---|
| `Lock` | 同一时刻仅允许一个线程进入临界区 | 更新共享状态 |
| `RLock` | 允许同一线程重复获取锁 | 嵌套加锁 |
| `Semaphore` | 限制同时进入的线程数量 | 控制资源访问数量 |
| `BoundedSemaphore` | 限制访问数量并检查过量释放 | 固定容量资源 |
| `Event` | 通过标志通知其他线程 | 停止信号、初始化完成 |
| `Condition` | 等待共享状态满足指定条件 | 复杂生产者—消费者协作 |
| `Barrier` | 等待指定数量的线程到达同步点 | 多阶段并行计算 |

同步原语的操作系统原理见 CS-02 第 7 节。Python 中应重点掌握其接口、作用范围以及正确的资源释放方式。（参见 [threading](https://docs.python.org/3.14/library/threading.html)。）

### 4.8 使用 Queue 进行线程间通信

相比直接共享可变容器，线程安全队列通常可以降低多线程之间的耦合程度。

Python 的 `queue.Queue` 在内部实现了线程同步机制，适合在多个生产者和消费者之间传递对象。

```python
import queue
import threading

tasks = queue.Queue(maxsize=10)


def worker() -> None:
    while True:
        item = tasks.get()

        try:
            if item is None:
                return

            print(f"处理任务：{item}")

        finally:
            tasks.task_done()


thread = threading.Thread(target=worker)
thread.start()

for i in range(5):
    tasks.put(i)

# 发送结束标记
tasks.put(None)

tasks.join()
thread.join()
```

其中：

| API | 含义 |
|---|---|
| `put(item)` | 将任务放入队列 |
| `get()` | 从队列取出任务 |
| `task_done()` | 声明一个已取出的任务处理完成 |
| `join()` | 等待队列中所有已提交任务完成 |
| `maxsize` | 限制队列中等待取出的元素数量 |

`Queue.join()` 等待的是队列维护的未完成任务计数归零，并不是等待工作线程退出。

`maxsize` 可以避免生产速度远高于消费速度时，任务无限堆积在内存中。队列满时，默认的 `put()` 会等待可用空间。

![图 7　有界队列与生产者消费者](assets/04-concurrency/07-bounded-queue.svg)

*图 7　通过有界队列实现生产者与消费者之间的数据传递和背压。*

这种方式在文件处理、日志收集和数据预处理等场景中十分常见。

这里的队列属于单进程内的线程通信机制，不具备持久化、跨服务任务投递或故障恢复能力，不能与 Redis、RabbitMQ 等消息队列系统等同。

### 4.9 线程如何停止

Python 的 `threading` 没有提供用于安全、任意地强制终止其他线程的通用接口。

通常采用协作式停止机制：

```python
import threading

stop_event = threading.Event()


def worker() -> None:
    while not stop_event.is_set():
        # 模拟周期性工作，并允许停止信号唤醒等待
        if stop_event.wait(timeout=0.5):
            break

        print("执行一次工作")


thread = threading.Thread(target=worker)
thread.start()

# 请求线程停止
stop_event.set()

# 等待线程完成清理并退出
thread.join()
```

停止信号只是要求线程结束，而不是直接杀死线程。如果线程长时间阻塞在一个不响应停止信号的第三方函数中，仍然可能无法及时退出。

因此，阻塞式 I/O 同样需要合理的超时机制。

## 5. Python 多进程编程

### 5.1 为什么需要多进程

在常规启用 GIL 的 CPython 中，如果计算任务主要执行纯 Python 代码，那么多个线程通常无法充分利用多个 CPU 核心进行这类计算。

多进程提供了另一种思路：创建多个独立进程，每个进程具有自己的解释器、地址空间和运行状态。

![图 8　多个 CPython 进程与 CPU 核心](assets/04-concurrency/08-multiprocessing.svg)

*图 8　多个传统 CPython 进程可分别利用计算资源，不受同一个 GIL 的限制。实际 CPU 分配由操作系统调度。*

多进程特别适合具有较高计算成本、能够拆分为独立子任务的纯 Python 计算工作，例如参数搜索、独立仿真、批量数据分析等。

### 5.2 multiprocessing 模块

`multiprocessing` 模块提供创建进程、进程间通信和进程同步等能力。

```python
import multiprocessing
import os


def worker(value: int) -> None:
    print(
        f"进程 ID：{os.getpid()}，"
        f"计算结果：{value ** 2}"
    )


if __name__ == "__main__":
    processes = [
        multiprocessing.Process(
            target=worker,
            args=(i,),
        )
        for i in range(3)
    ]

    for process in processes:
        process.start()

    for process in processes:
        process.join()
```

其基本接口与 `threading.Thread` 类似。

| API | 作用 |
|---|---|
| `Process()` | 创建进程对象 |
| `start()` | 启动子进程 |
| `join()` | 等待子进程退出 |
| `is_alive()` | 判断子进程是否存活 |
| `pid` | 获取进程 ID |
| `exitcode` | 获取进程退出状态 |
| `terminate()` | 请求强制终止进程 |
| `kill()` | 在支持的平台上使用相应强制终止机制 |

进程能够提供比线程更强的隔离性，但强制终止仍可能破坏队列、锁以及正在执行的文件或数据库操作。

正常情况下，应优先让子进程完成任务、释放资源并主动退出。

### 5.3 为什么需要 `if __name__ == "__main__"`

多进程示例通常会包含以下入口保护：

```python
if __name__ == "__main__":
    main()
```

其原因与子进程启动方式有关。

当采用 `spawn` 等启动方式时，子进程需要建立自己的 Python 解释器，并导入相关模块。如果进程创建代码直接位于模块顶层，那么子进程导入模块时可能再次尝试创建新的子进程，导致启动失败等问题。

正确做法是将可供子进程调用的函数定义放在模块顶层，而将启动逻辑放在入口保护中。

```python
import multiprocessing


def calculate(x: int) -> int:
    return x * x


def main() -> None:
    process = multiprocessing.Process(
        target=calculate,
        args=(10,),
    )

    process.start()
    process.join()


if __name__ == "__main__":
    main()
```

这也是 Python 模块导入机制在多进程场景中的直接体现，相关基础见 [PY-01《Python 语言基础》](01-python-fundamentals.md)。

### 5.4 进程启动方式

Python 的 `multiprocessing` 支持三种主要的进程启动方式。

| 启动方式 | 基本机制 | 主要特点 |
|---|---|---|
| `fork` | 基于父进程创建子进程 | 可利用写时复制，但继承多线程进程状态存在风险 |
| `spawn` | 创建新的 Python 解释器 | 隔离更明确，启动与重新导入成本较高 |
| `forkserver` | 由专门的服务进程创建子进程 | 降低直接 fork 多线程父进程的风险 |

不同操作系统和 Python 版本具有不同的默认启动方式。

以 Python 3.14 为基准：

| 平台 | 默认启动方式 |
|---|---|
| Windows | `spawn` |
| macOS | `spawn` |
| Linux 等支持 `forkserver` 的 POSIX 平台 | `forkserver` |

Python 3.14 不再将 `fork` 作为任何平台的默认进程启动方式。旧教程中常见的“Linux 默认使用 fork”的说法需要结合 Python 版本理解。（参见 [multiprocessing](https://docs.python.org/3.14/library/multiprocessing.html#contexts-and-start-methods) 与 [What's New in Python 3.14](https://docs.python.org/3.14/whatsnew/3.14.html)。）

可以通过以下代码查看实际配置：

```python
import multiprocessing

print(multiprocessing.get_start_method())
```

也可以显式获取特定启动上下文：

```python
import multiprocessing

ctx = multiprocessing.get_context("spawn")

process = ctx.Process(target=print, args=("hello",))
```

这里仅创建了进程对象。实际调用 `start()` 的入口仍应遵循前文的模块入口保护要求。

使用多进程的第三方库时，不宜随意修改全局启动方式，而应优先使用独立的 multiprocessing context，减少与应用其他部分的冲突。

### 5.5 进程间通信

线程之间可以直接共享同一个进程中的对象，而普通进程拥有独立的地址空间。

因此，进程之间通常通过进程间通信（Inter-Process Communication，IPC）机制交换数据。

| Python IPC 机制 | 主要特点 |
|---|---|
| `multiprocessing.Queue` | 支持多个进程之间传递消息 |
| `multiprocessing.Pipe` | 在通信端点之间传输数据 |
| `multiprocessing.Value` | 共享指定类型的值 |
| `multiprocessing.Array` | 共享数组 |
| `multiprocessing.Manager` | 通过代理访问管理进程中的对象 |
| `multiprocessing.shared_memory` | 允许进程直接访问共享内存区域 |

例如，通过队列将子进程计算结果返回给父进程：

```python
import multiprocessing


def worker(output_queue) -> None:
    output_queue.put(sum(range(100)))


if __name__ == "__main__":
    output_queue = multiprocessing.Queue()

    process = multiprocessing.Process(
        target=worker,
        args=(output_queue,),
    )

    process.start()

    try:
        result = output_queue.get(timeout=5)
        print(result)
    finally:
        process.join()
        output_queue.close()
        output_queue.join_thread()
```

该示例用于说明结果传递机制，并不构成完整的子进程故障恢复方案。实际应用需要进一步处理队列超时、子进程异常及无法及时退出等情况。

多进程队列通常需要将 Python 对象序列化后进行传输，再由接收方反序列化。因此，跨进程传递大型对象可能产生明显开销。

共享内存可以减少部分序列化与复制成本，但会重新引入并发访问控制、生命周期管理和资源清理问题。

### 5.6 多进程中的共享数据与同步

进程之间不共享普通 Python 对象，并不意味着多进程不需要锁。

例如：

```python
counter = multiprocessing.Value("i", 0)
```

这个对象表示可以在进程之间共享的整数值。

下面的复合操作仍然需要同步保护：

```python
with counter.get_lock():
    counter.value += 1
```

虽然 `Value` 默认提供同步包装，但一次读取和一次写入分别受到保护，并不自动保证完整的读取—修改—写入操作具有原子性。

这一点与线程中的业务状态安全问题本质相同。

### 5.7 多进程的工程代价

多进程虽然能够获得计算并行能力，但也伴随着额外成本。

| 成本 | 说明 |
|---|---|
| 进程启动 | 创建解释器、导入模块、初始化环境 |
| 内存占用 | 多个进程可能分别持有运行状态与数据 |
| 序列化 | 任务参数和结果需要转换为可传输形式 |
| 进程间通信 | 消息传递和同步需要额外时间 |
| 任务调度 | 工作进程需要接收和分配任务 |
| 资源复制 | 模型、连接和其他资源可能需要重新初始化 |

如果任务本身只需要很短的计算时间，那么创建进程和传输任务的成本可能超过并行计算带来的收益。

在 AI 应用中，还需要避免简单地为每个进程加载一份大型模型。对于 GPU 模型，多个进程分别初始化模型可能增加显存占用，并涉及 CUDA 等运行时对进程启动方式的特殊要求。

## 6. 线程池、进程池与 Future

### 6.1 为什么需要执行器

直接使用 `Thread` 或 `Process` 时，开发者需要手动创建执行资源、管理任务、等待结束，并自行设计返回值和异常传递机制。

执行器（Executor）将任务提交与底层执行资源的管理分离。

Python 标准库 `concurrent.futures` 提供统一的高级接口：

```text
concurrent.futures
├── Executor
├── ThreadPoolExecutor
├── ProcessPoolExecutor
├── InterpreterPoolExecutor  # Python 3.14+
└── Future
```

其中，线程池和进程池是本篇需要重点掌握的两种执行器。

![图 9　执行器、任务队列和 Future](assets/04-concurrency/09-executor.svg)

*图 9　执行器管理任务调度及可复用工作单元，调用方通过 Future 获得执行结果。*

执行器的主要优势在于复用工作线程或工作进程，而不是每次提交任务都重新创建执行资源。

### 6.2 ThreadPoolExecutor

`ThreadPoolExecutor` 是基于线程的执行器，适合处理阻塞式 I/O 等任务。

```python
from concurrent.futures import ThreadPoolExecutor
import time


def fetch_data(name: str) -> str:
    time.sleep(1)
    return f"{name} 返回结果"


with ThreadPoolExecutor(max_workers=3) as executor:
    futures = [
        executor.submit(fetch_data, name)
        for name in ["模型 A", "模型 B", "模型 C"]
    ]

    results = [
        future.result()
        for future in futures
    ]

print(results)
```

`max_workers=3` 表示线程池最多使用三个工作线程。

这里的任务提交操作与结果获取操作是分离的：`submit()` 不需要等待目标函数执行结束，而是返回一个 Future 对象。

上下文管理器退出时会执行执行器的关闭流程，默认等待已提交任务完成。

### 6.3 ProcessPoolExecutor

`ProcessPoolExecutor` 采用与线程池类似的接口，但底层使用多个进程执行任务。

```python
from concurrent.futures import ProcessPoolExecutor


def calculate(n: int) -> int:
    return sum(i * i for i in range(n))


def main() -> None:
    inputs = [1_000_000, 2_000_000, 3_000_000]

    with ProcessPoolExecutor(max_workers=3) as executor:
        results = list(
            executor.map(calculate, inputs)
        )

    print(results)


if __name__ == "__main__":
    main()
```

使用进程池时，应特别注意：

- 目标函数通常应定义在可导入模块的顶层。
- 任务参数与返回值应满足相应的序列化要求。
- 不应假定父进程中的数据库连接、网络客户端或模型对象可以直接安全地在子进程中复用。
- 在普通 Python 脚本中使用进程池，应保留入口保护。

交互式解释器及部分 Notebook 环境中的局部函数、Lambda 表达式等对象可能无法被子进程正常导入或序列化。

### 6.4 Future：未来结果对象

Future 表示一个尚未获得或已经完成的任务结果。

在 `concurrent.futures` 中，一个 Future 主要具有以下生命周期：

![图 10　Future 状态转换](assets/04-concurrency/10-future-states.svg)

*图 10　concurrent.futures.Future 的简化状态转换。*

其常用方法如下：

| 方法 | 作用 |
|---|---|
| `result(timeout=None)` | 等待任务并获取结果，必要时重新抛出任务异常 |
| `exception(timeout=None)` | 获取任务产生的异常 |
| `done()` | 判断任务是否已完成或取消 |
| `running()` | 判断任务是否正在执行 |
| `cancel()` | 尝试取消尚未开始的任务 |
| `cancelled()` | 判断任务是否已被取消 |
| `add_done_callback()` | 注册完成回调 |

需要特别注意，`future.result(timeout=...)` 超时仅意味着调用方停止继续等待该结果，并不自动停止底层任务。

对于已经运行的线程池或进程池任务，`Future.cancel()` 通常不能将其强制终止。

### 6.5 submit、map 与 as_completed

执行器提供多种任务提交和结果消费方式。

`submit()` 适合独立提交任务，获取各自的 Future：

```python
future = executor.submit(calculate, 1000)
```

`map()` 适合将同一个函数应用于多组输入：

```python
results = executor.map(calculate, inputs)
```

`as_completed()` 适合按照任务实际完成的先后顺序处理结果：

```python
from concurrent.futures import (
    ThreadPoolExecutor,
    as_completed,
)


def work(value: int) -> int:
    return value ** 2


with ThreadPoolExecutor(max_workers=3) as executor:
    futures = {
        executor.submit(work, value): value
        for value in range(5)
    }

    for future in as_completed(futures):
        value = futures[future]

        try:
            result = future.result()
            print(value, result)
        except Exception as exc:
            print(value, exc)
```

| 方式 | 结果顺序 | 适用场景 |
|---|---|---|
| `submit()` | 由调用方决定如何消费 | 独立任务及灵活控制 |
| `map()` | 按输入顺序返回 | 批量同构任务 |
| `as_completed()` | 按任务完成情况消费 | 尽早处理已经完成的任务 |

例如，在并发调用多个远程模型时，如果希望最先返回的模型结果被优先处理，可以考虑 `as_completed()`。

需要注意：`max_workers` 限制的是工作单元数量，不等于限制提交任务的总数。一次性提交海量任务仍可能导致等待队列和内存不断增长。

Python 3.14 为 `Executor.map()` 增加了 `buffersize` 参数，可以控制尚未被消费的已提交任务数量，减少无限制提交造成的资源压力。（参见 [concurrent.futures](https://docs.python.org/3.14/library/concurrent.futures.html)。）

### 6.6 InterpreterPoolExecutor

Python 3.14 增加了 `InterpreterPoolExecutor`，提供一种不同于传统线程池和进程池的并行计算方式。

其每个工作线程运行自己的 Python 解释器，具有独立的解释器状态；在启用 GIL 的构建中，各解释器具有独立的 GIL，因此能够获得多核计算并行能力。

不过，各解释器之间不能像普通线程那样直接共享可变 Python 对象，任务和数据仍需要通过适当方式传递。部分第三方扩展的多解释器兼容性也需要验证。（参见 [InterpreterPoolExecutor](https://docs.python.org/3.14/library/concurrent.futures.html#interpreterpoolexecutor)。）

| 执行器 | 基本执行单位 | 状态隔离特点 |
|---|---|---|
| `ThreadPoolExecutor` | 多个线程 | 共享同一解释器中的对象 |
| `ProcessPoolExecutor` | 多个进程 | 独立地址空间 |
| `InterpreterPoolExecutor` | 多线程与独立解释器 | 同一进程内的解释器状态隔离 |

对于当前 AI 全栈开发的学习路线，建议首先掌握传统线程池和进程池。多解释器及自由线程模式可以作为 Python 并发技术演进的扩展知识。

## 7. asyncio 与协程

### 7.1 什么是 asyncio

`asyncio` 是 Python 标准库中的异步并发框架，主要用于组织和调度异步任务。

它包含以下核心机制：

| 机制 | 作用 |
|---|---|
| Coroutine | 表示能够暂停与恢复的计算过程 |
| Awaitable | 表示能够通过 `await` 等待的对象 |
| Task | 将协程封装为由事件循环管理的任务 |
| Future | 表示未来完成的结果 |
| Event Loop | 调度任务、回调、定时器和异步 I/O |
| Synchronization Primitives | 协调多个异步任务 |
| Queue | 在异步任务之间传递数据 |

与传统多线程模型不同，典型的 `asyncio` 程序可以在单个线程上调度大量协程。

这使其非常适合网络服务、远程 LLM 调用、数据库访问、流式数据处理和 Agent 工具调用等具有大量等待操作的应用。

### 7.2 普通函数与协程函数

普通函数使用 `def` 定义，协程函数通常使用 `async def` 定义。

```python
def normal_function():
    return "hello"
```

```python
async def coroutine_function():
    return "hello"
```

两者最重要的区别不仅在于定义语法，还在于调用行为。

```python
result = normal_function()
```

调用普通函数会直接执行函数体，并返回结果。

而：

```python
coro = coroutine_function()
```

调用协程函数会创建一个协程对象（Coroutine Object），函数体尚未开始执行。

协程需要被等待或由运行时调度，才能真正执行。

```python
import asyncio


async def get_result() -> str:
    return "hello"


async def main() -> None:
    result = await get_result()
    print(result)


asyncio.run(main())
```

这里存在三个不同的概念：

| 表达式 | 含义 |
|---|---|
| `get_result` | 协程函数 |
| `get_result()` | 创建协程对象 |
| `await get_result()` | 驱动协程执行并等待其结果 |

一个原生协程对象不能在完成后再次被等待执行。如果需要重新调用相同逻辑，应重新调用协程函数，生成新的协程对象。

### 7.3 async 与 await 的作用

`async` 和 `await` 是 Python 异步编程的核心语法。

`async def` 用于定义异步函数；`await` 用于等待一个可等待对象（Awaitable）。

例如：

```python
import asyncio


async def fetch_data() -> str:
    print("开始请求")

    await asyncio.sleep(1)

    print("请求完成")
    return "data"
```

可以将 `await` 理解为一个潜在的暂停位置。

当被等待的操作尚未完成，并且支持挂起当前执行过程时，当前任务可以暂停，将执行机会交给事件循环。待所等待的操作完成后，再恢复运行。

但 `await` 并不是每次都会发生任务切换。如果被等待对象已经完成，或者被等待的协程可以直接执行完毕，那么调用方可能继续运行而不让出执行机会。

这意味着：

**`async` 不自动产生并发，`await` 不保证每次都触发调度，异步函数也不自动成为非阻塞函数。**

### 7.4 协程与生成器的区别

PY-03 已经介绍了生成器（Generator）如何通过 `yield` 暂停并保存执行状态。

协程与生成器都具有可暂停、可恢复的特点，但它们的主要设计目的不同。

| 比较维度 | 普通生成器 | 原生协程 |
|---|---|---|
| 定义方式 | `def` 与 `yield` | 不含 `yield` 的 `async def` |
| 主要用途 | 惰性产生数据 | 表达异步计算 |
| 驱动方式 | `next()`、`send()` 等 | `await`、Task、事件循环 |
| 暂停机制 | `yield` | 可发生挂起的 `await` |
| 返回模型 | 逐项产生值 | 最终返回结果或抛出异常 |
| 是否天然提供并发 | 否 | 否，需要任务调度机制 |

Python 早期异步机制与生成器存在历史联系，但现代 Python 应优先使用原生 `async/await` 语法，而不是依赖早期基于生成器的协程写法。

## 8. 事件循环的运行原理

### 8.1 什么是事件循环

事件循环（Event Loop）是 `asyncio` 中的核心调度机制。

它负责管理已经就绪的任务、尚未完成的异步操作、定时器和回调，并在适当时机恢复暂停的任务。

一个典型的事件循环可以从逻辑上理解为以下几个部分。

![图 11　事件循环的运行模型](assets/04-concurrency/11-event-loop.svg)

*图 11　asyncio 事件循环的概念运行模型，具体内部调度结构由实现决定。*

事件循环并不是一个为每个协程创建独立线程的机制。它通过维护任务执行状态，在不同任务之间进行协作式调度。

### 8.2 事件循环如何等待网络数据

假设一个协程需要向远程大语言模型发送网络请求。

在异步网络库的支持下，其过程可以简化为：

1. 协程发起网络操作。
2. 如果结果尚不可用，协程挂起，等待相关 Future。
3. 事件循环继续执行其他已就绪任务。
4. 底层 I/O 机制发现数据可读取或相关操作已经完成。
5. 事件循环处理 I/O 通知，并安排等待任务恢复运行。
6. 协程从暂停位置继续执行，读取和处理结果。

在 Linux 等系统中，基于 Selector 的事件循环可以利用 `epoll` 等 I/O 多路复用机制；在 Windows 上，默认的 Proactor 事件循环可以利用基于 I/O 完成通知的系统能力。

因此，Python 应用层的 `asyncio` 可以构建在不同的操作系统 I/O 模型之上。

相关系统调用和 Reactor、Proactor 原理见 CS-02 第 11 节。这里需要重点理解的是：**事件循环将外部 I/O 事件与 Python 协程的恢复执行关联起来。**

### 8.3 协作式调度与抢占式调度

操作系统线程通常可以由调度器抢占，而 `asyncio` 中的任务主要采用协作式调度（Cooperative Scheduling）。

| 比较维度 | 操作系统线程 | asyncio 任务 |
|---|---|---|
| 调度主体 | 操作系统 | 事件循环 |
| 调度方式 | 通常为抢占式调度 | 协作式调度 |
| 切换时机 | 可由操作系统调度策略决定 | 任务挂起或本次执行结束 |
| 是否需要显式等待点 | 不需要 | 通常通过异步操作挂起 |
| 长时间计算的影响 | 占用线程及 CPU 资源 | 可能阻塞同一事件循环中的其他任务 |

例如：

```python
async def heavy_compute():
    result = 0

    for i in range(100_000_000):
        result += i

    return result
```

虽然这个函数使用 `async def` 定义，但其内部没有能够让任务挂起的操作。

如果在事件循环线程中执行，它可能长时间占用该线程，导致其他协程无法及时运行。

这也是异步程序出现响应延迟时需要重点检查的问题之一。

### 8.4 asyncio.run()

`asyncio.run()` 是运行独立异步程序的常用入口。

```python
import asyncio


async def main():
    print("异步程序开始")

    await asyncio.sleep(1)

    print("异步程序结束")


if __name__ == "__main__":
    asyncio.run(main())
```

它主要负责管理事件循环的生命周期、执行入口任务，以及相关的异步生成器和默认执行器清理工作。

一般情况下，应用开发者不需要手动创建并关闭事件循环。

如果已经处于一个正在运行事件循环的线程中，则不能再次在该线程内调用 `asyncio.run()`。例如，部分 Jupyter Notebook 环境已经运行了事件循环，可以直接使用顶层 `await`。

```python
await main()
```

这是 Notebook 等支持顶层 `await` 的环境中的写法，不是普通 Python 脚本模块顶层的通用语法。

如果需要在同一个运行环境中多次执行顶层异步操作，可以了解 Python 3.11 引入的 `asyncio.Runner`。

### 8.5 获取当前事件循环

在协程内部，可以通过以下方式获取正在运行的事件循环：

```python
import asyncio


async def main():
    loop = asyncio.get_running_loop()

    print(type(loop).__name__)


asyncio.run(main())
```

`get_running_loop()` 适用于确实存在正在运行事件循环的上下文。

对于普通应用代码，应优先采用 `asyncio.run()` 和 `get_running_loop()` 等明确的生命周期管理方式，不建议依赖旧教程中隐式创建事件循环的行为。

Python 3.14 中，如果不存在当前事件循环，`get_event_loop()` 会抛出 `RuntimeError`；事件循环策略系统也已被弃用。（参见 [Event Loop](https://docs.python.org/3.14/library/asyncio-eventloop.html) 和 [Runners](https://docs.python.org/3.14/library/asyncio-runner.html)。）

## 9. Coroutine、Task 与 Future

### 9.1 三种可等待对象

在 `asyncio` 中，经常遇到 Coroutine、Task 和 Future。这三个概念之间存在重要区别。

可等待对象（Awaitable）是可以出现在 `await` 表达式中的对象。

常见的可等待对象包括：

![图 12　Coroutine、Task 与 Future](assets/04-concurrency/12-awaitables.svg)

*图 12　常见可等待对象之间的关系。Task 具有 Future 接口，并负责驱动协程执行。*

除了上述对象，Python 还支持实现 `__await__()` 等相关协议的自定义可等待对象。

### 9.2 Coroutine：描述需要执行的异步逻辑

```python
async def fetch():
    return "data"


coro = fetch()
```

这里的 `coro` 表示一个可以被驱动的异步计算过程。

它并未自动成为事件循环中的独立调度任务。如果直接使用：

```python
result = await fetch()
```

被调用的协程通常作为当前任务的一部分执行，直到返回结果或者进一步挂起。

### 9.3 Task：独立调度的协程任务

`asyncio.create_task()` 可以将一个协程封装为 Task，使其成为由当前事件循环管理的独立任务。

```python
import asyncio


async def fetch():
    await asyncio.sleep(1)
    return "data"


async def main():
    task = asyncio.create_task(fetch())

    print("可以继续执行其他逻辑")

    result = await task

    print(result)


asyncio.run(main())
```

Task 负责驱动协程执行、记录任务的最终结果与异常，并提供取消等生命周期控制能力。

使用 `create_task()` 时，通常需要保存 Task 的引用，并明确由哪个调用方负责等待其完成、处理异常或取消任务。不能仅仅因为任务已经创建，就不再考虑其生命周期。

### 9.4 Future：异步操作的结果容器

`asyncio.Future` 常用于连接底层回调式接口和上层 `async/await` 代码。

```python
import asyncio


async def main():
    loop = asyncio.get_running_loop()

    future = loop.create_future()

    # 1 秒后由事件循环回调设置结果
    loop.call_later(
        1,
        future.set_result,
        "data",
    )

    result = await future

    print(result)


asyncio.run(main())
```

Future 本身不一定负责执行计算逻辑，它可以只是一个表示“结果尚未准备好”的对象。

当外部操作完成时，相关代码设置 Future 的结果或异常。等待该 Future 的任务随后可以恢复运行。

在普通业务代码中，通常直接使用协程和 Task 即可，不需要频繁手动创建 Future。

### 9.5 两种 Future 的区别

`asyncio.Future` 与 `concurrent.futures.Future` 虽然名称相同，但属于不同的执行体系。

| 比较维度 | `concurrent.futures.Future` | `asyncio.Future` |
|---|---|---|
| 所属机制 | 线程池、进程池等执行器 | asyncio 事件循环 |
| 等待结果 | `future.result()` | `await future` |
| 未完成时调用 `result()` | 可以阻塞等待 | 抛出 `InvalidStateError` |
| 是否可以直接 await | 不可以 | 可以 |
| 线程安全设计 | 面向执行器与线程协作 | 不具备通用线程安全性 |
| 典型用途 | 获取工作线程或进程结果 | 连接异步 I/O、回调和协程 |

如果需要将执行器返回的 Future 转换为可以在 asyncio 中等待的对象，可以使用 `asyncio.wrap_future()`。

更常见的方式是直接使用 `asyncio.to_thread()` 或 `loop.run_in_executor()`，由它们完成相应的适配。（参见 [Futures](https://docs.python.org/3.14/library/asyncio-future.html) 和 [concurrent.futures](https://docs.python.org/3.14/library/concurrent.futures.html)。）

### 9.6 异步函数的类型注解

异步函数同样可以使用 PY-02 中介绍的类型注解机制。

```python
async def fetch_text() -> str:
    return "hello"
```

这里的 `-> str` 表示等待该协程之后得到的结果类型，而不是直接调用 `fetch_text()` 所得到的对象类型。

如果一个函数接受任意可以被等待、最终返回字符串的对象，可以使用 `Awaitable[str]`：

```python
from collections.abc import Awaitable


async def consume(
    operation: Awaitable[str],
) -> str:
    return await operation
```

常见类型表达如下：

| 类型 | 含义 |
|---|---|
| `Awaitable[T]` | 等待后获得 `T` 类型结果的对象 |
| `Coroutine[Y, S, R]` | 具有产出、发送与最终返回类型的协程对象 |
| `asyncio.Task[T]` | 最终返回 `T` 类型结果的异步任务 |
| `asyncio.Future[T]` | 保存未来 `T` 类型结果的 Future |
| `AsyncIterator[T]` | 异步逐项产生 `T` 类型数据的迭代器 |

对于只需要等待结果的通用接口，`Awaitable[T]` 往往比具体的 Coroutine 或 Task 类型更加灵活。

## 10. 异步任务的并发执行

### 10.1 为什么连续 await 仍可能是串行执行

考虑以下三个模拟远程 API 的操作：

```python
import asyncio


async def fetch(name: str, delay: float) -> str:
    await asyncio.sleep(delay)
    return name


async def main():
    result_a = await fetch("A", 2)
    result_b = await fetch("B", 3)
    result_c = await fetch("C", 1)

    print(result_a, result_b, result_c)


asyncio.run(main())
```

虽然代码使用了异步函数，但在这个 `main()` 任务内部，三次调用仍按照依赖当前结果返回的顺序推进。

假设这些等待时间理想化地分别为 2 秒、3 秒和 1 秒，并忽略调度开销，总完成时间约为：

$$
T_{\mathrm{serial}} = 2+3+1=6\ \mathrm{s}
$$

异步函数并不等于多个任务已经同时启动。

### 10.2 使用 create_task() 实现并发

可以先创建多个独立任务，再等待它们的执行结果：

```python
import asyncio


async def fetch(name: str, delay: float) -> str:
    await asyncio.sleep(delay)
    return name


async def main():
    task_a = asyncio.create_task(fetch("A", 2))
    task_b = asyncio.create_task(fetch("B", 3))
    task_c = asyncio.create_task(fetch("C", 1))

    results = [
        await task_a,
        await task_b,
        await task_c,
    ]

    print(results)


asyncio.run(main())
```

由于三个 Task 已经被提交给事件循环，它们的等待过程可以重叠。

在理想情况下，总完成时间接近最长任务的等待时间：

$$
T_{\mathrm{concurrent}}
\approx \max(2,3,1)=3\ \mathrm{s}
$$

![图 13　连续 await 与并发调度](assets/04-concurrency/13-serial-concurrent-await.svg)

*图 13　独立异步等待任务的理想化时间对比。色块包含等待时间，并不表示 CPU 始终在计算。*

这是异步编程提高 I/O 并发效率的基本原理。

实际性能还受到网络延迟、连接池容量、远程服务限流、排队时间及本地计算开销影响。

### 10.3 asyncio.gather()

`asyncio.gather()` 用于并发等待多个可等待对象。

```python
import asyncio


async def fetch(name: str) -> str:
    await asyncio.sleep(1)
    return name


async def main():
    results = await asyncio.gather(
        fetch("A"),
        fetch("B"),
        fetch("C"),
    )

    print(results)


asyncio.run(main())
```

当传入协程对象时，`gather()` 会安排它们作为 Task 运行。

其返回结果按照输入对象的顺序排列，而不是按照完成时间排列。

`gather()` 提供 `return_exceptions` 参数：

```python
results = await asyncio.gather(
    fetch("A"),
    fetch("B"),
    fetch("C"),
    return_exceptions=True,
)
```

设置为 `True` 时，普通任务异常可以作为结果列表中的元素返回。这适合允许部分任务失败的批量操作，但调用方必须检查并区分正常结果与异常对象。

默认情况下，`gather()` 会将遇到的首个异常传播给等待者，但不会仅因为某个子任务失败就自动取消其他子任务。其他任务能否继续完成，还取决于外部事件循环和任务生命周期是否持续存在。

### 10.4 asyncio.TaskGroup 与结构化并发

Python 3.11 引入了 `asyncio.TaskGroup`，用于支持结构化并发（Structured Concurrency）。

结构化并发的核心思想是：**并发子任务应具有明确的生命周期和归属，任务创建、等待、异常传播及取消应组织在一个可理解的作用范围内。**

```python
import asyncio


async def fetch(name: str) -> str:
    await asyncio.sleep(1)
    return name


async def main():
    async with asyncio.TaskGroup() as group:
        task_a = group.create_task(fetch("A"))
        task_b = group.create_task(fetch("B"))
        task_c = group.create_task(fetch("C"))

    print(task_a.result())
    print(task_b.result())
    print(task_c.result())


asyncio.run(main())
```

正常离开 `TaskGroup` 上下文时，所有组内任务均已结束。

如果其中一个任务出现非取消异常，TaskGroup 通常会取消其他尚未结束的任务，等待它们完成清理，然后将相关异常传播到外层。

![图 14　TaskGroup 的协同取消](assets/04-concurrency/14-task-group.svg)

*图 14　TaskGroup 在子任务发生普通异常时的协同取消过程。*

对于共同构成一个完整业务操作、需要统一生命周期管理的任务组，通常优先考虑 TaskGroup。

但 TaskGroup 不提供数据库事务意义上的原子性。如果某个子任务已经完成外部写入，其他任务失败后进行取消，并不会自动撤销已经产生的外部副作用。

### 10.5 ExceptionGroup 与 except*

多个并发任务可能在相近时间内发生异常。

为了表达多个异常，Python 3.11 引入了 `ExceptionGroup` 和 `except*` 语法。

```python
import asyncio


async def fail():
    raise ValueError("数据不合法")


async def main():
    try:
        async with asyncio.TaskGroup() as group:
            group.create_task(fail())
            group.create_task(asyncio.sleep(2))

    except* ValueError as errors:
        print(errors)


asyncio.run(main())
```

普通 `except` 主要处理当前抛出的异常对象，而 `except*` 可以从异常组中匹配相应类型的异常。

TaskGroup 在退出时可能传播 `ExceptionGroup` 或 `BaseExceptionGroup`。对于 `KeyboardInterrupt` 和 `SystemExit` 等特殊异常，则存在单独的传播规则。

### 10.6 gather 与 TaskGroup 的比较

| 比较维度 | `asyncio.gather()` | `asyncio.TaskGroup` |
|---|---|---|
| 最低引入版本 | Python 3.4 | Python 3.11 |
| 主要定位 | 聚合多个异步结果 | 结构化并发生命周期管理 |
| 任务结果 | 返回结果列表 | 通过各 Task 获取结果 |
| 普通子任务失败 | 默认传播首个异常，其他任务不会因此自动取消 | 取消其余未完成任务 |
| 多个异常 | 可选择将异常作为结果返回 | 通过异常组传播 |
| 常见场景 | 独立批量请求、允许部分失败的任务 | 需要共同成功或及时停止的子任务组 |

这两种机制并非简单的新旧替代关系，应依据业务失败语义进行选择。（参见 [Coroutines and Tasks](https://docs.python.org/3.14/library/asyncio-task.html) 中的 gather 与 TaskGroup。）

### 10.7 asyncio.wait() 与 as_completed()

除了 `gather()` 和 TaskGroup，`asyncio` 还提供更加灵活的等待方式。

`asyncio.wait()` 可以返回已经完成和仍然未完成的任务集合。

例如：

```python
import asyncio


async def main():
    tasks = {
        asyncio.create_task(asyncio.sleep(1)),
        asyncio.create_task(asyncio.sleep(3)),
    }

    done, pending = await asyncio.wait(
        tasks,
        return_when=asyncio.FIRST_COMPLETED,
    )

    # 本例只需要等待第一个任务完成
    for task in pending:
        task.cancel()

    await asyncio.gather(
        *tasks,
        return_exceptions=True,
    )


asyncio.run(main())
```

`wait()` 支持的主要返回条件包括：

| 返回条件 | 含义 |
|---|---|
| `ALL_COMPLETED` | 所有任务结束 |
| `FIRST_COMPLETED` | 任意任务完成或被取消 |
| `FIRST_EXCEPTION` | 任意任务产生异常；若没有异常则等待全部完成 |

需要注意，`FIRST_COMPLETED` 不等于第一个成功任务，因为它也可能返回已经失败或取消的任务。

从 Python 3.11 起，不能直接将裸协程对象传给 `asyncio.wait()`，应先创建 Task 等适合的对象。

`asyncio.as_completed()` 则适合按照完成情况逐个处理结果：

```python
import asyncio


async def main():
    operations = [
        asyncio.sleep(1, result="A"),
        asyncio.sleep(3, result="B"),
        asyncio.sleep(2, result="C"),
    ]

    for completed in asyncio.as_completed(operations):
        result = await completed
        print(result)


asyncio.run(main())
```

在理想调度情况下，结果将按 A、C、B 的顺序获得。

Python 3.13 起，`asyncio.as_completed()` 还支持异步迭代形式，可以更方便地关联部分原始 Task 或 Future 对象。

## 11. 异步程序中的同步与共享状态

### 11.1 单线程为什么仍然存在竞态条件

许多人认为，既然一个事件循环通常只在一个线程中执行，那么异步程序就不需要锁。

这个结论是不正确的。

异步任务虽然不会在同一个事件循环线程中同时执行 Python 代码，但不同任务可能在挂起点之间交错运行。

例如：

```python
import asyncio

counter = 0


async def increment():
    global counter

    current = counter

    # 主动让出执行机会
    await asyncio.sleep(0)

    counter = current + 1


async def main():
    await asyncio.gather(
        increment(),
        increment(),
    )

    print(counter)


asyncio.run(main())
```

可能出现以下执行过程：

| 执行阶段 | 任务 A | 任务 B | counter |
|---|---|---|---:|
| 1 | 读取 0 | 尚未执行 | 0 |
| 2 | 挂起 | 读取 0 | 0 |
| 3 | 等待恢复 | 挂起 | 0 |
| 4 | 写入 1 | 等待恢复 | 1 |
| 5 | 完成 | 写入 1 | 1 |

最终可能发生更新丢失。

在单事件循环的协作式调度模型中，不发生挂起的简单代码段通常不会被其他同循环任务插入执行。但一旦状态操作跨越可能挂起的 `await`，就需要重新考虑共享数据的正确性。

此外，如果这些对象还会被其他操作系统线程访问，则必须同时考虑线程级同步问题。

### 11.2 asyncio.Lock

`asyncio.Lock` 用于协调异步任务之间对共享资源的互斥访问。

```python
import asyncio


async def main():
    counter = 0
    lock = asyncio.Lock()

    async def increment():
        nonlocal counter

        async with lock:
            current = counter

            await asyncio.sleep(0)

            counter = current + 1

    await asyncio.gather(
        increment(),
        increment(),
    )

    print(counter)


asyncio.run(main())
```

当一个任务已经持有锁时，其他任务等待获取锁的过程可以挂起，而不需要阻塞事件循环线程。

| 同步原语 | 正确使用方式 |
|---|---|
| `threading.Lock` | `with lock:` |
| `asyncio.Lock` | `async with lock:` |

需要特别避免在事件循环中使用可能长时间阻塞的 `threading.Lock.acquire()`，尤其不能持有这样的锁跨越 `await`，再让另一个同循环任务阻塞等待该锁。

这可能导致事件循环整体停止推进。

`asyncio.Lock` 本身也不是线程安全的锁，不能直接替代用于跨操作系统线程同步的 `threading.Lock`。

### 11.3 asyncio.Semaphore：限制并发数量

信号量（Semaphore）用于限制同时访问某类资源的任务数量。

假设需要调用 100 个远程 API，但希望最多同时进行 5 个调用。

```python
import asyncio


async def fetch(item: int) -> str:
    await asyncio.sleep(1)
    return f"result-{item}"


async def main():
    semaphore = asyncio.Semaphore(5)

    async def limited_fetch(item: int) -> str:
        async with semaphore:
            return await fetch(item)

    results = await asyncio.gather(
        *(limited_fetch(i) for i in range(100))
    )

    print(len(results))


asyncio.run(main())
```

![图 15　Semaphore 并发限制](assets/04-concurrency/15-semaphore.svg)

*图 15　使用信号量限制同时执行的 API 调用数量。*

在 LLM 应用中，信号量具有重要价值。例如，可以限制同时发起的 Embedding 请求、模型推理请求或工具调用数量。

不过，并发限制与速率限制（Rate Limiting）是两个不同的概念。

`Semaphore(5)` 表示最多允许五个任务同时占有资源，并不保证每秒最多执行五次请求。如果这些请求很快完成，一秒内仍可能先后发起远多于五次的调用。

因此，面对模型服务的 RPM、TPM 等配额时，还需要额外的速率控制机制。

### 11.4 其他 asyncio 同步原语

| 原语 | 作用 |
|---|---|
| `asyncio.Lock` | 保护共享状态 |
| `asyncio.Semaphore` | 控制同时占用资源的任务数量 |
| `asyncio.BoundedSemaphore` | 检查是否发生超过初始容量的释放 |
| `asyncio.Event` | 通知其他任务某个状态已经发生 |
| `asyncio.Condition` | 等待共享状态满足特定条件 |
| `asyncio.Barrier` | 等待指定数量的任务到达同步点 |

它们主要用于 asyncio 任务之间的协调，不应用于直接替代操作系统线程同步原语。（参见 [Synchronization Primitives](https://docs.python.org/3.14/library/asyncio-sync.html)。）

### 11.5 asyncio.Queue 与背压

背压（Backpressure）是指消费者处理能力不足时，通过某种反馈机制限制上游生产速度，从而避免数据持续积累。

`asyncio.Queue` 是面向异步任务的队列。

```python
queue = asyncio.Queue(maxsize=20)
```

当队列达到最大容量时：

```python
await queue.put(item)
```

会挂起生产任务，直到消费者取出元素，为队列腾出空间。

这对大型 RAG 文档处理流水线尤为重要。如果文档解析速度远高于 Embedding API 的处理速度，就需要避免将全部待处理文档片段无限制地积累在内存中。

下面是一个使用固定数量消费者和有界队列的最小示例：

```python
import asyncio


async def worker(
    queue: asyncio.Queue[int | None],
) -> None:
    while True:
        item = await queue.get()

        try:
            if item is None:
                return

            await asyncio.sleep(0.1)
            print(f"处理：{item}")

        finally:
            queue.task_done()


async def main():
    queue: asyncio.Queue[int | None] = (
        asyncio.Queue(maxsize=10)
    )

    worker_count = 3

    async with asyncio.TaskGroup() as group:
        for _ in range(worker_count):
            group.create_task(worker(queue))

        for i in range(100):
            await queue.put(i)

        # 为每个消费者发送一个结束标记
        for _ in range(worker_count):
            await queue.put(None)

        await queue.join()


asyncio.run(main())
```

在这个示例中，最多只有三个消费者同时处理任务，等待被取出的队列元素最多为十个。

需要注意，队列容量不包括已经被消费者取出、正在处理的数据。实际内存占用仍然取决于任务对象大小和其他运行状态。

与前文一次性创建 100 个协程并通过信号量限制并发的方式相比，有界队列结合固定数量的消费者还可以减少大量任务同时存在造成的管理开销。

Python 3.13 起，`asyncio.Queue` 还提供 `shutdown()` 方法，用于支持队列关闭和相关等待任务的处理。本篇示例使用结束标记，以保持较直观的生命周期组织。（参见 [asyncio Queues](https://docs.python.org/3.14/library/asyncio-queue.html)。）

### 11.6 线程、进程与协程的队列比较

| 队列 | 适用范围 | 等待方式 |
|---|---|---|
| `queue.Queue` | 同一进程中的多个线程 | 阻塞式 `put()`、`get()` |
| `multiprocessing.Queue` | 多个进程 | 阻塞式操作及 IPC |
| `asyncio.Queue` | asyncio 任务 | `await put()`、`await get()` |
| Redis、RabbitMQ 等 | 跨进程或跨服务 | 由网络协议及客户端定义 |

前面三种是 Python 程序中的并发协调工具，最后一类属于独立的数据或消息基础设施。

任务持久化、分布式消费、重试及故障恢复机制将在 BE-06《异步任务与消息队列》中进一步介绍。

## 12. 异步任务的超时、取消与异常处理

### 12.1 为什么异步任务需要超时机制

在实际 AI 应用中，远程模型、数据库、工具服务和其他外部资源不一定能够及时返回结果。

如果一个任务无限等待，可能持续占用连接、并发许可、内存以及其他应用资源。

因此，设计异步任务时不仅需要考虑如何完成，还需要考虑以下问题：允许等待多久、超时后如何退出、已经分配的资源如何释放，以及相关子任务是否需要停止。

### 12.2 asyncio.wait_for()

`asyncio.wait_for()` 用于为某个可等待操作设置超时。

```python
import asyncio


async def fetch():
    await asyncio.sleep(5)
    return "data"


async def main():
    try:
        result = await asyncio.wait_for(
            fetch(),
            timeout=2,
        )

        print(result)

    except TimeoutError:
        print("请求超时")


asyncio.run(main())
```

当等待时间超过指定期限时，`wait_for()` 通常会请求取消被等待的任务，并抛出超时异常。

从 Python 3.11 起，该接口使用内置的 `TimeoutError`。

需要注意，超时不一定意味着函数会在指定时间点立即返回。`wait_for()` 会等待相关取消过程完成，因此实际经过时间可能超过配置的超时时间。

### 12.3 asyncio.timeout()

Python 3.11 引入了 `asyncio.timeout()` 异步上下文管理器，可以为一段异步逻辑设置统一的时间预算。

```python
import asyncio


async def main():
    try:
        async with asyncio.timeout(3):
            await asyncio.sleep(2)
            await asyncio.sleep(2)

    except TimeoutError:
        print("整体操作超时")


asyncio.run(main())
```

这里的三秒限制作用于整个上下文范围，而不是分别给每一个 `await` 分配三秒。

| 机制 | 超时作用范围 |
|---|---|
| `asyncio.wait_for()` | 某个可等待对象 |
| `asyncio.timeout()` | 当前任务中的一段异步逻辑 |
| `asyncio.timeout_at()` | 基于事件循环时钟的指定截止时间 |

对于包含多阶段操作的 AI 应用，例如先检索知识库、再调用大模型、最后处理输出，通常需要同时考虑单阶段超时和整个操作的总时间预算。

`asyncio.timeout()` 通过取消当前任务实现超时，并在退出上下文时进行异常转换。因此，通常应在上下文管理器外捕获相应的 `TimeoutError`。

### 12.4 Task.cancel() 的工作机制

异步任务的取消采用协作式机制，而不是直接销毁正在运行的任务。

```python
task.cancel()
```

该调用会向目标任务发出取消请求。当任务获得处理取消的机会时，通常会收到 `asyncio.CancelledError` 异常。

![图 16　Task 的取消与清理](assets/04-concurrency/16-task-cancellation.svg)

*图 16　asyncio 任务取消的典型协作式处理过程。*

例如：

```python
import asyncio


async def worker():
    try:
        print("开始处理任务")
        await asyncio.sleep(10)

    except asyncio.CancelledError:
        print("收到取消请求")
        raise

    finally:
        print("释放任务资源")


async def main():
    task = asyncio.create_task(worker())

    await asyncio.sleep(1)

    task.cancel()

    try:
        await task

    except asyncio.CancelledError:
        print("任务已取消")


asyncio.run(main())
```

取消任务后，通常仍应等待该任务结束，以便它能够执行清理逻辑，同时使调用方获得明确的完成状态。

### 12.5 为什么不能随意吞掉 CancelledError

在现代 Python 中，`asyncio.CancelledError` 直接继承自 `BaseException`。

普通的异常处理：

```python
except Exception:
    ...
```

不会捕获它。

这是合理的设计，因为取消往往是外部要求结束任务的控制信号，而不只是一次普通业务错误。

如果确实需要捕获取消异常，通常应在执行必要的清理后继续抛出：

```python
try:
    await operation()

except asyncio.CancelledError:
    # 执行必要的取消处理
    raise
```

或者使用 `finally` 统一管理资源：

```python
try:
    await operation()

finally:
    # 释放资源
    ...
```

如果任意吞掉 `CancelledError`，可能破坏 TaskGroup、超时控制等依赖取消机制的组件行为。（参见 [Coroutines and Tasks](https://docs.python.org/3.14/library/asyncio-task.html#task-cancellation)。）

### 12.6 取消不等于终止所有外部操作

Python Task 的取消只直接作用于本地异步执行流程。

例如，某个协程向远程 LLM 服务提交请求后被取消：

```text
本地 Task 被取消
        ↓
本地停止等待或读取响应
        ↓
远程服务是否停止计算？
        ↓
取决于客户端、通信协议及远程服务实现
```

远程服务可能已经开始推理，也可能已经完成了某个外部操作。取消本地任务并不能保证远程计算立即停止、费用不再产生，或者数据库写入被自动撤销。

同样，如果异步任务通过线程池执行同步函数，取消等待该函数结果的协程，通常也无法强制终止已经运行的工作线程。

在 Agent 应用中，必须区分本地任务生命周期与外部工具实际执行状态。

### 12.7 asyncio.shield()

`asyncio.shield()` 可以保护被等待的异步任务，使其不因外层等待者的取消而直接被取消。

```python
task = asyncio.create_task(operation())

result = await asyncio.shield(task)
```

如果外层任务被取消，等待 `shield()` 的调用方仍然可以收到取消异常，但被保护的内部任务可能继续执行。

这并不是让任务完全不可取消，也不保证程序退出之后任务还能继续运行。

使用 `shield()` 时，需要明确内部任务由谁持有、谁负责等待完成、谁处理异常以及何时释放资源。

对于普通业务任务，不建议为了避免取消而普遍使用 `shield()`。

### 12.8 并发任务中的异常处理原则

并发操作比串行操作具有更复杂的失败模式。

| 失败情况 | 应考虑的处理方式 |
|---|---|
| 某个独立任务失败 | 记录异常，继续其他允许独立完成的任务 |
| 关键子任务失败 | 取消不再需要的关联任务 |
| 单次操作超时 | 停止等待，并按照业务规则处理 |
| 总操作超时 | 取消剩余子任务 |
| 任务被主动取消 | 执行清理并传播取消信号 |
| 外部操作状态未知 | 核查实际执行状态，避免盲目重复操作 |
| 多个任务同时失败 | 汇总异常，保留失败信息 |

任务能否重试、是否需要幂等性保护、是否应执行补偿操作，都属于业务可靠性设计问题，不能仅依靠 asyncio 的取消和异常机制解决。

## 13. 异步迭代与异步资源管理

### 13.1 异步迭代器

普通迭代器使用 `__iter__()` 和 `__next__()` 实现逐项获取数据的协议。

异步迭代器（Asynchronous Iterator）使用 `__aiter__()` 和 `__anext__()` 实现异步迭代。

其重要区别在于：异步迭代器获得下一个元素的过程可以等待异步操作完成。

| 机制 | 普通迭代 | 异步迭代 |
|---|---|---|
| 循环语法 | `for` | `async for` |
| 获取迭代器 | `__iter__()` | `__aiter__()` |
| 获取下一个元素 | `__next__()` | 等待 `__anext__()` 返回的可等待对象 |
| 迭代结束 | `StopIteration` | `StopAsyncIteration` |

从概念上看：

```python
async for item in stream:
    process(item)
```

相当于以下简化过程：

```python
iterator = aiter(stream)

while True:
    try:
        item = await anext(iterator)
    except StopAsyncIteration:
        break

    process(item)
```

其中，`aiter()` 和 `anext()` 是 Python 3.10 引入的内置函数。

异步迭代特别适合数据不是一次性返回，而是陆续到达的场景，例如网络响应流、异步数据库游标、设备数据流和模型生成内容流。

### 13.2 异步生成器

异步生成器（Asynchronous Generator）结合了异步函数与生成器的特点。

```python
import asyncio


async def generate_tokens():
    tokens = ["设备", "运行", "状态", "正常"]

    for token in tokens:
        await asyncio.sleep(0.2)
        yield token


async def main():
    async for token in generate_tokens():
        print(token, end="", flush=True)


asyncio.run(main())
```

当 `async def` 函数中包含 `yield` 时，它定义的是异步生成器函数，而不是普通协程函数。

调用它会获得异步生成器对象，需要使用 `async for` 或相关异步迭代方法驱动。

![图 17　异步生成器与消费者](assets/04-concurrency/17-async-generator.svg)

*图 17　异步生成器与消费者之间按需获取数据的过程。*

异步生成器允许调用方在尚未获得全部结果之前，逐步消费已经产生的数据。

但它仍然不是网络通信协议。异步生成器负责 Python 内部的数据产生和消费，而 SSE、WebSocket 等负责如何在网络中传输这些数据。

### 13.3 异步生成器的资源关闭

异步生成器可能持有网络连接、数据库游标或其他需要异步关闭的资源。

如果消费者提前退出循环，应明确处理生成器的关闭问题，而不是依赖垃圾回收时机。

```python
import asyncio
from contextlib import aclosing


async def stream():
    try:
        for i in range(10):
            await asyncio.sleep(0.1)
            yield i

    finally:
        print("关闭数据流")


async def main():
    async with aclosing(stream()) as data:
        async for item in data:
            print(item)

            if item == 3:
                break


asyncio.run(main())
```

`contextlib.aclosing()` 会在退出异步上下文时调用对象的 `aclose()` 方法。

这种方式能够使提前停止消费时的资源释放更加确定。

### 13.4 异步上下文管理器

在 PY-03 中，普通上下文管理器使用以下协议：

```python
__enter__()
__exit__()
```

异步上下文管理器（Asynchronous Context Manager）则使用：

```python
__aenter__()
__aexit__()
```

对应语法为：

```python
async with resource:
    ...
```

`async with` 允许资源的获取和释放过程本身包含异步等待操作。

例如：

```python
import asyncio
from contextlib import asynccontextmanager


@asynccontextmanager
async def managed_resource():
    print("初始化资源")

    await asyncio.sleep(0.1)

    resource = {"status": "ready"}

    try:
        yield resource

    finally:
        await asyncio.sleep(0.1)
        print("释放资源")


async def main():
    async with managed_resource() as resource:
        print(resource["status"])


asyncio.run(main())
```

这个示例模拟异步资源的建立和释放。

在真实应用中，异步上下文管理器经常用于管理 HTTP 客户端、数据库连接、异步文件操作包装器以及流式响应对象。

需要注意，异步上下文管理器并不是将同步资源管理器自动转换为非阻塞操作的工具。资源初始化和释放过程仍然需要采用正确的异步接口，或者通过执行器处理阻塞调用。

### 13.5 异步函数与装饰器

普通同步装饰器可以直接调用被包装函数并获得其返回值。

但异步函数的调用首先返回协程对象。如果希望装饰器统计实际异步执行时间，而不是仅统计协程对象的创建时间，包装函数也应具有相应的异步等待逻辑。

```python
from functools import wraps
from time import perf_counter


def async_timer(func):

    @wraps(func)
    async def wrapper(*args, **kwargs):
        start = perf_counter()

        try:
            return await func(*args, **kwargs)

        finally:
            duration = perf_counter() - start

            print(
                f"{func.__name__}: "
                f"{duration:.3f}s"
            )

    return wrapper
```

使用方式：

```python
import asyncio


@async_timer
async def fetch():
    await asyncio.sleep(1)
    return "data"


asyncio.run(fetch())
```

这里测量的是异步调用的经过时间，其中包含等待时间，而不是函数独占 CPU 的计算时间。

对于同时支持同步函数和异步函数的通用装饰器，需要进一步区分不同函数的实际执行协议。

### 13.6 ContextVar：异步任务的上下文状态

在多线程编程中，可以使用 `threading.local()` 保存线程独立状态。

但一个事件循环线程中可能同时存在许多异步任务。如果直接使用线程局部变量保存用户请求 ID、跟踪 ID 等信息，不同协程可能共享同一个线程局部状态。

`contextvars` 模块提供上下文变量（Context Variable）机制，适合保存与当前异步执行上下文关联的数据。

```python
import asyncio
from contextvars import ContextVar


request_id = ContextVar(
    "request_id",
    default="unknown",
)


async def log_message():
    await asyncio.sleep(0.1)

    print(request_id.get())


async def handle_request(value: str):
    token = request_id.set(value)

    try:
        await log_message()

    finally:
        request_id.reset(token)


async def main():
    await asyncio.gather(
        handle_request("request-A"),
        handle_request("request-B"),
    )


asyncio.run(main())
```

两个异步任务可以分别设置自己的请求 ID，而不会因为运行在同一个线程中就相互覆盖。

Task 创建时通常会获得当前上下文的副本。`ContextVar` 管理的是上下文中的变量绑定，并不会自动深复制变量所指向的可变对象，也不构成用户权限或数据安全隔离机制。（参见 [contextvars](https://docs.python.org/3.14/library/contextvars.html)。）

在后续的 AI 后端开发中，ContextVar 可以用于请求关联信息、日志上下文以及其他需要沿异步调用链传递的运行状态。

## 14. 同步与异步代码的混合执行

### 14.1 async def 不会自动转换阻塞函数

考虑以下代码：

```python
import asyncio
import time


async def fetch():
    time.sleep(3)
    return "data"


asyncio.run(fetch())
```

虽然 `fetch()` 是异步函数，但是 `time.sleep()` 仍然阻塞调用它的线程。

如果该线程正在运行事件循环，那么同一个事件循环中的其他任务也无法继续推进。

类似问题还可能出现在：

- 在异步函数中调用阻塞式 HTTP 客户端。
- 在事件循环中直接执行长时间文件读写。
- 使用同步数据库驱动执行耗时查询。
- 执行大量纯 Python 计算。
- 直接调用耗时的同步第三方 SDK。

需要判断的是函数的实际执行行为，而不仅仅是函数是否使用 `async def` 定义。

### 14.2 阻塞调用对事件循环的影响

![图 18　阻塞等待与异步等待](assets/04-concurrency/18-blocking-vs-async.svg)

*图 18　阻塞式调用与可挂起异步等待对事件循环调度的不同影响。*

因此，构建高并发异步服务时，应优先检查整个调用链是否具有不适当的阻塞操作。

### 14.3 asyncio.to_thread()

对于没有异步接口的同步 I/O 函数，可以使用 `asyncio.to_thread()` 将其放到其他线程执行。

该 API 在 Python 3.9 中引入。

```python
import asyncio
import time


def blocking_io():
    time.sleep(3)
    return "data"


async def main():
    result = await asyncio.to_thread(
        blocking_io
    )

    print(result)


asyncio.run(main())
```

`to_thread()` 返回一个协程对象，在该协程被驱动执行时，将同步函数交给工作线程。

当前异步任务等待工作线程的结果时，事件循环可以继续调度其他任务。

`to_thread()` 还会将当前的 `contextvars.Context` 传播到工作线程中。

![图 19　to_thread 执行过程](assets/04-concurrency/19-to-thread.svg)

*图 19　通过工作线程处理同步阻塞调用，并在完成后恢复异步任务。*

不过，`to_thread()` 只是将阻塞操作移出了事件循环线程，底层同步函数并没有因此变成真正的异步 I/O 实现。

对于传统 CPython 中的纯 Python CPU 密集型任务，`to_thread()` 通常不提供多核字节码计算加速，但可以减少这类操作直接阻塞事件循环的问题。

### 14.4 loop.run_in_executor()

如果需要更加明确地管理执行器，可以使用 `loop.run_in_executor()`。

```python
import asyncio
from concurrent.futures import ThreadPoolExecutor
import time


def blocking_io(value: int) -> int:
    time.sleep(1)
    return value * 2


async def main(executor):
    loop = asyncio.get_running_loop()

    result = await loop.run_in_executor(
        executor,
        blocking_io,
        10,
    )

    print(result)


if __name__ == "__main__":
    with ThreadPoolExecutor(
        max_workers=4,
    ) as executor:
        asyncio.run(main(executor))
```

`run_in_executor()` 允许调用方显式选择执行器，实现异步调度与线程池、进程池之间的连接。

| 比较维度 | `asyncio.to_thread()` | `loop.run_in_executor()` |
|---|---|---|
| 使用方式 | 更简洁的高层 API | 更灵活的低层接口 |
| 默认用途 | 在线程中运行同步函数 | 将同步函数提交给指定执行器 |
| 自定义执行器 | 不直接接受执行器参数 | 支持 |
| 进程池支持 | 不支持直接指定 | 支持 |
| 关键字参数 | 可以直接传递 | 通常需要使用 `functools.partial` |
| 上下文变量传播 | 自动传播当前上下文 | 不应假定普通线程池提交会自动传播 |

对于普通阻塞式 I/O，可以优先考虑 `to_thread()`；对于需要独立线程池、进程池或精细资源控制的场景，可以使用 `run_in_executor()`。

### 14.5 在异步程序中使用进程池

下面的示例展示如何将 CPU 密集型计算交给进程池，同时保留异步入口。

```python
import asyncio
from concurrent.futures import ProcessPoolExecutor


def compute(n: int) -> int:
    return sum(i * i for i in range(n))


async def main(pool):
    loop = asyncio.get_running_loop()

    tasks = [
        loop.run_in_executor(
            pool,
            compute,
            n,
        )
        for n in [
            1_000_000,
            2_000_000,
            3_000_000,
        ]
    ]

    results = await asyncio.gather(*tasks)

    print(results)


if __name__ == "__main__":
    with ProcessPoolExecutor(
        max_workers=3,
    ) as pool:
        asyncio.run(main(pool))
```

这里的事件循环负责组织和等待计算任务，而实际计算在独立工作进程中完成。

示例将进程池的上下文管理范围放在 `asyncio.run()` 外部，避免直接在事件循环中执行可能长时间阻塞的同步执行器关闭流程。

这是一种典型的异步编排与计算并行相结合的执行模型。

### 14.6 从其他线程与事件循环交互

大部分 asyncio 对象并不具备通用线程安全性。如果其他操作系统线程需要向正在运行的事件循环提交工作，应使用专门的线程安全接口。

| 接口 | 作用 |
|---|---|
| `loop.call_soon_threadsafe()` | 从其他线程向事件循环提交回调 |
| `asyncio.run_coroutine_threadsafe()` | 从其他线程向指定事件循环提交协程 |

例如：

```python
future = asyncio.run_coroutine_threadsafe(
    async_operation(),
    loop,
)
```

该接口返回 `concurrent.futures.Future`，可以由提交任务的外部线程获取执行结果。

不能在目标事件循环线程中对这个尚未完成的 Future 执行阻塞式 `result()` 等待，否则可能导致该事件循环无法继续调度本应完成 Future 的任务。

跨线程与事件循环通信的关键原则是明确线程归属，并使用相应的线程安全入口。（参见 [Developing with asyncio](https://docs.python.org/3.14/library/asyncio-dev.html) 和 [Coroutines and Tasks](https://docs.python.org/3.14/library/asyncio-task.html#scheduling-from-other-threads)。）

## 15. Python 并发模型的技术选型

### 15.1 多线程、多进程与异步编程的比较

| 比较维度 | 多线程 | 多进程 | asyncio |
|---|---|---|---|
| 执行单位 | 线程 | 进程 | Task / 协程 |
| 调度主体 | 操作系统 | 操作系统 | 事件循环 |
| 普通对象共享 | 可以 | 默认不共享 | 同循环任务可以共享 |
| 资源隔离 | 较弱 | 较强 | 较弱 |
| 创建与切换成本 | 通常高于协程 | 通常较高 | 通常较低 |
| 阻塞式 I/O | 适合 | 可以使用，但通常成本较高 | 不能直接在循环中阻塞 |
| 异步 I/O | 可以结合异步运行时 | 可以结合异步运行时 | 主要适用场景 |
| 纯 Python 多核计算 | 传统 GIL 模式下受限 | 适合 | 单线程事件循环不适合 |
| 状态同步 | 线程锁、线程安全队列 | IPC、进程锁 | 异步锁、异步队列 |
| 典型用途 | 同步 SDK、阻塞 I/O | 计算并行、进程隔离 | 高并发网络操作 |

这里的多线程计算能力主要以传统启用 GIL 的 CPython 为基准。自由线程构建、独立解释器以及释放 GIL 的第三方原生计算库需要单独分析。

### 15.2 如何选择并发模型

![图 20　并发模型技术选型](assets/04-concurrency/20-concurrency-selection.svg)

*图 20　以任务瓶颈、异步接口和运行时能力为依据选择并发方案。*

技术选型没有必要从“线程还是协程”这一问题开始，而应先分析任务在做什么、主要时间消耗在哪里、是否存在共享状态，以及所依赖的库提供怎样的执行接口。

### 15.3 为什么并发数量不是越多越好

并发需要消耗实际资源，包括 CPU、内存、线程栈、文件描述符、网络连接和远程服务配额。

如果并发数量过高，可能出现任务排队、内存增长、线程竞争、CPU 上下文切换频繁、连接池耗尽以及远程服务限流等问题。

![图 21　并发数量与吞吐量、资源压力及延迟](assets/04-concurrency/21-concurrency-capacity.svg)

*图 21　部分资源受限系统在并发量增大时可能出现的变化趋势。此图为定性示意，不是实际基准测试结果。*

并发优化应该追求的是在可接受的资源成本和响应延迟下，稳定完成更多工作，而不是单纯增大线程数、进程数或 Task 数。

对于固定资源容量的系统，合理的并发控制通常比无限制创建任务更加重要。

### 15.4 并发性能的评价指标

| 指标 | 含义 |
|---|---|
| 延迟（Latency） | 完成单次操作所需的时间 |
| 吞吐量（Throughput） | 单位时间内完成的工作量 |
| 并发量（Concurrency） | 同时处于处理过程中的任务数量 |
| CPU 利用率 | CPU 资源的使用程度 |
| 内存占用 | 程序运行期间使用的内存 |
| 队列长度 | 尚未被工作单元处理的任务数量 |
| 事件循环延迟 | 就绪工作实际获得事件循环执行机会的延迟 |
| P95 / P99 延迟 | 用于反映较慢请求的延迟分布 |
| 失败率 | 未成功完成的任务比例 |

仅观察平均响应时间可能掩盖高并发场景中的长尾延迟问题。

例如，平均响应时间较低，但 P99 延迟持续升高，可能意味着某些请求正在遭遇长时间排队、阻塞调用或者资源竞争。

对于 AI 应用，还应将模型 API 自身的响应时间与本地排队、数据处理和事件循环延迟区分开来。

### 15.5 Python 并发问题的调试方法

异步程序中的一些错误不容易通过普通的顺序执行思维发现。

可以启用 asyncio 调试模式：

```python
asyncio.run(main(), debug=True)
```

也可以通过环境变量启用：

```bash
PYTHONASYNCIODEBUG=1 python app.py
```

在协程内部，可以获取当前 Task 或查看当前事件循环中的未完成任务：

```python
import asyncio


async def inspect_tasks():
    current = asyncio.current_task()

    print("当前任务：", current)

    for task in asyncio.all_tasks():
        print(task.get_name(), task.done())
```

这些接口可以帮助检查任务是否意外长期存在，以及某些任务是否没有被正确等待。

对于多线程或多进程应用，还可以结合进程、线程数量、CPU 使用情况、任务耗时及相关日志进行分析。

需要注意，调试模式和额外的观测逻辑也会产生运行开销，因此应区分开发调试环境与实际性能测试环境。

## 16. 并发编程在 AI 全栈开发中的应用

### 16.1 并发调用多个大语言模型

如果一个 AI 应用需要同时向多个模型发起相互独立的请求，那么通常可以使用异步并发。

![图 22　多个独立模型请求的并发](assets/04-concurrency/22-concurrent-llm.svg)

*图 22　多个独立模型请求的并发执行模式。*

如果多个请求允许部分失败，可以采用 `gather(return_exceptions=True)` 等方式分别处理结果。

如果所有子任务共同构成一个不可继续分解的业务操作，希望关键任务失败时及时停止其他尚未完成的任务，则可以考虑 TaskGroup。

实际调用还需要根据模型服务的并发配额、速率限制和 Token 成本确定合理的并发数量。

### 16.2 RAG 文档处理中的混合并发模型

RAG 系统的文档入库通常包含不同类型的负载。

![图 23　RAG 文档处理流水线](assets/04-concurrency/23-rag-pipeline.svg)

*图 23　RAG 文档处理流水线中的混合负载与并发方案示例。*

文件读取可能涉及阻塞式 I/O，文档解析可能涉及较重的 CPU 计算，而远程 Embedding API 和数据库访问通常具有大量等待时间。

如果用同一种并发机制处理全部阶段，未必能够获得合理的性能。

更合适的方式是根据各阶段的负载类型分别设计执行方式，再通过有界队列和异步任务进行协调。

这里仅讨论 Python 层面的任务执行机制，RAG 的文档解析、切分策略和检索方法由 RAG 专题教程负责。

### 16.3 Agent 工具调用中的并发

Agent 的工具调用通常存在两类任务依赖关系。

第一类是存在严格前后依赖的任务，例如先查询设备 ID，再根据设备 ID 获取运行数据。

第二类是可以独立执行的任务，例如查询某台设备的振动数据、温度数据和维修知识库。

![图 24　Agent 工具调用中的依赖与并发](assets/04-concurrency/24-agent-tools.svg)

*图 24　Agent 工作流中的前置依赖、独立工具并发和结果汇总。*

异步编程可以为 Agent 的并发工具执行提供基础能力，但是否允许并发、任务之间如何依赖、失败后是否继续执行以及是否需要人工审批，应由 Agent 工作流和业务规则决定。

特别是具有外部写入或设备控制副作用的工业工具，不能仅因为技术上支持异步调用，就允许多个工具不受约束地同时执行。

### 16.4 大模型流式生成

大语言模型的流式接口通常会陆续产生文本增量或其他结构化事件。

在 Python 中，可以使用异步迭代器逐个消费这些事件：

```python
async for event in model_stream:
    handle_event(event)
```

这种方式使调用方不必等待所有模型输出生成完毕，就可以开始处理已经到达的内容。

它还允许应用在消费过程中响应取消信号，或者按照实际消费能力调整数据处理速度。

但异步迭代只能提供应用内部的按需消费机制。跨网络的背压、断连检测、缓冲管理及客户端流式渲染仍需要由相关通信协议和框架协同实现。

### 16.5 AI 后端中的混合执行架构

实际 AI 后端通常不会只采用一种并发技术。

![图 25　AI 应用混合并发执行架构](assets/04-concurrency/25-hybrid-ai-backend.svg)

*图 25　AI 应用中的一种混合并发执行架构。*

在这种架构中，事件循环负责高效组织异步任务；线程池负责处理缺少异步接口的阻塞操作；进程池负责执行适合拆分的纯 Python 计算任务。

这些执行机制通过合理的生命周期管理、任务队列、并发限制和超时控制相互协作。

当然，真正的 Web 服务还需要考虑请求生命周期、连接池管理、后台任务可靠性以及跨服务通信，这些内容将在后端开发模块进一步展开。

## 17. 常见错误与工程实践原则

### 17.1 常见错误

| 错误认识或写法 | 原因与修正 |
|---|---|
| Python 线程不能并行 | 需要区分 GIL 构建、I/O、原生代码与自由线程 |
| GIL 保证业务线程安全 | 共享状态的复合操作仍需同步保护 |
| 调用 `thread.run()` 就能开启线程 | 应使用 `thread.start()` |
| 进程池一定比线程池快 | 需要考虑任务类型、启动和通信成本 |
| 所有平台的默认进程启动方式一致 | 应结合操作系统与 Python 版本判断 |
| `async def` 会自动执行函数 | 调用协程函数通常只创建协程对象 |
| 连续三个 `await` 就是三个并发任务 | 需要显式组织独立任务 |
| 所有 `await` 都会让出执行机会 | 已完成的可等待对象可能直接返回 |
| 在异步函数中使用 `time.sleep()` | 会阻塞事件循环，应使用 `asyncio.sleep()` |
| 单线程 asyncio 不存在竞态条件 | 挂起点之间仍可能发生任务交错 |
| `gather()` 中一个任务失败会自动取消全部任务 | 默认不会因该失败自动取消其他任务 |
| `Semaphore(10)` 等于每秒十次请求 | 并发数量和请求速率是不同概念 |
| Task 取消等于远程操作终止 | 外部服务可能继续执行 |
| 不保存、不等待创建的 Task | 可能造成任务丢失、异常未处理或生命周期混乱 |
| 在正在运行的事件循环中调用 `asyncio.run()` | 同一线程中不能嵌套使用该入口 |
| 异步代码直接获取阻塞式 Future 结果 | 可能阻塞事件循环 |
| 线程池无限提交任务是安全的 | 工作线程限制不等于待处理任务容量限制 |

### 17.2 并发设计的基本原则

首先，应尽量减少共享可变状态。能够通过独立任务参数、局部变量、不可变对象和结果返回解决的问题，不必优先引入复杂的锁机制。

其次，应明确任务的生命周期。创建任务的一方需要知道何时等待任务完成、如何处理异常以及在什么情况下取消任务。对于具有共同生命周期的异步任务，可以优先考虑结构化并发。

再次，应为并发资源设置容量边界。线程池、进程池、异步任务、连接池和队列都需要根据实际负载进行容量管理，不能仅因为某个 API 支持大量任务，就无限制提交任务。

最后，应当依据真实测量结果选择并发方案。多线程、多进程与异步编程各自适合不同类型的问题，实际效果还受到 Python 版本、第三方库、操作系统和硬件资源影响。

## 18. Python 并发相关 API 与版本速查

| 模块 | 核心 API | 主要用途 |
|---|---|---|
| `threading` | `Thread` | 创建线程 |
| `threading` | `Lock`、`RLock` | 线程互斥 |
| `threading` | `Event`、`Condition` | 线程协调 |
| `queue` | `Queue` | 线程间通信 |
| `multiprocessing` | `Process` | 创建进程 |
| `multiprocessing` | `Queue`、`Pipe` | 进程间通信 |
| `multiprocessing` | `Value`、`Array` | 共享数据 |
| `concurrent.futures` | `ThreadPoolExecutor` | 线程池 |
| `concurrent.futures` | `ProcessPoolExecutor` | 进程池 |
| `concurrent.futures` | `Future`、`as_completed` | 任务结果管理 |
| `asyncio` | `run()` | 异步程序入口 |
| `asyncio` | `create_task()` | 创建异步任务 |
| `asyncio` | `gather()`、`TaskGroup` | 并发组织 |
| `asyncio` | `wait()`、`as_completed()` | 灵活等待 |
| `asyncio` | `wait_for()`、`timeout()` | 超时管理 |
| `asyncio` | `Lock`、`Semaphore` | 异步同步与并发限制 |
| `asyncio` | `Queue` | 异步任务间通信 |
| `asyncio` | `to_thread()` | 在线程中运行同步函数 |
| `asyncio` | `get_running_loop()` | 获取正在运行的事件循环 |
| Event Loop | `run_in_executor()` | 连接线程池或进程池 |
| `contextlib` | `asynccontextmanager`、`aclosing` | 异步资源管理 |
| `contextvars` | `ContextVar` | 执行上下文状态 |

值得关注的 Python 版本变化如下：

| Python 版本 | 相关功能变化 |
|---|---|
| 3.4 | 引入 asyncio |
| 3.5 | 引入原生 `async/await` 语法 |
| 3.6 | 引入异步生成器 |
| 3.7 | 引入 `asyncio.run()`、`create_task()` 和 `contextvars` |
| 3.9 | 引入 `asyncio.to_thread()` |
| 3.10 | 引入 `aiter()`、`anext()` 和 `contextlib.aclosing()` |
| 3.11 | 引入 TaskGroup、`asyncio.timeout()`、Runner、ExceptionGroup |
| 3.12 | 支持每解释器 GIL 的相关机制，引入 eager task factory |
| 3.13 | 实验性自由线程构建、异步队列关闭机制 |
| 3.14 | 正式支持可选自由线程构建，引入 InterpreterPoolExecutor，调整进程默认启动方式 |

对于面向现代 AI 应用的 Python 工程，Python 3.11 及以上版本提供了较为完善的结构化并发基础。实际项目仍应根据所依赖的模型 SDK、科学计算库和部署环境选择兼容版本。

## 19. 知识自检

以下问题主要用于检查对核心原理、执行模型和工程取舍的理解，而不是要求机械记忆全部 API。

### 并发基础

**1. 什么是并发，什么是并行？**

并发表示多个任务在同一时间段内交错推进，并行表示多个任务在同一时刻实际执行。

**2. CPU 密集型与 I/O 密集型任务的主要区别是什么？**

前者主要受计算资源限制，后者主要受外部资源等待限制。

**3. 为什么传统 CPython 多线程适合 I/O 密集型任务？**

许多阻塞式 I/O 操作会释放 GIL，其他线程可以利用等待时间继续执行。

**4. Python 3.14 是否已经完全移除了 GIL？**

没有。Python 3.14 正式支持可选自由线程构建，但传统启用 GIL 的构建仍然存在。

**5. GIL 能否代替业务锁？**

不能。GIL 主要保护解释器机制，不能保证业务复合操作的完整性。

### 线程、进程与执行器

**6. 线程池与进程池的主要区别是什么？**

线程池共享进程及解释器中的对象，进程池具有独立地址空间，可以避开单解释器 GIL 的限制，但需要承担进程通信和序列化成本。

**7. 为什么多进程代码通常需要 `__main__` 入口保护？**

避免 spawn 等启动方式下，子进程导入模块时重复执行创建进程的逻辑。

**8. Future.result(timeout=...) 超时后，底层任务是否停止？**

通常不会。超时只表示当前调用方停止继续等待。

**9. 线程池为什么可能在工作线程数量很少时出现死锁？**

如果工作线程等待提交给同一线程池的其他任务，而所有工作线程都已被占用，后续任务可能无法获得执行机会。

### asyncio 核心机制

**10. 调用 async def 定义的函数后会发生什么？**

对于原生协程函数，调用首先创建协程对象，而不是立即执行函数体。

**11. 事件循环如何调度多个协程？**

执行已经就绪的任务；任务挂起后调度其他工作，在等待条件满足时安排原任务恢复。

**12. 为什么连续 await 多个异步函数仍然可能是串行执行？**

如果没有创建独立任务，当前任务会依次等待每次调用完成。

**13. Coroutine、Task 和 Future 有什么区别？**

Coroutine 描述可暂停计算；Task 负责驱动协程并管理其生命周期；Future 表示未来的结果或异常。

**14. TaskGroup 与 gather 的异常处理有何区别？**

TaskGroup 在普通子任务失败时会取消其余未完成任务；gather 默认传播首个异常，但不会仅因该异常自动取消其他任务。

**15. 为什么 asyncio 中仍然需要 Lock？**

多个任务可能在挂起点之间交错访问共享状态，形成竞态条件。

### 生命周期与工程应用

**16. Semaphore 与速率限制有什么区别？**

Semaphore 控制同时占用资源的任务数量，速率限制控制单位时间内的操作数量或资源消耗。

**17. 为什么不能随意吞掉 CancelledError？**

取消是任务生命周期管理的重要控制信号，吞掉它可能破坏超时和结构化并发等机制。

**18. 如何在 asyncio 中调用阻塞式同步 SDK？**

可使用 asyncio.to_thread() 或线程池执行，避免直接阻塞事件循环。

**19. 异步程序中的 CPU 密集型计算应该如何处理？**

依据实际运行时评估进程池、原生计算库、自由线程或其他计算加速方案。

**20. 为什么 RAG 和 Agent 系统适合采用混合并发模型？**

这些系统通常同时具有远程 I/O、同步库调用、CPU 计算及任务依赖，需要根据不同阶段特点选择执行方式。

## 20. 本篇教程知识体系

![图 26　Python 并发与异步编程知识体系](assets/04-concurrency/26-knowledge-map.svg)

*图 26　PY-04 完整知识体系。*

Python 并发编程的本质并不是简单地创建更多线程、进程或协程，而是根据任务的计算与等待特征组织执行资源，在保证正确性、资源安全和生命周期可控的前提下，提高系统的处理效率。

掌握本篇内容之后，将能够进一步理解 FastAPI 的异步服务机制、SQLAlchemy 的异步数据库访问、大模型 API 的并发调用、RAG 文档处理流水线，以及 Agent 工作流中的任务并行执行。

## 参考资料

以下资料以 Python 官方文档及 Python Enhancement Proposals（PEP）为主。

| 资料 | 主要内容 |
|---|---|
| [Python — Concurrent Execution](https://docs.python.org/3.14/library/concurrency.html) | Python 并发编程模块总览 |
| [Python — threading](https://docs.python.org/3.14/library/threading.html) | 多线程与线程同步 |
| [Python — queue](https://docs.python.org/3.14/library/queue.html) | 线程安全队列 |
| [Python — multiprocessing](https://docs.python.org/3.14/library/multiprocessing.html) | 多进程、IPC、进程启动方式 |
| [Python — concurrent.futures](https://docs.python.org/3.14/library/concurrent.futures.html) | 执行器、线程池、进程池及 Future |
| [Python — asyncio](https://docs.python.org/3.14/library/asyncio.html) | 异步编程总览 |
| [Python — Coroutines and Tasks](https://docs.python.org/3.14/library/asyncio-task.html) | 协程、TaskGroup、取消及超时 |
| [Python — Event Loop](https://docs.python.org/3.14/library/asyncio-eventloop.html) | 事件循环与执行器 |
| [Python — Runners](https://docs.python.org/3.14/library/asyncio-runner.html) | 事件循环生命周期管理 |
| [Python — Futures](https://docs.python.org/3.14/library/asyncio-future.html) | 异步 Future |
| [Python — Synchronization Primitives](https://docs.python.org/3.14/library/asyncio-sync.html) | 异步同步原语 |
| [Python — asyncio Queues](https://docs.python.org/3.14/library/asyncio-queue.html) | 异步队列与任务协调 |
| [Python — Developing with asyncio](https://docs.python.org/3.14/library/asyncio-dev.html) | 异步开发与调试注意事项 |
| [Python — Data Model](https://docs.python.org/3.14/reference/datamodel.html) | 可等待对象及异步对象协议 |
| [Python — Compound Statements](https://docs.python.org/3.14/reference/compound_stmts.html) | async def、async for、async with 语义 |
| [Python — contextlib](https://docs.python.org/3.14/library/contextlib.html) | 异步上下文管理器 |
| [Python — contextvars](https://docs.python.org/3.14/library/contextvars.html) | 上下文变量 |
| [Python — Free-threaded Python](https://docs.python.org/3.14/howto/free-threading-python.html) | 自由线程构建及其限制 |
| [What's New in Python 3.14](https://docs.python.org/3.14/whatsnew/3.14.html) | Python 3.14 的版本变化 |
| [PEP 492](https://peps.python.org/pep-0492/) | 原生协程与 async/await |
| [PEP 525](https://peps.python.org/pep-0525/) | 异步生成器 |
| [PEP 654](https://peps.python.org/pep-0654/) | 异常组与 except* |
| [PEP 684](https://peps.python.org/pep-0684/) | 每解释器 GIL |
| [PEP 703](https://peps.python.org/pep-0703/) | CPython 可选 GIL |
| [PEP 779](https://peps.python.org/pep-0779/) | 自由线程模式的正式支持 |

代码示例用于说明机制，尚未逐一运行验证；性能示意图均为理论或定性示意，不代表实测结果。
