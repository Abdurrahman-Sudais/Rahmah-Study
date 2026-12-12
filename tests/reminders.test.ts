import { describe, expect, it } from 'vitest'
import { formatReminderTime, isReminderDue, isReminderTime, nearestReminderTime, parsePushSub, REMINDER_TIMES, reminderMessage, type ReminderFacts } from '@/lib/reminders'
import { addDays } from '@/lib/streak'

const at = (h: number, m = 0) => h * 60 + m
const base: ReminderFacts = { enabled: true, time: '19:00', since: '2026-12-01', lastSentOn: null, lastPracticeDay: '2026-12-11', today: '2026-12-12', minuteOfDay: at(19) }

describe('when a reminder is due', () => {
  it('waits for the time, then allows up to an hour', () => {
    expect(isReminderDue({ ...base, minuteOfDay: at(18, 59) })).toBe(false)
    expect(isReminderDue(base)).toBe(true)
    expect(isReminderDue({ ...base, minuteOfDay: at(19, 59) })).toBe(true)
    expect(isReminderDue({ ...base, minuteOfDay: at(20) })).toBe(false)
  })
  it('stays quiet when off, already sent, or already practised today', () => {
    expect(isReminderDue({ ...base, enabled: false })).toBe(false)
    expect(isReminderDue({ ...base, lastSentOn: base.today })).toBe(false)
    expect(isReminderDue({ ...base, lastPracticeDay: base.today })).toBe(false)
  })
  it('eases off when they are away: every third day, then stops after two weeks', () => {
    const due = Array.from({ length: 25 }, (_, i) => i + 1).filter((n) => isReminderDue({ ...base, today: addDays('2026-12-11', n) }))
    expect(due).toEqual([1, 2, 3, 6, 9, 12])
  })
  it('starts again when the settings are changed, and works before a first test', () => {
    expect(isReminderDue({ ...base, lastPracticeDay: '2026-10-01', since: base.today })).toBe(true)
    expect(isReminderDue({ ...base, lastPracticeDay: null, since: base.today })).toBe(true)
  })
})

describe('reminder times', () => {
  it('covers 5:00 am to 10:55 pm, the last of which can still be sent the same day', () => {
    expect([REMINDER_TIMES[0], REMINDER_TIMES.at(-1)]).toEqual(['05:00', '22:55'])
    expect(['19:30', '00:00', '03:30', '23:00'].map(nearestReminderTime)).toEqual(['19:30', '05:00', '05:00', '22:55'])
    expect(['19:05', '19:15', '19:07', '23:00'].map(isReminderTime)).toEqual([true, true, false, false])
    expect(['05:00', '12:00', '19:30'].map(formatReminderTime)).toEqual(['5:00 am', '12:00 pm', '7:30 pm'])
  })
})

describe('reminder wording', () => {
  const facts = { name: 'Rahmah', today: '2026-12-12', streak: 0, jambDate: null, lastPracticeDay: null, weakest: null }
  const overDays = (f: object, n = 12) => Array.from({ length: n }, (_, i) => reminderMessage({ ...facts, ...f, today: addDays('2026-12-12', i) }))

  it('warns about a streak', () => {
    expect(reminderMessage({ ...facts, streak: 6 }).title).toBe('Your 6-day streak ends today')
    expect(reminderMessage({ ...facts, streak: 1 }).title).toContain('two days in a row')
  })
  it('counts down only in the last 30 days, and points at the weakest subject', () => {
    const weakest = { id: 'physics', label: 'Physics' }
    expect(reminderMessage({ ...facts, jambDate: '2026-12-24', weakest })).toEqual({ title: 'JAMB is in 12 days, Rahmah', body: 'Try some Physics today. It has your lowest average.', url: '/practice?subject=physics' })
    expect(reminderMessage({ ...facts, jambDate: '2026-12-13' }).title).toBe('JAMB is tomorrow, Rahmah')
    for (const jambDate of ['2027-04-15', '2026-12-12', '2026-12-01']) expect(reminderMessage({ ...facts, jambDate }).title).not.toContain('JAMB')
  })
  it('varies from day to day, with no dashes', () => {
    const all = [...overDays({}), ...overDays({ streak: 5 }), ...overDays({ lastPracticeDay: '2026-12-01' })]
    expect(new Set(overDays({}).map((m) => m.title)).size).toBeGreaterThan(2)
    for (const m of all) expect(m.title + m.body).not.toMatch(/[–—]|undefined|null/)
  })
})

describe('phone registrations', () => {
  const keys = { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) }
  it('accepts real push services and refuses any other address', () => {
    expect(parsePushSub({ endpoint: 'https://fcm.googleapis.com/fcm/send/abc', expirationTime: null, keys })).toEqual({ endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys })
    for (const endpoint of ['http://fcm.googleapis.com/x', 'https://evil.com/x', 'https://fcm.googleapis.com.evil.com/x', 'https://fcm.googleapis.com@127.0.0.1/', 'https://localhost/x', 'nope']) {
      expect(parsePushSub({ endpoint, keys })).toBeNull()
    }
    expect(parsePushSub(null)).toBeNull()
    expect(parsePushSub({ endpoint: 'https://fcm.googleapis.com/x' })).toBeNull()
  })
})
