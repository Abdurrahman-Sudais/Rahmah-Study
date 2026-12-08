'use client'
import { useActionState } from 'react'
import { Button } from '@/components/ui/Button'
import { sendMagicLink } from './actions'

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(sendMagicLink, null)
  if (state?.ok)
    return (
      <p role="status" className="rounded-md bg-mint p-5 text-center text-body text-ink">
        {state.message}
      </p>
    )
  return (
    <form action={action} className="flex flex-col gap-3 rounded-md border border-border bg-surface p-5">
      <input type="hidden" name="next" value={next} />
      <label htmlFor="email" className="text-label">
        Email
      </label>
      <input
        id="email"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        className="h-12 rounded-md border border-border-strong bg-surface px-3 text-body text-ink"
        aria-describedby={state?.ok === false ? 'login-error' : undefined}
      />
      {state?.ok === false && (
        <p id="login-error" role="alert" className="text-small font-medium text-ink">
          {state.message}
        </p>
      )}
      <Button type="submit" variant="primary" size="lg" disabled={pending}>
        {pending ? 'Sending…' : 'Email me a sign-in link'}
      </Button>
    </form>
  )
}
