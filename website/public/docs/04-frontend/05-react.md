---
read_date: null
is_read: false
mastery: null
---

# React 核心机制

- 教程 ID：FE-05
- 学习优先级：P0（核心）
- 前置知识：[FE-03 TypeScript 类型系统](03-typescript.md)、[FE-04 浏览器与 Web API](04-browser-and-web-api.md)
- 适用版本：React 19.x，参考 React 19.2 官方文档
- 技术路线：React + TypeScript，函数组件与 Hooks
- 最后更新日期：2026-12-01

## 1. 学习目标与适用范围

React 是现代 Web 前端开发中广泛使用的用户界面库，也是 AI 全栈开发主力技术栈的重要组成部分。在 AI 对话系统、RAG 知识库、Agent 工作流平台和工业数据看板中，React 主要负责组织用户界面、管理交互状态以及根据业务数据变化更新页面。

对于 AI 全栈开发工程师，学习 React 的目标不是深入研究前端框架源码，而是建立正确的组件化开发思维，理解状态与界面之间的关系，具备独立开发和维护 AI 应用前端的能力。

| 学习内容 | 掌握要求 |
|---|---|
| 声明式编程与组件化 | 深入理解 |
| JSX 与 Props | 熟练掌握 |
| State 与状态更新机制 | 深入理解 |
| 虚拟 DOM 与协调机制 | 理解原理 |
| Render 与 Commit | 深入理解 |
| Hooks | 熟练掌握 |
| Effect 与生命周期 | 深入理解 |
| 表单与事件处理 | 熟练掌握 |
| 组件组合与状态提升 | 熟练掌握 |
| React 性能优化 | 掌握基本方法 |
| Fiber 与并发渲染 | 了解核心概念 |

本篇以 React 核心机制为主，不深入 Fiber 源码、复杂调度算法、类组件内部实现及高级框架特性。应用路由、全局状态管理、请求缓存和 AI 流式界面将在后续专题中介绍。

## 2. React 概述

### 2.1 React 是什么

React 是用于构建用户界面（User Interface，UI）的 JavaScript 库。它通过组件化、声明式编程和状态驱动机制，将复杂的用户界面组织为一系列可组合、可复用的组件。

React 本身主要解决界面的描述与更新问题，并不直接提供完整的后端通信、数据库操作、应用路由或服务端状态管理方案。

| 技术 | 主要职责 |
|---|---|
| HTML | 描述页面结构 |
| CSS | 控制页面样式与布局 |
| JavaScript | 实现程序逻辑与交互 |
| TypeScript | 提供静态类型检查 |
| React | 组织组件、管理交互状态、更新界面 |
| React DOM | 将 React 界面呈现到浏览器 DOM |
| Vite | 提供开发服务器与构建工具 |
| FastAPI | 提供后端业务服务与 API |

React 并没有取代 HTML、CSS、JavaScript 或浏览器 Web API，而是在这些技术之上建立了一套更容易维护复杂界面的开发模型。

### 2.2 命令式编程与声明式编程

传统 JavaScript DOM 操作通常采用命令式编程（Imperative Programming），开发者需要明确告诉浏览器如何修改页面。

例如，根据任务状态更新提示文本：

```javascript
const statusElement = document.getElementById("status");

statusElement.textContent = "正在生成回答";
statusElement.style.color = "blue";
```

在 React 中，通常采用声明式编程（Declarative Programming），开发者描述不同状态下界面应该是什么样子，由 React 负责将描述转换为必要的 DOM 更新。

```tsx
function Status({ loading }: { loading: boolean }) {
  return (
    <p style={{ color: loading ? "blue" : "green" }}>
      {loading ? "正在生成回答" : "生成完成"}
    </p>
  );
}
```

两种方式的核心区别如下。

| 对比维度 | 命令式编程 | 声明式编程 |
|---|---|---|
| 关注重点 | 如何修改界面 | 界面应该是什么样 |
| DOM 操作 | 开发者直接控制 | React 根据描述更新 |
| 状态与界面 | 手动保持一致 | 通过渲染机制关联 |
| 复杂界面维护 | 容易出现同步问题 | 相对容易组织 |

React 的核心思想可以用一个简化关系表示：

$$
UI=f(Props,State)
$$

即在给定组件输入（Props）和内部状态（State）的情况下，组件计算出对应的界面描述。Context 等其他响应式输入也可能参与这一过程。

这一关系不是 React 的底层实现公式，而是理解声明式 UI 的重要思维模型。

### 2.3 组件化开发

组件（Component）是 React 中构建用户界面的基本单位。一个组件可以包含界面结构、交互逻辑、内部状态以及其他子组件。

以 AI 对话页面为例，可以将整个页面拆分为如下组件树：

![AI 对话页面的 React 组件树](assets/05-react/01-component-tree.svg)

*图 1：AI 对话页面的 React 组件树*

组件化能够降低复杂界面的维护成本，使不同功能具有相对独立的职责。例如，`MessageItem` 负责展示单条消息，而不必关心模型如何生成答案；`ChatInput` 负责输入交互，而不必负责整个页面的布局。

组件拆分应以职责清晰、逻辑内聚和复用价值为依据，而不是简单地将每个 HTML 元素都封装成独立组件。

## 3. 函数组件与 JSX

### 3.1 函数组件

现代 React 开发主要使用函数组件（Function Component）。函数组件通常接收 Props，并返回 React 可以渲染的界面描述。

```tsx
function ChatHeader() {
  return <h1>工业知识库助手</h1>;
}

export default ChatHeader;
```

函数组件名称应以大写字母开头，以便 React 区分自定义组件和原生 HTML 元素。

```tsx
<ChatHeader />  // 自定义 React 组件
<header />      // 原生 HTML 元素
```

早期 React 大量使用类组件（Class Component）管理状态和生命周期。引入 Hooks 后，函数组件也具备了状态管理、外部系统同步等能力。因此，新项目通常优先使用函数组件与 Hooks，类组件主要用于阅读和维护已有代码。

### 3.2 JSX

JSX 是一种 JavaScript 语法扩展，允许开发者在 JavaScript 或 TypeScript 中使用类似 HTML 的语法描述界面结构。

```tsx
function Welcome() {
  const username = "User";

  return <h1>Hello, {username}</h1>;
}
```

JSX 不是 HTML 字符串，也不是浏览器原生理解的语法。它需要经过编译转换，生成用于描述 React 元素的 JavaScript 调用。

```text
JSX / TSX 源代码
       ↓
构建工具进行语法转换
       ↓
React 元素描述
       ↓
React 渲染与提交
       ↓
浏览器 DOM
```

现代 JSX 转换通常由构建工具完成。在使用 TypeScript 的 React 项目中，包含 JSX 的文件一般使用 `.tsx` 扩展名。

### 3.3 JSX 常用规则

| 规则 | 示例 |
|---|---|
| 返回单个根元素或 Fragment | `<>...</>` |
| JavaScript 表达式使用花括号 | `{message.content}` |
| HTML 类名使用 className | `className="message"` |
| 事件属性使用驼峰命名 | `onClick={handleClick}` |
| 内联样式接收对象 | `style={{ fontSize: 16 }}` |
| 标签必须正确闭合 | `<input />` |

Fragment 可以在不增加额外 DOM 节点的情况下，将多个元素组合起来。

```tsx
function ChatHeader() {
  return (
    <>
      <h1>AI Assistant</h1>
      <p>智能知识问答系统</p>
    </>
  );
}
```

### 3.4 条件渲染

React 可以通过 JavaScript 条件表达式控制界面内容。

```tsx
function TaskStatus({ loading }: { loading: boolean }) {
  if (loading) {
    return <p>正在执行任务...</p>;
  }

  return <p>任务已结束</p>;
}
```

也可以使用三元运算符或逻辑与运算符：

```tsx
{loading ? <Spinner /> : <Result />}

{error && <ErrorMessage />}
```

条件渲染在 AI 应用中十分常见，例如根据请求状态展示加载动画、错误提示、生成结果或停止按钮。

需要注意，使用 `&&` 时，如果左侧是数字 `0`，React 可能直接渲染出 `0`，因此应尽量使用明确的布尔条件，例如 `messages.length > 0`。

### 3.5 列表渲染与 Key

React 通常使用数组的 `map()` 方法，将业务数据转换为组件列表。

```tsx
type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

function MessageList({ messages }: { messages: Message[] }) {
  return (
    <ul>
      {messages.map(message => (
        <li key={message.id}>
          {message.role}: {message.content}
        </li>
      ))}
    </ul>
  );
}
```

`key` 用于帮助 React 在列表更新过程中识别各个元素的身份，从而正确处理新增、删除、移动以及组件状态的保留。

Key 应在同一组兄弟元素中保持唯一和稳定。对于可能发生删除、插入和重新排序的列表，不建议使用数组索引作为 Key，也不应在每次渲染时随机生成 Key。

AI 对话消息、Agent 执行步骤和知识库文档列表都应优先使用稳定的业务 ID。

## 4. Props 与 State

Props 和 State 是 React 中最重要的两个数据概念。理解它们之间的区别，是理解 React 数据流与界面更新机制的基础。

### 4.1 Props：组件的外部输入

Props（Properties）是父组件传递给子组件的数据，可以是字符串、数字、对象、数组、函数或 React 元素。

在 React + TypeScript 开发中，通常使用 `type` 或 `interface` 定义组件接收的参数。

```tsx
type MessageItemProps = {
  role: "user" | "assistant";
  content: string;
  onDelete: () => void;
};

function MessageItem({
  role,
  content,
  onDelete
}: MessageItemProps) {
  return (
    <article>
      <strong>{role}</strong>
      <p>{content}</p>
      <button onClick={onDelete}>删除</button>
    </article>
  );
}
```

父组件通过 JSX 传递 Props：

```tsx
<MessageItem
  role="assistant"
  content="设备运行状态正常"
  onDelete={handleDelete}
/>
```

Props 对于接收它的组件而言应当是只读的。子组件不能直接修改 Props，而应通过调用父组件传入的回调函数，请求父组件更新数据。

### 4.2 State：组件的内部状态

State 是组件需要在多次渲染之间保存，并且可能影响界面显示的数据。

例如，在 AI 应用中，以下数据通常需要通过 State 管理：

- 用户当前输入的文本。
- 当前选择的大语言模型。
- 对话消息列表。
- 请求是否正在执行。
- Agent 当前执行状态。
- 错误提示信息。

React 使用 `useState` Hook 管理组件状态。

```tsx
import { useState } from "react";

function Counter() {
  const [count, setCount] = useState(0);

  return (
    <button onClick={() => setCount(count + 1)}>
      当前数量：{count}
    </button>
  );
}
```

`useState` 返回两个值：

| 返回值 | 作用 |
|---|---|
| `count` | 当前渲染所对应的状态值 |
| `setCount` | 请求 React 更新状态的函数 |

普通局部变量与 State 存在重要区别。普通局部变量通常会在函数组件重新执行时重新创建，修改它不会主动触发 React 渲染；State 则由 React 管理，可以跨多次渲染保存，并通过状态更新函数请求重新渲染。

### 4.3 Props 与 State 的区别

| 对比维度 | Props | State |
|---|---|---|
| 数据来源 | 父组件 | React 管理的组件状态 |
| 更新方式 | 父组件传入新的 Props | 调用状态更新函数 |
| 是否允许直接修改 | 否 | 否 |
| 是否影响界面渲染 | 是 | 是 |
| 典型用途 | 组件参数、外部数据、回调 | 用户输入、交互状态、动态数据 |

同一个数据可以同时是父组件的 State 和子组件的 Props。例如，父组件管理消息列表，并将消息列表传递给负责展示的子组件。

### 4.4 单向数据流

React 采用单向数据流（One-way Data Flow）。数据主要通过 Props 从父组件向子组件传递，子组件通过调用回调函数通知父组件发生了某种事件。

![React 单向数据流与事件回调机制](assets/05-react/02-one-way-data-flow.svg)

*图 2：React 单向数据流与事件回调机制*

子组件虽然能够通过回调函数影响父组件的状态，但这并不意味着子组件可以直接修改父组件的数据。状态的所有权仍然属于父组件。这种设计使数据来源更加明确，也便于分析界面变化的原因。

## 5. React 状态更新机制

### 5.1 State Snapshot：状态快照

React 的 State 并不是可以立即修改的普通 JavaScript 变量。每次渲染时，组件获得的是对应于本次渲染的状态快照（State Snapshot）。

例如，假设当前 `count` 为 0：

```tsx
function handleClick() {
  setCount(count + 1);
  console.log(count);
}
```

这里打印的仍然是 `0`，而不是 `1`。

这是因为 `setCount()` 请求 React 更新状态，但不会改变当前正在执行的函数所访问的状态快照。下一次渲染时，组件才会获得新的状态值。

![State Snapshot 与重新渲染](assets/05-react/03-state-snapshot.svg)

*图 3：State Snapshot 与重新渲染*

因此，不宜简单地将状态更新理解为普通变量赋值，也不宜仅用“setState 是异步的”来解释所有现象。更准确的理解是：**状态更新进入 React 的更新处理流程，并在后续渲染中体现。**（[React — State as a Snapshot](https://react.dev/learn/state-as-a-snapshot)）

### 5.2 批量更新

批量更新（Batching）是指 React 将多个状态更新集中处理，以减少不必要的渲染。

假设当前 `count` 为 0：

```tsx
function handleClick() {
  setCount(count + 1);
  setCount(count + 1);
  setCount(count + 1);
}
```

最终结果是 `1`，而不是 `3`。

因为三个更新都读取了当前渲染中的同一个状态快照，相当于连续请求将 `count` 设置为 `1`。

如果新的状态依赖之前的状态，应当使用函数式更新（Functional Update）。

```tsx
function handleClick() {
  setCount(prev => prev + 1);
  setCount(prev => prev + 1);
  setCount(prev => prev + 1);
}
```

此时，React 按顺序处理更新函数：

![函数式状态更新队列](assets/05-react/04-state-update-queue.svg)

*图 4：函数式状态更新队列*

最终状态为 `3`。（[React — Queueing a Series of State Updates](https://react.dev/learn/queueing-a-series-of-state-updates)）

在现代 React 中，许多事件回调、Promise 回调和定时器中的状态更新也能够被自动批处理。但不应假设所有跨异步边界的更新都会合并成一次渲染。

函数式更新对于 AI 流式输出尤其重要，因为连续到达的内容片段往往需要基于之前的状态进行追加。

```tsx
setAnswer(prev => prev + chunk);
```

流式事件的消费与完整界面更新策略由 [FE-08《AI 产品交互与流式界面》](08-ai-product-ui.md)负责。

### 5.3 不可变状态更新

React 要求开发者将 State 中的对象和数组视为不可变数据（Immutable Data）。

错误示例：

```tsx
messages.push(newMessage);
setMessages(messages);
```

这种方式直接修改了原数组，并将相同的对象引用传给 React。

React 在判断新的 State 是否与当前 State 相同时，会使用 `Object.is()` 进行比较。如果传入的仍是同一个对象引用，React 可能跳过相应的更新。

正确做法是创建新的数组：

```tsx
setMessages(prev => [...prev, newMessage]);
```

常见的不可变更新方式如下。

| 操作 | 推荐方式 |
|---|---|
| 添加元素 | `[...prev, item]` |
| 删除元素 | `prev.filter(...)` |
| 修改元素 | `prev.map(...)` |
| 修改对象属性 | `({...prev, name: value})` |
| 数组排序 | 复制数组后排序或使用 `toSorted()` |

例如，更新某条 AI 对话消息的内容：

```tsx
setMessages(prev =>
  prev.map(message =>
    message.id === targetId
      ? { ...message, content: newContent }
      : message
  )
);
```

这里不仅创建了新的数组，也创建了发生变化的消息对象，而未发生变化的消息对象仍可复用。

需要注意，展开运算符只进行浅拷贝。如果修改嵌套对象，需要复制所有发生修改的层级，而不必无条件地深拷贝整个状态。（[React — Updating Objects in State](https://react.dev/learn/updating-objects-in-state)、[React — Updating Arrays in State](https://react.dev/learn/updating-arrays-in-state)）

相关的 JavaScript 引用与浅拷贝机制见 [FE-02 JavaScript 语言与异步机制](02-javascript.md)。

### 5.4 陈旧闭包

陈旧闭包（Stale Closure）是 React 异步逻辑中常见的问题，通常表现为回调函数访问的是之前某次渲染中的状态值，而不是最新值。

例如：

```tsx
function handleClick() {
  setTimeout(() => {
    console.log(count);
  }, 3000);
}
```

如果用户点击按钮时 `count` 为 0，即使之后状态已经变为 5，定时器中的回调仍然可能打印 0，因为它访问的是创建该回调时所在渲染的状态绑定。

陈旧闭包常见于定时器、网络请求回调、事件监听器和流式响应处理。

针对不同情况，可以采用不同的解决方式：

| 问题 | 解决方法 |
|---|---|
| 更新操作依赖之前的 State | 函数式更新 |
| Effect 未响应依赖变化 | 正确声明依赖项 |
| 回调需要读取最新的非渲染数据 | 根据场景使用 Ref |
| 较早的异步请求覆盖新结果 | 清理请求或忽略过期结果 |

需要注意，闭包捕获旧状态并不总是错误。有时异步操作本来就应该使用用户发起该操作时的输入快照。

## 6. React 渲染机制

### 6.1 虚拟 DOM

虚拟 DOM（Virtual DOM）是用于理解 React 界面更新过程的一种常见概念，可以将其理解为内存中的界面结构描述。

浏览器中的真实 DOM 是实际参与页面呈现的文档对象树。React 则根据组件返回的 React 元素描述界面，并通过协调机制确定需要如何更新实际 DOM。

例如，某个组件的状态发生变化：

![React 界面描述与 DOM 更新的简化过程](assets/05-react/05-virtual-dom.svg)

*图 5：React 界面描述与 DOM 更新的简化过程*

虚拟 DOM 并不意味着 React 每次都需要重建整个真实 DOM，也不意味着 React 在任何情况下都比直接操作 DOM 更快。

它的主要价值是提供统一的声明式更新机制，使开发者不必手动维护复杂的数据与 DOM 对应关系，并由 React 负责协调界面更新。

### 6.2 Render 与 Commit

React 的界面更新可以分为三个主要步骤：触发更新（Trigger）、渲染（Render）和提交（Commit）。

![React 渲染与提交流程（协调属于 Render 阶段的一部分）](assets/05-react/06-render-commit.svg)

*图 6：React 渲染与提交流程（协调属于 Render 阶段的一部分）*

**Render 阶段**负责计算界面应该是什么样子，包括执行函数组件、读取 Props 和 State，以及进行协调判断。此阶段不应执行网络请求、修改真实 DOM 或产生其他外部副作用。

**Commit 阶段**负责将确定的更新应用到真实 DOM，并处理相关的 Ref 与提交阶段工作。随后，浏览器根据自身渲染流水线完成页面呈现。

需要特别区分三个概念：

| 概念 | 含义 |
|---|---|
| React Re-render | React 重新计算组件的界面描述 |
| DOM Update | React 实际修改浏览器 DOM |
| Browser Repaint | 浏览器重新绘制页面内容 |

组件重新渲染并不一定导致 DOM 修改。如果新旧界面描述没有需要提交的变化，React 可以不修改对应的 DOM。（[React — Render and Commit](https://react.dev/learn/render-and-commit)）

### 6.3 什么情况下会重新渲染

常见的重新渲染原因包括：

| 触发原因 | 说明 |
|---|---|
| 初始挂载 | 组件首次出现在组件树中 |
| 自身 State 更新 | 调用状态更新函数并产生有效更新 |
| 父组件重新渲染 | 默认情况下，React 会继续渲染其子组件 |
| Context 更新 | 组件订阅的 Context 值发生变化 |
| 外部 Store 更新 | 组件通过相应机制订阅的外部状态变化 |

一个常见误区是认为只有 Props 发生变化，子组件才会重新渲染。实际上，在没有相应优化机制的情况下，父组件重新渲染时，子组件即使接收到相同的 Props，也可能重新执行。

### 6.4 协调机制与组件身份

协调（Reconciliation）是 React 根据新旧界面描述判断如何更新组件树的过程。

React 主要根据组件在树中的位置、元素或组件类型，以及 Key 等信息判断组件身份。

| 变化情况 | 通常的处理方式 |
|---|---|
| 相同位置、相同类型的组件 | 保留组件状态并更新 |
| 相同位置、不同类型的组件 | 替换组件并重置相关状态 |
| Key 发生变化 | 将其视为不同的组件身份 |
| 列表中稳定 Key 对应的元素移动 | 在同级列表中匹配并保留对应身份 |

例如，在 AI 对话系统中切换会话时，可以通过 Key 控制输入组件的内部状态是否需要重置：

```tsx
<ChatInput key={conversationId} />
```

当 `conversationId` 改变时，React 会将其视为新的组件身份，重新创建对应的组件状态。（[React — Preserving and Resetting State](https://react.dev/learn/preserving-and-resetting-state)）

Key 并不是普通的业务参数，React 不会自动将它作为 Props 传递给子组件。如果子组件需要使用 ID，应当另外传入相应属性。

### 6.5 Fiber 与并发渲染

Fiber 是 React 内部用于表示组件树、组织更新任务和支持调度的一种核心架构。

其重要价值在于，React 可以将部分渲染工作划分为可调度的单元，根据更新优先级安排工作，并在适用的并发渲染场景中暂停、恢复或放弃尚未提交的渲染计算。

例如，在 AI 对话页面中，用户输入属于需要及时响应的交互，而复杂列表的重新计算可能允许以较低优先级处理。React 提供了 `useTransition`、`useDeferredValue` 等 API，用于表达部分非紧急更新。

需要注意，并发渲染不等同于 JavaScript 多线程执行，也不意味着 React 所有更新都可以被中断。

对于 AI 全栈开发岗位，理解 Fiber 的设计目的即可，暂时不需要深入 Fiber 节点结构、Lane 优先级模型、Scheduler 源码和具体 Diff 算法实现。

## 7. React Hooks

### 7.1 Hooks 是什么

Hooks 是 React 提供的一类特殊函数，使函数组件能够使用状态、外部系统同步、Context、Ref 等 React 能力。

Hooks 解决的核心问题是：如何在函数组件的多次执行之间保存状态，以及如何组织和复用与 React 渲染机制相关的逻辑。

| Hook | 核心用途 | 学习要求 |
|---|---|---|
| `useState` | 管理组件状态 | 熟练掌握 |
| `useEffect` | 与外部系统同步 | 熟练掌握 |
| `useRef` | 保存可变引用、访问 DOM | 熟练掌握 |
| `useContext` | 读取和订阅 Context | 掌握 |
| `useReducer` | 集中管理复杂状态更新 | 掌握 |
| `useMemo` | 缓存计算结果 | 掌握 |
| `useCallback` | 缓存函数引用 | 掌握 |
| `useLayoutEffect` | 浏览器绘制前的布局相关同步 | 了解 |
| `useTransition` | 标记非紧急更新 | 了解 |
| `useDeferredValue` | 延迟非紧急的界面更新 | 了解 |

### 7.2 Hooks 的使用规则

对于本篇涉及的常规 Hooks，必须遵守两条基本规则：

1. 只在函数组件或自定义 Hook 的顶层调用 Hooks，不要放在条件判断、循环、事件回调或提前返回之后。
2. 只在 React 函数组件或自定义 Hook 中调用 Hooks，而不是任意普通 JavaScript 函数中。

错误示例：

```tsx
function ChatPage({ enabled }: { enabled: boolean }) {
  if (enabled) {
    const [messages, setMessages] = useState([]);
  }

  return <div>Chat</div>;
}
```

正确示例：

```tsx
function ChatPage({ enabled }: { enabled: boolean }) {
  const [messages, setMessages] = useState([]);

  if (!enabled) {
    return null;
  }

  return <div>Chat</div>;
}
```

原因在于 React 需要保持同一个组件在不同渲染之间的常规 Hook 调用顺序一致，从而正确关联对应的状态与 Hook 信息。（[React — Rules of Hooks](https://react.dev/reference/rules/rules-of-hooks)）

React 19 中的 `use` API 存在特殊调用规则，不完全遵循上述顶层调用限制，但它不属于本篇的重点。

### 7.3 useState：基础状态管理

`useState` 适合管理结构简单、更新逻辑相对独立的状态。

在 TypeScript 中，React 可以根据初始值进行类型推断，也可以通过泛型显式声明状态类型。

```tsx
const [input, setInput] = useState("");
const [loading, setLoading] = useState(false);
const [messages, setMessages] = useState<Message[]>([]);
const [error, setError] = useState<string | null>(null);
```

对于初始化成本较高的状态，可以传入初始化函数：

```tsx
const [settings, setSettings] = useState(
  () => loadInitialSettings()
);
```

React 在组件初始化时调用该函数，而不是每次渲染都重新计算初始值。初始化函数应当保持纯净；开发环境的 StrictMode 可能额外调用它以检查纯度。

### 7.4 useRef：保存可变引用

`useRef` 用于保存跨渲染存在、但不需要直接驱动界面更新的数据。

```tsx
const timerRef = useRef<number | null>(null);
```

Ref 对象通过 `current` 属性保存数据。

```tsx
timerRef.current = 123;
```

与 State 不同，修改 `ref.current` 不会主动触发组件重新渲染。

Ref 的另一项重要用途是访问真实 DOM 元素。

```tsx
import { useRef } from "react";

function ChatInput() {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <input ref={inputRef} />

      <button onClick={() => inputRef.current?.focus()}>
        聚焦输入框
      </button>
    </>
  );
}
```

| 对比维度 | useState | useRef |
|---|---|---|
| 跨渲染保存数据 | 是 | 是 |
| 更新后请求重新渲染 | 是 | 否 |
| 数据访问 | State 值 | `ref.current` |
| 典型场景 | 消息列表、加载状态 | DOM、定时器、请求控制器 |

在 AI 全栈开发中，Ref 可以用于保存 AbortController、定时器 ID、滚动容器引用等不需要直接呈现的数据。一般不要在渲染过程中随意读写 `ref.current`。（[React — useRef](https://react.dev/reference/react/useRef)）

### 7.5 useReducer：复杂状态更新

当一个组件的状态较复杂，存在多种操作及状态转换时，可以使用 `useReducer` 将更新逻辑集中到 Reducer 函数中。

其基本形式为：

```tsx
const [state, dispatch] = useReducer(
  reducer,
  initialState
);
```

Reducer 接收当前状态和 Action，返回新的状态：

$$
State_{next}=Reducer(State_{current},Action)
$$

例如，使用 Reducer 管理 Agent 任务状态：

```tsx
import { useReducer } from "react";

type TaskState =
  | "idle"
  | "running"
  | "success"
  | "error";

type Action =
  | { type: "START" }
  | { type: "SUCCESS" }
  | { type: "FAIL" }
  | { type: "RESET" };

function reducer(
  state: TaskState,
  action: Action
): TaskState {
  switch (action.type) {
    case "START":
      return "running";
    case "SUCCESS":
      return state === "running" ? "success" : state;
    case "FAIL":
      return state === "running" ? "error" : state;
    case "RESET":
      return "idle";
  }
}

function TaskPanel() {
  const [status, dispatch] = useReducer(reducer, "idle");

  return (
    <button onClick={() => dispatch({ type: "START" })}>
      {status}
    </button>
  );
}
```

Reducer 应当是纯函数，不应直接发送网络请求、修改旧状态或执行其他外部副作用。

`useReducer` 并不是全局状态管理工具，它仍然可以只负责单个组件的局部状态。与 `useState` 相比，其主要优势是将多种状态更新集中组织，提高复杂更新逻辑的可读性。（[React — useReducer](https://react.dev/reference/react/useReducer)）

### 7.6 useContext：跨层级数据传递

当组件树层级较深时，如果每一层组件都只是为了向下传递某项数据而接收 Props，容易产生 Props Drilling（Props 逐层传递）问题。

Context 提供了一种在组件树中向后代组件提供数据的机制。

```tsx
import { createContext, useContext } from "react";

const ModelContext = createContext("default-model");

function ModelName() {
  const model = useContext(ModelContext);

  return <p>当前模型：{model}</p>;
}

function App() {
  return (
    <ModelContext.Provider value="model-a">
      <ModelName />
    </ModelContext.Provider>
  );
}
```

子组件通过 `useContext` 读取最近的上层对应 Provider 所提供的值，并订阅其变化。

React 19 也支持直接使用 `<ModelContext value={...}>` 的 Provider 写法，上述传统写法仍然适用。

Context 适合主题配置、语言配置、用户信息等需要被多个层级组件访问的数据，但不能简单地将所有状态都放入 Context。Context 值变化可能导致订阅它的组件重新渲染。

更完整的全局状态管理与服务端状态管理方案由 [FE-06《前端应用组织与状态管理》](06-frontend-application.md)负责。

## 8. Effect 与组件生命周期

### 8.1 什么是副作用

副作用（Side Effect）是指除了计算返回值之外，对外部环境产生影响或与外部环境交互的操作。

在 React 应用中，常见的副作用包括发送网络请求、建立 WebSocket 连接、注册浏览器事件监听器、启动定时器、操作第三方图表库等。

React 要求组件的渲染过程保持纯净。对于相同的 Props、State 和 Context，组件应当计算出一致的界面描述，而不应该在渲染过程中直接发起请求或修改外部系统。

需要区分的是，**副作用不一定都要写入 `useEffect`**。由用户明确操作触发的副作用通常应该放在事件处理函数中；只有需要根据组件状态与外部系统保持同步时，才考虑使用 Effect。

### 8.2 useEffect 的基本形式

`useEffect` 用于在组件提交后与外部系统进行同步。

```tsx
useEffect(() => {
  // Setup：建立同步关系

  return () => {
    // Cleanup：清理旧的同步关系
  };
}, [dependencies]);
```

其中：

| 参数 | 作用 |
|---|---|
| Setup 函数 | 建立连接、订阅或执行同步逻辑 |
| Cleanup 函数 | 取消订阅、关闭连接或清理资源 |
| Dependencies | 声明 Effect 所依赖的响应式数据 |

例如，监听浏览器窗口大小变化：

```tsx
import { useEffect, useState } from "react";

function WindowWidth() {
  const [width, setWidth] = useState(window.innerWidth);

  useEffect(() => {
    function handleResize() {
      setWidth(window.innerWidth);
    }

    window.addEventListener("resize", handleResize);
    handleResize();

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return <p>窗口宽度：{width}px</p>;
}
```

该示例适用于本篇基于 Vite 的浏览器端渲染场景。组件建立事件监听器，并在相应的 Effect 被清理时移除监听器，避免资源泄漏。

### 8.3 Effect 依赖项

Effect 的依赖项决定 React 何时需要重新建立同步关系。

| 写法 | 执行行为 |
|---|---|
| `useEffect(fn)` | 初始提交及组件后续每次提交后运行 |
| `useEffect(fn, [])` | 初始挂载后建立同步，卸载时清理 |
| `useEffect(fn, [id])` | 初始挂载及 `id` 发生变化后的提交中重新同步 |

上述描述不包含开发环境 StrictMode 的额外检查周期。

React 使用 `Object.is()` 比较每个依赖项的新旧值。如果依赖项是每次渲染都重新创建的对象或函数，Effect 可能频繁执行。

依赖数组不是由开发者随意选择的执行开关，而应该真实反映 Effect 使用到的响应式数据，包括 Props、State 以及组件内部声明的相关变量和函数。（[React — useEffect](https://react.dev/reference/react/useEffect)）

不应为了让 Effect 只执行一次，就强行删除依赖项或忽略 Hooks 的依赖检查警告，否则容易引入陈旧闭包和状态不同步问题。

### 8.4 Effect 的生命周期

从组件角度看，通常存在 Mount（挂载）、Update（更新）和 Unmount（卸载）三个阶段。

而从 Effect 的角度看，更重要的是 Setup（建立同步）与 Cleanup（停止同步）之间的对应关系。

![Effect 建立、重新同步与清理机制](assets/05-react/07-effect-lifecycle.svg)

*图 7：Effect 建立、重新同步与清理机制*

例如，当 AI 对话系统从会话 A 切换到会话 B 时，旧会话对应的订阅可能需要关闭，然后再建立新会话的订阅。

Effect 的执行发生在 React 提交之后，但 `useEffect` 并不保证总是在浏览器绘制之后执行。对于需要在浏览器绘制前测量布局或进行视觉调整的少数场景，可以考虑 `useLayoutEffect`，但它可能阻塞绘制，不宜作为默认选择。

### 8.5 异步 Effect 与请求清理

Effect 中的异步请求是 AI 应用前端常见的开发场景。

例如，当用户切换会话时，组件需要加载对应的历史消息。

```tsx
useEffect(() => {
  const controller = new AbortController();
  let ignore = false;

  async function loadMessages() {
    try {
      const response = await fetch(
        `/api/conversations/${conversationId}/messages`,
        { signal: controller.signal }
      );

      if (!response.ok) {
        throw new Error("消息加载失败");
      }

      const data: Message[] = await response.json();

      if (!ignore) {
        setMessages(data);
      }
    } catch (error) {
      if (!ignore && !controller.signal.aborted) {
        setError(String(error));
      }
    }
  }

  setError(null);
  setMessages([]);
  void loadMessages();

  return () => {
    ignore = true;
    controller.abort();
  };
}, [conversationId]);
```

这里使用了两种机制：AbortController 尝试取消旧请求，`ignore` 标志防止已经过期的异步结果继续更新当前组件状态。

需要注意以下几点：

- Effect 的 Setup 函数不能直接声明为 `async`，因为其返回值应是清理函数或 `undefined`，而不是 Promise。
- TypeScript 中的 `Message[]` 类型标注不会自动验证后端返回的数据。
- 取消浏览器请求不一定意味着后端 Agent 或模型任务已经终止。

请求取消机制见 [FE-04 浏览器与 Web API](04-browser-and-web-api.md)，服务端任务与流式响应的取消机制见 [BE-11 流式响应与实时通信](../03-backend/11-streaming-apis.md)。

对于规模较大的应用，服务端数据的加载、缓存和请求去重通常需要更系统的管理方案，不应将所有数据请求都简单封装为 Effect。

### 8.6 什么时候不需要 useEffect

Effect 是 React 中最容易被滥用的机制之一。

例如，需要计算当前消息数量时：

```tsx
const [messageCount, setMessageCount] = useState(0);

useEffect(() => {
  setMessageCount(messages.length);
}, [messages]);
```

上述代码引入了不必要的状态和额外的更新过程。由于消息数量可以直接通过已有数据计算，应该写成：

```tsx
const messageCount = messages.length;
```

这种数据称为派生数据（Derived Data）。

类似地，当用户点击发送按钮时，发送消息的网络请求通常应该在事件处理函数中执行，而不是通过监听某个 State 的变化间接触发。

| 场景 | 推荐方式 |
|---|---|
| 根据消息列表计算数量 | 渲染时直接计算 |
| 根据关键词过滤列表 | 渲染时计算，必要时使用 useMemo |
| 用户点击发送按钮 | 事件处理函数 |
| 用户点击停止生成 | 事件处理函数 |
| 会话变化后建立外部订阅 | useEffect |
| 页面挂载后注册窗口监听器 | useEffect |
| 卸载时关闭连接 | Effect Cleanup |

判断是否需要 Effect 的关键是：**当前操作究竟是界面数据计算、用户事件处理，还是与外部系统保持同步。**（[React — You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect)）

### 8.7 StrictMode

StrictMode 是 React 提供的开发环境检查机制。

```tsx
import { StrictMode } from "react";

root.render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

在根部启用 StrictMode 时，React 在开发环境中可能额外执行组件渲染，并对初始 Effect 执行额外的 Setup、Cleanup、Setup 检查周期。

这样做是为了帮助开发者发现不纯的渲染逻辑、缺失的资源清理以及其他潜在问题。

因此，如果开发时发现 Effect 中的网络请求或事件监听逻辑重复执行，应优先检查 Effect 是否正确清理、是否符合其同步职责，而不是简单关闭 StrictMode。

这些额外检查不会以相同方式发生在生产环境中。（[React — StrictMode](https://react.dev/reference/react/StrictMode)）

## 9. 事件处理与表单

### 9.1 React 事件处理

React 使用 JSX 属性绑定事件处理函数。

```tsx
function SendButton() {
  function handleClick() {
    console.log("发送消息");
  }

  return (
    <button onClick={handleClick}>
      发送
    </button>
  );
}
```

注意以下两种写法的区别：

```tsx
onClick={handleClick}    // 传递函数
onClick={handleClick()}  // 渲染时立即执行函数
```

一般应该向事件属性传递函数，而不是直接执行函数。

React 提供了封装浏览器事件的事件对象，通常称为 SyntheticEvent（合成事件），开发者可以使用 `preventDefault()`、`stopPropagation()` 等常用方法。

浏览器原生事件的捕获、冒泡和默认行为见 [FE-04 浏览器与 Web API](04-browser-and-web-api.md)。

### 9.2 受控组件

受控组件（Controlled Component）是指输入元素的值由 React State 或 Props 控制。

```tsx
function ChatInput() {
  const [input, setInput] = useState("");

  return (
    <textarea
      value={input}
      onChange={event => setInput(event.target.value)}
    />
  );
}
```

受控输入的运行过程如下：

![受控表单的数据更新过程](assets/05-react/08-controlled-input.svg)

*图 8：受控表单的数据更新过程*

受控组件尤其适合需要实时验证、清空输入框、控制按钮状态和管理用户输入的 AI 应用场景。

对于复选框等输入元素，通常使用 `checked` 属性而不是 `value` 来控制选中状态。

### 9.3 非受控组件

非受控组件（Uncontrolled Component）主要由浏览器 DOM 自身管理输入值，React 可以通过 Ref 或 FormData 读取数据。

```tsx
function SearchInput() {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <input ref={inputRef} defaultValue="" />

      <button onClick={() => {
        console.log(inputRef.current?.value);
      }}>
        搜索
      </button>
    </>
  );
}
```

| 对比维度 | 受控组件 | 非受控组件 |
|---|---|---|
| 输入值来源 | React State 或 Props | 浏览器 DOM |
| 初始值属性 | value / checked | defaultValue / defaultChecked |
| 读取方式 | State 或 Props | Ref、FormData |
| 实时交互控制 | 方便 | 相对有限 |
| 典型场景 | AI 对话输入框、动态配置表单 | 简单表单、文件输入框 |

同一个输入元素在其生命周期内不应随意从受控模式切换到非受控模式，或反向切换。（[React — input](https://react.dev/reference/react-dom/components/input)）

### 9.4 表单提交

以 AI 对话输入框为例，可以将输入逻辑封装为一个组件：

```tsx
import { useState } from "react";
import type { FormEvent } from "react";

type ChatInputProps = {
  loading: boolean;
  onSend: (text: string) => void;
};

function ChatInput({
  loading,
  onSend
}: ChatInputProps) {
  const [input, setInput] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const text = input.trim();

    if (!text || loading) return;

    onSend(text);
    setInput("");
  }

  return (
    <form onSubmit={handleSubmit}>
      <textarea
        value={input}
        onChange={event => setInput(event.target.value)}
        placeholder="请输入问题"
      />

      <button
        type="submit"
        disabled={loading || !input.trim()}
      >
        发送
      </button>
    </form>
  );
}
```

该组件只负责输入和提交，不直接负责 LLM API 调用、会话持久化或流式响应处理。这体现了 React 组件职责分离的设计原则。

## 10. 组件组合与逻辑复用

### 10.1 组件组合

组件组合（Composition）是通过将多个组件组合起来构建复杂界面的开发方式。

React 通常鼓励使用组合，而不是构建复杂的组件继承关系。

例如，可以通过 `children` 属性设计通用卡片组件：

```tsx
import type { ReactNode } from "react";

type CardProps = {
  title: string;
  children: ReactNode;
};

function Card({ title, children }: CardProps) {
  return (
    <section className="card">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
```

使用方式：

```tsx
<Card title="设备诊断结果">
  <DiagnosisResult />
  <EvidenceList />
</Card>
```

`Card` 负责通用布局，而具体业务内容由调用者传入。这种设计在 AI 应用中的对话气泡、结果卡片、工具执行面板和数据展示组件中十分常见。

### 10.2 状态提升

当两个或多个组件需要共享同一项状态时，可以将状态移动到它们最近的公共父组件中，再通过 Props 和回调函数向下传递。

这一过程称为状态提升（Lifting State Up）。

![状态提升与共享状态](assets/05-react/09-lifting-state.svg)

*图 9：状态提升与共享状态*

例如，模型选择组件和消息输入组件都需要知道当前选择的大语言模型。与其在两个组件中分别保存模型状态，不如由公共父组件统一管理。

这体现了 React 中的单一事实来源（Single Source of Truth）原则：对于同一项需要保持同步的数据，应明确其状态所有者，避免在多个位置维护相互重复的状态。

### 10.3 自定义 Hooks

自定义 Hook（Custom Hook）是以 `use` 开头、可以调用其他 Hooks 的函数，用于复用与 React 相关的状态及同步逻辑。

例如，封装浏览器页面标题的同步逻辑：

```tsx
import { useEffect } from "react";

function useDocumentTitle(title: string) {
  useEffect(() => {
    const previousTitle = document.title;

    document.title = title;

    return () => {
      document.title = previousTitle;
    };
  }, [title]);
}
```

组件中使用：

```tsx
function ChatPage() {
  useDocumentTitle("工业知识库助手");

  return <div>Chat Page</div>;
}
```

AI 应用中常见的自定义 Hooks 包括：

| 自定义 Hook 示例 | 职责 |
|---|---|
| `useChat` | 对话交互逻辑 |
| `useFileUpload` | 文件上传逻辑 |
| `useConversation` | 会话相关逻辑 |
| `useAgentTask` | Agent 任务状态管理 |
| `useAutoScroll` | 消息区域自动滚动 |

这些名称是应用层设计示例，不是 React 内置 API。

需要注意，自定义 Hooks 复用的是逻辑，而不是自动共享状态。多个组件分别调用同一个自定义 Hook 时，其内部通过 `useState` 创建的状态通常相互独立。（[React — Reusing Logic with Custom Hooks](https://react.dev/learn/reusing-logic-with-custom-hooks)）

## 11. React 性能优化基础

### 11.1 为什么需要性能优化

React 应用的性能问题可能来自组件重复执行、复杂计算、大量 DOM 节点、第三方渲染库或浏览器绘制开销。

AI 应用尤其容易出现以下情况：消息列表持续增长、大模型不断返回内容片段、Markdown 内容重复解析、Agent 执行状态频繁变化以及工业图表持续接收新数据。

优化的前提是理解重新渲染的成本，并通过性能分析定位实际瓶颈，而不是默认所有重新渲染都是问题。

### 11.2 React.memo

`React.memo` 用于减少组件在 Props 未发生变化时，由父组件重新渲染引起的不必要渲染。

```tsx
import { memo } from "react";

const MessageItem = memo(function MessageItem({
  content
}: {
  content: string;
}) {
  return <p>{content}</p>;
});
```

默认情况下，`memo` 使用 `Object.is()` 比较各个 Props。

但是，当组件自身的 State 更新，或者它订阅的 Context 发生变化时，即使 Props 没有变化，组件仍然可以重新渲染。

`memo` 是性能优化机制，而不是阻止组件渲染的绝对保证。（[React — memo](https://react.dev/reference/react/memo)）

### 11.3 useMemo

`useMemo` 用于在依赖项未变化时复用之前的计算结果。

```tsx
import { useMemo } from "react";

const filteredMessages = useMemo(() => {
  return messages.filter(message =>
    message.content.includes(keyword)
  );
}, [messages, keyword]);
```

适合计算开销较大，并且依赖项不总是随组件渲染发生变化的场景。

对于简单的加减运算、字符串拼接和小规模数组操作，通常没有必要使用 `useMemo`。

### 11.4 useCallback

`useCallback` 用于在依赖项未变化时复用函数引用。

```tsx
import { useCallback } from "react";

const handleDelete = useCallback((id: string) => {
  setMessages(prev =>
    prev.filter(message => message.id !== id)
  );
}, []);
```

这对于需要将回调函数传递给使用 `memo` 优化的子组件等场景具有一定价值。

如果没有相应的引用稳定性需求，普通函数通常就足够。

### 11.5 三种缓存优化机制的区别

| 对比维度 | React.memo | useMemo | useCallback |
|---|---|---|---|
| 优化对象 | 组件 | 计算结果 | 函数引用 |
| 使用方式 | 包装组件 | Hook | Hook |
| 比较依据 | Props | 依赖数组 | 依赖数组 |
| 主要用途 | 减少子组件渲染 | 减少重复计算 | 保持函数引用稳定 |

![React 三种缓存优化机制](assets/05-react/10-memoization.svg)

*图 10：React 三种缓存优化机制*

React Compiler 可以自动完成部分组件与值的记忆化优化，减少手动使用上述 API 的需求。但是否获得这些优化取决于项目是否启用相应编译能力，不能仅根据 React 版本判断。

### 11.6 常见性能优化策略

| 问题 | 优先考虑的方法 |
|---|---|
| 局部输入导致整个页面重新渲染 | 将局部 State 移动到更合适的组件 |
| 大量历史消息重复渲染 | 合理拆分组件，必要时使用 memo |
| Markdown 重复解析 | 根据实际成本缓存解析结果 |
| 大规模列表导致页面卡顿 | 列表虚拟化 |
| 高频数据导致更新压力 | 合理控制更新频率 |
| 非紧急计算阻塞交互 | 考虑 useTransition 或 useDeferredValue |
| 无法确定性能瓶颈 | 使用 React DevTools Profiler |

对于 AI 全栈开发，性能优化应优先关注组件边界、状态作用范围、数据更新频率和昂贵的渲染计算，而不是过早研究底层调度源码。

## 12. React 在 AI 全栈开发中的应用

### 12.1 AI 应用中的常见组件设计

React 核心机制可以直接映射到 AI 产品的不同界面功能。

| 应用场景 | 核心 React 知识 |
|---|---|
| AI 对话输入框 | 受控组件、事件处理 |
| 历史消息列表 | Props、列表渲染、Key |
| 模型选择器 | State、状态提升 |
| 流式文本更新 | 函数式状态更新、不可变更新 |
| 停止生成 | 事件处理、Ref |
| 会话切换 | 组件身份、Effect Cleanup |
| RAG 引用展示 | 条件渲染、组件组合 |
| Agent 执行状态 | useReducer、条件渲染 |
| 工业数据看板 | Effect、Ref、性能优化 |
| 跨页面用户配置 | Context |

这些应用场景并不需要完全不同的前端开发机制，本质上都是将业务数据、交互状态与用户界面建立正确的对应关系。

### 12.2 Agent 状态与界面呈现

AI Agent 的执行通常包含多个阶段。前端可以通过状态模型描述其执行过程，再根据状态展示不同的界面。

![设备故障诊断 Agent 的四种状态及对应界面](assets/05-react/11-agent-state-ui.svg)

*静态示意：切换 State 时 React 声明式界面的变化（原交互演示的四种状态）。*

上述示意只模拟前端状态与界面的对应关系，不执行真实 Agent 任务。

在实际应用中，Agent 真实执行状态由后端系统负责，React 根据接收到的事件更新相应的前端状态，再呈现加载动画、执行步骤、错误信息或最终结果。

前端的状态管理不能替代后端任务管理，也不能作为判断 Agent 实际执行成功的唯一依据。

## 13. 常见问题与排查方法

| 问题现象 | 可能原因 | 排查方向 |
|---|---|---|
| 修改数组后页面没有更新 | 直接修改旧 State | 使用不可变更新 |
| 调用 setter 后仍读取旧值 | State Snapshot | 理解渲染快照 |
| 连续更新时数据丢失 | 多次使用同一个旧状态 | 使用函数式更新 |
| Effect 无限执行 | Effect 更新了 State，并导致依赖再次变化 | 检查依赖和同步职责 |
| 开发环境重复执行 Effect | StrictMode 的额外检查 | 检查 Cleanup |
| 切换会话后显示旧消息 | 异步请求竞态 | 取消请求、忽略过期响应 |
| 列表删除后组件状态错位 | Key 不稳定 | 使用稳定业务 ID |
| 输入框无法输入 | value 没有在 onChange 中正确更新 | 检查受控组件逻辑 |
| 组件状态意外重置 | Key、类型或组件树位置变化 | 检查组件身份 |
| 事件回调读取旧状态 | 陈旧闭包 | 检查依赖、函数式更新或 Ref |
| AI 输出过程中页面卡顿 | 高频更新、昂贵计算或大量组件渲染 | 使用 Profiler 定位瓶颈 |

## 14. 知识自检

**1. React 的声明式编程是什么意思？**

开发者根据 Props、State 等数据描述界面应该是什么样子，由 React 负责计算并应用必要的界面更新。

**2. Props 与 State 有什么区别？**

Props 是组件的外部输入，State 是 React 为组件管理的状态。两者都不应直接修改。

**3. 为什么调用 setState 后立即读取 State，可能仍然得到旧值？**

因为当前函数访问的是本次渲染的状态快照，状态更新不会改变已有渲染中的状态绑定。

**4. 为什么不能直接修改 State 中的对象或数组？**

直接修改可能破坏已有状态快照，并且无法通过引用比较正确体现变化。React 状态更新应创建发生变化的数据的新引用。

**5. React 重新渲染是否一定会修改真实 DOM？**

不一定。重新渲染是重新计算界面描述，只有在存在需要提交的变化时才需要修改相应 DOM。

**6. Key 的主要作用是什么？**

帮助 React 识别元素或组件的身份，正确处理列表更新、组件匹配和状态保留。

**7. 为什么 Hooks 不能随意放在条件判断中？**

常规 Hooks 需要保持不同渲染之间的调用顺序一致，以便 React 正确关联对应的 Hook 状态。

**8. useEffect 的主要职责是什么？**

在组件提交后与外部系统建立和维护同步关系，并在适当时机清理旧的同步关系。

**9. useState 与 useRef 有什么区别？**

两者都可以跨渲染保存数据，但 State 更新可以请求重新渲染，修改 Ref 不会主动触发重新渲染。

**10. React.memo、useMemo 和 useCallback 有什么区别？**

分别用于组件渲染优化、计算结果缓存和函数引用缓存。

**11. 为什么 AI 流式输出经常使用函数式状态更新？**

因为新内容需要基于之前的内容进行追加。函数式更新可以减少因使用旧状态快照而导致的数据覆盖问题。

**12. 如何理解 React 的单向数据流？**

父组件通过 Props 向下传递数据，子组件通过事件回调通知状态所有者，状态所有者负责更新数据。

## 15. 本篇教程知识体系与学习重点

![React 核心思想、机制、逻辑组织与 AI 产品界面开发的知识体系](assets/05-react/12-knowledge-map.svg)

对于 AI 全栈开发岗位，本篇最值得重点掌握的是 **Props 与 State、状态快照、不可变更新、Render 与 Commit、Hooks 使用规则、Effect 依赖与清理、组件组合以及受控表单**。

Fiber 源码、复杂调度算法、React 编译器内部实现和高级渲染优化暂时不需要深入学习。

完成本篇后，可以继续学习 [FE-06《前端应用组织与状态管理》](06-frontend-application.md)和 [FE-07《前端工具链与样式工程》](07-frontend-toolchain.md)，并进一步学习 [FE-08《AI 产品交互与流式界面》](08-ai-product-ui.md)。

## 参考资料

以下以 React 官方文档为主，查阅日期为 2026 年 11 月 30 日。

| 参考资料 | 主要内容 |
|---|---|
| [React — Quick Start](https://react.dev/learn) | React 核心知识 |
| [React — Describing the UI](https://react.dev/learn/describing-the-ui) | 组件与 JSX |
| [React — Passing Props to a Component](https://react.dev/learn/passing-props-to-a-component) | Props 与组件组合 |
| [React — Rendering Lists](https://react.dev/learn/rendering-lists) | 列表渲染与 Key |
| [React — Render and Commit](https://react.dev/learn/render-and-commit) | 渲染与提交机制 |
| [React — State as a Snapshot](https://react.dev/learn/state-as-a-snapshot) | 状态快照 |
| [React — Queueing a Series of State Updates](https://react.dev/learn/queueing-a-series-of-state-updates) | 状态更新队列与批处理 |
| [React — Updating Arrays in State](https://react.dev/learn/updating-arrays-in-state) | 不可变状态更新 |
| [React — Preserving and Resetting State](https://react.dev/learn/preserving-and-resetting-state) | 组件身份与状态保留 |
| [React — Rules of Hooks](https://react.dev/reference/rules/rules-of-hooks) | Hooks 使用规则 |
| [React — Built-in React Hooks](https://react.dev/reference/react/hooks) | React 内置 Hooks |
| [React — Synchronizing with Effects](https://react.dev/learn/synchronizing-with-effects) | Effect 同步机制 |
| [React — You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect) | Effect 使用边界 |
| [React — Sharing State Between Components](https://react.dev/learn/sharing-state-between-components) | 状态提升 |
| [React — Reusing Logic with Custom Hooks](https://react.dev/learn/reusing-logic-with-custom-hooks) | 自定义 Hooks |
| [React — memo](https://react.dev/reference/react/memo) | 组件渲染优化 |
| [React — StrictMode](https://react.dev/reference/react/StrictMode) | 开发环境检查机制 |
