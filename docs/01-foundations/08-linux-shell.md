---
read_date: null
is_read: false
mastery: null
---

# Linux 与 Shell

- **教程 ID：** CS-08
- **所属模块：** 计算机与开发基础
- **学习优先级：** P0
- **前置知识：** [CS-02《操作系统原理》](02-operating-systems.md)、[CS-03《计算机网络》](03-computer-networks.md)
- **适用环境：** GNU/Linux、Bash
- **最后更新日期：** 2026-12-03

## 1. Linux 与 Shell 概述

### 1.1 什么是 Linux

严格来说，Linux 是一个操作系统内核，负责进程管理、内存管理、文件系统、设备驱动和网络通信等工作。

通常所说的 Linux 操作系统，是由 Linux 内核、系统工具、运行库、软件包管理器和应用程序共同组成的完整操作系统环境。

![图 1　Linux 操作系统的组成（简化）。](assets/08-linux-shell/01-linux-architecture.svg)

*图 1　Linux 操作系统的组成（简化）。*

常见的 Linux 发行版包括 Ubuntu、Debian、Red Hat Enterprise Linux、Rocky Linux 和 Arch Linux。它们使用 Linux 内核，但在软件管理、默认配置及系统工具等方面存在差异。

对于 AI 全栈开发，优先掌握 Ubuntu 或 Debian 环境即可。

Linux 在软件开发领域的重要性主要体现在：服务器、容器、数据库、大模型推理服务以及大量云计算基础设施都广泛使用 Linux 作为运行环境。

### 1.2 Terminal、CLI、Shell 与 Bash

| 概念 | 含义 |
|---|---|
| Terminal（终端） | 提供文本输入和输出的交互环境 |
| CLI（命令行界面） | 通过输入文本命令操作程序的方式 |
| Shell | 负责解释和执行命令的程序 |
| Bash | 一种广泛使用的 Shell |
| Shell Script | 使用 Shell 语言编写的脚本 |

例如，在 VS Code 的终端中输入：

```bash
ls -l
```

其执行过程可以简化为：

![图 2　命令行操作的执行关系。](assets/08-linux-shell/02-command-execution.svg)

*图 2　命令行操作的执行关系。*

Shell 本质上是一种命令解释器，也是一种能够编写程序的脚本语言。它既可以执行单条命令，也可以通过变量、条件判断、循环和函数组织复杂的自动化任务。

常见的 Shell 包括 Bash、Zsh、Dash 和 Fish。本篇以 Bash 为主。

## 2. Linux 文件系统

### 2.1 目录结构

Linux 使用以 `/` 为根目录的统一树形文件系统。不同的磁盘和文件系统可以挂载到这棵目录树中的不同位置。

开发人员需要了解以下常用目录。

| 目录 | 主要用途 |
|---|---|
| `/` | 根目录 |
| `/home` | 普通用户的主目录 |
| `/root` | root 用户的主目录 |
| `/etc` | 系统及软件配置文件 |
| `/usr/bin` | 常用系统程序 |
| `/usr/local/bin` | 本地安装的程序 |
| `/var/log` | 系统和应用日志 |
| `/tmp` | 临时文件 |
| `/dev` | 设备文件 |
| `/proc` | 进程与内核运行信息 |
| `/mnt` | 常见的文件系统挂载位置 |
| `/opt` | 附加软件 |

Linux 具有“一切皆文件”的设计思想，即许多设备、通信通道和系统资源都可以通过统一的文件或文件描述符接口进行访问，但它们并不都是普通磁盘文件。

### 2.2 绝对路径与相对路径

绝对路径从根目录开始，而相对路径以进程的当前工作目录为起点。

```text
/home/developer/ai-app/main.py    # 绝对路径
./main.py                       # 相对路径
../config.json                  # 上一级目录中的文件
~/ai-app                        # 用户主目录下的项目
```

这里需要重点理解当前工作目录（Current Working Directory，CWD）。

例如：

```bash
cd /home/developer
python ai-app/main.py
```

虽然 Python 脚本位于 `ai-app` 目录中，但程序的当前工作目录通常仍然是 `/home/developer`。因此，程序读取相对路径时，并不是自动以源代码所在目录为起点。

这是开发过程中出现配置文件找不到、数据集路径错误等问题的常见原因。

### 2.3 常用文件操作命令

| 命令 | 用途 |
|---|---|
| `pwd` | 查看当前工作目录 |
| `cd` | 切换目录 |
| `ls -lah` | 查看目录内容及详细信息 |
| `mkdir` | 创建目录 |
| `touch` | 创建空文件或更新时间戳 |
| `cp` | 复制文件 |
| `mv` | 移动或重命名文件 |
| `rm` | 删除文件 |
| `cat` | 查看文件内容 |
| `less` | 分页查看文件 |
| `tail -f` | 持续查看新增文件内容 |
| `find` | 查找文件和目录 |
| `grep` | 搜索文本内容 |

其中，开发过程中最值得掌握的是文件搜索、代码搜索与日志查看。

```bash
# 查找项目中的 Python 文件
find . -name "*.py"

# 搜索日志中的错误信息
grep "ERROR" app.log

# 持续查看服务日志
tail -f app.log
```

Linux 文件系统通常区分大小写，以 `.` 开头的文件通常被视为隐藏文件，例如 `.git`、`.env` 和 `.venv`。隐藏文件只是显示上的约定，并不意味着具有额外的安全保护。

另外，`rm` 通常不会将文件放入回收站，应谨慎使用递归删除命令。

## 3. 用户与文件权限

### 3.1 Linux 权限模型

Linux 是多用户操作系统，通过用户（User）、用户组（Group）和文件权限控制资源访问。

每个文件具有三个基本权限主体：所有者、所属用户组和其他用户。每个主体可以具有读取、写入和执行三种权限。

| 权限 | 符号 | 数值 | 文件中的含义 | 目录中的含义 |
|---|---|---:|---|---|
| 读取 | `r` | 4 | 读取内容 | 列出目录项 |
| 写入 | `w` | 2 | 修改内容 | 修改目录项 |
| 执行 | `x` | 1 | 执行文件 | 搜索、穿越目录 |

例如，通过 `ls -l` 可以看到如下文件权限：

![图 3　文件权限的字符表示与数值表示。](assets/08-linux-shell/03-file-permissions.svg)

*图 3　文件权限的字符表示与数值表示。*

常见的权限设置如下。

| 数值 | 权限 | 典型用途 |
|---|---|---|
| `600` | `rw-------` | 私钥、敏感配置文件 |
| `644` | `rw-r--r--` | 普通文件 |
| `700` | `rwx------` | 私有目录 |
| `755` | `rwxr-xr-x` | 可执行程序、普通目录 |
| `777` | `rwxrwxrwx` | 所有人拥有全部基本权限 |

### 3.2 chmod、chown 与 sudo

Linux 中最常用的权限管理命令包括：

```bash
# 增加脚本所有者的执行权限
chmod u+x run.sh

# 设置私密配置文件权限
chmod 600 .env

# 修改文件所有者和所属组
sudo chown developer:dev config.json
```

`chmod` 用于修改访问权限，`chown` 用于修改文件所有权，`sudo` 则允许用户按照授权规则以其他用户的身份执行命令。

在开发过程中，应遵循**最小权限原则（Principle of Least Privilege）**，使程序只拥有完成任务所需要的权限。

例如，普通后端服务通常不需要以 root 身份运行。当出现 `Permission denied` 时，应检查文件所有者、文件权限和目录权限，而不是直接使用 `chmod 777`。

## 4. Shell 命令执行机制

### 4.1 Shell 如何执行命令

Shell 接收到命令后，会进行语法解析、变量展开、命令查找和输入输出设置，然后执行相应的程序。

Shell 命令主要包括：

| 类型 | 示例 |
|---|---|
| 内建命令 | `cd`、`export`、`exit` |
| 外部程序 | `ls`、`grep`、`curl` |
| Shell 函数 | 用户自定义函数 |
| 别名 | `alias ll='ls -lh'` |

例如，`cd` 是 Shell 内建命令，因为它需要修改当前 Shell 自身的工作目录。如果由一个独立的子进程执行，则无法直接改变父 Shell 的工作目录。

### 4.2 PATH 与命令查找

PATH 是用于查找外部命令的环境变量，其中保存了一系列以冒号分隔的目录。

假设 PATH 为：

```text
/usr/local/bin:/usr/bin:/bin
```

当输入 `python` 时，如果不存在优先匹配的 Shell 函数或内建命令，Shell 通常会根据 PATH 的顺序查找对应的可执行程序。

```bash
echo "$PATH"

command -v python
```

其中，`command -v` 可以帮助判断当前 Shell 实际解析到了哪个命令。

这在 Python 多版本管理和虚拟环境中尤其重要。例如，激活 Python 虚拟环境时，通常会将虚拟环境的程序目录放在 PATH 前面，使 Shell 优先使用该环境中的 Python。

### 4.3 变量、引号与通配符

Shell 支持变量定义和变量展开：

```bash
name="AI Developer"

echo "$name"
echo '$name'
```

双引号允许变量展开，单引号通常保留字面内容。未加引号的变量展开还可能发生单词分割和文件名展开。

因此，在处理包含空格的路径时，应该使用双引号。

```bash
path="data/training set.csv"
cat "$path"
```

Shell 还支持通配符匹配，例如 `*.py` 可以匹配当前目录下符合条件的 Python 文件名称。

需要注意，通配符与正则表达式是两种不同的模式匹配机制。前者常用于文件名匹配，后者常用于文本搜索和处理。

### 4.4 退出状态与命令组合

程序执行结束后会返回退出状态（Exit Status）。通常，`0` 表示成功，非零值表示失败或其他由程序定义的状态。

```bash
echo "$?"
```

Shell 可以利用退出状态组合多个命令。

| 操作符 | 含义 |
|---|---|
| `;` | 依次执行命令 |
| `&&` | 前一个命令成功才执行下一个 |
| `\|\|` | 前一个命令非零退出才执行下一个 |
| `&` | 异步执行命令 |

例如：

```bash
mkdir -p logs && python main.py
```

只有目录创建操作成功后，才会继续执行 Python 程序。

退出状态是 Shell 自动化的重要基础，因为脚本可以根据程序返回的状态决定是否继续执行、重试或终止任务。

## 5. 标准输入输出、重定向与管道

这是 Linux 命令行中最重要的概念之一。

### 5.1 标准输入输出

Linux 程序通常具有三个标准文件描述符。

| 文件描述符 | 名称 | 作用 |
|---:|---|---|
| 0 | stdin | 标准输入 |
| 1 | stdout | 标准输出 |
| 2 | stderr | 标准错误 |

![图 4　程序的标准输入输出接口。](assets/08-linux-shell/04-standard-streams.svg)

*图 4　程序的标准输入输出接口。*

这种设计使得程序不需要关心输入究竟来自键盘、文件还是其他程序，也不需要关心输出最终显示在终端还是写入文件。

在 AI 工具开发中，可以将结构化 JSON 结果输出到 stdout，将运行日志和错误信息输出到 stderr，从而避免日志干扰调用方解析结果。

### 5.2 重定向

重定向（Redirection）用于改变程序输入和输出的目标。

| 语法 | 含义 |
|---|---|
| `>` | 将标准输出写入文件，覆盖原内容 |
| `>>` | 将标准输出追加到文件 |
| `2>` | 将标准错误写入文件 |
| `2>&1` | 将标准错误指向标准输出当前的目标 |
| `<` | 从文件读取标准输入 |

例如：

```bash
python main.py > app.log 2>&1
```

该命令将程序的正常输出和错误信息同时写入日志文件。

重定向由 Shell 负责处理，因此不要求 Python 程序额外实现文件写入逻辑。

### 5.3 管道

管道（Pipe）使用 `|` 将一个程序的标准输出连接到另一个程序的标准输入。

例如：

```bash
grep "ERROR" app.log | wc -l
```

![图 5　利用管道组合多个程序。](assets/08-linux-shell/05-pipeline.svg)

*图 5　利用管道组合多个程序。*

管道体现了 Unix/Linux 的核心设计思想：让每个程序专注于完成一项任务，再通过标准接口将多个程序组合起来。

常见的组合工具包括：

| 工具 | 用途 |
|---|---|
| `grep` | 文本筛选 |
| `sort` | 排序 |
| `uniq` | 相邻内容去重与统计 |
| `wc` | 数量统计 |
| `awk` | 字段提取与文本处理 |
| `sed` | 文本替换 |
| `jq` | JSON 数据解析 |

对于复杂业务逻辑和数据处理，Python 通常更加合适。Shell 的主要优势在于连接和组织已有程序。

## 6. 环境变量与开发环境

### 6.1 什么是环境变量

环境变量（Environment Variable）是进程运行环境中的一组键值数据，常用于向应用程序传递配置信息。

例如：

```bash
export APP_ENV=development
export APP_PORT=8000
```

Python 程序可以通过以下方式读取：

```python
import os

env = os.getenv("APP_ENV")
port = os.getenv("APP_PORT")
```

Shell 中定义的普通变量并不会默认传递给外部程序，需要通过 `export` 将其导出。

![图 6　环境变量的进程继承关系。](assets/08-linux-shell/06-environment-inheritance.svg)

*图 6　环境变量的进程继承关系。*

环境变量具有几个重要特征：子进程通常继承父进程的环境变量，子进程无法通过普通环境变量修改反向改变父进程，不同终端会话的环境也可能不同。

因此，修改环境变量不会自动更新已经运行的后端服务。

### 6.2 开发中常见的环境变量

| 环境变量 | 用途 |
|---|---|
| `PATH` | 查找可执行程序 |
| `HOME` | 用户主目录 |
| `PYTHONPATH` | Python 额外的模块搜索路径 |
| `CUDA_VISIBLE_DEVICES` | 控制 CUDA 程序可见的 GPU |
| `HTTP_PROXY` / `HTTPS_PROXY` | 部分网络工具使用的代理配置 |
| `DATABASE_URL` | 应用约定的数据库连接配置 |
| `OPENAI_API_KEY` | 相关应用或 SDK 使用的 API 凭据 |

其中，后两项是应用程序约定使用的环境变量，并不是 Linux 系统预定义的变量。

### 6.3 source 与 Shell 配置文件

Shell 可以通过配置文件初始化运行环境，例如：

- `~/.bashrc`：常用于交互式非登录 Bash 的初始化。
- `~/.bash_profile`：常用于 Bash 登录环境的初始化。

修改 `.bashrc` 后，可以在当前 Bash 中重新加载：

```bash
source ~/.bashrc
```

`source` 与直接运行脚本的区别在于，`source` 在当前 Shell 中执行代码，因此能够直接修改当前 Shell 的变量、PATH 和工作目录。

例如，Python 虚拟环境的激活命令：

```bash
source .venv/bin/activate
```

其本质就是修改当前 Shell 的运行环境。

### 6.4 .env 文件

AI 全栈项目经常使用 `.env` 文件管理应用配置。

```dotenv
APP_ENV=development
APP_PORT=8000
DATABASE_URL=postgresql://localhost:5432/app
```

需要区分：`.env` 是配置文件，环境变量是进程运行时的数据。Linux 不会自动加载 `.env` 文件，通常需要应用程序或相关配置加载工具进行读取。

真实 API Key、数据库密码等敏感信息不应提交到 Git 仓库，也不应直接打印到日志中。

Python 虚拟环境、依赖管理和应用配置的完整机制将在 BE-03《Python 项目工程化》中介绍。

## 7. 进程管理与系统资源

### 7.1 进程查看

每个 Linux 进程具有进程标识符（PID）。开发人员可以根据 PID 查看进程状态、资源占用情况及其相关信息。

| 命令 | 用途 |
|---|---|
| `ps aux` | 查看进程信息 |
| `top` | 实时观察进程及系统资源 |
| `htop` | 更直观的交互式进程查看工具 |
| `pgrep` | 根据名称等条件查找进程 |
| `kill` | 向进程发送信号 |

例如：

```bash
pgrep -af uvicorn
```

可以查找命令行中包含 `uvicorn` 的进程。

### 7.2 进程信号与优雅关闭

`kill` 的本质是向进程发送信号，而不是直接销毁进程。

```bash
kill 1234
```

默认通常发送 `SIGTERM`，请求目标进程终止。

而：

```bash
kill -9 1234
```

发送 `SIGKILL`，强制终止目标进程。

| 对比项 | SIGTERM | SIGKILL |
|---|---|---|
| 程序能否捕获信号 | 能 | 不能 |
| 是否能够执行清理操作 | 可以 | 不可以 |
| 适用场景 | 正常终止 | 无法正常停止时 |

后端服务通常应该支持优雅关闭（Graceful Shutdown），即在收到终止请求后，停止接收新任务，处理或取消已有任务，释放数据库连接等资源，再退出程序。

因此，`kill -9` 不应作为停止服务的默认方式。

### 7.3 前台、后台与长期运行任务

直接运行 Python 程序时，它通常作为当前终端的前台任务运行。

```bash
python main.py
```

使用 `&` 可以在后台异步启动：

```bash
python main.py &
```

但是，后台运行不代表程序能够在关闭终端后始终继续运行。

| 方式 | 主要用途 |
|---|---|
| `&` | 后台执行任务 |
| `nohup` | 减少终端挂断对任务的影响 |
| `tmux` | 保留可重新连接的终端会话 |
| `systemd` | 管理系统服务及生命周期 |

例如，在远程服务器上运行临时计算任务，可以使用：

```bash
nohup python -u main.py > app.log 2>&1 &
```

对于科研计算、模型训练和长时间运行的实验，`tmux` 也非常有用。对于正式运行的后端服务，则通常采用专门的服务管理或容器运行机制。

### 7.4 系统资源监控

AI 应用经常涉及模型权重、向量索引、大量文档、并发请求以及 GPU 计算，因此需要关注系统资源使用情况。

| 命令 | 主要用途 |
|---|---|
| `top` | 查看 CPU 和进程资源占用 |
| `free -h` | 查看内存使用情况 |
| `df -h` | 查看文件系统剩余空间 |
| `du -sh` | 查看指定目录占用的磁盘空间 |
| `nvidia-smi` | 查看 NVIDIA GPU 和显存状态 |

需要重点区分以下几个概念：

- CPU 使用率反映 CPU 的计算活动，但系统负载还可能受到 I/O 等待影响。
- Linux 会利用空闲内存进行缓存，因此空闲内存较少不一定意味着内存不足，应结合 `available` 判断。
- `df` 从文件系统角度统计容量，`du` 从文件和目录角度统计磁盘占用。
- GPU 显存占用与 GPU 计算利用率不同。模型可能长期占用显存，但当前没有执行推理任务。

## 8. 网络诊断与远程开发

### 8.1 常用网络诊断工具

计算机网络的底层原理已经在 CS-03 中介绍。Linux 提供了一系列工具，用于观察实际网络运行情况。

| 命令 | 用途 |
|---|---|
| `ip addr` | 查看网络接口与 IP 地址 |
| `ping` | 检查部分网络可达性 |
| `dig` | 查询 DNS 记录 |
| `ss` | 查看监听端口与网络连接 |
| `curl` | 发送 HTTP 等网络请求 |
| `ssh` | 远程登录 |

对于全栈开发，最值得重点掌握的是 `ss`、`curl` 和 `ssh`。

### 8.2 端口与服务监听

启动 FastAPI 等后端服务时，可能遇到：

```text
Address already in use
```

这通常意味着程序无法绑定所需的地址和端口。

可以使用：

```bash
ss -ltnp
```

查看 TCP 监听端口及权限允许查看的相关进程信息（参见 [ss(8) 手册](https://man7.org/linux/man-pages/man8/ss.8.html)）。

例如，发现某个进程已经占用 8000 端口，就可以进一步判断该进程是否为之前启动的后端服务。

同时需要区分：

| 监听地址 | 含义 |
|---|---|
| `127.0.0.1` | 仅监听本机 IPv4 回环接口 |
| `0.0.0.0` | 监听当前网络环境中的所有 IPv4 接口 |

监听 `0.0.0.0` 并不意味着外部一定能够访问服务，因为还可能受到防火墙、网络路由和其他访问控制机制的限制。

### 8.3 使用 curl 调试 API

`curl` 是开发中非常常用的网络请求工具，可以不依赖浏览器或前端页面，直接访问后端 API。

```bash
curl http://localhost:8000/health
```

发送 JSON 请求：

```bash
curl http://localhost:8000/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "你好"}'
```

还可以使用 `curl -v` 查看详细的连接和请求信息，使用 `curl -N` 减少 curl 自身的输出缓冲，观察 SSE 等流式响应（参见 [curl 命令手册](https://curl.se/docs/manpage.html)）。

这些操作对于调试后端接口、大模型 API 和 Agent 工具服务非常有用。

### 8.4 SSH 与远程开发

SSH（Secure Shell）是一种用于安全远程登录和通信的协议，默认使用 TCP 22 端口。SSH 通过身份认证和加密通信，使开发人员能够在本地操作远程服务器。

**（1）建立 SSH 连接**

```bash
# 使用用户名和服务器 IP 地址建立连接
ssh developer@192.168.1.100

# 指定 SSH 端口
ssh -p 2222 developer@192.168.1.100
```

其中，`developer` 为远程服务器用户名。首次连接时，应核对服务器主机密钥指纹。连接成功后，命令将在远程服务器上执行，使用 `exit` 可以退出连接。

![图 7　基于 SSH 的远程开发环境。](assets/08-linux-shell/07-ssh-remote-development.svg)

*图 7　基于 SSH 的远程开发环境。*

**（2）SSH 密钥认证**

SSH 支持密码认证和公钥认证。实际开发中，通常使用公钥认证，以提高安全性并减少重复输入服务器密码的操作。

```bash
# 在本地生成密钥对
ssh-keygen -t ed25519

# 将公钥添加到远程服务器
ssh-copy-id -i ~/.ssh/id_ed25519.pub developer@192.168.1.100

# 使用私钥登录
ssh -i ~/.ssh/id_ed25519 developer@192.168.1.100
```

常见的 SSH 相关文件如下。

| 文件 | 所在位置 | 作用 |
|---|---|---|
| `id_ed25519` | 本地 | 用户私钥 |
| `id_ed25519.pub` | 本地 | 用户公钥 |
| `authorized_keys` | 远程 | 保存允许登录的用户公钥 |
| `known_hosts` | 本地 | 保存已信任的服务器主机密钥 |
| `config` | 本地 | 保存 SSH 连接配置 |

![图 8　SSH 公钥认证机制（简化）。](assets/08-linux-shell/08-ssh-public-key-authentication.svg)

*图 8　SSH 公钥认证机制（简化）。*

公钥认证通过数字签名验证用户身份，私钥无需通过网络传输，也不应泄露或提交到 Git 仓库。

**（3）SSH 连接配置**

通过本地的 `~/.ssh/config` 文件，可以简化服务器连接操作。

```sshconfig
Host gpu-server
    HostName 192.168.1.100
    User developer
    Port 22
    IdentityFile ~/.ssh/id_ed25519
```

配置完成后，可以直接使用服务器别名进行连接：

```bash
ssh gpu-server
```

**（4）文件传输与端口转发**

SSH 不仅支持远程登录，还支持文件传输和端口转发。

```bash
# 上传文件
scp main.py gpu-server:~/

# 下载文件
scp gpu-server:~/app.log ./

# 本地端口转发
ssh -N -L 127.0.0.1:8000:127.0.0.1:8000 gpu-server
```

端口转发建立后，通过本地浏览器访问 `http://localhost:8000`，即可访问远程服务器上监听 8000 端口的服务，无需将该服务直接暴露到公网。

**（5）VS Code 远程开发**

通过 VS Code 的 [Remote - SSH 扩展](https://code.visualstudio.com/docs/remote/ssh)，可以直接打开远程服务器上的项目目录，编辑代码、运行程序及进行调试。

| 本地计算机 | 远程服务器 |
|---|---|
| VS Code 图形界面 | VS Code Server |
| 键盘、鼠标及显示设备 | 项目文件与开发环境 |
| 操作与结果展示 | 程序执行与 GPU 计算 |

这种模式尤其适合本地计算机资源有限，而 AI 应用需要使用远程 GPU 服务器的场景。对于长时间运行的计算任务，可以结合 `tmux` 或 `nohup` 使用。

## 9. Shell 脚本与自动化

### 9.1 什么是 Shell 脚本

Shell 脚本是将一系列命令、变量、条件判断、循环和函数组织在一起形成的程序。

与 Python 相比，Shell 脚本更加适合系统命令组合、环境初始化、程序启动、文件管理和简单自动化。

一个简单的 Bash 脚本如下：

```bash
#!/usr/bin/env bash

APP_DIR="$HOME/ai-app"

cd "$APP_DIR" || exit 1

mkdir -p logs

python main.py
```

第一行称为 Shebang，用于在直接执行脚本文件时指定解释器。

Shell 脚本可以通过以下方式运行：

```bash
bash run.sh
```

或者赋予执行权限后直接运行：

```bash
chmod +x run.sh
./run.sh
```

### 9.2 Shell 脚本的基本语法

Shell 同样支持参数、条件判断、循环和函数。

例如，编写一个检查后端服务的脚本：

```bash
#!/usr/bin/env bash

url="${1:-http://localhost:8000/health}"

if curl -fsS --max-time 5 "$url" > /dev/null; then
    echo "Request succeeded"
else
    echo "Request failed" >&2
    exit 1
fi
```

其中，`$1` 表示脚本的第一个参数，`${1:-默认值}` 表示在参数未设置或为空时使用默认值。`if` 根据命令的退出状态进行判断，`exit 1` 表示脚本以非零状态退出。

这个脚本体现了 Shell 自动化的基本思想：调用已有程序，根据执行结果进行判断，并向调用方返回相应状态。

### 9.3 Shell 与 Python 的选择

| 对比项 | Shell | Python |
|---|---|---|
| 主要优势 | 系统操作、命令组合 | 通用编程、复杂逻辑 |
| 文件批量操作 | 适合 | 适合 |
| 环境初始化 | 非常适合 | 可以实现 |
| 启动与构建脚本 | 非常适合 | 可以实现 |
| 复杂数据处理 | 不太适合 | 非常适合 |
| API 与业务开发 | 不太适合 | 非常适合 |
| AI 算法与模型调用 | 不太适合 | 非常适合 |

在实际 AI 全栈项目中，两者通常配合使用。Shell 负责组织程序的运行环境和执行过程，Python 负责具体的应用逻辑和数据处理。

## 10. 常见开发问题与分析方法

Linux 学习的最终目标并不是记住所有命令，而是能够理解程序的运行环境，并在发生问题时找到对应的分析工具。

| 常见问题 | 可能原因 | 主要检查方式 |
|---|---|---|
| `command not found` | 程序未安装或 PATH 配置错误 | `command -v`、PATH |
| `Permission denied` | 文件或目录权限不足 | `ls -l`、用户身份 |
| 文件找不到 | 当前工作目录或路径错误 | `pwd`、`ls` |
| 端口被占用 | 已有服务正在监听 | `ss` |
| API 无法访问 | 服务未启动或网络异常 | `curl`、`ss` |
| Python 环境错误 | 使用了错误的解释器 | `command -v python` |
| 环境变量未生效 | 未导出或服务未重新启动 | `printenv` |
| 程序运行缓慢 | CPU、内存、I/O 或 GPU 瓶颈 | `top`、`free`、`nvidia-smi` |
| 磁盘空间不足 | 日志、模型或缓存占用过大 | `df`、`du` |
| SSH 断开后任务退出 | 程序依赖终端会话 | 检查后台运行方式 |

## 11. 知识自检

掌握本篇教程后，应当能够回答以下问题：

1. Linux、终端、Shell 和 Bash 有什么区别？
2. 为什么程序访问相对路径时，不一定以源代码所在目录为起点？
3. Linux 中的 `644`、`755` 和 `777` 分别表示什么权限？
4. Shell 如何通过 PATH 查找可执行程序？
5. 标准输入、标准输出和标准错误分别有什么作用？
6. 管道与重定向有什么区别？
7. 普通 Shell 变量、环境变量和 `.env` 文件有什么区别？
8. 为什么 Python 虚拟环境激活时需要使用 `source`？
9. SIGTERM 和 SIGKILL 有什么区别？
10. 如何判断后端服务是否正在运行、端口是否被占用？
11. 如何通过 SSH 使用远程 GPU 服务器？
12. 哪些任务适合 Shell，哪些任务更适合 Python？

## 参考资料

- [GNU Bash Reference Manual](https://www.gnu.org/software/bash/manual/)
- [GNU Coreutils Manual](https://www.gnu.org/software/coreutils/manual/)
- [Linux Manual Pages](https://man7.org/linux/man-pages/)
- [Ubuntu Command Line Tutorial](https://ubuntu.com/tutorials/command-line-for-beginners)
- [curl Documentation](https://curl.se/docs/manpage.html)
- [OpenSSH Manual Pages](https://www.openssh.com/manual.html)
