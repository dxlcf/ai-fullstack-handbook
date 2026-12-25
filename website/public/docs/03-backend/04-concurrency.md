---
doc_id: PY-04
read_date: null
is_read: false
mastery: null
---

# 并发与异步编程

| 基本信息 | 内容 |
|---|---|
| 教程 ID | BE-04 |
| 所属模块 | 03. 后端开发 |
| 学习优先级 | P0（核心） |
| 前置知识 | [BE-01《编程基础与抽象机制》](01-programming-fundamentals.md)、[BE-02《对象模型与类型系统》](02-objects-and-typing.md)、[CS-02《操作系统原理》](../01-foundations/02-operating-systems.md) |
| 技术路线 | Python、threading、multiprocessing、concurrent.futures、asyncio |
| 适用版本 | 以 Python 3.14 官方文档为参考基线，主要示例兼容 Python 3.11 及以上版本 |
| 适用范围 | 后端开发、大模型应用、RAG、Agent 开发 |
| 最后更新日期 | 2026-12-07 |

## 1. 学习目标与知识体系

并发与异步编程（Concurrency and Asynchronous Programming）主要解决应用程序如何组织多个任务、利用计算资源、减少等待时间，以及保证多个执行单元之间正确协作的问题。

在 AI 全栈开发中，一个后端程序往往需要同时处理多个用户请求、调用大语言模型、检索向量数据库、解析文档以及执行 Agent 工具。这些任务既包含大量网络与磁盘等待，也可能包含复杂的计算操作。因此，开发者需要根据任务性质选择合适的执行方式，而不是简单地将所有函数改写成异步函数。

![并发与异步编程知识体系](assets/04-concurrency/00-knowledge-map.svg)

本篇重点讲解应用程序内部的并发执行机制。操作系统的进程调度、虚拟内存、I/O 多路复用等底层原理由 [CS-02](../01-foundations/02-operating-systems.md) 负责；Web 请求处理、独立后台任务和流式通信分别由 [BE-07](07-fastapi.md)、[BE-10](10-background-jobs.md) 和 [BE-11](11-streaming-apis.md) 负责。

## 2. 并发编程的核心概念

### 2.1 串行、并发与并行

串行（Sequential Execution）是指一个任务完成之后才开始执行另一个任务。并发（Concurrency）是指多个任务在同一时间段内交错推进，而并行（Parallelism）是指多个任务在同一时刻实际执行。

![串行、并发与并行的执行方式](assets/04-concurrency/01-execution-models.svg)

*图 1　串行、并发与并行的执行方式*

并发强调任务的组织方式，并行强调任务的实际执行状态。单核 CPU 可以通过任务切换实现并发，但无法让多个 CPU 计算任务在同一时刻真正并行执行；多核 CPU 则可以提供计算并行能力。

异步编程主要通过在等待期间切换执行其他任务来实现并发，并不天然意味着多核并行。

### 2.2 CPU 密集型与 I/O 密集型任务

根据任务的主要耗时来源，可以将工作负载划分为两类。

| 任务类型 | 主要耗时来源 | AI 应用示例 | 常用执行方案 |
|---|---|---|---|
| CPU 密集型（CPU-bound） | CPU 计算 | 纯 Python 数值计算、复杂数据处理 | 多进程、原生并行库 |
| I/O 密集型（I/O-bound） | 等待外部资源 | LLM API、数据库查询、网络请求 | 异步编程、多线程 |
| 混合型 | 计算与 I/O 共同存在 | 文档解析与向量化、RAG 入库 | 混合并发模型 |

例如，调用远程大语言模型时，本地程序的大部分时间可能用于等待网络响应，而不是执行计算。此时增加异步并发通常比增加计算进程更有意义。

但对于 NumPy、PyTorch 等使用原生代码或 GPU 的计算库，需要结合其内部并行机制判断，不能简单地将所有计算任务归为 Python 多进程场景。

### 2.3 同步、异步、阻塞与非阻塞

同步与异步主要描述操作的完成方式及结果获取方式；阻塞与非阻塞主要描述调用方在操作等待期间能否继续执行。

| 概念 | 含义 |
|---|---|
| 同步（Synchronous） | 调用方按同步调用关系获得操作结果 |
| 异步（Asynchronous） | 操作可以挂起或独立推进，结果在后续获取 |
| 阻塞（Blocking） | 当前执行线程在等待期间无法继续执行其他代码 |
| 非阻塞（Non-blocking） | 当前调用不必持续阻塞等待资源就绪 |

这些概念并不完全等价。例如，线程池可以将一个阻塞式函数交给其他线程执行，从而使提交任务的线程继续工作；异步协程也可以等待某项操作完成，但在等待期间允许事件循环执行其他协程。

```python
import time
import asyncio

def sync_task():
    time.sleep(1)

async def async_task():
    await asyncio.sleep(1)
```

`time.sleep()` 会阻塞当前线程，而 `asyncio.sleep()` 会挂起当前任务，让事件循环有机会运行其他任务。

### 2.4 Python 的全局解释器锁（GIL）

全局解释器锁（Global Interpreter Lock，GIL）是传统 CPython 运行时中的一种同步机制。在启用 GIL 的 CPython 解释器中，同一解释器内通常只有一个线程能够持有 GIL 并执行 Python 字节码。

![启用 GIL 时，同一 CPython 解释器内的线程执行关系](assets/04-concurrency/02-gil.svg)

*图 2　启用 GIL 时，同一 CPython 解释器内的线程执行关系*

GIL 的存在并不意味着 Python 多线程没有价值。线程在执行许多阻塞 I/O 操作时可以释放 GIL，部分 C/C++ 扩展也能够在执行原生计算时释放 GIL，因此其他线程仍然可以继续执行。

需要特别注意的是：

- 对于纯 Python CPU 密集型计算，传统多线程通常无法充分利用多个 CPU 核心。
- 对于 I/O 密集型任务，多线程依然能够有效提高资源利用率。
- GIL 不等于线程安全，多个线程操作共享业务状态仍然可能产生竞态条件。

从 Python 3.13 开始，CPython 提供可禁用 GIL 的自由线程（Free-threaded）构建。Python 3.14 进一步正式支持这一可选模式，但常规构建仍然默认使用 GIL，部分第三方扩展也可能导致自由线程构建重新启用 GIL。参见 [Python Free-threading](https://docs.python.org/3.14/howto/free-threading-python.html) 和 [PEP 779](https://peps.python.org/pep-0779/)。

因此，工程上应根据实际解释器、依赖兼容性和工作负载进行判断，而不是使用“Python 不能多线程并行”这一绝对结论。

## 3. 多线程、多进程与执行器

### 3.1 多线程编程

线程（Thread）是操作系统进行执行调度的基本单位之一。同一个进程中的多个线程共享进程的地址空间，因此能够直接访问相同的对象和资源。

Python 通过 `threading` 模块提供线程创建、启动、等待及同步等能力。

```python
import threading
import time


def request_model(name: str):
    time.sleep(2)
    print(f"{name} completed")


t1 = threading.Thread(target=request_model, args=("Model A",))
t2 = threading.Thread(target=request_model, args=("Model B",))

t1.start()
t2.start()

t1.join()
t2.join()

print("All completed")
```

两个线程分别模拟一次耗时约 2 秒的模型请求。由于等待过程可以重叠，总耗时约为 2 秒，而不是串行执行所需的 4 秒。

| 常用接口 | 作用 |
|---|---|
| `Thread()` | 创建线程对象 |
| `start()` | 启动线程 |
| `join()` | 等待线程结束 |
| `is_alive()` | 判断线程是否仍在运行 |
| `current_thread()` | 获取当前线程 |
| `Lock()` | 创建互斥锁 |
| `Event()` | 在线程之间传递状态信号 |

Python 没有提供安全地任意终止普通线程的通用接口。通常需要通过 `threading.Event` 等机制通知线程主动结束工作。

### 3.2 线程安全与共享状态

多个线程共享数据虽然方便，但也可能产生竞态条件（Race Condition）。

假设两个线程同时执行 `counter += 1`。从业务逻辑上看，该操作可以分解为读取当前值、计算新值、写入结果三个阶段。如果两个线程读取了相同的初始值，最终可能丢失一次更新。

![共享变量读改写过程中的竞态条件示意](assets/04-concurrency/03-race-condition.svg)

*图 3　共享变量读改写过程中的竞态条件示意*

上述图示表达的是一般性的读改写竞态原理，并不意味着该单行表达式在所有 Python 版本中都必然产生这种交错结果。

解决这类问题的常见方法是使用互斥锁保护临界区。

```python
import threading

counter = 0
lock = threading.Lock()


def increment():
    global counter

    for _ in range(1000):
        with lock:
            counter += 1
```

`with lock` 会在进入代码块时获取锁，在退出代码块时释放锁，即使发生异常也能够执行释放操作。

在应用开发中，除了使用锁，还应该尽量减少可变共享状态，通过任务参数、返回值、线程安全队列等方式组织数据。

### 3.3 多进程编程

多进程（Multiprocessing）通过创建多个独立进程执行任务。每个进程通常具有独立的地址空间和 Python 解释器，因此在传统 CPython 环境中能够绕开同一解释器内的 GIL 限制。

![多线程与典型多进程模型的资源组织方式](assets/04-concurrency/04-thread-process.svg)

*图 4　多线程与典型多进程模型的资源组织方式*

Python 的 `multiprocessing` 模块支持不同的进程启动方式。

| 启动方式 | 原理与特点 |
|---|---|
| `spawn` | 启动新的解释器，初始化相对独立 |
| `fork` | 从当前进程派生子进程，需要注意已有线程及资源的继承问题 |
| `forkserver` | 通过专门的服务进程派生子进程，减少继承不安全状态的问题 |

在 Python 3.14 中，Linux 等支持 `forkserver` 的 POSIX 平台默认启动方式由 `fork` 转为 `forkserver`；Windows 和 macOS 通常默认使用 `spawn`。`fork` 不再是任何平台的默认方式。参见 [multiprocessing — Contexts and start methods](https://docs.python.org/3.14/library/multiprocessing.html#contexts-and-start-methods)。

多进程的主要工程代价包括进程启动开销、额外内存消耗、数据序列化及进程间通信开销。因此，并不是所有计算任务都适合多进程。

### 3.4 线程池与进程池

实际应用通常不为每个任务手动创建线程或进程，而是通过执行器（Executor）管理一组可复用的执行资源。

Python 的 `concurrent.futures` 模块提供了统一的执行器接口，其中最常用的是：

- `ThreadPoolExecutor`：线程池执行器。
- `ProcessPoolExecutor`：进程池执行器。

![执行器与工作线程或工作进程的关系](assets/04-concurrency/05-executor.svg)

*图 5　执行器与工作线程或工作进程的关系*

线程池示例：

```python
from concurrent.futures import ThreadPoolExecutor
import time


def fetch_data(name: str) -> str:
    time.sleep(1)
    return f"Result from {name}"


with ThreadPoolExecutor(max_workers=3) as executor:
    results = executor.map(
        fetch_data,
        ["database", "model", "search"]
    )

    print(list(results))
```

进程池示例：

```python
from concurrent.futures import ProcessPoolExecutor


def calculate(n: int) -> int:
    return sum(i * i for i in range(n))


if __name__ == "__main__":
    with ProcessPoolExecutor(max_workers=4) as executor:
        results = executor.map(
            calculate,
            [1000000, 2000000, 3000000]
        )

        print(list(results))
```

进程池代码应注意程序入口保护。对于 `spawn` 等启动方式，子进程需要能够安全地导入主模块，否则可能重复创建进程。传递给进程池的函数、参数和结果通常还需要满足序列化要求。

### 3.5 Future 与任务结果

Future 表示一个可能尚未完成的计算结果。调用 `executor.submit()` 时，执行器提交任务并立即返回 Future 对象，调用方可以在之后获取结果。

```python
from concurrent.futures import ThreadPoolExecutor


def calculate(x: int) -> int:
    return x * x


with ThreadPoolExecutor(max_workers=2) as executor:
    future = executor.submit(calculate, 10)

    result = future.result()

    print(result)  # 100
```

| 常用接口 | 作用 |
|---|---|
| `submit()` | 提交单个任务并返回 Future |
| `map()` | 批量提交任务，按输入顺序提供结果 |
| `as_completed()` | 按任务完成顺序获取 Future |
| `future.result()` | 获取结果，必要时阻塞等待 |
| `future.done()` | 判断任务是否已经结束 |
| `future.cancel()` | 尝试取消尚未开始执行的任务 |
| `shutdown()` | 关闭执行器并管理剩余任务 |

`Future.result()` 也会传播任务执行过程中发生的异常。需要注意，取消 Future 通常不能停止已经开始运行的线程函数。

Python 3.14 还引入了 `InterpreterPoolExecutor`，利用独立解释器实现另一种计算并行方案，但其数据隔离、依赖兼容性和通信机制相对复杂，当前阶段了解即可。参见 [InterpreterPoolExecutor](https://docs.python.org/3.14/library/concurrent.futures.html#concurrent.futures.InterpreterPoolExecutor)。

## 4. 协程、事件循环与 asyncio

### 4.1 什么是协程

协程（Coroutine）是一种可以暂停执行、保存当前状态，并在之后恢复执行的程序单元。

与普通函数不同，协程在等待某些操作时可以主动交出执行权，使其他任务继续运行。这种机制非常适合需要频繁等待网络响应的应用程序。

Python 通过 `async def` 定义原生协程函数，通过 `await` 等待可等待对象。

```python
import asyncio


async def fetch_data():
    print("Start")

    await asyncio.sleep(1)

    print("Finished")
    return "result"


async def main():
    result = await fetch_data()
    print(result)


asyncio.run(main())
```

需要区分以下两个概念：

| 表达式 | 含义 |
|---|---|
| `fetch_data` | 协程函数 |
| `fetch_data()` | 调用协程函数，产生协程对象 |

仅仅调用协程函数，并不会像普通函数一样立即执行其函数体。协程对象需要被等待或交由事件循环调度。

### 4.2 事件循环的运行机制

事件循环（Event Loop）是 asyncio 的核心调度机制，负责组织协程任务、处理定时器、等待 I/O 事件以及恢复已经就绪的任务。

![asyncio 事件循环的概念性调度过程](assets/04-concurrency/06-event-loop.svg)

*图 6　asyncio 事件循环的概念性调度过程*

一个典型的事件循环运行过程是：

1. 从就绪任务中选择可以继续执行的任务。
2. 推进任务，直到任务完成、发生异常或需要挂起。
3. 如果任务等待尚未就绪的 I/O，则暂时挂起该任务。
4. 执行其他就绪任务。
5. 当 I/O 完成或定时器触发时，恢复相应任务。

在底层，事件循环会借助操作系统提供的 I/O 事件通知机制，例如 Linux 上的 `epoll` 或 Windows 上的 IOCP。相关底层原理属于操作系统专题。

### 4.3 协作式调度

asyncio 通常在一个线程内以协作式调度（Cooperative Scheduling）运行多个任务。任务需要在适当位置挂起，事件循环才能切换到其他任务。

![单线程内多个异步任务交错执行](assets/04-concurrency/07-cooperative-scheduling.svg)

*图 7　单线程内多个异步任务交错执行*

这种调度方式有两个重要特点：

- 事件循环不需要为每个协程分配独立的操作系统线程。
- 如果某个协程长时间执行阻塞操作或 CPU 计算，其他协程也可能无法得到执行机会。

另外，`await` 并不保证每次都发生任务切换。如果等待的对象已经完成，当前协程可能直接继续执行。

### 4.4 Coroutine、Task 与 Future

这三个概念是理解 asyncio 的关键。

| 对象 | 主要职责 |
|---|---|
| Coroutine | 描述一个可暂停和恢复的异步执行过程 |
| Task | 将协程包装为可由事件循环独立调度的任务 |
| Future | 表示一个未来可能完成的异步结果 |

![协程、任务及异步结果之间的关系](assets/04-concurrency/08-coroutine-task-future.svg)

*图 8　协程、任务及异步结果之间的关系*

例如：

```python
import asyncio


async def fetch():
    await asyncio.sleep(1)
    return "data"


async def main():
    coroutine = fetch()

    task = asyncio.create_task(coroutine)

    result = await task
    print(result)


asyncio.run(main())
```

一般应用开发主要直接使用 Coroutine 和 Task。`asyncio.Future` 更常用于底层异步库与回调式接口之间的衔接。

需要注意，`asyncio.Future` 与前面执行器中的 `concurrent.futures.Future` 是两种不同的对象，不能直接混用。

### 4.5 asyncio.run 与事件循环入口

`asyncio.run()` 负责管理顶层异步程序的事件循环生命周期，包括执行主协程和关闭相关资源。

```python
async def main():
    ...


asyncio.run(main())
```

通常一个独立异步程序只需要在入口调用一次 `asyncio.run()`。

在 FastAPI、Jupyter Notebook 等已经运行事件循环的环境中，不应在同一线程内再次调用 `asyncio.run()`，而应该通过已有异步上下文直接使用 `await` 或其他任务调度接口。

## 5. 异步任务的组织与并发执行

### 5.1 连续 await 与并发执行

初学者容易认为只要使用了 `async` 和 `await`，程序就会自动并发执行。实际上，以下代码仍然是串行的：

```python
async def main():
    result_a = await fetch_a()
    result_b = await fetch_b()
```

只有 `fetch_a()` 完成之后，程序才会调用并等待 `fetch_b()`。

如果两个任务不存在依赖关系，可以通过 `create_task()` 提前提交任务：

```python
async def main():
    task_a = asyncio.create_task(fetch_a())
    task_b = asyncio.create_task(fetch_b())

    result_a = await task_a
    result_b = await task_b
```

两个 Task 都已进入调度体系，因此可以交错推进。

![独立 I/O 任务串行等待与并发等待的耗时比较](assets/04-concurrency/09-serial-vs-concurrent.svg)

*图 9　独立 I/O 任务串行等待与并发等待的耗时比较*

假设多个独立 I/O 任务的耗时分别为 $t_1,t_2,\ldots,t_n$，忽略调度开销与资源竞争时，串行执行的总耗时近似为：

$$
T_{\text{serial}}=\sum_{i=1}^{n}t_i
$$

理想并发执行的总耗时近似为：

$$
T_{\text{concurrent}}\approx\max(t_1,t_2,\ldots,t_n)
$$

实际运行效果还受到连接池、服务器容量、任务依赖关系及并发限制等因素影响。

### 5.2 asyncio.gather()

`asyncio.gather()` 用于组织多个可等待对象并发执行，并汇总执行结果。

```python
import asyncio


async def call_model(name: str) -> str:
    await asyncio.sleep(1)
    return f"{name} response"


async def main():
    results = await asyncio.gather(
        call_model("Model A"),
        call_model("Model B"),
        call_model("Model C")
    )

    print(results)


asyncio.run(main())
```

`gather()` 返回的结果按照输入顺序排列，而不是按照任务实际完成的顺序排列。

默认情况下，如果某个子任务发生异常，`gather()` 会向调用方传播异常，但不会因此自动取消所有其他子任务。

通过 `return_exceptions=True` 可以将异常作为结果收集，但调用方必须明确判断每个结果是否成功，不能直接将异常对象视为正常业务数据。

### 5.3 TaskGroup 与结构化并发

结构化并发（Structured Concurrency）强调并发任务应当具有清晰的作用域、生命周期及异常传播关系，避免父任务退出后遗留难以管理的子任务。

Python 3.11 引入了 `asyncio.TaskGroup`：

```python
import asyncio


async def retrieve(source: str) -> str:
    await asyncio.sleep(1)
    return f"Data from {source}"


async def main():
    async with asyncio.TaskGroup() as group:
        vector_task = group.create_task(
            retrieve("vector database")
        )
        keyword_task = group.create_task(
            retrieve("keyword search")
        )

    vector_result = vector_task.result()
    keyword_result = keyword_task.result()

    print(vector_result, keyword_result)


asyncio.run(main())
```

TaskGroup 会在退出上下文时等待组内任务结束。如果某个任务发生非取消异常，TaskGroup 会取消其他尚未结束的任务，并在完成清理后传播异常。

![TaskGroup 的任务生命周期与失败处理](assets/04-concurrency/10-task-group.svg)

*图 10　TaskGroup 的任务生命周期与失败处理*

对于具有共同生命周期、需要整体成功的任务组，TaskGroup 通常是更清晰的组织方式。但如果业务允许部分任务失败，例如混合检索中一个检索服务不可用仍可采用另一个服务的结果，就应在相应子任务内部明确处理预期异常。

TaskGroup 可能通过 `ExceptionGroup` 聚合多个异常，Python 3.11 同时引入了 `except*` 语法用于分类处理异常组。

### 5.4 常用异步任务 API 比较

| 接口 | 主要用途 | 适用场景 |
|---|---|---|
| `await` | 等待单个可等待对象 | 存在明确的数据依赖 |
| `create_task()` | 创建独立调度任务 | 手动管理任务生命周期 |
| `gather()` | 并发执行并收集结果 | 多个独立调用 |
| `TaskGroup` | 在明确作用域内组织任务 | 结构化并发 |
| `wait()` | 等待满足指定完成条件 | 自定义任务协调 |
| `as_completed()` | 按完成顺序消费结果 | 谁先完成就先处理 |

`gather()` 与 TaskGroup 的关键区别不是能否并发，而是对子任务生命周期和失败行为的管理方式。参见 [Coroutines and Tasks](https://docs.python.org/3.14/library/asyncio-task.html)。

## 6. 并发控制与共享资源管理

### 6.1 异步锁

即使 asyncio 通常在单线程内执行，也可能发生竞态条件。原因在于多个协程可能在 `await` 等挂起位置发生交错执行。

```python
import asyncio

counter = 0


async def increment():
    global counter

    value = counter
    await asyncio.sleep(0)
    counter = value + 1
```

如果多个任务同时执行上述函数，可能在更新变量之前读取相同的值。

可以通过 `asyncio.Lock` 保护共享状态：

```python
lock = asyncio.Lock()


async def increment():
    global counter

    async with lock:
        value = counter
        await asyncio.sleep(0)
        counter = value + 1
```

这里使用异步锁，而不是普通的 `threading.Lock`，因为异步任务在等待获取锁时不应阻塞整个事件循环。

实际工程中，应尽量缩小锁的作用范围，避免持有锁期间执行不必要的网络请求。

### 6.2 Semaphore 与并发数量限制

在 AI 应用中，并发数量不是越大越好。模型 API、数据库连接池、文件句柄及计算资源通常都有容量限制。

信号量（Semaphore）通过维护有限数量的许可，限制同时进入某个操作区域的任务数。

![Semaphore 并发控制示意](assets/04-concurrency/10a-semaphore.svg)

*Semaphore 并发控制示意：假设每个任务耗时 2 秒，任务彼此独立，忽略调度开销。以 10 个任务、最大并发数 3 为例，当前批次执行 3 个任务，其余等待许可；共需 4 个执行批次，理想总耗时为 8 秒，串行耗时为 20 秒。*

在 Python 中可以这样实现：

```python
import asyncio


async def main():
    semaphore = asyncio.Semaphore(5)

    async def call_model(prompt: str):
        async with semaphore:
            await asyncio.sleep(1)
            return f"Response: {prompt}"

    results = await asyncio.gather(
        *(call_model(f"Task {i}") for i in range(20))
    )

    print(results)


asyncio.run(main())
```

虽然创建了 20 个任务，但同一时间最多只有 5 个任务能够进入受信号量保护的执行区域。

需要区分并发控制和速率限制：

| 机制 | 控制目标 |
|---|---|
| Semaphore | 同一时刻允许多少操作处于执行中 |
| Rate Limiter | 单位时间内允许发起多少次操作 |
| Connection Pool | 可以同时使用多少连接资源 |
| Bounded Queue | 最多允许积压多少待处理的数据 |

例如，限制 5 个并发模型请求，并不意味着每秒最多发送 5 次请求。请求速率控制属于[系统可靠性专题](../09-system-design/02-reliability-and-performance.md)。

### 6.3 asyncio.Queue 与生产者消费者模型

当任务需要持续产生和消费时，可以使用异步队列（Async Queue）解耦生产者与消费者。

例如，在 RAG 入库过程中，文档解析组件不断产生文本片段，Embedding 组件不断消费这些文本片段。

![基于有界异步队列的数据处理流水线](assets/04-concurrency/11-bounded-queue.svg)

*图 11　基于有界异步队列的数据处理流水线*

示例：

```python
import asyncio


async def producer(queue: asyncio.Queue):
    for i in range(10):
        await queue.put(f"Document {i}")

    # 为两个消费者分别发送结束标记
    for _ in range(2):
        await queue.put(None)


async def consumer(queue: asyncio.Queue):
    while True:
        item = await queue.get()

        try:
            if item is None:
                return

            await asyncio.sleep(0.5)
            print(f"Processed: {item}")

        finally:
            queue.task_done()


async def main():
    queue = asyncio.Queue(maxsize=5)

    async with asyncio.TaskGroup() as group:
        group.create_task(producer(queue))

        for _ in range(2):
            group.create_task(consumer(queue))


asyncio.run(main())
```

当队列达到最大容量时，生产者会在 `await queue.put()` 处等待，从而限制待处理数据的积压。消费者没有可用数据时，则在 `await queue.get()` 处等待。参见 [asyncio Queues](https://docs.python.org/3.14/library/asyncio-queue.html)。

这种方式可以在单个异步程序中形成基础的背压（Backpressure）机制。

### 6.4 不同并发环境下的同步工具

| 同步工具 | 适用范围 |
|---|---|
| `threading.Lock` | 同一进程内的多个线程 |
| `threading.Event` | 线程间状态通知 |
| `queue.Queue` | 线程间数据传递 |
| `multiprocessing.Queue` | 进程间数据传递 |
| `multiprocessing.Lock` | 进程间同步 |
| `asyncio.Lock` | 同一事件循环内的异步任务 |
| `asyncio.Event` | 异步任务间状态通知 |
| `asyncio.Semaphore` | 异步并发数量控制 |
| `asyncio.Queue` | 异步任务间数据传递 |

不同类型的同步工具具有不同的运行边界。例如，`asyncio.Lock` 并不是线程安全锁，`asyncio.Queue` 也不能直接作为跨进程消息队列。参见 [Synchronization Primitives](https://docs.python.org/3.14/library/asyncio-sync.html)。

## 7. 超时、取消与异步资源管理

### 7.1 超时控制

外部服务可能长时间无响应，因此异步任务需要明确的等待时间边界。

Python 提供了两个常用的超时接口。

**asyncio.wait_for()：对单个可等待对象设置超时。**

```python
import asyncio


async def main():
    try:
        result = await asyncio.wait_for(
            asyncio.sleep(10),
            timeout=3
        )

    except TimeoutError:
        print("Request timed out")


asyncio.run(main())
```

**asyncio.timeout()：对一段异步代码设置整体超时。**

```python
async def main():
    try:
        async with asyncio.timeout(5):
            await step_one()
            await step_two()
            await step_three()

    except TimeoutError:
        print("Operation timed out")
```

`asyncio.timeout()` 从 Python 3.11 开始提供，适合为包含多个子步骤的操作建立整体时间预算。

需要注意，超时通常通过任务取消机制实现。如果被取消任务需要执行资源清理，实际返回时间可能超过指定的超时时间。

### 7.2 任务取消

Task 的 `cancel()` 方法用于请求取消异步任务。

```python
import asyncio


async def work():
    try:
        while True:
            print("Working")
            await asyncio.sleep(1)

    finally:
        print("Release resources")


async def main():
    task = asyncio.create_task(work())

    await asyncio.sleep(3)

    task.cancel()

    try:
        await task

    except asyncio.CancelledError:
        print("Task cancelled")


asyncio.run(main())
```

![异步任务正常响应取消请求时的处理过程](assets/04-concurrency/12-cancellation.svg)

*图 12　异步任务正常响应取消请求时的处理过程*

取消操作不是立即强制杀死任务，而是请求任务在后续可取消的位置收到 `CancelledError`，并允许其执行必要的清理逻辑。如果任务主动抑制该异常，也可能不会进入已取消状态。

通常不应该随意吞掉 `CancelledError`，否则可能破坏 TaskGroup、超时上下文等机制的正常工作。

此外，取消本地等待并不意味着远程操作一定停止。例如，取消正在等待模型响应的协程，远程模型服务可能仍在继续生成内容。外部操作是否可以取消，取决于其自身提供的协议和能力。

### 7.3 异步迭代器与异步生成器

同步迭代器通过 `next()` 获取下一项数据，而异步迭代器允许在获取下一项数据的过程中进行异步等待。

| 机制 | 同步版本 | 异步版本 |
|---|---|---|
| 循环 | `for` | `async for` |
| 迭代协议 | `__iter__()` | `__aiter__()` |
| 获取下一项 | `__next__()` | `__anext__()` |
| 迭代结束 | `StopIteration` | `StopAsyncIteration` |
| 生成器函数 | `def` + `yield` | `async def` + `yield` |

例如，模拟大模型逐步生成内容：

```python
import asyncio


async def generate_tokens():
    for token in ["Hello", ", ", "world", "!"]:
        await asyncio.sleep(0.3)
        yield token


async def main():
    async for token in generate_tokens():
        print(token, end="", flush=True)


asyncio.run(main())
```

异步生成器同时具备两个能力：通过 `yield` 增量产生数据，通过 `await` 等待异步操作。

它是大模型流式输出、异步数据库游标及异步数据处理流水线的重要语言基础，但异步生成器本身不等于网络流式通信。SSE 和 WebSocket 的具体实现由 [BE-11](11-streaming-apis.md) 负责。

如果提前停止消费持有资源的异步生成器，可以通过 `contextlib.aclosing()` 确保其及时关闭。

```python
from contextlib import aclosing


async def consume():
    async with aclosing(generate_tokens()) as tokens:
        async for token in tokens:
            print(token)
            break
```

### 7.4 异步上下文管理器

异步上下文管理器（Asynchronous Context Manager）用于管理获取和释放过程本身也可能涉及异步等待的资源，例如数据库连接、HTTP 客户端和远程会话。

```python
async with resource_manager() as resource:
    await resource.execute()
```

其底层协议由两个异步方法组成：

| 方法 | 职责 |
|---|---|
| `__aenter__()` | 异步获取或初始化资源 |
| `__aexit__()` | 异步释放资源并处理退出状态 |

也可以通过 `contextlib.asynccontextmanager` 将异步生成器转换为异步上下文管理器。

```python
import asyncio
from contextlib import asynccontextmanager


@asynccontextmanager
async def connection():
    print("Opening connection")
    await asyncio.sleep(0.1)

    try:
        yield "connection"

    finally:
        await asyncio.sleep(0.1)
        print("Closing connection")


async def main():
    async with connection() as conn:
        print(f"Using {conn}")


asyncio.run(main())
```

同步上下文管理器与异步上下文管理器的主要区别，在于资源的进入和退出阶段是否需要异步等待。

### 7.5 ContextVar 与任务上下文

后端服务通常需要在多个函数之间传递请求 ID、追踪 ID 等上下文信息。

在线程式应用中，可以使用线程局部变量；但多个异步任务可能运行在同一个线程内，因此仅依赖线程局部变量无法实现任务级上下文隔离。

Python 提供了 `contextvars.ContextVar`。

```python
import asyncio
from contextvars import ContextVar

request_id = ContextVar("request_id", default="unknown")


async def process():
    await asyncio.sleep(0.1)
    print(request_id.get())


async def handle_request(rid: str):
    token = request_id.set(rid)

    try:
        await process()

    finally:
        request_id.reset(token)


async def main():
    await asyncio.gather(
        handle_request("request-001"),
        handle_request("request-002")
    )


asyncio.run(main())
```

ContextVar 适合保存请求上下文、日志关联信息等环境性状态。创建新的 asyncio Task 时，通常会复制当前上下文。

不过，它不是业务状态数据库，也不能替代跨进程、跨服务的状态持久化机制。

## 8. 同步与异步代码的混合执行

### 8.1 async def 不会自动消除阻塞

下面的代码虽然定义了异步函数，但函数内部仍然包含阻塞调用。

```python
import time


async def bad_task():
    time.sleep(5)
```

当事件循环执行该函数时，`time.sleep()` 会阻塞所在的线程，其他由该事件循环调度的任务也会受到影响。

正确处理方式取决于具体操作：如果存在原生异步接口，应优先使用异步接口；如果只能使用同步阻塞库，则可以考虑将其交给线程池。

### 8.2 asyncio.to_thread()

`asyncio.to_thread()` 用于将同步函数交给独立线程执行，并以异步方式等待其结果。

```python
import asyncio
import time


def parse_document(path: str) -> str:
    time.sleep(2)
    return f"Parsed: {path}"


async def main():
    result = await asyncio.to_thread(
        parse_document,
        "manual.pdf"
    )

    print(result)


asyncio.run(main())
```

这种方式特别适合处理没有原生异步接口的阻塞 I/O 库，例如同步文件处理、传统 SDK 或部分第三方服务接口。

但它并不会将纯 Python CPU 密集型代码自动转化为多核并行计算，也不会因为等待协程被取消就强制停止已经运行的线程。

### 8.3 run_in_executor()

如果需要显式选择执行器，可以使用事件循环的 `run_in_executor()`。

下面的示例将 CPU 密集型任务交给进程池：

```python
import asyncio
from concurrent.futures import ProcessPoolExecutor


def calculate(n: int) -> int:
    return sum(i * i for i in range(n))


async def main():
    loop = asyncio.get_running_loop()

    with ProcessPoolExecutor(max_workers=4) as pool:
        result = await loop.run_in_executor(
            pool,
            calculate,
            1000000
        )

        print(result)


if __name__ == "__main__":
    asyncio.run(main())
```

这使异步程序可以在等待进程池计算结果期间继续推进其他任务。

在长期运行的 Web 服务中，通常应在应用生命周期内创建和复用进程池，而不是为每个请求创建一个新进程池；同时需要注意执行器关闭时可能发生阻塞等待。

### 8.4 异步与同步接口的选择

| 任务性质 | 推荐方式 |
|---|---|
| 原生异步网络接口 | 直接使用 `await` |
| 同步阻塞 I/O 接口 | `asyncio.to_thread()` |
| 大量同步阻塞任务 | 受控线程池 |
| 纯 Python CPU 密集型计算 | 进程池 |
| NumPy、PyTorch 等原生计算 | 根据库的线程及计算模型选择 |
| GPU 推理 | 优先考虑模型服务、批处理和 GPU 资源管理 |
| 需要独立恢复的长时间业务任务 | 后台任务与独立 Worker |

其中最后一种情况已经超出了进程内并发编程的主要范围。

## 9. 并发编程在 AI 全栈开发中的应用

### 9.1 AI 后端的混合并发架构

实际的 AI 应用通常并不会只选择一种并发模型，而是根据不同组件的任务特点进行组合。

![AI 后端服务中的混合并发执行架构](assets/04-concurrency/13-hybrid-architecture.svg)

*图 13　AI 后端服务中的混合并发执行架构*

例如，一个工业知识库后端可以采用 asyncio 并发调用大模型、数据库和向量检索服务，使用线程池适配同步文档读取接口，使用进程池执行适合 CPU 并行的计算任务。

这种组合方式能够兼顾 I/O 并发效率、同步库兼容性及计算并行能力。

### 9.2 并发调用多个模型或检索服务

假设一个 AI 应用需要同时调用向量检索和关键词检索，两者相互独立，可以使用 TaskGroup 并发执行。

```python
import asyncio


async def vector_search(query: str):
    await asyncio.sleep(0.8)
    return ["vector result"]


async def keyword_search(query: str):
    await asyncio.sleep(0.5)
    return ["keyword result"]


async def hybrid_search(query: str):
    async with asyncio.timeout(3):
        async with asyncio.TaskGroup() as group:
            vector_task = group.create_task(
                vector_search(query)
            )

            keyword_task = group.create_task(
                keyword_search(query)
            )

    return {
        "vector": vector_task.result(),
        "keyword": keyword_task.result()
    }


asyncio.run(hybrid_search("设备故障原因"))
```

这里的检索函数是模拟接口，主要展示任务组织方式。实际应用还需要考虑检索服务异常、部分结果可用性及检索结果融合。

### 9.3 RAG 数据处理流水线

RAG 入库通常包含文件读取、文档解析、文本切分、Embedding 调用和数据库写入等环节。

![RAG 入库流水线的并发执行方式](assets/04-concurrency/14-rag-pipeline.svg)

*图 14　RAG 入库流水线的并发执行方式*

不同阶段可以采用不同的执行模型，并通过有界队列、批次处理和并发控制建立资源边界。

如果需要支持服务重启后的恢复、长期任务进度和独立任务调度，则应进一步引入后台任务系统，而不只是依赖 `asyncio.Queue`。

### 9.4 Agent 工具的并发执行

Agent 在执行复杂任务时，可能产生多个工具调用。例如，在设备故障诊断任务中，Agent 可以同时查询设备历史记录、检索维修文档及获取实时传感器数据。

![Agent 中相互独立的工具并发执行](assets/04-concurrency/15-agent-tools.svg)

*图 15　Agent 中相互独立的工具并发执行*

并非所有工具都可以并发执行。只有不存在数据依赖、不存在相互冲突的共享资源访问，且执行顺序不会影响业务正确性的工具，才适合并发调度。

例如，多个只读检索工具可以并发运行，但涉及修改同一业务记录的工具，通常需要额外的顺序约束或事务控制。

至于如何判断任务依赖关系、生成执行计划和组织工具工作流，则属于 [Agent 任务规划与工作流编排专题](../07-agent/02-planning-and-workflows.md)。

### 9.5 进程内异步与后台任务的区别

这是 AI 后端开发中需要特别理解的知识边界。

| 比较维度 | asyncio Task | 线程池或进程池任务 | 独立后台任务系统 |
|---|---|---|---|
| 核心目标 | 协程并发 | 执行资源管理 | 业务任务调度 |
| 主要运行范围 | 当前事件循环 | 当前应用及其执行器 | 独立 Worker 或服务 |
| 持久化能力 | 默认无 | 默认无 | 依赖消息中间件和状态存储 |
| 应用重启后恢复 | 默认不支持 | 默认不支持 | 可通过专门机制实现 |
| 典型技术 | asyncio | concurrent.futures | Celery、消息队列 |

`asyncio.create_task()` 创建的任务不是可靠的分布式后台任务。即使任务已经成功提交，如果应用进程退出，任务仍可能丢失。

本篇主要解决应用内部的并发执行问题；持久化任务、消息确认、失败重投、业务状态及故障恢复，应由[后台任务与消息队列专题](10-background-jobs.md)解决。

## 10. 技术选型与常见工程问题

### 10.1 并发模型选型

![常见并发执行方案的选型流程](assets/04-concurrency/16-selection.svg)

*图 16　常见并发执行方案的选型流程*

综合来看，三种主要执行模型具有以下特点。

| 比较维度 | 多线程 | 多进程 | asyncio |
|---|---|---|---|
| 执行单元 | 操作系统线程 | 操作系统进程 | 协程任务 |
| 内存组织 | 共享进程内存 | 通常相互隔离 | 通常共享进程内存 |
| 调度方式 | 操作系统调度 | 操作系统调度 | 事件循环协作式调度 |
| 创建与切换开销 | 中等 | 较高 | 通常较低 |
| 传统 CPython 下的纯 Python 多核计算 | 受 GIL 限制 | 支持 | 单事件循环不提供 |
| 阻塞 I/O | 适合 | 可以使用，但开销较大 | 需要适配异步接口 |
| 数据共享 | 方便，但需要同步 | 需要通信或共享内存 | 方便，但需注意协程交错 |
| 典型用途 | 同步库适配 | CPU 并行计算 | 高并发网络服务 |

对于 AI 全栈开发岗位，建议重点掌握 asyncio，以线程池和进程池作为补充，而不是平均投入三种并发技术的全部细节。

### 10.2 常见错误

| 错误 | 原因及处理方法 |
|---|---|
| 在 `async def` 中调用 `time.sleep()` | 阻塞事件循环，应使用 `asyncio.sleep()` |
| 在异步函数中直接执行阻塞式网络请求 | 使用原生异步客户端或线程池 |
| 调用协程函数后没有 `await` 或调度 | 产生协程对象，但未实际执行 |
| 认为连续 `await` 会自动并发 | 应显式创建任务或使用任务组 |
| 无限制创建大量异步任务 | 控制任务数量、队列容量和资源占用 |
| 认为 GIL 能保证线程安全 | 使用明确的同步机制保护共享状态 |
| 在异步程序中使用阻塞式锁进行协程同步 | 使用适合异步环境的同步原语 |
| 随意吞掉 `CancelledError` | 可能破坏取消传播与任务生命周期 |
| 频繁创建线程池、进程池或网络客户端 | 通过合理的生命周期管理复用资源 |
| 将 Semaphore 当作请求速率限制器 | 区分并发数量与单位时间请求数量 |
| 使用 `create_task()` 后不管理任务 | 保留任务引用并处理异常、退出与清理 |
| 认为多个进程可以直接共享普通 Python 对象 | 使用进程间通信或共享存储机制 |

### 10.3 并发问题的定位

并发问题通常不能只通过观察最终结果进行判断，需要关注任务等待、运行时间及资源占用。

| 现象 | 优先检查 |
|---|---|
| 所有异步请求同时变慢 | 事件循环是否存在阻塞代码 |
| CPU 使用率很高但性能没有提升 | GIL、任务粒度、进程通信和计算资源竞争 |
| 内存持续增长 | 是否存在无界队列、过多任务或资源泄漏 |
| 模型 API 大量报错 | 并发数量、请求速率及外部服务容量 |
| 异步任务无法正常退出 | 取消传播、清理逻辑及不可取消操作 |
| 数据结果偶尔不一致 | 共享可变状态及竞态条件 |
| 程序重启后任务消失 | 是否错误使用进程内任务代替持久化任务 |

开发阶段可以开启 asyncio 的调试模式：

```python
asyncio.run(main(), debug=True)
```

该模式有助于发现部分耗时过长的回调、异步资源使用问题及未正确等待的协程。参见 [Developing with asyncio](https://docs.python.org/3.14/library/asyncio-dev.html)。

## 11. 知识自检

**并发执行基础**

- [ ] 并发与并行有什么区别？
- [ ] CPU 密集型任务与 I/O 密集型任务分别适合什么执行方式？
- [ ] GIL 为什么不会完全限制 I/O 密集型多线程程序？
- [ ] Python 3.13 和 3.14 的自由线程机制意味着什么？

**线程、进程与执行器**

- [ ] 线程和进程的数据共享方式有什么区别？
- [ ] 为什么 GIL 不能替代互斥锁？
- [ ] ThreadPoolExecutor 和 ProcessPoolExecutor 应如何选择？
- [ ] Future 对象的主要作用是什么？

**协程与任务调度**

- [ ] 调用 async def 函数后会发生什么？
- [ ] 事件循环如何实现多个协程的交错执行？
- [ ] Coroutine、Task、Future 有什么区别？
- [ ] 为什么连续 await 不一定产生并发？
- [ ] gather 与 TaskGroup 的异常处理机制有什么区别？

**并发控制与资源管理**

- [ ] 单线程异步程序为什么仍然可能产生竞态条件？
- [ ] Semaphore 与 Rate Limiter 有什么区别？
- [ ] 有界 asyncio.Queue 如何形成背压？
- [ ] 任务超时和任务取消之间有什么关系？
- [ ] 为什么取消协程不一定能够停止远程操作？
- [ ] async for 和 async with 分别解决什么问题？

**AI 应用与技术选型**

- [ ] 为什么 async def 中不能直接调用耗时的同步阻塞函数？
- [ ] asyncio.to_thread 与 run_in_executor 有什么区别？
- [ ] 如何为 RAG 数据处理流水线选择并发模型？
- [ ] 哪些 Agent 工具适合并发执行？
- [ ] 为什么 asyncio.create_task 不能替代可靠的后台任务系统？

## 参考资料

| 官方资料 | 对应知识 |
|---|---|
| [Python threading](https://docs.python.org/3.14/library/threading.html) | 线程与线程同步 |
| [Python multiprocessing](https://docs.python.org/3.14/library/multiprocessing.html) | 多进程及进程间通信 |
| [concurrent.futures](https://docs.python.org/3.14/library/concurrent.futures.html) | 执行器与 Future |
| [Python Free-threading](https://docs.python.org/3.14/howto/free-threading-python.html) | GIL 与自由线程机制 |
| [PEP 703](https://peps.python.org/pep-0703/) | 可选 GIL 的设计 |
| [PEP 779](https://peps.python.org/pep-0779/) | 自由线程模式的正式支持 |
| [asyncio](https://docs.python.org/3.14/library/asyncio.html) | Python 异步编程体系 |
| [Coroutines and Tasks](https://docs.python.org/3.14/library/asyncio-task.html) | 协程、任务、并发、取消与超时 |
| [Event Loop](https://docs.python.org/3.14/library/asyncio-eventloop.html) | 事件循环及执行器集成 |
| [Synchronization Primitives](https://docs.python.org/3.14/library/asyncio-sync.html) | 异步锁及信号量 |
| [asyncio Queues](https://docs.python.org/3.14/library/asyncio-queue.html) | 异步队列 |
| [Developing with asyncio](https://docs.python.org/3.14/library/asyncio-dev.html) | 异步开发与调试 |
| [contextlib](https://docs.python.org/3.14/library/contextlib.html) | 上下文管理与资源释放 |
| [contextvars](https://docs.python.org/3.14/library/contextvars.html) | 任务上下文管理 |
