import { BarChart3, CalendarDays, CircleHelp, Moon, Shuffle, Sun } from 'lucide-react'
import {
  formatDisplayDate,
  getDailyPairs,
  getDayNumber,
  getLocalDateKey,
  isTripleRunDate,
} from '../lib/daily'
import { runScore, sumRunScores, tierFromDailyScore } from '../lib/score'
import { simulateDailyField, standingForScore } from '../lib/standings'
import type { Theme } from '../lib/theme'
import { loadDailyRecord, loadDailySet, firstIncompleteRunIndex } from '../services/storage'
import type { PlayerStats, RunSummary } from '../types'
import { StandingsChart } from './StandingsChart'

type MainMenuProps = {
  stats: PlayerStats
  theme: Theme
  onPlayDaily: () => void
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
      label: "Review today's runs",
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
    tier: saved.finalTier ?? tierFromDailyScore(score, saved.runs.length),
  }
}

export function MainMenu({
  stats,
  theme,
  onPlayDaily,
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

  return (
    <div className="min-h-screen bg-paper text-ink">
      <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col px-4 py-5">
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

        <section className="brutal mt-8 p-4">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em]">
            {pairs.length > 1 ? "Today's runs" : "Today's pair"}
          </p>
          <ul className="mt-2 space-y-2">
            {pairs.map((pair, index) => (
              <li key={`${pair.start}-${pair.target}`} className="font-display text-xl font-bold uppercase tracking-tight">
                {pairs.length > 1 && (
                  <span className="font-mono mr-2 text-[11px] font-bold tracking-wide">
                    {index + 1}
                  </span>
                )}
                {pair.start} <span aria-hidden="true">➔</span> {pair.target}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm">{daily.detail}</p>
          {stats.streak > 0 && (
            <p className="font-mono mt-3 text-[11px] font-bold uppercase tracking-wide">
              Streak {stats.streak}
            </p>
          )}
          <button
            type="button"
            onClick={onPlayDaily}
            className="btn-brutal btn-lime mt-4 w-full px-4 py-3 text-sm"
          >
            {daily.label}
          </button>
        </section>

        {standings && field && (
          <StandingsChart
            standing={field}
            runs={standings.runs}
            tier={standings.tier}
          />
        )}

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
