---
read_date: null
is_read: false
mastery: null
---

# HTML 与 CSS

- **教程 ID：** FE-01
- **所属模块：** 05-frontend（前端开发）
- **学习优先级：** P0（核心）
- **前置知识：** 无
- **适用范围：** AI 全栈开发、大模型应用、Agent 应用及通用 Web 前端开发
- **最后更新日期：** 2026-11-30

## 1. 学习目标与适用范围

HTML 和 CSS 是 Web 前端开发的基础。无论使用 React、Vue 还是其他前端框架，最终呈现在浏览器中的界面都离不开 HTML 所描述的页面结构和 CSS 所定义的视觉样式。

对于 AI 全栈开发工程师，学习 HTML 和 CSS 的主要目标不是成为专业的网页设计师，而是能够理解和构建 AI 对话界面、知识库管理页面、Agent 执行面板、数据分析看板等常见应用界面，并具备阅读、修改和调试前端代码的能力。

本篇重点掌握 HTML 语义化结构、表单、DOM、CSS 选择器、盒模型、文档流、定位机制、Flexbox、Grid、响应式布局以及基础无障碍知识。

JavaScript、浏览器渲染机制、React 组件开发、Tailwind CSS 和 AI 流式交互将在后续专题中介绍。

## 2. Web 前端的基本组成

Web 前端主要由三种技术组成。

| 技术 | 全称 | 核心职责 |
|---|---|---|
| HTML | HyperText Markup Language | 定义页面内容、结构和语义 |
| CSS | Cascading Style Sheets | 定义页面样式、布局和视觉表现 |
| JavaScript | JavaScript | 实现交互逻辑、数据处理和动态更新 |

以一个 AI 对话界面为例：

![AI 知识助手的界面及 HTML、CSS、JavaScript 的职责](assets/01-html-css/01-web-frontend.svg)

| 技术 | 界面中的职责 |
|---|---|
| HTML | 侧边栏、历史会话、消息内容、输入框和按钮。 |
| CSS | 左右布局、消息气泡、间距、颜色和滚动区域。 |
| JavaScript | 发送消息、请求后端、接收模型输出和更新页面。 |

三者之间是相互协作的关系。HTML 负责描述界面由什么组成，CSS 负责决定这些内容如何呈现，JavaScript 负责控制界面的行为。

React 等框架主要提供组织界面和管理交互逻辑的抽象机制，并不会取代 HTML 和 CSS。

## 3. HTML 基础

### 3.1 HTML 文档结构

HTML 是一种标记语言，而不是通常意义上的编程语言。它通过标签描述内容的结构及其含义。

一个基本的 HTML 文档如下：

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport"
          content="width=device-width, initial-scale=1.0">
    <title>AI 知识助手</title>
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <h1>AI 知识助手</h1>
    <p>欢迎使用智能问答系统。</p>
</body>
</html>
```

各部分的作用如下：

| 元素或声明 | 作用 |
|---|---|
| `<!DOCTYPE html>` | 使浏览器采用标准模式解析和渲染页面 |
| `html` | HTML 文档的根元素 |
| `head` | 保存页面元数据和资源引用 |
| `meta charset` | 声明字符编码 |
| `meta viewport` | 配置移动设备上的布局视口 |
| `title` | 定义浏览器标签页标题 |
| `link` | 引入外部资源，例如 CSS 文件 |
| `body` | 包含页面主体内容 |

### 3.2 元素与属性

HTML 元素通常由开始标签、内容和结束标签组成，并通过属性提供附加信息。

```html
<button id="send-button" class="primary-button">
    发送消息
</button>
```

其中，`button` 是元素名称，`id` 和 `class` 是属性，“发送消息”是元素中的文本内容。

常用的全局属性包括：

| 属性 | 作用 |
|---|---|
| `id` | 标识文档中的唯一元素 |
| `class` | 为元素设置可复用的分类标识 |
| `style` | 直接在元素上定义 CSS 样式 |
| `title` | 提供补充说明 |
| `hidden` | 表示内容当前不应呈现 |
| `data-*` | 保存应用自定义数据 |

并非所有元素都有结束标签。例如，`img`、`input` 和 `br` 属于空元素，不能包含子内容。

### 3.3 常用 HTML 元素

| 类别 | 常用元素 | 应用场景 |
|---|---|---|
| 标题与文本 | `h1`～`h6`、`p`、`strong` | 页面标题、模型回答 |
| 通用容器 | `div`、`span` | 内容分组、局部样式 |
| 链接 | `a` | 引用来源、页面导航 |
| 图片 | `img` | 用户头像、文档图片 |
| 列表 | `ul`、`ol`、`li` | 历史会话、任务列表 |
| 表格 | `table`、`tr`、`th`、`td` | 数据查询结果 |
| 代码 | `pre`、`code` | 模型生成的代码 |
| 表单 | `form`、`input`、`textarea` | 用户输入、文件上传 |
| 按钮 | `button` | 发送、停止、删除、确认 |

对于 AI 应用，尤其需要熟悉表单、代码块、列表、表格和通用容器，因为模型输出与用户交互通常包含这些内容。

## 4. HTML 语义化与 DOM

### 4.1 语义化 HTML

语义化 HTML（Semantic HTML）是指根据内容的实际含义选择合适的元素，而不是仅根据外观选择元素。

例如，一个页面可以全部使用 `div` 构建，也可以采用具有明确职责的结构化元素。

```html
<header>AI 知识助手</header>

<nav>
    <a href="/chat">智能问答</a>
    <a href="/knowledge">知识库</a>
</nav>

<main>
    <section>
        <h2>当前对话</h2>
        <article>模型生成的回答</article>
    </section>

    <aside>相关参考资料</aside>
</main>

<footer>系统信息</footer>
```

![HTML 语义结构：header、nav、main、section、article、aside 和 footer](assets/01-html-css/02-semantic-html.svg)

*HTML 语义结构示意图，实际布局由 CSS 决定。*

语义化能够提高代码可读性，帮助浏览器和辅助技术理解页面结构，并充分利用原生元素的交互能力。

例如，需要执行操作时应优先使用 `button`，需要跳转页面时应使用具有 `href` 属性的 `a`，而不是将所有交互元素都实现为可点击的 `div`。

### 4.2 DOM 文档对象模型

DOM（Document Object Model，文档对象模型）是浏览器将文档表示为对象和节点树的一种模型。

浏览器解析 HTML 后，会构建具有父子关系的 DOM 树。例如：

```html
<main>
    <h1>AI 助手</h1>
    <div class="message">
        <p>你好，有什么可以帮助你的？</p>
    </div>
</main>
```

对应的 DOM 子树可以表示为：

![DOM 子树中的元素节点及文本节点](assets/01-html-css/03-dom-tree.svg)

*元素节点与文本节点构成树形结构，图中省略空白文本节点。*

DOM 节点之间存在父节点、子节点和兄弟节点等关系。HTML 是文档的标记形式，而 DOM 是浏览器内存中可以访问和修改的对象结构。

CSS 可以根据 DOM 结构匹配元素并应用样式；JavaScript 则可以通过 DOM API 查询、创建、修改或删除节点。

当 AI 助手不断生成新内容时，前端最终需要更新页面中的文本或元素。即使使用 React 等框架管理界面，实际页面呈现仍然与 DOM 有关。

DOM 操作、事件传播和浏览器渲染流程在 [FE-04《浏览器与 Web API》](04-browser-and-web-api.md)中进一步介绍。

## 5. HTML 表单与用户输入

表单是用户向 Web 应用提供数据的重要方式。在 AI 全栈应用中，用户登录、问题输入、知识库文件上传、模型参数配置等功能都涉及表单。

### 5.1 常用表单元素

| 元素 | 作用 | AI 应用场景 |
|---|---|---|
| `form` | 组织和提交表单数据 | 对话输入表单 |
| `input` | 单行输入或其他输入控件 | 用户名、文件上传 |
| `textarea` | 多行文本输入 | Prompt 输入 |
| `select`、`option` | 下拉选择 | 模型选择 |
| `label` | 关联输入控件的文字说明 | 参数名称 |
| `button` | 执行操作 | 发送、停止生成 |
| `fieldset`、`legend` | 表单控件分组 | 模型参数设置 |

`input` 通过 `type` 属性提供不同类型的输入控件，例如 `text`、`password`、`number`、`checkbox`、`radio` 和 `file`。

### 5.2 表单结构与提交

下面是一个知识库文档上传表单的示例：

```html
<form action="/api/documents"
      method="post"
      enctype="multipart/form-data">

    <label for="document">选择知识库文档</label>

    <input
        id="document"
        name="file"
        type="file"
        accept=".pdf,.txt,.md"
        required
    >

    <button type="submit">上传文档</button>
</form>
```

其中的重要属性包括：

| 属性 | 作用 |
|---|---|
| `action` | 表单提交的目标地址 |
| `method` | 表单提交使用的 HTTP 方法 |
| `enctype` | 表单数据的编码方式 |
| `name` | 控件参与表单提交时使用的字段名称 |
| `value` | 控件的值 |
| `placeholder` | 输入提示信息 |
| `required` | 要求用户填写或选择内容 |
| `disabled` | 禁用控件，通常也不参与表单提交 |
| `readonly` | 对支持该属性的控件禁止编辑，但仍可提交 |
| `accept` | 提示文件选择器允许选择的文件类型 |

传统 HTML 表单可以由浏览器直接提交数据，默认通常会产生页面导航。现代前端应用则经常使用 JavaScript 接管提交行为，通过 API 与后端交换数据，实现无需整页刷新的交互。

HTTP 方法及请求编码的基础知识见 [CS-04《Web 通信协议》](../01-foundations/04-web-protocols.md)。

### 5.3 表单验证的边界

HTML 提供了基本的客户端验证能力，例如：

```html
<input type="email" required>

<input type="number" min="1" max="100">

<input type="text" maxlength="200">
```

这些属性可以改善用户体验，减少明显错误的输入，但不能替代后端验证。

客户端验证可以被绕过，文件上传控件的 `accept` 属性也不能保证上传文件的真实类型。因此，后端仍需验证输入类型、长度、文件大小、权限及业务约束。

后端数据验证机制见 [BE-06《Pydantic 与数据验证》](../03-backend/06-pydantic.md)。

## 6. CSS 基础

### 6.1 CSS 语法

CSS 使用选择器（Selector）匹配 HTML 元素，再通过属性和值定义其样式。

```css
.message {
    color: #333;
    background-color: #f5f5f5;
    padding: 16px;
    border-radius: 8px;
}
```

其中，`.message` 是选择器，`color`、`padding` 等是 CSS 属性，冒号后面是属性值。

CSS 通常通过外部样式表、HTML 中的 `style` 元素或元素的 `style` 属性引入。对于普通工程代码，应优先采用可复用的样式组织方式，避免在大量元素上重复编写内联样式。

### 6.2 CSS 选择器

选择器决定一条 CSS 规则应用于哪些元素。

| 选择器类型 | 示例 | 匹配对象 |
|---|---|---|
| 元素选择器 | `p` | 所有 p 元素 |
| 类选择器 | `.message` | 包含 message 类的元素 |
| ID 选择器 | `#send-button` | 指定 ID 的元素 |
| 通用选择器 | `*` | 所有元素 |
| 属性选择器 | `input[type="file"]` | 指定属性的元素 |
| 后代选择器 | `.message p` | message 内部的所有 p 元素 |
| 子元素选择器 | `.message > p` | message 的直接 p 子元素 |
| 伪类选择器 | `button:hover` | 处于指定状态的元素 |
| 伪元素选择器 | `p::first-line` | 元素的特定部分 |

伪类（Pseudo-class）常用于描述交互状态，例如 `:hover`、`:focus-visible`、`:disabled`。

```css
button:hover {
    background-color: #2563eb;
}

button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

button:focus-visible {
    outline: 2px solid #2563eb;
}
```

这些选择器可以为 AI 应用中的发送按钮、停止按钮、输入框等定义不同状态的样式。

### 6.3 层叠、优先级与继承

多个 CSS 规则可能同时匹配同一个元素，并对同一属性设置不同的值。CSS 通过层叠机制（Cascade）确定最终采用哪条声明。

例如：

```html
<p class="message" id="answer">模型回答</p>
```

```css
#answer {
    color: red;
}

.message {
    color: blue;
}

p {
    color: black;
}
```

在上述普通作者样式、同一层叠层的条件下，最终文字颜色为红色，因为 ID 选择器具有更高的选择器优先级（Specificity）。

选择器优先级通常表示为三个分量：

| 选择器 | 优先级 |
|---|---|
| `p` | (0, 0, 1) |
| `.message` | (0, 1, 0) |
| `.message p` | (0, 1, 1) |
| `.message:hover` | (0, 2, 0) |
| `#answer` | (1, 0, 0) |

三个分量从左到右依次比较，分别对应 ID、类及属性和伪类、元素及伪元素的数量。

在常见的同来源、同层叠层、普通样式声明中，优先级更高的选择器胜出；优先级相同且没有其他层叠因素时，后定义的声明胜出。内联样式、`!important`、样式来源和层叠层等因素也会影响最终结果，因此不能仅凭选择器优先级判断所有情况。

继承（Inheritance）则是另一种机制。某些属性在子元素没有明确指定值时，可以继承父元素的计算值。

| 通常可以继承 | 通常不会自动继承 |
|---|---|
| `color` | `width` |
| `font-family` | `height` |
| `font-size` | `margin` |
| `line-height` | `padding` |
| `text-align` | `border` |

工程中应尽量使用清晰、低复杂度的类选择器，避免过度依赖 ID 选择器、复杂嵌套和 `!important`，否则样式覆盖和维护会变得困难。

### 6.4 常用尺寸单位与样式属性

| 单位 | 含义 | 常见用途 |
|---|---|---|
| `px` | CSS 像素 | 边框、间距、图标尺寸 |
| `%` | 相对于属性规定的参考尺寸 | 容器宽度 |
| `em` | 通常相对于当前元素字体大小，字体大小属性本身有特殊规则 | 局部相对尺寸 |
| `rem` | 相对于根元素字体大小 | 字体、全局间距 |
| `vw` | 视口宽度的 1% | 视口相对尺寸 |
| `vh` | 视口高度单位 | 页面高度 |
| `dvh` | 动态视口高度的 1% | 移动端全屏界面 |
| `fr` | Grid 中的弹性空间份额 | 网格列宽 |

常用样式属性主要包括 `color`、`background-color`、`font-size`、`font-weight`、`line-height`、`border`、`border-radius`、`box-shadow` 等。

此外，CSS 自定义属性（Custom Properties）可以集中管理颜色、间距等设计参数。

```css
:root {
    --primary-color: #2563eb;
    --border-radius: 8px;
    --spacing: 16px;
}

.button {
    background-color: var(--primary-color);
    border-radius: var(--border-radius);
    padding: var(--spacing);
}
```

这种方式有助于统一应用样式，也适合后续实现主题切换和组件样式复用。

## 7. CSS 盒模型

### 7.1 盒模型的组成

CSS 盒模型（Box Model）是理解元素尺寸、边距和布局的基础。参与普通 CSS 布局的元素通常会生成一个或多个盒子，每个普通盒子包含四个区域。

![CSS 盒模型的四层结构：外边距、边框、内边距、内容区域](assets/01-html-css/04-box-model.svg)

*CSS 盒模型的四层结构。*

| 区域 | CSS 属性 | 作用 |
|---|---|---|
| Content | `width`、`height` | 内容区域或指定尺寸 |
| Padding | `padding` | 内容与边框之间的空间 |
| Border | `border` | 元素边框 |
| Margin | `margin` | 盒子外部的间距 |

`padding` 用于控制元素内部留白，`margin` 用于控制元素外部间距，两者不能完全相互替代。

### 7.2 content-box 与 border-box

CSS 使用 `box-sizing` 属性决定指定的 `width` 和 `height` 如何计算。

假设存在以下样式：

```css
.card {
    width: 200px;
    padding: 20px;
    border: 2px solid #ccc;
}
```

在不受其他布局约束的情况下，采用两种盒模型时，元素宽度计算如下：

![content-box 和 border-box 的宽度对比](assets/01-html-css/05-box-sizing.svg)

对于 `content-box`：

$$
W_{\text{border-box}}=200+2\times20+2\times2
$$

$$
=244\text{px}
$$

对于 `border-box`：

$$
W_{\text{border-box}}=200\text{px}
$$

`border-box` 将内边距和边框包含在指定宽度中，因此通常更容易控制布局尺寸。两种模式均不将外边距计入指定宽度。

现代 Web 应用中常使用以下全局样式：

```css
*,
*::before,
*::after {
    box-sizing: border-box;
}
```

需要注意的是，在普通块级文档流的特定条件下，相邻元素的垂直外边距可能发生合并（Margin Collapsing），而不是简单相加。Flexbox 和 Grid 中的项目外边距则不会以这种方式合并。

## 8. 文档流与定位机制

### 8.1 普通文档流

普通文档流（Normal Flow）是浏览器在未使用特殊定位或其他布局机制时组织页面内容的默认方式。

常见的块级元素（如 `div`、`p`）通常沿块方向依次排列；行内元素（如 `span`、`a`）则可以与其他行内内容排列在同一行。

CSS 通过 `display` 属性控制元素生成盒子的方式及其内部布局机制。

![block、inline 和 inline-block 的排列方式](assets/01-html-css/06-display-modes.svg)

- **display: block**：块级盒子，默认通常独占一行。
- **display: inline**：行内盒子，与其他行内内容一起排列。
- **display: inline-block**：对外表现为行内盒子，同时可设置宽高。

其他常见的 `display` 属性值包括：

| 属性值 | 作用 |
|---|---|
| `none` | 不生成布局盒子，不占用页面空间 |
| `flex` | 建立 Flexbox 布局 |
| `grid` | 建立 Grid 布局 |

对于普通非替换行内元素，直接设置 `width` 和 `height` 通常不会像块级元素那样生效。

### 8.2 position 定位机制

`position` 属性决定元素如何参与文档流，以及根据什么参考区域进行定位。

| 属性值 | 定位方式 | 是否保留原有布局空间 |
|---|---|---|
| `static` | 默认文档流 | 是 |
| `relative` | 相对于元素原本的位置偏移 | 是 |
| `absolute` | 相对于其包含块定位 | 否 |
| `fixed` | 通常相对于视口定位 | 否 |
| `sticky` | 在滚动达到指定阈值时产生吸附效果 | 是 |

绝对定位的常见用法，是让子元素相对于设置了定位属性的父容器进行定位。

```css
.message {
    position: relative;
}

.copy-button {
    position: absolute;
    top: 8px;
    right: 8px;
}
```

![相对定位容器和绝对定位的代码复制按钮](assets/01-html-css/07-relative-absolute.svg)

*使用相对定位容器与绝对定位按钮实现代码复制入口。*

`absolute` 和 `fixed` 的实际包含块也可能受到祖先元素的 `transform` 等属性影响。`sticky` 则依赖滚动容器、包含块以及 `top` 等偏移条件。

### 8.3 层叠顺序与 z-index

当多个元素发生重叠时，可以使用 `z-index` 调整适用元素的绘制层级。

```css
.dropdown {
    position: absolute;
    z-index: 20;
}
```

需要注意，浏览器存在层叠上下文（Stacking Context）机制。`z-index` 并不是全页面统一比较的数值，子元素即使设置很大的 `z-index`，也不一定能覆盖另一个层叠上下文中的元素。

这一机制与 AI 应用中的模型选择菜单、弹窗、工具提示及文件预览界面密切相关。

## 9. Flexbox 弹性布局

### 9.1 Flexbox 的基本概念

Flexbox（Flexible Box Layout）是一种一维布局机制，适合组织沿一个主要方向排列的元素。

它是现代 Web 应用中最常用的布局方式之一，尤其适合工具栏、表单、消息列表、侧边栏和内容区域。

```css
.container {
    display: flex;
    flex-direction: row;
}
```

设置 `display: flex` 后，该元素成为 Flex 容器（Flex Container），其参与常规布局的直接子元素成为 Flex 项目（Flex Item）。

Flexbox 通过主轴（Main Axis）和交叉轴（Cross Axis）组织布局。

![flex-direction 为 row 和 column 时的主轴与交叉轴](assets/01-html-css/08-flex-axes.svg)

*以常见的从左到右、水平书写模式为例。*

主轴方向由 `flex-direction` 决定，因此主轴不一定是水平方向，交叉轴也不一定是垂直方向。

### 9.2 Flex 容器常用属性

| 属性 | 作用 |
|---|---|
| `flex-direction` | 设置主轴方向 |
| `justify-content` | 控制项目沿主轴的排列与空间分布 |
| `align-items` | 控制项目沿交叉轴的对齐 |
| `flex-wrap` | 是否允许项目换行 |
| `gap` | 设置项目之间的间距 |

下面展示一个典型的水平工具栏：

```css
.toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
}
```

![justify-content 的六种常见空间分布方式](assets/01-html-css/09-justify-content.svg)

*justify-content 的常见空间分布方式示意。*

### 9.3 Flex 项目常用属性

Flex 项目通过以下属性控制自身尺寸和空间分配。

| 属性 | 作用 |
|---|---|
| `flex-grow` | 分配剩余空间时的增长因子 |
| `flex-shrink` | 空间不足时的收缩因子 |
| `flex-basis` | 弹性空间分配前的基础尺寸 |
| `align-self` | 单独设置项目的交叉轴对齐方式 |

`flex` 是前三个属性的简写形式。

```css
.sidebar {
    flex: 0 0 240px;
}

.content {
    flex: 1;
    min-width: 0;
}
```

这里，侧边栏保持 240px 的主轴基础尺寸且不伸缩，主内容区域参与剩余空间分配。`min-width: 0` 则允许主内容区域在必要时缩小，避免长文本或代码块将整个布局撑开。

![固定 240px 侧边栏和自适应主内容区域](assets/01-html-css/10-flex-sidebar.svg)

这种布局非常适合 AI 对话系统的历史会话侧边栏与主对话区域。

## 10. Grid 网格布局

### 10.1 Grid 的基本概念

Grid（CSS Grid Layout）是一种二维布局机制，可以同时控制行与列。

与 Flexbox 主要沿一个轴组织项目不同，Grid 更适合需要统一行列结构的页面，例如管理后台、数据看板和多区域应用界面。

```css
.dashboard {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 16px;
}
```

上述代码将容器划分为三个具有相同弹性份额的列。

![Grid 工业数据看板的三列卡片布局](assets/01-html-css/11-grid-dashboard.svg)

*使用 Grid 构建工业数据看板的卡片布局。*

### 10.2 Grid 常用属性

| 属性 | 作用 |
|---|---|
| `grid-template-columns` | 定义列的数量及尺寸 |
| `grid-template-rows` | 定义行的数量及尺寸 |
| `gap` | 定义网格间距 |
| `grid-column` | 指定项目占用的列 |
| `grid-row` | 指定项目占用的行 |
| `grid-template-areas` | 通过命名区域描述页面布局 |
| `justify-items` | 控制项目在网格区域内的行内轴对齐 |
| `align-items` | 控制项目在网格区域内的块轴对齐 |

Grid 中常使用 `fr`、`repeat()` 和 `minmax()`。

```css
.dashboard {
    display: grid;
    grid-template-columns: repeat(
        auto-fit,
        minmax(220px, 1fr)
    );
    gap: 16px;
}
```

这段代码会根据容器可用空间自动安排列数，每列最小为 220px，并利用剩余空间进行弹性扩展。容器如果比最小列宽还窄，仍可能产生溢出。

### 10.3 Flexbox 与 Grid 的区别

![Flexbox 一维布局与 Grid 二维布局对比](assets/01-html-css/12-flex-vs-grid.svg)

| 对比维度 | Flexbox | Grid |
|---|---|---|
| 布局维度 | 一维 | 二维 |
| 主要特点 | 灵活排列项目 | 统一组织行列 |
| 导航栏与工具栏 | 适合 | 通常无必要 |
| 聊天消息布局 | 适合 | 按需使用 |
| 数据看板 | 可用于局部布局 | 适合 |
| 复杂页面分区 | 可嵌套实现 | 适合 |

两者并不互斥。实际应用中，可以使用 Grid 划分页面整体区域，再使用 Flexbox 组织各区域内部的元素。

## 11. 响应式布局

### 11.1 什么是响应式布局

响应式 Web 设计（Responsive Web Design，RWD）是指页面根据可用空间、设备屏幕尺寸及其他环境条件自动调整布局和显示方式。

例如，AI 对话应用在桌面端可以同时展示侧边栏和对话区域，在移动端则可以将历史会话导航收起，以便为对话内容提供更多空间。

![AI 对话应用桌面双栏布局和移动端单栏布局](assets/01-html-css/13-responsive-layout.svg)

### 11.2 流式尺寸与媒体查询

响应式布局主要依赖弹性容器、相对尺寸、最大和最小尺寸约束，以及媒体查询（Media Query）。

媒体查询可以在满足特定条件时应用不同的 CSS 规则。

```css
.layout {
    display: grid;
    grid-template-columns: 240px minmax(0, 1fr);
}

@media (max-width: 768px) {
    .layout {
        grid-template-columns: minmax(0, 1fr);
    }

    .sidebar {
        display: none;
    }
}
```

上述代码在视口宽度不超过 768px 时，将双栏布局切换为单栏布局。实际产品还需要提供替代导航入口，不能因为屏幕较小而使用户失去必要功能。

768px 是示例断点，而不是所有应用必须采用的标准。断点应根据内容和布局实际发生变化的位置确定。

另一种常用的响应式尺寸约束是：

```css
.content {
    width: 100%;
    max-width: 800px;
    margin-inline: auto;
}

img {
    max-width: 100%;
    height: auto;
}
```

这类样式可以避免内容区域在大屏幕上过度拉伸，同时适应小屏幕。

## 12. AI 应用中的典型布局问题

### 12.1 对话区域与独立滚动

AI 聊天应用通常要求整个页面保持稳定，消息列表可以独立滚动，而输入框始终位于对话区域底部。

![AI 聊天页面顶部工具栏、独立滚动消息区域与底部输入区域](assets/01-html-css/14-chat-scroll.svg)

*固定整体高度、消息区域独立滚动的布局机制。*

对应的核心 CSS 可以写为：

```css
.chat-panel {
    display: flex;
    flex-direction: column;
    height: 100vh;
    height: 100dvh;
}

.chat-header,
.chat-input {
    flex: 0 0 auto;
}

.message-list {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
}
```

其中，`100dvh` 用于适应动态视口高度，前面的 `100vh` 可以作为不支持该单位时的回退声明。

`overflow-y: auto` 允许内容在垂直方向溢出时滚动，而 `min-height: 0` 可以避免某些 Flex 项目受到自动最小尺寸限制而无法正确收缩。容器本身也必须具有有效的高度约束。

消息列表是否自动滚动到底部、如何处理用户主动向上阅读历史消息等行为属于 JavaScript 交互逻辑，在 [FE-08《AI 产品交互与流式界面》](08-ai-product-ui.md)中介绍。

### 12.2 长文本、代码块与表格溢出

大模型输出的内容长度难以预测，可能包含长 URL、代码、表格以及大量文本。如果不进行合理的样式约束，模型输出可能撑破容器。

```css
.message {
    min-width: 0;
    overflow-wrap: anywhere;
}

.message pre {
    max-width: 100%;
    overflow-x: auto;
}

.table-wrapper {
    max-width: 100%;
    overflow-x: auto;
}
```

一般而言，普通文本应允许合理换行，代码块和宽表格则可以通过局部横向滚动保持内容完整性。

### 12.3 常见显示控制方式

| CSS 属性 | 是否可见 | 是否占用布局空间 | 典型用途 |
|---|---|---|---|
| `display: none` | 否 | 否 | 隐藏暂不展示的区域 |
| `visibility: hidden` | 否 | 是 | 隐藏元素但保留空间 |
| `opacity: 0` | 否 | 是 | 透明效果与过渡动画 |

需要注意，`opacity: 0` 并不意味着元素失去交互能力，透明元素仍可能响应鼠标事件或获得键盘焦点。

对于 AI 应用中的禁用按钮，应使用正确的 HTML 控件状态，而不是仅仅改变透明度或颜色。

## 13. Web 无障碍基础

Web 无障碍（Web Accessibility，常简称 A11y）是指让不同能力、不同设备和不同使用条件的用户都能有效访问和操作 Web 应用。

对于 AI 全栈开发工程师，需要掌握以下基础原则：

| 原则 | 工程要求 |
|---|---|
| 语义化结构 | 使用正确的标题、导航、按钮和表单元素 |
| 键盘操作 | 核心功能可以通过键盘访问和执行 |
| 焦点提示 | 保留清晰可见的键盘焦点样式 |
| 表单标签 | 使用 `label` 关联输入控件 |
| 图片替代文本 | 为有意义的图片提供 `alt` 描述 |
| 颜色对比 | 保证文字与背景具有足够的对比度 |
| 状态表达 | 不仅依靠颜色区分成功、失败等状态 |
| 动态反馈 | 适当向辅助技术传达任务状态变化 |

例如，只有图标的按钮可以通过 `aria-label` 提供可访问名称。

```html
<button type="button" aria-label="停止生成">
    <span aria-hidden="true">■</span>
</button>
```

对于动态变化的任务状态，可以使用合适的 ARIA 实时区域。

```html
<p role="status">正在检索知识库...</p>
```

ARIA（Accessible Rich Internet Applications）用于补充辅助技术所需的语义、状态和关系信息，但应优先使用具有原生语义和行为的 HTML 元素。

在 AI 流式输出场景中，不宜让屏幕阅读器机械地播报每一次 Token 更新，而应根据实际交互需求传达具有意义的状态或内容变化。

## 14. 常见问题与排查方法

浏览器开发者工具（DevTools）是排查 HTML 与 CSS 问题的重要工具。其中 Elements 或 Inspector 面板可以查看 DOM 结构、样式规则、计算样式、盒模型和布局信息。

| 常见问题 | 可能原因及排查方向 |
|---|---|
| CSS 样式不生效 | 检查选择器匹配、样式加载和层叠优先级 |
| 元素宽度超过预期 | 检查盒模型、内边距、边框和最小宽度 |
| Flex 项目无法缩小 | 检查 `flex-shrink`、`min-width` 或 `min-height` |
| 元素无法居中 | 检查容器布局模式、主轴与交叉轴 |
| 页面出现横向滚动条 | 检查固定宽度、长文本、代码块和表格 |
| 滚动区域无法滚动 | 检查容器高度约束及 `overflow` 属性 |
| 绝对定位元素位置错误 | 检查其实际包含块 |
| `position: sticky` 不生效 | 检查滚动容器、可滚动空间及定位阈值 |
| `z-index` 不生效 | 检查层叠上下文 |
| 移动端布局异常 | 检查 viewport、固定尺寸和媒体查询 |

排查布局问题时，应优先理解浏览器实际采用的样式和尺寸计算结果，而不是不断增加 CSS 属性进行试错。

## 15. 知识自检

完成本篇学习后，应能够回答以下问题。

**1. HTML、CSS 和 JavaScript 分别负责什么？**

HTML 描述页面内容和结构，CSS 控制视觉表现与布局，JavaScript 实现动态逻辑和用户交互。

**2. HTML 与 DOM 有什么区别？**

HTML 是描述文档的标记语言，DOM 是浏览器对文档的对象化、树形表示，可以通过程序访问和修改。

**3. 为什么应该使用语义化 HTML？**

语义化元素具有明确的内容含义，能够提高代码可维护性，并帮助浏览器与辅助技术正确理解页面。

**4. CSS 如何处理多条样式规则之间的冲突？**

通过层叠机制，综合考虑样式来源、重要性、层叠层、选择器优先级和声明顺序等因素。

**5. content-box 与 border-box 有什么区别？**

前者将指定宽高用于内容区域，后者将内边距和边框包含在指定尺寸中。

**6. Flexbox 与 Grid 应如何选择？**

沿单一方向组织元素时优先考虑 Flexbox，需要同时控制行列结构时优先考虑 Grid，两者可以嵌套使用。

**7. relative、absolute、fixed 和 sticky 有什么区别？**

它们具有不同的定位参考、文档流参与方式和滚动行为。尤其需要理解绝对定位与固定定位通常会脱离普通文档流。

**8. 为什么设置很大的 z-index 仍然无法覆盖其他元素？**

因为元素可能属于不同的层叠上下文，层级需要结合所属上下文进行比较。

**9. 如何实现 AI 聊天页面中的独立消息滚动区域？**

通过具有有效高度约束的纵向 Flex 容器，将消息列表设置为可伸缩区域，并结合 `min-height: 0` 和 `overflow-y: auto` 实现滚动。

**10. 为什么 HTML 表单验证不能替代后端验证？**

因为客户端不属于可信的安全边界，用户可以绕过浏览器限制，直接向后端发送请求。

## 参考资料

1. [WHATWG HTML Living Standard](https://html.spec.whatwg.org/)：HTML 标准规范。
2. [MDN：Structuring content with HTML](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content)：HTML 基础与语义化结构。
3. [MDN：Forms and buttons in HTML](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content/HTML_forms)：表单与按钮。
4. [MDN：CSS styling basics](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics)：CSS 基础语法、选择器和样式机制。
5. [MDN：Handling conflicts](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics/Handling_conflicts)：层叠、优先级与继承。
6. [MDN：The box model](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics/Box_model)：CSS 盒模型。
7. [MDN：position](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/position)：CSS 定位机制。
8. [MDN：CSS layout](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout)：Flexbox、Grid 与响应式布局。
9. [MDN：HTML — A good basis for accessibility](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Accessibility/HTML)：HTML 无障碍设计基础。
