---
read_date: null
is_read: false
mastery: null
---

# Python 项目工程化

- **教程 ID：** PY-05
- **学习优先级：** P0（核心）
- **所属模块：** Python 与软件开发
- **前置知识：** [PY-02《对象模型与类型系统》](../04-backend/02-objects-and-typing.md)、[CS-07《Git 与版本控制》](../01-foundations/07-git.md)、[CS-08《Linux 与 Shell》](../01-foundations/08-linux-shell.md)
- **适用版本：** 以 Python 3.14 为语言文档参考基线，兼顾 Python 3.11—3.14 的常见工程环境；实际项目应根据第三方依赖的兼容性确定版本。

## 1. 学习目标与适用范围

Python 项目工程化（Python Project Engineering）是指利用规范的项目组织方式、运行环境、依赖管理、配置管理和代码质量工具，将独立的 Python 代码组织成可维护、可复现、可协作和可交付的软件工程。

对于 AI 全栈开发而言，能够使用 Python 完成模型训练、数据处理或者算法验证只是基础。企业级 AI 应用还需要将大模型调用、RAG 检索、Agent 工具、数据库访问和业务逻辑组织为一个能够长期维护的软件系统。

本篇教程重点解决以下问题：

- Python 解释器、虚拟环境和第三方库之间是什么关系？
- 如何管理项目依赖、解决版本冲突并保证环境可复现？
- Python 如何查找、导入和安装模块与包？
- 如何使用 `pyproject.toml` 统一管理项目？
- 如何组织项目目录、程序入口及运行配置？
- 如何通过 Ruff、mypy 等工具保障代码质量？

Python 语言机制、对象模型、并发编程已由前序教程讲解。本篇不系统展开软件测试、容器部署、CI/CD、日志监控或后端应用架构，这些知识分别归 EN-01、EN-05、EN-07、EN-02 和 BE-08 等后续专题。

## 2. Python 工程化概述

### 2.1 科研编程与软件工程的区别

科研编程通常以验证算法、分析数据和完成实验为目标，而软件工程更关注软件系统在整个生命周期内的质量。二者并不是相互排斥的，科研代码同样可以采用良好的工程规范。

| 对比维度 | 探索性科研编程 | 软件工程化编程 |
|---|---|---|
| 主要目标 | 验证算法与研究假设 | 交付稳定的软件能力 |
| 代码组织 | Notebook、独立脚本 | 模块、包、应用程序 |
| 运行环境 | 个人实验环境 | 可重建的标准环境 |
| 依赖管理 | 手动安装第三方库 | 声明依赖、解析与锁定 |
| 配置管理 | 代码中直接设置参数 | 配置与代码分离 |
| 代码质量 | 满足当前实验需求 | 可读、可检查、可维护 |
| 异常处理 | 人工排查 | 明确错误边界与传播规则 |
| 开发方式 | 个人研究为主 | 多人协作与持续迭代 |
| 交付方式 | 实验代码、模型、数据 | 软件包、应用服务、构建产物 |

例如，一个科研阶段的设备故障诊断算法可能只需要在 Notebook 中读取数据、加载模型并输出分类结果。但将其接入 AI Agent 后，还需要明确输入输出契约、模型文件位置、依赖版本、配置入口和异常行为，并确保其他开发人员能够在不同机器上运行该算法。

### 2.2 工程化的核心知识体系

![图 1　Python 项目工程化的知识分层](assets/05-python-engineering/01-engineering-layers.svg)

*图 1　Python 项目工程化的知识分层。*

工程化的本质并不是引入更多工具，而是减少软件系统中的隐式依赖和不确定性。项目使用哪个 Python 版本、需要哪些库、如何启动、从哪里读取配置以及如何检查代码，都应该具有明确的约定。

理想情况下，另一名开发者获取项目源代码后，可以根据项目声明重建相应的开发环境，并在不修改业务源码的情况下运行程序。

## 3. Python 解释器与运行环境

### 3.1 Python 运行环境的组成

Python 运行环境不只是一个 Python 可执行文件，而是由解释器、标准库、第三方库、模块搜索路径以及相关的系统依赖共同组成。

| 组成部分 | 主要作用 |
|---|---|
| Python Interpreter | 解释器，负责执行 Python 程序 |
| Standard Library | 标准库，随 Python 发行版提供 |
| `site-packages` | 通常用于存放已安装的第三方包 |
| `sys.path` | Python 查找模块时使用的搜索路径 |
| Environment Variables | 向进程传递环境及配置信息 |
| Native Libraries | 第三方包可能依赖的 C/C++ 动态库等 |
| Executable Scripts | 已安装软件包提供的命令行程序 |

例如，NumPy、PyTorch、FastAPI 和 OpenAI SDK 都不是 Python 标准库的一部分，需要安装到相应的 Python 运行环境中。其中，NumPy 和 PyTorch 等库还可能包含本地编译的扩展模块，并受到操作系统、CPU 架构、GPU 驱动及运行时库版本的影响。

### 3.2 Python 解释器版本管理

一台计算机可以同时安装多个 Python 版本，例如 Python 3.11、3.12、3.13 和 3.14。不同版本可以拥有不同的第三方包集合。

以下命令可以用于查看当前 Python 解释器的信息：

```bash
python --version
python -m pip --version
```

在 Python 程序中，也可以通过 `sys` 模块查看解释器和环境信息：

```python
import sys

print(sys.version)
print(sys.executable)
print(sys.prefix)
print(sys.base_prefix)
```

| 属性 | 含义 |
|---|---|
| `sys.version` | 当前 Python 解释器的版本信息 |
| `sys.executable` | 当前解释器的可执行文件路径 |
| `sys.prefix` | 当前 Python 环境的安装前缀 |
| `sys.base_prefix` | 基础 Python 环境的安装前缀 |

这些属性在排查环境问题时非常重要。例如，编辑器显示已经安装某个库，但终端运行程序时仍然提示模块不存在，首先需要判断编辑器和终端是否使用了同一个解释器。

常见 Python 版本管理工具包括：

| 工具 | 主要用途 |
|---|---|
| pyenv | 安装与切换多个 Python 解释器版本 |
| uv | Python 版本、项目、依赖与虚拟环境管理 |
| Conda | 管理 Python 及其他语言的包、环境和相关二进制依赖 |
| 系统包管理器 | 管理操作系统提供的 Python 及相关软件 |

**解释器版本管理和虚拟环境管理是两个不同的概念。** 前者解决使用哪个 Python 版本的问题，后者主要解决不同项目之间第三方依赖如何隔离的问题。

## 4. Python 虚拟环境

### 4.1 为什么需要虚拟环境

假设存在两个独立的 Python 项目：

- 项目 A 使用 Pydantic 1.x。
- 项目 B 使用 Pydantic 2.x。

这两个版本存在不兼容的 API。如果将两个项目的依赖都安装到同一个 Python 环境中，升级或降级其中一个库就可能导致另一个项目无法运行。

虚拟环境（Virtual Environment）为项目提供相对独立的 Python 包安装空间，使不同项目能够使用不同的依赖版本。

![图 2　Python 虚拟环境的依赖隔离机制](assets/05-python-engineering/02-virtual-environments.svg)

*图 2　Python 虚拟环境的依赖隔离机制。*

项目 A 和项目 B 可以基于相同的基础 Python 安装建立各自的虚拟环境，但分别拥有自己的第三方包安装目录。

### 4.2 venv 的工作原理

`venv` 是 Python 标准库提供的虚拟环境创建模块。

```bash
python -m venv .venv
```

以 Linux 为例，创建后的目录结构通常类似：

```text
.venv/
├── bin/
│   ├── python
│   ├── pip
│   └── activate
├── lib/
│   └── python3.12/
│       └── site-packages/
├── include/
└── pyvenv.cfg
```

Windows 下的可执行文件通常位于 `Scripts/` 目录中，第三方库通常位于 `Lib/site-packages/`。

其中，`pyvenv.cfg` 记录了虚拟环境与基础 Python 安装之间的关联信息。虚拟环境中的 Python 入口可能是基础解释器的副本或符号链接，具体行为与操作系统和创建选项有关。

Python 启动后会根据虚拟环境配置确定自己的环境前缀，从而加载相应的第三方包。默认情况下，`venv` 不直接共享基础环境的第三方包，但可以通过 `--system-site-packages` 改变这一行为。

虚拟环境中的标准库通常仍然来自基础 Python 安装，并不是为每个项目完整复制一套 Python 系统。

参考：[Python venv 官方文档](https://docs.python.org/3.14/library/venv.html)。

### 4.3 虚拟环境的激活

Linux 和 macOS：

```bash
source .venv/bin/activate
```

Windows PowerShell：

```powershell
.venv\Scripts\Activate.ps1
```

退出虚拟环境：

```bash
deactivate
```

激活虚拟环境的核心操作是修改当前 Shell 的 `PATH` 等环境状态，使虚拟环境中的 Python、pip 和其他可执行程序优先被找到。

![图 3　虚拟环境激活与 PATH 的关系](assets/05-python-engineering/03-activation-path.svg)

*图 3　虚拟环境激活与 PATH 的关系（示意）。*

因此，虚拟环境并不是必须激活才能使用。也可以直接运行其中的 Python：

```bash
.venv/bin/python main.py
```

激活操作主要是为了简化命令输入，而不是启动一个新的虚拟机或后台进程。

### 4.4 虚拟环境的隔离边界

Python 虚拟环境只能提供一定程度的运行环境隔离，它不是安全沙箱，也不是操作系统级的虚拟化技术。

| 资源 | venv 是否提供独立隔离 |
|---|---|
| 第三方 Python 包 | 默认提供 |
| Python 命令入口 | 提供 |
| 文件系统 | 不提供 |
| 网络端口 | 不提供 |
| GPU 设备 | 不提供 |
| 系统级动态库 | 不完整提供 |
| 操作系统权限 | 不提供 |
| 进程资源限制 | 不提供 |

因此，虚拟环境无法替代 Docker，也不能限制不可信 Python 代码访问本机文件、网络或其他系统资源。

虚拟环境应当被视为可重新创建的产物，而不是项目源代码的一部分。通常不应将 `.venv/` 提交到 Git，也不应直接复制其他机器上的虚拟环境作为项目交付方式。

### 4.5 venv、Conda 与 Docker 的区别

| 特性 | venv | Conda | Docker |
|---|---|---|---|
| 主要用途 | Python 依赖隔离 | 环境与跨语言包管理 | 应用容器化 |
| Python 版本管理 | 使用已有解释器 | 支持 | 通过镜像指定 |
| Python 包管理 | 通常结合 pip | 支持 | 由容器内工具完成 |
| 非 Python 依赖管理 | 有限 | 支持部分系统级库 | 可通过镜像管理 |
| 操作系统层隔离 | 无 | 无 | 提供容器级隔离 |
| 典型场景 | Web 后端、Agent | 科学计算、机器学习 | 服务交付与部署 |

对于 AI 全栈开发，通常可以使用 `venv` 或 uv 管理普通 Python 应用环境；当项目需要复杂的科学计算、GPU 或非 Python 二进制依赖时，可以根据实际需求使用 Conda。Docker 则主要用于更完整地封装应用的运行环境。

## 5. Python 包与依赖管理

### 5.1 模块、导入包与发行包

Python 工程中存在两个容易混淆的“包”概念。

| 概念 | 英文名称 | 含义 |
|---|---|---|
| 模块 | Module | Python 代码与命名空间的组织单位 |
| 导入包 | Import Package | 可以包含子模块的特殊模块 |
| 发行包 | Distribution Package | 可以由安装工具安装的软件分发单位 |

例如：

```bash
python -m pip install scikit-learn
```

安装完成后，代码中的导入方式却是：

```python
import sklearn
```

这里，`scikit-learn` 是发行包名称，`sklearn` 是导入包名称。

其他常见示例：

| 发行包名称 | 导入名称 |
|---|---|
| numpy | `numpy` |
| fastapi | `fastapi` |
| scikit-learn | `sklearn` |
| Pillow | `PIL` |
| opencv-python | `cv2` |
| python-dotenv | `dotenv` |

发行包名称和导入包名称没有必须相同的约束。一个发行包也可以提供多个模块或导入包。

### 5.2 PyPI 与 pip

PyPI（Python Package Index）是 Python 生态中公共的软件包索引服务。

pip 是 Python 软件包安装工具，可以从 PyPI、私有包索引、版本控制仓库或本地文件等来源获取并安装软件包。

二者的关系类似于软件仓库与软件安装客户端。

![图 4　Python 软件包获取、安装与使用关系](assets/05-python-engineering/04-package-installation.svg)

*图 4　Python 软件包获取、安装与使用关系。*

常用 pip 命令如下：

| 命令 | 作用 |
|---|---|
| `python -m pip install httpx` | 安装软件包 |
| `python -m pip uninstall httpx` | 卸载软件包 |
| `python -m pip install -U httpx` | 请求升级软件包 |
| `python -m pip list` | 查看当前环境已安装的发行包 |
| `python -m pip show httpx` | 查看指定发行包的信息 |
| `python -m pip freeze` | 输出当前环境的部分已安装依赖记录 |
| `python -m pip check` | 检查已安装包声明的依赖是否满足 |
| `python -m pip install -r requirements.txt` | 根据依赖文件进行安装 |

通常推荐使用 `python -m pip` 而不是单独使用 `pip`，因为前者明确使用当前指定的 Python 解释器加载 pip，可以降低误装到其他环境的概率。

### 5.3 直接依赖与传递依赖

直接依赖（Direct Dependency）是项目主动声明需要的软件包。

传递依赖（Transitive Dependency）是直接依赖为了实现自身功能而进一步依赖的软件包。

以简化的 FastAPI 依赖关系为例：

![图 5　直接依赖与传递依赖关系示意](assets/05-python-engineering/05-dependency-graph.svg)

*图 5　依赖关系示意。实际依赖以具体发行版本的元数据为准；图中仅展示 FastAPI 对 Starlette、Pydantic 的依赖，以及 HTTPX 对 httpcore 的依赖，不是完整依赖清单。*

开发者一般只需要显式声明项目自身使用的直接依赖，安装工具会进一步解析传递依赖。如果业务源码也直接使用了某个传递依赖的 API，那么该库就应当被视为项目自己的直接依赖，而不应依赖其他库顺便将它安装进来。

### 5.4 运行时依赖、开发依赖与构建依赖

根据用途，可以进一步将依赖划分为以下类型。

| 依赖类型 | 说明 | 示例 |
|---|---|---|
| 运行时依赖 | 应用正常运行所需 | FastAPI、HTTPX、OpenAI SDK |
| 开发依赖 | 开发、检查和测试所需 | Ruff、mypy、pytest |
| 构建依赖 | 生成软件分发文件时所需 | Hatchling、setuptools |
| 可选依赖 | 某项可选功能所需 | PDF 解析库、图像处理库 |
| 传递依赖 | 由其他依赖间接引入 | 随软件包版本而变化 |

这些分类并不是互斥的。例如，一个直接依赖也可能是开发依赖，一个构建依赖还可能拥有自己的传递依赖。

区分依赖用途，有助于避免将开发工具、实验库以及暂时不用的功能依赖全部混入生产运行环境。

### 5.5 软件包版本约束

如果项目依赖某个第三方库，需要描述它可以接受哪些版本。

Python 生态主要使用 PEP 440 定义的软件版本及版本约束规则。

| 版本约束 | 含义 |
|---|---|
| `==2.1.0` | 指定确切版本 |
| `>=2.1` | 允许 2.1 及以上版本 |
| `<=2.5` | 允许 2.5 及以下版本 |
| `>2.0` | 大于 2.0 |
| `<3.0` | 小于 3.0 |
| `!=2.3.0` | 排除指定版本 |
| `>=2.1,<3.0` | 同时满足上下界 |
| `==2.1.*` | 匹配 2.1 版本系列 |
| `~=2.1.3` | 大于等于 2.1.3 且低于 2.2 的兼容版本系列 |
| `~=2.1` | 大于等于 2.1 且低于 3.0 的兼容版本系列 |

预发布版本是否参与候选选择还涉及相应的版本规范与安装工具策略。

例如：

```text
fastapi>=0.115,<1
pydantic>=2,<3
httpx>=0.28,<1
```

这里表达的是项目允许使用的依赖版本范围，并不是当前已经安装的确切版本。

PEP 508 依赖描述还支持环境标记（Environment Marker），例如：

```text
tomli>=2; python_version < "3.11"
```

这表示只有在 Python 版本低于 3.11 的环境中才需要安装该依赖。它说明 Python 依赖并不一定在所有解释器和操作系统环境中完全相同。

参考：[Python 版本约束规范](https://packaging.python.org/en/latest/specifications/version-specifiers/)。

### 5.6 语义化版本与 PEP 440

许多软件项目采用语义化版本（Semantic Versioning，SemVer）的思想：

```text
MAJOR.MINOR.PATCH
```

例如，`2.5.3` 表示主版本为 2、次版本为 5、修订版本为 3。

| 版本部分 | SemVer 约定 |
|---|---|
| MAJOR | 不兼容的 API 变更 |
| MINOR | 向后兼容的功能增加 |
| PATCH | 向后兼容的问题修复 |

但需要注意，PEP 440 是 Python 的版本标识、排序和匹配规范，SemVer 则是一套关于版本变化含义的约定。二者不是完全相同的规范。

并不是所有 Python 软件包都严格遵循 SemVer，尤其是处于 `0.x` 阶段的软件。因此，不能仅凭版本号就保证某次升级一定不会破坏兼容性。

### 5.7 依赖解析与版本冲突

依赖解析（Dependency Resolution）是根据项目声明、软件包之间的依赖关系、Python 版本和目标环境等条件，寻找一组能够同时满足约束的候选软件包版本。

假设：

```text
项目 A
├── library-x
│   └── common-lib >=1,<2
└── library-y
    └── common-lib >=2,<3
```

`library-x` 与 `library-y` 对 `common-lib` 的版本要求没有交集，因此无法在同一个常规 Python 环境中找到满足两者要求的 `common-lib` 版本。

![图 6　软件包版本约束冲突](assets/05-python-engineering/06-version-conflict.svg)

*图 6　软件包版本约束冲突。*

现代 pip 会尝试不同的候选版本，在必要时进行回溯（Backtracking），寻找满足全部约束的解。如果无法找到可行解，则应报告依赖解析失败，而不是随意忽略冲突。

解决依赖冲突的常见方法包括调整直接依赖的版本范围、寻找彼此兼容的依赖版本、移除不必要的第三方库，或者在必要时将不兼容的功能拆分到不同运行环境中。

强制使用 `--no-deps` 跳过依赖安装并不能真正解决兼容性问题，只会绕过部分依赖管理过程。

参考：[pip 依赖解析机制](https://pip.pypa.io/en/stable/topics/dependency-resolution/)。

## 6. 依赖锁定与环境可复现性

### 6.1 requirements.txt

`requirements.txt` 是 pip 广泛使用的依赖输入文件，通常按行记录需要安装的软件包及版本约束。

例如：

```text
fastapi>=0.115,<1
pydantic>=2,<3
httpx>=0.28,<1
```

安装时执行：

```bash
python -m pip install -r requirements.txt
```

也可以通过以下命令记录当前环境中已安装的软件包版本：

```bash
python -m pip freeze > requirements.txt
```

但是，`pip freeze` 记录的是当前环境的安装状态，而不是一次针对项目需求重新进行的依赖解析。因此，它可能包含无关的软件包、开发工具、其他项目残留的依赖，也不能清晰区分直接依赖和传递依赖。

此外，仅记录软件包版本并不能完全保证跨平台的可复现性。

### 6.2 依赖声明与依赖锁定的区别

现代 Python 工程通常将依赖管理划分为三个层次。

| 层次 | 主要内容 | 典型载体 |
|---|---|---|
| 依赖声明 | 项目允许使用哪些依赖版本 | `pyproject.toml` |
| 依赖锁定 | 解析后确定的软件包版本、来源等信息 | `uv.lock`、`poetry.lock`、`pylock.toml` |
| 环境状态 | 当前实际安装的软件包 | `.venv/` |

例如，项目声明：

```toml
dependencies = [
    "httpx>=0.28,<1"
]
```

经过解析后，依赖锁文件可能记录 `httpx` 的某个具体版本，以及它所依赖的 `httpcore`、`anyio` 等软件包的具体版本和其他安装信息。

![图 7　依赖声明、解析、锁定与环境同步](assets/05-python-engineering/07-lock-and-sync.svg)

*图 7　依赖声明、解析、锁定与环境同步。*

依赖声明表达项目的需求，锁文件表达一次已经确定的解析结果，虚拟环境则是实际安装结果。这三个层次应该保持一致。

### 6.3 Lockfile 的作用

依赖锁文件（Lockfile）通常记录经过解析的依赖信息，具体内容取决于锁文件格式，例如：

- 软件包名称和确切版本；
- 直接与传递依赖关系；
- 软件包下载来源；
- 文件哈希值；
- Python 版本及平台条件；
- 不同环境下需要使用的分发文件。

常见的依赖锁文件包括：

| 文件 | 所属工具或规范 |
|---|---|
| `uv.lock` | uv |
| `poetry.lock` | Poetry |
| `Pipfile.lock` | Pipenv |
| `pylock.toml` | PEP 751 标准化锁文件格式 |
| 固定版本的 `requirements.txt` | pip、pip-tools 等工作流 |

`pylock.toml` 是 Python 生态标准化依赖锁文件的一种方式，但不同工具对其生成和安装的支持程度可能不同。`uv.lock` 则是 uv 自己维护的项目锁文件格式。

对于应用项目，通常建议将锁文件提交到 Git，使开发人员和部署环境能够使用经过确认的依赖解析结果。

对于公共 Python 库，发布给使用者的主要是合理的依赖版本范围，而不是强制使用者继承该库开发环境中的全部锁定版本。库自身的开发和测试环境仍然可以使用锁文件。

参考：[pylock.toml 规范](https://packaging.python.org/en/latest/specifications/pylock-toml/)。

### 6.4 可复现性不等于只固定 Python 包版本

完整的运行环境还受到其他因素的影响。

| 影响因素 | 典型问题 |
|---|---|
| Python 版本 | 语言特性、解释器 ABI 不同 |
| 操作系统 | Linux、Windows、macOS 兼容性不同 |
| CPU 架构 | x86-64 与 ARM64 使用不同构建文件 |
| 系统动态库 | C/C++ 扩展无法正常加载 |
| GPU 环境 | CUDA、驱动与深度学习框架版本不兼容 |
| 软件包来源 | 私有索引、下载文件或构建来源不同 |
| 模型文件 | 模型权重和版本发生变化 |
| 外部服务 | 模型 API、数据库或其他服务发生变化 |

对于 AI 应用，依赖锁定只能解决部分可复现性问题。例如，即使两个开发者使用完全相同的 Python 软件包版本，调用的外部大模型发生变化，也可能得到不同的结果。

因此，依赖可复现、运行环境可复现和 AI 输出可复现需要分别考虑。

## 7. pyproject.toml 与现代 Python 项目标准

### 7.1 什么是 pyproject.toml

早期 Python 项目经常使用多个独立文件管理项目：

```text
setup.py
setup.cfg
requirements.txt
requirements-dev.txt
.flake8
mypy.ini
```

现代 Python 项目可以通过 `pyproject.toml` 集中声明项目元数据、构建方式、依赖和工具配置。

TOML（Tom's Obvious Minimal Language）是一种面向配置文件的文本格式，支持键值对、数组、表和嵌套结构。

例如：

```toml
[project]
name = "industrial-ai"
version = "0.1.0"
requires-python = ">=3.11"
```

其中，`[project]` 表示一个配置表，下面的 `name`、`version` 和 `requires-python` 是该表中的字段。

`pyproject.toml` 并非 uv 或 Poetry 的专属文件，而是 Python 包装生态共同采用的重要项目配置文件。它也可以用于不打算发布到 PyPI 的内部应用。

### 7.2 相关 Python 工程标准

PEP（Python Enhancement Proposal）是 Python 生态中用于提出、讨论和记录技术规范的重要机制。

以下 PEP 与现代 Python 工程化密切相关：

| PEP | 主要内容 |
|---|---|
| PEP 440 | 软件包版本及版本约束 |
| PEP 508 | 依赖描述语法与环境标记 |
| PEP 517 | 构建前端与构建后端接口 |
| PEP 518 | `pyproject.toml` 与构建依赖声明 |
| PEP 621 | 项目元数据声明 |
| PEP 660 | 现代可编辑安装机制 |
| PEP 735 | 依赖组（Dependency Groups） |
| PEP 751 | 标准化依赖锁文件 |

对于已经演进为 Python Packaging Authority（PyPA）维护规范的内容，应优先参考现行包装规范，而不是仅阅读最初的 PEP 文本。

### 7.3 pyproject.toml 的主要组成部分

| 配置表 | 主要职责 |
|---|---|
| `[build-system]` | 构建系统与构建依赖 |
| `[project]` | 项目名称、版本、Python 版本和运行时依赖 |
| `[project.optional-dependencies]` | 可选功能依赖 |
| `[project.scripts]` | 命令行程序入口 |
| `[dependency-groups]` | 开发、测试等本地依赖组 |
| `[tool.ruff]` | Ruff 工具配置 |
| `[tool.mypy]` | mypy 工具配置 |
| `[tool.uv]` | uv 专用项目配置 |

前三类标准配置与具体工具的专用配置需要区别对待。其他工具不会因为读取了 `pyproject.toml`，就一定能够理解某个工具的专用设置。

### 7.4 一个典型的 pyproject.toml

以下是一个采用 setuptools 作为构建后端的示意性配置：

```toml
[build-system]
requires = ["setuptools>=68"]
build-backend = "setuptools.build_meta"

[project]
name = "industrial-ai"
version = "0.1.0"
description = "Industrial AI application"
readme = "README.md"
requires-python = ">=3.11,<3.15"

dependencies = [
    "httpx>=0.28,<1",
]

[project.optional-dependencies]
pdf = [
    "pypdf>=5",
]

[dependency-groups]
dev = [
    "ruff",
    "mypy",
    "pytest",
]

[project.scripts]
industrial-ai = "industrial_ai.cli:main"

[tool.setuptools.packages.find]
where = ["src"]

[tool.ruff]
line-length = 88
target-version = "py311"

[tool.mypy]
python_version = "3.11"
check_untyped_defs = true
warn_unused_ignores = true
```

这个配置描述了项目的基本工程契约：

| 配置项 | 含义 |
|---|---|
| `name` | 项目的发行包名称 |
| `version` | 项目自身的版本 |
| `requires-python` | 项目声明支持的 Python 版本范围 |
| `dependencies` | 运行时直接依赖 |
| `pdf` | PDF 处理可选功能 |
| `dev` | 开发和代码质量检查依赖 |
| `project.scripts` | 安装后提供的命令行入口 |
| `tool.setuptools` | 构建工具如何发现源码包 |
| `tool.ruff` | 代码检查和格式化配置 |
| `tool.mypy` | 静态类型检查配置 |

示例假设项目中存在 `README.md`、`src/industrial_ai/` 及相应的 `cli.py`。其中的版本范围用于展示配置方法，不代表已验证的依赖兼容矩阵。

参考：[pyproject.toml 编写指南](https://packaging.python.org/en/latest/guides/writing-pyproject-toml/)。

### 7.5 可选依赖与依赖组

`[project.optional-dependencies]` 与 `[dependency-groups]` 虽然都用于分类依赖，但两者的用途不同。

例如：

```toml
[project.optional-dependencies]
pdf = ["pypdf"]
excel = ["openpyxl"]

[dependency-groups]
dev = ["ruff", "mypy", "pytest"]
```

使用者安装带有 PDF 处理功能的项目：

```bash
python -m pip install ".[pdf]"
```

安装多项可选功能：

```bash
python -m pip install ".[pdf,excel]"
```

这里的 `pdf` 和 `excel` 称为 Extras，表示项目公开提供的可选依赖集合。它们会反映在相应的发行包元数据中。

而 `dev` 依赖组主要用于项目自身的开发过程，不属于发行包对使用者公开声明的运行时依赖元数据。

| 对比维度 | Optional Dependencies | Dependency Groups |
|---|---|---|
| 主要面向 | 软件包使用者 | 项目开发者 |
| 典型内容 | PDF、Excel、GPU 等可选功能 | 格式化、类型检查、测试 |
| 是否属于发行包依赖元数据 | 是 | 否 |
| 标准配置 | `[project.optional-dependencies]` | `[dependency-groups]` |

这种区分对于 AI 应用尤为重要。例如，一个不需要本地模型推理的应用，不应该被迫安装完整的 PyTorch GPU 环境。

## 8. Python 项目的构建与安装机制

### 8.1 源代码不等于软件分发包

Python 项目通常包含源代码、项目配置、说明文档和其他资源文件。但安装工具需要根据一定的格式获取软件包及其元数据。

Python 生态中常见两类分发文件：

| 分发格式 | 扩展名 | 含义 |
|---|---|---|
| Source Distribution（sdist） | `.tar.gz` | 源码分发包 |
| Wheel | `.whl` | 可供安装工具直接安装的构建分发包 |

例如：

```text
industrial_ai-0.1.0.tar.gz
industrial_ai-0.1.0-py3-none-any.whl
```

Wheel 可以包含纯 Python 源文件，也可以包含已经编译的本地扩展模块。它不等同于一个独立的可执行程序，也不意味着所有 Python 代码都已编译为机器指令。

### 8.2 Wheel 的兼容性标签

Wheel 文件名包含用于表达兼容性的标签。

```text
example-1.0.0-py3-none-any.whl
```

其中：

| 标签 | 含义 |
|---|---|
| `py3` | Python 3 兼容性标签 |
| `none` | 不要求特定 Python ABI |
| `any` | 不要求特定平台标签 |

另外一种示意性文件名：

```text
example-1.0.0-cp312-cp312-win_amd64.whl
```

其中：

| 标签 | 含义 |
|---|---|
| `cp312` | CPython 3.12 |
| 第二个 `cp312` | 对应的 Python ABI 标签 |
| `win_amd64` | Windows x86-64 平台 |

ABI（Application Binary Interface，应用二进制接口）涉及已经编译的程序之间如何在二进制层面交互。

这也是为什么某些科学计算库可以在 Python 3.12 中正常安装，却可能无法在另一个 Python 版本中直接使用同一个 Wheel。

### 8.3 构建前端与构建后端

现代 Python 打包机制将构建操作与具体构建实现分离。

| 类型 | 典型工具 | 职责 |
|---|---|---|
| 构建前端 | build、uv、pip 的构建相关功能 | 发起构建、准备环境、调用构建后端 |
| 构建后端 | setuptools、Hatchling、Flit Core | 根据项目配置实际生成分发文件 |
| 安装工具 | pip、uv | 解析和安装软件包 |

一个工具可能同时承担多个角色，但这些职责在概念上是分离的。

![图 8　Python 软件分发包的构建流程](assets/05-python-engineering/08-build-process.svg)

*图 8　Python 软件分发包的构建流程。*

构建前端通常会依据 `[build-system]` 准备隔离的构建环境，并调用指定后端。构建依赖因此可以与应用运行时依赖分离。

常见构建命令如下：

```bash
python -m build
```

或者：

```bash
uv build
```

前者需要事先安装 `build` 工具。

生成的分发文件通常位于 `dist/` 目录中。

### 8.4 普通安装与可编辑安装

普通本地项目安装：

```bash
python -m pip install .
```

可编辑安装（Editable Installation）：

```bash
python -m pip install -e .
```

两者的重要区别在于项目源码修改后是否需要重新安装。

![图 9　普通安装与可编辑安装的概念区别](assets/05-python-engineering/09-editable-install.svg)

*图 9　普通安装与可编辑安装的概念区别。*

可编辑安装可以在不反复构建、复制全部普通 Python 源码的情况下使用当前开发目录。具体实现可能使用路径文件、导入机制或其他由构建后端提供的方式。

但当项目元数据、依赖、命令行入口或本地编译扩展发生变化时，仍然可能需要重新安装或重新构建。

对于开发阶段，可编辑安装通常更加方便；对于正式交付，普通安装更能反映最终使用者实际获取的软件包内容。

参考：[pip 本地项目安装文档](https://pip.pypa.io/en/stable/topics/local-project-installs/)。

## 9. Python 现代项目管理工具

### 9.1 不同工具的职责

Python 工程化工具较多，容易产生职责混淆。

| 工具 | 主要职责 |
|---|---|
| pyenv | Python 版本管理 |
| venv | Python 虚拟环境创建 |
| virtualenv | Python 虚拟环境创建 |
| pip | 软件包解析与安装 |
| pip-tools | 依赖解析、固定版本和同步 |
| uv | Python 版本、环境、依赖与项目管理 |
| Poetry | 项目、依赖、环境与打包管理 |
| Conda | 跨语言软件包及环境管理 |
| pipx | 隔离安装 Python 命令行工具 |
| build | Python 软件分发包构建前端 |
| setuptools | Python 软件包构建后端 |

不需要同时深入学习所有工具。理解它们所解决的问题，比记住每个工具的全部命令更重要。

### 9.2 uv 的定位

uv 是使用 Rust 实现的 Python 包与项目管理工具，集成了 Python 版本管理、虚拟环境管理、依赖解析、锁定、安装和项目运行等能力。

传统的 Python 工具链往往需要组合多个工具，而 uv 可以在一套项目工作流中完成许多相同职责。

| 工程任务 | 传统工具组合 | uv 对应能力 |
|---|---|---|
| 安装 Python | pyenv 等 | `uv python install` |
| 创建虚拟环境 | `python -m venv` | `uv venv` |
| 安装第三方库 | pip | `uv pip install` |
| 初始化项目 | 手动创建配置文件等 | `uv init` |
| 增加项目依赖 | 编辑配置文件等 | `uv add` |
| 移除项目依赖 | 编辑配置文件等 | `uv remove` |
| 生成锁文件 | pip-tools 等 | `uv lock` |
| 同步项目环境 | pip-tools 等 | `uv sync` |
| 运行项目程序 | 激活环境后运行 | `uv run` |
| 构建分发文件 | build | `uv build` |

需要注意，`uv pip install` 属于较底层的 pip 风格接口，通常不会替代项目工作流中的 `uv add` 来更新项目依赖声明。

### 9.3 uv 项目的关键文件

```text
industrial-ai/
├── .python-version
├── pyproject.toml
├── uv.lock
├── .venv/
└── src/
```

| 文件或目录 | 职责 |
|---|---|
| `.python-version` | 为项目选择或请求特定 Python 版本 |
| `pyproject.toml` | 项目元数据、依赖范围和工具配置 |
| `uv.lock` | 依赖解析与锁定结果 |
| `.venv/` | 项目实际使用的虚拟环境 |
| `src/` | 项目源码 |

`.python-version` 与 `requires-python` 也不相同。前者通常用于选择具体的开发解释器，后者表达项目声明支持的 Python 版本范围。

例如：

```text
# .python-version
3.12
```

```toml
[project]
requires-python = ">=3.11,<3.15"
```

这表示开发时选择 Python 3.12，但项目声明的兼容范围可以覆盖其他 Python 版本。是否真正支持该范围，还需要通过实际测试确认。

### 9.4 uv 常用项目管理命令

| 命令 | 作用 |
|---|---|
| `uv python install 3.12` | 安装对应的 Python 版本 |
| `uv python pin 3.12` | 为当前项目设置 Python 版本 |
| `uv init` | 初始化项目 |
| `uv init --package` | 初始化可打包项目 |
| `uv add httpx` | 增加项目运行时依赖 |
| `uv add --dev ruff` | 增加开发依赖 |
| `uv remove httpx` | 移除项目依赖 |
| `uv lock` | 创建或更新依赖锁文件 |
| `uv lock --check` | 检查锁文件与项目声明是否一致 |
| `uv sync` | 同步项目虚拟环境 |
| `uv sync --locked` | 要求使用有效的现有锁文件同步环境 |
| `uv tree` | 查看项目依赖树 |
| `uv run python main.py` | 在项目环境中执行程序 |
| `uv run ruff check .` | 在项目环境中运行 Ruff |
| `uv build` | 构建项目分发文件 |

uv 可以自动在运行项目命令前处理依赖锁定和环境同步。因此，日常开发时通常不需要手动激活虚拟环境。

例如：

```bash
uv add httpx
uv add --dev ruff mypy
uv run ruff check .
```

这些命令会根据具体操作维护项目配置、锁文件及虚拟环境。

### 9.5 依赖更新与锁文件检查

uv 默认会尽量保留现有锁文件中的版本，而不是每次运行都升级所有依赖。

如果需要主动升级某个依赖：

```bash
uv lock --upgrade-package httpx
```

升级项目依赖：

```bash
uv lock --upgrade
```

这些升级操作仍需要满足项目声明的版本约束，并可能导致相关传递依赖发生变化。

以下三个选项也需要区分：

| 参数 | 行为 |
|---|---|
| `--locked` | 如果锁文件需要更新，则报错而不是更新 |
| `--frozen` | 使用已有锁文件，不检查其是否与最新项目声明一致 |
| `--no-sync` | 对支持该选项的运行命令跳过环境同步 |

`uv sync` 默认会进行精确同步，移除当前环境中不属于目标依赖集合的额外软件包。而 `uv run` 默认允许保留额外软件包，两者不应被认为完全等价。

对于仅有默认 `dev` 开发依赖组的应用，可以通过以下命令同步不包含该开发组的环境：

```bash
uv sync --locked --no-dev
```

如果项目另外配置了其他默认依赖组，还需要根据实际设置控制这些依赖组。

参考：[uv 锁定与同步机制](https://docs.astral.sh/uv/concepts/projects/sync/)、[uv 项目依赖管理](https://docs.astral.sh/uv/concepts/projects/dependencies/)。

### 9.6 Python 工程化工具选型

| 项目场景 | 推荐方案 |
|---|---|
| 简单 Python 脚本 | venv + pip |
| 普通 AI 后端服务 | uv |
| RAG 与 Agent 应用 | uv |
| 已采用 Poetry 的团队 | 延续 Poetry |
| 复杂科学计算与本地二进制依赖 | 根据需求选择 Conda 等方案 |
| 独立 Python 命令行工具 | uv tool 或 pipx |
| 服务环境交付 | 项目管理工具 + Docker |

对于 AI 全栈开发主路线，可以先理解 `venv + pip` 的基础机制，再将 uv 作为日常项目管理工具。不必同时维护两套相互独立的依赖声明和锁定来源。

## 10. Python 项目目录结构与代码组织

### 10.1 模块化的基本原则

Python 项目工程化要求将不同职责的代码拆分到相应的模块和包中，而不是将所有逻辑集中在一个 `main.py` 文件中。

良好的模块设计通常具有两个重要特征：

**高内聚（High Cohesion）**：同一个模块中的代码围绕相对明确的职责组织。例如，文档解析模块负责解析文档，而不同时承担用户认证、数据库管理和模型调用等职责。

**低耦合（Low Coupling）**：不同模块之间尽可能通过清晰的接口协作，减少对其他模块内部实现细节的依赖。

模块化并不是简单地将一个大文件拆成多个小文件。真正重要的是职责划分、接口设计和依赖方向。

### 10.2 Flat Layout 与 Src Layout

Python 项目常见两种源码目录布局。

![图 10　Python 项目的两种常见源码布局](assets/05-python-engineering/10-source-layouts.svg)

*图 10　Python 项目的两种常见源码布局。*

| 对比维度 | Flat Layout | Src Layout |
|---|---|---|
| 源码位置 | 项目根目录 | `src/` 目录 |
| 初始配置复杂度 | 较低 | 略高 |
| 不安装直接导入 | 从项目根目录通常可以 | 通常不可以 |
| 源码与其他文件分离 | 较弱 | 较清晰 |
| 发现打包遗漏问题 | 相对不容易 | 相对容易 |
| 适用场景 | 小型脚本和简单应用 | 可打包、长期维护的项目 |

Src Layout 的重要价值在于：它能够降低 Python 意外从当前项目根目录直接导入源码的概率，使开发和测试过程更接近安装后的使用方式。

例如，Flat Layout 项目即使没有正确配置构建系统，也可能在项目根目录中正常导入代码，直到其他开发者安装该项目时才发现问题。

因此，对于计划长期维护或封装为可安装包的 AI 应用，推荐优先考虑 Src Layout。对于不需要打包的简单应用，Flat Layout 仍然是合理选择。

参考：[PyPA：Src Layout vs Flat Layout](https://packaging.python.org/en/latest/discussions/src-layout-vs-flat-layout/)。

### 10.3 一个典型 Python 工程的目录结构

下面以一个 AI 应用作为示意，展示常见的工程目录组织方式：

```text
industrial-ai/
├── README.md
├── pyproject.toml
├── uv.lock
├── .python-version
├── .gitignore
├── .env.example
│
├── src/
│   └── industrial_ai/
│       ├── __init__.py
│       ├── __main__.py
│       ├── cli.py
│       ├── config.py
│       │
│       ├── models/
│       │   └── __init__.py
│       ├── services/
│       │   └── __init__.py
│       ├── adapters/
│       │   └── __init__.py
│       └── resources/
│           └── default.toml
│
├── tests/
├── scripts/
├── docs/
└── .venv/
```

| 文件或目录 | 主要职责 |
|---|---|
| `README.md` | 项目介绍、环境要求、使用说明 |
| `pyproject.toml` | 项目元数据、依赖与工具配置 |
| `uv.lock` | 依赖锁定结果 |
| `.python-version` | 开发解释器版本 |
| `.gitignore` | Git 文件忽略规则 |
| `.env.example` | 运行配置示例 |
| `src/` | 项目可导入源码 |
| `__init__.py` | 常规 Python 包初始化及公共接口 |
| `__main__.py` | 包的模块运行入口 |
| `cli.py` | 命令行入口 |
| `config.py` | 应用配置读取与转换 |
| `models/` | 数据对象、类型及业务模型 |
| `services/` | 应用功能及业务逻辑 |
| `adapters/` | 外部服务和基础设施适配 |
| `resources/` | 随项目分发的静态资源 |
| `tests/` | 自动化测试 |
| `scripts/` | 辅助脚本 |
| `docs/` | 项目技术文档 |
| `.venv/` | 本地虚拟环境 |

这不是 Python 强制规定的目录结构，也不是所有项目都必须采用的模板。应当根据项目复杂度和模块职责进行适当调整。

业务服务层、领域逻辑、数据访问层等后端架构设计将在 BE-08《后端应用架构》中系统介绍。

### 10.4 模块依赖方向

模块之间应该具有相对清晰的依赖方向。

例如，一个 AI 文档分析应用可以采用如下关系：

![图 11　模块依赖方向示例](assets/05-python-engineering/11-module-dependencies.svg)

*图 11　模块依赖方向示例。具体模型适配器实现模型接口，由程序入口负责组装。*

应用功能模块依赖明确的接口，而不必直接依赖某一家大模型供应商的内部 SDK 实现。这样可以减少切换外部依赖时对业务逻辑造成的影响。

关于组合、协议（Protocol）和抽象接口的语言机制，参见 [PY-02《对象模型与类型系统》](../04-backend/02-objects-and-typing.md)。

## 11. Python 模块导入的工程机制

### 11.1 sys.path 与模块搜索路径

当执行：

```python
import httpx
```

Python 需要找到对应的模块或包。

在标准导入机制下，Python 会综合使用模块缓存、模块查找器和搜索路径来定位模块。`sys.path` 是其中非常重要的一部分。

```python
import sys

for path in sys.path:
    print(path)
```

在常规启动条件下，模块搜索路径通常包含以下来源：

| 路径来源 | 作用 |
|---|---|
| 脚本所在目录或当前工作目录 | 查找本地模块 |
| `PYTHONPATH` | 用户额外指定的模块搜索路径 |
| Python 标准库目录 | 查找标准库模块 |
| 本地扩展模块目录 | 查找编译扩展 |
| `site-packages` | 查找已安装的第三方包 |

启动选项、虚拟环境配置、`site` 模块和自定义导入机制都可能影响最终搜索路径。

特别需要注意，Python 3.14 将虚拟环境相关的 `sys.prefix` 设置提前到了路径初始化阶段，与部分早期版本通过 `site` 处理相关行为的方式有所区别。普通工程开发通常不需要直接干预这一机制。

### 11.2 Python 导入过程

![图 12　Python 首次导入与模块缓存的简化流程](assets/05-python-engineering/12-import-flow.svg)

*图 12　Python 首次导入与模块缓存的简化流程（正常成功路径）。*

`sys.modules` 是 Python 进程内的重要模块缓存。如果目标模块已经成功加载，后续普通导入通常会复用模块对象，而不是再次执行整个模块的初始化代码。

查找器（Finder）负责定位模块，加载器（Loader）负责执行相应的加载操作。通常模块会在执行其初始化代码之前先登记到 `sys.modules`，这样可以避免某些递归导入问题，但也可能使其他模块访问到尚未完成初始化的模块对象。

参考：[Python 导入系统](https://docs.python.org/3.14/reference/import.html)、[sys.path 初始化机制](https://docs.python.org/3.14/library/sys_path_init.html)。

### 11.3 绝对导入与相对导入

假设项目结构如下：

```text
industrial_ai/
├── __init__.py
├── config.py
└── services/
    ├── __init__.py
    └── diagnosis.py
```

在 `diagnosis.py` 中，可以采用绝对导入：

```python
from industrial_ai.config import Settings
```

也可以采用包内相对导入：

```python
from ..config import Settings
```

| 导入方式 | 特点 |
|---|---|
| 绝对导入 | 从顶层导入包名称开始描述路径 |
| 相对导入 | 从当前模块所属的包开始描述路径 |

对于较大型的项目，绝对导入通常具有更明确的可读性。对于包内部紧密相关的模块，相对导入也可以减少重复书写顶层包名称。

这里的相对导入不是操作系统文件路径操作，它依赖 Python 对当前模块所属包的识别。

### 11.4 直接运行文件与模块运行的区别

假设项目已经正确安装，可以通过模块方式运行：

```bash
python -m industrial_ai.services.diagnosis
```

也可以尝试直接执行文件：

```bash
python src/industrial_ai/services/diagnosis.py
```

但这两种方式具有不同的运行语义。

| 对比维度 | 直接执行文件 | `python -m` |
|---|---|---|
| 定位方式 | 文件系统路径 | Python 模块搜索机制 |
| 初始搜索路径 | 脚本所在目录 | 通常为当前工作目录 |
| 包上下文 | 通常缺失 | 按模块所属包建立 |
| 包内相对导入 | 可能失败 | 正确建立包上下文后可使用 |
| `__name__` | `__main__` | `__main__` |

例如，直接运行包内模块时可能出现：

```text
ImportError: attempted relative import
with no known parent package
```

这通常不是相对导入语法本身有问题，而是运行方式没有提供正确的包上下文。

工程中应优先建立明确的程序入口，并通过正常的包安装和模块运行机制使用项目。

### 11.5 循环导入问题

假设存在两个相互依赖的模块：

```python
# a.py
from b import function_b


def function_a() -> None:
    function_b()
```

```python
# b.py
from a import function_a


def function_b() -> None:
    print("B")
```

当 Python 导入 `a` 时，`a` 的初始化会触发 `b` 的导入，而 `b` 又尝试访问尚未完成初始化的 `a`。

![图 13　循环导入与模块初始化问题](assets/05-python-engineering/13-circular-import.svg)

*图 13　循环导入与模块初始化问题。*

循环导入不一定必然导致错误，但当模块在初始化期间访问对方尚未定义的名称时，就可能失败。

常见解决方式包括提取公共模块、重新划分职责、调整依赖方向，或者在确有必要时将导入延迟到函数内部。

相比单纯移动 `import` 语句，更应该优先检查模块之间是否存在不合理的相互依赖关系。

### 11.6 模块名称遮蔽

假设项目根目录下存在：

```text
project/
├── json.py
└── main.py
```

当 `main.py` 执行：

```python
import json
```

在相应的搜索路径条件下，Python 可能优先导入本地的 `json.py`，而不是标准库中的 `json` 模块。

这称为模块名称遮蔽（Module Shadowing）。

常见需要避免的文件名包括：

```text
json.py
typing.py
logging.py
asyncio.py
random.py
httpx.py
fastapi.py
```

可以通过以下方式检查实际导入的模块位置：

```python
import json

print(json.__file__)
```

对于部分内置模块，`__file__` 属性可能不存在。更通用的检查方式可以使用 `getattr()`：

```python
print(getattr(json, "__file__", None))
```

### 11.7 不推荐随意修改 sys.path

有些科研代码为了导入其他目录中的模块，会直接使用：

```python
import sys

sys.path.append("../src")
```

这种方式依赖当前工作目录和搜索路径顺序，容易导致不同启动方式下的行为不一致，也可能导入错误版本的同名模块。

对于长期维护的工程，应优先采用标准包结构、正常安装或可编辑安装解决导入问题，而不是在大量业务文件中手动修改 `sys.path`。

某些插件系统和特殊运行环境确实需要自定义导入机制，但这不应成为普通 Python 工程的默认做法。

## 12. 程序入口与应用启动

### 12.1 程序入口的职责

程序入口（Entry Point）是应用开始执行的位置。

一个设计合理的入口通常负责读取配置、初始化必要资源、组装应用组件、调用主要功能以及管理退出状态。核心业务逻辑应该放在可独立导入和调用的模块中。

例如：

```python
def run_analysis() -> None:
    print("Running analysis")


def main() -> int:
    run_analysis()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

`main()` 作为入口函数，可以在其他程序中调用，而 `if __name__ == "__main__"` 则用于控制直接运行时的行为。

其基本语言机制参见 [PY-01《Python 语言基础》](01-python-fundamentals.md)。

### 12.2 使用 __main__.py 建立包入口

对于以下包结构：

```text
industrial_ai/
├── __init__.py
├── __main__.py
└── cli.py
```

`cli.py`：

```python
def main() -> int:
    print("Industrial AI started")
    return 0
```

`__main__.py`：

```python
from .cli import main

raise SystemExit(main())
```

在包可被正常导入的情况下，可以通过以下命令运行：

```bash
python -m industrial_ai
```

Python 会执行该包中的 `__main__.py`。

这种方式适合具有明确启动入口的 Python 应用和命令行程序。

### 12.3 使用 pyproject.toml 定义命令行入口

前面的 `pyproject.toml` 中包含：

```toml
[project.scripts]
industrial-ai = "industrial_ai.cli:main"
```

该配置将命令名称 `industrial-ai` 与 Python 函数 `industrial_ai.cli.main` 建立关联。

项目安装完成后，安装工具会创建相应的命令行入口。在环境配置正确的情况下，可以直接运行：

```bash
industrial-ai
```

在 uv 项目中，也可以通过：

```bash
uv run industrial-ai
```

这种机制常见于 Python 开发工具。例如 Ruff、pytest 等工具安装后即可通过对应的命令启动。

参考：[Python Entry Points 规范](https://packaging.python.org/en/latest/specifications/entry-points/)。

### 12.4 命令行参数管理

Python 标准库提供 `argparse` 模块，用于处理命令行参数。

```python
import argparse


def main() -> int:
    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--model",
        default="example-model",
    )
    parser.add_argument(
        "--timeout",
        type=float,
        default=30.0,
    )

    args = parser.parse_args()

    print(args.model)
    print(args.timeout)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
```

运行：

```bash
python main.py --model model-a --timeout 60
```

命令行参数使得应用能够在不修改源代码的情况下调整本次执行行为。

对于复杂的命令行程序，也可以采用 Click、Typer 等第三方工具，但其核心目的仍然是建立明确的外部执行接口。

### 12.5 避免导入时执行高成本操作

下面的代码不适合作为普通的可复用模块：

```python
# model.py
model = load_large_model()
result = call_remote_model()
```

只要其他模块首次导入它，就可能触发大型模型加载、网络请求或费用产生。

更合理的方式是将这类操作组织为显式函数：

```python
def initialize_model():
    return load_large_model()
```

由应用入口或明确的资源生命周期管理机制决定何时调用。

特别是在 AI 应用中，应避免在普通模块导入时无条件建立数据库连接、加载大型模型、发起 LLM 请求或启动后台线程。

## 13. Python 应用配置管理

### 13.1 配置与代码分离

软件配置（Configuration）是指不改变应用核心逻辑，但能够影响其运行行为的参数和环境信息。

例如：

| 配置类型 | 示例 |
|---|---|
| 模型配置 | 模型名称、最大 Token 数 |
| 网络配置 | 服务地址、超时时间 |
| 数据库配置 | 连接地址、连接池参数 |
| 应用配置 | 开发模式、功能开关 |
| RAG 配置 | Chunk Size、Top-K |
| 安全配置 | API Key、访问凭据 |
| 文件配置 | 数据目录、模型权重路径 |

不推荐将所有配置直接写在业务代码中。例如：

```python
MODEL_NAME = "example-model"
TIMEOUT = 30
DATABASE_URL = "localhost"
```

这里的普通默认值本身并非错误，问题在于如果不同运行环境只能通过修改源码才能切换配置，就会增加维护和部署成本。

配置与代码分离能够使同一套代码在不同环境中采用不同的运行参数。

### 13.2 工程配置与运行时配置的区别

Python 项目中经常出现多个配置文件，需要理解它们各自的职责。

| 配置载体 | 主要用途 |
|---|---|
| `pyproject.toml` | 项目依赖、元数据、构建和开发工具 |
| `.python-version` | Python 解释器选择 |
| `uv.lock` | 依赖锁定 |
| `config.toml` | 应用业务配置 |
| `config.yaml` | 应用业务配置 |
| `.env` | 本地环境变量配置 |
| 环境变量 | 运行时配置与环境注入 |
| CLI 参数 | 单次执行的参数 |

虽然技术上可以把自定义应用配置也放到 `pyproject.toml` 中，但一般建议将开发构建配置和运行时业务配置区分开。

### 13.3 使用环境变量

Python 可以通过标准库 `os` 读取当前进程环境变量。

```python
import os

model_name = os.getenv(
    "MODEL_NAME",
    "example-model",
)
```

读取必需配置：

```python
api_key = os.environ["MODEL_API_KEY"]
```

二者的区别是：

| 方法 | 变量不存在时的行为 |
|---|---|
| `os.getenv("KEY")` | 返回 `None` |
| `os.getenv("KEY", "default")` | 返回默认值 |
| `os.environ["KEY"]` | 抛出 `KeyError` |

需要注意，环境变量读取结果通常是字符串，因此需要根据配置的真实含义进行类型转换。

例如：

```python
timeout = float(
    os.getenv("MODEL_TIMEOUT", "30")
)
```

如果环境变量中提供了非法字符串，就可能触发 `ValueError`。

布尔值转换也需要特别注意：

```python
bool("false")  # True
```

因为非空字符串的真值为 `True`，不能直接使用 `bool()` 解析字符串形式的布尔配置。

环境变量的进程继承和 Shell 机制参见 [CS-08《Linux 与 Shell》](../01-foundations/08-linux-shell.md)。

### 13.4 .env 文件

`.env` 是开发环境中常见的键值配置文件。

```dotenv
APP_ENV=development
MODEL_NAME=example-model
MODEL_TIMEOUT=30
MODEL_API_KEY=
```

Python 和操作系统不会因为项目中存在 `.env` 文件就自动加载其中的内容，需要相应的工具或框架进行处理。

例如，安装 `python-dotenv` 后，可以使用：

```python
import os

from dotenv import load_dotenv

load_dotenv(".env", override=False)

model_name = os.getenv("MODEL_NAME")
```

`override=False` 表示默认不覆盖已经存在的环境变量。

需要区分以下文件：

| 文件 | 是否建议提交 Git | 说明 |
|---|---|---|
| `.env` | 否 | 可能包含真实密钥或本地配置 |
| `.env.example` | 是 | 提供变量名称和安全示例值 |
| `config.toml` | 视内容而定 | 可提交不包含敏感信息的配置 |
| `uv.lock` | 应用项目通常提交 | 保存依赖锁定结果 |

`.env` 本身并不是加密的秘密存储方式，也不能代替正式的密钥管理系统。

### 13.5 TOML、YAML 与 JSON 配置文件

除了环境变量，应用还可以通过结构化配置文件管理复杂参数。

例如，TOML 配置：

```toml
[model]
name = "example-model"
temperature = 0.2
timeout = 30

[rag]
top_k = 5
chunk_size = 512
chunk_overlap = 64
```

Python 3.11 及以上版本可以使用标准库 `tomllib` 读取 TOML：

```python
import tomllib
from pathlib import Path

config_path = Path("config.toml")

with config_path.open("rb") as file:
    config = tomllib.load(file)

print(config["model"]["name"])
```

`tomllib` 支持读取 TOML，但不提供 TOML 写入能力。

常见配置格式对比：

| 特性 | TOML | YAML | JSON |
|---|---|---|---|
| 支持注释 | 是 | 是 | 标准 JSON 不支持 |
| 人工编辑友好性 | 高 | 高 | 一般 |
| 嵌套结构表达 | 支持 | 支持 | 支持 |
| Python 标准库读取 | 3.11+ 支持 | 不支持 | 支持 |
| 典型用途 | 工程配置、应用参数 | 部署、工作流、复杂配置 | 数据交换、程序生成配置 |

普通 AI 应用可以使用 TOML 管理结构化的非敏感配置，使用环境变量管理因环境而变化的参数和访问凭据。

### 13.6 配置来源与优先级

应用可能同时具有多个配置来源。为了避免不确定性，需要建立明确的配置覆盖规则。

例如，可以约定以下优先级：

![图 14　一种应用配置优先级设计](assets/05-python-engineering/14-config-priority.svg)

*图 14　一种应用配置优先级设计，高优先级覆盖低优先级。*

例如，默认模型超时时间为 30 秒，配置文件指定为 45 秒，环境变量指定为 60 秒，而命令行显式指定为 90 秒，那么最终采用的超时时间应为 90 秒。

这只是推荐的配置设计方案，不是 Python 自动提供的统一规则。不同框架和配置工具具有自己的加载顺序。

### 13.7 集中式配置对象

不推荐在各个业务模块中分别读取环境变量：

```python
# module_a.py
timeout = os.getenv("MODEL_TIMEOUT")

# module_b.py
timeout = os.getenv("MODEL_TIMEOUT", "30")
```

这样可能导致不同模块对同一个配置采用不同的默认值和类型转换规则。

一种更好的方式是集中定义配置对象：

```python
import math
import os
from dataclasses import dataclass, field


@dataclass(frozen=True)
class Settings:
    model_name: str
    timeout: float
    api_key: str = field(repr=False)

    @classmethod
    def from_env(cls) -> "Settings":
        timeout = float(
            os.getenv("MODEL_TIMEOUT", "30")
        )

        if not math.isfinite(timeout) or timeout <= 0:
            raise ValueError(
                "MODEL_TIMEOUT must be positive and finite"
            )

        api_key = os.environ["MODEL_API_KEY"]

        if not api_key.strip():
            raise ValueError(
                "MODEL_API_KEY must not be empty"
            )

        return cls(
            model_name=os.getenv(
                "MODEL_NAME",
                "example-model",
            ),
            timeout=timeout,
            api_key=api_key,
        )
```

在应用启动时：

```python
settings = Settings.from_env()
```

业务模块通过参数接收配置对象：

```python
def analyze_document(
    document: str,
    settings: Settings,
) -> None:
    print(settings.model_name)
```

这种方式具有以下工程价值：

- 统一配置字段和默认值；
- 统一类型转换与配置验证；
- 减少业务模块对全局环境变量的直接依赖；
- 允许不同调用场景传入不同配置对象；
- 在应用启动时尽早发现必需配置缺失。

示例中的 `repr=False` 可以避免数据类自动生成的 `repr()` 直接显示密钥字段，但不提供加密，也不能防止其他序列化方式泄露密钥。

对于 FastAPI 应用，可以进一步使用 `pydantic-settings` 建立配置模型，相关运行时验证机制归 BE-02《Pydantic 与数据验证》。

## 14. 文件路径与资源管理

### 14.1 当前工作目录与源码目录

Python 工程中非常常见的一类错误是将当前工作目录与源码文件所在目录混为一谈。

```python
from pathlib import Path

print(Path.cwd())
print(Path(__file__).resolve().parent)
```

| 表达式 | 含义 |
|---|---|
| `Path.cwd()` | 当前进程的工作目录 |
| `Path(__file__).resolve()` | 当前普通文件模块对应的源码路径 |
| `Path(__file__).resolve().parent` | 当前普通文件模块所在目录 |

例如：

```python
Path("config.toml")
```

这里的相对路径通常以进程当前工作目录为基准，而不是以 Python 源文件所在目录为基准。

如果从不同目录启动应用，相对路径所指向的文件就可能发生变化。

在 Notebook、交互式解释器或某些特殊加载环境中，`__file__` 也可能不存在或不对应普通文件系统路径。

### 14.2 路径配置的工程原则

对于普通的外部配置、数据和模型权重，建议由程序入口明确提供路径，而不是在业务模块中隐式推导项目根目录。

```python
from pathlib import Path


def read_document(path: Path) -> str:
    return path.read_text(encoding="utf-8")
```

这种接口不强制绑定具体的数据存储位置，使得调用者能够明确决定使用哪个文件。

对于应用自身的资源文件，可以采用更加合适的包资源访问机制。

### 14.3 Python 包资源

AI 应用除了 Python 源码，还可能包含一些随应用分发的资源：

```text
prompts/
templates/
schemas/
default.toml
```

例如，提示词模板可能需要与软件包一起安装。

Python 标准库的 `importlib.resources` 可以用于访问包内资源。

```python
from importlib.resources import files

resource = (
    files("industrial_ai")
    .joinpath("resources")
    .joinpath("default.toml")
)

text = resource.read_text(
    encoding="utf-8"
)
```

与直接拼接源码路径相比，这种方式更符合 Python 包资源的访问语义。

但是，构建系统还必须正确配置并包含这些资源。例如 setuptools 项目可以根据实际文件结构配置：

```toml
[tool.setuptools.package-data]
industrial_ai = ["resources/*.toml"]
```

如果资源没有被包含在最终分发文件中，采用正确的资源读取 API 也无法解决文件缺失问题。

参考：[Python importlib.resources](https://docs.python.org/3.14/library/importlib.resources.html)。

### 14.4 源码、数据和生成产物的分离

对于 AI 应用，应当区分：

| 文件类型 | 推荐管理方式 |
|---|---|
| Python 源码 | Git 版本控制 |
| 小型非敏感配置 | Git 版本控制 |
| 提示词和模板 | 根据性质纳入源码或包资源管理 |
| 大型模型权重 | 模型仓库或专门的制品存储 |
| 大规模训练数据 | 专门的数据存储系统 |
| 运行日志 | 日志目录或日志系统 |
| 临时计算结果 | 临时目录 |
| 构建产物 | 构建及发布流程管理 |
| 密钥和访问凭据 | 环境配置或秘密管理服务 |

避免将大量模型权重、数据库文件、缓存和运行产物混入普通源码仓库。

Git 文件管理及大型文件相关知识参见 [CS-07《Git 与版本控制》](../01-foundations/07-git.md)。

## 15. Python 代码规范与可维护性

### 15.1 PEP 8 代码规范

PEP 8 是 Python 生态中广泛使用的代码风格指导规范，涉及缩进、命名、导入顺序、空格、换行和代码组织。

代码规范的主要目的不是限制开发者的个人风格，而是降低团队成员阅读和维护代码时的认知成本。

常见命名约定：

| 对象 | 命名方式 | 示例 |
|---|---|---|
| 模块 | 小写，可使用下划线 | `model_client.py` |
| 包 | 简短小写名称 | `industrial_ai` |
| 函数 | snake_case | `load_document()` |
| 变量 | snake_case | `model_name` |
| 类 | CapWords / PascalCase | `DocumentParser` |
| 常量 | 大写下划线 | `DEFAULT_TIMEOUT` |
| 非公共成员 | 单下划线前缀 | `_cache` |
| 特殊方法 | 双下划线包围 | `__init__()` |

PEP 8 推荐普通 Python 代码使用四个空格缩进，并建议按照统一方式组织代码。团队也可以根据实际需要采用统一的其他行宽等设置。

例如，Ruff 和 Black 常见的默认行宽为 88，而 PEP 8 的传统推荐值为 79。团队内部的一致性比机械地遵循某个数字更加重要。

### 15.2 导入顺序

Python 代码一般按照以下顺序组织导入：

```python
# 标准库
import os
from pathlib import Path

# 第三方库
import httpx

# 当前项目
from industrial_ai.config import Settings
```

这种方式有助于快速判断一个模块依赖哪些基础设施、外部库和内部组件。

### 15.3 命名与职责表达

不推荐：

```python
def f(a, b):
    return a * b
```

如果它实际用于计算生产设备的运行成本，更合理的命名可以是：

```python
def calculate_operating_cost(
    operating_hours: float,
    hourly_cost: float,
) -> float:
    return operating_hours * hourly_cost
```

有语义的命名可以使代码自身表达业务含义，减少维护者必须依赖外部说明才能理解代码的情况。

### 15.4 注释与文档字符串

注释（Comment）主要解释代码背后的设计原因、约束及容易被误解的行为。

文档字符串（Docstring）则用于描述模块、类或函数对外提供的能力。

```python
def calculate_similarity(
    score: float,
    threshold: float,
) -> bool:
    """判断相似度分数是否达到指定阈值。"""
    return score >= threshold
```

对于更复杂的接口，可以补充参数、返回值、异常和使用约束。

```python
def parse_document(path: str) -> str:
    """读取文档并返回解析后的文本。

    Args:
        path: 文档文件路径。

    Returns:
        解析后的文本内容。

    Raises:
        FileNotFoundError: 文件不存在。
    """
```

这是文档字符串格式的示意，其中函数实现被省略。

PEP 257 给出了文档字符串的基本约定。团队还可以选择 Google Style、NumPy Style 或其他统一格式。

## 16. Python 代码质量工具

### 16.1 Formatter、Linter 与 Type Checker

代码质量工具通常可以分为以下几个类别。

| 工具类型 | 核心职责 | 典型工具 |
|---|---|---|
| Formatter | 统一代码排版格式 | Ruff Formatter、Black |
| Linter | 检查代码问题及规范 | Ruff、Flake8、Pylint |
| Import Sorter | 整理导入顺序 | Ruff、isort |
| Type Checker | 静态类型检查 | mypy、Pyright |
| Testing Framework | 执行测试验证行为 | pytest、unittest |
| Security Scanner | 检查部分安全风险 | Bandit、pip-audit |

这些工具解决不同层次的问题，不能相互完全替代。

例如：

```python
def add(a:int,b:int)->int:return a+b
```

Formatter 可以将它调整为：

```python
def add(a: int, b: int) -> int:
    return a + b
```

但下面的代码即使格式完全正确，也可能存在逻辑错误：

```python
def add(a: int, b: int) -> int:
    return a - b
```

格式化工具无法知道函数的实际业务要求。

同样，静态类型检查器可能认为上面的减法实现满足类型契约，因为两个整数相减仍返回整数。此时需要测试才能验证行为是否正确。

### 16.2 Ruff

Ruff 是 Python 生态中的代码检查与格式化工具，可以在同一工具中提供大量 Linter 规则以及 Formatter 能力。

安装为开发依赖：

```bash
uv add --dev ruff
```

检查代码：

```bash
uv run ruff check .
```

尝试自动修复可以安全修复的问题：

```bash
uv run ruff check --fix .
```

格式化代码：

```bash
uv run ruff format .
```

只检查格式是否符合配置，而不修改文件：

```bash
uv run ruff format --check .
```

Ruff 的代码检查和代码格式化是两项独立功能。运行 `ruff format` 并不意味着所有 Lint 问题都已经修复。

### 16.3 Ruff 项目配置

Ruff 可以使用 `pyproject.toml`、`ruff.toml` 或 `.ruff.toml` 管理配置。

例如：

```toml
[tool.ruff]
line-length = 88
target-version = "py311"

[tool.ruff.lint]
select = [
    "E4",
    "E7",
    "E9",
    "F",
    "I",
    "B",
    "UP",
]

[tool.ruff.format]
quote-style = "double"
indent-style = "space"
```

常见规则来源：

| 规则前缀 | 对应检查类别 |
|---|---|
| `E` | pycodestyle 错误 |
| `W` | pycodestyle 警告 |
| `F` | Pyflakes |
| `I` | isort 导入整理 |
| `B` | flake8-bugbear |
| `UP` | pyupgrade |

`target-version = "py311"` 表示以 Python 3.11 为目标语法版本进行相关判断。它应该与项目声明支持的最低 Python 版本协调，避免自动修复引入项目目标环境无法运行的语法。

实际项目不宜在没有评估的情况下直接启用所有检查规则。部分规则之间存在取舍，应结合团队要求进行选择。

参考：[Ruff 官方配置文档](https://docs.astral.sh/ruff/configuration/)。

### 16.4 mypy 静态类型检查

Python 支持类型注解，但解释器通常不会自动根据普通类型注解限制函数的实际输入。

例如：

```python
def square(value: int) -> int:
    return value * value


square("5")
```

静态类型检查器能够根据声明的类型契约发现这个调用存在问题。

mypy 是常见的 Python 静态类型检查器之一。

安装：

```bash
uv add --dev mypy
```

检查源码：

```bash
uv run mypy src/
```

项目配置：

```toml
[tool.mypy]
python_version = "3.11"
check_untyped_defs = true
warn_return_any = true
warn_unused_ignores = true
```

对于已经建立完整类型约束的新项目，还可以评估采用严格模式：

```toml
[tool.mypy]
python_version = "3.11"
strict = true
```

严格模式涉及一组更严格的检查选项，具体集合可能随 mypy 版本变化。对于已有大量无注解科研代码的项目，可以先逐步补充核心接口的类型注解，再提高检查严格程度。

### 16.5 第三方库类型信息

静态类型检查不仅依赖项目自己的类型注解，也需要理解第三方库的类型信息。

第三方库的类型信息可能来自：

| 来源 | 说明 |
|---|---|
| 内联类型注解 | 直接写在第三方库源码中 |
| `.pyi` 文件 | 类型存根（Stub） |
| 独立存根包 | 例如某些 `types-*` 软件包 |
| `py.typed` | 声明发行包提供可供检查器使用的类型信息 |
| 检查器自带信息 | 标准库等类型定义 |

某个第三方库能够在 Python 中正常运行，但仍可能缺少完整的静态类型信息。

此时不能简单地把所有类型错误都使用 `# type: ignore` 忽略。应该判断问题究竟来自真实的类型不匹配、缺失的存根，还是检查器对动态语言机制的理解限制。

关于 Python 类型系统、泛型、Protocol 和类型收窄等内容，参见 [PY-02《对象模型与类型系统》](../04-backend/02-objects-and-typing.md)。

### 16.6 Ruff、mypy、pytest 的关系

![图 15　代码规范、类型检查与动态测试之间的关系](assets/05-python-engineering/15-quality-tools.svg)

*图 15　代码规范、类型检查与动态测试之间的关系。*

对于 AI 应用开发，三者需要相互配合。进一步地，普通软件测试通过也不能证明 RAG 检索正确或 Agent 任务执行可靠，这些问题还需要专门的 AI 评测机制。

pytest 的完整测试方法归 EN-01《软件测试与质量保障》。

## 17. Python 工程的版本控制与质量门禁

### 17.1 哪些文件应该提交到 Git

一个 Python 应用通常应提交源码、工程配置、依赖锁文件、文档和必要的测试代码，而不应提交可重新生成的虚拟环境、缓存和构建产物。

| 文件或目录 | 通常是否提交 |
|---|---|
| `src/` | 是 |
| `tests/` | 是 |
| `README.md` | 是 |
| `pyproject.toml` | 是 |
| `uv.lock` | 应用项目通常是 |
| `.python-version` | 项目统一版本时建议提交 |
| `.env.example` | 是 |
| `.env` | 否 |
| `.venv/` | 否 |
| `__pycache__/` | 否 |
| `.ruff_cache/` | 否 |
| `.mypy_cache/` | 否 |
| `.pytest_cache/` | 否 |
| `dist/` | 通常否 |
| `build/` | 通常否 |
| `*.egg-info/` | 通常否 |

一个 Python 项目的 `.gitignore` 可以包含：

```gitignore
# Python virtual environment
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

需要注意，`.gitignore` 不能自动移除已经被 Git 跟踪的文件，也不能消除已经提交到历史版本中的敏感信息。

### 17.2 质量门禁

质量门禁（Quality Gate）是项目在进入下一阶段之前必须满足的一组质量条件。

例如，在代码合并前要求：

```bash
uv lock --check

uv run --locked ruff format --check .
uv run --locked ruff check .
uv run --locked mypy src/
uv run --locked pytest
```

这些检查分别对应依赖一致性、代码格式、静态规则、类型契约和自动化测试。

质量门禁的主要价值是将一些原本依赖人工判断和记忆的检查转化为明确、可重复执行的规则。

### 17.3 pre-commit

pre-commit 是常见的 Git Hook 管理工具，可以在提交代码前自动执行部分质量检查。

例如，在提交前执行代码格式化、Lint 检查、文件格式检查和敏感信息扫描。

不过，本地 Git Hook 可能没有安装，也可能被开发者跳过，因此不能将它视为唯一的质量保障。团队一般还需要在远程 CI 流程中进行独立检查。

完整的自动化流水线和 GitHub Actions 机制将在 EN-07《CI/CD 与 GitHub Actions》中介绍。

## 18. Python 工程化常见问题与故障排查

### 18.1 为什么安装了库却无法导入

典型错误：

```text
ModuleNotFoundError: No module named 'httpx'
```

首先检查当前解释器：

```bash
python -c "import sys; print(sys.executable)"
```

再检查软件包是否安装在该解释器对应的环境中：

```bash
python -m pip show httpx
```

如果使用 uv 项目，也可以通过项目环境执行检查：

```bash
uv run python -c "import httpx; print(httpx.__file__)"
```

常见原因包括解释器选择错误、虚拟环境不一致、发行包名称和导入名称不同、依赖尚未同步，以及本地模块搜索路径配置不正确。

### 18.2 为什么不同机器运行结果不同

可能原因并不只有 Python 软件包版本。

应当从解释器版本、锁文件、操作系统、系统库、GPU 环境、应用配置、模型文件和外部服务等多个层次进行检查。

对于使用 uv 的项目，可以先确认：

```bash
uv lock --check
uv sync --locked
```

这些命令有助于排除项目 Python 依赖层面的不一致，但不能自动保证操作系统、GPU 和外部 AI 服务完全相同。

### 18.3 externally-managed-environment 错误

部分 Linux 系统会将系统 Python 环境标记为由外部包管理器管理，以避免 pip 修改系统软件所依赖的 Python 包。

遇到以下错误：

```text
error: externally-managed-environment
```

通常应该创建项目自己的虚拟环境，或者通过 uv 等工具建立隔离的项目环境，而不是强制绕过系统保护机制。

该机制与 PEP 668 及 Python 包装生态中的 Externally Managed Environments 规范有关。

### 18.4 安装成功不代表依赖兼容

软件包安装完成后，可以通过：

```bash
python -m pip check
```

检查已安装发行包所声明的依赖关系是否满足。

但是，这个命令只能检查依赖元数据中的约束，不能验证软件包的全部 API 行为、模型执行结果、操作系统兼容性或实际业务逻辑。

例如，某个库没有正确声明其依赖的版本上限，即使 `pip check` 通过，运行时仍可能因为 API 变化而失败。

### 18.5 常见问题速查

| 问题 | 常见原因 | 排查方向 |
|---|---|---|
| `ModuleNotFoundError` | 环境错误或模块未安装 | `sys.executable`、依赖状态 |
| `ImportError` | 循环导入、接口变化 | 模块依赖、错误堆栈 |
| Relative import 错误 | 直接执行包内文件 | 使用正确模块入口 |
| `ResolutionImpossible` | 依赖约束不兼容 | 检查直接与传递依赖 |
| 安装时编译失败 | 缺少兼容 Wheel 或构建环境 | Python、系统库与构建工具 |
| 配置文件找不到 | 工作目录不同 | `Path.cwd()`、显式路径 |
| `.env` 不生效 | 未加载或加载顺序不同 | 配置加载入口 |
| 修改源码后不生效 | 使用了普通安装的旧版本 | 实际导入路径、安装方式 |
| 编辑器提示类型错误但运行正常 | 静态契约与动态行为不同 | 类型注解、存根 |
| `uv.lock` 不一致 | 依赖声明发生变化 | `uv lock --check` |
| 本地正常而服务器异常 | 系统环境或外部配置不同 | 分层检查运行环境 |

故障排查应当首先定位问题属于哪一个层次，而不是无目的地重新安装所有软件包。

## 19. AI 全栈开发的推荐 Python 工程体系

综合前面的知识，对于普通 AI 后端、RAG 和 Agent 应用，可以采用以下工程技术组合。

| 工程领域 | 推荐技术 |
|---|---|
| Python 运行时 | Python 3.x |
| 项目与依赖管理 | uv |
| 虚拟环境 | venv / .venv |
| 项目配置标准 | pyproject.toml |
| 依赖锁定 | uv.lock |
| 源码组织 | Src Layout |
| 构建后端 | setuptools / Hatchling |
| 运行时配置 | 环境变量 + TOML |
| 代码格式化与检查 | Ruff |
| 静态类型检查 | mypy / Pyright |
| 自动化测试 | pytest |
| 版本管理 | Git |

其中，uv、Src Layout、Ruff 和 mypy 是本篇给出的推荐选型，并非 Python 工程的强制要求。如果目标企业已有成熟的 Poetry、Conda 或其他工具链，应优先理解和遵循团队的工程规范。

### 19.1 项目生命周期

![图 16　Python 项目从环境定义到软件交付的生命周期](assets/05-python-engineering/16-project-lifecycle.svg)

*图 16　Python 项目从环境定义到软件交付的生命周期。*

这个生命周期的核心思想是通过显式声明、依赖锁定、标准安装、独立配置和自动化检查，减少项目对开发者个人机器及隐式操作的依赖。

## 20. 知识自检

以下问题用于检查是否真正理解 Python 工程化的核心机制，而不只是记住工具命令。

### 运行环境与依赖

- [ ] Python 解释器、标准库与 site-packages 有什么关系？
- [ ] venv 如何实现第三方依赖隔离？为什么激活不是必需操作？
- [ ] venv、Conda 和 Docker 分别解决什么问题？
- [ ] 直接依赖与传递依赖有什么区别？
- [ ] 依赖声明、Lockfile 和虚拟环境分别承担什么职责？
- [ ] 为什么 pip freeze 不能完全代替依赖锁定机制？
- [ ] 如何分析第三方库的依赖版本冲突？

### 项目标准与构建

- [ ] pyproject.toml 的主要配置表分别有什么作用？
- [ ] 运行时依赖、开发依赖、构建依赖和可选依赖有什么区别？
- [ ] Wheel 与 sdist 有什么区别？
- [ ] 构建前端与构建后端为什么需要分离？
- [ ] 普通安装与可编辑安装有什么区别？
- [ ] uv add、uv lock、uv sync 和 uv run 分别做什么？

### 代码组织与导入

- [ ] Flat Layout 与 Src Layout 的区别是什么？
- [ ] Python 如何找到需要导入的模块？
- [ ] sys.modules 和 sys.path 有什么区别？
- [ ] 直接执行 Python 文件与 python -m 有什么区别？
- [ ] 为什么循环导入可能导致模块初始化失败？
- [ ] 如何建立稳定的 Python 程序入口？

### 配置与质量保障

- [ ] 如何实现配置与业务代码分离？
- [ ] 环境变量与 .env 文件有什么区别？
- [ ] 如何设计配置来源的覆盖优先级？
- [ ] 当前工作目录与源码文件目录有什么区别？
- [ ] Formatter、Linter、Type Checker 与测试有什么区别？
- [ ] 如何排查安装了第三方库却无法导入的问题？
- [ ] Python 项目中哪些文件应该提交 Git，哪些不应该？

## 21. 本篇教程知识体系

![图 17　Python 项目工程化核心知识体系](assets/05-python-engineering/17-knowledge-map.svg)

*图 17　Python 项目工程化核心知识体系。*

Python 工程化是连接 Python 语言知识与实际 AI 应用开发的重要环节。其核心目标不是熟练使用某个包管理工具，而是理解如何建立一个**环境可复现、依赖可管理、结构可维护、配置可分离、质量可检查的软件工程**。

在掌握这些知识后，可以进一步学习 Pydantic、FastAPI、数据库访问、RAG、Agent 和应用部署，而不必在每次开发新应用时重新解决基础工程问题。

## 参考资料

本文的代码与命令属于教学示例，未逐一执行验证。示例版本范围不代表经测试的兼容矩阵。

### Python 官方文档

| 参考资料 | 主要内容 |
|---|---|
| [venv — Creation of virtual environments](https://docs.python.org/3.14/library/venv.html) | 虚拟环境原理 |
| [The import system](https://docs.python.org/3.14/reference/import.html) | 模块导入系统 |
| [The initialization of sys.path](https://docs.python.org/3.14/library/sys_path_init.html) | 模块搜索路径 |
| [argparse](https://docs.python.org/3.14/library/argparse.html) | 命令行参数 |
| [os](https://docs.python.org/3.14/library/os.html) | 环境变量及操作系统接口 |
| [tomllib](https://docs.python.org/3.14/library/tomllib.html) | TOML 配置读取 |
| [importlib.resources](https://docs.python.org/3.14/library/importlib.resources.html) | 包资源管理 |
| [PEP 8](https://peps.python.org/pep-0008/) | Python 代码规范 |
| [PEP 257](https://peps.python.org/pep-0257/) | 文档字符串规范 |

### Python 包装规范

| 参考资料 | 主要内容 |
|---|---|
| [Python Packaging User Guide](https://packaging.python.org/) | Python 包装生态 |
| [Writing your pyproject.toml](https://packaging.python.org/en/latest/guides/writing-pyproject-toml/) | 项目配置 |
| [Version Specifiers](https://packaging.python.org/en/latest/specifications/version-specifiers/) | 版本约束 |
| [Dependency Groups](https://packaging.python.org/en/latest/specifications/dependency-groups/) | 依赖组 |
| [pylock.toml Specification](https://packaging.python.org/en/latest/specifications/pylock-toml/) | 标准锁文件 |
| [Package Formats](https://packaging.python.org/en/latest/discussions/package-formats/) | 分发文件格式 |
| [Entry Points](https://packaging.python.org/en/latest/specifications/entry-points/) | 程序入口 |
| [Src Layout vs Flat Layout](https://packaging.python.org/en/latest/discussions/src-layout-vs-flat-layout/) | 项目源码结构 |
| [Externally Managed Environments](https://packaging.python.org/en/latest/specifications/externally-managed-environments/) | 系统 Python 环境保护 |
| [pip Dependency Resolution](https://pip.pypa.io/en/stable/topics/dependency-resolution/) | 依赖解析 |
| [pip Repeatable Installs](https://pip.pypa.io/en/stable/topics/repeatable-installs/) | 可复现安装 |
| [pip Local Project Installs](https://pip.pypa.io/en/stable/topics/local-project-installs/) | 本地项目安装 |

### 工程工具官方文档

| 参考资料 | 主要内容 |
|---|---|
| [uv Documentation](https://docs.astral.sh/uv/) | Python 项目管理 |
| [uv Locking and Syncing](https://docs.astral.sh/uv/concepts/projects/sync/) | 依赖锁定和同步 |
| [uv Managing Dependencies](https://docs.astral.sh/uv/concepts/projects/dependencies/) | 项目依赖管理 |
| [Ruff Documentation](https://docs.astral.sh/ruff/) | 代码规范检查与格式化 |
| [Ruff Configuration](https://docs.astral.sh/ruff/configuration/) | Ruff 项目配置 |
| [mypy Configuration](https://mypy.readthedocs.io/en/stable/config_file.html) | 静态类型检查配置 |
| [python-dotenv](https://bbc2.github.io/python-dotenv/) | 环境变量配置加载 |
