import { memo } from 'react'
import { cx } from '@/lib/cx'

export type CellState = 'unanswered' | 'answered' | 'current' | 'correct' | 'wrong'

// Figma "Question Grid Cell": 44×44, 8px radius.
const styles: Record<CellState, string> = {
  unanswered: 'bg-surface border border-border text-muted',
  answered: 'bg-mint border-[1.5px] border-primary text-primary',
  current: 'bg-surface border-[2.5px] border-primary text-primary font-bold',
  correct: 'bg-primary text-on-primary',
  wrong: 'bg-wrong text-on-primary',
}
const words: Record<CellState, string> = {
  unanswered: 'not answered',
  answered: 'answered',
  current: 'current',
  correct: 'correct',
  wrong: 'wrong',
}

/** `onJump` gets the 0-based index, so one function serves every cell and unchanged cells don't redraw. */
export const GridCell = memo(function GridCell({ n, state, isCurrent, onJump, extra }: { n: number; state: CellState; isCurrent?: boolean; onJump?: (i: number) => void; extra?: string }) {
  return (
    <button
      type="button"
      onClick={() => onJump?.(n - 1)}
      aria-current={isCurrent ? 'step' : undefined}
      aria-label={`Question ${n}, ${words[state]}${isCurrent && state !== 'current' ? ', current' : ''}${extra ? ', ' + extra : ''}`}
      className={cx(
        'grid size-11 place-items-center rounded-sm text-label tabular transition active:scale-95',
        styles[state],
        isCurrent && state !== 'current' && 'outline-[2.5px] outline-offset-2 outline-ink',
      )}
    >
      {n}
    </button>
  )
})

export function GridLegend({ items }: { items: { state: CellState; label: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Legend">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-2 text-caption text-muted">
          <span className={cx('inline-block size-4 rounded-[4px]', styles[i.state])} aria-hidden="true" />
          {i.label}
        </li>
      ))}
    </ul>
  )
}
