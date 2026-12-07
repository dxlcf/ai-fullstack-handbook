---
read_date: null
is_read: false
mastery: null
---

# Python 进阶机制

- **教程 ID：** PY-03
- **所属模块：** Python 与软件开发
- **学习优先级：** P0
- **前置知识：** [PY-02《对象模型与类型系统》](../04-backend/02-objects-and-typing.md)
- **适用版本：** Python 3，以 Python 3.14 官方文档为参考基线（查阅日期：2026-11-29）；涉及较新的标准库 API 时注明版本。
- **适用范围：** AI 全栈开发、后端开发、大模型应用、Agent 开发及通用 Python 软件工程。

## 1. 学习目标与适用范围

在实际 AI 应用中，开发者不只是编写计算函数，还需要处理持续到来的数据、按需读取大型文档、组合模型调用与工具函数，以及在异常发生时可靠地释放文件和连接等资源。

例如，一个 RAG 文档入库程序可能逐批处理数十万条记录，而不是一次性将所有记录载入内存；一个模型流式响应处理器可能每次接收一段增量内容；一个工具注册组件可能在原函数外增加计时和日志逻辑；一段文件处理代码则必须在成功和失败两种情况下都正确关闭文件。

这些问题涉及几个相互联系的 Python 机制：

| 机制 | 解决的问题 |
| --- | --- |
| 迭代器（Iterator） | 如何按统一协议逐项消费数据 |
| 生成器（Generator） | 如何在保留执行状态的同时按需产生数据 |
| 惰性求值（Lazy Evaluation） | 何时计算、何时保存中间结果 |
| 闭包（Closure） | 如何让函数携带定义环境中的状态 |
| 装饰器（Decorator） | 如何在保留原函数职责的同时组合额外行为 |
| 上下文管理器（Context Manager） | 如何为资源或临时状态建立进入、退出与清理边界 |
| 常用标准库 | 如何利用成熟的内置工具完成数据、文件、时间及日志等通用工作 |

学习完成后，应能够从运行机制解释这些概念，判断执行时机、状态归属、异常传播和资源释放边界，并在阅读 AI SDK、后端框架或通用 Python 应用时理解相应的代码结构。

本文建立在 [PY-01《Python 语言基础》](01-python-fundamentals.md) 的函数、作用域、容器及异常处理和 [PY-02《对象模型与类型系统》](../04-backend/02-objects-and-typing.md) 的对象协议、类型系统之上，不重复这些基础内容。线程、进程、协程调度、异步生成器和异步资源管理的完整机制归 [PY-04《Python 并发与异步编程》](04-concurrency.md)，依赖管理与工程打包归 [PY-05《Python 项目工程化》](05-python-engineering.md)，Web 流式响应归 [BE-07《流式响应与实时通信》](../04-backend/07-streaming-apis.md)，日志系统与可观测性归工程化相关教程。

## 2. 迭代器与迭代协议

### 2.1 可迭代对象与迭代器

Python 将数据的具体存储方式和逐项访问方式分离。调用方不需要知道数据来自列表、文本文件还是自定义数据源，只需使用统一的迭代协议。

可迭代对象（Iterable）是能够通过 `iter(obj)` 获得迭代器的对象。迭代器（Iterator）保存当前遍历状态，调用 `next(iterator)` 获得下一项。

```python
values = [10, 20, 30]
cursor = iter(values)

print(next(cursor))  # 10
print(next(cursor))  # 20
print(next(cursor))  # 30
print(next(cursor, "end"))  # end
```

列表是可迭代对象，但不是它自身的迭代器；调用 `iter(values)` 通常得到新的列表迭代器。迭代器本身也是可迭代对象，符合协议的迭代器调用 `iter(cursor)` 应返回自身。

| 对象 | 能否用于 for | 是否记录当前消费位置 | 是否通常可重新遍历 |
| --- | --- | --- | --- |
| list、tuple、range | 可以 | 容器本身不记录某次迭代的位置 | 可以创建新迭代器 |
| 普通迭代器 | 可以 | 是 | 通常不可以，耗尽后不能自动重置 |
| 生成器对象 | 可以 | 是 | 不可以，需重新调用生成器函数创建新对象 |
| 已打开的文本文件对象 | 可以 | 是，涉及文件流位置 | 不会自动重置；可否 seek 取决于流 |

这里的“通常”是重要限定：某些自定义可迭代对象可能始终返回同一个迭代器，不能只因为一个对象满足 Iterable 契约就假定它支持重复遍历。

### 2.2 迭代协议与 StopIteration

普通迭代器实现两个特殊方法：

- `__iter__()`：返回迭代器自身。
- `__next__()`：返回下一项，没有下一项时抛出 `StopIteration`。

符合协议的迭代器在耗尽后应继续报告耗尽，而不是在后续调用中自行重新开始。

```python
class CountIterator:
    def __init__(self, stop: int) -> None:
        self.current = 0
        self.stop = stop

    def __iter__(self):
        return self

    def __next__(self) -> int:
        if self.current >= self.stop:
            raise StopIteration
        value = self.current
        self.current += 1
        return value

print(list(CountIterator(3)))  # [0, 1, 2]
```

这里的 `StopIteration` 是迭代结束信号，并不代表业务失败。`ValueError`、`OSError` 等其他异常则仍然需要按普通异常机制处理。

内置 `iter(obj)` 优先依赖迭代协议，也支持某些通过整数索引 `__getitem__()` 实现的旧式序列协议。因此，`isinstance(obj, collections.abc.Iterable)` 并不必然识别所有能被 `iter(obj)` 遍历的对象。应根据实际接口契约选择检查方式，而不要将 ABC 检查当作所有运行时行为的证明。

### 2.3 for 循环的运行原理

下列两段代码在简单遍历的意义上等价：

```python
for item in [10, 20, 30]:
    print(item)
```

```python
iterator = iter([10, 20, 30])

while True:
    try:
        item = next(iterator)
    except StopIteration:
        break
    print(item)
```

关键点在于：只有获取下一项的操作被捕获 `StopIteration`，循环体自身的异常不会被误认为正常迭代结束。这段代码是用于理解机制的近似展开，不是 Python 解释器内部实现。

`for` 不负责为任意迭代器调用 `close()`。如果循环通过 `break` 提前停止，迭代器可能仍处于未耗尽状态，尤其需要关注背后是否持有外部资源。

### 2.4 重复遍历与独立迭代状态

可重复遍历的数据结构可以在每次 `__iter__()` 调用时创建新的迭代器：

```python
class NumberRange:
    def __init__(self, stop: int) -> None:
        self.stop = stop

    def __iter__(self):
        return iter(range(self.stop))

numbers = NumberRange(3)
print(list(numbers))  # [0, 1, 2]
print(list(numbers))  # [0, 1, 2]
```

相比之下：

```python
cursor = iter([1, 2, 3])
print(list(cursor))  # [1, 2, 3]
print(list(cursor))  # []
```

工程中常见的错误是先遍历模型事件流打印日志，再将同一个迭代器交给下游消费者。第一次遍历可能已将全部数据消费完毕。需要多次读取时，应选择重新创建数据流、显式缓存、保存有限中间结果等方案，并考虑数据量和资源代价。

### 2.5 哨兵迭代器与分块读取

内置 `iter(callable, sentinel)` 可以不断调用一个无参数可调用对象，直到返回值与哨兵相等。

```python
from io import BytesIO

with BytesIO(b"abcdefgh") as source:
    chunks = list(iter(lambda: source.read(3), b""))
    print(chunks)  # [b'abc', b'def', b'gh']
```

对于真实二进制文件，`b""` 通常表示已经读到文件末尾。分块读取可以减少一次性加载整个文件的需求。这里使用 `BytesIO` 模拟数据源，不依赖实际文件；示例调用 `list()` 是为了展示结果，真实大文件处理中应逐块消费而不是重新全部收集。

哨兵值必须与正常业务数据明确区分。如果普通数据也可能等于哨兵，遍历就可能提前结束。

## 3. 生成器与惰性计算

### 3.1 生成器函数和生成器对象

在普通函数体中使用 `yield` 可以定义生成器函数（Generator Function）。调用它会返回生成器对象，而不会立即执行普通函数体中的语句。随后通过迭代驱动函数向前执行。

```python
def stream_values():
    print("start")
    yield 10
    print("resume")
    yield 20
    print("finish")

stream = stream_values()  # 尚未执行函数体
print(next(stream))       # start，然后输出 10
print(next(stream))       # resume，然后输出 20
print(next(stream, None)) # finish，然后输出 None
```

生成器函数不是生成器对象。前者可以重复调用以创建新的生成器；后者是一次性的迭代器，携带自身的执行状态。

执行到 `yield` 时，生成器将一个值交给调用方并暂停；恢复执行时可以继续使用此前的局部变量、执行位置及相关异常处理状态。这一能力使生成器可以用顺序代码表达逐步产生数据的过程，而无需手动维护复杂的迭代器状态机。

### 3.2 生成器的状态与生命周期

Python 的 `inspect.getgeneratorstate()` 可以观察普通生成器的几个生命周期状态：

| 状态 | 含义 |
| --- | --- |
| GEN_CREATED | 已创建，尚未开始执行函数体 |
| GEN_RUNNING | 正在执行 |
| GEN_SUSPENDED | 已在 yield 处暂停 |
| GEN_CLOSED | 执行已经结束，不能再次恢复 |

![图 1 普通生成器的创建、执行、暂停与结束状态](assets/03-advanced-python/01-generator-lifecycle.svg)

*图 1　普通生成器的典型状态迁移。每次 yield 将控制权交回调用方，随后由下一次迭代操作恢复；return、自然结束或未处理异常可使生成器关闭。尚未运行的生成器可以直接关闭，暂停的生成器也可以通过 close 请求退出。图中未展开可捕获异常和 yield from 委托的所有细节。*

```python
from inspect import getgeneratorstate

def numbers():
    yield 1
    yield 2

g = numbers()
print(getgeneratorstate(g))  # GEN_CREATED
print(next(g))               # 1
print(getgeneratorstate(g))  # GEN_SUSPENDED
g.close()
print(getgeneratorstate(g))  # GEN_CLOSED
```

生成器暂停并不意味着它在后台执行；普通生成器只有在调用方驱动时才继续运行。它本身不提供线程、并行计算或异步 I/O 调度。生成器运行期间再次进入同一生成器会引发错误；不要将一个普通生成器视为可以任意并发消费的共享数据源。

### 3.3 return、异常与正常结束

普通生成器可以通过执行到函数末尾或 `return` 结束。带值的 `return value` 会将值放入终止迭代的 `StopIteration.value` 中，而不是额外产生一个数据项。

```python
def stream():
    yield "chunk"
    return "done"

g = stream()
print(next(g))  # chunk

try:
    next(g)
except StopIteration as exc:
    print(exc.value)  # done
```

普通 `for` 不会将这个返回值作为元素交给循环体。如果业务流需要发送显式结束事件，应按照事件契约产出对应数据，而不是假定生成器的返回值会被 for 自动消费。

不要在生成器函数中直接使用 `raise StopIteration` 作为正常结束方式。PEP 479 规定，从生成器执行内部意外逃逸的 StopIteration 会转换为 RuntimeError；该行为自 Python 3.7 起全面生效。正常结束应使用 `return`，或通过正常循环耗尽输入。

### 3.4 next、send、throw 与 close

生成器对象除了普通迭代协议，还提供额外的控制方法。

| 方法 | 主要行为 |
| --- | --- |
| `next(g)` | 开始或继续执行，获取下一次 yield 的值 |
| `g.send(value)` | 恢复暂停的生成器，并让当前 yield 表达式取得传入值 |
| `g.throw(exc)` | 向生成器当前执行位置注入异常，允许内部处理或传播 |
| `g.close()` | 对暂停的生成器注入 GeneratorExit，要求它结束并进行必要清理 |

```python
def echo():
    received = yield "ready"
    yield f"received: {received}"

g = echo()
print(next(g))        # ready
print(g.send("hello")) # received: hello
g.close()
```

刚创建的生成器尚未执行到 yield 表达式，因此不能直接发送非 None 值；可以先使用 `next(g)` 或 `g.send(None)` 启动。`yield` 既可以向外产生值，也可以在恢复时接收传入值。

`throw()` 可将异常引入生成器内部，如果内部捕获并继续 yield，则调用方仍可得到新值。如果异常没有被处理，则生成器退出并传播异常。旧的多参数 throw 形式自 3.12 起弃用，通常使用单个异常实例。

`close()` 不等同于强制销毁对象。对暂停生成器，它请求通过 GeneratorExit 结束；若生成器收到 GeneratorExit 后仍然产出值，通常引发 RuntimeError。其他清理异常也可能传播。对尚未开始的生成器，关闭它不会运行原本尚未进入的函数体。自 Python 3.13 起，如果生成器在 close 过程中正常返回一个值，close 可以返回该值；不应在兼容旧版本的业务代码中依赖这一行为。

通常的流式数据处理只需要 for、next 和明确的关闭边界。send 和 throw 主要用于理解高级控制流，不必在普通业务生成器中主动引入双向状态协议。

### 3.5 yield from 与委托

`yield from` 将生成器的部分迭代职责委托给另一个可迭代对象。

```python
def document_ids():
    yield from ["d1", "d2"]
    yield from ("d3", "d4")

print(list(document_ids()))  # ['d1', 'd2', 'd3', 'd4']
```

对于普通逐项输出，它类似于：

```python
def document_ids():
    for item in ["d1", "d2"]:
        yield item
    for item in ("d3", "d4"):
        yield item
```

但 `yield from` 还定义了更完整的生成器委托协议，可以按子迭代器支持的能力转发 send、throw、close 等操作，并获得子生成器的返回值。

```python
def child():
    yield "item"
    return 1

def parent():
    count = yield from child()
    yield f"count={count}"

print(list(parent()))  # ['item', 'count=1']
```

因此不能把所有 yield from 语义简单等同于普通 for 循环。对于逐层转发模型事件、组合多个数据源等同步迭代场景，yield from 能表达明确的委托关系。

### 3.6 生成器表达式

列表推导式立即创建列表，生成器表达式通常按需计算元素。

```python
values = [1, 2, 3]

eager = [x * x for x in values]
lazy = (x * x for x in values)

print(eager)       # [1, 4, 9]
print(next(lazy))  # 1
print(list(lazy))  # [4, 9]
```

生成器表达式创建时，最左侧 for 的可迭代对象表达式会立即求值并创建迭代器；后续过滤条件、元素表达式及其他循环通常在消费时才执行。因此惰性不是所有表达式都延迟到未来。

```python
factor = 2
values = [1, 2]
results = (x * factor for x in values)

factor = 10
print(list(results))  # [10, 20]
```

这里元素计算在消费时读取 factor 的当前绑定，而不是在生成器表达式创建时保存数值 2。涉及可变状态、文件、时钟、配置或外部服务时，延迟执行会改变错误和副作用出现的时间。

### 3.7 立即求值与惰性求值的取舍

| 维度 | 立即构造列表等容器 | 生成器或惰性迭代管道 |
| --- | --- | --- |
| 计算时机 | 通常在构造时完成 | 随消费逐步执行 |
| 中间结果 | 保留已构造的全部元素 | 通常只保留当前状态和必要缓冲 |
| 重复读取 | 通常方便 | 一次性迭代器需要重建或缓存 |
| 长度与索引 | 列表支持 | 普通生成器不直接支持 |
| 提前终止 | 先构造的数据可能已经全部计算 | 可以不处理未被请求的后续数据 |
| 异常出现时机 | 多在构造过程中 | 可能在任意消费位置出现 |

假设数据源能够逐条读取，每条记录的处理只需要有限工作状态，并且消费者不保存全部结果，那么惰性流水线可以避免构造与记录总数同规模的中间列表。

但生成器并不保证整个程序恒定内存。生成器自身可能持有大型对象、缓存大量结果，或者上游 SDK 已经预先加载所有数据。如果最终执行 `list(generator)`、排序或全量聚合，仍可能需要与数据量相关的额外内存。

选择方式时应考虑输入规模、是否需要随机访问、是否可重复读取、错误出现时机以及外部资源寿命，而不应简单认为生成器始终更快、更节省资源。

## 4. 惰性迭代工具与数据流水线

### 4.1 内置迭代工具

| 工具 | 作用 | 注意事项 |
| --- | --- | --- |
| `enumerate(iterable, start=0)` | 同时获取计数与元素 | 返回迭代器 |
| `zip(a, b)` | 按位置配对消费多个数据源 | 默认最短输入结束时停止 |
| `map(func, iterable)` | 延迟应用映射函数 | 函数异常可能在消费时出现 |
| `filter(func, iterable)` | 延迟过滤元素 | 依赖谓词真值 |
| `any(iterable)` | 是否存在真值元素 | 可提前终止并部分消费输入 |
| `all(iterable)` | 是否所有元素为真 | 遇假值即可停止 |
| `sorted(iterable)` | 消费输入并返回排序列表 | 不是惰性排序 |
| `sum(iterable)` | 聚合数值 | 通常会消费全部有限输入 |

```python
checks = iter([False, True, False])
print(any(checks))  # True
print(list(checks)) # [False]
```

any 只消费到第一个真值；剩余数据仍可被读取。因此，即使没有调用 list，某些聚合和判断操作也会改变迭代器的消费状态。

### 4.2 itertools

`itertools` 提供可组合的迭代工具，用于构造连续、分组、切片及批处理等数据流。

| 工具 | 常见用途 | 关键边界 |
| --- | --- | --- |
| chain / chain.from_iterable | 顺序连接多个数据源 | 不必预先合并成大列表 |
| islice | 截取迭代器的一段元素 | 会推进底层迭代器，不支持任意负索引切片 |
| batched | 按固定大小输出元组批次 | 默认允许最后一批不足 |
| count、repeat | 生成计数或重复元素 | 可以产生无限流，消费方必须限制范围 |
| groupby | 按连续相同键分组 | 并非自动完成 SQL 式全局分组 |
| tee | 从一个输入创建多个逻辑迭代器 | 消费进度差可能导致内部缓存增长 |

```python
from itertools import batched, chain

ids = chain(["d1", "d2"], ["d3", "d4", "d5"])
print(list(batched(ids, 2)))
# [('d1', 'd2'), ('d3', 'd4'), ('d5',)]
```

`batched()` 自 Python 3.12 起提供，3.13 增加 `strict` 参数。严格模式要求最后一个批次也具有指定长度。在 AI 文档入库、Embedding 批处理、批量数据校验等场景中，这类机制可表达批次大小与输入边界；真实模型 API 的批量和限流规则不由 itertools 决定。

### 4.3 groupby 与 tee 的常见误区

```python
from itertools import groupby

records = ["A", "A", "B", "A"]

groups = [(key, list(items)) for key, items in groupby(records)]
print(groups)  # [('A', ['A', 'A']), ('B', ['B']), ('A', ['A'])]
```

`groupby` 按连续相同键分组；最后一个 A 不会被自动合并到第一个 A。其分组迭代器共享底层数据源，如果需要保留某组内容，应在推进到下一组之前消费或保存它。若需要按键全局分组，可以根据数据规模选择排序后分组、字典聚合或数据库查询等方式。

`tee` 也不是免费复制数据流。当一个派生迭代器远远领先于另一个时，为使落后者获得相同元素，内部可能需要保存大量尚未被它消费的数据。因此不适合无界地复制高速输入到明显不同速率的消费者，也不应把它当作线程安全的多消费者队列。

### 4.4 Iterable、Iterator 与 Generator 的类型契约

PY-02 已介绍类型注解与结构化接口。对于迭代型数据，应按实际接口需求选择抽象类型。

```python
from collections.abc import Iterable, Iterator

def normalized(lines: Iterable[str]) -> Iterator[str]:
    for line in lines:
        text = line.strip()
        if text:
            yield text

print(list(normalized([" hello ", "", " world "])))
# ['hello', 'world']
```

`Iterable[str]` 表达可逐项遍历的输入；`Iterator[str]` 表达具有消费位置、可继续获取下一项的输出。如果接口要求索引或长度，应考虑 `Sequence[T]` 等更符合所需能力的抽象。

对于需要暴露生成器双向控制语义的接口，可以使用 `collections.abc.Generator[YieldType, SendType, ReturnType]`。三个类型参数依次描述 yield 值、send 输入和最终 return 值。

```python
from collections.abc import Generator

def simple_stream() -> Generator[str, None, None]:
    yield "a"
    yield "b"
```

当消费者只需要遍历时，使用 Iterator 往往比暴露 Generator 更简洁；如果调用方承担关闭资源流的责任，则需要同时通过明确的接口或上下文管理器表达关闭契约。

## 5. 闭包与高阶函数

### 5.1 从函数对象到高阶函数

Python 函数可以作为参数、返回值和容器元素。接收其他函数或返回函数的函数称为高阶函数（Higher-order Function）。

```python
from collections.abc import Callable

def transform(value: int, func: Callable[[int], int]) -> int:
    return func(value)

def double(value: int) -> int:
    return value * 2

print(transform(3, double))  # 6
```

这种机制可以将通用处理流程与具体行为分离。例如排序键、数据过滤规则、事件回调及工具处理器都可以由函数表达，而不一定需要创建大量类。

### 5.2 什么是闭包

闭包（Closure）指函数对象与其访问的外层非全局变量绑定之间的关联。即使外层函数已经返回，内部函数仍可能通过闭包继续访问相关变量。

```python
from collections.abc import Callable

def make_threshold(threshold: float) -> Callable[[float], bool]:
    def exceeds(value: float) -> bool:
        return value >= threshold

    return exceeds

is_warning = make_threshold(70.0)
is_critical = make_threshold(90.0)

print(is_warning(80))   # True
print(is_critical(80))  # False
```

每次调用 `make_threshold` 都形成各自的函数作用域与闭包环境。返回的函数携带阈值绑定，因此不需要调用方每次重复提供阈值。

这里的 threshold 是内部函数的自由变量（Free Variable）。从实现暴露的对象接口来看，函数的 `__closure__` 可以包含保存闭包绑定的单元，`__code__.co_freevars` 可提供自由变量名称。业务代码通常不需要直接操作这些对象；重要的是理解函数返回之后相关状态为何仍然可用。

闭包保存的是对变量绑定的访问能力，而不是简单地对每个外层值进行深复制。多个闭包可以共享同一个外层绑定，绑定所指向的对象也可能是可变对象。

### 5.3 nonlocal 与闭包状态

```python
def make_counter():
    count = 0

    def increment():
        nonlocal count
        count += 1
        return count

    return increment

first = make_counter()
second = make_counter()

print(first())   # 1
print(first())   # 2
print(second())  # 1
```

`nonlocal` 让内部函数可以重新绑定外层函数中的 count。它与 PY-01 讲解的名称解析机制一致，但这里还体现了外层函数结束后绑定的持续存在。

若外层绑定的是可变列表，内部函数调用 append 等方法修改对象内容通常不需要 nonlocal；只有重新绑定该名称时才需要相应声明。

闭包适合轻量状态、函数工厂和策略配置；当状态较多、需要多个关联方法、显式关闭资源或方便观察和测试时，类可能更容易维护。闭包的独立性也不能自动保证线程安全。

### 5.4 延迟绑定陷阱

```python
def make_handlers():
    handlers = []
    for name in ["search", "summarize", "classify"]:
        handlers.append(lambda: name)
    return handlers

print([handler() for handler in make_handlers()])
# ['classify', 'classify', 'classify']
```

循环中的 lambda 访问的是同一个外层变量绑定，真正执行时循环已经结束，name 最终绑定到 classify。

一种修正是使用默认参数在定义时取得当前值：

```python
def make_handlers():
    return [
        lambda name=name: name
        for name in ["search", "summarize", "classify"]
    ]

print([handler() for handler in make_handlers()])
# ['search', 'summarize', 'classify']
```

这里默认值保存的是当时的对象引用，不是深复制。如果 name 是可变对象，后续原地修改仍可能被观察到。另一种清晰的方案是使用函数工厂，每次调用为当前配置建立独立绑定。

这一问题常见于动态注册工具、事件回调、任务函数及循环中生成的规则。发现多个处理器都表现为最后一个循环元素时，应优先检查是否存在延迟绑定。

### 5.5 partial 与显式参数绑定

`functools.partial` 可以预先绑定一部分函数参数，创建新的可调用对象。

```python
from functools import partial

def exceeds(value: float, *, threshold: float) -> bool:
    return value >= threshold

is_warning = partial(exceeds, threshold=70.0)
print(is_warning(75.0))  # True
```

partial 适合已有通用函数只需固定部分调用参数的场景。闭包则更适合需要自定义逻辑、计算过程或共享局部状态的场景。partial 保存参数对象，也不会自动深复制可变输入。

## 6. 装饰器与行为组合

### 6.1 装饰器是什么

装饰器（Decorator）在定义函数或类时接收原对象，并将返回对象绑定到原名称。常见的函数装饰器通过返回包装函数，在不修改原函数核心逻辑的情况下增加前置处理、后置处理或注册等行为。

```python
def trace(func):
    def wrapper(*args, **kwargs):
        print("before")
        result = func(*args, **kwargs)
        print("after")
        return result

    return wrapper

@trace
def add(a, b):
    return a + b

print(add(2, 3))
# before
# after
# 5
```

此处 `@trace` 的含义近似于定义原函数后执行 `add = trace(add)`。需要注意，装饰语法不会先临时将未装饰的原函数绑定到 add；近似展开仅用于理解对象替换机制。

装饰器可以返回包装函数、原函数、可调用对象等，并不一定在每次调用时执行额外逻辑。例如某些注册型装饰器只在函数定义期间登记对象，然后返回原函数。

### 6.2 定义期与调用期

装饰器涉及两个重要时机：

| 阶段 | 发生的事情 |
| --- | --- |
| 函数定义期 | 计算装饰器表达式、创建原函数对象、应用装饰器并绑定返回结果 |
| 函数调用期 | 调用当前名称绑定的对象；若该对象是 wrapper，则执行包装逻辑和可能的原函数调用 |

```python
def announce(func):
    print("decorate")

    def wrapper():
        print("call")
        return func()

    return wrapper

@announce
def run():
    return "done"

print(run())
print(run())
# decorate
# call
# done
# call
# done
```

如果某个模块的顶层函数使用装饰器，首次正常导入模块时通常就会执行装饰器应用逻辑。因此不应把收费模型调用、不可逆操作等错误放入装饰器的定义期，除非这确实是经过设计的行为。

### 6.3 functools.wraps 与元数据保留

简单 wrapper 会丢失或替换原函数的名称、文档字符串和部分元数据。对于依赖函数签名、注解或文档的框架，这可能影响函数识别及接口描述。

```python
from functools import wraps

def traced(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        print(f"calling {func.__name__}")
        return func(*args, **kwargs)

    return wrapper

@traced
def search(query: str) -> str:
    """Return a demonstration result."""
    return query.upper()

print(search.__name__)  # search
print(search("motor"))  # calling search，然后输出 MOTOR
```

`functools.wraps` 基于 update_wrapper 复制约定的函数元数据，并设置 `__wrapped__` 指向被包装对象。`inspect.signature()` 等工具通常能够利用包装链获取相应的签名信息。

但是 wraps 不会自动保证包装函数的运行时行为与原函数完全一致，也不能使所有静态类型工具自动理解任意签名变化。需要同时考虑实际参数转发、返回值、异常语义及静态类型关系。

### 6.4 带参数的装饰器

带参数的装饰器常由装饰器工厂、真正的装饰器与 wrapper 三层函数构成。

```python
from functools import wraps

def tagged(label: str):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            print(f"[{label}]")
            return func(*args, **kwargs)

        return wrapper

    return decorator

@tagged("retrieval")
def load(doc_id: str) -> str:
    return f"document {doc_id}"

print(load("d1"))
# [retrieval]
# document d1
```

`tagged("retrieval")` 在定义期返回一个装饰器；装饰器接收原函数；wrapper 在调用期运行，并通过闭包访问 label 与 func。

当配置参数较多时，应明确区分装饰器配置参数与业务函数调用参数。不要让参数层次模糊，或在定义期直接执行原业务操作。

### 6.5 多个装饰器的应用顺序

```python
from functools import wraps

def named(label):
    def decorate(func):
        @wraps(func)
        def wrapper():
            print(f"{label}: enter")
            result = func()
            print(f"{label}: exit")
            return result
        return wrapper
    return decorate

@named("outer")
@named("inner")
def work():
    print("work")

work()
# outer: enter
# inner: enter
# work
# inner: exit
# outer: exit
```

多个装饰器表达式按照定义中的出现顺序计算，但实际应用从最靠近原函数的装饰器开始。上例的组合关系近似于 `work = named("outer")(named("inner")(work))`，调用时先进入外层 wrapper，再进入内层 wrapper。

装饰器顺序可能改变行为。例如权限检查、日志记录、缓存与错误转换的组合顺序会影响哪些调用被记录、是否会执行检查，以及缓存结果是否被正确隔离。不能仅根据装饰器名称假定其任意排序都等价。

### 6.6 ParamSpec：保留包装函数的静态签名

使用 `Callable[..., R]` 可以描述一般可调用对象，但不能充分保留原函数参数列表中的类型关系。Python 3.10 引入 ParamSpec，使装饰器能表达“输入函数与输出函数具有相同参数列表”的静态契约。

```python
from collections.abc import Callable
from functools import wraps
from typing import ParamSpec, TypeVar

P = ParamSpec("P")
R = TypeVar("R")

def traced(func: Callable[P, R]) -> Callable[P, R]:
    @wraps(func)
    def wrapper(*args: P.args, **kwargs: P.kwargs) -> R:
        print("calling wrapped function")
        return func(*args, **kwargs)
    return wrapper

@traced
def answer(query: str, *, limit: int = 5) -> str:
    return f"{query}: {limit}"

print(answer("motor", limit=2))
```

ParamSpec 约束的是静态调用签名，不是运行时输入验证；wraps 主要负责包装元数据。两者的职责互补。

如果装饰器允许任意满足 Callable 契约的对象，不能假定所有对象都具有 `__name__`。示例使用固定日志文本；需要记录名称时可根据对象实际接口安全获取名称。静态检查器对装饰器、可调用协议及签名推断的具体支持可能因版本和配置而异。

### 6.7 异常与资源清理

如果希望无论原函数成功还是失败，都进行耗时统计或清理，应使用 finally 等合适机制，而不是把清理逻辑简单写在 return 之前。

```python
from functools import wraps
from time import perf_counter

def timed(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        started = perf_counter()
        try:
            return func(*args, **kwargs)
        finally:
            elapsed = perf_counter() - started
            print(f"elapsed={elapsed:.6f}s")
    return wrapper
```

`perf_counter()` 适合测量经过时间。这里未给出实际耗时结果，因为具体值取决于执行环境。真实应用中应避免统计或日志异常覆盖原业务异常，并避免打印敏感参数与模型输入。

如果被装饰函数返回生成器，普通同步 wrapper 中的计时可能只测量生成器对象的创建，而不是整个消费过程；如果返回协程对象，也不能简单认为函数已经完成。需要根据实际执行模型包装迭代消费过程或异步执行过程，而不是直接复用普通同步装饰器。异步机制详见 PY-04。

### 6.8 常用装饰器及缓存边界

| 装饰器 | 主要用途 | 工程注意事项 |
| --- | --- | --- |
| `property` | 管理属性读取及修改 | 对象协议见 PY-02 |
| `classmethod` / `staticmethod` | 改变类中函数的绑定方式 | 方法机制见 PY-02 |
| `dataclass` | 生成数据类相关方法 | 字段及对象设计见 PY-02 |
| `functools.lru_cache` | 缓存有限数量的函数调用结果 | 参数需要可哈希，明确结果更新及失效 |
| `functools.cache` | 无界函数结果缓存（3.9 起） | 长期进程中可能持续增长 |
| `contextlib.contextmanager` | 将生成器包装为上下文管理器 | 见下一节 |

```python
from functools import lru_cache

@lru_cache(maxsize=128)
def normalize_code(raw: str) -> str:
    return raw.strip().upper()

print(normalize_code(" m01 "))  # M01
print(normalize_code(" m01 "))  # M01
print(normalize_code.cache_info().hits)  # 1
```

缓存适合输入输出关系稳定的计算。缓存会持有参数和结果的引用，返回可变对象时调用者可能修改后续调用共享的结果。不要直接缓存有副作用的工具执行、一次性生成器对象或需要每次获取最新结果的请求。

函数级缓存也不等于业务级 Redis 缓存，不提供跨进程共享、分布式一致性、租户隔离或通用 TTL 策略；应根据实际业务边界设计。即使某个缓存实现保证内部结构在多线程使用中保持一致，也不意味着同一个缺失键的计算必然只执行一次。

## 7. 上下文管理器与资源生命周期

### 7.1 为什么需要显式资源管理

Python 的自动内存管理主要解决对象内存的回收问题，但许多对象关联的外部资源有独立生命周期，例如文件句柄、套接字、临时目录、数据库连接及锁。

资源什么时候不再使用，和对象什么时候失去最后一个引用，不是同一个问题。不同 Python 实现的回收时机也不一定相同。因此，不应依赖垃圾回收、引用计数或 `__del__` 自动及时完成关键资源释放。

一个典型资源使用过程包含：

- 获取资源或进入特定状态。
- 在限定范围内使用资源。
- 无论正常退出还是出现异常，都执行释放或恢复操作。
- 按契约处理清理错误，保留必要的异常信息。

### 7.2 try/finally 与 with

```python
from io import StringIO

stream = StringIO("hello")
try:
    print(stream.read())
finally:
    stream.close()

print(stream.closed)  # True
```

对于支持上下文管理协议的对象，可以使用 with 将进入和退出的逻辑封装起来：

```python
from io import StringIO

with StringIO("hello") as stream:
    print(stream.read())

print(stream.closed)  # True
```

with 的意义不只是减少代码，而是让资源管理成为可复用、具有明确边界的协议。StringIO 是内存中的文本流，这里用它演示与普通文件类似的关闭语义。

### 7.3 上下文管理协议

上下文管理器通常实现 `__enter__()` 和 `__exit__()`：

| 方法 | 职责 |
| --- | --- |
| `__enter__(self)` | 进入上下文、建立必要状态并返回供 as 绑定的值 |
| `__exit__(self, exc_type, exc_value, traceback)` | 退出上下文、释放或恢复状态，并决定是否抑制异常 |

```python
from io import StringIO

class ManagedText:
    def __init__(self, text: str) -> None:
        self.text = text
        self.stream = None

    def __enter__(self) -> StringIO:
        self.stream = StringIO(self.text)
        return self.stream

    def __exit__(self, exc_type, exc_value, traceback):
        if self.stream is not None:
            self.stream.close()
        return False

with ManagedText("motor") as stream:
    print(stream.read())

print(stream.closed)  # True
```

`as stream` 绑定的是 enter 返回值，不一定是上下文管理器自身。这个示例是单次进入的教学对象，不应将同一个实例嵌套进入或并发复用。

如果 enter 成功返回，with 负责在退出代码块时调用对应 exit，包括正常完成、return、break、continue 和异常等控制流；连 as 目标绑定期间出现的异常也在退出处理范围内。

如果 enter 自身失败，with 不会为该次未成功进入的管理器调用 exit。因此，复杂资源获取过程需要在 enter 内妥善处理部分成功之后发生的错误，例如在多项资源建立过程中使用局部 try/finally 或 ExitStack。

进程被强制结束、系统崩溃等情况不受普通语言级清理保证覆盖。外部系统还可能需要租约、超时或其他独立恢复机制。

### 7.4 异常传播与抑制

正常退出时，exit 收到三个 None；代码块因异常退出时，exit 收到异常类型、异常对象和 traceback。

若退出原因是异常且 exit 返回真值，原异常可被抑制，执行继续到 with 之后；若返回假值（包括 None），原异常通常继续传播。正常退出时，exit 的返回值不决定是否执行后续正常控制流。

```python
class ObserveError:
    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_value, traceback):
        if exc_type is not None:
            print(exc_type.__name__)
        return False

try:
    with ObserveError():
        raise ValueError("invalid input")
except ValueError:
    print("handled outside")
# ValueError
# handled outside
```

不要为了让程序继续运行而让所有 exit 都返回 True。这样可能吞掉本应上报的业务失败。只有当异常符合预期且管理器确实能够妥善处理时，才有理由抑制它。

若清理过程自身抛出异常，它可能改变最终向外传播的异常；应区分原始业务失败和清理失败，利用 Python 的异常链保留原因。普通文件关闭也可能因缓冲数据写入失败而抛出异常，不能一概忽略。

### 7.5 多个上下文的进入与退出顺序

```python
from contextlib import contextmanager

@contextmanager
def named_resource(name):
    print(f"enter {name}")
    try:
        yield name
    finally:
        print(f"exit {name}")

with named_resource("A") as a, named_resource("B") as b:
    print(f"use {a} and {b}")
# enter A
# enter B
# use A and B
# exit B
# exit A
```

多个管理器等价于按顺序嵌套 with：先进入 A，再进入 B，退出时先 B 后 A。即使后续管理器进入失败，先前成功进入的管理器仍有机会执行退出处理。

嵌套顺序尤其重要：如果 B 依赖 A 存在，就应该在 B 清理完成之后再释放 A。退出过程中的异常抑制或新异常还可能改变外层管理器接收到的异常状态。

### 7.6 contextmanager：由生成器构造上下文

`contextlib.contextmanager` 允许用生成器函数组织进入、使用与退出阶段，无需为简单场景单独定义管理器类。

```python
from collections.abc import Iterator
from contextlib import contextmanager
from io import StringIO

@contextmanager
def managed_text(text: str) -> Iterator[StringIO]:
    stream = StringIO(text)
    try:
        yield stream
    finally:
        stream.close()

with managed_text("hello") as stream:
    print(stream.read())

print(stream.closed)  # True
```

contextmanager 要求底层生成器在正常进入时恰好 yield 一次。yield 之前的部分用于进入；yield 暂停时执行 with 主体；退出时恢复生成器，运行剩余逻辑。with 主体抛出的异常会被重新引入生成器的 yield 位置，从而允许 try/except/finally 按相应语义处理。

如果只为记录异常而捕获它，通常应重新抛出；如果捕获后正常结束，可能导致该异常被上下文管理器抑制。生成器未 yield 就退出，或在退出时又 yield 一次，都会违反 contextmanager 契约。

调用 `managed_text(...)` 获得一次性的管理器实例；需要再次进入时应重新调用工厂。并不是任意上下文管理器都支持多次进入、嵌套进入或并发复用。

### 7.7 contextlib 的其他工具

| 工具 | 主要用途 | 注意事项 |
| --- | --- | --- |
| `closing(obj)` | 在退出时调用 obj.close() | 适合有 close 方法但没有上下文管理协议的对象 |
| `nullcontext(value)` | 提供不执行额外清理的占位上下文 | 不会自动关闭传入资源 |
| `suppress(*exceptions)` | 有意忽略指定异常 | 仅用于明确可忽略的失败 |
| `ExitStack` | 动态注册多个管理器与清理动作 | 后进先出，适合数量在运行时确定的资源 |
| `ContextDecorator` | 让符合要求的管理器也可作为装饰器 | 需要适合重复调用的生命周期设计 |

```python
from contextlib import ExitStack
from io import StringIO

texts = ["manual A", "manual B"]

with ExitStack() as stack:
    streams = [
        stack.enter_context(StringIO(text))
        for text in texts
    ]
    print([stream.read() for stream in streams])

print(all(stream.closed for stream in streams))  # True
```

ExitStack 记录已经成功进入的管理器和显式注册的清理动作，按逆序执行退出。即使后续资源进入失败，先前已经注册的资源仍可以被清理。它也支持 `callback()` 注册普通清理函数；这类回调不像 exit 方法那样接收异常三元组，因此不能通过其返回值抑制异常。

使用 ExitStack 时，应在成功获取资源后尽早登记清理。ExitStack 本身也需要通过 with 或显式 close 管理，不能依赖它被垃圾回收时自动执行注册回调。

## 8. 生成器与资源管理的组合

### 8.1 生成器暂停时资源可能仍被持有

```python
from io import StringIO
from collections.abc import Iterator

def read_lines() -> Iterator[str]:
    with StringIO("first\nsecond\nthird\n") as stream:
        for line in stream:
            yield line.strip()

lines = read_lines()
print(next(lines))  # first
```

第一次 next 使生成器进入 with，并在第一个 yield 处暂停。此时上下文还未退出，流仍可能处于打开状态。生成器对象被调用方持有，因此不能假定文件或连接会立即关闭。

正常消费至耗尽会使 with 退出；提前停止消费时，应按资源契约显式处理。不能假定普通 for/break 自动关闭生成器。

### 8.2 提前停止与 close

```python
from collections.abc import Generator
from contextlib import closing
from io import StringIO

def read_lines() -> Generator[str, None, None]:
    with StringIO("first\nsecond\nthird\n") as stream:
        for line in stream:
            yield line.strip()

with closing(read_lines()) as lines:
    for line in lines:
        print(line)  # first
        break
```

closing 在上下文退出时调用生成器的 close，使暂停中的生成器按退出协议恢复，with 的清理逻辑得以执行。它适合由当前调用方拥有且确实支持 close 的对象。

如果数据流来自第三方 SDK，应首先查阅它的文档，使用其规定的上下文管理、关闭或取消接口。普通迭代器不一定支持 close；不能对任意 Iterable 直接应用 closing。

### 8.3 谁负责拥有并关闭流

资源接口的设计需要明确所有权（Ownership）。

| 设计方式 | 资源归属与清理责任 |
| --- | --- |
| 函数内部读取并返回完整结果 | 通常由函数获取并关闭资源 |
| 调用方打开流，再传入解析函数 | 通常由调用方负责关闭 |
| 返回持有资源的生成器 | 必须明确消费完毕、提前退出与显式关闭方式 |
| 返回上下文管理器，进入后提供迭代器 | 调用方通过 with 表达资源使用范围 |

推荐优先让资源边界在代码结构中清楚可见。例如调用方可以显式管理源流，将只负责转换数据的惰性函数应用于它：

```python
from collections.abc import Iterable, Iterator
from io import StringIO

def clean_lines(lines: Iterable[str]) -> Iterator[str]:
    for line in lines:
        text = line.strip()
        if text:
            yield text

with StringIO("a\n\nb\n") as source:
    for text in clean_lines(source):
        print(text)
```

clean_lines 不负责打开和关闭调用方的资源，只负责数据变换。若将生成器保存到 with 外部稍后再读取，源流可能已经关闭，因此必须让消费生命周期与源资源的可用范围匹配。

对于 SDK 响应流、数据库游标及临时文件，提前退出、异常处理与所有权边界与正常耗尽同样重要。异步流的取消和异步清理需要异步协议，详见 PY-04，不应直接套用普通生成器的同步关闭语义。

## 9. 常用标准库

标准库是 Python 随解释器及其发行环境提供的一组通用模块。学习重点不是记住所有 API，而是理解常见问题适合使用什么抽象，以及这些工具的行为边界。`collections`、`itertools`、`functools` 和 `contextlib` 已在前面相应机制中使用，本节补充 AI 应用与软件开发常见的标准库工具。

### 9.1 collections：专用容器

| 类型 | 主要用途 |
| --- | --- |
| `deque` | 双端队列、固定容量最近记录 |
| `Counter` | 统计可哈希元素出现次数 |
| `defaultdict` | 在读取缺失键时按工厂创建默认值 |
| `ChainMap` | 将多个映射组合为查找视图 |
| `namedtuple` | 创建具有命名字段的元组类型 |

```python
from collections import Counter, defaultdict, deque

counts = Counter(["ok", "ok", "error"])
print(counts["ok"])  # 2

groups = defaultdict(list)
groups["manual"].append("d1")
print(groups["manual"])  # ['d1']

recent = deque(maxlen=2)
recent.extend(["a", "b", "c"])
print(list(recent))  # ['b', 'c']
```

defaultdict 的默认工厂主要在使用下标读取缺失键时调用，`get()` 不会因此自动创建默认项。deque 达到 maxlen 后继续追加时会淘汰相应另一端元素，因此不适合需要完整保留所有记录的审计数据。

容器底层原理及时间复杂度参见 [CS-05《数据结构》](../01-foundations/05-data-structures.md)。这里不重新推导队列或哈希表实现。

### 9.2 pathlib、io 与 tempfile：文件和临时资源

`pathlib.Path` 将路径操作组织为对象接口，便于拼接路径、检查路径属性与读写文件。路径拼接本身不代表文件存在，也不构成访问权限验证。

```python
from pathlib import Path
from tempfile import TemporaryDirectory

with TemporaryDirectory() as directory:
    path = Path(directory) / "example.txt"
    path.write_text("设备正常\n", encoding="utf-8")

    with path.open("r", encoding="utf-8") as source:
        for line in source:
            print(line.strip())  # 设备正常
```

TemporaryDirectory 会在其上下文正常退出或异常清理时尝试删除目录及相关内容；实际清理仍可能因文件占用、权限等环境因素失败。不应将需要长期保存的结果留在临时目录中。

文本 I/O 处理 str 并负责编码解码；二进制 I/O 处理 bytes 类数据。`StringIO` 与 `BytesIO` 可在内存中模拟文本流和字节流，适合小型数据操作或最小示例，但本身仍在内存中保存数据，不适合无限流。

```python
from io import BytesIO, StringIO

with StringIO("motor") as text_stream:
    print(text_stream.read())  # motor

with BytesIO(b"motor") as binary_stream:
    print(binary_stream.read())  # b'motor'
```

文件路径来自用户或模型时，需要在相应信任边界执行授权及路径限制。仅拼接基目录、检查扩展名或调用 resolve 并不能替代完整的安全设计。

### 9.3 json：数据交换与解析

JSON 是常见的数据交换格式，Python 的 `json` 模块支持 Python 数据与 JSON 文本之间的转换。

| 函数 | 作用 |
| --- | --- |
| `json.loads(text)` | 从 JSON 字符串或受支持的字节输入解析 Python 对象 |
| `json.dumps(obj)` | 将支持的数据对象序列化为 JSON 字符串 |
| `json.load(file)` | 从文件类对象读取并解析 JSON |
| `json.dump(obj, file)` | 将 JSON 写入文本文件类对象 |

```python
import json

record = {"device_id": "M001", "status": "正常", "count": 3}
text = json.dumps(record, ensure_ascii=False, allow_nan=False)
parsed = json.loads(text)

print(parsed["status"])  # 正常
print(parsed["count"])   # 3
```

JSON 的 object、array、string、number、boolean 和 null 通常分别映射为 dict、list、str、数值、bool 与 None。元组等 Python 对象在 JSON 交换中可能失去原有类型信息；自定义类与 datetime 等对象也需要明确转换策略。

Python 的 json 编码器默认允许 NaN 等非标准 JSON 数值表示，`allow_nan=False` 可在序列化时拒绝这些值；解析端如果要求严格互操作，也需要考虑非标准常量及重复键等行为。json.loads 成功只说明文本可以被相应解析器处理，不说明符合业务字段、类型、权限或范围约束。

还应限制不可信 JSON 的大小及处理资源，避免一次性解析过大的输入。外部数据运行时验证归 BE-02；工具调用的结构化输出归 LM-06。

### 9.4 datetime 与 time：业务时间和经过时间

| 需求 | 合适工具 |
| --- | --- |
| 记录一个明确时区的时间点 | `datetime` 配合时区信息 |
| 处理日期与时间差 | `date`、`datetime`、`timedelta` |
| 测量一次函数或模型调用的耗时 | `time.perf_counter()` |
| 计算本地进程中的超时截止值 | `time.monotonic()` |

```python
from datetime import datetime, timezone
from time import perf_counter

timestamp = datetime.now(timezone.utc)
print(timestamp.isoformat())  # 实际运行时的 UTC 时间

start = perf_counter()
result = sum(range(100))
elapsed = perf_counter() - start
print(result)  # 4950
print(elapsed) # 实际运行时耗时
```

带有明确有效时区信息的 datetime 称为 aware datetime；缺少有效时区信息的称为 naive datetime。跨系统记录日志、事件时间与业务数据时，应明确时间基准和时区转换规则，不能用不带时区的本地时间直接代替全局时间点。

monotonic 和 perf_counter 不适合当作现实日期时间；应使用两次读数之间的差来计算经过时间。系统墙钟可能受时间校正影响，不应直接作为所有耗时计算的依据。

### 9.5 logging：基本日志接口

日志（Logging）用于记录程序运行事件。对于长期运行的 AI 应用，日志通常需要表达模块来源、事件严重程度及必要的诊断上下文。

```python
import logging

logger = logging.getLogger(__name__)

def process(doc_id: str) -> None:
    logger.info("processing document %s", doc_id)

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    process("d1")
```

模块通常通过 `getLogger(__name__)` 获取与模块名称相关的日志器，应用入口负责配置日志输出。标准级别包括 DEBUG、INFO、WARNING、ERROR、CRITICAL。实际输出取决于日志级别、处理器与格式设置。

使用日志接口并不意味着必须记录完整请求体、密钥、模型输入或个人信息。应根据诊断需求最小化记录内容。logger.exception 适合在异常处理器内记录当前异常相关信息；避免每一层都重复记录同一个异常。

本节仅介绍语言标准库接口；结构化日志、日志聚合、Tracing 与指标监控由工程化和系统设计相关教程负责。

### 9.6 标准库的选用原则

标准库往往足以解决小规模文件处理、容器操作、参数绑定、资源管理与基础序列化。对复杂数据库、Web 请求、模型 SDK 等问题，仍需选择合适的第三方库。

- 先明确所需语义，再选择模块，而不是仅根据熟悉程度选工具。
- 对外部数据保持显式校验，标准库解析成功不等于业务合法。
- 对资源类对象明确打开、关闭、异常和所有权约定。
- 对版本敏感的 API 明确最低 Python 版本。
- 不将内存工具、局部缓存或普通生成器误认为分布式、异步或持久化基础设施。

## 10. 进阶机制在 AI 应用中的综合理解

### 10.1 惰性文档处理与批次组织

假设文档处理组件已经获得一组文本记录，需要去除空内容，并以固定批次向下游交付。下面的例子不调用模型、不访问数据库，仅展示语言层的数据消费关系。

```python
from collections.abc import Iterable, Iterator
from itertools import batched

def normalize(records: Iterable[str]) -> Iterator[str]:
    for record in records:
        text = record.strip()
        if text:
            yield text

def make_batches(
    records: Iterable[str],
    size: int = 2,
) -> Iterator[tuple[str, ...]]:
    yield from batched(normalize(records), size)

records = [" motor ", "", " bearing ", " inspection "]
for batch in make_batches(records):
    print(batch)
# ('motor', 'bearing')
# ('inspection',)
```

这段代码将数据源、转换规则和批次组织分离：输入不需要固定为列表；normalize 按需转换；batched 按有限批次收集；消费方决定何时继续获取数据。

对真实文档入库而言，分批大小需要与模型上下文限制、API 服务约束、数据库写入方式和失败恢复策略匹配。这里不讲 RAG 的文档切分策略、Embedding 或索引构建，只建立数据流水线所需的 Python 机制。

### 10.2 工具函数包装与行为边界

装饰器适合把计时、诊断等横切行为从工具函数核心逻辑中分离；闭包或 partial 则可用于固定某项工具的轻量配置。

需要特别区分定义期注册与调用期执行。例如注册一个只读查询工具时，可以在定义期保存函数描述，而真正访问业务数据必须在收到合法调用并完成验证之后发生。装饰器是否执行鉴权、是否调用原函数、是否改变返回类型，应由清晰的契约决定，而不是由名称推断。

真实 Agent 工具调用的权限、重试、参数验证和人工审批由 AG-03、AG-07 等相应教程负责。本篇只解释它们可能使用的语言结构，不实现可直接访问生产系统的工具。

### 10.3 流式事件与资源边界

同步生成器可以将按顺序产生的片段交给消费者，但这并不意味着 HTTP 已经实现流式传输，也不保证上游与下游的缓冲、速度或错误语义正确。

例如一个模型响应事件流需要考虑：源流何时建立、消费者何时开始读取、错误发生在哪个阶段、提前停止时谁负责关闭、是否需要保存完整消息，以及结束事件如何表示。生成器、上下文管理器和明确的所有权契约解决的是 Python 语言层的部分问题。

网络通信协议见 [CS-04《Web 通信协议》](../01-foundations/04-web-protocols.md)；服务端流式 API 归 BE-07，协程调度及异步迭代归 PY-04，模型 SDK 的实际事件结构归 LM-04。不要将生成器、协程和 SSE 当作同一个概念。

### 10.4 常见错误与修正思路

| 常见问题 | 原因或改进方向 |
| --- | --- |
| 同一个迭代器第二次遍历为空 | 迭代器已耗尽；重新创建或按需要缓存 |
| 生成器调用后看不到函数体输出 | 函数体尚未被迭代驱动 |
| 认为生成器会自动并行计算 | 普通生成器只在调用方驱动时执行 |
| 在生成器内主动抛出 StopIteration | 使用 return 正常结束，理解 PEP 479 |
| 惰性管道最后转为巨大列表 | 仍会物化全部结果，按实际需求分批消费 |
| groupby 未合并相同类别 | 按相邻键分组，不是全局聚合 |
| 多个循环创建的回调都使用最后一个值 | 闭包延迟绑定；使用函数工厂或默认参数绑定 |
| 装饰后丢失原函数名称 | 使用 wraps 并保留适当的类型契约 |
| 计时装饰器只测得生成器创建时间 | 区分创建、消费与关闭三个阶段 |
| 缓存一次性生成器导致后续结果为空 | 不缓存已消费或将被消费的迭代器对象 |
| break 后文件或连接未及时释放 | 普通 for 不自动关闭数据源，明确资源所有权 |
| 认为 enter 失败后 exit 一定执行 | enter 内部应处理部分获取失败 |
| exit 返回 True 吞掉异常 | 只有明确可以处理的异常才应被抑制 |
| 解析 JSON 后直接执行模型指定操作 | 解析不等于验证或授权，需建立独立安全边界 |

## 11. 知识自检

| 问题 | 参考答案要点 |
| --- | --- |
| Iterable 与 Iterator 有何区别？ | 前者能取得迭代器，后者记录消费状态并实现获取下一项的协议。 |
| for 循环如何知道迭代结束？ | 获取下一项时捕获 StopIteration。 |
| Iterable 是否一定支持多次独立遍历？ | 否，自定义数据源也可能始终返回同一个一次性迭代器。 |
| 调用生成器函数和执行生成器函数体有何区别？ | 调用先创建生成器对象，函数体由迭代或控制方法驱动。 |
| yield 时为什么能保留局部状态？ | 生成器暂停时保留恢复执行所需的状态。 |
| return value 会不会作为 for 的最后一个元素？ | 不会，返回值可通过 StopIteration.value 获取。 |
| send 与 next 有何区别？ | send 可向暂停的 yield 表达式传入值，next 相当于以 None 恢复。 |
| yield from 是否只是普通 for 循环的缩写？ | 不完全是，还定义委托控制和子生成器返回值等语义。 |
| 生成器表达式是否完全延迟求值？ | 否，最左侧可迭代对象及其迭代器的获取在创建时发生。 |
| 生成器是否保证恒定内存？ | 否，取决于源流、生成器状态、缓冲及消费者是否保存结果。 |
| groupby 与 SQL 分组有何重要区别？ | groupby 按相邻相同键分组，共享底层迭代器。 |
| 闭包为什么在外层函数返回后仍可使用变量？ | 内部函数保留对外层自由变量绑定的访问。 |
| 为什么循环创建的多个 lambda 可能取得最后一个值？ | 它们在执行时读取共同外层绑定，而非自动复制每次循环值。 |
| 装饰器的定义期与调用期分别发生什么？ | 定义期计算并应用装饰器；调用期执行绑定结果的实际逻辑。 |
| wraps 与 ParamSpec 的职责有何区别？ | wraps 保留包装元数据；ParamSpec 表达静态参数签名关系。 |
| 多个装饰器如何确定组合顺序？ | 表达式按出现顺序求值，实际应用从靠近原函数的装饰器开始。 |
| 为什么不能直接用普通计时装饰器测量生成器的全部工作？ | 调用只创建生成器，真正计算可能发生在之后的消费阶段。 |
| with 的 as 名称绑定到什么？ | enter 的返回值，不一定是管理器本身。 |
| enter 抛出异常时 exit 是否必然执行？ | 不会自动执行该次失败进入的 exit；部分资源应由获取逻辑自行清理。 |
| exit 返回真值可能产生什么影响？ | 在异常退出时可以抑制原异常。 |
| contextmanager 为什么要求恰好 yield 一次？ | 它需要明确一次进入、一次主体使用和一次退出的协议。 |
| 为什么 for 中 break 后可能需要额外关闭资源？ | 普通 for 不负责关闭任意迭代器；暂停生成器可能仍持有资源。 |
| JSON 解析成功与输入验证有什么区别？ | 前者获得 Python 数据，后者检查字段、值、业务约束与信任边界。 |
| 业务时间与耗时为什么应使用不同的时间接口？ | 前者需要明确现实时间与时区，后者适合使用单调时钟差值。 |

## 参考资料

以下以 Python 3.14 官方文档及相关语言规范为参考。示例为独立、最小化的机制说明，不依赖真实模型、数据库或第三方包；较新功能在正文标明版本。代码注释中的输出为预期行为或明确标注的运行时变量，不是性能实验结果。已在 Python 3.13.5 环境中复现检查 11 项代表性行为，包括生成器状态与 send、yield from、批次与分组、闭包绑定、装饰器转发、contextmanager 异常清理、ExitStack、提前退出时关闭生成器和哨兵读取。尚未逐段执行所有代码，也未在 Python 3.14 环境或静态类型检查器中完成全面验证。

| 资料 | 对应知识 |
| --- | --- |
| [Python Tutorial — Classes: Iterators and Generators](https://docs.python.org/3.14/tutorial/classes.html#iterators) | 迭代器与生成器基础 |
| [Python Language Reference — Expressions](https://docs.python.org/3.14/reference/expressions.html) | 生成器表达式、yield、send、throw、close 及委托 |
| [Python Language Reference — Compound Statements](https://docs.python.org/3.14/reference/compound_stmts.html) | for、with、函数定义及装饰器 |
| [Python Language Reference — Execution Model](https://docs.python.org/3.14/reference/executionmodel.html) | 作用域、自由变量及名称绑定 |
| [Python Standard Library — Built-in Types: Iterator Types](https://docs.python.org/3.14/library/stdtypes.html#iterator-types) | 迭代协议与耗尽语义 |
| [Python Standard Library — Built-in Functions](https://docs.python.org/3.14/library/functions.html) | iter、next、zip、any、all 等 |
| [Python Standard Library — collections.abc](https://docs.python.org/3.14/library/collections.abc.html) | Iterable、Iterator、Generator 等接口 |
| [Python Standard Library — inspect](https://docs.python.org/3.14/library/inspect.html) | 生成器状态、函数签名及包装链 |
| [Python Standard Library — itertools](https://docs.python.org/3.14/library/itertools.html) | 惰性组合、批次、分组及缓存行为 |
| [Python Standard Library — functools](https://docs.python.org/3.14/library/functools.html) | partial、wraps、缓存等高阶工具 |
| [Python Standard Library — typing](https://docs.python.org/3.14/library/typing.html) | ParamSpec、TypeVar 与生成器类型 |
| [Python Standard Library — contextlib](https://docs.python.org/3.14/library/contextlib.html) | contextmanager、closing、ExitStack 等 |
| [Python Standard Library — collections](https://docs.python.org/3.14/library/collections.html) | 专用容器 |
| [Python Standard Library — pathlib](https://docs.python.org/3.14/library/pathlib.html) | 路径及文件操作 |
| [Python Standard Library — io](https://docs.python.org/3.14/library/io.html) | 文本流、二进制流及内存流 |
| [Python Standard Library — tempfile](https://docs.python.org/3.14/library/tempfile.html) | 临时资源 |
| [Python Standard Library — json](https://docs.python.org/3.14/library/json.html) | JSON 序列化与解析边界 |
| [Python Standard Library — datetime](https://docs.python.org/3.14/library/datetime.html) | 时间、时区与日期运算 |
| [Python Standard Library — time](https://docs.python.org/3.14/library/time.html) | 单调时钟及耗时测量 |
| [Python Standard Library — logging](https://docs.python.org/3.14/library/logging.html) | 标准日志接口 |
| [PEP 479 — Change StopIteration handling inside generators](https://peps.python.org/pep-0479/) | 生成器内部 StopIteration 的处理 |
