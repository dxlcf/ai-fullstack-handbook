---
doc_id: PY-02
read_date: null
is_read: false
mastery: null
---

# 对象模型与类型系统

- **教程 ID：** BE-02
- **所属模块：** 03. 后端开发
- **学习优先级：** P0（核心）
- **前置知识：** [BE-01《编程基础与抽象机制》](01-programming-fundamentals.md)
- **适用版本：** Python 3，以 Python 3.14 官方文档及 Python 类型系统规范为参考基线，主要示例兼容 Python 3.11 及以上版本。
- **适用范围：** 后端开发、大模型应用、RAG、Agent 开发及通用软件开发。
- **最后更新日期：** 2026-12-07

## 1. 学习目标与知识体系

编程基础解决的是如何表示数据、描述计算过程和组织函数，而对象模型与类型系统进一步解决如何组织具有状态和行为的程序实体，以及如何建立不同程序组件之间的接口契约。

在 AI 全栈开发中，一个完整应用往往包含模型客户端、文档解析器、向量检索器、Agent 工具、业务服务等大量组件。随着系统复杂度增加，仅依靠函数、列表和字典难以清晰表达组件之间的职责和约束。

本篇主要涉及三个相互关联的知识层次。

![对象模型与类型系统的知识体系](assets/02-objects-and-typing/knowledge-map.svg)

对象模型描述语言如何实现对象及其行为，面向对象设计描述开发者如何利用这些机制组织代码，类型系统则负责表达数据类型与组件接口之间的约束。

学习完成后，应能够独立设计具有明确职责的类，理解继承与组合的取舍，使用抽象接口组织可替换组件，并通过类型注解、泛型及静态类型检查提高代码的可维护性。

## 2. 对象模型与类的基本机制

### 2.1 类、对象与实例

面向对象编程（Object-Oriented Programming，OOP）是一种将数据和相关行为组织在一起的编程方式。

类（Class）定义一类对象具有的属性和行为，实例（Instance）则是根据类创建的具体对象。例如，可以使用一个 `Conversation` 类表示 AI 应用中的会话。

```python
class Conversation:
    def __init__(self, conversation_id: str):
        self.id = conversation_id
        self.messages: list[str] = []

    def add_message(self, message: str) -> None:
        self.messages.append(message)


conversation = Conversation("conv-001")
conversation.add_message("你好")
```

其中，`Conversation` 是类，`conversation` 是实例，`id` 和 `messages` 是实例属性，`add_message()` 是实例方法。

![同一个类可以创建多个具有独立状态的实例](assets/02-objects-and-typing/class-and-instances.svg)

*同一个类可以创建多个具有独立状态的实例*

Python 的类本身也是对象。因此，类可以作为函数参数传递、作为返回值返回，也可以存储在容器中。

```python
print(type(conversation) is Conversation)  # True
print(type(Conversation) is type)          # True
```

普通实例由其所属的类描述，而普通类通常由 `type` 创建。负责创建类的类称为元类（Metaclass）。理解这一层关系即可，普通后端开发很少需要自行编写元类。参见 [Python Data Model](https://docs.python.org/3.14/reference/datamodel.html) 与 [Classes](https://docs.python.org/3.14/tutorial/classes.html)。

### 2.2 对象的创建与生命周期

Python 创建实例时，主要涉及两个特殊方法。

| 方法 | 职责 |
|---|---|
| `__new__()` | 创建并返回对象 |
| `__init__()` | 初始化已经创建的实例 |
| `__del__()` | 对象终结时可能执行的处理逻辑 |

通常只需要实现 `__init__()`，而不需要重写 `__new__()`。

![普通 Python 类的实例创建过程](assets/02-objects-and-typing/object-creation.svg)

*普通 Python 类的实例创建过程（简化）*

当 `__new__()` 返回该类的实例时，通常会继续执行 `__init__()`。`__init__()` 不负责返回实例，其返回值必须为 `None`。

另外，对象生命周期与外部资源生命周期需要明确区分。数据库连接、HTTP 客户端和文件对象不应依赖垃圾回收或 `__del__()` 自动释放，而应该通过显式关闭、上下文管理器或者应用生命周期机制进行管理。

### 2.3 类属性与实例属性

类属性定义在类上，由类及其相关实例共享访问；实例属性通常通过 `self` 在具体实例上创建。

```python
class ModelClient:
    provider = "OpenAI"

    def __init__(self, model: str):
        self.model = model


client1 = ModelClient("model-a")
client2 = ModelClient("model-b")

print(client1.provider)  # OpenAI
print(client2.provider)  # OpenAI

print(client1.model)     # model-a
print(client2.model)     # model-b
```

类属性适合表示类级别的默认值和共享常量，实例属性适合表示每个对象独有的状态。

需要特别注意可变类属性。

```python
class Conversation:
    messages = []

    def add_message(self, message: str):
        self.messages.append(message)


a = Conversation()
b = Conversation()

a.add_message("hello")

print(b.messages)  # ['hello']
```

这里的两个实例访问的是同一个类属性列表。

![错误：共享可变类属性；正确：独立实例属性](assets/02-objects-and-typing/class-vs-instance-attributes.svg)

正确做法是在 `__init__()` 中为每个实例创建独立列表。

```python
class Conversation:
    def __init__(self):
        self.messages: list[str] = []

    def add_message(self, message: str):
        self.messages.append(message)
```

在多用户 AI 应用中，这类问题可能造成聊天历史、工具执行记录以及 Agent 状态在不同用户之间意外共享。

### 2.4 实例方法、类方法与静态方法

Python 提供三种常见的方法形式。

| 方法类型 | 定义方式 | 自动绑定参数 | 主要用途 |
|---|---|---|---|
| 实例方法 | 普通 `def` | `self` | 访问实例状态 |
| 类方法 | `@classmethod` | `cls` | 替代构造方法、类级操作 |
| 静态方法 | `@staticmethod` | 无 | 与类相关的独立逻辑 |

例如：

```python
from typing import Self


class ModelConfig:
    def __init__(self, model: str, timeout: int):
        self.model = model
        self.timeout = timeout

    def describe(self) -> str:
        return f"{self.model}, timeout={self.timeout}"

    @classmethod
    def from_default(cls, model: str) -> Self:
        return cls(model, timeout=30)

    @staticmethod
    def is_valid_timeout(timeout: int) -> bool:
        return timeout > 0
```

调用方式如下：

```python
config = ModelConfig.from_default("model-a")

config.describe()
ModelConfig.is_valid_timeout(30)
```

类方法经常用于提供不同的对象创建入口，例如 `from_config()`、`from_dict()` 和 `from_file()`。

静态方法不会自动接收实例或类。如果一个函数与类本身没有明确的语义关系，将其定义为普通模块级函数通常更合适。

### 2.5 方法绑定与属性查找

调用实例方法时，Python 会自动将实例绑定到方法的第一个参数。

以下两种调用在这个例子中等价：

```python
config.describe()

ModelConfig.describe(config)
```

从实例访问普通类方法函数时，Python 通常会创建一个绑定方法（Bound Method），其中包含原始函数与对应的实例。

属性访问也不只是简单地查询字典。例如，访问 `obj.name` 时，Python 可能需要检查实例属性、类属性、继承关系和描述符。

![普通实例的属性读取优先级](assets/02-objects-and-typing/attribute-lookup.svg)

*普通实例的属性读取优先级，省略自定义属性访问机制及特殊情况*

描述符（Descriptor）是一种能够自定义属性访问行为的对象，通过 `__get__()`、`__set__()` 和 `__delete__()` 等特殊方法参与属性管理。

`property`、方法绑定以及部分 ORM 字段管理机制都与描述符有关。对于 AI 全栈开发岗位，能够理解框架如何利用属性访问机制即可，不必深入手动实现复杂描述符。参见 [Python Descriptor Guide](https://docs.python.org/3.14/howto/descriptor.html)。

### 2.6 特殊方法与语言协议

Python 使用特殊方法（Special Method）将语言语法与对象行为关联起来。这类方法通常具有双下划线名称，因此也称为 Dunder Method。

| 特殊方法 | 对应操作 | 用途 |
|---|---|---|
| `__init__` | 实例初始化 | 建立对象状态 |
| `__repr__` | `repr(obj)` | 调试信息 |
| `__str__` | `str(obj)` | 可读文本表示 |
| `__len__` | `len(obj)` | 获取长度 |
| `__getitem__` | `obj[key]` | 索引访问 |
| `__iter__` | `iter(obj)` | 支持迭代 |
| `__call__` | `obj()` | 使实例可调用 |
| `__eq__` | `a == b` | 自定义相等比较 |
| `__hash__` | `hash(obj)` | 支持哈希操作 |
| `__enter__`、`__exit__` | `with` | 管理资源生命周期 |

例如，可以将具有内部配置的工具对象设计为可调用对象。

```python
class TextNormalizer:
    def __init__(self, lowercase: bool = True):
        self.lowercase = lowercase

    def __call__(self, text: str) -> str:
        text = text.strip()

        if self.lowercase:
            text = text.lower()

        return text


normalize = TextNormalizer()

print(normalize("  HELLO  "))  # hello
```

这使得一个对象既可以保存自身配置，又可以像普通函数一样被调用，在数据处理流水线、机器学习组件和 Agent 工具中比较常见。

如果自定义对象的相等和哈希行为，还应保证相等的对象具有相同的哈希值，并避免在对象作为字典键期间修改影响其哈希值的状态。

## 3. 面向对象设计与接口抽象

### 3.1 封装

封装（Encapsulation）是指将对象的内部状态与实现细节组织在明确的边界内，通过公开接口提供必要的操作。

例如，一个对话对象不应允许调用者随意修改所有内部状态，而应提供明确的消息管理接口。

```python
class Conversation:
    def __init__(self):
        self._messages: list[str] = []

    def add_message(self, message: str) -> None:
        if not message.strip():
            raise ValueError("Message cannot be empty")

        self._messages.append(message)

    @property
    def messages(self) -> tuple[str, ...]:
        return tuple(self._messages)
```

调用者可以通过 `add_message()` 添加合法消息，通过 `messages` 读取消息快照。

Python 的属性访问约定如下。

| 命名方式 | 含义 |
|---|---|
| `name` | 公开属性 |
| `_name` | 约定为非公开属性 |
| `__name` | 触发名称改写（Name Mangling） |
| `__name__` | 通常为语言定义的特殊名称 |

Python 不像 Java 一样提供严格的 `private` 访问控制机制。双下划线主要用于减少继承体系中的名称冲突，并不构成安全边界。

封装的核心不是隐藏所有属性，而是控制对象状态的修改方式，使对象始终满足必要的业务约束。

### 3.2 继承

继承（Inheritance）允许子类复用、扩展或重写基类的行为。

```python
class BaseTool:
    def __init__(self, name: str):
        self.name = name

    def run(self, query: str) -> str:
        raise NotImplementedError


class SearchTool(BaseTool):
    def __init__(self):
        super().__init__("search")

    def run(self, query: str) -> str:
        return f"Search result for: {query}"
```

`SearchTool` 继承了 `BaseTool` 的名称属性，并重新实现了 `run()` 方法。

Python 中的 `super()` 会按照方法解析顺序（Method Resolution Order，MRO）查找后续实现，而不是简单地固定调用某个直接父类。这一点在多重继承中尤其重要。

```python
print(SearchTool.__mro__)
```

对于复杂的多重继承，Python 使用 C3 线性化算法确定一致的方法查找顺序。实际业务开发中，应尽量避免构建过深、过于复杂的继承体系。

### 3.3 多态

多态（Polymorphism）是指调用方通过统一接口操作不同类型的对象，而具体行为由实际对象决定。

```python
class SearchTool(BaseTool):
    def run(self, query: str) -> str:
        return f"Searching: {query}"


class SummaryTool(BaseTool):
    def run(self, query: str) -> str:
        return f"Summarizing: {query}"


def execute_tool(tool: BaseTool, query: str) -> str:
    return tool.run(query)
```

调用方只依赖 `run()` 接口，不需要为每一种工具编写不同的执行逻辑。

```python
search = SearchTool("search")
summary = SummaryTool("summary")

execute_tool(search, "设备维修手册")
execute_tool(summary, "设备维修手册")
```

![通过统一接口调用不同工具实现](assets/02-objects-and-typing/polymorphism.svg)

*通过统一接口调用不同工具实现*

多态是模型供应商切换、检索算法替换、Agent 工具注册及插件化系统的重要基础。

需要注意，接口可替换不仅要求方法名称和参数类型一致，还要求具体实现遵守相同的业务语义。

### 3.4 组合

组合（Composition）是指一个对象通过持有其他对象，并利用这些对象的能力实现自身功能。

例如，RAG 服务需要检索器和语言模型客户端，但 RAG 服务本身并不是检索器或语言模型。

```python
class RAGService:
    def __init__(self, retriever, llm):
        self.retriever = retriever
        self.llm = llm

    def answer(self, question: str) -> str:
        context = self.retriever.search(question)

        return self.llm.generate(
            f"Context: {context}\nQuestion: {question}"
        )
```

这里假设检索器和模型客户端已经实现相应接口。`RAGService` 通过组合将两种能力组织在一起，而不是继承它们。

![通过组合构建 RAG 服务](assets/02-objects-and-typing/composition.svg)

*通过组合构建 RAG 服务*

继承与组合的主要区别如下。

| 对比维度 | 继承 | 组合 |
|---|---|---|
| 关系 | Is-a | Has-a / Uses-a |
| 实现机制 | 子类扩展基类 | 对象持有其他对象 |
| 代码复用 | 复用基类实现 | 委托组件执行 |
| 实现耦合 | 通常相对较高 | 可以通过接口降低 |
| 组件替换 | 受继承体系影响 | 可以灵活替换依赖 |
| 典型场景 | 工具类型体系 | RAG、Agent 服务集成 |

在应用开发中，通常优先考虑组合。当多个对象确实具有稳定的类型层次、共同契约或基础实现时，再使用继承。

### 3.5 抽象基类

抽象基类（Abstract Base Class，ABC）用于明确一组子类必须提供的行为，并可以为子类提供公共实现。

Python 通过标准库 `abc` 支持抽象基类。

```python
from abc import ABC, abstractmethod


class BaseLLM(ABC):
    @abstractmethod
    def generate(self, prompt: str) -> str:
        ...


class MockLLM(BaseLLM):
    def generate(self, prompt: str) -> str:
        return f"Mock response: {prompt}"
```

调用：

```python
llm = MockLLM()
print(llm.generate("你好"))
```

如果子类没有实现全部抽象方法，则通常无法创建该子类的实例。

```python
class IncompleteLLM(BaseLLM):
    pass


# 抛出 TypeError
# llm = IncompleteLLM()
```

与直接在普通基类中抛出 `NotImplementedError` 相比，抽象基类能够更早发现子类没有实现必要方法的问题。

需要注意，ABC 只能约束抽象成员是否得到实现，不能自动证明实现的方法签名与业务行为完全正确。参见 [Python abc](https://docs.python.org/3/library/abc.html)。

### 3.6 鸭子类型

鸭子类型（Duck Typing）强调对象是否支持所需的操作，而不是对象是否继承某个特定基类。

```python
class LocalLLM:
    def generate(self, prompt: str) -> str:
        return "Local model response"


def chat(llm, prompt: str) -> str:
    return llm.generate(prompt)
```

即使 `LocalLLM` 没有继承 `BaseLLM`，只要它提供所需的 `generate()` 方法，就可以在运行时传入 `chat()`。

这种机制提高了组件之间的灵活性，但如果没有类型注解，调用方很难提前确认传入的对象是否提供正确接口。

后续介绍的 `Protocol` 正是将鸭子类型与静态类型检查结合起来的重要机制。

## 4. 数据对象与数据类

### 4.1 数据对象的设计

后端应用中并非所有类都需要复杂的行为。许多对象主要用于组织数据，例如模型响应、检索结果、任务状态、消息记录及应用内部配置。

使用普通类定义数据对象时，需要编写较多重复代码。

```python
class SearchResult:
    def __init__(self, content: str, score: float):
        self.content = content
        self.score = score
```

Python 标准库提供 `dataclasses`，用于简化这类数据对象的定义。

### 4.2 dataclass

数据类（Data Class）通过字段注解描述对象的数据结构，并自动生成常用特殊方法。

```python
from dataclasses import dataclass


@dataclass
class SearchResult:
    content: str
    score: float
    source: str = ""
```

使用方式如下：

```python
result = SearchResult(
    content="机器人设备维修手册",
    score=0.95,
)

print(result)
```

`@dataclass` 默认可以生成 `__init__()`、`__repr__()` 和 `__eq__()` 等方法，因此开发者可以将注意力集中在字段定义和业务语义上。参见 [Python dataclasses](https://docs.python.org/3.14/library/dataclasses.html)。

### 4.3 默认值与可变字段

当字段需要使用列表、字典等可变对象作为默认值时，应使用 `field(default_factory=...)`。

```python
from dataclasses import dataclass, field


@dataclass
class AgentState:
    messages: list[str] = field(default_factory=list)
    steps: list[str] = field(default_factory=list)
    metadata: dict[str, str] = field(default_factory=dict)
```

每次创建 `AgentState` 实例时，都会分别创建新的列表和字典，从而避免不同实例意外共享状态。

`field()` 还可以控制字段是否参与初始化、比较及对象字符串表示等行为。

### 4.4 不可变数据对象

对于需要保持稳定的数据，可以使用 `frozen=True`。

```python
@dataclass(frozen=True)
class ModelConfig:
    model: str
    temperature: float = 0.7
    timeout: int = 30
```

这种数据类会阻止普通的字段重新赋值，适合表示相对稳定的配置、标识以及内部值对象（Value Object）。

```python
from dataclasses import replace

config = ModelConfig(model="model-a")

new_config = replace(config, temperature=0.2)
```

`replace()` 创建应用字段变化后的新对象，而不是直接修改原对象。

但 `frozen=True` 不代表递归不可变。如果字段本身是列表或字典，内部对象仍然可能被修改。因此，需要真正稳定的数据结构时，可以进一步使用元组等不可变类型。

### 4.5 常见数据表示方式的选择

Python 应用中常见的数据表示方式包括普通字典、TypedDict、dataclass 和 Pydantic Model。

| 方式 | 静态类型契约 | 自动运行时验证 | 主要用途 |
|---|---|---|---|
| `dict` | 有限，可声明键值类型 | 无 | 动态键值数据 |
| `TypedDict` | 字段级契约 | 无 | 结构固定的字典 |
| `dataclass` | 支持 | 默认无 | 程序内部数据对象 |
| Pydantic Model | 支持 | 支持 | 外部数据验证与序列化 |

![一种典型的外部数据与内部对象组织方式](assets/02-objects-and-typing/data-boundary.svg)

*一种典型的外部数据与内部对象组织方式*

上述划分是一种工程设计策略，而非强制规定。简单应用也可以直接在内部使用 Pydantic Model，不必为了形式上的分层而重复创建大量数据对象。

Pydantic 的字段约束、数据转换、运行时验证及 JSON Schema 机制由后续[《数据建模与数据验证》](06-pydantic.md)专题讲解。

## 5. 类型注解与静态类型系统

### 5.1 动态类型与静态类型检查

Python 是动态类型语言，对象的类型在运行过程中参与操作判断，而名称可以绑定到不同类型的对象。

```python
value = 100
value = "hello"
```

类型注解（Type Annotation）允许开发者显式描述变量、函数参数、返回值及对象属性的预期类型。

```python
def calculate_tokens(text: str) -> int:
    return len(text)
```

但是，Python 默认不会强制执行类型注解。

```python
def double(value: int) -> int:
    return value * 2


print(double("hello"))
# hellohello
```

虽然代码违反了声明的类型契约，但运行时依然可以执行字符串乘法。

Python 这种允许动态类型与静态类型逐步结合的方式称为渐进式类型（Gradual Typing）。开发者可以使用 mypy、Pyright 等静态类型检查器，在不执行代码的情况下发现一部分类型错误。参见 [Python typing](https://docs.python.org/3.14/library/typing.html)。

![静态类型检查与程序运行是两个不同的过程](assets/02-objects-and-typing/static-vs-runtime.svg)

*静态类型检查与程序运行是两个不同的过程*

### 5.2 常用类型注解

现代 Python 可以直接使用内置类型和标准库中的类型构造表达常见数据结构。

| 类型注解 | 含义 |
|---|---|
| `str` | 字符串 |
| `int` | 整数 |
| `float` | 浮点数 |
| `bool` | 布尔值 |
| `list[str]` | 字符串列表 |
| `dict[str, int]` | 字符串到整数的映射 |
| `tuple[str, int]` | 固定结构的二元组 |
| `tuple[str, ...]` | 任意长度的字符串元组 |
| `set[str]` | 字符串集合 |
| `str \| int` | 字符串或整数 |
| `str \| None` | 字符串或空值 |
| `Sequence[str]` | 支持序列读取的字符串容器 |
| `Mapping[str, int]` | 支持映射读取的键值容器 |
| `Callable[[str], int]` | 接收字符串并返回整数的可调用对象 |

例如：

```python
from collections.abc import Sequence


def join_context(chunks: Sequence[str]) -> str:
    return "\n".join(chunks)
```

这里使用 `Sequence[str]` 而不是 `list[str]`，意味着调用方可以传入列表、元组等符合接口要求的序列。

如果函数只需要读取数据，就不应无必要地将参数限制为某个具体可变容器类型。

### 5.3 联合类型、可空类型与 Literal

联合类型（Union Type）表示一个值可以属于多个候选类型。

```python
def normalize_id(value: str | int) -> str:
    return str(value)
```

可空类型则用于表示某个值可能不存在。

```python
def find_document(document_id: str) -> str | None:
    ...
```

以下两个注解含义相同。

```python
from typing import Optional

name: Optional[str]
name: str | None
```

需要区分可空值与可省略参数。

```python
def request(model: str | None):
    ...
```

这里的 `model` 必须传入，只是允许传入 `None`。

```python
def request(model: str | None = None):
    ...
```

这里才允许调用者省略参数。

对于有限的合法取值，可以使用 `Literal`。

```python
from typing import Literal

TaskStatus = Literal[
    "pending",
    "running",
    "completed",
    "failed",
]


def update_status(status: TaskStatus) -> None:
    ...
```

静态类型检查器可以发现不在上述集合中的字符串字面量，但运行时仍需根据实际输入边界执行验证。

### 5.4 Any 与 object

`Any` 和 `object` 都可以用于描述未知或范围较宽的类型，但二者具有不同的静态语义。

```python
from typing import Any


def process_any(value: Any):
    return value.upper()


def process_object(value: object):
    return value.upper()  # 静态类型检查错误
```

`Any` 会放宽相关位置的类型检查，允许执行几乎任意操作。`object` 则要求调用方只能使用所有普通对象均支持的行为，或者先判断具体类型。

```python
def process(value: object) -> str:
    if isinstance(value, str):
        return value.upper()

    return str(value)
```

| 类型 | 核心含义 |
|---|---|
| `Any` | 类型信息未知，允许放宽静态检查 |
| `object` | 可以接收普通对象，但必须遵守明确的类型约束 |

在工程中，应尽量避免将 `Any` 作为默认解决方案，否则大量类型信息可能随着函数调用不断丢失。

### 5.5 类型别名与业务标识

类型别名（Type Alias）可以为复杂类型提供更加清晰的名称。

```python
Embedding = list[float]
Metadata = dict[str, str]


def similarity(a: Embedding, b: Embedding) -> float:
    ...
```

Python 3.12 开始还支持新的类型别名语法。

```python
type Embedding = list[float]
```

普通类型别名不会创建独立的静态业务类型。如果需要区分底层表示相同但业务含义不同的值，可以使用 `NewType`。

```python
from typing import NewType

UserId = NewType("UserId", int)
DocumentId = NewType("DocumentId", int)


def get_document(document_id: DocumentId):
    ...
```

这样，静态类型检查器可以帮助发现将 `UserId` 错误传给 `DocumentId` 参数的问题。但 `NewType` 不会自动验证 ID 是否真实存在或用户是否具有访问权限。

### 5.6 TypedDict

`TypedDict` 用于为具有固定字段结构的字典提供静态类型契约。

```python
from typing import Literal, NotRequired, TypedDict


class Message(TypedDict):
    role: Literal["user", "assistant", "system"]
    content: str
    name: NotRequired[str]
```

使用示例：

```python
message: Message = {
    "role": "user",
    "content": "查询设备维修记录",
}
```

静态类型检查器可以根据声明发现必填字段缺失、字段类型错误及部分非法键名问题。

需要注意，`NotRequired[str]` 与 `str | None` 不同。

| 声明 | 含义 |
|---|---|
| `name: str` | 字段必须存在且为字符串 |
| `name: str \| None` | 字段必须存在，但允许为空 |
| `name: NotRequired[str]` | 字段可以不存在，存在时应为字符串 |

`TypedDict` 在运行时仍然使用普通字典，并不会自动执行字段验证。它非常适合描述 Agent 状态、消息结构、工具结果及其他以字典作为底层表示的数据。参见 [Python typing](https://docs.python.org/3.14/library/typing.html#typing.TypedDict)。

## 6. 泛型与类型推导

### 6.1 泛型的基本原理

泛型（Generic）用于描述可以适用于不同数据类型，同时保留类型之间关联关系的代码。

例如，一个函数用于获取序列中的第一个元素。如果输入是字符串列表，返回值应该是字符串；如果输入是整数列表，返回值应该是整数。

```python
from collections.abc import Sequence
from typing import TypeVar

T = TypeVar("T")


def first(items: Sequence[T]) -> T:
    return items[0]
```

静态类型检查器可以根据调用参数推导 `T` 的具体类型。

```python
name = first(["Alice", "Bob"])
number = first([1, 2, 3])
```

![泛型通过类型参数保留输入与输出之间的类型关联](assets/02-objects-and-typing/generic-type-inference.svg)

*泛型通过类型参数保留输入与输出之间的类型关联*

如果使用 `Any` 描述返回值，类型检查器将无法准确追踪返回数据的类型。泛型的主要价值在于代码复用的同时保留类型信息。

当然，泛型并不能证明所有运行时前置条件。例如，向 `first()` 传入空列表仍然会产生 `IndexError`。

### 6.2 泛型类

泛型不仅适用于函数，还适用于类。

例如，可以为不同类型的业务操作定义统一结果结构。

```python
from dataclasses import dataclass
from typing import Generic, TypeVar

T = TypeVar("T")


@dataclass
class Result(Generic[T]):
    success: bool
    data: T | None = None
    error: str | None = None
```

使用方式如下：

```python
text_result = Result[str](
    success=True,
    data="模型生成结果",
)

count_result = Result[int](
    success=True,
    data=100,
)
```

`Result[str]` 和 `Result[int]` 复用了相同的数据结构，但保持了内部数据类型的区别。

对于 Python 3.12 及以上版本，也可以采用更加简洁的新式泛型语法。

```python
@dataclass
class Result[T]:
    success: bool
    data: T | None = None
    error: str | None = None
```

两种写法在常见使用场景中承担相同的泛型职责。参见 [PEP 695](https://peps.python.org/pep-0695/)。

### 6.3 类型参数约束

泛型参数并不一定允许任意类型，还可以设置上界或候选类型约束。

```python
from typing import TypeVar

T = TypeVar("T", bound=BaseTool)


def register_tool(tool: T) -> T:
    # 此处省略实际注册逻辑
    return tool
```

这里的 `T` 必须满足 `BaseTool` 的类型约束，同时保留传入对象的具体子类型信息。

也可以将类型参数限制在一组候选类型中。

```python
Text = TypeVar("Text", str, bytes)


def concat(a: Text, b: Text) -> Text:
    return a + b
```

这个函数可以处理两个字符串或者两个字节串，但不应混合使用两种类型。

### 6.4 协变、逆变与不变

当两个类型之间存在继承关系时，其泛型类型之间不一定具有相同的兼容关系。这涉及型变（Variance）。

假设 `SearchTool` 是 `BaseTool` 的子类，那么不同泛型容器可能具有以下特征。

| 型变 | 含义 | 典型场景 |
|---|---|---|
| 协变（Covariance） | 保持原有子类型方向 | 只读序列 `Sequence` |
| 逆变（Contravariance） | 反转子类型方向 | 可调用对象的参数类型 |
| 不变（Invariance） | 不直接继承原有兼容关系 | 可变列表 `list` |

例如：

```python
search_tools: list[SearchTool] = [
    SearchTool("search")
]


def add_summary(tools: list[BaseTool]) -> None:
    tools.append(SummaryTool("summary"))
```

如果允许将 `list[SearchTool]` 直接作为 `list[BaseTool]` 使用，`add_summary()` 就可能向原本只允许搜索工具的列表中添加摘要工具。

这正是可变列表通常采用不变类型关系的原因。

相反，如果函数只需要读取工具，可以使用协变的 `Sequence`。

```python
from collections.abc import Sequence


def execute_all(
    tools: Sequence[BaseTool],
    query: str,
) -> list[str]:
    return [tool.run(query) for tool in tools]


execute_all(search_tools, "设备故障")
```

对于日常 AI 应用开发，理解这一设计原因以及如何选择只读接口即可，不必深入复杂的型变推导规则。

### 6.5 类型收窄

类型收窄（Type Narrowing）是指根据条件判断，将一个范围较宽的类型缩小为更具体的类型。

```python
def process(value: str | int) -> str:
    if isinstance(value, str):
        return value.upper()

    return str(value)
```

在 `if` 分支中，类型检查器可以推导 `value` 是字符串，因此允许调用 `upper()`。

![条件判断为静态类型检查提供更具体的类型信息](assets/02-objects-and-typing/type-narrowing.svg)

*条件判断为静态类型检查提供更具体的类型信息*

常用的类型收窄方式包括 `isinstance()`、`is None`、`Literal` 判别字段和提前返回。

对于复杂的自定义类型判断，还可以使用 `TypeGuard`，或者 Python 3.13 引入的 `TypeIs`。两者具有不同的类型收窄规则，普通应用中应优先采用直观的内置判断方式。参见 [Python typing](https://docs.python.org/3.14/library/typing.html) 与 [Python Typing Specification](https://typing.python.org/en/latest/spec/)。

此外，`typing.cast()` 只是向类型检查器声明某个值应视为指定类型，不会在运行时执行实际转换或验证，因此不应该用于替代真实的数据验证。

### 6.6 可调用对象与 ParamSpec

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

### 6.7 迭代器与生成器的类型契约

BE-02 已介绍类型注解与结构化接口。对于迭代型数据，应按实际接口需求选择抽象类型。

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

## 7. Protocol 与结构化类型

### 7.1 名义类型与结构化类型

面向对象类型系统中存在两种重要的类型兼容思想。

**名义类型（Nominal Typing）** 主要依据显式声明的类型关系判断兼容性，例如一个类是否继承某个基类。

**结构化类型（Structural Typing）** 主要依据对象是否具有兼容的属性、方法及类型签名判断兼容性。

Python 的 `Protocol` 用于描述结构化类型接口，将传统鸭子类型的灵活性与静态类型检查结合起来。

### 7.2 Protocol 的定义与实现

假设一个 AI 应用需要接入多个模型供应商，但不希望所有供应商适配器都必须继承同一个内部基类。

可以定义统一的模型协议：

```python
from typing import Protocol


class LLMClient(Protocol):
    def generate(self, prompt: str) -> str:
        ...
```

不同客户端只需要实现符合要求的方法。

```python
class CloudLLM:
    def generate(self, prompt: str) -> str:
        return "Cloud model response"


class LocalLLM:
    def generate(self, prompt: str) -> str:
        return "Local model response"


class MockLLM:
    def generate(self, prompt: str) -> str:
        return "Mock response"
```

业务代码只依赖协议。

```python
def chat(llm: LLMClient, prompt: str) -> str:
    return llm.generate(prompt)
```

上述三个客户端均不需要显式继承 `LLMClient`，但只要其方法签名满足协议要求，静态类型检查器就可以认为它们与该接口兼容。参见 [PEP 544](https://peps.python.org/pep-0544/)。

![多个独立实现满足同一个 Protocol 接口](assets/02-objects-and-typing/structural-protocol.svg)

*多个独立实现满足同一个 Protocol 接口*

### 7.3 Protocol 与异步接口

在 AI 应用开发中，模型调用、知识检索以及外部工具执行通常需要支持异步操作。

可以通过异步方法定义相应的类型契约。

```python
from typing import Protocol


class AsyncLLMClient(Protocol):
    async def generate(self, prompt: str) -> str:
        ...


class AsyncRetriever(Protocol):
    async def search(self, query: str) -> list[str]:
        ...
```

业务服务不必了解具体实现使用的是 HTTP 客户端、模型 SDK 还是本地推理服务，只需要遵循接口定义。

```python
async def answer(
    retriever: AsyncRetriever,
    llm: AsyncLLMClient,
    question: str,
) -> str:
    documents = await retriever.search(question)
    context = "\n".join(documents)

    return await llm.generate(
        f"Context: {context}\nQuestion: {question}"
    )
```

这里关注的是异步接口的类型表达，协程调度、事件循环以及并发执行机制由 [BE-04《并发与异步编程》](04-concurrency.md) 负责讲解。

### 7.4 Protocol 的运行时检查

默认情况下，`Protocol` 主要用于静态类型检查。若需要在运行时进行有限的接口判断，可以使用 `@runtime_checkable`。

```python
from typing import Protocol, runtime_checkable


@runtime_checkable
class SupportsGenerate(Protocol):
    def generate(self, prompt: str) -> str:
        ...


client = CloudLLM()

print(isinstance(client, SupportsGenerate))
# True
```

但是，这种运行时检查主要判断所需成员是否存在，不能完整验证方法参数、返回类型和业务语义。

因此，它不能替代工具参数验证、安全检查、权限判断或正式的运行时数据验证。

### 7.5 ABC、Protocol 与普通函数的选择

| 对比维度 | ABC | Protocol | 普通函数接口 |
|---|---|---|---|
| 核心机制 | 抽象基类 | 结构化类型 | 函数签名 |
| 是否通常需要继承 | 是 | 否 | 否 |
| 静态类型检查 | 支持 | 支持 | 支持 |
| 强制实现抽象方法 | 支持 | 默认不支持 | 不适用 |
| 共享基础实现 | 适合 | 可以，但非主要目的 | 有限 |
| 适合场景 | 统一组件体系 | 可替换组件与适配器 | 无状态的独立行为 |

例如，内部 Agent 工具框架需要统一工具初始化流程、名称注册和生命周期管理时，可以采用 ABC。模型客户端、检索器和存储适配器需要支持多个独立实现时，通常适合采用 Protocol。简单的文本清洗或数据转换则可以直接使用普通函数。

没有必要将所有功能都封装为类，也没有必要为每个类都额外定义一个 Protocol。

## 8. 静态类型检查与工程应用

### 8.1 静态类型检查器

静态类型检查器会分析 Python 源代码、类型注解以及第三方依赖提供的类型信息，尝试在程序运行之前发现类型契约不一致的问题。

Python 常用的类型检查工具包括：

| 工具 | 主要用途 |
|---|---|
| mypy | Python 项目的静态类型检查 |
| Pyright | 静态类型检查与类型推断 |
| Pylance | VS Code 中的 Python 语言支持与类型分析 |
| Ruff | 代码检查与格式化，不等同于完整类型检查器 |

例如：

```python
def get_score(document: str) -> float:
    return 0.95


score: int = get_score("维修手册")
```

Python 可以直接执行这段代码，但静态类型检查器可以发现返回值 `float` 与变量声明 `int` 不一致。

静态类型检查也能够发现组件接口错误。

```python
class InvalidLLM:
    def generate(self, prompt: str) -> int:
        return 100


# 静态类型检查错误
chat(InvalidLLM(), "你好")
```

虽然 `InvalidLLM` 具有同名方法，但其返回值类型不符合此前定义的 `LLMClient` 协议。

### 8.2 类型推断与第三方类型信息

并非所有局部变量都需要显式标注类型。静态类型检查器可以根据赋值表达式、函数返回值和上下文进行类型推断。

```python
name = "robot"  # 推断为 str
count = 10      # 推断为 int
scores = [0.8, 0.9]  # 推断为 list[float]
```

通常应重点标注公共函数参数、返回值、重要对象属性以及模块之间的接口。

对于第三方库，类型检查器可能通过以下方式获取类型信息：

| 类型信息来源 | 说明 |
|---|---|
| 源代码中的类型注解 | 直接描述函数和类的类型 |
| `.pyi` 类型存根 | 单独描述模块及接口的类型 |
| `py.typed` | 标识发行包提供相应类型信息 |
| 第三方类型存根包 | 为缺少完整注解的库补充类型信息 |

具体的类型检查器安装、配置和项目工具链管理由 [BE-03《开发环境与依赖管理》](03-environment-and-dependencies.md) 讲解。

### 8.3 静态类型检查的能力边界

类型检查能够发现一部分代码错误，但无法保证程序的完整正确性。

| 问题 | 静态类型检查能否解决 |
|---|---|
| 函数参数类型错误 | 通常可以 |
| 返回值类型不匹配 | 通常可以 |
| 对象缺少必要接口 | 通常可以 |
| 可空值未正确处理 | 通常可以 |
| HTTP 请求实际超时 | 不可以 |
| 数据库中记录不存在 | 不可以 |
| 模型输出不符合业务要求 | 不可以 |
| 用户越权访问资源 | 不可以 |
| 检索结果相关性不足 | 不可以 |

![不同质量保障机制具有各自独立的职责](assets/02-objects-and-typing/quality-boundaries.svg)

*不同质量保障机制具有各自独立的职责*

一个可靠的后端系统需要同时建立静态类型约束、运行时数据验证、业务规则及软件测试，不能仅依赖其中一种机制。

## 9. AI 应用中的对象与类型设计

### 9.1 一个典型的 RAG 组件设计

以下示例将前面介绍的 dataclass、Protocol、组合及类型注解组织起来，展示 AI 应用中常见的组件设计方式。

首先，定义检索结果的数据对象和检索器接口。

```python
from dataclasses import dataclass
from typing import Protocol


@dataclass(frozen=True)
class Document:
    content: str
    source: str
    score: float


class Retriever(Protocol):
    def search(
        self,
        query: str,
        limit: int = 5,
    ) -> list[Document]:
        ...


class LLMClient(Protocol):
    def generate(self, prompt: str) -> str:
        ...
```

然后定义业务服务。

```python
class RAGService:
    def __init__(
        self,
        retriever: Retriever,
        llm: LLMClient,
    ):
        self.retriever = retriever
        self.llm = llm

    def answer(self, question: str) -> str:
        documents = self.retriever.search(question)

        context = "\n".join(
            doc.content for doc in documents
        )

        prompt = (
            f"参考资料：\n{context}\n\n"
            f"用户问题：{question}"
        )

        return self.llm.generate(prompt)
```

最后，定义具体组件。这里使用模拟实现，重点展示接口组织，而不是实际的检索和模型调用过程。

```python
class MockRetriever:
    def search(
        self,
        query: str,
        limit: int = 5,
    ) -> list[Document]:
        return [
            Document(
                content="设备应按照维护规程定期检查。",
                source="设备维护手册",
                score=0.95,
            )
        ][:limit]


class MockLLM:
    def generate(self, prompt: str) -> str:
        return "模拟回答：请按照维护规程定期检查设备。"
```

组装并调用服务：

```python
service = RAGService(
    retriever=MockRetriever(),
    llm=MockLLM(),
)

answer = service.answer("设备应该如何维护？")

print(answer)
```

![接口、数据对象、业务服务与可替换实现之间的关系](assets/02-objects-and-typing/rag-component-design.svg)

*接口、数据对象、业务服务与可替换实现之间的关系*

这种设计具有以下特点：`Document` 负责描述数据结构，`Retriever` 和 `LLMClient` 负责声明组件契约，`RAGService` 负责组合能力与实现业务流程，具体适配器负责实现技术细节。

未来可以将模拟检索器替换为 PostgreSQL + pgvector 检索器，将模拟模型替换为真实模型 SDK，而不需要改变 `RAGService` 的核心接口。

这种设计也是依赖注入（Dependency Injection）的基础。FastAPI 中的依赖注入机制、应用分层及依赖方向等内容将在 [BE-07《FastAPI 与 Web 服务》](07-fastapi.md)和 [BE-12《后端应用架构》](12-backend-architecture.md)中进一步讲解。

### 9.2 AI 全栈开发中的常见应用

| 应用场景 | 推荐机制 |
|---|---|
| 多模型供应商接入 | Protocol、组合 |
| Agent 工具统一管理 | ABC、Protocol、多态 |
| 文档解析器切换 | Protocol、组合 |
| 检索结果与模型响应 | dataclass、泛型 |
| Agent 字典状态 | TypedDict |
| 任务状态与消息角色 | Literal |
| 应用内部配置 | dataclass、不可变对象 |
| HTTP 请求与 LLM 输出 | Pydantic |
| 测试替身与模拟组件 | Protocol、依赖注入 |
| 数据处理与算法工具 | 普通函数、Callable |

对于 AI 应用开发，面向对象设计的目标并不是构建复杂的类体系，而是使模型、算法、工具及业务逻辑具有明确边界，并能够独立测试、替换和组合。

### 9.3 常见工程错误

| 常见错误 | 改进方式 |
|---|---|
| 将用户状态定义为可变类属性 | 使用独立实例属性 |
| 为所有功能创建类 | 无状态逻辑优先使用函数 |
| 通过多层继承实现所有复用 | 优先考虑组合 |
| 业务逻辑直接绑定具体模型 SDK | 依赖精简抽象接口 |
| 使用 `Any` 消除所有类型错误 | 明确类型契约及真实数据结构 |
| 认为类型注解会自动校验输入 | 使用运行时数据验证 |
| 认为 dataclass 默认验证字段类型 | 根据输入边界选择验证机制 |
| 认为 `frozen=True` 实现深度不可变 | 明确内部字段的可变性 |
| 使用 `cast()` 替代数据转换 | 执行实际转换与验证 |
| 为每个类都定义抽象接口 | 仅在存在明确抽象需求时使用 |

## 10. 知识自检

### 知识掌握进度

**对象模型**

- [ ] 理解类、实例、类型和对象之间的关系
- [ ] 理解 __new__ 与 __init__ 的区别
- [ ] 区分类属性与实例属性，避免共享状态
- [ ] 理解实例方法、类方法和静态方法
- [ ] 理解方法绑定、属性查找与常见特殊方法

**面向对象设计**

- [ ] 理解封装、继承、多态与组合
- [ ] 能够解释为什么通常优先使用组合
- [ ] 能够使用 ABC 定义抽象基类
- [ ] 理解鸭子类型与结构化类型

**数据对象与类型系统**

- [ ] 掌握 dataclass、field 和 frozen 的用法
- [ ] 区分静态类型注解与运行时数据验证
- [ ] 掌握 Union、Literal、Any、object 和 TypedDict
- [ ] 理解泛型及输入输出类型关系
- [ ] 理解协变、不变与类型收窄

**工程应用**

- [ ] 能够使用 Protocol 定义可替换组件接口
- [ ] 能够区分 ABC、Protocol 和普通函数的适用场景
- [ ] 理解 mypy、Pyright 等静态检查工具的作用
- [ ] 能够利用数据对象、接口抽象和组合设计 AI 应用组件

## 参考资料

| 参考资料 | 主要内容 |
|---|---|
| [Python 官方文档：Data Model](https://docs.python.org/3.14/reference/datamodel.html) | 对象模型、特殊方法及语言行为 |
| [Python 官方教程：Classes](https://docs.python.org/3.14/tutorial/classes.html) | 类、属性、继承及面向对象机制 |
| [Python Descriptor Guide](https://docs.python.org/3.14/howto/descriptor.html) | 描述符、属性查找及方法绑定 |
| [Python abc](https://docs.python.org/3/library/abc.html) | 抽象基类 |
| [Python dataclasses](https://docs.python.org/3.14/library/dataclasses.html) | 数据类及字段管理 |
| [Python typing](https://docs.python.org/3.14/library/typing.html) | 类型注解及标准类型工具 |
| [Python Typing Specification](https://typing.python.org/en/latest/spec/) | Python 静态类型系统规范 |
| [PEP 544](https://peps.python.org/pep-0544/) | Protocol 与结构化子类型 |
| [PEP 695](https://peps.python.org/pep-0695/) | 新式泛型语法 |
| [mypy Documentation](https://mypy.readthedocs.io/en/stable/) | 静态类型检查 |
| [Pyright](https://github.com/microsoft/pyright) | 静态类型分析工具 |
