# AI 全栈开发交互式知识库

网站使用 React、TypeScript、Vite、React Router、React Markdown、KaTeX、ECharts 与 YAML，使用 GitHub Pages 托管。原始知识文档仍保存在仓库 `docs/` 目录，README 是正式教程索引。前端仅在构建时复制文档和图示到发布目录，不维护第二份源文档。

## 1. 首次部署

1. 进入 [仓库 Pages 设置](https://github.com/dxlcf/ai-fullstack-handbook/settings/pages)，在 **Build and deployment → Source** 选择 **GitHub Actions**。
2. 进入 [Actions](https://github.com/dxlcf/ai-fullstack-handbook/actions)，选择 **Build and deploy knowledge website**，点击 **Run workflow**，分支选择 `main`。如果首次提交已触发工作流，可检查该次运行，必要时重新运行。
3. Build 作业将安装依赖、运行单元测试、生成索引、进行 TypeScript 检查并构建站点；Deploy 作业将发布到 Pages。只有 `main` 分支可以执行发布。
4. 发布成功后访问 [在线知识库](https://dxlcf.github.io/ai-fullstack-handbook/)。

若首次发布失败，确认 Pages 已设置为 GitHub Actions、仓库允许 Actions、`github-pages` 环境允许 main 分支部署，并检查实际工作流日志。Pages 不需要外部服务器或数据库。

## 2. 学习记录

正式教程的第一个 YAML Front Matter 包含：

```yaml
---
read_date: null
is_read: false
mastery: null
---
```

- 阅读日期：有效的 YYYY-MM-DD 或 null；勾选已读且日期为空时自动记录浏览器当地日期。
- 阅读状态：布尔值，取消勾选不会清空日期。
- 掌握程度：了解、熟悉、精通或 null（尚未评估）。
- 三个属性可以独立修改；必须点击保存，才会在 GitHub 创建提交。

首次使用时进入网站的「系统设置」，创建并输入自己的 [fine-grained personal access token](https://github.com/settings/personal-access-tokens/new)。仅选择 dxlcf/ai-fullstack-handbook 仓库，Contents 权限为 Read and write，Metadata 为 Read-only，不授予其他权限；建议有效期 30 天。

网站会验证身份及文档读取权限，真正的写入权限由 GitHub 在保存时验证。令牌仅存于页面内存，刷新或关闭标签页后需要重新输入。不要将令牌发送到聊天工具或写入文件。Contents 写权限是仓库级权限，不是三字段级权限；仅在确认网站代码可信后授权。可随时在 GitHub 撤销令牌。

仓库为公开仓库：学习记录和提交历史公开，所有访客看到的是同一份记录。它不是多用户独立学习系统。

## 3. 保存行为

阅读页及学习中心均提供日期选择器、已读复选框、掌握程度单选下拉和保存按钮。写入前通过 Contents API 获取最新文件及 SHA，检查学习记录是否与编辑时的基线一致；若其他设备已修改学习属性，会阻止覆盖并提示重新加载。其他正文变动会保留，写入时仅重新序列化 YAML 头部，头部之后的正文字节不变。GitHub 的 SHA 校验防止读写之间发生并发覆盖。

保存成功后，当前会话中的导航和统计立即更新；其他访客及设备在下次 Pages 发布后获取最新公开索引。已授权的单篇阅读/编辑会直接获取最新 GitHub 内容。如果 API 失败，则回退为只读的已发布版本。

## 4. 本地开发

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

## 5. 内容维护与安全

- 新教程保存在原有模块目录，添加默认学习元数据，并同步 README 知识索引；脚本会发现索引缺失或重复 ID 等问题。可运行 `python scripts/init-learning-metadata.py` 预览没有头部的文档，加 `--apply` 才写入，已有 YAML 始终保留。
- 相对 Markdown 链接自动转换为站点内部路由，图片继续使用原有 assets 路径；表格、代码块和美元符号分隔的数学公式使用 Markdown/GFM 与 KaTeX 渲染。
- 为避免将仓库内容解释为脚本，原始 HTML 不执行，外部图片不在授权页面加载；原文可通过 GitHub 链接查看。站点不依赖第三方 CDN，生产构建使用 CSP，GitHub API 请求只向 api.github.com 发送令牌。主题偏好可以存储在 LocalStorage，令牌不存储。
- 站点使用 HashRouter，GitHub Pages 刷新子页面无需服务器重写规则。新增教程或学习记录提交到 main 后，Actions 自动重建索引和站点。
- Markdown 内容和图示的维护规范仍遵循根目录 AGENTS.md。

## 6. 参考资料

- [GitHub Pages 自定义部署](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [GitHub Contents API](https://docs.github.com/en/rest/repos/contents)
- [Vite 静态站点部署](https://vite.dev/guide/static-deploy.html)
- [React Markdown](https://github.com/remarkjs/react-markdown)
