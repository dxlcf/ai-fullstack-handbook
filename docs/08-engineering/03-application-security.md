---
read_date: null
is_read: false
mastery: null
---

# Web 与应用安全

- **教程 ID：** EN-03
- **学习优先级：** P0（必须掌握）
- **所属模块：** 工程化、部署与安全
- **前置知识：** [BE-09 认证、授权与会话管理](../03-backend/09-authentication-and-authorization.md)、[FE-04 浏览器与 Web API](../04-frontend/04-browser-and-web-api.md)
- **参考标准：** OWASP Top 10:2025、OWASP API Security Top 10:2023
- **最后更新日期：** 2026-12-01

## 1. 学习目标与适用范围

Web 与应用安全（Web and Application Security）研究如何保护 Web 应用及其数据，防止未经授权的访问、信息泄露、恶意代码执行、数据篡改和服务滥用。

对于 AI 全栈开发工程师而言，安全不仅涉及传统的前后端应用，还涉及模型服务、知识库、文件处理服务、第三方 API 等系统组件。即使 AI 应用具有良好的模型表现，如果基础 Web 系统存在安全漏洞，也无法满足企业级应用的交付要求。

本篇重点掌握以下内容：

| 知识模块 | 学习内容 | 掌握程度 |
|---|---|---|
| 安全基础 | 信任边界、攻击面、纵深防御 | 理解 |
| XSS | 跨站脚本攻击及安全渲染 | 熟练掌握 |
| CSRF | 跨站请求伪造及防御机制 | 熟练掌握 |
| SQL 注入 | 注入原理、参数化查询 | 熟练掌握 |
| SSRF | 服务端请求伪造及网络访问限制 | 熟练掌握 |
| API 安全 | 输入验证、访问控制、资源限制 | 熟练掌握 |
| 数据安全 | 最小权限、数据隔离、敏感信息保护 | 熟练掌握 |
| 安全配置 | HTTPS、安全响应首部、CORS | 掌握 |
| 工程安全 | 密钥管理、软件供应链、安全测试 | 掌握 |

本篇不深入讨论密码学数学原理、渗透测试技术、漏洞利用方法及专业安全攻防体系。身份认证、JWT、OAuth 2.0 和访问控制模型的具体设计归 [BE-09《认证、授权与会话管理》](../03-backend/09-authentication-and-authorization.md)；Prompt Injection、模型信任边界等 AI 特有安全问题归 [EN-04《AI 应用安全》](04-ai-security.md)。

## 2. 应用安全的基本概念

### 2.1 应用安全的三个基本目标

信息安全通常使用 CIA 三元组（CIA Triad）描述三个基本目标。

| 安全目标 | 含义 | AI 应用中的示例 |
|---|---|---|
| 机密性（Confidentiality） | 防止信息被未经授权的主体获取 | 防止企业知识库文档泄露 |
| 完整性（Integrity） | 防止数据被未经授权地修改或破坏 | 防止生产数据、用户记录被篡改 |
| 可用性（Availability） | 确保合法用户能够正常使用服务 | 防止恶意请求耗尽模型服务资源 |

这三个目标相互关联。例如，攻击者窃取模型 API Key 不仅会破坏机密性，还可能通过大量调用消耗服务额度，影响系统可用性。

### 2.2 攻击面与信任边界

**攻击面（Attack Surface）**是系统中可能被攻击者利用的入口及交互面，例如登录接口、文件上传接口、数据库查询接口、URL 导入功能和第三方服务调用。

**信任边界（Trust Boundary）**是不同信任程度或权限级别的系统组件之间的边界。数据跨越信任边界时，需要实施相应的验证、授权和限制措施。

一个典型 AI 全栈应用包含以下安全边界：

![AI 全栈应用的主要信任边界与安全控制](assets/03-application-security/01-trust-boundaries.svg)

*图 1　AI 全栈应用的主要信任边界与安全控制*

需要特别注意，来自前端的所有参数都不能直接信任。即使 React 页面已经进行了输入验证、隐藏了管理按钮或限制了用户操作，客户端仍然可以绕过这些限制，直接访问后端 API。

### 2.3 基本安全设计原则

| 原则 | 核心思想 |
|---|---|
| 最小权限（Least Privilege） | 只授予完成任务所必需的权限 |
| 默认拒绝（Deny by Default） | 未明确允许的操作默认不允许执行 |
| 纵深防御（Defense in Depth） | 设置多层安全措施，避免单点防御失效 |
| 安全默认配置（Secure by Default） | 系统默认采用相对安全的配置 |
| 不信任外部输入 | 外部数据必须经过与其用途相匹配的验证和处理 |
| 安全设计（Security by Design） | 在架构和开发阶段考虑安全，而不是上线后再补救 |

例如，防止数据库信息泄露不能只依靠登录认证，还应结合资源级授权、参数化查询、数据库最小权限、敏感字段过滤和安全审计。

## 3. OWASP 与常见应用安全风险

OWASP（Open Worldwide Application Security Project）是致力于改善软件安全的开放组织，其发布的 OWASP Top 10 是开发人员了解常见 Web 应用安全风险的重要参考。

OWASP Top 10:2025 包含以下十类风险。该版本将 SSRF 纳入失效的访问控制类别，并进一步扩展了软件供应链相关风险。参见 [OWASP Top 10:2025](https://top10.owasp.org/) 和 [A01:2025 Broken Access Control](https://top10.owasp.org/2025/A01_2025-Broken_Access_Control/)。

| 编号 | 安全风险 | 典型问题 |
|---|---|---|
| A01 | 失效的访问控制 | 越权访问、SSRF、CSRF |
| A02 | 安全配置错误 | 调试模式、错误的安全配置 |
| A03 | 软件供应链失效 | 恶意依赖、构建环境受损 |
| A04 | 密码学机制失效 | 敏感数据明文存储、不安全的加密 |
| A05 | 注入 | SQL 注入、XSS、命令注入 |
| A06 | 不安全设计 | 缺少安全约束、业务逻辑缺陷 |
| A07 | 认证失效 | 认证绕过、凭据保护不足 |
| A08 | 软件或数据完整性失效 | 信任未经验证的数据或软件更新 |
| A09 | 安全日志与告警失效 | 无法及时发现异常访问 |
| A10 | 异常条件处理不当 | 异常时绕过安全检查、资源耗尽 |

OWASP Top 10 是风险认知指南，而不是完整的安全测试清单。对于前后端分离的 AI 应用，还需要关注 [OWASP API Security Top 10:2023](https://api-security.owasp.org/editions/2023/en/0x11-t10/)，尤其是对象级越权、属性级越权、资源消耗和不安全的第三方 API 调用。

## 4. XSS：跨站脚本攻击

### 4.1 什么是 XSS

XSS（Cross-Site Scripting，跨站脚本攻击）是指应用未正确处理不可信数据，导致这些数据被浏览器解释为可执行脚本或其他具有危险行为的页面内容。

XSS 的本质是**混淆了页面中的数据与可执行代码**。

例如，AI 聊天应用需要将用户消息和大模型生成的内容显示在网页上。如果前端直接将这些内容作为 HTML 插入页面，就可能引入 XSS 漏洞。

![XSS 的产生原因与安全文本渲染](assets/03-application-security/02-xss-rendering.svg)

*图 2　XSS 的产生原因与安全文本渲染*

XSS 可能导致页面内容被篡改、浏览器存储中的 Token 被读取、用户敏感数据泄露，或者攻击者利用当前用户的登录状态执行未经授权的操作。

### 4.2 XSS 的常见类型

| 类型 | 工作机制 | 典型场景 |
|---|---|---|
| 存储型 XSS（Stored XSS） | 恶意内容被持久化存储，随后被页面不安全地渲染 | 评论、聊天记录、知识库内容 |
| 反射型 XSS（Reflected XSS） | 请求中的恶意内容被服务器不安全地返回到页面 | 搜索页面、错误提示 |
| DOM 型 XSS（DOM-based XSS） | 前端 JavaScript 将不可信数据传入危险的 DOM 操作 | URL 参数处理、动态 HTML 渲染 |

这些类型并非完全互斥。例如，从数据库读取的恶意内容也可能通过前端 DOM 操作触发 XSS。

在 AI 应用中，聊天记录、Markdown 消息、检索文档和工具返回结果都可能成为不可信内容的来源。

### 4.3 XSS 的防御方法

**第一，优先使用安全的文本渲染方式。**

原生 JavaScript 中，应避免将不可信文本直接赋值给 `innerHTML`。

```javascript
// 不安全：将内容作为 HTML 解析
element.innerHTML = content;

// 安全的文本渲染方式
element.textContent = content;
```

React 在普通 JSX 文本插值中会自动对相应内容进行转义。

```tsx
// 普通文本渲染
<div>{message.content}</div>

// 不应直接用于不可信内容
<div dangerouslySetInnerHTML={{ __html: message.content }} />
```

但是，React 的默认文本转义不能覆盖所有安全场景，例如不安全的 URL、自定义 HTML 渲染、直接 DOM 操作和第三方插件。

**第二，根据输出上下文进行编码（Output Encoding）。** HTML 文本、HTML 属性、JavaScript、CSS 和 URL 属于不同的解释环境，需要采用适合相应上下文的处理方式，不能依靠一种通用的字符串替换解决全部问题。

**第三，对富文本执行 HTML 净化（HTML Sanitization）。** 如果业务确实需要支持富文本，应使用成熟的净化库，例如 DOMPurify，通过允许列表保留必要的标签和属性，移除危险内容。

**第四，使用内容安全策略（Content Security Policy，CSP）限制浏览器可以执行的脚本和加载的资源，作为额外防御层。**

**第五，通过 HttpOnly Cookie 等机制降低认证凭据被脚本直接窃取的风险。** 但 HttpOnly 并不能阻止恶意脚本利用用户登录状态发送请求，因此不能替代 XSS 防御。

参见 [OWASP XSS Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)。

### 4.4 AI 应用中的 Markdown 渲染安全

AI 聊天系统通常使用 Markdown 显示模型生成的答案。Markdown 渲染本身并不意味着安全，最终风险取决于渲染器、HTML 支持、插件和链接处理方式。

工程上应默认禁止不可信的原始 HTML，限制链接协议，谨慎使用富文本插件，并禁止执行模型生成的 JavaScript。确实需要支持 HTML 时，应进行可靠的净化。

具体渲染方式参见 [FE-08 AI 产品交互与流式界面](../04-frontend/08-ai-product-ui.md)。

## 5. CSRF：跨站请求伪造

### 5.1 什么是 CSRF

CSRF（Cross-Site Request Forgery，跨站请求伪造）是指攻击者诱导已经登录目标网站的用户，在不知情的情况下向目标网站发送非预期请求，并利用浏览器自动携带的认证凭据执行操作。

CSRF 的本质是**服务器无法仅凭有效的认证凭据判断请求是否符合用户真实意图**。

以 Cookie + Session 认证机制为例：

![Cookie 认证场景下的 CSRF 工作机制](assets/03-application-security/03-csrf-flow.svg)

*图 3　Cookie 认证场景下的 CSRF 工作机制*

攻击者不一定需要知道用户的 Session ID，也不一定需要读取服务器响应。只要目标操作被成功执行，就可能造成损害。

### 5.2 CSRF 的防御方法

| 防御方法 | 基本原理 |
|---|---|
| CSRF Token | 请求必须携带与当前会话关联的不可预测令牌 |
| SameSite Cookie | 限制浏览器在跨站场景中自动发送 Cookie |
| Origin / Referer 校验 | 检查请求是否来自受信任的来源 |
| Fetch Metadata 校验 | 利用浏览器提供的请求来源相关首部识别跨站请求 |
| 正确使用 HTTP 方法 | 不通过 GET 等安全方法执行修改、删除等业务操作 |
| 二次认证 | 对特别敏感的操作重新验证用户身份或意图 |

其中，CSRF Token 是一种典型的防御机制。对于有服务端会话的应用，服务器可以生成随机令牌并与用户会话关联，前端在状态变更请求中显式提交该令牌，服务器在执行操作前进行校验。

无服务端会话的 Cookie 认证架构也可以采用与认证会话绑定的签名双重提交 Cookie（Signed Double-Submit Cookie）等机制。

SameSite 属于重要的额外防御措施，但应根据登录方式、跨站交互和浏览器行为选择，不能在所有场景中单独替代 CSRF Token 等防御。

参见 [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)。

### 5.3 CSRF 与认证方式的关系

| 认证方式 | 传统 Cookie 型 CSRF 风险 |
|---|---|
| Cookie + Session | 存在 |
| Cookie + JWT | 存在 |
| JavaScript 显式设置 Authorization Bearer Token | 通常较低 |
| localStorage 保存 Token，并显式添加 Authorization 首部 | 通常较低，但存在 XSS 凭据泄露风险 |

决定传统 CSRF 风险的关键，不是认证凭据是否采用 JWT，而是浏览器是否会自动附带认证凭据，以及服务端是否对请求来源和意图实施防御。

因此，JWT 本身并不能防止 CSRF。

### 5.4 XSS 与 CSRF 的区别

| 对比维度 | XSS | CSRF |
|---|---|---|
| 核心机制 | 不可信内容被解释为可执行代码 | 利用浏览器自动携带认证凭据发送请求 |
| 主要攻击对象 | 用户浏览器中的应用环境 | 目标网站的业务接口 |
| 是否必须执行目标网站中的脚本 | XSS 的典型特征 | 不需要 |
| 是否依赖用户登录 | 不一定 | 典型场景中需要有效的自动附带凭据 |
| 主要防御方式 | 输出编码、安全渲染、HTML 净化、CSP | CSRF Token、SameSite、来源校验 |

XSS 还可能破坏已有的 CSRF 防护，因为运行在目标网站页面环境中的恶意脚本可能读取页面中的 CSRF Token，并发起符合正常来源要求的请求。

## 6. SQL 注入与其他注入风险

### 6.1 什么是 SQL 注入

SQL 注入（SQL Injection，SQLi）是指应用将不可信数据直接拼接到 SQL 语句中，使这些数据可能改变原本预期的 SQL 语法或执行逻辑。

例如，以下 Python 代码通过字符串拼接构造数据库查询：

```python
# 不安全的写法
sql = f"SELECT id, username FROM users WHERE username = '{username}'"
```

这里的 `username` 来自外部输入。如果它能够影响 SQL 的语法结构，数据库实际执行的查询就可能与开发者的设计意图不同。

SQL 注入可能导致未经授权的数据读取、数据修改、数据删除等严重后果，其影响范围还取决于数据库账户权限和数据库配置。

### 6.2 参数化查询

参数化查询（Parameterized Query）将 SQL 语句结构与输入数据分开处理，使外部输入作为参数值参与查询，而不是被拼接为 SQL 语法的一部分。

![字符串拼接与参数化查询的区别](assets/03-application-security/04-parameterized-query.svg)

*图 4　字符串拼接与参数化查询的区别*

在 SQLAlchemy 2.x 中，可以使用绑定参数安全地执行原生 SQL：

```python
from sqlalchemy import text

stmt = text(
    "SELECT id, username FROM users WHERE username = :username"
)

result = session.execute(
    stmt,
    {"username": username}
)
```

SQLAlchemy ORM 的常规表达式查询也会对普通输入值使用相应的参数绑定机制：

```python
from sqlalchemy import select

stmt = select(User).where(User.username == username)

user = session.execute(stmt).scalar_one_or_none()
```

这里的 `session` 和 `User` 由应用提供。SQLAlchemy 的具体查询机制参见 [BE-08 SQLAlchemy 与数据库访问](../03-backend/08-orm-and-migrations.md)。

需要注意，**使用 ORM 不意味着系统一定不存在 SQL 注入漏洞**。如果开发者仍然通过字符串拼接构造原生 SQL，就可能重新引入风险。

### 6.3 SQL 注入的其他防御措施

参数化查询主要用于处理数据值。表名、列名、排序方向等 SQL 结构通常不能通过普通值参数直接绑定，应使用预先定义的查询结构或允许列表。

例如，用户可以指定排序方式，但后端只能将其映射到 `created_at`、`updated_at` 等预先定义的字段。

此外，业务服务应使用最小权限的数据库账户，避免使用数据库超级用户执行普通查询，并限制生产环境向客户端返回数据库内部错误信息。

参见 [OWASP SQL Injection Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)。

### 6.4 其他常见注入风险

SQL 注入并不是唯一的数据与代码混淆问题。

| 注入类型 | 不可信数据被错误地解释为 |
|---|---|
| SQL Injection | SQL 查询语法 |
| Command Injection | 操作系统命令 |
| XSS | 浏览器可执行代码或危险页面内容 |
| Template Injection | 模板引擎表达式 |
| Prompt Injection | 大模型试图遵循的指令 |

例如，在 Python 中不应将用户输入直接拼接为 Shell 命令，也应避免对不可信数据使用 `eval()`、`exec()` 或不安全的反序列化操作。

对于 AI 应用中的 Text-to-SQL，模型生成的完整 SQL 语句也属于不可信输入。仅使用参数化查询无法约束完整 SQL 的业务语义，还需要只读数据库角色、查询范围限制、语句检查和资源控制。相关 AI 安全策略由 EN-04 进一步讨论。

## 7. SSRF：服务端请求伪造

### 7.1 什么是 SSRF

SSRF（Server-Side Request Forgery，服务端请求伪造）是指攻击者利用应用中发起服务端网络请求的功能，使服务器访问原本不应由用户访问的网络资源。

AI 全栈系统经常提供以下功能，因此需要特别关注 SSRF：

| 功能 | 潜在风险 |
|---|---|
| 网页知识库导入 | 后端访问用户提交的 URL |
| 图片链接解析 | 后端下载远程图片 |
| 文档链接导入 | 后端获取远程文件 |
| Webhook | 后端向配置的目标地址发送请求 |
| Agent 网络工具 | 后端访问模型或用户指定的网络资源 |

例如，一个知识库系统允许用户输入任意 URL，由 FastAPI 后端下载网页内容并进行解析。如果后端没有限制实际访问目标，就可能被诱导访问内部服务。

![SSRF 利用服务端网络访问能力跨越信任边界](assets/03-application-security/05-ssrf-boundary.svg)

*图 5　SSRF 利用服务端网络访问能力跨越信任边界*

SSRF 的危险之处在于，服务器通常拥有与普通互联网用户不同的网络访问能力。攻击者虽然无法直接访问某些内部服务，却可能借助存在漏洞的应用间接访问。

### 7.2 SSRF 的防御方法

| 防御措施 | 作用 |
|---|---|
| 目标允许列表 | 已知业务目的地时，仅允许访问明确授权的域名或服务 |
| 协议限制 | 只允许业务需要的网络协议，例如 HTTPS |
| 地址校验 | 阻止访问环回、私有、链路本地等非授权地址 |
| DNS 与重定向控制 | 对实际解析、连接和跳转目标实施一致的安全限制 |
| 出站网络控制 | 通过网络策略、防火墙或安全代理限制后端可访问的网络 |
| 资源限制 | 限制连接时间、下载大小和请求次数 |

仅检查 URL 字符串是否包含某个域名，或者仅检查 URL 是否以 `https://` 开头，不能构成完整的 SSRF 防御。

对于允许抓取任意公网网页的系统，无法简单依靠固定域名允许列表解决全部问题。此时通常需要专门的抓取服务或安全出站代理，并结合实际连接目标校验、网络隔离及重定向限制。还应防止域名在校验与实际连接之间解析到不同地址。

参见 [OWASP SSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html)。

### 7.3 XSS、CSRF、SQL 注入与 SSRF 的核心区别

| 攻击类型 | 核心风险 | 主要发生位置 | 核心防御 |
|---|---|---|---|
| XSS | 执行不可信页面代码 | 浏览器 | 安全渲染与输出处理 |
| CSRF | 执行非预期用户操作 | 浏览器与业务接口之间 | 请求意图验证 |
| SQL 注入 | 改变数据库查询逻辑 | 应用与数据库之间 | 参数化查询 |
| SSRF | 发起非授权网络访问 | 后端与其他网络服务之间 | 网络目标限制与隔离 |

理解这四类漏洞时，最重要的是识别攻击利用了什么能力、跨越了哪一道信任边界，而不是单纯记忆漏洞名称。

## 8. 输入验证与文件安全

### 8.1 输入验证

输入验证（Input Validation）是指在数据进入应用业务逻辑之前，检查其类型、格式、范围和业务合法性。

输入验证可以分为两个层次：

| 验证层次 | 验证内容 | 示例 |
|---|---|---|
| 语法验证（Syntactic Validation） | 数据类型、格式、长度、取值范围 | `top_k` 必须是指定范围内的整数 |
| 语义验证（Semantic Validation） | 数据是否符合实际业务规则 | 用户是否有权使用指定知识库 |

在 FastAPI 中，可以使用 Pydantic 对请求数据进行结构化验证。

```python
from uuid import UUID
from pydantic import BaseModel, Field, ConfigDict


class SearchRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    knowledge_base_id: UUID
    query: str = Field(min_length=1, max_length=2000)
    top_k: int = Field(default=5, ge=1, le=50)
```

上述模型限制了请求的数据结构、查询长度和检索数量，同时拒绝未定义的额外字段。具体使用方式参见 [BE-06 Pydantic 与数据验证](../03-backend/06-pydantic.md)。

但 Pydantic 只能完成模型定义中的验证规则，不能自动判断用户是否拥有该知识库的访问权限，也不能保证输入一定不会引发 SQL 注入或 XSS。

因此，需要区分以下三种机制：

| 机制 | 解决的问题 |
|---|---|
| 输入验证（Validation） | 数据是否合法 |
| 净化（Sanitization） | 如何移除内容中的危险成分 |
| 输出编码（Encoding） | 如何使数据在目标环境中被安全地解释 |

前端验证主要改善用户体验，后端验证才是可信的安全控制。对于合法值集合明确的参数，优先采用允许列表，而不是尝试通过禁止列表枚举所有危险输入。

参见 [OWASP Input Validation Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html)。

### 8.2 文件上传安全

文件上传是 RAG 知识库、多模态对话和工业数据分析应用的常见功能，也是重要的攻击面。

| 安全风险 | 防御措施 |
|---|---|
| 伪装的文件类型 | 综合检查扩展名、文件签名及实际内容 |
| 恶意文件名 | 使用服务端生成的存储标识 |
| 超大文件 | 限制请求大小、文件大小和用户存储额度 |
| 恶意压缩文件 | 限制解压后的大小、文件数量和处理时间 |
| 恶意文档 | 使用安全的解析库，必要时扫描和隔离处理 |
| 文件越权访问 | 上传、读取、下载、删除均进行资源级授权 |
| 文件被作为代码执行 | 存储目录与应用代码目录分离，禁止执行上传文件 |

不能仅根据文件名后缀或客户端提交的 `Content-Type` 判断文件是否安全。

对于 PDF、Office 文档等复杂文件，应特别关注解析库漏洞、资源消耗和嵌入的活动内容。

参见 [OWASP File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html)。

### 8.3 路径遍历

路径遍历（Path Traversal）是指不可信输入影响服务器文件访问路径，使应用可能读取或修改预期目录之外的文件。

例如，文件下载接口不应直接根据用户提交的文件路径读取服务器文件，而应采用以下设计：

```text
客户端提交 file_id
        ↓
后端根据 file_id 查询文件元数据
        ↓
校验用户的文件访问权限
        ↓
获取服务端管理的存储路径
        ↓
读取并返回文件
```

如果业务必须处理外部输入的文件路径，则需要对路径进行规范化处理，验证实际目标是否仍处于允许的目录内，并考虑符号链接等情况。

## 9. API 安全与数据隔离

### 9.1 API 越权访问

身份认证解决“用户是谁”的问题，授权解决“用户可以执行什么操作”的问题。

在 API 开发中，已经登录的用户仍然可能尝试访问超出自身权限的资源。

| 越权类型 | 含义 | 示例 |
|---|---|---|
| 水平越权 | 访问其他同级用户的资源 | 用户 A 读取用户 B 的聊天记录 |
| 垂直越权 | 获取更高权限用户的功能 | 普通用户调用管理员接口 |
| 属性级越权 | 非法读取或修改对象的特定字段 | 普通用户修改自己的管理员属性 |

OWASP API Security Top 10:2023 将对象级授权失效（Broken Object Level Authorization，BOLA）列为首项风险，并将对象属性级授权失效作为独立风险类别。参见 [OWASP API Security Top 10:2023](https://api-security.owasp.org/editions/2023/en/0x11-t10/)。

例如：

```http
GET /api/conversations/123
```

后端不能只检查用户是否登录，还应检查当前用户是否拥有会话 `123` 的读取权限。

UUID 等不可轻易猜测的资源标识可以降低资源被枚举的概率，但不能替代访问控制。

认证授权模型的详细设计参见 [BE-09 认证、授权与会话管理](../03-backend/09-authentication-and-authorization.md)。

### 9.2 批量赋值与过度数据暴露

批量赋值（Mass Assignment）是指应用将客户端提交的数据直接批量写入业务对象，导致用户可能修改本不应由其控制的字段。

例如，用户资料更新接口应该只允许修改昵称、头像等业务字段，而不能允许客户端直接修改 `role`、`is_admin` 或 `tenant_id`。

与之相对应，过度数据暴露（Excessive Data Exposure）是指后端返回了超出客户端业务需求或访问权限的数据，例如将完整数据库对象直接序列化给前端。

工程中应分别定义请求模型、数据库模型和响应模型，明确允许客户端输入和接收的字段，并在必要时增加属性级授权检查。

### 9.3 API 限流与资源消耗控制

限流（Rate Limiting）是指限制指定主体在一定时间内能够执行的请求数量。

对于 AI 应用，仅限制 HTTP 请求次数通常是不够的，因为不同请求的实际计算成本可能相差很大。

| 限制维度 | 作用 |
|---|---|
| 请求频率 | 防止短时间内大量请求 |
| 并发任务数 | 防止任务同时占用过多资源 |
| 请求体大小 | 防止超大输入 |
| Token 数量 | 控制单次模型调用的资源消耗 |
| 文件处理额度 | 限制知识库导入和文档处理成本 |
| 执行时间 | 防止任务长期占用资源 |
| 用户或租户额度 | 防止模型调用费用和资源使用失控 |

限流可以按照用户、租户、API Key、IP 地址等维度实施。请求频率超过限制时，通常返回 HTTP `429 Too Many Requests`。

限流算法、背压及系统可靠性设计归 [SYS-02《系统可靠性与性能设计》](../09-system-design/02-reliability-and-performance.md)。

### 9.4 多租户数据隔离

多租户（Multi-Tenancy）是指同一套应用为多个组织或客户提供服务，并确保不同租户之间的数据和权限相互隔离。

对 AI 应用而言，数据隔离不能只在传统关系数据库中实施，而应覆盖完整的数据处理链路。

![AI 全栈应用的多租户逻辑隔离（不代表必须物理分库）](assets/03-application-security/06-tenant-isolation.svg)

*图 6　AI 全栈应用的多租户逻辑隔离（不代表必须物理分库）*

| 系统组件 | 隔离措施 |
|---|---|
| PostgreSQL | 租户条件、资源归属检查、按需使用行级安全策略（RLS） |
| Redis | 缓存 Key 和会话包含适当的租户及权限上下文 |
| pgvector | 在检索过程中应用可信的租户与访问权限过滤 |
| 文件存储 | 存储对象归属检查、受限访问凭据 |
| 任务队列 | 保存并验证任务执行所需的可信权限上下文 |
| SSE / WebSocket | 校验连接身份及会话、任务或订阅资源的访问权限 |
| 日志系统 | 限制敏感内容的记录与日志访问权限 |

租户上下文应由后端根据已验证的身份及租户成员关系确定，而不能直接信任客户端提供的 `tenant_id`。

同时，租户隔离不一定能够替代租户内部的细粒度资源权限。例如，同一企业中的不同部门可能仍然无权访问彼此的知识库。

## 10. HTTPS、CORS 与安全响应首部

### 10.1 HTTPS 的安全边界

HTTPS 通过 TLS 为网络通信提供机密性、完整性以及通常情况下的服务器身份认证能力。

但 HTTPS 保护的是通信过程，并不能防止应用本身存在 XSS、CSRF、SQL 注入、SSRF 或越权访问漏洞。

工程中应使用 HTTPS 传输认证凭据和业务数据，避免关闭 TLS 证书验证，并在反向代理与内部服务之间根据网络信任边界配置适当的传输保护。

HTTPS 与 TLS 的详细原理参见 [CS-04 Web 通信协议](../01-foundations/04-web-protocols.md)。

### 10.2 CORS 的安全边界

CORS（Cross-Origin Resource Sharing，跨源资源共享）是浏览器与服务器协作实现的一种跨源访问控制机制。

它可以允许指定来源的前端 JavaScript 访问后端资源，但不能代替身份认证、资源授权或完整的 CSRF 防御。

FastAPI 中的典型配置如下：

```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://app.example.com"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=[
        "Authorization",
        "Content-Type",
        "X-CSRF-Token",
    ],
)
```

生产环境应根据实际前端来源和业务需求进行最小化配置，避免无条件信任客户端提交的 Origin。启用跨源凭据时，尤其需要明确受信任来源，而不能使用通配符放行所有来源。

还应注意，CORS 使用的“源”（Origin）与 SameSite Cookie 使用的“站点”（Site）是不同的概念。

CORS 预检及浏览器执行机制参见 [FE-04 浏览器与 Web API](../04-frontend/04-browser-and-web-api.md)。

### 10.3 常见安全响应首部

安全响应首部（Security Response Headers）通过向浏览器声明安全策略，降低页面被攻击或敏感信息被泄露的风险。

| HTTP 首部 | 主要作用 | 配置示例 |
|---|---|---|
| `Content-Security-Policy` | 限制脚本、资源和页面嵌入行为 | `script-src 'self'` |
| `Strict-Transport-Security` | 要求浏览器在指定时间内使用 HTTPS | `max-age=31536000` |
| `X-Content-Type-Options` | 限制浏览器对部分资源进行 MIME 类型推断 | `nosniff` |
| `X-Frame-Options` | 限制页面被嵌入其他网页 | `DENY` |
| `Referrer-Policy` | 控制请求携带的来源信息 | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | 限制浏览器部分功能的使用 | `camera=(), microphone=()` |
| `Cache-Control` | 控制响应缓存行为 | `no-store` |

这些配置应根据应用的真实功能选择。例如，多模态应用需要使用摄像头或麦克风时，就不能简单地禁用相应功能。

### 10.4 Content Security Policy

CSP 是前端应用安全的重要辅助机制，用于限制浏览器可以从哪些来源加载资源以及执行哪些脚本。

以下是一个适用于特定同源 Web 应用的示意性策略：

```http
Content-Security-Policy: default-src 'self'; script-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'
```

其中：

| 指令 | 含义 |
|---|---|
| `default-src 'self'` | 为适用的资源加载指令设置同源默认限制 |
| `script-src 'self'` | 限制脚本来源，并默认不允许普通内联脚本 |
| `object-src 'none'` | 禁止通过 object 等方式加载资源 |
| `frame-ancestors 'none'` | 禁止其他页面嵌入当前页面 |
| `base-uri 'self'` | 限制页面基础 URL |

实际项目需要根据前端构建产物、API 地址、第三方资源、WebSocket 和流式通信需求调整策略。复杂应用还可以使用基于 Nonce 或 Hash 的脚本许可机制，并先通过 Report-Only 模式评估策略影响。

CSP 是纵深防御的一部分，不能替代安全渲染和输出编码。

参见 [OWASP HTTP Headers Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html)。

## 11. 密钥管理与敏感数据保护

### 11.1 什么是密钥管理

密钥管理（Secrets Management）是指对应用访问凭据及其他秘密信息进行生成、存储、分发、使用、轮换和撤销的过程。

AI 全栈应用中常见的秘密信息包括：

| 秘密信息 | 用途 |
|---|---|
| LLM API Key | 访问模型服务 |
| 数据库密码 | 连接业务数据库 |
| JWT 签名密钥 | 签发或验证认证令牌 |
| Redis 密码 | 访问缓存及会话服务 |
| OAuth Client Secret | 客户端身份验证 |
| 对象存储访问密钥 | 文件上传和下载 |
| 部署凭据 | CI/CD 自动化部署 |

### 11.2 密钥的正确存储方式

开发环境可以通过环境变量或不纳入版本管理的本地配置文件加载密钥。生产环境则宜使用部署平台提供的秘密配置能力或专门的密钥管理服务。

```python
import os

api_key = os.environ["LLM_API_KEY"]
```

环境变量是一种配置注入方式，并不意味着其中的内容绝对安全。运行进程、调试工具和错误日志仍可能接触这些信息，需要结合运行环境权限进行保护。

常见的错误做法包括将真实 API Key 硬编码到源码中、提交到 Git 仓库、写入 Docker 镜像、记录到日志，或者将其通过接口返回给前端。

### 11.3 为什么不能将模型 API Key 放在前端

React 应用最终会以 JavaScript 等资源的形式交付到用户浏览器。用户可以检查构建产物、网络请求和浏览器运行状态，因此不能将前端视为能够保守服务端秘密的可信环境。

![大模型 API Key 的前后端安全管理方式](assets/03-application-security/07-api-key-architecture.svg)

*图 7　大模型 API Key 的前后端安全管理方式*

例如，Vite 中暴露给客户端代码的 `VITE_` 环境变量会进入前端构建环境，因此不能用来保存真正的服务端秘密。

某些服务支持由后端签发或申请短期、受限的客户端凭据，可以在明确的权限边界下支持客户端直接连接服务，但这与暴露长期 API Key 是不同的安全设计。

### 11.4 密钥生命周期

密钥管理不仅是存储问题，还需要考虑整个生命周期。

![密钥生命周期管理](assets/03-application-security/08-secret-lifecycle.svg)

*图 8　密钥生命周期管理*

如果密钥已经泄露，应及时撤销或轮换相关密钥，检查使用记录及影响范围，并清理不再需要的泄露副本。

仅删除 Git 仓库中的当前文件是不够的，因为秘密可能仍然存在于 Git 历史、构建产物和其他副本中。

参见 [OWASP Secrets Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)。

### 11.5 敏感数据保护

| 数据类型 | 推荐保护措施 |
|---|---|
| 用户密码 | 使用 Argon2id 等专用密码哈希算法 |
| API Key、服务凭据 | 密钥管理、最小权限、轮换 |
| 用户个人信息 | 最小化收集、访问控制、必要的加密和脱敏 |
| 企业知识库文档 | 资源授权、租户隔离、传输与存储保护 |
| 聊天历史 | 访问控制、数据保留策略 |
| 日志数据 | 凭据过滤、敏感信息脱敏 |
| 数据库备份 | 加密、访问限制、生命周期管理 |

密码学保护、访问控制和数据最小化需要共同发挥作用。数据经过加密并不意味着任何拥有解密能力的应用组件都应该可以访问它。

## 12. 依赖安全与软件供应链

### 12.1 软件供应链风险

软件供应链安全（Software Supply Chain Security）关注应用依赖、软件包发布、源码管理、构建过程及部署制品的安全性。

AI 全栈应用通常依赖大量第三方组件，例如 FastAPI、SQLAlchemy、React、LangChain、文档解析库以及模型 SDK。即使业务代码本身没有漏洞，也可能因为依赖存在漏洞或遭到供应链攻击而受到影响。

常见风险包括存在已知漏洞的依赖、恶意软件包、被篡改的软件更新、间接依赖中的漏洞，以及构建环境或发布凭据泄露。

### 12.2 常用安全管理工具

| 技术或工具 | 用途 |
|---|---|
| CVE | 对公开披露的安全漏洞进行统一标识 |
| CVSS | 描述漏洞严重程度 |
| SCA（Software Composition Analysis） | 软件成分分析，识别第三方依赖及已知漏洞 |
| SBOM（Software Bill of Materials） | 软件物料清单，记录软件组成及依赖 |
| `pip-audit` | 检查 Python 依赖的已知漏洞 |
| `npm audit` | 检查 JavaScript / npm 依赖的已知漏洞 |
| Dependabot | GitHub 依赖漏洞提醒与依赖更新 |
| Bandit | Python 代码常见安全问题的静态分析 |
| Gitleaks | 检查代码仓库中的潜在秘密信息 |

基本的依赖检查命令如下：

```bash
pip-audit
```

```bash
npm audit
```

这些工具能够辅助识别已知风险，但扫描结果正常并不意味着应用不存在漏洞。特别是业务越权、错误的权限设计和未公开的依赖风险，仍需要通过代码审查和安全测试发现。

工程中应使用可信的软件包来源，采用锁文件保证依赖版本的可追踪性和构建可复现性，定期更新存在安全问题的组件，并对更新后的系统执行回归测试。

## 13. 应用安全的工程化

### 13.1 安全控制在全栈系统中的分工

| 系统层次 | 主要安全职责 |
|---|---|
| React 前端 | 安全渲染、避免凭据暴露、合理处理用户输入 |
| 反向代理 | HTTPS、请求大小限制、基础流量控制、安全首部 |
| FastAPI 后端 | 认证授权、输入验证、CSRF 防御、业务规则 |
| PostgreSQL | 参数化访问、最小权限、数据约束与隔离 |
| Redis | 访问限制、会话及缓存隔离 |
| 文件处理服务 | 文件验证、资源限制、隔离解析 |
| 外部 API 调用层 | 密钥管理、网络访问限制、响应数据验证 |
| 工程构建与部署 | 依赖扫描、秘密扫描、安全配置管理 |
| 日志与监控 | 安全审计、异常检测、敏感信息保护 |

防御措施不能全部集中在单一组件中。前端、后端、数据库和基础设施需要共同建立纵深防御体系。

### 13.2 常见安全配置错误

| 错误做法 | 改进方式 |
|---|---|
| 生产环境开启详细调试信息 | 返回通用错误信息，详细异常保存在受控日志中 |
| 所有服务使用同一个高权限账户 | 为不同服务分配独立的最小权限凭据 |
| 数据库和 Redis 无必要地暴露到公网 | 使用私有网络、访问控制与认证 |
| 信任前端提交的角色、用户或租户身份 | 由后端可信身份上下文确定 |
| 允许任意来源访问带凭据的 API | 根据实际业务配置受信任来源 |
| 日志记录完整 Authorization 首部 | 过滤认证凭据和敏感字段 |
| 安全检查发生异常时继续执行操作 | 对受保护操作默认拒绝，即 Fail Closed |
| 依赖安装后长期不维护 | 持续执行依赖检查和安全更新 |

### 13.3 安全测试的主要类型

| 测试类型 | 基本含义 | 代表工具 |
|---|---|---|
| SAST | 静态应用安全测试，分析代码中的潜在漏洞 | Bandit、CodeQL |
| DAST | 动态应用安全测试，检查运行中的应用 | OWASP ZAP |
| SCA | 分析第三方依赖及已知漏洞 | pip-audit、npm audit |
| Secret Scanning | 检查秘密信息泄露 | Gitleaks |
| 安全回归测试 | 验证访问控制及安全业务规则持续有效 | pytest |

对于 AI 全栈开发工程师，安全测试中尤其重要的是权限测试和异常输入测试。

例如，一个知识库查询接口至少需要验证合法用户可以访问自己的知识库、其他租户不能访问该知识库、未登录用户被拒绝、非法参数被正确处理，并且请求额度超过限制后不会继续消耗模型资源。

具体测试方法参见 [EN-01 软件测试与质量保障](01-software-testing.md)。

### 13.4 AI 全栈应用上线前的安全检查

**应用安全检查清单**

**前端与网络**

- [ ] 使用 HTTPS，并正确验证证书
- [ ] 对用户输入和模型输出进行安全渲染
- [ ] 合理配置 CSP、CORS 等安全策略
- [ ] 前端不包含长期服务端密钥

**后端与接口**

- [ ] 所有受保护接口实施认证授权
- [ ] 重要资源实施对象级和属性级授权
- [ ] Cookie 认证场景具备适当的 CSRF 防护
- [ ] 所有外部输入经过服务端验证
- [ ] 数据库查询使用参数化机制
- [ ] 文件上传和远程 URL 请求具有安全限制
- [ ] 设置请求频率、任务并发与资源额度限制

**数据与工程**

- [ ] 数据库、缓存、向量检索和文件实施数据隔离
- [ ] 各服务使用最小权限凭据
- [ ] 密钥不进入 Git 仓库或构建产物
- [ ] 生产日志不记录敏感凭据
- [ ] 关闭不必要的调试功能和公网访问
- [ ] 执行依赖检查与关键安全回归测试

上述清单是针对常见 AI 全栈应用的基础安全检查，不代表完整的生产系统安全认证标准。

## 14. 知识自检

完成本篇学习后，应能够独立回答以下问题：

| 知识点 | 核心问题 |
|---|---|
| 安全基础 | 什么是信任边界、攻击面和纵深防御？ |
| XSS | React 的自动转义可以防止所有 XSS 吗？ |
| CSRF | 为什么使用 JWT 仍然可能存在 CSRF 风险？ |
| SQL 注入 | 参数化查询为什么能够防止 SQL 注入？ORM 是否绝对安全？ |
| SSRF | 为什么知识库网页导入功能需要网络访问控制？ |
| 输入验证 | 为什么 Pydantic 验证不能替代资源授权和输出编码？ |
| 文件安全 | 为什么不能仅通过文件扩展名判断文件是否安全？ |
| API 安全 | 水平越权与垂直越权有什么区别？ |
| CORS | 为什么 CORS 不能替代后端访问控制？ |
| HTTPS | 使用 HTTPS 后为什么仍可能存在应用安全漏洞？ |
| 数据隔离 | RAG 系统如何避免检索到其他租户的文档？ |
| 密钥管理 | 为什么不能将大模型 API Key 保存在前端环境变量中？ |
| 依赖安全 | SAST、DAST 和 SCA 分别解决什么问题？ |

对于 AI 全栈开发岗位，本篇最重要的能力是能够解释 **XSS、CSRF、SQL 注入、SSRF 的产生机制与防御方式**，并将安全渲染、输入验证、访问控制、数据隔离、密钥保护和资源限制落实到前后端架构中。

不需要在当前阶段深入学习漏洞利用、专业渗透测试、密码学算法推导或复杂安全基础设施建设。在掌握通用应用安全之后，应进一步学习 EN-04《AI 应用安全》，理解大模型和智能体引入的新型安全风险。

## 参考资料

| 参考资料 | 主要内容 |
|---|---|
| [OWASP Top 10:2025](https://top10.owasp.org/) | Web 应用主要安全风险 |
| [OWASP API Security Top 10:2023](https://api-security.owasp.org/editions/2023/en/0x11-t10/) | API 安全风险 |
| [OWASP Cheat Sheet Series](https://cheatsheetseries.owasp.org/) | 各类应用漏洞与安全开发指南 |
| [OWASP XSS Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html) | XSS 防御 |
| [OWASP CSRF Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) | CSRF 防御 |
| [OWASP SQL Injection Prevention](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html) | SQL 注入防御 |
| [OWASP SSRF Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html) | SSRF 防御 |
| [OWASP Input Validation](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html) | 输入验证 |
| [OWASP File Upload](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html) | 文件上传安全 |
| [OWASP HTTP Headers](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html) | 安全响应首部 |
| [OWASP Secrets Management](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html) | 密钥管理 |
