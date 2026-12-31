import { resolveTierFromRemaining } from './timer'
import type { TierId } from '../types'

export type TierInfo = {
  id: TierId
  title: string
  shortTitle: string
  stickerClass: string
}

export const TIER_RANK: Record<TierId, number> = {
  S: 6,
  A: 5,
  B: 4,
  C: 3,
  D: 2,
  F: 1,
}

export const TIERS: Record<TierId, TierInfo> = {
  S: {
    id: 'S',
    title: 'Oracle',
    shortTitle: 'Oracle',
    stickerClass: 'tier-s',
  },
  A: {
    id: 'A',
    title: 'Grandmaster',
    shortTitle: 'Grandmaster',
    stickerClass: 'tier-a',
  },
  B: {
    id: 'B',
    title: 'Scholar',
    shortTitle: 'Scholar',
    stickerClass: 'tier-b',
  },
  C: {
    id: 'C',
    title: 'Apprentice',
    shortTitle: 'Apprentice',
    stickerClass: 'tier-c',
  },
  D: {
    id: 'D',
    title: 'Tourist',
    shortTitle: 'Tourist',
    stickerClass: 'tier-d',
  },
  F: {
    id: 'F',
    title: 'Buffoon',
    shortTitle: 'Buffoon',
    stickerClass: 'tier-f',
  },
}

const LEGACY_TIERS: Record<string, TierId> = {
  S: 'S',
  A: 'A',
  B: 'B',
  C: 'F',
  D: 'D',
  F: 'F',
}

export function scoreDelta(clicks: number, par: number): number {
  return clicks - par
}

export function formatVsPar(clicks: number, par: number): string {
  const delta = scoreDelta(clicks, par)
  if (delta === 0) return 'E'
  if (delta > 0) return `+${delta}`
  return `${delta}`
}

export function resolveTier(clicks: number, par: number): TierId {
  const delta = scoreDelta(clicks, par)
  if (delta <= -2) return 'S'
  if (delta === -1) return 'A'
  if (delta === 0) return 'B'
  if (delta === 1) return 'C'
  if (delta === 2) return 'D'
  return 'F'
}

export function normalizeTier(value: unknown): TierId | null {
  if (typeof value !== 'string') return null
  return LEGACY_TIERS[value] ?? null
}

export function tierFromRecord(options: {
  tier?: unknown
  remainingMs?: number | null
  timedOut?: boolean
  clicks?: number
  par?: number
}): TierId {
  if (options.timedOut) return 'F'
  if (options.remainingMs != null) return resolveTierFromRemaining(options.remainingMs)
  return (
    normalizeTier(options.tier) ??
    (options.clicks != null && options.par != null
      ? resolveTier(options.clicks, options.par)
      : 'F')
  )
}

export function isBetterTier(next: TierId, current: TierId | null): boolean {
  if (!current) return true
  return TIER_RANK[next] > TIER_RANK[current]
}

export function tierShareLine(tier: TierId): string {
  const info = TIERS[tier]
  return `🏛️ TIER ${info.id} — ${info.title.toUpperCase()}`
}

export const TIER_FLAVOR: Record<TierId, string> = {
  S: 'The links barely saw you coming.',
  A: 'Clean routing. Very few scenic detours.',
  B: 'Solid reading. The clock still noticed.',
  C: 'You got there. Eventually counts.',
  D: 'Lots of sightseeing. The target waited.',
  F: 'Wikipedia won this round. Rematch tomorrow.',
}
