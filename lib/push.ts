import 'server-only'
import { sendNotification } from 'web-push'
import { createAdminClient } from '@/lib/supabase/admin'
import { publicEnv, serverEnv } from '@/lib/env'
import { subjectAverages, weakestSubject, type AdminAttempt } from '@/lib/admin-stats'
import { DEFAULT_REMINDER, isReminderDue, isReminderTime, reminderMessage, type PushSub, type ReminderMessage, type ReminderSettings } from '@/lib/reminders'
import { dateKey, STUDY_TZ, visibleStreak } from '@/lib/streak'
import { isSubject, SUBJECT_LABEL } from '@/lib/types'

/** A student's reminder, or null when reminders aren't set up yet (no keys, or migration 0005 hasn't been run). */
export async function getReminder(uid: string): Promise<(ReminderSettings & { phones: number; saved: boolean }) | null> {
  if (!publicEnv.vapidPublicKey()) return null
  const db = createAdminClient()
  const [r, p] = await Promise.all([
    db.from('reminders').select('enabled, remind_at').eq('user_id', uid).maybeSingle(),
    db.from('push_subscriptions').select('endpoint', { count: 'exact' }).eq('user_id', uid),
  ])
  if (r.error || p.error) return null
  return {
    enabled: r.data?.enabled ?? DEFAULT_REMINDER.enabled,
    time: r.data?.remind_at ?? DEFAULT_REMINDER.time,
    phones: p.count ?? 0,
    saved: Boolean(r.data),
  }
}

/** Callers must check who is asking first: the student themselves, or an admin. */
export async function writeReminder(uid: string, s: ReminderSettings): Promise<boolean> {
  if (!isReminderTime(s.time)) return false
  const now = new Date()
  const { error } = await createAdminClient()
    .from('reminders')
    .upsert({ user_id: uid, enabled: s.enabled, remind_at: s.time, since: dateKey(now), updated_at: now.toISOString() })
  return !error
}

export async function savePhone(uid: string, sub: PushSub): Promise<boolean> {
  const { error } = await createAdminClient()
    .from('push_subscriptions')
    .upsert({ endpoint: sub.endpoint, user_id: uid, p256dh: sub.keys.p256dh, auth: sub.keys.auth })
  return !error
}

/** Sends to every phone the student has turned on. Returns how many accepted it. Dead phones are forgotten. */
export async function sendToUser(uid: string, message: ReminderMessage): Promise<number> {
  const db = createAdminClient()
  const { data, error } = await db.from('push_subscriptions').select('endpoint, p256dh, auth').eq('user_id', uid)
  if (error) throw error
  const vapidDetails = { subject: serverEnv.vapidSubject(), publicKey: publicEnv.vapidPublicKey()!, privateKey: serverEnv.vapidPrivateKey() }
  const sent = await Promise.all(
    (data ?? []).map(async (s) => {
      try {
        // TTL: a phone that is off gets it if it comes back within 4 hours, not the next morning.
        await sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(message), {
          vapidDetails,
          TTL: 4 * 3600,
          urgency: 'high',
          timeout: 8000,
        })
        return true
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode
        // 404/410: notifications were turned off or the app was removed on that phone.
        if (status === 404 || status === 410) await db.from('push_subscriptions').delete().eq('endpoint', s.endpoint)
        else console.error('Reminder not delivered', status ?? (e as Error).message)
        return false
      }
    }),
  )
  return sent.filter(Boolean).length
}

/** Called every 15 minutes: sends today's reminder to everyone who is due one. */
export async function runReminders(now = new Date()): Promise<{ due: number; sent: number }> {
  const db = createAdminClient()
  const { data: rows, error } = await db.from('reminders').select('user_id, enabled, remind_at, since, last_sent_on').eq('enabled', true)
  if (error) throw error
  if (!rows?.length) return { due: 0, sent: 0 }
  const ids = rows.map((r) => r.user_id as string)
  const { data: profiles, error: pErr } = await db
    .from('profile')
    .select('user_id, display_name, jamb_date, streak_current, streak_best, last_practice_date')
    .in('user_id', ids)
  if (pErr) throw pErr

  const today = dateKey(now)
  const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: STUDY_TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now).split(':').map(Number)
  const due = rows.flatMap((r) => {
    const p = profiles?.find((x) => x.user_id === r.user_id)
    const ok =
      p &&
      isReminderDue({ enabled: r.enabled, time: r.remind_at, since: r.since, lastSentOn: r.last_sent_on, lastPracticeDay: p.last_practice_date, today, minuteOfDay: h * 60 + m })
    return ok ? [{ r, p }] : []
  })

  let sent = 0
  for (const { r, p } of due) {
    // Claim the day first, so two checks running at once can't both send.
    const { data: claimed } = await db
      .from('reminders')
      .update({ last_sent_on: today })
      .eq('user_id', r.user_id)
      .or(`last_sent_on.is.null,last_sent_on.lt.${today}`)
      .select('user_id')
    if (!claimed?.length) continue
    let delivered = 0
    try {
      const { data: attempts } = await db
        .from('attempts')
        .select('id, user_id, subject, total, correct, duration_s, time_limit_s, by_subject, started_at, created_at')
        .eq('user_id', r.user_id)
        .order('created_at', { ascending: false })
        .limit(50)
      const averages = subjectAverages((attempts ?? []) as AdminAttempt[])
      const weak = averages.length > 1 ? weakestSubject(averages) : null // "lowest" means nothing with one subject
      delivered = await sendToUser(
        r.user_id,
        reminderMessage({
          name: p.display_name,
          today,
          streak: visibleStreak({ current: p.streak_current, best: p.streak_best, lastDay: p.last_practice_date }, today).current,
          jambDate: p.jamb_date,
          lastPracticeDay: p.last_practice_date,
          weakest: isSubject(weak) ? { id: weak, label: SUBJECT_LABEL[weak] } : null,
        }),
      )
    } catch (e) {
      console.error('Reminder failed', (e as Error).message)
    }
    if (delivered) sent++
    // Nothing got through: release the day, so the next check (within the hour) tries again.
    else await db.from('reminders').update({ last_sent_on: r.last_sent_on }).eq('user_id', r.user_id)
  }
  return { due: due.length, sent }
}
