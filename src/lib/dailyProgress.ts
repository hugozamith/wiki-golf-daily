import { getDailyPairs, getLocalDateKey, isTripleRunDate } from './daily'
import {
  dailySetMatchesPairs,
  firstIncompleteRunIndex,
  loadDailyRecord,
  loadDailySet,
} from '../services/storage'

export function revealedDailyRunCount(dateKey = getLocalDateKey()): number {
  const pairs = getDailyPairs(dateKey)
  if (pairs.length <= 1) return pairs.length

  const saved = loadDailySet(dateKey)
  if (!saved || !dailySetMatchesPairs(saved, pairs)) return 1
  if (saved.completed) return pairs.length
  return firstIncompleteRunIndex(saved) + 1
}

export function originalEditionCompleted(dateKey: string): boolean {
  const pairs = getDailyPairs(dateKey)
  if (isTripleRunDate(dateKey)) {
    const saved = loadDailySet(dateKey)
    return Boolean(saved?.completed && dailySetMatchesPairs(saved, pairs))
  }

  const pair = pairs[0]
  const saved = loadDailyRecord(dateKey)
  return Boolean(
    saved?.completed && saved.start === pair.start && saved.target === pair.target,
  )
}
