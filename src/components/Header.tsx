import { BarChart3, CalendarDays, CircleHelp, Moon, Shuffle, Sun } from 'lucide-react'
import { formatDisplayDate } from '../lib/daily'
import type { GameMode } from '../types'
import type { Theme } from '../lib/theme'

type HeaderProps = {
  dayNumber: number
  dateKey: string
  mode: GameMode
  runIndex?: number
  runCount?: number
  theme: Theme
  onHowTo: () => void
  onStats: () => void
  onArchive: () => void
  onTraining: () => void
  onMenu: () => void
  onToggleTheme: () => void
}

export function Header({
  dayNumber,
  dateKey,
  mode,
  runIndex = 0,
  runCount = 1,
  theme,
  onHowTo,
  onStats,
  onArchive,
  onTraining,
  onMenu,
  onToggleTheme,
}: HeaderProps) {
  const runLabel = runCount > 1 ? ` · Run ${runIndex + 1}/${runCount}` : ''
  const subtitle =
    mode === 'training'
      ? 'Training mode'
      : mode === 'archive'
        ? `Archive · Edition #${dayNumber}${runLabel}`
        : `Edition #${dayNumber} · ${formatDisplayDate(dateKey)}${runLabel}`

  return (
    <header className="sticky top-[2.65rem] z-30 border-b-[3px] border-ink bg-paper">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2">
        <button
          type="button"
          onClick={onMenu}
          className="flex min-w-0 items-center gap-2 text-left"
          aria-label="Main menu"
        >
          <span className="accent-chip flex h-9 w-9 shrink-0 items-center justify-center border-[3px] border-ink bg-[#FF2E93] text-base shadow-[3px_3px_0px_var(--shadow)]">
            ⛳
          </span>
          <span className="min-w-0">
            <span className="font-display block truncate text-base font-bold uppercase tracking-tight sm:text-lg">
              Wiki-Golf Daily
            </span>
            <span className="font-mono block truncate text-[10px] font-semibold uppercase tracking-wide">
              {subtitle}
            </span>
          </span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onTraining}
            className="btn-brutal hidden items-center gap-1.5 px-2.5 py-1.5 text-xs sm:inline-flex"
          >
            <Shuffle size={14} />
            Training
          </button>
          <button
            type="button"
            onClick={onTraining}
            className="btn-brutal inline-flex p-1.5 sm:hidden"
            aria-label="Training Mode"
          >
            <Shuffle size={16} />
          </button>
          <button
            type="button"
            onClick={onArchive}
            className="btn-brutal p-1.5"
            aria-label="Daily archive"
          >
            <CalendarDays size={16} />
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            className="btn-brutal p-1.5"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button
            type="button"
            onClick={onStats}
            className="btn-brutal p-1.5"
            aria-label="Statistics"
          >
            <BarChart3 size={16} />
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
    </header>
  )
}
