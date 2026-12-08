# AI 全栈开发交互式知识库 V1.0

网站使用 React、TypeScript、Vite、React Router、React Markdown、KaTeX、ECharts 与 YAML，使用 GitHub Pages 托管。原始知识文档仍保存在仓库 `docs/` 目录，README 是正式教程索引。前端仅在构建时复制文档和图示到发布目录，不维护第二份源文档。

读者可参阅[用户使用指南](user-guide.md)，了解教程阅读、笔记、进度与跨设备同步的操作步骤。

## 1. 首次部署

1. 进入 [仓库 Pages 设置](https://github.com/dxlcf/ai-fullstack-handbook/settings/pages)，在 **Build and deployment → Source** 选择 **GitHub Actions**。
2. 进入 [Actions](https://github.com/dxlcf/ai-fullstack-handbook/actions)，选择 **Build and deploy knowledge website**，点击 **Run workflow**，分支选择 `main`。如果首次提交已触发工作流，可检查该次运行，必要时重新运行。
3. Build 作业将安装依赖、运行单元测试、生成索引、进行 TypeScript 检查并构建站点；Deploy 作业将发布到 Pages。只有 `main` 分支可以执行发布。
4. 发布成功后访问 [在线知识库](https://dxlcf.github.io/ai-fullstack-handbook/)。

若首次发布失败，确认 Pages 已设置为 GitHub Actions、仓库允许 Actions、`github-pages` 环境允许 main 分支部署，并检查实际工作流日志。Pages 不需要外部服务器或数据库。

## 2. 多用户独立学习模式

公共 GitHub 仓库只保存教程、图示及站点源码。正式教程的 YAML Front Matter 中三个学习字段固定为默认模板：

```yaml
---
read_date: null
is_read: false
mastery: null
---
```

所有用户独立记录，网站以教程 ID 为键，不使用文件路径。打开文档后阅读日期自动更新为当前当地日期（不可手动修改）；标记「已读」若尚无日期也会自动记录当地日期；阅读状态与掌握程度独立。改变控件即自动保存，统计、导航与知识首页「学习明细」显示当前模式的已保存记录。

| 模式 | 数据位置 | 使用方式 |
| --- | --- | --- |
| 本地学习（默认） | 当前浏览器 LocalStorage（ai-handbook-progress-v2） | 无需账号或授权，支持 JSON 备份 |
| GitHub 自动同步 | 用户自己的私有仓库 progress.json + 本地缓存 | 配置一次后自动保存凭据，连接、切回页面与编辑时自动双向同步 |

首次连接 GitHub 同步时，网站将本地已有记录智能合并到个人仓库（冲突默认保留云端记录）。后续的收藏、笔记、阅读进度及历史先写入按账号、仓库和分支隔离的浏览器队列，界面随即更新。旧配置自动恢复时，即使缺少仓库快照，也可继续编辑，修改会暂存到与当前配置绑定的队列，待 GitHub 验证仓库身份后同步。后台合并连续编辑，约 600 ms 防抖后提交，页面可见时每 45 秒自动拉取，切回页面或恢复联网时也会触发同步。首次手动连接、切换连接、导入或处理待同步数据时会暂时限制编辑。失败时按 2 秒至 60 秒退避重试。关闭页面后，已写入队列的修改会在下次打开网站时继续同步。断开连接前须完成或明确处理待同步修改。清理站点数据会删除未同步记录，请先导出 JSON 备份。共用浏览器时应使用独立配置文件。

### 首次启用 GitHub 同步

1. **新建私有仓库**：打开 [GitHub 创建仓库](https://github.com/new)，账号选自己，仓库名建议 `ai-handbook-progress`（可自定义），可见性选 **Private**，并勾选 **Add a README file** 初始化默认分支。
2. **生成细粒度令牌**：打开 [Fine-grained token 设置](https://github.com/settings/personal-access-tokens/new)，按如下配置后点击 **Generate token** 并复制：
   - **Token name**：`ai-handbook-progress`
   - **Resource owner**：你自己的 GitHub 账号（下图中 `dxlcf` 为示例）
   - **Expiration**：按需选择有效期
   - **Repository access**：`Only select repositories` → 仅选第 1 步仓库
   - **Permissions（Repositories）**：点击 **+ Add permissions** 添加 `Contents` 设为 **Read and write**（`Metadata` 保持 **Read-only**）
3. **连接即自动同步**：打开 [网站学习设置](https://dxlcf.github.io/ai-fullstack-handbook/#/settings)，填写个人仓库名与令牌并连接。首次连接会自动将本地已有学习记录与收藏合并写入 `progress.json`，并记住配置以便后续自动重连；跨设备时输入同一仓库名与令牌即可自动双向同步。

![GitHub 细粒度访问令牌配置示例](src/assets/github-token-guide.jpg)

仓库名与令牌仅保存在当前浏览器本地（`ai-handbook-github-sync-v1`），不会进入导出的 JSON 备份、公共仓库或构建产物；请勿在公共或他人设备上保存令牌。私人仓库须保持 Private 且仅授权给该专用仓库。旧版用于公共知识仓库的 Token 不应继续使用，建议撤销。

## 3. 个人知识管理与深度阅读

- **选中收藏与对应笔记**：阅读教程时选中正文（含跨段落普通文本及代码块内部文字），选区旁会就近弹出浮动操作栏，提供「收藏」与「记笔记」两个核心动作。每份笔记都与对应的选中收藏片段绑定，可随时点击已高亮原文或切换右侧「收藏笔记」面板定位原文、补充或编辑 Markdown 笔记（预览不执行 HTML、外部图片或可点击外链）及删除收藏。原文、前后上下文及偏移用于保守定位：若原文或上下文变化、匹配不唯一，保留摘录并提示失效，不错误绑定；暂不支持包含独立数学公式或图片的混合选区高亮。新版浏览器通过 CSS Custom Highlight API 恢复高亮；不支持该 API 的浏览器仍可浏览摘录、笔记和定位选区。
- **阅读历史和断点续读**：停留后自动记录最近阅读时间，滚动停止后静默保存章节和百分比；主页和「阅读历史」中的「继续阅读」可恢复位置，打开已有进度（≥ 5%）的教程时正文上方提供轻量的「继续上次位置」提示条。本地滚动停顿约 1 秒自动记录；GitHub 模式停顿约 6 秒且自动位置写入间隔至少约 30 秒，以降低 API 请求和 Git 提交频率，离开前未保存的位置可能未同步。章节变化时优先保持正确章节。
- **个人知识中心**提供「我的收藏」与「阅读历史」。「我的收藏」支持按关键词、是否含笔记与知识模块筛选，并可导出全部收藏与笔记为 Markdown。JSON 备份兼容开发版的整篇收藏、整篇笔记、多色标注及复习字段。

## 4. 个人数据格式、备份与同步

```json
{
  "schema_version": 2,
  "documents": {
    "RAG-07": {
      "read_date": "2026-12-02",
      "is_read": true,
      "mastery": "熟悉"
    }
  },
  "personal": {}
}
```

- 日期必须为真实有效的 YYYY-MM-DD 或 null，is_read 为布尔值，mastery 为了解、熟悉、精通或 null。缺少记录的教程显示默认值，不支持未知 schema 版本。
- 网站使用私有仓库中的 `progress.json` 或本地键 `ai-handbook-progress-v2` 统一以最新格式（`schema_version: 2`）存储学习记录，包含 `documents` 与以教程 ID 为键的 `personal` 对象（`favorite`、`favorite_at`、`note`、`annotations`、`last_read`、`resume`、`review_due`、`review_stage`），并兼容读取历史快照与忽略开发版 `tags` 字段。进度和个人记录独立校验及更新，不同个人字段的并发修改可保留，同字段冲突时拒绝覆盖。
- 单篇文档笔记最多 32000 字符、批注最多 4000 字符、摘录最多 2000 字符、单篇最多 300 条标注；不再限制整份文件总大小。建议定期导出 JSON 和 Markdown。
- 设置页折叠区支持导出当前 JSON 备份与预览式 JSON 导入；连接个人私有仓库时自动将本地记录与云端双向智能合并。默认采用「智能合并」，自动补充未记录的阅读进度、去重合并整篇与选段收藏/笔记并保留最新阅读历史，仅在同一字段存在不同内容时保留目标现有记录；手动导入时也可显式选择覆盖同 ID 记录。不会删除未出现在导入文件中的记录。
- GitHub 写入固定文件 progress.json。连接时验证当前用户、仓库所有者、Private 属性、可读性与默认分支；每次写入前重新验证仓库身份与可见性。若仓库改为公开、转移或默认分支变化，拒绝写入。
- 已连接时每次编辑首先持久化待同步变更，而非等待 GitHub。后台读取最新远端快照，按教程、字段及选段标注 ID 做三方合并，保留不同标注和其他字段的并发更新；同一字段冲突不覆盖云端，未提交的本地内容留在队列，可在学习设置中导出待同步明细、手动重试或确认保留云端版本。用文件 SHA 防止读取与写入之间的并发冲突，写入成功并缓存确认快照后才移除已确认队列项。可用时 Web Locks 串行化同浏览器多标签页的远端写入，配合 storage 事件刷新本地视图；不支持 Web Locks 的浏览器仍使用 GitHub SHA 保护，LocalStorage 本身不提供跨标签页事务保证。云端同步不是实时推送，实际跨设备可见时间取决于网络及轮询间隔。待同步明细备份不含凭据，单独用于查看和恢复冲突原文，不可直接作为 progress.json 导入。
- 私有仓库保存与公共网站发布完全分离，不会触发本公共知识库的 Pages 重建。仅维护知识或网站代码时触发原有部署流程。

### 教程重编号与旧记录迁移

README 和网站展示编号与永久学习记录键分离。后端教程的 YAML `doc_id` 保留合并前的稳定 ID，索引同时生成 `id`（存储键）与 `displayId`（展示编号）。已有备份、本地记录、远端进度和待同步队列无需改写。没有显式 `doc_id` 的未重编号教程沿用现有编号；以后调整编号前应先固定原稳定 ID。旧网页路径由 `src/lib/paths.ts` 中的映射兼容，不保留重复 Markdown。

旧 PY-03《Python 进阶机制》已并入新版 BE-01《编程基础与抽象机制》（稳定 ID PY-01），部分类型契约归入 BE-02。个人知识中心将 PY-03 的原记录单独展示并提供复制收藏与笔记的入口。复制只合并收藏、整篇笔记及摘录，不改变新教程的阅读进度、断点与复习状态；冲突时保留现有目标内容，旧记录始终可查看及导出，未能定位到新正文的摘录不会错误附着。新版旧路径兼容不等于 GitHub 上的旧文件仍存在；可从 Git 历史查看旧正文。

数据库模块重构后，原 DB-03/04/08 的稳定 ID 分别由新 DB-05/06/09 继承，阅读进度、收藏与笔记继续按原键使用。原 DB-01/02/05/06/07 退役，原文保留在[重构前版本](https://github.com/dxlcf/ai-fullstack-handbook/tree/c4280d7a04b074510d3154895b1e6e08607a11f9/docs/02-data)；旧个人记录按原键保留，在个人知识中心显示历史入口，不自动复制到新教程。新 DB-01/02/03/04/07/08 分别采用稳定 ID DB-10/11/12/13/14/15，待生成文件保留新专题入口，后续替换正文时不得改动稳定 ID。旧数据库网页路径兼容至主要对应的新专题（旧专题拆分时不代表所有内容已迁移）。

### 从开发版公共 YAML 迁移

如果其他分支或历史提交中的教程 YAML 保存了个人学习记录，可在已克隆仓库并安装网站依赖后运行以下命令。将 `<旧版提交SHA>` 替换为记录所在的提交。

```bash
cd website
npm run --silent export:legacy -- <旧版提交SHA> > ../legacy-progress.json
```

脚本读取指定历史版本的 README 索引和 Markdown YAML，仅导出非默认记录，不改动 Git 文件。不要提交该 JSON；在网站学习设置中将其导入本地或自己的私有仓库。旧数据如果曾提交到公共仓库，仍可能存在于 Git 历史、Fork 或缓存，迁移不会自动删除历史。

## 5. 本地开发

需要 Node.js 22.13 或更高版本（推荐 Node.js 22 LTS）。

```bash
cd website
npm install
npm test
npm run dev
npm run build
npm run preview
```

开发服务打印的 URL 包含 /ai-fullstack-handbook/ 基础路径。生成的 public/docs、public/catalog.json、public/search.json 和 dist 不应提交。第一次在有网络的开发环境安装依赖后，建议将 package-lock.json 提交并将工作流的 npm install 换成 npm ci，以固定传递依赖。

## 6. 内容维护与安全

- 新教程保存在原有模块目录，添加默认 YAML 属性并同步 README 知识索引；构建会检查重复 ID、缺少教程或非默认公共学习元数据。可运行 `python scripts/init-learning-metadata.py` 预览缺少头部的文档，加 `--apply` 才写入，已有 YAML 保留。
- 相对 Markdown 链接自动转换为站点内部路由，图片使用原有 `assets` 路径。表格、代码块和公式使用 Markdown/GFM 与 KaTeX 渲染。教程正文与个人笔记共享中文友好的 Markdown 解析配置：支持紧邻中文和标点的粗体、斜体（无需为渲染添加空格），支持行内公式 `$...$`、`\(...\)` 和独立公式块 `$$...$$`、`\[...\]`（推荐教程继续使用美元符号语法以保持 GitHub 等阅读器的兼容性）。公式仍使用 KaTeX 的非信任模式，代码中的字面公式标记不参与数学渲染。教程与个人笔记中的带语言标记代码块使用 rehype-highlight（基于 Highlight.js）进行语法高亮，颜色随站点浅色/深色主题切换；支持 Python、JavaScript、TypeScript、SQL、Bash、JSON、YAML、Dockerfile 等常见语言，未指定语言、纯文本和未知语言保留原始显示，不影响教程代码复制及选段收藏。依赖随站点构建打包，无需 CDN。
- 不执行原始 HTML，不加载外部图片或第三方 CDN。生产 CSP 限制资源和网络访问；令牌只向 api.github.com 发送，不进入公共仓库、日志、构建产物或导出的 JSON 备份。主题、本地学习记录及个人同步配置保存于浏览器 LocalStorage。
- HashRouter 保证 GitHub Pages 刷新子页面无需服务器重写。用户学习记录不会再修改公共教程。维护知识内容、图示及网站须遵循根目录 AGENTS.md。
- GitHub Pages、GitHub Free 私有仓库、公开仓库标准 Actions 和 REST API 在各自免费额度及使用规则内无需额外服务器、数据库或费用。

## 7. 参考资料

- [GitHub Pages 自定义部署](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [GitHub 细粒度访问令牌](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)
- [GitHub Contents API](https://docs.github.com/en/rest/repos/contents)
- [GitHub Repository API](https://docs.github.com/en/rest/repos/repos)
- [Vite 静态站点部署](https://vite.dev/guide/static-deploy.html)
- [React Markdown](https://github.com/remarkjs/react-markdown)
- [rehype-highlight](https://github.com/rehypejs/rehype-highlight)
- [CSS Custom Highlight API](https://developer.mozilla.org/en-US/docs/Web/API/CSS_Custom_Highlight_API)
- [Selection API](https://developer.mozilla.org/en-US/docs/Web/API/Selection)
