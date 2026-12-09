---
doc_id: BE-05
read_date: null
is_read: false
mastery: null
---

# 认证、授权与会话管理

| 基本信息 | 内容 |
|---|---|
| 教程 ID | BE-09 |
| 所属模块 | 03. 后端开发 |
| 学习优先级 | P0（核心） |
| 前置知识 | [BE-07《Web 服务开发》](07-fastapi.md)、[BE-08《数据访问与事务管理》](08-orm-and-migrations.md)、[DB-05《键值存储与缓存》](../02-data/05-key-value-storage-and-caching.md) |
| 技术体系 | FastAPI、Session、JWT、OAuth 2.0、OIDC、RBAC |
| 适用范围 | Web 应用、企业级 AI 应用、RAG、Agent 服务、多租户系统 |
| 最后更新日期 | 2026-12-08 |

## 1. 基本概念与知识体系

在完整的后端系统中，能够正确处理业务请求只是基本要求。服务器还必须判断请求来自哪个用户、用户是否已经登录、是否有权访问指定资源，以及如何维持和终止用户的登录状态。

例如，在一个企业 AI 知识库系统中，用户可以创建对话、上传文档、访问知识库和运行 Agent。系统不仅需要实现这些业务功能，还必须确保用户不能访问其他人的私人对话，不能检索未经授权的企业文档，也不能通过 Agent 间接获得超出自身权限的操作能力。

这些问题分别涉及三个核心概念。

| 概念 | 英文名称 | 解决的问题 |
|---|---|---|
| 身份认证 | Authentication（AuthN） | 你是谁 |
| 授权 | Authorization（AuthZ） | 你可以做什么 |
| 会话管理 | Session Management | 如何维持、更新和终止登录状态 |

![图 1　身份认证、会话管理与授权的关系](assets/09-authentication-and-authorization/01-authentication-session-authorization.svg)

*图 1　身份认证、会话管理与授权的关系*

需要注意，认证主体不仅可以是自然人，也可以是应用程序、服务账户或者其他机器身份。

**认证成功并不代表授权成功。** 一个已经登录的普通用户仍然不能执行管理员操作，而拥有知识库管理权限的用户，也不一定能够管理所有知识库。

在后端开发中，还需要区分几个容易混淆的概念。

| 概念 | 管理对象 |
|---|---|
| 登录 Session | 用户的登录状态 |
| SQLAlchemy Session | ORM 对象与数据库工作单元 |
| AI Conversation | 用户与模型之间的对话 |
| Agent State | 智能体的执行状态 |
| TLS Session | 安全通信相关的密码学状态 |

虽然这些概念都涉及状态管理，但其生命周期、存储方式和职责完全不同。

本篇重点研究身份与权限体系的设计及实现。HTTP、Cookie 和 HTTPS 的通信机制参见 [CS-04《Web 通信协议》](../01-foundations/04-web-protocols.md)；XSS、CSRF 等通用安全问题参见 [EN-03《Web 与应用安全》](../08-engineering/03-application-security.md)。

## 2. 用户身份认证

### 2.1 常见认证方式

身份认证的本质是通过可信证据验证主体所声明的身份。

| 认证方式 | 原理 | 典型应用 |
|---|---|---|
| 密码 | 验证用户掌握的秘密 | 传统账号登录 |
| 一次性验证码（OTP） | 验证短期有效的凭据 | 手机、邮箱验证 |
| TOTP | 基于共享密钥与时间生成验证码 | 身份验证器 |
| Passkey | 基于公钥密码学验证凭据持有权 | 无密码登录 |
| 联合身份认证 | 信任外部身份提供者 | 企业统一登录 |
| API Key | 验证调用方持有的密钥 | 开放 API、模型服务 |
| 客户端证书 | 验证证书及私钥的持有权 | 服务间认证 |

多因素认证（Multi-Factor Authentication，MFA）要求用户提供不同类别的认证因素，例如密码和身份验证器生成的验证码，以降低单个凭据泄露带来的风险。

对于普通 AI 应用，需要重点掌握密码登录和第三方身份登录。Passkey、MFA、证书认证等可以根据项目需求接入成熟的身份服务。

### 2.2 用户账户模型

用户账户是身份管理的基础。通常使用 PostgreSQL 等关系数据库保存长期有效的用户信息。

`users` 表可以包含以下字段：

| 字段 | 含义 |
|---|---|
| `id` | 稳定的用户唯一标识 |
| `username` | 用户名 |
| `email` | 邮箱 |
| `password_hash` | 密码哈希值 |
| `is_active` | 账户是否启用 |
| `email_verified` | 邮箱是否经过验证 |
| `created_at` | 注册时间 |
| `updated_at` | 更新时间 |

用户 ID 应当是稳定的内部标识。邮箱和用户名可能发生变化，因此业务资源归属、权限关联及令牌中的用户标识通常使用 `user_id`。

对于仅通过外部身份提供者登录的账户，可以允许 `password_hash` 为空，并通过独立的外部身份关联表建立映射。

### 2.3 密码哈希与安全存储

服务器验证用户密码时，只需要判断用户提供的密码是否正确，并不需要恢复用户最初设置的密码。因此，密码不应以明文或者可逆加密的形式存储，而应使用专门的密码哈希算法。

编码、加密和哈希是三种不同的技术。

| 技术 | 是否可以恢复原始数据 | 主要用途 |
|---|---|---|
| 编码（Encoding） | 可以 | 格式转换 |
| 加密（Encryption） | 持有相应密钥时可以 | 数据机密性保护 |
| 哈希（Hashing） | 不提供直接逆向恢复机制 | 数据校验、密码验证 |

Base64 属于编码，并不提供密码保护。MD5、SHA-1 和单次 SHA-256 等快速哈希算法也不适合直接存储密码，因为攻击者能够快速枚举候选密码。

专用密码哈希算法通常会引入随机盐值（Salt），并提高计算和内存消耗。

密码哈希过程可以抽象为：

$$
h=\operatorname{KDF}(p,s,\theta)
$$

其中，$p$ 为原始密码，$s$ 为随机盐值，$\theta$ 为算法的成本参数，$h$ 为密码哈希结果。

![图 2　随机 Salt 与密码哈希机制](assets/09-authentication-and-authorization/02-password-salt.svg)

*图 2　随机 Salt 与密码哈希机制*

Salt 不需要保密，可以与哈希结果一起保存。另一个相关概念是 Pepper，即独立于数据库保存的额外秘密值。Pepper 可以提供额外保护，但会增加密钥管理的复杂度。

常见密码哈希算法包括：

| 算法 | 特点 |
|---|---|
| Argon2id | 内存密集型，新建系统优先考虑 |
| scrypt | 通过增加内存消耗提高猜测成本 |
| bcrypt | 成熟的自适应密码哈希算法，常用于已有系统 |
| PBKDF2 | 通过重复计算提高密码猜测成本 |

OWASP 推荐新系统优先采用 Argon2id，并根据硬件资源、登录并发量和安全要求选择成本参数。（参见 [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)。）

### 2.4 Python 中的密码验证

FastAPI 官方教程使用 `pwdlib` 实现密码哈希，并使用 PyJWT 处理 JWT。（参见 [FastAPI OAuth2 with Password and JWT Tokens](https://fastapi.tiangolo.com/tutorial/security/oauth2-jwt/)。）

安装密码哈希库：

```bash
uv add "pwdlib[argon2]"
```

基本使用方式：

```python
from pwdlib import PasswordHash

password_hasher = PasswordHash.recommended()

# 注册时生成密码哈希
hashed_password = password_hasher.hash("example-password")

# 登录时验证密码
is_valid = password_hasher.verify(
    "example-password",
    hashed_password,
)
```

密码哈希库负责生成随机 Salt、执行密码哈希算法以及解析已经保存的哈希字符串，开发者不需要自行实现密码学算法。

### 2.5 注册与登录流程

注册时，后端需要验证用户输入、检查账户唯一性、生成密码哈希，并保存用户信息。

登录时，后端需要根据用户提供的账户标识查询数据库，验证密码、检查账户状态，最后建立登录会话或签发认证令牌。

![图 3　用户登录的基本过程（成功路径）](assets/09-authentication-and-authorization/03-login-flow.svg)

*图 3　用户登录的基本过程（成功路径）*

实际开发中，还应对登录接口实施尝试次数限制，使用不暴露账户是否存在的通用错误信息，并对密码重置、账户禁用、密码修改后的会话撤销等情况进行处理。密码哈希具有较高计算成本，在异步 Web 服务中不应直接占用事件循环长时间执行。

## 3. Cookie 与 Session 会话管理

### 3.1 为什么需要 Session

HTTP 是无状态协议。用户成功登录之后，服务器不会因此自动知道下一次请求来自同一个用户。

为了避免用户每次请求都重新输入密码，系统需要建立一种可以持续使用的认证状态。最传统的实现方式就是 Cookie + 服务端 Session。

其中：

| 概念 | 职责 |
|---|---|
| Cookie | 浏览器保存和携带数据的机制 |
| Session | 服务器维护的用户会话状态 |
| Session ID | 用于定位服务器端 Session 的随机标识 |

Cookie 不等于 Session。Cookie 只是承载数据的一种方式，而 Session 是应用层的状态管理机制。

### 3.2 Cookie + Session 的运行机制

![图 4　基于 Redis 的服务端 Session 认证流程](assets/09-authentication-and-authorization/04-cookie-session-flow.svg)

*图 4　基于 Redis 的服务端 Session 认证流程*

用户登录成功后，服务器生成一个高强度随机 Session ID，并在 Redis 中建立该 ID 与用户认证状态之间的映射关系。

Redis 中的会话数据可以采用如下逻辑结构：

```json
{
  "user_id": "u_1001",
  "created_at": "2026-12-08T01:00:00Z",
  "absolute_expires_at": "2026-12-09T01:00:00Z"
}
```

对应的 Redis Key 可以设计为：

```text
session:<随机会话标识>
```

服务器通过 HTTP 响应首部将 Session ID 交给浏览器。

```http
Set-Cookie: __Host-session=<session-id>; Path=/; HttpOnly; Secure; SameSite=Lax
```

浏览器在满足 Cookie 发送条件的后续请求中自动携带该 Cookie：

```http
GET /api/conversations HTTP/1.1
Cookie: __Host-session=<session-id>
```

服务器根据 Session ID 查询 Redis，恢复当前用户身份，再进行授权检查。

整个过程中，浏览器不需要保存用户密码，也不需要在每次请求时重新进行密码验证。

### 3.3 Session 的存储方式

服务端 Session 可以采用不同的存储方案。

| 存储方式 | 优点 | 局限性 |
|---|---|---|
| 进程内存 | 简单、访问速度快 | 多 Worker 不共享，重启后丢失 |
| 关系数据库 | 支持持久化和事务 | 高频会话访问增加数据库负载 |
| Redis | 共享存储、低延迟、支持 TTL | 引入额外的基础设施依赖 |
| 专用会话服务 | 统一管理多个应用的会话 | 架构和运维成本较高 |

对于部署多个 FastAPI Worker 的应用，通常不应使用普通 Python 字典保存登录会话，因为每个 Worker 都具有独立的进程内存。

![图 5　多 Worker 环境下的共享 Session](assets/09-authentication-and-authorization/05-shared-redis-session.svg)

*图 5　多 Worker 环境下的共享 Session*

将 Session 存储在 Redis 中之后，无论请求被分配给哪个 Worker，都可以通过相同的 Session ID 恢复用户身份。

Redis 的过期、淘汰、持久化和连接管理机制参见 [DB-05《键值存储与缓存》](../02-data/05-key-value-storage-and-caching.md)。

### 3.4 Cookie 的安全属性

用于承载认证凭据的 Cookie，需要设置合理的安全属性。

| 属性 | 作用 |
|---|---|
| `HttpOnly` | 禁止普通 JavaScript 通过 Cookie API 读取该 Cookie |
| `Secure` | 限制 Cookie 通过安全连接发送 |
| `SameSite` | 控制跨站请求携带 Cookie 的行为 |
| `Domain` | 控制 Cookie 的域名范围 |
| `Path` | 控制 Cookie 的发送路径范围 |
| `Max-Age` | 设置 Cookie 的存活时间 |
| `Expires` | 设置 Cookie 的过期时间 |

`SameSite` 主要有三种取值。

| 取值 | 特点 |
|---|---|
| `Strict` | 对跨站发送施加较严格的限制 |
| `Lax` | 允许部分跨站顶层安全方法导航，兼顾常见登录体验 |
| `None` | 允许跨站发送，通常要求同时设置 `Secure` |

对于普通同站点 Web 应用，可以优先考虑 `HttpOnly + Secure + SameSite=Lax`，并结合应用的实际交互方式实施 CSRF 防护。

需要注意，`HttpOnly` 可以降低 JavaScript 直接窃取 Cookie 的风险，但不能阻止恶意脚本利用当前用户的登录状态发送请求。`SameSite` 也不能替代完整的授权检查和必要的 CSRF 防护。

### 3.5 Session 生命周期

Session 不仅需要创建，还需要处理过期、续期和撤销。

![图 6　登录会话的生命周期](assets/09-authentication-and-authorization/06-session-lifecycle.svg)

*图 6　登录会话的生命周期*

常见的生命周期控制包括空闲超时和绝对超时。

| 超时方式 | 含义 | 示例 |
|---|---|---|
| 空闲超时 | 长时间未操作后会话失效 | 30 分钟 |
| 绝对超时 | 自登录以来的最长会话时间 | 24 小时 |
| 主动撤销 | 服务器主动终止会话 | 退出登录、禁用账户 |

上述时间只是设计示例，不是统一标准。

在 Redis 中，可以使用 TTL 实现空闲过期，同时在会话记录中保存绝对过期时间，避免持续访问导致会话无限续期。

用户登录成功或权限级别发生重要变化时，应根据情况重新生成 Session ID，防止会话固定等风险。用户退出登录时，除了清除浏览器 Cookie，还应删除或撤销服务端 Session。（参见 [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)。）

### 3.6 服务端 Session 与客户端 Session

并非所有被称为 Session 的实现都会在服务器保存完整会话状态。

例如，Starlette 提供的 `SessionMiddleware` 使用签名 Cookie 保存会话数据。这种方式可以检测数据是否被篡改，但数据本身并未加密。

| 方案 | 会话数据存放位置 | 撤销特点 |
|---|---|---|
| Redis Session | 服务端 Redis | 可以直接撤销对应会话 |
| 数据库 Session | 服务端数据库 | 可以查询和删除会话记录 |
| 签名 Cookie Session | 客户端 Cookie | 通常需要额外机制实现即时撤销 |

因此，使用 FastAPI 或 Starlette 的 Session 组件时，需要确认它采用的是哪一种状态管理机制，而不能简单地认为所有 Session 都由服务器集中存储。

## 4. Token 与 JWT 认证

### 4.1 什么是 Token

Token（令牌）是一种由可信系统签发、供客户端证明身份或访问权限的凭据。

常见的 Token 有两种表示形式。

| 类型 | 特点 |
|---|---|
| 不透明令牌（Opaque Token） | 本身通常没有可供客户端解释的业务含义，需要查询或内省 |
| 自包含令牌（Self-contained Token） | 包含可验证的声明信息，例如签名 JWT |

在 HTTP API 中，Bearer Token 通常通过 `Authorization` 首部传递。

```http
GET /api/conversations HTTP/1.1
Authorization: Bearer <access-token>
```

Bearer Token 的特点是，持有有效令牌的一方通常就可以使用该令牌访问相应资源，因此必须防止令牌泄露。

### 4.2 什么是 JWT

JWT（JSON Web Token）是一种用于表达声明信息的标准化令牌格式，由 RFC 7519 定义。

日常应用中最常见的是采用 JWS 签名保护的 JWT，其紧凑表示由三个部分构成。

![图 7　签名 JWT 的组成结构](assets/09-authentication-and-authorization/08-jwt-structure.svg)

*图 7　签名 JWT 的组成结构*

**Header（头部）**描述令牌的类型、使用的签名算法等信息。

```json
{
  "alg": "HS256",
  "typ": "JWT"
}
```

**Payload（载荷）**保存令牌声明（Claims），例如用户身份、签发者、过期时间和使用范围。

```json
{
  "sub": "u_1001",
  "iss": "https://auth.example.com",
  "aud": "ai-backend",
  "iat": 1796691600,
  "exp": 1796692500,
  "token_use": "access"
}
```

常用的 JWT Claims 如下。

| Claim | 全称 | 含义 |
|---|---|---|
| `sub` | Subject | 令牌主体 |
| `iss` | Issuer | 签发者 |
| `aud` | Audience | 预期接收方 |
| `iat` | Issued At | 签发时间 |
| `exp` | Expiration Time | 过期时间 |
| `nbf` | Not Before | 最早生效时间 |
| `jti` | JWT ID | 令牌唯一标识 |

`token_use` 是这里用于区分令牌用途的应用自定义字段，并非 JWT 标准注册声明。

**Signature（签名）**用于验证令牌是否由可信签发者签发，以及 Header 和 Payload 是否被篡改。

普通签名 JWT 的 Header 和 Payload 可以通过 Base64URL 解码读取，因此不能在其中保存密码、模型 API Key 等秘密信息。

JWT 支持加密形式，但日常后端认证中的签名 JWT 本身并不提供载荷机密性。

### 4.3 JWT 的签名机制

以 HS256 为例，首先对 Header 和 Payload 进行 Base64URL 编码，再构造待签名消息：

$$
m=\operatorname{Base64Url}(Header)
\;||\;"."\;||\;
\operatorname{Base64Url}(Payload)
$$

使用共享密钥 $k$ 计算消息认证码：

$$
s=\operatorname{HMAC\text{-}SHA256}(k,m)
$$

最终 JWT 由编码后的头部、载荷及签名组成。

常见 JWT 签名算法可以分为对称和非对称两类。

| 算法 | 类型 | 签发 | 验证 |
|---|---|---|---|
| HS256 | 对称 | 共享密钥 | 共享密钥 |
| RS256 | 非对称 | RSA 私钥 | RSA 公钥 |
| ES256 | 非对称 | 椭圆曲线私钥 | 椭圆曲线公钥 |
| EdDSA | 非对称 | 私钥 | 公钥 |

![图 8　JWT 对称签名与非对称签名的区别](assets/09-authentication-and-authorization/10-jwt-signing-algorithms.svg)

*图 8　JWT 对称签名与非对称签名的区别*

对于单体应用，HS256 可以满足许多简单场景。对于多个独立服务共享认证体系的应用，非对称签名通常更加适合，因为各业务服务只需要获得可信公钥，而不需要掌握签发私钥。

### 4.4 JWT 的验证过程

验证 JWT 不能仅仅对 Payload 进行解码，也不能仅仅检查签名是否正确。

完整的验证应当覆盖以下几个层面。

| 验证内容 | 目的 |
|---|---|
| 签名算法 | 仅允许服务端预先配置的算法 |
| 签名 | 验证令牌完整性及可信来源 |
| `iss` | 确认签发者可信 |
| `aud` | 确认令牌允许用于当前服务 |
| `exp`、`nbf` | 确认令牌处于有效时间范围 |
| `sub` | 确认主体标识符合要求 |
| 令牌用途 | 防止 Refresh Token、ID Token 等被错误使用 |
| 当前业务状态 | 根据需要检查账户禁用、会话撤销和权限变化 |

服务端不能直接信任 JWT 自己声明的签名算法，而应通过可信配置限定可接受的算法和密钥。相关安全要求参见 [RFC 8725](https://www.rfc-editor.org/rfc/rfc8725)。

### 4.5 Python 中的 JWT 签发与验证

安装 PyJWT：

```bash
uv add PyJWT
```

以下示例采用 HS256，适用于理解单体应用中的令牌机制。

```python
import os
from datetime import datetime, timedelta, timezone

import jwt

SECRET_KEY = os.environ["JWT_SECRET_KEY"]
ALGORITHM = "HS256"
ISSUER = "https://auth.example.com"
AUDIENCE = "ai-backend"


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


def verify_access_token(token: str) -> dict:
    claims = jwt.decode(
        token,
        SECRET_KEY,
        algorithms=[ALGORITHM],
        issuer=ISSUER,
        audience=AUDIENCE,
        options={
            "require": [
                "sub", "iss", "aud", "iat", "exp"
            ]
        },
    )

    if claims.get("token_use") != "access":
        raise jwt.InvalidTokenError("Invalid token type")

    if not isinstance(claims["sub"], str) or not claims["sub"]:
        raise jwt.InvalidTokenError("Invalid subject")

    return claims
```

`jwt.encode()` 负责生成令牌，`jwt.decode()` 在正常验证配置下负责验证签名和相关声明。

`require` 用于要求指定字段存在，而字段的具体语义仍需要结合验证配置及业务逻辑处理。（参见 [PyJWT API Reference](https://pyjwt.readthedocs.io/en/stable/api.html)。）

实际系统中，签名密钥应由安全随机源生成，具有足够的熵，并通过环境配置或专用密钥管理服务提供，不能使用普通密码或者硬编码在仓库中。

## 5. Access Token、Refresh Token 与会话选型

### 5.1 双 Token 机制

如果 Access Token 的有效期过长，一旦令牌泄露，攻击者便可能在较长时间内使用它。如果有效期过短，用户又需要频繁重新登录。

为了解决这一矛盾，许多系统采用 Access Token + Refresh Token 的设计。

| 对比维度 | Access Token | Refresh Token |
|---|---|---|
| 主要用途 | 访问业务 API | 获取新的 Access Token |
| 有效期 | 相对较短 | 相对较长 |
| 使用位置 | 资源服务器 | 认证服务器 |
| 使用频率 | 高频 | 低频 |
| 撤销需求 | 取决于业务要求 | 通常需要支持撤销 |
| 表示形式 | JWT 或不透明令牌 | JWT 或不透明令牌 |

![图 9　Access Token 与 Refresh Token 的交互过程](assets/09-authentication-and-authorization/12-access-refresh-flow.svg)

*图 9　Access Token 与 Refresh Token 的交互过程*

AT：Access Token；RT：Refresh Token

Refresh Token 不应该作为普通业务 API 的访问凭据，也不应该被随意传递给资源服务器。

### 5.2 Refresh Token Rotation

Refresh Token Rotation（刷新令牌轮换）是指每次成功使用 Refresh Token 时，服务器都会签发新的 Refresh Token，并使旧 Refresh Token 失效。

![图 10　Refresh Token Rotation 与重复使用检测](assets/09-authentication-and-authorization/13-refresh-token-rotation.svg)

*图 10　Refresh Token Rotation 与重复使用检测*

认证服务需要保存令牌家族（Token Family）的关联关系，并通过原子更新等方式保证同一个 Refresh Token 不会被正常消费多次。

对于 OAuth 公共客户端，RFC 9700 要求刷新令牌采用轮换机制或与发送方绑定的保护机制，以检测或防止令牌被重放。（参见 [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700)。）

客户端还需要协调并发刷新。例如，当多个 API 请求同时发现 Access Token 已过期时，不应分别发起互相冲突的刷新操作。

### 5.3 JWT 如何实现退出登录

JWT 的一个重要特点是，业务服务可以在不查询集中式会话存储的情况下验证令牌。

但这一特点也带来了主动撤销问题。

假设某个 JWT 在 15 分钟后过期，用户现在退出登录。如果服务器只是删除客户端保存的 JWT，那么此前已经签发的令牌仍然可能在过期前被其他持有者使用。

常见的处理方式包括：

| 方案 | 机制 | 特点 |
|---|---|---|
| 短有效期 | 等待 Access Token 自然过期 | 简单，但存在撤销延迟 |
| 撤销 Refresh Token | 禁止继续获取新令牌 | 已签发的 AT 不一定立即失效 |
| 撤销列表 | 保存被撤销的 `jti` | 支持指定令牌失效，需要查询状态 |
| 令牌版本 | 比较令牌版本与当前用户状态 | 支持批量撤销用户令牌 |
| 混合会话机制 | JWT 验证后检查服务端会话 | 兼顾分布式验证与即时控制 |

因此，**JWT 的无状态验证能力与即时撤销能力之间存在工程权衡。**

### 5.4 Cookie、Session、Token、JWT 的关系

这几个术语并不属于同一个技术层次。

![图 11　认证凭据的传输、管理与表示层次](assets/09-authentication-and-authorization/14-credential-layers.svg)

*图 11　认证凭据的传输、管理与表示层次*

Cookie 是浏览器的数据携带机制，Session 是会话状态管理机制，Token 是认证或授权凭据，JWT 则是一种令牌格式。

例如，JWT 可以放在 HTTP Authorization 首部中，也可以放在 Cookie 中。服务端 Session ID 同样可以被视为一种不透明的认证凭据。

### 5.5 服务端 Session 与 JWT 的对比

| 对比维度 | 服务端 Session | 自包含 JWT |
|---|---|---|
| 主要状态存储 | 服务端 | 令牌自身 |
| 每次认证 | 查询会话状态 | 验证签名和声明 |
| 主动撤销 | 相对容易 | 通常需要附加机制 |
| 多服务共享 | 依赖共享存储或认证服务 | 可由多个服务独立验证 |
| 权限变化 | 可较快读取最新状态 | 令牌内声明可能过时 |
| 请求体积 | Session ID 通常较短 | JWT 通常较长 |
| 实现复杂度 | 相对直接 | 涉及签发、验证、轮换和撤销 |

JWT 并不天然比 Session 更先进或更安全。对于只有一个浏览器前端和一个后端服务的应用，服务端 Session 可能更加简单。

### 5.6 浏览器中的认证凭据存储

| 存储方式 | 优点 | 主要风险或局限 |
|---|---|---|
| JavaScript 内存 | 不长期持久化 | 页面刷新后丢失，仍受 XSS 影响 |
| LocalStorage | 使用方便，页面刷新后保留 | 恶意 JavaScript 可能直接读取 |
| SessionStorage | 按浏览器标签页保存 | 仍然可以被恶意 JavaScript 读取 |
| HttpOnly Cookie | 限制 JavaScript 直接读取 | 需要考虑 CSRF 和跨站 Cookie 行为 |
| BFF 服务端存储 | 浏览器不直接持有上游令牌 | 增加后端代理和会话管理职责 |

BFF（Backend for Frontend）是一种面向前端提供专用后端接口的架构。在认证场景中，BFF 可以代表浏览器完成 OAuth 授权，并将 Access Token 和 Refresh Token 保存在服务端。

![图 12　基于 BFF 的浏览器认证架构](assets/09-authentication-and-authorization/15-bff-authentication.svg)

*图 12　基于 BFF 的浏览器认证架构*

对于企业管理系统和具有敏感数据的 AI 应用，BFF 或传统服务端 Session 都是值得优先考虑的方案。

## 6. OAuth 2.0 与 OpenID Connect

### 6.1 OAuth 2.0 解决什么问题

OAuth 2.0 是一种委托授权框架，用于允许应用在获得适当授权后访问其他系统中的受保护资源，而不需要直接掌握用户在目标系统中的密码。

例如，一个 AI Agent 应用希望读取用户的 GitHub 仓库。用户可以通过 GitHub 的授权页面授予该应用特定权限，随后应用使用获得的 Access Token 调用 GitHub API。

OAuth 2.0 定义了四种主要角色。

| 角色 | 英文名称 | GitHub 授权示例 |
|---|---|---|
| 资源所有者 | Resource Owner | GitHub 用户 |
| 客户端 | Client | AI Agent 应用 |
| 授权服务器 | Authorization Server | GitHub 授权服务 |
| 资源服务器 | Resource Server | GitHub API |

![图 13　OAuth 2.0 的四种角色](assets/09-authentication-and-authorization/16-oauth-roles.svg)

*图 13　OAuth 2.0 的四种角色*

OAuth 2.0 中还有几个重要概念。

| 概念 | 含义 |
|---|---|
| Client ID | 客户端应用的公开标识 |
| Client Secret | 用于机密客户端认证的秘密 |
| Scope | 客户端请求或获得的授权范围 |
| Redirect URI | 授权结束后返回客户端的地址 |
| Authorization Code | 用于交换令牌的短期授权码 |
| Access Token | 访问资源服务器的凭据 |

Client ID 不需要保密，而 Client Secret 不能暴露在浏览器前端代码或公开仓库中。

Scope 表示授权范围，例如 `documents:read` 或 `repositories:write`。但 Scope 并不自动替代资源所有权、租户成员关系等具体业务授权检查。

### 6.2 OAuth 2.0 的授权方式

| 授权方式 | 适用场景 |
|---|---|
| Authorization Code | Web 应用、移动应用等用户委托授权 |
| Client Credentials | 服务间调用，不涉及终端用户委托 |
| Device Authorization | 电视、CLI 等输入能力受限的设备 |
| Refresh Token | 使用已有授权刷新访问令牌 |
| Implicit Grant | 历史方式，新系统通常不应采用 |
| Resource Owner Password Credentials | 历史方式，现代 OAuth 安全规范要求不再使用 |

AI 全栈开发中，需要重点掌握 Authorization Code + PKCE 和 Client Credentials。

### 6.3 Authorization Code 授权码流程

授权码流程的核心思想是先获得短期授权码，再使用授权码向授权服务器交换真正的访问令牌。

![图 14　Authorization Code + PKCE 授权流程](assets/09-authentication-and-authorization/17-authorization-code-pkce.svg)

*图 14　Authorization Code + PKCE 授权流程*

在该流程中，用户通过授权服务器完成身份认证及授权，客户端接收授权码，再通过 Token Endpoint 获取 Access Token。

授权码通常具有较短的有效期，并且只能成功使用一次。授权码与真正的 Access Token 是两种不同的凭据。

### 6.4 PKCE

PKCE（Proof Key for Code Exchange）是一种将授权码与发起授权事务的客户端绑定起来的机制，主要用于防止授权码被截获后遭到滥用。

客户端首先生成高熵随机字符串 `code_verifier`，再计算：

$$
code\_challenge=
\operatorname{Base64Url}
\left(
\operatorname{SHA256}(code\_verifier)
\right)
$$

发起授权时，客户端发送 `code_challenge`；交换令牌时，再发送原始的 `code_verifier`。

授权服务器重新计算并进行比较，只有验证通过才允许继续交换令牌。

OAuth 授权过程中还需要区分三个容易混淆的安全参数。

| 参数 | 主要作用 |
|---|---|
| PKCE | 绑定授权码与授权事务，防止授权码被滥用 |
| `state` | 将授权响应与客户端发起的事务关联，辅助防止 CSRF |
| `nonce` | 在 OIDC 中将身份令牌与认证事务关联，降低重放风险 |

此外，授权服务器应严格验证已注册的 Redirect URI。

现代 OAuth 实践应优先采用授权码流程及 PKCE。RFC 9700 对公共客户端使用 PKCE 作出明确要求，并推荐机密客户端同样使用。（参见 [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700)。）

### 6.5 Client Credentials

Client Credentials 主要用于服务间认证和授权。

例如，一个后台文档处理 Worker 需要调用企业内部的 Embedding 服务，而不需要代表某个具体用户访问该服务，可以通过自己的客户端身份获取 Access Token。

这里的认证主体是应用或服务，而不是终端用户。

如果任务需要代表用户访问其私人知识库，则不能简单地使用一个具有全局权限的 Client Credentials Token 来替代用户授权。此时应保留并验证用户身份、委托关系和资源权限。

### 6.6 OpenID Connect

OAuth 2.0 的主要职责是授权，而不是为客户端提供标准化的用户登录身份声明。

OpenID Connect（OIDC）是在 OAuth 2.0 基础上建立的身份认证协议，增加了标准化的身份令牌和用户身份验证机制。（参见 [OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html)。）

![图 15　OIDC 与 OAuth 2.0 的关系](assets/09-authentication-and-authorization/20-oidc-oauth.svg)

*图 15　OIDC 与 OAuth 2.0 的关系*

OIDC 中的 ID Token 通常采用 JWT 格式，包含身份提供者签发的用户身份声明。

三类令牌的区别如下。

| 令牌 | 解决的问题 | 主要接收方 |
|---|---|---|
| ID Token | 当前登录用户是谁 | 客户端应用 |
| Access Token | 可以访问哪些受保护资源 | 资源服务器 |
| Refresh Token | 如何继续获取访问令牌 | 授权服务器 |

客户端验证 ID Token 时，需要检查可信签发者、受众、有效期、签名以及适用的 `nonce` 等条件。

ID Token 不应作为普通业务 API 的 Access Token 使用。

### 6.7 第三方登录与本地账户

企业应用通过外部 OIDC 身份提供者登录后，通常仍然需要维护自己的本地用户账户和业务权限。

可以通过 `external_identities` 表建立映射。

| 字段 | 含义 |
|---|---|
| `user_id` | 本地用户 ID |
| `issuer` | 外部身份提供者标识 |
| `subject` | 外部系统中的用户标识 |

其中，`issuer + subject` 应作为外部身份的稳定组合标识，而不应仅凭邮箱相同就自动合并账户。

单点登录（Single Sign-On，SSO）则是指用户通过统一身份提供者完成认证后，可以在多个受信任的应用之间复用登录体验。

OIDC 可以作为 SSO 的技术基础，但统一身份认证并不意味着所有应用共享相同的业务权限，也不意味着退出某个应用时一定会退出所有其他应用。

## 7. 授权与访问控制

### 7.1 授权的基本组成

一次授权决策通常涉及四个核心要素。

| 要素 | 含义 | 示例 |
|---|---|---|
| Subject | 操作主体 | 用户、服务、Agent |
| Action | 请求执行的动作 | 读取、修改、删除 |
| Resource | 被操作的资源 | 文档、知识库、对话 |
| Context | 决策所需的上下文 | 租户、资源所有权、环境条件 |

授权过程可以抽象为：

$$
Decision=P(S,A,R,C)
$$

其中，$P$ 是授权策略，$S$、$A$、$R$、$C$ 分别表示主体、动作、资源和上下文。

授权系统的结果通常是允许或拒绝。没有明确授权时，应默认拒绝访问。（参见 [OWASP Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)。）

### 7.2 常见访问控制模型

| 模型 | 英文名称 | 核心思想 |
|---|---|---|
| ACL | Access Control List | 为具体资源配置访问主体及权限 |
| RBAC | Role-Based Access Control | 通过角色组织和分配权限 |
| ABAC | Attribute-Based Access Control | 根据主体、资源和环境属性判断权限 |
| ReBAC | Relationship-Based Access Control | 根据主体与资源之间的关系判断权限 |

普通 AI 全栈系统通常可以从 RBAC 和资源级授权开始，再根据业务复杂度引入 ABAC 或 ReBAC。

### 7.3 RBAC：基于角色的访问控制

RBAC 的核心思想是将用户与权限解耦，在两者之间增加角色。

用户被分配角色，角色被授予权限，用户通过角色获得相应的操作能力。

![图 16　RBAC 的用户、角色与权限关系](assets/09-authentication-and-authorization/22-rbac-relationships.svg)

*图 16　RBAC 的用户、角色与权限关系*

例如，在一个 AI 知识库系统中，可以定义以下权限。

| 权限标识 | 含义 |
|---|---|
| `chat:use` | 使用 AI 对话 |
| `knowledge_base:read` | 读取知识库 |
| `knowledge_base:write` | 修改知识库 |
| `document:delete` | 删除文档 |
| `agent:execute` | 执行 Agent |
| `user:manage` | 管理用户 |

然后将不同权限组合为角色。

| 权限 | 普通用户 | 知识库管理员 | 系统管理员 |
|---|:---:|:---:|:---:|
| 使用 AI 对话 | ✓ | ✓ | ✓ |
| 读取知识库 | ✓ | ✓ | 按策略 |
| 修改知识库 |  | ✓ | 按策略 |
| 删除文档 |  | ✓ | 按策略 |
| 管理用户 |  |  | ✓ |

这里的角色和权限关系只是示例，系统管理员并不必然拥有全部业务数据的访问权限。

### 7.4 RBAC 的数据库设计

基础 RBAC 通常可以使用五张关系表实现。

![图 17　基础 RBAC 关系数据模型](assets/09-authentication-and-authorization/23-rbac-data-model.svg)

*图 17　基础 RBAC 关系数据模型*

| 数据表 | 职责 |
|---|---|
| `users` | 保存用户 |
| `roles` | 定义角色 |
| `permissions` | 定义具体操作权限 |
| `user_roles` | 建立用户与角色之间的多对多关系 |
| `role_permissions` | 建立角色与权限之间的多对多关系 |

对于简单的允许型 RBAC，用户有效权限可以表示为其所有角色权限的并集。

$$
Permissions(u)=
\bigcup_{r\in Roles(u)}Permissions(r)
$$

在代码中，业务接口一般应检查具体权限，而不是到处硬编码角色名称。

例如，相比直接判断：

```python
user.role == "admin"
```

更推荐按照业务操作判断：

```python
has_permission(user, "document:delete")
```

这样在后续增加新角色或者调整角色权限时，不需要修改大量业务接口。

### 7.5 功能级授权与资源级授权

仅有 RBAC 仍然不足以保护业务资源。

假设所有普通用户都具有 `conversation:read` 权限，那么是否意味着任何普通用户都可以查看其他用户的聊天记录？显然不是。

功能级授权用于判断用户是否可以执行某类操作，资源级授权进一步判断用户是否可以对某个具体资源执行该操作。

| 授权层次 | 示例 |
|---|---|
| 功能级授权 | 用户具有读取对话的权限 |
| 资源级授权 | 用户只能读取自己拥有或被授权共享的对话 |
| 租户级约束 | 用户只能访问所属租户内的资源 |

例如：

```python
can_read = (
    has_permission(user, "conversation:read")
    and conversation.tenant_id == current_tenant.id
    and conversation.owner_id == user.id
)
```

上述条件只是私人对话的简化策略。如果系统支持共享对话、管理员审核等功能，还需要增加相应的访问规则。

缺少资源级授权可能导致水平越权，缺少功能级授权可能导致垂直越权。

### 7.6 ABAC 与 ReBAC

ABAC（基于属性的访问控制）允许系统综合用户、资源和环境属性进行授权决策。

例如，某个用户能否执行设备控制操作，可能同时取决于岗位、设备类别、任务状态和审批状态。

```python
can_execute = (
    user.department == equipment.department
    and user.safety_training_completed
    and task.approval_status == "approved"
)
```

ReBAC（基于关系的访问控制）则通过用户与资源之间的关系进行判断。

例如，一个用户是某个项目的成员，该项目拥有某个知识库，因此用户可能按照关系策略获得知识库的读取权限。

![图 18　基于资源关系的授权](assets/09-authentication-and-authorization/24-rebac.svg)

*图 18　基于资源关系的授权*

实际系统可以组合这些模型。例如，使用 RBAC 管理基本操作权限，使用 ABAC 处理额外约束，使用 ReBAC 管理项目成员及资源共享关系。

## 8. 多租户数据隔离

### 8.1 什么是多租户

多租户（Multi-Tenancy）是指同一套应用系统服务于多个相互独立的组织或客户。

对于企业 AI 平台，每个企业可以拥有自己的用户、知识库、对话、Agent 配置和运行记录。

![图 19　共享应用与租户数据隔离](assets/09-authentication-and-authorization/25-tenant-isolation.svg)

*图 19　共享应用与租户数据隔离*

多个租户可以共享计算资源和应用服务，但其业务数据必须按照系统定义的权限边界进行隔离。

### 8.2 租户成员关系

在多租户系统中，一个用户可能同时属于多个组织，并且在不同组织中具有不同角色。

因此，不能只在用户表中保存一个全局角色字段。

可以采用以下关系设计。

| 数据表 | 主要职责 |
|---|---|
| `users` | 全局用户身份 |
| `tenants` | 企业或组织 |
| `tenant_memberships` | 用户与租户的成员关系 |
| `roles` | 角色定义 |
| `membership_roles` | 租户成员的角色分配 |
| `role_permissions` | 角色与权限关系 |

例如，Alice 在租户 A 中是管理员，在租户 B 中只是普通成员。

授权时必须结合当前租户计算权限，而不能将 Alice 在租户 A 中的管理员权限直接应用于租户 B。

### 8.3 当前租户的确定

当前租户可以通过请求路径、域名、请求首部或者认证状态进行选择。

```http
GET /api/tenants/tenant-a/conversations
Authorization: Bearer <access-token>
```

这里的 `tenant-a` 只是客户端提出的租户选择。

服务端仍然需要验证当前用户是否是该租户的有效成员，是否具有相应权限，不能仅因为客户端提供了某个租户 ID 就信任其身份。

### 8.4 数据查询中的租户隔离

对于共享数据库、共享数据表的多租户方案，通常需要为租户所属业务数据增加 `tenant_id` 字段。

例如：

```sql
SELECT id, title, created_at
FROM conversations
WHERE tenant_id = :tenant_id
  AND owner_id = :user_id
  AND id = :conversation_id;
```

这里的 `tenant_id` 必须来自已经验证的租户上下文，`user_id` 必须来自可信认证结果。

在应用层，Repository 或 Service 可以统一接收可信身份上下文，从而避免业务代码随意使用客户端提交的用户和租户标识。

### 8.5 PostgreSQL Row-Level Security

PostgreSQL 提供行级安全策略（Row-Level Security，RLS），可以根据数据库角色或策略条件限制哪些数据行允许被读取和修改。

RLS 可以作为应用层租户隔离的额外保护措施。例如，当应用代码遗漏某个租户过滤条件时，数据库层策略仍可能阻止跨租户访问。

但是，RLS 并不是自动实现租户隔离的开关。它需要正确配置数据库角色、访问策略及当前租户上下文。表所有者通常可以绕过 RLS，拥有 `BYPASSRLS` 权限的角色和超级用户也可以绕过限制。（参见 [PostgreSQL Row Security Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)。）

如果通过连接池使用数据库连接，还需要避免租户上下文在连接复用过程中污染其他请求。因此，租户上下文通常应绑定到事务等明确的执行范围。

### 8.6 多租户架构选型

| 隔离方式 | 特点 | 适用场景 |
|---|---|---|
| 共享数据库、共享表 | 使用 `tenant_id` 隔离 | 大量中小租户 |
| 共享数据库、独立 Schema | 每个租户拥有独立 Schema | 需要更明确的数据组织边界 |
| 独立数据库 | 每个租户使用独立数据库 | 高隔离要求、独立运维需求 |

隔离程度越高，往往也意味着更高的资源、迁移、备份及运维成本。

对于一般 AI 应用，可以从共享数据库与明确的租户字段开始，同时根据数据敏感程度和企业要求选择更严格的隔离方案。

## 9. FastAPI 中的认证与授权实现

### 9.1 FastAPI 安全组件

FastAPI 提供了一些用于提取认证凭据和声明接口安全要求的组件。

| 组件 | 职责 |
|---|---|
| `HTTPBearer` | 提取 Bearer Token |
| `HTTPBasic` | 提取 HTTP Basic 认证凭据 |
| `APIKeyHeader` | 从请求首部提取 API Key |
| `APIKeyCookie` | 从 Cookie 提取凭据 |
| `OAuth2AuthorizationCodeBearer` | 描述授权码认证方案并提取 Bearer Token |
| `Security` | 声明安全依赖及 OAuth Scope |
| `SecurityScopes` | 获取当前安全依赖要求的 Scope |

这些组件主要承担凭据提取、依赖集成以及 OpenAPI 安全契约描述等职责，并不会自动完成完整的身份验证、用户管理和业务授权。（参见 [FastAPI Security](https://fastapi.tiangolo.com/reference/security/)。）

### 9.2 基于依赖注入的认证架构

FastAPI 中的认证逻辑通常可以组织为一组具有明确职责的依赖函数。

![图 20　FastAPI 的认证与授权依赖链](assets/09-authentication-and-authorization/26-fastapi-auth-layers.svg)

*图 20　FastAPI 的认证与授权依赖链*

FastAPI 的依赖注入机制参见 [BE-07《Web 服务开发》](07-fastapi.md)。这里重点关注如何利用依赖机制实现可信身份恢复及权限检查。

### 9.3 提取与验证 Access Token

下面复用第 4 节中的 `verify_access_token()` 函数，实现认证依赖。

```python
from typing import Annotated

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import (
    HTTPAuthorizationCredentials,
    HTTPBearer,
)

bearer_scheme = HTTPBearer(auto_error=False)


def unauthorized() -> HTTPException:
    return HTTPException(
        status_code=401,
        detail="Invalid or missing credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )


def get_current_user_id(
    credentials: Annotated[
        HTTPAuthorizationCredentials | None,
        Depends(bearer_scheme),
    ],
) -> str:
    if credentials is None:
        raise unauthorized()

    try:
        claims = verify_access_token(
            credentials.credentials
        )
    except jwt.InvalidTokenError:
        raise unauthorized()

    return claims["sub"]
```

通过这段代码，后端可以从已经验证的令牌中取得可信用户标识，而不是直接相信前端传入的 `user_id`。

### 9.4 获取当前用户与权限检查

验证令牌之后，系统可以根据业务要求进一步查询当前账户状态。

以下为结构化示例，其中 `User`、`get_db()` 和 `find_user()` 由应用的数据模型及数据访问层提供。

```python
from sqlalchemy.orm import Session


def get_current_user(
    user_id: Annotated[
        str, Depends(get_current_user_id)
    ],
    db: Annotated[Session, Depends(get_db)],
) -> User:

    user = find_user(db, user_id)

    if user is None or not user.is_active:
        raise unauthorized()

    return user
```

通过依赖函数，可以统一封装功能权限检查。

```python
def require_permission(permission: str):

    def check(
        user: Annotated[
            User, Depends(get_current_user)
        ],
    ) -> User:

        if not has_permission(user, permission):
            raise HTTPException(
                status_code=403,
                detail="Permission denied",
            )

        return user

    return check
```

上述 `has_permission()` 表示应用自身实现的授权策略。在多租户系统中，它需要基于已验证的租户成员关系计算，而不能只查询用户的全局角色。

接口可以通过依赖声明权限要求：

```python
@app.get("/admin/users")
def list_users(
    user: Annotated[
        User,
        Depends(require_permission("user:manage")),
    ],
):
    return user_service.list_users()
```

这样，业务路由不需要重复编写认证和通用权限检查逻辑。

### 9.5 资源级授权的实现

对于访问具体业务资源的接口，不能只检查用户是否登录。

以下示例假设对话属于特定租户及用户。`get_current_membership()` 已经负责验证当前用户在目标租户中的有效成员关系。

```python
@app.get(
    "/tenants/{tenant_id}/conversations/{conversation_id}"
)
def get_conversation(
    conversation_id: str,
    membership: Annotated[
        TenantMembership,
        Depends(get_current_membership),
    ],
    db: Annotated[Session, Depends(get_db)],
):
    if not membership.has_permission(
        "conversation:read"
    ):
        raise HTTPException(
            status_code=403,
            detail="Permission denied",
        )

    stmt = select(Conversation).where(
        Conversation.id == conversation_id,
        Conversation.tenant_id == membership.tenant_id,
        Conversation.owner_id == membership.user_id,
    )

    conversation = db.scalar(stmt)

    if conversation is None:
        raise HTTPException(
            status_code=404,
            detail="Conversation not found",
        )

    return ConversationResponse.model_validate(
        conversation,
        from_attributes=True,
    )
```

该示例采用私人对话的资源访问规则：只有拥有基本读取权限、属于对应租户且为对话所有者的用户才能读取该对话。

实际系统中，可以将资源查询与资源级授权进一步封装到 Service 或 Repository 中，确保 HTTP 接口、后台 Worker 和 Agent 工具调用采用一致的授权规则。

### 9.6 401 与 403

| 状态码 | 含义 | 常见情况 |
|---|---|---|
| 401 Unauthorized | 缺少有效认证凭据 | 未登录、Token 过期、Session 失效 |
| 403 Forbidden | 服务器拒绝当前操作 | 已登录但缺少相应权限 |
| 404 Not Found | 资源不存在或不对调用者暴露 | 资源不存在、隐藏无权访问的资源 |

Bearer Token 的 401 响应应提供适当的 `WWW-Authenticate` 首部。客户端可以根据认证错误决定是否刷新凭据或重新登录，但不应将所有 403 错误视为登录过期。

### 9.7 Middleware、Dependency 与业务授权

| 实现位置 | 主要职责 |
|---|---|
| Middleware | 全局请求预处理、身份上下文提取等通用逻辑 |
| Dependency | 路由级认证、功能权限及租户上下文检查 |
| Service | 业务规则、资源级授权 |
| Repository | 带有可信访问范围的数据查询与操作 |
| Database | RLS、数据库权限等额外隔离机制 |

认证可以通过通用组件集中实现，但细粒度授权通常需要结合具体业务资源，因此不能全部交给 Middleware。

## 10. AI 应用中的认证授权架构

### 10.1 认证服务与数据存储的分工

对于一个 React + FastAPI + PostgreSQL + Redis 的 AI 应用，可以采用以下基础架构。

![图 21　AI 全栈系统的认证授权架构](assets/09-authentication-and-authorization/29-ai-auth-architecture.svg)

*图 21　AI 全栈系统的认证授权架构*

PostgreSQL 负责保存用户、角色、权限、租户及资源归属等长期有效的数据。Redis 负责保存登录会话、刷新令牌状态、权限缓存和其他短期认证状态。

FastAPI 负责恢复可信身份并执行授权策略，RAG、对话和 Agent 等业务模块基于统一身份上下文访问各自资源。

常见的认证相关接口可以设计为：

| HTTP 方法 | 接口 | 职责 |
|---|---|---|
| POST | `/auth/register` | 注册账户 |
| POST | `/auth/login` | 建立登录状态 |
| POST | `/auth/logout` | 终止登录状态 |
| POST | `/auth/refresh` | 刷新令牌（Token 方案） |
| GET | `/auth/me` | 获取当前用户信息 |
| GET | `/auth/oidc/login` | 发起 OIDC 登录 |
| GET | `/auth/oidc/callback` | 处理 OIDC 回调 |

并不是每个认证方案都需要实现上述所有接口。例如，纯服务端 Session 系统可能不需要独立的 Refresh Token 接口。

### 10.2 权限缓存与一致性

如果每次请求都通过多张数据库表重新计算权限，可能产生额外的数据库查询开销。因此，部分系统会使用 Redis 缓存用户有效权限。

但是，权限缓存与普通业务缓存存在一个重要区别：过时的业务数据可能导致显示错误，而过时的权限数据可能导致未经授权的访问。

例如，某个用户的管理员权限已经被撤销，但缓存仍然保留原来的权限集合。

常见处理策略包括设置较短的缓存有效期、权限修改后主动失效缓存、使用权限版本号，以及对高风险操作直接查询可信状态。

对权限实时性要求较高的操作，不应单纯依赖长时间有效的缓存或 JWT 内的角色声明。

### 10.3 RAG 系统中的权限继承

RAG 系统不能只保护知识库列表，还需要保护实际检索的数据。

![图 22　RAG 检索过程中的权限约束](assets/09-authentication-and-authorization/30-rag-permission-filter.svg)

*图 22　RAG 检索过程中的权限约束*

如果用户没有某个文档的访问权限，该文档的内容就不应进入模型上下文。不能先将所有企业文档提供给模型，再依赖 Prompt 要求模型不要泄露其中的敏感信息。

因此，租户和资源访问权限需要覆盖文档元数据、向量索引、原始文件、检索缓存和引用来源，而不仅仅是关系数据库中的知识库记录。

RAG 的具体安全设计参见 [EN-04《AI 应用安全》](../08-engineering/04-ai-security.md)。

### 10.4 Agent 中的权限传递

Agent 的执行权限必须建立在可信的用户身份、委托关系和系统策略之上。

例如，用户要求 Agent 查询生产数据并生成报告。Agent 可以根据任务选择数据库查询工具、文档检索工具和报告生成工具，但工具执行服务仍需要判断该用户是否有权访问对应的数据。

![图 23　Agent 工具调用中的授权检查](assets/09-authentication-and-authorization/31-agent-authorization.svg)

*图 23　Agent 工具调用中的授权检查*

Agent 的模型决策不能自行提升用户权限。模型生成的用户 ID、租户 ID 和权限声明不能直接作为可信认证信息。

对于后台运行的长时间 Agent 任务，还需要保存任务发起者、租户、授权范围等可信信息，并在执行敏感操作时重新判断必要的权限。

用户退出登录、账户被禁用或权限发生变化后，正在执行的任务是否需要停止，应根据任务性质和系统安全策略确定。

Agent 的执行隔离、工具权限约束及人工审批机制参见 [AG-07《Agent Harness 与人机协同》](../07-agent/07-agent-harness.md)。

### 10.5 认证方案的工程选型

| 应用场景 | 优先考虑的方案 |
|---|---|
| 普通 React + FastAPI Web 应用 | Cookie + 服务端 Session |
| 多 Worker Web 应用 | Cookie + Redis Session |
| 移动端和多客户端 API | Access Token + Refresh Token |
| 分布式业务服务 | 受众受限的签名 JWT 或不透明令牌 |
| 企业统一登录 | OIDC + 企业身份提供者 |
| 用户授权访问第三方资源 | OAuth 2.0 |
| 服务间访问 | Client Credentials 或工作负载身份 |
| 需要即时撤销的应用 | 服务端会话或混合认证方案 |

对于需要企业 SSO、MFA、用户生命周期管理的复杂应用，可以考虑使用成熟的身份服务，例如 Keycloak、Authentik 或云厂商提供的身份平台，而不是从头实现完整的 OAuth 2.0 和 OIDC 授权服务器。

即使采用外部身份服务，业务系统仍然需要负责自身的租户隔离、资源级授权和数据访问策略。

## 11. 知识自检

**认证与会话管理**

- [ ] 区分 Authentication、Authorization 与 Session Management
- [ ] 解释密码哈希、Salt 与 Argon2id 的作用
- [ ] 完整描述 Cookie + Redis Session 的运行过程
- [ ] 理解 Cookie 安全属性与会话生命周期

**JWT 与 Token**

- [ ] 解释 JWT 的 Header、Payload 和 Signature
- [ ] 区分对称签名与非对称签名
- [ ] 掌握 JWT 的完整验证要求
- [ ] 理解 Access Token、Refresh Token 及令牌轮换
- [ ] 比较 Session 与 JWT 的主动撤销能力

**OAuth 2.0 与 OIDC**

- [ ] 理解 OAuth 2.0 的四种角色
- [ ] 描述 Authorization Code + PKCE 流程
- [ ] 区分 Client ID、Client Secret、Scope、state 和 nonce
- [ ] 区分 OAuth 2.0、OIDC 与 SSO
- [ ] 区分 ID Token、Access Token 和 Refresh Token

**授权与多租户**

- [ ] 理解 RBAC、ABAC 与 ReBAC
- [ ] 设计基础 RBAC 数据表
- [ ] 区分功能级授权与资源级授权
- [ ] 理解租户成员关系和租户级角色
- [ ] 理解应用层数据隔离与 PostgreSQL RLS 的关系

**后端与 AI 工程应用**

- [ ] 使用 FastAPI 依赖注入组织认证和授权
- [ ] 正确区分 401、403 与 404
- [ ] 理解权限缓存与撤销一致性
- [ ] 理解 RAG 检索和 Agent 工具执行的权限边界
- [ ] 根据应用架构选择合理的认证方案

## 参考资料

| 资料 | 主要内容 |
|---|---|
| [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) | 用户认证安全 |
| [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) | 密码哈希与安全存储 |
| [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) | 会话管理安全 |
| [OWASP Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) | 授权设计原则 |
| [RFC 7519](https://www.rfc-editor.org/rfc/rfc7519) | JWT 标准 |
| [RFC 8725](https://www.rfc-editor.org/rfc/rfc8725) | JWT 安全实践 |
| [RFC 6749](https://www.rfc-editor.org/rfc/rfc6749) | OAuth 2.0 授权框架 |
| [RFC 6750](https://www.rfc-editor.org/rfc/rfc6750) | Bearer Token |
| [RFC 7636](https://www.rfc-editor.org/rfc/rfc7636) | PKCE |
| [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700) | OAuth 2.0 安全实践 |
| [OpenID Connect Core 1.0](https://openid.net/specs/openid-connect-core-1_0.html) | OIDC 核心规范 |
| [FastAPI Security](https://fastapi.tiangolo.com/reference/security/) | FastAPI 安全组件 |
| [PyJWT API Reference](https://pyjwt.readthedocs.io/en/stable/api.html) | JWT 签发与验证 |
| [PostgreSQL Row Security Policies](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) | 行级安全策略 |
