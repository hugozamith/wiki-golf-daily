import { useEffect, useMemo, useState } from 'react'
import { ArchiveModal } from './components/ArchiveModal'
import { ArticleSkeleton } from './components/ArticleSkeleton'
import { ArticleView } from './components/ArticleView'
import { Breadcrumbs } from './components/Breadcrumbs'
import { Header } from './components/Header'
import { HowToPlayModal } from './components/HowToPlayModal'
import { Hud } from './components/Hud'
import { LinkFinder } from './components/LinkFinder'
import { MainMenu } from './components/MainMenu'
import { StatsModal } from './components/StatsModal'
import { TimeoutModal } from './components/TimeoutModal'
import { TimerBar } from './components/TimerBar'
import { Toast } from './components/Toast'
import { VictoryModal } from './components/VictoryModal'
import { currentPair, useGame } from './hooks/useGame'
import { useOptimalPath } from './hooks/useOptimalPath'
import { useTheme } from './hooks/useTheme'
import { getDayNumber, getLocalDateKey } from './lib/daily'
import { buildShareText, copyText } from './lib/share'
import { markHowToSeen } from './services/storage'

export default function App() {
  const game = useGame()
  const { theme, toggle: toggleTheme } = useTheme()
  const [screen, setScreen] = useState<'menu' | 'game'>('menu')
  const [howToOpen, setHowToOpen] = useState(false)
  const [statsOpen, setStatsOpen] = useState(false)
  const [archiveOpen, setArchiveOpen] = useState(false)
  const [linkQuery, setLinkQuery] = useState('')
  const [matchIndex, setMatchIndex] = useState(0)
  const [matchCount, setMatchCount] = useState(0)
  const [dismissedVictoryKey, setDismissedVictoryKey] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const snapshot = game.snapshot
  const optimal = useOptimalPath(
    snapshot?.resolvedStart,
    snapshot?.resolvedTarget,
    snapshot?.targetPageId,
    Boolean(snapshot?.resolvedStart && snapshot.resolvedTarget),
  )
  const victoryKey = snapshot?.completed
    ? `${snapshot.mode}:${snapshot.dateKey}:${snapshot.finishedAt ?? snapshot.target}`
    : null
  const resultOpen = victoryKey !== null && dismissedVictoryKey !== victoryKey
  const victoryOpen = resultOpen && !snapshot?.timedOut
  const timeoutOpen = resultOpen && Boolean(snapshot?.timedOut)

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(null), 2400)
    return () => window.clearTimeout(id)
  }, [toast])

  useEffect(() => {
    setLinkQuery('')
    setMatchIndex(0)
    setMatchCount(0)
  }, [game.article?.pageid])

  const updateLinkQuery = (value: string) => {
    setLinkQuery(value)
    setMatchIndex(0)
  }

  const stepMatch = (direction: 1 | -1) => {
    if (matchCount === 0) return
    setMatchIndex((current) => (current + direction + matchCount) % matchCount)
  }

  const closeHowTo = () => {
    markHowToSeen()
    setHowToOpen(false)
  }

  const enterGame = () => {
    setScreen('game')
    setArchiveOpen(false)
    setStatsOpen(false)
    setHowToOpen(false)
  }

  const goToMenu = () => {
    if (victoryKey) setDismissedVictoryKey(victoryKey)
    setArchiveOpen(false)
    setStatsOpen(false)
    setHowToOpen(false)
    game.resetToMenu()
    setScreen('menu')
  }

  const playDaily = () => {
    enterGame()
    if (victoryKey) setDismissedVictoryKey(victoryKey)
    void game.bootDaily()
  }

  const playTraining = () => {
    enterGame()
    if (victoryKey) setDismissedVictoryKey(victoryKey)
    void game.startTraining(currentPair(snapshot))
  }

  const playDate = (dateKey: string) => {
    enterGame()
    if (victoryKey) setDismissedVictoryKey(victoryKey)
    void game.bootArchive(dateKey)
  }

  const share = async () => {
    if (!snapshot) return
    const text = buildShareText({
      dayNumber: snapshot.dayNumber,
      start: snapshot.start,
      target: snapshot.target,
      clicks: snapshot.clicks,
      par: snapshot.par,
      elapsedMs: snapshot.elapsedMs,
      remainingMs: snapshot.remainingMs,
      timedOut: snapshot.timedOut,
      tier: snapshot.tier,
      training: snapshot.mode === 'training',
      archive: snapshot.mode === 'archive',
    })
    const ok = await copyText(text)
    setToast(ok ? 'Copied to the clipboard!' : 'Could not copy the result.')
  }

  const showArticle = Boolean(game.article) && !game.loading
  const lockedRound =
    (snapshot?.mode === 'daily' || snapshot?.mode === 'archive') && snapshot.completed
  const lockedMessage = snapshot?.timedOut
    ? snapshot.mode === 'archive'
      ? 'This archive challenge ran out of time.'
      : "Today's challenge ran out of time."
    : snapshot?.mode === 'archive'
      ? 'You already finished this archive challenge.'
      : "You already finished today's challenge."

  const headerDay = snapshot?.dayNumber ?? getDayNumber()
  const headerDate = snapshot?.dateKey ?? getLocalDateKey()
  const mode = snapshot?.mode ?? 'daily'

  const errorBanner = useMemo(() => {
    if (!game.error) return null
    return (
      <div className="brutal-accent mb-4 bg-[#FF6B00] px-4 py-3 text-sm font-semibold">
        <p>{game.error}</p>
        <button
          type="button"
          onClick={() => void game.retry()}
          className="btn-brutal mt-2 px-3 py-1 text-xs"
        >
          Try again
        </button>
      </div>
    )
  }, [game])

  if (screen === 'menu') {
    return (
      <div className="min-h-screen bg-paper text-ink">
        <MainMenu
          stats={game.stats}
          theme={theme}
          onPlayDaily={playDaily}
          onTraining={playTraining}
          onArchive={() => setArchiveOpen(true)}
          onStats={() => setStatsOpen(true)}
          onHowTo={() => setHowToOpen(true)}
          onToggleTheme={toggleTheme}
        />
        <HowToPlayModal open={howToOpen} onClose={closeHowTo} />
        <StatsModal
          open={statsOpen}
          stats={game.stats}
          onClose={() => setStatsOpen(false)}
          onPlayDate={playDate}
        />
        <ArchiveModal
          open={archiveOpen}
          onClose={() => setArchiveOpen(false)}
          onPlay={playDate}
        />
        <Toast message={toast} />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      {snapshot && (
        <TimerBar
          remainingMs={game.remainingMs}
          tier={game.liveTier}
          frozen={snapshot.completed}
        />
      )}
      <Header
        dayNumber={headerDay}
        dateKey={headerDate}
        mode={mode}
        theme={theme}
        onToggleTheme={toggleTheme}
        onHowTo={() => setHowToOpen(true)}
        onStats={() => setStatsOpen(true)}
        onArchive={() => setArchiveOpen(true)}
        onTraining={playTraining}
        onMenu={goToMenu}
      />

      {snapshot && (
        <>
          <Hud
            start={snapshot.resolvedStart || snapshot.start}
            target={snapshot.resolvedTarget || snapshot.target}
          />
          <Breadcrumbs
            path={snapshot.path}
            disabled={Boolean(lockedRound) || game.loading || snapshot.completed}
            onNavigate={(title) => void game.navigateTo(title)}
          />
        </>
      )}

      <main className="mx-auto max-w-3xl px-4 py-4 pb-28">
        {lockedRound && !resultOpen && (
          <div className="brutal-accent mb-4 flex items-center justify-between gap-3 bg-[#FACC15] px-4 py-3 text-sm font-semibold">
            <span>{lockedMessage}</span>
            <button
              type="button"
              onClick={() => setDismissedVictoryKey(null)}
              className="btn-brutal px-3 py-1 text-xs"
            >
              View result
            </button>
          </div>
        )}

        {errorBanner}

        {game.loading && <ArticleSkeleton />}

        {showArticle && game.article && (
          <ArticleView
            title={game.article.title}
            html={game.article.html}
            disabled={Boolean(lockedRound) || game.loading || Boolean(snapshot?.completed)}
            highlightQuery={linkQuery}
            activeMatchIndex={matchIndex}
            onMatchCount={setMatchCount}
            onNavigate={(title) => void game.navigateTo(title)}
            onBlocked={setToast}
          />
        )}
      </main>

      {snapshot && (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-3">
          <div className="pointer-events-auto w-[min(618px,100%)]">
            <LinkFinder
              disabled={Boolean(lockedRound) || game.loading || snapshot.completed}
              query={linkQuery}
              matchCount={matchCount}
              matchIndex={matchIndex}
              onQuery={updateLinkQuery}
              onPrev={() => stepMatch(-1)}
              onNext={() => stepMatch(1)}
            />
          </div>
        </div>
      )}

      <HowToPlayModal open={howToOpen} onClose={closeHowTo} />
      <StatsModal
        open={statsOpen}
        stats={game.stats}
        onClose={() => setStatsOpen(false)}
        onPlayDate={playDate}
      />
      <ArchiveModal
        open={archiveOpen}
        onClose={() => setArchiveOpen(false)}
        onPlay={playDate}
      />
      {snapshot && (
        <VictoryModal
          open={victoryOpen && snapshot.completed}
          snapshot={snapshot}
          stats={game.stats}
          optimal={optimal}
          onShare={() => void share()}
          onClose={() => {
            if (victoryKey) setDismissedVictoryKey(victoryKey)
          }}
          onTraining={playTraining}
          onMenu={goToMenu}
        />
      )}
      {snapshot && (
        <TimeoutModal
          open={timeoutOpen && snapshot.completed}
          snapshot={snapshot}
          optimal={optimal}
          onClose={() => {
            if (victoryKey) setDismissedVictoryKey(victoryKey)
          }}
          onTraining={playTraining}
          onMenu={goToMenu}
        />
      )}
      <Toast message={toast} />
    </div>
  )
}
