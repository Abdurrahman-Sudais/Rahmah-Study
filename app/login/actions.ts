'use server'
import { headers } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { serverEnv } from '@/lib/env'
import { safeNext } from '@/lib/safe-next'

export async function sendMagicLink(_: unknown, form: FormData): Promise<{ ok: boolean; message: string }> {
  const email = String(form.get('email') ?? '').trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, message: 'Please enter a valid email address.' }
  const allowed = serverEnv.allowedEmails()
  // Same reply either way, so the page doesn't reveal which emails are allowed.
  const sent = { ok: true, message: `Check ${email} — we’ve sent you a sign-in link. Open it on this device.` }
  if (allowed.length && !allowed.includes(email)) return sent

  const h = await headers()
  const origin = process.env.NEXT_PUBLIC_SITE_URL || `${h.get('x-forwarded-proto') ?? 'https'}://${h.get('host')}`
  const next = safeNext(form.get('next'))
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`, shouldCreateUser: true },
  })
  if (error) return { ok: false, message: error.status === 429 ? 'Too many tries. Wait a minute and try again.' : 'Couldn’t send the link. Please try again.' }
  return sent
}
