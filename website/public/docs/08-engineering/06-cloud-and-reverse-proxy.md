---
read_date: null
is_read: false
mastery: null
---

# 云服务与反向代理

- **教程 ID：** EN-06
- **所属模块：** 09-engineering（工程化、部署与安全）
- **学习优先级：** P1（进阶）
- **前置知识：** [EN-05《Docker 与 Docker Compose》](05-docker-and-compose.md)、[CS-04《Web 通信协议》](../01-foundations/04-web-protocols.md)
- **适用范围：** 云服务器、Nginx、Web 应用部署与 AI 应用服务部署。
- **参考资料查阅日期：** 2026 年 12 月 1 日。
- **最后更新日期：** 2026-12-01

## 1. 学习目标与适用范围

在前面的教程中，我们已经学习了如何使用 React 开发前端、使用 FastAPI 开发后端，以及如何通过 Docker Compose 将前端、后端、数据库等组件组织起来。

但是，一个能够在本地正常运行的 AI 应用，并不意味着它已经具备对外提供服务的能力。要让其他用户通过互联网访问应用，还需要解决服务器资源、网络访问、域名解析、HTTPS 加密、请求转发及静态资源托管等问题。

本篇主要学习以下内容：

| 知识模块 | 学习内容 | 掌握程度 |
|---|---|---|
| 云服务 | 云服务器、云计算服务模式、常见云资源 | 理解 |
| 云网络 | 公网 IP、私网 IP、VPC、安全组、防火墙 | 掌握 |
| 域名 | DNS 解析与域名绑定 | 掌握 |
| 反向代理 | 正向代理、反向代理、请求转发 | 掌握 |
| Nginx | 配置结构、静态资源、API 转发 | 重点掌握 |
| HTTPS | SSL/TLS 证书、TLS 终止 | 掌握 |
| AI 服务部署 | SSE、WebSocket、代理缓冲与超时 | 重点掌握 |
| 云存储 | 对象存储、CDN 的基本用途 | 理解 |
| 部署架构 | 单服务器部署、托管服务、多实例部署 | 理解 |

对于 AI 全栈开发工程师而言，学习云服务的主要目标是理解应用如何从本地开发环境进入生产环境，并具备基本的部署架构设计和故障分析能力，而不是成为专业的云计算运维工程师。

本篇不深入讲解云厂商专有产品操作、虚拟化底层实现、TLS 密码学、Kubernetes 集群运维及复杂的云网络架构。

## 2. 云计算与云服务

### 2.1 什么是云计算

云计算（Cloud Computing）是指通过网络按需获取计算、存储、网络、数据库等 IT 资源的服务模式。

传统部署方式需要企业自行购买服务器、建设机房、配置网络及维护硬件。云计算则将这些基础设施交给云服务提供商管理，开发人员可以根据业务需求申请和使用相应资源。

常见云服务提供商包括 AWS、Microsoft Azure、Google Cloud、阿里云、腾讯云和华为云。虽然不同厂商的产品名称存在差异，但其核心技术概念基本一致。

### 2.2 云计算的三种服务模式

根据云服务提供商所承担的管理职责，可以将经典云计算服务模式划分为 IaaS、PaaS 和 SaaS。

![不同云计算服务模式的管理职责](assets/06-cloud-and-reverse-proxy/01-cloud-service-models.svg)

*图 1　典型云服务模式的技术管理分工。具体职责随产品而变化，用户始终需要承担相应的数据安全、账号和权限管理责任。*

| 服务模式 | 全称 | 核心特点 | 典型示例 |
|---|---|---|---|
| IaaS | Infrastructure as a Service | 提供基础计算、存储与网络资源 | AWS EC2、阿里云 ECS |
| PaaS | Platform as a Service | 提供应用运行和部署平台 | Heroku、Google App Engine |
| SaaS | Software as a Service | 直接提供可使用的软件 | 在线办公软件、在线 CRM |

对于 AI 全栈开发，IaaS 和 PaaS 是主要关注对象。

使用 IaaS 时，开发者通常需要自行配置 Linux、Docker、Nginx 和应用运行环境。使用 PaaS 时，平台通常能够承担部分应用构建、HTTPS、服务运行和扩缩容工作，从而降低部署和维护成本。

Serverless（无服务器计算）也是常见的云计算模式，其特点是进一步抽象服务器管理，按平台规定的执行方式和资源使用情况运行应用。它并不意味着不存在服务器，而是开发者无需直接管理底层服务器。

对于具有长时间推理、SSE 连接或持续运行 Agent 的应用，选择 Serverless 服务前需要特别关注执行时长、连接时长和资源限制。

### 2.3 常见云服务及其职责

一个完整的 AI 应用通常会使用以下几类云服务。

| 服务类型 | 主要作用 | AI 应用场景 |
|---|---|---|
| 云服务器 | 提供 CPU、内存和操作系统 | 运行 FastAPI、Agent、Nginx |
| GPU 云服务器 | 提供 GPU 计算资源 | 本地大模型推理、Embedding、视觉模型 |
| 云数据库 | 提供托管数据库 | PostgreSQL、用户数据、会话记录 |
| 云缓存 | 提供托管缓存服务 | Redis、缓存、任务状态 |
| 对象存储 | 存储大量文件和非结构化数据 | PDF、图片、知识库原始文档 |
| 负载均衡 | 将请求分发给多个服务实例 | 多实例后端部署 |
| CDN | 加速内容分发 | 前端静态资源、图片和公开文件 |
| 容器镜像仓库 | 存储与分发容器镜像 | Docker 镜像发布 |
| 密钥管理服务 | 管理敏感配置与密钥 | LLM API Key、数据库凭据 |
| 日志与监控服务 | 收集运行信息和性能指标 | 服务异常、资源消耗、调用延迟 |

云服务器只是云服务的一部分。实际工程中，可以自行部署部分组件，同时使用云厂商提供的托管数据库、对象存储等服务。

### 2.4 云服务器的资源选择

云服务器的主要配置包括：

| 资源 | 主要影响 |
|---|---|
| vCPU | 并发处理、计算任务、文档解析 |
| RAM | 应用进程、缓存、数据处理能力 |
| GPU 与显存 | 模型推理及 GPU 加速任务 |
| 云硬盘 | 系统文件、数据库、持久化数据 |
| 网络带宽 | 文件传输、并发访问、网络吞吐 |
| 公网 IP | 公网访问能力 |
| 地域与可用区 | 网络延迟、资源可用性、故障隔离 |

对于主要调用第三方 LLM API 的 AI 应用，后端通常不需要 GPU 云服务器。只有在自行部署模型、运行 GPU 加速算法等情况下，才需要根据模型规模、并发量及显存需求选择 GPU 资源。

云服务器的费用也不一定包含全部部署成本，还可能涉及公网流量、云硬盘、数据库、对象存储、负载均衡和模型 API 调用费用。

## 3. 云网络与服务器访问

### 3.1 公网 IP、私网 IP 与本地回环地址

云服务部署过程中，需要明确不同网络地址的访问范围。

| 地址类型 | 示例 | 用途 |
|---|---|---|
| 公网 IP | `203.0.113.10` | 通过互联网访问服务器，此处为文档示例地址 |
| 私网 IP | `10.0.1.20` | 云网络内部服务通信 |
| 本地回环地址 | `127.0.0.1` | 当前主机或容器内部通信 |
| 通配监听地址 | `0.0.0.0` | 监听当前网络命名空间中的所有 IPv4 接口 |
| Docker 服务名称 | `backend` | Docker 网络内部服务发现 |

其中，`0.0.0.0` 是服务监听时使用的特殊地址，并不是浏览器应当访问的目标地址。

假设 FastAPI 在 Docker 容器中监听 `0.0.0.0:8000`，它可以接受来自相应容器网络的请求，但是否能够通过公网访问，还取决于 Docker 端口映射、云网络路由和防火墙配置。

### 3.2 VPC 与子网

虚拟私有云（Virtual Private Cloud，VPC）是云平台提供的逻辑隔离网络。开发者可以在其中部署服务器、数据库等资源，并配置 IP 地址范围、子网、网络路由和访问策略。

子网（Subnet）是 VPC 中进一步划分的地址范围。常见部署方式是将互联网入口组件部署在具备公网连接条件的网络中，将数据库及内部服务部署在私有网络中。

![基于 VPC 的典型公网入口与内部服务隔离架构](assets/06-cloud-and-reverse-proxy/02-vpc-network.svg)

*图 2　基于 VPC 的典型公网入口与内部服务隔离架构*

公共子网与私有子网的区别主要取决于网络路由，而不是服务器的操作系统或运行的软件。公共子网中的服务器也需要满足公网地址、安全策略等条件，才能被互联网直接访问。

私有子网中的后端服务如果需要调用外部 LLM API，通常可以通过 NAT 网关等出口机制访问互联网，无需因此对公网开放入站访问。参见 [AWS VPC](https://docs.aws.amazon.com/vpc/latest/userguide/what-is-amazon-vpc.html) 和 [AWS Subnets](https://docs.aws.amazon.com/vpc/latest/userguide/configure-subnets.html)。

### 3.3 地域与可用区

云平台通常使用地域（Region）和可用区（Availability Zone，AZ）组织基础设施。

- **地域：** 云资源所在的地理区域，影响用户访问延迟、数据合规和服务可用范围。
- **可用区：** 同一地域内具有一定故障隔离能力的基础设施区域。

跨可用区部署可以降低单个可用区故障对整个系统的影响，但也可能增加网络通信和部署复杂度。

对于初期学习和小规模应用，通常不需要一开始就采用多地域、多可用区架构。

### 3.4 安全组与防火墙

安全组（Security Group）是云平台中用于控制云资源网络流量的安全机制，通常根据来源地址、目标地址、协议和端口等条件决定是否允许通信。参见 [AWS Security Groups](https://docs.aws.amazon.com/vpc/latest/userguide/vpc-security-groups.html)。

操作系统防火墙则工作在服务器自身，例如 Linux 中的 UFW、iptables 和 nftables。

二者属于不同层次的网络安全控制。

![外部请求进入容器化应用时的典型网络控制层次](assets/06-cloud-and-reverse-proxy/03-network-access-layers.svg)

*图 3　外部请求进入容器化应用时的典型网络控制层次*

对于采用 Nginx 作为公网入口的 AI 应用，端口开放策略通常如下：

| 端口 | 服务 | 公网访问策略 |
|---|---|---|
| 22 | SSH | 仅允许可信管理地址，或使用私网管理通道 |
| 80 | HTTP | 按需开放，用于重定向或证书验证 |
| 443 | HTTPS | 开放给应用用户 |
| 8000 | FastAPI | 不直接对公网开放 |
| 5432 | PostgreSQL | 仅允许必要的内部服务访问 |
| 6379 | Redis | 仅允许必要的内部服务访问 |
| 11434 | Ollama | 通常仅在内部网络开放 |

需要特别注意，Docker 会为桥接网络和端口发布配置相应的防火墙规则。在某些 Linux 配置下，Docker 发布的端口可能绕过常规 UFW 入站规则，因此不能只依赖 UFW 判断容器是否对公网暴露。参见 [Docker Port Publishing and Mapping](https://docs.docker.com/engine/network/port-publishing/) 和 [Docker Packet Filtering and Firewalls](https://docs.docker.com/engine/network/packet-filtering-firewalls/)。

更直接的做法是：不需要对外访问的容器，不发布宿主机端口。

**公网入口最小化是云服务部署的重要安全原则。**

## 4. 域名与 DNS 解析

### 4.1 域名与 IP 地址

域名（Domain Name）是用于标识网络服务的易读名称。例如：

```text
example.com
app.example.com
api.example.com
```

DNS（Domain Name System，域名系统）负责将域名解析为相应的网络地址或其他 DNS 记录。

DNS 的基础机制已经在 [CS-03《计算机网络》](../01-foundations/03-computer-networks.md) 中讲解，本篇主要关注部署时需要使用的 DNS 记录。

### 4.2 常用 DNS 记录

| 记录类型 | 作用 | 示例 |
|---|---|---|
| A | 将域名指向 IPv4 地址 | `app.example.com` → `203.0.113.10` |
| AAAA | 将域名指向 IPv6 地址 | `app.example.com` → IPv6 地址 |
| CNAME | 将域名指向另一个域名 | `app.example.com` → 云平台提供的域名 |
| TXT | 保存文本信息 | 域名所有权验证、证书验证 |
| NS | 指定负责域名解析的名称服务器 | DNS 服务商的名称服务器 |

DNS 记录还具有 TTL（Time to Live，生存时间），用于控制相应记录可以被缓存的时间。因此，修改 DNS 记录后，部分用户可能仍然访问旧地址，直至缓存更新。

DNS 只负责名称解析，不负责根据 URL 路径将请求分配给不同应用。

例如，以下两个地址可以解析到同一台服务器：

```text
https://app.example.com/
https://app.example.com/api/chat
```

真正决定第一个请求返回前端网页、第二个请求交给 FastAPI 的，是 Nginx 等应用入口组件。

### 4.3 从域名到应用服务的过程

![从域名解析到 HTTPS 连接与应用请求分流](assets/06-cloud-and-reverse-proxy/04-dns-request-flow.svg)

*图 4　从域名解析到 HTTPS 连接与应用请求分流*

整个过程可以划分为三个阶段：DNS 负责找到服务地址，HTTPS 负责建立安全通信，反向代理负责处理和分发应用请求。

## 5. 正向代理与反向代理

### 5.1 什么是代理服务器

代理服务器（Proxy Server）是一种位于通信双方之间的中间服务。它接收一方的请求，根据配置进行处理，再向另一方发送请求并返回结果。

根据代理服务主要代表哪一方，可以分为正向代理和反向代理。

### 5.2 正向代理

正向代理（Forward Proxy）主要代表客户端访问目标服务器。

例如，企业内部计算机通过统一网络代理访问外部互联网，代理服务器可以执行访问控制、流量审计或缓存等操作。

### 5.3 反向代理

反向代理（Reverse Proxy）主要代表服务端接收客户端请求，并将请求转发给内部应用服务器。

客户端访问的是统一的服务入口，通常不需要了解实际后端服务器的地址、数量及内部网络结构。

![正向代理与反向代理的核心区别](assets/06-cloud-and-reverse-proxy/05-forward-and-reverse-proxy.svg)

*图 5　正向代理与反向代理的核心区别*

两者的主要区别如下：

| 对比维度 | 正向代理 | 反向代理 |
|---|---|---|
| 主要代表对象 | 客户端 | 服务端 |
| 部署目的 | 管理客户端的外部访问 | 管理服务端的外部入口 |
| 客户端是否通常需要感知代理 | 是 | 否 |
| 主要用途 | 网络访问控制、统一出口 | 请求转发、HTTPS、负载均衡 |
| AI 应用场景 | 企业服务统一访问外部 API | AI 应用统一提供公网访问入口 |

### 5.4 为什么 AI 应用需要反向代理

假设一个 AI 应用包括以下组件：

```text
React 前端
FastAPI 后端       :8000
Agent 服务        :8001
PostgreSQL        :5432
Redis             :6379
```

如果直接将这些服务分别暴露到公网，不仅会增加网络配置和安全管理的复杂度，还会使客户端依赖内部服务地址。

反向代理可以提供统一入口：

| 外部请求 | 内部处理方式 |
|---|---|
| `/` | 返回 React 前端页面 |
| `/assets/` | 返回 JavaScript、CSS 等静态资源 |
| `/api/chat` | 转发给 FastAPI |
| `/api/agents/` | 转发给负责 Agent 业务的后端 |
| `/ws/` | 转发 WebSocket 连接 |

反向代理的主要价值包括统一服务入口、集中管理 HTTPS、隐藏内部部署结构、按域名或路径路由请求、提供基础流量控制，以及支持后端服务扩展。

不过，反向代理并不是应用认证和授权的替代品。FastAPI 仍然需要验证用户身份、资源访问权限和业务操作权限。

## 6. Nginx 基础

### 6.1 什么是 Nginx

Nginx 是一种常用的 Web 服务器和反向代理服务器，可以承担静态资源服务、HTTP 请求转发、负载均衡和 HTTPS 入口管理等职责。

在 AI 全栈开发中，可以将 Nginx 理解为应用系统的网络入口层。

Nginx 通常由 Master Process（主进程）和 Worker Process（工作进程）组成。主进程负责配置管理和工作进程管理，工作进程采用事件驱动机制处理网络连接与请求。参见 [Nginx Beginner's Guide](https://nginx.org/en/docs/beginners_guide.html)。

对于 AI 全栈开发岗位，理解其事件驱动、高并发连接处理及配置职责即可，不需要深入研究 Nginx 源码和操作系统事件通知机制。

### 6.2 Nginx 的配置结构

Nginx 常见的配置文件结构如下：

```nginx
# 全局配置
worker_processes auto;

events {
    worker_connections 1024;
}

http {
    server {
        listen 80;
        server_name example.com;

        location / {
            root /var/www/html;
            index index.html;
        }
    }
}
```

其配置具有层次关系。

![Nginx 配置的主要层次结构](assets/06-cloud-and-reverse-proxy/06-nginx-config-hierarchy.svg)

*图 6　Nginx 配置的主要层次结构*

常用配置层次如下：

| 配置块 | 主要职责 |
|---|---|
| 全局配置 | 管理 Nginx 进程和运行环境 |
| `events` | 管理网络连接处理 |
| `http` | HTTP 服务的公共配置 |
| `server` | 定义一个虚拟主机 |
| `location` | 根据请求路径选择处理方式 |
| `upstream` | 定义一组上游服务 |

实际部署中，通常将不同应用的 `server` 配置保存在独立配置文件中，再通过 `include` 指令加载。

### 6.3 Nginx 常用指令

| 指令 | 作用 |
|---|---|
| `listen` | 指定监听端口和相关协议选项 |
| `server_name` | 指定服务域名 |
| `location` | 匹配请求路径 |
| `root` | 指定静态资源根目录 |
| `index` | 指定目录默认页面 |
| `try_files` | 按顺序检查文件并处理回退 |
| `proxy_pass` | 指定反向代理目标 |
| `proxy_set_header` | 设置转发给上游的请求首部 |
| `proxy_buffering` | 控制上游响应缓冲 |
| `proxy_read_timeout` | 控制读取上游响应的空闲超时 |
| `client_max_body_size` | 限制客户端请求体大小 |
| `access_log` | 配置访问日志 |
| `error_log` | 配置错误日志 |

### 6.4 Nginx 常用管理命令

| 命令 | 作用 |
|---|---|
| `nginx -v` | 查看 Nginx 版本 |
| `nginx -t` | 检查配置语法及相关文件 |
| `nginx -T` | 检查并输出完整配置 |
| `nginx -s reload` | 重新加载配置 |
| `nginx -s quit` | 优雅关闭 Nginx |

修改配置后，应当先执行配置检查，再重新加载配置：

```bash
nginx -t && nginx -s reload
```

Reload 通常允许旧工作进程继续处理已有连接，而新工作进程接收新的请求。不过，优雅重载不代表所有部署方式都能够实现业务层面的无中断发布。

## 7. 前端静态资源部署

### 7.1 什么是静态资源

静态资源（Static Resources）是指服务器可以直接读取并返回、通常不需要为每个请求执行应用业务逻辑的文件，例如 HTML、CSS、JavaScript、图片及字体文件。

React + Vite 项目执行生产构建后，通常生成如下目录：

```text
dist/
├── index.html
└── assets/
    ├── index-a1b2c3.js
    └── index-d4e5f6.css
```

这些文件可以交给 Nginx 提供访问，而不需要持续运行 Vite 开发服务器。

前端构建过程参见 [FE-07《前端工具链与样式工程》](../04-frontend/07-frontend-toolchain.md)。

### 7.2 单页面应用的路由回退

单页面应用（Single-Page Application，SPA）通常由前端路由系统管理页面切换。

例如，一个 React 应用可能具有以下页面地址：

```text
/chat
/knowledge
/agents
```

这些路径可能并不对应服务器上的实际文件。用户直接访问或者刷新 `/knowledge` 时，如果 Nginx 只尝试查找同名文件，就可能返回 404。

常用解决方式是配置 SPA 路由回退：

```nginx
location / {
    root /usr/share/nginx/html;
    index index.html;
    try_files $uri $uri/ /index.html;
}
```

其逻辑是优先查找实际资源，如果资源不存在，则回退到 `index.html`，由 React 路由决定展示哪个页面。参见 [Nginx HTTP Core Module](https://nginx.org/en/docs/http/ngx_http_core_module.html#try_files)。

![SPA 页面路由回退机制](assets/06-cloud-and-reverse-proxy/07-spa-fallback.svg)

*图 7　SPA 页面路由回退机制，仅适用于相应前端页面路径*

需要注意，API 请求和明确的静态资源请求不应该被错误地回退到 `index.html`。否则，前端可能在期待 JSON 或 JavaScript 时收到 HTML 页面。

### 7.3 静态资源缓存策略

生产构建生成的 JavaScript 和 CSS 文件通常包含内容哈希。当文件内容发生变化时，文件名也会发生变化。

因此，可以采用不同的缓存策略：

| 资源 | 推荐策略 | 原因 |
|---|---|---|
| `index.html` | 不长期缓存，要求及时重新验证 | 需要获得最新资源引用 |
| 带内容哈希的 JS、CSS | 长时间缓存 | 内容变化后文件名随之改变 |
| 普通图片 | 根据更新频率设置缓存 | 避免重复下载 |
| 用户私有文件 | 根据访问权限设置缓存策略 | 防止敏感数据泄露 |

HTTP 缓存的详细机制参见 [CS-04《Web 通信协议》](../01-foundations/04-web-protocols.md)。

## 8. Nginx 反向代理配置

### 8.1 基本请求转发

假设 Nginx 和 FastAPI 位于同一个 Docker Compose 网络中，FastAPI 对应的服务名称为 `backend`，监听端口为 `8000`。

可以配置：

```nginx
location /api/ {
    proxy_pass http://backend:8000;
}
```

当浏览器访问：

```text
https://app.example.com/api/chat
```

Nginx 将请求转发给：

```text
http://backend:8000/api/chat
```

FastAPI 负责业务处理，Nginx 负责转发请求和响应。

这里的 `backend` 是 Docker 网络内部的服务名称，不需要进行公网 DNS 解析，也不能直接作为普通用户浏览器中的访问地址。

### 8.2 proxy_pass 与路径转换

`proxy_pass` 中是否包含 URI，尤其是末尾斜杠，是 Nginx 配置中非常容易出错的细节。

配置一：保留 API 路径前缀。

```nginx
location /api/ {
    proxy_pass http://backend:8000;
}
```

配置二：移除 API 路径前缀。

```nginx
location /api/ {
    proxy_pass http://backend:8000/;
}
```

对于普通前缀匹配、没有额外路径重写的上述配置，两者的转发结果如下：

| 浏览器请求 | 保留前缀 | 移除前缀 |
|---|---|---|
| `/api/chat` | `/api/chat` | `/chat` |
| `/api/users/123` | `/api/users/123` | `/users/123` |
| `/api/health` | `/api/health` | `/health` |

![proxy_pass 的 URI 配置对转发路径的影响](assets/06-cloud-and-reverse-proxy/08-proxy-path-rewrite.svg)

*图 8　proxy_pass 的 URI 配置对转发路径的影响*

在 Nginx 中，当 `proxy_pass` 指定 URI 时，通常会将匹配到的 `location` 路径部分替换为指定 URI；不指定 URI 时，通常保留原始请求路径。涉及正则匹配、变量或 `rewrite` 时还有其他规则。参见 [Nginx HTTP Proxy Module](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_pass)。

工程中应统一前端 API 路径、Nginx 转发规则与 FastAPI 路由定义。

如果 Nginx 移除了外部路径前缀，例如将 `/api/chat` 转发成 `/chat`，还可能需要为 ASGI 服务设置 `root_path=/api`，以正确处理 OpenAPI 文档、URL 生成等功能。`root_path` 用于描述应用的外部挂载路径，并不负责执行代理层的路径重写。参见 [FastAPI — Behind a Proxy](https://fastapi.tiangolo.com/advanced/behind-a-proxy/)。

### 8.3 转发首部

反向代理建立了新的上游连接，因此 FastAPI 直接看到的连接来源可能是 Nginx，而不是原始用户。

为了保留原始请求的必要信息，通常需要设置相应请求首部。

```nginx
proxy_set_header Host $host;
proxy_set_header X-Real-IP $remote_addr;
proxy_set_header X-Forwarded-For $remote_addr;
proxy_set_header X-Forwarded-Proto $scheme;
```

以上示例假设 Nginx 是直接面向互联网的第一层可信代理。

| 首部 | 作用 |
|---|---|
| `Host` | 保留请求所使用的主机名 |
| `X-Real-IP` | 记录当前代理识别到的客户端 IP |
| `X-Forwarded-For` | 传递客户端或代理链地址信息 |
| `X-Forwarded-Proto` | 传递原始请求使用的 HTTP 或 HTTPS 协议 |

在多层代理架构中，也经常使用 `$proxy_add_x_forwarded_for` 维护代理地址链，但必须结合可信代理配置正确解析，不能直接相信客户端自行提供的转发首部。

FastAPI 通常通过 Uvicorn 等 ASGI 服务器读取受信任的转发首部。相关配置应限制可信代理来源，避免用户伪造客户端 IP 或协议等信息。参见 [FastAPI — Behind a Proxy](https://fastapi.tiangolo.com/advanced/behind-a-proxy/)。

## 9. HTTPS 与 TLS 终止

### 9.1 HTTPS 证书部署

生产环境通常使用 HTTPS 提供应用服务，以保护登录凭据、用户对话、业务数据及其他传输内容。

HTTPS 的底层原理、证书信任链及 TLS 握手机制已经在 [CS-04《Web 通信协议》](../01-foundations/04-web-protocols.md) 中介绍，本篇重点关注证书部署方式。

部署 HTTPS 通常需要以下条件：

1. 域名及正确的 DNS 解析。
2. 适当的 HTTPS 网络访问条件。
3. 客户端信任的 TLS 证书。
4. 与证书对应的私钥。
5. Nginx 或其他入口组件中的 TLS 配置。

Let's Encrypt 是常见的证书颁发机构，能够通过 ACME 协议配合 Certbot 等客户端实现证书申请和自动化续期。参见 [Let's Encrypt — How It Works](https://letsencrypt.org/how-it-works/)。

### 9.2 TLS 终止

TLS 终止（TLS Termination）是指由反向代理或负载均衡器负责完成外部 TLS 连接的建立和加解密，然后将请求转发给内部应用。

![Nginx 负责 TLS 终止的典型部署方式](assets/06-cloud-and-reverse-proxy/09-tls-termination.svg)

*图 9　Nginx 负责 TLS 终止的典型部署方式*

此时，浏览器与 Nginx 之间使用 HTTPS，Nginx 与 FastAPI 之间可以根据安全要求选择 HTTP 或 HTTPS。

在可信的单机隔离网络中，内部 HTTP 是常见的简化方案；对于跨主机通信、敏感数据传输或较高安全要求的系统，则应考虑内部 TLS，并正确验证上游证书。

### 9.3 Nginx HTTPS 配置

```nginx
server {
    listen 80;
    server_name app.example.com;

    return 301 https://app.example.com$request_uri;
}

server {
    listen 443 ssl;
    server_name app.example.com;

    ssl_certificate     /etc/nginx/tls/fullchain.pem;
    ssl_certificate_key /etc/nginx/tls/privkey.pem;

    ssl_protocols TLSv1.2 TLSv1.3;

    location / {
        proxy_pass http://backend:8000;
    }
}
```

这里使用两个 `server` 配置块，分别处理 HTTP 和 HTTPS 请求。其中 HTTP 入口负责跳转至 HTTPS，HTTPS 入口负责建立加密连接并转发请求。参见 [Nginx Configuring HTTPS Servers](https://nginx.org/en/docs/http/configuring_https_servers.html)。

上述证书文件路径为示例。实际部署时需要确保域名与证书匹配、证书链完整、私钥访问权限受控，并在证书续期后重新加载相应配置。

如果已经由云负载均衡器或其他托管网关完成 TLS 终止，则不一定需要再由 Nginx 管理公网证书。

## 10. AI 流式接口的反向代理

普通 Web 请求通常可以快速完成，但 LLM 推理、RAG 问答和 Agent 任务可能持续较长时间。因此，AI 应用部署需要特别关注反向代理对流式响应和长连接的影响。

### 10.1 SSE 与代理响应缓冲

Nginx 默认启用 HTTP 上游响应缓冲。该机制能够改善普通响应的传输效率，但可能导致流式内容积累后才发送给客户端。

假设 FastAPI 正在持续输出大模型生成的文本：

![代理响应缓冲对增量输出的影响](assets/06-cloud-and-reverse-proxy/10-sse-proxy-buffering.svg)

*图 10　代理响应缓冲对增量输出的影响。示意图不代表真实延迟测量结果，也不表示每个事件必然对应一次独立网络传输。*

对于 SSE 接口，可以单独配置：

```nginx
location /api/chat/stream {
    proxy_pass http://backend:8000;

    proxy_http_version 1.1;
    proxy_buffering off;
    proxy_cache off;

    proxy_read_timeout 120s;
}
```

其中：

| 配置 | 作用 |
|---|---|
| `proxy_http_version 1.1` | 明确指定上游代理使用 HTTP/1.1 |
| `proxy_buffering off` | 关闭上游响应缓冲 |
| `proxy_cache off` | 禁用该位置的代理响应缓存 |
| `proxy_read_timeout 120s` | 设置上游读取空闲超时 |

`proxy_request_buffering` 控制的是客户端请求体的缓冲，与 `proxy_buffering` 控制的上游响应缓冲不同。普通 SSE 输出并不要求关闭请求体缓冲。参见 [Nginx HTTP Proxy Module](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)。

关闭 Nginx 的响应缓冲也不意味着整个链路一定能够立即传输数据，还需要检查应用框架、压缩中间件、CDN 和其他代理组件的行为。

### 10.2 长连接与超时

在一个 Agent 应用中，模型可能先执行检索、工具调用和数据分析，然后才继续生成文本。

如果上游服务长时间没有发送任何数据，代理可能因为空闲超时而关闭连接。

Nginx 中常见的代理超时配置包括：

| 指令 | 含义 |
|---|---|
| `proxy_connect_timeout` | 建立上游连接的超时 |
| `proxy_send_timeout` | 向上游发送请求时相邻写操作之间的超时 |
| `proxy_read_timeout` | 从上游读取响应时相邻读操作之间的超时 |
| `send_timeout` | 向客户端发送响应时相邻写操作之间的超时 |

特别注意：

**`proxy_read_timeout` 并不是整个 AI 请求允许执行的最长时间。**

例如，将其设置为 120 秒，意味着上游连续一段时间没有可读取的数据时可能触发超时，而不是所有超过 120 秒的任务都会被终止。

SSE 应用可以通过定期发送心跳事件或 SSE 注释，使中间网络组件感知连接仍然活跃。心跳周期、代理空闲超时及云平台的连接限制需要协调设计。

对于需要持续执行数分钟甚至更长时间的 Agent 任务，更稳妥的方式通常是将任务执行与客户端连接解耦，使用后台任务、持久化状态和事件订阅机制，而不是无限增大代理超时。

相关知识参见 [BE-10《异步任务与消息队列》](../03-backend/10-background-jobs.md) 和 [BE-11《流式响应与实时通信》](../03-backend/11-streaming-apis.md)。

### 10.3 WebSocket 反向代理

WebSocket 在传统 HTTP/1.1 握手中使用协议升级机制。由于相关逐跳首部不会被反向代理自动传递给上游，因此通常需要显式配置。

```nginx
location /ws/ {
    proxy_pass http://backend:8000;

    proxy_http_version 1.1;

    proxy_set_header Host $host;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";

    proxy_read_timeout 120s;
}
```

该示例假设 `/ws/` 是专用 WebSocket 路径。对于同时处理普通 HTTP 和 WebSocket 的代理路径，可以使用 `map` 指令根据是否存在 `Upgrade` 首部决定连接升级行为。参见 [Nginx WebSocket Proxying](https://nginx.org/en/docs/http/websocket.html)。

SSE 使用 HTTP 流式响应，不需要配置 WebSocket 的协议升级首部。

| 对比维度 | SSE | WebSocket |
|---|---|---|
| 主要代理关注点 | 响应缓冲、读取超时 | 协议升级、连接超时 |
| 是否需要 HTTP/1.1 Upgrade | 否 | 传统 HTTP/1.1 握手需要 |
| 常见 AI 场景 | 文本增量生成、Agent 事件 | 实时语音、双向交互、实时监控 |

### 10.4 文件上传限制

RAG 知识库通常需要上传 PDF、Word 文档或图片。如果文件大小超过 Nginx 允许的请求体大小，Nginx 可能在请求到达 FastAPI 之前就返回 HTTP 413。

可以根据业务需求，在文件上传接口中配置相应限制：

```nginx
location = /api/files/upload {
    client_max_body_size 50m;
    proxy_pass http://backend:8000;
}
```

Nginx 默认的 `client_max_body_size` 为 `1m`。参见 [Nginx HTTP Core Module](https://nginx.org/en/docs/http/ngx_http_core_module.html#client_max_body_size)。

上述 50 MB 只是配置示例，不是通用推荐值。实际限制还需要与后端文件校验、用户配额、磁盘容量、对象存储和文档处理能力保持一致。

不应该为了避免 413 错误而直接取消所有文件大小限制。

## 11. 负载均衡与其他入口组件

### 11.1 Nginx 负载均衡

负载均衡（Load Balancing）是指将请求分配给多个后端服务实例，从而提高系统处理能力和可用性。

例如，部署两个 FastAPI 实例：

![Nginx 将请求分配给多个后端服务实例](assets/06-cloud-and-reverse-proxy/11-load-balancing.svg)

*图 11　Nginx 将请求分配给多个后端服务实例*

可以使用 `upstream` 定义服务组：

```nginx
upstream ai_backend {
    server backend1:8000;
    server backend2:8000;
}

server {
    listen 80;

    location /api/ {
        proxy_pass http://ai_backend;
    }
}
```

默认情况下，Nginx 通常采用轮询方式分配请求。还可以根据业务特征选择加权轮询、最少连接等策略。

负载均衡的算法、健康检查和故障转移设计已经在 [SYS-02《系统可靠性与性能设计》](../09-system-design/02-reliability-and-performance.md) 中介绍。

对于 AI 应用，多实例部署需要特别注意会话状态与 Agent 执行状态的共享问题。负载均衡器不能自动将已经建立的 SSE 连接或正在执行的 Agent 任务迁移到其他实例。

### 11.2 反向代理、负载均衡器与 API 网关

这些组件具有一定的功能重叠，但其主要职责不同。

| 组件 | 核心职责 |
|---|---|
| 反向代理 | 接收请求并转发给内部服务 |
| 负载均衡器 | 在多个服务实例之间分配流量 |
| API 网关 | 统一 API 路由、访问策略、认证集成、配额及治理 |
| CDN | 通过分布式边缘节点加速内容分发 |
| WAF | 识别并过滤部分恶意 Web 请求 |

Nginx 可以同时承担反向代理和负载均衡职责。云负载均衡服务也可能提供 HTTPS 终止和应用层请求路由功能。

因此，工程上不需要为了使用这些概念而分别部署所有组件，应根据系统规模及实际需求选择合适的组合。

需要注意，API 网关与 LLM 模型网关也不是同一个概念。前者主要管理应用 API 流量，后者主要负责不同模型服务的统一调用、模型路由、使用量统计等能力。

## 12. 云存储与 CDN

### 12.1 云硬盘、文件存储与对象存储

云平台通常提供三类存储方式。

| 存储类型 | 访问方式 | 典型用途 |
|---|---|---|
| 块存储（Block Storage） | 以磁盘块设备方式使用 | 云服务器系统盘、数据库磁盘 |
| 文件存储（File Storage） | 以共享文件系统方式使用 | 多服务器共享目录 |
| 对象存储（Object Storage） | 通过对象标识和 API 访问 | 文档、图片、视频、备份 |

常见的对象存储服务包括 Amazon S3、阿里云 OSS、腾讯云 COS 等。

对象存储不依赖某一台应用服务器的本地目录，适合保存需要长期使用、规模不断增长或由多个应用实例共同访问的文件。参见 [AWS — What is Amazon S3?](https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html)。

### 12.2 对象存储在 RAG 中的应用

一个典型 RAG 知识库系统可能需要同时保存原始文件、文件元数据和文档向量。

![RAG 系统中对象存储与数据库的职责分工](assets/06-cloud-and-reverse-proxy/12-rag-storage.svg)

*图 12　RAG 系统中对象存储与数据库的职责分工*

合理的存储分工如下：

| 数据 | 推荐存储位置 |
|---|---|
| 原始 PDF、Word、图片 | 对象存储 |
| 文件名称、所有者、处理状态 | PostgreSQL |
| 文档 Chunk 与向量 | PostgreSQL + pgvector 或其他向量检索服务 |
| 临时处理状态 | Redis |
| 可长期查询的任务记录 | 持久化数据库 |

对象存储通常还支持签名 URL（Signed URL），允许客户端在有限时间和权限范围内上传或下载指定对象。

在文件较大的应用中，可以由后端进行权限验证并签发受限上传地址，使浏览器直接上传至对象存储，减少大文件经过应用服务器造成的带宽和资源压力。

对象存储的数据模型、签名 URL 及文件生命周期管理在 [DB-06《文件与对象存储》](../02-data/06-file-and-object-storage.md)中进一步讲解。

### 12.3 CDN

内容分发网络（Content Delivery Network，CDN）通过分布在不同地区的边缘节点提供内容访问服务，通常可以缓存适合缓存的资源，并在缓存未命中时向源站请求内容。参见 [AWS — What is Amazon CloudFront?](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Introduction.html)。

![CDN 的内容分发机制](assets/06-cloud-and-reverse-proxy/13-cdn.svg)

*图 13　CDN 的内容分发机制*

在 AI 全栈应用中，CDN 特别适合分发 JavaScript、CSS、公开图片及其他静态资源。

对于包含用户私有数据的 API、LLM 生成结果及 SSE 响应，不应直接采用公共静态资源的缓存策略。同时需要确认 CDN 对流式传输、WebSocket、请求超时和缓存控制的支持情况。

## 13. AI 全栈应用的典型部署架构

### 13.1 单服务器部署

对于个人学习、小规模应用及早期 AI 产品，可以采用单台 Linux 云服务器配合 Docker Compose 的方式进行部署。

![基于单台云服务器的 AI 全栈部署架构](assets/06-cloud-and-reverse-proxy/14-single-server-deployment.svg)

*图 14　基于单台云服务器的 AI 全栈部署架构*

该架构具有部署简单、成本相对可控和便于理解的优点，但整台服务器仍然是一个单点故障，资源扩展能力也相对有限。

Docker Compose 的相关配置参见 [EN-05《Docker 与 Docker Compose》](05-docker-and-compose.md)。

### 13.2 使用托管云服务

当应用需要提高数据可靠性或降低基础设施维护成本时，可以将部分组件替换为托管云服务。

![使用托管数据库、缓存与对象存储的部署架构](assets/06-cloud-and-reverse-proxy/15-managed-cloud-deployment.svg)

*图 15　使用托管数据库、缓存与对象存储的部署架构*

这种架构将数据库备份、部分故障恢复、资源管理等工作交给云平台，但应用开发者仍需负责数据库访问权限、配置、数据模型、业务恢复策略等工作。

### 13.3 部署架构的选择

| 部署方式 | 优点 | 局限 | 适用场景 |
|---|---|---|---|
| 云服务器 + Docker Compose + Nginx | 简单、可控、容易理解 | 自行维护，存在单机故障风险 | 学习、Demo、小规模应用 |
| 云服务器 + 托管数据服务 | 减少数据库运维压力 | 服务费用和网络配置增加 | 中小型生产应用 |
| PaaS / 托管容器平台 | 部署便捷、平台管理部分基础设施 | 存在平台限制和依赖 | 快速上线 AI 产品 |
| 多实例 + 云负载均衡 | 支持水平扩展与故障隔离 | 状态管理和部署复杂度增加 | 较大规模生产应用 |
| Kubernetes | 具备丰富的容器编排能力 | 学习和运维成本较高 | 复杂多服务系统 |

AI 全栈开发岗位的优先学习路线应当是：

**Linux 云服务器 → Docker Compose → Nginx → 域名与 HTTPS → 托管云服务 → 多实例部署。**

暂时不需要从复杂 Kubernetes 集群或多地域高可用架构开始学习。

## 14. AI 全栈应用的 Nginx 综合配置示例

下面以 React + Vite + FastAPI 为例，展示一个同时支持静态资源、普通 API、SSE 和 HTTPS 的 Nginx 配置。

假设部署条件如下：

- 前端构建产物位于 `/usr/share/nginx/html`。
- Nginx 与 FastAPI 位于同一个 Docker 网络中。
- FastAPI 服务名称为 `backend`，监听 `8000` 端口，路由包含 `/api` 前缀。
- SSE 接口为 `/api/chat/stream`。
- Nginx 是直接面向公网的第一层代理，TLS 证书已申请并挂载。

```nginx
# 本文件在 nginx.conf 的 http 块中加载

server {
    listen 80;
    server_name app.example.com;

    return 301 https://app.example.com$request_uri;
}

server {
    listen 443 ssl;
    server_name app.example.com;

    # HTTPS 证书
    ssl_certificate     /etc/nginx/tls/fullchain.pem;
    ssl_certificate_key /etc/nginx/tls/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;

    # 前端静态资源根目录
    root /usr/share/nginx/html;
    index index.html;

    # 公共代理配置
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Connection "";

    # 普通 API
    location /api/ {
        proxy_pass http://backend:8000;
    }

    # AI 流式输出
    location = /api/chat/stream {
        proxy_pass http://backend:8000;

        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 120s;
        gzip off;
    }

    # 文件上传
    location = /api/files/upload {
        client_max_body_size 50m;
        proxy_pass http://backend:8000;
    }

    # 带内容哈希的静态资源
    location /assets/ {
        try_files $uri =404;
        expires 30d;
    }

    # HTML 入口及时重新验证
    location = /index.html {
        add_header Cache-Control "no-cache";
    }

    # React SPA 路由回退
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

该配置实现的核心功能如下：

| 请求路径 | 处理方式 |
|---|---|
| HTTP 请求 | 重定向至 HTTPS |
| `/` | 返回 React 前端页面 |
| `/chat` | SPA 路由回退 |
| `/assets/` | 返回静态资源并设置缓存有效期 |
| `/api/` | 转发给 FastAPI |
| `/api/chat/stream` | 转发 SSE 请求并关闭响应缓冲 |
| `/api/files/upload` | 转发文件上传并设置请求体大小限制 |

前端可以直接使用相对地址访问后端：

```typescript
const response = await fetch("/api/chat", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    message: "请分析设备运行状态",
  }),
});
```

此时前端页面和 API 使用相同的协议、域名与端口，因此这些请求属于同源请求，通常不需要额外配置跨域访问。

需要注意，同源部署并不能替代身份认证、授权及 CSRF 防护。

上述 Nginx 配置用于说明主要部署机制，未进行真实云服务器上的端到端联调。证书路径、资源限制、可信代理配置、日志、安全策略及超时参数均需要根据实际环境调整。30 天缓存策略仅适合该目录中具有稳定内容哈希等版本管理机制的资源。

## 15. 常见问题与故障排查

### 15.1 常见部署异常

| 异常现象 | 可能原因 | 排查重点 |
|---|---|---|
| 域名无法访问 | DNS 解析错误、记录未更新 | DNS 记录和解析结果 |
| 连接超时 | 安全组、防火墙或路由配置错误 | 网络访问权限 |
| Connection refused | 服务未启动或未监听目标地址 | 进程、监听地址、端口 |
| 前端刷新后 404 | 缺少 SPA 路由回退 | `try_files` |
| API 返回 404 | 路径前缀与后端路由不一致 | `location`、`proxy_pass` |
| API 返回 HTML | API 请求被前端回退规则处理 | 请求路径匹配 |
| 413 | 请求体过大 | `client_max_body_size` |
| 502 Bad Gateway | 上游连接失败或响应无效 | 后端运行状态、内部网络、端口 |
| 504 Gateway Timeout | 上游未及时响应 | 代理超时、模型服务、后端阻塞 |
| HTTPS 证书错误 | 证书过期、域名不匹配、证书链不完整 | TLS 证书配置 |
| SSE 一次性显示 | 某层响应缓冲或应用未增量发送 | Nginx、CDN、ASGI 服务 |
| SSE 中途断开 | 空闲超时或平台连接限制 | 心跳与各层超时 |
| WebSocket 无法连接 | 协议升级配置或路由错误 | Upgrade、Connection |
| 用户 IP 始终为代理地址 | 转发首部或可信代理配置错误 | Nginx 与 ASGI 配置 |
| HTTPS 页面调用 HTTP 接口失败 | 混合内容限制 | API 地址与转发协议 |

### 15.2 推荐故障排查顺序

部署问题应当沿请求链路逐层定位，而不是盲目修改 Nginx、Docker 或 FastAPI 配置。

![AI 应用部署问题的分层定位顺序](assets/06-cloud-and-reverse-proxy/16-troubleshooting-flow.svg)

*图 16　AI 应用部署问题的分层定位顺序*

常用诊断命令：

```bash
# 查看域名解析结果
dig app.example.com

# 检查 HTTP / HTTPS 响应
curl -I https://app.example.com

# 检查后端健康接口
curl -v https://app.example.com/api/health

# 检查 SSE 增量输出
curl -N https://app.example.com/api/events

# 检查服务器监听端口
ss -lntp

# 检查 Nginx 配置
nginx -t

# 查看容器运行状态
docker compose ps

# 查看后端日志
docker compose logs backend

# 查看 Nginx 日志
docker compose logs nginx
```

其中 `/api/health` 和 `/api/events` 为假设存在的接口，实际测试应使用应用定义的路径及相应请求方法。

`curl -N` 可以关闭 curl 自身的输出缓冲，有助于判断流式响应是否持续到达客户端，但不能关闭 Nginx 或其他网络组件的缓冲。

日志、监控与调用链定位的完整知识参见 [EN-02《日志、监控与可观测性》](02-observability.md)。

## 16. 云服务部署的基本工程规范

面向 AI 全栈应用，应当建立以下部署意识。

| 工程规范 | 核心要求 |
|---|---|
| 最小网络暴露 | 仅开放必要的公网入口 |
| HTTPS | 保护外部通信，管理证书续期 |
| 密钥管理 | 模型 API Key、数据库密码不得写入前端代码或公开仓库 |
| 数据持久化 | 数据库及重要文件不依赖容器临时文件系统 |
| 数据备份 | 建立备份与恢复机制 |
| 环境隔离 | 区分开发、测试和生产环境 |
| 健康检查 | 区分进程运行与实际服务可用 |
| 资源限制 | 管理文件大小、并发量、连接数和任务执行时间 |
| 可观测性 | 保留必要的代理、应用及外部依赖日志 |
| AI 成本控制 | 限制模型调用频率、任务规模和资源消耗 |
| 数据安全 | 明确数据访问、存储区域及外部模型调用的信任边界 |

基础设施安全、Web 应用安全和 AI 应用安全属于不同层次，需要协同设计。详细内容参见 [EN-03《Web 与应用安全》](03-application-security.md) 和 [EN-04《AI 应用安全》](04-ai-security.md)。

## 17. 知识自检

### 17.1 什么是 IaaS、PaaS 和 SaaS？

三者的主要区别在于服务商与用户之间的技术管理职责。IaaS 提供基础设施，PaaS 提供应用运行平台，SaaS 提供可以直接使用的软件。

### 17.2 公网 IP、私网 IP、127.0.0.1 和 0.0.0.0 有什么区别？

公网 IP 用于公网通信，私网 IP 用于内部网络通信，127.0.0.1 是当前网络命名空间的本地回环地址，0.0.0.0 通常用于监听所有 IPv4 接口。

### 17.3 安全组与操作系统防火墙有什么区别？

安全组属于云平台网络访问控制机制，操作系统防火墙属于主机网络控制机制。Docker 还可能引入额外的网络过滤和转发规则。

### 17.4 为什么不应该直接将 PostgreSQL 和 Redis 暴露在公网？

这会增加未经授权访问、漏洞利用和数据泄露的风险。通常只应允许必要的内部应用连接数据服务。

### 17.5 DNS 与 Nginx 分别解决什么问题？

DNS 解决域名到网络地址的解析问题，Nginx 负责应用层请求接收、路径匹配和请求转发。

### 17.6 正向代理和反向代理的核心区别是什么？

正向代理主要代表客户端访问外部服务，反向代理主要代表服务端接收和处理客户端请求。

### 17.7 为什么 React 应用刷新子页面后可能返回 404？

因为 SPA 的客户端路由通常不对应服务器上的真实文件，需要为前端页面配置 index.html 回退。

### 17.8 proxy_pass 末尾是否包含斜杠有什么影响？

在普通前缀匹配的配置中，带 URI 的 proxy_pass 会替换匹配到的路径前缀，不带 URI 则通常保留请求路径。

### 17.9 TLS 终止后，Nginx 与 FastAPI 之间是否一定使用 HTTPS？

不一定。内部链路是否启用 TLS 取决于网络信任边界、传输保护要求与部署设计。

### 17.10 为什么 SSE 本地正常，部署后却一次性显示？

可能是反向代理、CDN、压缩中间件或客户端存在缓冲。Nginx 中应重点检查 proxy_buffering。

### 17.11 proxy_read_timeout 是否表示整个请求的最长执行时间？

不是。它控制的是读取上游响应时相邻读操作之间的超时。

### 17.12 502 和 504 通常有什么区别？

502 表示网关从上游获得无效响应或无法正常完成上游通信，504 通常表示未能及时获得上游响应。

### 17.13 SSE 和 WebSocket 的代理配置有何区别？

SSE 主要关注响应缓冲及超时，传统 HTTP/1.1 WebSocket 握手还需要正确转发协议升级相关首部。

### 17.14 为什么 RAG 原始文件适合存储在对象存储中？

对象存储使文件独立于单台应用服务器，便于长期保存、多实例访问、权限管理与生命周期管理。

### 17.15 负载均衡能否自动恢复断开的 Agent 任务？

不能。负载均衡负责流量分发，任务恢复仍然需要持久状态、任务队列、检查点和应用层恢复机制。

### 17.16 调用第三方大模型 API 是否必须购买 GPU 云服务器？

不需要。只有自行运行需要 GPU 加速的模型或计算任务时，才需要根据相应资源需求选择 GPU。

## 18. 本篇教程的知识体系与学习重点

![本篇教程的核心知识体系](assets/06-cloud-and-reverse-proxy/17-knowledge-map.svg)

*图 17　本篇教程的核心知识体系*

对于 AI 全栈开发岗位，各部分知识的学习深度建议如下：

| 学习层次 | 知识内容 |
|---|---|
| **重点掌握** | Nginx 反向代理、API 路径转发、HTTPS 配置、SSE 代理缓冲、超时机制、部署故障排查 |
| 熟悉使用 | 云服务器、DNS、安全组、静态资源托管、Docker 网络与代理配合 |
| 理解原理 | VPC、对象存储、CDN、负载均衡、托管服务 |
| 暂不深入 | 大规模云网络设计、Nginx 源码、复杂流量治理、多地域容灾、专业云运维 |

本篇教程的核心目标是建立从用户浏览器到云端应用服务的完整请求链路认知，理解各个组件的作用，以及如何将一个本地运行的 AI 应用组织为可访问、安全、相对稳定的网络服务。

## 参考资料

| 资料 | 主要参考内容 |
|---|---|
| [Nginx Beginner's Guide](https://nginx.org/en/docs/beginners_guide.html) | Nginx 基础、配置结构与静态资源 |
| [Nginx HTTP Proxy Module](https://nginx.org/en/docs/http/ngx_http_proxy_module.html) | 反向代理、路径转换、缓冲与超时 |
| [Nginx HTTP Core Module](https://nginx.org/en/docs/http/ngx_http_core_module.html) | 请求匹配、文件处理、请求体限制 |
| [Nginx Configuring HTTPS Servers](https://nginx.org/en/docs/http/configuring_https_servers.html) | HTTPS 证书与 TLS 配置 |
| [Nginx WebSocket Proxying](https://nginx.org/en/docs/http/websocket.html) | WebSocket 代理机制 |
| [FastAPI — Behind a Proxy](https://fastapi.tiangolo.com/advanced/behind-a-proxy/) | 转发首部与 root_path |
| [Docker — Port Publishing and Mapping](https://docs.docker.com/engine/network/port-publishing/) | 容器端口发布 |
| [Docker — Packet Filtering and Firewalls](https://docs.docker.com/engine/network/packet-filtering-firewalls/) | Docker 与主机防火墙 |
| [AWS — What is Amazon VPC?](https://docs.aws.amazon.com/vpc/latest/userguide/what-is-amazon-vpc.html) | VPC 与云网络 |
| [AWS — Security Groups](https://docs.aws.amazon.com/vpc/latest/userguide/vpc-security-groups.html) | 云网络访问控制 |
| [AWS — Subnets](https://docs.aws.amazon.com/vpc/latest/userguide/configure-subnets.html) | 公共子网、私有子网 |
| [AWS — What is Amazon S3?](https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html) | 对象存储 |
| [AWS — What is Amazon CloudFront?](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Introduction.html) | CDN 内容分发 |
| [Let's Encrypt — How It Works](https://letsencrypt.org/how-it-works/) | ACME 与证书自动化管理 |
