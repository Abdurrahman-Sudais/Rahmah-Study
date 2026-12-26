'use client'
import { useActionState } from 'react'
import { Button } from '@/components/ui/Button'
import { SubjectPicker } from '@/components/subjects/SubjectPicker'
import type { Subject } from '@/lib/types'
import { finishWelcome } from './actions'

export function WelcomeForm({ name, jambDate, subjects }: { name: string; jambDate: string | null; subjects: Subject[] }) {
  const [state, action, pending] = useActionState(finishWelcome, null)
  return (
    <form action={action} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor="w-name" className="text-label">
          Your name
        </label>
        <input
          id="w-name"
          name="display_name"
          defaultValue={name}
          maxLength={40}
          autoComplete="given-name"
          autoCapitalize="words"
          className="h-12 min-w-0 rounded-md border border-border-strong bg-surface px-3 text-body text-ink"
        />
        <p className="text-small text-muted">How the app greets you, and what others see on the leaderboard.</p>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="w-date" className="text-label">
          JAMB exam date <span className="font-normal text-muted">(optional)</span>
        </label>
        <input id="w-date" name="jamb_date" type="date" defaultValue={jambDate ?? ''} className="h-12 min-w-0 rounded-md border border-border-strong bg-surface px-3 text-body text-ink" />
        <p className="text-small text-muted">We’ll count down the days with you on Home.</p>
      </div>
      <fieldset className="flex min-w-0 flex-col gap-2">
        <legend className="mb-2 text-label">Subjects you’re writing</legend>
        <SubjectPicker initial={subjects} />
      </fieldset>
      {state?.message && (
        <p role="alert" className="text-small text-wrong">
          {state.message}
        </p>
      )}
      <Button type="submit" variant="primary" size="lg" disabled={pending} aria-busy={pending}>
        {pending ? 'Saving…' : 'Let’s go'}
      </Button>
      <button type="submit" name="skip" value="1" formNoValidate disabled={pending} className="min-h-11 text-body text-muted underline underline-offset-4">
        Skip for now
      </button>
    </form>
  )
}
