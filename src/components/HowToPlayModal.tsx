import { X } from 'lucide-react'

type HowToPlayModalProps = {
  open: boolean
  onClose: () => void
}

const RULES = [
  'Reach the target using Wikipedia links.',
  'You have 5 minutes. Each click costs 10 seconds.',
  'Step Back costs 5 seconds.',
  'Daily is 3 runs. Score is the seconds left.',
  'Type to find links on the page.',
]

export function HowToPlayModal({ open, onClose }: HowToPlayModalProps) {
  if (!open) return null

  return (
    <div className="anim-overlay fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
      <div
        role="dialog"
        aria-labelledby="howto-title"
        className="brutal anim-pop w-full max-w-md p-6"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id="howto-title" className="font-display text-2xl font-bold uppercase tracking-tight">
            How to play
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
        <ol className="space-y-2">
          {RULES.map((rule, index) => (
            <li
              key={rule}
              className="flex items-start gap-3 border-[3px] border-ink bg-paper px-3 py-2 text-sm font-semibold"
            >
              <span className="font-display font-bold">{index + 1}.</span>
              <span>{rule}</span>
            </li>
          ))}
        </ol>
        <button
          type="button"
          data-sfx="close"
          onClick={onClose}
          className="btn-brutal btn-lime mt-5 w-full px-4 py-2.5 text-sm"
        >
          Got it
        </button>
      </div>
    </div>
  )
}
