import { NextResponse, type NextRequest } from 'next/server'
import type { EmailOtpType } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'
import { safeNext } from '@/lib/safe-next'

/**
 * Landing page for the password-reset email. Signs her in for the reset, then goes to `next`
 * (/reset-password). Supports Supabase's default PKCE `code` link and the `token_hash` template link.
 */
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
  if (error) return NextResponse.redirect(new URL('/login?error=reset-link', url.origin))
  return NextResponse.redirect(new URL(next, url.origin))
}
