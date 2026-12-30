import { yesterdayKey } from '../lib/daily'
import { isBetterTier, normalizeTier, tierFromRecord } from '../lib/tiers'
import type { DailyRecord, HistoryEntry, PlayerStats, TierId } from '../types'

const HOWTO_KEY = 'wiki-golf:howto-seen'
const STATS_KEY = 'wiki-golf:stats'

const EMPTY_STATS: PlayerStats = {
  played: 0,
  streak: 0,
  maxStreak: 0,
  bestClicks: null,
  bestTier: null,
  lastCompletedDate: null,
  history: [],
}

function dailyKey(dateKey: string): string {
  return `wiki-golf:daily:${dateKey}`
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

export function loadStats(): PlayerStats {
  const stored = readJson<Partial<PlayerStats>>(STATS_KEY)
  const history = (stored?.history ?? []).map((entry) => ({
    ...entry,
    tier: tierFromRecord(entry),
  }))
  const bestTier = history.reduce<TierId | null>(
    (best, entry) => (isBetterTier(entry.tier, best) ? entry.tier : best),
    normalizeTier(stored?.bestTier),
  )
  return {
    ...EMPTY_STATS,
    ...stored,
    history,
    bestTier,
  }
}

export function saveStats(stats: PlayerStats): void {
  writeJson(STATS_KEY, stats)
}

export function loadDailyRecord(dateKey: string): DailyRecord | null {
  const stored = readJson<DailyRecord>(dailyKey(dateKey))
  if (!stored) return null
  return {
    ...stored,
    tier: stored.completed
      ? tierFromRecord(stored)
      : normalizeTier(stored.tier),
  }
}

export function saveDailyRecord(record: DailyRecord): void {
  writeJson(dailyKey(record.date), record)
}

export function applyDailyCompletion(
  dateKey: string,
  clicks: number,
  entry: HistoryEntry,
): PlayerStats {
  const stats = loadStats()
  if (stats.lastCompletedDate === dateKey) {
    const existing = stats.history.find((item) => item.date === dateKey)
    const samePair =
      existing &&
      existing.start === entry.start &&
      existing.target === entry.target
    if (samePair) return stats

    const next: PlayerStats = {
      ...stats,
      bestClicks:
        stats.bestClicks === null ? clicks : Math.min(stats.bestClicks, clicks),
      bestTier: isBetterTier(entry.tier, stats.bestTier) ? entry.tier : stats.bestTier,
      history: [entry, ...stats.history.filter((item) => item.date !== dateKey)].slice(0, 400),
    }
    saveStats(next)
    return next
  }

  const continued = stats.lastCompletedDate === yesterdayKey(dateKey)
  const streak = continued ? stats.streak + 1 : 1
  const bestClicks =
    stats.bestClicks === null ? clicks : Math.min(stats.bestClicks, clicks)
  const bestTier: TierId | null = isBetterTier(entry.tier, stats.bestTier)
    ? entry.tier
    : stats.bestTier

  const next: PlayerStats = {
    played: stats.played + 1,
    streak,
    maxStreak: Math.max(stats.maxStreak, streak),
    bestClicks,
    bestTier,
    lastCompletedDate: dateKey,
    history: [entry, ...stats.history.filter((item) => item.date !== dateKey)].slice(0, 400),
  }
  saveStats(next)
  return next
}
