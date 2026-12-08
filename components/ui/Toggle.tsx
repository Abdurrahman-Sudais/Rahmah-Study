'use client'
import { cx } from '@/lib/cx'

/** Figma "Toggle": 52×32 track, 24px knob. role="switch". */
export function Toggle({ checked, onChange, label, id }: { checked: boolean; onChange: (v: boolean) => void; label: string; id?: string }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx('flex h-8 w-[52px] shrink-0 items-center rounded-full px-1 transition-colors', checked ? 'justify-end bg-primary' : 'justify-start bg-border-strong')}
    >
      <span className="size-6 rounded-full bg-surface shadow-sm" />
    </button>
  )
}
