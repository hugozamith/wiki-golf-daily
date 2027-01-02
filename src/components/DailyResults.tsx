import { useEffect } from 'react'
import { Share2 } from 'lucide-react'
import { formatDisplayDate } from '../lib/daily'
import { loadDailyResult } from '../lib/dailyResult'
import { playSfxOnce } from '../lib/sfx'
import { formatClock, pluralClicks } from '../lib/format'
import { formatScore } from '../lib/score'
import { simulateDailyField, standingForScore } from '../lib/standings'
import { TIER_FLAVOR, TIERS } from '../lib/tiers'
import type { Theme } from '../lib/theme'
import type { TierId } from '../types'
import { SoundToggle } from './SoundToggle'
import { StandingsChart } from './StandingsChart'
import { TierSticker } from './TierSticker'

type DailyResultsProps = {
  theme: Theme
  onShare: () => void
  onMenu: () => void
  onToggleTheme: () => void
}

function TierPill({ tier }: { tier: TierId }) {
  return (
    <span
      className={`inline-flex items-center border-[2px] border-ink px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wide ${TIERS[tier].stickerClass}`}
    >
      {tier}
    </span>
  )
}

export function DailyResults({
  theme,
  onShare,
  onMenu,
  onToggleTheme,
}: DailyResultsProps) {
  const result = loadDailyResult()
  const resultDateKey = result?.dateKey
  const resultScore = result?.score

  useEffect(() => {
    if (!resultDateKey || resultScore == null) return
    playSfxOnce(`fanfare:${resultDateKey}:${resultScore}`, 'fanfare')
  }, [resultDateKey, resultScore])

  if (!result) {
    return (
      <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col px-4 py-5">
        <p className="text-sm">Today&apos;s daily result is not ready yet.</p>
        <button
          type="button"
          onClick={onMenu}
          className="btn-brutal mt-4 px-4 py-3 text-sm"
        >
          Main menu
        </button>
      </div>
    )
  }

  const field = standingForScore(
    result.score,
    simulateDailyField(result.dateKey, result.runs.length),
  )
  const totalClicks = result.runs.reduce((total, run) => total + run.clicks, 0)

  return (
    <div className="anim-screen min-h-screen text-ink">
      <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col px-4 py-5 md:max-w-4xl">
        <div className="flex items-center justify-between gap-3">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em]">
            Edition #{result.dayNumber} · {formatDisplayDate(result.dateKey)}
          </p>
          <div className="flex items-center gap-1.5">
            <SoundToggle />
            <button
              type="button"
              onClick={onToggleTheme}
              className="btn-brutal px-3 py-1.5 text-xs"
            >
              {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
          </div>
        </div>

        <p className="anim-rise delay-1 font-mono mt-8 text-[11px] font-bold uppercase tracking-[0.22em]">
          Daily challenge complete
        </p>
        <h1 className="anim-rise delay-1 font-display mt-2 text-4xl font-bold uppercase tracking-tight sm:text-5xl">
          Today&apos;s score
        </h1>

        <div className="anim-rise delay-2 mt-6 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <TierSticker tier={result.tier} large />
          <div className="flex flex-col justify-center">
            <p className="font-display text-5xl font-bold uppercase tracking-tight">
              {formatScore(result.score)}
            </p>
            <p className="font-mono mt-1 text-[11px] font-bold uppercase tracking-wide">
              Daily score · {totalClicks} clicks across 3 runs
            </p>
            <p className="mt-2 inline-flex max-w-sm items-center border-[3px] border-ink bg-card px-3 py-2 text-sm font-semibold leading-relaxed shadow-[3px_3px_0px_var(--shadow)]">
              {TIER_FLAVOR[result.tier]}
            </p>
          </div>
        </div>

        <div className="anim-rise delay-3 mt-8 grid gap-4 md:grid-cols-2">
          <section className="brutal flex h-full flex-col p-4">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em]">
              Today&apos;s runs
            </p>
            <ul className="mt-3 space-y-2">
              {result.runs.map((run, index) => (
                <li
                  key={`result-run-${index + 1}`}
                  className="border-[3px] border-ink bg-paper px-3 py-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="min-w-0">
                      <span className="font-mono block text-[10px] font-bold uppercase tracking-wide">
                        Run {index + 1}
                      </span>
                      <span className="font-display block text-lg font-bold uppercase tracking-tight">
                        {run.start} <span aria-hidden="true">➔</span> {run.target}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span className="font-mono text-xs font-bold">
                        {run.timedOut ? 'Time up' : `${run.score} pts`}
                      </span>
                      <TierPill tier={run.tier} />
                    </span>
                  </div>
                  <p className="font-mono mt-2 text-[11px] font-bold uppercase tracking-wide">
                    {pluralClicks(run.clicks)}
                    {' · '}
                    {run.timedOut ? 'Time ran out' : `${formatClock(run.remainingMs)} left`}
                    {' · '}
                    {TIERS[run.tier].title}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <StandingsChart standing={field} tier={result.tier} />
        </div>

        <div className="anim-rise delay-4 mt-4 flex flex-col gap-3">
          <button
            type="button"
            onClick={onShare}
            className="btn-brutal btn-lime flex w-full items-center justify-center gap-2 px-4 py-3 text-sm"
          >
            <Share2 size={16} />
            Share today&apos;s score
          </button>
          <button
            type="button"
            onClick={onMenu}
            className="btn-brutal w-full px-4 py-3 text-sm"
          >
            Main menu
          </button>
        </div>
      </div>
    </div>
  )
}
