export type GameMode = 'daily' | 'training' | 'archive'

export type TierId = 'S' | 'A' | 'B' | 'C' | 'D' | 'F'

export type DailyPair = {
  start: string
  target: string
  par: number
}

export type WikiArticle = {
  title: string
  pageid: number
  html: string
  redirects: string[]
}

export type ResolvedTitle = {
  title: string
  pageid: number
}

export type RunSummary = {
  start: string
  target: string
  clicks: number
  remainingMs: number
  timedOut: boolean
  tier: TierId
  score: number
}

export type HistoryEntry = {
  date: string
  dayNumber: number
  start: string
  target: string
  clicks: number
  par: number
  tier: TierId
  elapsedMs: number
  remainingMs?: number
  timedOut?: boolean
  finalScore?: number
  runCount?: number
  runs?: RunSummary[]
}

export type PlayerStats = {
  played: number
  streak: number
  maxStreak: number
  bestClicks: number | null
  bestTier: TierId | null
  bestScore: number | null
  lastCompletedDate: string | null
  history: HistoryEntry[]
}

export type DailyRecord = {
  date: string
  dayNumber: number
  start: string
  target: string
  par: number
  resolvedTarget: string
  targetPageId: number
  path: string[]
  clicks: number
  startedAt: number
  finishedAt: number | null
  elapsedMs: number
  remainingMs?: number
  penaltyMs?: number
  pausedMs?: number
  timedOut?: boolean
  completed: boolean
  tier: TierId | null
}

export type RunRecord = {
  start: string
  target: string
  par: number
  resolvedStart: string
  resolvedTarget: string
  targetPageId: number
  path: string[]
  clicks: number
  startedAt: number | null
  finishedAt: number | null
  elapsedMs: number
  remainingMs: number
  penaltyMs: number
  pausedMs: number
  timedOut: boolean
  completed: boolean
  tier: TierId | null
}

export type DailySetRecord = {
  version: 2
  date: string
  dayNumber: number
  runs: RunRecord[]
  completed: boolean
  finalScore: number | null
  finalTier: TierId | null
}

export type GameSnapshot = {
  mode: GameMode
  dateKey: string
  dayNumber: number
  start: string
  target: string
  par: number
  resolvedStart: string
  resolvedTarget: string
  targetPageId: number
  path: string[]
  clicks: number
  startedAt: number | null
  finishedAt: number | null
  elapsedMs: number
  remainingMs: number
  penaltyMs: number
  pausedMs: number
  timedOut: boolean
  completed: boolean
  tier: TierId | null
  runIndex: number
  runCount: number
}
