import type { Progress } from './lib/metadata.ts'
export type Entry = { id: string; title: string; path: string; module: string; priority: string; summary: string; progress: Progress }
export type Catalog = { documents: Entry[] }
export type Auth = { token: string; login: string }
