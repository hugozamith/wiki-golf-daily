import {
  BarChart3,
  CalendarDays,
  CircleHelp,
  Eye,
  Flag,
  Moon,
  Shuffle,
  Sun,
  Undo2,
} from 'lucide-react'
import { useState } from 'react'
import { formatDisplayDate } from '../lib/daily'
import type { Theme } from '../lib/theme'
import type { GameMode } from '../types'
import { fetchSummary } from '../services/wikipedia'

type GameHudProps = {
  dayNumber: number
  dateKey: string
  mode: GameMode
  runIndex?: number
  runCount?: number
  start: string
  target: string
  clicks: number
  par: number
  canUndo: boolean
  theme: Theme
  onUndo: () => void
  onHowTo: () => void
  onStats: () => void
  onArchive: () => void
  onTraining: () => void
  onMenu: () => void
  onToggleTheme: () => void
}

export function GameHud({
  dayNumber,
  dateKey,
  mode,
  runIndex = 0,
  runCount = 1,
  start,
  target,
  clicks,
  par,
  canUndo,
  theme,
  onUndo,
  onHowTo,
  onStats,
  onArchive,
  onTraining,
  onMenu,
  onToggleTheme,
}: GameHudProps) {
  const [previewOpen, setPreviewOpen] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const runLabel = runCount > 1 ? ` · Run ${runIndex + 1}/${runCount}` : ''
  const subtitle =
    mode === 'training'
      ? 'Training mode'
      : mode === 'archive'
        ? `Archive · Edition #${dayNumber}${runLabel}`
        : `Edition #${dayNumber} · ${formatDisplayDate(dateKey)}${runLabel}`

  const togglePreview = async () => {
    const next = !previewOpen
    setPreviewOpen(next)
    if (!next || preview) return
    setPreviewLoading(true)
    try {
      setPreview(await fetchSummary(target))
    } catch {
      setPreview('Could not load the target article summary.')
    } finally {
      setPreviewLoading(false)
    }
  }

  return (
    <div className="border-b-[3px] border-ink bg-paper-dots">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onMenu}
            className="flex min-w-0 shrink-0 items-center gap-2 text-left"
            aria-label="Main menu"
          >
            <span className="accent-chip flex h-9 w-9 shrink-0 items-center justify-center border-[3px] border-ink bg-[#FF2E93] text-base shadow-[3px_3px_0px_var(--shadow)]">
              ⛳
            </span>
            <span className="hidden min-w-0 lg:block">
              <span className="font-display block truncate text-sm font-bold uppercase tracking-tight">
                Wiki-Golf Daily
              </span>
              <span className="font-mono block truncate text-[10px] font-semibold uppercase tracking-wide">
                {subtitle}
              </span>
            </span>
          </button>

          <div className="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-2">
            <span className="max-w-full border-[3px] border-ink bg-card px-2 py-0.5 text-sm font-semibold break-words shadow-[3px_3px_0px_var(--shadow)]">
              {start}
            </span>
            <span className="font-display shrink-0 text-lg font-bold">➔</span>
            <button
              type="button"
              onClick={() => void togglePreview()}
              className="accent-chip inline-flex max-w-full items-center gap-1 border-[3px] border-ink bg-[#B8FF00] px-2 py-0.5 text-sm font-bold shadow-[3px_3px_0px_var(--shadow)]"
              aria-expanded={previewOpen}
              aria-label={previewOpen ? 'Hide target summary' : 'Show target summary'}
            >
              <Flag size={13} className="shrink-0" />
              <span className="break-words">{target}</span>
            </button>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
            <span className="border-[3px] border-ink bg-card px-2 py-1 font-mono text-[11px] font-bold uppercase tracking-wide shadow-[2px_2px_0px_var(--shadow)]">
              {clicks} / {par} par
            </span>
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              className="btn-brutal inline-flex items-center gap-1 px-2 py-1 text-xs"
              aria-label="Step back one page, plus 1 click"
            >
              <Undo2 size={14} />
              <span className="hidden sm:inline">Step back</span>
              <span className="font-mono text-[10px]">+1</span>
            </button>
            <button
              type="button"
              onClick={() => void togglePreview()}
              className="btn-brutal inline-flex shrink-0 items-center gap-1 px-2 py-1 text-xs"
              aria-label={previewOpen ? 'Hide target summary' : 'Preview target article'}
            >
              <Eye size={14} />
              <span className="hidden sm:inline">
                {previewOpen ? 'Hide' : 'Summary'}
              </span>
            </button>
            <button
              type="button"
              onClick={onTraining}
              className="btn-brutal p-1.5"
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

        {previewOpen && (
          <p className="brutal max-h-28 overflow-y-auto px-3 py-2 text-sm leading-relaxed">
            {previewLoading ? 'Loading summary…' : preview}
          </p>
        )}
      </div>
    </div>
  )
}
