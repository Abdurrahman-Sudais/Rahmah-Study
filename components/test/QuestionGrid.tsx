import { GridCell, GridLegend, type CellState } from '@/components/ui/GridCell'

export function QuestionGrid({
  states,
  current,
  onJump,
  title,
  summary,
  legend,
}: {
  states: CellState[]
  current: number
  onJump: (i: number) => void
  title: string
  summary: string
  legend: { state: CellState; label: string }[]
}) {
  return (
    <section className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4" aria-labelledby="grid-title">
      <div className="flex items-center justify-between gap-2">
        <h2 id="grid-title" className="text-h3">
          {title}
        </h2>
        <p className="text-small text-muted">{summary}</p>
      </div>
      <GridLegend items={legend} />
      <nav aria-label="Jump to question">
        <ol className="grid grid-cols-[repeat(auto-fill,44px)] justify-between gap-2">
          {states.map((s, i) => (
            <li key={i}>
              <GridCell n={i + 1} state={s} isCurrent={i === current} onClick={() => onJump(i)} />
            </li>
          ))}
        </ol>
      </nav>
    </section>
  )
}
