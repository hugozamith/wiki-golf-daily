import { formatScore } from '../lib/score'
import type { PlayerStanding } from '../lib/standings'
import { TIERS } from '../lib/tiers'
import type { TierId } from '../types'

type StandingsChartProps = {
  standing: PlayerStanding
  tier: TierId
}

export function StandingsChart({ standing, tier }: StandingsChartProps) {
  const peak = Math.max(1, ...standing.buckets.map((bucket) => bucket.count))
  const playerBucket = standing.buckets.findIndex(
    (bucket) => standing.score >= bucket.min && standing.score <= bucket.max,
  )
  const axisMarks = [0, 300, 600, standing.maxScore]
  const standingLabel =
    standing.percentile < 50
      ? `Bottom ${standing.percentile}%`
      : `Better than ${standing.percentile}% of players`

  return (
    <section className="brutal flex h-full flex-col p-4">
      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em]">
        Today&apos;s standings
      </p>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div>
          <p className="font-display text-3xl font-bold uppercase tracking-tight">
            {formatScore(standing.score)}
          </p>
          <p className="font-mono mt-1 text-[11px] font-bold uppercase tracking-wide">
            Daily score · {TIERS[tier].shortTitle}
          </p>
        </div>
        <div className="text-right">
          <p className="font-display text-xl font-bold uppercase tracking-tight sm:text-2xl">
            {standingLabel}
          </p>
          <p className="font-mono mt-1 text-[11px] font-bold uppercase tracking-wide">
            Rank {standing.rank} of {standing.playerCount.toLocaleString('en-GB')}
          </p>
        </div>
      </div>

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
                  className={`anim-bar w-full border-[2px] border-ink ${
                    mine ? 'bg-[#FF2E93]' : 'bg-[#00E5FF]'
                  }`}
                  style={{ height: `${height}px`, animationDelay: `${index * 18}ms` }}
                />
              </div>
            )
          })}
        </div>
        <div className="relative mt-2 h-4">
          {axisMarks.map((mark) => (
            <span
              key={mark}
              className="font-mono absolute top-0 text-[10px] font-bold uppercase tracking-wide"
              style={{
                left: `${(mark / standing.maxScore) * 100}%`,
                transform:
                  mark === 0
                    ? 'translateX(0)'
                    : mark === standing.maxScore
                      ? 'translateX(-100%)'
                      : 'translateX(-50%)',
              }}
            >
              {mark}
            </span>
          ))}
        </div>
      </div>

      <p className="font-mono mt-auto pt-3 text-[10px] font-bold uppercase tracking-wide opacity-70">
        Global benchmark distribution
      </p>
    </section>
  )
}
