---
doc_id: PY-01
read_date: null
is_read: false
mastery: null
---

# 编程基础与抽象机制

- **教程 ID：** BE-01
- **所属模块：** 03. 后端开发
- **学习优先级：** P0（核心）
- **前置知识：** 无
- **适用版本：** Python 3，以 Python 3.14 官方文档为参考基线。
- **适用范围：** AI 全栈开发、后端开发、大模型应用及 Agent 开发。
- **最后更新日期：** 2026-12-07

## 1. 学习目标与知识体系

编程语言不仅提供描述计算过程的语法，还提供组织数据、封装逻辑、管理状态、控制执行过程和管理资源的抽象机制。

在 AI 全栈开发中，Python 广泛用于业务逻辑实现、模型调用、文档处理、知识检索、Agent 工具执行及后端服务开发。相比于单纯编写科研脚本，应用开发更加关注代码的可维护性、可复用性、状态边界和异常处理。

本篇主要研究以下七类编程机制。

![编程基础与抽象机制](assets/01-programming-fundamentals/knowledge-map.svg)

学习完成后，应能够理解 Python 程序的基本执行语义，正确处理数据与共享状态，使用函数及高级抽象机制组织业务逻辑，并理解 AI SDK 和后端框架中常见的装饰器、生成器及资源管理模式。

本文不追求 Python 语言手册级别的完整性，而是以实际应用开发所需的核心语言机制为主。

## 2. 基本语言机制与数据表示

### 2.1 Python 的执行机制

Python 是一种通用高级编程语言，支持过程式编程、面向对象编程和函数式编程风格，具有动态类型、自动内存管理及丰富的第三方生态。

以最常用的 CPython 实现为例，Python 源代码通常会被编译为字节码，再由解释器执行。

![CPython 程序执行过程（简化）](assets/01-programming-fundamentals/cpython-execution.svg)

因此，Python 并非完全不经过编译，而是其常规执行过程不同于 C/C++ 直接编译为机器代码的方式。不同 Python 实现也可以采用不同的执行策略。

Python 的动态类型意味着类型属于对象，而不是名称本身。

```python
value = 100
value = "hello"
value = [1, 2, 3]
```

同一个名称可以先后绑定不同类型的对象。类型注解与静态类型检查可以改善代码契约，但不会自动改变 Python 的动态类型语义，相关内容由[《对象模型与类型系统》专题](02-objects-and-typing.md)讲解。

### 2.2 对象、名称与引用

Python 中的每个对象都具有三个基本特征。

| 特征 | 含义 | 相关操作 |
|---|---|---|
| 身份（Identity） | 区分不同对象 | `id()`、`is` |
| 类型（Type） | 决定对象支持的操作 | `type()`、`isinstance()` |
| 值（Value） | 对象表示的数据 | `==`、具体数据操作 |

赋值的本质是建立名称与对象之间的绑定，而不是必然创建对象副本。

```python
a = [1, 2, 3]
b = a

b.append(4)

print(a)  # [1, 2, 3, 4]
```

![多个名称可以引用同一个对象](assets/01-programming-fundamentals/shared-reference.svg)

在上述代码中，`a` 和 `b` 指向同一个列表对象，所以通过 `b` 修改列表也会影响 `a` 所观察到的内容。

但重新赋值与修改对象是不同的操作。

```python
a = [1, 2, 3]
b = a

b = [4, 5, 6]

print(a)  # [1, 2, 3]
print(b)  # [4, 5, 6]
```

这里的 `b` 重新绑定了一个列表，并没有修改原来的列表。

这种区别对于 Agent 状态、聊天记录、请求参数和配置对象的管理非常重要。

### 2.3 基本类型与可变性

Python 内置类型可以按照对象自身能否被修改划分为可变类型和不可变类型。

| 类型 | 示例 | 可变性 | 常见用途 |
|---|---|---|---|
| `int` | `100` | 不可变 | 数量、计数 |
| `float` | `0.95` | 不可变 | 评分、模型参数 |
| `bool` | `True` | 不可变 | 状态标识 |
| `str` | `"hello"` | 不可变 | 文本、Prompt |
| `bytes` | `b"hello"` | 不可变 | 二进制数据 |
| `NoneType` | `None` | 不可变 | 缺失值 |
| `list` | `[1, 2]` | 可变 | 消息、结果集合 |
| `tuple` | `(1, 2)` | 不可变 | 固定结构 |
| `dict` | `{"id": 1}` | 可变 | 业务数据、工具参数 |
| `set` | `{1, 2}` | 可变 | 去重、集合运算 |

需要注意，元组不可变指的是元组内部保存的对象引用不能被重新替换，而不代表它引用的所有对象都不可变。

```python
data = ([1, 2], "document")

data[0].append(3)

print(data)  # ([1, 2, 3], 'document')
```

此外，`==` 和 `is` 的含义不同。

```python
a = [1, 2]
b = [1, 2]

print(a == b)  # True
print(a is b)  # False
```

`==` 用于比较值是否相等，`is` 用于判断是否为同一个对象。判断空值通常使用 `value is None`。

### 2.4 容器及其选择

容器是组织业务数据的基础。对于后端开发，不仅要掌握容器的使用方式，还需要理解不同容器的访问特征。

| 容器 | 核心特点 | 典型场景 |
|---|---|---|
| `list` | 有序、可变、支持重复元素 | 聊天历史、检索结果 |
| `tuple` | 有序、结构不可变 | 坐标、固定参数组合 |
| `dict` | 键值映射、保留插入顺序 | JSON 数据、工具注册表 |
| `set` | 元素唯一、无位置索引 | 文档去重、权限集合 |

例如，Agent 可以使用字典组织工具名称与工具函数之间的映射关系。

```python
tools = {
    "search": search_documents,
    "calculate": calculate,
}

result = tools["search"]("设备维修手册")
```

这里假设两个工具函数已经定义。字典负责建立名称到函数对象的映射，而函数负责实现具体行为。

常见容器操作的时间复杂度如下。

| 操作 | 平均或常规时间复杂度 |
|---|---|
| 列表索引访问 | O(1) |
| 列表尾部追加 | 摊销 O(1) |
| 列表元素查找 | O(n) |
| 列表头部插入 | O(n) |
| 字典键查找 | 平均 O(1) |
| 集合成员判断 | 平均 O(1) |
| 列表排序 | O(n log n)，最坏时间复杂度 |

字典与集合的平均常数时间访问依赖哈希机制，具体数据结构及复杂度分析见 [CS-05《数据结构》](../01-foundations/05-data-structures.md)。

### 2.5 共享引用与浅复制

使用 `copy()`、列表切片等方式可以创建新的外层容器，但内部嵌套对象仍然可能共享。

```python
original = {
    "messages": ["hello"]
}

copied = original.copy()
copied["messages"].append("world")

print(original)
# {'messages': ['hello', 'world']}
```

![浅复制：外层对象独立，嵌套对象仍然共享](assets/01-programming-fundamentals/shallow-copy.svg)

对于普通嵌套数据，可以使用 `copy.deepcopy()` 创建递归副本。

```python
from copy import deepcopy

copied = deepcopy(original)
```

但深复制并不适用于所有对象，例如数据库连接、网络客户端或其他外部资源对象。工程中应该首先明确对象的所有权和共享边界，而不是遇到共享问题就直接使用深复制。

### 2.6 数据转换与控制流

Python 提供 `int()`、`float()`、`str()`、`list()` 等内置函数进行类型转换。但类型转换并不等于数据验证。

```python
int("123")     # 123
int("hello")   # ValueError

bool("false")  # True
bool("")       # False
```

`bool("false")` 返回 `True`，因为非空字符串具有真值，而不是因为 Python 将字符串解析为布尔语义。

在处理 HTTP 请求、模型输出和工具参数时，需要显式区分类型转换与业务验证。外部输入的结构化验证由[《数据建模与数据验证》专题](06-pydantic.md)负责。

控制流主要包括条件分支、循环及容器推导式。

```python
documents = [
    {"id": 1, "score": 0.92},
    {"id": 2, "score": 0.45},
    {"id": 3, "score": 0.87},
]

results = [
    doc
    for doc in documents
    if doc["score"] >= 0.8
]
```

容器推导式适合简单的数据筛选和映射。对于包含复杂业务规则、异常处理和多个副作用的操作，普通循环通常更易于阅读和维护。

另外，后端开发需要特别关注浮点精度和文本编码问题。

| 问题 | 建议 |
|---|---|
| 浮点数精确比较 | 使用 `math.isclose()` 等容差比较 |
| 金额等十进制定点计算 | 根据需求采用 `Decimal` 或整数最小货币单位 |
| 文本与二进制转换 | 使用 `encode()` 和 `decode()` |
| 文本文件读取 | 显式指定正确的字符编码 |
| 缺失值判断 | 使用 `is None`，避免与 `0`、空字符串混淆 |

## 3. 函数与逻辑抽象

### 3.1 函数的本质

函数（Function）是对一段可复用计算过程的封装。它通过参数接收输入，通过函数体实现逻辑，并通过返回值提供结果。

```python
def calculate_cost(input_tokens, output_tokens):
    input_cost = input_tokens * 0.001
    output_cost = output_tokens * 0.003
    return input_cost + output_cost
```

函数抽象使调用者不需要了解内部实现，只需要理解函数的输入、输出及行为契约。这里的价格仅用于演示计算逻辑，不代表实际模型定价。

在实际开发中，函数不仅需要考虑计算结果，还需要明确是否会修改输入对象、是否访问外部资源以及是否可能抛出异常。

### 3.2 函数参数与参数绑定

Python 支持多种函数参数形式。

| 参数形式 | 示例 | 含义 |
|---|---|---|
| 普通参数 | `query` | 接收位置或关键字参数 |
| 默认参数 | `limit=10` | 未传入时使用默认值 |
| 仅位置参数 | `/` 之前的参数 | 只能通过位置传入 |
| 仅关键字参数 | `*` 之后的普通参数 | 必须指定参数名称 |
| 可变位置参数 | `*args` | 将额外位置参数收集为元组 |
| 可变关键字参数 | `**kwargs` | 将额外关键字参数收集为字典 |

例如：

```python
def search(query, *, limit=10, threshold=0.8):
    return {
        "query": query,
        "limit": limit,
        "threshold": threshold,
    }

search("工业机器人", limit=5)
```

使用仅关键字参数，可以避免调用者混淆多个含义不同的配置参数。

`*` 和 `**` 还可以在函数调用时解包数据。

```python
options = {
    "limit": 5,
    "threshold": 0.9,
}

search("工业机器人", **options)
```

这种机制在模型 SDK、Agent 工具调用及配置传递中非常常见。

### 3.3 参数传递与副作用

Python 的参数传递可以理解为对象共享（Call by Sharing）。调用函数时，形参绑定到实参所对应的对象。

```python
def add_message(messages):
    messages.append("hello")

history = []
add_message(history)

print(history)  # ['hello']
```

由于函数内部与外部引用同一个列表，因此修改列表会影响外部状态。

如果函数不应该修改调用者的数据，可以显式构造新的结果。

```python
def add_message(messages):
    return [*messages, "hello"]

history = []
new_history = add_message(history)

print(history)      # []
print(new_history)  # ['hello']
```

不修改外部状态的设计通常更便于测试、组合和推理。但这不意味着所有函数都必须无副作用，例如保存数据库记录、发送请求和写入文件本身就是有副作用的操作。

关键是让副作用明确、可预期，并具有清晰的责任边界。

### 3.4 默认参数陷阱

Python 的默认参数表达式在函数定义时求值，而不是每次调用时重新求值。

```python
def create_history(messages=[]):
    messages.append("hello")
    return messages

print(create_history())  # ['hello']
print(create_history())  # ['hello', 'hello']
```

多个调用共享同一个默认列表，可能造成意外的状态污染。

正确的写法通常是：

```python
def create_history(messages=None):
    if messages is None:
        messages = []

    messages.append("hello")
    return messages
```

在 AI 后端中，这类错误可能导致不同请求或 Agent 实例之间意外共享聊天历史和任务状态。

### 3.5 作用域与命名空间

命名空间（Namespace）描述名称与对象之间的映射关系，作用域（Scope）描述程序中的名称可以在哪些位置被访问。

对于普通函数中的名称查找，Python 通常遵循 LEGB 规则。

![名称查找通常按照 Local → Enclosing → Global → Built-in 的顺序进行](assets/01-programming-fundamentals/scope-legb.svg)

例如：

```python
model = "default-model"

def outer():
    model = "outer-model"

    def inner():
        model = "inner-model"
        return model

    return inner()

print(outer())  # inner-model
```

当函数内部对某个名称进行赋值时，如果没有相应的 `global` 或 `nonlocal` 声明，该名称通常会被认定为局部名称。

```python
count = 0

def increment():
    count += 1  # UnboundLocalError
```

这里的 `count += 1` 同时涉及读取和赋值，但局部名称尚未绑定对象。

`global` 可以声明名称属于模块全局作用域，`nonlocal` 则用于重新绑定外层函数作用域中已有的名称。

在后端应用中，应尽量避免使用可变全局变量保存用户会话、请求数据或 Agent 状态。

### 3.6 函数是一等对象

Python 中的函数是一等对象（First-class Object），意味着函数可以像普通数据一样被赋值、传递、返回和保存在容器中。

```python
def search(query):
    return f"Searching: {query}"

handler = search

print(handler("机器人"))
```

可以将多个函数注册到统一的映射表中。

```python
def search(query):
    return f"Search: {query}"

def summarize(text):
    return text[:100]

tools = {
    "search": search,
    "summarize": summarize,
}

result = tools["search"]("设备故障")
```

这是回调机制、工具注册、策略选择、装饰器和工作流节点等设计的重要语言基础。

## 4. 高阶函数、闭包与装饰器

### 4.1 高阶函数

高阶函数（Higher-order Function）是指接收函数作为参数，或者返回函数作为结果的函数。

```python
def execute(handler, data):
    return handler(data)

def normalize(text):
    return text.strip().lower()

result = execute(normalize, "  HELLO  ")

print(result)  # hello
```

这里的 `execute()` 不关心具体的数据处理方式，而是将处理逻辑交给调用者提供的函数。

高阶函数可以将相对稳定的执行过程与不断变化的业务行为分离，从而实现行为复用。

Python 中常见的高阶函数及工具包括：

| 函数 | 作用 |
|---|---|
| `map()` | 对可迭代对象逐项应用函数 |
| `filter()` | 根据判断函数筛选元素 |
| `sorted(key=...)` | 根据指定函数计算排序键 |
| `functools.partial()` | 预先绑定部分函数参数 |

例如，根据相关性得分对 RAG 检索结果排序：

```python
results = sorted(
    documents,
    key=lambda doc: doc["score"],
    reverse=True,
)
```

`lambda` 用于定义简单的匿名函数，适合简短表达式。复杂业务逻辑仍应优先使用具有明确名称的普通函数。

### 4.2 闭包

闭包（Closure）是指函数能够引用其定义环境中的自由变量，使得外层函数结束执行后，内部函数仍然可以访问相关绑定。

```python
def create_filter(threshold):
    def filter_document(document):
        return document["score"] >= threshold

    return filter_document


high_quality_filter = create_filter(0.9)

print(high_quality_filter({"score": 0.95}))
# True
```

![闭包函数与捕获的外层变量](assets/01-programming-fundamentals/closure.svg)

闭包由函数及其所引用的外层变量绑定共同形成，可以用于构建带有配置或局部状态的函数。

例如，为不同的文档检索场景构建不同阈值的过滤器。

```python
strict_filter = create_filter(0.95)
normal_filter = create_filter(0.8)
```

### 4.3 闭包状态与延迟绑定

闭包可以通过 `nonlocal` 修改外层变量。

```python
def create_counter():
    count = 0

    def increment():
        nonlocal count
        count += 1
        return count

    return increment


counter = create_counter()

print(counter())  # 1
print(counter())  # 2
```

不同的 `create_counter()` 调用通常会建立独立的计数状态。

但闭包捕获的是变量绑定，而不是简单地复制定义时的值。这会产生常见的延迟绑定问题。

```python
handlers = []

for name in ["search", "summarize", "classify"]:
    handlers.append(lambda: name)

print([handler() for handler in handlers])
# ['classify', 'classify', 'classify']
```

可以通过默认参数显式绑定当前值。

```python
handlers = []

for name in ["search", "summarize", "classify"]:
    handlers.append(lambda name=name: name)

print([handler() for handler in handlers])
# ['search', 'summarize', 'classify']
```

动态构建 Agent 工具、回调函数及工作流节点时，需要特别注意这个问题。

### 4.4 装饰器的基本原理

装饰器（Decorator）用于在不直接修改原有函数体的情况下，对函数进行包装、注册或其他转换。

最常见的装饰器是接收一个函数，并返回一个包装函数。

```python
from functools import wraps

def trace(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        print("Start:", func.__name__)

        result = func(*args, **kwargs)

        print("End:", func.__name__)
        return result

    return wrapper


@trace
def search(query):
    return f"Search: {query}"
```

上述装饰器语法等价于先定义原函数，再执行：

```python
search = trace(search)
```

装饰器应用过程发生在函数定义阶段，而包装后的函数体通常在后续调用时执行。

![基于包装函数的装饰器执行过程](assets/01-programming-fundamentals/decorator.svg)

装饰器的核心价值是将横切行为（Cross-cutting Concern）与业务逻辑分离。

常见的应用包括：

| 场景 | 装饰器职责 |
|---|---|
| 性能统计 | 测量函数执行时间 |
| 日志记录 | 记录调用过程 |
| 权限检查 | 判断是否允许执行 |
| 函数缓存 | 复用满足条件的历史结果 |
| 路由注册 | 将函数注册为 Web 接口 |
| 工具注册 | 将函数转换或注册为 Agent 工具 |

并不是所有装饰器都包装原函数。例如，路由注册装饰器可以在定义阶段执行注册操作，并直接返回原函数。

### 4.5 带参数的装饰器

带参数的装饰器通常包含三层结构：接收配置的工厂函数、接收原函数的装饰器，以及真正执行包装逻辑的函数。

```python
from functools import wraps

def trace(label):
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            print(f"[{label}] {func.__name__}")
            return func(*args, **kwargs)

        return wrapper

    return decorator


@trace("retrieval")
def search(query):
    return query
```

其等价形式为：

```python
search = trace("retrieval")(search)
```

外层闭包保存 `label`，装饰器接收原函数，包装函数负责实际执行。

### 4.6 装饰器组合与工程注意事项

多个装饰器按照由内到外的顺序应用。

```python
@outer
@inner
def execute():
    pass
```

等价于：

```python
execute = outer(inner(execute))
```

对于常规包装型装饰器，调用过程则先进入外层包装函数，再进入内层包装函数。

装饰器在工程中还需要注意几个问题。首先，通常使用 `functools.wraps` 保留原函数的名称、文档及相关元数据，这对于框架识别函数签名非常重要。其次，包装函数需要正确传递参数和返回值，不应意外吞掉异常。最后，同步函数、异步函数和生成器函数具有不同的执行语义，不能假设同一种包装方式适用于所有函数。

异步装饰器由[《并发与异步编程》专题](04-concurrency.md)负责，装饰器的静态类型签名设计由[《对象模型与类型系统》专题](02-objects-and-typing.md)负责。

## 5. 迭代器、生成器与惰性求值

### 5.1 可迭代对象与迭代器

迭代（Iteration）是按照统一机制逐项访问数据的过程。

Python 将数据来源与数据遍历过程抽象为两个相关概念。

| 概念 | 含义 |
|---|---|
| 可迭代对象（Iterable） | 能够通过 `iter()` 获得迭代器的对象 |
| 迭代器（Iterator） | 能够通过 `next()` 获取下一个元素，并维护遍历状态的对象 |

例如：

```python
documents = ["doc1", "doc2", "doc3"]

iterator = iter(documents)

print(next(iterator))  # doc1
print(next(iterator))  # doc2
print(next(iterator))  # doc3
```

再次调用 `next(iterator)` 时，会抛出 `StopIteration` 异常，表示迭代结束。

迭代器协议主要涉及两个特殊方法：

- `__iter__()`：迭代器返回自身。
- `__next__()`：返回下一个元素，耗尽时抛出 `StopIteration`。

普通容器通常可以创建多个独立的迭代器，而迭代器自身通常具有一次性消费的特征。

### 5.2 for 循环的运行原理

Python 的 `for` 循环建立在迭代协议之上。

```python
for document in documents:
    print(document)
```

可以近似理解为：

```python
iterator = iter(documents)

while True:
    try:
        document = next(iterator)
    except StopIteration:
        break

    print(document)
```

![for 循环与迭代协议](assets/01-programming-fundamentals/iteration-protocol.svg)

因此，`for` 循环并不局限于列表。文件对象、字典、生成器以及许多 SDK 返回的数据流，都可以通过迭代协议统一访问。

#### 分块读取与重复遍历

内置 `iter(callable, sentinel)` 可以不断调用一个无参数可调用对象，直到返回值与哨兵相等。

```python
from io import BytesIO

with BytesIO(b"abcdefgh") as source:
    chunks = list(iter(lambda: source.read(3), b""))
    print(chunks)  # [b'abc', b'def', b'gh']
```

对于真实二进制文件，`b""` 通常表示已经读到文件末尾。分块读取可以减少一次性加载整个文件的需求。这里使用 `BytesIO` 模拟数据源，不依赖实际文件；示例调用 `list()` 是为了展示结果，真实大文件处理中应逐块消费而不是重新全部收集。

哨兵值必须与正常业务数据明确区分。如果普通数据也可能等于哨兵，遍历就可能提前结束。

可迭代对象与迭代器的区别还体现在重复遍历：容器通常可产生新的独立迭代器，而迭代器自身保存消费位置，耗尽后不能靠再次调用 `iter()` 恢复。

### 5.3 生成器与 yield

生成器（Generator）是一种能够暂停执行、保留执行状态并在后续恢复执行的迭代器。

包含 `yield` 的普通函数定义会形成生成器函数。

```python
def generate_numbers():
    yield 1
    yield 2
    yield 3

generator = generate_numbers()

print(next(generator))  # 1
print(next(generator))  # 2
print(next(generator))  # 3
```

调用生成器函数时，函数体不会立即开始执行，而是返回一个生成器对象。每次调用 `next()` 时，生成器才继续运行，直到遇到下一个 `yield`、正常结束或抛出异常。

![生成器的暂停与恢复机制](assets/01-programming-fundamentals/generator-lifecycle.svg)

`return` 与 `yield` 的主要区别如下。

| 特征 | 普通函数 return | 生成器 yield |
|---|---|---|
| 执行结果 | 返回最终结果 | 逐次产生结果 |
| 当前执行 | 结束函数 | 暂停函数 |
| 局部状态 | 当前调用结束 | 保留以供恢复 |
| 后续执行 | 重新调用函数 | 继续原有执行过程 |
| 常见用途 | 普通计算与业务逻辑 | 数据流、增量结果、惰性处理 |

生成器函数也可以使用 `return`，用于结束生成过程。带值的 `return` 可以通过 `StopIteration.value` 表达最终返回值，但不会成为普通 `for` 循环中的元素。

生成器还提供 `send()`、`throw()` 和 `close()` 等控制接口。常规后端开发重点掌握 `next()`、迭代消费和 `close()` 即可。

#### 生成器委托（yield from）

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

### 5.4 惰性求值

惰性求值（Lazy Evaluation）是指将数据计算或读取延迟到实际需要时进行。

列表推导式通常立即生成全部结果。

```python
values = [x * x for x in range(1_000_000)]
```

生成器表达式则按需产生结果。

```python
values = (x * x for x in range(1_000_000))
```

两者具有不同的时间与空间使用方式。

![立即求值与惰性求值的对比](assets/01-programming-fundamentals/lazy-evaluation.svg)

对于不保留历史结果且单次生成所需状态有限的处理过程，生成器通常可以显著降低峰值内存占用。但生成器并不保证整个程序的空间复杂度都是 O(1)，实际内存占用取决于生成器内部状态、上游数据和下游消费方式。

生成器特别适合以下场景：

| 场景 | 按需产生的数据 |
|---|---|
| RAG 文档解析 | 文档段落、文本块 |
| 数据库查询结果 | 数据记录 |
| LLM 流式生成 | 增量文本 |
| Agent 执行过程 | 状态事件、工具结果 |
| 大规模文件处理 | 文件内容、数据批次 |

### 5.5 数据流水线

迭代器与生成器可以组合为多阶段数据处理流水线（Data Pipeline）。

以 RAG 文档预处理为例：

```python
def normalize(lines):
    for line in lines:
        yield line.strip()


def remove_empty(lines):
    for line in lines:
        if line:
            yield line


def transform(lines):
    for index, line in enumerate(lines):
        yield {
            "id": index,
            "text": line,
        }


with open("documents.txt", encoding="utf-8") as file:
    records = transform(
        remove_empty(
            normalize(file)
        )
    )

    for record in records:
        print(record)
```

![惰性数据流水线：数据传递与消费驱动](assets/01-programming-fundamentals/data-pipeline.svg)

上述流水线的不同阶段不需要分别构造完整的中间列表。最终消费者请求数据时，上游各阶段才按需执行。

这种设计实现了数据来源、处理逻辑和数据消费之间的解耦。不过，对于排序、全局统计等需要访问完整数据集的操作，仍然可能需要将数据物化到内存或外部存储中。

常见的迭代工具包括：

| 工具 | 用途 |
|---|---|
| `enumerate()` | 同时获取索引和元素 |
| `zip()` | 并行遍历多个数据来源 |
| `any()`、`all()` | 带短路行为的条件判断 |
| `itertools.chain()` | 串联多个可迭代对象 |
| `itertools.islice()` | 惰性截取部分元素 |
| `itertools.batched()` | 将数据分为固定大小的批次 |

`itertools.batched()` 自 Python 3.12 起提供。

#### 惰性分组与复制迭代器

```python
from itertools import groupby

records = ["A", "A", "B", "A"]

groups = [(key, list(items)) for key, items in groupby(records)]
print(groups)  # [('A', ['A', 'A']), ('B', ['B']), ('A', ['A'])]
```

`groupby` 按连续相同键分组；最后一个 A 不会被自动合并到第一个 A。其分组迭代器共享底层数据源，如果需要保留某组内容，应在推进到下一组之前消费或保存它。若需要按键全局分组，可以根据数据规模选择排序后分组、字典聚合或数据库查询等方式。

`tee` 也不是免费复制数据流。当一个派生迭代器远远领先于另一个时，为使落后者获得相同元素，内部可能需要保存大量尚未被它消费的数据。因此不适合无界地复制高速输入到明显不同速率的消费者，也不应把它当作线程安全的多消费者队列。

### 5.6 生成器与流式通信的区别

生成器是一种语言层面的数据生产机制，而流式通信是一种跨组件或跨网络的数据传输方式。

两者经常配合使用，但不是同一个概念。

例如，后端可以通过生成器逐段产生模型响应，再由 Web 框架将这些结果编码并发送给客户端。

![生成器与网络流式通信的边界](assets/01-programming-fundamentals/streaming-boundary.svg)

生成器本身不会自动实现网络流式传输，也不会自动实现异步并发。

异步迭代器、异步生成器及其调度机制归[《并发与异步编程》专题](04-concurrency.md)；SSE、WebSocket、流式响应协议及连接生命周期归[《流式响应与实时通信》专题](11-streaming-apis.md)。

## 6. 异常处理与资源管理

### 6.1 异常与异常传播

异常（Exception）是程序执行过程中，用于表达正常执行路径无法继续的机制。

常见异常包括：

| 异常 | 含义 |
|---|---|
| `TypeError` | 对象类型不适合当前操作 |
| `ValueError` | 类型符合要求，但值不合法 |
| `KeyError` | 字典中不存在指定键 |
| `IndexError` | 序列索引超出范围 |
| `AttributeError` | 对象不存在指定属性 |
| `FileNotFoundError` | 文件不存在 |
| `TimeoutError` | 操作超时 |
| `RuntimeError` | 其他运行时错误 |

当函数内部抛出异常且没有捕获时，异常会沿着调用栈向外传播，直到被匹配的异常处理器捕获。如果始终没有被捕获，当前执行路径将异常结束。

![异常沿调用栈传播](assets/01-programming-fundamentals/exception-propagation.svg)

异常传播使底层函数不必负责最终的用户交互方式。例如，数据处理函数可以报告数据错误，而 Web 接口负责将错误转换为适当的 HTTP 响应。

### 6.2 异常处理结构

Python 使用 `try`、`except`、`else` 和 `finally` 组织异常处理。

```python
try:
    value = int(raw_value)
except ValueError:
    print("Invalid value")
else:
    print("Conversion succeeded:", value)
finally:
    print("Finished")
```

| 结构 | 执行条件 |
|---|---|
| `try` | 执行可能发生异常的代码 |
| `except` | 捕获匹配的异常 |
| `else` | `try` 正常执行完毕时执行 |
| `finally` | 无论正常结束还是异常退出，通常都会执行 |

`finally` 主要用于清理资源、恢复状态等操作。但进程被强制终止等特殊情况可能使清理代码无法执行。

异常捕获范围应该尽可能明确。

```python
try:
    value = int(raw_value)
except (TypeError, ValueError):
    value = None
```

不推荐简单地忽略所有异常：

```python
try:
    execute()
except Exception:
    pass
```

这种写法会隐藏程序故障，使错误难以定位。尤其在 Agent 执行过程中，错误被吞掉可能导致系统误判任务已经完成。

### 6.3 主动抛出异常与异常链

函数可以使用 `raise` 主动表达无法满足业务契约的情况。

```python
def calculate_score(value):
    if not 0 <= value <= 1:
        raise ValueError("Score must be between 0 and 1")

    return value * 100
```

在工程应用中，可以将底层异常转换为具有业务含义的异常，同时保留原始原因。

```python
import json


class DocumentParseError(Exception):
    pass


def parse_document(content):
    try:
        return json.loads(content)
    except json.JSONDecodeError as exc:
        raise DocumentParseError(
            "Invalid document content"
        ) from exc
```

`raise ... from exc` 显式建立异常链，使上层代码能够理解业务错误，同时保留底层错误信息以便调试。

这里的自定义异常类只用于说明异常转换机制，类的继承与对象设计在下一专题中系统讲解。

异常处理的基本原则是：能够恢复时恢复，能够补充上下文时转换或补充信息，不能处理时继续传播。不要为了避免程序报错而返回具有误导性的正常结果。

### 6.4 上下文管理器

资源管理是后端开发中的基础问题。文件、数据库连接、网络连接、锁和模型响应流等资源通常具有明确的获取与释放过程。

如果只依赖普通顺序执行：

```python
file = open("document.txt", encoding="utf-8")
content = file.read()
file.close()
```

当 `read()` 抛出异常时，后续的 `close()` 可能无法执行。

可以使用 `try/finally` 保证常规异常退出时执行清理。

```python
file = open("document.txt", encoding="utf-8")

try:
    content = file.read()
finally:
    file.close()
```

Python 通过上下文管理器（Context Manager）进一步抽象这一模式。

```python
with open("document.txt", encoding="utf-8") as file:
    content = file.read()
```

上下文管理器协议由两个核心方法组成。

| 方法 | 职责 |
|---|---|
| `__enter__()` | 进入上下文，建立资源或状态 |
| `__exit__()` | 退出上下文，执行清理并处理异常传播 |

![成功进入上下文后的退出与清理机制](assets/01-programming-fundamentals/context-manager.svg)

当 `__enter__()` 成功返回之后，即使 `with` 语句体发生异常，Python 也会调用相应的 `__exit__()`。

如果 `__exit__()` 返回真值，则可以抑制相应异常；否则异常通常继续传播。

### 6.5 使用生成器构造上下文管理器

除了通过类实现上下文管理协议，还可以使用 `contextlib.contextmanager` 将生成器函数转换为上下文管理器工厂。

```python
from contextlib import contextmanager

@contextmanager
def managed_file(path):
    file = open(path, encoding="utf-8")

    try:
        yield file
    finally:
        file.close()
```

使用方式如下：

```python
with managed_file("document.txt") as file:
    content = file.read()
```

其执行过程为：

1. 进入上下文时，执行生成器中 `yield` 之前的代码。
2. `yield` 产生的对象被绑定到 `as` 后面的名称。
3. 执行 `with` 语句体。
4. 退出上下文时恢复生成器，执行清理逻辑。

通过 `contextmanager` 构造的生成器必须恰好产生一次值。如果 `with` 语句体发生异常，异常会在生成器暂停的 `yield` 位置重新引入，因此必须正确处理异常传播和资源清理。

这是生成器、装饰器和异常处理三种语言机制组合使用的典型案例。

#### 动态资源管理与 ExitStack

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

### 6.6 生成器与资源生命周期

生成器暂停执行时，其内部资源可能仍然处于打开状态。

```python
def read_lines(path):
    with open(path, encoding="utf-8") as file:
        for line in file:
            yield line.strip()
```

如果消费者完整遍历生成器，文件通常会在生成器正常结束时关闭。但是，如果消费者提前结束迭代，而生成器对象仍然存在，文件可能继续保持打开状态。

可以显式关闭生成器，或者通过 `contextlib.closing` 建立消费边界。

```python
from contextlib import closing

with closing(read_lines("document.txt")) as lines:
    for line in lines:
        print(line)
        break
```

对于模型响应流、数据库游标和大型文档解析任务，必须明确由谁创建资源、由谁消费数据以及由谁负责关闭资源。

对象被垃圾回收不应作为可靠的资源释放策略。

## 7. 常用标准库与工程应用

### 7.1 常用标准库

Python 提供丰富的标准库，实际开发应优先使用成熟的内置机制，而不是重复实现通用功能。

对于 AI 全栈开发，以下标准库值得重点掌握。

| 标准库 | 核心用途 | 常用功能 |
|---|---|---|
| `json` | JSON 数据解析和序列化 | `loads()`、`dumps()` |
| `pathlib` | 文件路径操作 | `Path` |
| `collections` | 专用容器 | `deque`、`Counter`、`defaultdict` |
| `itertools` | 惰性迭代与组合 | `chain()`、`batched()` |
| `functools` | 高阶函数与函数包装 | `wraps()`、`partial()`、`lru_cache()` |
| `contextlib` | 上下文与资源管理 | `contextmanager()`、`closing()`、`ExitStack` |
| `datetime` | 日期、时间及时区 | `datetime`、`timezone`、`timedelta` |
| `time` | 时间测量 | `perf_counter()`、`monotonic()` |
| `copy` | 对象复制 | `copy()`、`deepcopy()` |
| `math` | 常用数学运算 | `isclose()`、`sqrt()` |
| `re` | 正则表达式 | `search()`、`sub()` |
| `tempfile` | 临时文件与目录 | `TemporaryDirectory` |

其中，JSON 解析仅仅完成文本与 Python 数据之间的转换，并不能保证结果满足业务数据契约。

```python
import json

data = json.loads('{"score": "high"}')
```

上述 JSON 可以被正常解析，但 `score` 不一定满足应用所要求的数值类型。因此，JSON 解析与运行时数据验证需要明确分离。

在本知识体系中，标准库只介绍与当前语言机制直接相关的常用功能。日志体系、配置管理、网络通信和并发工具分别归相应专题。

#### 业务时间与耗时测量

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

日志接口与结构化日志统一参见 [日志与可观测性](../08-engineering/02-observability.md)（以该专题为主要归属）。

### 7.2 模块化的基本概念

随着业务逻辑增加，函数通常需要被组织到不同模块中。

模块（Module）是 Python 中组织代码和名称的基本单位，包（Package）则用于组织相关模块及子包。

```python
from retrieval import search_documents
from generation import generate_answer
```

模块导入不仅是引用代码，也可能执行模块顶层的初始化逻辑。因此，应避免在导入阶段无条件启动服务、加载大型模型或执行复杂业务任务。

模块搜索路径、包安装、循环导入、程序入口及项目目录组织的完整工程机制统一归[《开发环境与依赖管理》](03-environment-and-dependencies.md)和[《后端应用架构》](12-backend-architecture.md)专题。

### 7.3 编程抽象在 AI 应用中的对应关系

AI 应用开发中经常遇到的高层框架机制，很多都建立在 Python 的基本抽象之上。

| AI 应用场景 | 底层编程机制 |
|---|---|
| 模型调用函数 | 函数封装、参数绑定 |
| Agent 工具注册 | 函数对象、字典映射、装饰器 |
| 动态创建工具 | 高阶函数、闭包 |
| RAG 文档处理 | 迭代器、生成器 |
| 文档批量向量化 | 惰性迭代、批次组织 |
| LLM 增量输出 | 迭代器、生成器或异步迭代 |
| 模型调用耗时统计 | 装饰器、单调时钟 |
| 数据库连接管理 | 上下文管理器 |
| 业务错误处理 | 异常传播与异常转换 |
| Agent 状态管理 | 容器、对象引用与可变性 |

例如，一个 Agent 工具的注册及执行机制，可以通过一个简单的函数注册表进行理解。

```python
TOOLS = {}


def tool(func):
    TOOLS[func.__name__] = func
    return func


@tool
def calculate(a, b):
    return a + b


@tool
def normalize(text):
    return text.strip().lower()


def execute_tool(name, arguments):
    if name not in TOOLS:
        raise ValueError(f"Unknown tool: {name}")

    handler = TOOLS[name]
    return handler(**arguments)


result = execute_tool(
    "calculate",
    {"a": 10, "b": 20},
)

print(result)  # 30
```

这个简化示例体现了函数作为一等对象、装饰器注册、字典映射、关键字参数解包和异常处理等多种语言机制。

真实 Agent 工具执行系统还需要参数验证、工具描述、权限控制、超时限制、执行结果校验及可观测性。这些属于后续 Agent 和后端专题的职责，而不是编程语言本身提供的能力。

### 7.4 常见工程错误

| 错误 | 根本原因 | 改进方式 |
|---|---|---|
| 不同请求共享聊天记录 | 可变全局状态或默认参数 | 显式建立请求级状态 |
| 修改副本影响原始数据 | 嵌套对象引用共享 | 明确复制及所有权边界 |
| 将 `is` 用于值比较 | 混淆身份与值 | 使用正确的比较操作 |
| 将 `"false"` 转换为 `True` | 混淆真值测试与语义解析 | 显式转换和验证 |
| 动态注册的函数行为相同 | 闭包延迟绑定 | 显式绑定当前值 |
| 装饰后函数元数据丢失 | 包装过程未保留元数据 | 使用 `functools.wraps` |
| 生成器第二次遍历没有结果 | 迭代器已耗尽 | 重新创建生成器 |
| 大型文件处理占用过多内存 | 提前物化全部数据 | 使用惰性迭代和批次处理 |
| 提前结束迭代后资源未关闭 | 缺少明确的资源生命周期 | 使用上下文管理器 |
| Agent 执行失败但返回成功 | 异常被错误捕获或忽略 | 正确传播或转换异常 |

## 8. 知识自检

以下问题主要用于检查是否真正理解语言运行机制，而不是记忆语法。

**数据与对象**

- [ ] Python 中的赋值是否会复制对象？
- [ ] 可变对象与不可变对象有什么区别？
- [ ] is 与 == 的区别是什么？
- [ ] 为什么浅复制无法隔离所有嵌套状态？

**函数与作用域**

- [ ] Python 的函数参数是如何传递的？
- [ ] 为什么不应该直接使用可变对象作为默认参数？
- [ ] LEGB 作用域规则是什么？
- [ ] 什么是高阶函数和闭包？
- [ ] 为什么闭包可能产生延迟绑定问题？

**行为抽象**

- [ ] 装饰器的语法糖等价于什么操作？
- [ ] 装饰器的定义阶段和调用阶段有什么区别？
- [ ] 多个装饰器按照什么顺序应用？
- [ ] functools.wraps 有什么作用？

**迭代与数据处理**

- [ ] Iterable、Iterator 和 Generator 有什么区别？
- [ ] for 循环如何判断迭代结束？
- [ ] yield 与 return 有什么区别？
- [ ] 生成器为什么能够降低某些数据处理任务的内存开销？
- [ ] 生成器是否等同于异步编程？

**异常与资源**

- [ ] 异常如何沿调用栈传播？
- [ ] try、except、else、finally 分别承担什么职责？
- [ ] 如何转换异常并保留原始异常信息？
- [ ] with 语句的运行机制是什么？
- [ ] 为什么生成器提前停止后可能仍然占用资源？

## 参考资料

| 官方资料 | 对应内容 |
|---|---|
| [Python Tutorial](https://docs.python.org/3.14/tutorial/) | 基础语言机制 |
| [Python Data Model](https://docs.python.org/3.14/reference/datamodel.html) | 对象、身份、类型与语言协议 |
| [Python Execution Model](https://docs.python.org/3.14/reference/executionmodel.html) | 名称绑定、作用域、执行机制 |
| [Built-in Types](https://docs.python.org/3.14/library/stdtypes.html) | 内置数据类型与容器 |
| [More Control Flow Tools](https://docs.python.org/3.14/tutorial/controlflow.html) | 控制流、函数及参数 |
| [Python Expressions](https://docs.python.org/3.14/reference/expressions.html) | 表达式、生成器与 yield |
| [Compound Statements](https://docs.python.org/3.14/reference/compound_stmts.html) | 函数定义、装饰器、with 语句 |
| [functools](https://docs.python.org/3.14/library/functools.html) | 高阶函数与函数包装 |
| [itertools](https://docs.python.org/3.14/library/itertools.html) | 惰性迭代与数据处理 |
| [Errors and Exceptions](https://docs.python.org/3.14/tutorial/errors.html) | 异常捕获、传播及转换 |
| [contextlib](https://docs.python.org/3.14/library/contextlib.html) | 上下文管理与资源释放 |
| [Python Standard Library](https://docs.python.org/3.14/library/index.html) | 标准库参考 |
