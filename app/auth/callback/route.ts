import { NextResponse, type NextRequest } from 'next/server'
import type { EmailOtpType } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { safeNext } from '@/lib/safe-next'

/** Magic-link landing: supports the default PKCE `code` link and the `token_hash` email-template link. */
export async function GET(request: NextRequest) {
  const url = request.nextUrl
  const next = safeNext(url.searchParams.get('next'))
  const code = url.searchParams.get('code')
  const tokenHash = url.searchParams.get('token_hash')
  const type = url.searchParams.get('type') as EmailOtpType | null
  const supabase = await createClient()

  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && type
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
      : { error: new Error('missing code') }
  if (error) return NextResponse.redirect(new URL('/login?error=link', url.origin))

  const res = NextResponse.redirect(new URL(next, url.origin))
  // Carry her saved theme to this device.
  const { data: claims } = await supabase.auth.getClaims()
  if (claims?.claims?.sub) {
    const { data: p } = await supabase.from('profile').select('dark_mode').eq('user_id', claims.claims.sub).maybeSingle()
    res.cookies.set({ name: 'rpr-theme', value: p?.dark_mode ? 'dark' : 'light', path: '/', maxAge: 60 * 60 * 24 * 400, sameSite: 'lax' })
  }
  return res
}
