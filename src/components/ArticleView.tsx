import { useEffect, useRef } from 'react'
import { playSfx } from '../lib/sfx'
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
  const previousHtmlRef = useRef(html)
  const previousQueryRef = useRef(highlightQuery)

  useEffect(() => {
    const root = bodyRef.current
    if (!root) return
    const htmlChanged = previousHtmlRef.current !== html
    const queryShortened = highlightQuery.length < previousQueryRef.current.length
    previousHtmlRef.current = html
    previousQueryRef.current = highlightQuery

    const needle = highlightQuery.trim().toLocaleLowerCase('en-US')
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

    if (htmlChanged) {
      window.scrollTo({ top: 0 })
    }

    if (!needle || hits.length === 0) return

    const current = hits[((activeMatchIndex % hits.length) + hits.length) % hits.length]
    current.classList.add('wiki-link-current')
    if (!queryShortened) {
      current.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }
  }, [highlightQuery, html, activeMatchIndex, onMatchCount])

  return (
    <article className="wiki-article brutal anim-article p-4 sm:p-6">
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
            playSfx('block')
            onBlocked('This article does not exist on Wikipedia yet.')
            return
          }

          const nextTitle = anchor.dataset.wikiTitle
          if (!nextTitle) {
            playSfx('block')
            onBlocked('This link cannot be used in Wiki-Golf.')
            return
          }
          if (titlesMatch(nextTitle, title)) return
          playSfx('navigate')
          onNavigate(nextTitle)
        }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </article>
  )
}
