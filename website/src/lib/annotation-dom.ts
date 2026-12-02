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
  highlights?.delete('handbook-draft')
}
export function drawHighlights(article: HTMLElement, annotations: Annotation[], draftAnchor: Anchor | null = null) {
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
    if (draftAnchor) {
      const draftRange = annotationRange(data, draftAnchor)
      if (draftRange) highlights.set('handbook-draft', new Highlight(draftRange))
    }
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

export type SelectionRect = { left: number; top: number; right: number; bottom: number; width: number; height: number }
export type RangeGeometry = { bounding: SelectionRect; first: SelectionRect; last: SelectionRect }
export type PopoverPosition = {
  visible: boolean
  left: number
  top: number
  placement: 'top' | 'bottom' | 'center'
  arrowX: number | null
}

function toRect(r: { left: number; top: number; right: number; bottom: number; width: number; height: number }): SelectionRect {
  return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }
}

export function rangeGeometry(range: Range | null): RangeGeometry | null {
  if (!range || !range.startContainer.isConnected || !range.endContainer.isConnected) return null
  const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0.5 && r.height > 0.5)
  if (!rects.length) {
    const box = range.getBoundingClientRect()
    if (box.width <= 0.5 && box.height <= 0.5) return null
    const rect = toRect(box)
    return { bounding: rect, first: rect, last: rect }
  }
  let left = rects[0].left
  let top = rects[0].top
  let right = rects[0].right
  let bottom = rects[0].bottom
  for (let i = 1; i < rects.length; i++) {
    const r = rects[i]
    if (r.left < left) left = r.left
    if (r.top < top) top = r.top
    if (r.right > right) right = r.right
    if (r.bottom > bottom) bottom = r.bottom
  }
  return {
    bounding: { left, top, right, bottom, width: right - left, height: bottom - top },
    first: toRect(rects[0]),
    last: toRect(rects[rects.length - 1]),
  }
}

export function resolveAnchorRange(article: HTMLElement, anchor: Anchor): Range | null {
  return annotationRange(articleText(article), anchor)
}

export function selectionFocusEdge(selection: Selection | null, range: Range): 'start' | 'end' {
  if (!selection || !selection.focusNode || !selection.anchorNode) return 'end'
  if (selection.focusNode === range.startContainer && selection.focusOffset === range.startOffset) {
    const sameAsEnd = selection.focusNode === range.endContainer && selection.focusOffset === range.endOffset
    return sameAsEnd ? 'end' : 'start'
  }
  return 'end'
}

function clamp(min: number, val: number, max: number) {
  return Math.max(min, Math.min(max, val))
}

export function computePopoverPosition(
  target: RangeGeometry | null,
  popoverSize: { width: number; height: number },
  viewport: { width: number; height: number; topSafe: number; topOffset?: number },
  options: {
    mode: 'bar' | 'composer'
    focusEdge?: 'start' | 'end'
    preferBelow?: boolean
    keepVisibleWhenOffscreen?: boolean
  },
): PopoverPosition {
  const vTopOffset = viewport.topOffset ?? 0
  const margin = 12
  const gap = 10
  const minTop = Math.max(vTopOffset + margin, viewport.topSafe)
  const maxBottom = vTopOffset + viewport.height - margin
  const maxTop = Math.max(minTop, maxBottom - popoverSize.height)
  const maxLeft = Math.max(margin, viewport.width - popoverSize.width - margin)

  if (!target) {
    if (!options.keepVisibleWhenOffscreen) {
      return { visible: false, left: 0, top: 0, placement: 'center', arrowX: null }
    }
    return {
      visible: true,
      left: Math.round(clamp(margin, (viewport.width - popoverSize.width) / 2, maxLeft)),
      top: Math.round(clamp(minTop, vTopOffset + (viewport.height - popoverSize.height) / 2, maxTop)),
      placement: 'center',
      arrowX: null,
    }
  }

  const offTop = target.bounding.bottom < minTop - 24
  const offBottom = target.bounding.top > maxBottom + 24
  if (offTop || offBottom) {
    if (!options.keepVisibleWhenOffscreen) {
      return { visible: false, left: 0, top: 0, placement: 'center', arrowX: null }
    }
    return {
      visible: true,
      left: Math.round(clamp(margin, (viewport.width - popoverSize.width) / 2, maxLeft)),
      top: Math.round(clamp(minTop, vTopOffset + (viewport.height - popoverSize.height) / 2, maxTop)),
      placement: 'center',
      arrowX: null,
    }
  }

  const singleLine = target.bounding.height <= 42
  const aboveAnchor = singleLine ? target.bounding : target.first
  const belowAnchor = singleLine ? target.bounding : target.last
  const topAbove = (options.mode === 'composer' ? target.bounding.top : aboveAnchor.top) - popoverSize.height - gap
  const topBelow = (options.mode === 'composer' ? target.bounding.bottom : belowAnchor.bottom) + gap
  const fitsAbove = topAbove >= minTop && aboveAnchor.top <= maxBottom
  const fitsBelow = topBelow <= maxTop && belowAnchor.bottom >= minTop

  let prefer: 'top' | 'bottom'
  if (options.mode === 'composer') {
    prefer = 'bottom'
  } else if (options.preferBelow) {
    prefer = 'bottom'
  } else if (singleLine || options.focusEdge === 'start') {
    prefer = 'top'
  } else {
    prefer = 'bottom'
  }

  let placement: 'top' | 'bottom' | 'center'
  let top: number
  let hAnchor: SelectionRect

  if (prefer === 'top') {
    if (fitsAbove) {
      placement = 'top'
      top = topAbove
      hAnchor = options.mode === 'composer' ? target.bounding : aboveAnchor
    } else if (fitsBelow) {
      placement = 'bottom'
      top = topBelow
      hAnchor = options.mode === 'composer' ? target.bounding : belowAnchor
    } else {
      placement = 'center'
      top = clamp(minTop, target.bounding.top < vTopOffset + viewport.height / 2 ? maxTop : minTop, maxTop)
      hAnchor = target.bounding
    }
  } else {
    if (fitsBelow) {
      placement = 'bottom'
      top = topBelow
      hAnchor = options.mode === 'composer' ? target.bounding : belowAnchor
    } else if (fitsAbove) {
      placement = 'top'
      top = topAbove
      hAnchor = options.mode === 'composer' ? target.bounding : aboveAnchor
    } else {
      placement = 'center'
      top = clamp(minTop, target.bounding.top < vTopOffset + viewport.height / 2 ? maxTop : minTop, maxTop)
      hAnchor = target.bounding
    }
  }

  const anchorCenterX = hAnchor.left + hAnchor.width / 2
  const left = Math.round(clamp(margin, anchorCenterX - popoverSize.width / 2, maxLeft))
  const arrowPad = options.mode === 'bar' ? 14 : 20
  const rawArrowX = anchorCenterX - left
  const arrowX =
    (placement === 'top' || placement === 'bottom') && rawArrowX >= 6 && rawArrowX <= popoverSize.width - 6
      ? Math.round(clamp(arrowPad, rawArrowX, Math.max(arrowPad, popoverSize.width - arrowPad)))
      : null

  return { visible: true, left, top: Math.round(top), placement, arrowX }
}
