---
read_date: null
is_read: false
mastery: null
---

# Python 语言基础

- **教程 ID：** PY-01
- **所属模块：** Python 与软件开发
- **学习优先级：** P0
- **前置知识：** 无
- **适用版本：** Python 3，以 Python 3.14 官方文档为参考基线；涉及版本差异时单独说明。
- **适用范围：** AI 全栈开发、后端开发、LLM 应用、Agent 开发及通用软件工程。

## 1. 学习目标与适用范围

Python 在 AI 系统中不仅用于训练模型和处理实验数据，还承担请求处理、文档解析、模型调用、工具执行、数据转换和业务逻辑实现等任务。科研脚本往往首先关注计算结果，而长期运行的应用还需要考虑输入是否合法、共享状态是否被意外修改、错误如何传播以及模块之间如何协作。

本篇围绕 Python 的基本语言语义展开。学习完成后，应当能够：

- 理解 Python 的执行方式以及名称、对象、类型和值之间的关系。
- 正确使用基本类型、字符串、列表、元组、字典和集合，并理解常见的引用共享问题。
- 掌握运算符、条件分支、循环和容器推导式。
- 理解函数定义、参数绑定、返回值、作用域和命名空间。
- 理解模块、包、导入以及脚本入口的基本机制。
- 判断常见异常的来源，设计清晰的输入处理和错误传播方式。

本文不深入对象模型、类、继承和类型注解（[PY-02《Python 对象模型与类型注解》](02-objects-and-typing.md)），迭代器、生成器、闭包、装饰器和上下文管理器（[PY-03《Python 进阶机制》](03-advanced-python.md)），并发与异步编程（[PY-04《Python 并发与异步编程》](04-concurrency.md)），以及项目工程化和依赖管理（[PY-05《Python 项目工程化》](05-python-engineering.md)）。经典数据结构及其复杂度见 [CS-05《数据结构》](../01-foundations/05-data-structures.md)，算法策略见 [CS-06《常用算法与问题求解》](../01-foundations/06-algorithms.md)。

## 2. Python 的语言特征与执行方式

### 2.1 语言特征

Python 是一门通用高级编程语言，支持过程式编程、面向对象编程和函数式风格。其简洁语法和丰富的生态适合将算法、数据处理、网络服务与外部工具连接为完整的软件系统。

| 特征 | 含义及工程影响 |
| --- | --- |
| 动态类型（Dynamic Typing） | 类型属于对象，名称可以重新绑定到不同类型的对象。接口仍应具有清晰的数据契约。 |
| 自动内存管理 | 运行时管理对象内存，但文件、网络连接等外部资源仍需要适当的生命周期管理。 |
| 缩进表达代码块 | 缩进直接决定代码块的结构及程序语义。 |
| 多范式 | 可以用函数组织逻辑，也可以采用对象建模。 |
| 标准库与第三方生态 | 提供数据处理、网络通信、数据库、AI 应用开发等能力；第三方库不属于语言本身。 |

动态类型不意味着任意类型都可以自动互相转换。例如 `"3" + 2` 会引发 `TypeError`。动态类型同样需要正确的类型约定和输入验证。

### 2.2 Python 程序如何运行

Python 语言规定程序的语义，CPython 是常用的 Python 实现。CPython 通常先解析源码并编译为包含字节码的代码对象，再由运行时执行；字节码与具体优化方式属于实现细节，不是语言规范的永久承诺。因此，“解释型语言”不意味着源码完全未经编译。详细的程序执行过程与图示参见 [CS-01《计算机系统基础》](../01-foundations/01-computer-systems.md) 第 7 节。

| 执行方式 | 示例 | 用途 |
| --- | --- | --- |
| 交互式解释器（REPL） | `python` | 验证表达式、试验小段代码 |
| 脚本 | `python script.py` | 执行源文件 |
| 模块方式 | `python -m package.module` | 按模块导入路径定位并执行入口 |
| Notebook | 执行代码单元 | 数据探索与科研实验 |

这里的 `python` 指当前环境中的解释器，某些系统使用 `python3` 或其他启动器。可用 `python --version` 确认版本。Notebook 的单元可能重复执行并保留历史状态，不能将这种隐含状态作为工程程序的必要依赖。

### 2.3 语句、表达式与缩进

表达式（Expression）求得一个值，例如 `2 + 3` 或 `len(items)`。语句（Statement）描述程序要执行的动作，例如赋值、条件分支、函数定义和导入。

```python
# 根据示例阈值判断状态
temperature = 72.5
if temperature > 70:
    status = "warning"
else:
    status = "normal"

print(status)  # warning
```

冒号引出复合语句的代码块，同一级代码块必须使用一致的缩进。通常采用四个空格，不混用 Tab 与空格。名称区分大小写，不能使用 `if`、`return` 等保留关键字作为普通变量名。工程中通常以 `snake_case` 命名变量、函数和模块，用大写下划线形式表示约定上的常量；该命名约定并不强制常量不可修改。

## 3. 名称、对象与赋值

### 3.1 名称绑定

理解 Python 变量最重要的一点是：**赋值建立名称与对象之间的绑定（Binding），而不是自动复制对象。**

对象具有身份（Identity）、类型（Type）和值（Value）。`type(obj)` 返回对象类型，`id(obj)` 返回在对象生命周期内保持唯一且稳定的身份标识。CPython 的 `id()` 与对象内存地址有关，但其他实现不一定如此。

```python
a = [10, 20]
b = a
b.append(30)

print(a)       # [10, 20, 30]
print(a is b)  # True

b = [99]
print(a)       # [10, 20, 30]
print(b)       # [99]
```

`b = a` 使两个名称引用同一个列表；通过 `b` 原地修改列表时，`a` 看到的内容也会改变。`b = [99]` 则仅重新绑定名称 `b`，不会替换 `a` 所引用的对象。多个名称访问同一对象称为别名（Aliasing）。

这对于 Agent 消息列表、工具参数和请求状态尤为重要。如果一个函数修改了共享列表，其他持有该列表的代码也可能受到影响。

### 3.2 可变与不可变

可变对象（Mutable Object）可以在保持身份的情况下修改自身内容；不可变对象（Immutable Object）的自身值不能在创建后原地改变。

```python
count = 1
previous = count
count += 1
print(previous, count)  # 1 2

values = [1, 2]
alias = values
values += [3]
print(alias)  # [1, 2, 3]
```

整数加法产生结果对象并重新绑定名称；列表的 `+=` 则原地扩展列表。增强赋值是否原地修改取决于相关类型的运算语义，不能一概认为 `x += y` 等价于 `x = x + y`。

`del name` 删除名称绑定，不保证对象立即销毁。如果其他名称或容器仍引用该对象，它仍可被使用。更完整的对象模型与复制机制将在 PY-02 中讨论。

### 3.3 值相等与身份相同

```python
left = [1, 2]
right = [1, 2]

print(left == right)  # True
print(left is right)  # False

result = None
print(result is None)  # True
```

`==` 比较值，`is` 比较身份。判断 `None` 使用 `is None` 或 `is not None`；字符串、数字和其他业务值的比较通常使用 `==`。不要依赖某种 Python 实现对整数或字符串的对象复用行为来比较业务数据。

## 4. 基本类型与数据转换

### 4.1 常用内置类型

| 类型 | 示例 | 可变性 | 典型用途 |
| --- | --- | --- | --- |
| `int` | `42` | 不可变 | 计数、数量、编号 |
| `float` | `0.85` | 不可变 | 测量值、评分、概率近似 |
| `complex` | `2 + 3j` | 不可变 | 复数计算 |
| `bool` | `True`、`False` | 不可变 | 条件、状态标志 |
| `NoneType` | `None` | 不可变 | 缺省值或没有结果 |
| `str` | `"设备正常"` | 不可变 | 文本、提示词、消息 |
| `bytes` | `b"OK"` | 不可变 | 字节数据、编码文本 |
| `bytearray` | `bytearray(b"OK")` | 可变 | 需要修改的字节序列 |
| `list` | `[1, 2]` | 可变 | 有序记录、消息序列 |
| `tuple` | `(1, 2)` | 不可变（元素引用固定） | 固定结构的组合值 |
| `dict` | `{"id": "M01"}` | 可变 | 键值数据、配置、状态 |
| `set` | `{"A", "B"}` | 可变 | 去重、成员判断 |
| `frozenset` | `frozenset({"A", "B"})` | 不可变 | 固定集合 |

`int` 支持任意精度整数，实际受内存等资源约束。`bool` 是 `int` 的子类，但业务中应区分布尔标志与计数。`None` 是独立对象，不等于空字符串、空容器或零。

### 4.2 数值精度

常见 CPython 平台的 `float` 使用双精度二进制浮点数，许多十进制小数无法精确表示。具体表示原理见 [CS-01《计算机系统基础》](../01-foundations/01-computer-systems.md) 第 4 节。

```python
import math
from decimal import Decimal

print(0.1 + 0.2 == 0.3)  # False（常见 CPython 平台）
print(math.isclose(0.1 + 0.2, 0.3))  # True
print(Decimal("0.1") + Decimal("0.2"))  # 0.3
```

比较测量值时，应根据量纲、测量误差及接近零的情况选择相对或绝对容差，而非直接假定默认容差符合业务要求。对于金额等要求十进制规则的计算，可考虑 `Decimal`，明确精度与舍入规则，并优先从字符串构造，避免带入既有浮点误差。`Decimal` 的运算仍受到上下文精度限制。

### 4.3 字符串与字节

`str` 表示 Unicode 文本，`bytes` 表示字节序列。编码（Encoding）将文本转换为字节；解码（Decoding）将字节解释为文本。

```python
text = "设备"
payload = text.encode("utf-8")

print(len(text))     # 2
print(len(payload))  # 6
print(payload.decode("utf-8"))  # 设备
```

`len(str)` 统计 Unicode 码点数量，不一定等于视觉字符数，也不等于字节数或模型 Token 数。处理文件、HTTP 内容及模型输入时，应明确编码与数据边界。

```python
raw = "  M001, running  "
parts = raw.strip().split(",")
device_id, status = [part.strip() for part in parts]

print(f"Device {device_id}: {status}")  # Device M001: running
print("-".join(["M001", "2026"]))       # M001-2026
```

| 常见操作 | 作用 |
| --- | --- |
| `strip()` | 去除两端指定字符，默认空白 |
| `split()` | 按分隔规则拆分字符串 |
| `join()` | 以分隔符连接字符串序列 |
| `replace()` | 替换子串并返回结果 |
| `startswith()`、`endswith()` | 判断前缀和后缀 |
| f-string | 插入表达式及格式化，例如 `f"{72.567:.2f}"` |

字符串方法不会原地修改字符串。解析正式 CSV、JSON 等结构化格式时应使用对应解析器，而不是将简单字符串分割当作通用解决方案。

### 4.4 类型转换与检查

```python
int("42")       # 42
float("0.85")   # 0.85
str(42)         # '42'
list("abc")     # ['a', 'b', 'c']
int(-3.9)       # -3，向零截断

print(isinstance(42, int))    # True
print(isinstance(True, int))  # True
print(bool("false"))          # True
```

`type(x)` 返回实际类型；`isinstance(x, T)` 还考虑子类关系，适合常见的运行时类型检查。若业务需要整数而不允许布尔值，需要另行排除 `bool`。

类型转换不等于输入验证。`int("3.5")` 会引发 `ValueError`，`int(None)` 会引发 `TypeError`，而 `bool("false")` 不会把字符串内容理解为逻辑假。解析配置中的布尔文本时，应明确允许的值并拒绝非法输入。

## 5. 内置容器

### 5.1 容器的选择

| 容器 | 顺序与重复 | 访问方式 | AI 应用示例 |
| --- | --- | --- | --- |
| `list` | 保留顺序，允许重复 | 整数索引 | 对话消息、检索结果 |
| `tuple` | 保留顺序，允许重复 | 整数索引 | 坐标、固定组合值 |
| `dict` | 保留插入顺序，键唯一 | 键 | 工具参数、配置、状态 |
| `set` | 无语言保证的迭代顺序，元素唯一 | 成员测试、集合运算 | 文档去重、权限集合 |
| `frozenset` | 与集合类似，但自身不可变 | 成员测试、集合运算 | 固定集合、可哈希集合键 |

字典保持插入顺序自 Python 3.7 起是语言保证，但这不代表自动排序。容器底层实现、复杂度及数据结构选型参见 CS-05，本节仅讨论 Python 语言层的使用语义。

### 5.2 索引、切片与解包

```python
values = [10, 20, 30, 40, 50]

print(values[0])     # 10
print(values[-1])    # 50
print(values[1:4])   # [20, 30, 40]
print(values[::2])   # [10, 30, 50]
print(values[::-1])  # [50, 40, 30, 20]

first, *middle, last = values
print(first, middle, last)  # 10 [20, 30, 40] 50
```

列表、元组和字符串支持许多共同的序列操作。索引从 0 开始，负索引从末尾计算；越界索引产生 `IndexError`。切片 `start:stop:step` 通常包含起点而不包含终点，步长不可为零，普通序列切片能够处理越界边界。列表切片创建新列表，但不会递归复制元素。

解包（Unpacking）将多个元素分别绑定到目标名称；元素数量必须匹配，除非使用星号目标吸收剩余元素。

### 5.3 列表与元组

```python
messages = ["system", "user"]
messages.append("assistant")
messages.extend(["tool", "assistant"])
last = messages.pop()

print(messages)  # ['system', 'user', 'assistant', 'tool']
print(last)      # assistant
```

| 操作 | 语义 |
| --- | --- |
| `append(x)` | 追加一个元素 |
| `extend(xs)` | 将输入中的元素逐个追加 |
| `insert(i, x)` | 在指定位置前插入 |
| `remove(x)` | 删除第一个相等元素，不存在时引发 `ValueError` |
| `pop(i)` | 删除并返回元素，默认最后一个 |
| `clear()` | 清空列表 |
| `sort(key=..., reverse=...)` | 原地排序，返回 `None` |
| `sorted(xs)` | 返回新排序列表，不修改原列表 |

原地修改与创建新对象是两种不同的语义。`items = items.sort()` 会将 `items` 绑定到 `None`；正确方式是直接调用 `items.sort()` 或使用 `sorted(items)`。

单元素元组应写成 `(42,)`，`(42)` 仍是整数。元组不能替换自身元素引用，但其中的列表等可变对象仍可被修改。包含列表的元组不能作为字典键。对字段众多、含义复杂的数据，后续可使用 PY-02 的对象建模或 BE-02 的数据验证模型，而不是依赖难以记忆的元组位置。

### 5.4 字典

```python
device = {"id": "M001", "status": "running"}
device["temperature"] = 72.5
device["status"] = "warning"

print(device["id"])           # M001
print(device.get("speed"))    # None
print(device.get("speed", 0)) # 0

for name, value in device.items():
    print(name, value)
```

`d[key]` 在键不存在时引发 `KeyError`，`d.get(key, default)` 返回默认值。键必须可哈希：哈希值在对象生命周期内保持稳定，相等对象具有相同哈希值。字符串、整数、只包含可哈希元素的元组通常可作为键，内置列表和字典则不行。`1`、`1.0` 和 `True` 是相等的键，不能在同一字典中被当成三个独立键。

`keys()`、`values()`、`items()` 返回动态视图；`update()` 更新或新增键值，`pop()` 删除并返回对应值，`in` 判断键是否存在。

```python
record = {"temperature": None}

print("temperature" in record)  # True
print("pressure" in record)     # False
print(record.get("temperature"))  # None
print(record.get("pressure"))     # None
```

字段缺失、显式空值与数值零可能具有不同业务意义。例如更新记录时，缺失字段可以表示保持原值，而显式 `None` 可以表示清除原值。不能只依赖 `get()` 默认返回值区分两者。

### 5.5 集合

```python
required = {"read", "search"}
available = {"read", "write"}

print(required & available == {"read"})  # True
print(required - available == {"search"})  # True
print(required | available == {"read", "search", "write"})  # True
print(required <= available)  # False
```

`&`、`|`、`-`、`^` 分别表示交集、并集、差集和对称差，`<=` 表示子集关系。元素必须可哈希。空集合通过 `set()` 创建，`{}` 创建空字典。`add()` 添加元素，`discard()` 删除不存在的元素时不报错，而 `remove()` 会引发 `KeyError`。

若需要去重且保留可哈希 ID 的首次出现顺序，可使用 `list(dict.fromkeys(ids))`。使用 `set(ids)` 去重时则不能依赖具体遍历顺序。

### 5.6 容器推导式

推导式（Comprehension）将遍历、过滤和构造容器组合为表达式。

```python
readings = [
    {"id": "M01", "temperature": 62},
    {"id": "M02", "temperature": 78},
    {"id": "M03", "temperature": 73},
]

alerts = [r["id"] for r in readings if r["temperature"] > 70]
by_id = {r["id"]: r["temperature"] for r in readings}
unique_ids = {r["id"] for r in readings}

print(alerts)  # ['M02', 'M03']
print(by_id)   # {'M01': 62, 'M02': 78, 'M03': 73}
```

列表、字典和集合推导式分别创建相应容器。字典推导式遇到重复键时后写入的值覆盖旧值。推导式适合简单映射及过滤；复杂校验、多步分支或需要逐项处理异常的逻辑适合普通循环。生成器表达式和惰性求值归 PY-03。

### 5.7 容器共享与浅复制

```python
original = [{"id": "M01", "status": "normal"}]
copied = original.copy()

copied.append({"id": "M02", "status": "normal"})
print(len(original))  # 1

copied[0]["status"] = "warning"
print(original[0]["status"])  # warning
```

`list.copy()`、`dict.copy()` 等方法创建浅复制（Shallow Copy）：外层容器是新的，内部引用仍可能指向同一对象。不能因为复制了外层容器就认为整个嵌套状态已经隔离。

另一个常见错误是 `rows = [[0] * 3] * 2`，两个位置引用同一个内部列表。使用 `rows = [[0] * 3 for _ in range(2)]` 才会分别创建内部列表。复制机制与对象所有权的完整讨论归 PY-02。

## 6. 运算符与控制流

### 6.1 运算符

| 类别 | 运算符 | 含义 |
| --- | --- | --- |
| 算术 | `+ - * / // % **` | 加、减、乘、真除法、向下取整除法、取余、幂 |
| 比较 | `== != < <= > >=` | 值比较 |
| 身份 | `is`、`is not` | 身份比较 |
| 成员 | `in`、`not in` | 成员判断 |
| 逻辑 | `and`、`or`、`not` | 逻辑组合与否定 |
| 位运算 | `&`、`\|`、`^`、`~`、`<<`、`>>` | 整数位运算，部分符号也支持其他类型 |
| 增强赋值 | `+=`、`-=`、`*=` 等 | 运算并赋值，可能原地修改对象 |

```python
print(7 / 2)    # 3.5
print(7 // 2)   # 3
print(-7 // 2)  # -4
print(-7 % 2)   # 1
print(2 ** 3)   # 8
print(0 <= 65 <= 100)  # True
```

`//` 是向负无穷方向取整，不等同于向零截断。链式比较 `0 <= x <= 100` 要求两项比较都成立，并且中间表达式只求值一次。常见运算优先级可概括为幂、乘除、加减、比较、逻辑非、逻辑与、逻辑或；这里省略了其他运算符和一元运算的细节。`-2 ** 2` 是 `-(2 ** 2)`，复杂表达式宜用括号消除歧义。

### 6.2 真值测试与短路

`False`、`None`、数值零、空字符串和空容器通常具有假值。非空字符串和非空容器通常具有真值。对象自定义真值的机制将在 PY-02 中介绍。

`and` 和 `or` 具有短路求值语义，返回的可能是操作数本身而非布尔值；`not` 返回布尔值。

```python
print("" or "default")  # default
print(0 and "next")     # 0

record = {"temperature": 0}
value = record.get("temperature")
if value is None:
    value = 25
print(value)  # 0
```

若写成 `value = record.get("temperature") or 25`，合法的零值会被默认值替换。因此需要区分判断是否存在、判断是否为 `None` 和判断真值。短路也可以减少不必要的计算，但不能代替输入类型验证。

### 6.3 条件分支与模式匹配

```python
temperature = 75

if temperature >= 90:
    status = "critical"
elif temperature >= 70:
    status = "warning"
else:
    status = "normal"

label = "alert" if status != "normal" else "ok"
```

`if / elif / else` 按顺序测试条件，执行第一个成立的分支。多个独立 `if` 则可能分别执行。条件表达式适合简单的二选一赋值。示例中的阈值用于说明语法，不代表实际设备安全标准。

Python 3.10 起提供结构化模式匹配（Structural Pattern Matching），可以按数据结构匹配并提取成员：

```python
event = {"type": "tool_result", "name": "search", "ok": True}

match event:
    case {"type": "tool_result", "name": name, "ok": True}:
        message = f"{name} succeeded"
    case {"type": "tool_result", "ok": False}:
        message = "tool failed"
    case _:
        message = "unknown event"
```

各 `case` 按顺序检查；`name` 是捕获名称，`_` 是通配符，映射模式允许额外键。模式匹配适合结构化事件分派，但不是完整的 Schema 验证机制。简单判断仍可使用 `if`。

### 6.4 循环与遍历

`for` 遍历可迭代对象，`while` 在条件为真时重复执行。`range(start, stop, step)` 表示整数序列，不需要预先生成包含全部整数的列表。

```python
for i, role in enumerate(["system", "user"], start=1):
    print(i, role)

for device_id, temperature in zip(["M01", "M02"], [65, 78]):
    print(device_id, temperature)

attempt = 0
while attempt < 3:
    attempt += 1
```

`enumerate()` 同时提供计数和元素，`zip()` 并行遍历多个输入，默认在最短输入耗尽时停止。若需要严格等长，Python 3.10 及以上版本可使用 `zip(..., strict=True)`。

- `break` 退出最近一层循环。
- `continue` 跳过当前轮次剩余语句。
- `pass` 是语法上占位的空操作。

循环可以带有 `else`：当 `for` 正常耗尽输入或 `while` 条件变为假，并且没有通过 `break`、`return` 或异常等提前离开时，执行 `else`。

```python
for value in [1, 3, 5]:
    if value % 2 == 0:
        print("found")
        break
else:
    print("not found")
```

不要在遍历列表时随意删除元素，否则可能跳过后续元素；遍历字典、集合时改变容器大小也可能出错。通常应构造新的过滤结果，或者在确有需要时遍历快照再修改原容器。

## 7. 函数与参数

### 7.1 函数定义与返回值

函数（Function）将一项相对独立的操作封装为可调用对象。执行定义语句时创建并绑定函数对象，调用时才执行函数体。函数可以返回值，也可以产生副作用，例如修改共享对象、输出文本或访问外部资源。

```python
def classify_temperature(value, threshold=70):
    """Return the status associated with a temperature reading."""
    if value >= threshold:
        return "warning"
    return "normal"

print(classify_temperature(72))                # warning
print(classify_temperature(72, threshold=80))  # normal
```

`return` 结束当前函数调用并将结果交给调用者；没有显式返回值时返回 `None`。函数开头的字符串字面量可作为文档字符串（Docstring），描述函数职责、输入输出与必要约束。

`print()` 是输出操作，不会把打印内容作为计算结果返回给调用者。AI 工具通常需要可供上层处理的结构化返回值，而不只是控制台文本。

```python
def summarize(values):
    if not values:
        raise ValueError("values must not be empty")
    return min(values), max(values)

low, high = summarize([65, 70, 78])
```

所谓返回多个值，通常是返回一个元组，由调用者解包。

### 7.2 参数形式与绑定规则

形参（Parameter）出现在函数定义中，实参（Argument）出现在调用中。调用时按照参数规则将实参对象绑定到形参名称。

| 形式 | 示例 | 说明 |
| --- | --- | --- |
| 位置参数 | `f(10, 20)` | 按位置匹配 |
| 关键字参数 | `f(value=10)` | 按形参名匹配 |
| 默认参数 | `def f(value=10): ...` | 省略时使用默认对象 |
| 可变位置参数 | `def f(*args): ...` | 额外位置参数收集为元组 |
| 可变关键字参数 | `def f(**kwargs): ...` | 额外关键字参数收集为字典 |
| 仅限位置参数 | `def f(x, /): ...` | `/` 前的参数只能按位置传入 |
| 仅限关键字参数 | `def f(*, timeout): ...` | 裸 `*` 后的参数只能按名称传入 |

Python 函数定义的 `/` 语法自 Python 3.8 起可用。仅限关键字的选项可使同类型、不同语义的参数更加明确。

```python
def build_request(model, /, prompt, *, timeout=30, retries=0):
    return {
        "model": model,
        "prompt": prompt,
        "timeout": timeout,
        "retries": retries,
    }

request = build_request("example-model", "Summarize", timeout=10)
```

此示例只构造请求字典，不实际调用模型。`model` 必须按位置传入，`prompt` 可按位置或名称传入，`timeout`、`retries` 必须按名称传入。调用时也可以使用星号解包参数：

```python
def add(a, b):
    return a + b

print(add(*[2, 3]))            # 5
print(add(**{"a": 2, "b": 3}))  # 5
```

当调用缺少必需参数、重复绑定某个参数或传入不接受的关键字时，通常产生 `TypeError`。`*args` 和 `**kwargs` 适用于参数适配与转发；普通业务函数宜优先提供清晰的显式参数。

### 7.3 参数传递与可变对象

Python 的参数传递可以理解为对象共享（Call by Sharing）：形参最初绑定到实参对象，不会自动复制该对象，也不会把调用者的名称本身交给函数。

```python
def change_count(count):
    count += 1
    return count

def add_message(messages):
    messages.append("assistant")

count = 10
messages = ["user"]

updated = change_count(count)
add_message(messages)

print(count, updated)  # 10 11
print(messages)       # ['user', 'assistant']
```

局部名称重新绑定不会改变调用者的名称，但共享可变对象的原地修改可以被调用者观察到。函数应明确是否允许修改输入；若需要独立的输出状态，应有意识地构造新容器或复制所需对象。

### 7.4 默认参数陷阱

默认参数表达式在函数定义执行时求值，而不是每次调用时求值。

```python
def bad_add_message(message, messages=[]):
    messages.append(message)
    return messages

print(bad_add_message("first"))   # ['first']
print(bad_add_message("second"))  # ['first', 'second']
```

如果每次调用都应拥有独立列表，应在函数体内创建：

```python
def add_message(message, messages=None):
    if messages is None:
        messages = []
    messages.append(message)
    return messages

print(add_message("first"))   # ['first']
print(add_message("second"))  # ['second']
```

该写法在调用者显式提供列表时仍会修改传入列表；如果契约规定不修改输入，还需要创建相应副本。如果 `None` 本身具有独立业务含义，也可使用独立哨兵对象区分未提供参数和显式空值。

在 AI 服务中，可变默认对象可能导致多次调用或不同请求意外共享消息与检索结果，即使尚未涉及并发也应避免。

### 7.5 函数作为对象

函数可以绑定到名称、传递给其他函数或放入容器。

```python
def temperature(record):
    return record["temperature"]

records = [
    {"id": "M01", "temperature": 75},
    {"id": "M02", "temperature": 65},
]
ordered = sorted(records, key=temperature)
print(ordered[0]["id"])  # M02
```

`lambda` 可以创建仅包含一个表达式的函数，例如 `sorted(records, key=lambda r: r["temperature"])`。简单排序键适合使用它；复杂业务逻辑则宜使用具名函数。函数对象的进阶应用、闭包和装饰器归 PY-03。

## 8. 命名空间与作用域

### 8.1 LEGB 名称查找

命名空间（Namespace）描述名称与对象的绑定关系，作用域（Scope）决定某段代码能够直接访问哪些名称。在普通函数体中，名称查找可用 LEGB 模型理解：

| 层次 | 说明 |
| --- | --- |
| Local | 当前函数局部作用域 |
| Enclosing | 外层函数作用域 |
| Global | 当前模块全局命名空间 |
| Built-in | 内置名称所在命名空间 |

LEGB 是理解普通函数作用域的实用模型，不是类体、推导式、注解作用域等所有特殊情形的完整规范。

```python
threshold = 70

def classify(value):
    threshold = 80
    return value >= threshold

print(classify(75))  # False
print(threshold)     # 70
```

普通 `if`、`for` 语句不会创建独立的局部作用域；Python 3 中推导式的循环目标具有独立作用域，不会泄漏到外层。

### 8.2 局部名称与 UnboundLocalError

```python
count = 0

def broken():
    count = count + 1

# broken() 会引发 UnboundLocalError
```

普通函数体中存在对名称的赋值且没有 `global` 或 `nonlocal` 声明时，通常该名称会被视为局部名称，即使赋值语句尚未执行。因此上述函数在赋值右侧读取的是尚未绑定的局部 `count`，而不是模块级变量。

`UnboundLocalError` 是 `NameError` 的子类。一般无法解析名称时会引发 `NameError`。

### 8.3 global 与 nonlocal

`global` 指明名称绑定属于当前模块的全局命名空间；`nonlocal` 指明名称绑定在外层函数已有的非全局作用域。

```python
count = 0

def increment():
    global count
    count += 1

increment()
print(count)  # 1
```

```python
def outer():
    count = 0

    def increment():
        nonlocal count
        count += 1
        return count

    return increment()

print(outer())  # 1
```

修改对象内容不等于重新绑定名称。例如在函数中对外部列表调用 `append()` 通常不需要声明 `global`。但模块级共享可变状态会隐藏函数依赖，在测试和多请求服务中尤其容易导致问题。业务逻辑宜优先使用显式参数与返回值。

不要使用 `list`、`dict`、`str`、`id` 等内置名称作为无关的变量名，否则会遮蔽（Shadowing）原有功能。更完整的闭包及作用域生命周期知识将在 PY-03 中介绍。

## 9. 模块、包与导入

### 9.1 模块与包

模块（Module）是组织代码和名称的单位，普通源码模块通常对应一个 `.py` 文件。包（Package）是能够包含子模块的特殊模块，普通包目录通常含有 `__init__.py`，命名空间包可以不包含它。

模块划分有助于明确职责、复用函数及建立测试边界。此处只讨论导入的语言机制；虚拟环境、包安装、依赖管理、项目结构和导入搜索路径配置归 PY-05。

### 9.2 导入的基本行为

```python
import math
from math import sqrt
import math as m

print(math.sqrt(9))  # 3.0
print(sqrt(9))       # 3.0
print(m.sqrt(9))     # 3.0
```

`import math` 在当前命名空间绑定模块名称，`from math import sqrt` 绑定函数对象，`as` 为当前绑定设置别名。模块限定名有助于表达名称来源；避免 `from module import *` 隐藏依赖与污染命名空间。

导入系统通常先检查 `sys.modules` 中的已加载模块，再按规则定位并初始化模块。首次正常导入源码模块一般会执行其顶层语句；同一解释器中已经成功加载的模块通常被复用，而非每次重新执行。循环导入可能使一个模块尝试访问尚未初始化完成的另一个模块。

绝对导入从顶层模块或包名出发，例如 `from package.utils import normalize`；相对导入以当前包上下文为基础，例如 `from .utils import normalize`。直接执行包内文件与使用 `python -m` 执行模块可能具有不同的包上下文。

### 9.3 脚本入口

假设 `temperature.py` 内容如下：

```python
def classify(value):
    return "warning" if value >= 70 else "normal"

def main():
    print(classify(75))

if __name__ == "__main__":
    main()
```

直接执行 `python temperature.py` 时，顶层执行环境的 `__name__` 为 `"__main__"`，所以调用 `main()`。其他模块通过 `import temperature` 导入时，`__name__` 通常为 `"temperature"`，入口保护下的代码不会执行；其他顶层定义和语句仍按导入规则执行。

这种写法使可复用函数与脚本入口分离，并非每个模块都必须采用的模板。避免在普通模块导入时无条件启动服务、发起收费模型请求或执行不可逆操作。

## 10. 异常处理

### 10.1 错误的分类与传播

程序可能存在语法错误、执行期间的异常或没有抛出异常但结果错误的业务逻辑缺陷。第三类仍需要测试和业务校验发现。

| 异常 | 常见原因 |
| --- | --- |
| `SyntaxError`、`IndentationError` | 语法或缩进不合法 |
| `TypeError` | 运算或参数所用的类型不适合 |
| `ValueError` | 类型适合但具体值不合法 |
| `NameError`、`UnboundLocalError` | 名称无法解析或局部名称尚未绑定 |
| `KeyError`、`IndexError` | 字典键缺失或索引越界 |
| `AttributeError` | 对象没有被访问的属性 |
| `ZeroDivisionError` | 除数为零 |
| `FileNotFoundError`、`PermissionError` | 文件或系统资源访问失败 |
| `ImportError`、`ModuleNotFoundError` | 模块或导入名称无法加载 |

异常是具有类型和附加信息的对象。产生异常后，Python 寻找匹配的处理器；当前调用不能处理时，异常向调用者传播。未处理的异常可能终止当前执行路径，并显示 traceback（调用回溯）。

阅读 traceback 时先识别末尾的异常类型与信息，再沿调用帧回溯到自己负责的代码位置，结合输入和状态定位原因。存在异常链时，还应关注先前的底层原因。

### 10.2 try、except、else、finally

```python
raw = "72.5"

try:
    value = float(raw)
except (TypeError, ValueError) as exc:
    print(f"Invalid reading: {exc}")
else:
    print(f"Reading: {value}")
finally:
    print("Conversion finished")
```

| 子句 | 执行条件或职责 |
| --- | --- |
| `try` | 放置预期可能失败的最小代码范围 |
| `except` | 捕获匹配的异常，多个处理器按顺序检查 |
| `else` | `try` 正常完成且没有异常或提前控制转移时执行 |
| `finally` | 在正常退出、异常传播或返回等控制转移过程中执行清理（进程强制终止等情况除外） |

`else` 中的异常不会由同一 `try` 的 `except` 捕获。较具体的异常处理器应放在较一般的处理器之前，否则前者可能无法匹配。

不要在 `finally` 中随意写 `return`，它可能覆盖待传播的异常或原来的返回值。Python 3.14 对从 `finally` 中退出的某些控制流语句会发出 `SyntaxWarning`。

### 10.3 主动抛出异常与异常链

```python
def parse_temperature(raw):
    try:
        value = float(raw)
    except (TypeError, ValueError) as exc:
        raise ValueError("temperature must be numeric") from exc

    if not -50 <= value <= 200:
        raise ValueError("temperature out of allowed example range")
    return value
```

此处的范围仅为示例校验约束，并非实际设备的安全范围。`raise` 主动抛出异常；`raise ... from exc` 保留显式因果关系。处理器内不带参数的 `raise` 可重新抛出当前正在处理的异常。

如果函数没有能力恢复某类错误，就不必在该函数中捕获它；也可在明确的抽象边界将底层错误转换为更有业务含义的异常并保留根因。自定义异常类可结合后续 PY-02 的继承知识学习。

### 10.4 工程中的异常处理原则

- 捕获真正能够处理的异常。不要用裸 `except:` 无差别吞掉错误。`except Exception:` 也应限制在明确的应用边界；它不会捕获 `KeyboardInterrupt`、`SystemExit` 等直接属于 `BaseException` 分支的异常。
- 不要把所有失败转换成 `None` 或空列表，否则无法区分“确实没有数据”和“查询失败”。
- 对预期输入错误提供明确原因；对内部错误保留诊断信息，在合适的边界处理，并避免向用户暴露密钥或敏感数据。
- 清理文件、连接等资源需要显式的管理方式；自动内存管理不保证及时释放外部资源。上下文管理器详见 PY-03。
- `assert` 适合开发阶段的内部不变量检查，不适合作为外部输入或权限校验，因为启用优化模式时断言可能被移除。

AI 应用需要区分输入格式错误、模型服务错误、工具执行错误等不同来源。重试、接口错误契约和服务可靠性在后端与系统设计模块中进一步讨论。

## 11. 语言机制在 AI 应用中的综合运用

假设上游已经将只读搜索工具的请求解析成 Python 字典。下面的最小示例对其参数进行基本校验，并构造独立的规范化结果。

```python
def normalize_search_request(request):
    if not isinstance(request, dict):
        raise TypeError("request must be a dictionary")

    query = request.get("query")
    if not isinstance(query, str) or not query.strip():
        raise ValueError("query must be a non-empty string")

    limit = request.get("limit", 5)
    if isinstance(limit, bool) or not isinstance(limit, int):
        raise TypeError("limit must be an integer")

    if not 1 <= limit <= 20:
        raise ValueError("limit must be between 1 and 20")

    return {"query": query.strip(), "limit": limit}

request = {"query": "  motor maintenance  ", "limit": 3}
normalized = normalize_search_request(request)
print(normalized)  # {'query': 'motor maintenance', 'limit': 3}
```

该示例不连接实际模型或检索服务。字典表达结构化输入，类型检查及条件分支验证数据，函数明确处理职责，新建返回字典避免修改输入，异常用于区分非法输入和正常结果。`limit` 的范围属于示例应用约束，不是 Python 或模型 API 限制。

真实应用需要在信任边界建立正式的数据契约，不能因为模型生成了 JSON 就认为输入一定合法。Pydantic 运行时验证归 BE-02，模型结构化输出与工具调用协议归 LM-06。

### 11.1 常见错误与修正思路

| 常见错误 | 原因 | 建议 |
| --- | --- | --- |
| `b = a` 后修改 `b` 导致 `a` 变化 | 多个名称共享对象 | 区分修改、重新绑定与复制 |
| `items = items.sort()` | 原地排序返回 `None` | 直接排序或使用 `sorted(items)` |
| 用 `value or default` 覆盖合法零值 | 真值不等于是否缺失 | 按契约检查 `None` 或键存在 |
| 使用 `is` 比较字符串内容 | 身份比较不等于值比较 | 使用 `==` |
| `bool("false")` 返回真 | 非空字符串具有真值 | 明确解析布尔文本 |
| 函数多次调用混入历史消息 | 可变默认参数共享 | 每次调用需要新状态时在函数体创建 |
| 遍历容器时删除元素 | 遍历状态受结构变化影响 | 创建新容器或遍历快照 |
| 导入模块即发起模型请求 | 顶层语句产生副作用 | 将运行入口与定义分离 |
| 捕获所有错误后返回空数据 | 失败语义被掩盖 | 针对性处理并保留原因 |

### 11.2 可维护代码的基本要求

函数应有明确职责、参数含义和返回约定，变量命名应表达业务意义。对外部输入，要区分缺失、类型错误和非法值；对共享可变对象，要明确所有权和修改边界；模块导入应避免不必要副作用；异常应在能处理它的层次传播或转换。

这些原则不是要求所有函数无副作用，也不是要求所有数据不可变，而是要求状态变化及错误语义可理解、可追踪，为后续类型系统、对象设计、并发和服务开发打好基础。

## 12. 知识自检

| 问题 | 参考答案要点 |
| --- | --- |
| 动态类型是否意味着类型不重要？ | 否，类型属于对象，操作遵守类型规则，应用仍需要数据契约。 |
| 为什么不能简单认为 CPython 逐行解释源码？ | 典型路径先编译代码对象，再执行字节码；实现细节不等于语言规范。 |
| `a = [1]; b = a; b.append(2)` 后 `a` 是什么？ | `[1, 2]`，两个名称引用同一列表。 |
| `==` 与 `is` 有何区别？ | 值相等与对象身份相同；判断 `None` 使用身份比较。 |
| 为什么浮点数直接相等比较可能不符合预期？ | 二进制表示存在近似误差，需按业务选择容差或十进制计算。 |
| 列表、字典与集合分别适合什么数据？ | 有序序列、键值映射、唯一元素及集合运算。 |
| 为什么浅复制不能完全隔离嵌套状态？ | 新外层容器仍可能引用相同的内部对象。 |
| `get()` 与 `d[key]` 的区别？ | 缺失键时返回默认值或引发 `KeyError`；`get()` 默认无法区分缺失与显式 `None`。 |
| `and`、`or` 一定返回布尔值吗？ | 不一定，可能返回操作数，并具有短路行为。 |
| 为什么函数能修改调用者的列表，却不能通过局部赋值改变调用者的名称？ | 对象共享，但名称绑定独立。 |
| 可变默认参数为何可能共享历史状态？ | 默认表达式在定义时求值，多次调用可能使用同一对象。 |
| LEGB 指什么？何时引发 `UnboundLocalError`？ | 局部、外层函数、模块全局、内置；局部名称在绑定前被读取。 |
| 导入模块为什么可能执行代码？ | 首次正常导入通常初始化模块并执行顶层语句。 |
| `try / except / else / finally` 各自负责什么？ | 可能失败的操作、异常处理、正常完成后的逻辑、退出清理。 |
| 为什么不能用 `assert` 验证外部请求？ | 优化模式可能移除断言，应使用显式校验。 |

## 参考资料

以 Python 3.14 官方文档为参考基线。正文示例为阐释语言机制而编写的最小示例，不依赖第三方包；注释中的输出是根据语言行为给出的预期结果，未逐段运行验证。

| 资料 | 主要内容 |
| --- | --- |
| [Python Tutorial — An Informal Introduction to Python](https://docs.python.org/3.14/tutorial/introduction.html) | 基础语法、数字、文本与序列 |
| [Python Tutorial — More Control Flow Tools](https://docs.python.org/3.14/tutorial/controlflow.html) | 条件、循环、模式匹配与函数 |
| [Python Tutorial — Data Structures](https://docs.python.org/3.14/tutorial/datastructures.html) | 容器、推导式和遍历 |
| [Python Tutorial — Modules](https://docs.python.org/3.14/tutorial/modules.html) | 模块、包、导入和脚本入口 |
| [Python Tutorial — Errors and Exceptions](https://docs.python.org/3.14/tutorial/errors.html) | 异常、异常链与清理 |
| [Python Language Reference — Data Model](https://docs.python.org/3.14/reference/datamodel.html) | 对象、身份、类型、值、可变性 |
| [Python Language Reference — Execution Model](https://docs.python.org/3.14/reference/executionmodel.html) | 名称绑定、作用域和异常传播 |
| [Python Standard Library — Built-in Types](https://docs.python.org/3.14/library/stdtypes.html) | 内置类型及运算语义 |
| [Python Tutorial — Floating-Point Arithmetic: Issues and Limitations](https://docs.python.org/3.14/tutorial/floatingpoint.html) | 浮点精度与比较 |
