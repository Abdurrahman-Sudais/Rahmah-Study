// Shown the instant a tab or link is tapped, while the page's data loads. Without it the old page just sat there.
export default function Loading() {
  return (
    <div className="flex flex-col gap-6" role="status" aria-label="Loading">
      <div className="flex flex-col gap-2">
        <div className="skeleton h-8 w-56 max-w-[70%]" />
        <div className="skeleton h-4 w-72 max-w-[85%]" />
      </div>
      <div className="skeleton h-36 w-full" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <div className="skeleton h-28" />
        <div className="skeleton h-28" />
        <div className="skeleton h-28" />
        <div className="skeleton h-28 md:hidden" />
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  )
}
