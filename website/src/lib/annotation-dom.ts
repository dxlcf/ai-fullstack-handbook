import { makeAnchor, resolveAnchor, type Anchor, type Annotation, type Color } from './personal.ts'

type Part = { node: Text; start: number; end: number }
const excluded = '.code-block, .katex, button, [aria-hidden="true"], script, style'
export function articleText(article: HTMLElement) {
  const walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT, {
    acceptNode: n => n.parentElement?.closest(excluded) || !(n.textContent?.length)
      ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
  })
  const parts: Part[] = []
  let text = ''
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const start = text.length
    text += node.textContent ?? ''
    parts.push({ node: node as Text, start, end: text.length })
  }
  return { text, parts }
}
export function selectionAnchor(article: HTMLElement, selection: Selection | null): Anchor | null {
  if (!selection || selection.isCollapsed || selection.rangeCount !== 1) return null
  const range = selection.getRangeAt(0)
  if (!article.contains(range.startContainer) || !article.contains(range.endContainer)) return null
  const startBlock = range.startContainer.parentElement?.closest('p,li,td,th,blockquote,h2,h3,h4,h5,h6')
  const endBlock = range.endContainer.parentElement?.closest('p,li,td,th,blockquote,h2,h3,h4,h5,h6')
  if (!startBlock || startBlock !== endBlock) return null
  const { text, parts } = articleText(article)
  const first = parts.find(p => p.node === range.startContainer)
  const last = parts.find(p => p.node === range.endContainer)
  if (!first || !last) return null
  const start = first.start + range.startOffset, end = last.start + range.endOffset
  if (range.toString() !== text.slice(start, end)) return null
  try { return makeAnchor(text, start, end) } catch { return null }
}
export function annotationRange(data: ReturnType<typeof articleText>, anchor: Anchor): Range | null {
  const start = resolveAnchor(data.text, anchor)
  if (start === null) return null
  const end = start + anchor.quote.length
  const first = data.parts.find(p => start >= p.start && start < p.end)
  const last = data.parts.find(p => end > p.start && end <= p.end)
  if (!first || !last) return null
  const range = document.createRange()
  range.setStart(first.node, start - first.start)
  range.setEnd(last.node, end - last.start)
  const block = first.node.parentElement?.closest('p,li,td,th,blockquote,h2,h3,h4,h5,h6')
  if (!block || block !== last.node.parentElement?.closest('p,li,td,th,blockquote,h2,h3,h4,h5,h6') || range.toString() !== anchor.quote) return null
  return range
}
type Registry = { set(name: string, highlight: unknown): void; delete(name: string): boolean }
function registry() {
  const scope = globalThis as unknown as { CSS?: { highlights?: Registry }; Highlight?: new (...ranges: Range[]) => unknown }
  return { highlights: scope.CSS?.highlights, Highlight: scope.Highlight }
}
export function supportsHighlights() {
  const api = registry()
  return Boolean(api.highlights && api.Highlight)
}
const names: Color[] = ['yellow','green','blue','pink','underline']
export function clearHighlights() {
  const { highlights } = registry()
  for (const c of names) highlights?.delete('handbook-' + c)
}
export function drawHighlights(article: HTMLElement, annotations: Annotation[]) {
  clearHighlights()
  const ranges = new Map<string, Range>()
  const missing: string[] = []
  const colors = new Map<Color, Range[]>()
  const data = articleText(article)
  for (const item of annotations) {
    const range = annotationRange(data, item.anchor)
    if (!range) { missing.push(item.id); continue }
    ranges.set(item.id, range)
    const list = colors.get(item.color) ?? []
    list.push(range); colors.set(item.color, list)
  }
  const { highlights, Highlight } = registry()
  if (highlights && Highlight) {
    for (const [color, list] of colors) highlights.set('handbook-' + color, new Highlight(...list))
  }
  return { ranges, missing }
}
export function scrollToRange(range: Range, select = false) {
  const rect = range.getBoundingClientRect()
  window.scrollBy({ top: rect.top - 145, behavior: 'smooth' })
  if (select) {
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
  }
}
