import { createHash, timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import { runReminders } from '@/lib/push'
import { runWeeklyReport } from '@/lib/weekly-report'
import { publicEnv } from '@/lib/env'

export const dynamic = 'force-dynamic'

const hash = (s: string) => createHash('sha256').update(s).digest()

/** Called by the Supabase schedule (supabase/reminders-schedule.sql), never by the browser. */
export async function POST(req: Request) {
  const secret = process.env.REMINDER_SECRET
  if (!secret || !publicEnv.vapidPublicKey()) return NextResponse.json({ error: 'Reminders are not set up.' }, { status: 503 })
  if (!timingSafeEqual(hash(req.headers.get('authorization') ?? ''), hash(`Bearer ${secret}`))) {
    return NextResponse.json({ error: 'Not allowed.' }, { status: 401 })
  }
  try {
    const reminders = await runReminders()
    // The Sunday-evening report to parents rides on the same schedule; its failure must not hide the reminders' result.
    const report = await runWeeklyReport().catch((e) => (console.error('Weekly report failed', e), null))
    return NextResponse.json({ ...reminders, report })
  } catch (e) {
    console.error('Reminder run failed', e)
    return NextResponse.json({ error: 'Could not send reminders.' }, { status: 500 })
  }
}
