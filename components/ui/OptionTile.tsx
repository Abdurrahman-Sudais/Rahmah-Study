import { memo } from 'react'
import { cx } from '@/lib/cx'
import type { Choice } from '@/lib/types'
import { MathText } from '@/components/MathText'
import { Icon } from './Icon'

export type OptionState = 'default' | 'selected' | 'correct' | 'wrong'

// Figma "Option Tile": min 64px tall, 16/12 padding, 12px gap, 12px radius; 36px letter badge.
const tile: Record<OptionState, string> = {
  default: 'bg-surface border-[1.5px] border-border hover:border-border-strong',
  selected: 'bg-mint border-2 border-primary',
  correct: 'bg-mint border-2 border-primary',
  wrong: 'bg-wrong-tint border-2 border-wrong',
}
const badge: Record<OptionState, string> = {
  default: 'bg-subtle text-ink group-hover:bg-mint group-hover:text-primary',
  selected: 'bg-primary text-on-primary',
  correct: 'bg-primary text-on-primary',
  wrong: 'bg-wrong text-on-primary',
}

interface Props {
  letter: Choice
  text: string
  state?: OptionState
  /** Called with this tile's letter, so the same function can be passed to all four tiles. */
  onSelect?: (letter: Choice) => void
  /** Review mode: read-only, announces correct/wrong. */
  readOnly?: boolean
}

export const OptionTile = memo(function OptionTile({ letter, text, state = 'default', onSelect, readOnly }: Props) {
  const status = state === 'correct' ? ', correct answer' : state === 'wrong' ? ', your answer, wrong' : ''
  const content = (
    <>
      <span className={cx('grid size-9 shrink-0 place-items-center rounded-full text-label transition-colors', badge[state])} aria-hidden="true">
        {letter}
      </span>
      <span className={cx('flex-1 text-left', state === 'selected' || state === 'correct' ? 'text-body font-semibold' : 'text-body')}>
        <span className="sr-only">Option {letter}: </span>
        <MathText text={text} />
        <span className="sr-only">{status}</span>
      </span>
      {state === 'correct' && <Icon name="check" size={22} className="shrink-0 text-primary" />}
      {state === 'wrong' && <Icon name="x" size={22} className="shrink-0 text-wrong" />}
    </>
  )
  const cls = cx('group flex min-h-16 w-full items-center gap-3 rounded-md px-4 py-3 text-ink transition', tile[state])
  if (readOnly) return <div className={cls}>{content}</div>
  return (
    <button type="button" className={cx(cls, 'active:scale-[0.99]')}aria-pressed={state === 'selected'} onClick={() => onSelect?.(letter)} aria-keyshortcuts={letter}>
      {content}
    </button>
  )
})
