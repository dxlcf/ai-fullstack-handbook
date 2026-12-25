import { useEffect, useRef } from 'react'
import { init, use, type ECharts } from 'echarts/core'
import { PieChart } from 'echarts/charts'
import { SVGRenderer } from 'echarts/renderers'
import type { Entry } from '../types.ts'
import { MASTERY } from '../lib/metadata.ts'

use([PieChart, SVGRenderer])
export const groups = (entries: Entry[]) =>
  Array.from(new Set(entries.map((e) => e.module))).map((module) => ({
    module,
    entries: entries.filter((e) => e.module === module),
  }))

export default function Stats({ entries }: { entries: Entry[] }) {
  const read = entries.filter((e) => e.progress.is_read).length
  const total = entries.length
  const pct = total ? Math.round((read * 1000) / total) / 10 : 0
  const evaluated = entries.filter((e) => e.progress.mastery !== null).length

  const levels = [null, ...MASTERY].map((m, i) => ({
    name: m ?? '尚未评估',
    value: entries.filter((e) => e.progress.mastery === m).length,
    color: ['#cbd5e1', '#3b82f6', '#0d9488', '#6366f1'][i],
  }))

  const chart = useRef<HTMLDivElement>(null)
  const instance = useRef<ECharts | null>(null)

  useEffect(() => {
    if (!chart.current) return
    const obj = init(chart.current, undefined, { renderer: 'svg' })
    instance.current = obj
    const resize = new ResizeObserver(() => obj.resize())
    resize.observe(chart.current)
    return () => {
      resize.disconnect()
      obj.dispose()
      instance.current = null
    }
  }, [])

  useEffect(() => {
    const active = levels.filter((l) => l.value > 0)
    const seriesData = active.length ? active : [{ name: '暂无数据', value: 1, color: '#cbd5e1' }]
    instance.current?.setOption({
      animation: false,
      series: [
        {
          type: 'pie',
          radius: ['62%', '86%'],
          padAngle: active.length > 1 ? 2 : 0,
          itemStyle: { borderRadius: active.length > 1 ? 4 : 0 },
          label: { show: false },
          silent: true,
          data: seriesData.map((l) => ({ name: l.name, value: l.value, itemStyle: { color: l.color } })),
        },
      ],
    })
  }, [entries])

  return (
    <>
      <div className="stat-grid">
        <div className="stat stat-total">
          <span>全部教程</span>
          <strong>{total}</strong>
          <small>覆盖 {groups(entries).length} 个核心领域</small>
        </div>
        <div className="stat stat-read">
          <span>已读教程</span>
          <strong>{read}</strong>
          <small>已记录完成阅读</small>
        </div>
        <div className="stat stat-unread">
          <span>待学习</span>
          <strong>{total - read}</strong>
          <small>等待深入探索</small>
        </div>
        <div className="stat stat-pct">
          <span>完成进度</span>
          <strong>{pct}%</strong>
          <div className="progress-track compact" aria-hidden="true">
            <div className="progress-fill" style={{ width: pct + '%' }} />
          </div>
        </div>
      </div>

      <div className="stats-grid">
        <section className="panel">
          <div className="section-heading">
            <h2>模块阅读进度</h2>
            <span className="muted">
              {read} / {total}
            </span>
          </div>
          <div className="module-progress-list">
            {groups(entries).map((g) => {
              const count = g.entries.filter((e) => e.progress.is_read).length
              const ratio = g.entries.length ? Math.round((count / g.entries.length) * 100) : 0
              return (
                <div className="module-progress" key={g.module}>
                  <div className="module-progress-label">
                    <span>{g.module}</span>
                    <span>
                      <strong>{count}</strong>/{g.entries.length}
                    </span>
                  </div>
                  <div
                    className="progress-track"
                    role="progressbar"
                    aria-label={g.module}
                    aria-valuenow={count}
                    aria-valuemin={0}
                    aria-valuemax={g.entries.length}
                  >
                    <div className={'progress-fill ' + (ratio === 100 ? 'complete' : '')} style={{ width: ratio + '%' }} />
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <section className="panel mastery-panel">
          <div className="section-heading">
            <h2>掌握程度分布</h2>
            <span className="muted">已评估 {evaluated} 篇</span>
          </div>
          <div className="donut-wrap">
            <div className="donut" ref={chart} aria-hidden="true" />
            <div className="donut-center" aria-hidden="true">
              <strong>{evaluated}</strong>
              <span>已评估</span>
            </div>
          </div>
          <div className="legend">
            {levels.map((l) => (
              <div className="legend-row" key={l.name}>
                <i style={{ backgroundColor: l.color }} />
                <span>{l.name}</span>
                <strong>{l.value}</strong>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  )
}
