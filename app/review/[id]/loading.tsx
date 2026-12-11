// Shown the instant "Review answers" is tapped, while the answers and explanations load.
export default function Loading() {
  return (
    <div className="min-h-dvh" role="status" aria-label="Loading your answers">
      <div className="h-16 border-b border-border bg-surface pt-[env(safe-area-inset-top)]" />
      <div className="mx-auto flex max-w-[880px] flex-col gap-4 px-4 py-5 lg:py-10">
        <div className="flex gap-2">
          <div className="skeleton h-11 flex-1" />
          <div className="skeleton h-11 flex-1" />
          <div className="skeleton h-11 flex-1" />
        </div>
        <div className="skeleton h-36" />
        <div className="skeleton h-16" />
        <div className="skeleton h-16" />
        <div className="skeleton h-16" />
        <div className="skeleton h-16" />
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  )
}
