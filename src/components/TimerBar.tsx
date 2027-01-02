import { useEffect, useRef } from 'react'
import { formatClock } from '../lib/format'
import { playSfx } from '../lib/sfx'
import { TIERS } from '../lib/tiers'
import { remainingRatio, ROUND_DURATION_MS, tierBarColor } from '../lib/timer'
import type { TierId } from '../types'

type TimerBarProps = {
  remainingMs: number
  tier: TierId
  frozen?: boolean
}

export function TimerBar({ remainingMs, tier, frozen = false }: TimerBarProps) {
  const ratio = remainingRatio(remainingMs)
  const info = TIERS[tier]
  const warnedRef = useRef({ sixty: false, thirty: false })
  const urgent = !frozen && remainingMs <= 60_000

  useEffect(() => {
    if (frozen) return
    if (remainingMs > 60_000) {
      warnedRef.current = { sixty: false, thirty: false }
      return
    }
    if (remainingMs <= 60_000 && remainingMs > 30_000 && !warnedRef.current.sixty) {
      warnedRef.current.sixty = true
      playSfx('warn')
    }
    if (remainingMs <= 30_000 && !warnedRef.current.thirty) {
      warnedRef.current.thirty = true
      playSfx('warn')
    }
  }, [frozen, remainingMs])

  return (
    <div className="border-b-[3px] border-ink bg-paper-dots">
      <div className="flex items-center justify-between gap-3 px-3 py-1">
        <span
          className={`accent-chip border-[3px] border-ink px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wide shadow-[2px_2px_0px_var(--shadow)] ${info.stickerClass}`}
        >
          Tier {info.id} · {info.shortTitle}
        </span>
        <span className={`font-mono text-sm font-bold tabular-nums ${urgent ? 'anim-timer-pulse' : ''}`}>
          {formatClock(remainingMs)}
        </span>
      </div>
      <div
        className="h-3 w-full bg-muted"
        role="progressbar"
        aria-label="Time remaining"
        aria-valuemin={0}
        aria-valuemax={ROUND_DURATION_MS / 1000}
        aria-valuenow={Math.ceil(remainingMs / 1000)}
      >
        <div
          className="h-full border-r-[3px] border-ink"
          style={{
            width: `${ratio * 100}%`,
            background: tierBarColor(tier),
            transition: frozen ? undefined : 'width 100ms linear, background 160ms linear',
          }}
        />
      </div>
    </div>
  )
}
