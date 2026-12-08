'use server'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { requireUser } from '@/lib/data'
import { createAdminClient } from '@/lib/supabase/admin'

const THEME_COOKIE = { name: 'rpr-theme', maxAge: 60 * 60 * 24 * 400, path: '/', sameSite: 'lax' as const }

export async function saveJambDate(_: unknown, form: FormData): Promise<{ ok: boolean; message: string }> {
  const raw = String(form.get('jamb_date') ?? '')
  const value = raw === '' ? null : raw
  if (value && (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value)))) return { ok: false, message: 'Please pick a valid date.' }
  const { supabase, uid } = await requireUser()
  const { error } = await supabase.from('profile').update({ jamb_date: value, updated_at: new Date().toISOString() }).eq('user_id', uid)
  if (error) return { ok: false, message: 'Couldn’t save. Check your connection and try again.' }
  revalidatePath('/', 'layout')
  return { ok: true, message: value ? 'Saved. Your countdown is updated.' : 'Exam date cleared.' }
}

export async function setDarkMode(on: boolean) {
  const { supabase, uid } = await requireUser()
  await supabase.from('profile').update({ dark_mode: on, updated_at: new Date().toISOString() }).eq('user_id', uid)
  ;(await cookies()).set({ ...THEME_COOKIE, value: on ? 'dark' : 'light' })
}

export async function resetProgress(): Promise<{ ok: boolean }> {
  const { uid } = await requireUser()
  const admin = createAdminClient()
  const { error } = await admin.from('attempts').delete().eq('user_id', uid) // attempt_answers cascade
  if (error) return { ok: false }
  await admin.from('profile').update({ streak_current: 0, streak_best: 0, last_practice_date: null, updated_at: new Date().toISOString() }).eq('user_id', uid)
  revalidatePath('/', 'layout')
  return { ok: true }
}

export async function signOut() {
  const { supabase } = await requireUser()
  await supabase.auth.signOut()
  redirect('/login')
}
