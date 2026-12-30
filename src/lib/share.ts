import { formatClock, pluralClicks } from './format'
import { resolveTier, tierShareLine } from './tiers'
import { resolveTierFromRemaining } from './timer'
import type { TierId } from '../types'

export type SharePayload = {
  dayNumber: number
  start: string
  target: string
  clicks: number
  par: number
  elapsedMs: number
  remainingMs?: number
  timedOut?: boolean
  tier?: TierId | null
  training?: boolean
  archive?: boolean
}

export function getShareUrl(): string {
  const configured = import.meta.env.VITE_PUBLIC_URL?.trim()
  if (configured) return configured.endsWith('/') ? configured : `${configured}/`
  return `${window.location.origin}${window.location.pathname}`
}

export function buildShareText(payload: SharePayload): string {
  const tier =
    payload.tier ??
    (payload.remainingMs != null
      ? resolveTierFromRemaining(payload.remainingMs)
      : resolveTier(payload.clicks, payload.par))
  const header = payload.training
    ? '⛳ WIKI-GOLF DAILY · TRAINING'
    : payload.archive
      ? `⛳ WIKI-GOLF DAILY · ARCHIVE #${payload.dayNumber}`
      : `⛳ WIKI-GOLF DAILY #${payload.dayNumber}`

  const url = getShareUrl()
  const timeLine = payload.timedOut
    ? '⏱️ Time ran out'
    : payload.remainingMs != null
      ? `⏱️ ${formatClock(payload.remainingMs)} left`
      : `⏱️ ${formatClock(payload.elapsedMs)}`
  return [
    header,
    tierShareLine(tier),
    `🎯 ${payload.start} ➔ ${payload.target}`,
    `🏌️ ${pluralClicks(payload.clicks)} | ${timeLine}`,
    buildTrail(payload.clicks),
    `Play at: ${url}`,
  ].join('\n')
}

function buildTrail(clicks: number): string {
  if (clicks <= 0) return '🏁'
  const marks = Array.from({ length: clicks }, (_, index) => {
    if (index === clicks - 1) return '🏁'
    if (index === 0) return '🟩'
    return '🟨'
  })
  return marks.join(' ➔ ')
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const area = document.createElement('textarea')
      area.value = text
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.left = '-9999px'
      document.body.appendChild(area)
      area.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(area)
      return ok
    } catch {
      return false
    }
  }
}
