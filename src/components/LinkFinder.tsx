import { ChevronDown, ChevronUp, Search } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { playSfx } from '../lib/sfx'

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
  const queryRef = useRef(query)
  const disabledRef = useRef(disabled)
  const matchCountRef = useRef(matchCount)

  useEffect(() => {
    queryRef.current = query
    disabledRef.current = disabled
    matchCountRef.current = matchCount
  }, [query, disabled, matchCount])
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
        return
      }

      if (disabledRef.current) return
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (document.querySelector('[role=dialog]')) return

      const target = event.target as HTMLElement | null
      const inFinder = target === inputRef.current
      const typingElsewhere =
        Boolean(target) &&
        !inFinder &&
        (target?.tagName === 'INPUT' ||
          target?.tagName === 'TEXTAREA' ||
          Boolean(target?.isContentEditable))
      if (typingElsewhere) return
      if (inFinder) return

      if (event.key === 'Backspace') {
        if (!queryRef.current) return
        event.preventDefault()
        onQuery(queryRef.current.slice(0, -1))
        inputRef.current?.focus()
        return
      }

      if (event.key === 'Enter' && queryRef.current.trim() && matchCountRef.current > 0) {
        event.preventDefault()
        playSfx('tick')
        if (event.shiftKey) onPrev()
        else onNext()
        return
      }

      if (event.key === 'Escape' && queryRef.current) {
        event.preventDefault()
        onQuery('')
        return
      }

      if (event.key.length === 1 && (event.key !== ' ' || queryRef.current.length > 0)) {
        event.preventDefault()
        onQuery(queryRef.current + event.key)
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onNext, onPrev, onQuery])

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
        data-sfx="tick"
        disabled={disabled || matchCount === 0}
        onClick={onPrev}
        className="btn-brutal p-0.5"
        aria-label="Previous match"
      >
        <ChevronUp size={14} />
      </button>
      <button
        type="button"
        data-sfx="tick"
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
