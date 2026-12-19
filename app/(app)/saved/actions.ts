'use server'
import { revalidatePath } from 'next/cache'
import { requireUser } from '@/lib/data'
import { isBookmarkItem } from '@/lib/bookmarks'

/** Which of these items has this student saved? */
export async function savedOf(items: string[]): Promise<string[]> {
  const list = items.filter(isBookmarkItem).slice(0, 300)
  if (!list.length) return []
  const { supabase, uid } = await requireUser()
  const { data } = await supabase.from('bookmarks').select('item').eq('user_id', uid).in('item', list)
  return (data ?? []).map((r) => r.item as string)
}

export async function setSaved(item: string, on: boolean): Promise<{ ok: boolean }> {
  if (!isBookmarkItem(item)) return { ok: false }
  const { supabase, uid } = await requireUser()
  const { error } = on
    ? await supabase.from('bookmarks').upsert({ user_id: uid, item }, { onConflict: 'user_id,item', ignoreDuplicates: true })
    : await supabase.from('bookmarks').delete().eq('user_id', uid).eq('item', item)
  revalidatePath('/saved')
  return { ok: !error }
}
