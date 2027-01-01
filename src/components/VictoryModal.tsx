import { Share2, X } from 'lucide-react'
import { formatClock, pluralClicks } from '../lib/format'
import { resolveTier } from '../lib/tiers'
import { resolveTierFromRemaining } from '../lib/timer'
import type { OptimalPathState } from '../hooks/useOptimalPath'
import type { GameSnapshot, PlayerStats } from '../types'
import { Confetti } from './Confetti'
import { MatchPaths } from './MatchPaths'
import { TierSticker } from './TierSticker'

type VictoryModalProps = {
  open: boolean
  snapshot: GameSnapshot
  stats: PlayerStats
  optimal: OptimalPathState
  dailyScore?: number | null
  onShare: () => void
  onClose: () => void
  onNextRun?: () => void
  onTraining: () => void
  onMenu: () => void
}

export function VictoryModal({
  open,
  snapshot,
  stats,
  optimal,
  dailyScore = null,
  onShare,
  onClose,
  onNextRun,
  onTraining,
  onMenu,
}: VictoryModalProps) {
  if (!open) return null

  const tier =
    snapshot.tier ??
    resolveTierFromRemaining(snapshot.remainingMs) ??
    resolveTier(snapshot.clicks, snapshot.par)

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
      <Confetti />
      <div
        role="dialog"
        aria-label="Victory"
        className="brutal relative z-50 max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6"
      >
        <button
          type="button"
          onClick={onClose}
          className="btn-brutal absolute top-4 right-4 p-1"
          aria-label="Close"
        >
          <X size={18} />
        </button>

        <div className="flex flex-col items-center pt-2">
          <TierSticker tier={tier} large />
          <p className="mt-4 text-center text-base font-semibold">
            {snapshot.start} ➔ {snapshot.target}
          </p>
          {snapshot.runCount > 1 && (
            <p className="font-mono mt-2 text-center text-[11px] font-bold uppercase tracking-wide">
              Run {snapshot.runIndex + 1} of {snapshot.runCount}
              {dailyScore != null ? ` · Daily score ${dailyScore}` : ''}
            </p>
          )}
        </div>

        <div className={`mt-5 grid gap-3 ${snapshot.mode === 'daily' ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}>
          <Stat label="Clicks" value={pluralClicks(snapshot.clicks)} />
          <Stat label="Left" value={formatClock(snapshot.remainingMs)} />
          <Stat label="Time" value={formatClock(snapshot.elapsedMs)} />
          {snapshot.mode === 'daily' && (
            <Stat label="Streak" value={String(stats.streak)} />
          )}
        </div>

        <MatchPaths
          playerPath={snapshot.path}
          reachedTarget={!snapshot.timedOut}
          optimal={optimal}
        />

        <button
          type="button"
          onClick={onShare}
          className="btn-brutal btn-pink mt-6 flex w-full items-center justify-center gap-2 px-4 py-3 text-sm"
        >
          <Share2 size={16} />
          Share Result
        </button>

        {onNextRun && snapshot.runIndex + 1 < snapshot.runCount && (
          <button
            type="button"
            onClick={onNextRun}
            className="btn-brutal btn-lime mt-3 w-full px-4 py-2.5 text-sm"
          >
            Next run · {snapshot.runIndex + 2} of {snapshot.runCount}
          </button>
        )}
        {snapshot.mode === 'daily' && snapshot.runCount > 1 && snapshot.runIndex + 1 >= snapshot.runCount && (
          <button
            type="button"
            onClick={onMenu}
            className="btn-brutal btn-lime mt-3 w-full px-4 py-2.5 text-sm"
          >
            Continue
          </button>
        )}
        {snapshot.mode !== 'training' && snapshot.runIndex + 1 >= snapshot.runCount && (
          <button
            type="button"
            onClick={onTraining}
            className="btn-brutal mt-3 w-full px-4 py-2.5 text-sm"
          >
            Play training mode
          </button>
        )}
        <button
          type="button"
          onClick={onMenu}
          className="btn-brutal mt-3 w-full px-4 py-2.5 text-sm"
        >
          {snapshot.mode === 'daily' && snapshot.runIndex + 1 >= snapshot.runCount && snapshot.runCount > 1
            ? 'See standings'
            : 'Main menu'}
        </button>
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-[3px] border-ink bg-paper px-3 py-3 text-center">
      <div className="font-mono text-sm font-bold">{value}</div>
      <div className="font-mono mt-1 text-[10px] font-bold uppercase tracking-wide">{label}</div>
    </div>
  )
}
