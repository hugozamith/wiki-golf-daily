import type { TierId } from '../types'

export const ROUND_DURATION_MS = 300_000
export const CLICK_PENALTY_MS = 10_000
export const UNDO_PENALTY_MS = 5_000

export function remainingTimeMs(options: {
  startedAt: number | null
  now: number
  penaltyMs?: number
  pausedMs?: number
  completed?: boolean
  finishedAt?: number | null
  remainingMs?: number | null
}): number {
  if (options.completed && options.remainingMs != null) {
    return Math.max(0, options.remainingMs)
  }
  if (!options.startedAt) return ROUND_DURATION_MS

  const end =
    options.completed && options.finishedAt ? options.finishedAt : options.now
  const elapsed = Math.max(
    0,
    end - options.startedAt - (options.pausedMs ?? 0),
  )
  return Math.max(0, ROUND_DURATION_MS - elapsed - (options.penaltyMs ?? 0))
}

export function remainingRatio(remainingMs: number): number {
  return Math.min(1, Math.max(0, remainingMs / ROUND_DURATION_MS))
}

export function resolveTierFromRemaining(remainingMs: number): TierId {
  const ratio = remainingRatio(remainingMs)
  if (ratio > 5 / 6) return 'S'
  if (ratio > 4 / 6) return 'A'
  if (ratio > 3 / 6) return 'B'
  if (ratio > 2 / 6) return 'C'
  if (ratio > 1 / 6) return 'D'
  return 'F'
}

export function tierBarColor(tier: TierId): string {
  if (tier === 'S') return '#FACC15'
  if (tier === 'A') return '#B8FF00'
  if (tier === 'B') return '#00E5FF'
  if (tier === 'C') return '#FF2E93'
  if (tier === 'D') return '#FF6B00'
  return '#FF4D4D'
}
