import { NextResponse, type NextRequest } from 'next/server'
import type { EmailOtpType } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { serverEnv } from '@/lib/env'
import { cleanName, nameFromEmail } from '@/lib/names'
import { safeNext } from '@/lib/safe-next'

const THEME_COOKIE = { path: '/', maxAge: 60 * 60 * 24 * 400, sameSite: 'lax' as const }

/**
 * Landing page for the password-reset email and for "Continue with Google". Swaps the code for a
 * session, then goes to `next`. Supports Supabase's PKCE `code` link and the `token_hash` template link.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl
  const next = safeNext(url.searchParams.get('next'))
  const google = url.searchParams.get('via') === 'google'
  const code = url.searchParams.get('code')
  const tokenHash = url.searchParams.get('token_hash')
  const type = url.searchParams.get('type') as EmailOtpType | null
  const supabase = await createClient()
  const fail = (e: string) => NextResponse.redirect(new URL(`/login?error=${e}`, url.origin))

  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && type
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
      : { error: new Error('missing code') }
  if (error) return fail(google ? 'google' : 'reset-link')
  if (!google) return NextResponse.redirect(new URL(next, url.origin))

  const { data } = await supabase.auth.getUser()
  const user = data.user
  if (!user?.email) return fail('google')
  const email = user.email.toLowerCase()

  // Same rule as email sign-up: when an allow list is set, only those emails (and admins) get in.
  const allowed = serverEnv.allowedEmails()
  if (allowed.length > 0 && !allowed.includes(email) && !serverEnv.adminEmails().includes(email)) {
    await supabase.auth.signOut()
    const fresh = Date.now() - new Date(user.created_at).getTime() < 5 * 60_000
    if (fresh) await createAdminClient().auth.admin.deleteUser(user.id)
    return fail('not-allowed')
  }

  // A brand new Google account starts with the database's default name: use the name from Google.
  const firstVisit = Date.now() - new Date(user.created_at).getTime() < 5 * 60_000
  if (firstVisit) {
    const meta = user.user_metadata ?? {}
    const name = cleanName(String(meta.full_name ?? meta.name ?? '')) || nameFromEmail(email)
    await createAdminClient().from('profile').update({ display_name: name }).eq('user_id', user.id)
  }

  const { data: p } = await supabase.from('profile').select('dark_mode').eq('user_id', user.id).maybeSingle()
  const res = NextResponse.redirect(new URL(next, url.origin))
  res.cookies.set({ name: 'rpr-theme', value: p?.dark_mode ? 'dark' : 'light', ...THEME_COOKIE })
  return res
}
