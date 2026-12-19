'use server'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { requireUser } from '@/lib/data'
import { createAdminClient } from '@/lib/supabase/admin'
import { savePhone, writeReminder } from '@/lib/push'
import { cleanName } from '@/lib/names'
import { isReminderTime, parsePushSub } from '@/lib/reminders'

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

/** Display name shown on Home and in the admin list. */
export async function saveName(_: unknown, form: FormData): Promise<{ ok: boolean; message: string }> {
  const name = cleanName(String(form.get('display_name') ?? ''))
  if (!name) return { ok: false, message: 'Please type your name.' }
  const { supabase, uid } = await requireUser()
  const { error } = await supabase.from('profile').update({ display_name: name, updated_at: new Date().toISOString() }).eq('user_id', uid)
  if (error) return { ok: false, message: 'Couldn’t save. Check your connection and try again.' }
  revalidatePath('/', 'layout')
  return { ok: true, message: `Saved. Hi, ${name}!` }
}

export async function setDarkMode(on: boolean) {
  const { supabase, uid } = await requireUser()
  await supabase.from('profile').update({ dark_mode: on, updated_at: new Date().toISOString() }).eq('user_id', uid)
  ;(await cookies()).set({ ...THEME_COOKIE, value: on ? 'dark' : 'light' })
}

export async function saveReminder(enabled: boolean, time: string): Promise<{ ok: boolean }> {
  const { uid } = await requireUser()
  if (typeof enabled !== 'boolean' || !isReminderTime(time)) return { ok: false }
  const ok = await writeReminder(uid, { enabled, time })
  revalidatePath('/', 'layout')
  return { ok }
}

/** Registers this phone for notifications. `sub` comes from the browser, so it is checked before it's kept. */
export async function registerPhone(sub: unknown): Promise<{ ok: boolean }> {
  const { uid } = await requireUser()
  const parsed = parsePushSub(sub)
  return { ok: parsed ? await savePhone(uid, parsed) : false }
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
