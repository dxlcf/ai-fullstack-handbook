import { makeAnchor, resolveAnchor, type Anchor, type Annotation, type Color } from './personal.ts'

type Part = { node: Text; start: number; end: number }
const excluded = '.code-header, .katex, button, [aria-hidden="true"], script, style'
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
  const { text, parts } = articleText(article)
  const overlapping = parts.filter(
    (p) =>
      range.comparePoint(p.node, p.node.length) >= 0 &&
      range.comparePoint(p.node, 0) <= 0 &&
      !(range.startContainer === p.node && range.startOffset === p.node.length) &&
      !(range.endContainer === p.node && range.endOffset === 0),
  )
  const first = overlapping[0]
  const last = overlapping[overlapping.length - 1]
  if (!first || !last) return null
  const start = first.start + (range.startContainer === first.node ? range.startOffset : 0)
  const end = last.start + (range.endContainer === last.node ? range.endOffset : last.node.length)
  if (end <= start) return null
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
  if (range.toString() !== anchor.quote) return null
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

export function hitTestHighlight(ranges: Map<string, Range>, clientX: number, clientY: number): string | null {
  let matched: string | null = null
  for (const [id, range] of ranges) {
    if (!range.startContainer.isConnected || !range.endContainer.isConnected) continue
    const rects = range.getClientRects()
    for (const rect of Array.from(rects)) {
      if (
        rect.width > 0 &&
        rect.height > 0 &&
        clientX >= rect.left - 2 &&
        clientX <= rect.right + 2 &&
        clientY >= rect.top - 2 &&
        clientY <= rect.bottom + 2
      ) {
        matched = id
      }
    }
  }
  return matched
}
