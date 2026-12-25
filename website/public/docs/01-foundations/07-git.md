---
read_date: null
is_read: false
mastery: null
---

# Git 与版本控制

- **教程 ID：** CS-07
- **所属模块：** 计算机与开发基础
- **学习优先级：** P0
- **前置知识：** 无
- **最后更新日期：** 2026-11-29

## 1. 版本控制概述

### 1.1 什么是版本控制

版本控制（Version Control）是一种记录、管理和追踪文件变更历史的技术。它不仅能够保存代码的不同版本，还能够支持历史恢复、并行开发、代码审查和多人协作。

例如，在开发一个 AI 全栈应用时，前端工程师负责用户界面，后端工程师负责 API，算法工程师负责 RAG 和 Agent。不同开发者需要同时修改同一个项目，但又不能因为各自的修改而破坏其他人的工作。

版本控制系统（Version Control System，VCS）主要解决以下问题：

- **版本追踪：** 记录谁在什么时候修改了哪些内容。
- **历史恢复：** 在出现错误时恢复到之前的版本。
- **并行开发：** 允许多个功能同时开发，减少相互干扰。
- **协同开发：** 整合不同开发者的修改，处理代码冲突。
- **版本发布：** 标记和管理软件的不同发布版本。

### 1.2 版本控制系统的分类

| 类型 | 基本原理 | 代表工具 |
|---|---|---|
| 本地版本控制 | 在本地保存文件的历史版本 | RCS |
| 集中式版本控制 | 通过中央服务器统一管理版本 | SVN |
| 分布式版本控制 | 每个开发者拥有独立的本地版本库 | Git |

Git 是目前广泛使用的分布式版本控制系统。在普通完整克隆的情况下，每位开发者都拥有项目的版本历史，可以在没有网络连接的情况下完成提交、分支管理和历史查询。

### 1.3 Git 与 GitHub 的区别

| 对比维度 | Git | GitHub |
|---|---|---|
| 本质 | 分布式版本控制工具 | 代码托管与协作平台 |
| 运行位置 | 本地或服务器 | 在线平台 |
| 核心功能 | 提交、分支、合并、版本管理 | 仓库托管、代码审查、项目协作 |
| 是否依赖网络 | 本地操作不依赖网络 | 在线协作需要网络 |
| 代表性功能 | Commit、Branch、Merge | Pull Request、Issue、Actions |

Git 可以独立于 GitHub 使用。GitLab、Gitee 等平台也能够提供基于 Git 的代码托管服务。

## 2. Git 的核心组成与运行机制

### 2.1 工作树、暂存区、本地仓库与远程仓库

理解 Git 的关键，是理解代码在不同区域之间如何流动。

![图 1　Git 的基本组成与主要数据流向](assets/07-git/01-git-areas.svg)

*图 1　Git 的基本组成与主要数据流向*

| 区域 | 英文名称 | 主要职责 |
|---|---|---|
| 工作树（工作区） | Working Tree | 保存当前实际编辑和运行的文件 |
| 暂存区 | Staging Area / Index | 记录下一次提交的预期快照 |
| 本地版本库 | Local Repository | 保存提交对象及版本历史 |
| 远程仓库 | Remote Repository | 提供团队共享的版本历史 |

假设修改了 `app.py`，执行以下命令：

```bash
git add app.py
git commit -m "feat: add chat API"
git push
```

三个命令分别完成暂存修改、创建本地提交和向远程仓库同步提交。

需要特别理解的是，**保存文件、暂存文件、提交版本、推送版本是四个不同的操作。** 保存文件不会创建 Git 版本，提交版本也不会自动上传至 GitHub。

### 2.2 `.git` 目录

在普通的非裸仓库中，Git 通常通过项目根目录下的隐藏目录 `.git` 保存版本管理所需的数据。

```text
project/
├── .git/
│   ├── objects/
│   ├── refs/
│   ├── HEAD
│   ├── index
│   └── config
├── app.py
├── README.md
└── .gitignore
```

| 文件或目录 | 作用 |
|---|---|
| `objects/` | 存储 Git 对象 |
| `refs/` | 存储分支、标签等引用 |
| `HEAD` | 记录当前检出的分支或提交 |
| `index` | 保存暂存区信息 |
| `config` | 保存仓库级配置 |

这是简化后的典型结构，部分引用也可能采用其他存储形式。

删除 `.git` 通常不会删除当前项目的普通源代码，但会使其丧失原有的本地 Git 版本管理信息。因此，不应手动修改或删除其中的文件。

### 2.3 文件的生命周期

Git 将文件区分为未跟踪文件（Untracked）和已跟踪文件（Tracked）。已跟踪文件又可以具有未修改、已修改、已暂存等状态。

![图 2　Git 文件状态的典型转换过程](assets/07-git/02-file-states.svg)

*图 2　Git 文件状态的典型转换过程*

同一个文件可以同时存在已暂存和未暂存的修改。例如，执行 `git add app.py` 后再次编辑 `app.py`，新修改的内容并不会自动进入暂存区。

通过以下命令可以检查不同区域之间的差异：

| 命令 | 比较对象 |
|---|---|
| `git status` | 查看工作树、暂存区及分支状态 |
| `git diff` | 工作树与暂存区 |
| `git diff --staged` | 暂存区与 HEAD 提交 |
| `git diff HEAD` | 工作树中已跟踪内容与 HEAD 提交 |

在实际开发中，提交前应当检查 `git diff --staged`，确认即将提交的内容符合预期。

## 3. Git 的底层数据模型

### 3.1 快照与内容寻址

Git 在逻辑上通过快照（Snapshot）管理项目版本。每次提交都引用一份完整的项目文件树，而不是仅仅记录哪些代码行发生了变化。

但这并不意味着每次提交都会重新保存所有文件。没有发生变化的内容可以复用已有的 Git 对象，底层对象存储也可以使用压缩和差分技术来节省空间。

Git 采用内容寻址（Content Addressing）机制，通过哈希值标识对象。在传统 Git 仓库中通常使用 SHA-1，也存在使用 SHA-256 对象格式的仓库。

### 3.2 Git 对象

Git 主要包含四种对象类型。

| 对象类型 | 主要作用 |
|---|---|
| Blob | 保存文件内容，不直接保存文件名 |
| Tree | 保存文件名、目录结构及对象引用 |
| Commit | 保存快照引用、父提交及提交元数据 |
| Tag | 保存附注标签及其关联信息 |

![图 3　Git 提交对象与项目文件树的引用关系](assets/07-git/03-git-objects.svg)

*图 3　Git 提交对象与项目文件树的引用关系*

### 3.3 Commit 与提交历史

一次提交（Commit）记录某个时刻的项目快照，以及父提交、作者、提交者、时间和提交说明等信息。

普通提交通常具有一个父提交，初始提交没有父提交，合并提交则可以具有多个父提交。通过这些引用关系，Git 将版本历史组织为有向无环图（Directed Acyclic Graph，DAG）。

修改已存在提交的内容或元数据，通常会产生一个具有新哈希值的提交对象。这也是 Rebase、Amend 等操作会改变提交历史的根本原因。

## 4. Git 仓库的创建与基本操作

### 4.1 创建与克隆仓库

Git 提供两种主要的方式获取本地仓库。

| 命令 | 作用 | 使用场景 |
|---|---|---|
| `git init` | 初始化本地 Git 仓库 | 创建新项目 |
| `git clone` | 克隆已有的远程仓库 | 加入已有项目 |

对于新项目，可以先创建本地仓库，再关联远程仓库。对于已经存在于 GitHub 上的项目，通常直接使用 `git clone`。

```bash
git clone https://github.com/owner/project.git
cd project
```

普通克隆不仅会获取项目文件，还会获取版本历史、配置远程仓库，并检出默认分支。

### 4.2 Git 配置

首次使用 Git 时，通常需要配置提交者身份。

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"

git config --list
```

Git 配置主要具有三个层级。

| 配置层级 | 参数 | 作用范围 |
|---|---|---|
| System | `--system` | 系统级配置 |
| Global | `--global` | 当前用户的所有仓库 |
| Local | `--local` | 当前仓库 |

仓库级配置通常可以覆盖用户级配置。需要注意，`user.name` 和 `user.email` 用于记录提交身份，并不等同于 GitHub 的登录认证。

远程仓库认证通常采用 HTTPS 凭据或 SSH 密钥。

### 4.3 文件管理与提交

| 命令 | 作用 |
|---|---|
| `git status` | 查看仓库当前状态 |
| `git add app.py` | 暂存指定文件的修改 |
| `git add .` | 暂存当前目录及其子目录的变更 |
| `git add -A` | 暂存整个工作树中的变更 |
| `git add -p` | 交互式选择部分修改进行暂存 |
| `git rm app.py` | 删除文件并暂存删除操作 |
| `git mv old.py new.py` | 移动或重命名文件并暂存 |
| `git commit -m "message"` | 创建一次提交 |
| `git commit --amend` | 替换最近一次提交 |

`git add -p` 在实际工程中非常有用。例如，一个文件同时包含功能开发和无关的代码格式调整，可以选择只提交与当前任务相关的修改。

### 4.4 查看版本历史

```bash
git log
git log --oneline
git log --oneline --graph --all

git show HEAD
git show abc1234
git blame app.py
```

其中，`git blame` 用于查看文件当前各行内容所对应的历史提交，常用于追踪某段代码的来源。它并不意味着该提交者一定是问题的责任人。

## 5. 分支管理

### 5.1 分支的本质

分支（Branch）本质上是指向某个提交的可移动引用，而不是项目文件的完整副本。

假设项目主分支已经产生了 A、B、C、D 四次提交，同时开发者从 B 创建了一个功能分支，并在其上完成了 E、F 两次提交。

![图 4　Git 分支与提交历史](assets/07-git/04-branch-and-head.svg)

*图 4　Git 分支与提交历史*

此时，`main` 指向提交 D，`feature` 指向提交 F。两个分支共享 A、B 的历史，但之后可以独立演进。

这种机制使 Git 不需要为每个分支复制完整的版本库，因此创建分支的成本很低。

### 5.2 HEAD 与分支切换

HEAD 表示当前检出的位置，通常通过当前分支间接指向一个提交。

```text
HEAD → feature → Commit F
```

当执行新的提交时，`feature` 分支会移动到新提交，而其他分支不会随之移动。

执行 `git switch main` 时，Git 会切换 HEAD，并相应更新工作树和暂存区。在存在未提交修改的情况下，如果切换可能覆盖这些修改，Git 通常会拒绝操作；如果不存在覆盖风险，部分修改也可能被保留下来。

### 5.3 常用分支命令

| 命令 | 作用 |
|---|---|
| `git branch` | 查看本地分支 |
| `git branch -r` | 查看远程跟踪分支 |
| `git branch -a` | 查看全部本地及远程跟踪分支 |
| `git branch -vv` | 查看分支及上游跟踪关系 |
| `git branch feature` | 创建分支 |
| `git switch feature` | 切换分支 |
| `git switch -c feature` | 创建并切换分支 |
| `git branch -m new-name` | 重命名当前分支 |
| `git branch -d feature` | 删除符合合并检查条件的分支 |
| `git branch -D feature` | 强制删除分支 |

在现代 Git 中，推荐使用 `git switch` 进行分支切换，使用 `git restore` 恢复文件。传统的 `git checkout` 同时承担了这两种职责。

### 5.4 Detached HEAD

如果直接检出某个历史提交，而不是切换到分支，HEAD 就会直接指向该提交，这种状态称为分离 HEAD（Detached HEAD）。

```bash
git switch --detach abc1234
```

这种状态适用于查看旧版本、复现历史问题和临时测试。如果需要在该位置继续开发并保留新的提交，应创建一个分支。

```bash
git switch -c fix/legacy-bug
```

## 6. 工作树与 Git Worktree

### 6.1 工作树与分支的区别

分支是 Git 版本历史中的逻辑引用，而工作树（Working Tree）是磁盘上实际存在、能够编辑和运行的项目文件。

在默认情况下，一个普通本地仓库拥有一个主要工作树。即使仓库中存在十个分支，通常也只在当前目录中检出其中一个分支。

假设正在开发 RAG 功能，但突然需要修复主分支上的生产环境问题。传统方式是先保存当前修改，再切换到主分支进行修复。这种操作会改变当前目录中的文件内容，可能影响正在运行的程序或未完成的开发任务。

Git 提供了 `git worktree`，用于让一个仓库关联多个工作树。

### 6.2 多工作树的运行原理

Git Worktree 允许在不同目录中同时检出不同分支，而不需要重复克隆整个仓库。

![图 5　一个 Git 仓库与多个工作树的关系](assets/07-git/05-multiple-worktrees.svg)

*图 5　一个 Git 仓库与多个工作树的关系*

每个关联工作树拥有独立的项目文件、HEAD 和暂存区，但共享 Git 对象数据库及大部分分支、标签引用。

这意味着，在一个工作树中创建的提交，可以通过共享版本库在其他工作树中访问。但不同工作树的文件修改、暂存操作相互独立。参见 [Git Worktree 官方文档](https://git-scm.com/docs/git-worktree)。

### 6.3 Git Worktree 的使用

假设已经拥有一个正常的项目仓库，并希望基于最新的远程主分支，同时开发 RAG 功能和修复登录问题。

```bash
git fetch origin

# 创建 RAG 功能分支及工作树
git worktree add -b feature/rag ../project-rag origin/main

# 创建登录修复分支及工作树
git worktree add -b fix/login ../project-fix origin/main

# 查看全部工作树
git worktree list
```

此时目录结构如下：

```text
workspace/
├── project/          # 原始工作树
├── project-rag/      # feature/rag
└── project-fix/      # fix/login
```

可以使用不同的编辑器窗口分别打开这些目录，也可以分别启动开发服务。

开发完成并确保修改已经妥善提交后，可以从原始工作树中移除不再需要的关联工作树。

```bash
git worktree remove ../project-rag
git worktree remove ../project-fix
```

移除工作树不会自动删除其对应的分支。

### 6.4 Worktree、Branch、Clone 与 Stash 的区别

| 方式 | 版本库 | 工作目录 | 适用场景 |
|---|---|---|---|
| Branch + Switch | 共享 | 同一个 | 顺序切换开发任务 |
| Worktree | 共享 | 多个独立目录 | 同时开发多个功能 |
| Clone | 独立 | 多个独立目录 | 独立仓库环境 |
| Stash | 共享 | 同一个 | 临时保存未完成的修改 |

Git Worktree 特别适合多任务并行开发、版本对比、紧急 Bug 修复，以及多个 AI 编程助手分别负责不同功能的场景。

不过，Git Worktree 只是提供文件级的工作目录隔离，并不自动隔离 Python 虚拟环境、数据库、服务端口或系统权限。同时，Git 默认禁止在多个工作树中同时检出同一个本地分支，不应随意绕过这一保护机制。

## 7. 分支合并与历史整合

不同分支完成开发后，需要将各自的修改整合起来。Git 主要提供 Merge 和 Rebase 两种历史整合方式。

### 7.1 Merge：合并

Merge 将不同分支的开发历史整合到当前分支中。

```bash
git switch main
git merge feature/rag
```

Git 合并主要包含以下两种典型情况。

**（1）快进合并（Fast-forward Merge）**

如果 `main` 分支自功能分支创建后没有产生新提交，那么 Git 可以直接将 `main` 移动到功能分支的最新提交，而不需要创建额外的合并提交。

**（2）三方合并（Three-way Merge）**

如果两个分支已经独立产生了新的提交，Git 通常需要根据共同祖先和两个分支的最新快照进行三方合并，并创建一个新的合并提交。

![图 6　快进合并与三方合并](assets/07-git/06-merge.svg)

*图 6　快进合并与三方合并*

合并提交 M 同时包含 D 和 F 两个父提交，因此保留了两个分支原有的历史关系。

### 7.2 Rebase：变基

Rebase 的核心思想是改变当前分支的开发基点，将分支上的相关提交重新应用到另一个提交之后。

```bash
git switch feature/rag
git rebase main
```

![图 7　Rebase 将功能分支的提交重新应用到新的基点](assets/07-git/07-rebase.svg)

*图 7　Rebase 将功能分支的提交重新应用到新的基点*

原来的 E、F 被重新构建为 E′、F′。它们对应的修改可能相同，但由于父提交发生了变化，因此具有不同的提交哈希值。

Rebase 完成后，`main` 仍然指向 D，只有 `feature` 移动到了 F′。

### 7.3 Merge 与 Rebase 的比较

| 对比维度 | Merge | Rebase |
|---|---|---|
| 历史结构 | 保留分支关系 | 通常形成线性历史 |
| 原有提交 | 不改写 | 可能重新创建 |
| 合并提交 | 可能产生 | 通常不产生 |
| 冲突处理 | 在合并过程中处理 | 可能逐个提交处理 |
| 适用场景 | 公共分支、团队协作 | 整理个人开发分支 |

**对于已经被其他开发者使用的共享分支，不应随意执行历史改写。** Rebase 并不是比 Merge 更高级的操作，两者只是具有不同的历史管理策略。

### 7.4 Cherry-pick：选择性提交

Cherry-pick 用于将指定提交引入当前分支，而不需要合并整个分支。

```bash
git switch main
git cherry-pick abc1234
```

例如，某个功能分支包含十次提交，其中只有一次提交修复了生产环境问题，就可以通过 Cherry-pick 将这一修复应用到其他分支。

Cherry-pick 通常会产生一个新的提交，适用于跨版本 Bug 修复和选择性移植功能，不适合代替正常的大规模分支合并。

## 8. 代码冲突与解决机制

### 8.1 为什么会产生冲突

合并冲突（Merge Conflict）是指 Git 无法自动判断如何整合不同分支的修改。

例如，共同祖先中的代码为：

```python
timeout = 30
```

开发者 A 将其修改为：

```python
timeout = 60
```

开发者 B 将其修改为：

```python
timeout = 120
```

当两个分支进行合并时，Git 无法确定哪个修改才符合业务需求，因此需要人工处理。

Git 不仅可能在同一行代码的修改中产生冲突，也可能在文件删除、重命名以及目录结构调整时产生冲突。

### 8.2 冲突解决流程

普通 Merge 过程中，Git 可能在冲突文件中加入以下标记：

```text
<<<<<<< HEAD
timeout = 60
=======
timeout = 120
>>>>>>> feature
```

其中，上半部分是当前检出分支的内容，下半部分是正在合入的分支内容。

![图 8　Git 冲突解决流程](assets/07-git/08-conflict-resolution.svg)

*图 8　Git 冲突解决流程*

如果无法确定正确的解决方案，可以放弃当前整合操作。

```bash
# 放弃正在进行的合并
git merge --abort

# 放弃正在进行的变基
git rebase --abort

# 放弃正在进行的 Cherry-pick
git cherry-pick --abort
```

需要注意，Rebase 过程中的 `ours` 和 `theirs` 含义与普通 Merge 的直觉可能不同，因此不应不加检查地选择某一侧的全部修改。

### 8.3 文本冲突与逻辑冲突

Git 能够检测部分文本和文件结构层面的冲突，但不能保证合并后的程序在业务逻辑上正确。

例如，前端工程师修改了 API 请求参数，后端工程师修改了同一接口的返回结构。由于他们修改的是不同文件，Git 可能顺利完成合并，但最终系统仍然无法正常运行。

因此，**Git 合并成功不代表程序运行正确。** 合并后的代码仍然需要经过代码审查和必要的测试验证。

## 9. 远程仓库与版本同步

### 9.1 Remote 与远程跟踪分支

远程仓库（Remote）是本地 Git 仓库中配置的另一个仓库地址。

通过 `git clone` 克隆仓库时，Git 通常将源仓库命名为 `origin`。

```bash
git remote -v
git remote add origin https://github.com/owner/project.git
```

其中，`git remote add` 适用于尚未配置同名远程仓库的情况。

需要区分以下三个概念。

| 概念 | 示例 | 含义 |
|---|---|---|
| 本地分支 | `main` | 当前本地仓库中的分支 |
| 远程分支 | GitHub 上的 `main` | 远程服务器中的实际分支 |
| 远程跟踪分支 | `origin/main` | 本地记录的远程分支位置 |

`origin/main` 并不是 GitHub 上分支的实时状态，而是本地仓库已知的远程分支位置。

### 9.2 Fetch、Pull 与 Push

![图 9　Git 本地分支与远程仓库的同步机制](assets/07-git/09-remote-synchronization.svg)

*图 9　Git 本地分支与远程仓库的同步机制*

| 命令 | 作用 | 是否整合到当前分支 |
|---|---|---|
| `git fetch` | 获取远程提交及更新远程跟踪引用 | 否 |
| `git pull` | 获取并整合远程修改 | 是 |
| `git push` | 推送本地提交并请求更新远程引用 | 否 |

在工程开发中，`git fetch` 适合先检查远程更新，再决定如何整合。

Pull 可以明确指定不同的整合策略。

```bash
# 仅允许快进更新
git pull --ff-only

# 获取远程更新后执行 Merge
git pull --no-rebase

# 获取远程更新后执行 Rebase
git pull --rebase
```

不建议在不理解当前分支状态的情况下盲目执行 Pull，因为不同配置可能产生不同的历史整合行为。参见 [Git Pull 官方文档](https://git-scm.com/docs/git-pull)。

### 9.3 Upstream：上游跟踪关系

当首次将本地功能分支推送至远程仓库时，通常使用：

```bash
git push -u origin feature/rag
```

`-u` 是 `--set-upstream` 的简写，用于建立本地分支与对应远程跟踪分支之间的关系。

建立关系后，在常见 Git 配置下可以简化后续操作：

```bash
git pull
git push
```

通过 `git branch -vv` 可以查看当前本地分支所对应的上游分支。

### 9.4 Ahead、Behind 与 Diverged

本地分支与其上游分支之间存在四种典型关系。

![图 10　本地分支与远程跟踪分支之间的关系](assets/07-git/10-branch-sync-states.svg)

*图 10　本地分支与远程跟踪分支之间的关系*

| 状态 | 含义 | 通常的处理方式 |
|---|---|---|
| Up to date | 双方提交位置相同 | 无需同步 |
| Ahead | 本地存在额外提交 | Push |
| Behind | 远程存在额外提交 | Pull 或 Fetch 后整合 |
| Diverged | 双方均存在独立提交 | Merge 或 Rebase 后再 Push |

这些判断基于本地已知的远程状态，因此在分析之前通常应先执行 `git fetch`。

### 9.5 Push 被拒绝

当其他开发者已经更新了远程分支，而本地提交没有包含这些更新时，Git 通常会拒绝非快进推送（Non-fast-forward Push）。

正确的处理方式是先获取远程修改，检查双方历史，完成整合，再重新推送，而不是直接使用强制推送。

```bash
git fetch origin
git log --oneline --graph --all

# 假设当前为共享功能分支
git merge origin/feature/rag

git push
```

`git push --force` 可能覆盖远程分支上的其他提交。`--force-with-lease` 提供了基于预期远程引用位置的额外检查，但也不是绝对安全的。它主要适用于经过确认、允许改写历史的个人开发分支，不应作为日常解决推送冲突的方式。

## 10. 多人协同开发

### 10.1 多人协作的基本架构

在实际软件工程中，每个开发者通常拥有自己的本地仓库，并通过共享远程仓库进行代码同步。

![图 11　基于共享远程仓库的多人协作架构](assets/07-git/11-team-collaboration.svg)

*图 11　基于共享远程仓库的多人协作架构*

开发者之间不需要直接传输本地项目文件，而是通过提交、分支和远程仓库同步代码。尚未提交的本地修改不会因为其他开发者执行 Pull 而自动共享出去。

### 10.2 常见的分支类型

| 分支类型 | 命名示例 | 主要用途 |
|---|---|---|
| Main | `main` | 保存经过整合的主线代码 |
| Develop | `develop` | 集中整合开发中的功能，可选 |
| Feature | `feature/rag` | 开发独立功能 |
| Fix | `fix/login-error` | 修复一般缺陷 |
| Hotfix | `hotfix/security` | 修复需要紧急发布的问题 |
| Release | `release/1.0` | 管理待发布版本 |
| Docs | `docs/git-tutorial` | 独立维护文档 |

这些分支类型是团队约定，并不是 Git 内置的特殊分支类型。从 Git 底层来看，它们都只是指向提交的引用。

### 10.3 一次完整的协同开发流程

以一个 AI 全栈应用为例，假设团队采用 `main + feature` 的轻量分支策略，每个开发者通过独立分支完成任务，再通过 Pull Request 合入主分支。

**第一步：获取项目并同步主分支。**

```bash
git clone https://github.com/team/project.git
cd project

git switch main
git pull --ff-only origin main
```

如果已经拥有本地仓库，则不需要重复执行 Clone，只需要同步主分支。

**第二步：从最新主分支创建自己的功能分支。**

```bash
git switch -c feature/rag
```

此时进行的开发不会直接修改 `main` 分支的提交位置。

**第三步：开发功能并提交修改。**

```bash
git status
git diff

git add app/rag.py
git diff --staged

git commit -m "feat: add document retrieval"
```

一个功能可以包含多次提交，每次提交应尽量对应一个明确的开发目的。

**第四步：将功能分支推送至远程仓库。**

```bash
git push -u origin feature/rag
```

其他成员现在可以访问远程功能分支、查看提交历史并审查代码。

**第五步：同步开发期间主分支的新修改。**

假设其他开发者已经将后端 API 功能合入主分支，而 RAG 功能尚未完成。此时应该主动获取主分支的新版本，并根据团队策略将其整合到自己的功能分支中。

```bash
git fetch origin

# 确保当前位于自己的功能分支
git switch feature/rag

# 将最新主分支合入功能分支
git merge origin/main

git push
```

对于只有自己使用、允许改写历史的功能分支，也可以采用 Rebase 策略。

**第六步：创建 Pull Request。**

在 GitHub 上将 `feature/rag` 作为源分支，将 `main` 作为目标分支，提出合并请求。团队成员检查代码、讨论问题，并要求必要的修改。

如果代码审查发现问题，只需要继续在同一个功能分支中修改、提交并推送，原有 PR 会随分支更新。

**第七步：合入主分支并清理功能分支。**

PR 通过审查及相关检查后，由具有权限的成员将其合入主分支。

```bash
git switch main
git pull --ff-only origin main

git branch -d feature/rag
git fetch --prune origin
```

远程功能分支可以通过 GitHub 在 PR 合入后删除。如果采用 Squash Merge，原来的功能提交可能并不直接属于主分支历史，导致 `git branch -d` 拒绝删除，应先确认修改确实已经合入，再决定是否删除本地分支。

整个过程可以概括为以下流程。

![图 12　基于功能分支与 PR 的协同开发生命周期](assets/07-git/12-pr-development-lifecycle.svg)

*图 12　基于功能分支与 PR 的协同开发生命周期*

### 10.4 两个开发者同时修改同一个项目

假设开发者 A 负责聊天界面，开发者 B 负责 RAG 功能，两人同时从提交 B 创建各自的功能分支。

![图 13　多个功能分支独立开发与持续整合的过程](assets/07-git/13-parallel-branch-integration.svg)

*图 13　多个功能分支独立开发与持续整合的过程*

在该过程中，开发者 B 不需要等待开发者 A 完成全部工作。但当 A 的功能进入主分支后，B 应当及时同步新的代码，确保自己的功能能够适应最新的项目状态。

多个开发者可以并行工作，但通过持续整合和代码审查，使所有开发成果最终汇聚到主分支。

## 11. Pull Request 与 Git 协作模式

### 11.1 Pull Request

Pull Request（PR，拉取请求）是 GitHub 提供的代码协作机制，并不是 Git 本身的命令。

PR 主要包含源分支、目标分支、提交记录、文件差异、审查意见和检查结果等信息。

其核心价值不是简单地合并代码，而是在代码进入共享主分支之前，建立一个可审查、可讨论、可追踪的质量控制过程。

### 11.2 PR 的三种合入方式

| 合入方式 | 原理 | 特点 |
|---|---|---|
| Merge Commit | 创建合并提交 | 保留原有提交与分支关系 |
| Squash and Merge | 将功能分支的整体修改整合为一个新提交 | 主分支历史简洁 |
| Rebase and Merge | 将相关提交重新应用到目标分支 | 保留提交粒度，形成线性历史 |

GitHub 的 Rebase and Merge 会生成新的提交哈希值，与本地某些不需要重写提交的 Rebase 行为存在区别。参见 [GitHub 合并策略官方文档](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/about-merge-methods-on-github)。

如果一个功能分支包含大量临时修复和调试提交，Squash and Merge 通常有助于保持主分支历史清晰。如果需要保留详细的开发演进过程，则可以选择 Merge Commit。

### 11.3 分支保护与代码审查

团队通常会为主分支配置分支保护规则（Branch Protection Rules）或规则集（Rulesets），例如要求通过 PR 提交修改、获得指定数量的审查批准、通过必要的自动检查，以及限制强制推送和删除分支。

代码审查（Code Review）主要关注功能正确性、代码可读性、接口兼容性、安全风险、测试充分性和潜在的性能问题。

这些是 GitHub 等协作平台在 Git 版本管理基础上提供的工程管理能力。

### 11.4 Git Flow、GitHub Flow 与 Trunk-based Development

不同团队可以采用不同的分支管理策略。

![图 14　三种典型 Git 分支协作模式](assets/07-git/14-branching-workflows.svg)

*图 14　三种典型 Git 分支协作模式*

| 协作模式 | 核心特点 | 适用场景 |
|---|---|---|
| Git Flow | `main`、`develop`、release 等多种分支 | 存在明确发布周期和多版本维护的项目 |
| GitHub Flow | 主分支、功能分支及 PR | Web 应用、中小型团队、开源项目 |
| Trunk-based Development | 短分支、高频整合、持续维护主干 | 自动化程度较高的研发团队 |

对于一般的 AI 全栈应用，GitHub Flow 是比较适合入门和日常开发的协作模式。其管理成本较低，同时能够兼顾功能隔离、代码审查和版本管理。

### 11.5 Fork：跨仓库协作

在开源项目中，外部贡献者通常不具有原始仓库的直接写入权限，因此需要通过 Fork 进行协作。

Fork 是代码托管平台提供的仓库派生机制。贡献者可以在自己拥有写入权限的仓库中开发，再向原始仓库提交 PR。

![图 15　开源项目中的 Fork 与 PR 协作模式](assets/07-git/15-fork-workflow.svg)

*图 15　开源项目中的 Fork 与 PR 协作模式*

本地仓库一般配置两个 Remote：

```bash
git clone https://github.com/me/project.git

cd project

git remote add upstream https://github.com/team/project.git

git fetch upstream
```

其中，`origin` 通常指向自己的 Fork 仓库，`upstream` 通常指向原始项目仓库。这些名称是约定，而非 Git 的强制要求。

## 12. 撤销、恢复与临时工作保存

### 12.1 Restore、Reset 与 Revert

这三个命令是 Git 中最容易混淆的操作。

| 命令 | 主要作用 | 是否移动当前分支 | 是否创建提交 |
|---|---|---|---|
| Restore | 恢复工作树或暂存区内容 | 否 | 否 |
| Reset（提交模式） | 重置当前分支位置 | 通常是 | 否 |
| Revert | 创建反向提交撤销历史修改 | 随新提交前进 | 是 |

例如：

```bash
# 丢弃文件的未暂存修改
git restore app.py

# 取消暂存，保留工作树修改
git restore --staged app.py

# 创建反向提交，撤销指定提交
git revert abc1234
```

Restore 主要处理文件状态，Reset 主要处理当前提交位置及相关区域，Revert 则通过新的提交抵消历史修改。

### 12.2 Reset 的三种模式

Reset 在指定目标提交时，可以通过不同参数控制其影响范围。

![图 16　Reset 三种模式对 Git 各区域的影响](assets/07-git/16-reset-modes.svg)

*图 16　Reset 三种模式对 Git 各区域的影响*

```bash
git reset --soft HEAD~1
git reset --mixed HEAD~1
git reset --hard HEAD~1
```

上述三个命令是不同的操作选项，不应连续执行。它们都将当前分支重置到第一父提交，但对暂存区和工作树产生不同影响。

`--soft` 适合重新组织提交，`--mixed` 适合撤销提交后重新选择暂存内容，`--hard` 可能导致未提交的修改丢失，必须谨慎使用。

对于已经推送到公共分支的错误提交，通常优先采用 Revert，避免破坏其他成员依赖的提交历史。

### 12.3 Reflog：引用日志

Reflog 用于记录本地引用位置的变化，包括分支切换、Reset、Rebase 等操作引起的引用变动。

```bash
git reflog
```

如果误操作导致某个提交不再被当前分支引用，可以尝试通过 Reflog 找到其提交哈希值，再创建恢复分支。

```bash
git branch recovery abc1234
```

Reflog 是本地机制，记录可能过期，也不能保证找回从未提交或保存的工作树修改，因此不能将它当成完整的备份机制。

### 12.4 Stash：暂时保存工作

当当前功能尚未开发完成，却需要临时切换分支时，可以使用 Stash 保存未提交的工作。

```bash
# 保存已跟踪文件及未跟踪文件的修改
git stash push -u -m "WIP: RAG feature"

git stash list

# 恢复最近一次保存的修改
git stash apply

# 或恢复并在成功后移除该记录
git stash pop
```

默认情况下，Stash 不包含未跟踪文件，`-u` 可以将其包含进来。被忽略的文件通常仍然不在保存范围内。

Stash 适合临时保存未完成的修改；如果需要在多个任务之间长期并行开发，则 Worktree 通常更加方便。

### 12.5 Bisect：定位引入缺陷的提交

`git bisect` 利用二分查找思想，在已知正常版本和错误版本之间逐步缩小范围，帮助定位引入 Bug 的提交。

例如，当一个项目在上周仍然正常，但经过大量提交后出现了功能错误，可以通过 Bisect 逐步检查中间版本，而不必人工逐个查看所有提交。

其算法思想可参考 [CS-06《常用算法与问题求解》](06-algorithms.md) 中的二分查找。

## 13. 标签与版本发布

标签（Tag）用于标记某个具有特殊意义的提交，例如正式发布的软件版本。

分支通常会随着新提交而移动，而标签通常保持固定。

Git 主要提供轻量标签（Lightweight Tag）和附注标签（Annotated Tag）。

```bash
# 创建轻量标签
git tag v1.0.0

# 创建附注标签
git tag -a v1.1.0 -m "Release version 1.1.0"

# 推送指定标签
git push origin v1.1.0
```

附注标签能够记录标签创建者、时间和说明，也可以进行签名，因此更适合正式版本发布。

工程中经常采用语义化版本控制（Semantic Versioning，SemVer）。

```text
MAJOR.MINOR.PATCH
  2     1     3
```

| 版本字段 | 含义 |
|---|---|
| MAJOR | 不兼容的 API 变更 |
| MINOR | 向后兼容的新功能 |
| PATCH | 向后兼容的问题修复 |

Git Tag 是 Git 的版本标记机制，而 GitHub Release 是平台提供的发布管理功能，可以基于标签附加发布说明和构建制品。

## 14. Git 工程开发规范

### 14.1 `.gitignore` 与文件管理

`.gitignore` 用于指定 Git 应当忽略的未跟踪文件。

对于 AI 全栈项目，可以采用以下配置作为参考：

```gitignore
# Python
__pycache__/
.venv/
.pytest_cache/

# Frontend
node_modules/
dist/

# Environment variables
.env
.env.*
!.env.example

# Logs
*.log

# AI model weights
*.safetensors
*.ckpt
```

在实际项目中，不应简单地将所有生成文件都排除。例如，依赖锁定文件通常需要提交，以提高项目环境的可复现性。

`.gitignore` 不会自动停止跟踪已经进入版本库的文件。对于已经跟踪、但不应该继续跟踪的文件，可以使用：

```bash
git rm --cached .env
```

该命令可以将文件从暂存区移除而保留工作树文件，再通过提交记录这一删除操作，但不会删除历史提交中的敏感信息。

如果 API Key、数据库密码等敏感信息已经被提交，应首先撤销或轮换泄露的凭据，再根据实际情况清理历史。

### 14.2 Git LFS 与大型文件管理

Git LFS（Large File Storage）是一种用于管理大型文件的 Git 扩展，通过在 Git 仓库中保存指针文件，将实际大型文件存放在相应的 LFS 存储服务中。

![图 17　Git LFS 的基本存储机制](assets/07-git/17-git-lfs.svg)

*图 17　Git LFS 的基本存储机制*

对于 AI 开发项目，不建议将大型模型权重、训练数据集、数据库文件等直接提交到普通 Git 仓库。根据文件用途，可以选择 Git LFS、模型托管平台、对象存储或专门的数据版本管理工具。

Git 主要负责管理源代码和必要的工程配置，并不是通用的大规模数据存储系统。

### 14.3 提交信息规范

Conventional Commits 是一种常见的提交信息约定，其基本格式为：

```text
type(scope): description
```

| 类型 | 含义 | 示例 |
|---|---|---|
| `feat` | 新增功能 | `feat(rag): add hybrid search` |
| `fix` | 修复问题 | `fix(api): handle timeout` |
| `docs` | 文档修改 | `docs: add Git tutorial` |
| `refactor` | 代码重构 | `refactor(agent): simplify loop` |
| `test` | 测试相关修改 | `test: add API tests` |
| `perf` | 性能优化 | `perf: optimize retrieval` |
| `chore` | 工程维护 | `chore: update dependencies` |

一次提交应该尽可能对应一个独立、明确、可解释的修改目的，这种原则通常称为原子提交（Atomic Commit）。

合理的提交粒度能够降低代码审查、问题定位和版本恢复的难度。

### 14.4 AI 辅助开发中的 Git 管理

在使用 AI 编程工具时，Git 不仅承担传统的版本控制职责，还为 AI 生成代码提供可追踪、可比较和可恢复的开发基础。

例如，可以为不同 AI 开发任务创建独立分支，并通过 Worktree 提供不同的工作目录。

```text
project/             main
project-frontend/    feature/frontend
project-backend/     feature/backend
project-agent/       feature/agent
```

不同任务可以并行修改代码，最后通过 Diff、代码审查和 PR 整合开发结果。

但是，即使不同 AI 助手使用独立工作树，它们仍然可能修改相同的接口契约，产生文本冲突或业务逻辑冲突。因此，任务边界、接口约定、提交审查和结果验证仍然十分重要。

## 15. 常见工程问题与处理方法

| 问题 | 推荐处理方式 |
|---|---|
| 不知道修改了哪些文件 | `git status`、`git diff` |
| 暂存了不应该提交的文件 | `git restore --staged` |
| 提交到了错误的分支 | 创建保护分支，结合 Cherry-pick 与安全的历史恢复方式处理 |
| 最近一次本地提交需要修改 | `git commit --amend` |
| 公共分支存在错误提交 | `git revert` |
| 本地提交因误操作而丢失 | `git reflog` |
| 临时切换开发任务 | `git stash` |
| 同时开发多个任务 | `git worktree` |
| 功能分支落后于主分支 | Fetch 后进行 Merge 或 Rebase |
| 推送被拒绝 | 检查并整合远程修改 |
| 合并时出现冲突 | 人工处理后继续整合 |
| 需要定位引入 Bug 的提交 | `git bisect` |
| 误提交敏感信息 | 立即轮换凭据，再处理版本历史 |
| 需要管理正式发布版本 | Git Tag |

## 16. 知识自检

- [ ] 理解集中式与分布式版本控制的区别。
- [ ] 理解工作树、暂存区、本地仓库和远程仓库之间的关系。
- [ ] 理解 Git 快照、对象、提交、分支及 HEAD 的底层机制。
- [ ] 理解 Git Worktree 的工作原理，以及它与 Branch、Clone、Stash 的区别。
- [ ] 能够解释快进合并、三方合并、Rebase 和 Cherry-pick。
- [ ] 能够分析代码冲突产生的原因及解决流程。
- [ ] 理解本地分支、远程跟踪分支及上游跟踪关系。
- [ ] 掌握 Fetch、Pull、Push 的区别及远程同步机制。
- [ ] 能够描述基于功能分支和 Pull Request 的完整多人协作流程。
- [ ] 理解 Git Flow、GitHub Flow、Trunk-based Development 和 Fork 协作模式。
- [ ] 理解 Restore、Reset、Revert、Reflog 和 Stash 的适用场景。
- [ ] 理解版本标签、提交规范、大型文件及敏感文件管理。

## 参考资料

1. [Pro Git 中文版](https://git-scm.com/book/zh/v2)
2. [Git 官方命令参考](https://git-scm.com/docs)
3. [Git 官方术语表](https://git-scm.com/docs/gitglossary)
4. [Git Worktree 官方文档](https://git-scm.com/docs/git-worktree)
5. [Git Rebase 官方文档](https://git-scm.com/docs/git-rebase)
6. [Git Pull 官方文档](https://git-scm.com/docs/git-pull)
7. [Git Push 官方文档](https://git-scm.com/docs/git-push)
8. [Git Reset 官方文档](https://git-scm.com/docs/git-reset)
9. [GitHub Flow 官方文档](https://docs.github.com/en/get-started/using-github/github-flow)
10. [GitHub 合并策略官方文档](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/about-merge-methods-on-github)
11. [Git LFS 官方文档](https://git-lfs.com/)
12. [Conventional Commits 规范](https://www.conventionalcommits.org/zh-hans/v1.0.0/)
13. [Semantic Versioning 规范](https://semver.org/lang/zh-CN/)
