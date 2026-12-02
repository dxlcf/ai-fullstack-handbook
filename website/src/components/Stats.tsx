import { useEffect, useRef } from 'react'
import { init, use, type ECharts } from 'echarts/core'
import { PieChart } from 'echarts/charts'
import { SVGRenderer } from 'echarts/renderers'
import type { Entry } from '../types.ts'
import { MASTERY } from '../lib/metadata.ts'

use([PieChart, SVGRenderer])
export const groups = (entries: Entry[]) => Array.from(new Set(entries.map(e => e.module))).map(module => ({ module, entries: entries.filter(e => e.module === module) }))
export default function Stats({ entries }: { entries: Entry[] }) {
  const read = entries.filter(e => e.progress.is_read).length
  const total = entries.length
  const pct = total ? Math.round(read * 1000 / total) / 10 : 0
  const levels = [null, ...MASTERY].map((m, i) => ({ name: m ?? '尚未评估', value: entries.filter(e => e.progress.mastery === m).length, color: ['#94a3b8','#4f86e8','#0d9488','#8154c8'][i] }))
  const chart = useRef<HTMLDivElement>(null)
  const instance = useRef<ECharts | null>(null)
  useEffect(() => {
    if (!chart.current) return
    const obj = init(chart.current, undefined, { renderer: 'svg' })
    instance.current = obj
    const resize = new ResizeObserver(() => obj.resize())
    resize.observe(chart.current)
    return () => { resize.disconnect(); obj.dispose(); instance.current = null }
  }, [])
  useEffect(() => { instance.current?.setOption({ animation: false, series: [{ type: 'pie', radius: ['57%','83%'], label: { show: false }, silent: true, data: levels.map(l => ({ name: l.name, value: l.value, itemStyle: { color: l.color } })) }] }) }, [entries])
  return <>
    <div className="stat-grid">
      {[['全部教程', total], ['已读', read], ['未读', total - read], ['阅读进度', pct + '%']].map(([name, value]) => <div className="stat" key={name}><span>{name}</span><strong>{value}</strong></div>)}
    </div>
    <div className="stats-grid">
      <section className="panel"><h2>模块阅读进度</h2>{groups(entries).map(g => {
        const count = g.entries.filter(e => e.progress.is_read).length
        return <div className="module-progress" key={g.module}><div><span>{g.module}</span><span>{count}/{g.entries.length}</span></div><progress value={count} max={g.entries.length} aria-label={g.module}/></div>
      })}</section>
      <section className="panel"><h2>掌握程度分布</h2><div className="donut" ref={chart} aria-hidden="true"/><div className="legend">{levels.map(l => <div key={l.name}><i style={{ backgroundColor:l.color }}/><span>{l.name}</span><strong>{l.value}</strong></div>)}</div></section>
    </div>
  </>
}
