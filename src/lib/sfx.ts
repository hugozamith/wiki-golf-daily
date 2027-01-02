export type SfxName =
  | 'click'
  | 'open'
  | 'close'
  | 'navigate'
  | 'undo'
  | 'tick'
  | 'warn'
  | 'win'
  | 'fail'
  | 'fanfare'
  | 'copy'
  | 'block'
  | 'none'

const MUTE_KEY = 'wiki-golf:sfx'
const SFX_NAMES = new Set<SfxName>([
  'click',
  'open',
  'close',
  'navigate',
  'undo',
  'tick',
  'warn',
  'win',
  'fail',
  'fanfare',
  'copy',
  'block',
  'none',
])

type Listener = () => void

let muted = readMuted()
let context: AudioContext | null = null
const listeners = new Set<Listener>()
const playedOnce = new Set<string>()

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '0'
  } catch {
    return false
  }
}

function writeMuted(next: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, next ? '0' : '1')
  } catch {
    // Ignore storage failures; sound still follows the in-memory flag.
  }
}

function notify(): void {
  for (const listener of listeners) listener()
}

function AudioContextCtor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null
  return window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ?? null
}

function getContext(): AudioContext | null {
  const Ctor = AudioContextCtor()
  if (!Ctor) return null
  if (!context) context = new Ctor()
  return context
}

export function isSfxMuted(): boolean {
  return muted
}

export function subscribeSfx(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function setSfxMuted(next: boolean): void {
  muted = next
  writeMuted(next)
  notify()
}

export function unlockAudio(): void {
  const ctx = getContext()
  if (ctx?.state === 'suspended') void ctx.resume()
}

function tone(
  ctx: AudioContext,
  options: {
    type?: OscillatorType
    freq: number
    endFreq?: number
    duration: number
    gain?: number
    delay?: number
  },
): void {
  const start = ctx.currentTime + (options.delay ?? 0)
  const duration = options.duration
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = options.type ?? 'square'
  osc.frequency.setValueAtTime(options.freq, start)
  if (options.endFreq != null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, options.endFreq), start + duration)
  }
  const peak = options.gain ?? 0.05
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(start)
  osc.stop(start + duration + 0.02)
}

function playNotes(ctx: AudioContext, notes: number[], step: number, type: OscillatorType, gain: number): void {
  notes.forEach((freq, index) => {
    tone(ctx, { type, freq, duration: step * 0.9, gain, delay: index * step })
  })
}

export function playSfx(name: SfxName): void {
  if (name === 'none' || muted) return
  const ctx = getContext()
  if (!ctx) return
  if (ctx.state === 'suspended') void ctx.resume()

  switch (name) {
    case 'click':
      tone(ctx, { freq: 420, duration: 0.05, gain: 0.045 })
      break
    case 'open':
      tone(ctx, { freq: 280, endFreq: 520, duration: 0.08, gain: 0.05 })
      break
    case 'close':
      tone(ctx, { freq: 420, endFreq: 220, duration: 0.07, gain: 0.04 })
      break
    case 'navigate':
      tone(ctx, { type: 'triangle', freq: 520, endFreq: 780, duration: 0.09, gain: 0.06 })
      break
    case 'undo':
      tone(ctx, { type: 'triangle', freq: 480, endFreq: 260, duration: 0.1, gain: 0.055 })
      break
    case 'tick':
      tone(ctx, { freq: 740, duration: 0.035, gain: 0.03 })
      break
    case 'warn':
      tone(ctx, { freq: 180, duration: 0.12, gain: 0.05 })
      tone(ctx, { freq: 180, duration: 0.12, gain: 0.05, delay: 0.16 })
      break
    case 'win':
      playNotes(ctx, [523, 659, 784, 1046], 0.08, 'square', 0.05)
      break
    case 'fail':
      tone(ctx, { type: 'sawtooth', freq: 220, endFreq: 70, duration: 0.32, gain: 0.045 })
      break
    case 'fanfare':
      playNotes(ctx, [392, 523, 659, 784, 1046], 0.09, 'square', 0.05)
      break
    case 'copy':
      tone(ctx, { type: 'sine', freq: 880, duration: 0.06, gain: 0.05 })
      tone(ctx, { type: 'sine', freq: 1174, duration: 0.08, gain: 0.05, delay: 0.07 })
      break
    case 'block':
      tone(ctx, { freq: 140, duration: 0.09, gain: 0.05 })
      break
  }
}

export function playSfxOnce(key: string, name: SfxName): void {
  if (playedOnce.has(key)) return
  playedOnce.add(key)
  playSfx(name)
}

export function bindUiSounds(): () => void {
  const onPointerDown = () => unlockAudio()
  const onClick = (event: MouseEvent) => {
    const target = event.target
    if (!(target instanceof Element)) return
    const control = target.closest('button')
    if (!(control instanceof HTMLButtonElement) || control.disabled) return
    const named = control.dataset.sfx as SfxName | undefined
    if (named === 'none') return
    playSfx(named && SFX_NAMES.has(named) ? named : 'click')
  }

  window.addEventListener('pointerdown', onPointerDown)
  window.addEventListener('keydown', onPointerDown)
  document.addEventListener('click', onClick)
  return () => {
    window.removeEventListener('pointerdown', onPointerDown)
    window.removeEventListener('keydown', onPointerDown)
    document.removeEventListener('click', onClick)
  }
}
