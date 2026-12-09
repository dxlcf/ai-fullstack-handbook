---
read_date: null
is_read: false
mastery: null
---

# 软件测试与质量保障

- **教程 ID：** EN-01
- **所属模块：** 09-engineering（工程化与部署）
- **学习优先级：** P0（核心）
- **前置知识：** [BE-03《开发环境与依赖管理》](../03-backend/03-environment-and-dependencies.md)、[BE-07《Web 服务开发》](../03-backend/07-fastapi.md)
- **技术路线：** pytest + FastAPI TestClient + HTTPX + Vitest + Playwright
- **最后更新日期：** 2026-12-01

## 1. 学习目标与适用范围

软件测试（Software Testing）是通过检查和执行软件，发现潜在缺陷、验证软件行为是否符合预期，并评估软件质量的过程。质量保障（Quality Assurance，QA）则是更广泛的工程活动，涉及需求分析、代码规范、代码审查、自动化测试、发布检查等多个环节，目的是预防缺陷并提高软件交付质量。

对于 AI 全栈开发工程师而言，能够调用大语言模型、构建 RAG 系统或实现 Agent 工作流，并不意味着能够交付一个可靠的软件产品。还需要确保前后端交互、数据库操作、模型调用、工具执行、异常处理和权限控制等功能能够稳定运行。

本篇教程主要介绍以下内容：

- 单元测试、集成测试、契约测试与端到端测试。
- 测试用例设计、测试隔离与测试策略。
- pytest、Fixture、Mock 与代码覆盖率。
- FastAPI 接口测试与前端自动化测试。
- AI 应用中的软件测试方法。
- 回归测试、质量门禁与持续质量保障。

本篇侧重软件工程层面的功能正确性和运行可靠性，不深入讨论专业测试理论、复杂自动化测试平台以及大模型生成质量的评估方法。模型、RAG 和 Agent 的行为评测由对应专题负责。

## 2. 软件测试的基本概念

### 2.1 为什么需要软件测试

在软件开发过程中，代码缺陷不仅可能来自算法错误，还可能来自数据格式不一致、业务逻辑遗漏、接口变更、并发冲突、外部服务异常等问题。

以一个 AI 知识库问答系统为例：

| 系统模块 | 可能出现的问题 |
|---|---|
| 前端界面 | 消息重复显示、停止生成按钮失效 |
| 后端 API | 请求参数验证错误、异常响应不符合约定 |
| 数据库 | 数据写入失败、事务回滚不完整 |
| RAG 系统 | 文档解析失败、引用 ID 错误 |
| LLM 调用 | 请求超时、响应解析失败 |
| Agent | 工具参数错误、任务状态无法恢复 |
| 权限管理 | 用户访问了其他租户的知识库 |

软件测试的作用是尽可能在发布之前发现这些问题，并在系统持续迭代过程中防止已经修复的问题再次出现。

**自动化测试的长期价值不仅在于发现当前缺陷，还在于为代码修改、重构和功能扩展提供可靠的反馈机制。**

### 2.2 测试用例与断言

测试用例（Test Case）是为了验证某项软件行为而设计的一组输入、前置条件、操作和预期结果。

例如，测试知识库文档上传接口：

| 测试要素 | 示例 |
|---|---|
| 测试目标 | 验证合法 PDF 文档能够上传 |
| 前置条件 | 用户已登录且具有知识库写入权限 |
| 输入数据 | 一个符合大小限制的 PDF 文件 |
| 执行操作 | 调用文档上传 API |
| 预期结果 | 返回成功状态及文档 ID |
| 附加验证 | 数据库中存在对应文档记录 |

断言（Assertion）是测试代码中用于判断实际结果是否符合预期的表达式。

例如：

```python
assert response.status_code == 201
assert response.json()["status"] == "uploaded"
```

如果断言不成立，测试就会失败。

一个好的测试不应只验证程序没有报错，而应验证程序是否产生了正确的业务结果。

### 2.3 软件测试与质量保障的区别

| 对比维度 | 软件测试 | 质量保障 |
|---|---|---|
| 核心目标 | 发现缺陷、验证行为 | 预防缺陷、提高整体质量 |
| 关注对象 | 软件功能与运行行为 | 整个软件开发和交付过程 |
| 典型手段 | 单元测试、接口测试、端到端测试 | 开发规范、代码审查、测试策略、质量门禁 |
| 实施阶段 | 开发、集成、发布等阶段 | 贯穿软件生命周期 |

软件测试是质量保障的重要组成部分，但不是全部。即使所有测试用例均通过，也不能证明软件不存在缺陷，因为测试只能覆盖有限的输入、环境和执行场景。

### 2.4 常见测试分类

测试可以从多个维度进行分类，这些分类并不互斥。

| 分类维度 | 常见类型 |
|---|---|
| 测试范围 | 单元测试、集成测试、端到端测试 |
| 验证目标 | 功能测试、性能测试、安全测试、兼容性测试 |
| 执行方式 | 手工测试、自动化测试 |
| 对内部实现的了解程度 | 黑盒测试、白盒测试、灰盒测试 |
| 开发与发布目的 | 冒烟测试、回归测试、验收测试 |

对于 AI 全栈开发岗位，优先掌握测试范围、自动化测试和回归测试相关知识，再根据业务需要补充性能测试与安全测试。

## 3. 软件测试的层次与策略

### 3.1 单元测试（Unit Testing）

单元测试针对软件中相对独立的最小可测试单元，例如函数、类或业务逻辑模块，验证其行为是否符合预期。

单元测试通常通过隔离数据库、网络和外部服务等依赖，提高测试速度和稳定性。

例如，在 AI 应用中，以下功能适合进行单元测试：

- 文本清洗与文档切分。
- 模型调用参数构造。
- Token 用量与费用计算。
- Agent 工具参数验证。
- 业务权限判断与状态转换。

单元测试并不意味着每个函数都必须单独编写测试，更重要的是验证具有实际意义的业务行为和逻辑分支。

### 3.2 集成测试（Integration Testing）

集成测试验证多个软件组件协同工作时是否能够正确运行，重点关注组件之间的交互。

例如，单独测试 SQLAlchemy 查询函数可能没有问题，但当 FastAPI、SQLAlchemy 和 PostgreSQL 组合运行时，仍可能出现事务、连接、字段映射或数据类型不兼容等问题。

| 集成对象 | 测试内容 |
|---|---|
| FastAPI + PostgreSQL | API 请求与数据库读写 |
| FastAPI + Redis | 缓存写入、读取与失效 |
| RAG + pgvector | 向量存储与检索接口 |
| Agent + MCP Server | 工具发现、参数传递与执行结果 |
| 后端 + LLM SDK | 请求构造、响应解析与异常处理 |

集成测试通常比单元测试执行成本更高，但能够发现组件独立运行时无法发现的问题。

### 3.3 契约测试（Contract Testing）

契约测试验证不同软件组件之间的交互是否符合双方约定的接口契约。

假设后端接口约定返回以下 JSON：

```json
{
  "answer": "设备运行正常",
  "sources": [
    {
      "document_id": "doc_001",
      "page": 12
    }
  ]
}
```

前端依赖 `answer` 和 `sources` 字段进行页面渲染。如果后端开发人员将 `sources` 修改为 `references`，即使后端内部逻辑仍然正确，前端也可能无法正常工作。

契约测试主要检查：

| 契约内容 | 验证对象 |
|---|---|
| 请求格式 | 参数名称、类型、必填字段 |
| 响应格式 | 字段名称、数据类型、嵌套结构 |
| 状态码 | 成功与失败的响应约定 |
| 错误结构 | 错误码、错误消息 |
| 兼容性 | 接口修改是否破坏已有调用方 |

OpenAPI 和 JSON Schema 可以作为接口契约的依据；Pact 等工具则支持消费者驱动的契约测试（Consumer-Driven Contract Testing），根据调用方的实际需求验证服务提供方是否满足约定。参见 [Pact 官方文档](https://docs.pact.io/)。

契约测试与集成测试存在交叉，但契约测试更关注接口兼容性，而集成测试更关注组件实际协作的正确性。

### 3.4 端到端测试（End-to-End Testing）

端到端测试（E2E Testing）从用户或系统外部调用方的角度出发，验证完整业务流程是否能够正常完成。

例如，一个 AI 知识库问答系统的端到端测试流程：

```text
用户登录
    ↓
创建知识库
    ↓
上传文档
    ↓
等待文档解析与索引构建
    ↓
输入问题
    ↓
接收 AI 流式回答
    ↓
查看引用来源
    ↓
验证历史对话记录
```

端到端测试能够覆盖前端、后端、数据库和 AI 服务之间的完整业务链路，但执行速度较慢，测试环境和维护成本通常也更高。

因此，应优先覆盖关键业务流程，而不是将所有细节都交给端到端测试。

### 3.5 测试金字塔（Test Pyramid）

测试金字塔是一种经典的自动化测试组织思想，其核心是通过大量低成本测试和少量高成本测试，建立合理的测试体系。

![图 1　测试金字塔：以低成本测试为基础，以关键业务流程测试为补充](assets/01-software-testing/01-test-pyramid.svg)

图 1　测试金字塔：以低成本测试为基础，以关键业务流程测试为补充

| 对比维度 | 单元测试 | 集成测试 | 端到端测试 |
|---|---|---|---|
| 测试范围 | 独立逻辑 | 多个组件 | 完整业务流程 |
| 执行速度 | 快 | 中等 | 通常较慢 |
| 环境依赖 | 少 | 较多 | 多 |
| 故障定位 | 较容易 | 中等 | 较困难 |
| 维护成本 | 通常较低 | 中等 | 通常较高 |

测试金字塔是一种指导思想，而不是要求所有项目遵循固定的测试比例。契约测试、组件测试等也可以根据系统特点纳入测试体系。

对于 AI 全栈应用，比较合理的策略是优先测试确定性的业务逻辑，再通过集成测试验证数据库、模型适配器及工具接口，最后通过少量端到端测试验证核心业务链路。

## 4. 测试用例设计

### 4.1 正常、异常与边界场景

测试不能只验证正常情况下的功能，还需要覆盖异常输入和边界条件。

以一个限制文档大小为 20 MB 的上传接口为例：

| 测试类型 | 测试输入 | 预期结果 |
|---|---|---|
| 正常场景 | 5 MB 的合法 PDF | 上传成功 |
| 边界场景 | 恰好 20 MB 的 PDF | 上传成功 |
| 超出边界 | 大于 20 MB 的 PDF | 拒绝上传 |
| 无效输入 | 不支持的文件格式 | 返回格式错误 |
| 空输入 | 空文件 | 拒绝上传 |
| 权限异常 | 未授权用户 | 拒绝访问 |
| 依赖异常 | 文件存储服务不可用 | 返回约定的错误 |

其中涉及两种常用的测试设计思想：

**等价类划分（Equivalence Partitioning）**：将具有相似预期行为的输入划分为若干类别，从每个类别选取具有代表性的测试数据。

**边界值分析（Boundary Value Analysis）**：重点测试输入范围的临界值，以及临界值附近的输入。例如限制最多上传 10 个文件，应测试 9、10 和 11 个文件的情况。

这两种方法可以在避免穷举所有输入的同时，提高测试发现缺陷的能力。

### 4.2 AAA 测试模式

AAA 是一种常见的测试代码组织方式。

| 阶段 | 含义 | 作用 |
|---|---|---|
| Arrange | 准备 | 构造测试数据与运行环境 |
| Act | 执行 | 调用被测试的功能 |
| Assert | 断言 | 验证实际结果 |

例如：

```python
def test_calculate_total_tokens():
    # Arrange
    input_tokens = 100
    output_tokens = 50

    # Act
    result = input_tokens + output_tokens

    # Assert
    assert result == 150
```

实际工程中，Act 阶段通常调用需要验证的业务函数。AAA 模式的作用是让测试目标、执行过程和验证条件更加清晰。

### 4.3 好的自动化测试应具备什么特点

| 特点 | 含义 |
|---|---|
| 独立性 | 不依赖其他测试的执行顺序 |
| 可重复性 | 相同环境与输入能够得到稳定结果 |
| 明确性 | 测试名称能够表达验证目标 |
| 有效性 | 断言真正验证业务行为 |
| 可维护性 | 合理的代码重构不会导致大量无意义的测试失败 |
| 执行效率 | 能够以合理成本提供及时反馈 |

测试应尽量关注软件对外表现的行为，而不是过度依赖内部实现细节。例如，测试聊天消息是否成功保存，比测试某个内部私有函数是否被调用更有长期价值。

## 5. pytest：Python 自动化测试框架

### 5.1 pytest 的基本使用

pytest 是 Python 生态中广泛使用的自动化测试框架，支持测试发现、断言检查、测试参数化、Fixture、插件扩展及测试报告等功能。

pytest 通常根据命名约定自动发现 `test_*.py` 或 `*_test.py` 文件中的测试函数。

在现有 uv 项目中，可以将 pytest 安装为开发依赖：

```bash
uv add --dev pytest
```

假设有一个用于限制检索结果数量的函数：

```python
# search.py

def validate_top_k(top_k: int) -> int:
    if not 1 <= top_k <= 100:
        raise ValueError("top_k must be between 1 and 100")
    return top_k
```

对应测试代码：

```python
# test_search.py

import pytest
from search import validate_top_k


def test_valid_top_k():
    assert validate_top_k(10) == 10


def test_invalid_top_k():
    with pytest.raises(ValueError):
        validate_top_k(0)
```

`pytest.raises()` 用于验证指定操作是否抛出预期类型的异常，而普通 `assert` 用于验证返回结果及其他状态。

常见命令如下：

```bash
# 运行全部测试
uv run pytest

# 显示详细测试结果
uv run pytest -v

# 运行指定文件
uv run pytest test_search.py

# 根据测试名称筛选
uv run pytest -k top_k

# 第一次测试失败后停止
uv run pytest -x
```

pytest 的测试发现、断言和运行机制可参考其[官方文档](https://docs.pytest.org/en/stable/)。

### 5.2 参数化测试（Parametrized Testing）

同一个业务函数往往需要使用多组输入进行测试。如果每组输入都编写一个独立函数，会产生大量重复代码。

pytest 提供 `@pytest.mark.parametrize` 实现测试参数化。

```python
import pytest
from search import validate_top_k


@pytest.mark.parametrize("value", [1, 10, 100])
def test_valid_top_k(value):
    assert validate_top_k(value) == value


@pytest.mark.parametrize("value", [-1, 0, 101])
def test_invalid_top_k(value):
    with pytest.raises(ValueError):
        validate_top_k(value)
```

pytest 会将不同参数组合展开为独立的测试用例，因此能够分别报告每组数据的测试结果。参见 [pytest Parametrization](https://docs.pytest.org/en/stable/how-to/parametrize.html)。

参数化测试特别适合验证参数范围、输入格式、状态转换、权限组合和异常场景。

### 5.3 Fixture：测试环境与依赖管理

Fixture 是 pytest 中用于准备、提供和清理测试资源的机制。

在 AI 全栈开发中，测试可能需要预先创建数据库连接、测试用户、模拟模型客户端、临时文件或 FastAPI 测试客户端。如果每个测试都重复编写初始化代码，会降低测试代码的可维护性。

```python
import pytest


@pytest.fixture
def documents():
    return [
        {"id": 1, "content": "设备操作手册"},
        {"id": 2, "content": "设备维修记录"},
    ]


def test_document_count(documents):
    assert len(documents) == 2


def test_document_id(documents):
    assert documents[0]["id"] == 1
```

当测试函数声明 `documents` 参数时，pytest 会根据参数名称找到对应的 Fixture，执行它并将结果提供给测试函数。

![图 2　pytest Fixture 的依赖提供机制](assets/01-software-testing/02-fixture-injection.svg)

图 2　pytest Fixture 的依赖提供机制

对于需要释放的资源，Fixture 可以通过 `yield` 实现初始化与清理：

```python
@pytest.fixture
def resource():
    connection = create_connection()

    try:
        yield connection
    finally:
        connection.close()
```

这里的 `create_connection()` 代表应用中实际的资源创建函数。

`yield` 之前的代码负责准备资源，测试使用 `yield` 提供的对象，之后的代码负责清理资源。

Fixture 还支持不同的生命周期范围：

| Scope | 生命周期 |
|---|---|
| `function` | 每个测试函数，默认值 |
| `class` | 测试类 |
| `module` | 测试模块 |
| `package` | 测试包 |
| `session` | 整次测试会话 |

范围越大，资源复用程度通常越高，但也越容易产生共享状态和测试污染问题。参见 [pytest Fixtures](https://docs.pytest.org/en/stable/how-to/fixtures.html)。

工程中通常将需要跨多个测试文件使用的公共 Fixture 放在 `conftest.py` 中，由 pytest 自动发现。

## 6. Mock 与外部依赖隔离

### 6.1 为什么需要 Mock

AI 应用往往依赖数据库、第三方 API、大语言模型和外部工具。

如果每次测试都真实调用这些服务，会面临网络波动、服务不可用、模型输出变化、调用费用以及数据副作用等问题。

测试替身（Test Double）是一种使用可控对象替代真实依赖的测试方法。

![图 3　通过测试替身隔离外部模型服务](assets/01-software-testing/03-mock-isolation.svg)

图 3　通过测试替身隔离外部模型服务

### 6.2 常见测试替身

在工程实践中，Mock 经常被用作各种模拟依赖的统称，但严格来说，不同测试替身具有不同职责。

| 类型 | 主要作用 | 示例 |
|---|---|---|
| Dummy | 填充必要参数 | 无实际用途的测试对象 |
| Stub | 返回预设结果 | 固定返回一段模型回答 |
| Fake | 提供简化的可运行实现 | 内存数据库 |
| Spy | 记录调用行为 | 记录工具调用次数 |
| Mock | 模拟依赖并验证交互 | 验证模型客户端收到的参数 |

不需要深入记忆各种测试替身的理论分类，但应理解**模拟返回结果与验证调用行为是两种不同的测试目的。**

### 6.3 Python 中的 Mock

Python 标准库提供 `unittest.mock`，支持构造模拟对象、控制返回结果和验证调用行为。

例如：

```python
from unittest.mock import Mock


def ask_model(client, question):
    return client.generate(question)


def test_ask_model():
    client = Mock()
    client.generate.return_value = "设备运行正常"

    result = ask_model(client, "设备状态如何？")

    assert result == "设备运行正常"

    client.generate.assert_called_once_with(
        "设备状态如何？"
    )
```

这里没有真实调用大语言模型，但验证了业务函数是否正确传递问题并返回结果。

常用 Mock 功能如下：

| 方法或属性 | 作用 |
|---|---|
| `return_value` | 指定调用返回值 |
| `side_effect` | 模拟异常或动态返回结果 |
| `assert_called_once()` | 验证恰好调用一次 |
| `assert_called_once_with()` | 验证调用次数与参数 |
| `call_count` | 获取调用次数 |
| `AsyncMock` | 模拟异步函数或方法 |

例如，模拟外部服务超时：

```python
client.generate.side_effect = TimeoutError(
    "Model request timed out"
)
```

这样可以测试业务代码是否正确处理超时，而不需要等待真实服务发生故障。

`unittest.mock.patch()` 还可以临时替换模块中的对象。使用时应特别注意：应在被测试代码实际查找该对象的命名空间中进行替换，而不是机械地替换对象原始定义的位置。参见 [Python unittest.mock](https://docs.python.org/3/library/unittest.mock.html#where-to-patch)。

### 6.4 monkeypatch

pytest 内置的 `monkeypatch` Fixture 可以临时修改环境变量、模块属性、字典内容等，并在测试结束后恢复相应修改。

```python
import os


def test_model_configuration(monkeypatch):
    monkeypatch.setenv("MODEL_NAME", "test-model")

    assert os.getenv("MODEL_NAME") == "test-model"
```

`monkeypatch` 适合测试环境配置、全局对象和模块依赖等场景。参见 [pytest monkeypatch](https://docs.pytest.org/en/stable/how-to/monkeypatch.html)。

### 6.5 Mock 的使用边界

Mock 并不能证明真实外部服务一定能够正常运行。

例如，使用 Mock 模拟 PostgreSQL 查询结果，可以验证业务代码如何处理数据，但无法发现实际 SQL 语法错误、数据库字段不匹配、事务异常等问题。

类似地，模拟大语言模型的固定输出，不能证明真实模型能够正确理解用户问题。

因此，工程中需要结合不同方式：

| 测试目标 | 推荐方式 |
|---|---|
| 验证独立业务逻辑 | 单元测试 + Mock |
| 验证真实数据库操作 | 集成测试 + 测试数据库 |
| 验证外部 API 的兼容性 | 契约测试、真实服务集成测试 |
| 验证模型输出质量 | AI 评测 |
| 验证完整业务流程 | 端到端测试 |

**Mock 的核心价值是控制测试变量、隔离外部依赖，而不是替代全部真实系统测试。**

## 7. FastAPI 接口测试

### 7.1 TestClient

FastAPI 提供 `TestClient`，能够在测试进程内向 ASGI 应用发起模拟 HTTP 请求，而不需要额外启动 Uvicorn 网络服务。

其底层由 Starlette 提供，并基于 HTTPX 实现客户端接口。参见 [FastAPI Testing](https://fastapi.tiangolo.com/tutorial/testing/)。

![图 4　FastAPI TestClient 的接口测试流程](assets/01-software-testing/04-testclient-flow.svg)

图 4　FastAPI TestClient 的接口测试流程

安装测试依赖：

```bash
uv add --dev pytest httpx
```

假设有如下 FastAPI 接口：

```python
# main.py

from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI()


class ChatRequest(BaseModel):
    question: str = Field(min_length=1)


@app.post("/chat")
def chat(request: ChatRequest):
    return {"question": request.question}
```

对应接口测试：

```python
# test_main.py

from fastapi.testclient import TestClient
from main import app


def test_chat():
    with TestClient(app) as client:
        response = client.post(
            "/chat",
            json={"question": "设备状态如何？"},
        )

    assert response.status_code == 200
    assert response.json() == {
        "question": "设备状态如何？"
    }


def test_empty_question():
    with TestClient(app) as client:
        response = client.post(
            "/chat",
            json={"question": ""},
        )

    assert response.status_code == 422
```

这里的 `422` 是 FastAPI 默认处理此类请求数据验证错误时返回的状态码。

通过 `with TestClient(app)` 使用上下文管理器，还可以触发应用的 lifespan 生命周期逻辑。参见 [Starlette TestClient](https://www.starlette.io/testclient/)。

需要注意，TestClient 不经过真实的网络连接、反向代理等部署组件，因此不能替代部署环境中的完整接口测试。

### 7.2 FastAPI 依赖覆盖

FastAPI 的依赖注入机制有利于实现可测试的软件结构。

通过 `app.dependency_overrides`，可以在测试期间将原有依赖替换为测试依赖，而不需要修改业务接口代码。

例如，假设 `main.py` 中存在一个通过 `Depends()` 使用的模型客户端依赖 `get_model_client`，可以编写以下 Fixture：

```python
from unittest.mock import Mock

import pytest
from fastapi.testclient import TestClient

from main import app, get_model_client


@pytest.fixture
def client():
    mock_model = Mock()
    mock_model.generate.return_value = "测试回答"

    original = app.dependency_overrides.copy()

    app.dependency_overrides[get_model_client] = (
        lambda: mock_model
    )

    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides = original
```

其中 `get_model_client` 是示意性的应用依赖函数，需要由实际应用定义。

该机制可以用于替换数据库 Session、认证用户、LLM 客户端、Redis 客户端等外部依赖。测试结束后应恢复原有依赖配置，以避免影响后续测试。参见 [FastAPI Testing Dependencies](https://fastapi.tiangolo.com/advanced/testing-dependencies/)。

### 7.3 异步接口测试

如果测试代码本身需要调用异步数据库函数或其他异步操作，可以使用 HTTPX 的 `AsyncClient` 和 `ASGITransport`，并配合 AnyIO 或其他适当的异步测试插件。

```python
import pytest
from httpx import ASGITransport, AsyncClient

from main import app


@pytest.mark.anyio
async def test_async_chat():
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test",
    ) as client:
        response = await client.post(
            "/chat",
            json={"question": "你好"},
        )

    assert response.status_code == 200
```

需要注意，HTTPX 的 `ASGITransport` 不会自动触发应用的 lifespan 事件。如果测试依赖应用启动和关闭过程，可以额外使用 `LifespanManager` 等机制。参见 [FastAPI Async Tests](https://fastapi.tiangolo.com/advanced/async-tests/)。

普通 FastAPI 接口测试优先使用 TestClient 即可，不需要为了使用异步框架而将所有测试都编写为异步函数。

### 7.4 API 测试重点

| 测试对象 | 重点验证内容 |
|---|---|
| 请求参数 | 缺失字段、类型错误、边界值 |
| 响应结果 | 状态码、数据结构、业务结果 |
| 身份认证 | 未登录、凭据无效 |
| 权限控制 | 越权访问、跨租户访问 |
| 数据库操作 | 数据持久化、事务回滚 |
| 幂等性 | 重复请求是否造成重复写入 |
| 外部依赖 | 超时、连接失败、异常响应 |
| 流式接口 | 事件格式、事件顺序、异常结束 |

Swagger UI 和 Postman 适合接口探索与交互调试，也可以结合相关功能实现自动化接口检查；pytest 则适合将接口测试组织到 Python 项目的自动化测试体系中。

## 8. 数据库与外部服务集成测试

### 8.1 数据库测试

数据库集成测试应重点验证真实数据库行为，而不仅仅是验证业务代码返回的结果。

对于 PostgreSQL、Redis 和 pgvector，应关注以下内容：

| 组件 | 核心测试内容 |
|---|---|
| PostgreSQL | CRUD、唯一约束、事务、数据类型 |
| SQLAlchemy | ORM 映射、Session 与事务边界 |
| Alembic | 数据库迁移能否正确执行 |
| Redis | 缓存一致性、TTL、数据隔离 |
| pgvector | 向量写入、维度约束、查询与过滤 |

数据库测试应使用独立的测试环境，避免直接连接真实生产数据库。

常见的数据隔离方式包括使用独立测试数据库、通过事务回滚清理测试数据，以及在测试前后重建测试数据。若应用会自行提交事务，则需要正确设计外层事务和 Session 的绑定方式，不能简单地假设一次 `rollback()` 就能清理全部数据。

SQLite 虽然适合部分轻量测试，但它与 PostgreSQL 在数据类型、SQL 方言、并发和扩展功能等方面存在区别，不能完全替代 PostgreSQL 集成测试。

### 8.2 外部服务测试

外部服务测试通常同时包含模拟测试和真实集成测试。

例如，对模型 API 适配器应模拟以下情况：

| 场景 | 应验证的系统行为 |
|---|---|
| 正常响应 | 正确解析并返回结果 |
| 请求超时 | 按照系统策略处理超时 |
| HTTP 429 | 正确处理限流 |
| HTTP 5xx | 正确处理上游服务异常 |
| 无效 JSON | 不产生不可控异常 |
| 响应字段缺失 | 正确处理不符合预期的结果 |
| 流式连接中断 | 正确结束、标记失败或恢复 |

涉及超时、重试、限流和故障隔离的设计原理，由 [SYS-02《系统可靠性与性能设计》](../09-system-design/02-reliability-and-performance.md)专题负责。

## 9. 前端自动化测试

对于 React + TypeScript 技术路线，可以使用 Vitest、React Testing Library 和 Playwright 建立前端测试体系。

### 9.1 前端测试工具

| 工具 | 主要职责 |
|---|---|
| Vitest | JavaScript、TypeScript 测试执行与断言 |
| React Testing Library | React 组件渲染与用户交互测试 |
| MSW | 模拟网络请求与 API 响应 |
| Playwright | 浏览器自动化与端到端测试 |

Vitest 与 Vite 工具链具有良好的集成能力；React Testing Library 强调从用户可观察的界面行为出发验证组件；Playwright 则能够控制真实浏览器完成页面交互和测试。参见 [Vitest](https://vitest.dev/guide/)、[React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) 和 [Playwright](https://playwright.dev/docs/best-practices)。

### 9.2 前端单元测试

前端单元测试适用于工具函数、数据处理逻辑和状态转换逻辑。

例如，测试 AI 聊天界面的消息拼接函数：

```typescript
import { expect, test } from "vitest";

function appendChunk(content: string, chunk: string) {
  return content + chunk;
}

test("appends a streaming message chunk", () => {
  expect(appendChunk("Hello", " World"))
    .toBe("Hello World");
});
```

对于流式 AI 应用，文本增量拼接、消息状态转换、事件解析及重复事件处理都是值得测试的逻辑。

### 9.3 组件测试与端到端测试

组件测试主要验证用户与组件交互后能否观察到预期结果。例如，点击发送按钮后是否进入加载状态，收到消息后是否正确显示回答，发生异常时是否显示错误提示。

端到端测试则通过真实浏览器验证完整业务流程，例如：

```typescript
import { test, expect } from "@playwright/test";

test("knowledge base page is accessible", async ({ page }) => {
  await page.goto("/knowledge-base");

  await expect(
    page.getByRole("heading", { name: "知识库" })
  ).toBeVisible();
});
```

该示例假设测试配置中已经设置 `baseURL`，测试环境中的用户有权访问该页面。

前端测试应尽量避免依赖容易变化的 CSS 类名、组件内部变量或固定等待时间，优先使用具有用户语义的元素定位方式和等待条件。

## 10. 代码覆盖率（Code Coverage）

### 10.1 覆盖率的基本概念

代码覆盖率用于衡量自动化测试执行过程中，有多少程序代码或执行分支被实际覆盖。

常见覆盖率包括：

| 指标 | 含义 |
|---|---|
| 行覆盖率 | 可执行代码行被执行的比例 |
| 语句覆盖率 | 可执行语句被执行的比例 |
| 分支覆盖率 | 控制流分支被执行的比例 |
| 函数覆盖率 | 函数被调用的比例 |

例如，假设程序共有 100 行可执行代码，测试执行了其中 80 行，则其行覆盖率为 80%。

### 10.2 行覆盖率与分支覆盖率

考虑以下函数：

```python
def format_answer(answer, sources):
    if sources:
        answer += "\n包含参考来源"

    return answer
```

如果只测试 `sources` 非空的情况，那么所有可执行代码行都可能被覆盖，但没有验证 `sources` 为空时的执行路径。

![图 5　仅测试 True 分支时的覆盖情况（理论示例）](assets/01-software-testing/05-branch-coverage.svg)

图 5　仅测试 True 分支时的覆盖情况（理论示例）

这说明即使行覆盖率达到 100%，也不代表所有逻辑分支都经过验证。Coverage.py 支持通过跟踪可能的控制流跳转来检查分支覆盖情况。参见 [Coverage.py](https://coverage.readthedocs.io/)。

### 10.3 pytest-cov

pytest-cov 是 pytest 的覆盖率测量插件，基于 Coverage.py 提供覆盖率统计和报告功能。

```bash
uv add --dev pytest-cov
```

假设应用代码位于 `app` 包中：

```bash
# 统计覆盖率并显示未覆盖的代码行
uv run pytest --cov=app --cov-report=term-missing

# 启用分支覆盖测量并生成 HTML 报告
uv run pytest --cov=app --cov-branch --cov-report=html

# 设置最低覆盖率门槛
uv run pytest --cov=app --cov-fail-under=80
```

最后一条命令将 80% 设置为本次测试的覆盖率门槛，低于该值时测试命令会以失败状态结束。参见 [pytest-cov](https://pytest-cov.readthedocs.io/)。

### 10.4 如何正确理解覆盖率

覆盖率是衡量测试范围的辅助指标，而不是软件质量的最终指标。

高覆盖率仍然可能存在断言不足、测试数据单一、异常场景遗漏和业务需求理解错误等问题。

例如，测试调用了某个计算函数，却没有验证计算结果是否正确，该函数仍可能被统计为已覆盖。

工程中应优先提高核心业务逻辑、权限控制、异常处理和数据一致性相关代码的测试质量，而不是机械追求 100% 覆盖率。覆盖率门槛需要根据项目风险、代码特点和团队要求确定，不存在适用于所有项目的统一数值。

## 11. AI 应用的软件测试与模型评测

### 11.1 软件测试与 AI 评测的区别

AI 应用同时包含确定性的软件逻辑和具有不确定性的模型行为。

传统软件测试通常能够根据输入和业务规则定义明确的预期结果，而大语言模型可能对同一个问题生成不同表达形式的答案。

| 对比维度 | 软件测试 | AI 评测 |
|---|---|---|
| 核心目标 | 验证程序行为是否符合要求 | 衡量模型与 AI 系统的任务表现 |
| 测试对象 | API、函数、数据库、组件 | LLM、RAG、Agent |
| 判断依据 | 明确断言、接口契约、业务规则 | 规则、指标、人工评价、模型评分 |
| 结果形式 | 通常为通过或失败 | 分数、成功率、质量等级等 |
| 典型工具 | pytest、Vitest、Playwright | AI 评测框架、自定义评测器 |

两者并非完全互斥。AI 评测同样可以包含确定性规则检查，传统软件测试也可能涉及并发、性能等具有波动性的行为。

### 11.2 AI 应用的分层质量验证

![图 6　软件测试与 AI 评测的互补关系](assets/01-software-testing/06-ai-quality-validation.svg)

图 6　软件测试与 AI 评测的互补关系

例如，在工业故障诊断 Agent 中，可以建立以下验证机制：

| 系统功能 | 软件测试 | AI 评测 |
|---|---|---|
| 设备数据查询 | 查询接口是否正确返回数据 | 是否选择了相关设备和数据 |
| 故障诊断工具 | 参数、权限和返回结构是否正确 | 是否在合适的情况下调用工具 |
| RAG 检索 | 检索接口、过滤条件是否正确执行 | 检索结果是否包含有效证据 |
| 诊断报告 | 报告结构、保存功能是否正常 | 诊断结论是否准确、有依据 |
| 人工审批 | 未批准时禁止执行受控操作 | Agent 是否能够合理识别审批需求 |

对于 AI 全栈开发工程师，最重要的是能够区分故障究竟来自软件实现、数据与外部依赖，还是模型自身的任务能力。

具体评测方法参见：

- [LM-10《大模型应用评测基础》](../05-llm/10-llm-evaluation.md)
- [RAG-06《RAG 评测与故障分析》](../06-rag/06-rag-evaluation.md)
- [AG-10《Agent 评测与故障分析》](../07-agent/10-agent-evaluation.md)

## 12. 回归测试与持续质量保障

### 12.1 常见的测试执行策略

| 测试策略 | 作用 |
|---|---|
| 冒烟测试（Smoke Testing） | 快速判断系统核心功能是否基本可用 |
| 回归测试（Regression Testing） | 判断代码修改是否破坏已有功能 |
| 验收测试（Acceptance Testing） | 验证系统是否满足业务验收要求 |
| 性能测试（Performance Testing） | 验证延迟、吞吐量及资源使用情况 |
| 安全测试（Security Testing） | 检查权限控制、数据隔离及安全缺陷 |

其中，回归测试对持续迭代的软件项目尤其重要。

例如，在修改 RAG 检索模块之后，除了测试新检索功能，还需要检查原有文档上传、权限过滤、引用展示和历史会话等功能是否受到影响。

### 12.2 测试驱动开发（Test-Driven Development）

测试驱动开发（TDD）是一种先编写测试、再编写实现代码的开发方法，通常包括三个阶段：

![图 7　TDD 的 Red–Green–Refactor 循环](assets/01-software-testing/07-tdd-cycle.svg)

图 7　TDD 的 Red–Green–Refactor 循环

TDD 有助于提前明确功能预期，并促进低耦合、可测试的代码设计。

但 TDD 并不要求所有开发工作都必须严格遵循先测试后实现的方式。对于探索性的模型实验、提示词优化等不容易提前定义精确输出的任务，更适合结合实验、评测及明确的软件行为断言。

### 12.3 测试目录与组织

在 Python 项目中，可以按照测试范围组织测试文件：

```text
project/
├── app/
│   ├── api/
│   ├── services/
│   └── repositories/
├── tests/
│   ├── conftest.py
│   ├── unit/
│   │   └── test_services.py
│   ├── integration/
│   │   └── test_database.py
│   └── api/
│       └── test_chat.py
└── pyproject.toml
```

对于规模较小的项目，不必过早建立复杂的测试目录结构。随着测试数量和依赖环境增加，再按照模块或测试层次进行划分。

还可以使用 pytest Marker 标记不同类别的测试，例如 `unit`、`integration`、`slow` 和 `external`，以便在不同场景下选择性执行。

### 12.4 质量门禁（Quality Gate）

质量门禁是指在代码合并、构建或发布前，必须满足的一组质量检查条件。

![图 8　自动化质量门禁示意流程](assets/01-software-testing/08-quality-gate.svg)

图 8　自动化质量门禁示意流程

自动化质量检查通常通过持续集成（Continuous Integration，CI）完成。

对于 Python 后端项目，Ruff、mypy 和 pytest 分别负责代码规范检查、静态类型检查和运行行为验证。三者相互补充，而不能互相替代。

GitHub Actions 的流水线配置、构建及自动化发布机制由 [EN-07《CI/CD 与 GitHub Actions》](07-ci-cd.md)专题负责。

### 12.5 不稳定测试（Flaky Test）

不稳定测试是指在代码没有发生变化的情况下，同一个测试有时通过、有时失败。

| 常见原因 | 改进方式 |
|---|---|
| 网络波动 | 模拟外部依赖或隔离真实服务测试 |
| 随机数据 | 控制随机性或验证稳定属性 |
| 共享数据库状态 | 隔离测试数据 |
| 并发竞态 | 使用明确的同步与等待条件 |
| 依赖系统时间 | 模拟或注入时钟 |
| LLM 输出变化 | 软件测试使用固定响应，模型质量单独评测 |
| 前端固定等待时间 | 等待实际页面状态或事件 |

不稳定测试会削弱开发人员对自动化测试的信任。应优先定位并消除其产生原因，而不是简单地通过不断重试来掩盖问题。

## 13. AI 全栈开发的测试技术选型

对于以 Python、FastAPI、React 和 TypeScript 为主的 AI 全栈开发技术路线，建议按照以下优先级学习。

| 技术或知识 | 主要用途 | 优先级 |
|---|---|---|
| 单元测试与集成测试 | 基础测试方法 | P0 |
| pytest | Python 自动化测试 | P0 |
| Fixture | 测试资源管理 | P0 |
| Mock | 外部依赖隔离 | P0 |
| FastAPI TestClient | 后端接口测试 | P0 |
| 参数化测试 | 多场景测试 | P0 |
| pytest-cov | 覆盖率统计 | P0 |
| 回归测试 | 持续迭代质量保障 | P0 |
| Vitest | 前端逻辑测试 | P1 |
| React Testing Library | React 组件测试 | P1 |
| Playwright | 端到端测试 | P1 |
| Testcontainers | 临时容器化集成测试环境 | P1 |
| Pact | 消费者驱动的契约测试 | P2 |
| Hypothesis | 基于属性的测试 | P2 |
| Locust / k6 | 性能与负载测试 | P2 |

这里的优先级是本篇教程内部的学习建议，不改变仓库中 EN-01 整体的 P0 定位。

初期重点掌握 pytest、Fixture、Mock 和 FastAPI 接口测试即可。其他测试工具应根据前端开发、系统集成和具体岗位需求逐步补充，不必同时深入掌握所有测试框架。

## 14. 知识自检

完成本篇学习后，应能够独立解释以下问题。

- [ ] 软件测试与质量保障有什么区别？
- [ ] 单元测试、集成测试、契约测试和端到端测试分别解决什么问题？
- [ ] 测试金字塔为什么通常建议采用更多的单元测试？
- [ ] 如何设计正常、异常和边界测试用例？
- [ ] pytest 如何发现并执行测试？
- [ ] 参数化测试能够解决什么问题？
- [ ] Fixture 的工作原理及不同 Scope 有什么区别？
- [ ] Mock、Stub 和 Fake 的主要用途是什么？
- [ ] 如何模拟大语言模型 API 的正常响应和异常响应？
- [ ] FastAPI TestClient 如何实现接口测试？
- [ ] FastAPI 的 dependency_overrides 有什么作用？
- [ ] 为什么 Mock 测试不能完全替代真实数据库集成测试？
- [ ] 为什么 100% 代码覆盖率不代表软件没有缺陷？
- [ ] 软件测试与 LLM、RAG、Agent 评测有什么区别？
- [ ] 什么是回归测试、TDD 和质量门禁？
- [ ] 如何分析和解决不稳定测试问题？

## 参考资料

以下资料以官方文档为主，查阅日期为 2026 年 12 月 1 日。本篇采用现代 pytest、FastAPI、Pydantic v2 及相关测试工具的常用接口。

| 参考资料 | 主要内容 |
|---|---|
| [pytest 官方文档](https://docs.pytest.org/en/stable/) | 测试发现、断言及基本使用 |
| [pytest Fixtures](https://docs.pytest.org/en/stable/how-to/fixtures.html) | Fixture 与资源生命周期 |
| [pytest Parametrization](https://docs.pytest.org/en/stable/how-to/parametrize.html) | 参数化测试 |
| [Python unittest.mock](https://docs.python.org/3/library/unittest.mock.html) | Mock、Patch 与 AsyncMock |
| [FastAPI Testing](https://fastapi.tiangolo.com/tutorial/testing/) | TestClient 接口测试 |
| [FastAPI Testing Dependencies](https://fastapi.tiangolo.com/advanced/testing-dependencies/) | 测试依赖覆盖 |
| [FastAPI Async Tests](https://fastapi.tiangolo.com/advanced/async-tests/) | 异步接口测试 |
| [Coverage.py](https://coverage.readthedocs.io/) | 代码覆盖率测量 |
| [pytest-cov](https://pytest-cov.readthedocs.io/) | pytest 覆盖率插件 |
| [Vitest](https://vitest.dev/guide/) | 前端自动化测试 |
| [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) | React 组件测试 |
| [Playwright](https://playwright.dev/docs/best-practices) | 浏览器端到端测试 |
| [Pact](https://docs.pact.io/) | 契约测试 |

> 代码为教学示例，未进行实际运行验证。
