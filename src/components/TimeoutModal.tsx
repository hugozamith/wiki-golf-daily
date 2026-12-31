import { X } from 'lucide-react'
import { formatClock, pluralClicks } from '../lib/format'
import type { OptimalPathState } from '../hooks/useOptimalPath'
import type { GameSnapshot } from '../types'
import { MatchPaths } from './MatchPaths'
import { TierSticker } from './TierSticker'

type TimeoutModalProps = {
  open: boolean
  snapshot: GameSnapshot
  optimal: OptimalPathState
  onClose: () => void
  onTraining: () => void
  onMenu: () => void
}

export function TimeoutModal({
  open,
  snapshot,
  optimal,
  onClose,
  onTraining,
  onMenu,
}: TimeoutModalProps) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
      <div
        role="dialog"
        aria-labelledby="timeout-title"
        className="brutal relative z-50 max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em]">
              Out of time
            </p>
            <h2 id="timeout-title" className="font-display mt-1 text-3xl font-bold uppercase tracking-tight">
              Time ran out
            </h2>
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

        <div className="mb-5 flex justify-center py-2">
          <TierSticker tier="F" large />
        </div>

        <p className="text-center text-sm font-semibold">
          {snapshot.start} ➔ {snapshot.target}
        </p>
        <p className="mt-3 text-center text-sm leading-relaxed">
          The bar reached the end. Each click cost 10 seconds, and the clock
          kept running.
        </p>
        <p className="font-mono mt-3 text-center text-xs font-bold uppercase tracking-wide">
          {pluralClicks(snapshot.clicks)} · {formatClock(snapshot.elapsedMs)} in play
        </p>

        <MatchPaths
          playerPath={snapshot.path}
          reachedTarget={false}
          optimal={optimal}
        />

        <button
          type="button"
          onClick={onTraining}
          className="btn-brutal btn-lime mt-6 w-full px-4 py-2.5 text-sm"
        >
          Play training mode
        </button>
        <button
          type="button"
          onClick={onMenu}
          className="btn-brutal mt-3 w-full px-4 py-2.5 text-sm"
        >
          Main menu
        </button>
      </div>
    </div>
  )
}
