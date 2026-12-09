import { cx } from '@/lib/cx'
import { Icon } from './Icon'

/** Tick-box row for choosing one or more subjects. Same size and feel as SelectRow. */
export function CheckRow({
  title,
  subtitle,
  checked,
  disabled,
  onToggle,
}: {
  title: string
  subtitle?: string
  checked: boolean
  disabled?: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-disabled={disabled || undefined}
      onClick={() => !disabled && onToggle()}
      className={cx(
        'flex min-h-16 w-full items-center gap-3 rounded-md px-4 py-3 text-left transition',
        disabled
          ? 'cursor-not-allowed border border-dashed border-border bg-surface opacity-60'
          : checked
            ? 'border-2 border-primary bg-mint active:scale-[0.99]'
            : 'border border-border bg-surface hover:border-border-strong active:scale-[0.99]',
      )}
    >
      <span
        aria-hidden="true"
        className={cx(
          'grid size-[22px] shrink-0 place-items-center rounded-[6px]',
          checked ? 'bg-primary text-on-primary' : 'border-2 border-border-strong bg-surface',
        )}
      >
        {checked && <Icon name="check" size={16} />}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-body font-semibold text-ink">{title}</span>
        {subtitle && <span className="text-small text-muted">{subtitle}</span>}
      </span>
    </button>
  )
}
