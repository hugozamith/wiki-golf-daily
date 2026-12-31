import { hashString } from './daily'
import { maxDailyScore } from './score'

export type StandingBucket = {
  min: number
  max: number
  count: number
}

export type SimulatedField = {
  dateKey: string
  playerCount: number
  maxScore: number
  scores: number[]
  buckets: StandingBucket[]
}

export type PlayerStanding = {
  score: number
  playerCount: number
  beaten: number
  tied: number
  rank: number
  percentile: number
  buckets: StandingBucket[]
  maxScore: number
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state += 0x6d2b79f5
    let next = state
    next = Math.imul(next ^ (next >>> 15), next | 1)
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61)
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296
  }
}

function gaussian(rng: () => number): number {
  const u = Math.max(1e-9, rng())
  const v = Math.max(1e-9, rng())
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

function clampScore(value: number, maxScore: number): number {
  return Math.max(0, Math.min(maxScore, Math.round(value)))
}

export function simulateDailyField(dateKey: string, runCount = 3): SimulatedField {
  const maxScore = maxDailyScore(runCount)
  const rng = mulberry32(hashString(`wiki-golf-field:${dateKey}:${runCount}`))
  const playerCount = 1860 + Math.floor(rng() * 1280)
  const scores: number[] = []

  for (let i = 0; i < playerCount; i += 1) {
    if (rng() < 0.08) {
      scores.push(clampScore(rng() * maxScore * 0.12, maxScore))
      continue
    }
    const center = maxScore * 0.48
    const spread = maxScore * 0.16
    scores.push(clampScore(center + gaussian(rng) * spread, maxScore))
  }

  const bucketCount = 18
  const bucketSize = maxScore / bucketCount
  const buckets: StandingBucket[] = Array.from({ length: bucketCount }, (_, index) => {
    const min = Math.round(index * bucketSize)
    const max = index === bucketCount - 1 ? maxScore : Math.round((index + 1) * bucketSize) - 1
    return { min, max, count: 0 }
  })

  for (const score of scores) {
    const index = Math.min(bucketCount - 1, Math.floor((score / maxScore) * bucketCount))
    buckets[index].count += 1
  }

  return { dateKey, playerCount, maxScore, scores, buckets }
}

export function standingForScore(
  score: number,
  field: SimulatedField,
): PlayerStanding {
  const clamped = clampScore(score, field.maxScore)
  const beaten = field.scores.filter((value) => value < clamped).length
  const tied = field.scores.filter((value) => value === clamped).length
  const rank = field.scores.filter((value) => value > clamped).length + 1
  const percentile = Math.round((beaten / field.playerCount) * 100)

  return {
    score: clamped,
    playerCount: field.playerCount,
    beaten,
    tied,
    rank,
    percentile,
    buckets: field.buckets,
    maxScore: field.maxScore,
  }
}
