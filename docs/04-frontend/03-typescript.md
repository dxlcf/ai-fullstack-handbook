---
read_date: null
is_read: false
mastery: null
---

# TypeScript 类型系统

- **教程 ID：** FE-03
- **所属模块：** 05-frontend（前端开发）
- **学习优先级：** P0（核心）
- **前置知识：** [FE-02《JavaScript 语言与异步机制》](02-javascript.md)
- **适用范围：** AI 全栈开发、大模型应用、Agent 应用及通用 Web 前端开发
- **参考依据：** TypeScript 官方 Handbook，查阅日期为 2026-11-30。
- **最后更新日期：** 2026-11-30

## 1. 学习目标与适用范围

JavaScript 是动态类型语言，虽然具有较高的灵活性，但随着应用规模扩大，容易出现参数类型错误、对象属性缺失、前后端数据结构不一致等问题。TypeScript 通过引入静态类型系统，使开发者能够在代码运行之前发现大量此类错误。

对于 AI 全栈开发工程师，TypeScript 的主要价值体现在聊天消息建模、前后端接口约束、React 组件参数、Agent 执行状态以及大模型流式响应处理等方面。

本篇教程重点掌握以下知识：

- TypeScript 的基本原理、静态类型检查与类型推断。
- 基础类型、接口、类型别名与结构化类型系统。
- 联合类型、交叉类型与类型收窄。
- 泛型与常用工具类型。
- 静态类型检查与运行时数据验证的区别。
- AI 应用中的数据契约与类型设计。

本篇不重复 JavaScript 语言语法，也不深入复杂条件类型、递归类型、类型体操及编译器内部实现。React 组件设计与 AI 流式界面的具体实现由后续专题负责。

## 2. TypeScript 概述

### 2.1 TypeScript 是什么

TypeScript 是由微软开发的编程语言，在 JavaScript 的基础上增加了静态类型系统及相关语言特性，保留了 JavaScript 的核心运行语义。

例如，在 JavaScript 中：

```javascript
function add(a, b) {
  return a + b;
}

add(10, "20"); // "1020"
```

由于 JavaScript 的隐式类型转换机制，上述代码能够运行，但结果可能不符合开发者的预期。

使用 TypeScript 可以明确参数和返回值的类型：

```typescript
function add(a: number, b: number): number {
  return a + b;
}

add(10, 20);   // 正确
add(10, "20"); // 类型检查错误
```

TypeScript 可以在开发阶段发现参数类型不匹配的问题，而不必等到程序运行后才发现异常。

### 2.2 TypeScript 的工作机制

![TypeScript 静态检查与代码转换机制](assets/03-typescript/01-type-checking-and-transpilation.svg)

*图 1　TypeScript 静态检查与代码转换机制*

TypeScript 的处理过程主要包含两个任务：

| 任务 | 作用 |
|---|---|
| 类型检查（Type Checking） | 分析代码是否满足类型约束 |
| 代码转换（Transpilation） | 将 TypeScript 源代码转换为 JavaScript |

这两个任务可以由 TypeScript 编译器 `tsc` 完成，也可以在现代前端工具链中分别执行。代码能够成功转换，并不一定意味着通过了类型检查。

TypeScript 中的类型注解、接口和泛型参数通常会在转换过程中被擦除，这称为**类型擦除（Type Erasure）**。

例如：

```typescript
function greet(name: string): string {
  return `Hello, ${name}`;
}
```

转换后的 JavaScript 代码可以表示为：

```javascript
function greet(name) {
  return `Hello, ${name}`;
}
```

因此，TypeScript 的类型系统主要在开发和构建阶段发挥作用，而 JavaScript 负责实际运行。

### 2.3 JavaScript 与 TypeScript 的区别

| 对比维度 | JavaScript | TypeScript |
|---|---|---|
| 类型系统 | 动态类型 | 静态类型检查，允许渐进式使用 |
| 类型注解 | 不支持原生 TS 类型注解 | 支持 |
| 类型推断 | 不提供语言级静态检查 | 支持 |
| 接口与泛型 | 无对应静态类型语法 | 支持 |
| 错误发现 | 主要依赖运行时、测试等手段 | 可提前发现部分类型错误 |
| 实际运行 | JavaScript | 通常转换为 JavaScript 后运行 |
| 工程维护 | 依赖约定、文档和测试 | 额外提供静态类型契约 |

TypeScript 不会直接提高 JavaScript 的运行速度，也无法消除所有运行时错误。其核心价值是提高代码的可靠性、可读性、可维护性以及重构效率。

## 3. 基础类型与类型推断

### 3.1 常用类型

TypeScript 在 JavaScript 原有数据类型的基础上，提供了更加丰富的静态类型表达能力。

| 类型 | 含义 | 示例 |
|---|---|---|
| `string` | 字符串 | `"hello"` |
| `number` | 数值 | `100`、`3.14` |
| `boolean` | 布尔值 | `true`、`false` |
| `null` | 显式空值 | `null` |
| `undefined` | 未定义值 | `undefined` |
| `object` | 非原始类型 | 普通对象、数组等 |
| `T[]` | 指定元素类型的数组 | `string[]` |
| `Array<T>` | 泛型数组 | `Array<number>` |
| Tuple | 元组类型 | `[string, number]` |
| `any` | 放宽类型检查 | 任意值 |
| `unknown` | 类型尚不明确的值 | 外部输入 |
| `void` | 不关心函数返回值 | 日志函数 |
| `never` | 不可能出现的值 | 永远抛出异常的函数 |

例如：

```typescript
let modelName: string = "gpt-model";
let temperature: number = 0.7;
let streaming: boolean = true;

let documents: string[] = ["doc1", "doc2"];
let embedding: number[] = [0.12, 0.35, 0.78];

let coordinate: [number, number] = [120, 30];
```

数组用于描述同类元素的集合，元组（Tuple）则可以约束不同位置的元素类型及长度。

### 3.2 类型注解与类型推断

类型注解（Type Annotation）是开发者显式声明类型的方式；类型推断（Type Inference）是 TypeScript 根据代码上下文自动确定类型的机制。

```typescript
// 显式类型注解
let count: number = 10;

// 自动类型推断
let count2 = 10;

count2 = 20;     // 正确
count2 = "20";   // 类型检查错误
```

TypeScript 还可以推断函数返回值和回调函数参数的类型。

```typescript
function multiply(a: number, b: number) {
  return a * b;
}

// 自动推断返回类型为 number

const scores = [0.8, 0.9, 0.95];

const result = scores.map(score => score * 100);
// score 被推断为 number
// result 被推断为 number[]
```

实际开发中，不需要为每个变量都编写类型注解。局部变量优先利用类型推断，对外暴露的函数、数据模型和公共接口则宜使用明确的类型声明。参见 [Everyday Types](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html) 和 [Type Inference](https://www.typescriptlang.org/docs/handbook/type-inference.html)。

### 3.3 any、unknown、void 与 never

这四种类型是 TypeScript 中需要重点理解的特殊类型。

| 类型 | 核心特点 | 典型用途 |
|---|---|---|
| `any` | 基本绕过该值的静态类型检查 | 迁移旧代码 |
| `unknown` | 可以接收任意值，但使用前需要确认类型 | API 数据、模型输出 |
| `void` | 表示函数不提供需要使用的返回结果 | 回调函数、日志函数 |
| `never` | 表示不存在的值或无法正常返回的结果 | 异常抛出、穷尽性检查 |

`any` 与 `unknown` 的区别尤其重要。

```typescript
let data: any = "hello";

data.nonExistentMethod();
// 类型检查通过，但运行时可能报错
```

如果改为 `unknown`：

```typescript
let data: unknown = "hello";

// data.toUpperCase(); // 类型检查错误

if (typeof data === "string") {
  console.log(data.toUpperCase());
}
```

`unknown` 要求开发者确认数据类型后再进行操作。

在 AI 应用中，来自大模型、第三方工具和外部 API 的数据往往不能直接信任，因此应优先使用 `unknown`，而不是使用 `any` 跳过类型检查。

### 3.4 函数类型

TypeScript 可以约束函数的参数、返回值以及回调函数的签名。

```typescript
function formatScore(score: number): string {
  return `${(score * 100).toFixed(2)}%`;
}
```

也可以使用类型别名描述函数：

```typescript
type MessageHandler = (message: string) => void;

const handler: MessageHandler = (message) => {
  console.log(message);
};
```

异步函数的返回类型通常使用 `Promise<T>` 表示。

```typescript
async function getModelName(): Promise<string> {
  return "gpt-model";
}
```

`Promise<string>` 表示异步操作成功完成时得到字符串，并不意味着该操作一定成功。Promise 的执行机制参见 [FE-02《JavaScript 语言与异步机制》](02-javascript.md)。

## 4. 接口、类型别名与结构化类型

### 4.1 interface 接口

接口（Interface）用于描述对象应当具有的数据结构或行为约定。

例如，定义 AI 应用中的聊天消息：

```typescript
interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: string;
}
```

创建符合接口约束的对象：

```typescript
const message: Message = {
  id: "msg-001",
  role: "user",
  content: "请分析设备故障原因",
  createdAt: "2026-11-30T10:00:00Z"
};
```

如果缺少必要字段，或者字段类型不匹配，TypeScript 将报告类型错误。

接口也可以描述嵌套的数据结构：

```typescript
interface Citation {
  documentId: string;
  title: string;
  score: number;
}

interface ChatResponse {
  message: Message;
  citations: Citation[];
}
```

这种方式适合描述后端 API 的请求参数、响应数据、RAG 检索结果及 Agent 执行记录。

### 4.2 可选属性与只读属性

使用 `?` 表示可选属性，使用 `readonly` 表示不能通过该类型直接重新赋值的属性。

```typescript
interface Document {
  readonly id: string;
  title: string;
  description?: string;
  status: "pending" | "indexed" | "failed";
}
```

这里，`id` 是只读属性，`description` 可以省略，而 `title` 和 `status` 是必填属性。

需要区分字段可选与字段可空：

| 属性定义 | 含义 |
|---|---|
| `name: string` | 必须提供字符串 |
| `name?: string` | 可以省略，读取时可能为 `undefined` |
| `name: string \| null` | 必须提供，允许为 `null` |
| `name?: string \| null` | 可以省略，也允许为 `null` |

以上按照启用 `strictNullChecks` 的情况理解。

此外，`readonly` 主要提供静态赋值约束，不会自动冻结运行时对象，也不意味着嵌套对象具有深层不可变性。

### 4.3 type 类型别名

类型别名（Type Alias）使用 `type` 为类型定义名称。

```typescript
type Role = "user" | "assistant" | "system";

type Message = {
  id: string;
  role: Role;
  content: string;
};
```

除了对象类型，`type` 还能够描述联合类型、元组、函数类型及其他类型组合。

```typescript
type MessageId = string;

type Embedding = number[];

type TaskStatus = "pending" | "running" | "completed" | "failed";
```

### 4.4 interface 与 type 的区别

| 对比维度 | interface | type |
|---|---|---|
| 描述对象结构 | 支持 | 支持 |
| 定义联合类型 | 不直接支持 | 支持 |
| 定义原始类型别名 | 不支持 | 支持 |
| 泛型 | 支持 | 支持 |
| 类型扩展 | `extends` | `&` 等方式 |
| 同名声明合并 | 支持 | 不支持 |

接口扩展示例：

```typescript
interface BaseMessage {
  id: string;
  content: string;
}

interface AssistantMessage extends BaseMessage {
  model: string;
  tokenCount: number;
}
```

在日常开发中，可以采用简单的选择原则：普通对象结构使用 `interface` 或 `type` 均可；联合类型、状态类型和复杂类型组合通常使用 `type`。没有必要为了选择其中一种语法而引入额外复杂性。参见 [Everyday Types](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html) 和 [Object Types](https://www.typescriptlang.org/docs/handbook/2/objects.html)。

### 4.5 结构化类型系统

TypeScript 主要采用结构化类型系统（Structural Type System），即类型是否兼容，主要取决于其成员结构，而不是类型名称。

```typescript
interface User {
  id: string;
  name: string;
}

const admin = {
  id: "001",
  name: "Alice",
  permission: "admin"
};

const user: User = admin; // 正确
```

虽然 `admin` 没有显式声明实现 `User` 接口，但它具有 `User` 所要求的全部属性，且对应属性类型兼容，因此可以赋值给 `User` 类型的变量。

![TypeScript 结构化类型兼容机制](assets/03-typescript/02-structural-typing.svg)

*图 2　TypeScript 结构化类型兼容机制*

不过，直接将对象字面量赋值给某个类型时，TypeScript 还会执行额外属性检查（Excess Property Checking）。

```typescript
const user: User = {
  id: "001",
  name: "Alice",
  permission: "admin" // 类型检查错误
};
```

结构化类型为不同模块之间的数据传递提供了灵活性，但并不意味着类型完全相同，也不意味着运行时对象会自动删除额外属性。参见 [Type Compatibility](https://www.typescriptlang.org/docs/handbook/type-compatibility.html) 和 [Object Types](https://www.typescriptlang.org/docs/handbook/2/objects.html)。

## 5. 联合类型、交叉类型与类型收窄

### 5.1 联合类型与字面量类型

联合类型（Union Type）使用 `|` 表示一个值可以属于多个类型中的任意一种。

```typescript
let id: string | number;

id = "001";
id = 100;
```

字面量类型（Literal Type）则将类型限制为某个具体值。将多个字面量类型组合起来，可以准确表达有限的业务状态。

```typescript
type Role = "user" | "assistant" | "system";

type TaskStatus =
  | "pending"
  | "running"
  | "completed"
  | "failed";

let status: TaskStatus = "running";

// status = "unknown"; // 类型检查错误
```

相比使用普通 `string`，字面量联合类型能够避免无效的状态名称，并为编辑器提供更精确的自动补全。

TypeScript 也提供 `enum` 枚举，但对于消息角色、任务状态等简单字符串集合，字面量联合类型通常更加轻量，也便于与 JSON 数据交互。

### 5.2 交叉类型

交叉类型（Intersection Type）使用 `&` 表示一个值需要同时满足多个类型的约束。

```typescript
type Identifiable = {
  id: string;
};

type Timestamped = {
  createdAt: string;
};

type Entity = Identifiable & Timestamped;

const entity: Entity = {
  id: "001",
  createdAt: "2026-11-30T10:00:00Z"
};
```

联合类型表示多种可能性，交叉类型表示同时满足多个约束。

| 类型组合 | 逻辑含义 | 使用场景 |
|---|---|---|
| `A \| B` | A 或 B | 多种消息、任务状态 |
| `A & B` | 同时满足 A 和 B | 组合公共字段 |

交叉类型不是简单的对象覆盖操作。如果两个类型对同一个字段提出不兼容的约束，该字段可能变成无法满足的 `never` 类型。

### 5.3 类型收窄

当一个变量具有多种可能类型时，TypeScript 可以根据条件判断和控制流，进一步确定其在特定代码分支中的类型，这称为**类型收窄（Type Narrowing）**。

```typescript
function formatId(id: string | number): string {
  if (typeof id === "string") {
    return id.toUpperCase();
  }

  return id.toString();
}
```

在 `if` 分支中，`id` 被收窄为 `string`；在后续代码中，`id` 被收窄为 `number`。

常见的类型收窄方式如下：

| 判断方式 | 用途 |
|---|---|
| `typeof` | 判断字符串、数值等基本类型 |
| `instanceof` | 判断对象是否为某个类的实例 |
| `in` | 判断对象是否具有某个属性 |
| `===`、`!==` | 根据具体值进行类型收窄 |
| `switch` | 根据不同状态区分类型 |
| 自定义类型谓词 | 根据业务判断进行收窄 |

### 5.4 可辨识联合类型

可辨识联合类型（Discriminated Union）是 AI 全栈开发中非常实用的一种类型设计方式。

它通过一个公共的字面量字段区分不同对象结构，使 TypeScript 能够根据该字段确定对象的具体类型。

例如，一个 AI 服务可能返回三种不同的流式事件：

```typescript
type StreamEvent =
  | {
      type: "delta";
      content: string;
    }
  | {
      type: "done";
      tokenCount: number;
    }
  | {
      type: "error";
      message: string;
    };
```

这里的 `type` 字段就是辨识字段。

![基于可辨识联合类型的流式事件建模](assets/03-typescript/03-discriminated-union.svg)

*图 3　基于可辨识联合类型的流式事件建模*

处理事件时：

```typescript
function handleEvent(event: StreamEvent): void {
  switch (event.type) {
    case "delta":
      console.log(event.content);
      break;

    case "done":
      console.log(event.tokenCount);
      break;

    case "error":
      console.error(event.message);
      break;
  }
}
```

TypeScript 会自动识别每个分支中可以访问的属性，从而避免在错误事件中访问 `tokenCount` 等不合理的操作。

这种设计非常适合 AI 聊天消息、SSE 流式事件、Agent 工具调用事件及异步任务状态管理。

### 5.5 never 与穷尽性检查

使用 `never` 可以进一步检查联合类型的所有分支是否均已处理，这称为穷尽性检查（Exhaustiveness Checking）。

在上述 `switch` 语句中增加：

```typescript
default: {
  const unexpected: never = event;
  throw new Error(`Unexpected event: ${unexpected}`);
}
```

如果未来为 `StreamEvent` 增加一种新事件，却没有添加对应的处理分支，TypeScript 就会报告类型错误。

这使得类型系统不仅能够约束数据结构，还能够帮助开发者在扩展业务功能时发现遗漏的处理逻辑。参见 [Narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html)。

## 6. 泛型

### 6.1 泛型是什么

泛型（Generics）允许函数、接口和类型别名接收类型参数，从而在保留类型信息的同时复用代码。

例如，获取数组的第一个元素：

```typescript
function first<T>(items: T[]): T | undefined {
  return items[0];
}

const a = first<number>([1, 2, 3]);
const b = first<string>(["a", "b", "c"]);
```

其中，`T` 是类型参数。TypeScript 也可以根据传入的参数自动推断 `T`。

```typescript
const a = first([1, 2, 3]);
// number | undefined

const b = first(["a", "b"]);
// string | undefined
```

泛型与 `any` 的区别在于：`any` 会丢失大量类型信息，而泛型能够保持输入与输出之间的类型关联。

### 6.2 泛型接口与泛型类型

在全栈开发中，多个后端接口可能使用统一的响应结构，但返回不同的业务数据。

可以使用泛型进行描述：

```typescript
type ApiResponse<T> =
  | {
      success: true;
      data: T;
    }
  | {
      success: false;
      error: string;
    };
```

针对不同接口，只需要传入不同的数据类型。

```typescript
interface User {
  id: string;
  name: string;
}

interface ChatResult {
  answer: string;
  tokenCount: number;
}

type UserResponse = ApiResponse<User>;

type ChatResponse = ApiResponse<ChatResult>;
```

这样既复用了公共响应结构，又保留了每个接口的具体业务类型。

类似地，也可以定义通用分页结构：

```typescript
interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

type UserPage = Page<User>;
```

### 6.3 泛型约束

泛型默认可以接收任意满足其使用条件的类型。使用 `extends` 可以进一步限制类型参数。

```typescript
function getId<T extends { id: string }>(
  entity: T
): string {
  return entity.id;
}

getId({ id: "001", name: "Alice" }); // 正确

// getId({ name: "Alice" }); // 类型检查错误
```

这里要求 `T` 至少具有一个字符串类型的 `id` 属性。

泛型约束广泛用于公共数据处理函数、API 客户端及可复用组件接口。参见 [Generics](https://www.typescriptlang.org/docs/handbook/2/generics.html)。

## 7. 常用类型操作与工具类型

TypeScript 支持根据已有类型生成新的类型，从而减少重复的数据模型定义。

### 7.1 keyof 与 typeof

`keyof` 可以获取某个类型的属性名称组成的联合类型。

```typescript
interface User {
  id: string;
  name: string;
  age: number;
}

type UserKey = keyof User;

// "id" | "name" | "age"
```

结合泛型，可以实现类型安全的属性访问：

```typescript
function getProperty<T, K extends keyof T>(
  obj: T,
  key: K
): T[K] {
  return obj[key];
}

const user = {
  id: "001",
  name: "Alice"
};

const name = getProperty(user, "name");
// 推断为 string

// getProperty(user, "email"); // 类型检查错误
```

其中，`T[K]` 表示类型 `T` 中对应属性 `K` 的类型。

在类型位置使用 `typeof`，则可以获取已有变量的静态类型。

```typescript
const config = {
  model: "gpt-model",
  temperature: 0.7,
  streaming: true
};

type ModelConfig = typeof config;
```

注意，类型位置的 `typeof` 与 JavaScript 运行时的 `typeof` 具有不同作用。

### 7.2 常用工具类型

TypeScript 提供了一系列内置工具类型（Utility Types），用于转换已有类型。

| 工具类型 | 作用 | 常见用途 |
|---|---|---|
| `Partial<T>` | 将所有属性设为可选 | 局部更新 |
| `Required<T>` | 将所有属性设为必填 | 完整配置 |
| `Readonly<T>` | 将所有属性设为只读 | 只读数据 |
| `Pick<T, K>` | 选取指定属性 | 精简响应 |
| `Omit<T, K>` | 排除指定属性 | 创建请求 |
| `Record<K, V>` | 描述键与值的映射 | 状态映射 |
| `ReturnType<T>` | 提取函数返回类型 | 类型复用 |
| `Awaited<T>` | 提取等待后的结果类型 | 异步结果 |

例如，定义知识库文档的数据类型：

```typescript
interface KnowledgeDocument {
  id: string;
  title: string;
  content: string;
  createdAt: string;
}
```

可以基于该类型派生出不同场景需要的数据结构：

```typescript
// 创建文档时不需要服务端生成的字段
type CreateDocument = Omit<
  KnowledgeDocument,
  "id" | "createdAt"
>;

// 更新文档时可以只修改部分字段
type UpdateDocument = Partial<CreateDocument>;

// 列表页面只需要部分字段
type DocumentSummary = Pick<
  KnowledgeDocument,
  "id" | "title" | "createdAt"
>;
```

这些类型转换可以减少重复定义，并降低数据结构发生变化时的维护成本。

需要注意，`Pick`、`Omit`、`Partial` 等工具类型只改变静态类型描述，不会自动筛选或修改运行时对象中的属性。参见 [Utility Types](https://www.typescriptlang.org/docs/handbook/utility-types.html)。

### 7.3 as const

`as const` 可以保留字面量类型，并使对象字面量的属性具有只读类型、数组字面量被推断为只读元组。

```typescript
const roles = ["user", "assistant", "system"] as const;

type Role = typeof roles[number];

// "user" | "assistant" | "system"
```

这种方式可以从一份实际使用的常量数据中派生类型，避免同时维护常量数组与类型定义。

但 `as const` 同样不会在运行时冻结对象。

## 8. 类型断言与运行时数据验证

### 8.1 类型断言

类型断言（Type Assertion）使用 `as` 告诉 TypeScript，应当按照指定的类型理解某个表达式。

```typescript
interface User {
  id: string;
  name: string;
}

const raw: unknown = {
  id: "001",
  name: "Alice"
};

const user = raw as User;
```

类型断言不会改变原始数据，也不会自动验证数据是否符合目标类型。

例如：

```typescript
const raw: unknown = {
  id: 123
};

const user = raw as User;

user.name.toUpperCase();
// 运行时错误：name 不存在
```

虽然使用 `as User` 可以让静态类型检查接受该值，但实际数据并不满足 `User` 接口。

同样，非空断言运算符 `!` 只是告诉 TypeScript 某个值不是 `null` 或 `undefined`，不会执行运行时检查。

因此，应避免通过大量使用 `as`、`!` 或 `any` 来掩盖类型错误。参见 [Everyday Types](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html)。

### 8.2 自定义类型守卫

类型守卫（Type Guard）可以通过实际的运行时判断，帮助 TypeScript 确定变量类型。

```typescript
interface User {
  id: string;
  name: string;
}

function isUser(value: unknown): value is User {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "name" in value &&
    typeof value.name === "string"
  );
}
```

其中，`value is User` 称为类型谓词（Type Predicate）。

使用方式如下：

```typescript
function handleData(data: unknown): void {
  if (isUser(data)) {
    console.log(data.name);
  } else {
    console.error("Invalid user data");
  }
}
```

与类型断言不同，上述类型守卫实际检查了对象结构。

但 TypeScript 并不会自动证明自定义类型谓词中的判断逻辑一定正确，因此开发者仍需保证验证逻辑与目标类型一致。

### 8.3 静态类型检查与运行时验证

这是 AI 全栈开发中必须掌握的区别。

假设 FastAPI 后端提供如下 JSON 响应：

```json
{
  "answer": "设备振动异常可能与轴承磨损有关",
  "confidence": 0.85
}
```

前端定义对应类型：

```typescript
interface DiagnosisResult {
  answer: string;
  confidence: number;
}
```

该接口只能约束 TypeScript 代码中的类型使用方式，无法保证后端实际返回的数据一定符合接口定义。

![外部数据进入 TypeScript 应用的验证边界](assets/03-typescript/04-validation-boundary.svg)

*图 4　外部数据进入 TypeScript 应用的验证边界*

| 对比维度 | 静态类型检查 | 运行时数据验证 |
|---|---|---|
| 执行阶段 | 开发与构建阶段 | 程序运行阶段 |
| 检查对象 | 源代码中的类型关系 | 实际接收到的数据 |
| 常用工具 | TypeScript | Zod、类型守卫、Pydantic |
| 能否发现外部数据格式错误 | 不能直接发现 | 可以 |
| 能否提供编辑器类型提示 | 可以 | 取决于工具与类型集成方式 |

对于结构简单的数据，可以使用类型守卫；对于复杂的嵌套对象、API 响应及大模型结构化输出，可以使用 Zod 等运行时验证库。

后端的运行时验证机制参见 [BE-06《Pydantic 与数据验证》](../03-backend/06-pydantic.md)。

**类型正确、数据格式正确和业务内容正确是三个不同层次的概念。** 例如，AI 生成的故障诊断结果即使满足全部类型和数据格式约束，也不代表诊断结论一定真实、可靠。

## 9. TypeScript 工程化基础

### 9.1 tsconfig.json

`tsconfig.json` 用于定义 TypeScript 项目的类型检查、代码转换和文件范围等配置。

对于现代前端项目，建议重点理解以下配置项。

| 配置项 | 作用 |
|---|---|
| `strict` | 启用一组严格类型检查规则 |
| `noImplicitAny` | 对无法合理推断而隐式成为 `any` 的情况报错 |
| `strictNullChecks` | 严格区分空值与普通类型 |
| `noEmit` | 进行检查而不生成输出文件 |
| `noUncheckedIndexedAccess` | 为可能不存在的索引访问增加 `undefined` 类型 |
| `target` | 指定目标 JavaScript 语言版本 |
| `module` | 控制模块相关的输出与解释方式 |
| `include` | 指定纳入项目检查的文件范围 |

对于由其他构建工具负责代码转换的项目，可以考虑以下类型检查配置片段：

```json
{
  "compilerOptions": {
    "strict": true,
    "noEmit": true,
    "noUncheckedIndexedAccess": true
  }
}
```

其中，`noUncheckedIndexedAccess` 需要单独启用，并不是 `strict` 自动启用的选项。完整的配置还需结合实际项目的运行环境及构建工具确定。

严格类型检查能够提前发现隐式 `any`、空值访问等问题，建议新项目默认启用。参见 [TSConfig Reference](https://www.typescriptlang.org/tsconfig/)。

### 9.2 类型检查与前端构建

在项目已经安装 TypeScript 的情况下，可以执行：

```bash
npx tsc --noEmit
```

该命令用于根据项目配置进行类型检查，不生成 JavaScript 文件。

实际工程中，应当区分以下任务：

| 任务 | 主要职责 |
|---|---|
| Type Checking | 检查类型正确性 |
| Transpilation | 将 TypeScript 转换为 JavaScript |
| Bundling | 组织模块和构建产物 |
| Linting | 检查代码规范及潜在问题 |
| Testing | 检查程序实际行为 |

这些任务彼此互补，不能相互替代。

Vite、Node.js、包管理器及完整前端工具链将在 FE-07《前端工具链与样式工程》中介绍。

### 9.3 类型声明文件

TypeScript 使用 `.d.ts` 文件描述已有 JavaScript 代码或第三方库的类型信息。

例如：

```typescript
declare function calculateScore(
  value: number
): number;
```

该声明告诉类型检查器存在一个符合上述签名的函数，但并没有提供函数的实际实现。

不少 JavaScript 库会直接提供类型声明；部分库则通过 `@types` 软件包提供相应的类型信息。

如果只需要导入类型，可以使用：

```typescript
import type { Message } from "./types";
```

`import type` 表明该导入仅用于静态类型检查，不需要作为运行时导入保留。

## 10. TypeScript 在 AI 全栈开发中的应用

### 10.1 前后端数据契约

在 React + TypeScript + FastAPI 的主力技术栈中，前端使用 TypeScript 类型描述业务数据，后端使用 Pydantic 模型描述并验证请求与响应数据。

![AI 全栈应用中的数据契约与类型系统](assets/03-typescript/05-fullstack-data-contract.svg)

*图 5　AI 全栈应用中的数据契约与类型系统*

前后端的数据模型需要遵循一致的接口契约，而不是各自独立定义后假定二者完全一致。

常见的不一致问题包括：

| 后端与前端差异 | 需要注意的问题 |
|---|---|
| Python `None` | JSON 通常表示为 `null` |
| 字段省略 | TypeScript 可选属性 |
| Python `datetime` | 前端通常接收日期时间字符串 |
| Python `int` | JavaScript `number` 存在安全整数范围限制 |
| Python `snake_case` | 前端常使用 `camelCase`，需要明确映射规则 |
| Python `Literal` | 可对应 TypeScript 字面量类型 |

对于规模较大的项目，可以利用 FastAPI 生成的 OpenAPI 描述，自动生成 TypeScript 接口类型或 API 客户端，减少人工维护造成的类型不一致。

但自动生成静态类型并不等于自动完成运行时数据验证。相关接口设计参见 [BE-05《RESTful API 与接口设计》](../03-backend/05-api-design.md) 和 [BE-07《FastAPI 与 Web 服务》](../03-backend/07-fastapi.md)。

### 10.2 异步任务状态建模

AI 应用经常涉及模型推理、文档索引、Agent 执行等异步任务。这些任务通常具有等待、运行、完成和失败等状态。

一种不够严谨的类型设计是：

```typescript
interface Task<T> {
  loading: boolean;
  completed: boolean;
  data?: T;
  error?: string;
}
```

这种设计允许出现相互矛盾的状态，例如任务已经完成但仍在加载，或者任务失败却同时存在成功结果。

更合理的方式是使用可辨识联合类型：

```typescript
type TaskState<T> =
  | { status: "idle" }
  | { status: "running" }
  | { status: "success"; data: T }
  | { status: "error"; error: string };
```

![基于联合类型的异步任务状态建模](assets/03-typescript/06-task-state.svg)

*图 6　基于联合类型的异步任务状态建模*

不同状态具有各自必要的数据字段，可以减少无效状态组合，使业务逻辑更容易理解和维护。

不过，该类型仅约束单个状态的数据结构，并不能自动保证状态转移顺序合法。真正的状态转换规则仍需由业务逻辑或状态机实现。

### 10.3 AI 应用中的常见类型设计

| 应用场景 | 适合使用的 TypeScript 知识 |
|---|---|
| 聊天消息 | 接口、字面量联合类型 |
| RAG 检索结果 | 接口、嵌套对象、数组 |
| 流式响应事件 | 可辨识联合类型、类型收窄 |
| Agent 执行状态 | 联合类型、泛型 |
| API 请求与响应 | 接口、泛型、运行时验证 |
| React 组件参数 | 对象类型、函数类型 |
| 工业数据可视化 | 数组、元组、对象类型 |
| 公共数据处理函数 | 泛型、泛型约束 |
| 局部数据更新 | `Partial`、`Pick`、`Omit` |

TypeScript 的工程价值不仅在于为变量增加类型注解，更在于通过类型系统准确表达业务数据、合法状态及模块之间的接口关系。

## 11. 常见问题与知识自检

以下问题也是 AI 全栈开发岗位中值得重点准备的 TypeScript 基础面试知识。

| 问题 | 核心答案 |
|---|---|
| TypeScript 与 JavaScript 有什么区别？ | TypeScript 在 JavaScript 基础上增加静态类型系统等特性 |
| TypeScript 类型在运行时仍然存在吗？ | 大多数纯类型信息会在转换过程中被擦除 |
| `interface` 与 `type` 有什么区别？ | 两者均能描述对象，`type` 支持更多类型组合，`interface` 支持声明合并 |
| `any` 与 `unknown` 有什么区别？ | `unknown` 使用前需要确认类型，`any` 会放宽大量检查 |
| 什么是结构化类型系统？ | 主要根据成员结构判断类型兼容性 |
| 联合类型与交叉类型有什么区别？ | 多种类型中的一种与同时满足多个类型约束 |
| 什么是类型收窄？ | 根据判断条件和控制流确定更具体的类型 |
| 泛型解决什么问题？ | 复用逻辑并保留类型关联 |
| `as` 是否能够验证数据类型？ | 不能，只提供静态类型断言 |
| `never` 有什么用途？ | 表示不可能的值，可用于穷尽性检查 |
| 为什么 API 数据仍然需要运行时验证？ | TypeScript 无法保证外部实际数据符合静态声明 |
| 如何避免前后端类型不一致？ | 统一接口契约，必要时从 OpenAPI 自动生成类型并进行验证 |

## 12. 本篇教程知识体系与学习重点

![TypeScript 核心知识体系与后续应用](assets/03-typescript/07-knowledge-map.svg)

*图 7　TypeScript 核心知识体系与后续应用*

针对 AI 全栈开发岗位，建议按照以下深度掌握 TypeScript：

| 掌握程度 | 知识内容 |
|---|---|
| 熟练掌握 | 基础类型、类型推断、接口、类型别名、联合类型、类型收窄、泛型 |
| 能够应用 | 可辨识联合类型、结构化类型、常用工具类型、类型守卫、API 数据建模 |
| 理解即可 | 类型声明文件、`keyof`、索引访问类型、常用编译配置 |
| 暂不深入 | 复杂条件类型、递归类型、高级映射类型、型变理论、类型体操、编译器源码 |

对于 AI 全栈开发工程师，TypeScript 的学习目标不是成为类型系统专家，而是**能够准确描述业务数据、建立可靠的前后端接口契约、编写类型安全的前端代码，并正确处理 AI 系统中复杂的消息、事件和任务状态。**

## 参考资料

1. [TypeScript Handbook — The Basics](https://www.typescriptlang.org/docs/handbook/2/basic-types.html)：静态类型检查与类型擦除。
2. [TypeScript Handbook — Everyday Types](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html)：基础类型、联合类型与类型断言。
3. [TypeScript Handbook — Object Types](https://www.typescriptlang.org/docs/handbook/2/objects.html)：对象类型、可选属性、只读属性与接口扩展。
4. [TypeScript Handbook — Narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html)：类型收窄、类型谓词与可辨识联合类型。
5. [TypeScript Handbook — Generics](https://www.typescriptlang.org/docs/handbook/2/generics.html)：泛型及泛型约束。
6. [TypeScript — Type Compatibility](https://www.typescriptlang.org/docs/handbook/type-compatibility.html)：结构化类型与类型兼容性。
7. [TypeScript — Type Inference](https://www.typescriptlang.org/docs/handbook/type-inference.html)：类型推断。
8. [TypeScript — Utility Types](https://www.typescriptlang.org/docs/handbook/utility-types.html)：内置工具类型。
9. [TypeScript Handbook — More on Functions](https://www.typescriptlang.org/docs/handbook/2/functions.html)：函数类型及特殊类型。
10. [TypeScript — TSConfig Reference](https://www.typescriptlang.org/tsconfig/)：项目配置与类型检查选项。

说明：代码示例为知识讲解示例，尚未实际运行验证。
