import { BarChart3, CalendarDays, CircleHelp, Moon, Share2, Shuffle, Sun } from 'lucide-react'
import {
  formatDisplayDate,
  getDailyPairs,
  getDayNumber,
  getLocalDateKey,
  isTripleRunDate,
} from '../lib/daily'
import { runScore, sumRunScores, tierFromDailyScore } from '../lib/score'
import { simulateDailyField, standingForScore } from '../lib/standings'
import { TIER_FLAVOR, TIERS } from '../lib/tiers'
import type { Theme } from '../lib/theme'
import {
  dailySetMatchesPairs,
  firstIncompleteRunIndex,
  loadDailyRecord,
  loadDailySet,
} from '../services/storage'
import type { PlayerStats, RunSummary, TierId } from '../types'
import { StandingsChart } from './StandingsChart'

type MainMenuProps = {
  stats: PlayerStats
  theme: Theme
  onPlayDaily: () => void
  onResults: () => void
  onShareDaily: () => void
  onTraining: () => void
  onArchive: () => void
  onStats: () => void
  onHowTo: () => void
  onToggleTheme: () => void
}

function dailyStatus(): {
  label: string
  detail: string
} {
  const dateKey = getLocalDateKey()
  const pairs = getDailyPairs(dateKey)

  if (!isTripleRunDate(dateKey)) {
    const pair = pairs[0]
    const saved = loadDailyRecord(dateKey)
    const samePair = saved?.start === pair.start && saved?.target === pair.target

    if (samePair && saved?.completed) {
      return {
        label: "View today's result",
        detail: saved.timedOut ? 'Time ran out on this edition.' : 'This edition is finished.',
      }
    }

    if (samePair && saved?.startedAt) {
      return {
        label: "Continue today's challenge",
        detail: 'Your round is still in progress.',
      }
    }

    return {
      label: "Play today's challenge",
      detail: 'A new pair every day. Five minutes on the clock.',
    }
  }

  const saved = loadDailySet(dateKey)
  const sameSet =
    saved &&
    saved.runs.length === pairs.length &&
    saved.runs.every(
      (run, index) =>
        run.start === pairs[index].start && run.target === pairs[index].target,
    )

  if (sameSet && saved.completed) {
    return {
      label: 'Review runs',
      detail: `Daily score ${saved.finalScore ?? sumRunScores(saved.runs)}. All three runs are finished.`,
    }
  }

  if (sameSet && saved.runs.some((run) => run.completed || run.startedAt || run.path.length > 0)) {
    const next = firstIncompleteRunIndex(saved) + 1
    const current = saved.runs[next - 1]
    const inProgress = Boolean(current?.startedAt || (current?.path.length ?? 0) > 0)
    return {
      label: inProgress ? `Continue run ${next} of 3` : `Start run ${next} of 3`,
      detail: inProgress
        ? 'Your current run is still in progress.'
        : `${next - 1} of 3 runs finished. The next pair is ready.`,
    }
  }

  return {
    label: "Play today's challenge",
    detail: 'Three runs, three pairs. Each run has five minutes on the clock.',
  }
}

function completedStandings(): {
  runs: RunSummary[]
  score: number
  tier: ReturnType<typeof tierFromDailyScore>
} | null {
  const dateKey = getLocalDateKey()
  if (!isTripleRunDate(dateKey)) return null
  const pairs = getDailyPairs(dateKey)
  const saved = loadDailySet(dateKey)
  if (!saved?.completed) return null
  const sameSet =
    saved.runs.length === pairs.length &&
    saved.runs.every(
      (run, index) =>
        run.start === pairs[index].start && run.target === pairs[index].target,
    )
  if (!sameSet) return null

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
    runs,
    score,
    tier: tierFromDailyScore(score, saved.runs.length),
  }
}

function revealedRunCount(): number {
  const dateKey = getLocalDateKey()
  const pairs = getDailyPairs(dateKey)
  if (pairs.length <= 1) return pairs.length

  const saved = loadDailySet(dateKey)
  if (!saved || !dailySetMatchesPairs(saved, pairs)) return 1
  if (saved.completed) return pairs.length
  return firstIncompleteRunIndex(saved) + 1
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

export function MainMenu({
  stats,
  theme,
  onPlayDaily,
  onResults,
  onShareDaily,
  onTraining,
  onArchive,
  onStats,
  onHowTo,
  onToggleTheme,
}: MainMenuProps) {
  const dateKey = getLocalDateKey()
  const dayNumber = getDayNumber(dateKey)
  const pairs = getDailyPairs(dateKey)
  const daily = dailyStatus()
  const standings = completedStandings()
  const field = standings
    ? standingForScore(standings.score, simulateDailyField(dateKey, pairs.length))
    : null
  const finished = Boolean(standings && field)
  const revealedRuns = revealedRunCount()

  return (
    <div className="min-h-screen text-ink">
      <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col px-4 py-5 md:max-w-4xl">
        <div className="flex items-center justify-between gap-3">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em]">
            Edition #{dayNumber} · {formatDisplayDate(dateKey)}
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleTheme}
              className="btn-brutal p-1.5"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button
              type="button"
              onClick={onHowTo}
              className="btn-brutal btn-cyan p-1.5"
              aria-label="How to play"
            >
              <CircleHelp size={16} />
            </button>
          </div>
        </div>

        <div className="mt-10">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.22em]">
            Wikipedia link game
          </p>
          <h1 className="font-display mt-2 text-4xl font-bold uppercase tracking-tight sm:text-5xl">
            Wiki-Golf
            <span className="mt-1 block text-[#FF2E93]">Daily</span>
          </h1>
          <p className="mt-3 max-w-sm text-sm leading-relaxed">
            Start on one article and reach the target using only internal
            English Wikipedia links.
          </p>
        </div>

        {standings && (
          <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            <div
              className={`inline-flex -rotate-1 flex-col items-center border-[3px] border-ink px-5 py-3 shadow-[4px_4px_0px_var(--shadow)] ${TIERS[standings.tier].stickerClass}`}
            >
              <span className="font-mono text-xs font-bold tracking-[0.2em]">
                TIER {standings.tier}
              </span>
              <span className="font-display text-3xl font-bold uppercase tracking-tight">
                {TIERS[standings.tier].title}
              </span>
            </div>
            <p className="inline-flex max-w-sm items-center self-center border-[3px] border-ink bg-card px-3 py-2 text-sm font-semibold leading-relaxed shadow-[3px_3px_0px_var(--shadow)]">
              {TIER_FLAVOR[standings.tier]}
            </p>
          </div>
        )}

        <div className={`mt-8 grid gap-4 ${finished ? 'md:grid-cols-2' : ''}`}>
          <section className="brutal flex h-full flex-col p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em]">
                {pairs.length > 1 ? "Today's runs" : "Today's pair"}
              </p>
              {stats.streak > 0 && (
                <span className="border-[2px] border-ink bg-paper px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wide">
                  Streak {stats.streak}
                </span>
              )}
            </div>
            <ul className="mt-3 space-y-2">
              {pairs.map((pair, index) => {
                const run = standings?.runs[index]
                const hidden = index >= revealedRuns
                return (
                  <li
                    key={`run-${index + 1}`}
                    className="flex items-center justify-between gap-3 overflow-hidden border-[3px] border-ink bg-paper px-3 py-2"
                  >
                    <span className="min-w-0">
                      {pairs.length > 1 && (
                        <span className="font-mono block text-[10px] font-bold uppercase tracking-wide">
                          Run {index + 1}
                        </span>
                      )}
                      <span
                        className={`font-display block text-lg font-bold uppercase tracking-tight ${
                          hidden ? 'spoiler-blur' : ''
                        }`}
                        aria-hidden={hidden}
                      >
                        {pair.start} <span aria-hidden="true">➔</span> {pair.target}
                      </span>
                      {hidden && (
                        <span className="sr-only">
                          Hidden until you reach this run
                        </span>
                      )}
                    </span>
                    {run && (
                      <span className="flex shrink-0 items-center gap-2">
                        <span className="font-mono text-xs font-bold">
                          {run.timedOut ? 'Time up' : `${run.score} pts`}
                        </span>
                        <TierPill tier={run.tier} />
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
            <p className="mt-3 text-sm">{daily.detail}</p>
            {finished ? (
              <div className="mt-auto flex flex-col gap-3 pt-4">
                <button
                  type="button"
                  onClick={onShareDaily}
                  className="btn-brutal btn-lime flex w-full items-center justify-center gap-2 px-4 py-3 text-sm"
                >
                  <Share2 size={16} />
                  Share today&apos;s score
                </button>
                <button
                  type="button"
                  onClick={onResults}
                  className="btn-brutal w-full px-4 py-3 text-sm"
                >
                  Review today&apos;s runs
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onPlayDaily}
                className="btn-brutal btn-lime mt-4 w-full px-4 py-3 text-sm"
              >
                {daily.label}
              </button>
            )}
          </section>

          {standings && field && (
            <StandingsChart standing={field} tier={standings.tier} />
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onTraining}
            className="btn-brutal flex items-center justify-center gap-2 px-3 py-3 text-sm"
          >
            <Shuffle size={16} />
            Training
          </button>
          <button
            type="button"
            onClick={onArchive}
            className="btn-brutal flex items-center justify-center gap-2 px-3 py-3 text-sm"
          >
            <CalendarDays size={16} />
            Archive
          </button>
          <button
            type="button"
            onClick={onStats}
            className="btn-brutal flex items-center justify-center gap-2 px-3 py-3 text-sm"
          >
            <BarChart3 size={16} />
            Stats
          </button>
          <button
            type="button"
            onClick={onHowTo}
            className="btn-brutal flex items-center justify-center gap-2 px-3 py-3 text-sm"
          >
            <CircleHelp size={16} />
            How to play
          </button>
        </div>
      </div>
    </div>
  )
}
