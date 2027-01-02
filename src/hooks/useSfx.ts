import { useEffect, useState } from 'react'
import { isSfxMuted, playSfx, setSfxMuted, subscribeSfx, unlockAudio } from '../lib/sfx'

export function useSfx() {
  const [muted, setMuted] = useState(() => isSfxMuted())

  useEffect(() => subscribeSfx(() => setMuted(isSfxMuted())), [])

  const toggleMute = () => {
    unlockAudio()
    const next = !isSfxMuted()
    setSfxMuted(next)
    if (!next) playSfx('click')
  }

  return { muted, toggleMute }
}
