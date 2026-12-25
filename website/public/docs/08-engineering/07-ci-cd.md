---
read_date: null
is_read: false
mastery: null
---

# CI/CD 与 GitHub Actions

- **教程 ID：** EN-07
- **所属模块：** 工程化、部署与安全
- **学习优先级：** P1（进阶）
- **前置知识：** [EN-01 软件测试与质量保障](01-software-testing.md)、[EN-05 Docker 与 Docker Compose](05-docker-and-compose.md)、[CS-07 Git 与版本控制](../01-foundations/07-git.md)
- **最后更新日期：** 2026-12-01

## 1. 学习目标与适用范围

CI/CD 是现代软件工程中实现自动化测试、构建、交付和部署的重要机制。对于 AI 全栈开发工程师而言，除了能够开发前端页面、后端服务、RAG 系统和 Agent 应用，还需要理解如何将不断更新的代码可靠地交付到生产环境。

本篇以 GitHub Actions 为主要工具，围绕以下知识展开：

- CI、持续交付与持续部署的概念和区别。
- CI/CD 流水线的组成与运行机制。
- GitHub Actions 的核心概念与 YAML 配置。
- 自动化测试、构建、制品管理与镜像发布。
- 部署环境、版本管理、发布策略与回滚。
- 流水线的权限控制与机密管理。
- AI 全栈应用中的持续集成与自动化评测。

本篇侧重工程原理与常用配置，不重复 Git 操作、软件测试方法和 Docker 容器原理，也不深入 Jenkins 集群运维、Kubernetes 部署及复杂企业级 DevOps 平台建设。

## 2. CI/CD 的基本概念

### 2.1 为什么需要 CI/CD

假设开发了一个由 React、FastAPI、PostgreSQL 和大模型 API 组成的 AI 应用。每次修改代码后，如果完全依靠人工完成测试和部署，通常需要执行以下操作：

1. 拉取最新代码。
2. 安装或更新项目依赖。
3. 检查前后端代码质量。
4. 执行自动化测试。
5. 构建前端静态资源和 Docker 镜像。
6. 将构建产物上传至服务器或镜像仓库。
7. 更新服务器上的应用。
8. 检查新版本是否正常运行。

随着开发人员增加、代码频繁更新和系统复杂度提高，人工执行这些操作容易产生环境不一致、测试遗漏、部署错误和版本混乱等问题。

**CI/CD 的核心思想是将软件从代码变更到可靠交付的过程标准化、自动化和可追踪化。**

开发者将代码提交至版本控制系统后，预先定义的流水线便可以按照触发条件自动执行相应任务。

### 2.2 持续集成（Continuous Integration，CI）

持续集成是指开发人员频繁地将代码变更集成到共享代码库中，并通过自动化构建、测试和代码检查尽早发现问题。

常见的 CI 工作包括：

| 检查环节 | 主要作用 | 常用工具 |
|---|---|---|
| 代码规范检查 | 发现不符合规范的代码 | Ruff、ESLint |
| 静态类型检查 | 发现潜在类型错误 | mypy、TypeScript |
| 单元测试 | 验证独立函数和模块 | pytest、Vitest |
| 集成测试 | 验证组件之间的协作 | pytest、测试数据库 |
| 安全检查 | 发现依赖漏洞等风险 | Dependabot、Trivy |
| 构建检查 | 验证代码是否能够成功构建 | Vite、Docker |

例如，开发者修改 FastAPI 的接口逻辑并创建 Pull Request（PR）后，CI 流水线自动执行测试。如果测试失败，可以通过仓库的合并规则阻止该 PR 合入主分支。

持续集成强调的是**频繁集成、自动验证和快速反馈**，而不是简单地定时运行测试脚本。

### 2.3 持续交付（Continuous Delivery，CD）

持续交付是在持续集成的基础上，通过自动化构建、测试和发布准备，使软件始终处于可以可靠部署的状态。

例如，代码合入主分支后，流水线自动生成 Docker 镜像，将镜像上传至镜像仓库，并部署到预发布环境进行验证。当需要正式上线时，由负责人批准生产环境部署。

持续交付并不要求每一次通过验证的代码变更都立即进入生产环境。

### 2.4 持续部署（Continuous Deployment，CD）

持续部署进一步自动化生产环境的发布过程。符合发布条件并通过全部自动化质量检查的代码变更，可以在没有逐次人工审批的情况下自动部署到生产环境。

持续部署依赖可靠的自动化测试、部署验证、运行监控与故障恢复机制。如果质量保障体系不完善，盲目实施持续部署可能增加生产环境风险。

### 2.5 CI 与两种 CD 的区别

![CI、持续交付与持续部署的能力递进关系](assets/07-ci-cd/01-ci-delivery-deployment.svg)

*图 1：CI、持续交付与持续部署的能力递进关系*

| 对比维度 | 持续集成 | 持续交付 | 持续部署 |
|---|---|---|---|
| 英文简称 | CI | CD | CD |
| 核心目标 | 保证代码集成质量 | 保持软件可发布 | 自动发布到生产环境 |
| 自动化测试 | 是 | 是 | 是 |
| 自动生成发布制品 | 可以 | 通常需要 | 通常需要 |
| 自动部署到测试环境 | 可选 | 通常采用 | 通常采用 |
| 生产发布决策 | 不涉及 | 可以人工审批 | 自动化 |
| 工程能力要求 | 基础 | 较高 | 较高且需要可靠的生产保障 |

对于中小型 AI 全栈项目，通常优先建立持续集成与持续交付能力，随后根据业务风险和质量保障水平决定是否采用持续部署。

## 3. CI/CD 流水线的组成与运行机制

### 3.1 什么是流水线（Pipeline）

流水线是由多个自动化任务按照一定的依赖关系组织形成的软件交付流程。每个任务负责完成特定工作，例如安装依赖、运行测试、构建镜像或部署服务。

典型的 AI 全栈应用流水线如下。

![AI 全栈应用 CI/CD 流水线](assets/07-ci-cd/02-fullstack-pipeline.svg)

*图 2：AI 全栈应用 CI/CD 流水线*

前端与后端检查可以并行执行，镜像发布则需要等待相关检查成功完成。这种任务依赖关系既能够提高执行效率，也能够避免存在明显缺陷的代码进入部署环节。

### 3.2 流水线的核心组成

| 组成 | 英文 | 职责 |
|---|---|---|
| 触发器 | Trigger | 决定何时启动流水线 |
| 阶段 | Stage | 将交付过程划分为不同环节 |
| 任务 | Job | 执行一组相关操作 |
| 步骤 | Step | 执行具体命令或操作 |
| 执行器 | Runner | 提供任务运行所需的计算环境 |
| 制品 | Artifact | 保存测试、构建等过程产生的文件 |
| 质量门禁 | Quality Gate | 决定是否允许进入后续环节 |
| 部署环境 | Environment | 定义发布目标及其保护规则 |

不同 CI/CD 平台的术语和实现方式有所区别。例如，GitHub Actions 没有独立的 `stage` 配置字段，通常通过 Job 及其依赖关系组织不同阶段。

### 3.3 质量门禁

质量门禁是指软件必须满足指定的质量条件，才能进入下一阶段。

常见条件包括自动化测试通过、代码能够成功构建、覆盖率达到项目要求、不存在超出允许范围的安全漏洞，以及 AI 应用关键评测指标未出现不可接受的退化。

需要区分两个层次：流水线任务失败可以阻止其依赖任务继续执行，但不一定能够阻止 PR 合并。若希望强制执行合并前检查，还需要在 GitHub 仓库中配置分支保护规则或 Rulesets，并将相应检查设置为必需状态检查（Required Status Checks）。

## 4. GitHub Actions 基础

### 4.1 什么是 GitHub Actions

GitHub Actions 是 GitHub 提供的事件驱动自动化平台，可以根据仓库事件自动执行预定义任务。

GitHub Actions 不仅能够实现 CI/CD，还可以用于自动生成文档、处理 Issue、执行定时任务和定期运行 AI 应用评测。

其工作流使用 YAML 文件定义，并存储在代码仓库的 `.github/workflows/` 目录中。参见 [GitHub Actions 核心概念](https://docs.github.com/en/actions/concepts)与[工作流配置语法](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)。

```text
ai-application/
├── .github/
│   └── workflows/
│       ├── ci.yml
│       ├── release.yml
│       └── evaluation.yml
├── frontend/
├── backend/
└── compose.yaml
```

工作流文件与应用代码一起纳入 Git 版本管理。这种通过配置文件定义流水线的方式通常称为 Pipeline as Code。

### 4.2 GitHub Actions 的核心概念

![Event、Workflow、Job、Runner 与 Step 的关系](assets/07-ci-cd/03-actions-components.svg)

*图 3：Event、Workflow、Job、Runner 与 Step 的关系*

| 概念 | 含义 |
|---|---|
| Event | 触发工作流运行的事件 |
| Workflow | YAML 文件定义的完整自动化流程 |
| Workflow Run | 工作流的一次具体执行 |
| Job | 工作流中的一组执行步骤 |
| Step | Job 中的单个操作 |
| Action | 可复用的自动化操作组件 |
| Runner | 实际执行 Job 的计算环境 |

需要特别注意以下运行机制：

- 一个仓库可以包含多个 Workflow。
- 一个 Workflow 可以包含多个 Job。
- 没有依赖关系的 Job 默认可以并行执行。
- 同一个 Job 中的 Step 按顺序执行，并共享工作区文件。
- 不同 Job 不应假设共享本地文件系统，需要通过制品或输出参数传递数据。

### 4.3 Runner：任务执行环境

GitHub Actions 支持两种主要的 Runner。

| 对比维度 | GitHub-hosted Runner | Self-hosted Runner |
|---|---|---|
| 基础设施 | GitHub 提供 | 用户自行提供 |
| 环境维护 | GitHub 负责 | 用户负责 |
| 环境定制 | 相对有限 | 灵活 |
| 私有网络访问 | 需要相应网络配置 | 可以部署在企业内网 |
| GPU 与特殊硬件 | 取决于可用规格 | 可以自行配置 |
| 适用场景 | 常规测试与构建 | 内网部署、专用硬件、模型评测 |

普通 AI 全栈项目通常使用 GitHub-hosted Runner，例如：

```yaml
runs-on: ubuntu-latest
```

对于需要访问企业内网、工业系统或本地 GPU 的任务，可以考虑 Self-hosted Runner。

Self-hosted Runner 可能保留任务运行产生的文件和状态，并且能够访问所在网络中的资源，因此需要特别注意环境隔离与不可信代码执行风险。

## 5. GitHub Actions 工作流配置

以下配置基于 GitHub.com 的 GitHub Actions，相关官方文档查阅日期为 2026 年 12 月 1 日。示例使用已发布的 v6 系列官方 Actions，以保持教学示例的可读性；实际项目应根据运行环境选择受支持版本并固定经过验证的依赖。

### 5.1 最小工作流示例

```yaml
name: Backend CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

permissions:
  contents: read

jobs:
  test:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v6

      - name: Set up Python
        uses: actions/setup-python@v6
        with:
          python-version: "3.12"

      - name: Install dependencies
        run: pip install -r requirements.txt

      - name: Run tests
        run: python -m pytest
```

该工作流假设 Python 项目位于仓库根目录，`requirements.txt` 中包含应用依赖和测试依赖。

当代码被推送至 `main` 分支，或者针对 `main` 分支的 PR 发生默认支持的触发事件时，GitHub Actions 将执行测试任务。

### 5.2 常用 YAML 配置字段

| 字段 | 作用 |
|---|---|
| `name` | 工作流或任务名称 |
| `on` | 定义触发事件 |
| `jobs` | 定义工作流任务 |
| `runs-on` | 指定 Runner 环境 |
| `steps` | 定义任务执行步骤 |
| `uses` | 调用 Action |
| `run` | 执行 Shell 命令 |
| `with` | 向 Action 传递参数 |
| `env` | 设置环境变量 |
| `needs` | 声明任务依赖 |
| `if` | 设置执行条件 |
| `permissions` | 配置 GITHUB_TOKEN 权限 |
| `strategy` | 设置任务执行策略，例如矩阵测试 |
| `environment` | 声明部署环境 |
| `concurrency` | 控制任务或工作流的并发执行 |
| `timeout-minutes` | 限制任务执行时间 |

完整字段及具体行为参见 [GitHub Actions Workflow Syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)。

### 5.3 工作流触发事件

GitHub Actions 采用事件驱动机制，常见触发方式如下。

| 事件 | 触发条件 | 常见用途 |
|---|---|---|
| `push` | 推送代码或标签 | 测试、构建、发布 |
| `pull_request` | PR 创建、更新等事件 | 合并前质量检查 |
| `workflow_dispatch` | 手动启动 | 手动部署、重新评测 |
| `schedule` | 按计划运行 | 定期回归测试、AI 评测 |
| `release` | Release 相关事件 | 正式版本发布 |
| `workflow_call` | 被其他工作流调用 | 复用工作流 |

例如，每天定时运行 AI 应用评测，同时允许手动触发：

```yaml
on:
  schedule:
    - cron: "0 2 * * *"
  workflow_dispatch:
```

该表达式表示每天 UTC 02:00 计划执行。定时工作流可能受到平台调度负载影响，并不保证精确到秒执行。

对于采用 Monorepo 的全栈项目，还可以使用 `paths` 等过滤条件，根据代码变更范围触发工作流。但如果整个必需检查工作流因路径过滤而未运行，需要注意它可能导致 PR 一直等待状态检查。

### 5.4 Job 依赖与条件执行

通过 `needs` 可以控制 Job 的执行顺序。

```yaml
jobs:
  backend-test:
    runs-on: ubuntu-latest
    steps:
      - run: echo "Backend testing"

  frontend-test:
    runs-on: ubuntu-latest
    steps:
      - run: echo "Frontend testing"

  build:
    needs: [backend-test, frontend-test]
    runs-on: ubuntu-latest
    steps:
      - run: echo "Build application"
```

上述命令仅用于演示任务依赖关系。

![通过 needs 建立 Job 依赖关系](assets/07-ci-cd/04-job-dependencies.svg)

*图 4：通过 needs 建立 Job 依赖关系*

还可以使用 `if` 限制执行条件，例如只允许主分支的 push 事件执行发布任务：

```yaml
if: github.event_name == 'push' && github.ref == 'refs/heads/main'
```

默认情况下，如果前置任务失败或被跳过，依赖它的后续任务也会被跳过，除非另外设置适当的条件。

### 5.5 Context 与表达式

Context（上下文）用于访问工作流执行过程中产生的各种信息。

| Context | 主要用途 |
|---|---|
| `github` | 仓库、分支、事件、Commit SHA 等 |
| `env` | 工作流环境变量 |
| `vars` | GitHub 中配置的普通变量 |
| `secrets` | 已配置的机密信息 |
| `runner` | Runner 的运行环境信息 |
| `steps` | 当前 Job 的步骤状态与输出 |
| `needs` | 前置 Job 的状态与输出 |
| `matrix` | 当前矩阵任务的参数 |

GitHub Actions 通常使用 `${{ ... }}` 表达式访问这些信息。

```yaml
env:
  APP_VERSION: ${{ github.sha }}

steps:
  - run: echo "$APP_VERSION"
```

这里涉及两种不同的变量处理机制：`${{ github.sha }}` 由 GitHub Actions 表达式系统解析，而 `$APP_VERSION` 由 Runner 中的 Shell 读取。

### 5.6 矩阵测试（Matrix Testing）

矩阵测试用于让同一组任务在不同参数组合下执行，例如验证 Python 项目对多个 Python 版本的兼容性。

```yaml
jobs:
  test:
    runs-on: ubuntu-latest

    strategy:
      matrix:
        python-version: ["3.11", "3.12", "3.13"]

    steps:
      - uses: actions/checkout@v6

      - uses: actions/setup-python@v6
        with:
          python-version: ${{ matrix.python-version }}

      - run: pip install -r requirements.txt
      - run: python -m pytest
```

上述配置会产生三个测试任务。矩阵测试适合需要支持多版本、多平台的公共库或软件产品。对于运行环境固定的内部 AI 应用，通常只需要重点测试实际使用的版本，不必盲目扩大测试矩阵。

## 6. 构建、制品与缓存

### 6.1 构建（Build）

构建是将源代码及相关依赖转换为可运行或可交付产物的过程。

不同类型应用的构建结果有所区别。

| 应用类型 | 常见构建操作 | 构建产物 |
|---|---|---|
| React + Vite | `npm run build` | `dist/` 静态资源 |
| Python 软件包 | Python 包构建 | Wheel 文件等 |
| FastAPI 服务 | Docker 镜像构建 | 应用镜像 |
| AI Agent 服务 | Docker 镜像构建 | Agent 服务镜像 |
| 模型评测 | 执行评测程序 | JSON、HTML 等评测报告 |

对于 FastAPI 等 Python 应用，不一定需要传统意义上的编译过程，但通常需要通过打包或镜像构建形成可重复交付的运行环境。

### 6.2 制品（Artifact）

制品是流水线运行过程中生成、需要保存或传递的文件及交付产物。

GitHub Actions 提供 `upload-artifact` 和 `download-artifact`，用于在 Job 之间传递文件，或者在工作流结束后保留相关结果。

例如，保存 React 应用的构建产物：

```yaml
- name: Upload frontend build
  uses: actions/upload-artifact@v6
  with:
    name: frontend-dist
    path: frontend/dist/
    retention-days: 7
    if-no-files-found: error
```

制品还可以用于保存测试报告、覆盖率报告、端到端测试截图和 AI 评测结果。

需要注意，GitHub Actions 的 Workflow Artifact 与容器镜像仓库是不同的存储机制。Docker 镜像通常发布至专门的 Container Registry。

### 6.3 依赖缓存（Cache）

流水线重复安装 Python 和 Node.js 依赖会消耗时间与网络资源，因此可以通过缓存提高执行效率。

例如，使用 `setup-python` 提供的 pip 缓存功能：

```yaml
- uses: actions/setup-python@v6
  with:
    python-version: "3.12"
    cache: pip
    cache-dependency-path: backend/requirements.txt
```

缓存通常根据依赖声明或锁文件等信息进行匹配。即使缓存命中，依赖安装步骤仍然需要正常执行。缓存并不能替代依赖版本管理。

### 6.4 Artifact 与 Cache 的区别

| 对比维度 | Artifact | Cache |
|---|---|---|
| 核心目的 | 保存和传递结果 | 加速任务执行 |
| 典型内容 | 构建文件、测试报告 | pip、npm 下载缓存 |
| 使用时机 | 构建后、测试后、任务间交付 | 后续任务或工作流恢复缓存 |
| 丢失后的影响 | 可能无法获得指定交付结果 | 通常只会降低执行速度 |
| 常用工具 | `upload-artifact` | `actions/cache`、Setup Actions |

**Artifact 用于交付和保留结果，Cache 用于性能优化。** 两者不应该相互替代，也不应存储机密信息。参见 [Workflow Artifacts](https://docs.github.com/en/actions/concepts/workflows-and-actions/workflow-artifacts) 与 [Dependency Caching](https://docs.github.com/en/actions/concepts/workflows-and-actions/dependency-caching)。

## 7. AI 全栈应用的持续集成

### 7.1 前后端 CI 工作流示例

对于采用 React + TypeScript + FastAPI 技术栈的项目，可以将前后端质量检查划分为两个并行任务。

```yaml
name: Fullstack CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

permissions:
  contents: read

jobs:
  backend:
    runs-on: ubuntu-latest
    timeout-minutes: 15

    defaults:
      run:
        working-directory: backend

    steps:
      - uses: actions/checkout@v6

      - uses: actions/setup-python@v6
        with:
          python-version: "3.12"
          cache: pip
          cache-dependency-path: backend/requirements.txt

      - name: Install dependencies
        run: pip install -r requirements.txt

      - name: Lint
        run: ruff check .

      - name: Test
        run: python -m pytest

  frontend:
    runs-on: ubuntu-latest
    timeout-minutes: 15

    defaults:
      run:
        working-directory: frontend

    steps:
      - uses: actions/checkout@v6

      - uses: actions/setup-node@v6
        with:
          node-version: "24"
          cache: npm
          cache-dependency-path: frontend/package-lock.json

      - name: Install dependencies
        run: npm ci

      - name: Lint
        run: npm run lint

      - name: Type check
        run: npm run typecheck

      - name: Build
        run: npm run build
```

该示例假设后端依赖中包含 pytest、Ruff，前端具有 `package-lock.json`，并在 `package.json` 中定义了 `lint`、`typecheck` 和 `build` 脚本。

`npm ci` 根据锁文件安装依赖，适合自动化构建。Python 项目同样应通过固定依赖版本或锁文件减少环境差异。相关知识参见 [BE-03 Python 项目工程化](../03-backend/03-environment-and-dependencies.md) 和 [FE-07 前端工具链与样式工程](../04-frontend/07-frontend-toolchain.md)。

### 7.2 集成测试与 Service Containers

单元测试通常不需要真实数据库，但集成测试可能需要 PostgreSQL、Redis 等外部服务。

GitHub Actions 可以通过 Service Containers 为 Job 创建临时依赖服务，例如：

```yaml
services:
  postgres:
    image: postgres:17
    env:
      POSTGRES_USER: test
      POSTGRES_PASSWORD: test
      POSTGRES_DB: test_db
    ports:
      - 5432:5432
    options: >-
      --health-cmd "pg_isready -U test -d test_db"
      --health-interval 10s
      --health-timeout 5s
      --health-retries 5
```

上述配置位于 Linux Runner 的 Job 下。如果测试程序直接运行于 Runner 主机，可以通过 `localhost:5432` 连接测试数据库。

测试数据库应与生产数据库隔离，测试凭据仅用于临时环境。涉及数据库事务、Fixture 和 Mock 的具体方法参见 [EN-01 软件测试与质量保障](01-software-testing.md)。

## 8. Docker 镜像发布与持续部署

### 8.1 镜像仓库（Container Registry）

镜像仓库用于存储、管理和分发 Docker 镜像。

常见服务包括 Docker Hub、GitHub Container Registry（GHCR）、Amazon ECR 和各类企业私有镜像仓库。

对于 GitHub 托管的 AI 全栈项目，GHCR 是一种较为直接的选择，因为它可以与 GitHub Actions 的权限体系进行集成。

### 8.2 镜像的自动构建与发布

在上一节的前后端 CI 工作流中，可以继续在 `jobs` 下添加以下任务：

```yaml
  publish:
    needs: [backend, frontend]

    if: github.event_name == 'push' && github.ref == 'refs/heads/main'

    runs-on: ubuntu-latest

    permissions:
      contents: read
      packages: write

    steps:
      - uses: actions/checkout@v6

      - name: Login to GHCR
        env:
          GHCR_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        run: |
          echo "$GHCR_TOKEN" | docker login ghcr.io \
            -u "$GITHUB_ACTOR" --password-stdin

      - name: Build and push backend image
        run: |
          IMAGE="ghcr.io/${GITHUB_REPOSITORY,,}/backend"
          docker build -t "$IMAGE:$GITHUB_SHA" ./backend
          docker push "$IMAGE:$GITHUB_SHA"
```

该配置假设 `backend/` 目录中存在 Dockerfile，Runner 具有 Docker 构建环境，并且仓库拥有对应 GHCR Package 的写入权限。

该任务只有在前后端 CI 检查成功且发生主分支 push 时才会执行。镜像以 Git Commit SHA 作为标签，便于追踪代码版本。

GitHub Actions 也支持使用 Docker 官方维护的 `docker/login-action`、`docker/metadata-action` 和 `docker/build-push-action` 简化这些操作。参见 [Publishing Docker Images](https://docs.github.com/en/actions/tutorials/publish-packages/publish-docker-images)。

### 8.3 构建一次，多环境部署

在持续交付过程中，应尽量采用 Build Once, Deploy Many 的思想，即构建一次经过验证的制品，并在不同环境中重复使用同一制品。

![构建一次、多环境部署](assets/07-ci-cd/05-build-once-deploy-many.svg)

*图 5：构建一次、多环境部署*

如果每次部署都重新拉取代码并构建镜像，依赖更新、基础镜像变化等因素可能导致最终部署的内容与之前测试的内容不一致。

Git Commit SHA 标签能够提高版本可追踪性，但标签本身仍可能被覆盖。使用镜像 Digest 引用镜像，才能更加严格地锁定具体交付内容。

对于需要在构建阶段注入配置的 Vite 前端，还需要设计适当的运行时配置机制，才能真正实现跨环境复用同一构建产物。

### 8.4 自动化部署的基本过程

对于采用 Docker Compose 的中小型 AI 全栈应用，流水线可以通过 SSH、云平台 API 或部署服务触发目标服务器执行部署。

典型部署过程包括：

1. 获取指定版本的应用镜像。
2. 更新目标环境的应用配置。
3. 按发布策略执行必要的数据库迁移。
4. 启动或更新应用容器。
5. 检查服务健康状态与关键功能。
6. 根据验证结果确认发布成功，或者触发故障处理。

例如，当 Compose 文件中的 `image` 已指向准备发布的镜像版本时，可以在目标服务器执行：

```bash
docker compose pull
docker compose up -d --wait
```

需要强调的是，上述命令必须运行在目标部署环境中，或者通过相应远程机制操作目标环境。在 GitHub-hosted Runner 中直接执行 `docker compose up`，不会自动更新远程云服务器。

服务器配置与反向代理知识参见 [EN-06 云服务与反向代理](06-cloud-and-reverse-proxy.md)。

## 9. 部署环境、发布策略与回滚

### 9.1 部署环境（Environment）

软件通常根据开发和交付阶段划分为多个环境。

| 环境 | 主要用途 |
|---|---|
| Development | 开发与本地调试 |
| Testing | 自动化测试与集成测试 |
| Staging | 模拟生产环境进行发布验证 |
| Production | 面向真实用户的正式服务 |

不同环境通常具有独立的数据库、API Key、访问权限和配置参数。生产环境数据不应直接用于普通 CI 测试。

GitHub Actions 提供 Environments 功能，支持为部署目标配置变量、机密信息、分支限制及适用的部署审批规则。

```yaml
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: production
```

需要注意，`environment: production` 只是声明部署目标。人工审批等保护规则需要在 GitHub 仓库中另外配置，其可用性也受到 GitHub 套餐和仓库可见性的影响。参见 [Deployment Environments](https://docs.github.com/en/actions/concepts/workflows-and-actions/deployment-environments)。

### 9.2 常见发布策略

![四种常见的软件发布策略](assets/07-ci-cd/06-deployment-strategies.svg)

**直接替换（Recreate）**

停止旧版本并启动新版本。实现简单，但可能产生短暂服务中断，适合小型应用。

**滚动发布（Rolling Deployment）**

分批替换服务实例，尽量保持服务可用。要求多个实例能够协同运行。

**蓝绿部署（Blue-Green Deployment）**

同时维护新旧两套运行环境，验证新版本后切换流量，可以较快切回旧环境。

**金丝雀发布（Canary Deployment）**

先将少量流量分配给新版本，观察运行效果，再逐步扩大流量比例。比例根据实际业务确定。

*图 6：四种常见的软件发布策略*

AI 应用中的模型切换、Prompt 更新和 Agent 策略调整也可以采用灰度发布方式，通过小范围用户请求评估新版本效果。

这些发布策略需要实际部署平台和流量控制组件提供支持，并不是配置 GitHub Actions 后就自动具备的能力。

### 9.3 回滚（Rollback）

回滚是指新版本发布失败或产生严重异常时，将系统恢复到之前的稳定版本。

对于容器化应用，通常可以通过重新部署上一版本的镜像实现应用回滚。

```text
V1：稳定运行
      ↓
V2：新版本发布
      ↓
健康检查或业务指标异常
      ↓
重新部署 V1
      ↓
验证系统恢复
```

回滚的前提是保留历史制品、版本记录和必要的配置，并具有恢复旧版本的能力。

需要特别注意，应用镜像回滚并不意味着整个系统都能够回滚。数据库结构迁移、数据修改、向量索引更新以及 Agent 已执行的外部操作，都可能产生无法通过替换镜像撤销的影响。

因此，数据库迁移应尽量保持新旧应用版本的兼容性，涉及不可逆操作时需要单独设计恢复方案。

### 9.4 部署并发控制

如果多个发布任务同时操作同一个生产环境，可能出现镜像版本覆盖、数据库迁移冲突等问题。

GitHub Actions 可以通过 `concurrency` 限制同一并发组中的任务执行。

```yaml
concurrency:
  group: production-deployment
  cancel-in-progress: false
```

该配置可以避免同一并发组中的部署任务同时运行，并避免主动取消正在运行的部署。但不能将默认并发组机制理解为保证每次发布均按 FIFO 顺序执行的完整任务队列。

## 10. 机密管理与流水线安全

### 10.1 Secrets、Variables 与环境变量

自动化流水线通常需要使用访问令牌、SSH 私钥、数据库密码、模型 API Key 等敏感信息，这些信息不应直接写入 YAML 文件或应用源代码。

GitHub Actions 提供多种配置方式。

| 配置方式 | 用途 | 示例 |
|---|---|---|
| Secrets | 敏感信息 | LLM API Key、SSH 私钥 |
| Variables | 非敏感配置 | 部署地址、模型名称 |
| `env` | 将信息注入任务运行环境 | `APP_ENV` |

例如，将 GitHub Secrets 中保存的测试模型 API Key 注入评测程序：

```yaml
- name: Run AI evaluation
  env:
    OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
  run: python evaluate.py
```

Secrets 可以在组织、仓库或部署环境等层级配置。不同层级的机密具有不同的可访问范围。

生产环境密钥应尽量限定在受保护的生产部署任务中使用，不应对普通代码检查任务开放。

同时，Secrets 的日志遮蔽机制不能保证所有泄露形式都被自动识别，因此不应主动打印机密信息，也不能将其写入构建制品、缓存或 Docker 镜像。

### 10.2 GITHUB_TOKEN 与最小权限

GitHub Actions 会为 Job 提供临时的 `GITHUB_TOKEN`，用于访问 GitHub 仓库及相关资源。

可以使用 `permissions` 控制其权限。

普通测试任务通常只需要：

```yaml
permissions:
  contents: read
```

发布 GHCR 镜像的任务则可能需要：

```yaml
permissions:
  contents: read
  packages: write
```

这体现了最小权限原则：只为任务授予完成其职责所需的权限，而不是对整个工作流开放全部写入权限。

### 10.3 OIDC 与云服务认证

传统的自动化部署通常需要在 GitHub Secrets 中保存长期有效的云服务访问密钥。

OpenID Connect（OIDC）提供了另一种认证方式，使支持该机制的云平台能够验证 GitHub Actions 工作负载身份，并签发短期访问凭据。

![基于 OIDC 的短期凭据获取机制](assets/07-ci-cd/07-oidc-authentication.svg)

*图 7：基于 OIDC 的短期凭据获取机制*

相关任务通常需要配置：

```yaml
permissions:
  contents: read
  id-token: write
```

其中，`id-token: write` 允许任务请求 OIDC 令牌，并不代表任务自动获得云平台资源的写入权限。云平台仍需配置相应的身份信任关系和访问权限。

相比长期访问密钥，OIDC 能够减少长期凭据泄露带来的风险。

### 10.4 流水线安全规范

| 安全风险 | 推荐措施 |
|---|---|
| API Key 泄露 | 使用 Secrets，限制访问范围 |
| Token 权限过大 | 使用 `permissions` 实施最小权限 |
| 第三方 Action 被篡改 | 审查来源，固定完整 Commit SHA |
| 不可信 PR 执行高权限代码 | 隔离 PR 检查与发布任务 |
| Shell 命令注入 | 避免将不可信事件内容直接拼接进命令 |
| 镜像或依赖存在漏洞 | 进行依赖检查与镜像扫描 |
| 自托管 Runner 被入侵 | 隔离执行环境，限制网络与凭据访问 |
| 云服务长期凭据泄露 | 优先考虑 OIDC 等短期凭据机制 |

教学示例中的 `actions/checkout@v6` 等写法使用主版本标签，便于阅读，但标签并非不可变引用。生产环境应优先固定经过审查的完整 Commit SHA，或采用受支持的工作流依赖锁定机制。

对于来自 Fork 的普通 `pull_request` 工作流，GitHub 默认不会提供普通 Secrets，并限制 `GITHUB_TOKEN` 的权限。`pull_request_target` 则具有不同的信任和权限语义，不应利用该事件在具有敏感凭据或高权限的环境中执行未经审查的 PR 代码。参见 [Secure Use Reference](https://docs.github.com/en/actions/reference/security/secure-use) 与 [Workflow Syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax)。

通用应用安全知识参见 [EN-03 Web 与应用安全](03-application-security.md)。

## 11. AI 应用特有的 CI/CD 机制

### 11.1 传统软件测试与 AI 评测的结合

传统软件通常可以通过确定性的输入、输出和断言进行测试。但是，大语言模型生成结果具有一定的不确定性，传统软件测试不足以完整衡量 AI 应用的质量。

因此，AI 全栈应用应同时建立软件测试与 AI 评测两类质量保障机制。

| 验证对象 | 主要检查内容 |
|---|---|
| 前端应用 | 页面交互、类型检查、构建 |
| 后端服务 | API、业务逻辑、数据库操作 |
| LLM 应用 | 结构化输出、回答质量、成本 |
| RAG 系统 | 检索召回、答案准确性、引用正确性 |
| Agent 系统 | 任务成功率、工具调用正确性、执行约束 |
| AI 安全 | Prompt Injection、敏感信息泄露、越权操作 |

例如，修改 RAG 的 Chunk 切分策略后，虽然代码通过了所有单元测试，但检索效果可能下降。因此，流水线还需要通过固定评测数据集检查 RAG 的实际表现。

### 11.2 AI 应用的分层流水线

由于真实模型调用具有成本、延迟和输出波动等特点，不适合在每一次代码提交时运行全部评测。

可以采用分层执行策略。

![AI 应用的分层测试与评测策略](assets/07-ci-cd/08-ai-evaluation-pipeline.svg)

*图 8：AI 应用的分层测试与评测策略*

对于真实模型评测，应记录模型版本或标识、评测数据版本、Prompt 版本、运行参数、成本和评测结果，并通过合理的统计指标与容差判断质量退化，避免直接使用生成文本的完全一致性作为唯一通过条件。

### 11.3 AI 应用的版本管理

传统应用的发布版本主要由代码、依赖及配置决定，而 AI 应用还可能依赖模型、Prompt、Embedding、知识库和 Agent 工作流。

| 版本对象 | 管理目的 |
|---|---|
| Git Commit | 追踪应用代码 |
| Docker Image Digest | 锁定部署制品 |
| LLM 模型版本或标识 | 追踪模型行为变化 |
| Prompt 版本 | 追踪提示词调整 |
| Embedding 模型版本 | 保证向量表示的兼容性 |
| 知识库与索引版本 | 追踪检索数据变化 |
| Agent 工作流版本 | 追踪任务执行逻辑 |
| 评测数据集版本 | 保证评测结果具有可比性 |

需要注意，即使应用代码没有发生变化，第三方模型服务的更新也可能导致系统行为变化，因此 AI 应用除了代码驱动的 CI/CD，还需要定期评测与运行监控。

普通 AI 应用的 CI/CD 也不等同于完整的 MLOps 或 LLMOps 平台。对于主要调用第三方模型 API 的 AI 全栈项目，通常不需要建设自动化模型训练和大规模模型分发流水线。

## 12. 常见 CI/CD 工具与技术选型

| 工具 | 主要特点 | 适用场景 |
|---|---|---|
| GitHub Actions | 与 GitHub 仓库和 PR 深度集成 | GitHub 托管项目 |
| GitLab CI/CD | 与 GitLab 开发及交付体系集成 | GitLab 托管项目 |
| Jenkins | 高度可定制，可自行部署 | 企业内部复杂流水线 |
| Azure Pipelines | 与 Azure DevOps 生态集成 | 企业及 Azure 相关项目 |
| Argo CD | 面向 Kubernetes 的 GitOps 持续交付工具 | Kubernetes 应用交付 |

GitHub Actions 与 Jenkins 等工具主要负责自动化任务执行，而 Argo CD 更侧重根据 Git 中声明的目标状态同步 Kubernetes 应用，二者的职责并不完全相同。

对于 AI 全栈开发岗位，优先掌握 GitHub Actions 即可。理解事件触发、任务依赖、质量门禁、制品管理、部署和机密管理后，可以较容易地迁移至其他 CI/CD 平台。

## 13. 常见问题与故障排查

| 问题 | 常见原因及处理方式 |
|---|---|
| 本地测试通过，但 CI 失败 | 检查运行环境、依赖版本、环境变量及测试数据差异 |
| 工作流没有触发 | 检查 YAML 文件位置、事件类型、分支过滤和路径过滤 |
| Job 无法读取前一个 Job 的文件 | 使用 Artifact 或 Job Output 传递结果 |
| GitHub Actions 无法连接数据库 | 检查 Service Container、端口映射、连接地址及健康状态 |
| Secrets 无法读取 | 检查机密名称、作用域、事件限制及环境审批 |
| GHCR 镜像推送失败 | 检查 `packages: write` 权限及 Package 访问配置 |
| 镜像已经发布，但服务器没有更新 | 镜像发布不等于应用部署，需要独立的部署操作 |
| 部署成功，但用户无法访问 | 检查服务健康状态、端口、反向代理及网络配置 |
| 回滚镜像后应用仍然异常 | 检查数据库迁移、配置、模型及知识库版本兼容性 |
| AI 评测结果频繁波动 | 固定评测条件，使用合理阈值与重复评测策略 |

排查流水线问题时，应先在 GitHub 仓库的 Actions 页面定位失败的 Workflow Run、Job 和 Step，再根据执行日志判断问题属于代码、依赖、构建环境、权限还是部署环境。

不应通过直接删除失败测试、关闭质量门禁或扩大全部 Token 权限来掩盖问题。

## 14. 知识自检

1. CI、持续交付和持续部署有什么区别？
2. 为什么 CI 测试失败不一定能够阻止 PR 合并？
3. Event、Workflow、Job、Step、Action 和 Runner 分别是什么？
4. `uses` 与 `run` 有什么区别？
5. GitHub Actions 中如何通过 `needs` 实现任务依赖？
6. 同一个 Job 的多个 Step 与不同 Job 之间的文件共享机制有什么区别？
7. Artifact 与 Cache 分别解决什么问题？
8. GitHub-hosted Runner 与 Self-hosted Runner 有什么区别？
9. 为什么推荐构建一次、多环境部署？
10. Docker 镜像标签、Git Commit SHA 和镜像 Digest 有什么区别？
11. 镜像发布至 GHCR 后，为什么还需要执行部署操作？
12. 滚动发布、蓝绿部署和金丝雀发布有什么区别？
13. 为什么回滚应用镜像不一定能够恢复整个系统？
14. Secrets、GITHUB_TOKEN 和 OIDC 分别解决什么问题？
15. 为什么 AI 应用除了软件测试，还需要建立自动化评测流水线？

## 15. 本篇教程的知识体系与学习重点

![CI/CD 与 GitHub Actions 知识体系](assets/07-ci-cd/09-knowledge-map.svg)

从 AI 全栈开发岗位的要求出发，可以将本篇知识划分为三个掌握层次。

| 掌握程度 | 知识内容 |
|---|---|
| 熟练掌握 | CI/CD 基本概念、Workflow 配置、自动化测试、Job 依赖、Secrets、Docker 镜像发布 |
| 理解原理 | Artifact、Cache、部署环境、质量门禁、版本管理、回滚、AI 自动化评测 |
| 了解即可 | 矩阵测试、OIDC、蓝绿部署、金丝雀发布、自托管 Runner、其他 CI/CD 平台 |

本阶段的核心目标是能够理解并设计一个包含**代码检查、自动化测试、镜像构建、版本发布、部署验证和 AI 质量评测**的完整交付流水线，而不需要达到专职 DevOps 工程师的基础设施运维深度。

## 参考资料

| 资料 | 官方链接 |
|---|---|
| GitHub Actions 核心概念 | [Concepts for GitHub Actions](https://docs.github.com/en/actions/concepts) |
| 工作流配置语法 | [Workflow Syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax) |
| Python 自动化测试 | [Building and Testing Python](https://docs.github.com/en/actions/tutorials/build-and-test-code/python) |
| 官方 Action | [Checkout](https://github.com/actions/checkout)、[Setup Python](https://github.com/actions/setup-python)、[Setup Node.js](https://github.com/actions/setup-node) |
| 构建制品 | [Workflow Artifacts](https://docs.github.com/en/actions/concepts/workflows-and-actions/workflow-artifacts) |
| 依赖缓存 | [Dependency Caching](https://docs.github.com/en/actions/concepts/workflows-and-actions/dependency-caching) |
| Docker 镜像发布 | [Publishing Docker Images](https://docs.github.com/en/actions/tutorials/publish-packages/publish-docker-images) |
| 部署环境 | [Deployment Environments](https://docs.github.com/en/actions/concepts/workflows-and-actions/deployment-environments) |
| 流水线安全 | [Secure Use Reference](https://docs.github.com/en/actions/reference/security/secure-use) |
