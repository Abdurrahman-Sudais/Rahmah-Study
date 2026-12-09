'use client'
import { useState } from 'react'
import { Icon } from '@/components/ui/Icon'
import { cx } from '@/lib/cx'

export const MIN_PASSWORD = 8 // keep in step with app/login/actions.ts

/** Password input with a labelled Show/Hide button and, for new passwords, a live length check. */
export function PasswordField({
  label,
  value,
  onChange,
  isNew,
  labelExtra,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  /** A password being chosen (sign-up, reset): shows the rule and tells password managers to suggest one. */
  isNew?: boolean
  /** Shown at the right of the label row, e.g. a "Forgot password?" link. */
  labelExtra?: React.ReactNode
}) {
  const [show, setShow] = useState(false)
  const longEnough = value.length >= MIN_PASSWORD
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor="password" className="text-label">
          {label}
        </label>
        {labelExtra}
      </div>
      <div className="relative">
        <input
          id="password"
          name="password"
          type={show ? 'text' : 'password'}
          autoComplete={isNew ? 'new-password' : 'current-password'}
          enterKeyHint="go"
          minLength={isNew ? MIN_PASSWORD : undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required
          aria-describedby={isNew ? 'password-hint' : undefined}
          className="h-12 w-full min-w-0 rounded-md border border-border-strong bg-surface pl-3 pr-20 text-body text-ink"
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-pressed={show}
          aria-controls="password"
          className="absolute inset-y-0 right-0 flex min-w-16 items-center justify-center rounded-r-md px-3 text-label text-primary active:bg-subtle"
        >
          {show ? 'Hide' : 'Show'}
        </button>
      </div>
      {isNew && (
        <p id="password-hint" className={cx('flex items-center gap-1.5 text-small', longEnough ? 'text-primary' : 'text-muted')}>
          <Icon name="check" size={16} className={longEnough ? '' : 'opacity-40'} />
          At least {MIN_PASSWORD} characters
        </p>
      )}
    </div>
  )
}
