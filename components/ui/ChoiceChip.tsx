import { cx } from '@/lib/cx'

/** Figma "Choice Chip": single choice in a radiogroup. 44px tall. */
export function ChoiceChip({ label, selected, onSelect, name }: { label: string; selected: boolean; onSelect: () => void; name?: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={name}
      onClick={onSelect}
      className={cx(
        'h-11 flex-1 whitespace-nowrap rounded-md px-2 text-label transition active:scale-[0.97]',
        selected ? 'border-2 border-primary bg-mint text-primary' : 'border border-border bg-surface text-ink hover:border-border-strong',
      )}
    >
      {label}
    </button>
  )
}
