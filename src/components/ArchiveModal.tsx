import { X } from 'lucide-react'
import {
  formatDisplayDate,
  getDailyPairs,
  getDayNumber,
  getLocalDateKey,
  isTripleRunDate,
  LAUNCH_DATE,
  listDateKeys,
} from '../lib/daily'
import { TIERS } from '../lib/tiers'
import { loadDailyRecord, loadDailySet } from '../services/storage'

type ArchiveModalProps = {
  open: boolean
  onClose: () => void
  onPlay: (dateKey: string) => void
}

export function ArchiveModal({ open, onClose, onPlay }: ArchiveModalProps) {
  if (!open) return null

  const today = getLocalDateKey()
  const dates = listDateKeys(LAUNCH_DATE, today).reverse()

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
      <div
        role="dialog"
        aria-labelledby="archive-title"
        className="brutal max-h-[90vh] w-full max-w-lg overflow-y-auto p-6"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 id="archive-title" className="font-display text-2xl font-bold uppercase tracking-tight">
              Archive
            </h2>
            <p className="mt-1 text-sm">
              Replay any edition since launch. Archive rounds do not change your streak.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-brutal p-1"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <ul className="space-y-2">
          {dates.map((dateKey) => {
            const pairs = getDailyPairs(dateKey)
            const triple = isTripleRunDate(dateKey)
            const set = triple ? loadDailySet(dateKey) : null
            const record = triple ? null : loadDailyRecord(dateKey)
            const played = triple ? Boolean(set?.completed) : Boolean(record?.completed)
            const tier = triple ? set?.finalTier : record?.tier
            const isToday = dateKey === today
            return (
              <li key={dateKey}>
                <button
                  type="button"
                  onClick={() => onPlay(dateKey)}
                  className="flex w-full items-start justify-between gap-3 border-[3px] border-ink bg-card px-3 py-2 text-left"
                >
                  <span>
                    <span className="font-mono block text-xs font-bold">
                      #{getDayNumber(dateKey)} · {formatDisplayDate(dateKey)}
                      {isToday ? ' · Today' : ''}
                    </span>
                    <span className="mt-1 block text-sm font-semibold">
                      {pairs.map((pair) => `${pair.start} → ${pair.target}`).join(' · ')}
                    </span>
                    {triple && set?.finalScore != null && (
                      <span className="font-mono mt-1 block text-xs font-bold">
                        Score {set.finalScore}
                      </span>
                    )}
                  </span>
                  <span className="font-mono shrink-0 text-xs font-bold uppercase">
                    {played && tier
                      ? `${tier} · ${TIERS[tier].shortTitle}`
                      : 'Play'}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
