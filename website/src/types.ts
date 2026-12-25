import type { Progress } from './lib/metadata.ts'

export type Channel = 'handbook' | 'share' | 'daily'

export type ShareMeta = {
  repo?: string
  platforms?: string[]
  scope?: string
  version?: string
  author?: string
}

export type Entry = {
  id: string
  channel?: Channel
  displayId?: string
  title: string
  path: string
  module: string
  priority: string
  summary: string
  progress: Progress
  date?: string
  updated?: string
  category?: string
  tags?: string[]
  featured?: boolean
  highlights?: string[]
  issue?: string
  meta?: ShareMeta
}

export type Catalog = { documents: Entry[] }

export const CHANNEL_LABELS: Record<Channel, string> = {
  handbook: '知识库',
  share: '日常分享',
  daily: 'AI 早报',
}

export const channelOf = (entry: Pick<Entry, 'channel'>): Channel => entry.channel ?? 'handbook'
export const isHandbook = (entry: Pick<Entry, 'channel'>): boolean => channelOf(entry) === 'handbook'

// Never use the display number as the key for learning or synchronization.
export const displayIdOf = (entry: Pick<Entry, 'id' | 'displayId'>): string => entry.displayId ?? entry.id
