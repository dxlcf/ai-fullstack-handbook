---
read_date: null
is_read: false
mastery: null
---

# Pydantic 与数据验证

- **教程 ID：** BE-02
- **所属模块：** 后端开发
- **学习优先级：** P0
- **前置知识：** [PY-02《Python 对象模型与类型注解》](../02-python/02-objects-and-typing.md)
- **适用版本：** Pydantic v2

## 1. Pydantic 是什么

Pydantic 是 Python 中用于数据建模、运行时验证、类型转换和序列化的第三方库。它利用 Python 类型注解描述数据结构，并在程序运行时检查输入数据是否满足约束。

普通 Python 类型注解主要用于描述类型契约，并不会自动验证实际传入的数据。例如：

```python
def predict(device_id: int):
    print(device_id)

predict("abc")
```

虽然参数声明为 `int`，但 Python 默认不会拒绝上述调用。

在后端开发中，来自前端、外部 API、配置文件和大语言模型的数据都可能存在类型错误、字段缺失或取值不合法等问题。Pydantic 可以在这些数据进入业务逻辑之前完成验证和转换。

![图 1　Pydantic 在数据输入边界的作用](assets/02-pydantic/01-validation-boundary.svg)

*图 1　Pydantic 在数据输入边界的作用*

**Pydantic 的核心价值是将外部输入转换为符合明确数据契约的 Python 对象。**

## 2. BaseModel 与数据建模

`BaseModel` 是 Pydantic 最核心的类。通过继承它，可以使用类型注解和字段约束定义数据模型。

例如，定义一个知识库检索请求：

```python
from pydantic import BaseModel

class SearchRequest(BaseModel):
    query: str
    knowledge_base_id: int
    top_k: int = 5
```

创建模型实例：

```python
request = SearchRequest(
    query="设备故障的原因是什么？",
    knowledge_base_id="42"
)

print(request.knowledge_base_id)  # 42
print(request.top_k)             # 5
```

Pydantic 自动将字符串 `"42"` 转换为整数 `42`，并为未提供的 `top_k` 填充默认值。

Pydantic v2 根据模型的类型注解和配置构建内部验证规则，由主要使用 Rust 实现的 `pydantic-core` 执行核心验证与序列化操作。

### 2.1 必填字段、默认值与可空字段

| 字段定义 | 是否必填 | 是否允许 None |
|---|---|---|
| `name: str` | 是 | 否 |
| `name: str = "default"` | 否 | 否 |
| `name: str \| None` | 是 | 是 |
| `name: str \| None = None` | 否 | 是 |

需要特别注意，**允许字段为 None，并不意味着该字段可以省略。** 是否必填主要取决于字段有没有默认值。

### 2.2 Field 与字段约束

仅仅限制数据类型通常还不够，还需要对数据的长度、范围和格式进行约束。

```python
from pydantic import BaseModel, Field

class SearchRequest(BaseModel):
    query: str = Field(min_length=1, max_length=1000)
    knowledge_base_id: int = Field(gt=0)
    top_k: int = Field(default=5, ge=1, le=100)
```

常见字段约束如下：

| 参数 | 含义 |
|---|---|
| `gt` | 大于 |
| `ge` | 大于等于 |
| `lt` | 小于 |
| `le` | 小于等于 |
| `min_length` | 最小长度 |
| `max_length` | 最大长度 |
| `pattern` | 正则表达式约束 |
| `description` | 字段说明 |
| `default_factory` | 生成默认值的函数 |

例如，`Field(default_factory=list)` 可以为每个模型实例生成新的空列表。

Pydantic 的 `BaseModel` 默认不会验证字段默认值，如有需要，可以通过 `validate_default=True` 启用。参见 [Models](https://docs.pydantic.dev/latest/concepts/models/) 与 [Fields](https://docs.pydantic.dev/latest/concepts/fields/)。

## 3. 数据验证与类型转换

### 3.1 宽松模式与严格模式

Pydantic 默认采用宽松验证模式（Lax Mode），对于符合转换规则的输入，会尝试将其转换为目标类型。

严格模式（Strict Mode）则限制隐式类型转换。

```python
from pydantic import BaseModel, ConfigDict

class Device(BaseModel):
    model_config = ConfigDict(strict=True)

    device_id: int
```

对于 `device_id` 字段，两种模式的验证结果如下：

| 输入值 | 宽松模式 | 严格模式 |
|---|---|---|
| `42` | 通过 | 通过 |
| `"42"` | 转换为整数 | 失败 |
| `42.0` | 转换为整数 | 失败 |
| `"abc"` | 失败 | 失败 |

严格模式可以应用于整个模型、单个字段或单次验证。对于部分类型，从 JSON 验证时的严格规则与直接验证 Python 对象有所不同。参见 [Strict Mode](https://docs.pydantic.dev/latest/concepts/strict_mode/)。

### 3.2 验证异常

当输入无法满足数据模型的要求时，Pydantic 会抛出 `ValidationError`。

```python
from pydantic import ValidationError

try:
    SearchRequest(
        query="",
        knowledge_base_id=1,
        top_k=200
    )
except ValidationError as e:
    print(e.errors())
```

`errors()` 返回结构化错误信息，其中包含错误位置、错误类型及错误描述等内容。

这使得后端可以统一处理数据验证失败，而不必为每个字段手动编写大量判断逻辑。

### 3.3 模型配置

通过 `ConfigDict` 可以调整整个模型的行为。

| 配置 | 作用 |
|---|---|
| `strict=True` | 启用严格模式 |
| `extra="ignore"` | 忽略未定义字段，默认行为 |
| `extra="forbid"` | 拒绝未定义字段 |
| `extra="allow"` | 接受并保存额外字段 |
| `validate_assignment=True` | 对字段重新赋值进行验证 |
| `from_attributes=True` | 支持从对象属性读取数据 |

对于要求严格的 API 请求或 Agent 工具参数，可以考虑使用 `extra="forbid"`，防止未定义字段被静默忽略。

## 4. 嵌套模型与自定义验证器

### 4.1 嵌套模型

Pydantic 模型可以包含其他模型，从而描述复杂的层次化数据结构。

例如，大模型对话请求通常包含多个消息对象：

```python
from typing import Literal
from pydantic import BaseModel

class Message(BaseModel):
    role: Literal["system", "user", "assistant"]
    content: str

class ChatRequest(BaseModel):
    model: str
    messages: list[Message]
    stream: bool = False
```

对应的输入数据：

```json
{
  "model": "example-model",
  "messages": [
    {
      "role": "user",
      "content": "什么是 RAG？"
    }
  ],
  "stream": true
}
```

![图 2　嵌套数据模型的结构](assets/02-pydantic/02-nested-model.svg)

*图 2　嵌套数据模型的结构*

Pydantic 会递归验证嵌套字段，并将输入中的消息字典转换为 `Message` 模型对象。

### 4.2 字段验证器

当内置字段约束无法满足要求时，可以使用 `@field_validator` 定义自定义验证规则。

```python
from pydantic import BaseModel, field_validator

class Document(BaseModel):
    title: str

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("标题不能为空")

        return value
```

该验证器负责去除标题两端的空白字符，并拒绝空标题。

### 4.3 模型验证器

`@model_validator` 用于处理多个字段之间的关联约束。

```python
from pydantic import BaseModel, model_validator

class SensorRange(BaseModel):
    lower: float
    upper: float

    @model_validator(mode="after")
    def validate_range(self):
        if self.lower >= self.upper:
            raise ValueError("下限必须小于上限")

        return self
```

字段验证器通常负责单个字段，模型验证器通常负责跨字段规则。验证器可以通过 `mode="before"` 或 `mode="after"` 分别在内部验证之前或之后执行。参见 [Validators](https://docs.pydantic.dev/latest/concepts/validators/)。

## 5. 序列化与反序列化

序列化（Serialization）是将程序中的对象转换为便于传输或存储的数据形式；反序列化（Deserialization）则是将外部数据解析为程序中的对象。

![图 3　Pydantic 数据转换过程](assets/02-pydantic/03-serialization.svg)

*图 3　Pydantic 数据转换过程*

Pydantic v2 中常用的方法如下：

| 方法 | 作用 |
|---|---|
| `model_validate()` | 验证输入数据并创建模型 |
| `model_validate_json()` | 从 JSON 数据验证并创建模型 |
| `model_dump()` | 将模型转换为 Python 字典 |
| `model_dump(mode="json")` | 转换为 JSON 兼容的 Python 数据 |
| `model_dump_json()` | 将模型转换为 JSON 字符串 |
| `model_json_schema()` | 生成模型的 JSON Schema |

例如：

```python
request = SearchRequest.model_validate({
    "query": "什么是 RAG？",
    "knowledge_base_id": 1
})

data = request.model_dump()
json_text = request.model_dump_json()
```

序列化时还可以使用 `exclude`、`exclude_none`、`exclude_unset` 等参数控制输出字段。其中，`exclude_unset=True` 常用于提取 PATCH 请求中客户端实际提供的字段。参见 [Serialization](https://docs.pydantic.dev/latest/concepts/serialization/)。

## 6. 配置管理

在 Pydantic v2 中，配置管理功能由独立的 `pydantic-settings` 包提供。

```python
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env")

    database_url: str
    model_name: str = "example-model"
    debug: bool = False
```

该模型能够从环境变量、`.env` 文件等配置来源读取数据，并进行类型转换与验证。

相比在代码中直接写死数据库地址、模型名称和运行参数，配置模型能够提高应用在不同部署环境下的可维护性。

实际开发中，API Key、数据库密码等敏感配置不应提交到 Git 仓库。参见 [Settings Management](https://docs.pydantic.dev/latest/concepts/pydantic_settings/)。

## 7. JSON Schema 与 AI 全栈应用

### 7.1 JSON Schema

JSON Schema 是用于描述 JSON 数据结构与约束的规范。

Pydantic 可以根据模型定义自动生成 JSON Schema：

```python
from pydantic import BaseModel, Field

class SearchParams(BaseModel):
    query: str
    top_k: int = Field(default=5, ge=1, le=100)

schema = SearchParams.model_json_schema()
```

生成结果的核心内容如下（省略部分标题等元数据）：

```json
{
  "type": "object",
  "properties": {
    "query": {
      "type": "string"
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

JSON Schema 描述数据应当具备的结构，而 JSON 数据是符合或不符合这些约束的具体实例。自定义 Python 验证器中的任意业务逻辑不一定能够完整表达为 JSON Schema。参见 [JSON Schema](https://docs.pydantic.dev/latest/concepts/json_schema/)。

### 7.2 在 AI 全栈开发中的作用

![图 4　Pydantic 在 AI 全栈开发中的应用](assets/02-pydantic/04-ai-fullstack-applications.svg)

*图 4　Pydantic 在 AI 全栈开发中的应用*

| 应用场景 | Pydantic 的作用 |
|---|---|
| FastAPI | 请求验证、响应模型、OpenAPI 文档生成 |
| LLM 应用 | 结构化输出建模与结果验证 |
| RAG | 检索参数、文档元数据及检索结果建模 |
| Agent | 工具参数、执行结果及状态数据建模 |
| 工程配置 | 环境变量与配置数据验证 |

需要注意，数据验证通过不代表业务逻辑正确，也不代表大模型生成的内容真实可靠。例如，一个故障诊断结果即使符合 JSON Schema，其中的故障原因仍然可能是错误的。

大模型结构化输出机制将在 LM-06《结构化输出与 Function Calling》中进一步介绍。

## 8. 常见问题与知识自检

| 问题 | 核心答案 |
|---|---|
| Python 类型注解与 Pydantic 有什么区别？ | 静态类型契约与运行时数据验证的区别 |
| Pydantic 与 dataclass 有什么区别？ | Pydantic 提供运行时验证、转换、序列化及 Schema 生成 |
| 宽松模式与严格模式有什么区别？ | 是否允许相应的隐式类型转换 |
| 可空字段是否一定可以省略？ | 否，是否必填取决于默认值等定义 |
| 字段验证器与模型验证器有什么区别？ | 单字段约束与模型整体约束 |
| `model_dump()` 与 `model_json_schema()` 有什么区别？ | 导出实际数据与导出数据结构规范 |
| 验证通过是否意味着业务数据正确？ | 否，仍需业务规则、权限和真实性检查 |

**掌握 Pydantic 的关键，是理解如何将类型注解转化为可执行的数据契约，使外部数据在进入业务逻辑之前得到必要的验证和转换。**

## 参考资料

1. [Pydantic 官方文档 — Models](https://docs.pydantic.dev/latest/concepts/models/)
2. [Pydantic 官方文档 — Fields](https://docs.pydantic.dev/latest/concepts/fields/)
3. [Pydantic 官方文档 — Strict Mode](https://docs.pydantic.dev/latest/concepts/strict_mode/)
4. [Pydantic 官方文档 — Validators](https://docs.pydantic.dev/latest/concepts/validators/)
5. [Pydantic 官方文档 — Serialization](https://docs.pydantic.dev/latest/concepts/serialization/)
6. [Pydantic 官方文档 — Settings Management](https://docs.pydantic.dev/latest/concepts/pydantic_settings/)
7. [Pydantic 官方文档 — JSON Schema](https://docs.pydantic.dev/latest/concepts/json_schema/)

说明：代码示例未实际运行验证。
