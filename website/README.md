# AI 全栈开发交互式知识库 V3.0

网站使用 React、TypeScript、Vite、React Router、React Markdown、KaTeX、ECharts 与 YAML，使用 GitHub Pages 托管。原始知识文档仍保存在仓库 `docs/` 目录，README 是正式教程索引。前端仅在构建时复制文档和图示到发布目录，不维护第二份源文档。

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

所有用户独立记录，网站以教程 ID 为键，不使用文件路径。阅读日期可清空，勾选已读且日期为空时自动记录当地日期；阅读状态与掌握程度独立。改变控件即自动保存，统计、导航和学习中心显示当前模式的已保存记录。

| 模式 | 数据位置 | 使用方式 |
| --- | --- | --- |
| 本地学习（默认） | 当前浏览器 LocalStorage（ai-handbook-progress-v2） | 无需账号或授权，支持 JSON 备份 |
| GitHub 同步 | 用户自己的私有仓库 progress.json | 连接后自动写入，重新连接或刷新记录时获取跨设备进度 |

两种模式的数据独立：连接不会隐式上传本地记录，断开或刷新页面回到本地模式。连接的私有学习记录不缓存到本地；本地模式仅隔离到浏览器配置文件，共用浏览器时应使用独立配置文件。清理站点数据会丢失本地记录，请备份。

### 首次启用 GitHub 同步

1. **新建私有仓库**：打开 [GitHub 创建仓库](https://github.com/new)，账号选自己，仓库名建议 `ai-handbook-progress`（可自定义），可见性选 **Private**，并勾选 **Add a README file** 初始化默认分支。
2. **生成细粒度令牌**：打开 [Fine-grained token 设置](https://github.com/settings/personal-access-tokens/new)，按如下配置后点击 **Generate token** 并复制：
   - **Token name**：`ai-handbook-progress`
   - **Resource owner**：你自己的 GitHub 账号（下图中 `dxlcf` 为示例）
   - **Expiration**：按需选择有效期
   - **Repository access**：`Only select repositories` → 仅选第 1 步仓库
   - **Permissions（Repositories）**：点击 **+ Add permissions** 添加 `Contents` 设为 **Read and write**（`Metadata` 保持 **Read-only**）
3. **连接与迁移**：打开 [网站学习设置](https://dxlcf.github.io/ai-fullstack-handbook/#/settings)，填写个人仓库名与令牌并连接。首次保存会自动创建 `progress.json`；如需迁移本地记录，连接后主动点击合并；跨设备时输入同一仓库名与令牌即可同步。

![GitHub 细粒度访问令牌配置示例](src/assets/github-token-guide.jpg)

令牌仅保存在当前页面内存中，刷新或关闭页面后需重新连接；私人仓库须保持 Private 且仅授权给该专用仓库。旧版用于公共知识仓库的 Token 不应继续使用，建议撤销。

## 3. 个人知识管理与深度阅读（V3.0）

- **收藏**：教程标题旁的星标按钮一键收藏或取消；左侧「我的收藏」按模块、掌握程度、标签和文本检索。
- **高亮与划线批注**：选中正文同一段落中的文字，在底部浮动工具栏选择四种颜色或划线，也可添加段落批注。右侧「标注」支持定位、修改颜色和批注、删除。原文、前后上下文及偏移用于保守定位：若原文或上下文变化、匹配不唯一，保留摘录并提示失效，不错误绑定。当前支持普通文本（含行内代码），暂不支持跨段落、公式、独立代码块或图片。新版浏览器通过 CSS Custom Highlight API 恢复高亮；不支持该 API 的浏览器仍可浏览摘录、批注和定位选区。
- **文档笔记**：右侧「笔记」可输入 Markdown（含代码块），编辑/预览切换；停顿后自动保存（本地约 0.9 秒、GitHub 约 2.5 秒），失焦时尝试立即保存。保存失败保留当前草稿并提示重试；请在离开教程前确认保存，刷新或关闭时未保存草稿会触发浏览器警告。预览不执行 HTML、外部图片或可点击外链。
- **标签**：右侧「管理」添加/删除个人标签；左侧「我的标签」跨模块筛选。
- **阅读历史和断点续读**：停留后记录最近阅读时间，滚动停止后保存章节和百分比；主页和阅读历史中的「继续阅读」可恢复位置。右侧可手动保存或恢复。本地滚动停顿约 1 秒自动记录；GitHub 模式停顿约 6 秒且自动位置写入间隔至少约 30 秒，以降低 API 请求和 Git 提交频率，离开前未保存的位置可能未同步。章节变化时优先保持正确章节。
- **复习中心**：通过管理面板加入计划，按当地日期显示到期任务；「已掌握」延长间隔，「需要再看」安排次日。间隔为 1、3、7、14、30、60 天，支持移出计划。属于轻量教程级复习，不包含独立闪卡或双向知识图谱。
- **个人知识中心**：六个独立入口，支持按模块、掌握程度、个人标签及笔记/摘录文字筛选。可导出全部文档笔记、摘录、批注和标签为 Markdown；JSON 备份包含全部个人记录。

## 4. 个人数据格式、备份与同步

```json
{
  "schema_version": 1,
  "documents": {
    "RAG-07": {
      "read_date": "2026-12-02",
      "is_read": true,
      "mastery": "熟悉"
    }
  }
}
```

- 日期必须为真实有效的 YYYY-MM-DD 或 null，is_read 为布尔值，mastery 为了解、熟悉、精通或 null。缺少记录的教程显示默认值。JSON 最大 512 KiB，不支持未知 schema 版本。
- V3 继续使用同一个 progress.json 与本地键 ai-handbook-progress-v2，旧版 schema_version: 1 直接兼容；首次保存个人知识记录时升级为 schema_version: 2，保留 documents 并新增以教程 ID 为键的 personal 对象，包含 favorite、favorite_at、note、tags、annotations、last_read、resume、review_due、review_stage。进度和个人记录独立校验及更新；不同个人字段的并发修改可保留，同字段冲突拒绝覆盖。旧版 V2 网站不支持新格式，请使用新版。使用单一文件便于原子更新、统一备份和既有仓库无缝升级；不额外创建私有仓库或授权权限。
- 单篇文档笔记最多 32000 字符、批注最多 4000 字符、摘录最多 2000 字符、单篇最多 300 条标注、30 个长度不超过 40 字符的标签；整份文件仍受 512 KiB 限制，设置页显示已用空间。建议定期导出 JSON 和 Markdown。
- 设置页支持导出当前模式、本地备份、JSON 导入、主动合并本地记录到个人仓库（进度与个人知识记录分别按教程 ID 合并）。默认保留目标的同 ID 冲突记录；可显式选择覆盖并确认。不会删除未出现在导入文件中的记录。
- GitHub 写入固定文件 progress.json。连接时验证当前用户、仓库所有者、Private 属性、可读性与默认分支；每次写入前重新验证仓库身份与可见性。若仓库改为公开、转移或默认分支变化，拒绝写入。
- 每次编辑读取远端最新快照，仅更新指定教程 ID；如果同一记录已经被其他设备修改，拒绝覆盖并提示刷新。使用文件 SHA 防止读取与写入之间的并发冲突，不自动覆盖；其他教程的更新予以保留。失败时不声称保存成功，需要用户重试或重新连接。各次写入串行执行。浏览器本地使用 storage 事件及写入前基线检查处理常见的多标签页更新，LocalStorage 不提供跨标签页事务保证。
- 私有仓库保存与公共网站发布完全分离，不会触发本公共知识库的 Pages 重建。仅维护知识或网站代码时触发原有部署流程。

### 从旧版公共 YAML 迁移

V2 升级前核验 86 篇正式教程的 Git blob 与初次初始化版本完全一致，三个字段均保持默认值，未发现需迁移的实际记录，因此本次不改动任何教程文件。

如果此前其他分支或历史提交中存在 V1 的非默认学习数据，可在已克隆仓库且安装网站依赖后运行（替换旧版本提交 ID）：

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
- 相对 Markdown 链接自动转换为站点内部路由，图片继续使用原有 assets 路径；表格、代码块和美元符号分隔的数学公式使用 Markdown/GFM 与 KaTeX 渲染。站点保留上一版 UI 设计。
- 不执行原始 HTML，不加载外部图片或第三方 CDN。生产 CSP 限制资源和网络访问；令牌只向 api.github.com 发送，不进入公共仓库、日志、持久化浏览器存储或导出的备份。主题与本地模式学习记录可以使用 LocalStorage。
- HashRouter 保证 GitHub Pages 刷新子页面无需服务器重写。用户学习记录不会再修改公共教程。维护知识内容、图示及网站须遵循根目录 AGENTS.md。
- GitHub Pages、GitHub Free 私有仓库、公开仓库标准 Actions 和 REST API 在各自免费额度及使用规则内无需额外服务器、数据库或费用。

## 7. 参考资料

- [GitHub Pages 自定义部署](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [GitHub 细粒度访问令牌](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)
- [GitHub Contents API](https://docs.github.com/en/rest/repos/contents)
- [GitHub Repository API](https://docs.github.com/en/rest/repos/repos)
- [Vite 静态站点部署](https://vite.dev/guide/static-deploy.html)
- [React Markdown](https://github.com/remarkjs/react-markdown)
- [CSS Custom Highlight API](https://developer.mozilla.org/en-US/docs/Web/API/CSS_Custom_Highlight_API)
- [Selection API](https://developer.mozilla.org/en-US/docs/Web/API/Selection)
