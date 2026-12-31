import { resolveTierFromRemaining, ROUND_DURATION_MS } from './timer'
import type { TierId } from '../types'

export const MAX_RUN_SCORE = 300

export function runScore(remainingMs: number, timedOut = false): number {
  if (timedOut) return 0
  return Math.max(0, Math.min(MAX_RUN_SCORE, Math.floor(remainingMs / 1000)))
}

export function maxDailyScore(runCount: number): number {
  return Math.max(1, runCount) * MAX_RUN_SCORE
}

export function sumRunScores(
  runs: Array<{ remainingMs: number; timedOut?: boolean; completed?: boolean }>,
): number {
  return runs.reduce((total, run) => {
    if (run.completed === false) return total
    return total + runScore(run.remainingMs, Boolean(run.timedOut))
  }, 0)
}

export function tierFromDailyScore(score: number, runCount: number): TierId {
  const max = maxDailyScore(runCount)
  const remainingMs = Math.round((Math.max(0, score) / max) * ROUND_DURATION_MS)
  return resolveTierFromRemaining(remainingMs)
}

export function formatScore(score: number): string {
  return String(Math.max(0, Math.round(score)))
}
