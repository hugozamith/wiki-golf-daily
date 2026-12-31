import { useLayoutEffect, useRef } from 'react'

type BreadcrumbsProps = {
  path: string[]
  disabled?: boolean
  onNavigate?: (title: string) => void
}

const TAPES = ['bg-[#FF2E93]', 'bg-[#B8FF00]', 'bg-[#00E5FF]', 'bg-[#FF6B00]', 'bg-[#FACC15]']

export function Breadcrumbs({ path, disabled = false, onNavigate }: BreadcrumbsProps) {
  const scrollerRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) return
    scroller.scrollLeft = scroller.scrollWidth
  }, [path])

  if (path.length === 0) return null

  return (
    <div className="border-b-[3px] border-ink bg-paper">
      <div
        ref={scrollerRef}
        className="mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto px-3 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {path.map((step, index) => {
          const current = index === path.length - 1
          const clickable = Boolean(onNavigate) && !disabled && !current
          const chipClass = `accent-chip border-[3px] border-ink px-2.5 py-1 text-xs font-bold uppercase tracking-tight shadow-[3px_3px_0px_var(--shadow)] ${
            TAPES[index % TAPES.length]
          } ${index % 2 === 0 ? '-rotate-1' : 'rotate-1'}`

          return (
            <span key={`${step}-${index}`} className="flex shrink-0 items-center gap-2">
              {index > 0 && (
                <span className="h-[3px] w-4 bg-[var(--border)]" aria-hidden="true" />
              )}
              {clickable ? (
                <button
                  type="button"
                  onClick={() => onNavigate?.(step)}
                  className={`${chipClass} cursor-pointer hover:brightness-95`}
                  aria-label={`Go back to ${step}`}
                >
                  {step}
                </button>
              ) : (
                <span className={chipClass} aria-current={current ? 'page' : undefined}>
                  {step}
                </span>
              )}
            </span>
          )
        })}
      </div>
    </div>
  )
}
