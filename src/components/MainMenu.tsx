import { CircleHelp, Moon, Sun } from 'lucide-react'
import {
  formatDisplayDate,
  getDailyPair,
  getDayNumber,
  getLocalDateKey,
} from '../lib/daily'
import { loadDailyRecord } from '../services/storage'
import type { Theme } from '../lib/theme'

type MainMenuProps = {
  theme: Theme
  onPlayDaily: () => void
  onTraining: () => void
  onArchive: () => void
  onStats: () => void
  onHowTo: () => void
  onToggleTheme: () => void
}

export function MainMenu({
  theme,
  onPlayDaily,
  onTraining,
  onArchive,
  onStats,
  onHowTo,
  onToggleTheme,
}: MainMenuProps) {
  const dateKey = getLocalDateKey()
  const dayNumber = getDayNumber(dateKey)
  const pair = getDailyPair(dateKey)
  const record = loadDailyRecord(dateKey)
  const samePair = record?.start === pair.start && record?.target === pair.target
  const completed = Boolean(samePair && record?.completed)
  const inProgress = Boolean(samePair && record?.startedAt && !record.completed)
  const playLabel = completed
    ? 'View result'
    : inProgress
      ? 'Continue round'
      : 'Begin round'

  return (
    <div className="menu-screen">
      <div className="menu-sky" aria-hidden="true">
        <span className="menu-cloud menu-cloud-a" />
        <span className="menu-cloud menu-cloud-b" />
        <span className="menu-cloud menu-cloud-c" />
      </div>
      <div className="menu-fairway" aria-hidden="true" />

      <div className="menu-corners">
        <button
          type="button"
          onClick={onToggleTheme}
          className="btn-brutal p-1.5"
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
        <button
          type="button"
          onClick={onHowTo}
          className="btn-brutal btn-cyan p-1.5"
          aria-label="How to play"
        >
          <CircleHelp size={16} />
        </button>
      </div>

      <div className="menu-content">
        <p className="menu-kicker">Wiki-Golf Daily</p>
        <h1 className="menu-title">WIKI-GOLF</h1>
        <p className="menu-subtitle">The daily link</p>
        <p className="menu-rules">
          5 minutes · 10 seconds each click · reach the target with Wikipedia links
        </p>

        <svg className="menu-scene" viewBox="0 0 320 110" role="presentation" aria-hidden="true">
          <rect x="156" y="8" width="5" height="78" fill="#f5f0e6" />
          <polygon points="161,8 214,26 161,44" fill="#FF2E93" />
          <circle cx="118" cy="84" r="8" fill="#FAF7F0" stroke="#111" strokeWidth="3" />
          <rect x="214" y="70" width="34" height="18" fill="#B8FF00" stroke="#111" strokeWidth="3" />
        </svg>

        <div className="menu-card brutal">
          <p className="menu-card-label">
            Today&apos;s edition · #{dayNumber} · {formatDisplayDate(dateKey)}
          </p>
          <p className="menu-card-pair">
            {pair.start} <span aria-hidden="true">➔</span> {pair.target}
          </p>
        </div>

        <button type="button" onClick={onPlayDaily} className="menu-play">
          ▼ {playLabel} ▼
        </button>

        <nav className="menu-footer" aria-label="Main menu">
          <span>Edition #{dayNumber}</span>
          <button type="button" onClick={onArchive}>
            Archive
          </button>
          <button type="button" onClick={onTraining}>
            Training
          </button>
          <button type="button" onClick={onStats}>
            Stats
          </button>
          <button type="button" onClick={onHowTo}>
            How to play
          </button>
        </nav>
      </div>
    </div>
  )
}
