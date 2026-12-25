---
read_date: null
is_read: false
mastery: null
---

# LangChain 组件与抽象

- **教程 ID：** AG-05
- **所属模块：** AI Agent、MCP 与智能体工程
- **学习优先级：** P0（核心）
- **前置知识：** [AG-03《Agent 工具设计与执行》](03-agent-tools.md)、[RAG-01《RAG 原理与系统架构》](../06-rag/01-rag-architecture.md)
- **适用版本：** LangChain Python 1.5.2
- **官方资料查阅日期：** 2026-12-01
- **最后更新日期：** 2026-12-01

## 1. 学习目标与适用范围

LangChain 是面向大语言模型应用与 Agent 开发的开源框架，通过统一的组件接口、数据结构和执行机制，简化模型调用、提示词管理、工具调用、知识检索及 Agent 构建。

对于 AI 全栈开发工程师，学习 LangChain 的重点不是记忆大量框架 API，而是理解其核心抽象、组件之间的关系，以及如何利用这些组件构建可维护、可扩展的 AI 应用。

本篇重点掌握以下知识：

- LangChain 的基本定位、整体架构与软件包结构。
- Model、Message、Prompt、Tool 等核心组件。
- Document、Embedding、Vector Store、Retriever 等知识检索组件。
- Runnable 统一执行接口与 LCEL 组件组合机制。
- Agent 构建、Middleware 与 Callback。
- LangChain 在 AI 全栈系统中的应用及技术选型。

本篇不重复介绍大语言模型、RAG、工具设计及 Agent 的通用原理。复杂工作流编排、状态持久化、中断恢复等机制由 [AG-06《LangGraph 有状态智能体》](06-langgraph.md)负责。

## 2. LangChain 概述

### 2.1 什么是 LangChain

LangChain 是一个提供大模型应用基础组件和高级 Agent 构建能力的软件框架。

在不使用 LangChain 的情况下，开发者也可以通过模型供应商提供的原生 SDK，直接构建 LLM 应用、RAG 系统和 Agent。

但是，随着系统复杂度增加，开发者需要处理不同模型接口、消息格式转换、提示词组装、工具注册、知识检索、结构化输出以及多步骤执行等问题。分别实现这些功能容易产生大量重复的适配代码。

**LangChain 的核心价值是标准化、组件化和可组合性。**

| 核心价值 | 说明 |
|---|---|
| 标准化 | 为不同模型、工具和数据服务提供统一接口 |
| 组件化 | 将复杂 AI 应用拆分为职责明确的功能组件 |
| 可组合性 | 将多个组件组织为完整的处理流程 |
| 可扩展性 | 支持自定义模型、工具、检索器和中间件 |
| Agent 构建 | 提供模型决策、工具执行和循环运行能力 |
| 可观测性 | 支持执行过程追踪、调试与分析 |

LangChain 本身不是大语言模型、向量数据库或模型推理引擎，而是连接和组织这些能力的应用开发框架。

### 2.2 LangChain 整体架构

![LangChain 的逻辑分层与核心组件](assets/05-langchain/01-langchain-architecture.svg)

*图 1：LangChain 的逻辑分层与核心组件*

LangChain 将底层模型与数据服务封装为具有统一接口的组件。在此基础上，开发者可以通过 Runnable 组织处理流程，也可以通过 `create_agent` 构建由模型驱动的工具调用循环。

上述分层是便于理解框架职责的逻辑架构，并非严格的软件包依赖结构。

### 2.3 软件包结构

LangChain 采用模块化的软件包设计，各软件包具有独立的职责和版本。

截至 2026 年 12 月 1 日，PyPI 上 `langchain` Python 主包的最新正式版本为 **1.5.2**，发布于 2026 年 11 月 18 日，要求 Python 3.11 及以上且低于 4.0。参见 [LangChain — PyPI](https://pypi.org/project/langchain/1.5.2/)。

| 软件包 | 主要职责 |
|---|---|
| `langchain` | Agent 构建、中间件及常用组件入口 |
| `langchain-core` | 核心数据结构、组件抽象与 Runnable |
| `langchain-openai` | OpenAI 模型集成 |
| `langchain-anthropic` | Anthropic 模型集成 |
| `langchain-google-genai` | Google Gemini 模型集成 |
| `langchain-ollama` | Ollama 模型集成 |
| `langchain-community` | 社区维护的第三方集成 |
| `langchain-text-splitters` | 文档切分 |
| `langchain-postgres` | PostgreSQL 相关集成 |
| `langgraph` | 有状态工作流与 Agent 运行时 |
| `langsmith` | 执行追踪、调试与评测 |

其中，`langchain-core` 是理解 LangChain 组件抽象的关键。它定义了模型、提示词、消息、工具、检索器等接口，以及统一的 Runnable 执行协议。参见 [LangChain — Runnable API Reference](https://reference.langchain.com/python/langchain-core/runnables/base/Runnable)。

安装 LangChain 和所需的模型集成包：

```bash
pip install "langchain==1.5.2" langchain-openai
```

根据实际使用的模型、数据库和文档类型安装对应集成包即可，不需要安装整个生态中的所有软件包。正式项目应通过依赖管理工具锁定经过验证的依赖版本。

### 2.4 LangChain、LangGraph 与 LangSmith

这三项技术属于相互协作但职责不同的工具。

![LangChain、LangGraph 与 LangSmith 的职责关系](assets/05-langchain/02-ecosystem.svg)

*图 2：LangChain、LangGraph 与 LangSmith 的职责关系*

| 技术 | 核心定位 | 主要解决的问题 |
|---|---|---|
| LangChain | 高层应用组件与 Agent 框架 | 如何调用、封装和组合 AI 能力 |
| LangGraph | 底层有状态编排框架 | 如何控制复杂任务的执行过程 |
| LangSmith | AI 应用可观测性与评测平台 | 如何追踪、调试和评价 AI 应用 |

LangChain 的 `create_agent` 基于 LangGraph 运行时实现，因此可以在较高的抽象层次上使用 Agent，而无需手动定义完整的执行图。对于需要精细控制执行顺序、状态更新和恢复过程的复杂应用，可以直接使用 LangGraph。

此外，LangChain 生态还提供 Deep Agents，用于构建具有任务规划、文件系统抽象、子 Agent 等能力的更完整的智能体。本阶段了解其定位即可。参见 [Deep Agents — Overview](https://docs.langchain.com/oss/python/deepagents/overview)。

需要注意，普通的 LangChain 模型调用和 Runnable 组合并不要求开发者显式构建 LangGraph 工作流，LangSmith 也不是运行 LangChain 的必需条件。

## 3. Model、Message 与 Prompt

### 3.1 Model：模型抽象

Model 是 LangChain 对模型调用能力的封装。对于当前主流的大语言模型应用，重点掌握 Chat Model（对话模型）抽象即可。

Chat Model 将不同模型供应商的调用方式统一为相对一致的接口，负责将 LangChain 消息转换为供应商 API 所要求的格式，并将响应转换为统一的消息对象。

常用模型类包括：

| 模型类 | 来源 |
|---|---|
| `ChatOpenAI` | `langchain_openai` |
| `ChatAnthropic` | `langchain_anthropic` |
| `ChatGoogleGenerativeAI` | `langchain_google_genai` |
| `ChatOllama` | `langchain_ollama` |

LangChain 还提供 `init_chat_model()` 作为统一的模型初始化入口。

```python
from langchain.chat_models import init_chat_model

model = init_chat_model(
    "openai:gpt-5-nano",
    timeout=30,
    max_retries=2,
)

response = model.invoke("什么是 AI Agent？")

print(response.content)
```

该示例需要安装对应的 OpenAI 集成包，并通过环境变量配置 `OPENAI_API_KEY`。模型 ID 可以根据实际供应商及账号支持情况调整。

模型抽象的主要能力如下：

| 方法 | 作用 |
|---|---|
| `invoke()` | 单次同步调用 |
| `ainvoke()` | 单次异步调用 |
| `stream()` | 流式返回模型响应 |
| `astream()` | 异步流式返回 |
| `batch()` | 批量处理多个输入 |
| `bind_tools()` | 为模型绑定工具定义 |
| `with_structured_output()` | 创建具有结构化输出能力的模型调用组件 |

需要注意，统一接口不代表所有模型具有完全相同的能力。不同模型在工具调用、多模态输入、结构化输出、推理参数和上下文窗口等方面仍然存在差异。

### 3.2 Message：消息抽象

Message 是 LangChain 中表示模型输入、输出和对话上下文的基本数据结构。

相比直接使用字符串，Message 能够保留消息角色、内容、工具调用信息、Token 用量及其他元数据。

| 消息类型 | 主要用途 |
|---|---|
| `SystemMessage` | 系统指令、角色及行为约束 |
| `HumanMessage` | 用户输入 |
| `AIMessage` | 模型响应及工具调用请求 |
| `ToolMessage` | 工具执行结果 |
| `AIMessageChunk` | 流式模型响应片段 |

```python
from langchain.messages import (
    SystemMessage,
    HumanMessage,
)

messages = [
    SystemMessage("你是一名工业设备技术助手。"),
    HumanMessage("如何判断电机轴承是否异常？"),
]

response = model.invoke(messages)
```

模型通常返回 `AIMessage` 对象，其中常见字段包括：

| 字段 | 作用 |
|---|---|
| `content` | 模型生成的内容 |
| `content_blocks` | 标准化的内容块表示 |
| `tool_calls` | 模型提出的工具调用请求 |
| `usage_metadata` | Token 用量等信息 |
| `response_metadata` | 模型供应商返回的相关元数据 |
| `id` | 消息标识（如有） |

消息内容不一定是纯文本，也可以包含图片、音频、推理内容块或其他结构化信息。因此，开发前端对话界面时，不应假设所有模型消息都只是字符串。参见 [LangChain — Messages](https://docs.langchain.com/oss/python/langchain/messages) 和 [LangChain — Models](https://docs.langchain.com/oss/python/langchain/models)。

### 3.3 Prompt：提示词模板

Prompt Template（提示词模板）用于将固定指令与动态输入组合为模型所需的提示词。

LangChain 提供的常用提示词组件包括：

| 组件 | 作用 |
|---|---|
| `PromptTemplate` | 构建字符串形式的提示词 |
| `ChatPromptTemplate` | 构建具有不同角色的消息列表 |
| `MessagesPlaceholder` | 在模板中插入动态消息列表 |

其中，`ChatPromptTemplate` 更适合对话模型应用。

```python
from langchain_core.prompts import ChatPromptTemplate

prompt = ChatPromptTemplate.from_messages([
    ("system", "你是一名{domain}领域的技术专家。"),
    ("human", "{question}"),
])

prompt_value = prompt.invoke({
    "domain": "智能制造",
    "question": "什么是预测性维护？",
})

response = model.invoke(prompt_value)
```

通过 `MessagesPlaceholder`，还可以在模板中加入历史消息。

```python
from langchain_core.prompts import MessagesPlaceholder

prompt = ChatPromptTemplate.from_messages([
    ("system", "你是一名技术助手。"),
    MessagesPlaceholder("history"),
    ("human", "{question}"),
])
```

Prompt Template 的职责是组织和生成模型输入，而不是自动保存对话历史，也不负责知识检索或记忆管理。

提示词设计与上下文管理的通用方法分别参见 [LM-05《Prompt Engineering》](../05-llm/05-prompt-engineering.md) 和 [LM-08《Context Engineering》](../05-llm/08-context-engineering.md)。

## 4. Tool 与结构化输出

### 4.1 Tool：工具抽象

Tool 是 LangChain 对外部可执行能力的统一封装。一个工具通常包含名称、描述、输入参数 Schema 和实际执行逻辑。

LangChain 提供 `@tool` 装饰器，可以将普通 Python 函数转换为模型能够使用的工具。

```python
from langchain.tools import tool

@tool
def get_device_temperature(device_id: str) -> float:
    """根据设备编号查询当前温度，单位为摄氏度。"""
    return 65.2  # 示例数据
```

在上述代码中，LangChain 根据函数名称、文档字符串和类型注解，构建工具描述及输入参数 Schema。

工具既可以由程序直接调用，也可以交由 Agent 选择和执行。

```python
result = get_device_temperature.invoke({
    "device_id": "M001"
})
```

对于复杂参数，可以通过 Pydantic 模型显式定义 `args_schema`，增强输入参数约束。

LangChain 还提供 `ToolRuntime`，使工具能够访问 Agent 状态、运行上下文、长期记忆存储等信息。这些运行时信息可以由程序注入，而不必暴露为模型生成的工具参数。

### 4.2 Tool Calling：工具绑定与执行

通过模型的 `bind_tools()` 方法，可以将工具定义提供给模型。

```python
model_with_tools = model.bind_tools([
    get_device_temperature
])

response = model_with_tools.invoke(
    "查询设备 M001 的当前温度。"
)

print(response.tool_calls)
```

模型可能返回如下工具调用请求（示意）：

```json
[
  {
    "name": "get_device_temperature",
    "args": {
      "device_id": "M001"
    },
    "id": "call_001",
    "type": "tool_call"
  }
]
```

需要特别注意：**`bind_tools()` 只为模型提供工具定义，并不会自动执行本地工具。**

开发者需要读取模型返回的工具调用请求，验证参数及权限，执行对应工具，并将执行结果作为 `ToolMessage` 回传给模型。使用 `create_agent()` 则可以由 Agent 运行时组织这一循环。参见 [LangChain — Tools](https://docs.langchain.com/oss/python/langchain/tools)。

工具的设计原则、执行安全及异常处理参见 [AG-03《Agent 工具设计与执行》](03-agent-tools.md)。

### 4.3 Structured Output：结构化输出

LangChain 可以利用模型原生结构化输出、工具调用等机制，使模型返回符合指定 Schema 的数据。

```python
from pydantic import BaseModel, Field

class FaultAnalysis(BaseModel):
    device_id: str
    fault_type: str
    confidence: float = Field(ge=0, le=1)

structured_model = model.with_structured_output(
    FaultAnalysis
)

result = structured_model.invoke(
    "设备 M001 疑似发生轴承磨损。"
)
```

对于支持相应能力的模型，返回结果可以是经过 Pydantic 验证的 `FaultAnalysis` 对象。

在 LangChain 中，需要区分三种常见的输出处理方式。

| 方式 | 作用 |
|---|---|
| `StrOutputParser` | 将模型消息转换为字符串 |
| `JsonOutputParser` | 将模型生成的 JSON 内容解析为 Python 数据 |
| `with_structured_output()` | 利用模型支持的结构化输出或工具调用机制返回符合 Schema 的数据 |

其中，Output Parser（输出解析器）主要负责处理模型已经生成的内容，而模型原生结构化输出能够在生成过程中施加相应约束。

结构化输出可以提高模型与后端程序之间的数据交互稳定性，但不能保证内容真实。例如，上述 `confidence` 字段符合数值范围，并不代表模型给出的置信度经过了统计校准。

相关原理参见 [LM-06《结构化输出与 Function Calling》](../05-llm/06-structured-output-and-tool-calling.md)。

## 5. RAG 相关组件

LangChain 提供了文档加载、文本切分、向量化、向量存储和知识检索等组件，可以用于构建 RAG 系统。

![LangChain 组件在典型向量检索 RAG 中的职责](assets/05-langchain/03-rag-components.svg)

*图 3：LangChain 组件在典型向量检索 RAG 中的职责*

### 5.1 Document：统一文档表示

`Document` 是 LangChain 中用于表示待处理和待检索文档的基本数据结构。

```python
from langchain_core.documents import Document

doc = Document(
    page_content="电机轴承异常通常伴随振动和温度升高。",
    metadata={
        "source": "设备维修手册",
        "page": 12,
        "device_type": "motor",
    },
)
```

其核心属性包括：

| 属性 | 说明 |
|---|---|
| `page_content` | 文档文本内容 |
| `metadata` | 来源、页码、类别等元数据 |
| `id` | 可选的文档标识 |

`Document` 使不同来源的文本能够采用统一的数据表示，并在检索后保留必要的来源信息。

注意，`Document` 是知识数据的表示形式，而 `Message` 是模型交互上下文的表示形式，两者职责不同。

### 5.2 Document Loader 与 Text Splitter

Document Loader（文档加载器）负责读取不同数据来源，并将其转换为 LangChain 的 `Document` 对象。

常见来源包括 PDF、Word、HTML、Markdown、CSV 和数据库等。

Text Splitter（文本切分器）负责将较长的文本拆分为多个适合处理和检索的文档片段。

```python
from langchain_text_splitters import (
    RecursiveCharacterTextSplitter
)

splitter = RecursiveCharacterTextSplitter(
    chunk_size=500,
    chunk_overlap=50,
)

chunks = splitter.split_documents([doc])
```

这里的 `chunk_size` 默认依据字符长度计算，并不直接代表 Token 数量。切分结果仍然是 `Document` 对象，通常会继承原文档的元数据。

具体文档解析和切分策略参见 [RAG-02《文档解析、切分与索引构建》](../06-rag/02-document-ingestion.md)。

### 5.3 Embeddings：向量化模型抽象

LangChain 通过 `Embeddings` 接口统一不同文本向量化模型的调用方式。

```python
from langchain_openai import OpenAIEmbeddings

embeddings = OpenAIEmbeddings(
    model="text-embedding-3-small"
)

query_vector = embeddings.embed_query(
    "电机轴承故障"
)

document_vectors = embeddings.embed_documents([
    "轴承磨损会引起振动异常。",
    "设备过载可能导致温度升高。",
])
```

| 方法 | 输入 | 输出 |
|---|---|---|
| `embed_query()` | 单个查询文本 | 单个向量 |
| `embed_documents()` | 多个文档文本 | 多个向量 |
| `aembed_query()` | 单个查询文本 | 异步获取向量 |
| `aembed_documents()` | 多个文档文本 | 异步获取多个向量 |

将查询与文档分别抽象为不同方法，是因为部分 Embedding 模型会针对查询和文档使用不同的编码策略。参见 [LangChain — Embedding Integrations](https://docs.langchain.com/oss/python/integrations/embeddings)。

### 5.4 Vector Store：向量存储抽象

Vector Store 负责封装向量存储与相似度检索能力。

LangChain 支持 PostgreSQL/pgvector、Chroma、FAISS、Milvus、Qdrant 等多种向量存储方案。

以下以框架提供的内存向量存储为例：

```python
from langchain_core.vectorstores import (
    InMemoryVectorStore
)

vector_store = InMemoryVectorStore(
    embedding=embeddings
)

vector_store.add_documents(chunks)

results = vector_store.similarity_search(
    "轴承异常的表现",
    k=3,
)
```

常用接口包括 `add_documents()`、`delete()` 和 `similarity_search()` 等。参见 [LangChain — Vector Store Integrations](https://docs.langchain.com/oss/python/integrations/vectorstores)。

统一接口可以减少应用程序对具体向量存储实现的依赖，但不同数据库的索引配置、过滤表达式、距离度量和扩展能力仍然存在差异。

内存向量存储适合学习和小规模验证，正式系统通常使用具备持久化能力的存储服务，例如 PostgreSQL 与 pgvector。

### 5.5 Retriever：检索器抽象

Retriever 是根据查询获取相关文档的组件。

其核心接口可以概括为：

```text
查询字符串 → Retriever → Document 列表
```

LangChain 的向量存储通常可以通过 `as_retriever()` 转换为检索器。

```python
retriever = vector_store.as_retriever(
    search_type="similarity",
    search_kwargs={"k": 3},
)

docs = retriever.invoke("如何判断轴承故障？")
```

Retriever 与 Vector Store 的区别非常重要。

| 对比维度 | Vector Store | Retriever |
|---|---|---|
| 核心职责 | 存储与检索向量数据 | 根据查询返回相关文档 |
| 是否负责数据存储 | 封装相应存储能力 | 不一定 |
| 是否依赖向量 | 通常依赖 | 不一定 |
| 典型接口 | `add_documents()`、`similarity_search()` | `invoke()` |
| 典型实现 | pgvector、FAISS、Qdrant | 向量检索、BM25、混合检索 |

Retriever 可以使用向量数据库，也可以基于全文搜索引擎、业务数据库或其他搜索服务实现。

LangChain 的 `BaseRetriever` 遵循 Runnable 接口，因此检索器可以直接参与组件组合。参见 [LangChain — BaseRetriever](https://reference.langchain.com/python/langchain-core/retrievers/BaseRetriever)。

检索策略、查询改写和混合检索参见 [RAG-03《检索策略与查询改写》](../06-rag/03-retrieval-and-query.md)。

## 6. Runnable 与 LCEL

### 6.1 Runnable：统一执行抽象

Runnable 是 LangChain 最重要的底层抽象之一，表示一个具有输入、执行逻辑和输出的可运行组件。

可以将 Runnable 理解为一种统一的组件执行协议。

```text
Input → Runnable → Output
```

模型、提示词模板、检索器、工具、输出解析器等组件均具有 Runnable 接口，可以按照统一方式执行。

| 方法 | 作用 |
|---|---|
| `invoke()` | 处理单个输入 |
| `ainvoke()` | 异步处理单个输入 |
| `batch()` | 批量处理多个输入 |
| `abatch()` | 异步批量处理多个输入 |
| `stream()` | 流式返回输出 |
| `astream()` | 异步流式返回输出 |
| `astream_events()` | 获取组件执行过程中的事件 |
| `with_config()` | 绑定运行配置 |
| `with_retry()` | 为组件配置重试 |
| `with_fallbacks()` | 为组件配置备用执行方案 |

Runnable 的价值在于让不同类型的组件共享统一的执行方式，从而降低组件组合和流程管理的复杂度。

需要注意，`batch()` 不一定意味着模型供应商提供的原生批量 API，默认实现可能采用并发调用；异步方法也不一定由底层原生异步接口实现。流式输出的粒度则取决于具体组件的实现。参见 [LangChain — Runnable API Reference](https://reference.langchain.com/python/langchain-core/runnables/base/Runnable)。

### 6.2 LCEL：组件组合机制

LCEL（LangChain Expression Language，LangChain 表达式语言）是一种基于 Runnable 的声明式组件组合方式。

其最常见的写法是通过管道运算符 `|` 将多个组件连接起来。

```python
from langchain_core.output_parsers import (
    StrOutputParser
)

chain = prompt | model | StrOutputParser()
```

![RunnableSequence 的数据传递过程](assets/05-langchain/04-runnable-sequence.svg)

*图 4：RunnableSequence 的数据传递过程*

上述表达式创建了一个 `RunnableSequence`，即顺序执行组件形成的组合对象。前一个组件的输出会作为后一个组件的输入。

组合完成后，可以像调用普通 Runnable 一样调用整个流程：

```python
result = chain.invoke({
    "question": "什么是预测性维护？",
    "history": [],
})
```

这里使用第 3.3 节最后定义的提示词模板。

整个 Chain 仍然具有 Runnable 接口，因此能够继续与其他组件组合。

### 6.3 常用 Runnable 组件

| 组件 | 主要作用 |
|---|---|
| `RunnableSequence` | 顺序执行多个组件 |
| `RunnableParallel` | 将同一个输入传递给多个组件并并行执行 |
| `RunnableLambda` | 将普通 Python 函数封装为 Runnable |
| `RunnablePassthrough` | 原样传递输入或补充字段 |
| `RunnableBranch` | 根据条件选择执行分支 |

例如，可以将普通函数与模型组合：

```python
from langchain_core.runnables import RunnableLambda

def normalize_query(text: str) -> str:
    return text.strip()

chain = (
    RunnableLambda(normalize_query)
    | model
    | StrOutputParser()
)
```

LCEL 适合表达相对明确的数据处理流程。对于复杂循环、持久化状态和需要中断恢复的任务，不应通过大量嵌套 Runnable 强行实现，而应考虑普通程序逻辑或 LangGraph。

### 6.4 使用 LCEL 组织 RAG

下面使用前面定义的检索器和模型，展示一个最小的 RAG 组件组合方式。

```python
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.runnables import RunnablePassthrough

def format_docs(docs):
    return "\n\n".join(
        doc.page_content for doc in docs
    )

rag_prompt = ChatPromptTemplate.from_messages([
    ("system", "根据以下参考资料回答问题：\n{context}"),
    ("human", "{question}"),
])

rag_chain = (
    {
        "context": retriever | format_docs,
        "question": RunnablePassthrough(),
    }
    | rag_prompt
    | model
    | StrOutputParser()
)

answer = rag_chain.invoke(
    "电机轴承异常有哪些表现？"
)
```

其执行过程中，输入的问题分别进入两个处理分支，一个分支进行知识检索和文档格式化，另一个分支保留原始问题。两个分支的结果组成字典，再传递给提示词模板。

![基于 LCEL 的 RAG 数据流](assets/05-langchain/05-lcel-rag.svg)

*图 5：基于 LCEL 的 RAG 数据流*

这段示例主要用于理解 LangChain 的组件组合方式。实际 RAG 系统还需要考虑权限过滤、证据质量、引用溯源和评测等问题。

## 7. Agent 与 Middleware

### 7.1 `create_agent()`：Agent 构建接口

`create_agent()` 是 LangChain 提供的高层 Agent 构建接口，用于将模型、工具、系统提示词及其他运行配置组织为完整的 Agent。

```python
from langchain.agents import create_agent

agent = create_agent(
    model=model,
    tools=[get_device_temperature],
    system_prompt="你是一名工业设备状态监测助手。",
)

result = agent.invoke({
    "messages": [
        {
            "role": "user",
            "content": "查询设备 M001 的当前温度。",
        }
    ]
})
```

与直接使用 `model.bind_tools()` 不同，`create_agent()` 构建的 Agent 可以组织模型调用、工具执行、结果回传和循环决策。

![create_agent 默认工具调用循环的简化示意](assets/05-langchain/06-agent-loop.svg)

*图 6：create_agent 默认工具调用循环的简化示意*

Agent 通常返回包含消息历史及其他运行状态的字典，而不是单个字符串或 `AIMessage`。

`create_agent()` 的常用参数包括：

| 参数 | 作用 |
|---|---|
| `model` | 指定模型 |
| `tools` | 注册可用工具 |
| `system_prompt` | 设置系统指令 |
| `middleware` | 配置中间件 |
| `response_format` | 指定结构化输出格式 |
| `state_schema` | 扩展 Agent 状态结构 |
| `context_schema` | 定义运行时上下文结构 |
| `checkpointer` | 配置检查点存储 |
| `store` | 配置跨线程数据存储 |

对于 Agent 的结构化输出，可以通过 `response_format` 传入 Pydantic 等 Schema 类型。LangChain 根据模型能力选择相应策略，并通过最终状态中的 `structured_response` 字段返回结构化结果。参见 [LangChain — Agents](https://docs.langchain.com/oss/python/langchain/agents) 和 [LangChain — Structured Output](https://docs.langchain.com/oss/python/langchain/structured-output)。

`create_agent()` 适合构建通用工具调用型 Agent。如果需要自行定义复杂的节点、条件分支、执行路径和状态更新逻辑，则适合直接使用 LangGraph。

### 7.2 Middleware：Agent 中间件

Middleware（中间件）用于在 Agent 执行过程中的特定阶段插入自定义逻辑，从而对 Agent 的运行行为进行控制和扩展。

它类似于 Web 后端框架中的中间件思想，但主要作用于 Agent 的执行生命周期。

![Middleware 的主要介入位置](assets/05-langchain/07-middleware-hooks.svg)

*图 7：Middleware 的主要介入位置。模型和工具执行阶段可能循环多次，并非固定执行一次。*

LangChain 提供多种内置 Middleware。

| 中间件 | 主要作用 |
|---|---|
| `SummarizationMiddleware` | 对较长的消息历史进行摘要 |
| `HumanInTheLoopMiddleware` | 对指定工具操作引入人工审核 |
| `ModelRetryMiddleware` | 模型调用失败后的重试 |
| `ToolRetryMiddleware` | 工具调用失败后的重试 |
| `ModelFallbackMiddleware` | 模型调用失败时切换备用模型 |
| `ModelCallLimitMiddleware` | 限制模型调用次数 |
| `ToolCallLimitMiddleware` | 限制工具调用次数 |

例如，为 Agent 设置单次运行的模型调用次数限制：

```python
from langchain.agents.middleware import (
    ModelCallLimitMiddleware
)

agent = create_agent(
    model=model,
    tools=[get_device_temperature],
    middleware=[
        ModelCallLimitMiddleware(
            run_limit=10
        )
    ],
)
```

开发者也可以实现自定义 Middleware，用于动态选择工具、调整系统提示词、检查业务权限或处理模型调用异常。参见 [LangChain — Middleware](https://docs.langchain.com/oss/python/langchain/middleware/overview)。

Middleware 是构建 Agent Harness（智能体运行支撑体系）的重要实现手段，但它并不能替代完整的身份认证、权限管理、沙箱隔离和业务安全机制。

## 8. Callback、运行配置与流式输出

### 8.1 Callback：回调机制

Callback（回调）用于响应 LangChain 组件执行过程中的生命周期事件，主要服务于日志记录、运行监控、性能统计和问题定位。

LangChain 提供 `BaseCallbackHandler`，允许开发者实现自定义事件处理逻辑。

常见回调事件包括：

| 回调方法 | 触发时机 |
|---|---|
| `on_chat_model_start()` | 对话模型开始调用 |
| `on_llm_end()` | 模型调用完成 |
| `on_llm_error()` | 模型调用异常 |
| `on_llm_new_token()` | 支持相应回调的模型生成流式内容 |
| `on_tool_start()` | 工具开始执行 |
| `on_tool_end()` | 工具执行完成 |
| `on_retriever_start()` | 检索开始 |
| `on_retriever_end()` | 检索完成 |
| `on_chain_end()` | 组合流程执行完成 |

例如，定义一个简单的工具执行监控回调：

```python
from langchain_core.callbacks import (
    BaseCallbackHandler
)

class LoggingHandler(BaseCallbackHandler):

    def on_tool_start(
        self, serialized, input_str, **kwargs
    ):
        print("工具开始执行")

    def on_tool_end(self, output, **kwargs):
        print("工具执行完成")
```

Callback 与 Middleware 都可以介入组件执行过程，但其设计目的不同。

| 对比维度 | Callback | Middleware |
|---|---|---|
| 主要目的 | 观察与记录执行过程 | 控制与扩展 Agent 行为 |
| 作用范围 | 模型、工具、检索器及组合流程等 | Agent 运行过程 |
| 是否用于修改执行逻辑 | 通常不用于业务流程控制 | 可以 |
| 典型应用 | 日志、监控、Tracing | 动态工具、重试、审核、调用限制 |

工程上，应优先使用 Callback 进行观测，使用 Middleware 实现 Agent 行为控制。参见 [LangChain — BaseCallbackHandler](https://reference.langchain.com/python/langchain-core/callbacks/base/BaseCallbackHandler)。

### 8.2 RunnableConfig：运行配置

`RunnableConfig` 是 Runnable 执行时使用的配置结构，用于向组件传递运行参数和追踪信息。

```python
result = agent.invoke(
    {
        "messages": [
            {
                "role": "user",
                "content": "查询设备 M001 的温度",
            }
        ]
    },
    config={
        "callbacks": [LoggingHandler()],
        "tags": ["industrial-agent"],
        "metadata": {
            "request_id": "req-001"
        },
    },
)
```

常用配置包括：

| 配置项 | 作用 |
|---|---|
| `callbacks` | 注册回调处理器 |
| `tags` | 设置追踪标签 |
| `metadata` | 附加运行元数据 |
| `run_name` | 设置运行名称 |
| `max_concurrency` | 控制相关执行操作的并发数量 |
| `recursion_limit` | 限制适用组件的递归或图执行深度 |
| `configurable` | 传递组件支持的可配置参数 |

应区分 Runnable 的业务输入和运行配置。业务输入决定组件需要处理什么，运行配置则用于控制或记录组件如何运行。

### 8.3 Streaming：流式执行

LangChain 支持模型级流式输出和 Agent 级流式输出。

模型级流式输出主要用于逐步获取模型生成的内容：

```python
for chunk in model.stream("介绍工业 AI Agent"):
    print(chunk.content, end="")
```

Agent 级流式输出还可以反映工具调用、状态更新和其他执行事件。

常见的 `stream_mode` 包括：

| 模式 | 主要输出 |
|---|---|
| `messages` | 模型生成的消息片段及相关元数据 |
| `updates` | Agent 执行过程中的状态更新 |
| `custom` | 开发者主动发送的自定义进度信息 |

例如：

```python
for update in agent.stream(
    {
        "messages": [
            {
                "role": "user",
                "content": "查询设备 M001 的温度",
            }
        ]
    },
    stream_mode="updates",
):
    print(update)
```

当前官方文档还推荐新应用关注 Event Streaming（事件流）接口。对于支持相应协议的模型和 Agent，可以通过 `stream_events()`、`astream_events()` 的 v3 协议，按消息、状态值、工具调用等不同视图消费执行事件。

相比单纯输出文本，Agent 事件流更适合构建包含工具执行状态、任务进度和中间结果的 AI 产品界面。参见 [LangChain — Streaming](https://docs.langchain.com/oss/python/langchain/streaming)。

需要注意，LangChain 的 Streaming 是 Python 应用内部的流式执行机制，并不是 HTTP 通信协议。FastAPI 后端仍需要将内部事件转换为适合前端消费的 SSE 或 WebSocket 消息。

相关内容参见 [BE-11《流式响应与实时通信》](../03-backend/11-streaming-apis.md) 和 [FE-08《AI 产品交互与流式界面》](../04-frontend/08-ai-product-ui.md)。

## 9. LangChain 在 AI 全栈开发中的应用

### 9.1 在全栈系统中的位置

LangChain 通常位于后端的 AI 应用服务层，而不是直接承担 Web 服务、用户认证或数据存储等职责。

![LangChain 在 AI 全栈系统中的位置](assets/05-langchain/08-fullstack-architecture.svg)

*图 8：LangChain 在 AI 全栈系统中的位置*

在实际项目中，可以将模型初始化、提示词模板、工具注册、知识检索和 Agent 构建分别封装为后端服务组件。

FastAPI 负责接收用户请求和验证权限，LangChain 负责 AI 组件调用与 Agent 构建，数据库和其他业务系统则负责数据存储及实际业务操作。

### 9.2 技术选型

并非所有 AI 应用都需要使用 LangChain。

| 应用场景 | 建议方案 |
|---|---|
| 简单的单次模型调用 | 原生模型 SDK |
| 多供应商模型统一接入 | LangChain Model |
| 固定步骤的文本处理流程 | 普通 Python 或 LCEL |
| 企业知识库问答 | LangChain 检索组件与 Runnable |
| 通用工具调用型 Agent | LangChain `create_agent()` |
| 复杂分支、循环与状态恢复 | LangGraph |
| Agent 执行追踪与评测 | LangSmith 或其他可观测性工具 |

对于 AI 全栈开发工程师，既要掌握 LangChain，也需要具备脱离框架、直接使用模型 SDK 实现功能的能力。

如果一个业务需求只需要调用一次模型，不必为了使用 LangChain 而增加额外的抽象层。如果系统涉及多个模型、工具、检索组件和执行流程，LangChain 的统一抽象则更容易体现其价值。

### 9.3 常见工程问题

| 常见问题 | 处理思路 |
|---|---|
| 更换模型后部分功能失效 | 检查模型能力及供应商接口差异 |
| 模型返回工具请求但未执行 | 区分 `bind_tools()` 与 Agent 执行循环 |
| LCEL 组件之间的数据类型不匹配 | 检查各组件的输入输出契约 |
| 模型返回内容无法解析 | 使用合适的结构化输出机制并进行验证 |
| RAG 检索结果不准确 | 检查文档、Embedding、索引及检索策略 |
| Agent 反复调用工具 | 设置调用限制、终止条件和运行约束 |
| 多轮对话无法保留历史 | 配置历史消息管理或检查点存储 |
| 后端无法实时返回 Agent 状态 | 正确消费流式事件并转换为前端事件 |
| 执行过程难以定位问题 | 使用 Callback、Tracing 和结构化日志 |
| 敏感数据进入执行追踪 | 对日志及追踪数据进行脱敏和访问控制 |

LangChain 能够降低 AI 应用的开发复杂度，但不能自动保证模型输出正确、工具执行安全、业务数据一致或系统稳定。应用程序仍然需要承担这些工程责任。

## 10. 知识自检

面向 AI 全栈开发岗位，完成本篇学习后，应能够解释以下问题，并阅读相关的 Python 框架代码。

| 自检问题 | 核心知识 |
|---|---|
| LangChain 解决了什么问题？ | 标准化、组件化、可组合性 |
| LangChain、LangGraph 与 LangSmith 有什么区别？ | 组件抽象、运行编排、可观测性 |
| `langchain` 与 `langchain-core` 有什么区别？ | 高层框架与基础抽象 |
| Message 与 Document 有什么区别？ | 模型上下文与知识数据 |
| `bind_tools()` 是否会自动执行工具？ | 工具绑定与执行分离 |
| Retriever 与 Vector Store 有什么区别？ | 检索抽象与向量存储 |
| Runnable 的核心作用是什么？ | 统一执行协议 |
| LCEL 中的 `\|` 运算符有什么作用？ | 顺序组合与数据传递 |
| RunnableParallel 如何组织多个组件？ | 同一输入的并行分发 |
| `create_agent()` 与普通模型调用有什么区别？ | Agent 执行循环 |
| Callback 与 Middleware 有什么区别？ | 执行观测与行为控制 |
| LangChain Streaming 与 SSE 有什么区别？ | 内部执行事件与网络传输 |
| 什么时候应该直接使用 LangGraph？ | 复杂有状态工作流编排 |
| 什么时候不需要使用 LangChain？ | 简单应用与框架复杂度取舍 |

## 参考资料

| 官方资料 | 主要内容 |
|---|---|
| [LangChain — PyPI](https://pypi.org/project/langchain/) | 正式版本与 Python 依赖要求 |
| [LangChain — Overview](https://docs.langchain.com/oss/python/langchain/overview) | 框架定位与生态架构 |
| [LangChain — Models](https://docs.langchain.com/oss/python/langchain/models) | 模型抽象与调用接口 |
| [LangChain — Messages](https://docs.langchain.com/oss/python/langchain/messages) | 消息类型与数据结构 |
| [LangChain — Tools](https://docs.langchain.com/oss/python/langchain/tools) | 工具定义及运行时上下文 |
| [LangChain — Structured Output](https://docs.langchain.com/oss/python/langchain/structured-output) | Agent 结构化输出 |
| [LangChain — Embedding Integrations](https://docs.langchain.com/oss/python/integrations/embeddings) | Embedding 模型接口 |
| [LangChain — Vector Store Integrations](https://docs.langchain.com/oss/python/integrations/vectorstores) | 向量存储与检索集成 |
| [LangChain — Runnable API Reference](https://reference.langchain.com/python/langchain-core/runnables/base/Runnable) | Runnable 与组件组合 |
| [LangChain — BaseRetriever](https://reference.langchain.com/python/langchain-core/retrievers/BaseRetriever) | 检索器抽象 |
| [LangChain — Agents](https://docs.langchain.com/oss/python/langchain/agents) | Agent 构建与执行 |
| [LangChain — Middleware](https://docs.langchain.com/oss/python/langchain/middleware/overview) | Agent 中间件 |
| [LangChain — Streaming](https://docs.langchain.com/oss/python/langchain/streaming) | 流式执行与事件输出 |
| [LangChain — BaseCallbackHandler](https://reference.langchain.com/python/langchain-core/callbacks/base/BaseCallbackHandler) | 回调接口 |
| [LangChain — GitHub](https://github.com/langchain-ai/langchain) | 官方源代码 |
