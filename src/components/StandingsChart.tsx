import { formatScore } from '../lib/score'
import type { PlayerStanding } from '../lib/standings'
import type { RunSummary, TierId } from '../types'
import { TIERS } from '../lib/tiers'

type StandingsChartProps = {
  standing: PlayerStanding
  runs: RunSummary[]
  tier: TierId
}

export function StandingsChart({ standing, runs, tier }: StandingsChartProps) {
  const peak = Math.max(1, ...standing.buckets.map((bucket) => bucket.count))
  const playerBucket = standing.buckets.findIndex(
    (bucket) => standing.score >= bucket.min && standing.score <= bucket.max,
  )

  return (
    <section className="brutal mt-4 p-4">
      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em]">
        Today&apos;s standings
      </p>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div>
          <p className="font-display text-3xl font-bold uppercase tracking-tight">
            {formatScore(standing.score)}
          </p>
          <p className="font-mono mt-1 text-[11px] font-bold uppercase tracking-wide">
            Daily score · Tier {tier} {TIERS[tier].shortTitle}
          </p>
        </div>
        <div className="text-right">
          <p className="font-display text-2xl font-bold uppercase tracking-tight">
            Top {Math.max(1, 100 - standing.percentile)}%
          </p>
          <p className="font-mono mt-1 text-[11px] font-bold uppercase tracking-wide">
            Rank {standing.rank} of {standing.playerCount.toLocaleString('en-GB')}
          </p>
        </div>
      </div>

      <p className="mt-3 text-sm leading-relaxed">
        You scored higher than {standing.percentile}% of today&apos;s field.
      </p>

      <div className="mt-4 border-[3px] border-ink bg-paper px-2 pb-2 pt-3">
        <div className="flex h-40 items-end gap-[3px]">
          {standing.buckets.map((bucket, index) => {
            const height = Math.max(8, Math.round((bucket.count / peak) * 112))
            const mine = index === playerBucket
            return (
              <div
                key={`${bucket.min}-${bucket.max}`}
                className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                title={`${bucket.min}–${bucket.max}: ${bucket.count} players`}
              >
                {mine && (
                  <span className="font-mono mb-1 text-[9px] font-bold uppercase">
                    You
                  </span>
                )}
                <div
                  className={`w-full border-[2px] border-ink ${
                    mine ? 'bg-[#FF2E93]' : 'bg-[#00E5FF]'
                  }`}
                  style={{ height: `${height}px` }}
                />
              </div>
            )
          })}
        </div>
        <div className="font-mono mt-2 flex justify-between text-[10px] font-bold uppercase tracking-wide">
          <span>0</span>
          <span>Score</span>
          <span>{standing.maxScore}</span>
        </div>
      </div>

      <ul className="mt-4 space-y-2">
        {runs.map((run, index) => (
          <li
            key={`${run.start}-${run.target}-${index}`}
            className="flex items-center justify-between gap-3 border-[3px] border-ink bg-card px-3 py-2 text-sm"
          >
            <span className="min-w-0">
              <span className="font-mono block text-[10px] font-bold uppercase tracking-wide">
                Run {index + 1}
              </span>
              <span className="block truncate font-semibold">
                {run.start} → {run.target}
              </span>
            </span>
            <span className="font-mono shrink-0 text-xs font-bold">
              {run.timedOut ? 'Time up' : `${run.score} pts`} · {run.tier}
            </span>
          </li>
        ))}
      </ul>

      <p className="font-mono mt-3 text-[10px] font-bold uppercase tracking-wide opacity-70">
        Simulated field until live scores are connected.
      </p>
    </section>
  )
}
