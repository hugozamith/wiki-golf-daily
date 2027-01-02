type ToastProps = {
  message: string | null
}

export function Toast({ message }: ToastProps) {
  if (!message) return null

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
      <div className="anim-toast accent-chip border-[3px] border-ink bg-[#B8FF00] px-4 py-2 text-sm font-bold uppercase tracking-tight shadow-[4px_4px_0px_var(--shadow)]">
        {message}
      </div>
    </div>
  )
}
