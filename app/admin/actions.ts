'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/admin-data'
import { createAdminClient } from '@/lib/supabase/admin'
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

export async function adminSignOut() {
  await (await createClient()).auth.signOut()
  redirect('/login')
}
