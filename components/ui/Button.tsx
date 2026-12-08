import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'
import { cx } from '@/lib/cx'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'lg' | 'md'

// Figma "Button": Large = 56px tall, 24px side padding, Body/Strong; Medium = 44px, 20px, Label.
const base =
  'inline-flex items-center justify-center gap-2 rounded-md select-none transition active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none aria-disabled:opacity-40 aria-disabled:pointer-events-none'
const sizes: Record<Size, string> = {
  lg: 'h-14 px-6 text-body font-semibold',
  md: 'h-11 px-5 text-label',
}
const variants: Record<Variant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-primary-hover',
  secondary: 'bg-surface text-primary border-[1.5px] border-border-strong hover:bg-mint',
  ghost: 'text-primary hover:bg-subtle',
  // Red is kept for wrong answers only, so destructive actions use a strong neutral outline.
  danger: 'bg-surface text-ink border-[1.5px] border-border-strong hover:bg-subtle',
}

export function buttonClass(variant: Variant = 'primary', size: Size = 'md', className?: string) {
  return cx(base, sizes[size], variants[variant], className)
}

type Common = { variant?: Variant; size?: Size; className?: string; children: ReactNode }

export function Button({ variant, size, className, ...rest }: Common & ComponentProps<'button'>) {
  return <button type="button" className={buttonClass(variant, size, className)} {...rest} />
}

export function ButtonLink({ variant, size, className, ...rest }: Common & ComponentProps<typeof Link>) {
  return <Link className={buttonClass(variant, size, className)} {...rest} />
}
