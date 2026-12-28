'use server'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { requireUser } from '@/lib/data'
import { createAdminClient } from '@/lib/supabase/admin'
import { savePhone, writeReminder } from '@/lib/push'
import { cleanName } from '@/lib/names'
import { isReminderTime, parsePushSub } from '@/lib/reminders'
import { pickedSubjects } from '@/lib/types'
import { forgetPlayers } from '@/lib/compete-data'
import { parseTarget } from '@/lib/target'
import { isPalette, PALETTE_COOKIE, type PaletteId } from '@/lib/palette'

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

/** The subjects shown on Home. Students can't write this column themselves, so the server saves it for their own row. */
export async function saveSubjects(_: unknown, form: FormData): Promise<{ ok: boolean; message: string }> {
  const subjects = pickedSubjects(form)
  if (!subjects.length) return { ok: false, message: 'Please pick at least one subject.' }
  const { uid } = await requireUser()
  const { error } = await createAdminClient().from('profile').update({ subjects, updated_at: new Date().toISOString() }).eq('user_id', uid)
  if (error) return { ok: false, message: 'Couldn’t save. Check your connection and try again.' }
  revalidatePath('/', 'layout')
  forgetPlayers() // challenge pickers and profiles show the new subjects straight away
  redirect('/')
}

/** Her UTME target score and course. Saved by the server, like subjects, so students can't set odd values. */
export async function saveTarget(_: unknown, form: FormData): Promise<{ ok: boolean; message: string }> {
  const score = parseTarget(String(form.get('target_score') ?? ''))
  if (score === undefined) return { ok: false, message: 'Type a score from 100 to 400.' }
  const course = String(form.get('target_course') ?? '').trim().replace(/\s+/g, ' ').slice(0, 60) || null
  const { uid } = await requireUser()
  const { error } = await createAdminClient()
    .from('profile')
    .update({ target_score: score, target_course: score === null ? null : course, updated_at: new Date().toISOString() })
    .eq('user_id', uid)
  if (error) {
    // PGRST204 / 42703: the target columns aren't in the database yet (migration 0014 not run).
    const missing = error.code === 'PGRST204' || error.code === '42703'
    return { ok: false, message: missing ? 'Targets aren’t switched on yet. The app’s database needs a quick update first.' : 'Couldn’t save. Check your connection and try again.' }
  }
  revalidatePath('/', 'layout')
  return { ok: true, message: score === null ? 'Target cleared.' : `Saved. Aiming for ${score}.` }
}

export async function setDarkMode(on: boolean) {
  const { supabase, uid } = await requireUser()
  await supabase.from('profile').update({ dark_mode: on, updated_at: new Date().toISOString() }).eq('user_id', uid)
  ;(await cookies()).set({ ...THEME_COOKIE, value: on ? 'dark' : 'light' })
}

/** The colour theme, kept on this phone (like dark mode's cookie) so pages render in it straight away. */
export async function setPalette(id: PaletteId) {
  await requireUser()
  if (!isPalette(id)) return
  ;(await cookies()).set({ ...THEME_COOKIE, name: PALETTE_COOKIE, value: id })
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

const AVATARS = 'avatars'
const MAX_AVATAR = 512 * 1024

async function clearAvatars(uid: string) {
  const store = createAdminClient().storage.from(AVATARS)
  const { data } = await store.list(uid)
  if (data?.length) await store.remove(data.map((f) => `${uid}/${f.name}`))
}

/** Saves a profile picture. The phone has already shrunk it to a small square JPEG. */
export async function saveAvatar(form: FormData): Promise<{ ok: boolean; message: string }> {
  const file = form.get('photo')
  if (!(file instanceof Blob) || file.type !== 'image/jpeg' || file.size === 0 || file.size > MAX_AVATAR) {
    return { ok: false, message: 'That photo couldn’t be used. Try another one.' }
  }
  const { uid } = await requireUser()
  const admin = createAdminClient()
  await clearAvatars(uid)
  const path = `${uid}/${Date.now()}.jpg`
  const { error } = await admin.storage.from(AVATARS).upload(path, file, { contentType: 'image/jpeg', upsert: false })
  if (error) return { ok: false, message: 'Couldn’t upload. Check your connection and try again.' }
  const url = admin.storage.from(AVATARS).getPublicUrl(path).data.publicUrl
  const { error: e2 } = await admin.from('profile').update({ avatar_url: url, updated_at: new Date().toISOString() }).eq('user_id', uid)
  if (e2) return { ok: false, message: 'Couldn’t save. Check your connection and try again.' }
  revalidatePath('/', 'layout')
  return { ok: true, message: 'Photo updated.' }
}

export async function removeAvatar(): Promise<{ ok: boolean; message: string }> {
  const { uid } = await requireUser()
  await clearAvatars(uid)
  const { error } = await createAdminClient().from('profile').update({ avatar_url: null, updated_at: new Date().toISOString() }).eq('user_id', uid)
  if (error) return { ok: false, message: 'Couldn’t remove it. Check your connection and try again.' }
  revalidatePath('/', 'layout')
  return { ok: true, message: 'Photo removed.' }
}
