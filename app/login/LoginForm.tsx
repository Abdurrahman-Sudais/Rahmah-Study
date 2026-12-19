'use client'
import { useActionState, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { ChoiceChip } from '@/components/ui/ChoiceChip'
import { Icon } from '@/components/ui/Icon'
import { PasswordField } from '@/components/PasswordField'
import { GoogleButton } from './GoogleButton'
import { sendPasswordReset, signIn, signUp, type AuthState } from './actions'

export type Mode = 'signin' | 'signup' | 'forgot'

/** Sign in / Create account tabs, plus a "Forgot password?" step. What she typed carries over; old errors don't. */
export function LoginForm({ next, initialMode = 'signin' }: { next: string; initialMode?: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode)
  // Lifted here (and controlled) so switching modes keeps them, and a failed attempt doesn't wipe them.
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const fields = { email, setEmail, password, setPassword, onSwitch: setMode }

  return (
    <div className="flex flex-col gap-5 rounded-md border border-border bg-surface p-5">
      {mode === 'forgot' ? (
        <ForgotForm key="forgot" {...fields} />
      ) : (
        <>
          <div role="radiogroup" aria-label="Sign in or create an account" className="flex gap-2">
            <ChoiceChip label="Sign in" selected={mode === 'signin'} onSelect={() => setMode('signin')} />
            <ChoiceChip label="Create account" selected={mode === 'signup'} onSelect={() => setMode('signup')} />
          </div>
          {/* key: a fresh form per mode, so an error from one mode never shows in the other. */}
          <AuthForm key={mode} mode={mode} next={next} {...fields} />
          <div className="flex items-center gap-3 text-small text-muted" aria-hidden="true">
            <span className="h-px flex-1 bg-border" />
            or
            <span className="h-px flex-1 bg-border" />
          </div>
          <GoogleButton next={next} />
        </>
      )}
    </div>
  )
}

type Fields = {
  email: string
  setEmail: (v: string) => void
  password: string
  setPassword: (v: string) => void
  onSwitch: (m: Mode) => void
}

function EmailField({ email, setEmail }: Pick<Fields, 'email' | 'setEmail'>) {
  return (
    <div className="flex flex-col gap-2">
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
        enterKeyHint="next"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        placeholder="you@example.com"
        className="h-12 min-w-0 rounded-md border border-border-strong bg-surface px-3 text-body text-ink placeholder:text-muted/60"
      />
    </div>
  )
}

function AuthForm({ mode, next, email, setEmail, password, setPassword, onSwitch }: Fields & { mode: 'signin' | 'signup'; next: string }) {
  const signingUp = mode === 'signup'
  const [state, action, pending] = useActionState<AuthState, FormData>(signingUp ? signUp : signIn, null)

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <p className="text-body text-muted">
        {signingUp ? 'New here? Choose the email and password you’ll use to sign in. You can start straight away.' : 'Welcome back. Use the email and password you signed up with.'}
      </p>
      {signingUp && (
        <div className="flex flex-col gap-2">
          <label htmlFor="display-name" className="text-label">
            Your name
          </label>
          <input
            id="display-name"
            name="display_name"
            autoComplete="given-name"
            autoCapitalize="words"
            enterKeyHint="next"
            maxLength={40}
            required
            placeholder="First name"
            className="h-12 min-w-0 rounded-md border border-border-strong bg-surface px-3 text-body text-ink placeholder:text-muted/60"
          />
        </div>
      )}
      <EmailField email={email} setEmail={setEmail} />
      <PasswordField
        label={signingUp ? 'Create a password' : 'Password'}
        value={password}
        onChange={setPassword}
        isNew={signingUp}
        labelExtra={
          !signingUp && (
            <button type="button" onClick={() => onSwitch('forgot')} className="-my-1 inline-flex min-h-8 items-center px-1 text-label text-primary underline">
              Forgot password?
            </button>
          )
        }
      />

      {state && <Notice state={state} onSwitch={onSwitch} />}

      <Button type="submit" variant="primary" size="lg" disabled={pending} aria-busy={pending}>
        {pending ? (signingUp ? 'Creating your account…' : 'Signing in…') : signingUp ? 'Create account' : 'Sign in'}
      </Button>
    </form>
  )
}

function ForgotForm({ email, setEmail, onSwitch }: Fields) {
  const [state, action, pending] = useActionState<AuthState, FormData>(sendPasswordReset, null)
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-h3">Reset your password</h2>
        <p className="text-body text-muted">Enter the email you signed up with and we’ll send you a link to choose a new password.</p>
      </div>
      <EmailField email={email} setEmail={setEmail} />
      {state && <Notice state={state} onSwitch={onSwitch} />}
      <Button type="submit" variant="primary" size="lg" disabled={pending} aria-busy={pending}>
        {pending ? 'Sending…' : state?.ok ? 'Send the link again' : 'Email me a reset link'}
      </Button>
      <button type="button" onClick={() => onSwitch('signin')} className="inline-flex min-h-11 items-center justify-center gap-1 text-label text-primary">
        <Icon name="chevron-left" size={18} /> Back to sign in
      </button>
    </form>
  )
}

/** Error (rose) or success (mint) message, with the most likely next step as a button. */
function Notice({ state, onSwitch }: { state: NonNullable<AuthState>; onSwitch: (m: Mode) => void }) {
  if (state.ok)
    return (
      <p role="status" className="rounded-md bg-mint p-4 text-body text-ink">
        {state.message}
      </p>
    )
  return (
    <div role="alert" className="flex flex-col items-start gap-2 rounded-md border border-rose bg-rose-tint p-4">
      <p className="text-body font-semibold text-ink">{state.message}</p>
      {state.code === 'mismatch' && (
        <>
          <p className="text-small text-ink">Check for a typo (tap Show to see your password). New here? Create an account first.</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => onSwitch('signup')}>
              Create an account
            </Button>
            <Button variant="ghost" onClick={() => onSwitch('forgot')}>
              Forgot password?
            </Button>
          </div>
        </>
      )}
      {state.code === 'exists' && (
        <>
          <p className="text-small text-ink">Sign in with that email and your password instead.</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => onSwitch('signin')}>
              Sign in instead
            </Button>
            <Button variant="ghost" onClick={() => onSwitch('forgot')}>
              Forgot password?
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
