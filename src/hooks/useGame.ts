import { useCallback, useEffect, useRef, useState } from 'react'
import {
  getDailyPairs,
  getDayNumber,
  getLocalDateKey,
  getRandomPair,
  isPlayableArchiveDate,
  isTripleRunDate,
} from '../lib/daily'
import { originalEditionCompleted } from '../lib/dailyProgress'
import { runScore, sumRunScores, tierFromDailyScore } from '../lib/score'
import { tierFromRecord } from '../lib/tiers'
import {
  CLICK_PENALTY_MS,
  remainingTimeMs,
  resolveTierFromRemaining,
  ROUND_DURATION_MS,
  UNDO_PENALTY_MS,
} from '../lib/timer'
import {
  applyDailyCompletion,
  createDailySet,
  dailySetMatchesPairs,
  firstIncompleteRunIndex,
  loadArchiveRecord,
  loadArchiveSet,
  loadDailyRecord,
  loadDailySet,
  loadStats,
  saveArchiveRecord,
  saveArchiveSet,
  saveDailyRecord,
  saveDailySet,
} from '../services/storage'
import {
  WikiError,
  articleReachedTarget,
  fetchArticle,
  resolveTitle,
  titlesMatch,
} from '../services/wikipedia'
import type {
  DailyPair,
  DailyRecord,
  DailySetRecord,
  GameSnapshot,
  HistoryEntry,
  PlayerStats,
  RunRecord,
  WikiArticle,
} from '../types'

function fallbackPenaltyMs(saved: { penaltyMs?: number; clicks: number }): number {
  if (saved.penaltyMs != null) return saved.penaltyMs
  return saved.clicks * CLICK_PENALTY_MS
}

function savedMatchesPair(saved: DailyRecord, pair: DailyPair): boolean {
  return saved.start === pair.start && saved.target === pair.target
}

function isArchiveReplay(mode: 'daily' | 'archive', dateKey: string): boolean {
  return mode === 'archive' && originalEditionCompleted(dateKey)
}

function runFromSnapshot(snapshot: GameSnapshot): RunRecord {
  return {
    start: snapshot.start,
    target: snapshot.target,
    par: snapshot.par,
    resolvedStart: snapshot.resolvedStart,
    resolvedTarget: snapshot.resolvedTarget,
    targetPageId: snapshot.targetPageId,
    path: snapshot.path,
    clicks: snapshot.clicks,
    startedAt: snapshot.startedAt,
    finishedAt: snapshot.finishedAt,
    elapsedMs: snapshot.elapsedMs,
    remainingMs: snapshot.remainingMs,
    penaltyMs: snapshot.penaltyMs,
    pausedMs: snapshot.pausedMs,
    timedOut: snapshot.timedOut,
    completed: snapshot.completed,
    tier: snapshot.tier,
  }
}

function historyFromSet(set: DailySetRecord): HistoryEntry {
  const runs = set.runs.map((run) => ({
    start: run.start,
    target: run.target,
    clicks: run.clicks,
    remainingMs: run.remainingMs,
    timedOut: run.timedOut,
    tier: run.tier ?? 'F',
    score: runScore(run.remainingMs, run.timedOut),
  }))
  const clicks = set.runs.reduce((total, run) => total + run.clicks, 0)
  const remainingMs = set.runs.reduce((total, run) => total + run.remainingMs, 0)
  const elapsedMs = set.runs.reduce((total, run) => total + run.elapsedMs, 0)
  const par = set.runs.reduce((total, run) => total + run.par, 0)
  const finalScore = set.finalScore ?? sumRunScores(set.runs)
  return {
    date: set.date,
    dayNumber: set.dayNumber,
    start: set.runs[0]?.start ?? '',
    target: set.runs[set.runs.length - 1]?.target ?? '',
    clicks,
    par,
    tier: tierFromDailyScore(finalScore, set.runs.length),
    elapsedMs,
    remainingMs,
    timedOut: set.runs.every((run) => run.timedOut),
    finalScore,
    runCount: set.runs.length,
    runs,
  }
}

export function useGame() {
  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null)
  const [article, setArticle] = useState<WikiArticle | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [stats, setStats] = useState<PlayerStats>(() => loadStats())
  const [now, setNow] = useState(() => Date.now())
  const [pauseStartedAt, setPauseStartedAt] = useState<number | null>(null)
  const requestRef = useRef(0)
  const snapshotRef = useRef<GameSnapshot | null>(null)
  const pauseStartedAtRef = useRef<number | null>(null)

  const commitSnapshot = useCallback((next: GameSnapshot | null) => {
    snapshotRef.current = next
    setSnapshot(next)
  }, [])

  const clockNow = pauseStartedAt ?? now

  const remainingMs = snapshot
    ? remainingTimeMs({
        startedAt: snapshot.startedAt,
        now: clockNow,
        penaltyMs: snapshot.penaltyMs,
        pausedMs: snapshot.pausedMs,
        completed: snapshot.completed,
        finishedAt: snapshot.finishedAt,
        remainingMs: snapshot.remainingMs,
      })
    : ROUND_DURATION_MS

  const liveTier = snapshot?.completed
    ? (snapshot.tier ?? resolveTierFromRemaining(remainingMs))
    : resolveTierFromRemaining(remainingMs)

  const elapsedMs = snapshot
    ? snapshot.completed
      ? snapshot.elapsedMs
      : snapshot.startedAt
        ? (snapshot.finishedAt ?? now) - snapshot.startedAt
        : 0
    : 0

  useEffect(() => {
    if (!snapshot?.startedAt || snapshot.completed) return
    const id = window.setInterval(() => setNow(Date.now()), 100)
    return () => window.clearInterval(id)
  }, [snapshot?.startedAt, snapshot?.completed])

  const persistDaily = useCallback((next: GameSnapshot) => {
    if ((next.mode !== 'daily' && next.mode !== 'archive') || !next.startedAt) return

    const replay = isArchiveReplay(next.mode, next.dateKey)

    if (isTripleRunDate(next.dateKey)) {
      const pairs = getDailyPairs(next.dateKey)
      const stored = replay ? loadArchiveSet(next.dateKey) : loadDailySet(next.dateKey)
      const set =
        stored && dailySetMatchesPairs(stored, pairs) && !(replay && stored.completed)
          ? stored
          : createDailySet(next.dateKey, next.dayNumber, pairs)
      const runs = set.runs.map((run, index) =>
        index === next.runIndex ? runFromSnapshot(next) : run,
      )
      const completed = runs.every((run) => run.completed)
      const finalScore = completed ? sumRunScores(runs) : null
      const finalTier = completed ? tierFromDailyScore(finalScore ?? 0, runs.length) : null
      const nextSet = {
        ...set,
        runs,
        completed,
        finalScore,
        finalTier,
      }
      if (replay) saveArchiveSet(nextSet)
      else saveDailySet(nextSet)
      return
    }

    const record: DailyRecord = {
      date: next.dateKey,
      dayNumber: next.dayNumber,
      start: next.start,
      target: next.target,
      par: next.par,
      resolvedTarget: next.resolvedTarget,
      targetPageId: next.targetPageId,
      path: next.path,
      clicks: next.clicks,
      startedAt: next.startedAt,
      finishedAt: next.finishedAt,
      elapsedMs: next.elapsedMs,
      remainingMs: next.remainingMs,
      penaltyMs: next.penaltyMs,
      pausedMs: next.pausedMs,
      timedOut: next.timedOut,
      completed: next.completed,
      tier: next.tier,
    }
    if (replay) saveArchiveRecord(record)
    else saveDailyRecord(record)
  }, [])

  const beginLoadPause = useCallback(() => {
    const current = snapshotRef.current
    if (!current?.startedAt || current.completed) return
    if (pauseStartedAtRef.current == null) {
      const started = Date.now()
      pauseStartedAtRef.current = started
      setPauseStartedAt(started)
    }
  }, [])

  const endLoadPause = useCallback((current: GameSnapshot): GameSnapshot => {
    if (pauseStartedAtRef.current == null) return current
    const extra = Date.now() - pauseStartedAtRef.current
    pauseStartedAtRef.current = null
    setPauseStartedAt(null)
    return {
      ...current,
      pausedMs: current.pausedMs + extra,
    }
  }, [])

  const completeRound = useCallback(
    (
      current: GameSnapshot,
      options: {
        path: string[]
        clicks: number
        timedOut: boolean
      },
    ) => {
      const startedAt = current.startedAt ?? Date.now()
      const finishedAt = Date.now()
      const remaining = remainingTimeMs({
        startedAt,
        now: finishedAt,
        penaltyMs: current.penaltyMs,
        pausedMs: current.pausedMs,
        completed: false,
      })
      const frozenRemaining = options.timedOut ? 0 : remaining
      const tier = options.timedOut
        ? 'F'
        : resolveTierFromRemaining(frozenRemaining)
      const next: GameSnapshot = {
        ...current,
        path: options.path,
        clicks: options.clicks,
        startedAt,
        finishedAt,
        elapsedMs: finishedAt - startedAt,
        remainingMs: frozenRemaining,
        timedOut: options.timedOut,
        completed: true,
        tier,
      }
      persistDaily(next)
      if (current.mode === 'daily' && !current.completed) {
        if (isTripleRunDate(current.dateKey)) {
          const set = loadDailySet(current.dateKey)
          if (set?.completed) {
            const entry = historyFromSet(set)
            setStats(applyDailyCompletion(current.dateKey, entry.clicks, entry))
          }
        } else {
          setStats(
            applyDailyCompletion(current.dateKey, options.clicks, {
              date: current.dateKey,
              dayNumber: current.dayNumber,
              start: current.start,
              target: current.target,
              clicks: options.clicks,
              par: current.par,
              tier,
              elapsedMs: next.elapsedMs,
              remainingMs: frozenRemaining,
              timedOut: options.timedOut,
              finalScore: runScore(frozenRemaining, options.timedOut),
              runCount: 1,
            }),
          )
        }
      }
      return next
    },
    [persistDaily],
  )

  const finishIfNeeded = useCallback(
    (current: GameSnapshot, loaded: WikiArticle, clicks: number, path: string[]) => {
      const startedAt = current.startedAt ?? Date.now()
      const reached = articleReachedTarget(
        loaded,
        current.resolvedTarget,
        current.targetPageId,
      )
      const remaining = remainingTimeMs({
        startedAt,
        now: Date.now(),
        penaltyMs: current.penaltyMs,
        pausedMs: current.pausedMs,
      })

      if (reached) {
        return completeRound(
          { ...current, startedAt },
          { path, clicks, timedOut: false },
        )
      }

      if (remaining <= 0) {
        return completeRound(
          { ...current, startedAt },
          { path, clicks, timedOut: true },
        )
      }

      const next: GameSnapshot = {
        ...current,
        path,
        clicks,
        startedAt,
        remainingMs: remaining,
        timedOut: false,
      }
      persistDaily(next)
      return next
    },
    [completeRound, persistDaily],
  )

  const timeoutRound = useCallback(() => {
    const current = snapshotRef.current
    if (!current || current.completed || !current.startedAt) return
    if (pauseStartedAt != null) return
    const remaining = remainingTimeMs({
      startedAt: current.startedAt,
      now: Date.now(),
      penaltyMs: current.penaltyMs,
      pausedMs: current.pausedMs,
    })
    if (remaining > 0) return
    const next = completeRound(current, {
      path: current.path,
      clicks: current.clicks,
      timedOut: true,
    })
    commitSnapshot(next)
  }, [commitSnapshot, completeRound, pauseStartedAt])

  useEffect(() => {
    timeoutRound()
  }, [remainingMs, timeoutRound])

  const loadIntoGame = useCallback(
    async (
      title: string,
      options: {
        replacePath?: boolean
        incrementClick?: boolean
        undo?: boolean
      } = {},
    ) => {
      const requestId = requestRef.current + 1
      requestRef.current = requestId
      beginLoadPause()
      setLoading(true)
      setError(null)

      try {
        const loaded = await fetchArticle(title)
        if (requestRef.current !== requestId) return null

        let current = snapshotRef.current
        if (!current) {
          pauseStartedAtRef.current = null
          setPauseStartedAt(null)
          setArticle(loaded)
          setLoading(false)
          return loaded
        }
        current = endLoadPause(current)
        commitSnapshot(current)
        setArticle(loaded)
        setLoading(false)
        if (current.completed) return loaded

        let path = current.path
        let clicks = current.clicks
        let penaltyMs = current.penaltyMs

        if (options.replacePath || path.length === 0) {
          path = [loaded.title]
        } else if (options.undo) {
          path = path.slice(0, -1)
          clicks += 1
          penaltyMs += UNDO_PENALTY_MS
        } else if (options.incrementClick) {
          path = [...path, loaded.title]
          clicks += 1
          penaltyMs += CLICK_PENALTY_MS
        } else {
          path = [...path]
          path[path.length - 1] = loaded.title
        }

        const next = finishIfNeeded(
          { ...current, penaltyMs },
          loaded,
          clicks,
          path,
        )
        commitSnapshot(next)
        window.scrollTo({ top: 0, behavior: 'smooth' })
        return loaded
      } catch (err) {
        if (requestRef.current !== requestId) return null
        const current = snapshotRef.current
        if (current) commitSnapshot(endLoadPause(current))
        else {
          pauseStartedAtRef.current = null
          setPauseStartedAt(null)
        }
        const message =
          err instanceof WikiError
            ? err.message
            : 'Could not load the article. Try again.'
        setError(message)
        setLoading(false)
        return null
      }
    },
    [beginLoadPause, commitSnapshot, endLoadPause, finishIfNeeded],
  )

  const restoreCompletedRun = useCallback(
    async (
      mode: 'daily' | 'archive',
      dateKey: string,
      dayNumber: number,
      pair: DailyPair,
      saved: {
        par: number
        path: string[]
        clicks: number
        startedAt: number | null
        finishedAt: number | null
        elapsedMs: number
        remainingMs?: number
        penaltyMs?: number
        pausedMs?: number
        timedOut?: boolean
        tier?: unknown
      },
      startResolved: { title: string },
      targetResolved: { title: string; pageid: number },
      runIndex: number,
      runCount: number,
    ) => {
      const remaining =
        saved.remainingMs ??
        Math.max(0, ROUND_DURATION_MS - (saved.elapsedMs || 0))
      const restored: GameSnapshot = {
        mode,
        dateKey,
        dayNumber,
        start: pair.start,
        target: pair.target,
        par: saved.par || pair.par,
        resolvedStart: startResolved.title,
        resolvedTarget: targetResolved.title,
        targetPageId: targetResolved.pageid,
        path: saved.path,
        clicks: saved.clicks,
        startedAt: saved.startedAt,
        finishedAt: saved.finishedAt,
        elapsedMs: saved.elapsedMs,
        remainingMs: remaining,
        penaltyMs: fallbackPenaltyMs(saved),
        pausedMs: saved.pausedMs ?? 0,
        timedOut: Boolean(saved.timedOut),
        completed: true,
        tier: tierFromRecord({
          tier: saved.tier,
          remainingMs: remaining,
          timedOut: Boolean(saved.timedOut),
          clicks: saved.clicks,
          par: saved.par || pair.par,
        }),
        runIndex,
        runCount,
      }
      commitSnapshot(restored)
      await loadIntoGame(saved.path[saved.path.length - 1] ?? pair.target)
    },
    [commitSnapshot, loadIntoGame],
  )

  const bootTripleDate = useCallback(
    async (dateKey: string, mode: 'daily' | 'archive', requestedRun?: number) => {
      const dayNumber = getDayNumber(dateKey)
      const pairs = getDailyPairs(dateKey)
      const replay = isArchiveReplay(mode, dateKey)
      const stored = replay ? loadArchiveSet(dateKey) : loadDailySet(dateKey)
      const set =
        stored && dailySetMatchesPairs(stored, pairs) && !(replay && stored.completed && requestedRun == null)
          ? stored
          : createDailySet(dateKey, dayNumber, pairs)
      const runIndex =
        requestedRun ??
        (set.completed ? set.runs.length - 1 : firstIncompleteRunIndex(set))
      const pair = pairs[runIndex]
      const saved = set.runs[runIndex]

      setLoading(true)
      setError(null)
      setArticle(null)
      pauseStartedAtRef.current = null
      setPauseStartedAt(null)

      try {
        const [startResolved, targetResolved] = await Promise.all([
          resolveTitle(pair.start),
          resolveTitle(pair.target),
        ])

        if (saved?.completed) {
          await restoreCompletedRun(
            mode,
            dateKey,
            dayNumber,
            pair,
            saved,
            startResolved,
            targetResolved,
            runIndex,
            pairs.length,
          )
          return
        }

        if (saved && saved.path.length > 0 && saved.startedAt) {
          const penaltyMs = fallbackPenaltyMs(saved)
          const pausedMs = saved.pausedMs ?? 0
          const restored: GameSnapshot = {
            mode,
            dateKey,
            dayNumber,
            start: pair.start,
            target: pair.target,
            par: saved.par || pair.par,
            resolvedStart: startResolved.title,
            resolvedTarget: targetResolved.title,
            targetPageId: targetResolved.pageid,
            path: saved.path,
            clicks: saved.clicks,
            startedAt: saved.startedAt,
            finishedAt: null,
            elapsedMs: 0,
            remainingMs: remainingTimeMs({
              startedAt: saved.startedAt,
              now: Date.now(),
              penaltyMs,
              pausedMs,
            }),
            penaltyMs,
            pausedMs,
            timedOut: false,
            completed: false,
            tier: null,
            runIndex,
            runCount: pairs.length,
          }
          commitSnapshot(restored)
          await loadIntoGame(saved.path[saved.path.length - 1])
          return
        }

        const fresh: GameSnapshot = {
          mode,
          dateKey,
          dayNumber,
          start: pair.start,
          target: pair.target,
          par: pair.par,
          resolvedStart: startResolved.title,
          resolvedTarget: targetResolved.title,
          targetPageId: targetResolved.pageid,
          path: [startResolved.title],
          clicks: 0,
          startedAt: null,
          finishedAt: null,
          elapsedMs: 0,
          remainingMs: ROUND_DURATION_MS,
          penaltyMs: 0,
          pausedMs: 0,
          timedOut: false,
          completed: false,
          tier: null,
          runIndex,
          runCount: pairs.length,
        }
        commitSnapshot(fresh)
        await loadIntoGame(startResolved.title)
      } catch (err) {
        const message =
          err instanceof WikiError
            ? err.message
            : mode === 'archive'
              ? 'Could not prepare that archive challenge.'
              : 'Could not prepare the daily challenge.'
        setError(message)
        setLoading(false)
      }
    },
    [commitSnapshot, loadIntoGame, restoreCompletedRun],
  )

  const bootDate = useCallback(
    async (dateKey: string, mode: 'daily' | 'archive', requestedRun?: number) => {
      if (isTripleRunDate(dateKey)) {
        await bootTripleDate(dateKey, mode, requestedRun)
        return
      }

      const dayNumber = getDayNumber(dateKey)
      const pair = getDailyPairs(dateKey)[0]
      const replay = isArchiveReplay(mode, dateKey)
      const stored = replay ? loadArchiveRecord(dateKey) : loadDailyRecord(dateKey)
      const saved =
        stored && savedMatchesPair(stored, pair) && !(replay && stored.completed)
          ? stored
          : null

      setLoading(true)
      setError(null)
      setArticle(null)
      pauseStartedAtRef.current = null
      setPauseStartedAt(null)

      try {
        const [startResolved, targetResolved] = await Promise.all([
          resolveTitle(pair.start),
          resolveTitle(pair.target),
        ])

        if (saved?.completed) {
          await restoreCompletedRun(
            mode,
            dateKey,
            dayNumber,
            pair,
            saved,
            startResolved,
            targetResolved,
            0,
            1,
          )
          return
        }

        if (saved && saved.path.length > 0 && !saved.completed) {
          const penaltyMs = fallbackPenaltyMs(saved)
          const pausedMs = saved.pausedMs ?? 0
          const restored: GameSnapshot = {
            mode,
            dateKey,
            dayNumber,
            start: pair.start,
            target: pair.target,
            par: saved.par || pair.par,
            resolvedStart: startResolved.title,
            resolvedTarget: targetResolved.title,
            targetPageId: targetResolved.pageid,
            path: saved.path,
            clicks: saved.clicks,
            startedAt: saved.startedAt,
            finishedAt: null,
            elapsedMs: 0,
            remainingMs: remainingTimeMs({
              startedAt: saved.startedAt,
              now: Date.now(),
              penaltyMs,
              pausedMs,
            }),
            penaltyMs,
            pausedMs,
            timedOut: false,
            completed: false,
            tier: null,
            runIndex: 0,
            runCount: 1,
          }
          commitSnapshot(restored)
          await loadIntoGame(saved.path[saved.path.length - 1])
          return
        }

        const fresh: GameSnapshot = {
          mode,
          dateKey,
          dayNumber,
          start: pair.start,
          target: pair.target,
          par: pair.par,
          resolvedStart: startResolved.title,
          resolvedTarget: targetResolved.title,
          targetPageId: targetResolved.pageid,
          path: [startResolved.title],
          clicks: 0,
          startedAt: null,
          finishedAt: null,
          elapsedMs: 0,
          remainingMs: ROUND_DURATION_MS,
          penaltyMs: 0,
          pausedMs: 0,
          timedOut: false,
          completed: false,
          tier: null,
          runIndex: 0,
          runCount: 1,
        }
        commitSnapshot(fresh)
        await loadIntoGame(startResolved.title)
      } catch (err) {
        const message =
          err instanceof WikiError
            ? err.message
            : mode === 'archive'
              ? 'Could not prepare that archive challenge.'
              : 'Could not prepare the daily challenge.'
        setError(message)
        setLoading(false)
      }
    },
    [bootTripleDate, commitSnapshot, loadIntoGame, restoreCompletedRun],
  )

  const bootDaily = useCallback(async () => {
    await bootDate(getLocalDateKey(), 'daily')
  }, [bootDate])

  const bootArchive = useCallback(
    async (dateKey: string) => {
      const today = getLocalDateKey()
      if (!isPlayableArchiveDate(dateKey, today)) return
      if (dateKey === today) {
        await bootDate(today, 'daily')
        return
      }
      await bootDate(dateKey, 'archive')
    },
    [bootDate],
  )

  const startNextRun = useCallback(async () => {
    const current = snapshotRef.current
    if (!current || current.mode === 'training') return
    if (!current.completed) return
    const nextIndex = current.runIndex + 1
    if (nextIndex >= current.runCount) return
    await bootDate(current.dateKey, current.mode === 'archive' ? 'archive' : 'daily', nextIndex)
  }, [bootDate])

  const startTraining = useCallback(
    async (exclude?: DailyPair) => {
      const dateKey = getLocalDateKey()
      const pair = getRandomPair(exclude)
      setLoading(true)
      setError(null)
      setArticle(null)
      pauseStartedAtRef.current = null
      setPauseStartedAt(null)

      try {
        const [startResolved, targetResolved] = await Promise.all([
          resolveTitle(pair.start),
          resolveTitle(pair.target),
        ])
        const fresh: GameSnapshot = {
          mode: 'training',
          dateKey,
          dayNumber: getDayNumber(dateKey),
          start: pair.start,
          target: pair.target,
          par: pair.par,
          resolvedStart: startResolved.title,
          resolvedTarget: targetResolved.title,
          targetPageId: targetResolved.pageid,
          path: [startResolved.title],
          clicks: 0,
          startedAt: null,
          finishedAt: null,
          elapsedMs: 0,
          remainingMs: ROUND_DURATION_MS,
          penaltyMs: 0,
          pausedMs: 0,
          timedOut: false,
          completed: false,
          tier: null,
          runIndex: 0,
          runCount: 1,
        }
        commitSnapshot(fresh)
        await loadIntoGame(startResolved.title)
      } catch (err) {
        const message =
          err instanceof WikiError
            ? err.message
            : 'Could not start training mode.'
        setError(message)
        setLoading(false)
      }
    },
    [commitSnapshot, loadIntoGame],
  )

  const navigateTo = useCallback(
    async (title: string) => {
      const current = snapshotRef.current
      if (!current || current.completed || loading) return
      if (article && titlesMatch(title, article.title)) return
      await loadIntoGame(title, { incrementClick: true })
    },
    [article, loadIntoGame, loading],
  )

  const undo = useCallback(async () => {
    const current = snapshotRef.current
    if (!current || current.completed || loading || current.path.length < 2) return
    const previous = current.path[current.path.length - 2]
    await loadIntoGame(previous, { undo: true })
  }, [loadIntoGame, loading])

  const retry = useCallback(async () => {
    const current = snapshotRef.current
    if (!current) {
      await bootDaily()
      return
    }
    const title = current.path[current.path.length - 1] ?? current.resolvedStart
    await loadIntoGame(title)
  }, [bootDaily, loadIntoGame])

  const resetToMenu = useCallback(() => {
    requestRef.current += 1
    pauseStartedAtRef.current = null
    setPauseStartedAt(null)
    commitSnapshot(null)
    setArticle(null)
    setLoading(false)
    setError(null)
  }, [commitSnapshot])

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return
      setStats(loadStats())
      const current = snapshotRef.current
      if (!current || current.mode !== 'daily') return
      if (current.dateKey !== getLocalDateKey()) {
        void bootDaily()
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [bootDaily])

  return {
    snapshot,
    article,
    loading,
    error,
    stats,
    elapsedMs,
    remainingMs,
    liveTier,
    navigateTo,
    undo,
    retry,
    startTraining,
    startNextRun,
    bootDaily,
    bootArchive,
    resetToMenu,
  }
}

export function currentPair(snapshot: GameSnapshot | null): DailyPair | undefined {
  if (!snapshot) return undefined
  return { start: snapshot.start, target: snapshot.target, par: snapshot.par }
}

export function hasNextRun(snapshot: GameSnapshot | null): boolean {
  if (!snapshot?.completed || snapshot.mode === 'training') return false
  return snapshot.runIndex + 1 < snapshot.runCount
}
