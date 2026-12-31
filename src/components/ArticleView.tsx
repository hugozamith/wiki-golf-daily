import { useEffect, useRef } from 'react'
import { titlesMatch } from '../services/wikipedia'

type ArticleViewProps = {
  title: string
  html: string
  disabled?: boolean
  highlightQuery?: string
  activeMatchIndex?: number
  onMatchCount?: (count: number) => void
  onNavigate: (title: string) => void
  onBlocked: (message: string) => void
}

export function ArticleView({
  title,
  html,
  disabled,
  highlightQuery = '',
  activeMatchIndex = 0,
  onMatchCount,
  onNavigate,
  onBlocked,
}: ArticleViewProps) {
  const bodyRef = useRef<HTMLDivElement>(null)
  const previousQueryRef = useRef(highlightQuery)
  const previousHtmlRef = useRef(html)

  useEffect(() => {
    const root = bodyRef.current
    if (!root) return
    const previousQuery = previousQueryRef.current
    const htmlChanged = previousHtmlRef.current !== html
    previousQueryRef.current = highlightQuery
    previousHtmlRef.current = html

    const needle = highlightQuery.trim().toLocaleLowerCase('en-US')
    const deleting = highlightQuery.length < previousQuery.length
    const hits: HTMLAnchorElement[] = []

    root.querySelectorAll('a.wiki-link').forEach((anchor) => {
      const link = anchor as HTMLAnchorElement
      const linkTitle = (link.getAttribute('data-wiki-title') ?? '').toLocaleLowerCase('en-US')
      const text = (link.textContent ?? '').toLocaleLowerCase('en-US')
      const hit = Boolean(needle) && (linkTitle.includes(needle) || text.includes(needle))
      link.classList.toggle('wiki-link-hit', hit)
      link.classList.remove('wiki-link-current')
      if (hit) hits.push(link)
    })

    onMatchCount?.(hits.length)

    if (!needle) {
      if (previousQuery.length > 0 || htmlChanged) {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
      return
    }

    if (hits.length === 0) {
      if (deleting) window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    const current = hits[((activeMatchIndex % hits.length) + hits.length) % hits.length]
    current.classList.add('wiki-link-current')
    if (deleting) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    current.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [highlightQuery, html, activeMatchIndex, onMatchCount])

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
