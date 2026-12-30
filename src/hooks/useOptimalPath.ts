import { useEffect, useState } from 'react'
import { findShortestPlayablePath } from '../services/pathfinder'

const CACHE_PREFIX = 'wiki-golf:optimal:'

export type OptimalPathState = {
  status: 'idle' | 'loading' | 'ready' | 'missing' | 'error'
  path: string[] | null
}

function cacheKey(start: string, target: string): string {
  return `${CACHE_PREFIX}${start}|${target}`
}

function readCache(start: string, target: string): string[] | null {
  try {
    const raw = localStorage.getItem(cacheKey(start, target))
    if (!raw) return null
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed) || parsed.some((item) => typeof item !== 'string')) return null
    return parsed
  } catch {
    return null
  }
}

function writeCache(start: string, target: string, path: string[]): void {
  localStorage.setItem(cacheKey(start, target), JSON.stringify(path))
}

export function useOptimalPath(
  start: string | undefined,
  target: string | undefined,
  targetPageId: number | undefined,
  enabled: boolean,
): OptimalPathState {
  const [state, setState] = useState<OptimalPathState>({ status: 'idle', path: null })

  useEffect(() => {
    if (!enabled || !start || !target || !targetPageId) {
      setState({ status: 'idle', path: null })
      return
    }

    const cached = readCache(start, target)
    if (cached) {
      setState({ status: 'ready', path: cached })
      return
    }

    const controller = new AbortController()
    setState({ status: 'loading', path: null })

    const run = async (attempt: number) => {
      try {
        const path = await findShortestPlayablePath(
          start,
          target,
          targetPageId,
          controller.signal,
        )
        if (controller.signal.aborted) return
        if (!path) {
          setState({ status: 'missing', path: null })
          return
        }
        writeCache(start, target, path)
        setState({ status: 'ready', path })
      } catch (error: unknown) {
        if (controller.signal.aborted) return
        if (error instanceof DOMException && error.name === 'AbortError') return
        if (attempt < 1) {
          window.setTimeout(() => {
            if (!controller.signal.aborted) void run(attempt + 1)
          }, 2500)
          return
        }
        setState({ status: 'error', path: null })
      }
    }

    void run(0)

    return () => controller.abort()
  }, [enabled, start, target, targetPageId])

  return state
}
