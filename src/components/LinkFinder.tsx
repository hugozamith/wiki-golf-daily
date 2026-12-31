import { ChevronDown, ChevronUp, Search } from 'lucide-react'
import { useEffect, useRef } from 'react'

type LinkFinderProps = {
  disabled?: boolean
  query: string
  matchCount: number
  matchIndex: number
  onQuery: (value: string) => void
  onPrev: () => void
  onNext: () => void
}

export function LinkFinder({
  disabled = false,
  query,
  matchCount,
  matchIndex,
  onQuery,
  onPrev,
  onNext,
}: LinkFinderProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const needle = query.trim()
  const countLabel = needle
    ? matchCount === 0
      ? '0/0'
      : `${matchIndex + 1}/${matchCount}`
    : ''

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'f') {
        event.preventDefault()
        inputRef.current?.focus()
        inputRef.current?.select()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div className="brutal flex h-[66px] w-full items-center gap-2 bg-card px-3">
      <Search size={14} className="shrink-0" />
      <input
        ref={inputRef}
        type="search"
        value={query}
        disabled={disabled}
        onChange={(event) => onQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            if (event.shiftKey) onPrev()
            else onNext()
          }
          if (event.key === 'Escape') {
            event.preventDefault()
            onQuery('')
            inputRef.current?.blur()
          }
        }}
        placeholder="Find a link"
        className="min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none placeholder:font-medium placeholder:opacity-70"
        aria-label="Find a link on this article"
      />
      {countLabel && (
        <span className="font-mono shrink-0 text-[10px] font-bold tabular-nums">
          {countLabel}
        </span>
      )}
      <button
        type="button"
        disabled={disabled || matchCount === 0}
        onClick={onPrev}
        className="btn-brutal p-0.5"
        aria-label="Previous match"
      >
        <ChevronUp size={14} />
      </button>
      <button
        type="button"
        disabled={disabled || matchCount === 0}
        onClick={onNext}
        className="btn-brutal p-0.5"
        aria-label="Next match"
      >
        <ChevronDown size={14} />
      </button>
    </div>
  )
}
