---
read_date: null
is_read: false
mastery: null
---

# AI 产品交互与流式界面

- **教程 ID：** FE-08
- **所属模块：** 05-frontend（前端开发）
- **学习优先级：** P0（核心）
- **前置知识：** [FE-06《前端应用组织与状态管理》](06-frontend-application.md)、[BE-11《流式响应与实时通信》](../03-backend/11-streaming-apis.md)
- **技术路线：** React + TypeScript + Fetch Streaming + SSE + Markdown
- **适用范围：** AI 全栈开发、大模型应用开发、RAG 知识库、Agent 应用及 AI Copilot 产品
- **参考依据：** MDN Web Docs、React 19.2 官方文档及相关开源库文档，查阅日期为 2026-12-01。
- **最后更新日期：** 2026-12-01

## 1. 学习目标与适用范围

AI 产品的前端与传统 Web 应用存在一定区别。传统应用通常通过表单、列表、按钮和数据看板完成业务交互，而 AI 产品还需要处理持续生成的内容、不确定的执行时间、多模态输入、知识来源以及智能体的动态执行过程。

例如，ChatGPT 风格的对话应用不仅需要显示用户输入和模型回答，还需要支持逐步输出、停止生成、重新生成、文件上传、Markdown 渲染和历史会话管理。更复杂的 RAG 与 Agent 应用还需要展示知识引用、工具调用结果、任务进度及人工审批界面。

这些功能的核心并不是页面样式，而是**如何将异步产生的 AI 业务事件转化为正确、连续、可靠的用户界面**。

| 学习内容 | 掌握要求 |
|---|---|
| AI 对话界面与消息结构 | 熟练掌握 |
| 流式响应消费与增量渲染 | 熟练掌握 |
| 消息生命周期与状态管理 | 熟练掌握 |
| 停止生成、重新生成与断线恢复 | 重点掌握 |
| Markdown 与代码块渲染 | 熟练使用 |
| 文件上传与附件管理 | 熟练使用 |
| RAG 引用溯源展示 | 重点掌握 |
| Agent 工具调用与任务状态展示 | 重点掌握 |
| 生成式 UI | 理解概念与实现思路 |
| 流式界面性能与安全 | 掌握常见问题及解决方法 |

本篇聚焦 AI 产品的前端交互与实现机制。HTTP、SSE 和 WebSocket 的协议原理见 [CS-04《Web 通信协议》](../01-foundations/04-web-protocols.md)，服务端流式传输机制见 [BE-11《流式响应与实时通信》](../03-backend/11-streaming-apis.md)，不再重复介绍相关底层原理。

## 2. AI 产品的交互特点与界面组成

### 2.1 传统 Web 应用与 AI 应用的区别

| 对比维度 | 传统 Web 应用 | AI 应用 |
|---|---|---|
| 用户输入 | 表单、按钮、结构化参数 | 自然语言、图片、文件、结构化参数 |
| 响应形式 | 通常为完整的结构化数据 | 文本增量、结构化数据、工具事件等 |
| 执行过程 | 通常相对明确 | 可能涉及检索、规划、多次模型调用 |
| 执行时间 | 通常相对可预测 | 可能持续数秒至数分钟或更久 |
| 输出内容 | 预先定义的数据与页面结构 | 动态生成的文本、图表、报告等 |
| 结果确定性 | 通常遵循确定的业务逻辑 | 模型输出具有不确定性 |
| 过程反馈 | 加载动画、进度条 | 流式文本、执行步骤、工具状态 |
| 用户控制 | 提交、编辑、删除 | 停止生成、重新生成、审批、继续执行 |

AI 应用仍然建立在传统 Web 开发基础之上，并没有形成一套完全独立的前端技术体系。其特殊之处主要在于交互流程、数据结构、流式状态以及生成内容的呈现方式。

### 2.2 AI 对话界面的基本组成

一个典型的 AI 对话界面可以划分为会话导航、消息列表、消息输入区和辅助交互区域。

![典型 AI 对话界面的功能组成示意](assets/08-ai-product-ui/01-chat-interface.svg)

*图 1　典型 AI 对话界面的功能组成示意*

在 React 应用中，可以将其拆分为以下组件。

```text
ChatPage
├── ConversationSidebar    会话导航与历史记录
├── MessageList            消息列表
│   ├── UserMessage        用户消息
│   └── AssistantMessage   AI 助手消息
│       ├── MarkdownContent
│       ├── CitationList
│       └── ToolExecutionPanel
├── ChatComposer           消息输入区
│   ├── AttachmentPicker
│   └── SendButton
└── GenerationControls     停止、重试等操作
```

组件拆分应围绕业务职责，而不是将所有输入、请求、状态和渲染逻辑集中在一个大型 `ChatPage` 组件中。

对于复杂应用，可以进一步通过自定义 Hook 封装流式连接和消息更新逻辑，让 UI 组件主要负责展示与用户操作。

## 3. 聊天消息的数据结构

### 3.1 会话、消息与运行

AI 对话应用通常包含三个核心业务对象。

| 对象 | 英文名称 | 主要职责 |
|---|---|---|
| 会话 | Conversation | 组织多轮对话及历史记录 |
| 消息 | Message | 保存用户输入或 AI 输出 |
| 运行 | Run | 表示一次模型生成或 Agent 执行过程 |

三者之间的关系可以表示为：

```text
Conversation
├── Message 1：用户问题
├── Message 2：AI 回答
├── Message 3：用户追问
└── Message 4：AI 回答
        ↑
      Run 2
      ├── 知识检索
      ├── 工具调用
      └── 文本生成
```

一次运行可能涉及多次模型调用、多个工具以及多条输出消息。将运行与消息分开建模，有利于实现任务取消、重新生成、进度展示和异常恢复。

### 3.2 基本消息结构

简单的聊天应用可以采用以下 TypeScript 数据结构：

```typescript
interface Message {
  id: string;
  conversationId: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  status: MessageStatus;
}

type MessageStatus =
  | "pending"
  | "streaming"
  | "completed"
  | "failed"
  | "cancelled"
  | "interrupted";
```

其中，`role` 决定消息的业务角色及展示方式，`content` 保存消息内容，`status` 表示消息的当前呈现状态。

模型 API 中还可能存在 `system`、`developer`、`tool` 等消息角色，但这些角色不一定需要直接展示给用户。

**前端消息结构与模型 API 消息结构不必完全一致。** 前端更关注用户交互、内容展示和消息生命周期，模型 API 则更关注模型输入上下文及工具调用协议。

### 3.3 多类型消息内容

对于支持多模态、RAG 和 Agent 的 AI 产品，仅使用一个字符串保存消息内容通常不够。

一种更具扩展性的方式是使用内容块（Content Part），将消息组织为不同类型的内容。

```typescript
type ContentPart =
  | { type: "text"; text: string }
  | { type: "image"; fileId: string }
  | { type: "file"; fileId: string; name: string }
  | { type: "citation"; sourceId: string }
  | { type: "tool"; toolCallId: string }
  | { type: "artifact"; artifactId: string };

interface Message {
  id: string;
  conversationId: string;
  role: "user" | "assistant";
  parts: ContentPart[];
  status: MessageStatus;
  createdAt: string;
}
```

![由不同类型内容块组成的 AI 消息](assets/08-ai-product-ui/02-message-content-parts.svg)

*图 2　由不同类型内容块组成的 AI 消息*

React 可以根据内容块的 `type` 选择对应的组件进行渲染。

这种设计可以支持更加复杂的交互，例如在同一条 AI 消息中展示文本、图表、知识引用、工具执行记录和下载文件，而不需要将所有内容强行转换为 Markdown 字符串。

简单聊天产品使用字符串结构即可；复杂 AI 产品则更适合采用内容块结构。

### 3.4 消息标识与状态归属

在实际开发中，需要特别注意以下标识。

| 标识 | 用途 |
|---|---|
| `conversation_id` | 定位所属会话 |
| `message_id` | 定位需要更新的消息 |
| `run_id` | 定位当前业务运行 |
| `tool_call_id` | 定位具体工具调用 |
| `seq` | 确定事件顺序和恢复位置 |
| `request_id` | 请求追踪及故障分析 |

不能简单地使用消息数组的最后一个元素作为所有流式内容的更新目标，否则在切换会话、并行任务或重新生成时容易出现消息错乱。

对于消息状态，应区分正在生成的临时内容与后端已经持久化的正式记录。生成结束后，根据服务端最终结果同步历史消息，具体状态管理原则见 [FE-06《前端应用组织与状态管理》](06-frontend-application.md)。

## 4. 流式界面的基本原理

### 4.1 什么是流式界面

流式界面（Streaming UI）是指在后端数据尚未全部生成时，前端持续接收已经产生的数据，并逐步更新用户界面。

![普通响应与流式响应对比](assets/08-ai-product-ui/03-streaming-response-comparison.svg)

*图 3　两种响应方式的用户感知差异*

流式输出主要降低用户感知的等待时间，并不必然减少模型生成完整答案所需要的时间。

此外，需要区分真实流式输出与打字机动画。打字机动画可以在收到完整文本后逐字显示，而真实流式输出是在后端生成内容的过程中就开始传输和展示数据。

### 4.2 从后端事件到前端界面

一个完整的流式输出过程包含以下几个环节：

![AI 流式界面的端到端数据处理过程](assets/08-ai-product-ui/04-streaming-ui-pipeline.svg)

*图 4　AI 流式界面的端到端数据处理过程*

前端在这一过程中主要承担三项职责：消费流式数据、更新业务状态、渲染对应的界面。

需要特别注意，模型 Token、网络数据块、完整业务事件和 React 界面更新是四个不同层次的概念。

| 层次 | 数据单位 |
|---|---|
| 模型层 | Token、文本增量 |
| 网络层 | 字节数据块 |
| 应用层 | 完整业务事件 |
| 界面层 | 一次或多次状态更新 |

一个网络数据块可能包含多个完整事件，也可能只包含一个事件的一部分。因此不能直接将每次网络读取结果视为一个完整 JSON 对象。

### 4.3 前端流式通信方式的选择

| 通信方式 | 前端接口 | 适用场景 |
|---|---|---|
| 普通 HTTP 请求 | `fetch()` | 会话查询、文件上传、配置管理 |
| HTTP Streaming | `fetch()` + `ReadableStream` | 文本或其他数据的增量读取 |
| SSE | `EventSource` 或 Fetch + SSE 解析器 | AI 对话、Agent 事件订阅 |
| WebSocket | `WebSocket` | 实时语音、持续双向通信 |
| HTTP 轮询 | 定期调用 `fetch()` | 简单后台任务状态查询 |

对于普通 AI 对话，推荐使用 Fetch 发起 POST 请求，并通过 SSE 格式接收后端业务事件。

对于已经创建、需要持续订阅的 Agent 任务，也可以采用原生 `EventSource`。

注意：Fetch Streaming 是浏览器读取流式响应的方式，SSE 是一种事件传输格式。两者并不是互相排斥的技术。

## 5. 流式事件的消费与解析

### 5.1 从文本流到业务事件流

如果 AI 后端只返回文本片段，前端只能实现简单的文字追加。

而复杂的 AI 产品需要区分文本生成、知识检索、工具执行、人工审批以及运行结束等不同事件。

沿用 BE-11 中的事件契约，可以定义如下事件类型。

| 事件类型 | 前端处理方式 |
|---|---|
| `run.started` | 将运行标记为已开始 |
| `message.delta` | 向目标消息追加内容 |
| `retrieval.completed` | 更新检索状态及可展示来源 |
| `tool.started` | 创建工具执行卡片 |
| `tool.progress` | 更新工具执行进度 |
| `tool.completed` | 展示工具执行结果或状态 |
| `approval.required` | 显示人工审批界面 |
| `run.completed` | 结束生成并同步最终结果 |
| `run.failed` | 展示运行失败信息 |
| `run.cancelled` | 标记运行已取消 |

这些事件名称属于应用层约定，并不是 SSE 或某个模型供应商规定的通用事件名称。

例如，后端发送如下 SSE 事件：

```text
id: 12
event: message.delta
data: {"v":1,"run_id":"run-001","seq":12,"type":"message.delta","payload":{"message_id":"msg-001","text":"建议检查轴承。"}}

```

前端解析事件后，可以根据 `type` 确定处理逻辑，根据 `run_id` 和 `message_id` 确定更新目标，根据 `seq` 确定事件的处理顺序。

### 5.2 使用 TypeScript 描述事件

TypeScript 的可辨识联合类型非常适合描述不同类型的流式事件。

```typescript
interface EventBase {
  v: 1;
  run_id: string;
  seq: number;
}

type StreamEvent =
  | (EventBase & {
      type: "message.delta";
      payload: {
        message_id: string;
        text: string;
      };
    })
  | (EventBase & {
      type: "run.completed";
      payload: Record<string, unknown>;
    })
  | (EventBase & {
      type: "run.failed";
      payload: {
        code: string;
        retryable: boolean;
      };
    })
  | (EventBase & {
      type: "run.cancelled";
      payload: Record<string, unknown>;
    });
```

上述代码仅列举部分事件。实际应用可以继续增加检索、引用、工具和审批事件。

TypeScript 类型不会在运行时自动验证网络数据。因此，收到 JSON 后仍需要检查事件版本、事件类型、必要字段及数据类型。复杂应用可以使用 Zod 等运行时验证库。

相关类型系统知识见 [FE-03《TypeScript 类型系统》](03-typescript.md)。

### 5.3 使用 Fetch 消费 SSE

Fetch Streaming 的关键是通过 `response.body` 逐步读取响应，而不是调用 `response.json()` 等待完整响应。

实际的 SSE 消费需要经过以下处理：

```text
原始字节数据块
       ↓
UTF-8 增量解码
       ↓
SSE 事件边界解析
       ↓
JSON 数据解析
       ↓
运行时数据验证
       ↓
业务事件处理
```

其中，UTF-8 增量解码负责处理跨数据块的多字节字符；SSE 解析负责处理跨数据块的事件、多个 `data` 字段、注释和不同换行格式。参见 [MDN — Using readable streams](https://developer.mozilla.org/en-US/docs/Web/API/Streams_API/Using_readable_streams)、[MDN — TextDecoderStream](https://developer.mozilla.org/en-US/docs/Web/API/TextDecoderStream) 和 [WHATWG — Server-sent events](https://html.spec.whatwg.org/multipage/server-sent-events.html)。

推荐使用成熟的 SSE 解析库，例如 `eventsource-parser`，而不是自行编写不完整的解析器。

下面是一个简化的 Fetch + SSE 消费示例，采用 `eventsource-parser` 3.x 系列文档所描述的流式接口。

```typescript
import { EventSourceParserStream }
  from "eventsource-parser/stream";

async function consumeChat(
  prompt: string,
  signal: AbortSignal,
  onEvent: (data: unknown) => boolean
) {
  const response = await fetch("/api/chat/stream", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
    },
    body: JSON.stringify({ prompt }),
    signal,
  });

  if (!response.ok || !response.body) {
    throw new Error(`HTTP ${response.status}`);
  }

  const contentType = response.headers
    .get("Content-Type")
    ?.split(";")[0].trim().toLowerCase();

  if (contentType !== "text/event-stream") {
    throw new Error("Unexpected content type");
  }

  const reader = response.body
    .pipeThrough(new TextDecoderStream())
    .pipeThrough(new EventSourceParserStream())
    .getReader();

  try {
    while (true) {
      const { value, done } = await reader.read();

      if (done) {
        throw new Error("Stream ended without terminal event");
      }

      // onEvent 负责验证并处理业务事件，
      // 确认运行进入终态后返回 true。
      const terminal = onEvent(JSON.parse(value.data));

      if (terminal) return;
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
```

该示例展示的是传输消费层，不包含完整的 React 组件、认证、业务验证和重连实现；接口路径也是示意性的。实际使用的解析接口参见 [eventsource-parser 官方文档](https://github.com/rexxars/eventsource-parser)。

其中，`TextDecoderStream` 与 `EventSourceParserStream` 分别负责字符解码和事件解析，而 `onEvent` 负责应用层逻辑。

如果后端同时通过 SSE 的 `event` 字段和 JSON 的 `type` 字段表示业务类型，还应根据接口契约检查两者是否一致。

**常见错误：**

```typescript
// 错误示例：假设每次读取都是完整 JSON
const { value } = await reader.read();

const event = JSON.parse(
  new TextDecoder().decode(value)
);
```

这种写法无法正确处理跨数据块的 JSON、中文字符和 SSE 事件边界。

### 5.4 使用 EventSource 消费 SSE

对于通过 GET 请求订阅既有任务的场景，可以直接使用原生 EventSource。

```typescript
const source = new EventSource(
  "/api/runs/run-001/events"
);

source.addEventListener("message.delta", (event) => {
  const data = JSON.parse(event.data);
  // 验证事件并更新对应消息
});

source.addEventListener("run.completed", () => {
  source.close();
});

source.addEventListener("run.failed", () => {
  source.close();
});

source.addEventListener("run.cancelled", () => {
  source.close();
});
```

EventSource 会自动处理 SSE 格式，并在符合条件时尝试重新连接。但原生 EventSource 不能自由设置 POST 请求体和自定义 Authorization 首部。参见 [MDN — Using server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events)。

因此，可以采用两种常见的接口组织方式：

| 方式 | 接口组织 |
|---|---|
| 请求绑定式生成 | POST 提交问题，同时接收流式响应 |
| 独立运行式生成 | POST 创建运行，再通过 GET 订阅运行事件 |

前者适合简单 AI 问答，后者更适合需要持久化、恢复和审计的 Agent 任务。

## 6. React 流式消息更新与状态管理

### 6.1 增量更新

当收到 `message.delta` 事件时，前端需要将新增内容追加到对应消息中。

```typescript
function appendDelta(
  messageId: string,
  delta: string
) {
  setMessages(previous =>
    previous.map(message =>
      message.id === messageId
        ? {
            ...message,
            content: message.content + delta,
          }
        : message
    )
  );
}
```

该示例基于字符串消息结构。采用内容块结构时，应更新目标文本块，而不是整个消息对象的字符串字段。

这里使用 React 函数式状态更新，是为了避免异步回调读取过期的状态快照。

例如，以下代码在连续收到多个事件时可能出现内容丢失：

```typescript
// 可能读取到过期状态
setContent(content + delta);
```

更合理的写法是：

```typescript
setContent(previous => previous + delta);
```

相关原理见 [FE-05《React 核心机制》](05-react.md)。

### 6.2 生成过程中的状态转换

AI 应用不能仅依赖一个 `isLoading` 布尔变量描述全部状态。

需要区分后端运行状态、网络连接状态以及前端消息呈现状态。

![AI 生成过程中的主要业务状态与转换](assets/08-ai-product-ui/05-generation-state-transitions.svg)

*图 5　AI 生成过程中的主要业务状态与转换*

实际业务状态可以根据产品需求进一步简化或扩展。

| 状态 | 界面表现 |
|---|---|
| 提交中 | 防止重复提交，显示请求反馈 |
| 运行中，尚无文本 | 显示正在检索、处理等真实阶段 |
| 流式生成中 | 持续更新内容，显示停止按钮 |
| 等待审批 | 显示待确认操作及风险 |
| 正在取消 | 等待后端确认取消结果 |
| 已完成 | 展示最终内容及后续操作 |
| 已失败 | 保留已有内容，提示失败原因 |
| 网络中断 | 提示连接异常，尝试同步运行状态 |

其中，网络中断可能发生在运行期间的任何阶段，但不意味着业务运行已经失败或取消。

### 6.3 使用 Reducer 管理事件驱动状态

简单的 AI 聊天应用可以使用 `useState`。当事件类型和状态转换逐渐增多时，`useReducer` 通常更加适合。

Reducer 的基本思想是：

$$
S_{t+1}=\operatorname{Reducer}(S_t,E_t)
$$

其中：

- $S_t$ 表示当前界面状态。
- $E_t$ 表示新接收到的业务事件。
- $S_{t+1}$ 表示应用事件后的新状态。

例如：

```typescript
const [state, dispatch] = useReducer(
  chatReducer,
  initialState
);

// 接收到合法业务事件
dispatch(event);
```

`chatReducer` 统一处理文本追加、工具更新、运行终止等业务逻辑，并保持纯函数特性。网络请求、取消连接、重连和持久化操作不应直接放在 Reducer 内部。参见 [React — useReducer](https://react.dev/reference/react/useReducer)。

对于中小型应用，React 状态、自定义 Hook 和 Reducer 通常已经足够。需要跨页面管理多个运行时，再考虑 Zustand 等共享状态管理方案。

## 7. Markdown 与富文本渲染

### 7.1 为什么 AI 应用普遍使用 Markdown

大模型输出的内容经常包含标题、列表、代码、表格、数学公式和链接。

如果直接使用普通文本展示，这些结构无法得到良好的视觉表达。因此，Markdown 成为 AI 对话产品常用的内容格式。

| 渲染功能 | 常用技术 |
|---|---|
| Markdown 基础渲染 | react-markdown |
| 表格、任务列表、删除线 | remark-gfm |
| 数学公式 | remark-math + rehype-katex |
| 代码语法高亮 | rehype-highlight、Shiki 等 |
| 自定义内容组件 | React Components |

React 中的基础示例：

```tsx
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

function MarkdownContent({
  content,
}: {
  content: string;
}) {
  return (
    <Markdown remarkPlugins={[remarkGfm]}>
      {content}
    </Markdown>
  );
}
```

`react-markdown` 支持将 Markdown 转换为 React 元素，并通过插件及自定义组件扩展渲染能力。参见 [react-markdown 官方文档](https://github.com/remarkjs/react-markdown)。

### 7.2 流式 Markdown 的特殊问题

普通 Markdown 渲染通常处理一段完整字符串，而 AI 流式生成过程中，Markdown 内容可能处于不完整状态。

例如，模型准备生成一个 Python 代码块时，前端可能先收到：

````text
```python
def predict(x):
````

随后收到：

````text
    return x * 2
```
````

如果界面每收到一个文本片段就重新解析全部 Markdown，可能出现代码块尚未闭合、表格反复变化、公式闪烁等问题。

常见处理策略包括：

| 方案 | 特点 |
|---|---|
| 对累计文本持续重新解析 | 实现简单，适合较短回答 |
| 限制 Markdown 渲染频率 | 减少高频解析与重绘 |
| 对已完成内容块进行缓存 | 降低重复渲染开销 |
| 使用面向流式输出的渲染器 | 改善不完整语法的展示效果 |
| 生成完成后进行最终渲染 | 确保完整内容得到一致呈现 |

普通 AI 应用首先掌握前两种方式即可，没有必要从零实现增量 Markdown 语法解析器。

### 7.3 代码块与交互增强

AI Coding 产品通常需要在 Markdown 代码块基础上增加语言标识、复制按钮、语法高亮等功能。

![具有语言标识、语法高亮和复制功能的代码块示意](assets/08-ai-product-ui/06-code-block-ui.svg)

*图 6　具有语言标识、语法高亮和复制功能的代码块示意*

代码块可以通过 Markdown 渲染器提供的自定义组件机制进行替换。

代码展示与代码执行属于不同功能。模型生成的代码默认只能作为文本展示，不应自动在用户浏览器或后端环境中执行。

### 7.4 Markdown 渲染安全

AI 模型生成的文本、网页检索结果和用户上传文档都应视为不可信输入。

尤其不能为了实现富文本效果，就直接将模型返回的任意 HTML 插入页面。

```tsx
// 不应直接使用未经安全处理的模型输出
<div dangerouslySetInnerHTML={{ __html: content }} />
```

安全设计应包括限制原始 HTML、过滤危险 URL、选择可信插件，以及必要时对 HTML 执行安全净化（Sanitization）。

`react-markdown` 的默认行为具有安全设计，但不安全的插件、自定义组件和 URL 转换逻辑仍可能引入 XSS 风险。参见 [react-markdown — Security](https://github.com/remarkjs/react-markdown#security)。

完整的 Web 安全机制由 [EN-03《Web 与应用安全》](../08-engineering/03-application-security.md)负责。

## 8. 停止生成、重新生成与断线恢复

### 8.1 停止生成

浏览器可以通过 `AbortController` 取消 Fetch 请求及响应体读取。

```typescript
const controller = new AbortController();

await consumeChat(
  prompt,
  controller.signal,
  handleEvent
);

// 在独立的停止按钮事件中执行
controller.abort();
```

在 React 中，可以通过 `useRef` 保存当前运行对应的 `AbortController`，以便用户主动停止。

但需要区分三个不同层次的操作。

| 操作 | 实际含义 |
|---|---|
| 停止界面更新 | 不再将新内容渲染到页面 |
| 关闭流式连接 | 不再消费当前网络响应 |
| 取消业务运行 | 请求后端停止模型生成或 Agent 执行 |

`AbortController` 可以完成客户端网络请求的取消，但并不保证后端任务已经停止。参见 [MDN — AbortController](https://developer.mozilla.org/en-US/docs/Web/API/AbortController)。

对于请求绑定式生成，后端可以根据断连策略停止上游模型调用；对于独立运行式任务，通常需要调用单独的取消接口：

```http
POST /api/runs/run-001/cancel
```

此时，前端应先显示“正在取消”，等待后端返回权威状态或 `run.cancelled` 事件，再将运行标记为已取消。如果任务已经完成，也应接受其真实终态。

已经生成的部分内容可以继续保留，并明确标记为未完整生成。对于已经发生的工具调用和外部写入操作，取消并不意味着自动撤销。

### 8.2 重新生成、继续生成与重试

| 操作 | 含义 |
|---|---|
| 重新生成（Regenerate） | 基于相应对话上下文创建一次新的生成运行 |
| 继续生成（Continue） | 以已有部分回答为基础请求继续输出 |
| 重试（Retry） | 对失败操作按业务策略再次尝试 |
| 重连（Reconnect） | 重新订阅原有运行的事件流 |

重新生成通常具有新的 `run_id`，并可以将不同回答保存为同一用户问题下的多个版本。

而断线重连应尽量连接原来的 `run_id`，避免重复创建模型调用或重复执行工具。

对于存在外部副作用的 Agent 任务，不应该在失败后无条件自动重新执行整个任务。

### 8.3 断线重连与事件恢复

如果客户端在接收到第 3 个事件后断开连接，而后端继续产生第 4 至第 7 个事件，那么重连时应从尚未处理的位置继续获取。

![基于事件游标的断线恢复过程](assets/08-ai-product-ui/07-event-reconnect.svg)

*图 7　基于事件游标的断线恢复过程*

例如，可以通过应用约定的 `after` 参数请求缺失事件：

```http
GET /api/runs/run-001/events?after=3
```

原生 EventSource 也支持基于 SSE 事件 ID 的自动重连机制。

但自动重连并不等于自动恢复业务内容。后端必须具有事件保留和回放能力，前端也必须能够处理重复事件和事件顺序。

在采用按运行连续递增序号的契约时，可以遵循以下处理规则：

| 收到的事件序号 | 处理方式 |
|---|---|
| 小于或等于已处理序号 | 识别为重复或过期事件 |
| 等于已处理序号加一 | 正常应用事件并推进游标 |
| 大于已处理序号加一 | 检查事件缺失，恢复或重新获取快照 |

如果后端只提供临时流式生成，没有保存事件和运行状态，就不能保证断线后恢复原来的输出。

若事件已经超过保留期限，可以重新获取后端的完整状态快照，并从该快照对应的游标继续订阅。

相关服务端设计见 [BE-11《流式响应与实时通信》](../03-backend/11-streaming-apis.md)。

### 8.4 会话切换与请求竞态

假设用户正在会话 A 中生成回答，随后切换至会话 B。如果会话 A 的旧事件继续到达，而前端直接更新当前页面最后一条消息，就可能将 A 的回答显示到 B 中。

解决这一问题的关键是使用稳定的业务标识定位事件所属的运行和消息，而不是根据当前页面位置更新内容。

同时，根据产品设计决定切换会话时是否关闭订阅。如果后台任务允许继续运行，则关闭当前页面的订阅不应被误解为取消任务。

## 9. 文件上传与多模态输入

### 9.1 AI 产品中的文件功能

文件上传在 AI 应用中通常具有以下用途：

| 文件类型 | 应用场景 |
|---|---|
| PDF、Word、TXT | 文档问答、RAG 知识库 |
| PNG、JPEG | 多模态视觉理解 |
| CSV、Excel | 数据分析与报表生成 |
| Python、JSON 等 | 代码理解与辅助开发 |
| 工业数据文件 | 故障诊断、质量分析 |

前端通常通过文件选择框或拖放区域获取文件，并使用 `File`、`FormData` 等浏览器 API 完成上传。

这些 API 的基本用法见 [FE-04《浏览器与 Web API》](04-browser-and-web-api.md)。

### 9.2 文件的完整生命周期

文件上传成功并不意味着文件已经可以用于 AI 问答。

![AI 应用中的文件处理生命周期](assets/08-ai-product-ui/08-file-lifecycle.svg)

*图 8　AI 应用中的文件处理生命周期*

附件可以采用以下状态模型：

```typescript
type AttachmentStatus =
  | "selected"
  | "uploading"
  | "processing"
  | "ready"
  | "failed";
```

例如，用户上传 PDF 后，文件传输可能已经完成，但后端仍在进行文档解析和向量索引。因此，界面应该显示“正在处理”，而不是直接显示“知识库已就绪”。

对于只需要上传并直接使用的图片，则不一定需要经历向量索引阶段。

### 9.3 文件上传进度

普通 Fetch 可以方便地使用 FormData 上传文件，但不提供类似 XHR `upload.progress` 的通用上传进度事件。

如果业务需要显示实际文件上传百分比，可以使用 XMLHttpRequest 或基于其实现的上传库。参见 [MDN — XMLHttpRequest.upload](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest/upload)。

需要区分两类进度。

![上传进度与后端处理进度的区别（模拟界面）](assets/08-ai-product-ui/09-upload-vs-processing.svg)

*图 9　上传进度与后端处理进度的区别（模拟界面）*

上传进度反映已经传输的数据量，处理进度反映后端业务任务的执行情况。后者需要通过轮询、SSE 或其他任务状态接口获取。

如果后端无法准确估计处理百分比，应显示当前处理阶段，而不是虚构一个百分比。

### 9.4 文件引用与安全

通常不需要在每次聊天请求中重复上传同一个文件，而是让后端保存文件并返回 `file_id`，之后通过文件 ID 引用。

例如：

```json
{
  "conversation_id": "conv-001",
  "prompt": "请总结这份设备维修手册",
  "file_ids": ["file-001"]
}
```

文件的实际存储、访问权限和归属关系由后端负责。前端文件类型和大小检查只能改善用户体验，不能作为安全边界。

## 10. RAG 引用与知识来源展示

### 10.1 为什么需要引用溯源

对于 RAG 知识库问答，AI 不仅需要提供答案，还需要让用户了解答案依据了哪些文档和证据。

尤其在企业知识库、科研文献分析和工业设备诊断场景中，来源可追溯性具有重要价值。

一种常见的来源结构为：

```typescript
interface Citation {
  id: string;
  documentId: string;
  chunkId?: string;
  title: string;
  page?: number;
  excerpt?: string;
  url?: string;
}
```

其中，`documentId` 和 `chunkId` 可以用于定位文档及相应的知识片段，`page` 和 `excerpt` 则用于改善引用展示效果。

### 10.2 引用界面的常见形式

![正文引用编号与来源卡片示意（虚构资料）](assets/08-ai-product-ui/10-rag-citation-ui.svg)

*图 10　正文引用编号与来源卡片示意（虚构资料）*

常见的交互形式包括正文中的引用编号、回答底部的来源列表、文档预览以及定位到原文页码或知识片段。

前端需要根据后端提供的稳定来源标识建立引用关系，不能通过临时数组位置或模型自行生成的文档名称随意关联来源。

### 10.3 检索来源与实际引用的区别

在 RAG 应用中，需要区分以下两种内容：

| 类型 | 含义 |
|---|---|
| 检索来源 | 检索系统找到的候选文档或知识片段 |
| 回答引用 | 实际被用于支撑某项回答内容的证据 |

检索系统找到了某篇文档，并不意味着模型回答中的所有结论都得到该文档支持。

因此，界面应根据后端能够提供的真实证据关系进行标注。如果没有句子级引用关系，只能展示检索来源，不能伪造精确引用。

引用的生成、证据选择与正确性验证由 [RAG-05《上下文构建与可信回答》](../06-rag/05-grounded-generation.md)和 [RAG-06《RAG 评测与故障分析》](../06-rag/06-rag-evaluation.md)负责。

## 11. Agent 执行状态与人机协同界面

### 11.1 Agent 与普通聊天的界面区别

普通 LLM 对话主要展示生成文本，而 Agent 可能需要执行多个业务步骤，包括任务规划、知识检索、工具调用、结果验证以及人工审批。

如果整个执行过程只显示“正在生成”，用户可能无法判断任务是在正常运行、等待外部服务，还是已经发生异常。

因此，Agent 应用通常需要展示可公开的任务执行状态。

![Agent 执行中、已完成、执行失败的静态示意](assets/08-ai-product-ui/11-agent-execution-states.svg)

*图 11　Agent 执行状态静态演示（原交互演示的三种状态），不执行真实任务*

这种界面的状态应该来自后端真实的业务事件，而不是前端自行推测 Agent 正在执行哪个步骤。对于动态规划或任务总步数未知的 Agent，也不适合使用虚假的固定进度百分比。

此外，**Agent 执行轨迹不等于模型内部思维链。** 前端通常应展示可公开的任务阶段、工具名称、执行状态和结果摘要，而不应默认展示系统提示词、敏感工具参数或内部推理内容。

### 11.2 工具调用状态展示

工具调用可以设计为独立的状态卡片。

```typescript
interface ToolExecution {
  id: string;
  name: string;
  status:
    | "pending"
    | "running"
    | "completed"
    | "failed"
    | "cancelled";
  summary?: string;
  error?: string;
}
```

当收到 `tool.started` 时创建或更新对应的工具卡片；收到 `tool.progress` 时更新进度；收到 `tool.completed` 时，根据事件载荷中的实际结果确定工具成功或失败状态。

每个工具应通过 `tool_call_id` 单独管理，因为 Agent 可能同时调用多个工具。

某个工具失败也不一定意味着整个 Agent 失败。Agent 可能重试该工具，或者采用其他工具继续执行任务。

### 11.3 Human-in-the-Loop 人工审批界面

人机协同（Human-in-the-Loop，HITL）是指在 AI 自动执行过程中，由人类参与确认、修改或审批关键操作。

例如：

- 发送邮件或业务通知。
- 修改数据库记录。
- 提交采购申请。
- 修改生产计划或设备参数。

前端需要清楚展示待执行操作、作用对象、关键参数和潜在影响，并提供确认或拒绝入口。

![Agent 人工审批界面示意](assets/08-ai-product-ui/12-human-approval-ui.svg)

*图 12　Agent 人工审批界面示意*

实际应用中，前端会将审批决定发送到后端，由后端验证用户权限、审批请求的有效性及对应运行状态，再决定是否恢复执行。

前端隐藏按钮或设置确认弹窗，并不能替代真正的权限控制和运行时安全机制。

HITL 的运行机制与安全约束由 [AG-07《Agent Harness 与人机协同》](../07-agent/07-agent-harness.md)负责。

## 12. 生成式 UI

### 12.1 什么是生成式 UI

生成式 UI（Generative UI）是指 AI 系统根据用户意图和业务数据，动态选择、组织或生成适合当前任务的用户界面。

传统 AI 对话通常返回文本，而生成式 UI 可以返回：

| 用户需求 | 适合的界面 |
|---|---|
| 查询生产设备状态 | 设备状态卡片 |
| 分析历史生产数据 | 折线图或柱状图 |
| 对比多个生产方案 | 对比表格 |
| 收集任务参数 | 表单 |
| 查看 Agent 执行过程 | 任务时间线 |
| 确认高风险操作 | 审批卡片 |

生成式 UI 并不要求模型直接生成 HTML 或 React 代码。更容易控制和维护的方式，是让后端返回经过验证的结构化数据，再由前端选择预定义组件进行渲染。

### 12.2 基于结构化数据的组件映射

例如，后端返回以下结构化内容：

```json
{
  "type": "metric_card",
  "data": {
    "title": "设备综合效率",
    "value": 87.5,
    "unit": "%",
    "description": "当前班次"
  }
}
```

前端根据 `type` 选择对应的 React 组件。

```typescript
const componentRegistry = {
  metric_card: MetricCard,
  line_chart: LineChart,
  data_table: DataTable,
  approval: ApprovalCard,
};
```

数据经过验证后，可以渲染出如下组件。

![基于结构化数据的指标卡片（模拟数据）](assets/08-ai-product-ui/metric-card-ui.svg)

其核心运行过程为：

```text
用户意图
   ↓
LLM / Agent
   ↓
结构化输出
   ↓
后端与前端数据验证
   ↓
组件类型匹配
   ↓
React 组件渲染
```

这种方式具有较好的类型安全性、可控性和可维护性。模型可以决定需要哪类受支持的组件以及提供什么数据，但不能直接获得执行任意代码或业务操作的权限。

对于 AI 全栈开发岗位，理解结构化输出与前端组件映射之间的关系即可，暂时不需要深入研究完整的生成式 UI 框架。

## 13. 流式界面的性能与用户体验

### 13.1 高频渲染问题

模型可能在短时间内持续产生大量文本增量。如果每收到一个事件就更新整个消息列表，并重新解析所有历史消息的 Markdown，可能导致页面卡顿。

常用优化方法包括：

| 优化方法 | 主要作用 |
|---|---|
| 合并相邻文本增量 | 减少状态更新次数 |
| `requestAnimationFrame` | 将待展示内容合并到适当的浏览器渲染时机 |
| 定时批量刷新 | 控制 Markdown 解析频率 |
| 缓存已完成消息 | 避免历史消息重复执行昂贵的渲染逻辑 |
| 消息列表虚拟化 | 降低超长会话的 DOM 数量 |
| 延迟代码高亮 | 减少生成期间的计算开销 |

应首先保证事件的正确处理，再优化界面刷新频率。

可以合并多个连续文本增量后一次渲染，但不能为了减少渲染次数而随意丢弃文本增量或业务状态事件。收到终止事件时，也应确保尚未展示的增量得到正确处理。

### 13.2 自动滚动

AI 对话界面通常需要在新内容产生时自动向下滚动，但并不意味着每次更新都必须将用户拉回页面底部。

合理的交互设计是：当用户位于消息列表底部附近时自动跟随；当用户主动向上滚动阅读历史内容时，暂停自动滚动，并提供返回最新消息的入口。

这种设计可以避免用户阅读长回答或历史消息时被持续打断。

### 13.3 感知延迟与性能指标

AI 产品的前端性能不仅需要关注普通网页的加载速度，还需要关注流式交互体验。

| 指标 | 含义 |
|---|---|
| TTFB | 从请求发起到首个响应字节到达的时间 |
| TTFT | 从请求发起到首个模型输出 Token 或约定的文本增量到达的时间 |
| 首次可见内容时间 | 从用户发送消息到页面首次展示有效内容的时间 |
| 输出速率 | 单位时间内产生的 Token、字符或其他约定数据量 |
| 生成总耗时 | 从任务发起到业务运行结束的时间 |
| 界面刷新延迟 | 事件到达前端到实际展示之间的时间 |

这些指标需要明确测量起点和终点，尤其不能将收到 SSE 响应首部的时间直接当作用户看到模型回答的时间。

流式输出优化的目标是让用户及时获得有意义的反馈，而不是单纯追求更频繁的 React 渲染。

### 13.4 基本交互规范

良好的 AI 产品界面还应具备清晰的加载、异常和可恢复状态，支持键盘操作、移动端布局以及基本的无障碍访问。

例如，在中文输入场景中需要避免用户通过输入法选词时按 Enter 意外发送消息；对于屏幕阅读器，应避免将每个流式字符都作为独立通知重复播报，可以按合理粒度更新状态提示。

这些功能虽然不涉及复杂的 AI 原理，却直接影响产品的可用性。

## 14. AI 前端技术选型

针对 AI 全栈开发岗位，可以采用以下前端技术体系。

| 技术 | 主要职责 | 学习要求 |
|---|---|---|
| React | 组件与界面渲染 | 熟练掌握 |
| TypeScript | 消息结构与事件类型 | 熟练掌握 |
| Fetch Streaming | 流式响应读取 | 熟练掌握 |
| SSE | 业务事件接收 | 熟练掌握 |
| AbortController | 请求取消 | 熟练掌握 |
| eventsource-parser | SSE 事件解析 | 熟练使用 |
| react-markdown | Markdown 渲染 | 熟练使用 |
| remark-gfm | 表格等扩展语法 | 熟练使用 |
| TanStack Query | 历史会话及服务端数据管理 | 熟练使用 |
| Zustand | 跨组件共享状态 | 按需使用 |
| Zod | 运行时数据验证 | 理解并使用 |
| WebSocket | 双向实时通信 | 理解并按需使用 |
| AI SDK、assistant-ui 等 | AI 交互的上层封装 | 了解即可 |

其中，Vercel AI SDK、assistant-ui 等工具可以减少消息管理、流式通信和聊天组件的重复开发，但它们不能代替对底层通信、业务事件和状态管理机制的理解。

对于以 FastAPI 为后端、React 为前端的技术路线，首先掌握 Fetch、SSE 和 React 原生状态管理即可，不需要同时深入多套 AI UI 框架。

## 15. 常见工程问题与排查方法

| 问题 | 常见原因 | 解决思路 |
|---|---|---|
| 回答一次性全部显示 | 后端或代理缓冲；前端读取完整响应 | 检查服务端发送时间、网络事件到达时间和前端读取方式 |
| 中文出现乱码 | UTF-8 字符被数据块切断 | 使用增量解码或 TextDecoderStream |
| JSON 解析失败 | 将不完整的数据块当作完整事件 | 使用正确的 SSE 事件解析器 |
| 流式文字缺失 | 状态闭包过期、事件遗漏 | 函数式更新、检查事件顺序 |
| 回答内容重复 | 重连后重复应用增量 | 基于运行 ID 和事件序号去重 |
| 消息显示到错误会话 | 旧请求回调更新当前会话 | 按会话、运行和消息标识定位 |
| 点击停止后仍消耗资源 | 只取消了前端请求 | 配合后端业务取消机制 |
| HTTP 200 但生成失败 | 流开始后出现业务错误 | 识别 `run.failed` 等终态事件 |
| 网络断开后无法恢复 | 后端未保留运行状态或事件 | 查询运行状态，设计快照或回放机制 |
| Markdown 闪烁 | 内容不完整、高频重复解析 | 降低渲染频率、改善增量展示 |
| 上传成功但无法问答 | 文档尚未完成解析和索引 | 区分上传状态与处理状态 |
| Agent 显示完成但任务未完成 | 前端误将连接关闭视为业务完成 | 以权威运行终态为准 |

排查流式应用时，最重要的是确定问题发生在哪个层次：模型输出、后端事件生成、网络传输、浏览器解析、前端状态更新，还是最终界面渲染。

## 16. 知识自检

以下内容是 AI 全栈开发岗位应重点掌握的知识。

### 消息与事件建模

- [ ] 能够解释 Conversation、Message 和 Run 的区别
- [ ] 能够设计包含文本、附件、引用和工具信息的消息结构
- [ ] 理解消息 ID、运行 ID 和事件序号的作用

### 流式通信与界面

- [ ] 能够解释 Fetch Streaming、SSE 与 EventSource 的关系
- [ ] 理解网络数据块为什么不等于完整 SSE 事件
- [ ] 掌握 UTF-8 增量解码与 SSE 事件解析的基本过程
- [ ] 能够使用 React 实现增量内容更新

### 状态与异常处理

- [ ] 能够区分前端请求取消与后端业务取消
- [ ] 理解重新生成、继续生成、重试和重连的区别
- [ ] 能够解释事件去重、断线恢复及状态快照机制
- [ ] 理解 HTTP 成功、连接关闭与业务成功的区别

### AI 产品交互

- [ ] 掌握 Markdown、代码块及富文本的渲染方式
- [ ] 理解文件上传与文件处理状态的区别
- [ ] 能够设计 RAG 引用来源展示界面
- [ ] 能够设计 Agent 工具状态与人工审批界面
- [ ] 理解基于结构化输出的生成式 UI

### 工程能力

- [ ] 理解流式界面高频渲染的性能问题
- [ ] 理解不可信模型输出带来的前端安全风险

## 17. 本篇教程的知识体系与学习重点

![本篇教程的核心知识体系](assets/08-ai-product-ui/13-knowledge-map.svg)

*图 13　本篇教程的核心知识体系*

对于 AI 全栈开发工程师而言，本篇最核心的知识是**基于 React 和 TypeScript，将后端产生的流式业务事件可靠地转换为用户可以观察、理解和控制的界面**。

掌握这些知识后，就具备了理解和设计 AI 对话系统、RAG 知识库前端、Agent 交互界面及工业 AI Copilot 的主要前端知识基础。

## 参考资料

| 官方文档及开源资料 | 主要内容 |
|---|---|
| [MDN — Using Readable Streams](https://developer.mozilla.org/en-US/docs/Web/API/Streams_API/Using_readable_streams) | 浏览器流式数据读取 |
| [MDN — Using Server-Sent Events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events) | SSE 消费与事件格式 |
| [MDN — TextDecoderStream](https://developer.mozilla.org/en-US/docs/Web/API/TextDecoderStream) | 字节流增量解码 |
| [MDN — AbortController](https://developer.mozilla.org/en-US/docs/Web/API/AbortController) | 请求取消 |
| [MDN — Using FormData Objects](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest_API/Using_FormData_Objects) | 文件上传 |
| [MDN — XMLHttpRequest.upload](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest/upload) | 上传进度 |
| [React — useReducer](https://react.dev/reference/react/useReducer) | 事件驱动状态管理 |
| [eventsource-parser](https://github.com/rexxars/eventsource-parser) | SSE 流式解析 |
| [react-markdown](https://github.com/remarkjs/react-markdown) | Markdown 渲染与扩展 |
