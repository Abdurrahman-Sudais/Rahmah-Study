'use client'
import { forwardRef, useCallback, useEffect, useImperativeHandle, useReducer, useRef } from 'react'
import { Icon } from '@/components/ui/Icon'
import { calcStep as step } from '@/lib/calc'
import { cx } from '@/lib/cx'

export type CalculatorHandle = { toggle: () => void }

type Key = { label: string; aria?: string; text?: string; kind?: 'op' | 'eq' | 'fn'; span?: 2 }
const KEYS: Key[] = [
  { label: 'C', aria: 'Clear', kind: 'fn' },
  { label: '⌫', aria: 'Delete', text: 'DEL', kind: 'fn' },
  { label: '(', kind: 'fn' },
  { label: ')', kind: 'fn' },
  { label: '÷', aria: 'Divide', kind: 'op' },
  { label: '7' }, { label: '8' }, { label: '9' },
  { label: '√', aria: 'Square root', kind: 'fn' },
  { label: '×', aria: 'Times', kind: 'op' },
  { label: '4' }, { label: '5' }, { label: '6' },
  { label: 'x²', aria: 'Squared', kind: 'fn' },
  { label: '−', aria: 'Minus', kind: 'op' },
  { label: '1' }, { label: '2' }, { label: '3' },
  { label: '%', aria: 'Percent', kind: 'fn' },
  { label: '+', aria: 'Plus', kind: 'op' },
  { label: '0', span: 2 }, { label: '.', aria: 'Point' },
  { label: '=', aria: 'Equals', kind: 'eq', span: 2 },
]

/**
 * A CBT-style calculator for tests. It opens as a panel at the bottom (the question stays visible above it), keeps
 * its sum while closed, and takes the keyboard too: digits, + - * / ( ) . % Enter, Backspace, Escape.
 */
export const Calculator = forwardRef<CalculatorHandle>(function Calculator(_, ref) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [state, dispatch] = useReducer(step, { expr: '', result: null })
  const { expr, result } = state

  useImperativeHandle(ref, () => ({
    toggle: () => {
      const d = dialogRef.current
      if (!d) return
      if (d.open) d.close()
      else d.show()
    },
  }))

  const press = useCallback((label: string) => dispatch(label), [])

  // Keyboard, only while the calculator is open.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!dialogRef.current?.open || e.metaKey || e.ctrlKey || e.altKey) return
      const map: Record<string, string> = { '*': '×', x: '×', X: '×', '/': '÷', '-': '−', Enter: '=', '=': '=', Backspace: '⌫', Delete: 'C' }
      const k = map[e.key] ?? e.key
      if (e.key === 'Escape') {
        e.preventDefault()
        dialogRef.current.close()
      } else if (/^[0-9.+()%]$/.test(k) || ['×', '÷', '−', '=', '⌫', 'C'].includes(k)) {
        e.preventDefault()
        press(k)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [press])

  const shown = result ? (result.error ?? result.value) : expr || '0'

  return (
    <dialog
      ref={dialogRef}
      data-calc
      aria-label="Calculator"
      className="fixed inset-x-0 bottom-0 top-auto z-30 m-0 mx-auto w-full max-w-[400px] rounded-t-lg border border-border bg-surface p-0 text-ink shadow-[0_-8px_30px_rgba(0,0,0,0.18)] sm:bottom-4 sm:right-4 sm:left-auto sm:mx-0 sm:rounded-lg"
    >
      <div className="flex flex-col gap-3 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between">
          <h2 className="text-label">Calculator</h2>
          <button type="button" onClick={() => dialogRef.current?.close()} aria-label="Close calculator" className="grid size-11 place-items-center rounded-md text-muted hover:bg-subtle">
            <Icon name="x" size={20} />
          </button>
        </div>
        <div className="flex min-h-[76px] flex-col items-end justify-end rounded-md bg-subtle px-3 py-2" aria-live="polite">
          <span className="min-h-5 max-w-full truncate text-small text-muted tabular">{result ? `${expr} =` : ''}</span>
          <output className={cx('max-w-full truncate text-h2 tabular', result?.error && 'text-body text-wrong')}>{shown}</output>
        </div>
        <div className="grid grid-cols-5 gap-2">
          {KEYS.map((k) => (
            <button
              key={k.label}
              type="button"
              onClick={() => press(k.label)}
              aria-label={k.aria ?? k.label}
              className={cx(
                'h-12 rounded-md font-semibold transition active:scale-95',
                k.kind === 'op' || k.kind === 'eq' ? 'text-[26px] leading-none' : 'text-body',
                k.span === 2 && 'col-span-2',
                k.kind === 'eq' ? 'bg-primary text-on-primary' : k.kind === 'op' ? 'bg-mint text-primary' : k.kind === 'fn' ? 'bg-subtle text-ink' : 'border border-border bg-surface text-ink',
              )}
            >
              {k.text ?? k.label}
            </button>
          ))}
        </div>
      </div>
    </dialog>
  )
})
