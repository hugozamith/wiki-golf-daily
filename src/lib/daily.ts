import { DAILY_PAIRS } from '../data/dailyPairs'
import type { DailyPair } from '../types'

/** 16 Dec 2026 = day 1; 29 Dec 2026 = day 14. */
export const LAUNCH_DATE = '2026-12-16'

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function daysBetween(fromKey: string, toKey: string): number {
  const from = parseDateKey(fromKey)
  const to = parseDateKey(toKey)
  const ms = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) -
    Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())
  return Math.round(ms / 86_400_000)
}

export function getDayNumber(dateKey = getLocalDateKey()): number {
  return Math.max(1, daysBetween(LAUNCH_DATE, dateKey) + 1)
}

export function hashString(value: string): number {
  let hash = 2166136261
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

/** Keep already published editions stable if the pair list grows later. */
export const PAIRSET_SWITCH_DATE = '2026-12-31'
export const LEGACY_PAIR_COUNT = 91
export const PAIRSET_EXPAND_DATE = '2027-01-01'
export const PREVIOUS_PAIR_COUNT = 266

function pairsForDate(dateKey: string): DailyPair[] {
  if (dateKey < PAIRSET_SWITCH_DATE) {
    return DAILY_PAIRS.slice(0, LEGACY_PAIR_COUNT)
  }
  if (dateKey < PAIRSET_EXPAND_DATE) {
    return DAILY_PAIRS.slice(0, PREVIOUS_PAIR_COUNT)
  }
  return DAILY_PAIRS
}

/** From this date, the daily challenge is three sequential runs. */
export const TRIPLE_RUN_DATE = '2026-12-31'
export const DAILY_RUN_COUNT = 3

export function isTripleRunDate(dateKey: string): boolean {
  return dateKey >= TRIPLE_RUN_DATE
}

export function getDailyPair(dateKey = getLocalDateKey()): DailyPair {
  const pairs = pairsForDate(dateKey)
  const index = hashString(`wiki-golf:${dateKey}`) % pairs.length
  return pairs[index]
}

function pairKey(pair: DailyPair): string {
  return `${pair.start}→${pair.target}`
}

export function getDailyPairs(dateKey = getLocalDateKey()): DailyPair[] {
  if (!isTripleRunDate(dateKey)) return [getDailyPair(dateKey)]

  const pool = pairsForDate(dateKey)
  const picked: DailyPair[] = []
  const usedStarts = new Set<string>()
  const usedTargets = new Set<string>()
  const usedPairs = new Set<string>()
  let salt = 0

  while (picked.length < DAILY_RUN_COUNT && salt < 400) {
    const index =
      hashString(`wiki-golf:${dateKey}:run:${picked.length}:${salt}`) % pool.length
    const pair = pool[index]
    salt += 1
    if (usedPairs.has(pairKey(pair))) continue
    if (usedStarts.has(pair.start) || usedTargets.has(pair.target)) continue
    picked.push(pair)
    usedPairs.add(pairKey(pair))
    usedStarts.add(pair.start)
    usedTargets.add(pair.target)
  }

  while (picked.length < DAILY_RUN_COUNT) {
    const fallback = pool[(hashString(`wiki-golf:${dateKey}:fill:${picked.length}`) + picked.length) % pool.length]
    if (!usedPairs.has(pairKey(fallback))) {
      picked.push(fallback)
      usedPairs.add(pairKey(fallback))
    } else {
      picked.push(pool[picked.length % pool.length])
    }
  }

  return picked
}

export function editionRunCount(dateKey: string): number {
  return isTripleRunDate(dateKey) ? DAILY_RUN_COUNT : 1
}

export function getRandomPair(exclude?: DailyPair): DailyPair {
  if (DAILY_PAIRS.length === 1) return DAILY_PAIRS[0]
  let pair = DAILY_PAIRS[Math.floor(Math.random() * DAILY_PAIRS.length)]
  let guard = 0
  while (
    exclude &&
    pair.start === exclude.start &&
    pair.target === exclude.target &&
    guard < 12
  ) {
    pair = DAILY_PAIRS[Math.floor(Math.random() * DAILY_PAIRS.length)]
    guard += 1
  }
  return pair
}

export function nextDateKey(dateKey: string): string {
  const date = parseDateKey(dateKey)
  date.setDate(date.getDate() + 1)
  return getLocalDateKey(date)
}

export function listDateKeys(fromKey: string, toKey: string): string[] {
  const keys: string[] = []
  let cursor = fromKey
  while (cursor <= toKey) {
    keys.push(cursor)
    cursor = nextDateKey(cursor)
  }
  return keys
}

export function isPlayableArchiveDate(dateKey: string, today = getLocalDateKey()): boolean {
  return dateKey >= LAUNCH_DATE && dateKey <= today
}

export function formatDisplayDate(dateKey: string): string {
  return parseDateKey(dateKey).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function yesterdayKey(dateKey: string): string {
  const date = parseDateKey(dateKey)
  date.setDate(date.getDate() - 1)
  return getLocalDateKey(date)
}
