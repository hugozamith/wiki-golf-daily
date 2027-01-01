import { getDailyPairs, getDayNumber, getLocalDateKey } from './daily'
import { runScore, sumRunScores, tierFromDailyScore } from './score'
import { dailySetMatchesPairs, loadDailySet } from '../services/storage'
import type { RunSummary, TierId } from '../types'

export type DailyResult = {
  dateKey: string
  dayNumber: number
  runs: RunSummary[]
  score: number
  tier: TierId
}

export function loadDailyResult(dateKey = getLocalDateKey()): DailyResult | null {
  const pairs = getDailyPairs(dateKey)
  if (pairs.length <= 1) return null
  const saved = loadDailySet(dateKey)
  if (!saved?.completed || !dailySetMatchesPairs(saved, pairs)) return null

  const runs = saved.runs.map((run) => ({
    start: run.start,
    target: run.target,
    clicks: run.clicks,
    remainingMs: run.remainingMs,
    timedOut: run.timedOut,
    tier: run.tier ?? 'F',
    score: runScore(run.remainingMs, run.timedOut),
  }))
  const score = saved.finalScore ?? sumRunScores(saved.runs)
  return {
    dateKey,
    dayNumber: saved.dayNumber || getDayNumber(dateKey),
    runs,
    score,
    tier: saved.finalTier ?? tierFromDailyScore(score, saved.runs.length),
  }
}
