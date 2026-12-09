---
read_date: null
is_read: false
mastery: null
---

# JavaScript 语言与异步机制

- **教程 ID：** FE-02
- **所属模块：** 05-frontend（前端开发）
- **学习优先级：** P0（核心）
- **前置知识：** [FE-01《HTML 与 CSS》](01-html-css.md)
- **适用范围：** AI 全栈开发、大模型应用、Agent 应用及通用 Web 前端开发
- **规范依据：** ECMAScript、WHATWG HTML Living Standard，采用现代 JavaScript 语法。
- **最后更新日期：** 2026-11-30

## 1. 学习目标与适用范围

HTML 负责描述页面结构，CSS 负责控制页面样式和布局，而 JavaScript 负责实现页面中的动态行为、业务逻辑与数据处理。

对于 AI 全栈开发工程师，JavaScript 的重要性不仅体现在页面交互，还体现在异步请求、模型输出处理、复杂任务状态更新以及前后端数据交换等方面。

学习本篇教程后，应能够理解和掌握：

- JavaScript 的数据类型、变量、作用域与函数。
- 对象、数组、解构赋值与展开语法。
- 闭包、`this`、原型链与类。
- ES Module 模块化机制。
- Promise、async/await 与异步异常处理。
- 调用栈、事件循环、任务与微任务。
- 异步并发控制及 AI 应用中的常见异步问题。

本篇主要负责 JavaScript 语言及其异步执行机制。TypeScript 类型系统、浏览器 Web API、React Hooks 和 AI 流式界面将在后续专题中独立介绍。

## 2. JavaScript 概述

### 2.1 JavaScript、ECMAScript 与运行环境

JavaScript 是一种支持动态类型、面向对象和函数式编程的通用编程语言。

ECMAScript 是 JavaScript 的语言标准，定义了语言语法、数据类型、对象机制、函数、Promise 等核心功能。而完整的 JavaScript 应用还需要运行环境提供与外部系统交互的能力。

![JavaScript 语言、引擎与宿主运行环境的关系](assets/02-javascript/01-runtime.svg)

*JavaScript 语言、引擎与宿主运行环境的关系。*

| 概念 | 核心职责 |
|---|---|
| ECMAScript | 定义 JavaScript 的语言标准 |
| JavaScript 引擎 | 解析、编译和执行 JavaScript 代码 |
| V8 | Chrome、Node.js 等采用的 JavaScript 引擎 |
| 浏览器 | 提供 DOM、网络请求、页面渲染等 Web 能力 |
| Node.js | 提供文件系统、网络服务等非浏览器运行能力 |

例如，`Array`、`Object` 和 `Promise` 属于 ECMAScript 定义的语言能力；`document`、`fetch()` 和 `setTimeout()` 则由宿主环境提供，而不是 ECMAScript 语言本身定义的接口。

### 2.2 ES6 与现代 JavaScript

ES6，也称 ECMAScript 2015，是 JavaScript 发展过程中的重要版本，引入了大量现代开发中常用的语言特性。

| 语言特性 | 主要用途 |
|---|---|
| `let`、`const` | 更清晰的变量声明 |
| 箭头函数 | 简洁的函数表达方式 |
| 解构赋值 | 从对象或数组中提取数据 |
| 展开语法 | 展开数组和对象等结构 |
| 模板字符串 | 灵活拼接字符串 |
| `class` | 类和面向对象编程 |
| ES Module | 模块化组织代码 |
| Promise | 异步结果管理 |

后续 ECMAScript 版本又引入了 `async/await`、对象展开语法、可选链、空值合并运算符等特性。

现代 React 和 TypeScript 开发大量使用这些语法，因此学习 JavaScript 时，应以现代语法为主，而不必过度研究早期 JavaScript 的兼容性写法。

## 3. JavaScript 数据类型与变量

### 3.1 数据类型

JavaScript 是动态类型语言（Dynamically Typed Language），变量本身没有固定的数据类型，同一个变量可以在不同时间保存不同类型的值。

JavaScript 的数据类型可以划分为原始类型（Primitive Type）和对象类型（Object Type）。

| 分类 | 类型 | 示例 |
|---|---|---|
| 原始类型 | Number | `3.14`、`100` |
| 原始类型 | String | `"Hello"` |
| 原始类型 | Boolean | `true`、`false` |
| 原始类型 | Undefined | `undefined` |
| 原始类型 | Null | `null` |
| 原始类型 | BigInt | `123n` |
| 原始类型 | Symbol | `Symbol("id")` |
| 对象类型 | Object | 普通对象、数组、函数、Map 等 |

需要注意以下几个特点：

- `Number` 通常采用 IEEE 754 双精度浮点数表示，不区分普通整数类型和浮点数类型。
- `undefined` 通常表示尚未赋值或属性不存在，`null` 通常用于显式表示空值。
- 数组和函数本质上也是对象。
- 原始值不可变，而对象的内部属性通常可以修改。

可以使用 `typeof` 判断值的基本类型。

```javascript
typeof 123;           // "number"
typeof "hello";       // "string"
typeof true;          // "boolean"
typeof undefined;     // "undefined"
typeof {};            // "object"
typeof [];            // "object"
typeof null;          // "object"
typeof (() => {});    // "function"
```

其中，`typeof null` 返回 `"object"` 是 JavaScript 的历史遗留行为。判断一个值是否为数组，应使用 `Array.isArray()`。

### 3.2 var、let 与 const

JavaScript 提供三种常见的变量声明方式。

| 特性 | var | let | const |
|---|---|---|---|
| 作用域 | 函数作用域 | 块级作用域 | 块级作用域 |
| 允许同一作用域重复声明 | 通常允许 | 否 | 否 |
| 允许重新赋值 | 是 | 是 | 否 |
| 声明时必须初始化 | 否 | 否 | 是 |
| 现代开发建议 | 尽量避免 | 可变绑定 | 默认使用 |

```javascript
const model = "chat-model";
let messageCount = 0;

messageCount += 1;
```

`const` 限制的是变量绑定不能重新赋值，而不是对象内部属性不能修改。

```javascript
const config = {
    temperature: 0.7
};

config.temperature = 0.5;  // 合法

// config = {};           // 不合法
```

现代 JavaScript 开发中，推荐默认使用 `const`，确实需要重新赋值时使用 `let`。

### 3.3 类型转换与相等判断

JavaScript 在某些运算中会自动进行类型转换。

```javascript
"10" + 2;       // "102"
"10" - 2;       // 8

Number("10");   // 10
String(100);    // "100"
Boolean(0);     // false
```

自动类型转换虽然方便，但也容易产生意外结果。

JavaScript 提供两种常见的相等运算符：

| 运算符 | 含义 |
|---|---|
| `==` | 宽松相等，可能进行类型转换 |
| `===` | 严格相等，不进行类型转换 |

```javascript
10 == "10";     // true
10 === "10";    // false

null == undefined;   // true
null === undefined;  // false
```

工程代码中通常优先使用 `===` 和 `!==`，避免隐式类型转换带来的错误。

### 3.4 常用现代运算符

可选链（Optional Chaining）和空值合并运算符（Nullish Coalescing）在处理后端返回的数据时尤其常见。

```javascript
const response = {
    usage: {
        totalTokens: 1200
    }
};

const tokens = response.usage?.totalTokens ?? 0;
```

其中，`?.` 在访问对象时，如果对应的接收值为 `null` 或 `undefined`，会返回 `undefined`，避免继续访问属性而产生异常。

`??` 则仅在左侧为 `null` 或 `undefined` 时使用默认值。

它与逻辑或运算符 `||` 存在区别：

```javascript
0 || 100;      // 100
0 ?? 100;      // 0

"" || "默认";  // "默认"
"" ?? "默认";  // ""
```

例如，大模型的 `temperature` 参数允许设置为 0，此时使用 `??` 设置默认值通常比 `||` 更合适。

## 4. 对象、数组与数据处理

### 4.1 对象

对象是 JavaScript 中组织结构化数据的核心方式，通常通过属性名称与属性值描述实体。

```javascript
const message = {
    id: 1,
    role: "assistant",
    content: "你好，有什么可以帮助你的？",
    metadata: {
        model: "chat-model"
    }
};
```

对象属性可以通过点语法或方括号语法访问。

```javascript
message.content;
message["content"];

const key = "role";
message[key];
```

常用的对象操作方法包括：

| 方法 | 作用 |
|---|---|
| `Object.keys()` | 获取自身可枚举的字符串属性名 |
| `Object.values()` | 获取对应的属性值 |
| `Object.entries()` | 获取属性名和值组成的键值对 |
| `Object.hasOwn()` | 判断对象是否具有指定的自身属性 |
| `Object.assign()` | 将属性复制到目标对象 |

### 4.2 对象引用与浅拷贝

JavaScript 的赋值和函数参数传递采用值传递。对于对象，这个值可以理解为指向对象的引用，因此多个变量可能访问同一个对象。

```javascript
const a = {
    content: "Hello"
};

const b = a;

b.content = "World";

console.log(a.content); // "World"
```

![变量 a 和 b 指向同一个对象](assets/02-javascript/02-object-reference.svg)

*变量 a 和 b 保存的引用指向同一个对象。*

如果希望创建一个新的对象，可以使用展开语法（Spread Syntax）。

```javascript
const updatedMessage = {
    ...message,
    content: "新的模型回答"
};
```

这种方式创建了新的外层对象，但内部嵌套对象仍可能与原对象共享引用，因此属于浅拷贝（Shallow Copy）。

```javascript
const a = {
    config: {
        temperature: 0.7
    }
};

const b = { ...a };

b.config.temperature = 0.5;

console.log(a.config.temperature); // 0.5
```

![浅拷贝的外层对象和共享嵌套对象](assets/02-javascript/03-shallow-copy.svg)

*浅拷贝创建新的外层对象，但嵌套对象仍然共享。*

如果确实需要复制嵌套结构，可以考虑运行环境提供的 `structuredClone()`，但它不支持所有对象类型，例如函数。

理解对象引用与浅拷贝，是后续学习 React 状态更新和不可变数据处理的重要基础。

### 4.3 数组与常用方法

数组是有序的数据集合，在 AI 应用中常用于保存消息列表、文档列表、检索结果和 Agent 执行记录。

```javascript
const messages = [
    { role: "user", content: "什么是 RAG？" },
    { role: "assistant", content: "检索增强生成。" }
];
```

需要重点掌握以下数组方法：

| 方法 | 作用 | 是否直接修改原数组 |
|---|---|---|
| `map()` | 将每个元素转换为新元素 | 否 |
| `filter()` | 筛选满足条件的元素 | 否 |
| `find()` | 查找第一个满足条件的元素 | 否 |
| `forEach()` | 遍历元素 | 否 |
| `reduce()` | 将多个元素归约为一个结果 | 否 |
| `some()` | 判断是否存在满足条件的元素 | 否 |
| `every()` | 判断是否所有元素都满足条件 | 否 |
| `push()` | 在末尾添加元素 | 是 |
| `splice()` | 删除、替换或插入元素 | 是 |
| `sort()` | 对数组进行排序 | 是 |

表中“不直接修改原数组”是指方法本身的行为。如果回调函数主动修改元素对象，原始数据仍可能发生变化。

![map、filter 和 reduce 对数组的转换、筛选与归约](assets/02-javascript/04-array-methods.svg)

例如，从历史消息中提取用户输入：

```javascript
const userMessages = messages
    .filter(message => message.role === "user")
    .map(message => message.content);
```

或者统计模型调用的 Token 消耗：

```javascript
const records = [
    { tokens: 120 },
    { tokens: 350 },
    { tokens: 230 }
];

const totalTokens = records.reduce(
    (total, record) => total + record.tokens,
    0
);

// 700
```

这些方法在前端数据转换、列表展示和 API 响应处理中非常常见。

### 4.4 解构赋值与展开语法

解构赋值（Destructuring）可以方便地从对象或数组中提取数据。

```javascript
const message = {
    role: "assistant",
    content: "模型回答"
};

const { role, content } = message;
```

数组解构按照位置提取值：

```javascript
const models = ["model-a", "model-b"];

const [first, second] = models;
```

展开语法可用于组合数组和对象。

```javascript
const newMessages = [
    ...messages,
    {
        role: "user",
        content: "继续解释"
    }
];
```

对象展开还可以覆盖已有属性：

```javascript
const defaultConfig = {
    temperature: 0.7,
    stream: true
};

const config = {
    ...defaultConfig,
    temperature: 0.2
};
```

后面的同名属性会覆盖前面的属性。

### 4.5 JSON 与前后端数据交换

JSON（JavaScript Object Notation）是一种常见的数据交换格式，但它与 JavaScript 对象并不完全相同。

```javascript
const data = {
    question: "什么是 Agent？",
    stream: true
};

const json = JSON.stringify(data);

const restored = JSON.parse(json);
```

| 方法 | 作用 |
|---|---|
| `JSON.stringify()` | 将可序列化的数据转换为 JSON 字符串 |
| `JSON.parse()` | 将合法 JSON 字符串解析为 JavaScript 值 |

JSON 不支持函数、`undefined`、Symbol 等 JavaScript 特有的值，也不能直接表示循环引用。

因此，不能将 JSON 序列化视为适用于所有对象的通用深拷贝方法。

## 5. 函数、作用域与闭包

### 5.1 函数的定义方式

JavaScript 中的函数是一等值（First-class Value），可以赋值给变量、作为参数传递，也可以作为其他函数的返回值。

常见的函数定义方式如下：

```javascript
// 函数声明
function add(a, b) {
    return a + b;
}

// 函数表达式
const multiply = function (a, b) {
    return a * b;
};

// 箭头函数
const subtract = (a, b) => a - b;
```

箭头函数（Arrow Function）在现代 JavaScript 中非常常见，尤其适用于数组处理和回调函数。

函数也支持默认参数和剩余参数。

```javascript
function createMessage(content, role = "user") {
    return { content, role };
}

function sum(...numbers) {
    return numbers.reduce((a, b) => a + b, 0);
}
```

其中，`...numbers` 是剩余参数（Rest Parameter），用于将多个参数收集到一个数组中。

### 5.2 回调函数与高阶函数

回调函数（Callback Function）是作为参数传递给其他函数、由其他函数在适当时机调用的函数。

```javascript
function processMessage(message, callback) {
    return callback(message);
}

const result = processMessage(
    "  Hello  ",
    text => text.trim()
);
```

接收函数作为参数，或者返回函数的函数，称为高阶函数（Higher-order Function）。

前面介绍的 `map()`、`filter()` 和 `reduce()` 都属于高阶函数。

需要注意，回调函数不一定是异步的。`map()` 中的普通回调会同步执行，而 `setTimeout()` 注册的回调则会在后续任务中执行。

### 5.3 作用域与变量提升

作用域（Scope）决定变量可以在哪些代码区域中访问。

JavaScript 中主要存在全局作用域、模块作用域、函数作用域和块级作用域。

```javascript
const model = "chat-model";

function run() {
    const task = "RAG";

    if (true) {
        let status = "running";
        console.log(model, task, status);
    }

    // 此处无法访问 status
}
```

JavaScript 采用词法作用域（Lexical Scope），变量访问关系由函数和代码块的定义位置决定，而不是由函数的调用位置决定。

变量提升（Hoisting）是理解变量声明行为时常见的概念。

```javascript
console.log(a); // undefined
var a = 10;
```

`var` 声明在执行赋值之前通常已经初始化为 `undefined`。

而 `let` 和 `const` 在进入相应作用域时就建立了绑定，但在执行到初始化语句之前不能访问，这段区域称为暂时性死区（Temporal Dead Zone，TDZ）。

```javascript
console.log(b); // ReferenceError
let b = 10;
```

变量提升并不意味着 JavaScript 引擎真的将源代码移动到了文件顶部。它描述的是声明绑定的建立和初始化行为。

### 5.4 闭包

闭包（Closure）是 JavaScript 中非常重要的语言机制。

当一个函数能够访问其定义时所在的外部词法环境，即使外层函数已经执行结束，这种函数与其词法环境的组合就形成了闭包。（[MDN：Closures](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures)）

```javascript
function createCounter() {
    let count = 0;

    return function () {
        count += 1;
        return count;
    };
}

const counter = createCounter();

counter(); // 1
counter(); // 2
counter(); // 3
```

虽然 `createCounter()` 已经执行结束，但返回的函数仍然能够访问和修改 `count`。

![闭包中内部函数持续访问外部词法环境的变量绑定](assets/02-javascript/05-closure.svg)

*闭包使内部函数可以持续访问外部变量绑定。*

闭包常用于封装内部状态、创建配置化函数、实现事件回调和异步逻辑。

例如，根据模型名称创建不同的请求构造函数：

```javascript
function createRequestBuilder(model) {
    return function (prompt) {
        return {
            model,
            messages: [
                { role: "user", content: prompt }
            ]
        };
    };
}

const buildRequest = createRequestBuilder("model-a");

const request = buildRequest("解释 Transformer");
```

这里，`buildRequest` 持续访问创建时的 `model` 绑定。

闭包捕获的是变量绑定，而不一定是变量在创建函数时的值。如果变量之后发生变化，闭包可能读取到变化后的值。

### 5.5 this 与箭头函数

普通函数中的 `this` 通常由函数的调用方式决定。

```javascript
const assistant = {
    name: "AI Assistant",

    getName() {
        return this.name;
    }
};

assistant.getName(); // "AI Assistant"
```

如果将方法单独取出再调用，它可能失去原有的 `this`。

```javascript
const getName = assistant.getName;

// 在严格模式下，直接调用可能产生异常
// getName();

const boundGetName = getName.bind(assistant);

boundGetName(); // "AI Assistant"
```

箭头函数没有自己的 `this` 绑定，而是使用外部词法环境中的 `this`。

```javascript
const assistant = {
    name: "AI Assistant",

    run() {
        setTimeout(() => {
            console.log(this.name);
        }, 1000);
    }
};

assistant.run();
```

箭头函数中的 `this` 来自外层 `run()` 方法的执行环境。

| 特性 | 普通函数 | 箭头函数 |
|---|---|---|
| `this` | 通常由调用方式决定 | 使用外部词法环境 |
| 自身 `arguments` 对象 | 有 | 无 |
| 能否作为构造函数 | 普通函数声明通常可以 | 不可以 |
| 常见用途 | 对象方法、通用函数 | 回调、数据转换 |

## 6. 原型链与面向对象编程

### 6.1 原型机制

JavaScript 的对象继承主要基于原型（Prototype）机制。

普通对象可以通过内部原型链接访问另一个对象。当访问某个属性时，如果当前对象不存在该属性，JavaScript 会沿原型链继续查找，直到找到属性或到达原型链终点。

```javascript
const baseAssistant = {
    type: "AI Assistant",

    describe() {
        return this.type;
    }
};

const assistant = Object.create(baseAssistant);

assistant.name = "RAG Assistant";

assistant.name;       // "RAG Assistant"
assistant.type;       // "AI Assistant"
assistant.describe(); // "AI Assistant"
```

![JavaScript 对象的属性查找与原型链](assets/02-javascript/06-prototype-chain.svg)

*JavaScript 对象的属性查找与原型链。*

例如，数组能够调用 `map()` 和 `filter()`，通常是因为数组对象可以通过原型链访问 `Array.prototype` 上定义的方法。

理解原型链有助于理解 JavaScript 的对象继承、内置方法以及类的实现基础。（[MDN：Inheritance and the prototype chain](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Inheritance_and_the_prototype_chain)）

### 6.2 class 类语法

ES6 引入了 `class` 语法，使 JavaScript 可以采用更清晰的方式组织面向对象代码。

```javascript
class Assistant {
    constructor(name) {
        this.name = name;
    }

    describe() {
        return `助手名称：${this.name}`;
    }
}

const assistant = new Assistant("RAG Assistant");

assistant.describe();
```

类也支持继承：

```javascript
class RAGAssistant extends Assistant {
    constructor(name, knowledgeBase) {
        super(name);
        this.knowledgeBase = knowledgeBase;
    }
}
```

JavaScript 的类建立在原型机制之上，并提供构造函数、继承、静态方法、私有字段等语言特性。

对于以 React 为主的现代前端开发，不需要过度深入复杂的类继承体系。理解对象、函数、组合和原型机制，比掌握大量面向对象设计模式更重要。

## 7. ES Module 模块化机制

随着前端应用规模增大，所有代码都放在同一个 JavaScript 文件中会导致职责混乱、命名冲突和维护困难。

ES Module（ESM）是 JavaScript 标准提供的模块化机制，通过 `export` 和 `import` 建立不同文件之间的依赖关系。

### 7.1 命名导出与导入

```javascript
// messages.js

export function createMessage(role, content) {
    return { role, content };
}

export const defaultRole = "user";
```

在其他模块中导入：

```javascript
// app.js

import {
    createMessage,
    defaultRole
} from "./messages.js";

const message = createMessage(
    defaultRole,
    "什么是 RAG？"
);
```

### 7.2 默认导出

一个模块最多可以有一个默认导出，但可以具有多个命名导出。

```javascript
// config.js

const config = {
    model: "chat-model",
    stream: true
};

export default config;
```

```javascript
// app.js

import config from "./config.js";
```

默认导入可以由导入方自行命名，而命名导入需要匹配导出的名称，或者通过 `as` 指定别名。

### 7.3 模块的特点

ES Module 具有独立的模块作用域，默认运行于严格模式（Strict Mode），并通过静态 `import` 和 `export` 声明建立模块依赖。

导入绑定具有实时绑定（Live Binding）特性：导出模块内部更新其变量时，导入方可以观察到更新后的值，但不能直接重新赋值该导入绑定。（[MDN：JavaScript modules](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules)）

在浏览器中，可以通过以下方式加载入口模块：

```html
<script type="module" src="./app.js"></script>
```

现代前端项目通常使用 Vite 等工具进一步处理模块依赖和构建过程。

Node.js 中还存在 CommonJS 模块机制，其常见语法是 `require()` 和 `module.exports`。当前主力前端技术栈优先采用 ESM，具体模块加载、包管理和构建机制在 [FE-07《前端工具链与样式工程》](07-frontend-toolchain.md)中介绍。

## 8. JavaScript 异步编程基础

### 8.1 为什么需要异步编程

AI 应用中的大量操作需要等待外部资源，例如发送 HTTP 请求、上传文件、调用大模型服务、等待知识库检索结果，以及接收 Agent 执行事件。

如果等待网络响应期间一直阻塞浏览器主线程，用户便无法及时操作页面。

JavaScript 通过异步 API 与事件循环协调这些等待型操作，使程序在等待结果时仍然能够处理其他任务。

![同步阻塞等待与异步非阻塞等待的对比](assets/02-javascript/07-sync-vs-async.svg)

**同步阻塞等待：** 等待期间主线程无法及时处理其他普通 JavaScript 任务。

**异步非阻塞等待：** 等待网络数据期间，主线程可以执行其他就绪任务。

关于操作系统中的并发、阻塞与 I/O 模型，参见 [CS-02《操作系统原理》](../01-foundations/02-operating-systems.md)。本篇主要关注 JavaScript 的具体执行机制。

### 8.2 JavaScript 的单线程执行特点

通常所说的 JavaScript 是单线程的，主要是指在同一个 JavaScript 执行代理（Agent）中，普通 JavaScript 代码按照单一执行序列运行。

这里的 Agent 是 ECMAScript 执行模型中的术语，与 AI Agent 无关。

浏览器本身并不是单线程程序。它可以利用其他线程或运行设施处理网络通信、资源加载等工作，并在相应事件就绪后调度 JavaScript 处理逻辑。

因此：

- 单线程执行不意味着不能并发处理多个网络请求。
- 异步编程不意味着每个异步操作都会创建一个新线程。
- 异步代码不意味着 CPU 密集型计算会自动并行执行。

如果在浏览器主线程中执行长时间的同步计算，页面仍然可能发生卡顿。需要进行独立计算时，可以考虑 Web Worker 等宿主环境能力。

### 8.3 回调式异步编程

早期 JavaScript 经常使用回调函数处理异步结果。

```javascript
console.log("开始");

setTimeout(() => {
    console.log("异步任务完成");
}, 1000);

console.log("继续执行");
```

输出顺序为：

```text
开始
继续执行
异步任务完成
```

`setTimeout()` 注册定时器后立即返回，不会阻塞当前代码等待计时结束。

但是，当多个异步操作之间存在依赖关系时，层层嵌套的回调容易形成回调地狱（Callback Hell）。

```javascript
// 示意代码
loadConfig(config => {
    loadSession(config, session => {
        loadMessages(session, messages => {
            renderMessages(messages);
        });
    });
});
```

Promise 提供了更统一的异步结果管理和组合机制。

## 9. Promise 异步结果管理

### 9.1 Promise 的基本概念

Promise 是表示某个操作最终完成结果的对象。

它允许程序在操作尚未完成时获得一个可以继续传递、组合和等待的结果容器，并在操作成功或失败后执行相应逻辑。

Promise 具有三种状态：

![Promise 的 Pending、Fulfilled、Rejected 状态转换](assets/02-javascript/08-promise-states.svg)

*Promise 状态转换。*

Promise 从 `pending` 进入 `fulfilled` 或 `rejected` 后，其最终状态就不会再改变。

需要区分 resolved 与 fulfilled：resolved 表示 Promise 的命运已经确定，可能是直接兑现，也可能是跟随另一个尚未完成的 Promise。因此，resolved 不一定意味着结果已经成功返回。

### 9.2 创建 Promise

```javascript
function delay(ms) {
    return new Promise(resolve => {
        setTimeout(() => {
            resolve("完成");
        }, ms);
    });
}

const promise = delay(1000);
```

Promise 构造函数接收一个执行器（Executor），并向执行器提供 `resolve` 和 `reject` 函数。

一个重要特点是：**Promise 的执行器在构造 Promise 时立即同步执行，而不是等到调用 `then()` 或 `await` 时才开始执行。**

因此，Promise 并不天然代表尚未启动的任务。

在实际开发中，许多异步 API 已经直接返回 Promise，通常不需要再手动使用 `new Promise()` 包装。

### 9.3 then、catch 与 finally

Promise 提供三个常用的结果处理方法。

| 方法 | 作用 |
|---|---|
| `.then()` | 处理成功结果，也可接收失败处理函数 |
| `.catch()` | 处理失败原因 |
| `.finally()` | 在成功或失败后执行清理逻辑 |

```javascript
delay(1000)
    .then(result => {
        console.log(result);
    })
    .catch(error => {
        console.error(error);
    })
    .finally(() => {
        console.log("任务结束");
    });
```

即使 Promise 已经完成，`then()` 注册的处理函数也不会立即在当前同步调用栈中执行，而是由后续的微任务调度执行。

### 9.4 Promise 链式调用

`then()` 会返回一个新的 Promise，因此多个操作可以组成异步处理链。

```javascript
Promise.resolve(10)
    .then(value => value * 2)
    .then(value => value + 5)
    .then(value => {
        console.log(value); // 25
    });
```

如果 `then()` 中返回普通值，后续处理函数可以获得该值；如果返回另一个 Promise，后续处理将等待其最终结果；如果抛出异常，则返回的 Promise 会被拒绝。

![Promise 链的返回值传递与转换](assets/02-javascript/09-promise-chain.svg)

*Promise 链通过返回值传递和转换异步结果。*

链式调用中常见的错误是忘记返回内部 Promise，导致后续逻辑没有正确等待异步操作完成。

## 10. async/await

### 10.1 async 函数

`async` 是用于定义异步函数的关键字。

```javascript
async function getModelName() {
    return "chat-model";
}

const result = getModelName();
```

即使函数内部返回的是一个普通字符串，调用 `async` 函数也会得到一个 Promise。

如果异步函数内部抛出未捕获的异常，返回的 Promise 会进入拒绝状态。

### 10.2 await 的工作机制

`await` 用于等待一个异步结果，并在结果可用后恢复当前异步函数的执行。

```javascript
async function run() {
    console.log("任务开始");

    const result = await delay(1000);

    console.log(result);
}

run();

console.log("其他任务");
```

输出顺序为：

```text
任务开始
其他任务
完成
```

![await 的暂停、让出执行机会与微任务恢复执行](assets/02-javascript/10-await-suspension.svg)

*await 暂停当前异步函数，而不是阻塞整个 JavaScript 主线程。*

异步函数从调用开始到第一个实际执行的 `await` 之前，会同步执行。遇到 `await` 时，函数让出执行机会，等到所等待的结果可用后再通过微任务恢复执行。

即使等待的是已经兑现的 Promise 或普通值，`await` 后面的代码也不会在同一个同步执行过程中立即继续。（[MDN：async function](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function)）

`async/await` 是建立在 Promise 之上的语言机制，使异步代码能够采用类似同步代码的组织方式，但不会改变底层异步执行的本质。

### 10.3 异步异常处理

使用 `async/await` 后，可以通过 `try...catch...finally` 统一处理异步操作中的异常。

```javascript
async function runTask() {
    try {
        const result = await delay(1000);
        console.log(result);
    } catch (error) {
        console.error("任务失败：", error);
    } finally {
        console.log("清理任务状态");
    }
}
```

当被等待的 Promise 进入拒绝状态时，`await` 会在恢复执行时抛出对应的失败原因。

需要注意，如果在 `try` 中调用了返回 Promise 的函数，却没有等待它或者注册失败处理函数，`catch` 通常无法捕获该 Promise 后续产生的拒绝。

```javascript
// 错误示例：未等待异步失败
try {
    Promise.reject(new Error("请求失败"));
} catch (error) {
    console.error(error);
}
```

工程中应当明确异步任务的错误处理责任，避免未处理的 Promise 拒绝（Unhandled Promise Rejection）。

## 11. 异步任务的顺序与并发执行

### 11.1 顺序执行与并发执行

以下示例假设 `loadConfig()` 和 `loadHistory()` 是两个返回 Promise 的独立异步操作。

顺序执行：

```javascript
const config = await loadConfig();
const history = await loadHistory();
```

第二个操作需要等第一个操作完成后才启动。

如果两个操作不存在数据依赖，可以使用 `Promise.all()` 进行并发等待。

```javascript
const [config, history] = await Promise.all([
    loadConfig(),
    loadHistory()
]);
```

![两个独立 I/O 操作顺序与并发执行的时间对比](assets/02-javascript/11-sequential-vs-concurrent.svg)

*假设两个独立 I/O 操作分别耗时 1 秒和 2 秒，忽略额外开销。顺序执行的理想总等待时间为 3 秒，并发执行的理想总等待时间为 2 秒。*

在多个独立 I/O 操作能够充分重叠的理想条件下，顺序执行的等待时间近似为：

$$
T_{\mathrm{seq}}=\sum_{i=1}^{n}t_i
$$

并发执行的等待时间近似为：

$$
T_{\mathrm{concurrent}}=\max_{i=1}^{n}t_i
$$

实际耗时还会受到网络、服务端处理能力、连接数限制和资源竞争等因素影响。

### 11.2 Promise 的组合方法

| 方法 | 完成条件 | 典型用途 |
|---|---|---|
| `Promise.all()` | 全部成功才成功，任意拒绝则拒绝 | 同时加载必要的数据 |
| `Promise.allSettled()` | 等待所有输入进入最终状态 | 批量文档处理结果统计 |
| `Promise.race()` | 采用第一个完成的结果或失败原因 | 竞争式等待、超时包装 |
| `Promise.any()` | 第一个成功结果；全部失败才拒绝 | 多个候选服务择一成功 |

`Promise.all()` 和 `Promise.allSettled()` 的结果顺序与输入顺序一致，不一定与实际完成顺序相同。

需要特别注意，Promise 组合方法负责协调异步结果，而不是创建线程或自动取消其他任务。例如，`Promise.all()` 因为一个任务失败而提前拒绝时，其他已经启动的操作仍然可能继续运行。（[MDN：Using promises](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises)）

### 11.3 异步数组遍历

在实际开发中，经常需要对多个数据项执行异步操作。

以下是一种常见错误：

```javascript
// 错误示例
await documents.forEach(async document => {
    await uploadDocument(document);
});
```

`forEach()` 不会收集并等待回调函数返回的 Promise，因此外层 `await` 不会达到预期效果。

如果需要顺序执行，应使用 `for...of`：

```javascript
for (const document of documents) {
    await uploadDocument(document);
}
```

如果需要并发执行，可以使用 `map()` 与 `Promise.all()`：

```javascript
await Promise.all(
    documents.map(document => {
        return uploadDocument(document);
    })
);
```

对于大量文档，直接启动全部异步任务可能造成网络压力、服务端限流或资源耗尽。因此，还需要根据实际容量限制并发数量。

## 12. JavaScript 事件循环

### 12.1 调用栈

调用栈（Call Stack）用于管理函数的执行上下文，采用后进先出（LIFO）的结构。

```javascript
function second() {
    console.log("执行 second");
}

function first() {
    second();
}

first();
```

![调用栈中 first 和 second 的入栈与出栈](assets/02-javascript/12-call-stack.svg)

当函数被调用时，其执行上下文进入调用栈；函数执行结束后，对应的执行上下文退出调用栈。

同一个执行代理中的普通 JavaScript 任务通常遵循执行至完成（Run-to-completion）原则。当前同步任务执行结束之前，其他普通任务不会随意插入当前调用栈。

### 12.2 任务与微任务

浏览器使用事件循环（Event Loop）协调 JavaScript 执行、异步事件处理以及页面渲染。

浏览器事件循环中需要区分两类重要的调度单位：任务（Task）与微任务（Microtask）。

任务在一些教程中也称为宏任务（Macrotask），但 HTML 标准主要使用 Task 这一术语。

| 类型 | 常见来源 |
|---|---|
| 任务 Task | 脚本执行、定时器回调、用户点击等事件 |
| 微任务 Microtask | Promise 的反应处理函数、`await` 后的恢复执行、`queueMicrotask()`、MutationObserver 通知 |

在典型的浏览器执行过程中，事件循环选择并执行一个任务，在适当的微任务检查点处理所有已排队的微任务，随后浏览器可能获得更新渲染的机会。

![浏览器事件循环中的任务、微任务检查点和渲染机会](assets/02-javascript/13-event-loop.svg)

*浏览器事件循环的简化执行模型。*

上述模型用于理解常见 JavaScript 调度行为。实际浏览器可以具有多个任务队列，微任务检查点也可能出现在其他符合条件的位置，并不是所有任务都严格按照一个全局 FIFO 队列执行，也不是每轮循环都会重新渲染页面。（[WHATWG HTML Standard：Event loops](https://html.spec.whatwg.org/multipage/webappapis.html#event-loops)；[MDN：JavaScript execution model](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Execution_model)）

### 12.3 事件循环执行顺序

下面是一个典型的 JavaScript 异步执行顺序示例。

```javascript
console.log("A");

setTimeout(() => {
    console.log("B");
}, 0);

Promise.resolve().then(() => {
    console.log("C");
});

queueMicrotask(() => {
    console.log("D");
});

console.log("E");
```

输出顺序为：

```text
A
E
C
D
B
```

![同步任务、微任务和定时器任务的执行顺序：A、E、C、D、B](assets/02-javascript/14-execution-order.svg)

需要注意，`setTimeout(fn, 0)` 不表示立即执行 `fn`。它只是注册一个定时器，回调必须等待定时条件满足，并在事件循环中获得执行机会。

### 12.4 async/await 与事件循环

再考虑一个包含 `async/await` 的例子：

```javascript
async function run() {
    console.log("B");

    await Promise.resolve();

    console.log("D");
}

console.log("A");

run();

console.log("C");
```

输出顺序为：

```text
A
B
C
D
```

调用 `run()` 时，函数先同步输出 B。遇到 `await` 后，函数暂停，调用方继续输出 C。当前同步代码执行结束后，异步函数通过微任务恢复执行并输出 D。

掌握这种执行顺序，比记忆大量复杂的事件循环面试题更有价值。

### 12.5 为什么异步代码仍可能导致页面卡顿

事件循环需要等待当前任务完成，也需要在微任务检查点处理已经排队的微任务。

如果某个同步函数长期占据主线程，或者程序持续产生大量微任务，使微任务队列迟迟无法清空，页面交互和渲染就可能被延迟。

```javascript
async function calculate() {
    let sum = 0;

    for (let i = 0; i < 1000000000; i++) {
        sum += i;
    }

    return sum;
}
```

虽然使用了 `async` 关键字，但内部循环仍然是同步计算，因此可能阻塞浏览器主线程。

在 AI 应用中，大规模文档解析、复杂数据转换、图表计算以及过于频繁的界面更新，都可能引发类似问题。

工程上应根据工作负载选择分批处理、主动让出主线程、Web Worker 或后端计算等方式。仅仅插入 `await Promise.resolve()` 并不保证浏览器有机会更新渲染。

## 13. AI 全栈开发中的异步工程问题

### 13.1 异步任务状态管理

异步操作通常需要区分尚未开始、执行中、成功和失败等业务状态。

例如：

```javascript
// 示意代码：requestAnswer 代表异步模型请求
let loading = false;

async function sendMessage(prompt) {
    if (loading) {
        return;
    }

    loading = true;

    try {
        const answer = await requestAnswer(prompt);
        return answer;
    } finally {
        loading = false;
    }
}
```

这里通过 `loading` 标记避免重复提交，并利用 `finally` 确保任务结束后恢复状态。

需要区分 Promise 状态和业务状态。Promise 成功兑现并不一定意味着整个 AI 业务任务成功，例如 HTTP 请求成功返回，但响应内容仍可能表示模型调用失败。

### 13.2 异步竞态条件

JavaScript 的单线程执行并不能消除异步竞态条件（Race Condition）。

例如，用户连续发起两次知识库搜索，后发出的请求可能先返回。

![异步搜索请求 A 与 B 乱序返回引起的竞态条件](assets/02-javascript/15-race-condition.svg)

*异步请求完成顺序不同，可能导致过期结果覆盖最新状态。*

一种常见解决方式是为请求分配递增的版本号，仅允许最新请求更新状态。

```javascript
// 示意代码
let latestRequestId = 0;

async function search(query) {
    const requestId = ++latestRequestId;

    const result = await searchDocuments(query);

    if (requestId === latestRequestId) {
        updateResults(result);
    }
}
```

这样，即使旧请求在新请求之后完成，也不会错误地覆盖最新结果。

### 13.3 超时与取消

Promise 本身没有统一的底层任务取消机制。

例如，使用 `Promise.race()` 可以让调用方在超时后不再等待结果，但并不会自动终止原来的网络请求。

真正取消异步操作，需要底层 API 提供相应的取消能力。浏览器中常用的机制是 `AbortController` 与 `AbortSignal`，相关 API 在 [FE-04《浏览器与 Web API》](04-browser-and-web-api.md)中介绍。

对于 AI 应用中的“停止生成”功能，还需要进一步区分前端停止等待、网络连接关闭、后端停止任务以及上游模型停止生成。这些操作并不天然等价。

服务端相关机制见 [BE-11《流式响应与实时通信》](../03-backend/11-streaming-apis.md)。

### 13.4 异步迭代

普通 Promise 通常表示一个最终结果，而流式操作可能需要持续返回多个结果。

JavaScript 可以通过异步迭代器（Async Iterator）和 `for await...of` 依次消费异步产生的数据。

```javascript
async function* generateChunks() {
    yield "检索";
    await delay(100);

    yield "增强";
    await delay(100);

    yield "生成";
}

async function consume() {
    let answer = "";

    for await (const chunk of generateChunks()) {
        answer += chunk;
        console.log(answer);
    }
}

consume();
```

预期输出：

```text
检索
检索增强
检索增强生成
```

异步生成器使用 `async function*` 定义，可以通过 `yield` 多次提供结果，并通过 `await` 等待其他异步操作。

在真实的大模型应用中，异步迭代可以用于组织增量数据消费过程。但网络数据块、SSE 事件和模型 Token 并不一定一一对应，具体流式解析和界面更新机制归 [FE-08《AI 产品交互与流式界面》](08-ai-product-ui.md)。

## 14. 常见问题与工程建议

| 常见问题 | 原因及处理方式 |
|---|---|
| 变量尚未声明就被访问 | 理解作用域、声明初始化与暂时性死区 |
| 修改新对象导致旧对象变化 | 检查对象引用与浅拷贝 |
| 对象方法中的 `this` 异常 | 检查调用方式、绑定与箭头函数 |
| 默认参数覆盖了合法的 0 | 区分 `\|\|` 与 `??` |
| 异步操作返回 Promise 而不是结果 | 使用 `await` 或 `then()` 获取结果 |
| `try...catch` 没有捕获异步异常 | 检查是否正确等待 Promise |
| 多个请求执行速度较慢 | 检查无依赖任务是否被不必要地顺序执行 |
| 异步循环提前结束 | 避免使用 `forEach()` 等待异步回调 |
| 大量请求造成限流 | 控制并发数量 |
| 旧请求覆盖新请求结果 | 使用请求标识、取消或其他竞态控制方式 |
| `async` 函数仍然阻塞页面 | 检查内部是否存在长时间同步计算 |
| 定时器执行晚于预期 | 检查调用栈、任务调度和微任务积压 |

对于现代前端开发，推荐保持清晰的模块边界、显式的异步依赖和统一的异常处理，同时避免不必要的全局变量、复杂继承和过度并发。

## 15. 知识自检

**1. `const` 声明的对象为什么仍然可以修改属性？**

因为 `const` 限制的是变量绑定的重新赋值，而不是对象内部的数据变化。

**2. 为什么两个内容相同的对象使用 `===` 比较可能得到 false？**

因为对象的严格相等比较基于对象身份，而不是内部属性内容是否相同。

**3. 浅拷贝与深拷贝有什么区别？**

浅拷贝复制外层结构，但可能共享嵌套对象；深拷贝需要进一步复制嵌套数据结构。

**4. `map()`、`filter()` 和 `reduce()` 分别用于什么？**

分别用于数据转换、条件筛选和结果归约。

**5. 什么是闭包？**

闭包是函数及其所关联的词法环境，使函数能够持续访问其定义时可访问的外部变量绑定。

**6. 箭头函数与普通函数的 this 有什么区别？**

普通函数的 `this` 通常由调用方式决定，而箭头函数使用外部词法环境中的 `this`。

**7. JavaScript 如何通过原型链查找属性？**

先查找对象自身属性，再沿内部原型链接逐级查找，直到找到属性或到达原型链终点。

**8. Promise 有哪些状态？**

`pending`、`fulfilled` 和 `rejected`，其中后两者为最终状态。

**9. async 函数一定返回 Promise 吗？**

是。普通返回值会成为返回 Promise 的兑现值，未捕获异常会使其被拒绝。

**10. await 是否会阻塞 JavaScript 主线程？**

等待操作本身不会阻塞整个主线程，但异步函数中的同步计算仍然可能阻塞主线程。

**11. 为什么 Promise.then 通常比 setTimeout(fn, 0) 更早执行？**

因为 Promise 的反应处理函数通过微任务执行，而定时器回调属于后续任务。在常见的同一脚本调度场景中，微任务会先被处理。

**12. Promise.all 是否会在某个任务失败后自动取消其他任务？**

不会。其他已经启动的异步操作仍然可能继续运行。

**13. 为什么 JavaScript 单线程仍然存在竞态条件？**

因为多个异步操作的完成顺序可能不同，并且可以在不同执行阶段访问或更新共享状态。

**14. Promise 与异步迭代器有什么区别？**

Promise 通常表示一个最终结果，异步迭代器则允许消费者依次获取多个异步产生的结果。

## 16. 本篇教程知识体系

![JavaScript 语言基础、核心语言机制、异步编程、执行与调度的知识体系及后续技术](assets/02-javascript/16-knowledge-map.svg)

对于 AI 全栈开发岗位，JavaScript 最值得重点掌握的知识是**对象与数组处理、闭包、模块化、Promise、async/await、事件循环及异步任务协调**。这些知识将贯穿后续前端开发过程。

## 参考资料

1. [ECMAScript Language Specification](https://tc39.es/ecma262/)：JavaScript 语言标准。
2. [MDN：JavaScript Guide](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide)：JavaScript 系统学习指南。
3. [MDN：Grammar and types](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Grammar_and_types)：语言语法、变量及数据类型。
4. [MDN：Closures](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures)：闭包与词法作用域。
5. [MDN：Inheritance and the prototype chain](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Inheritance_and_the_prototype_chain)：原型链与继承机制。
6. [MDN：JavaScript modules](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules)：ES Module 模块化机制。
7. [MDN：Using promises](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises)：Promise 与异步操作组合。
8. [MDN：async function](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function)：异步函数与 await。
9. [MDN：JavaScript execution model](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Execution_model)：JavaScript 执行模型。
10. [WHATWG HTML Standard：Event loops](https://html.spec.whatwg.org/multipage/webappapis.html#event-loops)：浏览器事件循环规范。
