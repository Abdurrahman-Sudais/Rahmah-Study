/** Big score ring for Results. Pure SVG, no chart library. */
export function ScoreRing({ correct, total, size = 168 }: { correct: number; total: number; size?: number }) {
  const pct = total ? correct / total : 0
  const r = 70
  const c = 2 * Math.PI * r
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 160 160" width={size} height={size} aria-hidden="true" className="-rotate-90">
        <circle cx="80" cy="80" r={r} fill="none" strokeWidth="12" className="stroke-subtle" />
        <circle cx="80" cy="80" r={r} fill="none" strokeWidth="12" strokeLinecap="round" className="stroke-primary animate-ring" strokeDasharray={`${c * pct} ${c}`} />
      </svg>
      <div className="absolute flex flex-col items-center animate-rise [animation-delay:250ms]">
        <span className="text-display tabular text-ink">
          {correct}
          <span className="text-h2 text-muted">/{total}</span>
        </span>
        <span className="text-label text-primary">{Math.round(pct * 100)}%</span>
      </div>
    </div>
  )
}
