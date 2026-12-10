import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

// /auth/callback is where the password-reset email lands, before she is signed in.
const PUBLIC = ['/login', '/auth', '/offline'] // also covers /offline-result (reads only this phone's storage)

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return response

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(toSet) {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })
  // Refreshes the session cookie if needed. Must run before any redirect decision.
  const { data } = await supabase.auth.getClaims()
  const signedIn = Boolean(data?.claims?.sub)
  const path = request.nextUrl.pathname

  if (!signedIn && !path.startsWith('/api') && !PUBLIC.some((p) => path.startsWith(p))) {
    const to = request.nextUrl.clone()
    to.pathname = '/login'
    to.search = path === '/' ? '' : `?next=${encodeURIComponent(path + request.nextUrl.search)}`
    return NextResponse.redirect(to)
  }
  if (signedIn && path === '/login') return NextResponse.redirect(new URL('/', request.url))
  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|sw.js|manifest.webmanifest|icons/|favicon.ico|.*\\.(?:png|svg|ico|webp|json|txt)$).*)'],
}
