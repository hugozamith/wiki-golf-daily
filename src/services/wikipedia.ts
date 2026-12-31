import type { ResolvedTitle, WikiArticle } from '../types'

const API = 'https://en.wikipedia.org/w/api.php'
const WIKI_ORIGIN = 'https://en.wikipedia.org'

const BLOCKED_NAMESPACES = new Set([
  'file',
  'image',
  'category',
  'help',
  'wikipedia',
  'special',
  'template',
  'portal',
  'talk',
  'mediawiki',
  'module',
  'user',
  'book',
  'timedtext',
  'gadget',
  'topic',
  'draft',
  'education program',
])

const END_SECTIONS = new Set([
  'see also',
  'references',
  'external links',
  'bibliography',
  'notes',
  'further reading',
  'sources',
  'notes and references',
  'references and notes',
  'citations',
  'footnotes',
  'works cited',
  'general and cited references',
  'sources and references',
])

export class WikiError extends Error {
  readonly code: string

  constructor(message: string, code = 'wiki_error') {
    super(message)
    this.name = 'WikiError'
    this.code = code
  }
}

export function normalizeTitle(title: string): string {
  return decodeTitle(title).replace(/_/g, ' ').replace(/\s+/g, ' ').trim()
}

export function titlesMatch(a: string, b: string): boolean {
  return normalizeTitle(a).toLocaleLowerCase('en-US') ===
    normalizeTitle(b).toLocaleLowerCase('en-US')
}

function decodeTitle(title: string): string {
  try {
    return decodeURIComponent(title)
  } catch {
    return title
  }
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    const onAbort = () => {
      window.clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    }
    if (signal?.aborted) {
      onAbort()
      return
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

type QueueItem<T> = {
  background: boolean
  task: () => Promise<T>
  resolve: (value: T) => void
  reject: (reason: unknown) => void
}

const requestQueue: Array<QueueItem<unknown>> = []
let pumping = false
let lastRequestAt = 0

function enqueueRequest<T>(task: () => Promise<T>, background = false): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const item: QueueItem<T> = { background, task, resolve, reject }
    if (background) {
      requestQueue.push(item as QueueItem<unknown>)
    } else {
      const index = requestQueue.findIndex((entry) => entry.background)
      if (index === -1) requestQueue.push(item as QueueItem<unknown>)
      else requestQueue.splice(index, 0, item as QueueItem<unknown>)
    }
    void pumpQueue()
  })
}

async function pumpQueue(): Promise<void> {
  if (pumping) return
  pumping = true
  while (requestQueue.length > 0) {
    const item = requestQueue.shift()
    if (!item) break
    try {
      item.resolve(await item.task())
    } catch (error) {
      item.reject(error)
    }
  }
  pumping = false
}

async function apiGet<T>(
  params: Record<string, string>,
  signal?: AbortSignal,
  background = false,
): Promise<T> {
  const search = new URLSearchParams({
    format: 'json',
    origin: '*',
    ...params,
  })

  return enqueueRequest(async () => {
    for (let attempt = 0; attempt < 8; attempt += 1) {
      throwIfAborted(signal)
      const gap = Math.max(0, 120 - (Date.now() - lastRequestAt))
      if (gap > 0) await wait(gap, signal)

      const response = await fetch(`${API}?${search.toString()}`, { signal })
      lastRequestAt = Date.now()

      if (response.status === 429) {
        const retryAfter = Number(response.headers.get('retry-after'))
        const delay = Number.isFinite(retryAfter) && retryAfter > 0
          ? retryAfter * 1000
          : 1200 * (attempt + 1)
        await wait(delay, signal)
        continue
      }
      if (!response.ok) {
        throw new WikiError('Could not reach Wikipedia.', 'network')
      }
      return (await response.json()) as T
    }

    throw new WikiError('Wikipedia is busy. Try again.', 'rate_limited')
  }, background)
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
}

type QueryPage = {
  pageid?: number
  title?: string
  missing?: string
  invalid?: string
  links?: Array<{ title: string }>
  linkshere?: Array<{ title: string }>
}

type QueryResponse = {
  continue?: Record<string, string>
  query?: {
    pages?: Record<string, QueryPage>
    redirects?: Array<{ from: string; to: string }>
    normalized?: Array<{ from: string; to: string }>
  }
  error?: { code: string; info: string }
}

type ParseResponse = {
  parse?: {
    title: string
    pageid: number
    redirects?: Array<{ from: string; to: string }>
    text?: { '*': string }
  }
  error?: { code: string; info: string }
}

type ExtractResponse = {
  query?: {
    pages?: Record<
      string,
      {
        title?: string
        extract?: string
        description?: string
        missing?: string
      }
    >
  }
}

export async function resolveTitle(
  title: string,
  signal?: AbortSignal,
  background = false,
): Promise<ResolvedTitle> {
  const data = await apiGet<QueryResponse>(
    {
      action: 'query',
      titles: title,
      redirects: '1',
    },
    signal,
    background,
  )

  if (data.error) {
    throw new WikiError(data.error.info, data.error.code)
  }

  const page = Object.values(data.query?.pages ?? {})[0]
  if (!page || page.missing !== undefined || page.invalid !== undefined || !page.pageid || !page.title) {
    throw new WikiError(`The article "${title}" was not found.`, 'missing')
  }

  return { title: page.title, pageid: page.pageid }
}

export async function fetchArticle(
  title: string,
  signal?: AbortSignal,
  background = false,
): Promise<WikiArticle> {
  const data = await apiGet<ParseResponse>(
    {
      action: 'parse',
      page: title,
      prop: 'text',
      redirects: '1',
      disableeditsection: '1',
      disabletoc: '1',
    },
    signal,
    background,
  )

  if (data.error) {
    const missing = data.error.code === 'missingtitle' || data.error.code === 'invalidtitle'
    throw new WikiError(
      missing
        ? `The article "${title}" does not exist on Wikipedia.`
        : 'Could not load the article.',
      data.error.code,
    )
  }

  const parsed = data.parse
  const rawHtml = parsed?.text?.['*']
  if (!parsed || !rawHtml) {
    throw new WikiError('Wikipedia returned an empty article.', 'empty')
  }

  return {
    title: parsed.title,
    pageid: parsed.pageid,
    html: sanitizeArticleHtml(rawHtml),
    redirects: (parsed.redirects ?? []).map((item) => item.to),
  }
}

export function extractPlayableTitles(html: string): string[] {
  const parser = new DOMParser()
  const doc = parser.parseFromString(html, 'text/html')
  const titles: string[] = []
  const seen = new Set<string>()

  doc.querySelectorAll('[data-wiki-title]').forEach((node) => {
    const title = normalizeTitle(node.getAttribute('data-wiki-title') ?? '')
    if (!title) return
    const key = title.toLocaleLowerCase('en-US')
    if (seen.has(key)) return
    seen.add(key)
    titles.push(title)
  })

  return titles
}

function titleKey(title: string): string {
  return normalizeTitle(title).toLocaleLowerCase('en-US')
}

function applyTitleMaps(
  title: string,
  normalized: Map<string, string>,
  redirects: Map<string, string>,
): string {
  const first = normalized.get(title) ?? title
  return redirects.get(first) ?? first
}

export async function resolveTitles(
  titles: string[],
  signal?: AbortSignal,
  background = false,
): Promise<Map<string, ResolvedTitle>> {
  const resolved = new Map<string, ResolvedTitle>()
  const unique = [...new Set(titles.map((title) => normalizeTitle(title)).filter(Boolean))]

  for (let index = 0; index < unique.length; index += 50) {
    const chunk = unique.slice(index, index + 50)
    const data = await apiGet<QueryResponse>(
      {
        action: 'query',
        titles: chunk.join('|'),
        redirects: '1',
      },
      signal,
      background,
    )

    if (data.error) {
      throw new WikiError(data.error.info, data.error.code)
    }

    const normalized = new Map(
      (data.query?.normalized ?? []).map((item) => [item.from, item.to]),
    )
    const redirects = new Map(
      (data.query?.redirects ?? []).map((item) => [item.from, item.to]),
    )
    const pages = Object.values(data.query?.pages ?? {})

    for (const requested of chunk) {
      const canonical = applyTitleMaps(requested, normalized, redirects)
      const page = pages.find((item) => item.title === canonical)
      if (!page?.pageid || !page.title || page.missing !== undefined || page.invalid !== undefined) {
        continue
      }
      resolved.set(titleKey(requested), { title: page.title, pageid: page.pageid })
    }
  }

  return resolved
}

async function collectQueryTitles(
  title: string,
  prop: 'links' | 'linkshere',
  signal?: AbortSignal,
  background = false,
): Promise<string[]> {
  const titles: string[] = []
  let cont: Record<string, string> = {}

  for (let page = 0; page < 200; page += 1) {
    const data = await apiGet<QueryResponse>(
      {
        action: 'query',
        titles: title,
        redirects: '1',
        prop,
        ...(prop === 'links'
          ? { plnamespace: '0', pllimit: 'max' }
          : { lhnamespace: '0', lhlimit: 'max' }),
        ...cont,
      },
      signal,
      background,
    )

    if (data.error) {
      throw new WikiError(data.error.info, data.error.code)
    }

    const result = Object.values(data.query?.pages ?? {})[0]
    const items = prop === 'links' ? result?.links : result?.linkshere
    for (const item of items ?? []) titles.push(item.title)

    if (!data.continue) break
    cont = data.continue
  }

  return titles
}

export async function fetchOutgoingWikiLinks(
  title: string,
  signal?: AbortSignal,
  background = false,
): Promise<string[]> {
  return collectQueryTitles(title, 'links', signal, background)
}

export async function fetchIncomingWikiLinks(
  title: string,
  signal?: AbortSignal,
  background = false,
): Promise<string[]> {
  return collectQueryTitles(title, 'linkshere', signal, background)
}

export async function fetchSummary(
  title: string,
  signal?: AbortSignal,
): Promise<string> {
  const data = await apiGet<ExtractResponse>(
    {
      action: 'query',
      titles: title,
      redirects: '1',
      prop: 'extracts|description',
      exintro: '1',
      explaintext: '1',
      exchars: '280',
    },
    signal,
  )

  const page = Object.values(data.query?.pages ?? {})[0]
  const extract = page?.extract?.trim() || page?.description?.trim()
  if (!extract) {
    return 'No summary available for this article.'
  }
  return extract
}

export function articleReachedTarget(
  article: WikiArticle,
  targetTitle: string,
  targetPageId: number,
): boolean {
  if (article.pageid === targetPageId) return true
  if (titlesMatch(article.title, targetTitle)) return true
  return article.redirects.some((title) => titlesMatch(title, targetTitle))
}

type LinkClass =
  | { kind: 'internal'; title: string }
  | { kind: 'blocked' }
  | { kind: 'anchor' }
  | { kind: 'external' }
  | { kind: 'missing' }

export function classifyHref(href: string, currentTitle: string): LinkClass {
  if (!href || href.startsWith('#')) return { kind: 'anchor' }

  let url: URL
  try {
    url = new URL(href, WIKI_ORIGIN)
  } catch {
    return { kind: 'blocked' }
  }

  const host = url.hostname.replace(/^www\./, '')
  const isWiki = host === 'en.wikipedia.org' || host === 'en.m.wikipedia.org'
  if (!isWiki) {
    if (url.protocol === 'http:' || url.protocol === 'https:') return { kind: 'external' }
    return { kind: 'blocked' }
  }

  if (url.searchParams.get('redlink') === '1' || url.searchParams.get('action') === 'edit') {
    return { kind: 'missing' }
  }

  let rawTitle = ''
  if (url.pathname.startsWith('/wiki/')) {
    rawTitle = url.pathname.slice('/wiki/'.length)
  } else if (url.pathname === '/w/index.php') {
    rawTitle = url.searchParams.get('title') ?? ''
  } else {
    return { kind: 'blocked' }
  }

  const title = normalizeTitle(rawTitle.split('#')[0] ?? '')
  if (!title) return { kind: 'anchor' }

  const colon = title.indexOf(':')
  if (colon > 0) {
    const ns = title.slice(0, colon).toLocaleLowerCase('en-US')
    if (BLOCKED_NAMESPACES.has(ns)) return { kind: 'blocked' }
  }

  if (titlesMatch(title, currentTitle) && (url.hash || href.includes('#'))) {
    return { kind: 'anchor' }
  }

  return { kind: 'internal', title }
}

export function sanitizeArticleHtml(html: string): string {
  const parser = new DOMParser()
  const doc = parser.parseFromString(html, 'text/html')
  const root = doc.body

  root.querySelectorAll('style, script, link, meta, noscript').forEach((node) => node.remove())

  const junkSelectors = [
    '.mw-editsection',
    '#toc',
    '.toc',
    '.mw-table-of-contents',
    'sup.reference',
    'ol.references',
    '.reflist',
    '.mw-references-wrap',
    '.references',
    '.navbox',
    '.vertical-navbox',
    '.navbox-styles',
    '.sidebar',
    'table.sidebar',
    '.sistersitebox',
    '.side-box',
    '.metadata',
    '.ambox',
    '.tmbox',
    '.cmbox',
    '.ombox',
    '.fmbox',
    '.dmbox',
    '.imbox',
    '.mbox-small',
    '.mw-warning',
    '.noprint',
    '.mw-empty-elt',
    '.mw-jump-link',
    '.shortdescription',
    '.authority-control',
    '.portal',
    '.sister-wikipedia',
    '.mw-kartographer-container',
    '.mw-kartographer-map',
    'table.ambox',
    '.bandeira-stub',
    '.stub',
  ]
  root.querySelectorAll(junkSelectors.join(',')).forEach((node) => node.remove())

  removeEndSections(root)
  unwrapFileLinks(root)
  rewriteMediaUrls(root)
  markLinks(root)
  cleanInfoboxes(root)
  wrapWideTables(root)
  neutralizeThemeStyles(root)

  const output = root.querySelector('.mw-parser-output') ?? root
  return output.innerHTML
}

function headingInfo(element: Element): { level: number; text: string } | null {
  if (/^H[1-6]$/.test(element.tagName)) {
    return {
      level: Number(element.tagName[1]),
      text: cleanHeading(element.textContent ?? ''),
    }
  }
  if (element.classList.contains('mw-heading')) {
    const heading = element.querySelector('h1, h2, h3, h4, h5, h6')
    if (!heading) return null
    return {
      level: Number(heading.tagName[1]),
      text: cleanHeading(heading.textContent ?? ''),
    }
  }
  return null
}

function cleanHeading(text: string): string {
  return text.replace(/\[edit\]/gi, '').replace(/\s+/g, ' ').trim().toLocaleLowerCase('en-US')
}

function removeEndSections(root: HTMLElement): void {
  const container = root.querySelector('.mw-parser-output') ?? root
  const nodes = Array.from(container.children)

  for (let i = 0; i < nodes.length; i += 1) {
    const info = headingInfo(nodes[i])
    if (!info || info.level > 2) continue
    if (!END_SECTIONS.has(info.text)) continue

    let cursor: Element | null = nodes[i]
    while (cursor) {
      const next: Element | null = cursor.nextElementSibling
      cursor.remove()
      if (!next) break
      const nextInfo = headingInfo(next)
      if (nextInfo && nextInfo.level <= 2) break
      cursor = next
    }
  }
}

function unwrapFileLinks(root: HTMLElement): void {
  root.querySelectorAll('a').forEach((anchor) => {
    const href = anchor.getAttribute('href') ?? ''
    const classified = classifyHref(href, '')
    if (classified.kind !== 'blocked') return
    if (anchor.querySelector('img, picture, video')) {
      const parent = anchor.parentNode
      if (!parent) return
      while (anchor.firstChild) parent.insertBefore(anchor.firstChild, anchor)
      parent.removeChild(anchor)
    }
  })
}

function rewriteMediaUrls(root: HTMLElement): void {
  root.querySelectorAll('img, source').forEach((node) => {
    const el = node as HTMLImageElement
    const src = el.getAttribute('src')
    if (src?.startsWith('//')) el.setAttribute('src', `https:${src}`)
    const srcset = el.getAttribute('srcset')
    if (srcset) {
      el.setAttribute(
        'srcset',
        srcset.replace(/(^|,\s*)\/\//g, '$1https://'),
      )
    }
    el.setAttribute('loading', 'lazy')
    el.removeAttribute('srcset')
  })
}

function markLinks(root: HTMLElement): void {
  root.querySelectorAll('a').forEach((anchor) => {
    const href = anchor.getAttribute('href') ?? ''
    const classified = classifyHref(href, '')

    if (classified.kind === 'internal') {
      anchor.classList.add('wiki-link')
      anchor.setAttribute('data-wiki-title', classified.title)
      anchor.setAttribute('href', '#')
      return
    }

    if (classified.kind === 'missing' || anchor.classList.contains('new')) {
      anchor.classList.add('wiki-link-missing')
      anchor.setAttribute('data-wiki-missing', '1')
      anchor.setAttribute('href', '#')
      return
    }

    const span = root.ownerDocument.createElement('span')
    span.className = classified.kind === 'external' ? 'wiki-external' : 'wiki-blocked'
    span.innerHTML = anchor.innerHTML
    anchor.replaceWith(span)
  })
}

function cleanInfoboxes(root: HTMLElement): void {
  const container = (root.querySelector('.mw-parser-output') ?? root) as HTMLElement
  const boxes = Array.from(
    root.querySelectorAll('.infobox, .infobox_v2, table.infobox'),
  )

  for (const box of boxes) {
    if (box.closest('.wiki-infobox-panel')) continue
    box.classList.add('wiki-infobox')
    box.querySelectorAll('img').forEach((img) => {
      img.removeAttribute('width')
      img.removeAttribute('height')
    })
    box.querySelectorAll('th, td').forEach((cell) => {
      cell.removeAttribute('width')
      cell.removeAttribute('height')
    })

    const details = root.ownerDocument.createElement('details')
    details.className = 'wiki-infobox-panel'
    const summary = root.ownerDocument.createElement('summary')
    summary.textContent = 'Article facts'
    box.replaceWith(details)
    details.append(summary, box)

    const firstParagraph = Array.from(container.children).find(
      (node) => node.tagName === 'P' && (node.textContent ?? '').trim().length > 0,
    )
    if (firstParagraph) firstParagraph.after(details)
    else container.append(details)
  }
}

function wrapWideTables(root: HTMLElement): void {
  root.querySelectorAll('table').forEach((table) => {
    if (table.classList.contains('wiki-infobox')) return
    if (table.closest('.wiki-infobox, .wiki-infobox-panel')) return
    if (table.getAttribute('role') === 'presentation') return
    if (table.classList.contains('col-begin')) return
    if (table.parentElement?.classList.contains('wiki-table-scroll')) return
    const wrap = root.ownerDocument.createElement('div')
    wrap.className = 'wiki-table-scroll'
    table.replaceWith(wrap)
    wrap.append(table)
  })
}

const THEME_STYLE_PROPS = new Set([
  'color',
  'background',
  'background-color',
  'background-image',
  'border-color',
  'border-top-color',
  'border-right-color',
  'border-bottom-color',
  'border-left-color',
])

function neutralizeThemeStyles(root: HTMLElement): void {
  root.querySelectorAll<HTMLElement>('[style], [bgcolor], [color]').forEach((el) => {
    el.removeAttribute('bgcolor')
    el.removeAttribute('color')
    const style = el.getAttribute('style')
    if (!style) return

    const cleaned = style
      .split(';')
      .map((rule) => rule.trim())
      .filter(Boolean)
      .filter((rule) => {
        const prop = rule.split(':')[0]?.trim().toLowerCase() ?? ''
        return !THEME_STYLE_PROPS.has(prop)
      })
      .join('; ')

    if (cleaned) el.setAttribute('style', cleaned)
    else el.removeAttribute('style')
  })
}
