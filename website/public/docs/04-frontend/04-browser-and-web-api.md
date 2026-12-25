---
read_date: null
is_read: false
mastery: null
---

# 浏览器与 Web API

- **教程 ID：** FE-04
- **学习优先级：** P0（核心）
- **前置知识：** [FE-02 JavaScript 语言与异步机制](02-javascript.md)、[CS-04 Web 通信协议](../01-foundations/04-web-protocols.md)
- **所属模块：** 前端开发
- **最后更新日期：** 2026-11-30

## 1. 学习目标与适用范围

浏览器不仅是网页的展示工具，也是现代前端应用的运行环境。React、TypeScript 等技术最终需要借助浏览器提供的能力，实现页面渲染、用户交互、网络通信、本地数据存储和文件处理。

对于 AI 全栈开发工程师而言，学习浏览器相关知识的主要目的不是研究浏览器内核，而是理解前端应用如何运行、如何与后端服务交互，以及如何定位实际开发中的问题。

本篇教程主要涵盖以下内容。

| 知识模块 | 学习目标 | 掌握程度 |
|---|---|---|
| 浏览器运行机制 | 理解网页加载与渲染过程 | 理解原理 |
| DOM 操作 | 理解 JavaScript 如何访问和修改页面 | 熟练掌握 |
| DOM 事件 | 掌握事件传播与用户交互机制 | 熟练掌握 |
| Fetch API | 实现前后端数据通信 | 熟练掌握 |
| 同源策略与 CORS | 理解并解决跨源访问问题 | 熟练掌握 |
| 浏览器存储 | 理解不同存储方式及其适用场景 | 熟练掌握 |
| HTTP 缓存 | 理解浏览器资源复用机制 | 理解原理 |
| 请求取消 | 掌握 AbortController 的使用 | 熟练掌握 |
| 其他常用 Web API | 了解文件、流式读取等浏览器能力 | 掌握常用接口 |
| 开发者工具 | 定位前端运行与通信故障 | 熟练掌握 |

本篇不重复 JavaScript 语言与事件循环、HTTP 协议、后端认证与流式服务端实现，也不深入浏览器内核源码、复杂渲染优化或 React 状态管理。

## 2. 浏览器与 Web API 概述

### 2.1 浏览器的主要职责

浏览器负责从服务器获取网页资源，执行 JavaScript 程序，将 HTML 和 CSS 转换为可视化页面，并提供用户与 Web 应用之间的交互环境。

从功能上看，现代浏览器主要包含以下组成部分。

| 组成部分 | 主要职责 |
|---|---|
| 用户界面 | 地址栏、标签页、导航按钮等 |
| 渲染引擎 | 解析 HTML、CSS，计算页面布局并绘制页面 |
| JavaScript 引擎 | 解析和执行 JavaScript 代码 |
| 网络模块 | 发起网络请求、管理连接与缓存 |
| 数据存储模块 | 管理 Cookie、Web Storage、IndexedDB 等数据 |
| 安全机制 | 实现同源策略、权限控制、进程隔离等 |
| Web API | 向 JavaScript 程序提供浏览器能力 |

例如，Chrome 使用 Blink 渲染引擎和 V8 JavaScript 引擎。两者职责不同：前者主要负责网页渲染，后者主要负责 JavaScript 执行。

现代浏览器通常采用多进程架构，将页面渲染、网络通信等工作交由不同进程或线程处理。具体划分因浏览器实现而异。

### 2.2 JavaScript 与 Web API 的区别

JavaScript 语言本身并不包含操作网页、发送 HTTP 请求、读取本地文件等全部能力。这些功能由运行环境提供。

ECMAScript 定义 JavaScript 的核心语言机制，而 Web API 则是浏览器向程序提供的一系列接口。

| 类别 | 代表性接口 |
|---|---|
| JavaScript 语言 | Object、Array、Map、Promise、JSON |
| DOM API | document、querySelector、createElement |
| 网络通信 API | fetch、WebSocket、EventSource |
| 数据存储 API | localStorage、sessionStorage、IndexedDB |
| 文件处理 API | File、Blob、FormData |
| 浏览器环境 API | window、location、history、navigator |
| 任务与渲染 API | setTimeout、requestAnimationFrame、Worker |

因此，即使浏览器和 Node.js 都能够运行 JavaScript，它们所提供的运行环境和可用 API 也不完全相同。

在 AI 全栈应用中，可以将其理解为以下层次关系。

![前端应用与浏览器能力之间的关系](assets/04-browser-and-web-api/01-browser-api-layers.svg)

*图 1：前端应用与浏览器能力之间的关系*

React 并没有取代浏览器，而是在浏览器能力之上建立了更加方便的组件化开发方式。

## 3. 浏览器加载与渲染机制

### 3.1 网页加载过程

当用户在浏览器中输入 URL 并访问一个 Web 应用时，浏览器需要完成网络通信、资源获取、代码执行和页面渲染等操作。

以 React + FastAPI 应用为例，简化过程如下：

![浏览器加载与运行 Web 应用的简化过程](assets/04-browser-and-web-api/02-page-loading.svg)

*图 2：浏览器加载与运行 Web 应用的简化过程*

实际过程中，资源下载、HTML 解析、JavaScript 执行和页面渲染可能交错进行，并不严格按照上述步骤串行完成。

网络连接、DNS 和 HTTP 的相关原理见 [CS-03《计算机网络》](../01-foundations/03-computer-networks.md)和 [CS-04《Web 通信协议》](../01-foundations/04-web-protocols.md)。

### 3.2 浏览器渲染流水线

浏览器需要将 HTML、CSS 等资源转换为屏幕上的像素，这一过程涉及关键渲染路径（Critical Rendering Path）。[MDN — Critical Rendering Path](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Critical_rendering_path)

![浏览器渲染流水线的概念模型](assets/04-browser-and-web-api/03-rendering-pipeline.svg)

*图 3：浏览器渲染流水线的概念模型*

| 阶段 | 主要作用 |
|---|---|
| DOM（Document Object Model） | 描述网页的文档结构 |
| CSSOM（CSS Object Model） | 描述 CSS 样式规则 |
| Render Tree | 根据文档和样式建立渲染所需的结构 |
| Layout | 计算元素的位置和尺寸 |
| Paint | 生成文字、颜色、边框、阴影等绘制内容 |
| Composite | 将相关图层合成为最终显示画面 |

上述过程是便于理解的概念模型，不同浏览器内部的渲染流水线可能更加复杂。

JavaScript 可以修改 DOM 和 CSS 样式，因此也可能影响后续渲染过程。

### 3.3 重排、重绘与合成

页面发生变化时，浏览器不一定需要重新执行全部渲染步骤。

| 概念 | 含义 | 常见触发场景 |
|---|---|---|
| 重排（Reflow / Layout） | 重新计算元素的位置与尺寸 | 修改宽度、高度、增加 DOM 节点 |
| 重绘（Repaint） | 更新元素的绘制内容 | 修改文字颜色、背景颜色 |
| 合成（Composite） | 重新组合相关图层 | 某些 transform、opacity 变化 |

通常，涉及布局的更新需要更多渲染工作，但实际开销取决于页面结构和浏览器优化。`transform` 和 `opacity` 在适当条件下可以仅触发合成，但并非绝对如此。

例如，以下代码交替读取布局信息和修改元素尺寸，可能迫使浏览器频繁同步计算布局。

```javascript
for (const element of elements) {
  const width = element.offsetWidth;
  element.style.width = `${width + 10}px`;
}
```

更合理的思路是集中读取布局信息，再集中修改样式，减少不必要的布局计算。

### 3.4 JavaScript 与页面卡顿

网页中的 JavaScript 执行、DOM 操作和部分渲染工作通常共享页面主线程（Main Thread）。

如果 JavaScript 长时间占用主线程，即使网络请求采用异步方式，页面也可能出现卡顿、输入延迟和滚动不流畅。

在 AI 应用中，常见的性能问题包括：

- 每收到一小段模型输出就重新解析全部 Markdown 内容。
- 对话历史过长，导致页面存在大量 DOM 节点。
- 高频更新图表或 Agent 运行状态。
- 在主线程执行大量数据计算。

工程中可以通过批量更新、减少不必要的渲染、列表虚拟化以及 Web Worker 等方式改善性能。

React 的具体渲染与状态更新机制将在 FE-05 中介绍，AI 流式界面的更新策略则归 FE-08。

## 4. DOM 操作

### 4.1 DOM 的作用

DOM（Document Object Model，文档对象模型）是浏览器对 HTML 文档建立的对象化表示。JavaScript 可以通过 DOM API 查询、修改、创建和删除页面元素。

HTML 与 DOM 的区别在于，HTML 是描述网页结构的标记文本，而 DOM 是浏览器运行过程中可以被程序访问和修改的对象结构。

例如：

```html
<div id="chat">
  <p>欢迎使用 AI 助手</p>
  <button id="send">发送</button>
</div>
```

对应的简化 DOM 结构为：

```text
div#chat
├── p
│   └── 欢迎使用 AI 助手
└── button#send
    └── 发送
```

### 4.2 常用 DOM API

| API | 作用 |
|---|---|
| `document.getElementById()` | 根据 ID 查找元素 |
| `document.querySelector()` | 查询第一个匹配选择器的元素 |
| `document.querySelectorAll()` | 查询所有匹配的元素 |
| `document.createElement()` | 创建元素 |
| `element.append()` | 添加子节点或文本 |
| `element.remove()` | 删除元素 |
| `element.textContent` | 读取或设置文本内容 |
| `element.innerHTML` | 读取或设置 HTML 内容 |
| `element.classList` | 管理 CSS 类 |
| `element.closest()` | 查找自身或最近的匹配祖先元素 |
| `element.getAttribute()` | 获取元素属性 |

例如，在对话区域中添加一条消息：

```javascript
const chat = document.querySelector("#chat");

const message = document.createElement("p");
message.textContent = "正在分析你的问题……";

chat.append(message);
```

### 4.3 textContent 与 innerHTML

二者是 AI 应用开发中需要特别区分的 DOM 属性。

```javascript
const content = "<strong>分析完成</strong>";

element.textContent = content;
```

浏览器会将内容作为普通文本展示。

```javascript
element.innerHTML = content;
```

浏览器会将内容解析为 HTML 元素，并显示加粗后的文字。

| 属性 | 内容处理方式 | 适用场景 |
|---|---|---|
| `textContent` | 普通文本 | 用户消息、普通模型输出 |
| `innerHTML` | HTML 解析 | 可信或经过安全清洗的 HTML |

大模型输出、检索文档内容和用户输入都应被视为不可信数据。直接将这些内容赋值给 `innerHTML` 可能引入跨站脚本攻击（XSS）风险。

对于 React 应用，通常通过组件和状态声明页面结构，而不是频繁手动修改 DOM。但理解 DOM 仍然是掌握 React、事件处理和页面调试的基础。

## 5. DOM 事件机制

### 5.1 什么是 DOM 事件

事件（Event）表示浏览器或页面中发生的某种行为，例如用户点击按钮、修改输入框、提交表单或者调整窗口大小。

JavaScript 可以注册事件监听器，在事件发生时执行对应的处理逻辑。

```javascript
const button = document.querySelector("#send");

button.addEventListener("click", () => {
  console.log("发送消息");
});
```

常见事件包括：

| 事件 | 触发场景 |
|---|---|
| `click` | 点击元素 |
| `input` | 输入内容发生变化 |
| `change` | 表单控件的值发生并提交变化 |
| `submit` | 表单提交 |
| `keydown` | 按下键盘按键 |
| `focus` / `blur` | 获得或失去焦点 |
| `scroll` | 滚动 |
| `resize` | 窗口尺寸变化 |
| `DOMContentLoaded` | HTML 解析完成，相关延迟脚本已执行 |
| `load` | 页面及相关依赖资源加载完成 |

### 5.2 事件捕获与事件冒泡

由于 HTML 元素存在父子关系，一个事件发生后，可能不仅触发目标元素上的监听器，还会沿 DOM 结构传播。

对于典型的 `click` 事件，其传播过程分为三个阶段：

![DOM 事件传播的三个阶段](assets/04-browser-and-web-api/04-dom-event-propagation.svg)

*图 4：DOM 事件传播的三个阶段*

1. 捕获阶段（Capturing Phase）：事件从外层祖先节点向目标元素传播。
2. 目标阶段（Target Phase）：事件到达目标元素。
3. 冒泡阶段（Bubbling Phase）：对于支持冒泡的事件，事件从目标元素向祖先节点传播。

`addEventListener()` 默认不注册捕获阶段监听器。可以通过 `capture: true` 注册捕获监听器。

```javascript
parent.addEventListener("click", handler, {
  capture: true
});
```

并非所有事件都支持冒泡，例如 `focus` 和 `blur` 默认不冒泡。[MDN — Event Bubbling](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Event_bubbling)

### 5.3 事件对象与常用控制方法

事件处理函数可以接收一个 Event 对象。

| 属性或方法 | 作用 |
|---|---|
| `event.target` | 事件的目标对象 |
| `event.currentTarget` | 当前正在执行监听器的对象 |
| `event.preventDefault()` | 取消可取消事件的默认行为 |
| `event.stopPropagation()` | 阻止事件继续传播 |
| `event.stopImmediatePropagation()` | 同时阻止当前对象上后续监听器执行和事件继续传播 |

例如，AI 聊天页面通常希望表单提交后通过 JavaScript 请求后端，而不是触发浏览器默认的表单提交和页面导航。

```javascript
form.addEventListener("submit", (event) => {
  event.preventDefault();

  // 调用 API 发送消息
});
```

需要注意，`preventDefault()` 不会自动阻止事件传播，`stopPropagation()` 也不会自动取消浏览器的默认行为。

### 5.4 事件委托

事件委托（Event Delegation）是利用事件传播机制，将多个子元素的事件交给共同祖先元素统一处理的方法。

例如，一个聊天历史列表可能包含许多删除按钮。如果为每个按钮单独注册监听器，就需要随着列表变化维护多个监听器。

采用事件委托，可以在列表容器上统一监听点击事件。

```javascript
const list = document.querySelector("#history");

list.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;

  const button = event.target.closest("[data-delete]");

  if (!button || !list.contains(button)) return;

  const id = button.dataset.delete;

  console.log("删除会话：", id);
});
```

这种方式特别适合动态列表，因为后续新增的子元素通常也能够复用已有的父级监听器。[MDN — Event Bubbling](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Event_bubbling#event_delegation)

### 5.5 事件监听器的生命周期

事件监听器应当在不再需要时进行清理。

```javascript
function handleResize() {
  console.log(window.innerWidth);
}

window.addEventListener("resize", handleResize);

// 不再需要监听时
window.removeEventListener("resize", handleResize);
```

`addEventListener()` 还支持 `once`、`passive`、`signal` 等选项，分别用于一次性监听、声明不取消默认行为及通过取消信号移除监听器。

在 React 应用中，全局事件监听器的注册与清理通常需要结合组件生命周期和 Effect 机制处理。

## 6. Fetch API 与前后端通信

### 6.1 Fetch API 的基本概念

Fetch API 是浏览器提供的现代网络请求接口，也是前端调用 FastAPI 等后端服务的基础能力。

`fetch()` 返回一个 Promise，当响应状态和响应首部可用时，Promise 可以完成，而此时响应体可能尚未完整接收。

因此，获取响应和读取响应内容是两个不同的异步操作。

```javascript
const response = await fetch("/api/conversations");
const data = await response.json();

console.log(data);
```

其通信过程如下：

![浏览器 Fetch API 与后端服务的通信关系](assets/04-browser-and-web-api/05-fetch-communication.svg)

*图 5：浏览器 Fetch API 与后端服务的通信关系*

### 6.2 GET 与 POST 请求

GET 请求通常用于查询资源。

```javascript
const response = await fetch("/api/conversations");
const data = await response.json();
```

POST 请求通常用于提交数据或创建资源。

```javascript
const response = await fetch("/api/chat", {
  method: "POST",
  headers: {
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    message: "请分析设备故障原因"
  })
});
```

上述示例假设对应后端接口已经存在。

Fetch 的常用配置项如下。

| 配置项 | 作用 |
|---|---|
| `method` | HTTP 请求方法 |
| `headers` | 请求首部 |
| `body` | 请求体 |
| `credentials` | 控制浏览器凭据的使用 |
| `mode` | 控制请求的跨源访问模式 |
| `cache` | 控制浏览器 HTTP 缓存行为 |
| `signal` | 传递请求取消信号 |

### 6.3 Request 与 Response 对象

Fetch API 使用 Request 和 Response 对象描述网络请求与响应。

其中，Response 对象的常用属性和方法包括：

| 属性或方法 | 作用 |
|---|---|
| `response.status` | HTTP 状态码 |
| `response.ok` | 状态码是否处于 200～299 |
| `response.headers` | 响应首部 |
| `response.json()` | 读取并解析 JSON |
| `response.text()` | 读取文本 |
| `response.blob()` | 读取 Blob 数据 |
| `response.arrayBuffer()` | 读取二进制数据 |
| `response.body` | 获取响应体的可读流，若不存在则为 null |

响应体通常只能被消费一次。例如，调用 `response.json()` 后，不能直接再次调用 `response.text()` 读取同一响应体。如果确实需要分别读取，可以在消费之前使用 `response.clone()`，但不应随意复制大型流式响应。

### 6.4 Fetch 的异常处理

**Fetch 最容易出现的错误，是误认为 HTTP 404 或 500 会自动导致 Promise 拒绝。**

实际上，只要浏览器能够取得并向 JavaScript 提供 HTTP 响应，Fetch 通常就会返回 Response 对象，即使 HTTP 状态码表示错误。因此需要主动检查 `response.ok`。[MDN — Using the Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch)

```javascript
async function requestJSON(url, options = {}) {
  const response = await fetch(url, options);

  if (!response.ok) {
    throw new Error(`HTTP Error: ${response.status}`);
  }

  if (response.status === 204) {
    return null;
  }

  return await response.json();
}
```

上述函数适用于成功响应遵循 JSON 接口契约或返回 204 的场景，是一个最小化的请求封装。

```javascript
try {
  const data = await requestJSON("/api/conversations");

  console.log(data);
} catch (error) {
  console.error("请求失败：", error);
}
```

在实际应用中，需要区分以下几类错误。

| 错误类型 | 典型场景 | 处理方向 |
|---|---|---|
| 网络错误 | 网络中断、DNS 失败 | 提示网络异常 |
| HTTP 错误 | 401、404、500 | 根据状态码处理 |
| 跨源访问错误 | CORS 配置不正确 | 检查浏览器和后端配置 |
| 数据解析错误 | 预期 JSON，实际返回 HTML | 检查接口响应格式 |
| 业务错误 | 模型运行失败、任务被拒绝 | 根据业务契约处理 |
| 主动取消 | 用户停止生成 | 进入取消状态 |

HTTP 请求成功也不代表 AI 业务任务成功。例如，后端可以返回 HTTP 200，但响应中的 Agent 执行结果仍可能表示任务失败。

### 6.5 Fetch 与 Axios 的区别

Axios 是常见的第三方 HTTP 客户端库。

| 对比维度 | Fetch | Axios |
|---|---|---|
| 来源 | 浏览器原生 API | 第三方库 |
| 额外依赖 | 不需要 | 需要 |
| JSON 响应 | 通常显式调用 `json()` | 通常自动转换 |
| 非 2xx 响应 | 默认不会因此拒绝 Promise | 默认拒绝 Promise |
| 请求拦截器 | 自行封装 | 内置支持 |
| 超时与取消 | AbortSignal 等机制 | timeout、AbortSignal |
| 响应流读取 | 原生支持 Streams API | 取决于适配器和运行环境 |

对于 AI 全栈开发，建议首先掌握原生 Fetch。Axios 可以作为常规业务接口请求的可选工具，而不是必须学习的额外技术栈。

## 7. 同源策略与 CORS

### 7.1 什么是同源

源（Origin）通常由 URL 的三个部分组成：

$$
\text{Origin}=(\text{Scheme},\text{Host},\text{Port})
$$

即协议方案、主机和有效端口。

以 `http://localhost:5173` 为基准：

| URL | 是否同源 | 原因 |
|---|---|---|
| `http://localhost:5173/chat` | 是 | 仅路径不同 |
| `http://localhost:5173/api` | 是 | 仅路径不同 |
| `http://localhost:8000` | 否 | 端口不同 |
| `https://localhost:5173` | 否 | 协议不同 |
| `http://127.0.0.1:5173` | 否 | 主机不同 |

同源判断不包含 URL 的路径、查询参数和片段。[MDN — Same-origin Policy](https://developer.mozilla.org/en-US/docs/Web/Security/Same-origin_policy)

### 7.2 同源策略

同源策略（Same-Origin Policy，SOP）是浏览器的重要安全机制，用于限制不同源之间的数据访问。

假设用户已经登录某个企业管理平台，如果任意其他网站都能通过 JavaScript 读取企业平台返回的用户数据，就会产生严重的隐私和安全问题。

同源策略限制此类未经授权的跨源读取以及 DOM、存储等资源访问。

但同源策略并不意味着浏览器禁止所有跨源请求。例如，网页通常可以加载其他网站的图片，某些跨源表单请求也可以发送。

因此，应当区分：

**跨源请求是否能够发送，与 JavaScript 是否能够读取跨源响应，是两个不同的问题。**

### 7.3 什么是 CORS

CORS（Cross-Origin Resource Sharing，跨源资源共享）是一种基于 HTTP 首部的机制，允许服务器声明哪些源可以访问相应资源，由浏览器负责执行相关限制。

这是前后端分离开发中非常常见的问题。

例如：

- React 开发服务器：`http://localhost:5173`
- FastAPI 后端服务：`http://localhost:8000`

虽然二者都运行在本地，但因为端口不同，属于不同的源。

![不需要预检时，浏览器的跨源响应访问控制](assets/04-browser-and-web-api/06-cors-response-control.svg)

*图 6：不需要预检时，浏览器的跨源响应访问控制*

服务器可以通过以下响应首部允许特定前端源访问。

```http
Access-Control-Allow-Origin: http://localhost:5173
```

如果浏览器没有收到符合要求的 CORS 响应首部，就可能阻止前端 JavaScript 读取响应。

### 7.4 简单请求与预检请求

并非所有跨源请求都会直接发送实际业务请求。

对于满足 CORS 安全列表条件的请求，浏览器通常可以直接发送。例如，采用常见 GET 方法且没有额外非安全列表请求首部的请求。

但在下列典型情况下，浏览器通常需要先发起预检请求（Preflight Request）：

- 使用 PUT、PATCH、DELETE 等方法。
- 使用 `Content-Type: application/json`。
- 携带 `Authorization` 等非安全列表请求首部。

预检使用 HTTP OPTIONS 方法，用来确认服务器是否允许后续实际请求。

![CORS 预检请求的工作机制](assets/04-browser-and-web-api/07-cors-preflight.svg)

*图 7：CORS 预检请求的工作机制*

常见的 CORS 响应首部包括：

| 首部 | 作用 |
|---|---|
| `Access-Control-Allow-Origin` | 允许访问的源 |
| `Access-Control-Allow-Methods` | 允许的请求方法 |
| `Access-Control-Allow-Headers` | 允许的请求首部 |
| `Access-Control-Allow-Credentials` | 是否允许携带凭据的跨源访问 |
| `Access-Control-Expose-Headers` | 允许 JavaScript 读取的额外响应首部 |
| `Access-Control-Max-Age` | 预检结果允许缓存的时间 |

预检结果可以被浏览器缓存，因此同类跨源请求不一定每次都发送 OPTIONS。[MDN — CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS)

### 7.5 Fetch 跨源请求模式

Fetch 提供了 `mode` 配置。

| 模式 | 含义 |
|---|---|
| `cors` | 使用 CORS 机制，普通 Fetch 请求的默认模式 |
| `same-origin` | 仅允许同源请求 |
| `no-cors` | 在受限条件下允许跨源请求，但跨源响应对 JS 不透明 |

一个常见错误是遇到 CORS 问题后，将 `mode` 设置为 `no-cors`。

```javascript
fetch(url, {
  mode: "no-cors"
});
```

这种方式通常无法解决业务 API 的跨源访问问题，因为获得的跨源不透明响应（Opaque Response）不能正常读取状态码、首部和响应体。

正确做法是配置服务器 CORS 策略，或者通过同源代理访问后端。

### 7.6 跨源请求与 Cookie

Fetch 的 `credentials` 配置控制浏览器凭据的发送及相关响应凭据的处理。

| 配置 | 含义 |
|---|---|
| `same-origin` | 默认值，同源请求使用凭据 |
| `include` | 允许跨源请求使用凭据 |
| `omit` | 不使用浏览器管理的凭据 |

例如，跨源访问基于 Cookie 的用户接口：

```javascript
const response = await fetch(
  "http://localhost:8000/api/me",
  {
    credentials: "include"
  }
);
```

对于携带凭据的跨源访问，服务器需要返回相应首部：

```http
Access-Control-Allow-Origin: http://localhost:5173
Access-Control-Allow-Credentials: true
```

此时 `Access-Control-Allow-Origin` 不能使用 `*`。

Cookie 是否实际发送还受到 Domain、Path、Secure、SameSite 属性以及浏览器隐私策略等因素影响。设置 `credentials: "include"` 并不意味着所有 Cookie 都一定能够发送。[MDN — Using the Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch)、[MDN — CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS)

Cookie 与 Session、JWT 的认证方案见 [BE-09 认证、授权与会话管理](../03-backend/09-authentication-and-authorization.md)。

### 7.7 FastAPI 中的 CORS 配置

FastAPI 可以通过 CORSMiddleware 配置允许访问的前端源。

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Content-Type", "Authorization"],
)
```

上述示例适用于本地前后端分离开发。生产环境应根据实际部署地址配置允许访问的源、方法和首部，而不是无条件允许所有来源。

### 7.8 同源代理方案

除了配置 CORS，也可以通过反向代理使浏览器始终访问同一个源。

![通过反向代理实现同源访问](assets/04-browser-and-web-api/08-same-origin-proxy.svg)

*图 8：通过反向代理实现同源访问*

此时，前端可以直接使用：

```javascript
fetch("/api/conversations");
```

浏览器看到的是同源请求，而代理服务器负责将请求转发至内部 FastAPI 服务。

本地开发可以采用 Vite 开发代理，生产环境可以采用 Nginx 等反向代理。

需要强调的是，**CORS 不是身份认证、授权机制或完整的 CSRF 防护措施，也不能阻止非浏览器客户端直接调用后端接口。** 后端仍然必须独立实施认证和访问控制。

## 8. 浏览器数据存储

### 8.1 常见存储方式

浏览器提供了多种客户端存储机制，用于保存用户偏好、会话信息、临时数据和离线数据。

| 存储方式 | 生命周期 | 数据形式 | 自动随 HTTP 请求发送 |
|---|---|---|---|
| Cookie | 取决于有效期和会话策略 | 字符串 | 符合条件时发送 |
| localStorage | 通常跨浏览器会话保留 | 字符串键值对 | 否 |
| sessionStorage | 当前标签页会话 | 字符串键值对 | 否 |
| IndexedDB | 通常持久化，受配额与清理策略影响 | 结构化数据 | 否 |
| JavaScript 内存 | 当前页面运行期间 | JS 对象 | 否 |

这些存储方式并不能替代后端数据库。用户可以清理浏览器数据，浏览器也可能限制存储空间或执行数据清理。

### 8.2 localStorage

localStorage 用于保存通常需要跨页面刷新、跨浏览器会话保留的小型数据。

```javascript
localStorage.setItem("theme", "dark");

const theme = localStorage.getItem("theme");

localStorage.removeItem("theme");
```

Web Storage 只能直接存储字符串。如果需要保存对象，可以使用 JSON 序列化。

```javascript
const settings = {
  theme: "dark",
  language: "zh-CN"
};

localStorage.setItem(
  "settings",
  JSON.stringify(settings)
);
```

读取数据：

```javascript
const raw = localStorage.getItem("settings");

const settings = raw ? JSON.parse(raw) : null;
```

实际应用还需要考虑数据格式异常、存储权限和配额不足等情况。

### 8.3 sessionStorage

sessionStorage 与 localStorage 的 API 基本相同，但其存储范围与源及顶层标签页会话相关。

```javascript
sessionStorage.setItem(
  "currentConversation",
  "conversation_001"
);
```

页面刷新后，sessionStorage 通常仍然存在；结束对应标签页会话后，数据通常不再保留。

| 场景 | 推荐方式 |
|---|---|
| 深色模式偏好 | localStorage |
| 用户界面语言 | localStorage |
| 当前标签页的临时筛选条件 | sessionStorage |
| 临时表单草稿 | sessionStorage |
| 当前请求的加载状态 | JavaScript 内存 |

localStorage 和 sessionStorage 都是同步 API，不适合频繁读写大量数据。[MDN — Web Storage API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API)

### 8.4 IndexedDB

IndexedDB 是浏览器提供的异步客户端数据库，可以保存较大的结构化数据、文件和二进制对象，并支持索引与事务。

它适用于离线应用、大量本地记录和复杂客户端缓存。

对于普通 AI 全栈应用，IndexedDB 不是必须深入掌握的技术。了解其与 localStorage 的区别以及适用场景即可。

### 8.5 AI 应用中的存储选型

| 数据 | 建议存储位置 |
|---|---|
| 用户主题、字体设置 | localStorage |
| 未提交的临时输入 | sessionStorage 或内存 |
| 当前流式生成内容 | 内存 |
| 离线文档及大容量本地缓存 | IndexedDB |
| 用户账户 | 后端数据库 |
| 聊天历史 | 后端数据库 |
| Agent 持久化状态 | 后端数据库或专用状态存储 |
| 临时任务状态 | 后端数据库或 Redis，按可靠性需求选择 |
| 大模型 API Key | 后端安全配置或密钥管理服务 |

**不能将真正需要保密的大模型 API Key 放入前端代码、前端构建环境变量或浏览器存储中。** 因为这些内容可能被终端用户查看。

对于用户认证凭据，不能简单认为 localStorage 是安全的。运行在页面中的恶意脚本可能读取其中的令牌。HttpOnly Cookie 可以降低令牌被 JavaScript 直接读取的风险，但仍需结合其他安全措施。

## 9. HTTP 缓存与浏览器资源管理

### 9.1 浏览器为什么需要缓存

浏览器缓存可以避免重复下载相同的 JavaScript、CSS、图片和其他可缓存资源，从而减少网络传输与服务器负载。

这里所讨论的 HTTP 缓存与 localStorage 不同。HTTP 缓存通常由浏览器按照 HTTP 缓存规则管理，localStorage 则由应用程序主动管理。

### 9.2 HTTP 缓存的两种基本机制

HTTP 缓存中常用的两个概念是强缓存与协商缓存，分别对应缓存新鲜度判断与缓存验证机制。

![典型 HTTP 缓存复用与验证流程](assets/04-browser-and-web-api/09-http-cache-flow.svg)

*图 9：典型 HTTP 缓存复用与验证流程*

对于强缓存，浏览器可以直接复用仍然新鲜且允许复用的缓存资源，而不必再次发送请求。

对于协商缓存，浏览器可以使用 ETag 或 Last-Modified 等验证信息向服务器发送条件请求。如果资源没有变化，服务器可以返回 304 Not Modified，浏览器继续使用已有内容。如果缺少验证器，则通常需要重新获取资源。

具体 HTTP 缓存协议已在 [CS-04](../01-foundations/04-web-protocols.md) 中介绍，本篇重点掌握浏览器中的使用和排查方式。

### 9.3 Cache-Control 常用指令

| 指令 | 含义 |
|---|---|
| `max-age=3600` | 指定资源的新鲜度有效时间 |
| `no-cache` | 可以存储，但复用前必须验证 |
| `no-store` | 不允许缓存存储当前响应 |
| `private` | 不允许共享缓存存储响应 |
| `public` | 明确允许符合条件的共享缓存 |
| `immutable` | 表示资源在新鲜期内不会变化 |

尤其需要区分 `no-cache` 与 `no-store`，前者不是禁止存储缓存，而是要求重新验证。[MDN — HTTP Caching](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching)

### 9.4 Fetch 中的缓存控制

Fetch 可以通过 `cache` 配置影响浏览器 HTTP 缓存行为。

```javascript
const response = await fetch("/api/status", {
  cache: "no-store"
});
```

| 模式 | 作用 |
|---|---|
| `default` | 按正常 HTTP 缓存规则处理 |
| `no-cache` | 对已有缓存执行验证 |
| `no-store` | 不读取、不更新 HTTP 缓存 |
| `reload` | 跳过缓存读取，但允许更新缓存 |
| `force-cache` | 优先复用匹配缓存，包括过期缓存 |

这些配置针对浏览器的 HTTP 缓存，不代表能够清除 React 应用缓存、Service Worker 缓存或后端 Redis 缓存。[MDN — Request.cache](https://developer.mozilla.org/en-US/docs/Web/API/Request/cache)

### 9.5 AI 应用中的缓存策略

| 资源类型 | 建议策略 |
|---|---|
| 带内容哈希的 JS、CSS 文件 | 长时间缓存 |
| HTML 入口文件 | 通常要求重新验证 |
| 公共静态图片 | 根据更新频率缓存 |
| 用户聊天记录 | 按隐私与一致性要求控制私有缓存 |
| 敏感个人数据 | 通常采用 `no-store` |
| LLM 实时生成响应 | 通常避免普通 HTTP 缓存 |
| Agent 运行状态 | 根据实时性要求控制缓存 |

在全栈系统中，HTTP 缓存只是其中一个缓存层次。

![全栈应用中可能存在的多个缓存层次](assets/04-browser-and-web-api/10-cache-layers.svg)

*图 10：全栈应用中可能存在的多个缓存层次*

不同缓存层具有独立的生命周期和失效机制。出现数据未更新的问题时，需要首先判断是哪个层次复用了旧数据。

## 10. 请求取消与超时控制

### 10.1 AbortController 与 AbortSignal

AbortController 是浏览器提供的异步操作取消控制器，可以取消支持 AbortSignal 的操作，例如 Fetch 请求及其响应体消费。

它主要包含两个部分：

| 对象 | 职责 |
|---|---|
| AbortController | 发出取消操作 |
| AbortSignal | 将取消信号传递给异步操作 |

基本用法如下：

```javascript
const controller = new AbortController();

fetch("/api/chat", {
  signal: controller.signal
});

// 取消请求
controller.abort();
```

调用默认的 `abort()` 后，尚未完成的 Fetch 请求或响应体读取通常会因 AbortError 而失败。已经取消的 Signal 不应重新用于新请求。[MDN — AbortController](https://developer.mozilla.org/en-US/docs/Web/API/AbortController)

### 10.2 请求超时控制

Fetch 没有 Axios 风格的 `timeout` 配置项，可以使用 AbortController 和定时器实现超时控制。

```javascript
async function fetchJSONWithTimeout(url, timeout = 10000) {
  const controller = new AbortController();

  const timer = setTimeout(() => {
    controller.abort();
  }, timeout);

  try {
    const response = await fetch(url, {
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error(`HTTP Error: ${response.status}`);
    }

    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}
```

该示例同时约束响应获取和 JSON 响应体读取过程。现代浏览器也可以使用 `AbortSignal.timeout()` 简化超时控制，实际使用时需要考虑目标运行环境的兼容性。

对于长时间运行的 LLM 或 Agent 任务，不能简单地将普通 API 的短超时策略应用到全部流式请求，应根据任务持续时间、连接状态及业务要求进行设计。

### 10.3 请求取消与异步竞态

在搜索、切换会话等场景中，多个请求可能同时运行。

例如：

```text
请求 A：查询会话 A
请求 B：查询会话 B

B 先返回 → 显示会话 B
A 后返回 → 错误覆盖会话 B
```

这种由于异步完成顺序不确定而产生的问题称为竞态条件（Race Condition）。

常见处理方式包括取消旧请求、使用请求序号判断结果是否过期，以及在更新界面前检查结果是否仍然对应当前业务对象。

取消旧请求有助于减少无效工作，但并不保证已经完成的旧操作不会产生影响。因此，对于重要的异步状态更新，仍然需要进行结果有效性检查。

### 10.4 AI 应用中的停止生成

在 AI 对话页面中，用户点击“停止生成”时，通常需要考虑三个层次。

![AI 任务取消涉及的不同层次](assets/04-browser-and-web-api/11-cancellation-layers.svg)

*图 11：AI 任务取消涉及的不同层次*

**前端请求取消不等于后端业务任务取消。**

例如，用户通过 AbortController 停止读取 Agent 的事件流，后端 Agent 仍然可能继续执行任务，甚至继续消耗 Token、调用工具。

对于独立运行的后台任务，通常还需要专门的任务取消接口和服务端取消机制。对于已经完成的数据库写入等副作用，取消请求也不会自动撤销。

服务端取消与断连处理参见 [BE-11 流式响应与实时通信](../03-backend/11-streaming-apis.md)。

## 11. AI 全栈开发中的其他常用 Web API

### 11.1 File、Blob 与 FormData

这些 API 是实现知识库文档上传、图片上传、报告下载等功能的基础。

| API | 作用 |
|---|---|
| File | 表示用户选择的文件，包含文件名等信息 |
| Blob | 表示不可变的原始数据 |
| FormData | 构建包含普通字段和文件的表单请求体 |
| FileReader | 异步读取 File 或 Blob 内容 |
| URL.createObjectURL() | 为 Blob 创建临时访问 URL |
| URL.revokeObjectURL() | 释放相应的临时 URL |

例如，将用户选择的文件上传至后端：

```html
<input id="file" type="file" />
```

```javascript
const input = document.querySelector("#file");
const file = input.files[0];

if (file) {
  const formData = new FormData();

  formData.append("file", file);

  const response = await fetch("/api/documents", {
    method: "POST",
    body: formData
  });

  if (!response.ok) {
    throw new Error(`Upload failed: ${response.status}`);
  }
}
```

使用 FormData 上传文件时，不应手动设置 `Content-Type: multipart/form-data`，因为浏览器需要自动生成用于分隔表单字段的 boundary 参数。[MDN — Using FormData Objects](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest_API/Using_FormData_Objects)

前端文件类型和大小检查可以改善用户体验，但不能替代后端的文件安全验证。

### 11.2 Streams API

Streams API 提供了逐步读取、写入和转换数据流的能力。

对于 AI 应用，最重要的是 ReadableStream，即可读流。

普通 Fetch 响应读取：

```javascript
const data = await response.text();
```

上述方式需要等待整个响应体读取完成。

对于流式响应，可以使用：

```javascript
const reader = response.body.getReader();
```

之后通过 `reader.read()` 逐步获得数据块。

浏览器还提供 TextDecoder 和 TextDecoderStream，用于将字节流转换为文本，并正确处理跨数据块的 UTF-8 字符。

需要明确区分四个不同的概念：

| 概念 | 含义 |
|---|---|
| 网络数据块 | 浏览器从响应流中读取的数据 |
| SSE 事件 | 按 SSE 格式组织的完整事件 |
| Token | 大语言模型处理文本的基本单位 |
| UI 更新 | 前端对显示内容进行的一次更新 |

四者不存在固定的一一对应关系。一次 `reader.read()` 可能包含多个事件，也可能只包含一个事件的一部分。

具体 SSE 解析、流式消息渲染、重连和状态管理在 [FE-08《AI 产品交互与流式界面》](08-ai-product-ui.md)中介绍。

### 11.3 EventSource 与 WebSocket API

浏览器提供了两种常见的持续通信接口。

| API | 主要特点 | AI 应用场景 |
|---|---|---|
| EventSource | 接收 SSE 事件，支持符合条件的自动重连 | Agent 任务事件订阅 |
| Fetch Streaming | 支持 POST 请求体、自定义首部和流式读取 | AI 对话生成 |
| WebSocket | 支持持续双向消息通信 | 实时协作、双向交互 |

原生 EventSource 使用 GET 请求建立连接，不能自由配置 POST 请求体和自定义 Authorization 首部。

```javascript
const source = new EventSource("/api/events");

source.onmessage = (event) => {
  console.log(event.data);
};

// 不再接收事件
source.close();
```

对于需要提交用户问题、模型参数、对话历史等数据的 AI 聊天接口，Fetch Streaming 通常更加灵活。

SSE 和 WebSocket 的协议原理见 [CS-04](../01-foundations/04-web-protocols.md)，服务端实现见 [BE-11](../03-backend/11-streaming-apis.md)。

### 11.4 Web Worker

Web Worker 允许 JavaScript 在独立于页面主线程的工作线程中执行任务。

它适合处理计算密集型工作，例如大型数据文件预处理、复杂数据计算等。

Worker 通常通过 `postMessage()` 与主线程交换消息，不能直接操作页面 DOM。

需要注意，Web Worker 与 JavaScript 异步编程并不相同。异步编程不一定意味着代码运行在其他线程，而 Worker 可以提供独立的执行环境。

对于 AI 全栈岗位，理解其解决的问题即可，暂不需要深入 Worker 池、共享内存和多线程同步机制。

### 11.5 其他常用 API

| API | 主要用途 |
|---|---|
| `URL` / `URLSearchParams` | 构造 URL 和查询参数 |
| History API | 管理浏览器导航历史，支持客户端路由 |
| Clipboard API | 复制模型输出和代码 |
| `requestAnimationFrame()` | 在适当的渲染时机安排界面更新 |
| Page Visibility API | 判断页面是否处于可见状态 |
| IntersectionObserver | 观察元素是否进入指定可见区域 |
| ResizeObserver | 观察元素尺寸变化 |

对于这些 API，不需要逐个记忆全部参数。了解其能力，在实际开发中能够查询官方文档并正确使用即可。

## 12. 浏览器开发者工具与问题排查

浏览器开发者工具（Developer Tools，DevTools）是 AI 全栈工程师必备的调试工具。

![Chrome DevTools Network 面板界面示例（教学示意，非原截图）](assets/04-browser-and-web-api/12-devtools-network-schematic.svg)

*图 12：Chrome DevTools Network 面板界面示例（教学示意，非原截图）。实际截图见 [Chrome DevTools 官方文档](https://developer.chrome.com/docs/devtools/network/)。*

### 12.1 常用开发者工具面板

| 面板 | 主要职责 |
|---|---|
| Elements | 检查 DOM 结构和 CSS 样式 |
| Console | 查看 JavaScript 日志和异常 |
| Network | 检查网络请求及响应 |
| Sources | 查看源代码、设置断点 |
| Application | 查看 Cookie、Storage 和 IndexedDB 等 |
| Performance | 分析主线程执行与渲染性能 |
| Memory | 分析内存占用及可能的内存泄漏 |

其中，Network、Console、Elements 和 Application 是当前学习阶段的重点。

### 12.2 Network 面板

Network 面板可以帮助开发者确认前端与后端之间实际发生了什么。

| 信息 | 排查用途 |
|---|---|
| Headers | 请求方法、地址、状态码、请求及响应首部 |
| Payload | POST 请求体、查询参数、表单数据 |
| Response / Preview | 后端实际返回的数据 |
| Timing | 网络请求各阶段的时间 |
| Cookies | Cookie 的发送、接收及相关限制 |
| Initiator | 请求由何处触发 |

例如，当 AI 对话接口无法正常工作时，首先确认请求是否真的发送，以及请求体和响应内容是否符合预期，而不是直接猜测 React 组件或后端模型存在问题。

### 12.3 常见问题与排查方向

| 问题 | 优先检查 |
|---|---|
| 点击按钮没有反应 | Console、事件监听、请求是否发出 |
| 后端测试正常，但浏览器请求失败 | CORS、混合内容、请求地址 |
| OPTIONS 请求失败 | 后端 CORS 预检配置 |
| 登录后仍返回 401 | Cookie、Authorization、凭据配置 |
| JSON 解析失败 | Response 是否实际返回 JSON |
| 页面刷新后仍然显示旧内容 | HTTP 缓存、应用缓存 |
| 上传文件返回 422 | FormData 字段名、后端参数定义 |
| SSE 输出集中出现 | 响应流、服务端或代理缓冲、前端更新方式 |
| 停止生成后后端仍在运行 | 服务端取消机制 |
| 长对话页面出现卡顿 | Performance、DOM 数量、Markdown 解析开销 |
| 页面提示 Mixed Content | HTTPS 页面是否请求不安全的 HTTP 资源 |

需要养成分层排查的习惯：先确认浏览器行为，再确认网络请求，然后检查后端接口和业务逻辑。

## 13. 核心概念辨析

以下概念是 AI 全栈开发中容易混淆的知识点，也是面试时值得重点准备的内容。

| 概念 | 核心区别 |
|---|---|
| JavaScript 与 Web API | 编程语言与运行环境提供的接口 |
| HTML 与 DOM | 标记文本与运行时文档对象结构 |
| DOM 与 React | 浏览器文档模型与前端组件框架 |
| 重排与重绘 | 重新计算布局与更新绘制内容 |
| 事件捕获与冒泡 | 从祖先到目标与从目标到祖先 |
| target 与 currentTarget | 事件目标与当前监听器所在对象 |
| preventDefault 与 stopPropagation | 取消默认行为与阻止事件传播 |
| Fetch 成功与 HTTP 成功 | 获得可访问响应与获得成功状态码 |
| 同源策略与 CORS | 浏览器安全限制与跨源访问授权机制 |
| CORS 与身份认证 | 浏览器跨源访问控制与用户身份验证 |
| Cookie 与 localStorage | HTTP 状态传递机制与客户端键值存储 |
| localStorage 与 IndexedDB | 同步字符串存储与异步结构化数据库 |
| no-cache 与 no-store | 复用前验证与禁止存储响应 |
| 请求超时与请求取消 | 等待时间限制与异步操作终止 |
| 前端取消与后端任务取消 | 停止客户端操作与停止服务端业务执行 |
| Fetch Streaming 与 SSE | 响应流读取方式与事件流格式 |

## 14. 知识自检

**FE-04 知识掌握进度：共 20 项**

### 浏览器运行与 DOM

- [ ] 能够解释 HTML、DOM、CSSOM 与浏览器渲染之间的关系
- [ ] 能够区分重排、重绘和合成
- [ ] 理解 JavaScript 为什么可能阻塞页面渲染

### 事件机制

- [ ] 能够解释事件捕获、目标阶段和事件冒泡
- [ ] 能够区分 target 与 currentTarget
- [ ] 理解事件委托及事件监听器清理

### Fetch 与前后端通信

- [ ] 能够使用 Fetch 发送 GET 和 POST 请求
- [ ] 理解为什么 HTTP 500 不会自动触发 Fetch 的 catch
- [ ] 能够区分网络错误、HTTP 错误和业务错误

### 同源策略与 CORS

- [ ] 能够判断两个 URL 是否同源
- [ ] 能够解释 OPTIONS 预检请求的作用
- [ ] 能够分析 React 与 FastAPI 之间的跨源问题
- [ ] 理解跨源 Cookie 请求的必要条件

### 存储与缓存

- [ ] 能够比较 Cookie、localStorage、sessionStorage 与 IndexedDB
- [ ] 理解浏览器存储的安全边界
- [ ] 能够区分强缓存、协商缓存、no-cache 与 no-store

### AI 应用相关能力

- [ ] 能够使用 AbortController 实现请求取消
- [ ] 理解前端停止生成为什么不一定终止后端任务
- [ ] 了解 FormData 文件上传与 ReadableStream 流式读取
- [ ] 能够使用 DevTools 定位常见 API 与页面问题

## 15. 本篇教程的知识体系与学习重点

![本篇教程的知识体系与学习重点](assets/04-browser-and-web-api/13-knowledge-map.svg)

对于 AI 全栈开发岗位，本篇最值得投入学习时间的内容是 **Fetch、同源策略与 CORS、浏览器存储、请求取消、DOM 事件和开发者工具**。

浏览器渲染机制掌握到能够解释页面加载、卡顿及更新开销即可，暂不需要深入 Chromium 源码、V8 垃圾回收机制、GPU 渲染架构、Service Worker 和完整 PWA 开发。

完成本篇教程后，结合 [FE-03《TypeScript 类型系统》](03-typescript.md)，即可进入 FE-05《React 核心机制》的学习。

## 参考资料

以下以 MDN 官方技术文档和 Web 标准为主要参考来源，相关 API 按现代浏览器环境介绍。

| 资料 | 主要内容 |
|---|---|
| [MDN — Web APIs](https://developer.mozilla.org/en-US/docs/Web/API) | Web API 总览 |
| [MDN — Critical Rendering Path](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Critical_rendering_path) | 浏览器渲染机制 |
| [MDN — Event Bubbling](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/Event_bubbling) | 事件传播与事件委托 |
| [MDN — addEventListener](https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener) | 事件监听接口 |
| [MDN — Using the Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch) | 网络请求与响应 |
| [MDN — Same-origin Policy](https://developer.mozilla.org/en-US/docs/Web/Security/Same-origin_policy) | 同源策略 |
| [MDN — CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS) | 跨源资源共享 |
| [MDN — Web Storage API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API) | 浏览器键值存储 |
| [MDN — HTTP Caching](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching) | HTTP 缓存机制 |
| [MDN — Request.cache](https://developer.mozilla.org/en-US/docs/Web/API/Request/cache) | Fetch 缓存模式 |
| [MDN — AbortController](https://developer.mozilla.org/en-US/docs/Web/API/AbortController) | 异步操作取消 |
| [MDN — Using FormData Objects](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest_API/Using_FormData_Objects) | 表单与文件上传 |
| [FastAPI — CORS](https://fastapi.tiangolo.com/tutorial/cors/) | 后端跨源访问配置 |
| [WHATWG — Fetch Standard](https://fetch.spec.whatwg.org/) | Fetch 技术标准 |
| [WHATWG — DOM Standard](https://dom.spec.whatwg.org/) | DOM 与事件标准 |
