function need(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing environment variable ${name}. See .env.example.`)
  return value
}
// NEXT_PUBLIC_* must be referenced literally so Next can inline them in the browser bundle.
export const publicEnv = {
  supabaseUrl: () => need('NEXT_PUBLIC_SUPABASE_URL', process.env.NEXT_PUBLIC_SUPABASE_URL),
  supabaseAnonKey: () => need('NEXT_PUBLIC_SUPABASE_ANON_KEY', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  /** Optional: study reminders stay hidden until it is set. */
  vapidPublicKey: () => process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || null,
}
export const serverEnv = {
  serviceRoleKey: () => need('SUPABASE_SERVICE_ROLE_KEY', process.env.SUPABASE_SERVICE_ROLE_KEY),
  testTokenSecret: () => need('TEST_TOKEN_SECRET', process.env.TEST_TOKEN_SECRET),
  vapidPrivateKey: () => need('VAPID_PRIVATE_KEY', process.env.VAPID_PRIVATE_KEY),
  /** Who push services may contact about problems: a mailto: or https: address. */
  vapidSubject: () => need('VAPID_SUBJECT', process.env.VAPID_SUBJECT),
  /** Optional comma-separated allow-list, e.g. "rahmah@example.com". Empty = anyone can request a link. */
  allowedEmails: () =>
    (process.env.ALLOWED_EMAILS ?? '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  /** Comma-separated emails that may open /admin (the parent/tutor). They can always sign in. */
  adminEmails: () =>
    (process.env.ADMIN_EMAILS ?? '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
}

export function isAdminEmail(email: string | null | undefined): boolean {
  return Boolean(email) && serverEnv.adminEmails().includes(email!.toLowerCase())
}
