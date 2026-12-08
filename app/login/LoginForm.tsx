'use client'
import { useActionState, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { signIn, signUp } from './actions'

type Mode = 'signin' | 'signup'

export function LoginForm({ next }: { next: string }) {
  const [mode, setMode] = useState<Mode>('signin')
  const [inState, inAction, inPending] = useActionState(signIn, null)
  const [upState, upAction, upPending] = useActionState(signUp, null)
  const [show, setShow] = useState(false)
  // Controlled so a failed attempt doesn't wipe what she typed (React resets uncontrolled form fields after an action).
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const signingUp = mode === 'signup'
  const state = signingUp ? upState : inState
  const pending = signingUp ? upPending : inPending

  return (
    <div className="flex flex-col gap-4">
      <form action={signingUp ? upAction : inAction} className="flex flex-col gap-3 rounded-md border border-border bg-surface p-5">
        <h2 className="text-h3">{signingUp ? 'Create your account' : 'Sign in'}</h2>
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
          autoCapitalize="none"
          spellCheck={false}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="h-12 min-w-0 rounded-md border border-border-strong bg-surface px-3 text-body text-ink"
        />

        <label htmlFor="password" className="text-label">
          Password
        </label>
        <div className="flex gap-2">
          <input
            id="password"
            name="password"
            type={show ? 'text' : 'password'}
            autoComplete={signingUp ? 'new-password' : 'current-password'}
            minLength={signingUp ? 8 : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            aria-describedby={signingUp ? 'password-hint' : undefined}
            className="h-12 min-w-0 flex-1 rounded-md border border-border-strong bg-surface px-3 text-body text-ink"
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-pressed={show}
            aria-label={show ? 'Hide password' : 'Show password'}
            className="grid size-12 shrink-0 place-items-center rounded-md border border-border-strong text-muted transition active:scale-95"
          >
            <Icon name="eye" size={20} />
          </button>
        </div>
        {signingUp && (
          <p id="password-hint" className="text-small text-muted">
            At least 8 characters.
          </p>
        )}

        {state && (
          <p role="alert" className="text-small font-medium text-ink">
            {state.message}
          </p>
        )}

        <Button type="submit" variant="primary" size="lg" disabled={pending}>
          {pending ? (signingUp ? 'Creating account…' : 'Signing in…') : signingUp ? 'Create account' : 'Sign in'}
        </Button>
      </form>

      <p className="text-center text-body text-muted">
        {signingUp ? 'Already have an account?' : 'New here?'}{' '}
        <button
          type="button"
          onClick={() => setMode(signingUp ? 'signin' : 'signup')}
          className="inline-flex min-h-11 items-center px-1 font-semibold text-primary underline"
        >
          {signingUp ? 'Sign in' : 'Create an account'}
        </button>
      </p>
    </div>
  )
}
