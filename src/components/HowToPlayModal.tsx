import { X } from 'lucide-react'

type HowToPlayModalProps = {
  open: boolean
  onClose: () => void
}

export function HowToPlayModal({ open, onClose }: HowToPlayModalProps) {
  if (!open) return null

  return (
    <div className="anim-overlay fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
      <div
        role="dialog"
        aria-labelledby="howto-title"
        className="brutal anim-pop max-h-[90vh] w-full max-w-lg overflow-y-auto p-6"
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
        <ol className="space-y-3 text-sm leading-relaxed">
          <li className="border-[3px] border-ink bg-paper p-3">
            <span className="font-display font-bold">1.</span> You start on one
            article and must reach the target article using only internal
            English Wikipedia links. External links, missing pages, and special
            pages cannot be used.
          </li>
          <li className="border-[3px] border-ink bg-paper p-3">
            <span className="font-display font-bold">2.</span> The bar at the top
            is the timer. It starts at 5 minutes when the starting article is
            ready, and it pauses while the next article loads. Each article
            click, or a jump back through the path chips, costs 1 click and 10
            seconds. Step Back returns to the previous page and costs 1 click
            and 5 seconds.
          </li>
          <li className="border-[3px] border-ink bg-paper p-3">
            <span className="font-display font-bold">3.</span> The live tier
            follows the bar: Oracle above 83%, Grandmaster above 67%, Scholar
            above 50%, Apprentice above 33%, Tourist above 17%, and Buffoon for
            the rest. If the bar hits zero, the run scores 0.
          </li>
          <li className="border-[3px] border-ink bg-paper p-3">
            <span className="font-display font-bold">4.</span> The daily
            challenge is three runs with different pairs. Each finished run
            scores the seconds left on the clock, up to 300. The daily score is
            the sum of those three runs, up to 900. The daily tier comes from
            that combined score.
          </li>
          <li className="border-[3px] border-ink bg-paper p-3">
            <span className="font-display font-bold">5.</span> See also,
            references, and similar end sections are removed from the article.
            Start typing, or press Ctrl+F, to find links on the current page.
          </li>
          <li className="border-[3px] border-ink bg-paper p-3">
            <span className="font-display font-bold">6.</span> After all three
            runs, the menu shows a practice benchmark for today&apos;s score.
            Training is unlimited practice. Past editions live in the archive.
            Training and archive rounds do not change your streak.
          </li>
          <li className="border-[3px] border-ink bg-paper p-3">
            <span className="font-display font-bold">7.</span> Clicks, page
            hops, and results play short sound effects. Use the speaker button
            to mute them.
          </li>
        </ol>
        <button
          type="button"
          data-sfx="close"
          onClick={onClose}
          className="btn-brutal btn-lime mt-6 w-full px-4 py-2.5 text-sm"
        >
          Got it
        </button>
      </div>
    </div>
  )
}
