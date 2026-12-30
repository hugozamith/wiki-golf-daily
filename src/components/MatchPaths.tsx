import { pluralClicks } from '../lib/format'
import type { OptimalPathState } from '../hooks/useOptimalPath'

type MatchPathsProps = {
  playerPath: string[]
  reachedTarget: boolean
  optimal: OptimalPathState
}

const PLAYER_TAPES = ['bg-[#FF2E93]', 'bg-[#00E5FF]', 'bg-[#FACC15]', 'bg-[#FF6B00]']
const OPTIMAL_TAPES = ['bg-[#B8FF00]', 'bg-[#00E5FF]', 'bg-[#FACC15]', 'bg-[#FF2E93]']

export function MatchPaths({ playerPath, reachedTarget, optimal }: MatchPathsProps) {
  const playerClicks = Math.max(0, playerPath.length - 1)
  const optimalClicks = optimal.path ? Math.max(0, optimal.path.length - 1) : null
  const matched =
    reachedTarget &&
    optimal.path != null &&
    optimalClicks === playerClicks

  return (
    <div className="mt-5 text-left">
      <div className="grid gap-4 sm:grid-cols-2">
        <PathBlock
          label="Your path"
          detail={
            reachedTarget
              ? pluralClicks(playerClicks)
              : `${pluralClicks(playerClicks)} · unfinished`
          }
          path={playerPath}
          tapes={PLAYER_TAPES}
        />

        <div className="border-[3px] border-ink bg-paper p-3">
          <div className="mb-2 flex items-end justify-between gap-3">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em]">
              Shortest path
            </p>
            {optimal.status === 'ready' && optimalClicks != null && (
              <p className="font-mono text-[10px] font-bold uppercase tracking-wide">
                {pluralClicks(optimalClicks)}
              </p>
            )}
          </div>

          {optimal.status === 'loading' && (
            <p className="text-sm font-semibold">Finding the shortest path…</p>
          )}
          {optimal.status === 'error' && (
            <p className="text-sm font-semibold">Could not load the shortest path.</p>
          )}
          {optimal.status === 'missing' && (
            <p className="text-sm font-semibold">Could not find a shortest clickable path.</p>
          )}
          {optimal.status === 'ready' && optimal.path && (
            <PathChips path={optimal.path} tapes={OPTIMAL_TAPES} />
          )}
        </div>
      </div>
      {matched && (
        <p className="mt-3 text-center text-sm font-semibold">You matched the shortest path.</p>
      )}
    </div>
  )
}

function PathBlock({
  label,
  detail,
  path,
  tapes,
}: {
  label: string
  detail: string
  path: string[]
  tapes: string[]
}) {
  return (
    <div className="border-[3px] border-ink bg-paper p-3">
      <div className="mb-2 flex items-end justify-between gap-3">
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.16em]">{label}</p>
        <p className="font-mono text-[10px] font-bold uppercase tracking-wide">{detail}</p>
      </div>
      <PathChips path={path} tapes={tapes} />
    </div>
  )
}

function PathChips({ path, tapes }: { path: string[]; tapes: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {path.map((step, index) => (
        <span
          key={`${step}-${index}`}
          className={`accent-chip border-[3px] border-ink px-2.5 py-1 text-xs font-bold uppercase shadow-[2px_2px_0px_var(--shadow)] ${
            tapes[index % tapes.length]
          }`}
        >
          {step}
        </span>
      ))}
    </div>
  )
}
