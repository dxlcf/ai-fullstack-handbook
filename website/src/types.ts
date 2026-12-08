import type { Progress } from './lib/metadata.ts'
export type Entry = { id: string; displayId?: string; title: string; path: string; module: string; priority: string; summary: string; progress: Progress }
export type Catalog = { documents: Entry[] }

// Never use the display number as the key for learning or synchronization.
export const displayIdOf = (entry: Pick<Entry, 'id' | 'displayId'>): string => entry.displayId ?? entry.id
