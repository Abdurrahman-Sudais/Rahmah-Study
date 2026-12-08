'use server'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { serverEnv } from '@/lib/env'
import { safeNext } from '@/lib/safe-next'

export type AuthState = { message: string } | null

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// Keep in step with minLength in LoginForm. ('use server' files may only export async functions.)
const MIN_PASSWORD = 8

function read(form: FormData) {
  return {
    email: String(form.get('email') ?? '').trim().toLowerCase(),
    password: String(form.get('password') ?? ''),
    next: safeNext(form.get('next')),
  }
}

function notAllowed(email: string) {
  const allowed = serverEnv.allowedEmails()
  return allowed.length > 0 && !allowed.includes(email)
}

/** Signs in, carries her saved theme to this device, then leaves the login page. */
async function signInAndGo(email: string, password: string, next: string): Promise<AuthState> {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) return { message: error.status === 429 ? 'Too many tries. Wait a minute and try again.' : 'That email and password don’t match. Try again.' }

  const { data: p } = await supabase.from('profile').select('dark_mode').eq('user_id', data.user.id).maybeSingle()
  ;(await cookies()).set({ name: 'rpr-theme', value: p?.dark_mode ? 'dark' : 'light', path: '/', maxAge: 60 * 60 * 24 * 400, sameSite: 'lax' })
  redirect(next)
}

export async function signIn(_: AuthState, form: FormData): Promise<AuthState> {
  const { email, password, next } = read(form)
  if (!EMAIL.test(email)) return { message: 'Please enter a valid email address.' }
  if (!password) return { message: 'Please enter your password.' }
  // Same reply as a wrong password, so the page doesn't reveal which emails are allowed.
  if (notAllowed(email)) return { message: 'That email and password don’t match. Try again.' }
  return signInAndGo(email, password, next)
}

/** Creates the account already confirmed (no verification email), then signs straight in. */
export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  const { email, password, next } = read(form)
  if (!EMAIL.test(email)) return { message: 'Please enter a valid email address.' }
  if (password.length < MIN_PASSWORD) return { message: `Use at least ${MIN_PASSWORD} characters for your password.` }
  if (notAllowed(email)) return { message: 'This email can’t create an account here.' }

  const { error } = await createAdminClient().auth.admin.createUser({ email, password, email_confirm: true })
  if (error) {
    const exists = error.code === 'email_exists' || /already (been )?registered/i.test(error.message)
    return { message: exists ? 'There’s already an account with this email. Sign in instead.' : 'Couldn’t create your account. Please try again.' }
  }
  return signInAndGo(email, password, next)
}
