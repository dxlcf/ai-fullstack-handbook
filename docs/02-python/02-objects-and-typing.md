---
read_date: null
is_read: false
mastery: null
---

# Python 对象模型与类型注解

- **教程 ID：** PY-02
- **所属模块：** Python 与软件开发
- **学习优先级：** P0
- **前置知识：** [PY-01《Python 语言基础》](01-python-fundamentals.md)
- **适用版本：** Python 3，以 Python 3.14 官方文档及 Python 类型系统规范为参考基线（查阅日期：2026-11-29）。较新语法和标准库功能单独注明最低版本。
- **适用范围：** AI 全栈开发、后端开发、大模型应用、Agent 工具接口与通用 Python 软件工程。

## 1. 学习目标与适用范围

在科研代码中，我们经常直接使用函数、字典和列表表示算法与数据。而在一个持续运行的 AI 应用中，还需要回答更多问题：如何让不同的模型客户端具有一致的接口？如何避免多个 Agent 实例意外共享状态？如何明确哪些工具参数必须存在？如何在不运行程序的情况下发现一部分接口错误？

Python 对象模型（Object Model）解释对象、类、属性、方法和语言操作之间的关系；面向对象设计（Object-Oriented Design）帮助我们组织状态、行为与依赖；类型注解（Type Annotation）则提供描述数据与接口契约的统一方式。这三者相互关联，但属于不同层次。

学习完成后，应能够解释类与实例的关系、属性查找与方法绑定、继承和组合的取舍、对象可变性与复制、数据类的机制，以及名义类型与结构化类型、泛型、类型收窄和静态检查等核心知识。

本篇以语言原理和工程设计为主。赋值、内置类型、容器、函数与作用域的基础语义已由 [PY-01《Python 语言基础》](01-python-fundamentals.md) 讲解。迭代器、生成器、装饰器及上下文管理器的完整机制归 [PY-03《Python 进阶机制》](03-advanced-python.md)，项目级类型检查器配置与工具链归 [PY-05《Python 项目工程化》](05-python-engineering.md)；Pydantic 运行时数据验证归 [BE-02《Pydantic 与数据验证》](../04-backend/02-pydantic.md)，FastAPI 依赖注入归 [BE-03《FastAPI 与 Web 服务》](../04-backend/03-fastapi.md)，模型结构化输出归 [LM-06《结构化输出与 Function Calling》](../06-llm/06-structured-output-and-tool-calling.md)。

## 2. Python 的对象模型

### 2.1 对象、类和类型

Python 中的数值、字符串、容器、函数、类和模块均以对象或对象间关系的形式存在。PY-01 已介绍对象的身份、类型、值与名称绑定。此处重点关注对象的类型怎样决定其行为。

类（Class）定义一种对象类型，可描述实例所具有的属性和行为；实例（Instance）是某个类创建的具体对象。类自身也是对象，因此可以赋值给名称、作为参数传递、存入容器。

```python
class Device:
    pass

device = Device()
print(type(device) is Device)  # True
print(isinstance(device, Device))  # True
print(type(Device) is type)  # True
print(isinstance(Device, type))  # True
```

在普通类中，实例的类型是该类，而类的类型通常是内置的 `type`。创建类的类称为元类（Metaclass）；`type` 是通常使用的元类，抽象基类等机制可以使用其他元类。理解这一层关系即可，本篇不深入自定义元类。

类定义语句会在运行时执行类体，并根据形成的命名空间等信息创建类对象。它不是只存在于编译阶段的声明。`object` 是普通 Python 类继承体系的根基类。

### 2.2 从对象到状态与行为

假设一个系统需要管理设备的状态。使用一个字典能够保存设备编号和状态，但如果更新状态需要检查业务规则，将数据和操作组织成类可能更适合。

```python
class Device:
    def __init__(self, device_id: str) -> None:
        self.device_id = device_id
        self.status = "idle"

    def start(self) -> None:
        if self.status != "idle":
            raise ValueError("device is not idle")
        self.status = "running"

device = Device("M001")
device.start()
print(device.status)  # running
```

这里的状态转移只是内存中的教学示例，不代表真实设备控制操作。`self.device_id` 和 `self.status` 是实例属性，`start()` 是实例方法。类将相关数据和操作组织为一个具有明确职责的单元。

`self` 是实例方法第一个参数的惯用名称，并非 Python 保留字。示例中的 `: str` 和 `-> None` 是类型注解，其静态语义将在第 8 节说明。

并不是每个函数或数据结构都必须封装成类。对于无状态的数据转换，独立函数往往更简单；对于有生命周期、状态不变量及明确行为的实体或组件，类通常更有表达力。

### 2.3 对象创建：`__new__` 与 `__init__`

执行 `Device("M001")` 时，普通类实例化过程概念上包含创建和初始化两个阶段：

1. `__new__(cls, ...)` 负责返回新对象，或返回其他对象。
2. 如果 `__new__` 返回的是该类的实例（包括其子类实例），通常继续调用相应的 `__init__(self, ...)` 初始化它。
3. 类调用返回得到的对象。

```python
class Example:
    def __new__(cls, value: int):
        instance = super().__new__(cls)
        return instance

    def __init__(self, value: int) -> None:
        self.value = value

example = Example(42)
print(example.value)  # 42
```

此处以普通 `type` 实例化机制为例；自定义元类可能改变类调用行为。`__init__` 必须返回 `None`，不能用返回值替换实例。如果 `__new__` 返回的不是该类实例，就不会按上述方式初始化。

日常业务开发通常只需实现 `__init__`。`__new__` 更常见于不可变类型的构造及特殊实例化需求。不要为普通数据对象无必要地自定义它。

## 3. 属性、方法与封装

### 3.1 类属性与实例属性

类属性存放在类对象的命名空间中，实例属性属于特定实例。访问实例属性时，Python 可能继续到类及其基类查找。

```python
class Retriever:
    default_limit = 5

    def __init__(self, name: str) -> None:
        self.name = name

a = Retriever("a")
b = Retriever("b")

print(a.default_limit, b.default_limit)  # 5 5
a.default_limit = 10
print(a.default_limit, b.default_limit)  # 10 5

Retriever.default_limit = 8
print(a.default_limit, b.default_limit)  # 10 8
```

在这个没有特殊属性管理逻辑的例子中，给 `a.default_limit` 赋值创建了同名实例属性，遮蔽了类属性，而没有修改 `Retriever.default_limit`。实例属性并非类属性的自动副本。

可变类属性尤其容易造成状态污染：

```python
class BadSession:
    messages = []

first = BadSession()
second = BadSession()
first.messages.append("hello")
print(second.messages)  # ['hello']
```

如果需要实例独立状态，应在初始化时创建：

```python
class Session:
    def __init__(self) -> None:
        self.messages: list[str] = []

first = Session()
second = Session()
first.messages.append("hello")
print(second.messages)  # []
```

类级常量、明确需要共享的只读配置或类级计数器可以作为类属性。不要把本应属于单次请求、用户会话或 Agent 实例的可变状态放在类级容器中。实例独立也不自动意味着线程安全；并发问题归 PY-04。

### 3.2 实例方法、类方法与静态方法

| 方法 | 定义形式 | 调用时自动传入 | 常见职责 |
| --- | --- | --- | --- |
| 实例方法 | `def method(self, ...)` | 实例 | 读取或修改实例状态 |
| 类方法 | `@classmethod` + `def method(cls, ...)` | 类 | 替代构造入口、类级行为 |
| 静态方法 | `@staticmethod` + `def method(...)` | 无 | 与类概念紧密相关但不依赖实例或类状态的操作 |

```python
class Reading:
    def __init__(self, value: float) -> None:
        self.value = value

    def exceeds(self, threshold: float) -> bool:
        return self.value > threshold

    @classmethod
    def from_text(cls, raw: str):
        return cls(float(raw))

    @staticmethod
    def is_valid_range(value: float) -> bool:
        return 0 <= value <= 100

reading = Reading.from_text("72.5")
print(reading.exceeds(70))            # True
print(Reading.is_valid_range(101))    # False
```

替代构造方法使用 `cls(...)` 而不是硬编码 `Reading(...)`，在子类兼容构造参数的前提下可保留多态。静态方法没有自动绑定的 `self` 或 `cls`；如果一个函数与类的语义关系不强，把它保留为模块级函数通常更加自然。

### 3.3 方法绑定机制

普通类中的函数支持描述符协议，因此从实例访问该函数时会得到绑定方法（Bound Method）。下面两种调用在此例中等价：

```python
class Counter:
    def __init__(self) -> None:
        self.value = 0

    def increment(self, amount: int = 1) -> int:
        self.value += amount
        return self.value

counter = Counter()
print(counter.increment(2))          # 2
print(Counter.increment(counter, 3)) # 5

method = counter.increment
print(method.__self__ is counter)  # True
print(method.__func__ is Counter.increment)  # True
```

绑定方法保留原函数与实例的关联。因此，可以将 `counter.increment` 作为回调交给其他代码，而不必再次手动传入 `counter`。这一概念对事件回调和工具函数封装非常重要。

### 3.4 封装、属性命名与 property

封装（Encapsulation）将状态和行为组织到边界明确的组件中，使调用方通过稳定接口使用功能，而不必依赖内部实现细节。

Python 没有与某些静态语言完全相同的私有成员访问限制。单前导下划线 `_value` 表示内部使用约定；类体中以至少两个下划线开头、且不以两个下划线结尾的名称通常经过名称改写（Name Mangling）。例如 `__value` 在 `Device` 中通常被改写为 `_Device__value`。这主要用于避免继承中的名称冲突，不是安全隔离机制。

`property` 可以将属性访问与受控的读取、修改逻辑结合：

```python
class SearchOptions:
    def __init__(self, limit: int = 5) -> None:
        self.limit = limit

    @property
    def limit(self) -> int:
        return self._limit

    @limit.setter
    def limit(self, value: int) -> None:
        if not 1 <= value <= 100:
            raise ValueError("limit out of range")
        self._limit = value

options = SearchOptions()
options.limit = 10
print(options.limit)  # 10
```

在该例中，初始化也通过 setter，确保示例范围约束统一生效。类型注解本身不会执行类型检查；若接收不可信输入，仍需显式验证其类型。`property` 适合表达属性不变量或计算属性，但不应把耗时网络调用、不可逆操作隐藏在看似简单的属性访问中。

省略 setter 可以限制常规赋值路径，但不能将整个对象变成不可变对象，也不能提供安全边界。

## 4. 属性查找与描述符

### 4.1 属性访问不是简单的字典读取

访问 `obj.name` 时，Python 不一定只读取实例字典。类属性、继承关系、描述符和自定义属性访问钩子都可能参与。

描述符（Descriptor）是定义了 `__get__`、`__set__` 或 `__delete__` 中至少一种方法的对象。通常将描述符放在类属性上，由属性访问机制触发它的方法。

- 数据描述符（Data Descriptor）：定义 `__set__` 或 `__delete__`；具有 `__get__` 的数据描述符在普通实例读取时优先于同名实例字典项。`property` 是典型的数据描述符，即使没有 setter，它也具有控制赋值的机制。
- 非数据描述符（Non-data Descriptor）：只定义 `__get__` 的描述符。普通 Python 函数属于此类，因此实例的同名属性可以遮蔽普通方法。

### 4.2 普通实例属性查找顺序

对于使用默认属性访问机制的普通实例，可以把 `obj.name` 的读取理解为以下过程：

1. 沿 `type(obj)` 的方法解析顺序（MRO，见第 5 节）寻找第一个同名类属性。
2. 如果该类属性是具有读取方法的数据描述符，调用其 `__get__`。
3. 否则，检查实例字典（如果实例具有字典）。
4. 如果找到的类属性是非数据描述符，调用其 `__get__`；若只是普通类属性，则直接取得该属性。
5. 如果常规属性读取引发 `AttributeError`，普通点号访问可以调用类上定义的 `__getattr__` 作为后备；仍无法提供结果则引发异常。

![图 1 普通 Python 实例的属性查找优先级](assets/02-objects-and-typing/01-attribute-lookup.svg)

*图 1　普通实例属性读取的概念流程。先定位 MRO 中第一个匹配的类属性，再比较描述符与实例属性的优先级；这里不包含自定义 `__getattribute__`、类对象自身的属性查找及特殊方法隐式查找等不同路径。*

```python
class Example:
    @property
    def label(self) -> str:
        return "property"

    def action(self) -> str:
        return "method"

obj = Example()
obj.__dict__["label"] = "instance value"
obj.__dict__["action"] = "instance value"

print(obj.label)   # property
print(obj.action)  # instance value
```

这个例子故意直接修改实例字典，仅用于展示查找优先级，不是推荐的业务编程方式。`label` 的数据描述符优先于实例字典，而普通函数形成的非数据描述符可以被实例字典中的同名项遮蔽。

### 4.3 描述符如何复用属性逻辑

```python
class NonNegative:
    def __set_name__(self, owner, name):
        self.storage_name = "_" + name

    def __get__(self, instance, owner=None):
        if instance is None:
            return self
        return getattr(instance, self.storage_name)

    def __set__(self, instance, value):
        if value < 0:
            raise ValueError("value must be non-negative")
        setattr(instance, self.storage_name, value)

class Metrics:
    count = NonNegative()

    def __init__(self, count: int) -> None:
        self.count = count

metrics = Metrics(3)
print(metrics.count)  # 3
```

描述符对象由类共享，但真实数据存放在每个实例的 `_count` 属性中。`__set_name__` 在通常的类创建过程中通知属性名称，便于确定存储位置。这里仅演示非负约束，不是完整的数值校验器。

许多 ORM、属性管理和框架机制会用到描述符思想。理解协议即可，不必在普通业务代码中大量手写描述符。

### 4.4 `__getattribute__`、`__getattr__` 与 `__slots__`

`__getattribute__` 拦截普通实例属性读取；`__getattr__` 通常是读取失败时的后备。重写前者时如果再次使用 `self.some_attr`，可能触发无限递归，一般应通过基类实现访问必要属性。

```python
class Settings:
    def __getattr__(self, name: str):
        if name == "timeout":
            return 30
        raise AttributeError(name)

settings = Settings()
print(settings.timeout)  # 30
```

不要让 `__getattr__` 对任意拼错的属性名都返回 `None`，这会掩盖错误并影响 `hasattr()` 等机制。

普通实例通常有 `__dict__` 保存动态属性。`__slots__` 可以声明允许的实例字段，并在适当的继承结构下省去实例字典，通常有助于减少大量小对象的内存开销。

```python
class Point:
    __slots__ = ("x", "y")

    def __init__(self, x: float, y: float) -> None:
        self.x = x
        self.y = y
```

如果继承链中存在实例字典或子类未正确声明 slots，动态属性仍可能存在。slots 也不等于不可变、私有或安全隔离。应根据实际对象数量、兼容性及测量结果决定是否使用，而不是把它当作普遍优化规则。

## 5. 继承、多态与组合

### 5.1 继承与方法重写

继承（Inheritance）让子类建立在基类行为和接口之上；方法重写（Overriding）允许子类替换继承的方法。

```python
class DocumentLoader:
    def load(self, source: str) -> str:
        raise NotImplementedError

class TextLoader(DocumentLoader):
    def load(self, source: str) -> str:
        return source.strip()

def ingest(loader: DocumentLoader, source: str) -> str:
    return loader.load(source)

print(ingest(TextLoader(), " hello "))  # hello
```

这是一个只处理内存文本的简化例子。调用方依赖统一的 `load()` 接口，而实际执行的行为由对象类型决定。这种通过统一接口调用不同实现的能力称为多态（Polymorphism）。

继承表达的是可替换关系，而不是简单的代码复用技巧。子类应尊重基类承诺的参数、返回值、错误与业务约束。里氏替换原则（Liskov Substitution Principle）的工程含义是：依赖基类契约的调用方，不应因为换成合规子类而被破坏。静态类型兼容是这一原则的一部分，但不能证明完整业务语义。

Python 不支持仅通过连续定义同名方法、按参数类型自动选择实现的传统重载方式。后面的 `typing.overload` 用于描述静态调用签名，并不提供运行时自动派发。

### 5.2 super 与基类初始化

```python
class BaseClient:
    def __init__(self, name: str) -> None:
        self.name = name

class ModelClient(BaseClient):
    def __init__(self, name: str, model: str) -> None:
        super().__init__(name)
        self.model = model

client = ModelClient("client-a", "example-model")
print(client.name, client.model)  # client-a example-model
```

当子类自行定义 `__init__` 时，基类初始化逻辑不会自动追加执行。`super()` 返回一个代理，通过 MRO 定位后续适用的实现；在单继承例子中，它通常表现为调用父类方法，但并不等同于固定指向某个直接父类。

### 5.3 多重继承与 MRO

Python 支持多个基类。为了确定属性和方法的查找顺序，Python 使用 C3 线性化生成方法解析顺序（Method Resolution Order，MRO）。C3 保持合理的局部基类顺序和单调性；不兼容的继承关系可能在创建类时引发 `TypeError`。

```python
class Root:
    def run(self) -> list[str]:
        return ["Root"]

class Left(Root):
    def run(self) -> list[str]:
        return ["Left"] + super().run()

class Right(Root):
    def run(self) -> list[str]:
        return ["Right"] + super().run()

class Combined(Left, Right):
    def run(self) -> list[str]:
        return ["Combined"] + super().run()

print([cls.__name__ for cls in Combined.__mro__])
# ['Combined', 'Left', 'Right', 'Root', 'object']

print(Combined().run())
# ['Combined', 'Left', 'Right', 'Root']
```

在这个菱形继承中，`Left` 的 `super().run()` 对 `Combined` 实例会继续到 `Right`，而不是直接跳到 `Root`。要实现协作式多重继承，各参与类需要采用兼容的参数约定，并正确继续调用 `super()`。只使用 `super()` 并不能自动保证任意多个基类协作正确。

Mixin 是为类添加有限横切能力的辅助基类，通常职责较小。业务领域不宜构建过深的继承树或依赖难以理解的多重初始化链；优先使用明确接口和组合。

### 5.4 组合与依赖方向

组合（Composition）通过持有其他对象并委托它们完成工作，将复杂功能拆分成独立组件。广义上这里讨论对象之间的持有与委托关系，并不要求组件生命周期完全由持有者控制。

```python
class SearchBackend:
    def search(self, query: str) -> list[str]:
        return [f"result for {query}"]

class SearchService:
    def __init__(self, backend: SearchBackend) -> None:
        self.backend = backend

    def answer(self, query: str) -> str:
        results = self.backend.search(query)
        return "; ".join(results)

service = SearchService(SearchBackend())
print(service.answer("motor"))  # result for motor
```

`SearchService` 持有搜索组件，而不是继承搜索组件。它的职责是组织查询及结果处理。后续可以替换搜索实现，而不必让服务成为搜索引擎的子类型。这里仅介绍语言层的构造参数与组合；框架依赖注入机制归 BE-03。

| 方式 | 适用场景 | 主要代价 |
| --- | --- | --- |
| 继承 | 真实子类型关系、统一基础行为 | 基类与子类耦合，可能产生复杂 MRO |
| 组合 | 组件替换、能力委托、组合多个独立职责 | 需要明确组件接口及装配方式 |
| 独立函数 | 无状态转换、局部算法 | 不直接表达长期状态及对象生命周期 |

模型客户端、检索器、工具执行器和结果格式化器通常适合通过组合协作。只有当对象确实满足统一的可替换契约时，再考虑继承。

### 5.5 抽象基类与鸭子类型

抽象基类（Abstract Base Class，ABC）可通过 `abc` 模块表达需要实现的抽象方法。

```python
from abc import ABC, abstractmethod

class Model(ABC):
    @abstractmethod
    def generate(self, prompt: str) -> str:
        ...

class EchoModel(Model):
    def generate(self, prompt: str) -> str:
        return prompt

print(EchoModel().generate("hello"))  # hello
```

正常情况下，仍有未实现抽象方法的 ABC 子类不能实例化。但 ABC 的运行时抽象检查不会完整验证参数类型、返回值或业务行为；其签名契约仍需要静态检查和测试。ABC 也支持注册虚拟子类等机制，因此 `isinstance` 成立不一定意味着所有行为都经过验证。

鸭子类型（Duck Typing）强调关注对象是否支持所需行为，而不要求它必须属于某个具体类。Python 的许多内置操作都依赖这种思想。对于不应强制第三方实现继承统一基类的接口，可使用第 10 节介绍的 `Protocol` 明确结构化类型契约。

## 6. 特殊方法与语言协议

### 6.1 特殊方法如何连接语法与对象行为

特殊方法（Special Method）通常以双下划线开头和结尾，也称 dunder 方法。它们使自定义对象能够参与 Python 内置语法和操作。

| 特殊方法 | 典型触发方式 | 职责 |
| --- | --- | --- |
| `__repr__` | `repr(obj)` | 开发和调试表示 |
| `__str__` | `str(obj)`、`print(obj)` | 面向读者的可读表示 |
| `__eq__` | `a == b` | 值相等语义 |
| `__hash__` | `hash(obj)` | 哈希值 |
| `__bool__`、`__len__` | `bool(obj)`、条件判断 | 真值语义 |
| `__getitem__` | `obj[key]` | 索引或键访问 |
| `__contains__` | `x in obj` | 成员判断 |
| `__call__` | `obj(...)` | 可调用对象 |
| `__add__` 等 | `a + b` 等 | 运算符行为 |

隐式特殊方法查找通常在对象的类型上进行，而不是简单等价于对实例执行同名点号访问。例如 `len(obj)` 通常不会使用仅临时放在 `obj.__dict__` 中的 `__len__`。不要将第 4 节的普通属性查找流程不加区分地套用到所有语言操作。

```python
class Batch:
    def __init__(self, items: list[str]) -> None:
        self.items = list(items)

    def __len__(self) -> int:
        return len(self.items)

    def __repr__(self) -> str:
        return f"Batch(size={len(self)})"

batch = Batch(["a", "b"])
print(len(batch))  # 2
print(bool(batch))  # True
print(repr(batch))  # Batch(size=2)
```

当没有 `__bool__` 时，Python 可以使用 `__len__` 判断真值；两者都没有时，普通实例通常为真。`__bool__` 应返回布尔值，`__len__` 应返回非负整数。

`__repr__` 和 `__str__` 应避免意外暴露密钥、个人数据或完整敏感请求。调试表示的职责是帮助定位状态，而不是无条件打印对象内部所有内容。

### 6.2 相等与哈希契约

```python
class DeviceKey:
    def __init__(self, device_id: str) -> None:
        self.device_id = device_id

    def __eq__(self, other: object) -> bool:
        if not isinstance(other, DeviceKey):
            return NotImplemented
        return self.device_id == other.device_id

a = DeviceKey("M001")
b = DeviceKey("M001")
print(a == b)  # True
print(a is b)  # False
# hash(a) 会引发 TypeError：这里没有定义可用的 __hash__
```

上例说明可以按业务字段定义值相等，而不要求对象身份相同。`NotImplemented` 是供二元运算与比较机制使用的特殊返回值，不是 `NotImplementedError` 异常，也不等价于 `False`。对于不支持的操作数组合，返回它可使解释器尝试合适的后续比较或运算路径。此处 `__eq__` 的 `bool` 注解表示常见布尔结果；不支持的比较按数据模型约定返回 `NotImplemented`。

如果类重写 `__eq__` 而未提供 `__hash__`，Python 通常将其标记为不可哈希。可哈希对象必须遵守：相等对象具有相同哈希值，且对象的哈希值在生命周期内保持稳定。不同对象可以有相同哈希值，因此哈希相同不等于值相等。

不应将可能改变的业务字段作为可变对象的哈希依据，否则字典、集合可能无法正确定位该对象。对固定标识，可使用不可变值对象或经过合理设计的冻结数据类。

### 6.3 协议的两个含义

Python 的运行时语言协议指对象支持某组操作所需的行为约定，例如长度、可迭代、可调用等。`typing.Protocol` 则用于表达静态类型系统中的结构化子类型约束，两者相关但并非完全同一概念。

迭代协议（`__iter__`、`__next__`）、上下文管理协议（`__enter__`、`__exit__`）及相关资源生命周期在 PY-03 系统讲解；这里不展开其执行细节。

## 7. 对象可变性、复制与数据类

### 7.1 共享状态与对象所有权

PY-01 已说明赋值不是对象复制。对自定义对象而言，需要进一步决定：哪些状态由当前对象拥有？哪些状态故意共享？哪些输入只能读取？

```python
class Session:
    def __init__(self, messages: list[str]) -> None:
        self.messages = list(messages)

source = ["user"]
session = Session(source)
source.append("assistant")

print(session.messages)  # ['user']
```

构造器创建新的外层列表，避免调用者继续修改原列表时改变实例状态。因为示例元素是不可变字符串，这种浅层复制足以隔离列表结构。如果元素是嵌套字典或其他可变对象，就需要进一步分析共享关系。

对象所有权在 Python 中通常由设计约定表达，不是语言的独占所有权类型系统。读者应明确函数是否修改输入、对象是否共享资源，以及何时创建新的状态，而不是默认复制所有对象。

### 7.2 浅复制、深复制和不可变表示

```python
from copy import copy, deepcopy

original = {"messages": [{"role": "user"}]}
shallow = copy(original)
deep = deepcopy(original)

print(shallow is original)  # False
print(shallow["messages"] is original["messages"])  # True
print(deep["messages"] is original["messages"])     # False

shallow["messages"][0]["role"] = "assistant"
print(original["messages"][0]["role"])  # assistant
print(deep["messages"][0]["role"])      # user
```

| 操作 | 对象关系 | 典型用途 |
| --- | --- | --- |
| 赋值 | 共享原对象 | 明确需要别名 |
| 浅复制（Shallow Copy） | 复制外层复合对象，内部成员可能共享 | 独立修改容器结构 |
| 深复制（Deep Copy） | 根据对象复制规则递归复制成员 | 需要复制嵌套的纯数据状态 |
| 不可变表示 | 避免直接修改自身值 | 固定配置、标识、值对象 |

`deepcopy()` 使用 memo 记录本次复制中已经处理的对象，能够处理许多循环引用并保留复制图内部的别名关系。它不是无条件把每个成员都变成不同对象：不可变对象、函数以及自定义复制行为可能继续共享；文件、套接字等资源也不能简单深复制。

对包含模型客户端、数据库连接或大型张量的对象，盲目深复制可能失败、消耗过多资源或破坏预期共享关系。优先按职责分离业务状态和资源句柄，对真正需要独立的状态进行明确复制或重建。自动垃圾回收不应替代外部资源的显式管理。

### 7.3 数据类的作用

数据类（Data Class）是 Python 标准库 `dataclasses` 提供的类构造工具，自 Python 3.7 起可用。它使用类体中的字段注解等信息，按选项生成 `__init__`、`__repr__`、`__eq__` 等常见方法，减少重复代码。

```python
from dataclasses import dataclass, field

@dataclass
class Document:
    doc_id: str
    text: str
    tags: list[str] = field(default_factory=list)

first = Document("d1", "motor maintenance")
second = Document("d2", "inspection")

first.tags.append("manual")
print(second.tags)  # []
```

`default_factory=list` 使需要默认值的实例分别创建列表，避免共享可变默认对象。Python 3.11 起，数据类会拒绝部分不可哈希对象作为字段的直接默认值，用作识别可变默认值的近似规则；它不是对所有可变性情况的完整证明。

数据类的字段注解不会自动验证传入数据的类型。`Document(123, None)` 在没有附加验证时可能成功构造对象，尽管这与静态契约不符。

### 7.4 字段配置、后置初始化与类变量

```python
from dataclasses import dataclass, field
from typing import ClassVar

@dataclass
class SearchQuery:
    query: str
    limit: int = 5
    normalized_query: str = field(init=False)
    max_limit: ClassVar[int] = 100

    def __post_init__(self) -> None:
        self.normalized_query = self.query.strip()
        if not self.normalized_query:
            raise ValueError("query cannot be empty")
        if not 1 <= self.limit <= self.max_limit:
            raise ValueError("invalid limit")
```

生成的 `__init__` 通常会在字段初始化后调用 `__post_init__`，因此可以补充字段计算与必要的不变量检查。若没有生成 `__init__`，则不能假定 `__post_init__` 自动调用。

`field(init=False)` 表示该字段不作为生成构造器的参数；`ClassVar` 将类变量与实例字段区分开，数据类不会把它作为普通实例字段处理。常见配置还包括：

| 参数 | 含义 |
| --- | --- |
| `repr=False` | 不在生成的调试表示中展示此字段 |
| `compare=False` | 不纳入生成的比较方法 |
| `kw_only=True` | 相应构造参数仅能按关键字传入（相关功能自 3.10 起） |
| `slots=True` | 生成 slots 形式的数据类（3.10 起） |
| `order=True` | 按配置字段生成顺序比较方法 |

`repr=False` 不是敏感信息保护机制；对象仍可通过其他访问或序列化方式暴露该字段。

### 7.5 冻结数据类与值对象

```python
from dataclasses import dataclass, replace

@dataclass(frozen=True)
class ModelOptions:
    model: str
    temperature: float = 0.2

base = ModelOptions("example-model")
modified = replace(base, temperature=0.5)

print(base.temperature)      # 0.2
print(modified.temperature)  # 0.5
```

`frozen=True` 模拟只读实例字段，普通字段重新赋值通常引发 `FrozenInstanceError`。它并非深度不可变：如果字段引用列表，列表本身仍可修改；也不是不可绕过的安全限制。

`dataclasses.replace()` 创建同类新对象并应用指定字段变化，不等于递归深复制。Python 3.13 新增 `copy.replace()`，也支持数据类、命名元组及实现相应协议的对象。数据类中 `eq=True` 与 `frozen=True` 一起通常使框架生成哈希方法；若字段本身不可哈希，实际哈希调用仍可能失败。可变数据类默认不生成可用的哈希方法。不要为了能放入集合就随意使用 `unsafe_hash=True`。

真正适合值对象的字段通常由不可变且语义稳定的值组成。若需要冻结一组字符串，可考虑元组或 frozenset，但仍需按具体契约选择。

### 7.6 dict、TypedDict、dataclass 与运行时模型

| 表示方式 | 主要职责 | 自动运行时验证 |
| --- | --- | --- |
| 普通 dict | 动态键值数据 | 无 |
| TypedDict | 为字典字段提供静态结构约束 | 无 |
| dataclass | 数据对象及生成的通用方法 | 无通用类型验证 |
| 普通类 | 自定义状态、行为与生命周期 | 仅执行显式编写的逻辑 |
| Pydantic 模型 | 外部输入解析、运行时数据验证及序列化等 | 按模型定义和配置执行 |

`dataclasses.asdict()` 会递归转换部分内置容器和嵌套数据类，并对其他对象执行深复制；它不等同于简单浅复制，也不保证输出可以直接作为 JSON。外部数据的 Schema、序列化和 Pydantic 具体机制在 BE-02 讲解。

## 8. 类型注解与渐进式类型系统

### 8.1 动态类型与静态检查可以共存

Python 是动态类型语言，运行时通过对象的类型和操作语义执行程序。类型注解允许在保持动态运行机制的同时，逐步引入静态类型检查，这种思路称为渐进式类型（Gradual Typing）。

```python
def double(value: int) -> int:
    return value * 2

print(double(3))       # 6
print(double("ha"))    # haha；静态类型检查应报告不兼容实参
```

第二次调用虽然违反了声明的契约，但运行时字符串乘整数是合法操作。默认 Python 解释器不会因为函数参数注解而拒绝调用。

因此需要区分以下三种检查：

| 层次 | 执行时机 | 能解决的问题 | 不能保证的内容 |
| --- | --- | --- | --- |
| 静态类型检查 | 编辑、分析或提交前 | 不兼容参数、返回类型、属性或容器类型等 | 外部输入真实有效、所有运行时路径正确 |
| Python 运行时类型行为 | 执行过程中 | 操作是否被实际对象支持 | 业务约束与完整输入契约 |
| 显式运行时验证 | 接收或转换真实数据时 | 类型、范围、格式与业务字段约束 | 整个系统行为必然正确 |

类型提示不是运行时访问控制、权限检查或数据验证机制。来自 HTTP、数据库、文件及 LLM 工具调用的数据必须在适当的信任边界验证。

### 8.2 基本注解与容器注解

```python
name: str = "search"
limit: int = 5
scores: list[float] = [0.8, 0.9]
labels: set[str] = {"manual", "report"}
record: dict[str, int] = {"count": 3}
point: tuple[float, float] = (1.0, 2.0)
words: tuple[str, ...] = ("a", "b", "c")

def format_score(score: float, digits: int = 2) -> str:
    return f"{score:.{digits}f}"
```

内置容器 `list[T]`、`dict[K, V]` 等语法自 Python 3.9 起支持。`tuple[float, float]` 表示固定长度且各位置类型明确的元组；`tuple[str, ...]` 表示任意长度的字符串元组。`-> None` 表示函数预期不返回有意义的值。

注解不等于初始化。`count: int` 仅声明注解，并不会为名称自动创建整数值。读取尚未绑定的名称仍可能报错。

### 8.3 联合类型与可空值

```python
def render(value: str | int) -> str:
    return str(value)

def find_title(doc_id: str) -> str | None:
    titles = {"d1": "Maintenance manual"}
    return titles.get(doc_id)
```

`X | Y` 表示值可能属于任一成员类型，自 Python 3.10 起可使用；早期兼容写法为 `Union[X, Y]`。`Optional[T]` 等价于 `T | None`，表示值允许为 `None`，不是指调用时可以省略参数。

例如 `def f(x: int | None) -> None: ...` 仍然要求传入 `x`；只有指定默认值（如 `x: int | None = None`）或使用其他参数机制，调用方才可以省略参数。

### 8.4 Any、object 与类型推断

| 类型 | 静态含义 | 工程选择 |
| --- | --- | --- |
| `object` | 任意普通 Python 对象，但仅可直接假定其具有共同的对象接口 | 不知道具体类型，使用前需要收窄或验证 |
| `Any` | 交给动态类型机制处理，静态检查器对许多操作不再施加限制 | 难以准确描述的动态边界，尽量控制传播 |
| 明确类型或联合类型 | 描述预期数据或操作集合 | 已知契约的业务接口 |

```python
from typing import Any

def render_unknown(value: object) -> str:
    if isinstance(value, str):
        return value.upper()
    return str(value)

def render_dynamic(value: Any) -> str:
    return value.upper()  # 运行时仍可能失败
```

类型检查器可以根据赋值、返回值、上下文等进行类型推断，所以并不需要为每个简单局部变量添加注解。但对于跨模块接口、空容器、复杂分支及关键业务对象，显式注解有助于稳定契约。`Any` 的风险在于它可能沿返回值、容器或参数传播，使原本可检查的代码失去保护。

### 8.5 类型别名与名义标识

```python
from typing import NewType

# Python 3.12 及以上
type DocumentScores = dict[str, float]

UserId = NewType("UserId", str)
DocumentId = NewType("DocumentId", str)

def load_document(doc_id: DocumentId) -> str:
    return f"document {doc_id}"

doc_id = DocumentId("d1")
print(load_document(doc_id))
# load_document(UserId("u1"))  # 静态类型错误
```

类型别名为复杂类型提供更清楚的名称，但不引入不同的静态数据类型。`type Alias = ...` 是 Python 3.12 新语法；较早版本可使用适当的赋值式别名或 `TypeAlias`。

`NewType` 则让静态检查器区分原本同一底层类型的不同业务标识。调用 `DocumentId("d1")` 在运行时返回原值，不自动检查字符串格式，也不是创建一个独立的 str 子类实例。需要真实运行时封装与验证时，应考虑普通类、数据类等其他方案。

### 8.6 其他常见类型构造

| 构造 | 用途 |
| --- | --- |
| `Literal["ok", "error"]` | 约束有限的具体字面值 |
| `Final` | 表达名称不应再次绑定或属性不应被重写的静态意图 |
| `ClassVar` | 区分属于类的变量与实例属性 |
| `Annotated[T, metadata]` | 为类型附加元数据，基础静态类型仍是 T |
| `Self` | 表示与当前实例所属类一致的类型，适合返回自身或类构造方法（3.11 起） |
| `Callable[[int], str]` | 表达接收整数、返回字符串的可调用接口 |
| `type[T]` | 表达类对象而不是该类的实例 |

这些构造本身一般不执行完整运行时约束。例如 `Final` 不会阻止解释器再次赋值，`Annotated` 的元数据只有被具体工具或框架解释时才具有相应效果。`Callable` 适合简单签名；需要描述关键字专用参数等复杂调用契约时，可以使用可调用协议。

## 9. 泛型、类型参数与类型收窄

### 9.1 为什么需要泛型

如果一个函数返回输入序列中的第一个元素，仅使用 `object` 或 `Any` 无法准确表达输入元素类型与返回类型之间的对应关系。泛型（Generic）通过类型参数保留这种关联。

```python
from collections.abc import Sequence
from typing import TypeVar

T = TypeVar("T")

def first(items: Sequence[T]) -> T:
    return items[0]

number = first([1, 2, 3])     # 静态类型 int
text = first(["a", "b", "c"]) # 静态类型 str
```

泛型不自动处理空序列；空输入仍会引发 `IndexError`。类型参数描述类型关系，而不是证明所有业务前置条件。

Python 3.12 起支持新的类型参数语法，同一函数可写成：

```python
from collections.abc import Sequence

def first[T](items: Sequence[T]) -> T:
    return items[0]
```

前一种写法兼容较早的 Python 3 版本（此处使用的 `Sequence[T]` 来自 Python 3.9 起可直接下标化的 collections.abc 类型），后一种更紧凑。需要根据项目目标解释器和类型检查器的支持情况选择。

### 9.2 泛型类

```python
from dataclasses import dataclass
from typing import Generic, TypeVar

T = TypeVar("T")

@dataclass
class Result(Generic[T]):
    value: T
    source: str

text_result: Result[str] = Result("hello", "model")
count_result: Result[int] = Result(3, "database")
```

`Result[str]` 与 `Result[int]` 描述同一泛型类的不同类型参数组合。这样既可复用结果结构，又保留内部数据类型。注解不能保证运行时一定收到相应类型；也不能将 `isinstance(obj, list[str])` 当作容器内容的运行时检查，这类参数化泛型通常不能直接用在 `isinstance` 的第二参数中。

### 9.3 类型参数的上界与约束

类型参数的上界（Bound）要求实参类型符合某个上界，并尽量保留合适的具体子类型信息。约束（Constraints）则要求类型参数求解为给定的有限候选类型之一。

```python
from typing import TypeVar

class Document:
    pass

class PdfDocument(Document):
    pass

D = TypeVar("D", bound=Document)

def preserve(document: D) -> D:
    return document

pdf = preserve(PdfDocument())  # 保留 PdfDocument 类型信息

S = TypeVar("S", str, bytes)

def repeat(value: S) -> S:
    return value * 2
```

约束型参数的求解可能将候选类型的子类提升为对应的约束类型。上界、约束、普通联合类型不是相同机制：泛型的价值是表达不同参数位置或返回位置之间的关系，而不仅是列举允许类型。

### 9.4 协变、逆变与不变

型变（Variance）描述当 `Dog` 是 `Animal` 的子类型时，`Container[Dog]` 和 `Container[Animal]` 之间是否也具有子类型关系。

- 协变（Covariance）：保持子类型方向。
- 逆变（Contravariance）：反转子类型方向。
- 不变（Invariance）：不能仅凭元素子类型关系进行这两种替换。

```python
from collections.abc import Sequence

class Animal:
    pass

class Dog(Animal):
    pass

class Cat(Animal):
    pass

def inspect_animals(animals: Sequence[Animal]) -> int:
    return len(animals)

dogs: list[Dog] = [Dog()]
print(inspect_animals(dogs))  # 1；Sequence 对元素类型协变

def add_cat(animals: list[Animal]) -> None:
    animals.append(Cat())

# add_cat(dogs)  # 静态类型错误：list 的元素类型不变
```

如果 `list[Dog]` 可以无条件作为 `list[Animal]` 传入，接收者就可能向其中添加一只 Cat，破坏原列表的元素契约。因此可读且不要求元素写入的接口往往可以更宽松地接受输入类型。例如只读取序列时可以使用 `Sequence[T]`，只读取映射时可考虑 `Mapping[K, V]`（其值类型协变，键类型并非同样协变）。

函数类型在可替换关系中通常对参数类型逆变、对返回类型协变：能够处理所有 Animal 的函数，也能够处理 Dog；返回 Dog 的函数可以用于预期返回 Animal 的位置。实际签名还要考虑参数名、参数种类、数量和默认值等。

传统 `TypeVar` 可通过 `covariant=True` 或 `contravariant=True` 显式声明适用泛型类的型变；Python 3.12 新式泛型类的类型参数支持自动推断型变。不要根据名称猜测型变，应以类型定义及规范为准。

### 9.5 类型收窄与用户定义判断

类型收窄（Type Narrowing）根据条件信息将一个较宽的静态类型缩小为更具体的类型。

```python
def normalize(value: str | None) -> str:
    if value is None:
        return ""
    return value.strip()

def describe(value: str | int) -> str:
    if isinstance(value, str):
        return value.upper()
    return str(value + 1)
```

静态检查器通常能够根据 `is None`、`isinstance` 等条件判断分支类型。复杂表达式、别名、可变状态和回调边界可能影响收窄结果，各检查器在细节上也可能存在差异。

```python
from typing import TypeGuard

def is_string_list(value: list[object]) -> TypeGuard[list[str]]:
    return all(isinstance(item, str) for item in value)

def combine(values: list[object]) -> str:
    if is_string_list(values):
        return ", ".join(values)
    return ""
```

`TypeGuard` 自 Python 3.10 起提供，允许函数用布尔结果告知检查器某个参数已经通过特定类型判断。它主要收窄真分支，并可表达不符合普通子类型关系的收窄。Python 3.13 起的 `TypeIs` 要求目标类型与输入类型满足相应兼容关系，并支持真、假两侧的类型收窄。

这些注解只向检查器表达判断的含义，不会自动检查函数是否真的验证了所有元素。若可变容器在检查后通过其他别名被修改，已建立的结论可能失效。关键边界应考虑复制或不可变表示，而非依靠收窄替代数据验证。

### 9.6 cast 与 overload

`typing.cast(T, value)` 向静态检查器声明将值视为 T，在运行时直接返回原值，不执行转换或验证。因此只有在拥有充分外部证据时才应使用它。

```python
from typing import cast

raw: object = "hello"
text = cast(str, raw)
print(text.upper())  # HELLO；这里的 cast 没有做运行时检查
```

有些函数的返回类型随输入类型变化，可用 `@overload` 提供多个静态签名，再编写一个真实运行时实现。

```python
from typing import overload

@overload
def convert(value: int) -> str: ...

@overload
def convert(value: str) -> int: ...

def convert(value: int | str) -> str | int:
    if isinstance(value, int):
        return str(value)
    return int(value)

text = convert(42)  # 静态类型 str
number = convert("42")  # 静态类型 int
```

该实现仍可能因无法解析的字符串引发 `ValueError`。overload 描述调用类型关系，不根据实参自动选择多个函数体，也不证明输入值在业务上合法。

## 10. Protocol 与结构化类型

### 10.1 名义类型和结构化类型

名义子类型（Nominal Subtyping）主要根据声明的继承关系判断类型是否可替换；结构化子类型（Structural Subtyping）根据对象是否具备兼容的成员和方法签名判断其是否满足契约。

传统鸭子类型关注运行时能力，`typing.Protocol` 则使结构化接口可以被静态检查。它特别适合模型客户端、检索器和工具等具有多种独立实现的组件。

```python
from typing import Protocol

class Retriever(Protocol):
    def search(self, query: str, *, limit: int) -> list[str]:
        ...

class LocalRetriever:
    def search(self, query: str, *, limit: int) -> list[str]:
        return [query][:limit]

def retrieve(retriever: Retriever, query: str) -> list[str]:
    return retriever.search(query, limit=5)

print(retrieve(LocalRetriever(), "motor"))  # ['motor']
```

`LocalRetriever` 没有继承 `Retriever`，但其方法签名与协议兼容，因此静态检查器可以接受该实现。调用方依赖的是搜索能力，而不是某个具体厂商或某个具体类。

类型兼容不仅要检查方法名，也要考虑调用者能够使用的参数、返回值及成员的读写方式。例如如果协议允许 `limit` 以关键字方式传入，实现却不支持该参数名，就可能不符合契约。

### 10.2 可读成员与可写成员

协议中的可写属性通常具有不变性，因为调用方可能写入该属性。只读 property 更适合表达仅消费某项能力的接口。

```python
from typing import Protocol

class HasName(Protocol):
    @property
    def name(self) -> str:
        ...

class Tool:
    def __init__(self, name: str) -> None:
        self.name = name

def tool_label(tool: HasName) -> str:
    return tool.name

print(tool_label(Tool("search")))  # search
```

这里调用方只要求读取 `name`，并不要求能够给它赋值。定义协议时应声明实际所需的最小接口，不必将实现类的所有内部字段暴露出去。

### 10.3 runtime_checkable 的限制

```python
from typing import Protocol, runtime_checkable

@runtime_checkable
class SupportsClose(Protocol):
    def close(self) -> None:
        ...

class Resource:
    def close(self) -> None:
        print("closed")

resource = Resource()
print(isinstance(resource, SupportsClose))  # True
```

`@runtime_checkable` 允许对相应协议执行有限的运行时结构检查。它检查所需成员的存在等结构条件，而不是完整验证类型注解、方法签名或业务行为。`issubclass` 对包含非方法成员的运行时协议还有额外限制。Python 3.12 起运行时协议的成员查找方式等细节发生变化，因此不应依赖特殊动态属性带来的偶然检查结果。

在通常场景中，协议主要用于静态类型检查；真正调用某个方法仍可能失败。尤其不能把运行时协议检查作为工具执行权限或外部输入安全验证。

### 10.4 Protocol、ABC 与普通继承的选择

| 方式 | 主要目的 | 实现是否必须显式继承 | 典型使用 |
| --- | --- | --- | --- |
| 普通基类 | 共享行为、建立明确子类型关系 | 通常是 | 家族式组件与公共实现 |
| ABC | 表达抽象行为、限制未完整实现抽象方法的实例化 | 常规用法需要；也支持虚拟子类 | 统一扩展框架或基类生命周期 |
| Protocol | 静态描述结构化接口 | 不必 | 连接多个独立实现、第三方适配器 |
| 鸭子类型 | 直接使用所需运行时行为 | 不必 | 简单动态代码及内置协议 |

真实应用可以组合使用这些机制。例如内部组件需要共享基础生命周期时使用 ABC，调用服务只依赖一个精简 Protocol；测试替身或第三方适配器不必继承完整内部实现。

## 11. 结构化字典与注解的运行时边界

### 11.1 TypedDict：为字段提供静态契约

普通 `dict[str, object]` 能描述键和值的通用类型，却难以表达不同字段各自的类型。`TypedDict` 可以描述固定名称的字典字段。

```python
from typing import Literal, NotRequired, TypedDict

class ToolResult(TypedDict):
    status: Literal["ok", "error"]
    content: str
    error_code: NotRequired[str]

result: ToolResult = {"status": "ok", "content": "done"}
print(result["content"])  # done
```

`TypedDict` 自 Python 3.8 起提供，`NotRequired` 自 3.11 起提供。默认字段必须存在；`NotRequired[str]` 表示该键可以缺失，但存在时值应为字符串。它与必需字段 `error_code: str | None` 不同，后者允许值为 None，却仍要求键存在。

也可以使用 `total=False` 设置定义中的字段默认非必需，再通过 `Required` 指定例外。Python 3.13 起的 `ReadOnly` 能表达字段的静态只读意图，但不会阻止普通字典在运行时被修改。

TypedDict 的值在运行时仍是普通字典；不要使用 `isinstance(result, ToolResult)` 进行验证，也不要将 `ToolResult(**external_data)` 当作数据解析器。它很适合描述模块内部已经验证的数据或消息状态。外部输入应由显式验证或后续 BE-02 的模型完成检查。

### 11.2 字段类型、业务语义与数据验证

类型契约可以描述 `limit: int`，却不能自动保证它大于零、符合当前用户权限或不会造成过高资源消耗。类似地，`Literal["ok", "error"]` 也不能保证一个模型产生的真实 JSON 一定属于该集合。

因此业务软件需要同时具备：

- 静态数据契约：开发时检查数据和调用关系。
- 运行时边界校验：将不可信输入转换为符合要求的内部数据。
- 业务规则和权限检查：判断具体操作是否允许执行。
- 测试及错误处理：验证真实行为和失败路径。

这四个层次相互补充，而不是相互替代。

### 11.3 注解的获取与版本差异

框架和工具可在运行时读取注解，例如通过 `typing.get_type_hints()` 获取解析后的类型提示。其解析可能求值前向引用、需要相应命名空间，并可能出现异常。默认情况下该函数也可能移除 `Annotated` 等附加元数据，使用适当选项可以保留它们。

```python
from typing import Annotated, get_type_hints

def search(limit: Annotated[int, "maximum results"]) -> str:
    return str(limit)

print(get_type_hints(search)["limit"] is int)  # True
print(get_type_hints(search, include_extras=True)["limit"])
```

`Annotated` 的字符串元数据在这里仅是说明，并不执行上限验证。Python 3.14 引入基于 PEP 649、PEP 749 的延迟注解求值机制，默认情况下许多函数、类与模块注解不再像早期版本那样立即求值；新增 `annotationlib` 提供不同格式的注解读取。较早版本常见字符串前向引用或 `from __future__ import annotations`，其具体行为不能与 Python 3.14 的默认机制完全混同。

框架编写者不应假定 `__annotations__` 的内容永远是已经解析的类型对象。动态解析不可信注解可能执行任意代码；安全边界应避免求值来自不可信来源的注解表达式。更多版本细节参见文末官方注解资料。

## 12. 静态类型检查的工程方法

### 12.1 静态检查器如何发现问题

mypy 和 Pyright 是常用 Python 静态类型检查器。它们分析源码、注解和依赖的类型信息，尝试发现不兼容的参数、返回值、属性访问、泛型赋值和其他类型错误，并可集成到编辑器与自动化流程中。

下面是故意包含静态错误的示例文件：

```python
def total(values: list[int]) -> int:
    return sum(values)

good = total([1, 2, 3])
bad = total(["a", "b"])  # 元素类型错误
```

在已安装相应工具且进入目标项目环境时，可以使用如下命令：

```bash
mypy example.py
pyright example.py
```

两个命令分别代表两种工具的使用入口，并不要求同时使用两者。检查结果取决于工具版本、目标 Python 版本、检查配置、依赖类型信息以及分析能力。本文不依赖某个检查器的具体诊断文本或严格模式默认设置。

### 12.2 类型存根与第三方库

类型存根（Type Stub）通常是 `.pyi` 文件，其中描述模块公开的类型接口而不提供对应业务实现。第三方库可能提供内联注解、打包类型信息（例如 `py.typed` 标记），或者独立的存根包。类型检查器在缺少可用信息时可能推断为未知类型或 Any，也可能报告缺失类型信息。

在 AI SDK 和工业算法库接入时，如果第三方类型不够准确，优先通过小型适配层明确输入输出边界，并对外部返回结果进行必要验证，而不是让不明确的类型扩散到整个业务系统。

### 12.3 实用检查原则

1. 优先为跨模块公共接口、状态对象、工具输入和返回值添加明确注解。
2. 根据目标 Python 版本选择语法；不要使用运行环境无法解析的版本特性。
3. 使用抽象且足够窄的输入契约，例如只需要遍历或读取时避免强制要求具体可变容器。
4. 逐步减少 `Any`，使用类型收窄、结构化协议及验证边界恢复精确类型。
5. 将 `cast`、类型忽略注释等作为有证据、范围有限的例外，不用于掩盖真正的类型错误。
6. 类型检查结果与运行时测试相互补充。即使所有注解检查通过，也不能证明逻辑正确、安全可靠或性能满足要求。

检查器的项目配置、依赖安装与工程工具链归 PY-05，测试策略归 EN-01。

## 13. AI 应用中的对象与类型设计

考虑一个简化的 AI 检索组件：输入是已经由可信边界解析的查询；多个检索实现应具有一致接口；应用层不依赖具体搜索引擎。此例只说明对象设计与类型契约，不执行真实检索，不涉及 RAG 算法或 Web 框架。

```python
from dataclasses import dataclass
from typing import Protocol

@dataclass(frozen=True)
class SearchHit:
    doc_id: str
    text: str
    score: float

class Retriever(Protocol):
    def search(self, query: str, *, limit: int) -> list[SearchHit]:
        ...

class DemoRetriever:
    def search(self, query: str, *, limit: int) -> list[SearchHit]:
        examples = [
            SearchHit("d1", "Motor maintenance", 0.9),
            SearchHit("d2", "Inspection checklist", 0.8),
        ]
        return examples[:limit]

class SearchService:
    def __init__(self, retriever: Retriever) -> None:
        self._retriever = retriever

    def retrieve(self, query: str, limit: int = 5) -> list[SearchHit]:
        query = query.strip()
        if not query:
            raise ValueError("query is empty")
        if not 1 <= limit <= 20:
            raise ValueError("invalid limit")
        return self._retriever.search(query, limit=limit)

service = SearchService(DemoRetriever())
hits = service.retrieve("motor", 1)
print(hits[0].doc_id)  # d1
```

该设计的核心不是代码规模，而是依赖方向与契约：

- `SearchHit` 使用数据类表达字段含义，冻结字段体现值对象意图。示例分数是固定的演示值，不代表实际相似度计算结果。
- `Retriever` 表达最小必要的检索能力，使服务可以接受符合签名的不同实现。
- `SearchService` 通过组合持有检索组件，不继承具体检索器。
- 类型注解将数据和接口约束贯穿模块边界，静态检查器可以发现不兼容的调用。
- 显式逻辑处理空查询与范围约束；真实外部输入还需要类型与业务验证。示例上限仅为自定义规则。

这一设计可用于模型客户端、知识检索器、只读工业算法工具等组件。真正的 RAG 检索策略、Agent 工具协议、模型调用和安全控制将在相应模块讨论。本篇只建立共同的 Python 对象与类型设计基础。

### 常见错误与辨析

| 错误或疑问 | 原因及建议 |
| --- | --- |
| 两个会话实例意外共享消息 | 将可变状态放在类属性或共享默认对象中；明确实例级初始化 |
| 子类缺少基类属性 | 重写初始化时遗漏必要的基类初始化 |
| 认为 super 永远调用直接父类 | 应根据对象的 MRO 理解后续查找 |
| 使用继承只为复用一段代码 | 判断是否真正存在可替换关系，必要时使用组合或独立函数 |
| 认为 frozen 数据类一定深度不可变 | 字段仍可能持有可变对象 |
| 认为 deepcopy 可以复制任意资源 | 按对象复制规则与资源生命周期判断 |
| 重写相等后仍随意使用可变字段哈希 | 保持相等和哈希契约，避免哈希值改变 |
| 认为类型注解会拒绝非法调用 | 注解主要表达静态契约，运行时验证需另行实现 |
| 将 Optional 当作参数可省略 | 区分允许 None 与参数默认值 |
| 使用 cast 代替外部数据校验 | cast 不转换也不验证数据 |
| 认为 Protocol 会验证全部方法签名 | 静态检查与有限的运行时成员检查必须区分 |

## 14. 知识自检

| 问题 | 参考答案要点 |
| --- | --- |
| 类与实例的关系是什么？类本身是不是对象？ | 类定义对象类型，实例是具体对象；类本身也具有类型，通常为 type。 |
| `__new__` 和 `__init__` 有何区别？ | 前者返回对象，后者初始化适用的实例且返回 None。 |
| 为什么可变类属性可能造成多个实例共享状态？ | 类属性位于共同类命名空间，实例访问时可能取得同一对象。 |
| 为什么调用实例方法不必手动传入 self？ | 普通函数描述符在实例访问时形成绑定方法。 |
| 数据描述符与非数据描述符的查找优先级有何不同？ | 具有读取能力的数据描述符优先于实例字典，非数据描述符可被实例属性遮蔽。 |
| super() 是否固定指向直接父类？ | 否，按具体对象的 MRO 从指定类之后查找。 |
| 如何选择继承与组合？ | 继承适合真实子类型关系；组合适合独立能力的委托、替换与组装。 |
| 重写 `__eq__` 后为什么需要考虑 `__hash__`？ | 相等对象必须具有相同哈希值，且哈希应稳定；否则可能不可哈希或破坏容器契约。 |
| 深复制是否保证全部成员都拥有不同身份？ | 否，复制规则、不可变对象、自定义行为及资源限制都可能影响共享。 |
| dataclass 的 default_factory 解决什么问题？ | 在需要默认字段值时创建独立对象，避免多个实例共享可变默认值。 |
| frozen=True 是否保证深度不可变？ | 否，普通字段赋值受限制，但被引用的可变对象仍可能修改。 |
| 动态类型与静态类型检查如何共存？ | Python 保持动态运行，注解可供独立工具进行渐进式静态检查。 |
| Any 和 object 的差别是什么？ | Any 放宽静态约束；object 仅允许共同对象接口，更多操作需要收窄。 |
| Optional[T] 和具有默认值的参数是否等价？ | 不等价，前者描述可空值类型，默认值决定是否可省略。 |
| 泛型与普通联合类型的核心区别？ | 泛型可保留多个位置之间的类型关系，联合主要表达成员类型选择。 |
| 为什么 list[Dog] 不能直接作为 list[Animal] 使用？ | 可变列表若允许这种替换，接收者可能写入其他 Animal 子类。 |
| Protocol 与 ABC 的主要差别？ | Protocol 侧重结构化静态契约；ABC 侧重抽象基类及其运行时实例化约束。 |
| TypedDict 与 dataclass 能否替代 Pydantic 的运行时验证？ | 不能，两者都不自动完成通用类型及外部数据校验。 |
| Python 3.14 注解机制的关键变化是什么？ | 默认延迟求值，annotationlib 提供新的注解获取接口，需区分较早版本行为。 |
| 静态检查通过后是否还需要运行时测试？ | 需要，类型检查无法证明业务逻辑、真实输入、安全和性能均正确。 |

## 参考资料

语言机制以 Python 3.14 官方文档为基线，静态类型语义以 Python 类型系统规范为主要参考。工具文档用于说明一般工作方式，不锁定某个最新版本的配置选项。示例以独立代码块为主，特意展示错误调用的代码已注明；输出为按语言行为推导的预期结果，未逐块执行或运行 mypy、Pyright 验证。

| 资料 | 对应内容 |
| --- | --- |
| [Python Tutorial — Classes](https://docs.python.org/3.14/tutorial/classes.html) | 类、实例、方法、继承 |
| [Python Language Reference — Data Model](https://docs.python.org/3.14/reference/datamodel.html) | 对象模型、属性、特殊方法、相等和哈希 |
| [Python Descriptor Guide](https://docs.python.org/3.14/howto/descriptor.html) | 属性查找、描述符、方法绑定 |
| [Python Method Resolution Order](https://docs.python.org/3.14/howto/mro.html) | C3 方法解析顺序 |
| [Python Standard Library — abc](https://docs.python.org/3.14/library/abc.html) | 抽象基类 |
| [Python Standard Library — copy](https://docs.python.org/3.14/library/copy.html) | 浅复制、深复制和 replace |
| [Python Standard Library — dataclasses](https://docs.python.org/3.14/library/dataclasses.html) | 数据类与字段配置 |
| [Python Standard Library — typing](https://docs.python.org/3.14/library/typing.html) | 类型构造与版本说明 |
| [Python Typing Specification — Type System Concepts](https://typing.python.org/en/latest/spec/concepts.html) | 渐进式类型、Any 和静态类型概念 |
| [Python Typing Specification — Generics](https://typing.python.org/en/latest/spec/generics.html) | 类型参数与型变 |
| [Python Typing Specification — Protocols](https://typing.python.org/en/latest/spec/protocol.html) | 结构化子类型 |
| [Python Typing Specification — Typed Dictionaries](https://typing.python.org/en/latest/spec/typeddict.html) | TypedDict 字段契约 |
| [Python Typing Specification — Type Narrowing](https://typing.python.org/en/latest/spec/narrowing.html) | 类型收窄、TypeGuard 与 TypeIs |
| [Python Typing Specification — Overloads](https://typing.python.org/en/latest/spec/overload.html) | 静态重载 |
| [Python Standard Library — annotationlib](https://docs.python.org/3.14/library/annotationlib.html) | 注解读取与延迟求值 |
| [What's New in Python 3.14](https://docs.python.org/3.14/whatsnew/3.14.html) | 版本变化与 PEP 649、749 |
| [mypy — Getting Started](https://mypy.readthedocs.io/en/stable/getting_started.html) | 静态检查基本使用 |
| [Pyright — Getting Started](https://github.com/microsoft/pyright/blob/main/docs/getting-started.md) | 静态检查工具入口 |
