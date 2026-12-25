---
doc_id: BE-03
read_date: null
is_read: false
mastery: null
---

# Web 服务开发

| 基本信息 | 内容 |
|---|---|
| 教程 ID | BE-07 |
| 所属模块 | 03. 后端开发 |
| 学习优先级 | P0（核心） |
| 前置知识 | [BE-04《并发与异步编程》](04-concurrency.md)、[BE-03《开发环境与依赖管理》](03-environment-and-dependencies.md)、[BE-05《RESTful API 与接口设计》](05-api-design.md)、[BE-06《数据建模与数据验证》](06-pydantic.md) |
| 技术体系 | Python、ASGI、Uvicorn、Starlette、FastAPI |
| 适用范围 | 后端开发、大模型应用、RAG、Agent 开发 |
| 版本说明 | Pydantic v2、FastAPI 0.121.0 及以上版本，具体依赖通过项目锁文件管理 |
| 最后更新日期 | 2026-12-07 |

## 1. 学习目标与知识体系

在《RESTful API 与接口设计》中，我们学习了如何定义系统对外提供的接口契约；在《数据建模与数据验证》中，我们学习了如何描述和验证接口交换的数据。

Web 服务开发则进一步解决这些接口如何被注册、运行和调用，以及如何组织请求处理过程中涉及的业务函数、数据验证、外部资源和异常处理等机制。

例如，在一个 AI 知识库系统中，用户通过前端提交问题，后端需要接收 HTTP 请求、验证输入、获取用户身份、调用检索服务和大语言模型，最终将结果返回客户端。这些操作需要一个统一的 Web 服务框架进行组织。

![图 1　Web 服务的技术组成与系统位置](assets/07-fastapi/01-technology-stack.svg)

*图 1　Web 服务的技术组成与系统位置*

本篇重点掌握以下知识：

- Web 服务器、ASGI 与 Web 应用框架之间的关系。
- FastAPI 的路由注册、请求处理和响应生成机制。
- 同步与异步接口的执行方式。
- 依赖注入与请求级资源管理。
- 中间件、异常处理与应用生命周期。
- Web 服务在 AI 应用中的组织方式与工程边界。

本篇以普通 HTTP API 服务为主，数据库访问、认证授权、后台任务、流式通信和后端应用架构将在后续专题中分别介绍。

## 2. Web 服务的技术组成与运行机制

### 2.1 Web 服务器与 Web 应用框架

Web 服务通常由网络协议服务器和应用程序共同组成。

网络协议服务器负责建立网络连接、解析 HTTP 请求、调度应用程序以及发送响应。Web 应用框架则负责处理路由匹配、数据验证、业务函数调用和响应构造等应用层逻辑。

在 Python 后端开发中，常见的技术组合如下。

| 技术 | 定位 | 核心职责 |
|---|---|---|
| Uvicorn | ASGI 服务器 | 网络通信、协议解析、应用调用 |
| Hypercorn | ASGI 服务器 | 运行 ASGI 应用，支持多种网络协议 |
| ASGI | 接口规范 | 规定服务器与应用程序的交互方式 |
| Starlette | ASGI Web 框架 | 路由、中间件、请求与响应、WebSocket |
| FastAPI | API 开发框架 | 接口声明、依赖注入、数据验证、OpenAPI |
| Pydantic | 数据验证库 | 数据建模、运行时验证和序列化 |

FastAPI 建立在 Starlette 的 Web 能力之上，并结合 Pydantic 提供面向类型和数据契约的 API 开发能力。

需要注意，FastAPI 本身并不是负责监听网络端口的服务器。执行 `uvicorn main:app` 时，实际监听端口、接收网络请求并调用 FastAPI 应用的是 Uvicorn。

### 2.2 WSGI 与 ASGI

Python 应用程序需要通过标准接口与 Web 服务器交互，否则不同应用框架与服务器之间就需要分别开发适配机制。

WSGI（Web Server Gateway Interface）是传统 Python Web 应用接口规范，主要采用同步的 HTTP 请求响应模型。

ASGI（Asynchronous Server Gateway Interface）是面向异步应用的服务器网关接口规范，能够通过事件交互支持 HTTP、WebSocket 和应用生命周期等场景。

| 对比维度 | WSGI | ASGI |
|---|---|---|
| 调用模型 | 同步可调用对象 | 异步可调用对象 |
| 请求处理 | 请求与响应模型 | 作用域与事件交互模型 |
| HTTP | 支持 | 支持 |
| HTTP 流式响应 | 支持 | 支持 |
| WebSocket | 标准接口不直接支持 | 支持 |
| 典型框架 | Flask | FastAPI、Starlette |
| 典型服务器 | Gunicorn 的 WSGI Worker | Uvicorn、Hypercorn |

WSGI 应用并不意味着整个服务器无法并发处理请求，服务器仍然可以通过多线程、多进程等方式实现并发。ASGI 的主要优势在于提供了标准化的异步应用接口和更灵活的事件交互机制。

### 2.3 ASGI 接口模型

ASGI 3.0 应用的基本形式如下：

```python
async def application(scope, receive, send):
    ...
```

其中三个参数分别承担不同职责。

| 参数 | 含义 |
|---|---|
| `scope` | 描述当前协议及连接或请求上下文 |
| `receive` | 接收协议事件的异步可调用对象 |
| `send` | 向服务器发送协议事件的异步可调用对象 |

对于普通 HTTP 请求，`scope` 中通常包含请求方法、路径、首部、查询字符串等信息，请求体则通过 `receive()` 接收。

下面是一个不依赖 FastAPI 的最小 HTTP ASGI 应用，用于说明服务器与应用之间的交互方式。

```python
async def application(scope, receive, send):
    if scope["type"] != "http":
        raise RuntimeError("Unsupported protocol")

    body = b"Hello, ASGI!"

    await send({
        "type": "http.response.start",
        "status": 200,
        "headers": [
            (b"content-type", b"text/plain")
        ]
    })

    await send({
        "type": "http.response.body",
        "body": body,
        "more_body": False
    })
```

在此过程中，应用程序不直接操作底层 Socket，而是通过 ASGI 规定的事件格式向服务器提交响应信息。

ASGI 为不同协议定义了不同的作用域和事件类型。HTTP 作用域通常对应单次请求，WebSocket 作用域则对应整个 WebSocket 连接。参见 [ASGI 3.0 Specification](https://asgi.readthedocs.io/en/latest/specs/main.html) 和 [HTTP & WebSocket Protocol](https://asgi.readthedocs.io/en/latest/specs/www.html)。

FastAPI 已经对这些底层操作进行了封装，因此普通后端开发不需要直接编写 ASGI 应用，但理解这一接口有助于理解中间件、流式响应和应用生命周期的运行机制。

### 2.4 Web 请求的完整处理流程

![图 2　普通 HTTP 请求的成功处理路径（简化）](assets/07-fastapi/02-request-lifecycle.svg)

*图 2　普通 HTTP 请求的成功处理路径（简化）*

上述流程是普通请求的简化成功路径。实际运行时，依赖解析与参数验证可能交织执行，路由不匹配、输入验证失败、权限不足或业务异常都可能使请求提前结束。

Web 框架的核心职责可以概括为：**将网络请求转换为程序内部的函数调用，再将程序执行结果转换为符合协议要求的网络响应。**

## 3. FastAPI 应用与接口实现

### 3.1 创建与运行应用

在已有 uv 项目中安装 FastAPI：

```bash
uv add "fastapi[standard]>=0.121.0"
```

创建 `main.py`：

```python
from fastapi import FastAPI

app = FastAPI(
    title="AI Application API",
    version="1.0.0"
)


@app.get("/health")
async def health():
    return {"status": "ok"}
```

启动开发服务器：

```bash
uv run uvicorn main:app --reload
```

其中：

| 参数 | 含义 |
|---|---|
| `main` | Python 模块名称 |
| `app` | 模块中的 ASGI 应用对象 |
| `--reload` | 文件发生变化时重新加载应用 |

服务启动后，默认可以访问以下地址。

| 地址 | 用途 |
|---|---|
| `http://127.0.0.1:8000/health` | 健康检查接口 |
| `http://127.0.0.1:8000/docs` | Swagger UI 交互式接口文档 |
| `http://127.0.0.1:8000/redoc` | ReDoc 接口文档 |
| `http://127.0.0.1:8000/openapi.json` | OpenAPI 接口描述文件 |

开发环境可以使用 `--reload`，生产环境不应依赖自动重载机制。正式部署、进程管理和反向代理参见 [EN-06《云服务与反向代理》](../08-engineering/06-cloud-and-reverse-proxy.md)。

### 3.2 路由与路径操作函数

路由（Routing）负责根据 HTTP 请求方法和请求路径找到对应的处理函数。

```python
@app.get("/documents/{document_id}")
async def get_document(document_id: int):
    return {
        "id": document_id,
        "title": "设备维护手册"
    }
```

当客户端发送 `GET /documents/42` 时，FastAPI 将匹配该路由，将路径参数转换为整数，并执行 `get_document()`。

常见路由装饰器包括：

| 装饰器 | HTTP 方法 |
|---|---|
| `@app.get()` | GET |
| `@app.post()` | POST |
| `@app.put()` | PUT |
| `@app.patch()` | PATCH |
| `@app.delete()` | DELETE |

路由装饰器在应用初始化时注册接口，并不是每次收到请求才创建对应路由。

路由通常按照注册顺序进行匹配。因此，当固定路径和动态路径存在匹配冲突时，应优先声明固定路径。

```python
@app.get("/documents/latest")
async def get_latest_document():
    return {"id": 100}


@app.get("/documents/{document_id}")
async def get_document(document_id: int):
    return {"id": document_id}
```

如果将动态路由放在前面，`latest` 可能先被识别为 `document_id`，随后因无法转换为整数而导致验证失败。

### 3.3 请求参数绑定

参数绑定（Parameter Binding）是指 Web 框架从 HTTP 请求的不同位置提取数据，并将其转换为接口函数所需要的参数。

| 数据来源 | FastAPI 声明方式 |
|---|---|
| 路径参数 | 路径占位符、`Path()` |
| 查询参数 | 普通标量参数、`Query()` |
| 请求体 | Pydantic 模型、`Body()` |
| 请求首部 | `Header()` |
| Cookie | `Cookie()` |
| 表单 | `Form()` |
| 上传文件 | `File()`、`UploadFile` |
| 原始请求对象 | `Request` |

以知识库检索接口为例：

```python
from typing import Annotated

from fastapi import Query
from pydantic import BaseModel, Field


class SearchRequest(BaseModel):
    query: str = Field(min_length=1)
    top_k: int = Field(default=5, ge=1, le=100)


@app.post("/knowledge-bases/{kb_id}/search")
async def search(
    kb_id: int,
    body: SearchRequest,
    include_metadata: Annotated[bool, Query()] = False
):
    return {
        "knowledge_base_id": kb_id,
        "query": body.query,
        "top_k": body.top_k,
        "include_metadata": include_metadata
    }
```

对应的 HTTP 请求可以表示为：

```http
POST /knowledge-bases/12/search?include_metadata=true
Content-Type: application/json

{
    "query": "设备故障如何处理",
    "top_k": 5
}
```

FastAPI 根据函数签名和参数声明，将不同位置的数据绑定到 `kb_id`、`body` 和 `include_metadata`。

![图 3　HTTP 请求与 Python 函数参数之间的绑定关系](assets/07-fastapi/08-parameter-binding.svg)

*图 3　HTTP 请求与 Python 函数参数之间的绑定关系*

这里需要区分两种技术职责：FastAPI 负责确定数据从哪里获取、何时验证以及如何调用函数；Pydantic 负责数据模型的验证、转换与序列化。

数据验证的具体机制参见 [BE-06《数据建模与数据验证》](06-pydantic.md)。

### 3.4 响应生成与响应模型

FastAPI 可以将普通 Python 对象转换为 HTTP 响应，也可以通过响应模型约束对外返回的数据结构。

```python
from pydantic import BaseModel


class DocumentResponse(BaseModel):
    id: int
    title: str


@app.get(
    "/document-example",
    response_model=DocumentResponse
)
async def get_document_example():
    return {
        "id": 42,
        "title": "设备维护手册",
        "internal_path": "/storage/42.pdf"
    }
```

最终返回给客户端的数据为：

```json
{
    "id": 42,
    "title": "设备维护手册"
}
```

响应模型可以验证返回数据、过滤未声明字段、执行序列化，并为 OpenAPI 提供响应结构信息。

![图 4　响应模型对业务数据的输出约束](assets/07-fastapi/03-response-model.svg)

*图 4　响应模型对业务数据的输出约束*

请求数据验证失败通常属于客户端输入错误，FastAPI 默认返回 422；响应数据验证失败通常意味着服务端实现违反了已声明的输出契约，应当作为服务端错误处理。

除了普通 JSON 响应，FastAPI 还提供多种响应类型。

| 响应类型 | 主要用途 |
|---|---|
| `JSONResponse` | JSON 数据 |
| `PlainTextResponse` | 纯文本内容 |
| `HTMLResponse` | HTML 页面 |
| `FileResponse` | 文件下载 |
| `RedirectResponse` | HTTP 重定向 |
| `StreamingResponse` | 增量生成与流式传输 |
| `Response` | 自定义原始响应 |

直接返回 `Response` 或其子类对象时，通常会绕过常规响应模型的自动验证与转换流程。因此，开发者需要自行保证输出符合接口契约。参见 [Return a Response Directly](https://fastapi.tiangolo.com/advanced/response-directly/)。

### 3.5 路由拆分与注册

随着接口数量增加，可以使用 `APIRouter` 将不同业务模块的接口分别组织。

例如，将文档接口定义在 `documents.py` 中：

```python
from fastapi import APIRouter

router = APIRouter(
    prefix="/documents",
    tags=["documents"]
)


@router.get("")
async def list_documents():
    return []


@router.get("/{document_id}")
async def get_document(document_id: int):
    return {"id": document_id}
```

在应用入口中注册路由：

```python
from fastapi import FastAPI
from documents import router as documents_router

app = FastAPI()

app.include_router(
    documents_router,
    prefix="/api/v1"
)
```

最终注册的接口为：

```text
GET /api/v1/documents
GET /api/v1/documents/{document_id}
```

`APIRouter` 还可以统一设置接口标签、公共依赖、默认响应等信息。它主要解决接口注册和组织的问题，并不意味着应用必须拆分为独立微服务。

关于业务模块、Service、Repository 和 Domain 等应用内部结构，参见 [BE-12《后端应用架构》](12-backend-architecture.md)。

## 4. 同步与异步请求处理

### 4.1 FastAPI 的接口执行方式

FastAPI 同时支持普通同步函数和异步函数。

```python
@app.get("/sync")
def sync_endpoint():
    return {"mode": "sync"}


@app.get("/async")
async def async_endpoint():
    return {"mode": "async"}
```

二者的主要区别并不在于 HTTP 接口形式，而在于框架如何调度对应的 Python 函数。

![图 5　同步接口与异步接口的调度方式](assets/07-fastapi/09-sync-async-dispatch.svg)

*图 5　同步接口与异步接口的调度方式*

| 对比维度 | `def` 接口 | `async def` 接口 |
|---|---|---|
| 执行位置 | 工作线程池 | 事件循环 |
| 同步阻塞 I/O | 可以使用，占用工作线程 | 不应直接执行 |
| 异步 I/O | 不直接使用 `await` | 可以使用 `await` |
| 资源限制 | 线程池容量 | 事件循环及外部服务容量 |
| 典型场景 | 同步数据库驱动、同步 SDK | 异步数据库驱动、异步模型 SDK |

FastAPI 对框架负责调用的同步接口函数和同步依赖函数进行线程池调度，而普通工具函数并不会因为处于 FastAPI 应用中就自动获得这种调度行为。参见 [Concurrency and async/await](https://fastapi.tiangolo.com/async/) 和 [Thread Pool](https://starlette.dev/threadpool/)。

### 4.2 阻塞事件循环的问题

下面是一个典型的错误示例：

```python
import time


@app.get("/blocking")
async def blocking():
    time.sleep(5)
    return {"status": "ok"}
```

虽然接口使用了 `async def`，但 `time.sleep()` 仍然会阻塞当前事件循环线程。在等待期间，同一事件循环中的其他协程也无法正常推进。

正确的非阻塞等待方式为：

```python
import asyncio


@app.get("/non-blocking")
async def non_blocking():
    await asyncio.sleep(5)
    return {"status": "ok"}
```

如果必须调用第三方同步阻塞函数，可以将其转移到线程中执行。

```python
import asyncio


def blocking_operation():
    # 调用同步 SDK 或阻塞式 I/O
    return {"result": "success"}


@app.get("/mixed")
async def mixed():
    return await asyncio.to_thread(
        blocking_operation
    )
```

这种方式适合在异步接口中兼容同步 I/O 操作，但并不意味着所有耗时计算都应放入线程池。对于 CPU 密集型计算、深度学习推理或长时间任务，应根据计算特点选择独立进程、模型服务或后台任务执行器。

### 4.3 AI 应用中的执行方式选择

| 业务场景 | 推荐方式 |
|---|---|
| 使用异步 SDK 调用大模型 | `async def` |
| 使用同步 SDK 调用大模型 | 同步接口，或受控线程卸载 |
| 异步数据库查询 | `async def` |
| 同步数据库查询 | 同步接口，或适当卸载 |
| 并发调用多个外部 API | 异步接口与并发控制 |
| 耗时文档解析和向量索引 | 后台任务 |
| 大规模 CPU 密集型计算 | 独立进程或计算服务 |
| GPU 模型推理 | 独立模型服务或受控推理执行器 |
| 长时间 Agent 执行 | 独立任务执行机制，按需提供事件流 |

不能简单地认为异步接口一定比同步接口更快。异步编程主要改善等待型任务的资源利用率，并不能直接减少模型推理时间，也不能自动提高外部服务的处理能力。

并发控制、任务取消、执行器、事件循环与 GIL 等机制参见 [BE-04《并发与异步编程》](04-concurrency.md)。

## 5. 依赖注入与请求级资源管理

### 5.1 依赖注入的基本机制

依赖注入（Dependency Injection，DI）是指将组件所需要的对象或功能由外部提供，而不是在组件内部自行创建。

例如，接口函数可能需要数据库会话、用户身份、模型客户端或知识库服务。如果每个接口都自行初始化这些资源，就容易造成重复代码、资源浪费和组件耦合。

FastAPI 使用 `Depends()` 声明依赖，由框架负责解析、执行依赖并将结果注入接口函数。

```python
from typing import Annotated

from fastapi import Depends, Query


def get_pagination(
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 20
) -> dict:
    return {
        "page": page,
        "page_size": page_size
    }


@app.get("/documents")
async def list_documents(
    pagination: Annotated[
        dict,
        Depends(get_pagination)
    ]
):
    return pagination
```

在这个示例中，接口函数并不直接负责获取和验证分页参数，而是由 `get_pagination()` 完成。

FastAPI 会分析依赖函数的参数声明，因此依赖中的请求参数和验证约束同样可以被纳入 OpenAPI 接口描述。参见 [Dependencies](https://fastapi.tiangolo.com/tutorial/dependencies/)。

### 5.2 依赖关系图与嵌套依赖

一个依赖函数还可以依赖其他函数，从而形成依赖关系图。

例如，获取用户身份依赖访问令牌，检查知识库权限依赖用户身份，而知识库检索接口依赖权限检查结果。

![图 6　FastAPI 嵌套依赖关系示例，箭头表示依赖方向](assets/07-fastapi/04-dependency-injection.svg)

*图 6　FastAPI 嵌套依赖关系示例，箭头表示依赖方向*

框架根据依赖关系解析各个组件，先执行接口所需要的前置依赖，再将执行结果逐层提供给上层组件。

在同一次请求中，相同且满足缓存条件的依赖默认可以复用执行结果，避免重复获取资源。需要重新执行某个依赖时，可以显式设置 `use_cache=False`。

依赖缓存的作用范围是当前请求，并不等同于 Redis 缓存、应用全局缓存或跨请求单例。

### 5.3 依赖的声明范围

FastAPI 可以在不同层级声明依赖。

| 声明位置 | 作用范围 |
|---|---|
| 接口函数参数 | 单个接口，可以获取依赖返回值 |
| 路由装饰器 | 单个接口，主要执行公共检查 |
| `APIRouter` | 一组接口 |
| `FastAPI` 应用 | 应用中适用的全部路径操作 |

例如，可以在路由注册时统一执行权限检查：

```python
router = APIRouter(
    prefix="/admin",
    dependencies=[Depends(require_admin)]
)
```

这里的 `require_admin` 是应用自行实现的权限检查依赖。由于依赖声明在 Router 上，因此所属接口不需要逐一重复声明这一检查。

如果依赖的返回值需要参与后续业务逻辑，则通常将其声明为接口函数参数。

认证与权限检查的具体设计参见 [BE-09《认证、授权与会话管理》](09-authentication-and-authorization.md)。

### 5.4 使用 yield 管理资源

部分依赖不仅需要创建资源，还需要在使用完毕后释放资源，例如数据库会话、临时文件和外部连接。

FastAPI 支持通过带有 `yield` 的依赖函数管理这类资源。

```python
from collections.abc import Iterator
from pathlib import Path
from tempfile import TemporaryDirectory


def get_workspace() -> Iterator[Path]:
    with TemporaryDirectory() as directory:
        yield Path(directory)
```

接口使用该依赖：

```python
@app.post("/preview")
def create_preview(
    workspace: Annotated[
        Path,
        Depends(get_workspace)
    ]
):
    output = workspace / "preview.txt"
    output.write_text("Preview content")

    return {
        "status": "generated"
    }
```

在资源获取阶段创建临时目录，通过 `yield` 将资源提供给接口函数，并在依赖生命周期结束时自动退出上下文管理器，清理临时目录。

数据库会话也可以采用类似机制进行管理。

```python
def get_db():
    session = SessionLocal()

    try:
        yield session
    finally:
        session.close()
```

其中，`SessionLocal` 是由数据库访问模块提供的会话工厂，具体实现见 [BE-08《SQLAlchemy 与数据库访问》](08-orm-and-migrations.md)。

### 5.5 依赖作用域

资源何时释放是 Web 服务开发中容易被忽略的问题，尤其对于流式响应和长时间执行的任务。

FastAPI 从 0.121.0 开始支持为带有 `yield` 的依赖显式指定 `scope` 参数。参见 [Dependencies with yield](https://fastapi.tiangolo.com/tutorial/dependencies/dependencies-with-yield/) 和 [Advanced Dependencies](https://fastapi.tiangolo.com/advanced/advanced-dependencies/)。

| 作用域 | 资源释放时机 |
|---|---|
| `scope="function"` | 接口函数执行结束后、响应发送前 |
| `scope="request"` | 响应发送结束后 |
| 未显式指定 | 带 `yield` 的依赖默认采用 request 作用域 |

![图 7　不同依赖作用域对应的资源生命周期](assets/07-fastapi/10-dependency-scopes.svg)

*图 7　不同依赖作用域对应的资源生命周期*

如果接口函数结束后不再使用相关资源，可以考虑提前释放。

```python
@app.get("/example")
def example(
    db: Annotated[
        Session,
        Depends(get_db, scope="function")
    ]
):
    ...
```

如果后续流式响应仍然需要使用某个资源，则必须保证资源在整个流式消费过程中保持有效，或者在流式生成器内部独立管理资源。

另外，不应将影响业务是否成功的数据库提交操作随意放在响应发送后的清理阶段。否则可能出现客户端已经收到成功响应，但事务提交随后失败的问题。

### 5.6 依赖替换

FastAPI 的依赖机制还支持在测试环境中替换真实依赖。

```python
def get_model_client():
    return real_model_client
```

测试时，可以使用：

```python
app.dependency_overrides[get_model_client] = (
    lambda: fake_model_client
)
```

测试结束后，应移除对应的替换配置。

这种机制使接口测试不必实际调用付费模型 API、生产数据库或外部工具服务，是 AI 应用进行可重复测试的重要基础。

依赖注入的价值不仅是减少重复代码，更在于明确组件的依赖关系，并将资源提供、资源管理和业务使用分离。

## 6. 中间件与异常处理

### 6.1 中间件的基本原理

中间件（Middleware）是在应用请求处理链中执行公共逻辑的组件，通常用于处理日志、耗时统计、请求标识、跨域访问和通用安全策略。

多个中间件可以形成嵌套调用关系。

![图 8　中间件的嵌套执行结构](assets/07-fastapi/05-middleware.svg)

*图 8　中间件的嵌套执行结构*

在 FastAPI 中，可以使用 `@app.middleware("http")` 声明 HTTP 中间件。

```python
import time
from uuid import uuid4

from fastapi import Request


@app.middleware("http")
async def request_context(
    request: Request,
    call_next
):
    request_id = str(uuid4())

    request.state.request_id = request_id

    start = time.perf_counter()

    response = await call_next(request)

    elapsed = time.perf_counter() - start

    response.headers["X-Request-ID"] = request_id

    response.headers["X-Process-Time"] = str(
        elapsed
    )

    return response
```

其中，`call_next(request)` 用于调用后续请求处理链，`request.state` 用于保存当前请求相关的状态。

在正常返回响应对象的路径中，中间件可以添加响应首部。但对于未处理的异常，`call_next()` 可能直接抛出异常，因此不能假定上述响应首部一定出现在所有错误响应中。

对于流式响应，该示例统计的时间也不一定包含完整响应体的传输过程。

### 6.2 中间件与依赖注入的区别

两种机制都可以用于公共逻辑复用，但职责不同。

| 对比维度 | 中间件 | 依赖注入 |
|---|---|---|
| 主要职责 | 包装请求与响应处理链 | 为接口提供资源或执行前置检查 |
| 作用范围 | 应用级或相应协议处理范围 | 应用、路由组、单个接口 |
| 是否依赖路由参数 | 不适合直接依赖已解析参数 | 支持参数绑定与验证 |
| 是否提供函数参数 | 通常通过请求上下文传递 | 直接注入接口函数 |
| 典型用途 | 日志、CORS、请求标识 | 数据库会话、身份、权限、服务对象 |

例如，生成请求 ID 适合放在中间件中，而获取当前用户及检查某个知识库的访问权限更适合通过依赖注入实现。

实际工程中，不应将复杂业务逻辑全部放入中间件。中间件应尽量保持通用性，与具体业务资源解耦。

### 6.3 CORS 跨域访问处理

在前后端分离项目中，React 前端和 FastAPI 后端通常运行在不同的 Origin 上。

例如：

```text
前端：http://localhost:5173
后端：http://localhost:8000
```

浏览器会根据同源策略及 CORS（Cross-Origin Resource Sharing，跨域资源共享）规则决定是否允许前端读取后端的响应。

FastAPI 可以使用 Starlette 提供的 `CORSMiddleware` 配置跨域访问。

```python
from fastapi.middleware.cors import CORSMiddleware


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173"
    ],
    allow_credentials=False,
    allow_methods=[
        "GET", "POST", "PUT", "PATCH", "DELETE"
    ],
    allow_headers=[
        "Content-Type",
        "Authorization"
    ]
)
```

在生产环境中，应根据实际部署域名明确配置允许访问的 Origin。如果需要跨域 Cookie 认证，还需要结合浏览器凭证策略、Cookie 属性和 CSRF 防护进行设计。

CORS 只是浏览器跨域访问控制机制，并不能替代后端认证与授权。非浏览器客户端仍然可以直接发送 HTTP 请求。

### 6.4 异常处理机制

Web 服务需要将应用执行过程中的异常转换为合理的 HTTP 错误响应。

FastAPI 提供多种异常处理方式。

| 机制 | 用途 |
|---|---|
| `HTTPException` | 主动产生 HTTP 错误响应 |
| `RequestValidationError` | 请求数据验证失败 |
| `ResponseValidationError` | 服务端返回数据不符合响应契约 |
| `@app.exception_handler()` | 自定义异常到响应的映射 |
| 未处理异常 | 通常由服务器错误处理机制返回 500 |

对于简单接口，可以直接使用 `HTTPException`。

```python
from fastapi import HTTPException


@app.get("/tasks/{task_id}")
async def get_task(task_id: int):
    if task_id != 1:
        raise HTTPException(
            status_code=404,
            detail="任务不存在"
        )

    return {"id": task_id}
```

对于较复杂的业务系统，业务逻辑可以抛出与 HTTP 无关的业务异常，再由 Web 层统一完成异常映射。

```python
class DocumentNotFound(Exception):
    def __init__(self, document_id: int):
        self.document_id = document_id
```

注册异常处理器：

```python
from fastapi import Request
from fastapi.responses import JSONResponse


@app.exception_handler(DocumentNotFound)
async def handle_document_not_found(
    request: Request,
    exc: DocumentNotFound
):
    return JSONResponse(
        status_code=404,
        media_type="application/problem+json",
        content={
            "type": "about:blank",
            "title": "Not Found",
            "status": 404,
            "detail": (
                f"文档 {exc.document_id} 不存在"
            ),
            "instance": request.url.path
        }
    )
```

![图 9　业务异常到 HTTP 错误响应的转换](assets/07-fastapi/11-exception-mapping.svg)

*图 9　业务异常到 HTTP 错误响应的转换*

该示例沿用 BE-05 中介绍的 Problem Details 错误响应格式，仅实现文档不存在这一类异常的映射。完整的统一错误响应机制还需要处理请求验证错误、其他业务异常及未知服务端异常，并同步更新 OpenAPI 中的响应声明。

实际工程中，异常处理还应注意以下原则：不要将所有异常转换为 HTTP 200；不要将数据库错误、API Key、内部路径和异常堆栈直接返回客户端；不要随意捕获并吞掉任务取消异常；对未知异常保留必要的服务端诊断信息。

如果流式响应已经开始发送，则通常无法再通过异常处理器将已经发送的 HTTP 200 改为其他状态码。相关错误传播机制将在 [BE-11《流式响应与实时通信》](11-streaming-apis.md) 中介绍。

## 7. 应用生命周期与资源管理

### 7.1 应用生命周期

应用生命周期（Application Lifespan）描述 Web 应用从启动、运行到关闭的过程。

在 AI 应用中，很多资源并不适合在每次 HTTP 请求到来时重新创建，例如：

- HTTP 连接池和大模型 API 客户端。
- 数据库 Engine 和连接池。
- 向量检索客户端。
- 本地推理模型和 Embedding 模型。
- 应用配置及其他可复用服务组件。

这些资源通常需要在应用启动时初始化，在应用运行期间复用，并在应用关闭时释放。

ASGI 定义了独立的 Lifespan 协议，用于服务器与应用之间的启动和关闭事件交互。服务器需要等待应用完成必要的启动操作，再开始处理请求。参见 [ASGI Lifespan Protocol](https://asgi.readthedocs.io/en/latest/specs/lifespan.html)。

### 7.2 FastAPI 的 lifespan 机制

现代 FastAPI 推荐通过 `lifespan` 参数管理应用级资源。

下面以 HTTP 客户端为例，展示应用级连接资源的管理方式。

```python
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with httpx.AsyncClient(
        timeout=30.0
    ) as client:
        app.state.http_client = client

        yield


app = FastAPI(lifespan=lifespan)
```

其中，`yield` 之前的逻辑在应用启动阶段执行，`yield` 之后的退出逻辑在应用关闭阶段执行。

![图 10　FastAPI 应用级资源生命周期](assets/07-fastapi/06-lifespan.svg)

*图 10　FastAPI 应用级资源生命周期*

接口可以通过 `request.app.state` 获取应用级资源，再结合依赖注入提供给业务函数。

```python
from typing import Annotated

from fastapi import Depends, Request


def get_http_client(
    request: Request
) -> httpx.AsyncClient:
    return request.app.state.http_client


@app.get("/client-status")
async def client_status(
    client: Annotated[
        httpx.AsyncClient,
        Depends(get_http_client)
    ]
):
    return {
        "closed": client.is_closed
    }
```

通过这种方式，可以同时实现应用级资源复用和接口级依赖声明。

### 7.3 不同资源的生命周期选择

并不是所有资源都适合在应用启动时创建，也并不是所有对象都应该由每个请求独立创建。

| 生命周期 | 典型资源 | 管理方式 |
|---|---|---|
| 应用级 | HTTP 客户端、数据库 Engine、模型实例 | `lifespan` |
| 请求级 | 数据库 Session、用户身份、请求上下文 | `Depends()`、`request.state` |
| 函数级 | 短时临时资源、中间计算对象 | `with`、`async with` |
| 独立任务级 | Agent 执行状态、文档处理资源 | Worker、任务执行器 |
| 持久化级 | 用户数据、历史会话、任务记录 | 数据库、对象存储 |

资源生命周期设计的基本原则是：资源应当在其实际需要的范围内保持有效，同时尽可能避免重复创建、过度共享及不必要的长期占用。

例如，数据库 Engine 可以在应用级共享，而数据库 Session 通常应该按请求或独立任务创建。多个并发请求不应随意共享同一个可变 Session 对象。

### 7.4 应用状态与多 Worker 部署

在生产环境中，可以通过多个 Worker 进程运行 Web 应用。

```bash
uv run uvicorn main:app --workers 4
```

![图 11　多 Worker 环境中的进程内状态与外部共享状态](assets/07-fastapi/12-worker-isolation.svg)

*图 11　多 Worker 环境中的进程内状态与外部共享状态*

多个 Worker 通常是独立运行的进程，每个进程分别执行应用初始化，并拥有自己的 Python 对象、事件循环和应用状态。

因此需要注意：

| 资源 | 多 Worker 环境中的行为 |
|---|---|
| 全局变量 | 不自动跨进程共享 |
| `app.state` | 各应用实例独立 |
| 内存缓存 | 各进程分别维护 |
| 数据库连接池 | 各进程通常独立创建 |
| 本地模型 | 可能在各进程中分别加载 |
| PostgreSQL、Redis | 可以作为外部共享状态服务 |

例如，如果一个本地模型实例占用约 4 GB 内存，4 个 Worker 分别完整加载模型时，仅模型部分就可能占用约 16 GB 内存，实际开销还取决于模型加载方式与内存共享机制。

因此，对于包含大型本地模型的 AI 后端，不应仅通过增加 Web Worker 数量提升并发能力。通常需要将 Web 请求处理与模型推理服务进行合理分离。

## 8. AI 应用中的 Web 服务设计

### 8.1 Web 层与 AI 业务能力的边界

在 AI 全栈开发中，FastAPI 主要承担对外服务接口及应用运行组织职责，而不应承担所有业务功能。

![图 12　Web 服务与 AI 业务能力之间的职责边界](assets/07-fastapi/07-layered-architecture.svg)

*图 12　Web 服务与 AI 业务能力之间的职责边界*

例如，一个 AI 检索接口可以负责接收检索条件、验证参数、获取检索服务以及返回结果，但向量检索、重排序和上下文构建等具体逻辑应由相关业务组件完成。

这样，同一套检索能力不仅可以被 HTTP API 调用，也可以被 Agent 工具、后台任务或其他业务流程复用。

### 8.2 不同 AI 接口的请求处理模式

AI 应用具有明显区别于普通 CRUD 系统的执行特征，包括模型调用延迟较长、外部服务依赖较多、任务执行时间不确定以及结果需要逐步生成等。

| 业务场景 | 服务处理模式 | 相关技术 |
|---|---|---|
| 查询知识库列表 | 普通请求响应 | REST API |
| 短时间语义检索 | 异步请求响应 | FastAPI、异步 I/O |
| 非流式模型问答 | 普通请求响应 | 异步模型 SDK |
| ChatGPT 式逐步生成 | 流式响应 | SSE、StreamingResponse |
| Agent 执行进度反馈 | 事件流 | SSE、WebSocket |
| 文档解析与索引构建 | 独立后台任务 | 消息队列、Worker |
| 长时间 Agent 任务 | 独立任务与状态查询 | 任务执行器、持久化状态 |
| 实时双向交互 | 长连接通信 | WebSocket |

这些技术解决的问题并不相同。

异步请求处理主要解决服务端等待期间的资源利用问题；流式响应解决结果如何逐步传输的问题；后台任务解决业务执行如何与 HTTP 请求生命周期解耦的问题。

一个长时间 Agent 任务可以同时使用这三类技术，但不应将其混为同一个概念。

### 8.3 接口调试与验证

FastAPI 自动生成的 Swagger UI 可以用于查看接口、填写请求参数和检查响应结果，适合开发阶段进行交互式调试。

对于自动化测试，可以使用 `TestClient` 直接测试 ASGI 应用，而不必启动实际的网络服务器。

```python
from fastapi.testclient import TestClient
from main import app


def test_health():
    with TestClient(app) as client:
        response = client.get("/health")

        assert response.status_code == 200

        assert response.json() == {
            "status": "ok"
        }
```

该示例对应第 3.1 节的最小应用。

以 `with TestClient(app)` 的形式使用测试客户端，还可以使测试过程包含应用生命周期的启动与关闭。

对于 AI 接口，通常还需要通过依赖替换或 Mock 避免真实模型调用带来的费用、非确定性及外部服务依赖。

具体测试策略参见 [EN-01《软件测试与质量保障》](../08-engineering/01-software-testing.md)。

### 8.4 常见工程问题

| 问题 | 可能原因与处理方向 |
|---|---|
| 接口返回 404 | 路由未注册、URL 路径或前缀错误 |
| 接口返回 405 | 请求方法与路由声明不一致 |
| 接口返回 422 | 参数来源、数据类型或模型约束不符合要求 |
| 接口返回 500 | 业务异常未处理、输出契约不一致或资源初始化失败 |
| 浏览器提示跨域错误 | Origin、CORS 配置或预检请求存在问题 |
| 一个请求阻塞其他请求 | 异步接口中直接执行阻塞代码 |
| 并发增加后响应变慢 | 线程池、连接池、外部模型服务等资源达到容量限制 |
| HTTP 客户端反复建立连接 | 未合理复用应用级客户端 |
| 流式接口使用已关闭资源 | 依赖作用域与响应生命周期不匹配 |
| 多 Worker 中任务状态不一致 | 将跨请求共享状态保存在进程内存中 |
| 模型服务内存占用异常 | 多个 Worker 重复加载模型 |
| 后台任务在重启后消失 | 任务仅存在于 Web 进程内，缺乏持久化执行机制 |

排查 Web 服务问题时，应按照网络通信、路由匹配、参数验证、依赖解析、业务执行、外部资源和响应生成的实际调用链进行定位，而不是简单归因于框架性能。

## 9. 知识自检

### Web 服务运行机制

- [ ] 能够解释 Uvicorn、ASGI、Starlette、FastAPI 与 Pydantic 的区别。
- [ ] 能够解释 WSGI 与 ASGI 的主要区别。
- [ ] 能够描述一个 HTTP 请求从服务器到接口函数再返回客户端的处理流程。

### 接口实现

- [ ] 掌握 FastAPI 的应用创建、启动和路由注册方式。
- [ ] 理解路径参数、查询参数、请求体等数据的绑定机制。
- [ ] 理解响应模型的验证、过滤和序列化作用。
- [ ] 掌握 APIRouter 的使用及路由匹配顺序。

### 请求调度与依赖管理

- [ ] 能够解释 def 和 async def 接口的执行方式。
- [ ] 能够识别异步接口中的阻塞操作。
- [ ] 理解 Depends、嵌套依赖及请求内依赖缓存。
- [ ] 理解 yield 依赖与 function、request 作用域的区别。

### 公共处理与生命周期

- [ ] 能够区分中间件、依赖注入和业务逻辑的职责。
- [ ] 掌握 HTTPException 与自定义异常处理器。
- [ ] 理解 CORS 的作用及其安全边界。
- [ ] 掌握 lifespan 与应用级资源复用。
- [ ] 理解多 Worker 部署下的资源初始化和状态隔离。

### AI 应用开发

- [ ] 能够区分普通请求、异步请求、流式响应和后台任务。
- [ ] 能够合理组织 Web 层与模型、RAG、Agent 服务的调用关系。
- [ ] 能够使用 TestClient 和依赖替换验证接口行为。

本篇教程的核心并不是掌握 FastAPI 的全部 API，而是理解 Web 服务如何组织一次完整的请求处理过程，以及如何合理管理其中涉及的数据、执行任务、依赖关系和外部资源。

## 参考资料

| 参考资料 | 主要内容 |
|---|---|
| [ASGI 3.0 Specification](https://asgi.readthedocs.io/en/latest/specs/main.html) | ASGI 应用接口规范 |
| [ASGI Lifespan Protocol](https://asgi.readthedocs.io/en/latest/specs/lifespan.html) | 应用生命周期协议 |
| [Uvicorn Documentation](https://www.uvicorn.org/) | ASGI 服务器 |
| [Starlette Documentation](https://starlette.dev/) | Web 基础框架 |
| [FastAPI：First Steps](https://fastapi.tiangolo.com/tutorial/first-steps/) | 应用创建与运行 |
| [FastAPI：Request Body](https://fastapi.tiangolo.com/tutorial/body/) | 请求参数绑定 |
| [FastAPI：Response Model](https://fastapi.tiangolo.com/tutorial/response-model/) | 响应模型 |
| [FastAPI：Concurrency and async/await](https://fastapi.tiangolo.com/async/) | 同步与异步接口 |
| [Starlette：Thread Pool](https://starlette.dev/threadpool/) | 线程池执行机制 |
| [FastAPI：Dependencies](https://fastapi.tiangolo.com/tutorial/dependencies/) | 依赖注入 |
| [FastAPI：Dependencies with yield](https://fastapi.tiangolo.com/tutorial/dependencies/dependencies-with-yield/) | 依赖生命周期与作用域 |
| [FastAPI：Middleware](https://fastapi.tiangolo.com/tutorial/middleware/) | 中间件 |
| [FastAPI：CORS](https://fastapi.tiangolo.com/tutorial/cors/) | 跨域访问 |
| [FastAPI：Handling Errors](https://fastapi.tiangolo.com/tutorial/handling-errors/) | 异常处理 |
| [FastAPI：Lifespan Events](https://fastapi.tiangolo.com/advanced/events/) | 应用生命周期 |
| [FastAPI：Bigger Applications](https://fastapi.tiangolo.com/tutorial/bigger-applications/) | 路由组织 |
| [FastAPI：Server Workers](https://fastapi.tiangolo.com/deployment/server-workers/) | 多进程运行 |
| [FastAPI：Testing](https://fastapi.tiangolo.com/tutorial/testing/) | 接口测试 |
