---
read_date: null
is_read: false
mastery: null
---

# FastAPI 与 Web 服务

- **教程 ID：** BE-03
- **所属模块：** 后端开发
- **学习优先级：** P0
- **前置知识：** [BE-01《RESTful API 与接口设计》](01-api-design.md)、[BE-02《Pydantic 与数据验证》](02-pydantic.md)、[PY-04《Python 并发与异步编程》](../02-python/04-concurrency.md)、[PY-05《Python 项目工程化》](../02-python/05-python-engineering.md)
- **适用版本：** 支持 Pydantic v2 的现代 FastAPI 版本

## 1. FastAPI 是什么

FastAPI 是一个基于 Python 类型注解构建的 Web API 开发框架，主要用于开发后端服务、提供业务接口及连接其他软件系统。

在 AI 全栈开发中，FastAPI 通常承担连接前端、数据库、大语言模型、RAG 检索系统和 Agent 的职责，将底层算法与业务能力封装为可供外部调用的接口。

FastAPI 具有以下核心特点：

- 基于 ASGI，支持异步请求处理。
- 利用 Python 类型注解与 Pydantic 实现数据验证。
- 提供路由、依赖注入、中间件和异常处理机制。
- 自动生成 OpenAPI 文档及交互式接口调试页面。
- 支持普通 HTTP 响应、流式响应及 WebSocket 通信。

### 1.1 FastAPI 的技术组成

![图 1　FastAPI 的技术组成与系统位置](assets/03-fastapi/01-technology-stack.svg)

*图 1　FastAPI 的技术组成与系统位置*

| 组件 | 核心职责 |
|---|---|
| Uvicorn | 接收网络请求，运行 ASGI 应用 |
| ASGI | 规定服务器与 Python 应用之间的交互接口 |
| Starlette | 提供路由、中间件、请求响应等 Web 基础能力 |
| Pydantic | 提供数据建模、验证与序列化 |
| FastAPI | 整合上述能力，提供高层 API 开发抽象 |

## 2. ASGI 与请求处理机制

### 2.1 什么是 ASGI

ASGI（Asynchronous Server Gateway Interface，异步服务器网关接口）是 Python 网络协议服务器与应用程序之间的标准接口，支持 HTTP、WebSocket 等通信场景。

传统的 WSGI（Web Server Gateway Interface）主要面向同步 HTTP 请求处理，而 ASGI 支持异步事件交互，更适合需要高并发 I/O 和长连接的应用。

| 对比维度 | WSGI | ASGI |
|---|---|---|
| 接口模型 | 同步请求响应 | 异步事件交互 |
| HTTP | 支持 | 支持 |
| WebSocket | 标准接口不直接支持 | 支持 |
| 典型框架 | Flask | FastAPI、Starlette |

ASGI 应用的基本调用形式如下：

```python
async def app(scope, receive, send):
    ...
```

其中，`scope` 描述当前连接或请求的上下文，`receive` 用于接收事件，`send` 用于发送事件。FastAPI 已经封装这些底层操作，开发者通常不需要直接编写 ASGI 接口。参见 [ASGI 3.0 规范](https://asgi.readthedocs.io/en/latest/specs/main.html)。

### 2.2 FastAPI 请求处理流程

![图 2　FastAPI 普通请求的成功处理路径（简化）](assets/03-fastapi/02-request-lifecycle.svg)

*图 2　FastAPI 普通请求的成功处理路径（简化）*

FastAPI 的核心作用，就是将底层网络请求转换为普通 Python 函数的调用，并将函数执行结果转换为 HTTP 响应。

上述流程为成功请求的简化示意。实际处理过程中，路由不匹配、依赖执行失败或参数验证失败，都可能导致请求提前返回错误响应。

## 3. FastAPI 的基本使用

### 3.1 创建和启动应用

安装 FastAPI 及其常用依赖：

```bash
pip install "fastapi[standard]"
```

创建 `main.py`：

```python
from fastapi import FastAPI

app = FastAPI()

@app.get("/health")
async def health():
    return {"status": "ok"}
```

启动开发服务器：

```bash
uvicorn main:app --reload
```

其中，`main` 是 Python 模块名，`app` 是 FastAPI 应用对象，`--reload` 表示代码修改后自动重新加载，适用于本地开发环境。

启动后，可以访问以下地址：

| 地址 | 用途 |
|---|---|
| `http://127.0.0.1:8000/health` | 调用接口 |
| `http://127.0.0.1:8000/docs` | Swagger UI 交互式文档 |
| `http://127.0.0.1:8000/redoc` | ReDoc 接口文档 |
| `http://127.0.0.1:8000/openapi.json` | OpenAPI 描述文件 |

这些是默认配置下的地址，也可以根据需要修改或禁用文档端点。参见 [First Steps](https://fastapi.tiangolo.com/tutorial/first-steps/)。

### 3.2 路由与路径操作函数

路由（Routing）负责将 HTTP 请求的方法和路径映射到对应的 Python 函数。

```python
@app.get("/documents/{document_id}")
async def get_document(document_id: int):
    return {"document_id": document_id}
```

当客户端访问 `GET /documents/42` 时，FastAPI 会匹配对应的路由，将路径参数转换为整数 `42`，并调用 `get_document()` 函数。

常见路由装饰器包括：

| 装饰器 | 作用 |
|---|---|
| `@app.get()` | 注册 GET 接口 |
| `@app.post()` | 注册 POST 接口 |
| `@app.put()` | 注册 PUT 接口 |
| `@app.patch()` | 注册 PATCH 接口 |
| `@app.delete()` | 注册 DELETE 接口 |

路由负责建立请求与函数之间的映射，具体接口如何设计则遵循 [BE-01《RESTful API 与接口设计》](01-api-design.md) 中介绍的原则。

## 4. 请求参数与响应模型

### 4.1 请求参数

FastAPI 根据函数签名、类型注解及显式参数声明，确定请求数据的来源。

| 参数来源 | FastAPI 声明方式 |
|---|---|
| 路径参数 | 路径占位符、`Path()` |
| 查询参数 | 普通标量参数、`Query()` |
| 请求体 | Pydantic 模型、`Body()` |
| 请求首部 | `Header()` |
| Cookie | `Cookie()` |
| 表单 | `Form()` |
| 文件上传 | `File()`、`UploadFile` |

例如，定义一个知识库检索接口：

```python
from typing import Annotated
from fastapi import Query
from pydantic import BaseModel, Field

class SearchRequest(BaseModel):
    query: str
    top_k: int = Field(default=5, ge=1, le=100)

@app.post("/search")
async def search(
    request: SearchRequest,
    knowledge_base_id: Annotated[int, Query(gt=0)]
):
    return {
        "knowledge_base_id": knowledge_base_id,
        "query": request.query,
        "top_k": request.top_k
    }
```

客户端通过查询参数传入 `knowledge_base_id`，通过 JSON 请求体传入 `query` 和 `top_k`。FastAPI 负责提取参数，Pydantic 负责按照数据模型进行验证和转换。

### 4.2 响应模型

响应模型（Response Model）用于定义接口对外返回的数据结构。

```python
from pydantic import BaseModel

class DocumentResponse(BaseModel):
    id: int
    title: str

@app.get(
    "/documents/example",
    response_model=DocumentResponse
)
async def get_example_document():
    return {
        "id": 42,
        "title": "设备维护手册",
        "internal_path": "/storage/documents/42.pdf"
    }
```

在独立注册该示例路由时，应将它放在可能匹配它的 `/documents/{document_id}` 动态路由之前。

最终返回的 JSON 为：

```json
{
  "id": 42,
  "title": "设备维护手册"
}
```

![图 3　响应模型的数据验证与字段过滤](assets/03-fastapi/03-response-model.svg)

*图 3　响应模型的数据验证与字段过滤*

响应模型能够验证返回数据、过滤未声明字段、完成序列化并生成接口文档。如果服务端返回的数据不符合响应模型，通常会产生服务端错误，而不是客户端参数错误。

需要注意，直接返回 `Response` 或 `JSONResponse` 对象会绕过常规响应模型的自动验证和转换流程。参见 [Response Model](https://fastapi.tiangolo.com/tutorial/response-model/) 和 [Return a Response Directly](https://fastapi.tiangolo.com/advanced/response-directly/)。

## 5. 同步与异步接口

FastAPI 同时支持普通函数 `def` 和异步函数 `async def`。

```python
@app.get("/sync")
def sync_endpoint():
    return {"mode": "sync"}

@app.get("/async")
async def async_endpoint():
    return {"mode": "async"}
```

两者的主要区别在于执行方式：

| 对比维度 | `def` | `async def` |
|---|---|---|
| 执行方式 | 在线程池中执行 | 在事件循环中执行 |
| 阻塞式 I/O | 可以使用，但占用工作线程 | 应避免直接调用 |
| 异步 I/O | 不适合直接使用 await | 可以使用 await |
| 典型场景 | 同步数据库驱动、同步 SDK | 异步 HTTP 客户端、异步数据库驱动 |

对于大模型 API 调用等 I/O 密集型任务，如果使用支持异步操作的 SDK，通常适合采用 `async def`。

需要特别注意，FastAPI 只会自动将它负责调用的普通同步接口函数和同步依赖函数放入线程池。开发者在异步接口中直接调用普通阻塞函数，并不会自动获得这种保护。

例如：

```python
import time

@app.get("/blocking")
async def blocking():
    time.sleep(3)
    return {"status": "ok"}
```

上述写法会阻塞当前事件循环线程。单纯使用 `async def` 并不能使同步代码自动变成非阻塞代码。参见 [Concurrency and async/await](https://fastapi.tiangolo.com/async/)。

对于耗时的 CPU 密集型计算和长时间 Agent 任务，应根据实际需求考虑独立进程或后台任务服务，而不是仅依靠异步接口解决问题。

并发机制参见 [PY-04《Python 并发与异步编程》](../02-python/04-concurrency.md)。

## 6. 依赖注入

依赖注入（Dependency Injection，DI）是一种将组件所需的依赖从外部提供，而不是由组件自行创建的设计方式。

FastAPI 使用 `Depends()` 声明依赖，由框架负责解析并执行依赖函数，再将结果传入接口函数。

```python
from typing import Annotated
from fastapi import Depends, Query

def get_pagination(
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(ge=1, le=100)] = 20
):
    return {"page": page, "page_size": page_size}

@app.get("/documents")
async def list_documents(
    pagination: Annotated[dict, Depends(get_pagination)]
):
    return pagination
```

![图 4　FastAPI 的依赖注入机制](assets/03-fastapi/04-dependency-injection.svg)

*图 4　FastAPI 的依赖注入机制*

依赖注入常用于数据库会话、用户身份获取、权限检查、公共参数处理、配置读取及外部服务客户端获取。

FastAPI 支持嵌套依赖，并默认在同一次请求中复用相同依赖的计算结果。对于需要释放的资源，还可以使用带有 `yield` 的依赖函数管理资源的获取和清理。具体清理时机取决于依赖作用域及框架版本。参见 [Dependencies](https://fastapi.tiangolo.com/tutorial/dependencies/) 和 [Dependencies with yield](https://fastapi.tiangolo.com/tutorial/dependencies/dependencies-with-yield/)。

**依赖注入的价值不仅是复用代码，还在于降低接口函数与具体依赖实现之间的耦合。**

## 7. 中间件与异常处理

### 7.1 中间件

中间件（Middleware）是在请求进入路由之前、响应返回客户端之前执行公共处理逻辑的组件。

![图 5　中间件的嵌套执行结构](assets/03-fastapi/05-middleware.svg)

*图 5　中间件的嵌套执行结构*

例如，编写一个记录处理耗时的中间件：

```python
import time
from fastapi import Request

@app.middleware("http")
async def add_process_time(request: Request, call_next):
    start = time.perf_counter()

    response = await call_next(request)

    elapsed = time.perf_counter() - start
    response.headers["X-Process-Time"] = str(elapsed)

    return response
```

`call_next(request)` 将请求传递给后续处理链，并获得响应对象。对于流式响应，这里的计时不一定包含完整响应体的传输时间。

中间件通常用于请求日志、耗时统计、请求标识、CORS 和通用安全策略。

中间件与依赖注入的区别在于：中间件主要处理全局请求与响应流程，依赖注入主要为具体接口提供所需的资源和功能。

### 7.2 异常处理

FastAPI 可以通过 `HTTPException` 主动返回 HTTP 错误响应。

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

常见异常处理机制如下：

| 机制 | 用途 |
|---|---|
| `HTTPException` | 主动返回指定的 HTTP 错误 |
| `RequestValidationError` | 请求参数验证失败，默认返回 422 |
| `@app.exception_handler()` | 注册自定义异常处理器 |
| 未处理的服务端异常 | 通常返回 500 |

实际工程中，可以使用全局异常处理器，将不同业务异常转换为统一的错误响应格式。参见 [Middleware](https://fastapi.tiangolo.com/tutorial/middleware/) 和 [Handling Errors](https://fastapi.tiangolo.com/tutorial/handling-errors/)。

## 8. 应用生命周期

应用生命周期（Lifespan）用于管理服务启动、运行及关闭过程中所需的共享资源，例如大模型客户端、数据库连接池、本地模型和向量检索客户端。

FastAPI 推荐通过 `lifespan` 参数管理应用生命周期。

以下是一个独立的应用示例，需要额外安装 `httpx`（也包含在常用的标准依赖中）：

```python
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI

@asynccontextmanager
async def lifespan(app: FastAPI):
    async with httpx.AsyncClient(timeout=30.0) as client:
        app.state.http_client = client
        yield

app = FastAPI(lifespan=lifespan)
```

![图 6　FastAPI 应用生命周期](assets/03-fastapi/06-lifespan.svg)

*图 6　FastAPI 应用生命周期*

`yield` 之前的逻辑在应用启动时执行，之后的资源清理逻辑在应用关闭时执行。相比旧版 `@app.on_event("startup")` 和 `@app.on_event("shutdown")`，`lifespan` 更适合统一管理资源的获取和释放。

需要注意，多 Worker 部署时，各工作进程通常分别执行生命周期初始化，内存中的模型及应用状态不会自动跨进程共享。参见 [Lifespan Events](https://fastapi.tiangolo.com/advanced/events/) 和 [Server Workers](https://fastapi.tiangolo.com/deployment/server-workers/)。

## 9. FastAPI 项目的代码组织

随着接口数量增加，不适合将所有业务代码集中在一个 `main.py` 文件中。

一个常见的后端分层结构如下：

```text
app/
├── main.py          # 应用入口
├── api/             # 路由与接口
├── schemas/         # Pydantic 数据模型
├── services/        # 业务逻辑
├── repositories/    # 数据访问
├── models/          # ORM 数据库模型
├── dependencies.py  # 公共依赖
└── core/            # 配置及公共组件
```

![图 7　典型后端分层结构及依赖方向](assets/03-fastapi/07-layered-architecture.svg)

*图 7　典型后端分层结构及依赖方向*

FastAPI 提供 `APIRouter` 用于拆分不同业务模块的路由。

```python
from fastapi import APIRouter

router = APIRouter(
    prefix="/documents",
    tags=["documents"]
)

@router.get("/")
async def list_documents():
    return []

app.include_router(router)
```

其中，`prefix` 用于统一路径前缀，`tags` 用于接口文档分类，`include_router()` 用于将路由注册到主应用中。参见 [Bigger Applications](https://fastapi.tiangolo.com/tutorial/bigger-applications/)。

上述分层是一种常见工程实践，并非 FastAPI 强制规定的结构。对于 AI 应用，应尽量将模型调用、RAG 检索和 Agent 执行逻辑放在独立业务模块中，避免接口函数承担过多职责。

## 10. 知识自检

| 问题 | 核心答案 |
|---|---|
| FastAPI 与 Uvicorn 有什么区别？ | Web 开发框架与 ASGI 服务器的区别 |
| ASGI 的作用是什么？ | 规范服务器与异步 Python 应用之间的交互 |
| FastAPI 与 Pydantic 的关系是什么？ | FastAPI 利用 Pydantic 实现数据模型验证及序列化等能力 |
| `def` 与 `async def` 有什么区别？ | 线程池执行与事件循环执行 |
| `Depends()` 解决什么问题？ | 依赖解析、注入、复用和资源管理 |
| 中间件与依赖注入有什么区别？ | 公共请求处理流程与接口依赖提供 |
| 请求模型与响应模型有什么区别？ | 输入数据契约与输出数据契约 |
| 为什么使用 lifespan？ | 统一管理应用级资源的初始化和释放 |
| FastAPI 如何自动生成接口文档？ | 根据路由、类型注解和数据模型生成 OpenAPI 描述 |

**FastAPI 的学习重点不是记住大量装饰器和函数，而是理解从 HTTP 请求、参数验证、依赖解析、业务执行到响应返回的完整处理机制。**

数据库访问、用户认证、后台任务和流式通信将在 BE-04～BE-07 中分别介绍。

## 参考资料

1. [FastAPI 官方文档 — First Steps](https://fastapi.tiangolo.com/tutorial/first-steps/)
2. [ASGI 3.0 Specification](https://asgi.readthedocs.io/en/latest/specs/main.html)
3. [FastAPI — Request Body](https://fastapi.tiangolo.com/tutorial/body/)
4. [FastAPI — Response Model](https://fastapi.tiangolo.com/tutorial/response-model/)
5. [FastAPI — Concurrency and async/await](https://fastapi.tiangolo.com/async/)
6. [FastAPI — Dependencies](https://fastapi.tiangolo.com/tutorial/dependencies/)
7. [FastAPI — Dependencies with yield](https://fastapi.tiangolo.com/tutorial/dependencies/dependencies-with-yield/)
8. [FastAPI — Middleware](https://fastapi.tiangolo.com/tutorial/middleware/)
9. [FastAPI — Handling Errors](https://fastapi.tiangolo.com/tutorial/handling-errors/)
10. [FastAPI — Lifespan Events](https://fastapi.tiangolo.com/advanced/events/)
11. [FastAPI — Bigger Applications](https://fastapi.tiangolo.com/tutorial/bigger-applications/)
12. [FastAPI — Server Workers](https://fastapi.tiangolo.com/deployment/server-workers/)
13. [FastAPI — Return a Response Directly](https://fastapi.tiangolo.com/advanced/response-directly/)

说明：代码示例用于阐释原理，未实际运行验证。
