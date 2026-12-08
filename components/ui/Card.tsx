import type { ComponentProps } from 'react'
import { cx } from '@/lib/cx'

/** Figma "Card": white surface, 1px soft border, 12px radius, 20px padding, no shadow. */
export function Card({ className, ...rest }: Omit<ComponentProps<'section'>, 'ref'>) {
  return <section className={cx('rounded-md border border-border bg-surface p-5', className)} {...rest} />
}
