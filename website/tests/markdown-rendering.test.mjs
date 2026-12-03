import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import Markdown from 'react-markdown'
import {
  REMARK_PLUGINS,
  ARTICLE_REHYPE_PLUGINS,
  NOTE_REHYPE_PLUGINS,
} from '../src/lib/markdown-rendering.ts'

const render = (source, plugins = ARTICLE_REHYPE_PLUGINS) =>
  renderToStaticMarkup(createElement(Markdown, {
    skipHtml: true,
    remarkPlugins: REMARK_PLUGINS,
    rehypePlugins: plugins,
  }, source))

test('Chinese bold adjacent to punctuation and text renders in articles and notes', () => {
  const source = '**超键（Superkey）**是能够唯一标识一个元组的属性集合。\n\n**候选键（Candidate Key）**是最小超键。\n\n普通**（重点）**文字。'
  for (const plugins of [ARTICLE_REHYPE_PLUGINS, NOTE_REHYPE_PLUGINS]) {
    const html = render(source, plugins)
    assert.match(html, /<strong>超键（Superkey）<\/strong>是能够/)
    assert.match(html, /<strong>候选键（Candidate Key）<\/strong>是最小超键/)
    assert.match(html, /普通<strong>（重点）<\/strong>文字/)
    assert.ok(!html.includes('**'))
  }
})

test('dollar-delimited inline math stays inside Chinese prose and emphasis', () => {
  const html = render('设$x^2$为平方，其中**公式 $D_1$**表示取值集合。')
  assert.match(html, /<p>设<span class="katex">/)
  assert.match(html, /<strong>公式 <span class="katex">/)
  assert.match(html, /<\/strong>表示取值集合。<\/p>/)
  assert.ok(!html.includes('katex-display'))
  assert.ok(!html.includes('katex-error'))
})

test('LaTeX parentheses render inline and brackets render as display math', () => {
  const source = '设\\(x^2\\)为平方。\n\n\\[\n\\frac{1}{2}x^2\n\\]\n\n结束。'
  for (const plugins of [ARTICLE_REHYPE_PLUGINS, NOTE_REHYPE_PLUGINS]) {
    const html = render(source, plugins)
    assert.match(html, /<p>设<span class="katex">/)
    assert.equal((html.match(/class="katex-display"/g) || []).length, 1)
    assert.ok(!html.includes('katex-error'))
    assert.match(html, /<p>结束。<\/p>/)
  }
})

test('existing dollar display math and GFM tables retain their layout', () => {
  const source = '| 符号 | 说明 |\n| --- | --- |\n| $O(n)$ | 复杂度 |\n\n$$\n\\{\\text{user\\_id}\\}\n$$'
  const html = render(source)
  assert.match(html, /<td><span class="katex">/)
  assert.equal((html.match(/class="katex-display"/g) || []).length, 1)
  assert.ok(!html.includes('katex-error'))
})

test('literal delimiters in code and escaped dollars stay literal', () => {
  const inline = '\x60**超键（Superkey）** $x$ \\(x\\)\x60'
  const fence = '\x60\x60\x60text\n**候选键（Candidate Key）**是 $x$ \\[x\\]\n\x60\x60\x60'
  const html = render(inline + '\n\n' + fence + '\n\n价格：\\$100。')
  assert.match(html, /<code>\*\*超键（Superkey）\*\* \$x\$ \\\(x\\\)<\/code>/)
  assert.match(html, /<pre><code class="language-text">\*\*候选键（Candidate Key）\*\*是 \$x\$ \\\[x\\\]/)
  assert.match(html, /价格：\$100。/)
  assert.ok(!html.includes('class="katex'))
})

test('notes retain non-trusted rendering and article heading anchors are separate', () => {
  const source = '## 示例\n\n<script>alert(1)</script>\n\n$x$'
  const article = render(source)
  const note = render(source, NOTE_REHYPE_PLUGINS)
  assert.match(article, /<h2 id="示例">示例<\/h2>/)
  assert.match(note, /<h2>示例<\/h2>/)
  assert.ok(!note.includes('<script>'))
  assert.match(note, /class="katex"/)
})
