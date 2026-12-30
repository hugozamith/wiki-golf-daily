import { useEffect, useRef } from 'react'
import { titlesMatch } from '../services/wikipedia'

type ArticleViewProps = {
  title: string
  html: string
  disabled?: boolean
  highlightQuery?: string
  onNavigate: (title: string) => void
  onBlocked: (message: string) => void
}

export function ArticleView({
  title,
  html,
  disabled,
  highlightQuery = '',
  onNavigate,
  onBlocked,
}: ArticleViewProps) {
  const bodyRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = bodyRef.current
    if (!root) return
    const needle = highlightQuery.trim().toLocaleLowerCase('en-US')
    root.querySelectorAll('a.wiki-link').forEach((anchor) => {
      const linkTitle = (anchor.getAttribute('data-wiki-title') ?? '').toLocaleLowerCase('en-US')
      const text = (anchor.textContent ?? '').toLocaleLowerCase('en-US')
      const hit = Boolean(needle) && (linkTitle.includes(needle) || text.includes(needle))
      anchor.classList.toggle('wiki-link-hit', hit)
    })
  }, [highlightQuery, html])

  return (
    <article className="wiki-article brutal p-4 sm:p-6">
      <p className="font-mono mb-2 text-[11px] font-bold uppercase tracking-[0.18em]">
        Article in play
      </p>
      <h1 className="font-display mb-4 text-3xl font-bold uppercase tracking-tight sm:text-4xl">
        {title}
      </h1>
      <div
        ref={bodyRef}
        className="wiki-body"
        onClick={(event) => {
          const target = event.target as HTMLElement
          if (target.closest('summary')) return
          const anchor = target.closest('a')
          if (!anchor) return
          event.preventDefault()
          if (disabled) return

          if (anchor.dataset.wikiMissing === '1') {
            onBlocked('This article does not exist on Wikipedia yet.')
            return
          }

          const nextTitle = anchor.dataset.wikiTitle
          if (!nextTitle) {
            onBlocked('This link cannot be used in Wiki-Golf.')
            return
          }
          if (titlesMatch(nextTitle, title)) return
          onNavigate(nextTitle)
        }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </article>
  )
}
