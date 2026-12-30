export function ArticleSkeleton() {
  return (
    <div className="brutal animate-pulse space-y-4 p-5" aria-hidden="true">
      <div className="h-8 w-2/3 border-[3px] border-ink bg-paper" />
      <div className="h-4 w-full bg-muted" />
      <div className="h-4 w-11/12 bg-muted" />
      <div className="h-4 w-10/12 bg-muted" />
      <div className="mt-6 h-40 w-full border-[3px] border-ink bg-muted" />
      <div className="h-4 w-full bg-muted" />
      <div className="h-4 w-9/12 bg-muted" />
      <div className="h-4 w-8/12 bg-muted" />
      <p className="sr-only">Loading article…</p>
    </div>
  )
}
