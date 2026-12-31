import { BarChart3, CalendarDays, CircleHelp, Moon, Shuffle, Sun } from 'lucide-react'
import {
  formatDisplayDate,
  getDailyPair,
  getDayNumber,
  getLocalDateKey,
} from '../lib/daily'
import type { Theme } from '../lib/theme'
import { loadDailyRecord } from '../services/storage'
import type { PlayerStats } from '../types'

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
  const pair = getDailyPair(dateKey)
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
  const pair = getDailyPair(dateKey)
  const daily = dailyStatus()

  return (
    <div className="min-h-screen bg-paper text-ink">
      <div className="mx-auto flex min-h-screen w-full max-w-lg flex-col px-4 py-5">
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
            Today&apos;s pair
          </p>
          <p className="font-display mt-2 text-xl font-bold uppercase tracking-tight">
            {pair.start} <span aria-hidden="true">➔</span> {pair.target}
          </p>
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
