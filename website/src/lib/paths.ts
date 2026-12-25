export const REPO = 'dxlcf/ai-fullstack-handbook'
export const BRANCH = 'main'
export const GITHUB = 'https://github.com/' + REPO
export const DOC_PATH = /^docs\/\d{2}-[a-z0-9-]+\/\d{2}-[a-z0-9-]+\.md$/
export const SHARE_PATH = /^shares\/[a-z0-9][a-z0-9-]*\.md$/
export const DAILY_PATH = /^daily\/(?:\d{4}\/)?\d{4}-\d{2}-\d{2}\.md$/
// Historic online routes remain valid without keeping duplicate Markdown files.
export const DOC_ALIASES: Readonly<Record<string, string>> = Object.freeze({
  "docs/02-python/01-python-fundamentals.md": "docs/03-backend/01-programming-fundamentals.md",
  "docs/02-python/02-objects-and-typing.md": "docs/03-backend/02-objects-and-typing.md",
  "docs/02-python/03-advanced-python.md": "docs/03-backend/01-programming-fundamentals.md",
  "docs/02-python/04-concurrency.md": "docs/03-backend/04-concurrency.md",
  "docs/02-python/05-python-engineering.md": "docs/03-backend/03-environment-and-dependencies.md",
  "docs/03-data/01-relational-model-and-sql.md": "docs/02-data/01-relational-data-modeling.md",
  "docs/02-data/01-relational-model-and-sql.md": "docs/02-data/01-relational-data-modeling.md",
  "docs/03-data/02-postgresql.md": "docs/02-data/03-indexes-and-query-optimization.md",
  "docs/02-data/02-postgresql.md": "docs/02-data/03-indexes-and-query-optimization.md",
  "docs/03-data/03-redis.md": "docs/02-data/05-key-value-storage-and-caching.md",
  "docs/02-data/03-redis.md": "docs/02-data/05-key-value-storage-and-caching.md",
  "docs/03-data/04-file-and-object-storage.md": "docs/02-data/06-file-and-object-storage.md",
  "docs/02-data/04-file-and-object-storage.md": "docs/02-data/06-file-and-object-storage.md",
  "docs/03-data/05-vector-storage-and-pgvector.md": "docs/02-data/07-vector-storage-and-retrieval.md",
  "docs/02-data/05-vector-storage-and-pgvector.md": "docs/02-data/07-vector-storage-and-retrieval.md",
  "docs/03-data/06-search-engines.md": "docs/02-data/08-full-text-search.md",
  "docs/02-data/06-search-engines.md": "docs/02-data/08-full-text-search.md",
  "docs/03-data/07-mysql.md": "docs/02-data/01-relational-data-modeling.md",
  "docs/02-data/07-mysql.md": "docs/02-data/01-relational-data-modeling.md",
  "docs/03-data/08-document-and-graph-databases.md": "docs/02-data/09-document-and-graph-databases.md",
  "docs/02-data/08-document-and-graph-databases.md": "docs/02-data/09-document-and-graph-databases.md",
  "docs/04-backend/01-api-design.md": "docs/03-backend/05-api-design.md",
  "docs/04-backend/01-programming-fundamentals.md": "docs/03-backend/01-programming-fundamentals.md",
  "docs/04-backend/02-objects-and-typing.md": "docs/03-backend/02-objects-and-typing.md",
  "docs/04-backend/02-pydantic.md": "docs/03-backend/06-pydantic.md",
  "docs/04-backend/03-environment-and-dependencies.md": "docs/03-backend/03-environment-and-dependencies.md",
  "docs/04-backend/03-fastapi.md": "docs/03-backend/07-fastapi.md",
  "docs/04-backend/04-concurrency.md": "docs/03-backend/04-concurrency.md",
  "docs/04-backend/04-orm-and-migrations.md": "docs/03-backend/08-orm-and-migrations.md",
  "docs/04-backend/05-authentication-and-authorization.md": "docs/03-backend/09-authentication-and-authorization.md",
  "docs/04-backend/06-background-jobs.md": "docs/03-backend/10-background-jobs.md",
  "docs/04-backend/07-streaming-apis.md": "docs/03-backend/11-streaming-apis.md",
  "docs/04-backend/08-backend-architecture.md": "docs/03-backend/12-backend-architecture.md",
  "docs/05-frontend/01-html-css.md": "docs/04-frontend/01-html-css.md",
  "docs/05-frontend/02-javascript.md": "docs/04-frontend/02-javascript.md",
  "docs/05-frontend/03-typescript.md": "docs/04-frontend/03-typescript.md",
  "docs/05-frontend/04-browser-and-web-api.md": "docs/04-frontend/04-browser-and-web-api.md",
  "docs/05-frontend/05-react.md": "docs/04-frontend/05-react.md",
  "docs/05-frontend/06-frontend-application.md": "docs/04-frontend/06-frontend-application.md",
  "docs/05-frontend/07-frontend-toolchain.md": "docs/04-frontend/07-frontend-toolchain.md",
  "docs/05-frontend/08-ai-product-ui.md": "docs/04-frontend/08-ai-product-ui.md",
  "docs/05-frontend/09-data-visualization.md": "docs/04-frontend/09-data-visualization.md",
  "docs/05-frontend/10-nextjs.md": "docs/04-frontend/10-nextjs.md",
  "docs/06-llm/01-ml-dl-foundations.md": "docs/05-llm/01-ml-dl-foundations.md",
  "docs/06-llm/02-transformer-and-llm.md": "docs/05-llm/02-transformer-and-llm.md",
  "docs/06-llm/03-generation-and-inference.md": "docs/05-llm/03-generation-and-inference.md",
  "docs/06-llm/04-model-apis-and-sdks.md": "docs/05-llm/04-model-apis-and-sdks.md",
  "docs/06-llm/05-prompt-engineering.md": "docs/05-llm/05-prompt-engineering.md",
  "docs/06-llm/06-structured-output-and-tool-calling.md": "docs/05-llm/06-structured-output-and-tool-calling.md",
  "docs/06-llm/07-embeddings.md": "docs/05-llm/07-embeddings.md",
  "docs/06-llm/08-context-engineering.md": "docs/05-llm/08-context-engineering.md",
  "docs/06-llm/09-multimodal-models.md": "docs/05-llm/09-multimodal-models.md",
  "docs/06-llm/10-llm-evaluation.md": "docs/05-llm/10-llm-evaluation.md",
  "docs/06-llm/11-model-gateway.md": "docs/05-llm/11-model-gateway.md",
  "docs/06-llm/12-training-and-finetuning.md": "docs/05-llm/12-training-and-finetuning.md",
  "docs/07-rag/01-rag-architecture.md": "docs/06-rag/01-rag-architecture.md",
  "docs/07-rag/02-document-ingestion.md": "docs/06-rag/02-document-ingestion.md",
  "docs/07-rag/03-retrieval-and-query.md": "docs/06-rag/03-retrieval-and-query.md",
  "docs/07-rag/04-reranking.md": "docs/06-rag/04-reranking.md",
  "docs/07-rag/05-grounded-generation.md": "docs/06-rag/05-grounded-generation.md",
  "docs/07-rag/06-rag-evaluation.md": "docs/06-rag/06-rag-evaluation.md",
  "docs/07-rag/07-advanced-rag.md": "docs/06-rag/07-advanced-rag.md",
  "docs/08-agent/01-agent-fundamentals.md": "docs/07-agent/01-agent-fundamentals.md",
  "docs/08-agent/02-planning-and-workflows.md": "docs/07-agent/02-planning-and-workflows.md",
  "docs/08-agent/03-agent-tools.md": "docs/07-agent/03-agent-tools.md",
  "docs/08-agent/04-state-and-memory.md": "docs/07-agent/04-state-and-memory.md",
  "docs/08-agent/05-langchain.md": "docs/07-agent/05-langchain.md",
  "docs/08-agent/06-langgraph.md": "docs/07-agent/06-langgraph.md",
  "docs/08-agent/07-agent-harness.md": "docs/07-agent/07-agent-harness.md",
  "docs/08-agent/08-mcp.md": "docs/07-agent/08-mcp.md",
  "docs/08-agent/09-multi-agent.md": "docs/07-agent/09-multi-agent.md",
  "docs/08-agent/10-agent-evaluation.md": "docs/07-agent/10-agent-evaluation.md",
  "docs/08-agent/11-agent-skills.md": "docs/07-agent/11-agent-skills.md",
  "docs/08-agent/12-agent-infrastructure.md": "docs/07-agent/12-agent-infrastructure.md",
  "docs/08-agent/13-self-evolving-agents.md": "docs/07-agent/13-self-evolving-agents.md",
  "docs/08-agent/14-agentic-rl.md": "docs/07-agent/14-agentic-rl.md",
  "docs/09-engineering/01-software-testing.md": "docs/08-engineering/01-software-testing.md",
  "docs/09-engineering/02-observability.md": "docs/08-engineering/02-observability.md",
  "docs/09-engineering/03-application-security.md": "docs/08-engineering/03-application-security.md",
  "docs/09-engineering/04-ai-security.md": "docs/08-engineering/04-ai-security.md",
  "docs/09-engineering/05-docker-and-compose.md": "docs/08-engineering/05-docker-and-compose.md",
  "docs/09-engineering/06-cloud-and-reverse-proxy.md": "docs/08-engineering/06-cloud-and-reverse-proxy.md",
  "docs/09-engineering/07-ci-cd.md": "docs/08-engineering/07-ci-cd.md",
  "docs/09-engineering/08-model-serving.md": "docs/08-engineering/08-model-serving.md",
  "docs/09-engineering/09-kubernetes.md": "docs/08-engineering/09-kubernetes.md",
  "docs/09-engineering/10-ai-assisted-development.md": "docs/08-engineering/10-ai-assisted-development.md",
  "docs/10-system-design/01-system-design-foundations.md": "docs/09-system-design/01-system-design-foundations.md",
  "docs/10-system-design/02-reliability-and-performance.md": "docs/09-system-design/02-reliability-and-performance.md",
  "docs/10-system-design/03-distributed-systems.md": "docs/09-system-design/03-distributed-systems.md",
  "docs/10-system-design/04-ai-system-architecture.md": "docs/09-system-design/04-ai-system-architecture.md",
  "docs/11-industrial-ai/01-industrial-systems-and-data.md": "docs/10-industrial-ai/01-industrial-systems-and-data.md",
  "docs/11-industrial-ai/02-industrial-model-integration.md": "docs/10-industrial-ai/02-industrial-model-integration.md",
  "docs/11-industrial-ai/03-industrial-ai-applications.md": "docs/10-industrial-ai/03-industrial-ai-applications.md",
  "docs/11-industrial-ai/04-industrial-ai-governance.md": "docs/10-industrial-ai/04-industrial-ai-governance.md",
  "docs/11-industrial-ai/05-embodied-agents.md": "docs/10-industrial-ai/05-embodied-agents.md"
})
export const canonicalDocPath = (path: string) => Object.prototype.hasOwnProperty.call(DOC_ALIASES, path) ? DOC_ALIASES[path] : path
export const encodePath = (path: string) => path.split('/').map(encodeURIComponent).join('/')
export function docRoute(path: string) {
  if (path.startsWith('shares/')) {
    return '/shares/' + encodeURIComponent(path.replace(/^shares\//, '').replace(/\.md$/, ''))
  }
  if (path.startsWith('daily/')) {
    return '/daily/' + encodePath(path.replace(/^daily\//, '').replace(/\.md$/, ''))
  }
  return '/doc/' + encodePath(canonicalDocPath(path).replace(/^docs\//, ''))
}
export function assertDocPath(path: string) {
  if (!DOC_PATH.test(path)) throw new Error('不允许修改该文档路径')
}
export function resolveDocLink(href: string, source: string, known: ReadonlySet<string>) {
  if (href.startsWith('#')) return { kind: 'route' as const, url: docRoute(source) + href }
  try {
    const target = new URL(href, 'https://handbook.invalid/' + source)
    if (target.origin !== 'https://handbook.invalid') {
      return /^(https?:|mailto:)$/.test(target.protocol) ? { kind: 'external' as const, url: target.href } : null
    }
    const path = canonicalDocPath(decodeURIComponent(target.pathname.slice(1)))
    if (known.has(path)) return { kind: 'route' as const, url: docRoute(path) + target.hash }
    return { kind: 'external' as const, url: GITHUB + '/blob/' + BRANCH + '/' + encodePath(path) + target.hash }
  } catch { return null }
}
const ALLOWED_IMAGE_PATH = /^(?:docs\/\d{2}-[a-z0-9-]+\/assets\/|shares\/assets\/|daily\/(?:\d{4}\/)?assets\/)/
export function resolveImage(src: string, source: string, base: string) {
  try {
    const target = new URL(src, 'https://handbook.invalid/' + source)
    if (target.origin !== 'https://handbook.invalid') return undefined
    const path = decodeURIComponent(target.pathname.slice(1))
    if (!ALLOWED_IMAGE_PATH.test(path) || !/\.(svg|png|jpe?g|gif|webp|avif)$/i.test(path) || path.split('/').some(s => s === '..' || s === '.')) return undefined
    return base + encodePath(path)
  } catch { return undefined }
}
