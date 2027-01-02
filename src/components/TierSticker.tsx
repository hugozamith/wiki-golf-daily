import { TIERS } from '../lib/tiers'
import type { TierId } from '../types'

type TierStickerProps = {
  tier: TierId
  large?: boolean
}

export function TierSticker({ tier, large = false }: TierStickerProps) {
  const info = TIERS[tier]

  return (
    <div
      className={`anim-sticker inline-flex flex-col items-center border-[3px] border-ink px-4 py-3 shadow-[4px_4px_0px_var(--shadow)] ${info.stickerClass} ${
        large ? 'min-w-[220px] px-6 py-4' : ''
      }`}
    >
      <span className="font-mono text-xs font-bold tracking-[0.2em]">TIER {info.id}</span>
      <span
        className={`font-display font-bold uppercase tracking-tight ${
          large ? 'text-3xl' : 'text-base'
        }`}
      >
        {info.title}
      </span>
    </div>
  )
}
