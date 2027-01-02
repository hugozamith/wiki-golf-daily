import { Volume2, VolumeX } from 'lucide-react'
import { useSfx } from '../hooks/useSfx'

export function SoundToggle() {
  const { muted, toggleMute } = useSfx()

  return (
    <button
      type="button"
      data-sfx="none"
      onClick={toggleMute}
      className="btn-brutal p-1.5"
      aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
      aria-pressed={!muted}
    >
      {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
    </button>
  )
}
