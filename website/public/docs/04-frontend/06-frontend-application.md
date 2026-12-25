---
read_date: null
is_read: false
mastery: null
---

# 前端应用组织与状态管理

- **教程 ID：** FE-06
- **学习优先级：** P0（核心）
- **所属模块：** 前端开发
- **前置知识：** [FE-05 React 核心机制](05-react.md)、[BE-05 RESTful API 与接口设计](../03-backend/05-api-design.md)
- **技术路线：** React + TypeScript + React Router + TanStack Query + Zustand
- **最后更新日期：** 2026-12-01

## 1. 学习目标与适用范围

React 提供了组件、状态更新、事件处理和界面渲染等基础能力，但一个完整的前端应用通常包含多个页面、大量业务组件、后端接口、用户登录状态以及跨组件共享的数据。

前端应用组织与状态管理主要解决以下问题：如何组织应用代码，如何在不同页面之间切换，如何确定状态的归属，如何管理后端返回的数据，以及如何保持界面与业务状态的一致性。

对于 AI 全栈开发工程师，本篇需要重点掌握以下内容。

| 知识模块 | 掌握程度 |
|---|---|
| 前端应用目录结构与组件边界 | 熟练掌握 |
| 客户端路由与页面组织 | 熟练掌握 |
| 前端状态分类与状态归属 | 深入理解 |
| 局部状态与共享状态管理 | 熟练掌握 |
| 服务端状态与请求缓存 | 深入理解 |
| 加载、错误与异步状态 | 熟练掌握 |
| 登录态与前端权限控制 | 熟练掌握 |
| 状态管理方案的技术选型 | 理解取舍 |

本篇以 AI 对话系统、RAG 知识库和 Agent 应用为主要业务背景，不重复 React Hooks 的基础用法，不深入状态管理框架源码。流式消息渲染、工具执行过程展示等 AI 特有交互在 [FE-08《AI 产品交互与流式界面》](08-ai-product-ui.md)中介绍。

## 2. 前端应用的组织方式

### 2.1 前端应用的基本架构

在规模较小的 React 应用中，可以将组件、状态和请求逻辑写在少量文件中。但随着业务功能增加，如果所有逻辑都集中在页面组件中，代码将越来越难以维护。

因此，通常需要按照职责对前端应用进行划分。

![React 前端应用的主要职责划分](assets/06-frontend-application/01-frontend-architecture.svg)

*图 1　React 前端应用的主要职责划分*

| 层次 | 主要职责 |
|---|---|
| 应用入口 | 初始化应用、注册路由和全局 Provider |
| 页面层（Page） | 组织页面结构、协调业务功能 |
| 业务组件（Feature Component） | 实现特定业务交互 |
| 共享组件（Shared Component） | 提供可复用的通用界面 |
| 状态管理层 | 管理客户端状态和服务端状态 |
| API 层 | 封装后端接口、处理请求与响应 |
| 后端服务 | 执行业务逻辑、管理持久化数据和 AI 能力 |

这种划分不是强制的架构规范，而是一种常用的工程组织方式。其核心目标是降低耦合，使各部分具有清晰的职责。

### 2.2 前端项目目录结构

对于中小型 AI 全栈应用，推荐采用按业务功能组织为主、公共能力集中管理为辅的目录结构。

以一个包含 AI 对话、知识库管理和 Agent 任务管理的应用为例：

```text
src/
├── main.tsx
├── app/
│   ├── App.tsx
│   ├── router.tsx
│   └── providers.tsx
├── layouts/
│   └── AppLayout.tsx
├── pages/
│   ├── ChatPage.tsx
│   ├── KnowledgePage.tsx
│   ├── AgentPage.tsx
│   └── LoginPage.tsx
├── features/
│   ├── chat/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── api.ts
│   │   └── types.ts
│   ├── knowledge/
│   ├── agent/
│   └── auth/
├── components/
│   └── ui/
├── hooks/
├── stores/
├── lib/
│   ├── http.ts
│   └── queryClient.ts
├── types/
├── utils/
└── assets/
```

其中，`features/` 按业务领域组织相关组件、请求函数、Hooks 和类型定义，而 `components/`、`hooks/`、`utils/` 等目录主要保存跨业务复用的代码。

常见的代码组织方式有两种。

| 组织方式 | 特点 | 适用场景 |
|---|---|---|
| 按技术类型组织 | 所有组件、Hooks、API 分别集中存放 | 小型应用 |
| 按业务功能组织 | 同一业务相关代码集中存放 | 中大型应用、复杂 AI 产品 |

随着 AI 应用逐渐增加 RAG、Agent、文件管理、模型配置等功能，按业务功能组织通常更有利于维护。

### 2.3 组件边界与职责划分

组件边界（Component Boundary）是指不同组件之间的职责划分以及数据交互关系。

以 AI 对话页面为例，可以将页面划分为以下组件。

![AI 对话页面的组件边界示意](assets/06-frontend-application/02-chat-component-boundaries.svg)

*图 2　AI 对话页面的组件边界示意*

| 组件 | 职责 |
|---|---|
| `ChatPage` | 协调当前会话、消息与用户操作 |
| `ChatSidebar` | 展示会话列表、切换历史会话 |
| `ModelSelector` | 选择大语言模型 |
| `MessageList` | 组织和展示消息列表 |
| `MessageItem` | 渲染单条消息 |
| `ChatInput` | 管理用户输入和提交操作 |

组件拆分应遵循单一职责、合理复用和状态就近管理的原则。

但并不是组件越小越好。如果两个组件始终一起使用、共享大量内部逻辑，并且没有独立维护的价值，就没有必要强行拆分。

## 3. 客户端路由

### 3.1 什么是客户端路由

路由（Routing）是建立 URL 与页面之间映射关系的机制。

传统多页面应用（Multi-Page Application，MPA）通常通过向服务器请求新的 HTML 文档实现页面切换。单页应用（Single-Page Application，SPA）则通常在首次加载后，由 JavaScript 根据 URL 变化切换界面组件，而不需要重新加载整个 HTML 文档。

![多页面应用与单页应用的页面切换方式](assets/06-frontend-application/03-mpa-vs-spa.svg)

*图 3　多页面应用与单页应用的页面切换方式*

例如，一个 AI 应用可以设计如下路由。

| URL | 对应页面 |
|---|---|
| `/login` | 用户登录 |
| `/chat` | 新建对话 |
| `/chat/123` | ID 为 123 的历史会话 |
| `/knowledge` | 知识库列表 |
| `/knowledge/456` | 指定知识库详情 |
| `/agents` | Agent 管理 |
| `/settings` | 用户设置 |

客户端路由解决的是前端页面切换问题，后端路由解决的是 API 请求与处理函数之间的映射问题，两者不能混淆。

### 3.2 React Router

React 本身不提供完整的应用路由系统。React Router 是 React 生态中常用的路由解决方案。

对于采用 Vite + React 的前后端分离应用，优先掌握 React Router 的声明式路由模式（Declarative Mode）即可。

| API | 作用 |
|---|---|
| `BrowserRouter` | 基于浏览器 History API 管理路由 |
| `Routes` | 根据 URL 匹配路由 |
| `Route` | 定义路径与页面组件 |
| `Link` | 声明式页面导航 |
| `NavLink` | 支持当前路由激活状态的导航 |
| `useNavigate` | 编程式页面导航 |
| `useParams` | 获取路径参数 |
| `useSearchParams` | 读取和更新 URL 查询参数 |
| `Outlet` | 渲染匹配的嵌套路由内容 |

基本路由配置如下，示例采用 React Router 7.x 的声明式 API。

```tsx
import {
  BrowserRouter,
  Routes,
  Route,
  Outlet,
} from "react-router";

function AppLayout() {
  return (
    <div>
      <Sidebar />
      <main>
        <Outlet />
      </main>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<AppLayout />}>
          <Route path="/chat" element={<ChatPage />} />

          <Route
            path="/chat/:conversationId"
            element={<ChatPage />}
          />

          <Route
            path="/knowledge"
            element={<KnowledgePage />}
          />

          <Route path="/agents" element={<AgentPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
```

上述代码省略了业务页面与侧边栏组件的定义，重点展示路由组织方式。

### 3.3 动态路由与 URL 参数

动态路由允许使用 URL 中的参数定位特定业务资源。

例如：

```text
/chat/123
/chat/456
```

两个 URL 对应同一个页面组件，但展示不同的会话数据。

```tsx
import { useParams } from "react-router";

function ChatPage() {
  const { conversationId } = useParams();

  // 根据 conversationId 查询会话数据
}
```

除了路径参数，还可以使用 URL 查询参数描述页面的筛选条件、搜索关键词、分页信息等。

```text
/knowledge?page=2&keyword=故障诊断
```

这些信息放在 URL 中，可以在刷新页面、分享链接和浏览器前进后退时恢复对应的页面状态。

| 参数类型 | 示例 | 主要用途 |
|---|---|---|
| 路径参数 | `/chat/123` | 标识业务资源 |
| 查询参数 | `?page=2` | 分页、筛选、排序 |
| 片段标识符 | `#details` | 页面片段定位 |

不应将访问令牌、敏感提示词或私人数据直接放入 URL，因为 URL 可能被浏览器历史、日志和其他系统记录。

### 3.4 SPA 路由与服务器部署

使用 `BrowserRouter` 时，应用需要正确配置服务器的 SPA 回退机制。

例如，用户直接访问 `/chat/123` 或刷新该页面时，浏览器会向服务器请求这个路径。如果服务器没有对应的文件且没有配置回退，就可能返回 404。

通常需要让前端页面路由返回应用的 `index.html`，再由 React Router 匹配具体页面。但 `/api/` 等后端接口和静态资源请求不能被错误地回退到前端页面。

## 4. 前端状态的分类

### 4.1 什么是应用状态

应用状态（Application State）是指描述应用当前运行情况，并影响界面展示或业务行为的数据。

例如，AI 对话应用中的输入内容、当前会话 ID、模型选择、历史消息、登录用户信息、请求状态等，都可以属于应用状态。

**状态管理的核心问题不是选择哪一种框架，而是确定数据由谁拥有、在哪里保存、如何更新以及何时失效。**

### 4.2 状态的主要类型

前端状态可以从多个维度进行分类。其中，局部与共享描述状态的使用范围，客户端与服务端描述状态的数据归属，URL 与持久化描述状态的保存方式。

| 状态类型 | 含义 | AI 应用示例 |
|---|---|---|
| 局部状态（Local State） | 由单个组件或局部组件树管理 | 输入框、弹窗开关 |
| 共享状态（Shared State） | 多个组件共同使用的状态 | 页面内共享的模型选择 |
| 全局状态（Global State） | 应用多个区域共同访问的状态 | 主题、全局界面偏好 |
| 服务端状态（Server State） | 由后端维护、前端获取的数据 | 会话列表、知识库、任务记录 |
| URL 状态（URL State） | 通过 URL 表达的页面状态 | 当前会话 ID、分页 |
| 派生状态（Derived State） | 根据已有状态计算得到的数据 | 消息数量、筛选结果 |

这些类型并不完全互斥。例如，服务端状态也可以被多个组件共享，客户端状态也可以持久化到浏览器存储中。

但从技术选型角度，最重要的是区分客户端状态和服务端状态。

![客户端状态与服务端状态的归属区别](assets/06-frontend-application/04-client-vs-server-state.svg)

*图 4　客户端状态与服务端状态的归属区别*

服务端状态可能被其他用户、浏览器或后台任务修改。因此，前端获取的数据不一定始终是最新的，需要额外考虑缓存、刷新、失效和同步问题。

### 4.3 单一事实来源

单一事实来源（Single Source of Truth，SSOT）是指对于同一项逻辑数据，应当明确其权威来源，避免多个相互独立的状态同时维护同一份信息。

例如，已经通过 URL 确定当前会话 ID，就通常没有必要在 Zustand 中再维护一个独立的当前会话 ID。

同样，已经保存了消息列表：

```tsx
const [messages, setMessages] = useState<Message[]>([]);
```

就没有必要额外维护消息数量：

```tsx
const [messageCount, setMessageCount] = useState(0);
```

直接计算即可：

```tsx
const messageCount = messages.length;
```

减少重复状态能够降低数据不一致和同步错误的风险。（参见 [React — Choosing the State Structure](https://react.dev/learn/choosing-the-state-structure)、[React — Managing State](https://react.dev/learn/managing-state)。）

## 5. 客户端状态管理

### 5.1 常用状态管理方案

React 应用不一定需要引入专门的全局状态管理库。应当根据状态的使用范围和更新复杂度选择合适的方案。

| 方案 | 主要用途 |
|---|---|
| `useState` | 管理简单局部状态 |
| `useReducer` | 管理复杂的状态更新逻辑 |
| Props 与状态提升 | 在具有共同父组件的组件之间共享状态 |
| Context | 跨组件层级传递共享数据 |
| Zustand | 管理跨页面、跨组件的客户端状态 |
| Redux Toolkit | 管理复杂应用中集中化的客户端状态 |

`useState`、`useReducer`、状态提升和 Context 的基本机制已经在 [FE-05 React 核心机制](05-react.md) 中介绍，本篇重点讨论应用级选型。

### 5.2 Context 与全局状态管理

Context 可以让多个后代组件访问同一份数据，而不需要通过多层 Props 逐级传递。

它适合主题、语言、应用配置以及部分登录会话相关信息。

但 Context 本身主要提供数据传递和订阅机制，并不自动提供完整的状态更新、请求缓存或持久化能力。当 Provider 的值发生变化时，订阅该 Context 的组件可能重新渲染。

因此，对于更新频率较高、状态结构复杂或需要细粒度订阅的共享状态，可以考虑专门的状态管理库。

### 5.3 Zustand

Zustand 是 React 生态中的轻量级状态管理库，可以通过 Store 集中保存状态和更新方法，并允许组件选择性订阅所需数据。（参见 [Zustand — 官方仓库](https://github.com/pmndrs/zustand)。）

例如，使用 Zustand 管理 AI 应用的全局界面配置。

```typescript
import { create } from "zustand";

interface UIState {
  sidebarOpen: boolean;
  theme: "light" | "dark";
  toggleSidebar: () => void;
  setTheme: (theme: "light" | "dark") => void;
}

export const useUIStore = create<UIState>()((set) => ({
  sidebarOpen: true,
  theme: "light",

  toggleSidebar: () =>
    set((state) => ({
      sidebarOpen: !state.sidebarOpen,
    })),

  setTheme: (theme) => set({ theme }),
}));
```

组件可以只订阅所需要的状态。

```tsx
function SidebarToggle() {
  const sidebarOpen = useUIStore(
    (state) => state.sidebarOpen
  );

  const toggleSidebar = useUIStore(
    (state) => state.toggleSidebar
  );

  return (
    <button onClick={toggleSidebar}>
      {sidebarOpen ? "关闭侧边栏" : "打开侧边栏"}
    </button>
  );
}
```

其基本工作机制如下。

![sidebarOpen 更新时的选择性订阅机制](assets/06-frontend-application/05-zustand-subscriptions.svg)

*图 5　sidebarOpen 更新时的选择性订阅机制*

其中，Selector（选择器）用于从 Store 中提取组件需要的状态。对于上述基本类型的选择结果，只有订阅值发生变化时，才会因该 Store 更新触发对应组件的重新渲染。

Zustand 适合管理跨页面的客户端状态，但不意味着应该将所有后端数据也放入 Zustand。

### 5.4 Redux Toolkit

Redux 是一种集中式状态管理方案，Redux Toolkit 是现代 Redux 应用推荐使用的工具集。

Redux 强调通过 Action 描述状态变化，由 Reducer 根据当前状态和 Action 计算新状态，具有明确的更新流程和较完善的调试生态。

| 对比维度 | Context | Zustand | Redux Toolkit |
|---|---|---|---|
| 是否为 React 内置能力 | 是 | 否 | 否 |
| 引入成本 | 低 | 较低 | 相对较高 |
| 状态订阅 | Context 值 | Selector | Selector |
| 更新方式 | 结合 Hooks | Store Actions | Action、Reducer |
| 适用场景 | 简单共享数据 | 中小型应用共享状态 | 复杂业务及大型团队 |

对于 AI 全栈开发的主学习路线，优先掌握 React 原生状态管理与 Zustand 即可。Redux Toolkit 了解基本思想，根据实际岗位需求进一步学习。

## 6. 服务端状态与请求缓存

### 6.1 为什么需要服务端状态管理

假设一个 AI 应用中的多个组件都需要获取历史会话列表。如果分别使用 `useEffect` 和 `fetch` 请求，就可能出现以下问题。

- 多个组件重复请求相同数据。
- 切换页面后重新请求已经获取的数据。
- 创建新会话后，其他组件仍然显示旧的会话列表。
- 每个组件都需要独立维护加载、错误和重试逻辑。
- 多个异步请求之间可能产生竞态问题。

这些问题并不是普通的客户端状态共享问题，而是后端数据的获取、缓存与同步问题。

TanStack Query（原 React Query）就是专门解决这类问题的异步数据管理库。

### 6.2 TanStack Query 的核心概念

TanStack Query 并不负责实现后端接口，也不是 HTTP 请求工具。它可以在 Fetch、Axios 等请求工具之上管理请求结果及其生命周期。

以下内容采用 TanStack Query v5 的 API。

| 概念 | 含义 |
|---|---|
| Query | 通常用于读取服务端数据 |
| Mutation | 通常用于创建、修改、删除等业务操作 |
| Query Key | 标识查询数据的唯一键 |
| Query Cache | 保存查询结果及相关状态的缓存 |
| Query Client | 管理查询缓存及相关操作 |
| Invalidation | 将相关查询标记为过期 |
| Refetch | 重新请求服务端数据 |

![多个组件通过 Query Cache 共享服务端数据](assets/06-frontend-application/06-query-cache-sharing.svg)

*图 6　多个组件通过 Query Cache 共享服务端数据*

使用同一个 Query Client 且订阅相同 Query Key 的组件可以共享对应的查询结果，符合条件的并发查询也可以复用正在进行的请求。

### 6.3 Query：读取服务端数据

TanStack Query 通常需要在应用入口使用 `QueryClientProvider` 提供 Query Client，然后在业务组件或自定义 Hooks 中使用 `useQuery`。

```tsx
import { useQuery } from "@tanstack/react-query";

interface Conversation {
  id: string;
  title: string;
}

function useConversations() {
  return useQuery({
    queryKey: ["conversations"],

    queryFn: async ({ signal }): Promise<Conversation[]> => {
      const response = await fetch(
        "/api/conversations",
        { signal }
      );

      if (!response.ok) {
        throw new Error("获取会话列表失败");
      }

      return response.json();
    },

    staleTime: 30_000,
  });
}
```

在上述代码中，`queryKey` 用于标识数据，`queryFn` 负责实际请求，`staleTime` 表示数据的新鲜期限。将 `signal` 传入 Fetch，可以使查询取消机制作用于底层请求。（参见 [TanStack Query — Query Cancellation](https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation)。）

TypeScript 返回类型并不能保证接口响应在运行时一定符合该结构。必要时仍需进行数据验证。

### 6.4 Query Key 的设计

Query Key 应当包含能够确定查询结果的必要参数。

例如：

```typescript
["conversations"]

["conversation", conversationId]

["documents", knowledgeBaseId]

["documents", knowledgeBaseId, { page, keyword }]
```

对于多租户系统，还应在必要的查询键中包含租户标识或其他数据作用域信息。

如果不同会话使用了相同的 Query Key，就可能出现缓存数据混淆。因此，应当使查询键与具体业务资源及查询条件保持一致。（参见 [TanStack Query — Query Keys](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys)。）

### 6.5 缓存生命周期

TanStack Query 中需要重点理解两个配置参数。

| 参数 | 含义 | v5 浏览器端默认值 |
|---|---|---|
| `staleTime` | 数据保持新鲜（Fresh）的时间 | 0 |
| `gcTime` | 非活跃查询在缓存中保留的时间 | 5 分钟 |

这两个参数解决的是不同的问题。`staleTime` 决定数据何时被视为过期，`gcTime` 决定无人订阅的缓存何时被回收。（参见 [TanStack Query — Important Defaults](https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults)。）

![数据新鲜期限与非活跃缓存回收期限](assets/06-frontend-application/07-query-cache-lifecycle.svg)

*图 7　数据新鲜期限与非活跃缓存回收期限*

需要特别注意以下区别：

- 数据变为 Stale 并不意味着数据立即被删除，也不意味着立即发起网络请求。
- 过期数据仍可用于渲染界面，并在符合条件时进行后台刷新。
- `gcTime` 从查询变为非活跃状态后开始计算，而不是从请求成功时开始计算。

根据业务特点，可以设置不同的缓存策略。

| 数据 | 缓存策略建议 |
|---|---|
| 可用模型列表 | 更新频率较低，可设置较长的新鲜期限 |
| 历史会话列表 | 适度缓存，创建或删除后主动失效 |
| 知识库文档列表 | 上传或删除文档后主动刷新 |
| Agent 任务状态 | 根据实时性要求使用轮询或事件推送 |
| 当前用户信息 | 结合会话生命周期更新，不跨用户复用 |

前端 Query Cache 与浏览器 HTTP 缓存、后端 Redis 缓存是不同层次的缓存机制。

### 6.6 Mutation：修改服务端数据

Mutation 通常用于创建会话、删除消息、修改知识库配置等操作。

以创建 AI 会话为例：

```tsx
import {
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

function useCreateConversation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (title: string) => {
      const response = await fetch("/api/conversations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ title }),
      });

      if (!response.ok) {
        throw new Error("创建会话失败");
      }

      return response.json();
    },

    onSuccess: () => {
      return queryClient.invalidateQueries({
        queryKey: ["conversations"],
      });
    },
  });
}
```

创建成功后，原来的会话列表缓存可能不再准确，因此调用 `invalidateQueries`，使相关查询失效，并通常触发活跃查询的后台刷新。（参见 [TanStack Query — Query Invalidation](https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation)。）

![服务端数据修改后的缓存同步流程](assets/06-frontend-application/08-mutation-cache-invalidation.svg)

*图 8　服务端数据修改后的缓存同步流程*

除了使缓存失效，还可以使用以下两种更新策略。

| 策略 | 工作方式 |
|---|---|
| 直接更新缓存 | 根据后端返回结果调用 `setQueryData` |
| 乐观更新（Optimistic Update） | 先更新界面，请求失败时回滚或重新同步 |

乐观更新适用于重命名会话、切换收藏状态等容易恢复的操作。对于 Agent 执行、付费模型调用和实际工业操作，不能在后端确认前将界面展示为任务已经成功完成。

## 7. 异步请求与界面状态

### 7.1 常见的异步状态

前端应用调用后端 API 时，不能只考虑请求成功的情况，还应处理请求等待、失败、数据为空等情况。

| 状态 | 含义 | 界面处理 |
|---|---|---|
| Idle | 尚未开始 | 展示初始界面 |
| Loading | 正在首次加载 | 加载指示器、骨架屏 |
| Success | 获取数据成功 | 展示数据 |
| Empty | 请求成功，但没有数据 | 空状态提示 |
| Error | 请求失败 | 错误信息及重试入口 |
| Refetching | 后台刷新数据 | 保留已有数据，显示刷新提示 |

其中，Empty 通常是 Success 的一种业务情况，Refetching 则描述已有数据时的请求活动，不需要将它们都设计为互斥的独立状态。

TanStack Query v5 提供以下常用状态字段。

| 字段 | 含义 |
|---|---|
| `isPending` | 查询处于 pending 状态，尚无成功数据 |
| `isLoading` | 查询处于 pending 状态且正在请求 |
| `isFetching` | 正在进行请求，包括后台刷新 |
| `isSuccess` | 查询处于成功状态 |
| `isError` | 查询处于错误状态 |
| `data` | 查询数据 |
| `error` | 错误信息 |
| `refetch` | 主动重新查询 |

`isPending` 不一定意味着网络请求正在进行，例如查询可能被禁用或暂停；而 `isFetching` 可以在已有缓存数据的情况下为真。（参见 [TanStack Query — Queries](https://tanstack.com/query/latest/docs/framework/react/guides/queries)、[TanStack Query — useQuery](https://tanstack.com/query/latest/docs/framework/react/reference/useQuery)。）

### 7.2 业务任务状态与请求状态

在 AI 应用中，还需要区分网络请求状态和实际业务任务状态。

例如，用户提交一个工业设备故障诊断任务，后端返回 HTTP 202，表示任务已被接受处理，并不意味着故障诊断已经完成。

可以通过 TypeScript 联合类型描述业务任务的生命周期。

```typescript
type AgentTaskStatus =
  | "queued"
  | "running"
  | "waiting_for_approval"
  | "completed"
  | "failed"
  | "cancelled";
```

![Agent 业务任务状态转换示例，非通用协议定义](assets/06-frontend-application/09-agent-task-state.svg)

*图 9　Agent 业务任务状态转换示例，非通用协议定义*

前端应根据后端定义的任务状态展示对应界面，而不是将 HTTP 请求成功直接解释为 Agent 执行成功。

### 7.3 请求竞态、取消与重试

假设用户快速切换两个历史会话：

1. 请求会话 A。
2. 请求会话 B。
3. 会话 B 先返回。
4. 会话 A 后返回，并错误地覆盖会话 B 的界面。

这就是异步请求竞态（Race Condition）的一种常见表现。

解决思路包括为不同会话使用不同的 Query Key、取消不再需要的请求，以及在更新界面时校验请求所对应的资源标识。

此外，请求重试也需要根据业务性质进行选择。

| 请求类型 | 处理建议 |
|---|---|
| 普通数据查询失败 | 可以有限次数重试 |
| 401、403 等认证授权错误 | 不应盲目重试 |
| 创建或删除资源 | 根据接口幂等性决定是否重试 |
| 大模型生成请求 | 考虑重复计费和重复生成 |
| Agent 工具执行请求 | 考虑任务重复执行及外部副作用 |

取消前端 Fetch 请求也不等于取消后端业务任务。对于长时间运行的模型生成和 Agent 任务，通常还需要后端提供相应的取消机制。

## 8. 登录态与前端权限控制

### 8.1 登录态管理

登录态（Authentication State）描述前端应用当前是否具有有效的用户身份及会话。

通常需要区分以下状态。

| 登录状态 | 含义 |
|---|---|
| Checking | 正在确认当前用户身份 |
| Authenticated | 已确认用户登录 |
| Unauthenticated | 尚未登录或会话无效 |

应用启动时，不能简单依赖前端保存的 `isLoggedIn` 判断登录是否有效，而应通过后端接口确认当前会话状态。

![应用启动时的登录态确认流程（网络异常需单独处理）](assets/06-frontend-application/10-authentication-state.svg)

*图 10　应用启动时的登录态确认流程（网络异常需单独处理）*

当前用户信息本质上属于服务端状态，可以由 TanStack Query 统一获取和缓存。前端登录状态可以根据请求结果派生，不必额外维护多份彼此独立的身份数据。

### 8.2 路由守卫

路由守卫（Route Guard）用于控制用户是否可以进入某个前端页面。

例如，未登录的用户访问 `/chat` 时，可以将其重定向至 `/login`。

以下是一个简化的受保护路由组件，假设 `useAuth` 已封装登录态查询逻辑。

```tsx
import { Navigate, Outlet } from "react-router";

function RequireAuth() {
  const { status } = useAuth();

  if (status === "checking") {
    return <div>正在确认登录状态...</div>;
  }

  if (status === "error") {
    return <div>无法确认登录状态，请检查网络。</div>;
  }

  if (status === "unauthenticated") {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
```

路由守卫可以改善页面导航体验，也可以减少未登录用户访问业务页面时产生的无效请求。

但是，**前端路由守卫不是安全边界，真正的身份认证和资源授权必须由后端完成。**

### 8.3 前端权限控制与会话安全

除了路由守卫，前端还可以根据用户权限控制菜单、按钮、页面入口及操作界面的展示。

例如，普通用户不显示删除公共知识库的按钮，管理员则可以看到该按钮。

不过，即使按钮被隐藏，用户仍然可能绕过前端界面直接调用 API，因此后端必须独立执行权限检查。

| 场景 | 前端处理 |
|---|---|
| 用户未登录 | 跳转登录页面 |
| 会话过期 | 按认证方案刷新会话或重新登录 |
| HTTP 401 | 处理身份无效问题 |
| HTTP 403 | 展示权限不足提示 |
| 用户退出登录 | 清理身份信息及相关缓存 |
| 切换用户或租户 | 取消不再适用的请求和订阅，隔离或清理旧数据 |

对于浏览器认证，常见方案是由后端使用具有 HttpOnly、Secure 等安全属性的 Cookie 维护会话，并结合适当的 CSRF 防护。前端无需读取 HttpOnly Cookie。

不建议将长期有效的访问令牌或刷新令牌直接保存到 `localStorage` 中。大模型服务的 API Key 也不应暴露给浏览器端代码。

认证机制、JWT、OAuth 2.0、会话管理和资源授权的具体设计参见 [BE-09 认证、授权与会话管理](../03-backend/09-authentication-and-authorization.md)。

## 9. AI 全栈应用中的状态管理设计

### 9.1 AI 对话应用的状态归属

综合上述知识，一个典型 AI 对话应用可以采用以下状态管理方案。

| 数据或状态 | 推荐管理方式 |
|---|---|
| 用户输入内容 | `useState` |
| 附件选择 | 局部状态 |
| 当前会话 ID | React Router |
| 会话列表 | TanStack Query |
| 已持久化的历史消息 | TanStack Query |
| 正在生成的临时消息 | 组件状态或专用客户端 Store |
| 页面侧边栏状态 | Zustand 或布局组件状态 |
| 当前选择的模型 | 局部状态或共享状态 |
| 可用模型列表 | TanStack Query |
| 当前登录用户 | TanStack Query |
| Agent 实际执行状态 | 后端任务状态，前端同步展示 |
| 用户界面偏好 | Context 或 Zustand，可按需持久化 |

其中，正在生成的临时消息和已经持久化的历史消息需要特别区分。前者属于当前交互过程中的临时数据，后者属于后端维护的业务数据。

生成完成后，应根据后端返回结果同步正式消息记录，避免多个状态源重复维护同一条消息。

### 9.2 综合状态管理架构

![AI 全栈应用的状态管理架构](assets/06-frontend-application/11-ai-application-state-architecture.svg)

*图 11　AI 全栈应用的状态管理架构*

该架构将页面定位、局部交互、共享客户端状态和服务端数据分别交由适合的技术管理，而不是依赖一个全局 Store 处理所有问题。

对于大多数中小型 AI 应用，这种组合已经能够满足基本的应用组织和状态管理需求。

## 10. 技术选型与常见问题

### 10.1 如何选择状态管理方案

![常见状态管理方案的选型思路](assets/06-frontend-application/12-state-management-selection.svg)

*图 12　常见状态管理方案的选型思路*

这张图主要用于判断某项数据应该采用什么方式管理，并非严格互斥的分类规则。例如，当前会话 ID 可以由 URL 管理，而根据该 ID 获取的会话内容则由 TanStack Query 管理。

### 10.2 常见设计错误

| 常见问题 | 推荐处理方式 |
|---|---|
| 所有状态都放入全局 Store | 优先使用局部状态 |
| 将后端数据重复保存到 Zustand | 使用统一的服务端状态管理 |
| 使用多个变量维护同一份数据 | 明确单一事实来源 |
| 用 `useEffect` 同步可直接计算的数据 | 直接计算派生值 |
| Query Key 缺少资源 ID 或筛选条件 | 补充完整查询参数 |
| 修改数据后页面仍展示旧结果 | 更新缓存或使查询失效 |
| 后台刷新时整个页面重新加载 | 保留已有数据 |
| 将业务任务成功等同于请求成功 | 独立维护业务任务状态 |
| 退出登录后仍显示旧用户数据 | 清理并隔离用户相关缓存 |
| 仅通过前端判断用户权限 | 由后端执行最终授权 |

### 10.3 推荐技术栈

对于以 AI 全栈开发为目标的 React 前端应用，推荐优先学习以下技术组合。

| 技术 | 主要职责 | 学习要求 |
|---|---|---|
| React Hooks | 局部状态与逻辑复用 | 必须掌握 |
| React Context | 跨组件数据传递 | 必须掌握 |
| React Router | 页面路由与 URL 状态 | 熟练使用 |
| Fetch / Axios | HTTP 请求 | 熟练使用一种 |
| TanStack Query | 服务端状态与请求缓存 | 重点掌握 |
| Zustand | 共享客户端状态 | 掌握基本使用 |
| Redux Toolkit | 复杂客户端状态管理 | 按岗位选学 |

其中，**React Router、TanStack Query 和 Zustand 分别解决页面导航、服务端状态和共享客户端状态三个不同层次的问题**，它们并不是相互替代的技术。

## 11. 知识自检

**FE-06 知识掌握进度（共 17 项）**

### 应用组织与路由

- [ ] 能够解释页面、业务组件、共享组件和 API 层的职责
- [ ] 能够设计按业务功能组织的 React 应用目录
- [ ] 理解 SPA、客户端路由与后端路由的区别
- [ ] 掌握动态路由、嵌套路由和 URL 查询参数

### 客户端状态管理

- [ ] 能够区分局部、共享、全局、服务端和派生状态
- [ ] 理解单一事实来源及重复状态的问题
- [ ] 理解 Context 与 Zustand 的区别
- [ ] 能够为不同状态选择合适的管理方式

### 服务端状态管理

- [ ] 理解为什么需要 TanStack Query
- [ ] 掌握 Query、Mutation 与 Query Key
- [ ] 能够解释 staleTime 与 gcTime 的区别
- [ ] 理解缓存失效、重新请求和乐观更新
- [ ] 能够区分首次加载与后台刷新

### AI 应用与工程能力

- [ ] 理解异步请求竞态、取消和重试
- [ ] 能够区分网络请求状态与 Agent 任务状态
- [ ] 理解登录态、路由守卫与后端授权的关系
- [ ] 能够设计 AI 对话应用的状态归属

## 参考资料

| 官方资料 | 主要内容 |
|---|---|
| [React — Managing State](https://react.dev/learn/managing-state) | React 状态组织 |
| [React — Choosing the State Structure](https://react.dev/learn/choosing-the-state-structure) | 状态结构设计原则 |
| [React Router — Routing](https://reactrouter.com/start/declarative/routing) | 声明式路由 |
| [React Router — useSearchParams](https://reactrouter.com/api/hooks/useSearchParams) | URL 查询参数 |
| [Zustand — 官方仓库](https://github.com/pmndrs/zustand) | Store、Action 与 Selector |
| [TanStack Query — Queries](https://tanstack.com/query/latest/docs/framework/react/guides/queries) | 查询机制与请求状态 |
| [TanStack Query — Query Keys](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys) | 查询键设计 |
| [TanStack Query — Important Defaults](https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults) | 缓存生命周期与默认行为 |
| [TanStack Query — Query Invalidation](https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation) | 缓存失效 |
| [TanStack Query — Query Cancellation](https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation) | 查询取消 |
