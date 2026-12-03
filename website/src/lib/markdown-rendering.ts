import type { ComponentProps } from 'react'
import type Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkCjkFriendly from 'remark-cjk-friendly'
import remarkMath from 'remark-math-extended'
import rehypeKatex from 'rehype-katex'
import rehypeSlug from 'rehype-slug'
import { codeHighlightPlugin } from './code-highlight.ts'

type RemarkPlugins = NonNullable<ComponentProps<typeof Markdown>['remarkPlugins']>
type RehypePlugins = NonNullable<ComponentProps<typeof Markdown>['rehypePlugins']>

// The parser handles CJK delimiter rules and TeX syntax before constructing
// the Markdown AST. No regex rewriting of source, code spans or link URLs.
export const REMARK_PLUGINS: RemarkPlugins = [
  remarkGfm,
  remarkCjkFriendly,
  [remarkMath, { singleDollarTextMath: true, backslashDelimiters: true }],
]

// Never enable trusted KaTeX commands or raw HTML. Notes do not add heading
// IDs, so they cannot compete with the article's table-of-contents anchors.
export const NOTE_REHYPE_PLUGINS: RehypePlugins = [
  [rehypeKatex, { trust: false, strict: 'warn' }],
  codeHighlightPlugin,
]

export const ARTICLE_REHYPE_PLUGINS: RehypePlugins = [
  rehypeSlug,
  ...NOTE_REHYPE_PLUGINS,
]
