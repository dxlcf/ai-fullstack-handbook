import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import Markdown from 'react-markdown'
import { REMARK_PLUGINS } from '../src/lib/markdown-rendering.ts'
import rehypeKatex from 'rehype-katex'
import { codeHighlightPlugin } from '../src/lib/code-highlight.ts'

const fence = (language, code) => '\x60\x60\x60' + language + '\n' + code + '\n\x60\x60\x60'
const render = (source, highlight = true) =>
  renderToStaticMarkup(createElement(Markdown, {
    skipHtml: true,
    remarkPlugins: REMARK_PLUGINS,
    rehypePlugins: highlight ? [rehypeKatex, codeHighlightPlugin] : [rehypeKatex],
  }, source))

function codeBody(html) {
  const match = html.match(/<pre><code(?: [^>]*)?>([\s\S]*?)<\/code><\/pre>/)
  assert.ok(match, 'expected a fenced code block')
  return match[1]
}

test('highlight common tutorial languages, preserving text and language labels', () => {
  const examples = [
    ['python', 'from sqlalchemy import select\n\nstmt = (\n    select(DocumentChunk)\n    .limit(5)\n)\n# 中文注释\nprint("<a> & b")'],
    ['javascript', 'const greeting = "hello";'],
    ['typescript', 'const count: number = 5;'],
    ['sql', 'SELECT name FROM documents WHERE id = 5;'],
    ['bash', 'echo "hello"'],
    ['json', '{"enabled": true, "count": 5}'],
    ['yaml', 'enabled: true\ncount: 5'],
    ['dockerfile', 'FROM python:3.12\nRUN pip install fastapi'],
    ['http', 'GET /api HTTP/1.1\nHost: example.com'],
  ]
  for (const [language, code] of examples) {
    const source = fence(language, code)
    const highlighted = render(source)
    assert.ok(highlighted.includes('language-' + language), language)
    assert.match(highlighted, /<span class="hljs-/, language)
    const withoutTokens = codeBody(highlighted).replace(/<\/?span\b[^>]*>/g, '')
    assert.equal(withoutTokens, codeBody(render(source, false)), language)
  }
})

test('plain text, unknown languages, and unlabeled code remain unchanged', () => {
  for (const language of ['', 'text', 'txt', 'plaintext', 'output', 'mermaid', 'unknown-grammar']) {
    const source = fence(language, 'a = "<x> & y"\n    123')
    assert.equal(codeBody(render(source)), codeBody(render(source, false)), language)
  }
})

test('inline code and KaTeX math are not syntax highlighted', () => {
  const source = 'Inline \x60select(x)\x60 and $x^2$\n\n$$\nx^2 + y^2\n$$'
  assert.equal(render(source), render(source, false))
  assert.match(render(source), /class="katex-display"/)
})
