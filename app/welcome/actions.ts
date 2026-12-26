'use server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { requireUser } from '@/lib/data'
import { cleanName } from '@/lib/names'
import { createAdminClient } from '@/lib/supabase/admin'
import { pickedSubjects } from '@/lib/types'

/** Saves what they filled in (anything left blank stays as it was) and never shows the welcome screen again. */
export async function finishWelcome(_: unknown, form: FormData): Promise<{ message: string }> {
  const { uid } = await requireUser()
  const skip = form.get('skip') === '1'
  const update: Record<string, unknown> = { onboarded: true, updated_at: new Date().toISOString() }
  if (!skip) {
    const name = cleanName(String(form.get('display_name') ?? ''))
    if (!name) return { message: 'Please type your name, or tap Skip for now.' }
    update.display_name = name
    const date = String(form.get('jamb_date') ?? '')
    if (date) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return { message: 'Please pick a valid exam date.' }
      update.jamb_date = date
    }
    const subjects = pickedSubjects(form)
    if (!subjects.length) return { message: 'Please pick at least one subject, or tap Skip for now.' }
    update.subjects = subjects
  }
  // Students may only change a few profile columns themselves, so the server saves this, for their own row only.
  const { error } = await createAdminClient().from('profile').update(update).eq('user_id', uid)
  if (error) return { message: 'Couldn’t save. Check your connection and try again.' }
  revalidatePath('/', 'layout')
  redirect('/')
}
