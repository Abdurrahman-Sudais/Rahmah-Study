import { cx } from '@/lib/cx'

/** Figma "Select Row": radio row for subjects. */
export function SelectRow({ title, subtitle, selected, onSelect }: { title: string; subtitle?: string; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cx(
        'flex min-h-16 w-full items-center gap-3 rounded-md px-4 py-3 text-left transition active:scale-[0.99]',
        selected ? 'border-2 border-primary bg-mint' : 'border border-border bg-surface hover:border-border-strong',
      )}
    >
      <span
        aria-hidden="true"
        className={cx('size-[22px] shrink-0 rounded-full bg-surface', selected ? 'border-[6px] border-primary' : 'border-2 border-border-strong')}
      />
      <span className="flex flex-col gap-0.5">
        <span className="text-body font-semibold text-ink">{title}</span>
        {subtitle && <span className="text-small text-muted">{subtitle}</span>}
      </span>
    </button>
  )
}
