'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/admin-data'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendToUser, writeReminder } from '@/lib/push'
import { isReminderTime } from '@/lib/reminders'
import { createClient } from '@/lib/supabase/server'

/** Lets the admin fix a student's display name (e.g. a second student whose profile still says "Rahmah"). */
export async function renameStudent(form: FormData) {
  await requireAdmin()
  const id = String(form.get('id') ?? '')
  const name = String(form.get('name') ?? '').trim()
  if (!/^[0-9a-f-]{36}$/i.test(id) || name.length < 1 || name.length > 40) return
  await createAdminClient().from('profile').update({ display_name: name, updated_at: new Date().toISOString() }).eq('user_id', id)
  revalidatePath('/admin', 'layout')
}

const isUserId = (x: unknown): x is string => typeof x === 'string' && /^[0-9a-f-]{36}$/i.test(x)

/** Sets a student's reminder for them. Last change wins: the student can still change it in their own Settings. */
export async function setStudentReminder(id: string, enabled: boolean, time: string): Promise<{ ok: boolean }> {
  await requireAdmin()
  if (!isUserId(id) || typeof enabled !== 'boolean' || !isReminderTime(time)) return { ok: false }
  const ok = await writeReminder(id, { enabled, time })
  revalidatePath('/admin', 'layout')
  return { ok }
}

/** Sends a message right now, to check that a student's phone is receiving. Doesn't use up the day's reminder. */
export async function sendTestReminder(id: string): Promise<{ sent: number }> {
  await requireAdmin()
  if (!isUserId(id)) return { sent: 0 }
  try {
    return { sent: await sendToUser(id, { title: 'Study reminders are working', body: 'You’ll get a nudge like this on days you haven’t practised.', url: '/practice' }) }
  } catch (e) {
    console.error('Test reminder failed', (e as Error).message)
    return { sent: 0 }
  }
}

export async function adminSignOut() {
  await (await createClient()).auth.signOut()
  redirect('/login')
}
