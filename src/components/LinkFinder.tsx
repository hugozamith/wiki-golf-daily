import { Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { extractPlayableTitles } from '../services/wikipedia'

type LinkFinderProps = {
  html: string
  disabled?: boolean
  query: string
  onQuery: (value: string) => void
  onNavigate: (title: string) => void
}

export function LinkFinder({
  html,
  disabled = false,
  query,
  onQuery,
  onNavigate,
}: LinkFinderProps) {
  const [open, setOpen] = useState(false)
  const titles = useMemo(() => extractPlayableTitles(html), [html])
  const needle = query.trim().toLocaleLowerCase('en-US')
  const matches = needle
    ? titles.filter((title) => title.toLocaleLowerCase('en-US').includes(needle)).slice(0, 10)
    : []

  return (
    <div className="brutal mb-4 p-3">
      <div className="flex items-center gap-2">
        <Search size={16} className="shrink-0" />
        <input
          type="search"
          value={query}
          disabled={disabled}
          onChange={(event) => {
            onQuery(event.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          placeholder={`Find a link · ${titles.length} on this page`}
          className="min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none placeholder:font-medium placeholder:opacity-70"
          aria-label="Find a link on this article"
        />
      </div>

      {open && needle && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {matches.length === 0 ? (
            <li className="text-sm">No matching links on this page.</li>
          ) : (
            matches.map((title) => (
              <li key={title}>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onNavigate(title)}
                  className="btn-brutal px-2 py-1 text-xs"
                >
                  {title}
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}
