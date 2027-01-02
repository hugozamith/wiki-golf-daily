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
import { originalEditionCompleted, revealedDailyRunCount } from '../lib/dailyProgress'
import {
  dailySetMatchesPairs,
  loadArchiveRecord,
  loadArchiveSet,
  loadDailyRecord,
  loadDailySet,
} from '../services/storage'

type ArchiveModalProps = {
  open: boolean
  onClose: () => void
  onPlay: (dateKey: string) => void
}

function editionInProgress(dateKey: string, replay: boolean): boolean {
  const pairs = getDailyPairs(dateKey)
  if (isTripleRunDate(dateKey)) {
    const saved = replay ? loadArchiveSet(dateKey) : loadDailySet(dateKey)
    if (!saved || !dailySetMatchesPairs(saved, pairs) || saved.completed) return false
    return saved.runs.some(
      (run) => run.completed || Boolean(run.startedAt) || run.path.length > 0,
    )
  }

  const pair = pairs[0]
  const saved = replay ? loadArchiveRecord(dateKey) : loadDailyRecord(dateKey)
  return Boolean(
    saved &&
      saved.start === pair.start &&
      saved.target === pair.target &&
      !saved.completed &&
      (saved.startedAt || saved.path.length > 0),
  )
}

function archiveAction(dateKey: string, today: string): string {
  const completed = originalEditionCompleted(dateKey)
  if (dateKey === today) {
    if (completed) return 'Review'
    return editionInProgress(dateKey, false) ? 'Continue' : 'Play'
  }
  if (completed) {
    return editionInProgress(dateKey, true) ? 'Continue' : 'Replay'
  }
  return editionInProgress(dateKey, false) ? 'Continue' : 'Play'
}

export function ArchiveModal({ open, onClose, onPlay }: ArchiveModalProps) {
  if (!open) return null

  const today = getLocalDateKey()
  const dates = listDateKeys(LAUNCH_DATE, today).reverse()
  const revealedToday = revealedDailyRunCount(today)

  return (
    <div className="anim-overlay fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
      <div
        role="dialog"
        aria-labelledby="archive-title"
        className="brutal anim-pop max-h-[90vh] w-full max-w-lg overflow-y-auto p-6"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 id="archive-title" className="font-display text-2xl font-bold uppercase tracking-tight">
              Archive
            </h2>
            <p className="mt-1 text-sm">
              Play or replay past editions. Today&apos;s later runs stay hidden until
              you reach them. Archive rounds do not change your streak.
            </p>
          </div>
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

        <ul className="space-y-2">
          {dates.map((dateKey) => {
            const pairs = getDailyPairs(dateKey)
            const triple = isTripleRunDate(dateKey)
            const set = triple ? loadDailySet(dateKey) : null
            const record = triple ? null : loadDailyRecord(dateKey)
            const played = originalEditionCompleted(dateKey)
            const tier = triple ? set?.finalTier : record?.tier
            const isToday = dateKey === today
            const action = archiveAction(dateKey, today)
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
                      {pairs.map((pair, index) => {
                        const hidden = isToday && index >= revealedToday
                        return (
                          <span key={`${dateKey}-${index}`}>
                            {index > 0 ? ' · ' : ''}
                            <span
                              className={hidden ? 'spoiler-blur' : undefined}
                              aria-hidden={hidden}
                            >
                              {pair.start} → {pair.target}
                            </span>
                            {hidden && (
                              <span className="sr-only">
                                Hidden until you reach this run
                              </span>
                            )}
                          </span>
                        )
                      })}
                    </span>
                    {triple && set?.finalScore != null && (
                      <span className="font-mono mt-1 block text-xs font-bold">
                        Score {set.finalScore}
                      </span>
                    )}
                  </span>
                  <span className="font-mono shrink-0 text-xs font-bold uppercase">
                    {played && tier ? `${action} · ${tier}` : action}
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
