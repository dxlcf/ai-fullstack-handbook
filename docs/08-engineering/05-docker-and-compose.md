---
read_date: null
is_read: false
mastery: null
---

# Docker 与 Docker Compose

- **教程 ID：** EN-05
- **所属模块：** 09-engineering（工程化、部署与安全）
- **学习优先级：** P0（核心）
- **前置知识：** [CS-08《Linux 与 Shell》](../01-foundations/08-linux-shell.md)、[BE-03《开发环境与依赖管理》](../03-backend/03-environment-and-dependencies.md)
- **适用范围：** Docker Engine、Docker BuildKit、现代 Docker Compose 与 Compose Specification。
- **参考资料查阅日期：** 2026 年 12 月 1 日。
- **最后更新日期：** 2026-12-08

## 1. 学习目标与适用范围

在 AI 全栈开发中，一个完整的应用通常不仅包含 Python 后端程序，还涉及 React 前端、PostgreSQL 数据库、Redis 缓存、向量检索服务、Agent 工作进程以及大模型服务。

这些组件可能使用不同的编程语言、运行环境和系统依赖。如果完全依赖人工安装和配置，不仅部署过程复杂，而且容易出现开发环境与生产环境不一致的问题。

Docker 通过容器化技术封装应用及其运行环境，Docker Compose 则进一步解决多个容器之间的配置、连接和协同运行问题。

本篇教程主要学习：

- Docker 镜像、容器及其运行机制。
- Dockerfile 编写、镜像分层与构建缓存。
- 容器生命周期与常用管理命令。
- 容器网络、端口映射与数据持久化。
- Docker Compose 多服务编排。
- 环境配置、健康检查与容器部署安全。
- Docker 在 AI 全栈应用中的实际作用。

本篇以应用开发和工程交付所需知识为主，不深入讨论容器运行时源码、Linux 内核隔离机制的具体实现、Kubernetes 集群调度以及大型容器基础设施运维。

## 2. Docker 基础概念

### 2.1 什么是 Docker

Docker 是一个用于构建、分发和运行容器化应用的平台。

容器化（Containerization）是指将应用程序、运行环境及必要依赖封装起来，并在相对独立的环境中运行应用的技术。

例如，一个 FastAPI 应用可能依赖 Python 3.12、FastAPI、PyTorch、数据库驱动和若干 Linux 系统库。传统部署需要在目标服务器上逐一安装这些依赖，而 Docker 可以将这些内容封装到一个镜像中，再通过镜像创建容器。

![应用程序的容器化构建与运行过程](assets/05-docker-and-compose/01-containerization.svg)

*图 1：应用程序的容器化构建与运行过程*

Docker 的主要价值是提高环境一致性、部署效率和应用的可移植性。但这种可移植性仍然受到操作系统类型、CPU 架构、硬件设备和外部依赖等条件的限制。

### 2.2 Docker 的核心组成

| 概念 | 英文名称 | 主要作用 |
|---|---|---|
| 镜像 | Image | 封装应用程序及其运行环境 |
| 容器 | Container | 基于镜像创建的运行实例 |
| 镜像仓库 | Registry | 存储和分发镜像 |
| Dockerfile | Dockerfile | 描述镜像的构建过程 |
| 数据卷 | Volume | 管理容器外部的持久化数据 |
| 网络 | Network | 建立容器之间的通信环境 |
| Docker Compose | Compose | 定义和管理多个容器服务 |

其中，Docker Hub 是常见的公共镜像仓库服务，开发人员可以从中获取 Python、PostgreSQL、Redis、Nginx 等镜像，也可以将自己构建的应用镜像发布到镜像仓库。

### 2.3 Docker 的体系结构

Docker 采用客户端与服务端架构。

![Docker CLI、Daemon、Registry 和宿主机之间的关系](assets/05-docker-and-compose/02-docker-architecture.svg)

*图 2：Docker 的基本体系结构*

Docker CLI 是开发人员使用的命令行客户端；Docker Daemon 是负责管理镜像、容器、网络和数据卷等资源的后台服务。Docker CLI 通过 API 向 Docker Daemon 发出请求。

底层通常还涉及 BuildKit、containerd 和 OCI 兼容运行时等组件。对于 AI 全栈开发岗位，理解它们分别承担镜像构建和容器运行等职责即可，不需要深入源码。

## 3. 容器与虚拟机

### 3.1 容器的运行原理

容器并不是一台完整的虚拟计算机。从 Linux 操作系统的角度看，容器中的应用仍然以进程的形式运行，只是其可见的系统资源受到隔离和约束。

Linux 容器主要依赖以下机制：

| 技术 | 主要作用 |
|---|---|
| Namespaces | 隔离进程、网络、挂载点等资源的可见范围 |
| Cgroups | 统计和限制 CPU、内存等资源的使用 |
| 分层文件系统 | 支持镜像层共享及容器可写层 |
| Capabilities、Seccomp 等 | 限制进程权限和部分系统调用 |

Namespaces 主要解决资源隔离问题，Cgroups 主要解决资源管理问题。

例如，两个容器可以拥有各自的进程编号空间、网络环境和文件系统视图，同时共享宿主机的 Linux 内核。

操作系统进程与资源管理的基础原理参见 [CS-02《操作系统原理》](../01-foundations/02-operating-systems.md)。

### 3.2 容器与虚拟机的区别

![典型虚拟机与 Linux 容器的架构对比](assets/05-docker-and-compose/03-vm-vs-container.svg)

*图 3：典型虚拟机与 Linux 容器的架构对比*

| 对比维度 | 虚拟机 | 容器 |
|---|---|---|
| 虚拟化层次 | 硬件级虚拟化 | 操作系统级虚拟化 |
| 操作系统内核 | 各自运行内核 | 共享宿主机内核 |
| 启动速度 | 通常较慢 | 通常较快 |
| 资源开销 | 通常较高 | 通常较低 |
| 隔离边界 | 通常更强 | 依赖共享内核及安全配置 |
| 典型用途 | 独立操作系统、云服务器 | 应用封装、服务部署 |

在实际云服务中，虚拟机与容器并不是互斥关系。常见的部署方式是在云虚拟机中安装 Docker，再通过 Docker 运行多个应用容器。

在 Windows 和 macOS 上使用 Docker Desktop 运行 Linux 容器时，通常需要底层 Linux 虚拟化环境，因为 Linux 容器需要 Linux 内核。

### 3.3 Docker 与 Python 虚拟环境的区别

Python 虚拟环境主要解决 Python 软件包及其运行环境的隔离问题，而 Docker 可以进一步封装系统库、Python 解释器、应用程序及运行配置，并提供容器级的进程和文件系统隔离。

因此，`venv`、uv 和 Conda 不能完全替代 Docker，Docker 也不会自动解决 Python 依赖版本锁定问题。二者属于不同层次的工程工具，可以配合使用。

相关知识参见 [BE-03《开发环境与依赖管理》](../03-backend/03-environment-and-dependencies.md)。

## 4. Docker 镜像与容器

### 4.1 镜像与容器的关系

镜像是一种可分发的、只读的应用运行模板；容器是根据镜像及运行配置创建的实例。

同一个镜像可以创建多个相互独立的容器。例如，一个 Agent Worker 镜像可以启动多个 Worker 容器，用于处理不同的后台任务。

镜像与容器的关系可以近似理解为程序与进程、类与对象之间的关系，但 Docker 镜像还包含文件系统内容、启动命令等运行环境信息。

### 4.2 镜像的分层机制

Docker 镜像通常由多个只读文件系统层（Layer）组成，每一层记录相对于下层的文件系统变化。

当 Docker 创建容器时，会在镜像层的基础上增加一个独立的可写层（Writable Layer）。

![两个容器共享只读镜像层并拥有独立可写层](assets/05-docker-and-compose/04-image-layers.svg)

*图 4：镜像分层与容器可写层*

镜像层可以在多个镜像和容器之间共享，从而减少重复存储。容器运行期间对普通文件的修改通常通过写时复制（Copy-on-Write）等机制记录在自身的可写层中，不会直接修改原始镜像。

需要特别注意：停止容器不会清空其可写层，但删除容器通常会丢失可写层中的数据。因此，数据库和重要业务文件不应仅保存在容器可写层中。

### 4.3 镜像名称、Tag 与 Digest

镜像的完整引用通常包含镜像仓库地址、镜像名称和标签。

```text
python:3.12-slim
redis:8
postgres:18
myregistry.example.com/ai/backend:v1.0
```

| 概念 | 含义 |
|---|---|
| Repository | 镜像的命名集合 |
| Tag | 用于区分镜像版本的可变标签 |
| Digest | 基于内容计算的镜像摘要标识 |

`latest` 只是一个普通的默认标签，不保证代表最新发布版本。

Tag 可以被重新指向其他镜像，而 Digest 可以用于固定具体的镜像内容。因此，在生产环境中，通常应使用明确的版本标签；对构建可复现性要求较高时，可以进一步使用 Digest 固定基础镜像。

镜像版本固定并不意味着永远不更新，还需要有计划地修复安全漏洞和升级依赖。

### 4.4 镜像与容器的生命周期

![镜像构建与容器生命周期的主要操作](assets/05-docker-and-compose/05-container-lifecycle.svg)

*图 5：镜像构建与容器生命周期的主要操作*

常用镜像管理命令如下：

| 命令 | 作用 |
|---|---|
| `docker pull` | 拉取镜像 |
| `docker build` | 构建镜像 |
| `docker images` | 查看本地镜像 |
| `docker tag` | 为镜像添加标签 |
| `docker push` | 推送镜像 |
| `docker rmi` | 删除本地镜像 |
| `docker history` | 查看镜像构建历史 |

容器管理命令如下：

| 命令 | 作用 |
|---|---|
| `docker run` | 创建并启动新容器 |
| `docker ps` | 查看正在运行的容器 |
| `docker ps -a` | 查看所有容器 |
| `docker stop` | 停止容器 |
| `docker start` | 启动已有容器 |
| `docker restart` | 重启已有容器 |
| `docker rm` | 删除容器 |
| `docker exec` | 在运行中的容器内执行命令 |
| `docker logs` | 查看容器日志 |
| `docker inspect` | 查看容器详细配置 |
| `docker stats` | 查看容器资源使用情况 |

`docker run` 与 `docker start` 的主要区别是：前者创建新容器，后者重新启动已有容器。

## 5. Dockerfile 与镜像构建

### 5.1 什么是 Dockerfile

Dockerfile 是一个用于声明镜像构建过程的文本文件，描述基础镜像、依赖安装、文件复制、运行目录以及默认启动命令等信息。

下面是一个简化的 FastAPI 后端 Dockerfile：

```dockerfile
FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .

RUN pip install --no-cache-dir -r requirements.txt

COPY app/ ./app/

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

该示例假设项目具有 `app/main.py` 和包含 FastAPI、Uvicorn 等运行依赖的 `requirements.txt`。

构建镜像：

```bash
docker build -t ai-backend:v1 .
```

运行容器：

```bash
docker run -d \
  --name ai-backend \
  -p 127.0.0.1:8000:8000 \
  ai-backend:v1
```

其中，`-t` 用于指定镜像名称和标签，`-d` 表示后台运行，`--name` 指定容器名称，`-p` 配置端口映射。

Dockerfile 封装的是应用的运行环境，而不是数据库中的实际业务数据、用户上传文件或生产环境密钥。

### 5.2 Dockerfile 常用指令

| 指令 | 作用 | 执行或生效阶段 |
|---|---|---|
| `FROM` | 指定基础镜像 | 构建 |
| `WORKDIR` | 设置工作目录 | 构建及后续运行 |
| `COPY` | 将文件复制到镜像中 | 构建 |
| `ADD` | 复制文件，支持额外的获取或解包行为 | 构建 |
| `RUN` | 执行构建命令 | 构建 |
| `ARG` | 声明构建参数 | 构建 |
| `ENV` | 设置环境变量 | 后续构建及运行 |
| `EXPOSE` | 声明预期使用的容器端口 | 镜像元数据 |
| `USER` | 指定后续指令及默认运行用户 | 构建及运行 |
| `CMD` | 指定默认启动命令或参数 | 运行 |
| `ENTRYPOINT` | 指定容器入口程序 | 运行 |
| `HEALTHCHECK` | 定义容器健康检查 | 运行 |

通常优先使用行为较明确的 `COPY`；只有确实需要 `ADD` 的额外能力时才使用 `ADD`。

### 5.3 RUN、CMD 与 ENTRYPOINT 的区别

这是 Docker 相关面试中经常涉及的知识。

`RUN` 在镜像构建阶段执行，例如安装 Python 软件包：

```dockerfile
RUN pip install -r requirements.txt
```

`CMD` 用于指定容器运行时的默认命令或默认参数：

```dockerfile
CMD ["python", "main.py"]
```

`ENTRYPOINT` 用于定义容器主要执行的程序，可以与 `CMD` 配合使用：

```dockerfile
ENTRYPOINT ["python", "main.py"]

CMD ["--port", "8000"]
```

默认运行命令相当于：

```bash
python main.py --port 8000
```

此时，通过 `docker run` 提供的额外命令参数通常会替换 `CMD` 所提供的默认参数，并追加到 exec 形式的 `ENTRYPOINT` 后面。

对于 FastAPI 服务，通常使用 JSON 数组形式的 `CMD` 或 `ENTRYPOINT`，使应用进程能够更直接地接收停止信号，便于实现优雅关闭。

### 5.4 构建上下文与 .dockerignore

执行以下命令时：

```bash
docker build -t ai-backend:v1 .
```

最后的 `.` 表示构建上下文（Build Context），即提供给构建器访问的文件范围，而不只是 Dockerfile 所在的位置。

如果构建上下文包含大量无关数据，例如模型权重、虚拟环境、Git 历史和科研数据集，就可能增加构建开销，甚至将敏感文件意外复制到镜像中。

因此，通常需要配置 `.dockerignore`：

```text
.git
.venv
__pycache__
.pytest_cache
.env
.env.*
!.env.example
node_modules
data/
models/
```

这里假设 `data/` 和 `models/` 中的内容将在运行时通过其他方式提供。如果应用必须在镜像中包含某些模型或数据文件，应根据实际需求调整排除规则。

`.dockerignore` 与 `.gitignore` 的作用不同：前者控制 Docker 构建上下文，后者控制 Git 对文件的跟踪行为。

## 6. 镜像构建缓存与优化

### 6.1 构建缓存

Docker 构建镜像时，可以复用此前构建过程中生成的缓存结果，从而避免重复执行依赖安装等耗时操作。

如果某个构建步骤的输入发生变化，其缓存可能失效，依赖该步骤的后续步骤通常也需要重新执行。

例如，以下写法存在明显的缓存问题：

```dockerfile
COPY . .

RUN pip install -r requirements.txt
```

当任意应用代码发生变化时，复制步骤的缓存可能失效，后续依赖安装步骤也可能需要重新执行。

更合理的方式是：

```dockerfile
COPY requirements.txt .

RUN pip install -r requirements.txt

COPY app/ ./app/
```

![Dockerfile 指令顺序对构建缓存的影响](assets/05-docker-and-compose/06-build-cache.svg)

*图 6：Dockerfile 指令顺序对构建缓存的影响*

只要依赖文件和相关构建条件未发生变化，依赖安装步骤就有机会继续使用缓存。

因此，Dockerfile 的基本组织原则是：**将变化频率较低、执行成本较高的步骤放在前面，将变化频繁的应用代码放在后面。** 参见 [Optimize cache usage in builds](https://docs.docker.com/build/cache/optimize/) 与 [Build cache invalidation](https://docs.docker.com/build/cache/invalidation/)。

另外，Docker 构建缓存与 pip 下载缓存不是同一个概念。`pip install --no-cache-dir` 不会关闭 Docker 的镜像构建缓存。

### 6.2 多阶段构建

多阶段构建（Multi-stage Build）允许在一个 Dockerfile 中定义多个构建阶段，并将前面阶段生成的必要产物复制到最终运行镜像中。

这种方式在 React + Vite 前端部署中非常常见。

```dockerfile
FROM node:22-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci

COPY . .

RUN npm run build


FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html
```

![React 前端的多阶段镜像构建](assets/05-docker-and-compose/07-multi-stage-build.svg)

*图 7：React 前端的多阶段镜像构建*

第一阶段使用 Node.js 安装依赖并构建前端代码，第二阶段仅保留 Nginx 和最终静态文件，不再需要 Node.js、TypeScript 编译器或前端开发依赖。

其主要优势是减少最终镜像体积、减少不必要的运行依赖，并降低部分安全风险。

上述示例仅说明静态构建产物的交付方式。SPA 路由回退和 API 反向代理仍需要额外配置，其知识归 [EN-06《云服务与反向代理》](06-cloud-and-reverse-proxy.md)。

### 6.3 镜像优化的基本原则

| 优化方法 | 主要目的 |
|---|---|
| 选择适当的基础镜像 | 减少不必要的系统组件 |
| 合理组织 Dockerfile 指令 | 提高构建缓存命中率 |
| 使用依赖锁定文件 | 提高环境可复现性 |
| 使用 `.dockerignore` | 减少构建上下文 |
| 使用多阶段构建 | 分离构建依赖与运行依赖 |
| 不保留无关的临时文件 | 减少镜像体积 |

对于 Python AI 应用，通常可以优先考虑 `python:3.12-slim` 等基于 Debian 的精简镜像。

Alpine 镜像虽然通常较小，但其使用的 musl libc 可能与部分科学计算、机器学习软件包的预编译二进制文件存在兼容性问题。因此，基础镜像选型不能只考虑体积。

## 7. Docker 网络

### 7.1 容器网络的作用

容器通常具有独立的网络环境。Docker 网络负责建立容器与容器之间、容器与宿主机之间以及容器与外部网络之间的通信关系。

常见网络模式包括：

| 网络模式 | 特点 |
|---|---|
| Bridge | 容器连接到软件网桥，适用于常见单机多容器应用 |
| Host | 在支持的环境中共享宿主机网络命名空间 |
| None | 不配置常规外部网络连接 |
| Overlay | 支持特定集群环境中的跨主机容器通信 |

AI 全栈开发岗位重点掌握 Bridge 网络即可。

### 7.2 端口映射

容器中的服务端口与宿主机上的端口是两个不同的概念。

假设 FastAPI 在容器内监听 8000 端口，执行：

```bash
docker run -p 8080:8000 ai-backend:v1
```

表示将宿主机的 8080 端口发布到容器的 8000 端口。

![宿主机端口与容器端口的映射关系](assets/05-docker-and-compose/08-port-mapping.svg)

*图 8：宿主机端口与容器端口的映射关系*

端口映射的一般格式为：

```text
宿主机IP:宿主机端口:容器端口
```

例如：

```bash
-p 127.0.0.1:8080:8000
```

表示将服务发布到宿主机的 IPv4 回环地址，供本机访问。

如果省略宿主机 IP，Docker 默认通常会将端口发布到所有宿主机网络接口，因此需要特别注意外部访问风险。

### 7.3 EXPOSE 与端口映射的区别

Dockerfile 中的：

```dockerfile
EXPOSE 8000
```

只是声明镜像预期使用的端口，并不会自动将端口发布到宿主机。

真正的端口发布需要使用 `docker run -p` 或 Docker Compose 中的 `ports` 配置。

同一 Docker 网络中的容器可以直接访问其他容器实际监听的端口，不要求使用 `EXPOSE` 或向宿主机发布该端口。

### 7.4 容器之间的通信

Docker Compose 默认会为项目创建网络。连接到同一网络的服务可以通过服务名称进行 DNS 解析和通信。

假设存在以下三个服务：

| 服务名称 | 内部访问地址 |
|---|---|
| backend | `http://backend:8000` |
| db | `db:5432` |
| redis | `redis:6379` |

FastAPI 容器连接 PostgreSQL 时，应使用 `db` 作为数据库主机名，而不是 `localhost`。

这是因为 `localhost` 指向当前网络环境自身。在默认的独立容器网络中，后端容器的 `localhost` 指向后端容器，而不是数据库容器或宿主机。

同样，容器内 FastAPI 服务通常需要监听 `0.0.0.0`，而不是仅监听 `127.0.0.1`，否则通过端口映射或其他容器访问时可能失败。

### 7.5 浏览器网络与容器网络的区别

对于 React + FastAPI 全栈应用，需要区分前端代码的存储位置与实际执行位置。以普通 React 单页面应用（SPA）为例，构建后的 HTML、CSS 和 JavaScript 文件存放在 frontend 容器中，由 Nginx 提供；但 JavaScript 下载后在用户浏览器中执行。因此，React 中的 `fetch()` 请求由浏览器发出，而不是由 frontend 容器发出。

![React 静态文件的提供位置与 JavaScript 的执行位置](assets/05-docker-and-compose/09-browser-and-container-network.svg)

*图 9(a)：React 静态文件的提供位置与 JavaScript 的执行位置*

**不同网络环境中的地址**

在默认 Docker Compose 网络中，同一网络内的容器可以通过内部 DNS 解析服务名称。普通用户浏览器通常不在这个网络中，无法直接解析这些名称。

| 地址 | 用户浏览器 | frontend 容器 |
|---|---|---|
| `localhost` | 用户计算机自身 | frontend 容器自身 |
| `backend:8000` | 通常无法解析 | FastAPI 容器的服务地址 |
| `example.com` | 通过常规 DNS 和网络访问 | 通过常规 DNS 和网络访问 |

例如，在 React 中调用 `fetch("http://backend:8000/api/users")` 通常会失败；使用 `fetch("http://localhost:8000/api/users")` 在本地开发时可能可用，但部署到远程服务器后，`localhost` 仍指向用户自己的计算机，而不是服务器。**网络地址的含义取决于请求的发起位置，而不是代码文件的存放位置。**

**方案一：直接发布后端端口**

通过 Compose 的端口映射将 FastAPI 服务发布到宿主机：

```yaml
services:
  backend:
    ports:
      - "8000:8000"
```

浏览器可以通过服务器的 IP 或域名访问后端，例如 `fetch("http://example.com:8000/api/users")`。该方式适用于开发和测试，但需要确保端口可达，并处理跨域资源共享（CORS）、HTTPS 混合内容及后端端口暴露等问题。生产环境若采用独立 API 域名，也应配置 HTTPS、访问控制和必要的 CORS 策略。

**方案二：通过 Nginx 反向代理（推荐）**

浏览器统一访问前端域名，只使用相对路径 `fetch("/api/users")`。Nginx 根据请求路径返回静态资源或将 API 请求转发给 Docker 网络中的后端服务。

![Nginx 统一入口与 Docker 内部服务通信](assets/05-docker-and-compose/09b-nginx-api-routing.svg)

*图 9(b)：Nginx 统一入口与 Docker 内部服务通信*

在 Nginx 的 `server` 配置块中添加以下 API 转发规则（省略静态资源、HTTPS 等其他配置）：

```nginx
location /api/ {
    proxy_pass http://backend:8000;
}
```

假设 FastAPI 提供 `/api/users` 接口，浏览器向 `https://example.com/api/users` 发送请求（已配置 HTTPS），Nginx 再将其转发至 `http://backend:8000/api/users`。这里 `backend` 由 Nginx 所在的 Docker 网络解析，且上述 `proxy_pass` 写法保留 `/api/` 路径前缀。

这种方式可以统一前端与 API 的访问入口，避免常规同源 API 请求的 CORS 问题，并集中管理 HTTPS 和访问控制。只需对外发布入口服务的必要端口，FastAPI、PostgreSQL 和 Redis 无须直接发布到宿主机。

| 请求发起方 | 请求目标 | 推荐访问地址 |
|---|---|---|
| 用户浏览器 | 后端 API | `/api/users`（同源路径） |
| Nginx 容器 | FastAPI | `http://backend:8000/api/users` |
| FastAPI 容器 | PostgreSQL | `db:5432` |
| FastAPI 容器 | Redis | `redis:6379` |
| 服务器宿主机 | 已发布的容器服务 | `localhost:宿主机端口`（本机可达时） |

本地开发时，Vite 的 [`server.proxy`](https://vite.dev/config/server-options.html#server-proxy) 可以实现类似的代理机制，生产环境则可由 Nginx 承担代理职责，使 React 代码始终使用 `/api` 相对路径。代理目标应根据代理进程所在的网络配置。关于 Nginx 配置、路径转发和 HTTPS，可进一步参考 [EN-06 云服务与反向代理](06-cloud-and-reverse-proxy.md)。

**核心原则：浏览器使用外部可访问地址，同一 Docker 网络内的容器使用服务名称，反向代理负责连接这两个网络环境。**

## 8. Docker 数据存储与持久化

### 8.1 容器数据持久化问题

容器通常被设计为可替换的运行实例。当应用更新时，可以删除旧容器并根据新镜像创建新容器。

如果 PostgreSQL 数据、RAG 知识库文件、Agent 执行记录或模型缓存仅保存在容器可写层中，删除容器就可能导致数据丢失。

Docker 主要提供 Volume、Bind Mount 和 tmpfs Mount 等存储方式。

### 8.2 Volume 与 Bind Mount

![容器可写层、数据卷与绑定挂载](assets/05-docker-and-compose/10-storage-mounts.svg)

*图 10：容器可写层、数据卷与绑定挂载*

Volume 是由 Docker 管理的存储资源，生命周期可以独立于容器，适合数据库等持久化场景。

Bind Mount（绑定挂载）则将宿主机上的指定文件或目录直接挂载到容器内部，适合开发代码共享和配置文件挂载。

```bash
# 创建命名数据卷
docker volume create app_data

# 使用命名数据卷
docker run -v app_data:/app/data ai-backend:v1

# 使用绑定挂载
docker run -v ./app:/app/app:ro ai-backend:v1
```

其中，`ro` 表示只读挂载。默认情况下，普通绑定挂载通常具有读写权限。

| 对比维度 | Volume | Bind Mount |
|---|---|---|
| 存储位置 | Docker 管理 | 用户指定的宿主机路径 |
| 生命周期 | 可独立于容器 | 由宿主机文件决定 |
| 可移植性 | 通常较好 | 依赖宿主机目录结构 |
| 常见用途 | 数据库、持久化文件 | 源代码、配置文件 |
| 生产环境使用 | 常见 | 按实际需求使用 |

tmpfs 则主要用于基于内存的临时数据存储，不适合需要跨容器重建保留的重要数据。

### 8.3 AI 应用的数据存储选择

| 数据类型 | 推荐存储方式 |
|---|---|
| PostgreSQL 数据文件 | Volume 或外部数据库服务 |
| pgvector 向量索引 | 随 PostgreSQL 持久化 |
| Redis 临时缓存 | 根据用途决定是否持久化 |
| Agent 持久化状态 | 数据库或专门状态存储 |
| 用户上传文件 | Volume 或对象存储 |
| 本地模型权重 | Volume、Bind Mount 或外部模型存储 |
| 临时中间结果 | 容器临时存储或 tmpfs |
| 应用源代码 | 生产环境使用镜像，开发环境可绑定挂载 |

对于本地模型服务，大型模型权重通常可以与应用镜像分离管理，避免每次更新应用代码都重新构建和分发大量模型数据。

需要注意，**数据卷不等于备份**。数据卷仍然可能受到宿主机故障、误删除和数据损坏的影响。重要数据库应具有独立的备份与恢复机制。

## 9. Docker Compose

### 9.1 什么是 Docker Compose

Docker Compose 是用于声明和管理多容器应用的工具。

单独使用 Docker 时，需要分别执行多个 `docker run` 命令，并手动处理容器网络、环境变量、数据卷和服务启动关系。

Docker Compose 将这些运行要求统一定义在 YAML 配置文件中，从而可以通过一条命令启动和管理整个应用环境。

![Docker Compose 多服务编排机制](assets/05-docker-and-compose/11-compose-orchestration.svg)

*图 11：Docker Compose 多服务编排机制*

Dockerfile 主要描述镜像如何构建，Compose 文件主要描述应用由哪些服务组成，以及这些服务如何运行。

现代 Compose 推荐使用 `docker compose` 命令和 `compose.yaml` 文件。旧项目中可能存在 `docker-compose` 命令或 `docker-compose.yml` 文件。现代 Compose Specification 不再要求配置文件顶部声明 `version` 字段，该字段已经废弃。参见 [Version and name top-level elements](https://docs.docker.com/reference/compose-file/version-and-name/)。

### 9.2 Compose 文件的基本结构

```yaml
services:
  backend:
    build: ./backend

  db:
    image: postgres:18

volumes:
  db_data:

networks:
  app_network:
```

Compose 文件中的主要顶层对象包括：

| 配置项 | 作用 |
|---|---|
| `services` | 定义应用包含的服务 |
| `volumes` | 声明命名数据卷 |
| `networks` | 声明自定义网络 |
| `configs` | 声明可提供给服务的配置 |
| `secrets` | 声明可提供给服务的敏感信息 |

其中，Service 是 Compose 中的逻辑服务定义，一个 Service 可以对应一个或多个容器实例。

### 9.3 AI 后端多服务配置示例

以下示例展示 FastAPI、PostgreSQL + pgvector 和 Redis 的组合方式，重点是理解配置关系，而不是构建完整业务项目。

```yaml
services:
  backend:
    build: ./backend
    ports:
      - "127.0.0.1:8000:8000"
    environment:
      DB_HOST: db
      DB_PORT: "5432"
      DB_NAME: ai_app
      DB_USER: app
      DB_PASSWORD: ${DB_PASSWORD:?required}
      REDIS_URL: redis://redis:6379/0
      LLM_API_KEY: ${LLM_API_KEY:?required}
    depends_on:
      db:
        condition: service_healthy
      redis:
        condition: service_healthy
    restart: unless-stopped

  db:
    image: pgvector/pgvector:pg18
    environment:
      POSTGRES_DB: ai_app
      POSTGRES_USER: app
      POSTGRES_PASSWORD: ${DB_PASSWORD:?required}
    volumes:
      - db_data:/var/lib/postgresql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app -d ai_app"]
      interval: 10s
      timeout: 5s
      retries: 5
    restart: unless-stopped

  redis:
    image: redis:8
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5
    restart: unless-stopped

volumes:
  db_data:
```

该配置具有以下特点：

- 后端服务根据自身 Dockerfile 构建镜像。
- PostgreSQL 使用包含 pgvector 扩展的镜像。
- Redis 使用独立容器提供缓存服务。
- 后端通过服务名称连接数据库与 Redis。
- PostgreSQL 使用命名数据卷保存数据库文件。
- 数据库和 Redis 没有向宿主机发布端口。
- 后端启动前等待数据库和 Redis 通过健康检查。
- 密码和大模型 API Key 通过外部环境配置提供。

示例假设后端程序会读取上述环境变量，并按照应用需求完成数据库连接和初始化。使用 pgvector 镜像并不会自动在所有数据库中启用向量扩展，仍需通过数据库初始化或迁移机制执行相应操作。

还需要注意 PostgreSQL 官方镜像的版本差异：18 及以上版本的默认数据目录布局发生了变化，应将数据卷挂载到 `/var/lib/postgresql`；17 及更早版本的默认挂载路径通常为 `/var/lib/postgresql/data`。实际配置应与镜像版本及 `PGDATA` 设置保持一致。参见 [PostgreSQL Official Image](https://hub.docker.com/_/postgres) 与 [pgvector GitHub Repository](https://github.com/pgvector/pgvector)。

### 9.4 Compose 常用服务配置

| 配置项 | 作用 |
|---|---|
| `image` | 指定已有镜像 |
| `build` | 指定镜像构建配置 |
| `ports` | 发布容器端口 |
| `environment` | 设置容器环境变量 |
| `env_file` | 从文件加载容器环境变量 |
| `volumes` | 配置数据挂载 |
| `networks` | 指定服务连接的网络 |
| `depends_on` | 声明服务启动依赖 |
| `healthcheck` | 定义服务健康检查 |
| `restart` | 设置容器重启策略 |
| `command` | 覆盖镜像默认命令或参数 |
| `entrypoint` | 覆盖镜像入口程序 |
| `mem_limit` | 限制容器内存使用 |
| `cpus` | 限制容器 CPU 使用 |

实际开发中，通常不需要为所有服务手动设置 `container_name`。Compose 已经具备项目命名和服务发现机制，固定容器名称还可能限制服务扩展。

### 9.5 Compose 常用命令

| 命令 | 作用 |
|---|---|
| `docker compose up -d` | 创建并后台启动服务 |
| `docker compose up -d --build` | 构建镜像并启动或更新服务 |
| `docker compose build` | 构建服务镜像 |
| `docker compose pull` | 拉取服务镜像 |
| `docker compose ps` | 查看服务容器状态 |
| `docker compose logs -f` | 持续查看日志 |
| `docker compose exec backend sh` | 进入后端容器执行 Shell |
| `docker compose config` | 检查并展示解析后的配置 |
| `docker compose stop` | 停止服务容器 |
| `docker compose restart` | 重启服务容器 |
| `docker compose down` | 停止并删除项目容器及相关网络 |

其中，`docker compose restart` 不会自动应用修改后的 Compose 环境变量或其他容器创建配置。修改配置后，通常需要通过 `docker compose up -d` 重新创建受影响的容器。

普通的 `docker compose down` 默认保留命名数据卷，而：

```bash
docker compose down -v
```

还会删除项目中相关的非外部数据卷，可能导致数据库数据丢失。执行前必须确认数据用途和备份情况。

## 10. 环境变量与配置管理

### 10.1 镜像构建配置与容器运行配置

应用的配置可以分为构建时配置与运行时配置。

| 配置类型 | 常见机制 | 典型用途 |
|---|---|---|
| 构建时参数 | Dockerfile `ARG` | 基础镜像版本、构建选项 |
| 默认环境变量 | Dockerfile `ENV` | 应用默认配置 |
| 运行时配置 | Compose `environment`、`env_file` | 数据库地址、运行模式 |
| 敏感配置 | Secrets、外部密钥管理服务 | API Key、数据库密码 |

工程上通常希望同一个后端镜像能够用于开发、测试和生产环境，通过运行时配置适应不同环境，而不是为不同数据库地址或 API Key 重新构建镜像。

### 10.2 Compose 中的 .env 文件

假设项目中存在 `.env` 文件：

```dotenv
DB_PASSWORD=replace_with_password
LLM_API_KEY=replace_with_api_key
```

Compose 可以通过变量插值（Interpolation）读取配置：

```yaml
services:
  backend:
    environment:
      DB_PASSWORD: ${DB_PASSWORD}
      LLM_API_KEY: ${LLM_API_KEY}
```

常见变量插值语法包括：

| 语法 | 作用 |
|---|---|
| `${VAR}` | 使用变量值 |
| `${VAR:-default}` | 变量未设置或为空时使用默认值 |
| `${VAR:?required}` | 变量未设置或为空时报告错误 |

需要区分三个概念：

| 配置机制 | 作用 |
|---|---|
| 项目 `.env` | 为 Compose 配置插值提供变量 |
| `environment` | 显式设置容器环境变量 |
| `env_file` | 从指定文件加载容器环境变量 |

`.env` 文件中的变量并不会仅因为文件存在就全部自动传入容器，通常仍然需要使用 `environment` 引用，或者通过 `env_file` 显式加载。

当同一变量通过多种方式配置时，还存在环境变量优先级问题。一般而言，服务级 `environment` 可以覆盖 `env_file` 中的同名变量。参见 [Variable interpolation](https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/) 与 [Environment variables precedence](https://docs.docker.com/compose/how-tos/environment-variables/envvars-precedence/)。

### 10.3 前端与后端配置的区别

FastAPI 后端通常可以在程序运行时读取环境变量，例如：

```python
import os

api_key = os.environ["LLM_API_KEY"]
```

而普通 Vite 前端的 `VITE_` 环境变量主要在构建时被转换到静态代码中。前端镜像已经构建完成后，修改容器环境变量通常不会自动修改浏览器中的 JavaScript 配置。

因此，生产环境的前端配置可以通过同源 API 路径、重新构建或者专门的运行时配置机制解决。

大模型 API Key 不能放在 `VITE_LLM_API_KEY` 等会进入前端构建产物的变量中。

相关知识参见 [FE-07《前端工具链与样式工程》](../04-frontend/07-frontend-toolchain.md)。

## 11. 健康检查与服务可靠性

### 11.1 容器运行不等于服务可用

容器处于 Running 状态，只说明其主要进程仍然运行，并不代表应用已经能够正确处理业务请求。

例如，PostgreSQL 容器可能已经启动，但仍在初始化数据库；FastAPI 进程可能存在，但模型加载尚未完成；Agent Worker 可能仍在运行，但已经无法连接任务队列。

因此，需要通过健康检查（Health Check）进一步判断服务状态。

### 11.2 健康检查机制

以 FastAPI 为例，可以提供一个健康检查接口：

```python
from fastapi import FastAPI

app = FastAPI()


@app.get("/health")
def health():
    return {"status": "ok"}
```

在 Compose 中配置：

```yaml
healthcheck:
  test:
    - CMD
    - python
    - -c
    - "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=3)"
  interval: 30s
  timeout: 5s
  retries: 3
  start_period: 20s
```

常见健康检查参数：

| 参数 | 含义 |
|---|---|
| `test` | 执行的健康检查命令 |
| `interval` | 检查间隔 |
| `timeout` | 单次检查超时时间 |
| `retries` | 判定不健康前允许的连续失败次数 |
| `start_period` | 为应用初始化预留的启动宽限期 |

Docker 根据检查命令的执行结果判断容器健康状态。

通常可以区分两类应用检查：

| 检查类型 | 主要判断内容 |
|---|---|
| 存活检查（Liveness） | 应用是否仍能够正常响应 |
| 就绪检查（Readiness） | 应用是否具备接收业务请求的条件 |

普通 Docker 健康检查主要提供一个统一的健康状态，不具备 Kubernetes 中独立的存活探针与就绪探针机制。

对于 AI 应用，健康检查不宜每次都发起真实的大模型生成请求，否则可能增加 Token 成本、延迟及外部依赖故障的影响。

### 11.3 depends_on 与服务启动顺序

以下配置只能表达基本的启动依赖：

```yaml
depends_on:
  - db
```

它并不保证 PostgreSQL 已完成初始化并可以处理业务请求。

如果需要等待数据库健康检查通过，可以使用：

```yaml
depends_on:
  db:
    condition: service_healthy
```

![基于健康检查的服务启动依赖](assets/05-docker-and-compose/12-healthcheck-startup.svg)

*图 12：基于健康检查的服务启动依赖*

但启动阶段的健康检查不能替代应用自身的异常处理机制。数据库可能在后端启动后发生重启或断连，因此后端仍然需要连接重建、超时和必要的重试策略。

### 11.4 容器重启策略

| 策略 | 含义 |
|---|---|
| `no` | 不自动重启 |
| `on-failure` | 进程异常退出时重启 |
| `always` | 按 Docker 的重启规则自动重启 |
| `unless-stopped` | 类似 always，但保留显式停止的意图 |

对于需要长期运行的 FastAPI、Redis 等服务，`unless-stopped` 是常见的单机部署选择。

需要注意，Docker 的普通重启策略主要依据容器进程的退出情况，而不是健康检查状态。**容器被标记为 unhealthy 并不会仅凭普通 restart 策略自动重启。**

## 12. Docker 在 AI 全栈开发中的应用

### 12.1 典型 AI 应用的容器化架构

一个包含 RAG、Agent 和后台任务处理能力的 AI 全栈应用，可以采用如下部署结构。

![典型 AI 全栈应用的容器化部署架构](assets/05-docker-and-compose/13-ai-fullstack-architecture.svg)

*图 13：典型 AI 全栈应用的容器化部署架构*

不同容器承担相对独立的职责。

| 容器 | 主要职责 |
|---|---|
| Frontend | 提供 React 静态页面及 API 转发入口 |
| Backend | 提供业务 API、RAG 检索、Agent 调用和流式响应 |
| PostgreSQL | 保存用户、业务数据和向量索引 |
| Redis | 缓存、临时状态和任务队列基础设施 |
| Worker | 执行文档解析、Embedding、长时间 Agent 任务 |
| Model Server（可选） | 提供本地大模型推理服务 |

不应简单地将所有组件安装到同一个容器中。按照服务职责拆分容器，有利于独立更新、故障定位、资源管理和后续扩展。

但容器化并不意味着必须采用微服务架构。一个模块化单体 FastAPI 应用，同样可以通过一个后端容器与独立数据库容器组合运行。

### 12.2 API 服务与 Worker 容器部署

Worker（工作进程）容器是专门用于执行后台任务的容器。它并不是 Docker 提供的特殊容器类型，而是根据应用程序的运行职责定义的一种服务。

在典型的 AI 应用中，Backend 容器负责接收用户请求、提供业务 API 和实时响应；Worker 容器负责执行文档解析、批量向量化、长时间 Agent 工作流等后台任务。两者通常通过 Redis 等消息中间件实现任务传递。例如，Backend 在可靠受理文档处理任务后即可返回任务 ID，Worker 从任务队列获取任务，独立执行并将业务任务状态及结果保存至数据库。

![Backend 与 Worker 容器的职责分离](assets/05-docker-and-compose/13a-worker-deployment.svg)

*图 13a：Backend 与 Worker 容器的职责分离*

将 Worker 独立部署具有以下优势：

- **请求与任务解耦：** API 服务不必等待耗时任务完成即可响应用户。
- **资源隔离：** 可以分别为 Backend 和 Worker 配置 CPU、内存及 GPU 资源，减少不同服务之间的资源争抢。
- **独立扩容：** 根据后台任务数量增加 Worker 容器，而不必同步增加 API 服务实例。
- **故障隔离：** Worker 进程异常退出不会直接导致 API 服务进程退出。

AI 应用的 Web API 和后台任务 Worker 经常使用相同的 Python 代码与依赖，但运行不同的入口程序。

此时可以共用一个镜像：

```yaml
services:
  backend:
    image: ai-backend:v1
    command:
      - uvicorn
      - app.main:app
      - --host
      - 0.0.0.0
      - --port
      - "8000"

  worker:
    image: ai-backend:v1
    command: ["python", "-m", "app.worker"]
```

该配置假设镜像已经构建，且项目提供对应的 Worker 模块。

这种方式能够保持 API 与 Worker 的代码版本和依赖环境一致，同时允许两种服务独立启动、停止及扩展。

Worker 通常不需要向宿主机发布端口，因为它主动连接消息队列获取任务，而不是直接接收用户的 HTTP 请求。Backend、Worker 和 Redis 可以通过 Docker Compose 的内部网络通信。

当后台任务数量增加时，可以通过 Docker Compose 扩展 Worker 实例：

```bash
docker compose up -d --scale worker=3
```

在各 Worker 连接同一消息代理并订阅同一任务队列的情况下，多个 Worker 容器可以并行消费任务，从而提高整体任务处理能力。实际吞吐量仍受宿主机资源、数据库及外部模型 API 等因素限制。

后台任务的提交、消费、确认、重试及可靠执行机制参见 [BE-10《后台任务与消息队列》](../03-backend/10-background-jobs.md)。

### 12.3 GPU 容器与本地模型部署

如果 AI 应用直接调用外部大模型 API，通常不需要在应用服务器上配置 GPU。

如果使用 PyTorch、Ollama 或 vLLM 等工具执行本地模型推理，则可能需要让容器访问宿主机 GPU。

常见的 NVIDIA GPU 容器运行环境需要具备宿主机 NVIDIA 驱动、NVIDIA Container Toolkit，以及兼容的容器内 CUDA 或相关计算库。

配置完成后，可以通过类似命令为容器提供 GPU 访问能力：

```bash
docker run --gpus all my-model-server:1.0
```

Docker 本身不会提供额外的 GPU 算力，也不会自动解决 CUDA 版本兼容性、显存不足和模型推理性能问题。

对于 AI 全栈开发岗位，当前阶段理解 GPU 容器的作用和基本运行条件即可。模型推理和服务化知识归 [EN-08《开源模型推理与服务化》](08-model-serving.md)。

## 13. 容器部署的工程规范

### 13.1 容器的不可变交付思想

容器化应用通常采用不可变基础设施（Immutable Infrastructure）的交付思想，即通过构建新镜像和替换容器完成版本更新，而不是直接登录生产容器修改代码和安装依赖。

![基于镜像版本的应用交付流程](assets/05-docker-and-compose/14-immutable-delivery.svg)

*图 14：基于镜像版本的应用交付流程*

这种方式有利于追踪版本、重复部署以及回滚。

但是，应用镜像的回滚并不等于整个系统的回滚。如果新版本已经执行数据库结构迁移，还需要考虑数据库结构与旧应用版本是否兼容。

### 13.2 最小权限与容器安全

Docker 提供了隔离能力，但容器不应被视为绝对安全的沙箱。

基本安全规范如下：

| 安全措施 | 目的 |
|---|---|
| 使用可信基础镜像 | 降低供应链风险 |
| 使用非 root 用户运行应用 | 减少进程权限 |
| 定期更新镜像及依赖 | 修复已知安全漏洞 |
| 避免使用 `--privileged` | 防止授予过多宿主机权限 |
| 避免随意挂载 Docker Socket | 防止容器获得高权限 Docker 控制能力 |
| 减少对外发布的端口 | 降低攻击面 |
| 按需使用只读挂载 | 限制文件修改权限 |
| 限制 CPU 和内存 | 防止单个服务耗尽宿主机资源 |

例如，可以在 Dockerfile 中创建专门的运行用户：

```dockerfile
RUN useradd --create-home --uid 10001 appuser

USER appuser
```

上述指令适用于具有 `useradd` 工具的 Linux 基础镜像，还需要确保运行用户对必要文件及挂载目录具有适当权限。

对于能够执行代码、调用 Shell 或使用外部工具的 AI Agent，普通 Docker 容器本身并不足以保证安全，还需要结合权限控制、网络限制、工具授权及执行隔离机制。

相关知识参见 [EN-03《Web 与应用安全》](03-application-security.md) 和 [EN-04《AI 应用安全》](04-ai-security.md)。

### 13.3 密钥与敏感信息管理

不应将数据库密码、大模型 API Key 或其他敏感信息直接写入 Dockerfile。

```dockerfile
# 错误示例
ENV LLM_API_KEY=real_api_key
```

构建参数 `ARG` 也不适合传递敏感信息。构建过程中复制到镜像层的敏感文件，即使在后续步骤中删除，也可能继续存在于历史镜像层中。

对于构建阶段必须使用的凭据，可以使用 BuildKit Secret Mount；对于运行阶段的敏感信息，可以使用 Compose Secrets 或外部密钥管理服务。

需要注意，普通环境变量和 `.env` 文件并不是加密的密钥存储机制，具备相关访问权限的人员或程序仍然可能读取其中的内容。

### 13.4 Docker Compose 的适用边界

| 应用场景 | Docker Compose 适用性 |
|---|---|
| 本地全栈开发 | 非常适合 |
| 团队开发环境统一 | 非常适合 |
| 集成测试环境 | 非常适合 |
| AI Demo 与原型系统 | 非常适合 |
| 小型应用单机部署 | 适合 |
| 企业内部单机 AI 服务 | 视可靠性要求而定 |
| 大规模多节点高可用系统 | 通常需要其他编排平台 |

Docker Compose 主要解决多容器应用的配置和生命周期管理问题，通常用于单机环境。它不提供与 Kubernetes 等平台等价的跨节点调度、自动扩缩容和集群级故障迁移能力。

对于 AI 全栈开发岗位，优先掌握 Docker Compose 即可覆盖大量日常开发、测试和基础部署场景。Kubernetes 可以作为后续拓展知识学习。

## 14. 常见问题与故障排查

### 14.1 常见容器问题

| 问题 | 可能原因 | 排查方向 |
|---|---|---|
| 容器启动后立即退出 | 主进程结束、启动命令错误、应用异常 | `docker logs` |
| 浏览器无法访问后端 | 未发布端口、监听地址错误、防火墙限制 | `docker ps`、端口配置 |
| 后端无法连接数据库 | 使用了 localhost、网络不通、数据库未就绪 | 服务名称、网络、健康检查 |
| 更新代码后仍运行旧版本 | 未重新构建镜像或重建容器 | `docker compose up -d --build` |
| 修改环境变量后没有生效 | 仅重启旧容器、配置来源错误 | `docker compose config`、重建容器 |
| 删除容器后数据丢失 | 数据保存在可写层或错误的挂载位置 | 检查 Volume 配置 |
| 挂载后应用文件消失 | 挂载目录遮盖了镜像原有文件 | 检查挂载路径 |
| 镜像体积过大 | 基础镜像过大、包含构建依赖或模型文件 | `docker history` |
| 镜像构建速度慢 | 缓存频繁失效、构建上下文过大 | Dockerfile、`.dockerignore` |
| 容器出现 OOM | 内存不足或超过资源限制 | `docker stats`、`docker inspect` |
| 本地镜像在服务器上无法运行 | CPU 架构或系统平台不兼容 | 检查 amd64、arm64 等平台 |

### 14.2 推荐的故障排查顺序

![容器化应用的基本故障排查路径](assets/05-docker-and-compose/15-troubleshooting.svg)

*图 15：容器化应用的基本故障排查路径*

排查问题时，应先确定故障属于应用程序、运行配置、网络连接、数据存储还是宿主机资源，再针对对应层次定位。

对于包含密钥的项目，应注意 `docker compose config`、`docker inspect` 和环境变量检查命令可能显示敏感信息，不应直接将完整输出公开或提交到 Git。

## 15. 知识自检

完成本篇教程后，应当能够回答以下问题，而不只是记忆 Docker 命令。

**基础概念与运行机制**

1. Docker 主要解决什么工程问题？
2. Docker 容器与虚拟机的区别是什么？
3. Namespaces 与 Cgroups 分别解决什么问题？
4. 镜像、容器和镜像仓库之间是什么关系？
5. 镜像分层和容器可写层有什么作用？

**镜像构建**

6. Dockerfile 中的 RUN、CMD 和 ENTRYPOINT 有什么区别？
7. 为什么应该先复制依赖文件并安装依赖，再复制应用代码？
8. `.dockerignore` 的作用是什么？
9. 为什么 React 前端适合使用多阶段构建？
10. Docker 镜像的 Tag 与 Digest 有什么区别？

**网络与存储**

11. `-p 8080:8000` 表示什么？
12. 为什么 FastAPI 容器中的 localhost 不能用于连接独立的数据库容器？
13. 为什么用户浏览器不能直接访问 Docker 内部服务名称？
14. Volume 与 Bind Mount 有什么区别？
15. 为什么删除数据库容器可能导致数据丢失？

**Compose 与工程应用**

16. Dockerfile 与 Compose 文件分别承担什么职责？
17. `.env`、`environment` 和 `env_file` 有什么区别？
18. 为什么 `depends_on` 不一定能保证数据库已经可用？
19. 容器处于 unhealthy 状态时，普通 restart 策略是否会自动重启容器？
20. 如何使用 Docker Compose 组织前端、后端、数据库、Redis 和 Agent Worker？
21. Docker Compose 与 Kubernetes 的适用场景有什么区别？

## 16. 本篇教程的知识体系与学习重点

![Docker 与 Docker Compose 知识体系：容器基础、镜像构建、容器网络、数据存储、多服务编排与工程可靠性](assets/05-docker-and-compose/16-knowledge-map.svg)

对于 AI 全栈开发岗位，本篇知识可以按照以下层次掌握：

| 掌握程度 | 知识内容 |
|---|---|
| 熟练掌握 | 镜像与容器、Dockerfile、常用命令、端口映射、Volume、Compose 配置 |
| 理解原理 | 容器隔离、镜像分层、构建缓存、多阶段构建、服务发现、健康检查 |
| 具备工程意识 | 环境一致性、版本管理、数据持久化、资源限制、密钥管理 |
| 了解即可 | OCI、containerd、GPU 容器、跨主机网络 |
| 暂不深入 | 容器运行时源码、Linux 内核实现、Kubernetes 集群运维 |

学习 Docker 的最终目的，不是成为专职容器运维工程师，而是具备将 AI 应用及其依赖服务组织成可复现、可配置、可部署、可维护的软件系统的能力。

## 参考资料

| 资料 | 主要内容 |
|---|---|
| [Docker Overview](https://docs.docker.com/get-started/docker-overview/) | Docker 基础概念与体系结构 |
| [Dockerfile Reference](https://docs.docker.com/reference/dockerfile/) | Dockerfile 指令参考 |
| [Docker Build Cache](https://docs.docker.com/build/cache/) | 镜像构建缓存 |
| [Docker Building Best Practices](https://docs.docker.com/build/building/best-practices/) | 镜像构建最佳实践 |
| [Docker Storage](https://docs.docker.com/engine/storage/) | 容器存储与持久化 |
| [Docker Port Publishing](https://docs.docker.com/engine/network/port-publishing/) | 容器端口发布 |
| [Docker Compose Application Model](https://docs.docker.com/compose/intro/compose-application-model/) | Compose 应用模型 |
| [Compose File Reference](https://docs.docker.com/reference/compose-file/) | Compose 配置规范 |
| [Networking in Compose](https://docs.docker.com/compose/how-tos/networking/) | 多容器网络与服务发现 |
| [Environment Variables in Compose](https://docs.docker.com/compose/how-tos/environment-variables/) | 环境变量及配置机制 |
| [Compose Startup Order](https://docs.docker.com/compose/how-tos/startup-order/) | 服务依赖及健康检查 |
| [PostgreSQL Official Image](https://hub.docker.com/_/postgres) | PostgreSQL 容器配置 |
| [pgvector GitHub Repository](https://github.com/pgvector/pgvector) | pgvector 镜像及向量扩展 |
