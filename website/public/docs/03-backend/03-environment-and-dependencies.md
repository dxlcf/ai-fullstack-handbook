---
doc_id: PY-05
read_date: null
is_read: false
mastery: null
---

# 开发环境与依赖管理

| 基本信息 | 内容 |
|---|---|
| 教程 ID | BE-03 |
| 所属模块 | 03. 后端开发 |
| 学习优先级 | P0（核心） |
| 前置知识 | [BE-02《对象模型与类型系统》](02-objects-and-typing.md)、[CS-07《Git 与版本控制》](../01-foundations/07-git.md)、[CS-08《Linux 与 Shell》](../01-foundations/08-linux-shell.md) |
| 技术路线 | Python、uv、pyproject.toml、Ruff、mypy |
| 适用范围 | 后端开发、大模型应用、RAG、Agent 开发 |
| 最后更新日期 | 2026-12-07 |

## 1. 学习目标与知识体系

开发环境与依赖管理（Development Environment and Dependency Management）主要解决软件项目如何建立独立、稳定、可复现的运行环境，以及如何管理项目所依赖的软件包、运行配置和开发工具。

对于 AI 全栈开发而言，一个应用通常需要同时使用 Web 框架、数据库驱动、大模型 SDK、文档解析库、智能体框架以及各种开发工具。如果缺乏统一的环境与依赖管理机制，项目很容易出现版本冲突、模块导入失败、本地与服务器运行结果不一致等问题。

![开发环境与依赖管理知识体系](assets/03-environment-and-dependencies/01-knowledge-map.svg)

学习本篇之后，应能够独立建立规范的 Python 项目，理解解释器与虚拟环境之间的关系，使用 uv 管理项目依赖，理解 Python 包的构建、安装与导入机制，并通过统一的项目配置和开发工具建立可复现的开发环境。

## 2. 运行环境与虚拟环境

### 2.1 Python 运行环境的组成

Python 运行环境并不只是一个 Python 解释器，而是由解释器、标准库、第三方软件包、系统依赖及相关配置共同组成的执行环境。

| 组成部分 | 主要职责 |
|---|---|
| Python Interpreter | 执行 Python 程序 |
| Standard Library | 提供 Python 内置的标准库 |
| site-packages | 存放已安装的第三方包 |
| sys.path | 定义常规模块搜索路径 |
| Environment Variables | 向进程传递环境及配置信息 |
| Native Libraries | 提供 C/C++、CUDA 等本地运行库 |
| Executable Scripts | 提供软件包注册的命令行工具 |

例如，FastAPI、OpenAI SDK 和 PyTorch 都属于第三方软件包。其中 PyTorch 等软件包还可能依赖特定的操作系统、CPU 架构、GPU 驱动及其他系统运行库。

因此，安装了相同的 Python 软件包，并不意味着两个计算机拥有完全相同的运行环境。

### 2.2 Python 版本管理

一台计算机可以同时安装多个 Python 版本，不同版本具有各自的解释器及相关运行环境。

可以通过以下命令查看当前使用的 Python 版本：

```bash
python --version
```

还可以在程序内部查看解释器信息：

```python
import sys

print(sys.version)
print(sys.executable)
print(sys.prefix)
print(sys.base_prefix)
```

| 属性 | 含义 |
|---|---|
| `sys.version` | Python 解释器版本 |
| `sys.executable` | 当前解释器路径 |
| `sys.prefix` | 当前 Python 环境前缀 |
| `sys.base_prefix` | 基础 Python 环境前缀 |

实际开发中，编辑器、终端、Jupyter Notebook 和服务器进程可能使用不同的 Python 解释器。因此，当出现软件包已经安装但无法导入的问题时，首先应该检查当前程序使用的解释器。

常见 Python 版本管理工具包括 pyenv、uv 和 Conda。现代 AI 后端项目可以优先使用 uv，同时管理 Python 版本和项目依赖。

### 2.3 虚拟环境的基本原理

假设一台计算机上存在两个项目：

- 项目 A 依赖 Pydantic 1.x。
- 项目 B 依赖 Pydantic 2.x。

如果两个项目共同使用同一个全局 Python 环境，安装其中一个版本可能破坏另一个项目的正常运行。

虚拟环境（Virtual Environment）通过为不同项目提供独立的软件包安装位置，解决这种依赖冲突问题。

![虚拟环境的依赖隔离机制](assets/03-environment-and-dependencies/02-virtual-environments.svg)

*虚拟环境的依赖隔离机制*

Python 标准库提供了 `venv` 模块，用于创建虚拟环境。

```bash
python -m venv .venv
```

在 Linux 或 macOS 中激活环境：

```bash
source .venv/bin/activate
```

在 Windows PowerShell 中激活环境：

```powershell
.venv\Scripts\Activate.ps1
```

安装第三方依赖：

```bash
python -m pip install fastapi
```

退出虚拟环境：

```bash
deactivate
```

激活虚拟环境的主要作用是调整当前 Shell 的 `PATH` 等环境信息，使 `python` 等命令优先使用虚拟环境中的程序。激活不是使用虚拟环境的必要条件，也可以直接通过虚拟环境中的解释器路径运行程序。

虚拟环境通常包含 `pyvenv.cfg`、解释器链接或副本以及独立的软件包目录。它默认隔离第三方 Python 包，但不会隔离操作系统、文件系统、网络或 GPU 驱动。参考：[Python venv 官方文档](https://docs.python.org/3/library/venv.html)。

### 2.4 不同环境管理方案的区别

| 技术 | 主要职责 | 隔离范围 |
|---|---|---|
| pyenv | Python 版本管理 | 解释器版本 |
| venv | Python 虚拟环境管理 | Python 软件包 |
| pip | 软件包安装 | 不主动创建隔离环境 |
| uv | Python 项目与依赖管理 | 解释器及项目软件包 |
| Conda | 科学计算环境与包管理 | Python 包及部分非 Python 依赖 |
| Docker | 容器化运行环境 | 文件系统、进程、网络等容器级资源 |

这些技术并非完全互相替代。例如，一个后端应用可以使用 uv 管理 Python 依赖，同时使用 Docker 封装部署环境。

Docker 的相关原理由 [EN-05《Docker 与 Docker Compose》](../08-engineering/05-docker-and-compose.md) 负责讲解。

## 3. 软件包与依赖管理

### 3.1 模块、导入包与发行包

Python 工程中存在三个容易混淆的概念。

| 概念 | 英文名称 | 含义 |
|---|---|---|
| 模块 | Module | Python 代码及命名空间的组织单位 |
| 导入包 | Import Package | 可以组织子模块的特殊模块 |
| 发行包 | Distribution Package | 可通过包管理工具安装的软件分发单位 |

例如，安装机器学习库：

```bash
python -m pip install scikit-learn
```

但在程序中使用：

```python
import sklearn
```

其中，`scikit-learn` 是发行包名称，`sklearn` 是导入包名称。

| 发行包名称 | Python 导入名称 |
|---|---|
| fastapi | `fastapi` |
| scikit-learn | `sklearn` |
| Pillow | `PIL` |
| opencv-python | `cv2` |
| python-dotenv | `dotenv` |
| pydantic-settings | `pydantic_settings` |

发行包名称与导入名称不一定相同。安装软件包和导入模块是两个不同层次的操作。

### 3.2 软件包索引与安装工具

PyPI（Python Package Index）是 Python 生态中主要的公共软件包索引服务，提供软件包元数据及分发文件。

pip 是 Python 生态中常用的软件包安装工具，负责查找软件包、解析依赖并将软件包安装到指定的 Python 环境。

![Python 软件包安装过程](assets/03-environment-and-dependencies/03-package-installation.svg)

*Python 软件包安装过程*

pip 的常见命令如下：

| 命令 | 作用 |
|---|---|
| `python -m pip install httpx` | 安装软件包 |
| `python -m pip uninstall httpx` | 卸载软件包 |
| `python -m pip list` | 查看已安装的软件包 |
| `python -m pip show httpx` | 查看软件包信息 |
| `python -m pip freeze` | 输出当前环境的软件包版本记录 |
| `python -m pip check` | 检查已安装包的依赖约束 |

相比直接使用 `pip` 命令，使用 `python -m pip` 可以更加明确地指定对应的 Python 解释器。

### 3.3 直接依赖与传递依赖

直接依赖（Direct Dependency）是项目主动声明需要使用的软件包。传递依赖（Transitive Dependency）是这些软件包进一步依赖的其他软件包。

例如，一个 AI 后端项目使用 FastAPI 和 HTTPX，其简化依赖关系如下。

![直接依赖与传递依赖](assets/03-environment-and-dependencies/04-dependency-graph.svg)

项目开发者通常负责声明直接依赖，依赖解析器负责确定直接依赖和传递依赖的完整安装集合。

如果项目自身也直接使用某个传递依赖提供的 API，例如直接导入 Pydantic，那么应当将 Pydantic 显式声明为项目的直接依赖，而不是依赖 FastAPI 间接安装它。

### 3.4 依赖版本约束

Python 包管理生态主要使用 PEP 440 定义的软件包版本与版本约束规则。

| 版本约束 | 含义 |
|---|---|
| `==2.1.0` | 指定确切版本 |
| `>=2.1` | 允许 2.1 及以上版本 |
| `>=2.1,<3.0` | 限定版本范围 |
| `!=2.3.0` | 排除指定版本 |
| `==2.1.*` | 匹配 2.1 版本系列 |
| `~=2.1.3` | 允许 2.1.3 及以上的 2.1.x 版本 |
| `~=2.1` | 允许 2.1 及以上的 2.x 版本 |

例如：

```text
fastapi>=0.115,<1
pydantic>=2,<3
httpx>=0.28,<1
```

这些约束描述的是项目允许使用哪些版本，而不是当前实际安装的版本。

语义化版本（Semantic Versioning，SemVer）通常使用 `MAJOR.MINOR.PATCH` 表达不兼容变更、向后兼容的新功能以及错误修复。但 Python 软件包并不一定严格遵循语义化版本规范，不能仅根据版本号判断实际兼容性。

Python 依赖还可以包含环境标记（Environment Marker）。

```text
tomli>=2; python_version < "3.11"
```

这表示只有 Python 版本低于 3.11 时，才需要安装 tomli。

### 3.5 依赖解析与版本冲突

依赖解析（Dependency Resolution）是根据所有软件包的依赖关系、版本约束及环境条件，寻找一组能够同时满足要求的软件包版本的过程。

假设项目同时依赖软件包 A 和 B：

- A 要求公共依赖 C 的版本为 1.x。
- B 要求公共依赖 C 的版本为 2.x。

![依赖版本冲突](assets/03-environment-and-dependencies/05-dependency-conflict.svg)

解决依赖冲突通常需要调整项目依赖的版本范围、升级或降级相关软件包，或者将不兼容的组件隔离到不同运行环境中。

不应通过强制忽略依赖约束来掩盖问题，因为软件包安装成功并不代表运行时 API 一定兼容。

### 3.6 依赖声明、锁定与环境同步

现代项目的依赖管理可以划分为三个层次。

![依赖声明、锁定与环境同步](assets/03-environment-and-dependencies/06-lock-and-sync.svg)

| 层次 | 作用 | 常见载体 |
|---|---|---|
| 依赖声明 | 描述项目的依赖需求 | `pyproject.toml` |
| 依赖锁定 | 保存依赖解析结果 | `uv.lock`、`poetry.lock`、`pylock.toml` |
| 环境状态 | 保存实际安装的软件包 | `.venv/` |

传统 Python 项目也经常使用 `requirements.txt` 管理依赖。

```text
httpx==0.28.1
pydantic>=2,<3
```

安装：

```bash
python -m pip install -r requirements.txt
```

`requirements.txt` 可以包含固定版本，也可以包含版本范围，因此它不天然等同于完整的锁文件。

`pip freeze` 虽然可以记录当前安装版本，但可能包含无关依赖，也不能充分表达不同平台下的依赖选择及项目本身的依赖意图。

对于应用项目，建议提交正式锁文件，并根据锁文件重建运行环境，而不是将虚拟环境目录直接复制给其他开发者。

### 3.7 可复现性的边界

对于 AI 应用，需要区分三个层次的可复现性。

| 层次 | 需要控制的因素 |
|---|---|
| 依赖可复现 | Python 软件包版本、来源、锁文件 |
| 运行环境可复现 | Python 版本、操作系统、CPU 架构、系统库、CUDA |
| AI 行为可复现 | 模型版本、模型参数、提示词、数据、外部服务状态 |

例如，即使两个 Agent 应用具有完全相同的 Python 依赖，如果其调用的模型版本不同，也可能产生不同的工具调用行为。

依赖锁定是可复现性的基础，但不是完整的可复现性解决方案。

## 4. 项目标准、构建与安装

### 4.1 pyproject.toml

`pyproject.toml` 是现代 Python 项目的标准工程配置文件，可以用于声明项目元数据、依赖关系、构建方式、命令行入口及开发工具配置。

TOML 是一种常用于软件配置的文本格式，其基本结构由键值对和配置表组成。

现代 Python 项目标准涉及以下规范：

| 规范 | 主要职责 |
|---|---|
| PEP 440 | 软件包版本及版本约束 |
| PEP 508 | 依赖描述规范 |
| PEP 517 | 构建前端与构建后端接口 |
| PEP 518 | 构建系统依赖声明 |
| PEP 621 | 项目元数据 |
| PEP 660 | 可编辑安装 |
| PEP 735 | 依赖组 |
| PEP 751 | 标准化锁文件格式 |

不需要记忆所有 PEP 编号，重点理解这些规范分别解决什么工程问题。

### 4.2 一个典型的项目配置

下面以 Python 3.12 和 setuptools 为例，展示一个可安装的 AI 后端项目配置。

```toml
[build-system]
requires = ["setuptools>=68"]
build-backend = "setuptools.build_meta"

[project]
name = "ai-backend"
version = "0.1.0"
description = "AI backend application"
requires-python = ">=3.12,<3.13"

dependencies = [
    "fastapi",
    "uvicorn",
    "httpx",
]

[project.optional-dependencies]
pdf = ["pypdf"]

[dependency-groups]
dev = [
    "ruff",
    "mypy",
    "pytest",
]

[project.scripts]
ai-backend = "ai_backend.cli:main"

[tool.setuptools.packages.find]
where = ["src"]

[tool.ruff]
target-version = "py312"
line-length = 88

[tool.mypy]
python_version = "3.12"
check_untyped_defs = true
```

| 配置区域 | 主要职责 |
|---|---|
| `[build-system]` | 声明构建工具及构建后端 |
| `[project]` | 项目名称、版本、Python 兼容范围及运行依赖 |
| `[project.optional-dependencies]` | 项目提供的可选功能依赖 |
| `[dependency-groups]` | 开发、测试等依赖组 |
| `[project.scripts]` | 安装后提供的命令行入口 |
| `[tool.*]` | 各种开发工具的专用配置 |

其中，`requires-python` 声明项目支持的 Python 版本范围，并不负责直接安装或切换解释器。具体使用哪个解释器，仍然由开发环境管理工具决定。参考：[Writing pyproject.toml](https://packaging.python.org/en/latest/guides/writing-pyproject-toml/)、[uv Python 版本管理](https://docs.astral.sh/uv/concepts/python-versions/)。

### 4.3 运行依赖、可选依赖与开发依赖

项目依赖需要根据实际用途进行分类。

| 依赖类型 | 典型软件包 | 用途 |
|---|---|---|
| 运行依赖 | FastAPI、HTTPX、SQLAlchemy | 应用正常运行 |
| 可选依赖 | pypdf、openpyxl | 提供特定的可选功能 |
| 开发依赖 | Ruff、mypy、pytest | 开发与质量检查 |
| 构建依赖 | setuptools、uv_build、Hatchling | 构建软件分发文件 |

可选依赖（Optional Dependencies）通常面向软件包的使用者，例如：

```bash
pip install "ai-backend[pdf]"
```

开发依赖组则主要用于项目自身的开发过程：

```bash
uv add --dev ruff mypy pytest
```

两者的重要区别在于，可选依赖会成为软件分发包对外声明的可选安装功能，而开发依赖组不会作为该项目的发行包依赖元数据提供给使用者。

对于 AI 应用，合理划分依赖可以避免不必要的环境膨胀。例如，仅调用远程大模型 API 的服务通常不需要安装完整的 PyTorch 和 CUDA 环境。

### 4.4 软件包构建与分发

Python 源代码需要经过适当的构建过程，才能形成标准的软件分发文件。

常见的 Python 分发格式有两种。

| 格式 | 文件后缀 | 含义 |
|---|---|---|
| Source Distribution（sdist） | `.tar.gz` | 源码分发包 |
| Wheel | `.whl` | 可直接安装的构建分发包 |

Wheel 文件通常能够避免在安装时重新执行项目的源码构建过程。包含本地编译扩展的 Wheel 还可能受到 Python ABI、操作系统和 CPU 架构限制。

例如：

```text
example-1.0.0-py3-none-any.whl
```

其中 `py3-none-any` 表示适用于 Python 3、不依赖特定 Python ABI、无特定平台要求。实际兼容范围还需要结合软件包元数据判断。

![Python 软件包的构建过程](assets/03-environment-and-dependencies/07-package-build.svg)

*Python 软件包的构建过程*

构建前端负责发起标准构建流程，构建后端负责根据项目源码和配置生成分发文件。构建过程通常使用独立的构建环境，以降低当前开发环境对构建结果的影响。

对于可安装项目，可以执行：

```bash
uv build
```

生成的分发文件通常保存在 `dist/` 目录中。

普通 FastAPI 应用不一定需要构建并发布为 Python 软件包，但理解构建机制对于开发共享 SDK、Agent 工具库、公共组件及命令行程序非常重要。

### 4.5 普通安装与可编辑安装

Python 项目存在两种常见的安装方式。

```bash
# 普通安装
python -m pip install .

# 可编辑安装
python -m pip install -e .
```

| 对比维度 | 普通安装 | 可编辑安装 |
|---|---|---|
| 使用方式 | 使用安装后的项目内容 | 通过安装机制关联开发源码 |
| 修改 Python 源码 | 通常需要重新安装 | 通常立即生效 |
| 主要场景 | 发布与部署 | 本地开发 |
| 修改构建元数据 | 可能需要重新安装 | 同样可能需要重新安装 |

可编辑安装（Editable Installation）使开发者能够在不反复安装项目的情况下修改和运行源码。

对于定义了构建系统的 uv 项目，默认环境同步通常会以可编辑方式安装当前项目。部署时可以根据需要使用普通安装模式。参考：[uv 锁定与同步机制](https://docs.astral.sh/uv/concepts/projects/sync/)。

## 5. uv 与现代项目管理

### 5.1 uv 的定位

[uv](https://docs.astral.sh/uv/) 是由 Astral 开发、使用 Rust 实现的 Python 包与项目管理工具，集成了 Python 版本管理、虚拟环境、依赖解析、依赖锁定、软件包安装和项目运行等功能。

传统 Python 项目可能需要组合多种工具，而 uv 将这些操作整合到统一的工作流中。

| 工程任务 | 传统方案 | uv |
|---|---|---|
| 安装 Python | pyenv | `uv python install` |
| 创建虚拟环境 | venv | `uv venv` |
| 安装软件包 | pip | `uv pip install` |
| 初始化项目 | 手动配置 | `uv init` |
| 添加项目依赖 | 手动维护依赖文件 | `uv add` |
| 依赖锁定 | pip-tools 等 | `uv lock` |
| 环境同步 | pip-tools 等 | `uv sync` |
| 运行程序 | 激活环境后运行 | `uv run` |
| 构建软件包 | build | `uv build` |

对于 AI 全栈开发，建议理解 venv 和 pip 的底层职责，以 uv 作为日常 Python 项目管理的主要工具。

### 5.2 项目初始化与依赖管理

首先安装 uv，具体安装方式参考 [uv 官方安装文档](https://docs.astral.sh/uv/getting-started/installation/)。

初始化一个普通应用：

```bash
uv init ai-backend
cd ai-backend
```

如果希望初始化一个可安装的包式项目，可以改用：

```bash
uv init --package ai-backend
```

安装并指定 Python 版本：

```bash
uv python install 3.12
uv python pin 3.12
```

添加运行依赖：

```bash
uv add fastapi uvicorn httpx
```

添加开发依赖：

```bash
uv add --dev ruff mypy pytest
```

运行项目：

```bash
uv run python main.py
```

上述最后一条命令适用于存在 `main.py` 的普通应用；包式项目应通过相应模块或命令行入口运行。

uv 会根据项目配置建立虚拟环境、解析并锁定依赖，然后将所需依赖同步到环境中。日常使用 `uv run` 时，通常不需要手动激活虚拟环境。参考：[uv 项目工作流](https://docs.astral.sh/uv/guides/projects/)。

### 5.3 uv 项目的关键文件

```text
ai-backend/
├── .python-version
├── pyproject.toml
├── uv.lock
├── .venv/
├── main.py
└── README.md
```

| 文件或目录 | 职责 |
|---|---|
| `.python-version` | 指定或请求项目使用的 Python 版本 |
| `pyproject.toml` | 声明项目及依赖 |
| `uv.lock` | 保存依赖锁定结果 |
| `.venv/` | 保存实际运行环境 |
| `README.md` | 说明项目使用方式 |

需要特别区分 `.python-version` 和 `requires-python`。

例如：

```text
# .python-version
3.12
```

```toml
[project]
requires-python = ">=3.11,<3.15"
```

这表示项目选择 Python 3.12 作为当前开发解释器，同时声明项目可以支持更广泛的 Python 版本范围。该兼容范围是否真实成立，需要通过实际测试验证。

### 5.4 uv 常用命令

| 命令 | 作用 |
|---|---|
| `uv add httpx` | 添加运行依赖 |
| `uv add --dev ruff` | 添加开发依赖 |
| `uv remove httpx` | 移除项目依赖 |
| `uv tree` | 查看依赖树 |
| `uv lock` | 创建或更新锁文件 |
| `uv lock --check` | 检查锁文件有效性 |
| `uv sync` | 同步项目环境 |
| `uv sync --locked` | 使用有效的现有锁文件同步 |
| `uv sync --no-dev` | 同步不包含 dev 组的环境 |
| `uv run python main.py` | 在项目环境中执行程序 |
| `uv build` | 构建分发文件 |
| `uv tool run ruff` | 临时运行独立命令行工具 |

`uv add` 与 `uv pip install` 存在重要区别。

```bash
uv add httpx
```

属于项目管理操作，会维护项目的依赖声明、锁文件和环境。

```bash
uv pip install httpx
```

属于 pip 风格的环境安装操作，通常不会修改项目的正式依赖声明和锁文件。

因此，在 uv 管理的应用项目中，应当优先使用 `uv add` 管理正式项目依赖，避免出现环境已经安装某个包，但项目没有声明该依赖的问题。

### 5.5 依赖锁定与更新策略

uv 默认尽量保留已有锁文件中的软件包版本，而不是每次运行程序都升级所有依赖。

主动升级指定依赖：

```bash
uv lock --upgrade-package httpx
```

主动升级所有允许升级的依赖：

```bash
uv lock --upgrade
```

根据锁定结果同步：

```bash
uv sync
```

以下三个参数尤其容易混淆。

| 参数 | 含义 |
|---|---|
| `--locked` | 锁文件需要更新时直接报错，不允许自动修改 |
| `--frozen` | 使用现有锁文件，不检查其是否与当前项目声明一致 |
| `--no-sync` | 跳过支持该选项的命令的环境同步过程 |

对于应用部署，通常推荐：

```bash
uv sync --locked --no-dev
```

这要求已有锁文件有效，并且不安装 `dev` 依赖组。如果项目配置了其他默认依赖组，还应根据实际情况控制这些依赖组。

另外，`uv sync` 默认会移除不属于目标依赖集合的额外软件包，而 `uv run` 默认不进行同样严格的清理。参考：[uv 锁定与同步机制](https://docs.astral.sh/uv/concepts/projects/sync/)、[uv 项目依赖管理](https://docs.astral.sh/uv/concepts/projects/dependencies/)、[uv 命令参考](https://docs.astral.sh/uv/reference/cli/)。

## 6. 模块导入、源码布局与程序入口

### 6.1 Python 模块搜索机制

当执行以下代码时：

```python
import httpx
```

Python 需要定位并加载对应的模块。

对于常见的模块导入流程，可以简化为：

![Python 模块导入机制（简化的正常成功路径）](assets/03-environment-and-dependencies/08-import-flow.svg)

*Python 模块导入机制（简化的正常成功路径）*

其中，`sys.modules` 用于缓存已经加载或正在初始化的模块。常规的后续导入通常复用对应的模块对象，而不是重新执行整个模块。

`sys.path` 则是 Python 常规模块搜索机制的重要组成部分。

```python
import sys

for path in sys.path:
    print(path)
```

在普通启动条件下，搜索路径通常来自以下位置：

| 路径来源 | 作用 |
|---|---|
| 脚本所在目录或当前目录 | 查找项目源码 |
| PYTHONPATH | 补充模块搜索路径 |
| 标准库目录 | 查找 Python 标准库 |
| site-packages | 查找已安装的软件包 |

具体路径还受到解释器启动方式、虚拟环境配置及导入机制的影响。参考：[Python Import System](https://docs.python.org/3/reference/import.html)。

需要区分两个容易混淆的环境变量：

- `PATH`：主要用于 Shell 查找可执行程序。
- `PYTHONPATH`：用于补充 Python 模块搜索路径。

工程中不建议通过随意修改 `sys.path` 或全局设置 `PYTHONPATH` 来解决正常项目的导入问题，应优先使用正确的包布局和安装机制。

### 6.2 Flat Layout 与 Src Layout

Python 项目主要存在两种常见源码布局方式。

![Flat Layout 与 Src Layout](assets/03-environment-and-dependencies/09-source-layouts.svg)

| 对比维度 | Flat Layout | Src Layout |
|---|---|---|
| 配置复杂度 | 较低 | 略高 |
| 源码与工程文件分离 | 较弱 | 较强 |
| 未安装项目时直接导入 | 从根目录通常可以 | 通常不可以 |
| 发现打包配置问题 | 相对困难 | 相对容易 |
| 典型场景 | 简单应用 | 可安装、长期维护的项目 |

Src Layout 的主要价值不是目录更加美观，而是减少开发过程中意外直接导入未安装源码的情况，使开发、测试和安装后的行为更加一致。参考：[PyPA：Src Layout vs Flat Layout](https://packaging.python.org/en/latest/discussions/src-layout-vs-flat-layout/)。

对于长期维护的 AI SDK、共享工具库和可安装应用，推荐优先考虑 Src Layout。对于较简单的 FastAPI 服务，Flat Layout 同样是合理选择。

具体业务模块、Router、Service 和 Repository 的组织方式由 [BE-12《后端应用架构》](12-backend-architecture.md) 负责讲解。

### 6.3 绝对导入与相对导入

假设存在以下源码结构：

```text
src/
└── ai_backend/
    ├── __init__.py
    ├── cli.py
    └── config.py
```

在 `cli.py` 中，可以使用绝对导入：

```python
from ai_backend.config import load_config
```

也可以使用相对导入：

```python
from .config import load_config
```

绝对导入以完整的导入包名称为起点，相对导入则以当前模块所属的包为起点。

一般而言，跨包导入优先使用绝对导入，同一个包内部可以根据代码组织方式使用相对导入。

### 6.4 直接执行与模块执行

以下两种 Python 程序启动方式存在区别：

```bash
python src/ai_backend/cli.py
```

```bash
python -m ai_backend.cli
```

| 对比维度 | 直接执行文件 | 模块执行 |
|---|---|---|
| 定位方式 | 文件系统路径 | 模块搜索机制 |
| 初始搜索位置 | 通常为脚本目录 | 通常为当前工作目录 |
| 包上下文 | 通常缺失 | 按所属包建立 |
| 相对导入 | 可能失败 | 可以正常使用包内相对导入 |

对于已经正确安装的包式项目，应优先通过模块或正式程序入口运行，而不是直接执行深层源码文件。

### 6.5 程序入口

一个 Python 项目可以通过多种方式建立程序入口。

第一种是常见的 `__name__` 判断：

```python
def main() -> None:
    print("Application started")


if __name__ == "__main__":
    main()
```

这样可以避免其他模块导入该文件时自动运行 `main()`。

第二种是使用 `__main__.py` 建立包入口：

```text
ai_backend/
├── __init__.py
├── __main__.py
└── cli.py
```

`__main__.py`：

```python
from .cli import main

main()
```

随后可以通过模块方式启动：

```bash
uv run python -m ai_backend
```

第三种是通过 `pyproject.toml` 注册命令行入口：

```toml
[project.scripts]
ai-backend = "ai_backend.cli:main"
```

安装项目后，即可执行：

```bash
uv run ai-backend
```

这种机制使应用可以像 Ruff、pytest 等软件包一样，通过正式的命令行名称启动。

程序入口应负责启动应用、加载配置和初始化必要资源。不应在普通模块导入时无条件加载大型模型、建立数据库连接或启动复杂的外部服务。

### 6.6 常见导入问题

| 问题 | 典型原因 |
|---|---|
| ModuleNotFoundError | 解释器错误、依赖未安装或项目未安装 |
| Relative import error | 直接执行包内部文件，缺少包上下文 |
| Circular import | 模块相互依赖，访问尚未初始化的模块 |
| 模块名称遮蔽 | 本地文件名称与标准库或第三方库冲突 |
| 修改源码未生效 | 使用了旧的普通安装版本 |

例如，在项目中创建名为 `json.py` 或 `httpx.py` 的文件，可能导致 Python 优先导入本地文件，而不是预期的标准库或第三方库。

## 7. 应用配置与资源管理

### 7.1 配置与代码分离

AI 后端应用通常需要大量运行配置，例如：

| 配置类型 | 典型内容 |
|---|---|
| 服务配置 | 主机地址、监听端口、运行环境 |
| 数据库配置 | 数据库连接地址 |
| 模型配置 | 模型名称、API 地址、超时时间 |
| 认证配置 | 密钥、Token 相关设置 |
| 资源配置 | 文件存储路径、模型目录 |
| 功能配置 | 功能开关、默认参数 |

这些配置通常会随着开发环境、测试环境和生产环境的变化而变化，因此不应该直接硬编码在业务代码中。

例如，不推荐将真实 API Key 写入代码：

```python
api_key = "hardcoded-api-key"
```

更合理的方式是通过外部配置向程序提供密钥和其他运行参数。

### 7.2 工程配置与运行时配置

| 配置层次 | 典型载体 | 主要内容 |
|---|---|---|
| 工程配置 | `pyproject.toml` | 项目依赖、构建方式、开发工具 |
| 运行时配置 | 环境变量、`.env`、配置文件 | 服务地址、模型参数、运行环境 |
| 机密配置 | Secret Manager 等机密管理服务 | API Key、数据库密码等敏感数据 |

`pyproject.toml` 主要描述项目本身的工程属性，不适合保存不同部署环境的真实密码和密钥。

### 7.3 环境变量与 .env 文件

Python 可以通过 `os.environ` 获取当前进程的环境变量。

```python
import os

api_key = os.environ["OPENAI_API_KEY"]

model_name = os.getenv(
    "MODEL_NAME",
    "default-model",
)
```

两种读取方式的区别如下。

| 方法 | 环境变量不存在时 |
|---|---|
| `os.environ["KEY"]` | 抛出 KeyError |
| `os.getenv("KEY")` | 返回 None |
| `os.getenv("KEY", default)` | 返回指定默认值 |

对于必须提供的密钥和数据库连接信息，可以选择在配置加载阶段主动检查，避免程序运行到业务处理阶段才发现配置缺失。

开发过程中通常使用 `.env` 文件保存本地环境配置。

```dotenv
APP_ENV=development
APP_PORT=8000
MODEL_NAME=default-model
MODEL_TIMEOUT=30
```

需要注意，**`.env` 文件不会被 Python 自动加载**，必须由应用配置库、启动工具或部署系统进行读取。

项目仓库中通常提供 `.env.example` 作为配置模板，但不提交包含真实密钥的 `.env` 文件。

### 7.4 配置来源与优先级

应用可能同时存在默认值、配置文件、环境变量以及命令行参数等多种配置来源，因此需要明确配置覆盖规则。

一种常见的优先级设计如下。

![配置来源与优先级](assets/03-environment-and-dependencies/10-config-priority.svg)

这是一种应用配置设计方案，并不是 Python 自动规定的统一优先级。不同配置框架可能采用不同的覆盖顺序。

### 7.5 集中式配置管理

如果业务模块分别读取环境变量，容易出现默认值不统一、类型转换重复以及配置错误难以定位的问题。

更合理的方式是集中加载配置，并形成具有明确字段的配置对象。

```python
import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Settings:
    app_env: str
    app_port: int
    model_timeout: float


def load_settings() -> Settings:
    return Settings(
        app_env=os.getenv("APP_ENV", "development"),
        app_port=int(os.getenv("APP_PORT", "8000")),
        model_timeout=float(
            os.getenv("MODEL_TIMEOUT", "30")
        ),
    )
```

应用初始化时调用 `load_settings()`，随后将配置对象传递给需要使用它的组件。

对于复杂应用，可以进一步使用 Pydantic Settings 实现环境变量加载、类型转换、字段验证及配置来源管理。具体数据验证机制由 [BE-06《Pydantic 与数据验证》](06-pydantic.md) 负责讲解。

### 7.6 文件路径与包资源

应用访问文件时，需要区分当前工作目录和源码文件所在目录。

```python
from pathlib import Path

print(Path.cwd())
print(Path(__file__).resolve().parent)
```

其中：

- `Path.cwd()` 返回当前进程的工作目录。
- `Path(__file__).resolve().parent` 返回当前源码文件所在目录。

当程序从不同目录启动时，当前工作目录可能发生变化。

对于随应用安装的提示词模板、JSON Schema 和其他静态资源，可以使用标准库 `importlib.resources` 访问包内资源。

```python
from importlib.resources import files

prompt = (
    files("ai_backend")
    .joinpath("resources")
    .joinpath("system_prompt.txt")
    .read_text(encoding="utf-8")
)
```

相应资源还需要被构建系统正确包含在发行包中。例如 setuptools 可以配置：

```toml
[tool.setuptools.package-data]
ai_backend = ["resources/*.txt"]
```

对于用户上传文件、模型权重和运行生成的数据，则应采用独立的数据目录或外部存储，而不是直接写入已安装的源码包。

## 8. 开发工具链与工程环境维护

### 8.1 Python 代码质量工具

现代 Python 开发通常使用三类主要代码检查工具。

| 工具类型 | 主要职责 | 代表工具 |
|---|---|---|
| Formatter | 统一代码格式 | Ruff、Black |
| Linter | 检查潜在错误及代码规范 | Ruff、Pylint |
| Type Checker | 检查静态类型契约 | mypy、Pyright |

三类工具分别解决不同的问题。格式正确不代表逻辑正确，静态类型检查通过也不代表程序的实际行为正确。

软件测试及质量门禁的完整机制由 [EN-01《软件测试与质量保障》](../08-engineering/01-software-testing.md) 负责讲解。

### 8.2 Ruff

[Ruff](https://docs.astral.sh/ruff/) 是 Python 代码检查与格式化工具，能够承担传统工具链中多个工具的职责。

安装：

```bash
uv add --dev ruff
```

常用命令：

| 命令 | 作用 |
|---|---|
| `uv run ruff check .` | 检查代码 |
| `uv run ruff check . --fix` | 自动修复可安全修复的问题 |
| `uv run ruff format .` | 格式化代码 |
| `uv run ruff format --check .` | 检查格式而不修改代码 |

Ruff 可以通过 `pyproject.toml` 进行配置：

```toml
[tool.ruff]
target-version = "py312"
line-length = 88

[tool.ruff.lint]
select = ["E4", "E7", "E9", "F", "I", "B", "UP"]

[tool.ruff.format]
quote-style = "double"
indent-style = "space"
```

常见检查规则如下。

| 规则前缀 | 检查内容 |
|---|---|
| E | pycodestyle 代码规范 |
| F | Pyflakes 潜在错误 |
| I | 导入顺序 |
| B | 常见程序错误 |
| UP | Python 语法现代化 |

`target-version` 应当与项目声明支持的最低 Python 版本相协调，避免工具推荐目标运行环境不支持的语法。参考：[Ruff 配置文档](https://docs.astral.sh/ruff/configuration/)。

### 8.3 mypy

[mypy](https://mypy.readthedocs.io/) 是 Python 静态类型检查工具，用于检查代码是否符合类型注解所描述的契约。

安装与运行：

```bash
uv add --dev mypy

uv run mypy src/
```

典型配置：

```toml
[tool.mypy]
python_version = "3.12"
check_untyped_defs = true
warn_return_any = true
warn_unused_ignores = true
```

| 配置项 | 作用 |
|---|---|
| `python_version` | 指定目标 Python 版本 |
| `check_untyped_defs` | 检查没有完整类型注解的函数体 |
| `warn_return_any` | 检查声明类型与 Any 返回值之间的问题 |
| `warn_unused_ignores` | 检查不再需要的类型忽略注释 |
| `strict` | 启用一组较严格的检查选项 |

对于已有大量科研代码的项目，可以先检查对外接口和核心业务模块，逐步补充类型注解，而不必一开始就要求所有代码通过最严格的类型检查。

类型系统及静态类型检查的基本原理由 [BE-02《对象模型与类型系统》](02-objects-and-typing.md) 负责讲解。

### 8.4 工程文件与版本控制

项目文件需要区分可复用的工程定义和可以重新生成的环境产物。

| 文件或目录 | 是否建议提交 Git |
|---|---|
| `src/` 或应用源码 | 是 |
| `tests/` | 是 |
| `README.md` | 是 |
| `pyproject.toml` | 是 |
| `uv.lock` | 应用项目建议提交 |
| `.python-version` | 建议提交 |
| `.env.example` | 是 |
| `.env` | 否 |
| `.venv/` | 否 |
| `__pycache__/` | 否 |
| 工具缓存目录 | 否 |
| `build/`、`dist/` | 通常否 |

一个常见的 Python 项目 `.gitignore` 配置如下。

```gitignore
# Virtual environment
.venv/

# Python generated files
__pycache__/
*.py[cod]
*.egg-info/

# Build artifacts
build/
dist/

# Tool caches
.ruff_cache/
.mypy_cache/
.pytest_cache/

# Local configuration
.env
.env.*
!.env.example
```

Git 仓库应当保存建立开发环境所需要的工程定义，而不是保存某台计算机已经安装好的开发环境。

如果敏感文件已经被提交到 Git，后续添加 `.gitignore` 并不能消除历史记录中的敏感信息，还需要处理泄露的凭据及相关历史记录。

### 8.5 推荐的项目环境管理流程

![Python 项目开发环境生命周期](assets/03-environment-and-dependencies/11-environment-lifecycle.svg)

对于已经建立规范的 uv 项目，新开发者通常只需要克隆仓库、准备 uv、同步环境并配置必要的运行参数，即可开始开发。

```bash
git clone <repository-url>
cd ai-backend

uv sync --locked
```

后续的自动化测试、构建发布和部署流水线由 [EN-07《CI/CD 与 GitHub Actions》](../08-engineering/07-ci-cd.md) 负责讲解。

### 8.6 常见环境问题与故障排查

环境问题应当按照解释器、依赖、模块、系统环境及应用配置等层次进行定位。

| 常见问题 | 排查方向 |
|---|---|
| 安装软件包后无法导入 | 当前解释器及实际安装环境 |
| 依赖解析失败 | 软件包版本约束 |
| 安装时编译失败 | 是否存在兼容 Wheel、系统编译环境 |
| 修改源码后没有生效 | 导入路径及安装方式 |
| IDE 与终端结果不同 | IDE 选择的 Python 解释器 |
| `.env` 不生效 | 配置文件是否加载及优先级 |
| CUDA 或动态库加载失败 | 系统库、GPU 驱动及框架版本 |
| 锁文件不一致 | 项目声明与锁文件状态 |
| 本地正常、服务器异常 | 运行环境与外部配置差异 |

常用诊断命令：

```bash
# 查看项目实际使用的解释器
uv run python -c "import sys; print(sys.executable)"

# 查看依赖关系
uv tree

# 检查锁文件
uv lock --check

# 检查已安装的软件包依赖约束
uv pip check

# 查看模块实际导入位置
uv run python -c "import httpx; print(httpx.__file__)"
```

对于 Linux 系统中的 `externally-managed-environment` 错误，通常意味着系统 Python 由外部软件包管理器负责管理。应建立项目自己的虚拟环境，而不是强行修改系统 Python 环境。

## 9. 知识自检

学习完成后，应能够回答以下问题。

### 知识掌握进度

**运行环境**

- [ ] Python 解释器、虚拟环境与第三方软件包之间是什么关系？
- [ ] 虚拟环境如何实现软件包隔离？为什么它不能代替 Docker？
- [ ] PATH 和 PYTHONPATH 有什么区别？

**依赖与项目标准**

- [ ] 直接依赖与传递依赖有什么区别？
- [ ] 依赖解析如何处理版本冲突？
- [ ] pyproject.toml、uv.lock 和 .venv 分别承担什么职责？
- [ ] 运行依赖、可选依赖和开发依赖有什么区别？
- [ ] Wheel、sdist 和可编辑安装分别是什么？

**项目管理与运行机制**

- [ ] uv add 与 uv pip install 有什么区别？
- [ ] uv lock、uv sync 和 uv run 有什么区别？
- [ ] --locked 和 --frozen 有什么区别？
- [ ] Flat Layout 与 Src Layout 有什么区别？
- [ ] 为什么直接运行包内文件可能导致相对导入失败？

**配置与开发工具**

- [ ] 如何设计应用配置来源及覆盖优先级？
- [ ] 为什么 .env 不能直接提交到 Git？
- [ ] Ruff、mypy 和 pytest 分别解决什么问题？
- [ ] 如何在另一台计算机上复现项目的 Python 运行环境？

## 参考资料

| 资料 | 主要内容 |
|---|---|
| [Python venv 官方文档](https://docs.python.org/3/library/venv.html) | 虚拟环境机制 |
| [Python Import System](https://docs.python.org/3/reference/import.html) | 模块导入机制 |
| [Python Packaging User Guide](https://packaging.python.org/) | Python 包管理与分发规范 |
| [Version Specifiers](https://packaging.python.org/en/latest/specifications/version-specifiers/) | 版本约束规范 |
| [Writing pyproject.toml](https://packaging.python.org/en/latest/guides/writing-pyproject-toml/) | 项目配置标准 |
| [Dependency Groups](https://packaging.python.org/en/latest/specifications/dependency-groups/) | 依赖组规范 |
| [pylock.toml Specification](https://packaging.python.org/en/latest/specifications/pylock-toml/) | 标准锁文件规范 |
| [uv 官方文档](https://docs.astral.sh/uv/) | Python 项目与依赖管理 |
| [Ruff 官方文档](https://docs.astral.sh/ruff/) | 代码检查与格式化 |
| [mypy 官方文档](https://mypy.readthedocs.io/) | 静态类型检查 |
