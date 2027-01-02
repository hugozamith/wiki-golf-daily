import { getLocalDateKey, yesterdayKey } from '../lib/daily'
import { sumRunScores, tierFromDailyScore } from '../lib/score'
import { isBetterTier, normalizeTier, tierFromRecord } from '../lib/tiers'
import type {
  DailyPair,
  DailyRecord,
  DailySetRecord,
  HistoryEntry,
  PlayerStats,
  RunRecord,
  TierId,
} from '../types'

const HOWTO_KEY = 'wiki-golf:howto-seen'
const STATS_KEY = 'wiki-golf:stats'

const EMPTY_STATS: PlayerStats = {
  played: 0,
  streak: 0,
  maxStreak: 0,
  bestClicks: null,
  bestTier: null,
  bestScore: null,
  lastCompletedDate: null,
  history: [],
}

function dailyKey(dateKey: string): string {
  return `wiki-golf:daily:${dateKey}`
}

function dailySetKey(dateKey: string): string {
  return `wiki-golf:daily-set:${dateKey}`
}

function archiveKey(dateKey: string): string {
  return `wiki-golf:archive:${dateKey}`
}

function archiveSetKey(dateKey: string): string {
  return `wiki-golf:archive-set:${dateKey}`
}

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

function writeJson(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value))
}

export function hasSeenHowTo(): boolean {
  return localStorage.getItem(HOWTO_KEY) === '1'
}

export function markHowToSeen(): void {
  localStorage.setItem(HOWTO_KEY, '1')
}

function editionReachedTargets(entry: HistoryEntry): boolean {
  if (entry.runs && entry.runs.length > 0) {
    return entry.runs.every((run) => !run.timedOut)
  }
  return !entry.timedOut
}

function liveStreak(stats: Pick<PlayerStats, 'streak' | 'lastCompletedDate'>): number {
  if (!stats.lastCompletedDate || stats.streak <= 0) return 0
  const today = getLocalDateKey()
  if (stats.lastCompletedDate === today || stats.lastCompletedDate === yesterdayKey(today)) {
    return stats.streak
  }
  return 0
}

function bestClicksFromHistory(
  history: HistoryEntry[],
  storedBest: number | null | undefined,
): number | null {
  const successful = history.filter(editionReachedTargets)
  if (successful.length > 0) {
    return successful.reduce((best, entry) => Math.min(best, entry.clicks), successful[0].clicks)
  }
  if (history.length > 0) return null
  return storedBest ?? null
}

function nextBestClicks(
  current: number | null,
  clicks: number,
  reached: boolean,
): number | null {
  if (!reached) return current
  if (current === null) return clicks
  return Math.min(current, clicks)
}

export function loadStats(): PlayerStats {
  const stored = readJson<Partial<PlayerStats>>(STATS_KEY)
  const history = (stored?.history ?? []).map((entry) => ({
    ...entry,
    tier:
      entry.finalScore != null && (entry.runCount ?? 1) > 1
        ? tierFromDailyScore(entry.finalScore, entry.runCount ?? 1)
        : tierFromRecord(entry),
  }))
  const bestTier = history.reduce<TierId | null>(
    (best, entry) => (isBetterTier(entry.tier, best) ? entry.tier : best),
    normalizeTier(stored?.bestTier),
  )
  const bestScore = history.reduce<number | null>((best, entry) => {
    if (entry.finalScore == null) return best
    if (best == null) return entry.finalScore
    return Math.max(best, entry.finalScore)
  }, stored?.bestScore ?? null)
  const stats: PlayerStats = {
    ...EMPTY_STATS,
    ...stored,
    history,
    bestTier,
    bestScore,
    streak: liveStreak({
      streak: stored?.streak ?? 0,
      lastCompletedDate: stored?.lastCompletedDate ?? null,
    }),
    bestClicks: bestClicksFromHistory(history, stored?.bestClicks),
  }
  if (
    stored &&
    (stored.streak !== stats.streak || stored.bestClicks !== stats.bestClicks)
  ) {
    saveStats(stats)
  }
  return stats
}

export function saveStats(stats: PlayerStats): void {
  writeJson(STATS_KEY, stats)
}

function normalizeDailyRecord(stored: DailyRecord): DailyRecord {
  return {
    ...stored,
    tier: stored.completed
      ? tierFromRecord(stored)
      : normalizeTier(stored.tier),
  }
}

export function loadDailyRecord(dateKey: string): DailyRecord | null {
  const stored = readJson<DailyRecord>(dailyKey(dateKey))
  if (!stored) return null
  return normalizeDailyRecord(stored)
}

export function saveDailyRecord(record: DailyRecord): void {
  writeJson(dailyKey(record.date), record)
}

export function loadArchiveRecord(dateKey: string): DailyRecord | null {
  const stored = readJson<DailyRecord>(archiveKey(dateKey))
  if (!stored) return null
  return normalizeDailyRecord(stored)
}

export function saveArchiveRecord(record: DailyRecord): void {
  writeJson(archiveKey(record.date), record)
}

export function emptyRun(pair: DailyPair): RunRecord {
  return {
    start: pair.start,
    target: pair.target,
    par: pair.par,
    resolvedStart: pair.start,
    resolvedTarget: pair.target,
    targetPageId: 0,
    path: [],
    clicks: 0,
    startedAt: null,
    finishedAt: null,
    elapsedMs: 0,
    remainingMs: 300_000,
    penaltyMs: 0,
    pausedMs: 0,
    timedOut: false,
    completed: false,
    tier: null,
  }
}

export function createDailySet(
  dateKey: string,
  dayNumber: number,
  pairs: DailyPair[],
): DailySetRecord {
  return {
    version: 2,
    date: dateKey,
    dayNumber,
    runs: pairs.map(emptyRun),
    completed: false,
    finalScore: null,
    finalTier: null,
  }
}

export function dailySetMatchesPairs(set: DailySetRecord, pairs: DailyPair[]): boolean {
  if (set.runs.length !== pairs.length) return false
  return set.runs.every(
    (run, index) =>
      run.start === pairs[index].start && run.target === pairs[index].target,
  )
}

function normalizeDailySet(stored: DailySetRecord | null): DailySetRecord | null {
  if (!stored || stored.version !== 2 || !Array.isArray(stored.runs)) return null
  const runs = stored.runs.map((run) => ({
    ...run,
    remainingMs: run.remainingMs ?? 0,
    penaltyMs: run.penaltyMs ?? 0,
    pausedMs: run.pausedMs ?? 0,
    timedOut: Boolean(run.timedOut),
    completed: Boolean(run.completed),
    tier: run.completed ? tierFromRecord(run) : normalizeTier(run.tier),
  }))
  const completed = Boolean(stored.completed)
  const finalScore = stored.finalScore ?? (completed ? sumRunScores(runs) : null)
  return {
    ...stored,
    runs,
    completed,
    finalScore,
    finalTier: completed
      ? tierFromDailyScore(finalScore ?? 0, runs.length)
      : null,
  }
}

export function loadDailySet(dateKey: string): DailySetRecord | null {
  return normalizeDailySet(readJson<DailySetRecord>(dailySetKey(dateKey)))
}

export function saveDailySet(record: DailySetRecord): void {
  writeJson(dailySetKey(record.date), record)
}

export function loadArchiveSet(dateKey: string): DailySetRecord | null {
  return normalizeDailySet(readJson<DailySetRecord>(archiveSetKey(dateKey)))
}

export function saveArchiveSet(record: DailySetRecord): void {
  writeJson(archiveSetKey(record.date), record)
}

export function firstIncompleteRunIndex(set: DailySetRecord): number {
  const index = set.runs.findIndex((run) => !run.completed)
  return index === -1 ? Math.max(0, set.runs.length - 1) : index
}

export function applyDailyCompletion(
  dateKey: string,
  clicks: number,
  entry: HistoryEntry,
): PlayerStats {
  const stats = loadStats()
  const nextScore = entry.finalScore ?? null
  const bestScore =
    nextScore == null
      ? stats.bestScore
      : stats.bestScore == null
        ? nextScore
        : Math.max(stats.bestScore, nextScore)

  if (stats.lastCompletedDate === dateKey) {
    const existing = stats.history.find((item) => item.date === dateKey)
    const sameEdition =
      existing &&
      existing.start === entry.start &&
      existing.target === entry.target &&
      (existing.runCount ?? 1) === (entry.runCount ?? 1) &&
      (existing.finalScore ?? null) === (entry.finalScore ?? null)
    if (sameEdition) return stats

    const next: PlayerStats = {
      ...stats,
      bestClicks: nextBestClicks(stats.bestClicks, clicks, editionReachedTargets(entry)),
      bestTier: isBetterTier(entry.tier, stats.bestTier) ? entry.tier : stats.bestTier,
      bestScore,
      history: [entry, ...stats.history.filter((item) => item.date !== dateKey)].slice(0, 400),
    }
    saveStats(next)
    return next
  }

  const continued = stats.lastCompletedDate === yesterdayKey(dateKey)
  const streak = continued ? stats.streak + 1 : 1
  const bestClicks = nextBestClicks(stats.bestClicks, clicks, editionReachedTargets(entry))
  const bestTier: TierId | null = isBetterTier(entry.tier, stats.bestTier)
    ? entry.tier
    : stats.bestTier

  const next: PlayerStats = {
    played: stats.played + 1,
    streak,
    maxStreak: Math.max(stats.maxStreak, streak),
    bestClicks,
    bestTier,
    bestScore,
    lastCompletedDate: dateKey,
    history: [entry, ...stats.history.filter((item) => item.date !== dateKey)].slice(0, 400),
  }
  saveStats(next)
  return next
}
