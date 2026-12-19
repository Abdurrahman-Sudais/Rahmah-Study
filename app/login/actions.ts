'use server'
import { cleanName, nameFromEmail } from '@/lib/names'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { serverEnv } from '@/lib/env'
import { safeNext } from '@/lib/safe-next'

/**
 * `code` lets the form offer the right next step (e.g. "Create an account" after a failed sign-in).
 * `ok` marks a success message (reset email sent) rather than an error.
 */
export type AuthState = { message: string; code?: 'mismatch' | 'exists'; ok?: boolean } | null

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// Keep in step with minLength in LoginForm. ('use server' files may only export async functions.)
const MIN_PASSWORD = 8
const MISMATCH: AuthState = { message: 'That email and password don’t match.', code: 'mismatch' }

function read(form: FormData) {
  return {
    email: String(form.get('email') ?? '').trim().toLowerCase(),
    password: String(form.get('password') ?? ''),
    next: safeNext(form.get('next')),
  }
}

function notAllowed(email: string) {
  const allowed = serverEnv.allowedEmails()
  return allowed.length > 0 && !allowed.includes(email) && !serverEnv.adminEmails().includes(email)
}

/** Signs in, carries her saved theme to this device, then leaves the login page. */
async function signInAndGo(email: string, password: string, next: string): Promise<AuthState> {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) return error.status === 429 ? { message: 'Too many tries. Wait a minute and try again.' } : MISMATCH

  const { data: p } = await supabase.from('profile').select('dark_mode').eq('user_id', data.user.id).maybeSingle()
  ;(await cookies()).set({ name: 'rpr-theme', value: p?.dark_mode ? 'dark' : 'light', path: '/', maxAge: 60 * 60 * 24 * 400, sameSite: 'lax' })
  redirect(next)
}

export async function signIn(_: AuthState, form: FormData): Promise<AuthState> {
  const { email, password, next } = read(form)
  if (!EMAIL.test(email)) return { message: 'Please enter a valid email address.' }
  if (!password) return { message: 'Please enter your password.' }
  // Same reply as a wrong password, so the page doesn't reveal which emails are allowed.
  if (notAllowed(email)) return MISMATCH
  return signInAndGo(email, password, next)
}

/** Creates the account already confirmed (no verification email), then signs straight in. */
export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  const { email, password, next } = read(form)
  if (!EMAIL.test(email)) return { message: 'Please enter a valid email address.' }
  if (password.length < MIN_PASSWORD) return { message: `Use at least ${MIN_PASSWORD} characters for your password.` }
  if (notAllowed(email)) return { message: 'This email can’t create an account here.' }

  const admin = createAdminClient()
  const { data: created, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true })
  // Every new profile starts with the shared database's default name; set the one they typed (or one from their email).
  const name = cleanName(String(form.get('display_name') ?? '')) || nameFromEmail(email)
  if (created?.user) await admin.from('profile').update({ display_name: name }).eq('user_id', created.user.id)
  if (error) {
    const exists = error.code === 'email_exists' || /already (been )?registered/i.test(error.message)
    return exists ? { message: 'You already have an account with this email.', code: 'exists' } : { message: 'Couldn’t create your account. Check your connection and try again.' }
  }
  return signInAndGo(email, password, next)
}

/** Emails a reset link. Same reply whether or not the account exists, so the page doesn't reveal who has one. */
export async function sendPasswordReset(_: AuthState, form: FormData): Promise<AuthState> {
  const { email } = read(form)
  if (!EMAIL.test(email)) return { message: 'Please enter a valid email address.' }
  const sent: AuthState = {
    ok: true,
    message: `If ${email} has an account, we’ve emailed it a reset link. Open it on this same phone or computer. It can take a minute, so check your spam folder too.`,
  }
  if (notAllowed(email)) return sent

  const h = await headers()
  const origin = `${h.get('x-forwarded-proto') ?? 'https'}://${h.get('x-forwarded-host') ?? h.get('host')}`
  const supabase = await createClient()
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/auth/callback?next=/reset-password` })
  if (error?.status === 429) return { message: 'Too many reset emails were sent. Wait a few minutes and try again.' }
  if (error) return { message: 'Couldn’t send the reset email. Check your connection and try again.' }
  return sent
}

/** Saves a new password for the person signed in by the reset link, then opens the app. */
export async function updatePassword(_: AuthState, form: FormData): Promise<AuthState> {
  const { password } = read(form)
  if (password.length < MIN_PASSWORD) return { message: `Use at least ${MIN_PASSWORD} characters for your password.` }
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) return { message: 'Your reset link has expired. Go back to sign in and ask for a new one.' }
  const { error } = await supabase.auth.updateUser({ password })
  if (error) return { message: error.code === 'same_password' ? 'That’s your current password. Choose a new one.' : 'Couldn’t save your new password. Please try again.' }
  redirect('/')
}
