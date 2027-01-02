import { X } from 'lucide-react'
import {
  formatDisplayDate,
  getDayNumber,
  getLocalDateKey,
  isTripleRunDate,
  LAUNCH_DATE,
  listDateKeys,
} from '../lib/daily'
import { formatClock } from '../lib/format'
import { TIERS } from '../lib/tiers'
import { loadDailyRecord, loadDailySet } from '../services/storage'
import type { PlayerStats } from '../types'
import { TierSticker } from './TierSticker'

type StatsModalProps = {
  open: boolean
  stats: PlayerStats
  onClose: () => void
  onPlayDate: (dateKey: string) => void
}

export function StatsModal({ open, stats, onClose, onPlayDate }: StatsModalProps) {
  if (!open) return null

  const today = getLocalDateKey()
  const dates = listDateKeys(LAUNCH_DATE, today)
  const items = [
    { label: 'Games', value: String(stats.played) },
    { label: 'Streak', value: String(stats.streak) },
    { label: 'Best streak', value: String(stats.maxStreak) },
    {
      label: 'Best clicks',
      value: stats.bestClicks === null ? '—' : `${stats.bestClicks}`,
    },
    {
      label: 'Best score',
      value: stats.bestScore === null ? '—' : `${stats.bestScore}`,
    },
  ]

  return (
    <div className="anim-overlay fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
      <div
        role="dialog"
        aria-labelledby="stats-title"
        className="brutal anim-pop max-h-[90vh] w-full max-w-lg overflow-y-auto p-6"
      >
        <div className="mb-5 flex items-start justify-between">
          <h2 id="stats-title" className="font-display text-2xl font-bold uppercase tracking-tight">
            Statistics
          </h2>
          <button
            type="button"
            data-sfx="close"
            onClick={onClose}
            className="btn-brutal p-1"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {stats.bestTier && (
          <div className="mb-4 flex justify-center">
            <TierSticker tier={stats.bestTier} />
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          {items.map((item) => (
            <div
              key={item.label}
              className="border-[3px] border-ink bg-paper px-4 py-3"
            >
              <div className="font-mono text-2xl font-bold">{item.value}</div>
              <div className="font-mono text-[11px] font-bold uppercase tracking-wide">
                {item.label}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5">
          <p className="font-mono mb-2 text-[11px] font-bold uppercase tracking-[0.16em]">
            Calendar
          </p>
          <div className="grid grid-cols-7 gap-1.5">
            {dates.map((dateKey) => {
              const triple = isTripleRunDate(dateKey)
              const set = triple ? loadDailySet(dateKey) : null
              const record = triple ? null : loadDailyRecord(dateKey)
              const history = stats.history.find((entry) => entry.date === dateKey)
              const tier = triple
                ? set?.completed
                  ? set.finalTier
                  : history?.tier
                : record?.completed
                  ? record.tier
                  : history?.tier
              const day = Number(dateKey.slice(-2))
              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => onPlayDate(dateKey)}
                  className={`border-[3px] border-ink px-1 py-2 text-center ${
                    tier ? TIERS[tier].stickerClass : 'bg-card'
                  }`}
                  title={`#${getDayNumber(dateKey)} · ${formatDisplayDate(dateKey)}`}
                >
                  <span className="font-mono block text-[10px] font-bold">{day}</span>
                  <span className="font-mono block text-[10px] font-bold">
                    {tier ?? '·'}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-5">
          <p className="font-mono mb-2 text-[11px] font-bold uppercase tracking-[0.16em]">
            History
          </p>
          {stats.history.length === 0 ? (
            <p className="text-sm">No daily challenges completed yet.</p>
          ) : (
            <ul className="space-y-2">
              {stats.history.slice(0, 8).map((entry) => (
                <li
                  key={entry.date}
                  className="border-[3px] border-ink bg-card px-3 py-2 text-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold">
                      #{entry.dayNumber} · {formatDisplayDate(entry.date)}
                    </span>
                    <span className="font-mono text-xs font-bold">
                      TIER {entry.tier} · {TIERS[entry.tier].shortTitle}
                    </span>
                  </div>
                  <div className="mt-1 font-semibold">
                    {entry.runs && entry.runs.length > 1
                      ? entry.runs.map((run) => `${run.start} → ${run.target}`).join(' · ')
                      : `${entry.start} → ${entry.target}`}
                  </div>
                  <div className="font-mono text-xs">
                    {entry.finalScore != null ? `Score ${entry.finalScore} · ` : ''}
                    {entry.clicks} clicks
                    {entry.timedOut
                      ? ' · time ran out'
                      : entry.remainingMs != null
                        ? ` · ${formatClock(entry.remainingMs)} left`
                        : ` · ${formatClock(entry.elapsedMs)}`}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
