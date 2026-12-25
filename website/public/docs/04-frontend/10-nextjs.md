---
read_date: null
is_read: false
mastery: null
---

# Next.js 与渲染架构

- **教程 ID：** FE-10
- **所属模块：** 05-frontend（前端开发）
- **学习优先级：** P1（重要）
- **前置知识：** [FE-06《前端应用组织与状态管理》](06-frontend-application.md)、[FE-07《前端工具链与样式工程》](07-frontend-toolchain.md)
- **技术路线：** Next.js + React + TypeScript + App Router
- **参考资料查阅日期：** 2026-12-01
- **最后更新日期：** 2026-12-01

## 1. 学习目标与适用范围

在 React + Vite 的前后端分离架构中，前端通常由浏览器完成页面渲染，通过 HTTP API 与 FastAPI 后端进行通信。

然而，对于需要搜索引擎优化、服务端数据获取、首屏加载优化、公开内容展示或者前端服务端逻辑的应用，仅使用传统客户端渲染并不一定是最佳选择。

Next.js 在 React 基础上提供了更加完整的 Web 应用开发能力，使开发者可以根据业务需求组合客户端渲染、服务端渲染和静态生成等方式。

对于 AI 全栈开发工程师，本篇重点掌握以下内容。

| 学习内容 | 掌握要求 |
|---|---|
| Next.js | 理解框架定位及核心能力 |
| CSR、SSR、SSG、ISR | 理解运行机制与适用场景 |
| App Router | 掌握文件路由与布局组织 |
| Server Components | 理解服务端组件及其价值 |
| Client Components | 理解客户端交互与组件边界 |
| 数据获取与缓存 | 掌握基本策略及安全边界 |
| Route Handlers | 理解前端服务端接口与 BFF |
| 部署与架构选型 | 能够比较 Next.js 与 Vite + React |

Next.js 属于本知识库的进阶前端技术，而非主技术路线的必需项。本篇以 App Router 为主要学习对象，不深入框架源码、复杂路由特性或旧版本迁移。

## 2. Next.js 概述

### 2.1 Next.js 是什么

[Next.js](https://nextjs.org/) 是一个基于 React 的 Web 应用框架，提供路由、构建、渲染、服务端接口及性能优化等能力。

React 主要解决如何构建和更新用户界面的问题，而 Next.js 进一步解决如何组织、渲染和交付完整的 Web 应用。

| 技术 | 技术定位 | 主要职责 |
|---|---|---|
| React | 用户界面库 | 组件、状态、界面渲染 |
| Vite | 前端构建工具 | 开发服务器、模块转换、生产构建 |
| Next.js | React 应用框架 | 路由、构建、混合渲染、服务端接口 |
| FastAPI | Python 后端框架 | 业务 API、数据访问、AI 服务 |

因此，Next.js 并不是 React 的替代品，而是基于 React 构建的更高层应用框架。

### 2.2 Next.js 的核心能力

| 能力 | 说明 |
|---|---|
| 文件系统路由 | 根据目录与特殊文件建立路由 |
| 服务端渲染 | 在服务端生成页面内容 |
| 静态生成 | 提前生成可复用的页面 |
| React Server Components | 在服务端执行部分组件逻辑 |
| Streaming | 渐进式传输页面内容 |
| Route Handlers | 提供 HTTP 接口 |
| Server Functions | 从客户端交互触发服务端函数 |
| 数据缓存 | 管理部分服务端数据与渲染结果 |
| 资源优化 | 提供图片、字体、代码加载等优化能力 |
| Metadata | 管理页面标题、描述及 SEO 元数据 |

Next.js 的重要特点是，同一个应用可以采用不同的渲染和数据获取策略，而不需要所有页面都使用同一种方式。

### 2.3 App Router 与 Pages Router

Next.js 提供两套路由体系。

| 对比维度 | Pages Router | App Router |
|---|---|---|
| 目录 | `pages/` | `app/` |
| 页面组织 | 页面文件 | 路由目录与特殊文件 |
| 服务端组件 | 不采用 App Router 的 RSC 模型 | 默认支持 |
| 数据获取 | `getServerSideProps`、`getStaticProps` 等 | 异步服务端组件、Fetch 等 |
| API 接口 | API Routes | Route Handlers |
| 布局 | 自定义布局机制 | 嵌套 Layout |
| 学习建议 | 阅读已有项目时了解 | 新项目优先学习 |

App Router 结合了 React Server Components、Suspense 和 Server Functions 等现代 React 能力，是本篇的主要学习对象。参见 [App Router](https://nextjs.org/docs/app) 与 [Pages Router](https://nextjs.org/docs/pages)。

## 3. Web 应用的渲染方式

渲染架构主要解决三个问题：

- 在什么位置生成页面内容？
- 在什么时间生成页面内容？
- 浏览器如何获得内容并建立交互能力？

### 3.1 CSR：客户端渲染

客户端渲染（Client-Side Rendering，CSR）是指主要由浏览器执行 JavaScript，生成并更新页面内容。

![CSR 的基本运行过程](assets/10-nextjs/01-csr.svg)

*图 1：CSR 的基本运行过程，页面渲染主要发生在浏览器中。*

典型的 Vite + React 单页应用（Single-Page Application，SPA）采用这种方式。

**优点：** 部署简单，适合静态资源托管；前后端职责清晰；适合复杂交互。

**局限：** 首次访问可能需要等待 JavaScript 下载、执行以及数据请求；公开页面的搜索引擎抓取与首屏展示需要额外关注。

适合 AI 聊天应用、Agent 工作台、企业后台和实时数据看板。

### 3.2 SSR：服务端渲染

服务端渲染（Server-Side Rendering，SSR）是指在用户发起请求时，由服务端生成初始页面 HTML，再返回浏览器。

![SSR 的基本运行过程](assets/10-nextjs/02-ssr.svg)

*图 2：SSR 的基本运行过程，初始 HTML 在服务端生成。*

**优点：** 浏览器可以较早获得有内容的 HTML；适合公开页面及需要服务端请求数据的页面。

**局限：** 引入服务端运行成本；响应时间受到后端接口和渲染耗时影响；部署与缓存管理更加复杂。

SSR 不保证页面一定比 CSR 更快。如果后端数据获取速度很慢，服务端渲染同样可能导致较长的首屏等待时间。

### 3.3 SSG：静态站点生成

静态站点生成（Static Site Generation，SSG）是在构建阶段提前生成 HTML 页面，而不是每次访问时重新生成。

```text
构建阶段：

内容数据 → 页面渲染 → 静态 HTML → 部署到 CDN

访问阶段：

浏览器 → CDN / 静态服务器 → 已生成页面
```

SSG 具有较低的运行时成本，适合内容相对稳定、多个用户可以共享的页面，例如产品介绍、帮助文档、技术博客及公开知识库文章。

静态生成并不意味着页面不能交互。浏览器仍然可以加载 JavaScript，实现搜索、表单、按钮等功能。

其主要局限是内容更新后通常需要重新生成页面。

### 3.4 ISR：增量静态再生成

增量静态再生成（Incremental Static Regeneration，ISR）允许已经生成的静态页面在部署后按照一定策略重新生成，而不需要重新构建整个站点。

典型应用包括定期更新的公开知识库目录、模型产品列表和公开数据报告。

ISR 在静态页面的访问效率与内容更新需求之间取得平衡，但页面内容可能存在一定程度的滞后，不适用于要求每次访问都返回最新状态的业务。

### 3.5 四种渲染方式对比

| 对比维度 | CSR | SSR | SSG | ISR |
|---|---|---|---|---|
| 初始内容生成位置 | 浏览器 | 服务端 | 构建环境 | 服务端或构建环境 |
| 生成时间 | 浏览器运行时 | 请求时 | 构建时 | 初次生成及后续更新 |
| 数据时效性 | 取决于请求策略 | 可按请求获取 | 取决于构建时间 | 取决于更新策略 |
| SEO | 需要额外关注 | 通常友好 | 通常友好 | 通常友好 |
| 页面生成成本 | 浏览器承担较多 | 请求时承担 | 构建时承担 | 按需承担 |
| 典型场景 | 聊天工作台 | 个性化页面 | 产品文档 | 定期更新的公开内容 |

这些方式并非完全互斥。现代 Next.js 应用可以在同一个页面中组合预生成内容、请求时生成内容和客户端交互。

**渲染方式的选择应当服务于业务需求，而不是简单地认为 SSR 比 CSR 更先进。**

## 4. App Router 与文件系统路由

### 4.1 项目基本结构

以 Next.js 16.x 的 App Router 为技术参考基线，一个 AI 应用的前端目录可以组织为：

```text
ai-web/
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── chat/
│   │   ├── page.tsx
│   │   └── [id]/
│   │       ├── page.tsx
│   │       └── loading.tsx
│   ├── knowledge/
│   │   └── page.tsx
│   ├── api/
│   │   └── chat/
│   │       └── route.ts
│   ├── error.tsx
│   └── globals.css
├── components/
├── lib/
├── public/
├── next.config.ts
├── package.json
└── tsconfig.json
```

与 React Router 需要显式定义路由配置不同，Next.js 根据 `app/` 下的目录及特殊文件自动建立路由。

### 4.2 特殊文件

| 文件 | 主要职责 |
|---|---|
| `page.tsx` | 定义页面 |
| `layout.tsx` | 定义共享布局 |
| `loading.tsx` | 定义路由加载界面 |
| `error.tsx` | 定义错误边界及错误界面 |
| `not-found.tsx` | 定义未找到资源时的界面 |
| `route.ts` | 定义 HTTP API |
| `template.tsx` | 定义导航时重新挂载的布局模板 |

其中，`layout.tsx` 可以用于组织 AI 应用的公共导航栏、历史会话侧边栏和工作区结构。

### 4.3 路由映射与动态路由

| 文件路径 | URL |
|---|---|
| `app/page.tsx` | `/` |
| `app/chat/page.tsx` | `/chat` |
| `app/chat/[id]/page.tsx` | `/chat/123` |
| `app/knowledge/page.tsx` | `/knowledge` |
| `app/api/chat/route.ts` | `/api/chat` |

方括号表示动态路由参数。

例如，在 `app/chat/[id]/page.tsx` 中：

```tsx
export default async function ChatPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return <h1>会话 ID：{id}</h1>
}
```

在现代 App Router 中，页面的 `params` 使用异步访问方式。

页面之间通常使用 `next/link` 提供的 `Link` 组件完成导航，Next.js 可以结合预取和客户端导航减少页面切换开销。参见 [Layouts and Pages](https://nextjs.org/docs/app/getting-started/layouts-and-pages) 与 [Linking and Navigating](https://nextjs.org/docs/app/getting-started/linking-and-navigating)。

## 5. React Server Components 与 Client Components

这是理解现代 Next.js 最重要的知识点之一。

### 5.1 Server Components

服务端组件（React Server Components，RSC）是在服务端环境执行的 React 组件。

App Router 中的页面和布局默认属于服务端组件。

服务端组件可以直接访问服务端数据源，例如内部 API、数据库及文件系统（取决于运行环境），而不必将相关数据获取逻辑发送到浏览器。

主要适用场景包括：

- 获取页面初始数据。
- 展示知识库文档及会话历史。
- 访问服务端配置。
- 渲染不需要独立客户端交互的界面。
- 减少发送到浏览器的 JavaScript。

服务端组件自身不能使用浏览器事件处理器、`useState`、`useEffect` 等客户端交互能力。

### 5.2 Client Components

客户端组件（Client Components）用于实现需要浏览器运行环境和客户端状态的交互功能。

通过在模块顶部添加 `'use client'` 声明客户端组件边界。

```tsx
'use client'

import { useState } from 'react'

export default function PromptInput() {
  const [prompt, setPrompt] = useState('')

  return (
    <textarea
      value={prompt}
      onChange={(event) => {
        setPrompt(event.target.value)
      }}
    />
  )
}
```

AI 应用中的聊天输入框、流式消息列表、文件上传、交互式图表和 Agent 审批按钮，通常需要客户端组件。

### 5.3 两类组件的区别

| 对比维度 | Server Component | Client Component |
|---|---|---|
| 组件逻辑执行环境 | 服务端 | 浏览器，也可能参与初始 HTML 的服务端预渲染 |
| `useState` | 不支持 | 支持 |
| `useEffect` | 不支持 | 支持 |
| 浏览器 API | 不支持 | 支持，但需注意预渲染阶段 |
| 直接访问服务端数据源 | 支持 | 不应直接访问 |
| 交互事件处理 | 不支持 | 支持 |
| 组件自身的 JS 发送到浏览器 | 不需要 | 需要 |
| 典型用途 | 页面数据与内容展示 | 交互与客户端状态 |

### 5.4 Server Components 与 SSR 的区别

这是容易混淆的两个概念。

**SSR 关注初始 HTML 在哪里、何时生成；Server Components 关注组件逻辑在哪里执行，以及哪些代码需要发送到浏览器。**

二者属于不同的技术维度。

Server Components 可以在构建阶段执行，也可以在请求时执行。Client Components 也可以参与初始页面的服务端预渲染。

因此，以下理解都是错误的：

| 错误理解 | 正确理解 |
|---|---|
| Server Component 就是 SSR | 服务端组件不一定在请求时渲染 |
| Client Component 就是 CSR | 客户端组件也可能预渲染为 HTML |
| Next.js 不需要浏览器执行 React | 客户端交互仍然需要 React |
| `'use client'` 会使整个页面变成 CSR | 它定义客户端模块边界，并不直接决定整个页面的渲染策略 |

### 5.5 RSC Payload 与 Hydration

Next.js 在 App Router 中不仅可以向浏览器提供 HTML，还会传输 React Server Component Payload（RSC Payload）。

RSC Payload 包含服务端组件的渲染结果、客户端组件的引用及跨组件边界传递的数据等信息。

![App Router 首次页面加载时 HTML、RSC Payload 与客户端 JavaScript 的协作](assets/10-nextjs/03-rsc-hydration.svg)

*图 3：App Router 首次页面加载时，HTML、RSC Payload 与客户端 JavaScript 的协作关系。*

Hydration（注水或水合）是 React 在浏览器中使预渲染的客户端组件获得交互能力的过程。

页面首先显示已经生成的内容，再逐步具备相应的交互能力。后续客户端导航通常利用 RSC Payload 更新组件树，而不需要重新加载整个 HTML 文档。参见 [Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components) 与 [Linking and Navigating](https://nextjs.org/docs/app/getting-started/linking-and-navigating)。

### 5.6 组件边界的设计原则

在 AI 应用中，推荐采用以下组件组织方式。

![AI 聊天应用的服务端组件与客户端组件边界](assets/10-nextjs/04-component-boundaries.svg)

*图 4：AI 聊天应用的服务端组件与客户端组件边界示例。历史会话也可以根据更新需求由客户端管理。*

工程上应尽量在需要交互的位置建立客户端边界，而不是直接将整个应用标记为 `'use client'`。

同时，服务端传递给客户端的 Props 应满足 React 的序列化要求，不能随意传递数据库连接、普通服务端函数或敏感凭据。

## 6. 数据获取与缓存机制

### 6.1 服务端数据获取

Server Components 可以通过异步函数获取数据。

例如，从 FastAPI 获取公开模型目录：

```tsx
// app/models/page.tsx

import ModelFilter from './model-filter'

type ModelInfo = {
  id: string
  name: string
}

export default async function ModelsPage() {
  const baseUrl = process.env.API_BASE_URL

  if (!baseUrl) {
    throw new Error('Missing API_BASE_URL')
  }

  const response = await fetch(
    `${baseUrl}/models`,
    { cache: 'no-store' }
  )

  if (!response.ok) {
    throw new Error('Failed to fetch models')
  }

  const models: ModelInfo[] = await response.json()

  return <ModelFilter models={models} />
}
```

上述示例以未启用 Cache Components 的 App Router 为运行背景，假设 FastAPI 提供符合约定的公开模型目录接口。

客户端组件负责搜索和筛选。

```tsx
// app/models/model-filter.tsx

'use client'

import { useState } from 'react'

type ModelInfo = {
  id: string
  name: string
}

export default function ModelFilter({
  models,
}: {
  models: ModelInfo[]
}) {
  const [query, setQuery] = useState('')

  const filtered = models.filter((model) =>
    model.name.toLowerCase().includes(
      query.toLowerCase()
    )
  )

  return (
    <>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="搜索模型"
      />

      <ul>
        {filtered.map((model) => (
          <li key={model.id}>{model.name}</li>
        ))}
      </ul>
    </>
  )
}
```

该示例体现了服务端获取初始数据、客户端处理交互的基本分工。

实际项目还应根据接口契约对返回数据进行运行时校验，不能仅依赖 TypeScript 类型声明。

### 6.2 服务端获取与客户端获取的选择

| 数据类型 | 推荐方式 |
|---|---|
| 公开知识库文章 | 服务端获取 |
| 页面初始会话历史 | 服务端获取或客户端查询 |
| 用户输入的聊天内容 | 客户端状态 |
| 模型实时生成内容 | 客户端消费流式 API |
| Agent 实时运行状态 | 客户端订阅 |
| 高频更新的工业数据 | 客户端查询或实时订阅 |
| 服务端凭据 | 仅在服务端使用 |

Server Components 并不会取代 TanStack Query、Zustand 等客户端状态管理工具。

当页面需要轮询、频繁刷新、乐观更新或复杂交互时，仍然可以采用 [FE-06](06-frontend-application.md) 中介绍的状态管理方案。

### 6.3 Next.js 的缓存层次

Next.js 应用可能同时存在多个缓存层。

| 缓存层次 | 缓存对象 | 主要目的 |
|---|---|---|
| Request Memoization | 同一次渲染中的重复数据请求 | 避免重复获取 |
| Data Cache | 可跨请求复用的数据 | 减少数据源访问 |
| Full Route Cache | 可静态渲染的路由输出 | 减少重复渲染 |
| Router Cache | 浏览器中的部分 RSC Payload | 加快客户端导航 |
| HTTP/CDN Cache | HTTP 响应及静态资源 | 减少网络与源站开销 |

这些缓存的作用范围、有效期与失效规则并不相同。具体行为还取决于 Next.js 版本及是否启用 Cache Components。

尤其需要注意：**数据请求没有进入 Data Cache，并不等于整个路由不存在预渲染或其他缓存。**

### 6.4 基本缓存策略

在 Next.js 16.x 未启用 Cache Components 的模式下，可以通过 `fetch` 选项显式表达缓存需求。

```typescript
// 不使用持久化数据缓存
fetch(url, {
  cache: 'no-store',
})

// 使用框架数据缓存
fetch(url, {
  cache: 'force-cache',
})

// 使用基于时间的重新验证策略
fetch(url, {
  next: {
    revalidate: 300,
  },
})
```

最后一种方式表示采用 300 秒的重新验证周期，而不是保证每隔 300 秒主动执行一次请求。

较新的 App Router 中，不应再沿用早期 Next.js 教程中所有服务端 `fetch` 默认进入持久化缓存的理解。参见 [Caching and Revalidating](https://nextjs.org/docs/app/guides/caching-without-cache-components)。

### 6.5 Cache Components 与部分预渲染

Next.js 16 引入了 Cache Components，可以通过以下配置启用：

```typescript
// next.config.ts

import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  cacheComponents: true,
}

export default nextConfig
```

该模式提供更细粒度的缓存与渲染控制能力。

| 机制 | 作用 |
|---|---|
| `'use cache'` | 声明可缓存的组件或函数 |
| `cacheLife` | 定义缓存生命周期 |
| `cacheTag` | 为缓存建立失效标识 |
| `revalidateTag` | 按标签重新验证缓存 |
| `updateTag` | 在 Server Action 中立即使指定标签的缓存过期 |
| `Suspense` | 为尚未完成的动态内容提供等待边界 |

部分预渲染（Partial Prerendering，PPR）允许应用组合静态页面外壳、可缓存内容和请求时生成的动态内容。

![部分预渲染的静态内容和动态内容](assets/10-nextjs/05-partial-prerendering.svg)

*图 5：部分预渲染允许静态内容先显示，动态内容随后通过流式渲染补充。*

学习时应重点理解其设计思想，而不必深入所有缓存 API 的组合规则。开启 Cache Components 后，应遵循该模式对应的官方文档，不能直接套用旧缓存模型。参见 [Next.js 16](https://nextjs.org/blog/next-16)、[Cache Components 配置](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents) 与 [Revalidating](https://nextjs.org/docs/app/getting-started/revalidating)。

### 6.6 AI 应用中的缓存原则

| 数据 | 建议 |
|---|---|
| 公开模型目录 | 可以适当缓存 |
| 公开帮助文档 | 可以静态生成或缓存 |
| 用户私有聊天记录 | 不进入跨用户共享缓存 |
| 用户权限及审批状态 | 优先保证正确性与时效性 |
| Agent 运行进度 | 实时获取 |
| 模型实时生成结果 | 不使用普通页面缓存处理 |
| 工业设备实时状态 | 根据时效要求获取最新数据 |

对于 AI 应用，缓存优化必须建立在正确的数据隔离基础上。私有知识库、聊天记录、用户权限及企业数据尤其需要防止跨用户、跨租户的缓存泄露。

## 7. Route Handlers 与 Server Functions

### 7.1 Route Handlers

Route Handlers 是 App Router 提供的服务端 HTTP 接口机制。

例如：

```typescript
// app/api/health/route.ts

export async function GET() {
  return Response.json({
    status: 'ok',
  })
}
```

访问 `/api/health` 可以获得 JSON 响应。

Route Handlers 可以用于提供 REST 接口、代理请求、处理 Webhook、返回文件或流式响应。

它们使用 Web 标准的 `Request` 和 `Response` 接口，并支持常见的 HTTP 请求方法。

### 7.2 BFF 架构

面向前端的后端（Backend for Frontend，BFF）是针对特定前端应用提供适配能力的服务层。

在 AI 全栈开发中，可以将 Next.js 的 Route Handlers 作为轻量 BFF，而将核心业务逻辑继续部署在 FastAPI 中。

![Next.js 作为 BFF 与 Python AI 后端配合](assets/10-nextjs/06-bff-architecture.svg)

*图 6：Next.js 作为 BFF，与 Python AI 后端配合的逻辑架构。*

BFF 的主要价值包括：

- 为前端聚合多个后端接口。
- 处理面向 Web 应用的会话适配。
- 隐藏内部服务地址和服务端凭据。
- 提供同源 API，减少浏览器跨域配置的复杂性。
- 转换前端所需的数据结构。

但 BFF 会增加一层网络调用和服务维护成本，因此不是所有 Next.js 应用都需要 BFF。

另外，Server Components 获取数据时通常应直接访问 FastAPI 等真实数据源，而不是通过 HTTP 再调用同一个 Next.js 应用内部的 Route Handler。参见 [Backend for Frontend](https://nextjs.org/docs/app/guides/backend-for-frontend) 与 [Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers)。

### 7.3 Server Functions 与 Server Actions

Server Functions 是可以通过客户端交互调用的异步服务端函数。

使用 `'use server'` 声明相关函数。当 Server Function 用于表单提交或数据修改等操作时，通常称为 Server Action。

例如，可以使用 Server Actions 实现会话重命名、知识库配置修改或用户偏好设置。

| 对比维度 | Route Handlers | Server Actions |
|---|---|---|
| 接口形式 | HTTP API | 框架管理的服务端函数调用 |
| 主要用途 | 通用接口、代理、流式响应 | 表单提交与数据修改 |
| 调用对象 | 浏览器、其他服务等 | 主要面向应用自身的 React 界面 |
| 通用 API 设计 | 适合 | 不作为主要方案 |
| 与 UI 集成 | 手动调用及处理响应 | 与 React 表单及更新机制集成 |

Server Actions 本质上仍然涉及网络请求，必须进行身份验证、资源授权与输入验证，不能因为函数在服务端执行就默认安全。参见 [Mutating Data](https://nextjs.org/docs/app/getting-started/mutating-data)。

## 8. Next.js 在 AI 应用中的流式交互

### 8.1 两种不同的 Streaming

Next.js 页面流式渲染与大语言模型流式输出是两种不同层次的机制。

| 对比维度 | 页面流式渲染 | LLM 流式输出 |
|---|---|---|
| 流式内容 | 页面渲染结果、RSC 数据 | 文本增量、工具事件、运行状态 |
| 主要目的 | 尽早展示页面内容 | 尽早展示生成结果 |
| 常见机制 | React Suspense、Next.js Streaming | SSE、Fetch Streaming |
| 消费方式 | 框架内部处理 | 应用事件解析与状态更新 |
| 应用场景 | 页面首屏加载 | 聊天、Agent 执行过程 |

Next.js 的页面流式渲染不能直接替代 AI 应用的流式事件协议。

### 8.2 Suspense 与页面渐进式加载

React 的 Suspense 可以为尚未完成的数据获取或渲染提供等待界面。

```tsx
import { Suspense } from 'react'
import ModelList from './model-list'

export default function Page() {
  return (
    <main>
      <h1>模型管理</h1>

      <Suspense fallback={<p>正在加载模型列表...</p>}>
        <ModelList />
      </Suspense>
    </main>
  )
}
```

假设 `ModelList` 是异步服务端组件，页面可以在适用的渲染模式下先展示标题与加载占位内容，再显示模型列表。

通过合理设置 Suspense 边界，可以减少慢数据源阻塞整个页面的情况。

### 8.3 AI 聊天的流式架构

AI 聊天应用可以通过以下两种方式连接 Python 后端。

![AI 流式接口的两种接入方式](assets/10-nextjs/07-ai-streaming.svg)

*图 7：AI 流式接口的两种接入方式。*

如果通过 Route Handler 转发流式响应，应保持响应体的流式传输，而不是等待后端生成全部内容后一次性返回。

同时需要关注部署平台的执行时间限制、代理缓冲、客户端断连、取消信号传播及错误处理。

长时间运行的 Agent 任务应由后端独立管理运行生命周期，而不是依赖某个 Next.js 页面请求持续存活。

具体的流式协议和界面实现参见：

- [BE-11《流式响应与实时通信》](../03-backend/11-streaming-apis.md)
- [FE-08《AI 产品交互与流式界面》](08-ai-product-ui.md)

## 9. Next.js 的部署与安全边界

### 9.1 部署方式

| 部署方式 | 特点 | 适用场景 |
|---|---|---|
| Node.js Server | 支持完整的框架服务端能力 | 混合渲染、BFF |
| Docker | 便于环境一致性和服务编排 | 企业 AI 应用 |
| Serverless | 按平台能力弹性执行 | 轻量页面和 API |
| Static Export | 只部署静态构建产物 | 公开文档、静态站点 |
| 托管平台 | 集成构建、部署及部分缓存能力 | 快速产品开发 |

Next.js 不强制要求部署在 Vercel，可以自行部署在 Node.js 服务器或 Docker 容器中。

常见运行命令为：

```bash
# 开发环境
npm run dev

# 生产构建
npm run build

# 启动生产服务
npm run start
```

以上命令假设项目已经配置了对应的 npm scripts。

对于只需要静态站点的应用，可以通过以下方式配置静态导出。

```typescript
// next.config.ts

import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'export',
}

export default nextConfig
```

构建后可以将 `out/` 中的静态产物部署到 Nginx、CDN 等静态托管环境。

静态导出不具备请求时 SSR、Server Actions、动态服务端接口及运行时 ISR 等需要 Next.js 服务端的能力。参见 [Self-Hosting](https://nextjs.org/docs/app/guides/self-hosting) 与 [Static Exports](https://nextjs.org/docs/app/guides/static-exports)。

### 9.2 环境变量

Next.js 区分服务端环境变量和允许进入浏览器构建产物的公开环境变量。

```env
API_BASE_URL=http://fastapi:8000
NEXT_PUBLIC_APP_NAME=AI Copilot
```

| 环境变量 | 用途 |
|---|---|
| `API_BASE_URL` | 服务端访问内部 FastAPI 服务 |
| `NEXT_PUBLIC_APP_NAME` | 浏览器可以使用的公开配置 |
| `OPENAI_API_KEY` | 仅限需要调用模型的服务端使用 |
| `DATABASE_URL` | 仅限需要访问数据库的服务端使用 |

使用 `NEXT_PUBLIC_` 前缀的环境变量可能被内联到客户端 JavaScript 构建产物中，因此不能用于保存密钥。

即使变量没有使用公开前缀，也不能通过组件 Props、HTML 或 API 响应主动泄露其内容。

### 9.3 工程安全与部署注意事项

Next.js 引入服务端执行能力后，前端项目本身也成为需要维护的服务端应用。

| 风险 | 处理原则 |
|---|---|
| 私有数据进入共享缓存 | 按用户与租户隔离，避免不安全的缓存复用 |
| Server Action 越权 | 每次执行均验证身份与资源权限 |
| BFF 接口被滥用 | 实施输入校验、授权与限流 |
| 服务端密钥泄露 | 严格限制服务端数据进入客户端 |
| SSE 被反向代理缓冲 | 检查代理配置与流式传输行为 |
| 多实例缓存不一致 | 设计共享缓存及失效协调机制 |
| Serverless 任务超时 | 将长期 AI 任务交给独立后端执行 |

Next.js 的服务端组件、路由守卫或 Proxy 机制不能替代 FastAPI 后端的业务授权检查。

## 10. Next.js 与 Vite + React 的技术选型

### 10.1 技术架构对比

![典型 Vite 单页应用与 Next.js 服务端应用部署结构对比](assets/10-nextjs/08-deployment-comparison.svg)

*图 8：典型 Vite 单页应用与需要服务端运行的 Next.js 应用部署结构对比，省略两种架构共有的基础设施。*

| 对比维度 | Vite + React | Next.js |
|---|---|---|
| 技术定位 | 构建工具与 UI 库组合 | 完整 React 应用框架 |
| 典型渲染方式 | CSR | 混合渲染 |
| 路由 | React Router 等 | 内置文件系统路由 |
| RSC | 普通 SPA 不提供 | App Router 支持 |
| SEO | 需要额外处理 | 提供较完整支持 |
| 服务端 API | 由独立后端提供 | 支持 Route Handlers |
| 部署复杂度 | 通常较低 | 取决于服务端能力使用程度 |
| 缓存复杂度 | 相对较低 | 相对较高 |
| 架构约束 | 较少 | 较多 |
| 学习成本 | 较低 | 较高 |

这里比较的是两种典型应用架构，而不是认为 Vite 本身不支持 SSR。Vite 也提供 SSR 构建能力，但通常需要其他框架或应用代码组织完整的服务端渲染体系。

### 10.2 AI 应用场景选型

| 应用场景 | 推荐方案 | 主要原因 |
|---|---|---|
| 企业内部 AI 聊天系统 | Vite + React | 交互为主，SEO 需求低 |
| Agent 调试与管理平台 | Vite + React | 客户端状态与实时事件较多 |
| 工业监控数据看板 | Vite + React | 高频交互及数据更新 |
| 对外公开 AI SaaS 平台 | Next.js | 兼顾公开页面与交互应用 |
| 公开知识库与 AI 问答网站 | Next.js | 内容索引与首屏展示 |
| 产品官网与 AI 工作台一体化 | Next.js | 多种页面渲染需求并存 |
| 需要 BFF 的复杂 Web 产品 | Next.js | 提供服务端适配能力 |

### 10.3 是否可以使用 Next.js 替代 FastAPI

Next.js 可以承担部分轻量后端功能，但不意味着 AI 全栈应用应当放弃 Python 后端。

| Next.js 适合承担 | FastAPI 适合承担 |
|---|---|
| 页面渲染 | AI 业务服务 |
| Web 会话适配 | 模型调用与治理 |
| 前端接口聚合 | RAG 数据处理与检索 |
| 轻量 HTTP 接口 | Agent 工作流执行 |
| 前端专用服务端逻辑 | 机器学习与工业算法服务 |
| 页面相关数据获取 | 后台任务及核心业务状态 |

对于基于 Python AI 生态构建的应用，Next.js 更适合作为前端应用框架或 BFF，而不是强行将已经成熟的 Python AI 业务逻辑迁移到 Node.js。

### 10.4 本知识库的推荐技术路线

![主力路线 P0 与进阶路线 P1](assets/10-nextjs/09-learning-stack.svg)

首先熟练掌握 React + TypeScript + Vite + FastAPI 的前后端分离架构。

在此基础上，当业务确实存在 SEO、服务端渲染、混合渲染或 BFF 等需求时，再引入 Next.js。

对于 AI 全栈开发岗位，理解 Next.js 为什么存在、能够解决哪些问题，以及它会引入哪些复杂性，比熟记大量框架 API 更重要。

## 11. 常见工程问题

| 问题 | 常见原因 | 处理方法 |
|---|---|---|
| `window is not defined` | 在服务端执行阶段访问浏览器 API | 放入客户端事件或 Effect 等适当位置 |
| Hydration mismatch | 服务端与客户端首次渲染内容不一致 | 保持初始渲染一致，延后读取浏览器状态 |
| `useState` 无法使用 | 当前组件处于服务端组件边界 | 在适当的交互组件中声明 `'use client'` |
| 客户端 JavaScript 体积过大 | 客户端组件边界过高 | 缩小客户端模块范围 |
| 页面数据长期不更新 | 缓存策略或失效机制不正确 | 检查缓存层次与重新验证策略 |
| 构建时无法访问 API | 构建阶段数据源不可用 | 检查预渲染策略与构建网络 |
| 私有数据被其他用户看到 | 错误使用共享缓存 | 检查用户授权及缓存隔离 |
| AI 回复一次性显示 | 流式响应被缓冲或提前聚合 | 检查 BFF、代理和响应流 |
| 部署后 Agent 任务中断 | 平台执行时间限制 | 将长任务迁移到独立后端运行 |
| 静态导出后服务端功能不可用 | 运行时服务端不存在 | 使用 Node.js 部署或独立 API |

## 12. 知识自检

### FE-10 知识掌握进度

- [ ] Next.js、React 和 Vite 分别属于什么技术层次？
- [ ] CSR、SSR、SSG 和 ISR 的主要区别是什么？
- [ ] 为什么 Server Components 不等同于 SSR？
- [ ] 为什么 Client Components 也可能参与服务端预渲染？
- [ ] RSC Payload 与 Hydration 分别解决什么问题？
- [ ] 如何划分 AI 聊天应用中的服务端与客户端组件？
- [ ] Next.js 页面流式渲染与 LLM 流式输出有什么区别？
- [ ] Route Handlers 与 Server Actions 分别适合什么场景？
- [ ] Next.js 作为 BFF 有什么收益和成本？
- [ ] 为什么不能将用户私有数据随意放入共享缓存？
- [ ] 为什么静态导出无法支持请求时 SSR？
- [ ] 什么时候应选择 Next.js，什么时候应选择 Vite + React？

能够独立解释对应问题后勾选，无需背诵具体 API。

## 参考资料

| 官方资料 | 学习内容 |
|---|---|
| [Next.js App Router](https://nextjs.org/docs/app) | 框架整体能力 |
| [Installation](https://nextjs.org/docs/app/getting-started/installation) | 安装与工程环境 |
| [Layouts and Pages](https://nextjs.org/docs/app/getting-started/layouts-and-pages) | 文件路由与布局 |
| [Linking and Navigating](https://nextjs.org/docs/app/getting-started/linking-and-navigating) | 路由导航 |
| [Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components) | 组件边界与渲染机制 |
| [Fetching Data](https://nextjs.org/docs/app/getting-started/fetching-data) | 数据获取与 Streaming |
| [Next.js 16](https://nextjs.org/blog/next-16) | 版本变化与 Cache Components |
| [Caching and Revalidating](https://nextjs.org/docs/app/guides/caching-without-cache-components) | 未启用 Cache Components 的缓存模型 |
| [Cache Components 配置](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents) | 细粒度缓存与预渲染 |
| [Revalidating](https://nextjs.org/docs/app/getting-started/revalidating) | 缓存重新验证 |
| [Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers) | HTTP 接口 |
| [Mutating Data](https://nextjs.org/docs/app/getting-started/mutating-data) | Server Functions 与 Server Actions |
| [Backend for Frontend](https://nextjs.org/docs/app/guides/backend-for-frontend) | BFF 架构 |
| [Self-Hosting](https://nextjs.org/docs/app/guides/self-hosting) | 自托管部署 |
| [Static Exports](https://nextjs.org/docs/app/guides/static-exports) | 静态导出 |
| [Environment Variables](https://nextjs.org/docs/app/guides/environment-variables) | 环境变量安全 |
| [Hydration Error](https://nextjs.org/docs/messages/react-hydration-error) | 水合错误排查 |
