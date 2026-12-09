'use client'
import { useActionState, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'
import { PasswordField } from '@/components/PasswordField'
import { updatePassword, type AuthState } from '@/app/login/actions'

export function ResetForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(updatePassword, null)
  const [password, setPassword] = useState('')
  return (
    <form action={action} className="flex flex-col gap-4 rounded-md border border-border bg-surface p-5">
      <PasswordField label="New password" value={password} onChange={setPassword} isNew />
      {state && (
        <div role="alert" className="flex flex-col items-start gap-2 rounded-md border border-rose bg-rose-tint p-4">
          <p className="text-body font-semibold text-ink">{state.message}</p>
          <Link href="/login" className="inline-flex min-h-11 items-center text-label text-primary underline">
            Back to sign in
          </Link>
        </div>
      )}
      <Button type="submit" variant="primary" size="lg" disabled={pending} aria-busy={pending}>
        {pending ? 'Saving…' : 'Save and continue'}
      </Button>
    </form>
  )
}
