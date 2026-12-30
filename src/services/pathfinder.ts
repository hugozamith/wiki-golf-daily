import {
  extractPlayableTitles,
  fetchArticle,
  fetchIncomingWikiLinks,
  fetchOutgoingWikiLinks,
  resolveTitle,
  resolveTitles,
  titlesMatch,
} from './wikipedia'
import type { WikiArticle } from '../types'

type ResolvedLink = {
  title: string
  pageid: number
}

export type PathSearchCache = {
  articles: Map<string, WikiArticle>
  playable: Map<string, ResolvedLink[]>
  outgoing: Map<string, string[]>
  articleLoads: Map<string, Promise<WikiArticle>>
  playableLoads: Map<string, Promise<ResolvedLink[]>>
}

type SearchContext = {
  targetTitle: string
  targetPageId: number
  incoming: Set<string>
  signal?: AbortSignal
  articles: Map<string, WikiArticle>
  playable: Map<string, ResolvedLink[]>
  outgoing: Map<string, string[]>
  articleLoads: Map<string, Promise<WikiArticle>>
  playableLoads: Map<string, Promise<ResolvedLink[]>>
}

export function createPathSearchCache(): PathSearchCache {
  return {
    articles: new Map(),
    playable: new Map(),
    outgoing: new Map(),
    articleLoads: new Map(),
    playableLoads: new Map(),
  }
}

function keyOf(title: string): string {
  return title.replace(/_/g, ' ').replace(/\s+/g, ' ').trim().toLocaleLowerCase('en-US')
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
}

async function loadArticle(ctx: SearchContext, title: string): Promise<WikiArticle> {
  const cached = ctx.articles.get(keyOf(title))
  if (cached) return cached
  const pending = ctx.articleLoads.get(keyOf(title))
  if (pending) return pending

  const load = fetchArticle(title, ctx.signal, true).then((article) => {
    ctx.articles.set(keyOf(title), article)
    ctx.articles.set(keyOf(article.title), article)
    ctx.articleLoads.delete(keyOf(title))
    ctx.articleLoads.delete(keyOf(article.title))
    return article
  })
  ctx.articleLoads.set(keyOf(title), load)
  return load
}

async function playableLinks(ctx: SearchContext, title: string): Promise<ResolvedLink[]> {
  const article = await loadArticle(ctx, title)
  const cached = ctx.playable.get(keyOf(article.title))
  if (cached) return cached
  const pending = ctx.playableLoads.get(keyOf(article.title))
  if (pending) return pending

  const load = (async () => {
    const requested = extractPlayableTitles(article.html)
    const resolved = await resolveTitles(requested, ctx.signal, true)
    const links: ResolvedLink[] = []
    const seen = new Set<string>()

    for (const item of requested) {
      const match = resolved.get(keyOf(item))
      if (!match) continue
      const key = keyOf(match.title)
      if (seen.has(key) || key === keyOf(article.title)) continue
      seen.add(key)
      links.push({ title: match.title, pageid: match.pageid })
    }

    ctx.playable.set(keyOf(article.title), links)
    ctx.playableLoads.delete(keyOf(article.title))
    return links
  })()

  ctx.playableLoads.set(keyOf(article.title), load)
  return load
}

async function outgoingLinks(ctx: SearchContext, title: string): Promise<string[]> {
  const cached = ctx.outgoing.get(keyOf(title))
  if (cached) return cached
  const links = await fetchOutgoingWikiLinks(title, ctx.signal, true)
  ctx.outgoing.set(keyOf(title), links)
  return links
}

function reachesTarget(link: ResolvedLink, ctx: SearchContext): boolean {
  return link.pageid === ctx.targetPageId || titlesMatch(link.title, ctx.targetTitle)
}

function playableHas(links: ResolvedLink[], title: string, pageId?: number): boolean {
  return links.some(
    (link) =>
      titlesMatch(link.title, title) || (pageId != null && link.pageid === pageId),
  )
}

async function findFastPlayablePath(
  startTitle: string,
  ctx: SearchContext,
): Promise<string[] | null> {
  const startLinks = await playableLinks(ctx, startTitle)
  if (findTargetLink(startLinks, ctx)) {
    return [startTitle, ctx.targetTitle]
  }

  for (const mid of startLinks) {
    throwIfAborted(ctx.signal)
    if (!ctx.incoming.has(keyOf(mid.title))) continue
    const midLinks = await playableLinks(ctx, mid.title)
    if (findTargetLink(midLinks, ctx)) {
      return [startTitle, mid.title, ctx.targetTitle]
    }
  }

  for (const via of startLinks) {
    throwIfAborted(ctx.signal)
    const viaOut = await outgoingLinks(ctx, via.title)
    const hop =
      viaOut.find((title) => titlesMatch(title, ctx.targetTitle)) ??
      viaOut.find((title) => ctx.incoming.has(keyOf(title)))
    if (!hop) continue

    const viaLinks = await playableLinks(ctx, via.title)
    if (findTargetLink(viaLinks, ctx)) {
      return [startTitle, via.title, ctx.targetTitle]
    }
    if (!playableHas(viaLinks, hop)) continue

    if (titlesMatch(hop, ctx.targetTitle)) {
      return [startTitle, via.title, ctx.targetTitle]
    }

    const hopLinks = await playableLinks(ctx, hop)
    if (findTargetLink(hopLinks, ctx)) {
      return [startTitle, via.title, hop, ctx.targetTitle]
    }
  }

  return null
}

function findTargetLink(links: ResolvedLink[], ctx: SearchContext): ResolvedLink | undefined {
  return links.find((link) => reachesTarget(link, ctx))
}

function linksTowardTarget(links: ResolvedLink[], ctx: SearchContext): ResolvedLink[] {
  return links.filter(
    (link) => reachesTarget(link, ctx) || ctx.incoming.has(keyOf(link.title)),
  )
}

async function wikiMayReachTarget(ctx: SearchContext, title: string): Promise<boolean> {
  if (titlesMatch(title, ctx.targetTitle) || ctx.incoming.has(keyOf(title))) return true
  const outgoing = await outgoingLinks(ctx, title)
  return outgoing.some(
    (item) => titlesMatch(item, ctx.targetTitle) || ctx.incoming.has(keyOf(item)),
  )
}

export async function findShortestPlayablePath(
  startTitle: string,
  targetTitle: string,
  targetPageId: number,
  signal?: AbortSignal,
  cache: PathSearchCache = createPathSearchCache(),
): Promise<string[] | null> {
  throwIfAborted(signal)

  const [startResolved, targetResolved] = await Promise.all([
    resolveTitle(startTitle, signal, true),
    resolveTitle(targetTitle, signal, true),
  ])
  const resolvedTargetId = targetPageId || targetResolved.pageid

  if (
    startResolved.pageid === resolvedTargetId ||
    titlesMatch(startResolved.title, targetResolved.title)
  ) {
    return [startResolved.title]
  }

  const incomingTitles = await fetchIncomingWikiLinks(targetResolved.title, signal, true)
  const ctx: SearchContext = {
    targetTitle: targetResolved.title,
    targetPageId: resolvedTargetId,
    incoming: new Set(incomingTitles.map((title) => keyOf(title))),
    signal,
    articles: cache.articles,
    playable: cache.playable,
    outgoing: cache.outgoing,
    articleLoads: cache.articleLoads,
    playableLoads: cache.playableLoads,
  }
  ctx.incoming.add(keyOf(targetResolved.title))

  const fast = await findFastPlayablePath(startResolved.title, ctx)
  if (fast) return fast

  const startLinks = await playableLinks(ctx, startResolved.title)

  for (const mid of linksTowardTarget(startLinks, ctx)) {
    throwIfAborted(signal)
    const links = await playableLinks(ctx, mid.title)
    if (findTargetLink(links, ctx)) {
      return [startResolved.title, mid.title, ctx.targetTitle]
    }
  }

  const parents = new Map<string, string>()
  const distance2: ResolvedLink[] = []
  const seenDistance2 = new Set<string>()

  for (const via of startLinks) {
    throwIfAborted(signal)
    const links = await playableLinks(ctx, via.title)
    if (findTargetLink(links, ctx)) {
      return [startResolved.title, via.title, ctx.targetTitle]
    }

    for (const mid of linksTowardTarget(links, ctx)) {
      throwIfAborted(signal)
      parents.set(keyOf(mid.title), via.title)
      const midLinks = await playableLinks(ctx, mid.title)
      if (findTargetLink(midLinks, ctx)) {
        return [startResolved.title, via.title, mid.title, ctx.targetTitle]
      }
    }

    for (const link of links) {
      const key = keyOf(link.title)
      if (seenDistance2.has(key) || key === keyOf(startResolved.title)) continue
      seenDistance2.add(key)
      parents.set(key, via.title)
      distance2.push(link)
    }
  }

  for (const via of distance2) {
    throwIfAborted(signal)
    if (!(await wikiMayReachTarget(ctx, via.title))) continue
    const links = await playableLinks(ctx, via.title)
    if (findTargetLink(links, ctx)) {
      const parent = parents.get(keyOf(via.title))
      if (!parent) continue
      return [startResolved.title, parent, via.title, ctx.targetTitle]
    }
    for (const mid of linksTowardTarget(links, ctx)) {
      const midLinks = await playableLinks(ctx, mid.title)
      if (!findTargetLink(midLinks, ctx)) continue
      const parent = parents.get(keyOf(via.title))
      if (!parent) continue
      return [startResolved.title, parent, via.title, mid.title, ctx.targetTitle]
    }
  }

  return null
}

export async function findShortestCoursePath(
  waypoints: string[],
  targetPageIds: number[],
  signal?: AbortSignal,
): Promise<string[] | null> {
  if (waypoints.length < 2 || targetPageIds.length !== waypoints.length - 1) {
    return null
  }

  const cache = createPathSearchCache()
  const legs = await Promise.all(
    targetPageIds.map((pageId, index) =>
      findShortestPlayablePath(
        waypoints[index],
        waypoints[index + 1],
        pageId,
        signal,
        cache,
      ),
    ),
  )

  const path: string[] = []
  for (const leg of legs) {
    if (!leg) return null
    if (path.length === 0) path.push(...leg)
    else path.push(...leg.slice(1))
  }
  return path
}
