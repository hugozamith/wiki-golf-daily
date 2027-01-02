import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react'

type BreadcrumbsProps = {
  path: string[]
  disabled?: boolean
  onNavigate?: (title: string) => void
}

const TAPES = ['bg-[#FF2E93]', 'bg-[#B8FF00]', 'bg-[#00E5FF]', 'bg-[#FF6B00]', 'bg-[#FACC15]']

export function Breadcrumbs({ path, disabled = false, onNavigate }: BreadcrumbsProps) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef({ active: false, startX: 0, startScroll: 0, moved: false })
  const [overflowing, setOverflowing] = useState(false)

  useLayoutEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) return

    const update = () => {
      const overflow = scroller.scrollWidth - scroller.clientWidth
      const nextOverflowing = overflow > 2
      setOverflowing(nextOverflowing)
      scroller.scrollLeft = nextOverflowing ? overflow : 0
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(scroller)
    return () => observer.disconnect()
  }, [path])

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const scroller = scrollerRef.current
    if (!scroller || event.button !== 0) return
    if (scroller.scrollWidth - scroller.clientWidth <= 2) return
    dragRef.current = {
      active: true,
      startX: event.clientX,
      startScroll: scroller.scrollLeft,
      moved: false,
    }
    scroller.setPointerCapture(event.pointerId)
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const scroller = scrollerRef.current
    if (!scroller || !dragRef.current.active) return
    const delta = event.clientX - dragRef.current.startX
    if (Math.abs(delta) > 4) dragRef.current.moved = true
    scroller.scrollLeft = dragRef.current.startScroll - delta
  }

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    const scroller = scrollerRef.current
    if (scroller?.hasPointerCapture(event.pointerId)) {
      scroller.releasePointerCapture(event.pointerId)
    }
    dragRef.current.active = false
  }

  if (path.length === 0) return null

  return (
    <div className="border-b-[3px] border-ink bg-paper-dots">
      <div
        ref={scrollerRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={(event) => {
          if (!dragRef.current.moved) return
          event.preventDefault()
          event.stopPropagation()
          dragRef.current.moved = false
        }}
        className={`mx-auto flex w-full max-w-6xl items-center gap-2 overflow-x-auto px-4 py-3 ${
          overflowing
            ? 'cursor-grab active:cursor-grabbing [scrollbar-width:thin]'
            : '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
        }`}
      >
        {path.map((step, index) => {
          const current = index === path.length - 1
          const clickable = Boolean(onNavigate) && !disabled && !current
          const chipClass = `accent-chip border-[3px] border-ink px-2.5 py-1 text-xs font-bold uppercase tracking-tight shadow-[3px_3px_0px_var(--shadow)] ${
            TAPES[index % TAPES.length]
          } ${index % 2 === 0 ? '-rotate-1' : 'rotate-1'} ${current ? 'anim-chip' : ''}`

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
