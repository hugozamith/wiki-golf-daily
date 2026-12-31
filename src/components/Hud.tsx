import { Eye, Flag } from 'lucide-react'
import { useEffect, useState } from 'react'
import { fetchSummary } from '../services/wikipedia'

type HudProps = {
  start: string
  target: string
}

export function Hud({ start, target }: HudProps) {
  const [previewOpen, setPreviewOpen] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)

  useEffect(() => {
    setPreviewOpen(false)
    setPreview(null)
    setPreviewLoading(false)
  }, [target])

  const togglePreview = async () => {
    const next = !previewOpen
    setPreviewOpen(next)
    if (!next || preview) return
    setPreviewLoading(true)
    try {
      setPreview(await fetchSummary(target))
    } catch {
      setPreview('Could not load the target article summary.')
    } finally {
      setPreviewLoading(false)
    }
  }

  return (
    <div className="sticky top-[6.35rem] z-30 border-b-[3px] border-ink bg-paper">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-3 py-2">
        <div className="flex items-center gap-2">
          <div className="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-2">
            <span className="max-w-full border-[3px] border-ink bg-card px-2 py-0.5 text-sm font-semibold break-words shadow-[3px_3px_0px_var(--shadow)]">
              {start}
            </span>
            <span className="font-display shrink-0 text-lg font-bold">→</span>
            <span className="accent-chip inline-flex max-w-full items-center gap-1 border-[3px] border-ink bg-[#B8FF00] px-2 py-0.5 text-sm font-bold shadow-[3px_3px_0px_var(--shadow)]">
              <Flag size={13} className="shrink-0" />
              <span className="break-words">{target}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => void togglePreview()}
            className="btn-brutal inline-flex shrink-0 items-center gap-1 px-2 py-1 text-xs"
            aria-label={previewOpen ? 'Hide target summary' : 'Preview target article'}
          >
            <Eye size={14} />
            <span className="hidden sm:inline">
              {previewOpen ? 'Hide' : 'Summary'}
            </span>
          </button>
        </div>

        {previewOpen && (
          <p className="brutal px-3 py-2 text-sm leading-relaxed">
            {previewLoading ? 'Loading summary…' : preview}
          </p>
        )}
      </div>
    </div>
  )
}
