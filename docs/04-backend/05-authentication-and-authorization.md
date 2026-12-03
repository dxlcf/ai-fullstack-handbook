---
read_date: null
is_read: false
mastery: null
---

# 认证、授权与会话管理

- **教程 ID：** BE-05
- **学习优先级：** P0（核心）
- **所属模块：** 04-backend（后端开发）
- **前置知识：** BE-03 [FastAPI 与 Web 服务](./03-fastapi.md)、DB-03 [Redis 与缓存](../03-data/03-redis.md)
- **技术背景：** Python、FastAPI、PostgreSQL、Redis、JWT、OAuth 2.0、OpenID Connect

## 1. 学习目标与适用范围

在一个完整的 Web 应用中，后端不仅需要处理业务请求、访问数据库和返回响应，还需要判断请求来自哪个用户、该用户是否已经登录、是否有权访问指定资源，以及如何维持和终止用户的登录状态。

例如，在一个企业 AI 知识库系统中，不同用户可以创建自己的对话、上传文档、访问知识库和调用大模型服务。系统必须确保普通用户不能查看其他用户的私人对话，也不能访问未获授权的企业知识库，更不能通过直接调用 API 获得管理员权限。

这些问题涉及身份认证、授权与会话管理三个相互关联的技术领域。

本篇主要介绍：

- 身份认证与授权的基本概念及其关系。
- 用户密码的安全存储与身份验证机制。
- Cookie、Session 及服务端会话管理。
- Token、JWT、Access Token 与 Refresh Token。
- OAuth 2.0、OpenID Connect 与单点登录。
- RBAC、资源级授权与多租户数据隔离。
- FastAPI 中的认证与授权机制。
- 不同认证架构的适用场景及工程取舍。

HTTP 协议、Cookie 首部及 HTTPS 的基础机制见 CS-04 [Web 通信协议](../01-foundations/04-web-protocols.md)。本篇关注这些机制在用户身份与访问控制中的应用。

XSS、CSRF、SQL 注入等通用 Web 安全问题由 [EN-03《Web 与应用安全》](../09-engineering/03-application-security.md)系统介绍；AI 工具调用权限、智能体执行约束及工业操作审批由相应的 AI 安全与行业专题负责。

## 2. 认证、授权与会话管理概述

### 2.1 什么是身份认证

身份认证（Authentication，AuthN）是验证请求者所声明身份的过程，主要解决的问题是：

**你是谁，以及如何证明你是这个身份的合法持有者？**

例如，用户在登录页面输入邮箱和密码，服务器查询相应账户，并验证密码是否正确。如果验证通过，系统便可以建立该用户已经通过身份认证的状态。

常见的身份认证方式如下。

| 认证方式 | 基本原理 | 典型应用 |
|---|---|---|
| 密码认证 | 验证用户掌握的秘密信息 | 网站账号登录 |
| 一次性验证码 | 验证短时间内有效的验证码 | 邮箱、手机验证 |
| TOTP | 根据共享密钥与时间生成验证码 | 身份验证器 |
| Passkey | 基于公钥密码学证明凭据持有权 | 无密码登录 |
| 数字证书 | 验证证书及对应私钥的持有权 | 企业系统、服务间认证 |
| 联合身份认证 | 信任外部身份提供者的认证结果 | 企业账号、第三方登录 |
| API Key | 验证应用或调用方持有的密钥 | 开放 API、模型服务 |

认证主体不一定是自然人，也可以是应用程序、服务账户或者其他机器身份。

### 2.2 什么是授权

授权（Authorization，AuthZ）是根据身份、权限、资源属性和访问策略，判断某个主体是否允许执行指定操作的过程。

授权主要解决的问题是：

**你被允许做什么？**

假设一个 AI 知识库系统包含三种用户角色。

| 操作 | 普通用户 | 知识库管理员 | 系统管理员 |
|---|:---:|:---:|:---:|
| 使用 AI 问答 | ✓ | ✓ | ✓ |
| 查看自己的对话 | ✓ | ✓ | ✓ |
| 管理负责的知识库 | — | ✓ | ✓ |
| 管理系统用户 | — | — | ✓ |
| 修改系统配置 | — | — | ✓ |

这里的权限分配只是一个示例。实际系统中，系统管理员是否能够读取用户的私人对话，还需要由单独的数据访问策略决定。

用户通过登录认证，并不意味着他可以执行系统中的所有操作。认证建立可信身份，授权决定该身份可以访问哪些资源。

### 2.3 什么是会话管理

会话管理（Session Management）是建立、维护、更新和终止用户认证状态的过程。

HTTP 协议本身是无状态的。用户发送一次登录请求之后，后续 HTTP 请求并不会因此自动具有该用户的身份。

如果没有会话管理机制，用户每次发送请求时都可能需要重新提交用户名和密码。这样不仅影响使用体验，还会增加密码暴露的风险。

通常，服务器在用户登录成功后创建一种认证凭据，例如会话 ID 或访问令牌。客户端在后续请求中携带该凭据，服务器据此识别已经建立的认证状态。

需要注意，在本篇中，Session 指用户登录相关的应用会话，而不是 SQLAlchemy 的数据库 Session，也不是 AI 对话系统中的 Conversation。

| 概念 | 管理对象 |
|---|---|
| 登录 Session | 用户的认证状态 |
| SQLAlchemy Session | ORM 对象及数据库工作单元 |
| AI Conversation | 用户与模型之间的对话记录 |
| TLS Session | 安全通信相关的密码学状态 |

### 2.4 三者之间的关系

![图 1　身份认证、会话管理与授权之间的关系](assets/05-authentication-and-authorization/01-authentication-session-authorization.svg)

*图 1　身份认证、会话管理与授权之间的关系*

典型的请求处理过程可以概括为：用户首先完成身份认证，系统建立登录状态；后续请求携带认证凭据，服务器验证凭据并恢复身份上下文；最后，根据具体请求的资源和操作进行授权判断。

**认证通过不等于授权通过，登录成功也不意味着后续请求可以省略凭据验证。**

### 2.5 401 与 403 状态码

在受保护的 API 中，最常见的认证与授权错误是 HTTP 401 和 403。

| 场景 | HTTP 状态码 |
|---|---|
| 没有提供认证凭据 | 401 Unauthorized |
| Access Token 无效或过期 | 401 Unauthorized |
| Session 已过期或被撤销 | 401 Unauthorized |
| 已登录，但缺少相应权限 | 403 Forbidden |
| 已登录，但无权访问指定资源 | 403 Forbidden |
| 为避免泄露受保护资源是否存在 | 可以采用 404 Not Found |

对于 Bearer Token 认证，401 响应应包含适当的 `WWW-Authenticate` 认证挑战。

客户端通常可以根据 401 状态判断是否需要刷新凭据或重新登录，但不应将所有 403 错误都视为登录过期，因为重新登录不一定能获得缺失的权限。

## 3. 用户身份认证与密码安全

### 3.1 用户账户与身份标识

在后端系统中，用户账户通常保存在关系数据库中。一个基础的用户数据模型可以包含以下字段。

| 字段 | 含义 |
|---|---|
| `id` | 用户的唯一内部标识 |
| `username` | 用户名 |
| `email` | 邮箱地址 |
| `password_hash` | 密码哈希值 |
| `is_active` | 账户是否启用 |
| `email_verified` | 邮箱是否已经验证 |
| `created_at` | 账户创建时间 |
| `updated_at` | 账户更新时间 |

其中，`id` 通常是系统内部识别用户的稳定标识，而用户名、邮箱等信息可能发生变化。

在 JWT、数据库关联以及业务资源归属关系中，通常应优先使用稳定的用户 ID，而不是可能变化的用户名或邮箱。

对于使用第三方身份提供者登录的账户，可以单独维护外部身份关联表，而不一定要求用户在本系统中设置密码。

### 3.2 为什么不能直接存储密码

假设数据库中保存了以下内容。

| user_id | username | password |
|---|---|---|
| 1001 | alice | AlicePassword123 |
| 1002 | bob | BobPassword456 |

这种方式称为明文密码存储。

一旦数据库发生泄露，攻击者便可以直接获得用户的原始密码。考虑到用户可能在不同网站重复使用相同密码，一次数据库泄露甚至可能影响其他系统的安全。

因此，现代应用通常不直接保存密码，而是保存通过专用密码哈希算法处理后的结果。

需要区分以下三个概念。

| 技术 | 是否可以恢复原始数据 | 主要用途 |
|---|---|---|
| 编码（Encoding） | 可以 | 数据格式转换 |
| 加密（Encryption） | 持有相应密钥时可以 | 保护数据机密性 |
| 哈希（Hashing） | 不提供直接逆向恢复机制 | 完整性校验、密码验证等 |

例如，Base64 是一种编码方式，不是加密方式，也不能用于安全存储密码。

对于密码验证，服务器只需要判断用户输入的密码是否正确，而不需要恢复原始密码，因此通常不应采用可逆加密方式保存登录密码。

### 3.3 密码哈希的基本原理

密码哈希（Password Hashing）的基本思想是将原始密码转换为难以直接逆向恢复的验证数据。

可以将简单的密码哈希过程表示为：

$$
h=H(p)
$$

其中，$p$ 表示原始密码，$H$ 表示哈希函数，$h$ 表示计算得到的哈希值。

在用户登录时，服务器对用户输入的密码执行相同的计算，并判断结果是否与数据库中的哈希值匹配。

但是，仅使用普通哈希算法，例如 MD5、SHA-1 或 SHA-256，并不足以安全存储密码。

这是因为普通哈希算法通常追求较高的计算速度，而密码存储需要主动提高每次密码猜测的计算成本。即使哈希函数不存在已知的直接逆向方法，攻击者仍然可以通过枚举候选密码并比较哈希结果来猜测原始密码。

### 3.4 Salt：随机盐值

盐值（Salt）是为每个密码独立生成的随机数据，并作为密码哈希计算的输入。

引入盐值后，可以将密码哈希过程抽象为：

$$
h=H(p,s)
$$

其中，$s$ 表示随机盐值。

假设两个用户设置了相同的密码。

| 用户 | 原始密码 | Salt | 哈希结果 |
|---|---|---|---|
| 用户 A | 相同密码 | 随机值 A | 哈希值 A |
| 用户 B | 相同密码 | 随机值 B | 哈希值 B |

由于两个用户的 Salt 不同，最终计算得到的哈希结果通常也不同。

![图 2　引入随机 Salt 的密码哈希机制](assets/05-authentication-and-authorization/02-password-salt.svg)

*图 2　引入随机 Salt 的密码哈希机制*

Salt 的主要作用是避免相同密码产生相同的存储结果，并降低预计算哈希表等攻击方式的有效性。

Salt 不需要保密，可以与密码哈希结果一起存储。现代密码哈希库通常会自动生成 Salt，并将算法名称、参数、Salt 和哈希结果编码为一个字符串。

此外，还存在一种称为 Pepper 的机制。Pepper 是独立于数据库保存的秘密值，可以在数据库单独泄露时提供额外保护，但会增加密钥管理与轮换的复杂度，并非所有应用都必须采用。

### 3.5 常用密码哈希算法

适合密码存储的算法通常具有可调节的计算成本，部分算法还会主动增加内存消耗。

| 算法 | 特点 | 适用场景 |
|---|---|---|
| Argon2id | 可调节内存、计算次数及并行度 | 新建系统优先考虑 |
| scrypt | 内存密集型密码派生算法 | Argon2id 不可用时的选择 |
| bcrypt | 成熟的自适应密码哈希算法，存在输入长度限制 | 兼容已有系统 |
| PBKDF2 | 通过重复计算提高密码猜测成本 | 存在特定合规或兼容要求的系统 |
| MD5、SHA-1 | 计算速度快 | 不适合密码存储 |
| 单次 SHA-256 | 通用密码学哈希算法 | 不适合直接用于密码存储 |

Argon2id 是现代密码存储的推荐选择之一。它不仅增加计算成本，也增加内存使用成本，从而提高大规模密码猜测的难度。

OWASP 密码存储指南给出的 Argon2id 最低推荐配置之一为 19 MiB 内存、2 次迭代和 1 个并行度。实际系统应结合服务器资源、登录并发量和安全要求进行基准测试，不能机械地使用同一套参数。参见 [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)。

### 3.6 Python 中的密码哈希

在 Python + FastAPI 技术栈中，可以使用 `pwdlib` 及其 Argon2 支持实现密码哈希。

安装依赖：

```bash
pip install "pwdlib[argon2]"
```

基本使用方式如下。

```python
from pwdlib import PasswordHash

password_hash = PasswordHash.recommended()

# 注册时生成密码哈希
hashed_password = password_hash.hash("example-password")

# 登录时验证用户输入的密码
is_valid = password_hash.verify(
    "example-password",
    hashed_password,
)
```

`hash()` 用于生成密码哈希，`verify()` 用于验证原始密码是否与存储的密码哈希匹配。

实际开发中，应使用成熟密码库提供的验证函数，而不是自行解析哈希字符串或实现密码比较逻辑。随着硬件性能和安全要求变化，还可以在用户成功登录时，将旧算法或较低成本参数生成的哈希升级为新的配置。

FastAPI 官方教程也采用了 `pwdlib` 的推荐密码哈希接口。具体算法配置以实际安装的库版本为准。参见 [FastAPI 官方教程](https://fastapi.tiangolo.com/tutorial/security/oauth2-jwt/)。

### 3.7 用户注册与登录流程

用户注册和登录涉及两个不同的处理过程。

![图 3　用户注册与密码登录流程](assets/05-authentication-and-authorization/03-registration-login.svg)

*图 3　用户注册与密码登录流程*

在注册阶段，服务器验证账户信息、生成密码哈希，并将用户记录持久化到数据库。

在登录阶段，服务器查询账户、验证密码、检查账户是否启用，并根据系统要求完成其他认证步骤。只有全部检查通过后，才能建立登录会话或签发认证凭据。

对于不存在的账户和密码错误的账户，通常应该返回统一的错误信息，例如：

```json
{
  "detail": "Invalid credentials"
}
```

如果系统明确区分“账户不存在”和“密码错误”，外部请求者可能利用响应差异判断哪些账户已经注册，这称为用户枚举（User Enumeration）。

除统一错误内容外，还需要尽量避免处理时间出现明显差异。例如，对于不存在的账户，也可以执行一次针对预先生成的虚拟密码哈希的验证操作。

### 3.8 密码策略与账户安全

安全的密码认证系统不仅依赖哈希算法，还需要合理的账户安全策略。

| 安全机制 | 主要作用 |
|---|---|
| 密码长度要求 | 提高密码猜测难度 |
| 弱密码及泄露密码检查 | 避免使用已知的不安全密码 |
| 登录限流 | 限制短时间内的重复认证尝试 |
| 多因素认证 | 降低单一密码泄露造成的风险 |
| 邮箱验证 | 验证用户对邮箱的控制权 |
| 异常登录检测 | 识别可疑登录行为 |
| 安全密码重置 | 在用户遗忘密码时恢复账户 |
| 敏感操作重新认证 | 防止已经建立的会话被滥用于高风险操作 |

NIST SP 800-63B-4 对单因素密码认证规定了至少 15 个字符的长度要求；作为多因素认证组成部分的密码可以采用较低的最小长度，但不得少于 8 个字符。同时，不建议通过强制字符组合和无依据的周期性密码修改来替代更有效的密码安全策略。这些是该规范适用场景下的要求，并非所有网站统一的法律要求。参见 [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b/authenticators/)。

密码重置通常使用具有足够随机性、短期有效、只能使用一次的凭据。密码重置成功后，应根据安全策略撤销相关旧会话，并通知用户。

### 3.9 多因素认证与 Passkey

多因素认证（Multi-Factor Authentication，MFA）要求用户通过两种或更多不同类别的认证因素证明身份。

常见认证因素包括：

| 因素类别 | 含义 | 示例 |
|---|---|---|
| Something you know | 用户知道的信息 | 密码、PIN |
| Something you have | 用户持有的设备或凭据 | 安全密钥、验证器 |
| Something you are | 用户的生物特征 | 指纹、人脸 |

例如，密码加 TOTP 验证码是一种常见的双因素认证方案。

连续输入两个密码，通常仍然属于同一类认证因素，并不构成真正的多因素认证。

Passkey（通行密钥）则是一种基于 FIDO2/WebAuthn 公钥密码学机制的认证方式。注册时，认证器生成与相应服务关联的密钥凭据，服务器保存公钥；登录时，认证器使用私钥对认证挑战进行签名，服务器通过公钥验证结果。

与传统密码相比，Passkey 不需要向服务器提交可重复使用的密码秘密，并利用服务身份绑定等机制降低钓鱼攻击风险。具体的认证保证等级取决于认证器、用户验证方式和部署策略。

对于企业级应用，通常优先考虑由成熟的身份提供者统一支持 MFA、Passkey 和账户恢复，而不是自行实现完整的认证协议。

## 4. Cookie 与 Session 会话管理

### 4.1 HTTP 无状态与登录状态

假设用户依次发送三个 HTTP 请求。

```http
POST /auth/login
GET /users/me
GET /conversations
```

第一个请求用于登录，第二个请求用于获取当前用户的信息，第三个请求用于查询该用户的历史对话。

服务器不能仅根据请求顺序判断三个请求来自同一个用户，也不能将 TCP 连接直接作为可靠的用户身份标识。

因此，客户端必须在后续请求中提供能够证明或恢复认证状态的凭据。

Cookie + 服务端 Session 是最经典的解决方案之一。

### 4.2 Cookie、Session 与 Session ID

在典型的服务端 Session 架构中：

| 概念 | 作用 |
|---|---|
| Cookie | 浏览器保存和自动传递少量数据的机制 |
| Session | 服务端维护的用户登录会话状态 |
| Session ID | 用于标识和查找某个会话的随机凭据 |
| Session Store | 保存会话状态的存储组件 |

Session ID 通常是不包含业务含义的随机字符串。客户端持有 Session ID，服务器通过该 ID 查找对应的会话状态。

这种凭据也称为不透明令牌（Opaque Token），因为客户端无法直接从其内容得知用户身份、权限及有效期等业务信息。

### 4.3 Cookie + Session 的完整流程

![图 4　基于 Cookie 与服务端 Session 的登录及访问流程](assets/05-authentication-and-authorization/04-cookie-session-flow.svg)

*图 4　基于 Cookie 与服务端 Session 的登录及访问流程*

用户首次登录时，服务器验证用户凭据，并生成一个具有足够随机性的 Session ID，然后将该 ID 与用户身份等会话信息关联保存。

服务器通过 `Set-Cookie` 响应首部将 Session ID 交给浏览器。

```http
Set-Cookie: session_id=example_random_id; Path=/; HttpOnly; Secure; SameSite=Lax
```

在后续符合 Cookie 发送条件的请求中，浏览器会自动携带：

```http
Cookie: session_id=example_random_id
```

服务器根据 Session ID 查询会话存储，检查会话是否存在、是否过期、是否被撤销，并获取相应的用户身份。

最后，服务器根据该用户的权限决定是否执行请求。

以上 Session ID 仅为格式示例，实际应用不能使用固定、可预测的字符串作为会话凭据。

### 4.4 Session ID 的生成

Session ID 必须具有足够的随机性和不可预测性。

不应该采用以下信息直接生成会话 ID：

- 用户 ID 或用户名。
- 当前时间戳。
- 简单自增数字。
- 普通伪随机数生成器产生的可预测序列。

Python 标准库中的 `secrets` 模块适合生成安全随机凭据。

```python
import secrets

session_id = secrets.token_urlsafe(32)
```

这里使用了 32 字节随机数据，并将其编码为适合 URL 等场景使用的字符串。

Session ID 本身属于敏感认证凭据。如果第三方获得一个仍然有效的 Session ID，就可能冒用对应的登录会话。

因此，不应将完整 Session ID 写入普通应用日志、分析系统或错误响应中。必要时还可以在服务端保存 Session ID 的摘要，而不是直接保存原始凭据。

### 4.5 Session 中应该保存什么

服务端 Session 可以保存与当前登录会话相关的信息。

例如：

```json
{
  "user_id": "user_1001",
  "created_at": 1800000000,
  "last_active_at": 1800000300,
  "absolute_expires_at": 1800028800,
  "auth_level": "mfa"
}
```

典型会话信息包括用户 ID、创建时间、最后活动时间、绝对过期时间以及当前认证等级。

不应该在 Session 中长期保存原始密码，也不适合将大量业务数据和完整用户资料放入会话中。

权限信息可以作为缓存保存，但需要考虑角色变更、账户禁用和权限撤销之后的状态更新问题。

例如，如果用户被管理员移除了某项权限，而服务器仍然无限期信任 Session 中旧的权限数据，就可能造成授权失效。

### 4.6 Session 的存储方式

| 存储方式 | 优点 | 局限 |
|---|---|---|
| 后端进程内存 | 实现简单，访问开销小 | 重启丢失，多进程之间不共享 |
| 本地文件 | 无需独立数据库服务 | 多实例共享和并发管理较困难 |
| PostgreSQL | 持久化能力强，支持事务和查询 | 高频读取与更新可能增加数据库负载 |
| Redis | 支持共享会话、TTL 和快速访问 | 引入额外基础设施及可用性问题 |
| 客户端签名 Cookie | 无需独立的服务端会话记录 | 容量、撤销及信息可见性存在限制 |

对于采用多个 FastAPI Worker 或多个后端实例的系统，将 Session 保存在单个进程内存中通常是不合适的。

请求可能被负载均衡器分配给不同后端实例，而这些实例并不共享普通 Python 内存。

### 4.7 基于 Redis 的共享 Session

Redis 可以作为后端实例共享的会话存储。

![图 5　多个 FastAPI 实例共享 Redis 登录会话](assets/05-authentication-and-authorization/05-shared-redis-session.svg)

*图 5　多个 FastAPI 实例共享 Redis 登录会话*

Redis 中的会话记录可以采用以下逻辑结构。

```text
session:<session_id> → 会话状态
```

例如：

```text
Key:
session:example_random_id

Value:
{
    "user_id": "user_1001",
    "created_at": 1800000000,
    "absolute_expires_at": 1800028800
}

TTL:
1800 seconds
```

在这种架构下，无论用户请求被分配到哪个 FastAPI 实例，都可以通过 Redis 查询到同一个登录会话。

Redis 的 TTL、淘汰策略、持久化和原子操作机制见 DB-03 [Redis 与缓存](../03-data/03-redis.md)。

需要特别注意，Session Store 与普通查询缓存具有不同的业务语义。普通缓存丢失后通常可以重新查询数据库，而唯一的会话状态丢失可能直接导致用户退出登录。

因此，应根据可用性要求选择适当的 Redis 容量、淘汰策略、持久化和故障恢复方案。

### 4.8 Cookie 的安全属性

对于登录凭据，Cookie 的安全配置直接影响会话安全。

| 属性 | 在认证系统中的作用 |
|---|---|
| `HttpOnly` | 防止普通网页 JavaScript 直接读取 Cookie |
| `Secure` | 限制 Cookie 通过安全连接发送 |
| `SameSite` | 控制跨站请求中 Cookie 的发送行为 |
| `Domain` | 限制 Cookie 的适用域名范围 |
| `Path` | 限制 Cookie 的发送路径 |
| `Max-Age` | 控制浏览器保存 Cookie 的有效时长 |
| `Expires` | 指定 Cookie 的过期时间 |

对于仅由当前站点使用的登录 Cookie，通常可以采用不设置 `Domain`、启用 `HttpOnly` 和 `Secure`，并根据业务选择 `SameSite=Lax` 或 `SameSite=Strict` 的方式。

还可以使用 `__Host-` Cookie 名称前缀，例如：

```http
Set-Cookie: __Host-session_id=example_random_id; Path=/; Secure; HttpOnly; SameSite=Lax
```

支持该前缀的浏览器要求 Cookie 设置 `Secure`、使用 `Path=/` 且不包含 `Domain`，从而进一步约束 Cookie 的作用范围。

但是，`HttpOnly` 并不能阻止恶意脚本在页面环境中发起已经携带 Cookie 的请求，`SameSite` 也不能替代所有 CSRF 防御措施。

Cookie 的有效期同样不能代替服务端会话有效期。即使浏览器仍然保存 Cookie，服务器也必须拒绝已经过期或撤销的 Session。

### 4.9 Session 生命周期

会话管理并不是简单地在登录时创建一个 Session ID，而是需要管理完整的生命周期。

![图 6　服务端登录会话的生命周期](assets/05-authentication-and-authorization/06-session-lifecycle.svg)

*图 6　服务端登录会话的生命周期*

会话有效期通常包含两种不同的限制。

**空闲超时（Idle Timeout）**

如果用户在指定时间内没有发生符合条件的活动，则会话失效。

例如，系统规定连续 30 分钟无活动后退出登录。

**绝对超时（Absolute Timeout）**

无论用户是否一直保持活跃，会话从创建开始经过指定时间后都必须失效。

例如，系统规定一次登录最多维持 8 小时。

假设某个用户上午 9 点登录，会话空闲超时为 30 分钟，绝对超时为 8 小时。

![图 7　持续活动不能突破 Session 的绝对有效期](assets/05-authentication-and-authorization/07-session-absolute-expiry.svg)

*图 7　持续活动不能突破 Session 的绝对有效期*

在 Redis 中，可以通过刷新 TTL 实现空闲超时，同时在会话数据中保存绝对过期时间。

实际有效期可以表示为：

$$
T_{\text{expire}}=
\min(T_{\text{last}}+T_{\text{idle}},
T_{\text{created}}+T_{\text{absolute}})
$$

这意味着会话续期不能突破绝对有效期。

上述时间参数只是教学示例，实际值需要根据应用风险、认证等级及用户体验确定。参见 [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)。

### 4.10 Session 的更新与撤销

在用户登录成功或者权限等级发生显著变化后，服务器通常应重新生成 Session ID，并使旧的 Session ID 失效。

这一机制有助于防止会话固定（Session Fixation）问题，即外部请求者利用预先确定的会话标识冒用之后建立的认证状态。

用户退出登录时，后端需要撤销对应的服务端 Session，同时通知浏览器清除 Cookie。

仅仅删除浏览器中的 Cookie 并不充分。如果服务端会话记录仍然有效，那么已经泄露的旧 Session ID 仍有可能被使用。

此外，用户修改密码、账户被禁用、设备被移除或者系统检测到安全事件时，也可能需要撤销部分或全部登录会话。

### 4.11 服务端 Session 与客户端 Session

并不是所有名为 Session 的框架实现都会将会话信息保存在服务器中。

部分框架会将会话数据序列化后直接保存在签名 Cookie 中。服务器可以验证其签名，以判断数据是否被修改，但签名本身并不会隐藏 Cookie 中的数据。

因此，需要区分：

| 方案 | 会话数据位置 | 撤销特点 |
|---|---|---|
| 服务端 Session | Redis、数据库等服务端存储 | 可以删除或撤销指定会话 |
| 签名 Cookie Session | 客户端 Cookie | 单独撤销通常需要额外状态机制 |

在 FastAPI 所基于的 Starlette 框架中，`SessionMiddleware` 提供的是签名 Cookie 会话机制，并不是自动使用 Redis 的服务端 Session。

选择框架组件时，应确认其实际存储方式、是否提供机密性保护、是否支持单独会话撤销，而不是仅根据组件名称判断。

## 5. Token 与 JWT

### 5.1 什么是 Token

Token（令牌）是系统签发的一种凭据，用于表达访问权限、认证状态或其他特定声明。

在 Web API 中，客户端可以通过 Token 证明自己具有访问指定资源的资格。

最常见的传输方式之一是 HTTP Bearer 认证。

```http
Authorization: Bearer example_access_token
```

Bearer 的核心含义是：通常只要持有该有效令牌，就可以按照令牌授予的权限访问资源，而不需要额外证明对某个私钥的持有权。

因此，Bearer Token 必须像密码或 Session ID 一样受到保护。

Bearer Token 可以采用两种常见形式。

| Token 形式 | 特点 |
|---|---|
| Opaque Token | 不透明随机字符串，通常需要查询服务端状态或执行令牌内省 |
| JWT | 具有标准化结构，可以携带声明并通过密码学机制验证 |

Bearer 是一种凭据使用方式，而 JWT 是一种令牌数据格式，二者不能等同。

### 5.2 什么是 JWT

JWT（JSON Web Token）是一种用于传递声明（Claims）的标准化令牌格式，由 RFC 7519 定义。

在 Web API 认证中，最常见的是经过签名或消息认证码保护的 JWT。

一个常见的签名 JWT 由三个部分组成：

```text
Header.Payload.Signature
```

![图 8　常见签名 JWT 的三部分结构](assets/05-authentication-and-authorization/08-jwt-structure.svg)

*图 8　常见签名 JWT 的三部分结构*

三个部分通常采用 Base64URL 编码，并通过英文句点连接。

需要注意，这是 JWT 采用紧凑 JWS（JSON Web Signature）表示时的典型结构。JWT 还可以使用 JWE（JSON Web Encryption）进行加密，其紧凑格式并不是上述三个部分。本篇主要讨论 Web API 中常见的签名 JWT。

### 5.3 JWT Header

Header 用于描述令牌所使用的密码学算法等元数据。

例如：

```json
{
  "alg": "HS256",
  "typ": "JWT"
}
```

常见字段包括：

| 字段 | 含义 |
|---|---|
| `alg` | 使用的签名或消息认证算法 |
| `typ` | 令牌类型标识 |
| `kid` | 用于选择验证密钥的密钥标识 |

需要注意，Header 来自外部令牌，验证前不能被直接信任。

验证端必须根据自身的可信配置确定允许的算法，而不能仅凭客户端提供的 `alg` 字段决定如何验证令牌。

### 5.4 JWT Payload 与 Claims

Payload 保存令牌携带的声明。

例如：

```json
{
  "sub": "user_1001",
  "iss": "https://auth.example.com",
  "aud": "knowledge-api",
  "iat": 1800000000,
  "exp": 1800000900,
  "jti": "token_001",
  "scope": "documents:read"
}
```

RFC 7519 定义了一组常见的注册声明。

| Claim | 英文含义 | 作用 |
|---|---|---|
| `iss` | Issuer | 令牌签发者 |
| `sub` | Subject | 令牌关联的主体 |
| `aud` | Audience | 令牌预期使用的接收方 |
| `exp` | Expiration Time | 令牌过期时间 |
| `nbf` | Not Before | 令牌最早可使用时间 |
| `iat` | Issued At | 令牌签发时间 |
| `jti` | JWT ID | 令牌的唯一标识 |

应用还可以根据自己的需求定义其他声明，例如 `scope`、`tenant_id` 或 `token_use`。

但 JWT 标准并不要求每一个 JWT 都必须包含上述所有注册声明，也不规定所有应用必须采用同一套权限字段。

具体哪些声明必须存在、如何验证，以及它们的业务含义，应由令牌的使用规范和应用安全策略决定。

### 5.5 JWT Signature 的工作原理

以 HS256 为例，JWT 的消息认证码可以抽象表示为：

$$
m=\operatorname{Base64URL}(H)
\mathbin{\Vert}\texttt{.}\mathbin{\Vert}
\operatorname{Base64URL}(P)
$$

$$
\sigma=\operatorname{HMAC\text{-}SHA256}(K,m)
$$

其中：

- $H$ 表示序列化后的 Header。
- $P$ 表示序列化后的 Payload。
- $K$ 表示服务端持有的秘密密钥。
- $\Vert$ 表示字符串连接。
- $\sigma$ 表示计算得到的消息认证码。

最终令牌为：

$$
JWT=m\mathbin{\Vert}\texttt{.}\mathbin{\Vert}
\operatorname{Base64URL}(\sigma)
$$

服务器收到令牌后，根据配置的算法和密钥重新计算或验证其密码学保护结果。

如果 Payload 被修改，而请求者无法生成正确的新签名或消息认证码，服务器就能够检测到这种修改。

![图 9　JWT 的完整性验证机制](assets/05-authentication-and-authorization/09-jwt-integrity.svg)

*图 9　JWT 的完整性验证机制*

**JWT 签名的主要作用是保护声明的完整性和验证其可信来源，而不是隐藏声明内容。**

因此，不应该在普通签名 JWT 中保存密码、数据库密钥、模型 API Key 或其他需要保密的数据。

### 5.6 对称与非对称签名算法

JWT 常用的密码学算法可以分为基于共享密钥的消息认证算法和基于公私钥的数字签名算法。

| 算法 | 密钥机制 | 常见特点 |
|---|---|---|
| HS256 | 共享秘密密钥 | 签发与验证使用相同密钥 |
| RS256 | RSA 公私钥 | 私钥签发，公钥验证 |
| ES256 | 椭圆曲线公私钥 | 私钥签发，公钥验证，签名较紧凑 |

![图 10　共享密钥与非对称密钥的 JWT 签发验证方式](assets/05-authentication-and-authorization/10-jwt-signing-algorithms.svg)

*图 10　共享密钥与非对称密钥的 JWT 签发验证方式*

在单体应用中，如果认证和令牌验证均由同一个受信任服务负责，HS256 可以是一种合理选择，但必须使用具有足够熵的随机密钥。

在多服务架构中，认证服务可以使用私钥签发 JWT，而其他业务服务仅持有公钥进行验证。这种方式能够减少秘密签发密钥的分发范围。

公钥可以通过受信任的 JWKS（JSON Web Key Set）端点发布。服务在验证令牌时，根据受信任的签发者配置和 `kid` 等信息选择对应公钥。

密钥轮换时，需要处理新旧验证密钥之间的过渡关系。对于正常轮换，通常应考虑尚未过期的旧令牌；如果密钥已经泄露，则可能需要立即停止信任旧密钥，即使这会使部分合法令牌提前失效。

### 5.7 JWT 的完整验证过程

JWT 验证不能仅检查签名是否正确。

完整的验证通常包括以下内容。

| 验证项目 | 目的 |
|---|---|
| 格式与结构 | 拒绝无法正确解析的令牌 |
| 允许的算法 | 防止接受不符合预期的验证算法 |
| 签名或消息认证码 | 验证令牌完整性与可信来源 |
| `exp` | 拒绝过期令牌 |
| `nbf` | 拒绝尚未生效的令牌 |
| `iss` | 确认签发者可信 |
| `aud` | 确认令牌适用于当前服务 |
| `sub` | 确认主体标识符合应用要求 |
| 令牌用途 | 防止混用不同类型的 JWT |
| 撤销与账户状态 | 根据业务要求确认认证状态仍然有效 |

最后，业务服务还必须执行权限检查。

例如，某个 JWT 是由合法认证服务签发的，签名也完全正确，但它原本是签发给另一个 API 的令牌。如果当前服务不检查 `aud`，就可能错误接受其他服务的凭据。

RFC 8725 对 JWT 的算法验证、签发者验证、受众验证和不同令牌类型之间的隔离给出了专门的安全建议。参见 [RFC 8725](https://www.rfc-editor.org/rfc/rfc8725)。

### 5.8 Python 中 JWT 的签发与验证

Python 中可以使用 `PyJWT` 处理 JWT。

安装依赖：

```bash
pip install PyJWT
```

以下是使用 HS256 的最小机制示例。

```python
import os
from datetime import datetime, timedelta, timezone

import jwt

ALGORITHM = "HS256"

ISSUER = "https://auth.example.com"
AUDIENCE = "knowledge-api"

SECRET_KEY = bytes.fromhex(os.environ["JWT_SECRET_HEX"])

if len(SECRET_KEY) < 32:
    raise RuntimeError("JWT signing key is too short")


def create_access_token(user_id: str) -> str:
    now = datetime.now(timezone.utc)

    payload = {
        "sub": user_id,
        "iss": ISSUER,
        "aud": AUDIENCE,
        "iat": now,
        "exp": now + timedelta(minutes=15),
        "token_use": "access",
    }

    return jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM,
    )
```

这里的 `JWT_SECRET_HEX` 应由安全的随机数生成器产生，并通过适当的秘密配置机制注入，而不是硬编码在源代码中。长度检查只能确保字节数符合示例要求，不能证明密钥具有足够随机性。

验证过程如下。

```python
def verify_access_token(token: str) -> dict:
    payload = jwt.decode(
        token,
        SECRET_KEY,
        algorithms=[ALGORITHM],
        issuer=ISSUER,
        audience=AUDIENCE,
        options={
            "require": [
                "sub",
                "iss",
                "aud",
                "iat",
                "exp",
                "token_use",
            ]
        },
    )

    if payload["token_use"] != "access":
        raise jwt.InvalidTokenError("Invalid token purpose")

    if not isinstance(payload["sub"], str) or not payload["sub"]:
        raise jwt.InvalidTokenError("Invalid subject")

    return payload
```

在这个示例中，`jwt.decode()` 不仅负责解析令牌，也按照显式配置验证签名、签发者、受众和时间相关声明。

其中 `require` 用于要求指定声明必须存在，`token_use` 则是该示例自定义的令牌用途字段。

需要强调，解码 JWT 与验证 JWT 是不同的操作。关闭签名验证后读取 Payload，只能用于不可信数据分析等有限用途，绝不能将其作为登录身份或授权决策的依据。

上述代码采用 PyJWT 2.x 的接口，主要展示签发与验证机制，尚未包含完整的密钥轮换、账户状态检查和令牌撤销逻辑。参见 [PyJWT API Reference](https://pyjwt.readthedocs.io/en/stable/api.html)。

### 5.9 JWT 为什么适合分布式服务

在典型的服务端 Session 架构中，每次请求通常需要访问共享会话存储，才能恢复用户认证状态。

对于自包含的签名 JWT，如果业务服务具有可信验证密钥和必要的配置，就可以在本地完成令牌的密码学验证和声明检查。

![图 11　分布式服务中的 JWT 本地验证机制](assets/05-authentication-and-authorization/11-distributed-jwt.svg)

*图 11　分布式服务中的 JWT 本地验证机制*

这种方式能够减少每次请求对集中式认证服务或会话存储的依赖。

但 JWT 并不意味着整个系统不再需要任何状态。

用户账户、角色权限、刷新令牌、注销记录、密钥管理以及高风险访问的实时授权信息，仍然可能需要保存在数据库或 Redis 中。

因此，更准确的说法是：**JWT 可以支持无状态的令牌验证，而不是保证整个认证授权系统完全无状态。**

## 6. Access Token 与 Refresh Token

### 6.1 为什么需要两种 Token

如果 Access Token 的有效期很长，那么令牌泄露后，风险可能持续较长时间。

如果 Access Token 的有效期很短，用户又需要频繁登录，使用体验就会受到影响。

为了平衡这两个问题，许多系统将访问资源的凭据与更新登录状态的凭据分开管理。

| 对比维度 | Access Token | Refresh Token |
|---|---|---|
| 中文名称 | 访问令牌 | 刷新令牌 |
| 主要用途 | 访问业务 API | 获取新的 Access Token |
| 接收方 | Resource Server | Authorization Server 的令牌端点 |
| 使用频率 | 较高 | 较低 |
| 有效期 | 通常较短 | 通常较长 |
| 格式 | JWT 或不透明令牌 | JWT 或不透明令牌 |
| 撤销需求 | 取决于业务风险 | 通常需要严格管理 |

Access Token 和 Refresh Token 的区别首先在于用途，而不是数据格式。

两者都可以使用 JWT，也可以使用随机字符串。实践中，一种常见设计是使用短期 JWT 作为 Access Token，并使用服务端管理的不透明 Refresh Token。

### 6.2 双 Token 的工作流程

![图 12　Access Token 与 Refresh Token 的协同流程（采用刷新令牌轮换）](assets/05-authentication-and-authorization/12-access-refresh-flow.svg)

*图 12　Access Token 与 Refresh Token 的协同流程（采用刷新令牌轮换）*

用户首次完成登录或相应的授权流程后，认证服务签发 Access Token 和 Refresh Token。

客户端使用 Access Token 访问业务 API。当 Access Token 过期时，可以通过 Refresh Token 向认证服务申请新的 Access Token。

如果 Refresh Token 仍然有效，认证服务就可以签发新的访问令牌，而不要求用户重新输入密码。

如果 Refresh Token 已经失效、被撤销或者超过登录状态的允许期限，则用户需要重新认证或重新获取授权。

刷新通常不应扩大原先授予的权限范围，也不应绕过账户禁用、授权撤销等检查。

### 6.3 Token 有效期设计

以下是一组用于理解机制的示例配置。

| 凭据 | 示例有效期 |
|---|---|
| Access Token | 15 分钟 |
| Refresh Token | 7 天 |
| 密码重置令牌 | 15 分钟 |
| 邮箱验证令牌 | 30 分钟 |

这些数值并非统一标准。

Access Token 有效期越短，泄露后的潜在使用窗口通常越小，但刷新频率会增加。

Refresh Token 有效期越长，用户维持登录状态的时间可能越长，但也意味着需要更严格的存储、撤销和风险检测机制。

有效期设计需要综合考虑应用敏感程度、设备可信度、用户体验和认证基础设施的可用性。

### 6.4 Refresh Token Rotation

刷新令牌轮换（Refresh Token Rotation）是指客户端每次使用 Refresh Token 获取新 Access Token 时，认证服务同时签发一个新的 Refresh Token，并使原来的 Refresh Token 失效。

![图 13　刷新令牌轮换及重复使用检测](assets/05-authentication-and-authorization/13-refresh-token-rotation.svg)

*图 13　刷新令牌轮换及重复使用检测*

轮换机制不仅限制旧 Refresh Token 的重复使用，也为检测可能的令牌泄露提供了依据。

例如，一个已经使用并失效的 Refresh Token 再次出现，可能意味着该令牌曾经被复制。

认证服务可以根据令牌之间的关联关系撤销当前仍然有效的刷新令牌，并要求用户重新认证。

RFC 9700 对公共 OAuth 客户端要求采用发送方约束的 Refresh Token 或刷新令牌轮换等重放检测机制。参见 [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700)。

刷新令牌轮换还涉及并发问题。

例如，两个浏览器标签页同时发现 Access Token 过期，并同时使用同一个 Refresh Token 刷新。第一个请求成功后，第二个请求可能被视为旧令牌的重复使用。

因此，客户端通常需要进行刷新请求合并，服务端则需要通过数据库事务或 Redis 原子操作保证轮换过程的一致性。

### 6.5 Refresh Token 的存储

Refresh Token 属于长期认证凭据，通常比短期 Access Token 更需要保护。

服务端可以为每个刷新令牌保存以下状态。

| 字段 | 含义 |
|---|---|
| `token_hash` | 刷新令牌摘要 |
| `user_id` | 所属用户 |
| `session_id` | 所属登录会话 |
| `family_id` | 刷新令牌关联系列 |
| `issued_at` | 签发时间 |
| `expires_at` | 过期时间 |
| `used_at` | 被使用的时间 |
| `revoked_at` | 被撤销的时间 |

由于不透明 Refresh Token 通常由高熵随机数据生成，而不是由人类选择的低熵密码，因此可以使用适当的密码学摘要机制保存验证信息，不必照搬用户密码的高成本哈希策略。

Refresh Token 不应该被发送给普通业务 API，也不应该出现在 URL、常规日志或模型输入中。

### 6.6 JWT 如何实现退出登录

JWT 常见的一个工程难题是主动失效。

假设某个 Access Token 的有效期为 15 分钟。如果用户登录 1 分钟后退出系统，而业务服务仅检查 JWT 签名和过期时间，那么该令牌在剩余的 14 分钟内仍然可能有效。

常见解决方案包括：

| 方案 | 原理 | 特点 |
|---|---|---|
| 短期 Access Token | 等待旧令牌自然过期 | 简单，但存在剩余有效窗口 |
| 撤销 Refresh Token | 阻止获取新的 Access Token | 不能自动撤销已签发的访问令牌 |
| JWT 撤销列表 | 保存已撤销的 `jti` 等标识 | 支持指定令牌失效，需要状态查询 |
| 会话状态检查 | JWT 关联服务端登录会话 | 便于撤销整个会话 |
| 用户认证版本号 | 比较令牌与当前用户认证版本 | 适合批量使旧凭据失效 |

JWT 撤销列表有时称为 Denylist。

例如，可以在 Redis 中保存已撤销的 JWT ID，并设置与该令牌剩余有效期相匹配的 TTL。业务服务验证 JWT 后，再检查对应标识是否已经撤销。

这种方式能够增强主动撤销能力，但也重新引入了服务端状态查询。

选择 JWT 时必须明确系统对退出登录的要求：是允许短期剩余有效窗口，还是要求所有关联凭据立即失效。

## 7. Cookie、Session 与 JWT 的关系及选型

### 7.1 三者解决的是不同层次的问题

很多初学者容易将 Cookie、Session 和 JWT 理解为三种彼此竞争的登录方案。

实际上，它们属于不同的技术层次。

![图 14　会话管理、凭据格式与凭据传输的不同层次](assets/05-authentication-and-authorization/14-credential-layers.svg)

*图 14　会话管理、凭据格式与凭据传输的不同层次*

Cookie 主要解决浏览器如何保存和传输数据的问题。

Session 主要解决应用如何建立和管理认证状态的问题。

JWT 主要解决如何以标准化格式表达和验证声明的问题。

因此，以下组合都可能存在：

| 组合 | 工作方式 |
|---|---|
| Cookie + 服务端 Session | Cookie 保存随机 Session ID |
| Authorization + Opaque Token | 请求首部携带随机访问令牌 |
| Authorization + JWT | 请求首部携带签名 JWT |
| Cookie + JWT | 浏览器通过 Cookie 传递 JWT |
| JWT + Redis | 本地验证 JWT，同时查询撤销或会话状态 |

JWT 可以被放入 Cookie，随机 Session ID 也可以通过请求首部传递。具体设计不应受到概念名称的限制。

### 7.2 服务端 Session 与 JWT 的对比

以下对比以典型的服务端 Session ID 和自包含签名 JWT 为对象。

| 对比维度 | 服务端 Session | 自包含 JWT |
|---|---|---|
| 主要认证状态 | 服务端存储 | 令牌自身携带声明 |
| 每次认证验证 | 通常查询会话存储 | 可以本地验证 |
| 凭据体积 | 通常较小 | 通常较大 |
| 横向扩展 | 依赖共享会话存储 | 可通过共享可信验证配置扩展 |
| 主动撤销 | 相对直接 | 通常需要额外机制 |
| 权限实时更新 | 较容易结合服务端状态 | 令牌中的声明可能滞后 |
| 凭据信息可见性 | Session ID 通常不包含业务信息 | 签名 JWT 的 Payload 通常可读 |
| 基础设施依赖 | 会话存储 | 签发与密钥管理，可能仍需状态存储 |
| 典型场景 | 浏览器业务应用 | 多客户端 API、分布式服务 |

服务端 Session 并不意味着无法横向扩展。使用 Redis 等共享会话存储，同样可以支持多个后端实例。

JWT 也不意味着一定拥有更好的性能。实际性能取决于密码学验证成本、网络访问成本、凭据大小、权限检查方式以及系统架构。

### 7.3 浏览器应该如何存储 Token

对于 React 等浏览器前端应用，常见的凭据存储方式包括：

| 存储方式 | 生命周期 | JavaScript 能否读取 | 自动随请求发送 |
|---|---|---|---|
| `localStorage` | 通常长期保留 | 可以 | 否 |
| `sessionStorage` | 通常与标签页会话相关 | 可以 | 否 |
| JavaScript 内存 | 页面运行期间 | 页面代码可以访问 | 否 |
| `HttpOnly` Cookie | 由 Cookie 配置决定 | 普通网页脚本不能直接读取 | 符合条件时自动发送 |

`localStorage` 和 `sessionStorage` 中的令牌可能被运行在相应页面环境中的恶意脚本读取。

将 Token 放入 JavaScript 内存可以减少持久化暴露，但不能完全防止恶意脚本在页面运行时读取或滥用凭据，而且刷新页面后通常需要重新恢复认证状态。

`HttpOnly` Cookie 能够限制脚本直接读取认证凭据，但由于浏览器可能自动携带 Cookie，系统还需要处理 CSRF 等安全问题。

因此，并不存在只通过选择某一种浏览器存储方式就能完全解决认证安全问题的方案。

### 7.4 BFF 认证架构

BFF（Backend for Frontend）是面向特定前端应用提供接口与服务适配的后端层。

在认证场景中，可以让 BFF 负责保存和管理 OAuth Access Token、Refresh Token，而浏览器只持有与 BFF 关联的登录 Session Cookie。

![图 15　基于 BFF 的浏览器认证架构](assets/05-authentication-and-authorization/15-bff-authentication.svg)

*图 15　基于 BFF 的浏览器认证架构*

这种架构可以减少 OAuth Token 直接暴露在浏览器 JavaScript 环境中的机会，并将令牌刷新、外部身份服务集成和部分安全策略集中到后端。

但 BFF 仍然需要管理会话安全、CSRF 防护、后端 Token 存储以及代理接口的权限边界。

对于规模较小的应用，不一定需要单独部署 BFF 服务，可以由已有的 FastAPI 后端承担相应职责。

## 8. OAuth 2.0 授权框架

### 8.1 OAuth 2.0 解决什么问题

假设用户希望一个 AI 助手应用读取自己保存在另一个云存储平台中的文档。

一种不合理的方案是，要求用户直接将云存储平台的用户名和密码交给 AI 助手应用。

这样不仅会暴露用户的完整账户凭据，也无法方便地限制 AI 助手的访问范围。

更合理的方式是，由用户在云存储平台的可信授权页面批准特定权限，然后平台向 AI 助手应用签发受限的访问令牌。

AI 助手可以使用这个令牌读取获准访问的文档，而不需要知道用户在云存储平台中的原始密码。

OAuth 2.0 正是为这类委托授权问题设计的标准框架。参见 [RFC 6749](https://www.rfc-editor.org/rfc/rfc6749)。

### 8.2 OAuth 2.0 的四种角色

| 角色 | 英文名称 | 含义 |
|---|---|---|
| 资源所有者 | Resource Owner | 有权授权访问资源的主体 |
| 客户端 | Client | 希望获得资源访问权限的应用 |
| 授权服务器 | Authorization Server | 负责处理授权和签发令牌 |
| 资源服务器 | Resource Server | 保存受保护资源并提供 API |

![图 16　OAuth 2.0 的四种逻辑角色](assets/05-authentication-and-authorization/16-oauth-roles.svg)

*图 16　OAuth 2.0 的四种逻辑角色*

在实际部署中，授权服务器和资源服务器可以由同一个系统承担，也可以是完全独立的服务。

OAuth 定义的是不同角色之间的协议关系，并不强制规定必须部署多少个物理服务器。

### 8.3 Client ID 与 Client Secret

客户端在接入 OAuth 授权服务器时，通常需要进行注册。

| 配置项 | 含义 |
|---|---|
| Client ID | 客户端应用的公开标识 |
| Client Secret | 机密客户端用于认证自身的秘密凭据 |
| Redirect URI | 授权服务器完成相关操作后返回客户端的地址 |
| Scope | 客户端请求的授权范围 |

OAuth 将客户端区分为公共客户端（Public Client）和机密客户端（Confidential Client）。

浏览器中的 SPA 前端以及一般的原生移动应用无法可靠地保存由所有应用实例共享的 Client Secret，因此通常属于公共客户端。

运行在受控服务器环境中的 Web 后端，能够通过适当的秘密管理机制保护客户端凭据，因此可以作为机密客户端。

**Client ID 不是秘密，Client Secret 不能放在 React 前端代码或公开构建产物中。**

### 8.4 OAuth 2.0 Scope

Scope（授权范围）用于描述客户端请求或获得的资源访问权限。

例如：

```text
documents:read
documents:write
conversations:read
```

用户或授权策略可以允许客户端读取文档，但拒绝修改文档。

资源服务器收到 Access Token 后，需要检查令牌实际获得的 Scope 是否满足当前 API 的要求。

不过，Scope 只是访问权限的一个维度。

如果客户端获得 `documents:read`，也不能据此推断它有权读取所有用户、所有组织以及所有租户的全部文档。资源服务器仍然需要根据用户身份、资源归属和业务策略进一步判断。

### 8.5 OAuth 2.0 授权方式

| 授权方式 | 基本用途 | 当前设计建议 |
|---|---|---|
| Authorization Code | 用户参与的应用授权 | 主要推荐方案，结合 PKCE |
| Client Credentials | 应用或服务以自身身份获取令牌 | 适合机器到机器访问 |
| Device Authorization | 输入能力受限设备的用户授权 | 按设备场景选用 |
| Implicit | 直接通过授权响应返回访问令牌 | 新系统通常避免 |
| Resource Owner Password Credentials | 客户端直接提交用户密码获取令牌 | RFC 9700 明确禁止采用 |

学习 OAuth 2.0 时，不应仅根据早期 RFC 中列出的授权方式判断现代应用的推荐实践。

RFC 6749 定义了 OAuth 2.0 的基础框架，而 2025 年发布的 RFC 9700 更新了相关安全实践，对部分历史授权方式给出了明确限制。参见 [RFC 6749](https://www.rfc-editor.org/rfc/rfc6749) 和 [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700)。

### 8.6 Authorization Code 授权码流程

授权码模式（Authorization Code Grant）是现代 OAuth 应用中最重要的授权方式之一。

它的基本思想是：客户端先通过浏览器获得一个短期、一次性的授权码，然后再向授权服务器的 Token Endpoint 使用授权码换取令牌。

![图 17　Authorization Code + PKCE 的典型交互流程](assets/05-authentication-and-authorization/17-authorization-code-pkce.svg)

*图 17　Authorization Code + PKCE 的典型交互流程*

客户端首先生成本次授权事务所需的参数，并将浏览器重定向到授权服务器。

用户在授权服务器中完成登录及必要的授权确认后，授权服务器通过预先注册的 Redirect URI 将授权码返回客户端。

客户端验证回调与当前授权事务之间的关联，再向 Token Endpoint 提交授权码及相应验证信息。对于机密客户端，还需要按照约定完成客户端认证。

授权服务器完成检查后签发 Access Token，并可能根据授权策略签发 Refresh Token。

通过上述流程，Access Token 不需要直接出现在浏览器前端的授权回调 URL 中。

### 8.7 PKCE

PKCE（Proof Key for Code Exchange）是一种用于保护授权码交换过程的机制。

在发起授权请求前，客户端生成高熵随机字符串 `code_verifier`，然后根据它计算 `code_challenge`。

采用推荐的 S256 方法时：

$$
\text{challenge}=
\operatorname{Base64URL}
\left(
\operatorname{SHA256}(\text{verifier})
\right)
$$

这里 Base64URL 编码不包含尾部填充字符。

![图 18　PKCE 的授权码绑定机制](assets/05-authentication-and-authorization/18-pkce-binding.svg)

*图 18　PKCE 的授权码绑定机制*

授权请求发送 `code_challenge`，客户端暂时保留原始 `code_verifier`。

交换授权码时，客户端提交原始 `code_verifier`。授权服务器重新计算 Challenge，并检查是否与最初授权事务中的 Challenge 相匹配。

这样，仅获得授权码而不知道对应 Verifier 的请求者，就无法正常完成该授权码的交换。

RFC 9700 要求公共客户端采用 PKCE，并建议机密客户端也采用 PKCE。参见 [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700)。

### 8.8 State、Redirect URI 与授权事务

OAuth 授权过程跨越多个 HTTP 请求及浏览器重定向，因此需要防止授权响应与错误的客户端会话发生关联。

`state` 是客户端用于关联授权请求和授权响应的常见参数，也用于防止相关的 CSRF 风险。

通常，客户端在发起授权时生成随机 State 并保存其关联状态，在授权回调中验证返回的 State 是否匹配。

此外，Redirect URI 应当预先注册并进行严格匹配，避免授权码被发送到非预期的地址。

| 机制 | 主要解决的问题 |
|---|---|
| `state` | 授权请求与响应的关联 |
| PKCE | 授权码与发起授权的客户端实例之间的绑定 |
| Redirect URI 校验 | 限制授权响应的返回地址 |
| 客户端认证 | 验证机密客户端的身份 |

这些机制具有不同的安全职责，不能简单地相互替代。

### 8.9 Client Credentials

客户端凭据模式（Client Credentials Grant）通常用于服务间访问。

例如，一个后台文档处理服务需要访问另一个服务提供的内部 API，但整个过程并没有自然人参与登录。

此时，后台服务可以使用自己的客户端身份向授权服务器申请访问令牌。

![图 19　基于 Client Credentials 的服务间访问](assets/05-authentication-and-authorization/19-client-credentials.svg)

*图 19　基于 Client Credentials 的服务间访问*

与用户委托授权不同，Client Credentials 模式下，客户端通常代表自身访问资源，而不是代表某个具体登录用户。

因此，服务端应当区分用户身份（User Identity）和工作负载身份（Workload Identity），不能将服务账户的权限自动视为某个用户的权限。

## 9. OpenID Connect 与单点登录

### 9.1 OAuth 2.0 是否能够直接用于登录

OAuth 2.0 的核心职责是授权，即让客户端获得访问受保护资源的权限。

它本身并没有定义一套完整、统一的用户身份认证协议。

客户端取得一个 Access Token，意味着它获得了某种资源访问授权，但不能仅凭这一事实推导出完整、经过标准化验证的用户身份信息。

为了解决不同系统之间的用户身份认证问题，OpenID Connect 在 OAuth 2.0 的基础上增加了身份层。

### 9.2 什么是 OpenID Connect

OIDC（OpenID Connect）是一种构建在 OAuth 2.0 之上的身份认证协议。

它允许客户端根据身份提供者完成的认证过程，获取并验证最终用户的身份信息。

OIDC Core 1.0 定义了 ID Token、身份声明及相应的认证交互机制。参见 [OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html)。

![图 20　OpenID Connect 与 OAuth 2.0 的关系](assets/05-authentication-and-authorization/20-oidc-oauth.svg)

*图 20　OpenID Connect 与 OAuth 2.0 的关系*

OAuth 2.0 与 OIDC 并不是互相替代的关系。OIDC 复用 OAuth 2.0 的授权交互框架，并在此基础上提供标准化身份认证能力。

### 9.3 ID Token

ID Token 是 OIDC 中用于向客户端传递认证结果和用户身份声明的 JWT。

例如：

```json
{
  "iss": "https://identity.example.com",
  "sub": "external_user_123",
  "aud": "my-ai-application",
  "iat": 1800000000,
  "exp": 1800000600,
  "nonce": "example_nonce"
}
```

部分常见的 OIDC 身份声明还包括：

| Claim | 含义 |
|---|---|
| `name` | 用户显示名称 |
| `email` | 邮箱 |
| `email_verified` | 邮箱是否已经验证 |
| `auth_time` | 用户完成认证的时间 |
| `nonce` | 用于关联认证请求与 ID Token 的值 |

这些声明是否出现取决于认证请求、Scope、身份提供者配置及相应协议要求。

ID Token 的预期接收方是客户端应用，而不是普通业务资源 API。

### 9.4 ID Token、Access Token 与 Refresh Token

| 对比维度 | ID Token | Access Token | Refresh Token |
|---|---|---|---|
| 主要作用 | 表达身份认证结果 | 访问受保护资源 | 获取新的访问令牌 |
| 使用方 | 客户端应用 | 资源服务器 | 授权服务器 |
| 标准归属 | OIDC | OAuth 2.0 | OAuth 2.0 |
| 常见格式 | JWT | JWT 或不透明令牌 | JWT 或不透明令牌 |
| 是否应直接用于业务 API 访问 | 否 | 是 | 否 |

一个常见错误是，将第三方身份提供者签发的 ID Token 直接当作本系统业务 API 的 Access Token。

即使两者都采用 JWT 格式，也不能任意互换，因为它们具有不同的用途、预期接收方和验证要求。

### 9.5 OIDC 登录流程

OIDC 通常采用 Authorization Code Flow，并在授权请求中包含 `openid` Scope。

在认证流程结束后，客户端从 Token Endpoint 获得 ID Token 和 Access Token，并可能获得 Refresh Token。

客户端必须按照 OIDC 规范验证 ID Token，包括可信签发者、预期客户端受众、过期时间、必要的签名验证，以及适用的 Nonce 和其他声明检查。

Nonce 是用于关联认证请求和 ID Token 的值。如果客户端在认证请求中发送了 Nonce，就必须检查返回的 ID Token 是否包含匹配的值。

客户端还可以在获得适当授权时，通过 UserInfo Endpoint 获取额外的用户资料。

### 9.6 外部身份与本地用户账户

第三方认证成功后，应用通常仍然需要建立自己的本地用户记录。

例如，可以通过如下关系保存身份关联：

```text
users
    id
    username
    is_active

external_identities
    user_id
    issuer
    subject
```

在 OIDC 场景中，通常应使用 `issuer` 与 `subject` 的组合标识外部身份。

不同身份提供者可能签发相同的 Subject 值，因此仅凭 `sub` 并不一定能够在多个身份提供者之间唯一识别用户。

也不应该仅根据未经充分验证的相同邮箱地址自动合并两个账户，否则可能引入账户关联风险。

外部身份提供者负责认证用户，本地应用仍然需要管理自身的账户状态、业务角色、租户成员关系及资源权限。

### 9.7 单点登录

单点登录（Single Sign-On，SSO）是一种用户体验与系统架构机制：用户在统一身份服务中完成一次认证后，可以在满足相应策略的情况下访问多个受信任的应用，而不需要在每个应用中重复输入密码。

![图 21　企业统一身份认证与单点登录架构](assets/05-authentication-and-authorization/21-enterprise-sso.svg)

*图 21　企业统一身份认证与单点登录架构*

这里的 IdP（Identity Provider，身份提供者）负责管理认证过程和身份状态。

各业务应用可以通过 OIDC、SAML 等协议接入统一身份体系。

需要注意，单点登录并不意味着所有应用共享一个业务 Session，也不意味着退出其中一个应用会自动退出所有其他应用。

不同应用的本地会话撤销、身份提供者注销和跨应用单点注销，需要根据具体协议和部署策略分别处理。

### 9.8 相关概念的层次关系

| 技术 | 技术类别 | 核心职责 |
|---|---|---|
| Cookie | HTTP 状态传递机制 | 保存及传输状态数据 |
| Session | 应用状态管理机制 | 维护登录状态 |
| JWT | 令牌数据格式 | 表达及保护声明 |
| OAuth 2.0 | 授权框架 | 委托访问资源 |
| OIDC | 身份认证协议 | 验证和传递用户身份 |
| SSO | 应用与身份架构机制 | 跨应用复用认证状态 |
| RBAC | 访问控制模型 | 根据角色分配权限 |

理解这些概念的层次关系，比单独记忆某一个 JWT 或 OAuth 接口更重要。

## 10. 授权与访问控制模型

### 10.1 授权的基本组成

一次授权决策通常涉及以下几个组成部分。

| 组成 | 英文名称 | 示例 |
|---|---|---|
| 主体 | Subject / Principal | 用户、服务账户 |
| 操作 | Action | read、write、delete |
| 资源 | Resource / Object | 文档、知识库、对话 |
| 上下文 | Context / Environment | 租户、时间、认证等级 |
| 策略 | Policy | 允许或拒绝访问的规则 |

授权过程可以抽象表示为：

$$
D=f(S,A,R,C,P)
$$

其中，$S$ 是主体，$A$ 是操作，$R$ 是资源，$C$ 是上下文，$P$ 是访问策略。

决策结果可以简化表示为：

$$
D\in\{\text{Allow},\text{Deny}\}
$$

例如，判断用户 Alice 是否可以删除某个知识库，不仅需要知道 Alice 是否已经登录，还需要知道其角色、当前所属组织、目标知识库的归属以及系统对删除操作的限制。

### 10.2 常见访问控制模型

| 模型 | 全称 | 基本思想 |
|---|---|---|
| DAC | Discretionary Access Control | 由资源所有者等获准主体决定资源访问权限 |
| MAC | Mandatory Access Control | 根据系统统一制定的安全级别等强制策略决定权限 |
| RBAC | Role-Based Access Control | 根据用户角色授予权限 |
| ABAC | Attribute-Based Access Control | 根据主体、资源及环境属性进行授权 |
| ReBAC | Relationship-Based Access Control | 根据主体与资源之间的关系进行授权 |
| ACL | Access Control List | 为资源维护主体及其权限列表 |

ACL 更准确地说是一种表达或实现访问控制的机制，可以与多种访问控制模型结合使用。

对于普通 Web 应用和企业 AI 系统，RBAC 是常见的基础授权模型。随着资源共享、组织层级及多租户需求变得复杂，通常还需要结合属性、关系或资源归属条件。

### 10.3 RBAC 的基本原理

RBAC（基于角色的访问控制）通过引入角色，将用户与具体权限之间的直接关联转换为角色关联。

其基本关系为：

```text
用户 → 角色 → 权限
```

例如：

```text
Alice → editor → document:read
               → document:create
               → document:update
```

![图 22　RBAC 中的用户、角色与权限关系](assets/05-authentication-and-authorization/22-rbac-relationships.svg)

*图 22　RBAC 中的用户、角色与权限关系*

如果系统中有大量用户，可以只定义少量角色，并通过角色统一管理权限，而不需要为每个用户分别配置全部操作权限。

当角色需要新增某项权限时，只需要更新角色与权限之间的关系，即可影响拥有该角色的用户。

### 10.4 RBAC 的数据模型

一个基本的 RBAC 系统通常包含五张逻辑数据表。

| 数据表 | 主要字段 |
|---|---|
| `users` | `id`、`username` |
| `roles` | `id`、`name` |
| `permissions` | `id`、`code` |
| `user_roles` | `user_id`、`role_id` |
| `role_permissions` | `role_id`、`permission_id` |

其关系如下。

![图 23　基础 RBAC 数据表及多对多关联结构](assets/05-authentication-and-authorization/23-rbac-data-model.svg)

*图 23　基础 RBAC 数据表及多对多关联结构*

用户与角色之间通常是多对多关系，角色与权限之间也通常是多对多关系。

一个用户可以同时拥有多个角色，而一个角色也可以分配给多个用户。

`user_roles` 和 `role_permissions` 通常应通过联合主键或唯一约束防止重复关联。

### 10.5 RBAC 权限计算

假设用户 $u$ 拥有的角色集合为：

$$
R(u)=\{r_1,r_2,\ldots,r_n\}
$$

角色 $r_i$ 对应的权限集合为 $P(r_i)$。

对于采用允许权限并集、且不包含显式拒绝等额外约束的基础 RBAC 模型，用户拥有的权限集合可以表示为：

$$
P(u)=\bigcup_{r_i\in R(u)}P(r_i)
$$

如果请求所需权限为 $p$，则基础授权条件为：

$$
p\in P(u)
$$

例如，用户同时具有 `viewer` 和 `editor` 两个角色，那么其有效操作权限通常是两个角色权限集合的并集。

在更复杂的 RBAC 实现中，还可能存在角色层级、职责分离、互斥角色、作用域限制以及额外的拒绝策略。这时不能仅用简单的权限并集描述完整授权过程。

### 10.6 角色检查与权限检查

假设某个 API 用于删除文档。

一种简单实现是检查用户是否具有管理员角色。

```python
if current_user.role != "admin":
    raise HTTPException(status_code=403)
```

这种方式在非常简单的系统中可以使用，但随着角色数量和业务需求增加，容易导致大量业务接口直接依赖具体角色名称。

另一种方式是检查用户是否具有特定操作权限。

```python
if "document:delete" not in current_user.permissions:
    raise HTTPException(status_code=403)
```

这种设计将接口依赖的操作权限与角色的具体分配关系分离。

例如，未来新增 `document_manager` 角色时，只需要为该角色分配 `document:delete` 权限，而不需要修改所有删除文档接口中的角色判断。

**角色适合用于组织和分配权限，具体业务操作通常更适合依赖明确的权限标识。**

### 10.7 RBAC 的局限性

假设系统中有多个知识库管理员，每个管理员只负责自己所属部门的知识库。

如果仅通过 RBAC 判断用户是否具有 `knowledge_base:manage` 权限，就可能允许某个管理员操作其他部门的知识库。

为了表达这些资源范围，系统可能不断创建新的角色：

```text
department_a_admin
department_b_admin
department_c_admin
project_a_editor
project_b_editor
```

随着组织、项目和资源数量增加，角色数量可能快速增长，这种现象通常称为角色爆炸（Role Explosion）。

因此，复杂系统通常需要在 RBAC 的基础上增加资源范围、主体属性或关系检查，而不是通过不断创建角色解决所有授权问题。

### 10.8 ABAC

ABAC（Attribute-Based Access Control，基于属性的访问控制）根据主体、资源、操作和环境属性进行授权。

例如，允许用户访问某个文档的条件为：

```text
用户所属租户 == 文档所属租户
AND
用户所属部门 == 文档所属部门
AND
用户安全等级 >= 文档保密等级
```

这里的授权决策不再完全依赖固定角色，而是依赖访问发生时的属性及策略。

ABAC 的优点是表达能力较强，适合复杂组织关系、数据分类及动态访问条件。

其主要代价是策略管理和测试更加复杂，属性来源、属性可信度以及属性更新的一致性也会影响授权结果。

### 10.9 ReBAC

ReBAC（Relationship-Based Access Control，基于关系的访问控制）根据用户与资源之间的关系判断访问权限。

例如：

```text
Alice 是 Document A 的 owner
Bob 是 Document A 的 editor
Carol 是 Document A 的 viewer
```

也可以通过组织、团队和资源之间的关系进一步计算权限。

![图 24　基于用户与具体资源关系的授权方式](assets/05-authentication-and-authorization/24-rebac.svg)

*图 24　基于用户与具体资源关系的授权方式*

ReBAC 特别适合文档协作、资源共享、项目管理及知识库等具有复杂共享关系的业务系统。

### 10.10 授权模型的组合

现实中的访问控制通常不是只选择一种模型。

例如，一个企业知识库系统可以采用以下组合：

| 授权需求 | 适合的机制 |
|---|---|
| 区分普通用户与管理员 | RBAC |
| 限制用户只能访问当前租户 | 属性与成员关系检查 |
| 判断用户是否属于指定部门 | ABAC |
| 支持指定文档共享给指定用户 | ACL / ReBAC |
| 限制敏感文档读取 | 属性与安全策略 |
| 要求敏感操作具有更高认证等级 | 上下文属性检查 |

推荐的思路是优先采用能够满足业务要求的简单模型，并在确有必要时增加资源级、属性级或关系级授权能力。

## 11. 资源级授权与多租户数据隔离

### 11.1 什么是资源级授权

假设某个系统提供如下接口。

```http
GET /conversations/1001
```

系统即使已经检查用户成功登录，并确认其具有 `conversation:read` 权限，也不能直接返回 ID 为 `1001` 的对话。

因为这个对话可能属于其他用户。

资源级授权（Resource-Level Authorization）也称对象级授权（Object-Level Authorization），主要解决的是：**当前主体是否可以访问这个具体资源实例。**

常见的对象级访问控制缺失被称为 BOLA（Broken Object Level Authorization，失效的对象级授权），在传统 Web 安全语境下也经常涉及 IDOR（Insecure Direct Object Reference，不安全的直接对象引用）。

问题的核心不是资源 ID 是否容易猜测，而是服务器是否对该资源执行了正确的访问权限检查。

即使使用 UUID 等难以猜测的资源标识，也不能替代授权。

### 11.2 功能级授权与资源级授权

| 授权层次 | 判断内容 | 示例 |
|---|---|---|
| 功能级授权 | 用户能否执行某类操作 | 是否具有删除文档权限 |
| 资源级授权 | 用户能否操作某个具体对象 | 是否能够删除文档 1001 |
| 字段级授权 | 用户能否访问或修改具体字段 | 是否能够读取薪资字段 |
| 租户级授权 | 用户能否访问某个组织的数据 | 是否属于目标租户 |

例如，知识库管理员可能具有删除文档的功能权限，但只能删除自己负责的知识库中的文档。

这意味着系统必须同时检查功能权限和资源范围。

### 11.3 什么是多租户

多租户（Multi-Tenancy）是指多个组织、客户或业务实体共享一套软件系统，同时各自拥有独立或受控的数据与资源空间。

例如，一个企业 AI 知识库 SaaS 平台同时服务多个企业。

![图 25　共享应用服务中的多租户授权边界](assets/05-authentication-and-authorization/25-tenant-isolation.svg)

*图 25　共享应用服务中的多租户授权边界*

不同企业可以使用相同的前端、后端和模型服务，但企业之间的数据必须保持符合授权策略的隔离。

租户（Tenant）通常是比单个用户更大的业务安全边界。

一个租户可以包含多个用户，一个用户也可能同时属于多个租户。

### 11.4 多租户用户与成员关系

一个支持多租户的 RBAC 系统，可以采用以下逻辑数据模型。

| 数据表 | 职责 |
|---|---|
| `users` | 全局用户身份 |
| `tenants` | 租户或组织信息 |
| `tenant_memberships` | 用户与租户之间的成员关系 |
| `roles` | 角色定义 |
| `membership_roles` | 某个租户成员具有的角色 |
| `permissions` | 操作权限定义 |
| `role_permissions` | 角色与权限之间的关系 |
| `documents` | 带有租户归属的文档资源 |

这里不再简单地为用户分配全局角色，而是将普通业务角色与用户在具体租户中的成员关系绑定。

例如：

| 用户 | 租户 | 角色 |
|---|---|---|
| Alice | 企业 A | 管理员 |
| Alice | 企业 B | 普通成员 |
| Bob | 企业 A | 普通成员 |

Alice 在企业 A 中具有管理员权限，并不意味着她在企业 B 中也具有相同权限。

这是多租户授权设计中非常重要的一点。

### 11.5 当前租户的确定

在 Web API 中，租户可以通过多种形式表示。

```http
GET /tenants/tenant_a/documents
```

也可以通过子域名、请求首部或者已经验证的登录会话上下文表示。

无论客户端采用哪种形式传递租户 ID，服务器都不能直接信任该值。

正确的处理过程是：

```text
获取已认证用户身份
        ↓
识别请求目标租户
        ↓
验证用户与目标租户的成员关系
        ↓
计算该租户内的有效权限
        ↓
检查具体资源归属与访问策略
```

对于 JWT 中携带的 `tenant_id`，也需要考虑该声明的用途、时效性以及用户成员关系是否已经发生变化。

客户端选择租户只是提出访问目标，而不是授予访问该租户的权限。

### 11.6 数据查询中的租户隔离

假设文档表具有以下字段。

```text
documents
    id
    tenant_id
    owner_id
    title
    content
```

只按文档 ID 查询：

```sql
SELECT id, title, content
FROM documents
WHERE id = :document_id;
```

该查询本身没有限定租户范围。

对于多租户系统，通常应该将已经通过授权验证的租户 ID 纳入数据访问条件。

```sql
SELECT id, title, content
FROM documents
WHERE id = :document_id
  AND tenant_id = :authorized_tenant_id;
```

如果业务进一步要求用户只能访问自己的文档，则还需要加入资源所有者条件或相应的共享授权条件。

这里的 `:authorized_tenant_id` 必须来自服务端已经确认的授权上下文，而不是未经验证的客户端输入。

在创建资源时，也应由服务器根据可信租户上下文设置资源的租户归属，不能任意接受客户端提交的 `tenant_id`。

### 11.7 PostgreSQL Row-Level Security

PostgreSQL 提供了行级安全（Row-Level Security，RLS）机制，可以针对表中的数据行定义访问策略。

例如，可以在文档表上建立租户隔离策略。

```sql
ALTER TABLE documents
ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation
ON documents
USING (
    tenant_id = current_setting(
        'app.current_tenant', true
    )::uuid
)
WITH CHECK (
    tenant_id = current_setting(
        'app.current_tenant', true
    )::uuid
);
```

在这个示例中，假设 `tenant_id` 使用 UUID 类型。

`USING` 用于限制可见或可操作的数据行，`WITH CHECK` 用于检查插入或更新后的数据是否符合策略。

应用需要在相应数据库事务中，从已经验证的授权上下文设置 `app.current_tenant`。

当使用连接池时，应特别注意连接复用造成的上下文泄露问题，通常应采用事务范围的设置方式，而不是将某个租户身份永久保存在可复用连接中。

此外，表所有者、超级用户及具有 `BYPASSRLS` 属性的角色存在特殊行为。生产应用应使用受到相应策略约束的数据库角色，并根据需要考虑 `FORCE ROW LEVEL SECURITY`。

RLS 可以作为数据访问层的纵深防御，但不能替代应用层的业务授权与安全策略。参见 [PostgreSQL Row Security Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)。

### 11.8 多租户存储架构

不同系统可以采用不同粒度的数据库隔离方式。

| 隔离方式 | 特点 | 主要取舍 |
|---|---|---|
| 共享数据库、共享表 | 通过 `tenant_id` 区分数据 | 成本较低，但要求严格的授权与查询约束 |
| 共享数据库、独立 Schema | 不同租户使用不同 Schema | 命名空间分离，迁移管理更复杂 |
| 独立数据库 | 每个租户使用自己的数据库 | 隔离粒度较强，运维成本增加 |
| 独立服务部署 | 租户使用独立应用及存储环境 | 隔离程度可进一步提高，资源和维护成本较高 |

数据库层的逻辑隔离和物理隔离属于不同的技术选择。

Schema、表名和数据库名称本身不等于完整的访问控制，还需要正确的数据库角色、连接管理、应用授权及基础设施配置。

### 11.9 多租户隔离必须覆盖完整数据链路

对于 AI 全栈应用，数据不仅保存在 PostgreSQL 中，还可能分布在 Redis、对象存储、向量数据库及异步任务系统中。

因此，仅在关系数据库查询时增加 `tenant_id` 并不足以完成整个系统的租户隔离。

| 组件 | 需要关注的授权边界 |
|---|---|
| PostgreSQL | 记录归属与数据行访问 |
| Redis | 会话、缓存和临时状态的租户隔离 |
| 对象存储 | 文件读取、下载及共享权限 |
| 向量数据库 | 文档及向量检索范围 |
| 对话历史 | 用户及组织可见范围 |
| 异步任务 | 任务创建者与结果访问权限 |
| 日志与审计 | 敏感信息及租户日志的访问范围 |

例如，在 RAG 知识库应用中，如果知识库检索没有执行租户及文档访问范围检查，即使前端页面已经正确限制了用户可见的知识库，底层检索服务仍然可能将其他租户的文档内容返回给当前用户。

资源授权必须发生在敏感数据被读取和使用之前，而不能依赖最终生成结果再进行补救。

具体 RAG 检索策略、AI 数据泄露风险和 Agent 工具权限由相应的专题进一步介绍。

## 12. FastAPI 中的认证与授权

### 12.1 FastAPI 安全组件的职责

FastAPI 提供了一系列安全相关组件，用于解析认证凭据，并将安全机制表达为 OpenAPI 接口描述。

| 组件 | 主要作用 |
|---|---|
| `HTTPBasic` | 提取 HTTP Basic 认证凭据 |
| `HTTPBearer` | 提取 Bearer Token |
| `APIKeyHeader` | 从请求首部提取指定凭据 |
| `APIKeyCookie` | 从 Cookie 提取指定凭据 |
| `OAuth2PasswordBearer` | 声明 OAuth 密码模式及提取 Bearer Token |
| `OAuth2AuthorizationCodeBearer` | 声明 OAuth 授权码安全方案及提取令牌 |
| `SecurityScopes` | 获取依赖声明中需要的 Scope |
| `Depends` | 注入认证及授权依赖 |
| `Security` | 声明安全依赖及相关 Scope |

其中，许多安全组件首先负责的是凭据提取和 OpenAPI 集成。

例如，`HTTPBearer` 能够从 `Authorization` 首部中获得 Bearer Token，但它不会自动完成 JWT 密码学验证、用户账户查询或者业务权限判断。

FastAPI 并不是一个开箱即用的完整身份提供者或 OAuth 授权服务器。参见 [FastAPI Security Tools](https://fastapi.tiangolo.com/reference/security/)。

### 12.2 基于依赖注入的认证架构

FastAPI 可以通过依赖注入，将认证、权限判断和业务处理组织为不同层次。

![图 26　FastAPI 请求中的认证与授权职责分层](assets/05-authentication-and-authorization/26-fastapi-auth-layers.svg)

*图 26　FastAPI 请求中的认证与授权职责分层*

这种组织方式能够将认证逻辑从每个 API 函数中提取出来，提高代码复用性，并使业务接口依赖可信的用户身份上下文，而不是直接依赖原始 Token。

FastAPI 依赖注入的一般机制见 BE-03 [FastAPI 与 Web 服务](./03-fastapi.md)。

### 12.3 提取和验证 JWT

以下示例复用第 5.8 节定义的 `verify_access_token()` 函数。

```python
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import (
    HTTPBearer,
    HTTPAuthorizationCredentials,
)

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_subject(
    credentials: Annotated[
        HTTPAuthorizationCredentials | None,
        Depends(bearer_scheme),
    ],
) -> str:
    if credentials is None:
        raise HTTPException(
            status_code=401,
            detail="Authentication required",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        payload = verify_access_token(
            credentials.credentials
        )
    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token",
            headers={
                "WWW-Authenticate": 'Bearer error="invalid_token"'
            },
        )

    return payload["sub"]
```

该依赖负责提取并验证 JWT，然后返回已经完成令牌验证的主体标识。

进一步的用户状态检查、角色加载及租户成员关系验证，可以在其他依赖或业务服务中实现。

对于只允许有效用户访问的接口，不能因为 JWT 签名正确就忽略账户禁用、会话撤销等业务要求。

### 12.4 获取当前用户

在真实系统中，主体标识通常需要关联到应用中的用户记录。

其逻辑可以表示为以下伪代码：

```python
# 伪代码：repository 及 User 类型由应用提供

async def get_current_user(subject):
    user = await repository.get_user(subject)

    if user is None:
        raise AuthenticationError()

    if not user.is_active:
        raise AuthenticationError()

    return user
```

在 FastAPI 中，可以让 `get_current_user()` 依赖 `get_current_subject()`，从而形成认证依赖链。

```text
HTTPBearer
    ↓
get_current_subject
    ↓
get_current_user
    ↓
业务接口
```

业务接口通过依赖注入获取当前用户，而不应相信请求体中由客户端自行声明的当前用户 ID。

例如，在创建私人对话时，对话所有者应来自已经验证的 `current_user.id`，而不是直接来自请求 JSON 中的 `owner_id`。

### 12.5 权限检查依赖

为了避免在不同 API 中重复编写权限判断，可以将功能权限检查封装为可复用依赖。

以下是机制示例，其中 `get_current_user` 及 `User` 类型由应用提供。

```python
def require_permission(permission: str):
    async def check_permission(
        user: Annotated[User, Depends(get_current_user)],
    ):
        if permission not in user.permissions:
            raise HTTPException(
                status_code=403,
                detail="Permission denied",
            )

        return user

    return check_permission
```

在接口中使用：

```python
@app.delete("/documents/{document_id}")
async def delete_document(
    document_id: str,
    user: Annotated[
        User,
        Depends(require_permission("document:delete")),
    ],
):
    # 还需要检查当前用户是否有权删除该具体文档
    ...
```

这种方式使接口所要求的功能权限更加明确。

但是，权限检查依赖只验证了某类操作是否被允许，并没有自动完成对象级授权。

具体文档的租户归属、所有者及共享关系等检查仍然需要由相应的业务逻辑执行。

### 12.6 Scope 与 FastAPI Security

FastAPI 的 `Security()` 可以在声明安全依赖时同时指定接口需要的 OAuth Scope，并通过 `SecurityScopes` 在依赖中获取这些要求。

例如，逻辑上可以声明：

```python
Security(
    get_current_user,
    scopes=["documents:read"],
)
```

但这种声明并不会自动保证实际令牌拥有相应 Scope。

认证授权依赖仍然需要读取经过验证的令牌或授权信息，并将实际获得的 Scope 与接口要求进行比较。

需要注意，FastAPI 官方的 `OAuth2PasswordBearer` 教程适合用于理解 Token 提取、依赖注入、密码哈希和 JWT 验证等机制，但不能因此将 OAuth 密码模式作为新建生产级第三方授权系统的推荐架构。

对于现代 OAuth/OIDC 集成，通常采用授权码流程结合 PKCE，并使用成熟的客户端库与身份提供者。

### 12.7 FastAPI 中的 Cookie Session

对于服务端 Session 方案，FastAPI 可以直接设置响应 Cookie。

```python
from fastapi import Response

response = Response()

response.set_cookie(
    key="__Host-session_id",
    value=session_id,
    httponly=True,
    secure=True,
    samesite="lax",
    path="/",
    max_age=1800,
)
```

其中，`session_id` 必须是服务器已经生成并保存到会话存储中的安全随机凭据。

后续请求可以通过 `Cookie()`、`APIKeyCookie` 或请求对象获取相应的 Cookie，再由认证依赖查询 Redis Session Store。

退出登录时，可以清除 Cookie。

```python
response.delete_cookie(
    key="__Host-session_id",
    path="/",
    secure=True,
    httponly=True,
    samesite="lax",
)
```

上述 Cookie 清除操作还必须与服务端 Session 撤销配合使用。

生产环境中的 Cookie 安全属性需要结合 HTTPS 部署、域名结构以及浏览器访问方式进行配置。

### 12.8 Middleware 与 Dependency 的分工

认证与授权可以在中间件（Middleware）、依赖（Dependency）及业务服务层中实现。

| 位置 | 适合承担的职责 |
|---|---|
| Middleware | 全局请求处理、基础身份上下文、统一日志 |
| Dependency | 凭据验证、当前用户获取、接口级权限检查 |
| Service | 资源级授权、复杂业务访问策略 |
| Repository | 已授权范围内的数据查询、租户条件约束 |
| Database | 数据行安全策略等底层防御 |

对于 FastAPI 应用，依赖注入特别适合表达不同接口的认证和功能权限要求，因为并不是所有接口都需要相同的认证策略。

例如，登录接口通常不要求已有登录凭据，而用户资料接口需要有效身份，管理员接口还需要特定权限。

复杂的资源授权则往往需要读取业务对象，适合在服务层或专门的授权组件中执行。

不建议将所有业务权限逻辑都集中写入一个全局 Middleware 中。

## 13. 认证系统的工程设计

### 13.1 常见认证相关接口

一个采用应用自身账户体系的后端系统，可能包含以下接口。

| HTTP 方法 | 接口 | 职责 |
|---|---|---|
| POST | `/auth/register` | 注册用户 |
| POST | `/auth/login` | 验证凭据并建立认证状态 |
| POST | `/auth/refresh` | 刷新访问令牌 |
| POST | `/auth/logout` | 撤销当前登录状态 |
| POST | `/auth/logout-all` | 撤销用户全部登录会话 |
| GET | `/users/me` | 获取当前用户资料 |
| GET | `/auth/sessions` | 查询用户的登录会话 |
| DELETE | `/auth/sessions/{id}` | 撤销指定会话 |
| POST | `/auth/password/reset-request` | 请求密码重置 |
| POST | `/auth/password/reset-confirm` | 验证重置凭据并修改密码 |

这些接口并不是某个统一认证标准强制规定的路径，而是业务应用的示例设计。

使用纯服务端 Session 的系统可能不需要独立的 Token Refresh 接口；使用外部身份提供者的系统，也可能不需要自行实现密码注册和密码重置。

对于标准 OAuth/OIDC 服务，应遵循其协议端点、请求格式及错误响应要求，而不是直接使用上述业务接口代替标准协议。

### 13.2 PostgreSQL 与 Redis 的职责划分

对于 FastAPI + PostgreSQL + Redis 技术栈，可以采用以下典型职责划分。

| 数据类型 | 推荐存储位置 |
|---|---|
| 用户基本信息 | PostgreSQL |
| 密码哈希 | PostgreSQL |
| 角色和权限 | PostgreSQL |
| 租户成员关系 | PostgreSQL |
| 外部身份关联 | PostgreSQL |
| 安全审计记录 | PostgreSQL 或专门审计存储 |
| 服务端登录会话 | Redis 或持久化会话存储 |
| 短期验证码状态 | Redis |
| 登录限流计数 | Redis |
| JWT 撤销记录 | Redis 或其他共享状态存储 |
| Refresh Token 状态 | PostgreSQL 或具备适当保障的 Redis |

这里的划分不是绝对规则，而是根据数据持久性、访问频率和失效语义进行选择。

例如，如果系统要求设备会话和刷新令牌能够跨故障持久保存，则不能简单地依赖可能随时丢失的普通缓存实例。

### 13.3 权限信息的缓存与一致性

每次请求都完整查询角色、权限和成员关系，可能产生较高的数据库访问开销。

因此，系统可以对有效权限集合进行缓存。

例如：

```text
permissions:<tenant_id>:<user_id>
```

但权限缓存不同于普通业务结果缓存，因为缓存中的旧权限可能导致已经撤销的访问权限继续生效。

常见处理方式包括：

| 机制 | 主要作用 |
|---|---|
| 短 TTL | 限制过期权限的残留时间 |
| 权限变更时删除缓存 | 尽快使旧权限数据失效 |
| 权限版本号 | 判断缓存或令牌声明是否已经过时 |
| 安全事件撤销会话 | 强制重新建立认证状态 |
| 敏感操作实时检查 | 减少高风险操作对旧缓存的依赖 |

如果业务要求权限撤销立即生效，仅设置一个较长 TTL 通常是不够的。

权限信息是否可以短时间不一致，需要根据数据敏感程度和授权变更语义确定。

### 13.4 认证服务与业务服务的关系

在规模较小的系统中，可以由同一个 FastAPI 应用负责用户管理、认证、授权及业务接口。

随着系统复杂度增加，可以将部分身份认证职责交给独立的身份提供者或认证服务。

![图 27　身份认证服务与业务授权职责分离](assets/05-authentication-and-authorization/27-identity-business-services.svg)

*图 27　身份认证服务与业务授权职责分离*

认证服务主要负责确认主体身份，并按照相应的协议和策略签发凭据。

业务服务则需要根据自身的资源模型和业务规则执行授权。

即使认证服务返回一个完全可信的身份声明，也不代表业务服务可以省略访问权限检查。

### 13.5 自建认证与成熟身份服务的选型

在工程中，除了自行实现用户登录模块，还可以采用成熟的身份管理产品或托管服务。

| 方案 | 类型 | 主要特点 |
|---|---|---|
| FastAPI 自建账户模块 | 应用自身实现 | 灵活，适合学习机制与较简单的需求 |
| Keycloak | 开源身份与访问管理平台 | 支持统一身份、OIDC、SAML 等 |
| Authentik | 自托管身份提供者 | 适合统一身份接入 |
| Auth0 | 托管身份服务 | 减少部分身份管理基础设施维护 |
| Microsoft Entra ID | 企业身份管理平台 | 适合企业统一身份体系集成 |

产品的具体功能、版本和商业授权可能变化，实际选型应进一步查阅对应官方资料。

对于学习阶段，应理解密码哈希、Session、JWT、OAuth 和 RBAC 的基本机制。

对于生产级系统，尤其是具有企业 SSO、MFA、账户恢复、联合身份认证和复杂安全要求的应用，通常应优先考虑成熟的身份组件，而不是自行实现整套协议和密码学基础设施。

## 14. 常见认证与授权安全问题

本节主要从认证和授权机制的角度介绍常见失败模式。通用 Web 攻击原理及具体防护体系将在 EN-03《Web 与应用安全》中系统介绍。

### 14.1 常见认证风险

| 风险 | 产生原因 | 主要防护思路 |
|---|---|---|
| 暴力破解 | 重复尝试用户密码 | 登录限流、MFA |
| 撞库 | 使用其他系统泄露的账户凭据 | 泄露密码检查、异常检测、MFA |
| 用户枚举 | 响应泄露账户存在状态 | 统一响应、降低时间差异 |
| 密码数据库泄露 | 密码存储机制不安全 | Argon2id 等专用密码哈希 |
| Session 劫持 | 有效会话凭据泄露 | HTTPS、安全 Cookie、撤销 |
| Session 固定 | 登录后继续使用不安全的旧会话 ID | 登录及权限提升时轮换 ID |
| Token 重放 | 已泄露令牌被再次使用 | 短有效期、轮换、撤销、发送方约束 |
| JWT 验证错误 | 算法、签名或声明检查不完整 | 成熟库、固定验证规则 |
| Refresh Token 泄露 | 长期凭据存储不安全 | 安全存储、轮换及撤销 |

### 14.2 XSS 与 CSRF 对认证的影响

XSS（Cross-Site Scripting，跨站脚本攻击）涉及不可信脚本在受信任的页面环境中运行。

如果认证令牌保存在 `localStorage` 中，恶意脚本可能直接读取令牌。

如果使用 `HttpOnly` Cookie，恶意脚本虽然通常不能直接读取该 Cookie，但仍可能以当前用户页面环境发起业务请求。

CSRF（Cross-Site Request Forgery，跨站请求伪造）则利用浏览器可能自动携带认证 Cookie 的行为，使受害者在不知情的情况下发送非预期请求。

| 认证方式 | 主要需要关注的风险 |
|---|---|
| Cookie + Session | Cookie 泄露、会话管理、CSRF |
| Cookie + JWT | Cookie 相关风险、JWT 撤销及 CSRF |
| Authorization + 内存 Token | XSS 环境中的凭据滥用 |
| Authorization + localStorage Token | XSS 导致令牌被读取及持久化泄露 |

采用显式 Authorization 首部的 Token，在没有自动附带认证凭据等其他机制的情况下，通常较少面临传统的 Cookie 型 CSRF，但仍然需要防御 XSS 和其他认证攻击。

### 14.3 CORS 不是权限控制

CORS（Cross-Origin Resource Sharing，跨源资源共享）是浏览器用于控制跨源资源读取等行为的一套机制。

它不是后端身份认证机制，也不是业务授权机制。

即使 API 只允许特定前端域名进行跨源读取，也不能因此假设其他客户端无法发送 HTTP 请求。

同样，Origin 首部不应被直接当作用户身份或访问权限证明。

后端必须独立验证认证凭据和业务权限。

### 14.4 水平越权与垂直越权

水平越权（Horizontal Privilege Escalation）通常指用户访问另一个权限等级相近的用户所拥有的资源。

垂直越权（Vertical Privilege Escalation）通常指低权限用户执行原本需要更高权限等级的操作。

![图 28　水平越权与垂直越权的区别](assets/05-authentication-and-authorization/28-horizontal-vertical-escalation.svg)

*图 28　水平越权与垂直越权的区别*

水平越权主要需要通过对象级授权、资源归属和租户隔离等机制防范。

垂直越权主要需要通过功能权限、角色策略及敏感操作授权等机制防范。

两种检查通常需要同时存在。

### 14.5 前端权限控制不能替代后端授权

React 前端可以根据用户角色或权限隐藏某些按钮，例如：

```text
普通用户：不显示删除用户按钮
管理员：显示删除用户按钮
```

这种设计有助于改善用户体验，但不是安全边界。

客户端可以直接发送 HTTP 请求，而不必通过前端页面提供的按钮或菜单。

因此，即使前端已经隐藏某个功能，后端对应的 API 仍然必须进行完整的认证和授权检查。

### 14.6 默认拒绝与最小权限原则

认证授权系统应遵循两个基本原则。

**默认拒绝（Deny by Default）**：除非系统能够明确确认某项访问符合授权策略，否则应拒绝该访问。

**最小权限（Principle of Least Privilege）**：只为用户、服务或客户端授予完成指定任务所需要的权限和资源范围。

例如，某个后台文档处理服务只需要读取待处理文档并写入处理结果，就不应该获得管理全部用户账户的权限。

此外，授权检查应覆盖每一次受保护的请求，而不是仅在用户登录时检查一次。参见 [OWASP Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)。

当认证存储、权限系统或其他必要的安全依赖发生故障时，不应直接跳过检查并允许访问。

系统可以根据情况返回服务不可用错误，但不能将无法完成授权判断解释为授权成功。

### 14.7 认证授权测试

认证和授权测试需要覆盖成功路径，也需要覆盖拒绝路径和状态变化。

| 测试场景 | 预期结果 |
|---|---|
| 未提供凭据访问受保护接口 | 拒绝，通常返回 401 |
| 使用无效或过期令牌 | 拒绝，通常返回 401 |
| 用户缺少功能权限 | 拒绝，通常返回 403 |
| 用户访问其他人的私人资源 | 拒绝，不返回资源内容 |
| 用户访问未加入的租户 | 拒绝 |
| 用户切换到合法租户 | 使用该租户对应的权限 |
| 用户权限被撤销 | 按规定的失效语义停止授权 |
| 使用已经注销的服务端 Session | 拒绝 |
| 已轮换 Refresh Token 再次出现 | 执行重放检测与撤销策略 |
| 使用其他用途的 JWT | 拒绝 |
| 会话存储异常 | 不绕过认证和授权 |

这些场景适合通过单元测试和集成测试实现。测试框架及自动化测试方法由工程化模块进一步介绍。

## 15. 认证方案的工程选型

### 15.1 根据应用场景选择认证方式

| 应用场景 | 优先考虑的方案 | 主要原因 |
|---|---|---|
| 同站点浏览器应用 | Cookie + 服务端 Session | 登录状态维护和主动撤销相对直接 |
| React + FastAPI 企业管理系统 | 共享 Session 或 BFF | 便于集中认证与会话管理 |
| 移动应用及公共 API | Access Token + Refresh Token | 适合多客户端 API 访问 |
| 分布式业务服务 | 受众受限的签名 JWT 或不透明访问令牌 | 支持跨服务凭据验证 |
| 企业统一登录 | OIDC + 企业身份提供者 | 复用统一账户及认证能力 |
| 第三方资源授权 | OAuth 2.0 | 委托访问特定外部资源 |
| 内部服务间调用 | Client Credentials、工作负载身份等 | 区分服务身份与用户身份 |
| 对立即撤销有较高要求的系统 | 服务端状态查询或混合方案 | 支持实时会话与权限控制 |

不存在适用于所有系统的唯一最佳认证方案。

例如，如果一个应用只有浏览器前端和一个 FastAPI 后端，完全采用 Redis Session 就可能满足需求，没有必要为了使用 JWT 而额外引入 Refresh Token Rotation、JWT 撤销列表和复杂的签发密钥管理。

如果系统需要同时支持浏览器、移动端、开放 API 和多个独立业务服务，Token 化认证则可能具有更明显的架构价值。

### 15.2 AI 全栈应用的认证架构示例

对于一个支持用户管理、知识库、历史对话和多租户访问的 AI 应用，可以采用以下基础架构。

![图 29　AI 全栈应用中的认证、授权与数据存储架构](assets/05-authentication-and-authorization/29-ai-auth-architecture.svg)

*图 29　AI 全栈应用中的认证、授权与数据存储架构*

在这个架构中，前端负责用户交互和登录状态展示，FastAPI 负责可信身份恢复及访问控制。

PostgreSQL 保存长期有效的用户、租户、角色、权限和资源归属关系，Redis 保存适合短期管理的会话、权限缓存、验证码计数或撤销状态。

业务服务在获得经过验证的用户身份和租户上下文之后，才可以执行具体的数据读取和修改操作。

对于后续的 RAG、Agent 和工业 AI 应用，这套认证授权体系可以提供统一的用户身份和资源访问基础，而不需要为每种 AI 功能重新建立独立的用户系统。

## 16. 知识自检

以下问题用于检查是否已经掌握本篇的核心概念、运行机制及工程取舍，而不是要求完成一个独立的认证系统实践项目。

### BE-05 知识掌握进度

**身份认证与密码安全**

- [ ] 能够解释 Authentication、Authorization 与 Session Management 的区别。
- [ ] 能够说明为什么不能使用明文密码、Base64 或单次 SHA-256 存储密码。
- [ ] 能够解释 Salt、Pepper 和 Argon2id 的作用。
- [ ] 能够描述用户注册、登录及多因素认证的基本过程。

**Cookie 与 Session**

- [ ] 能够解释 HTTP 无状态性与应用登录状态之间的关系。
- [ ] 能够完整描述 Cookie + Redis Session 的工作流程。
- [ ] 能够解释 HttpOnly、Secure 和 SameSite 的作用及局限。
- [ ] 能够区分空闲超时与绝对超时。
- [ ] 能够说明退出登录为什么需要撤销服务端会话。

**JWT 与双 Token 机制**

- [ ] 能够解释 Header、Payload 和 Signature 的含义。
- [ ] 能够区分 JWT 签名、编码与加密。
- [ ] 能够比较 HS256 与非对称签名方案。
- [ ] 能够说明 JWT 为什么必须检查 iss、aud、exp 和令牌用途。
- [ ] 能够区分 Access Token 与 Refresh Token。
- [ ] 能够解释 Refresh Token Rotation 和 JWT 主动撤销的机制。

**OAuth 2.0 与 OIDC**

- [ ] 能够解释 OAuth 2.0 的四种角色。
- [ ] 能够描述 Authorization Code + PKCE 的完整流程。
- [ ] 能够区分 Client ID、Client Secret、Scope 和 Redirect URI。
- [ ] 能够解释 OAuth 2.0 与 OIDC 的区别。
- [ ] 能够区分 ID Token、Access Token 和 Refresh Token。
- [ ] 能够说明统一身份认证与 SSO 的关系。

**授权与租户隔离**

- [ ] 能够说明 RBAC 的用户、角色、权限关系及数据库设计。
- [ ] 能够比较 RBAC、ABAC 与 ReBAC。
- [ ] 能够区分功能级授权与对象级授权。
- [ ] 能够解释水平越权与垂直越权。
- [ ] 能够设计基本的租户成员关系和租户级角色授权。
- [ ] 能够说明 PostgreSQL RLS 及应用层授权之间的关系。

**FastAPI 与工程选型**

- [ ] 能够说明 FastAPI 安全组件、依赖注入和业务授权各自的职责。
- [ ] 能够比较服务端 Session 与 JWT 的优缺点。
- [ ] 能够针对浏览器应用、分布式 API 和企业 SSO 选择合理的认证方案。
- [ ] 能够解释权限缓存、账户禁用、会话撤销之间的一致性问题。

## 参考资料

**身份认证、密码及会话安全**

1. [OWASP — Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
2. [OWASP — Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
3. [OWASP — Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
4. [OWASP — Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
5. [NIST SP 800-63B-4 — Authenticators](https://pages.nist.gov/800-63-4/sp800-63b/authenticators/)

**JWT 与 OAuth/OIDC 协议规范**

6. [RFC 7519 — JSON Web Token (JWT)](https://www.rfc-editor.org/rfc/rfc7519)
7. [RFC 8725 — JSON Web Token Best Current Practices](https://www.rfc-editor.org/rfc/rfc8725)
8. [RFC 6749 — The OAuth 2.0 Authorization Framework](https://www.rfc-editor.org/rfc/rfc6749)
9. [RFC 6750 — OAuth 2.0 Bearer Token Usage](https://www.rfc-editor.org/rfc/rfc6750)
10. [RFC 7636 — Proof Key for Code Exchange by OAuth Public Clients](https://www.rfc-editor.org/rfc/rfc7636)
11. [RFC 9700 — Best Current Practice for OAuth 2.0 Security](https://www.rfc-editor.org/rfc/rfc9700)
12. [OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html)

**框架与工程实现**

13. [FastAPI — Security Tools](https://fastapi.tiangolo.com/reference/security/)
14. [FastAPI — OAuth2 with Password and JWT Tokens](https://fastapi.tiangolo.com/tutorial/security/oauth2-jwt/)
15. [PyJWT — API Reference](https://pyjwt.readthedocs.io/en/stable/api.html)
16. [PostgreSQL — Row Security Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)
