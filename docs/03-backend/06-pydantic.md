---
doc_id: BE-02
read_date: null
is_read: false
mastery: null
---

# 数据建模与数据验证

| 基本信息 | 内容 |
| --- | --- |
| 教程 ID | BE-06 |
| 所属模块 | 03. 后端开发 |
| 学习优先级 | P0（核心） |
| 前置知识 | [BE-02《对象模型与类型系统》](02-objects-and-typing.md)、[BE-05《RESTful API 与接口设计》](05-api-design.md) |
| 技术体系 | Python、Pydantic v2、JSON Schema |
| 适用范围 | 后端开发、大模型应用、RAG、Agent 开发 |
| 最后更新日期 | 2026-12-07 |

## 1. 学习目标与知识体系

在《对象模型与类型系统》中，我们学习了如何利用类、类型注解、数据类和抽象接口描述程序内部的数据及组件契约。在《RESTful API 与接口设计》中，我们进一步学习了如何定义系统对外提供的请求与响应契约。

但是，类型注解本身并不能保证程序实际接收到的数据符合预期。来自前端页面、第三方接口、消息队列、配置文件以及大语言模型的数据，都可能存在字段缺失、类型错误、取值不合法或结构不一致等问题。

数据建模与数据验证（Data Modeling and Validation）主要解决如何描述数据结构、约束数据内容，并在系统边界完成数据检查与转换的问题。

![图 1　数据建模与验证在系统边界中的作用](assets/06-pydantic/be02-01-data-boundary.svg)

*图 1　数据建模与验证在系统边界中的作用*

本篇主要涉及数据契约与 Schema、Pydantic 数据模型、运行时验证、复杂数据结构、序列化与反序列化，以及 AI 应用中的结构化数据处理。

**核心学习目标是理解如何将不可信的外部输入转换为满足明确数据契约的程序对象，而不仅仅是掌握 Pydantic 的 API。**

## 2. 数据建模与数据契约

### 2.1 数据、数据模型与 Schema

数据（Data）是实际的信息内容，数据模型（Data Model）描述信息的组织方式，而 Schema 则以明确的规则描述数据应当满足的结构和约束。

例如，知识库检索请求可以表示为以下 JSON 数据：

```json
{
  "query": "工业机器人的常见故障有哪些？",
  "knowledge_base_id": 42,
  "top_k": 5
}
```

相应的数据契约可以定义为：

| 字段 | 数据类型 | 约束 |
| --- | --- | --- |
| query | string | 必填，长度为 1～1000 |
| knowledge_base_id | integer | 必填，正整数 |
| top_k | integer | 可省略，默认值为 5，范围为 1～100 |

上述契约不仅规定数据有哪些字段，还规定字段的类型、取值范围、是否必填及默认行为。

在实际软件系统中，数据契约使前端、后端、数据库访问层、AI 模型及外部工具能够按照约定交换信息，减少因数据结构不一致而产生的问题。

### 2.2 静态类型检查与运行时数据验证

Python 类型注解主要用于表达程序的类型契约，并为编辑器和静态类型检查器提供信息。

```python
def retrieve(top_k: int) -> None:
    print(top_k)

retrieve("invalid")
```

静态类型检查器可以发现上述调用存在类型错误，但 Python 在运行时不会仅因为类型注解而自动拒绝这次调用。

Pydantic 则可以利用类型注解建立运行时验证规则。

```python
from pydantic import BaseModel, Field

class SearchParams(BaseModel):
    top_k: int = Field(ge=1, le=100)

params = SearchParams(top_k="invalid")
```

上述代码将在构建模型时抛出 `ValidationError`。

| 对比维度 | 静态类型检查 | 运行时数据验证 |
| --- | --- | --- |
| 检查阶段 | 开发、代码检查阶段 | 程序运行阶段 |
| 检查对象 | 代码中的类型关系 | 实际输入数据 |
| 主要目的 | 提高代码正确性与可维护性 | 确保数据符合约束 |
| 代表工具 | mypy、Pyright | Pydantic |
| 是否处理外部数据转换 | 通常不负责 | 支持 |

两者相互补充，而不是相互替代。

### 2.3 数据验证的不同层次

数据正确性并不是一个单一的概念。在后端应用中，通常需要区分以下验证层次。

![图 2　数据验证与业务正确性的职责划分（非固定执行顺序）](assets/06-pydantic/be02-02-validation-layers.svg)

*图 2　数据验证与业务正确性的职责划分（非固定执行顺序）*

例如，一个知识库 ID 为 `42` 的请求可能同时涉及：

- ID 是否为正整数，由 Pydantic 验证。
- ID 对应的知识库是否存在，由业务服务和数据库检查。
- 当前用户是否具有访问权限，由授权机制判断。
- 检索结果是否与用户问题相关，由检索及评测机制判断。

因此，**数据验证通过不代表业务操作合法，也不代表 AI 生成的内容真实可靠。**

## 3. Pydantic 与数据建模

### 3.1 Pydantic 的基本原理

Pydantic 是 Python 生态中用于数据建模、运行时验证、类型转换、序列化和 Schema 生成的第三方库。

Pydantic v2 主要由两个部分组成：

| 组件 | 职责 |
| --- | --- |
| Pydantic | 提供 BaseModel、Field、验证器等 Python 开发接口 |
| pydantic-core | 主要使用 Rust 实现，负责核心数据验证与序列化 |

当开发者定义一个 Pydantic 模型时，Pydantic 会根据类型注解、字段约束和模型配置构建内部 Schema，并利用 pydantic-core 执行实际的验证和转换。

![图 3　Pydantic v2 数据验证的基本原理](assets/06-pydantic/be02-03-pydantic-core.svg)

*图 3　Pydantic v2 数据验证的基本原理*

这里的 Core Schema 是 Pydantic 内部使用的规则表示，与面向外部系统交换的 JSON Schema 不同。

安装 Pydantic：

```bash
uv add pydantic
```

本篇统一采用 Pydantic v2 接口，不再介绍 v1 的旧版使用方式。

### 3.2 BaseModel 与字段定义

`BaseModel` 是 Pydantic 最核心的数据模型基类。通过继承 `BaseModel`，可以使用类型注解定义字段，并声明相应的数据约束。

以下以知识库检索请求为例：

```python
from pydantic import BaseModel, Field, ConfigDict


class SearchRequest(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True,
    )

    query: str = Field(min_length=1, max_length=1000)
    knowledge_base_id: int = Field(gt=0)
    top_k: int = Field(default=5, ge=1, le=100)
    tags: list[str] = Field(default_factory=list)
```

使用该模型处理外部输入：

```python
raw_data = {
    "query": "  什么是 RAG？  ",
    "knowledge_base_id": "42"
}

request = SearchRequest.model_validate(raw_data)

print(request.query)              # 什么是 RAG？
print(request.knowledge_base_id)  # 42
print(request.top_k)              # 5
print(request.tags)               # []
```

Pydantic 根据模型定义完成了字符串空白处理、整数类型转换、默认值填充、字段约束检查及模型实例构建。

后续业务逻辑可以直接使用 `request` 对象，而不必反复处理原始字典及其类型问题。

### 3.3 必填字段、默认值与可空字段

数据建模中容易混淆的两个概念是字段是否必须提供，以及字段是否允许为空。

| 字段定义 | 是否必填 | 是否允许 None |
| --- | --- | --- |
| `name: str` | 是 | 否 |
| `name: str = "default"` | 否 | 否 |
| `name: str \| None` | 是 | 是 |
| `name: str \| None = None` | 否 | 是 |

例如：

```python
class Document(BaseModel):
    title: str
    description: str | None = None
```

`title` 必须提供，并且不能为 `None`；`description` 可以省略，也可以显式设置为 `None`。

**可空性（Nullability）与必填性（Requiredness）是两个独立的概念。**

对于 Pydantic v2，`Optional[str]` 与 `str | None` 表达相同的可空类型，但不会自动赋予字段默认值。

对于列表、字典等需要独立初始化的字段，推荐使用 `default_factory`：

```python
class Conversation(BaseModel):
    messages: list[str] = Field(default_factory=list)
```

另外，Pydantic 默认不验证字段默认值。需要检查默认值时，可以使用 `validate_default=True`。参见 [Models](https://docs.pydantic.dev/latest/concepts/models/) 与 [Fields](https://docs.pydantic.dev/latest/concepts/fields/)。

### 3.4 Field 与声明式约束

`Field()` 用于进一步描述字段的验证规则、默认值及元数据。

| 参数 | 含义 | 示例 |
| --- | --- | --- |
| `gt` | 大于 | `gt=0` |
| `ge` | 大于等于 | `ge=1` |
| `lt` | 小于 | `lt=100` |
| `le` | 小于等于 | `le=100` |
| `min_length` | 最小长度 | `min_length=1` |
| `max_length` | 最大长度 | `max_length=1000` |
| `pattern` | 正则表达式约束 | `pattern=r"^[A-Z]+$"` |
| `strict` | 严格类型验证 | `strict=True` |
| `description` | 字段说明 | `description="检索数量"` |
| `default_factory` | 默认值生成函数 | `default_factory=list` |
| `validate_default` | 验证默认值 | `validate_default=True` |

对于在多个模型中重复使用的约束，可以利用 `Annotated` 定义可复用类型。

```python
from typing import Annotated
from pydantic import BaseModel, Field

PositiveID = Annotated[int, Field(gt=0)]
TopK = Annotated[int, Field(ge=1, le=100)]


class SearchParams(BaseModel):
    knowledge_base_id: PositiveID
    top_k: TopK = 5


class DocumentParams(BaseModel):
    document_id: PositiveID
```

这种方式可以避免多个模型对同类字段采用不一致的验证规则。

### 3.5 模型配置

Pydantic v2 使用 `ConfigDict` 定义模型级别的行为。

| 配置 | 作用 |
| --- | --- |
| `extra="ignore"` | 忽略未定义字段，默认行为 |
| `extra="forbid"` | 拒绝未定义字段 |
| `extra="allow"` | 接受并保存额外字段 |
| `strict=True` | 对模型启用严格验证 |
| `validate_assignment=True` | 对字段重新赋值进行验证 |
| `validate_default=True` | 验证字段默认值 |
| `str_strip_whitespace=True` | 去除字符串两端的空白 |
| `from_attributes=True` | 支持从对象属性读取数据 |
| `frozen=True` | 限制模型字段的重新赋值 |

对于业务请求和 Agent 工具参数，通常推荐使用 `extra="forbid"`，避免错误字段被静默忽略。对于需要兼容第三方接口新增字段的场景，也可以根据接口演进策略使用 `extra="ignore"`。

需要注意，`frozen=True` 并不意味着所有嵌套对象都成为不可变对象，`validate_assignment=True` 也不会自动验证列表内部的原地修改。

## 4. 运行时数据验证

### 4.1 类型转换与严格模式

Pydantic 的验证不仅检查数据是否合法，还可以按照一定规则将输入转换为目标类型。

Pydantic 默认使用宽松模式（Lax Mode）。当输入与目标类型不完全一致，但符合转换规则时，会尝试进行转换。

```python
from pydantic import BaseModel

class Device(BaseModel):
    device_id: int

device = Device(device_id="42")

print(device.device_id)        # 42
print(type(device.device_id))  # int
```

严格模式（Strict Mode）则限制相应的隐式类型转换。

```python
from pydantic import BaseModel, ConfigDict

class Device(BaseModel):
    model_config = ConfigDict(strict=True)

    device_id: int
```

![图 4　整数类型的两种验证模式](assets/06-pydantic/be02-04-strict-mode.svg)

*图 4　整数类型的两种验证模式*

目标字段为 `device_id: int`，输入为 Python 对象。下表保留交互示例中的全部输入与验证模式组合。

| 输入 | 宽松模式 | 严格模式 |
| --- | --- | --- |
| `42` | 通过：42 | 通过：42 |
| `"42"` | 转换为整数 42 | ValidationError |
| `42.0` | 转换为整数 42 | ValidationError |
| `True` | 转换为整数 1 | ValidationError |
| `"abc"` | ValidationError | ValidationError |

严格模式可以应用于整个模型、单个字段或单次验证调用。

```python
# 字段级严格验证
device_id: int = Field(strict=True)

# 单次严格验证
Device.model_validate(raw_data, strict=True)
```

需要注意，严格模式不等同于完全禁止一切类型转换。由于 JSON 本身没有日期、UUID 等原生类型，Pydantic 对 JSON 输入的某些严格验证规则与 Python 对象输入有所区别。参见 [Strict Mode](https://docs.pydantic.dev/latest/concepts/strict_mode/)。

### 4.2 自定义字段验证器

当内置字段约束无法满足要求时，可以通过 `@field_validator` 定义自定义规则。

例如，某工业设备系统要求设备编码统一使用大写：

```python
from pydantic import BaseModel, field_validator

class Device(BaseModel):
    code: str

    @field_validator("code", mode="after")
    @classmethod
    def normalize_code(cls, value: str) -> str:
        value = value.strip().upper()

        if not value.startswith("DEV-"):
            raise ValueError("设备编码必须以 DEV- 开头")

        return value
```

```python
device = Device(code=" dev-001 ")

print(device.code)  # DEV-001
```

字段验证器既可以检查数据，也可以对数据进行规范化处理。

### 4.3 模型验证器与关联约束

某些规则无法通过单个字段独立判断，需要同时检查多个字段之间的关系。

例如，传感器的测量范围要求下限小于上限。

```python
from typing import Self
from pydantic import BaseModel, Field, model_validator

class SensorRange(BaseModel):
    lower: float = Field(allow_inf_nan=False)
    upper: float = Field(allow_inf_nan=False)

    @model_validator(mode="after")
    def check_range(self) -> Self:
        if self.lower >= self.upper:
            raise ValueError("下限必须小于上限")

        return self
```

字段验证器通常负责单个字段的约束，模型验证器则负责整个对象的关联规则。

对于查询时间范围、设备运行参数、文件切分配置、Agent 任务参数等复杂数据结构，模型验证器非常实用。

### 4.4 验证器的执行顺序

Pydantic 支持多种验证器执行模式，最常用的是 `before` 和 `after`。

![图 5　常见 Before / After 验证器的简化执行流程](assets/06-pydantic/be02-05-validator-order.svg)

*图 5　常见 Before / After 验证器的简化执行流程*

`before` 验证器接收尚未完成相应内部验证的数据，因此需要考虑原始输入可能具有任意类型。`after` 验证器处理已经完成相应验证的数据，通常更容易编写。

Pydantic 还支持 `plain` 和 `wrap` 等更高级的验证模式，但一般后端开发优先掌握 `before` 和 `after` 即可。参见 [Validators](https://docs.pydantic.dev/latest/concepts/validators/)。

### 4.5 验证错误与异常处理

当数据不能满足模型要求时，Pydantic 会抛出 `ValidationError`。

```python
from pydantic import ValidationError

try:
    SearchRequest.model_validate({
        "query": "",
        "knowledge_base_id": 42,
        "top_k": 200
    })
except ValidationError as exc:
    for error in exc.errors():
        print(error["loc"])
        print(error["type"])
        print(error["msg"])
```

`ValidationError.errors()` 会返回结构化的错误信息。

| 字段 | 含义 |
| --- | --- |
| `loc` | 错误发生的位置 |
| `type` | 错误类型 |
| `msg` | 错误描述 |
| `input` | 相关输入值（可能包含敏感数据） |
| `ctx` | 可选的错误上下文 |

对于嵌套数据，`loc` 可以进一步定位出错的字段或列表元素。

实际开发中，不应直接将包含敏感输入的完整错误对象返回给客户端或写入日志，而应根据接口错误契约提取必要信息。

### 4.6 验证机制的边界

Pydantic 模型并不是在任何情况下都能保证数据持续有效。

| 操作 | 是否进行验证 |
| --- | --- |
| `Model(...)` | 正常进行构造验证 |
| `model_validate()` | 按模型规则验证，已有模型实例的重新验证受配置影响 |
| `model_validate_json()` | 解析 JSON 并验证 |
| 普通字段重新赋值 | 默认不验证 |
| 开启 `validate_assignment` 后重新赋值 | 验证 |
| `model_construct()` | 跳过验证 |
| `model_copy(update=...)` | 不验证更新数据 |

例如：

```python
class Task(BaseModel):
    retries: int = Field(ge=0)

task = Task(retries=3)

# 默认不会验证此次重新赋值
task.retries = -1
```

因此，不能因为一个对象属于 Pydantic 模型，就认为它在整个生命周期中始终满足全部约束。

`model_construct()` 等绕过验证的接口只应在数据已经得到可靠验证或完全可信时使用。参见 [Models](https://docs.pydantic.dev/latest/concepts/models/)。

## 5. 复杂数据结构建模

### 5.1 嵌套模型

现实业务中的数据通常不是单层字段集合，而是具有层次结构的对象。

例如，工业资产检索请求可以包含多个结构化筛选条件。

```python
from pydantic import BaseModel, Field

class SearchFilter(BaseModel):
    category: str
    manufacturer: str | None = None


class AssetSearch(BaseModel):
    query: str
    filters: list[SearchFilter] = Field(
        default_factory=list
    )
```

输入数据：

```json
{
  "query": "适合机床上下料的工业机器人",
  "filters": [
    {
      "category": "robot",
      "manufacturer": "ABB"
    },
    {
      "category": "robot",
      "manufacturer": "KUKA"
    }
  ]
}
```

![图 6　嵌套模型及对象列表](assets/06-pydantic/be02-06-nested-model.svg)

*图 6　嵌套模型及对象列表*

Pydantic 会递归处理嵌套的数据结构，将其中的字典转换为相应的模型实例，并在各自的模型边界执行验证规则。

```python
request = AssetSearch.model_validate(raw_data)

print(request.filters[0].category)
print(request.filters[0].manufacturer)
```

嵌套模型特别适合描述 LLM 对话消息、RAG 检索结果、Agent 工具参数及复杂业务对象。

### 5.2 字面量、枚举与有限状态

`Literal` 可以限制字段只能取指定的值。

```python
from typing import Literal
from pydantic import BaseModel

class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str
```

输入其他角色值时，模型将拒绝该数据。

对于需要在多个业务模块中复用的有限取值集合，可以使用枚举（Enum）。

```python
from enum import StrEnum
from pydantic import BaseModel

class TaskStatus(StrEnum):
    PENDING = "pending"
    RUNNING = "running"
    SUCCEEDED = "succeeded"
    FAILED = "failed"
    CANCELLED = "cancelled"


class TaskInfo(BaseModel):
    task_id: str
    status: TaskStatus
```

这种建模方式可以保证任务状态属于已定义集合，但不能判断任务能否从某一状态转换为另一状态。状态转换规则仍由业务逻辑负责。

### 5.3 可辨识联合类型

AI 应用经常需要接收多种不同结构的数据，例如文本输入、图像输入以及不同类型的 Agent 执行事件。

普通联合类型虽然能够描述多种数据结构，但当候选模型存在相似字段时，可能产生匹配歧义。

可辨识联合类型（Discriminated Union）通过一个明确的类型标识字段选择对应的数据模型。

```python
from typing import Annotated, Literal
from pydantic import BaseModel, Field

class TextInput(BaseModel):
    kind: Literal["text"]
    text: str = Field(min_length=1)


class ImageInput(BaseModel):
    kind: Literal["image"]
    image_id: str = Field(min_length=1)


SearchInput = Annotated[
    TextInput | ImageInput,
    Field(discriminator="kind")
]


class RetrievalRequest(BaseModel):
    inputs: list[SearchInput] = Field(min_length=1)
```

输入示例：

```json
{
  "inputs": [
    {
      "kind": "text",
      "text": "六轴工业机器人"
    },
    {
      "kind": "image",
      "image_id": "img_001"
    }
  ]
}
```

![图 7　通过类型标识字段选择对应的数据模型](assets/06-pydantic/be02-07-discriminated-union.svg)

*图 7　通过类型标识字段选择对应的数据模型*

这种设计使不同类型的数据具有各自独立的字段结构和验证规则，不需要将所有可能出现的字段集中到一个包含大量可选字段的模型中。参见 [Unions](https://docs.pydantic.dev/latest/concepts/unions/)。

在 Agent 开发中，文本增量事件、工具调用事件、工具执行结果和任务完成事件都可以采用类似方式建模。

### 5.4 泛型数据模型

对于结构相同但内部数据类型不同的模型，可以使用泛型提高复用性。

例如，多个业务资源的分页结果通常具有相同的外部结构。

```python
from typing import Generic, TypeVar
from pydantic import BaseModel

T = TypeVar("T")


class Page(BaseModel, Generic[T]):
    items: list[T]
    total: int


class DocumentRead(BaseModel):
    id: int
    title: str


result = Page[DocumentRead](
    items=[
        {"id": 1, "title": "设备维修手册"}
    ],
    total=1
)
```

`Page[DocumentRead]` 表示分页结果中的每个元素均应满足 `DocumentRead` 的数据契约。

泛型模型适用于分页结果、批量数据、统一任务结果等具有稳定公共结构的场景。

### 5.5 TypeAdapter

并非所有数据验证都需要定义一个 `BaseModel` 子类。例如，只需要验证一个整数列表或某个联合类型时，可以使用 `TypeAdapter`。

```python
from pydantic import TypeAdapter

adapter = TypeAdapter(list[int])

result = adapter.validate_python(["1", 2, "3"])

print(result)  # [1, 2, 3]
```

`TypeAdapter` 可以为受支持的 Python 类型提供数据验证、序列化和 JSON Schema 生成能力。

对于频繁执行的相同验证任务，可以复用已有的 `TypeAdapter` 实例，避免重复构建验证规则。参见 [Type Adapter](https://docs.pydantic.dev/latest/concepts/type_adapter/)。

## 6. 序列化与反序列化

### 6.1 基本概念

程序中的数据对象通常不能直接作为网络传输数据或存储格式使用，需要完成不同数据表示之间的转换。

序列化（Serialization）是将程序对象转换为便于传输或存储的数据形式。反序列化（Deserialization）则是从外部数据恢复程序中的对象。

在后端开发中，JSON 是最常见的数据交换格式之一。

![图 8　JSON、Python 数据结构与模型对象之间的转换关系](assets/06-pydantic/be02-08-serialization.svg)

*图 8　JSON、Python 数据结构与模型对象之间的转换关系*

Pydantic 可以将 JSON 解析与数据验证组合为一个操作，也可以直接从模型生成 JSON 数据，不需要手动编写所有中间转换步骤。

### 6.2 常用数据转换接口

| Pydantic v2 方法 | 输入或输出 |
| --- | --- |
| `model_validate(data)` | 验证 Python 数据并创建模型 |
| `model_validate_json(data)` | 从 JSON 字符串或字节数据创建模型 |
| `model_dump()` | 导出 Python 字典 |
| `model_dump(mode="json")` | 导出 JSON 兼容的 Python 数据 |
| `model_dump_json()` | 导出 JSON 字符串 |
| `model_json_schema()` | 导出描述模型结构的 JSON Schema |

以下以文档信息为例：

```python
from datetime import datetime, timezone
from pydantic import BaseModel

class DocumentRead(BaseModel):
    id: int
    title: str
    created_at: datetime


document = DocumentRead(
    id=1,
    title="设备操作手册",
    created_at=datetime.now(timezone.utc)
)
```

导出 Python 字典：

```python
data = document.model_dump()
```

此时 `created_at` 仍然是 Python `datetime` 对象。

导出 JSON 兼容数据：

```python
data = document.model_dump(mode="json")
```

此时 `created_at` 被转换为可通过 JSON 传输的字符串。

直接生成 JSON 字符串：

```python
json_text = document.model_dump_json()
```

三个操作的区别在于最终数据表示，而不是数据模型本身。

### 6.3 序列化字段控制

实际开发中，经常需要根据不同业务场景选择输出字段。

| 参数 | 作用 |
| --- | --- |
| `include` | 只导出指定字段 |
| `exclude` | 排除指定字段 |
| `exclude_none=True` | 排除值为 None 的字段 |
| `exclude_unset=True` | 排除未显式设置的字段 |
| `exclude_defaults=True` | 排除值等于默认值的字段 |
| `by_alias=True` | 按字段别名导出 |

这些参数可以灵活控制数据输出，但对于长期稳定的公开 API，通常更推荐定义专门的响应模型，而不是完全依赖临时字段排除规则。

### 6.4 部分更新与字段缺失语义

在 PATCH 接口中，一个字段未被提供，与一个字段被显式设置为 `null`，通常代表不同的操作。

```python
from pydantic import BaseModel, ConfigDict

class DocumentPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    description: str | None = None
```

![PATCH 请求的三种字段状态](assets/06-pydantic/be02-patch-states.svg)

*PATCH 请求的三种字段状态*

| 字段状态 | 请求数据 | exclude_unset=True | 语义 |
| --- | --- | --- | --- |
| 字段缺失 | `{}` | `{}` | 客户端未提供 description，不修改原有描述。 |
| 显式 null | `{"description": null}` | `{"description": null}` | 客户端显式要求将原有描述清空。 |
| 提供新值 | `{"description": "新的设备说明"}` | `{"description": "新的设备说明"}` | 客户端要求将描述更新为新的内容。 |

对应的代码如下：

```python
patch = DocumentPatch.model_validate(raw_data)

update_data = patch.model_dump(
    exclude_unset=True
)
```

Pydantic 通过 `model_fields_set` 记录显式设置的字段，因此可以区分字段缺失与显式传入空值。参见 [Serialization](https://docs.pydantic.dev/latest/concepts/serialization/)。

这里不能简单地使用 `exclude_none=True` 替代 `exclude_unset=True`，否则客户端主动清空字段的操作可能被错误忽略。

### 6.5 字段别名与自定义序列化

不同系统可能使用不同的字段命名规范。例如，Python 后端使用 `snake_case`，前端接口采用 `camelCase`。

```python
from pydantic import BaseModel, Field

class UserRead(BaseModel):
    user_id: int = Field(
        validation_alias="userId",
        serialization_alias="userId"
    )


user = UserRead.model_validate({
    "userId": 42
})

print(user.user_id)  # 42

print(user.model_dump(by_alias=True))
# {'userId': 42}
```

字段别名使内部属性名称与外部数据名称可以相互独立。

对于内置序列化行为无法满足的场景，Pydantic 还提供 `@field_serializer` 和 `@model_serializer`，用于控制字段或模型的输出表示。

## 7. JSON Schema 与数据契约交换

### 7.1 JSON Schema 是什么

JSON Schema 是用于描述 JSON 数据结构和约束的规范，可以作为不同编程语言、软件组件及服务之间共享的数据契约。

例如，以下 Pydantic 模型：

```python
from pydantic import BaseModel, Field

class SearchParams(BaseModel):
    query: str = Field(min_length=1)
    top_k: int = Field(default=5, ge=1, le=100)
```

可以通过以下方法生成 JSON Schema：

```python
schema = SearchParams.model_json_schema()
```

生成结果的核心内容如下，省略部分标题等元数据：

```json
{
  "type": "object",
  "properties": {
    "query": {
      "type": "string",
      "minLength": 1
    },
    "top_k": {
      "type": "integer",
      "default": 5,
      "minimum": 1,
      "maximum": 100
    }
  },
  "required": ["query"]
}
```

JSON Schema 中常见的关键字包括：

| 关键字 | 含义 |
| --- | --- |
| `type` | 数据类型 |
| `properties` | 对象的字段定义 |
| `required` | 必填字段集合 |
| `minimum` / `maximum` | 数值边界 |
| `minLength` / `maxLength` | 字符串长度约束 |
| `enum` | 允许的值集合 |
| `items` | 数组元素的结构 |
| `additionalProperties` | 是否允许额外属性及其约束 |
| `anyOf` | 满足至少一个子 Schema |
| `oneOf` | 恰好满足一个子 Schema |
| `$ref` | 引用其他 Schema 定义 |
| `$defs` | 可复用的 Schema 定义 |

需要注意，JSON Schema 的 `default` 通常用于描述默认值，并不要求所有 JSON Schema 验证器自动填充该值。

### 7.2 Pydantic、JSON Schema 与 OpenAPI 的关系

![图 9　数据模型与跨系统契约的关系](assets/06-pydantic/be02-09-schema-contract.svg)

*图 9　数据模型与跨系统契约的关系*

| 技术 | 主要职责 |
| --- | --- |
| Pydantic | Python 数据建模、验证与序列化 |
| JSON Schema | 描述 JSON 数据结构和约束 |
| OpenAPI | 描述完整的 HTTP API 契约 |
| FastAPI | 实现 Web 服务，并结合数据模型生成 OpenAPI 文档 |
| TypeScript | 描述前端程序中的静态类型契约 |

Pydantic v2 支持生成验证模式（validation）和序列化模式（serialization）的 JSON Schema。当一个模型的输入表示与输出表示不完全相同时，可以分别生成相应的 Schema。参见 [JSON Schema](https://docs.pydantic.dev/latest/concepts/json_schema/)。

```python
input_schema = SearchParams.model_json_schema(
    mode="validation"
)

output_schema = SearchParams.model_json_schema(
    mode="serialization"
)
```

### 7.3 JSON Schema 的能力边界

JSON Schema 可以描述大量结构和数值约束，但不一定能够表达任意 Python 验证逻辑。

例如，以下要求通常仍需要程序执行额外检查：

| 约束 | 处理方式 |
| --- | --- |
| 检索数量必须为正整数 | JSON Schema |
| 两个字段满足复杂计算关系 | Python 自定义验证器 |
| 用户必须具有知识库访问权限 | 授权系统 |
| 数据库中设备编码不得重复 | 数据库唯一约束 |
| LLM 给出的故障原因必须真实可靠 | 证据检查与结果评测 |

因此，**生成 JSON Schema 并不意味着已经将整个业务验证过程转换成了跨语言的数据规范。**

此外，不同 LLM 服务商和工具协议可能仅支持 JSON Schema 的部分特性。实际使用时需要检查目标平台支持的 Schema 范围，相关知识由 [LM-06《结构化输出与 Function Calling》](../05-llm/06-structured-output-and-tool-calling.md) 负责。

## 8. 后端与 AI 应用中的数据模型设计

### 8.1 不同类型的数据模型

在实际后端项目中，不应该使用一个模型同时承担所有数据处理职责。

通常需要区分以下几类模型。

| 模型类型 | 主要职责 | 典型实现 |
| --- | --- | --- |
| 请求模型 | 接收和验证外部请求 | Pydantic |
| 响应模型 | 定义对外输出的数据结构 | Pydantic |
| 领域模型 | 表达核心业务状态与行为 | 普通类、dataclass 等 |
| 持久化模型 | 数据库字段、关系及持久化映射 | SQLAlchemy ORM |
| 配置模型 | 运行配置的读取与验证 | pydantic-settings |
| 工具参数模型 | 定义 Agent 工具输入契约 | Pydantic |
| 事件模型 | 描述消息、任务事件及状态变化 | Pydantic 等 |

![图 10　后端应用中的典型数据模型职责划分](assets/06-pydantic/be02-10-model-responsibilities.svg)

*图 10　后端应用中的典型数据模型职责划分*

不同类型的模型可以根据项目规模进行适当复用，但当输入、输出、业务行为和数据库结构存在明显差异时，应当进行职责分离。

### 8.2 创建、更新与响应模型

以知识库文档管理为例：

```python
from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict

class DocumentCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=1)
    content: str = Field(min_length=1)


class DocumentUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    description: str | None = None


class DocumentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str | None
    created_at: datetime
```

三个模型分别对应创建、部分更新和读取操作。

客户端创建文档时不需要提供数据库主键和创建时间；更新接口只允许修改指定字段；读取接口也不一定需要返回文档原始内容和内部处理信息。

这种设计能够限制客户端可提交的数据，控制系统对外暴露的信息，并使接口契约更加清晰。

### 8.3 在 FastAPI 中的应用

FastAPI 可以利用 Pydantic 模型完成请求体验证、响应数据处理和 OpenAPI Schema 生成。

```python
from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI()


class SearchRequest(BaseModel):
    query: str = Field(min_length=1)
    top_k: int = Field(default=5, ge=1, le=100)


class SearchResult(BaseModel):
    document_id: int
    score: float


@app.post("/search", response_model=list[SearchResult])
async def search(request: SearchRequest):
    # 示例：使用模拟检索结果
    return [
        {"document_id": 1, "score": 0.95}
    ]
```

在上述接口中，`SearchRequest` 定义输入契约，`SearchResult` 定义输出契约。FastAPI 负责将模型与 HTTP 请求处理机制集成。

对于普通的请求体验证失败，FastAPI 默认通常返回 HTTP 422。对于响应模型不匹配，则一般代表后端程序违反了输出契约，应作为服务端错误处理。参见 [Handling Errors](https://fastapi.tiangolo.com/tutorial/handling-errors/) 与 [Response Model](https://fastapi.tiangolo.com/tutorial/response-model/)。

FastAPI 的路由、请求生命周期和异常处理机制将在下一篇 [BE-07《Web 服务开发》](07-fastapi.md) 中系统介绍。

### 8.4 在数据库访问中的应用

SQLAlchemy ORM 模型主要描述数据库中的持久化对象，而 Pydantic 模型主要负责数据验证与对外数据表示。

Pydantic v2 可以通过 `from_attributes=True` 从 ORM 对象等具有属性的 Python 对象中读取数据。

```python
class DocumentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
```

```python
# orm_document 是从数据库查询得到的 ORM 对象
response = DocumentRead.model_validate(orm_document)
```

需要注意，从 ORM 对象读取属性可能触发延迟加载等数据库访问行为。因此，不能简单地将 ORM 对象转换理解为完全没有额外开销的字段复制操作。

相关的 ORM 映射、加载策略和 Session 生命周期由 [BE-08《SQLAlchemy 与数据库访问》](08-orm-and-migrations.md) 负责。

### 8.5 在 LLM 结构化输出中的应用

大语言模型生成的自然语言文本具有一定的不确定性。为了让下游程序稳定处理模型输出，通常需要定义明确的结构化数据模型。

例如，工业设备故障诊断结果：

```python
from typing import Literal
from pydantic import BaseModel, Field

class FaultDiagnosis(BaseModel):
    fault_type: str

    severity: Literal[
        "low",
        "medium",
        "high"
    ]

    confidence: float = Field(ge=0, le=1)

    possible_causes: list[str]

    recommendations: list[str]
```

模型生成的 JSON 可以通过 Pydantic 进行验证：

```python
diagnosis = FaultDiagnosis.model_validate_json(
    llm_output
)
```

如果验证成功，说明输出符合声明的数据结构及约束；如果验证失败，则需要按照应用策略重新生成、修复格式、报告错误或终止流程。

但即使 `confidence` 为 `0.95`，也不能说明模型的诊断结论具有真实的 95% 正确概率。输出结构合法与事实正确是不同的要求。

相关机制参见 [LM-06《结构化输出与 Function Calling》](../05-llm/06-structured-output-and-tool-calling.md)。

### 8.6 在 Agent 工具调用中的应用

Agent 工具通常需要定义明确的输入和输出契约。Pydantic 可以作为工具参数进入实际执行逻辑之前的验证层。

```python
from pydantic import BaseModel, Field, ConfigDict

class SearchMaintenanceRecordsArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")

    device_id: int = Field(gt=0, strict=True)
    query: str = Field(min_length=1, max_length=1000)
    limit: int = Field(default=10, ge=1, le=100)
```

![图 11　Agent 工具调用中的数据验证与执行边界](assets/06-pydantic/be02-11-agent-tool-validation.svg)

*图 11　Agent 工具调用中的数据验证与执行边界*

参数验证通过后，Agent 执行环境仍然需要检查当前用户是否有权查询对应设备的数据。

尤其对于具有外部副作用的工具，例如删除文档、修改生产参数或控制设备，必须将权限检查、执行约束和必要的人工审批作为独立机制，而不是仅依赖 Pydantic 验证。

相关内容由 [AG-03《Agent 工具设计与执行》](../07-agent/03-agent-tools.md) 进一步介绍。

### 8.7 工程实践中的常见问题

| 常见问题 | 推荐做法 |
| --- | --- |
| 使用大量无约束的 `dict` 和 `Any` | 为稳定的数据结构定义明确模型 |
| 所有接口共用一个数据模型 | 根据输入、更新和输出职责拆分 |
| 将可空字段误认为可省略字段 | 分别定义类型及默认值 |
| 忽略隐式类型转换带来的问题 | 对关键标识、数值及工具参数按需启用严格验证 |
| 认为模型实例始终有效 | 注意赋值、原地修改与绕过验证的接口 |
| PATCH 请求使用 `exclude_none` | 根据字段缺失语义使用 `exclude_unset` |
| 在验证器中执行数据库查询或网络请求 | 将涉及外部状态的规则放入业务服务 |
| 直接返回完整内部模型 | 定义专门的响应模型 |
| 认为 JSON Schema 等价于全部业务规则 | 保留程序级业务验证与权限检查 |
| 认为 LLM 结构化输出必然正确 | 增加事实、证据及执行结果校验 |

对于配置数据的读取和验证，可以使用 `pydantic-settings`，其环境变量、配置来源和优先级管理参见 [BE-03《开发环境与依赖管理》](03-environment-and-dependencies.md)。

## 9. 知识自检

| 问题 | 核心答案 |
| --- | --- |
| 数据模型与 Schema 有什么区别？ | 数据模型描述信息组织方式，Schema 以明确规则描述数据结构及约束。 |
| Python 类型注解为什么不能代替 Pydantic？ | 类型注解主要表达静态类型契约，不会自动完成外部数据的运行时验证。 |
| Pydantic v2 的基本运行原理是什么？ | 根据模型定义构建内部 Schema，由 pydantic-core 执行验证与序列化。 |
| BaseModel 与 dataclass 有什么区别？ | BaseModel 主要提供运行时数据验证、转换和序列化；标准 dataclass 主要简化数据对象定义。 |
| 可空字段是否一定可以省略？ | 否，是否允许 None 与是否必须提供是两个独立概念。 |
| 宽松模式与严格模式有什么区别？ | 对隐式类型转换的允许程度不同。 |
| 字段验证器与模型验证器有什么区别？ | 分别处理字段级约束和模型整体约束。 |
| Before 和 After 验证器有什么区别？ | 分别处理相应内部验证之前和之后的数据。 |
| 可辨识联合类型有什么作用？ | 通过类型标识选择对应的数据结构及验证规则。 |
| TypeAdapter 有什么作用？ | 不必定义 BaseModel，也可以对受支持的类型进行验证和序列化。 |
| model_dump 与 model_dump_json 有什么区别？ | 前者导出 Python 字典，后者生成 JSON 字符串。 |
| exclude_unset 与 exclude_none 有什么区别？ | 前者排除未设置字段，后者排除值为 None 的字段。 |
| Pydantic 与 JSON Schema 有什么区别？ | 前者提供 Python 运行时数据处理能力，后者描述可跨系统共享的数据契约。 |
| 为什么需要分离 ORM 模型与请求响应模型？ | 持久化结构与外部接口契约具有不同职责。 |
| Agent 工具参数验证通过后是否可以直接执行？ | 仍需要权限、业务条件、执行风险等检查。 |
| LLM 结构化输出验证通过是否代表内容正确？ | 否，还需要语义、事实、证据及业务正确性验证。 |

### 知识掌握进度

- [ ] 理解数据建模、数据契约与运行时验证
- [ ] 掌握 BaseModel、Field 和 ConfigDict
- [ ] 区分必填字段、默认值与可空字段
- [ ] 掌握宽松模式与严格模式
- [ ] 掌握字段验证器与模型验证器
- [ ] 理解验证错误及验证机制的边界
- [ ] 掌握嵌套模型、枚举与联合类型
- [ ] 了解泛型模型与 TypeAdapter
- [ ] 掌握序列化、反序列化及部分更新
- [ ] 理解 JSON Schema 与 OpenAPI 的关系
- [ ] 理解请求模型、响应模型与 ORM 模型的职责
- [ ] 能够为 LLM 输出和 Agent 工具设计数据契约

## 参考资料

| 参考资料 | 主要内容 |
| --- | --- |
| [Pydantic 官方文档：Models](https://docs.pydantic.dev/latest/concepts/models/) | 模型定义与运行机制 |
| [Pydantic 官方文档：Fields](https://docs.pydantic.dev/latest/concepts/fields/) | 字段约束与默认值 |
| [Pydantic 官方文档：Strict Mode](https://docs.pydantic.dev/latest/concepts/strict_mode/) | 严格验证模式 |
| [Pydantic 官方文档：Validators](https://docs.pydantic.dev/latest/concepts/validators/) | 自定义验证器 |
| [Pydantic 官方文档：Unions](https://docs.pydantic.dev/latest/concepts/unions/) | 联合类型与可辨识联合类型 |
| [Pydantic 官方文档：Type Adapter](https://docs.pydantic.dev/latest/concepts/type_adapter/) | 通用类型验证 |
| [Pydantic 官方文档：Serialization](https://docs.pydantic.dev/latest/concepts/serialization/) | 数据序列化 |
| [Pydantic 官方文档：JSON Schema](https://docs.pydantic.dev/latest/concepts/json_schema/) | Schema 生成 |
| [JSON Schema 官方规范](https://json-schema.org/specification) | JSON 数据契约规范 |
| [FastAPI 官方文档](https://fastapi.tiangolo.com/tutorial/) | Web 服务中的数据模型集成 |
