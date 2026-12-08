import { describe, expect, it } from 'vitest'
import { addDays, dateKey, lastSevenDays, monthCalendar, streakFromDays, visibleStreak } from '@/lib/streak'

describe('dateKey (Nigeria time)', () => {
  it('uses WAT, so 23:30 UTC is already the next day in Lagos', () => {
    expect(dateKey(new Date('2026-12-08T23:30:00Z'))).toBe('2026-12-09')
    expect(dateKey(new Date('2026-12-08T22:59:00Z'))).toBe('2026-12-08')
  })
  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28')
  })
})

describe('streakFromDays', () => {
  const today = '2026-12-08'
  it('counts consecutive days ending today', () => {
    expect(streakFromDays(['2026-12-06', '2026-12-07', '2026-12-08'], today)).toEqual({ current: 3, best: 3 })
  })
  it('keeps the streak alive if she practised yesterday but not yet today', () => {
    expect(streakFromDays(['2026-12-06', '2026-12-07'], today).current).toBe(2)
  })
  it('breaks after a whole missed day', () => {
    expect(streakFromDays(['2026-12-05', '2026-12-06'], today).current).toBe(0)
  })
  it('counts several tests on one day once', () => {
    expect(streakFromDays(['2026-12-08', '2026-12-08', '2026-12-07'], today)).toEqual({ current: 2, best: 2 })
  })
  it('tracks the best run separately from the current one', () => {
    const days = ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04', '2026-12-07', '2026-12-08']
    expect(streakFromDays(days, today)).toEqual({ current: 2, best: 4 })
  })
  it('handles runs that cross a month end', () => {
    expect(streakFromDays(['2026-11-29', '2026-11-30', '2026-12-01'], '2026-12-01').current).toBe(3)
  })
  it('is zero with no history', () => {
    expect(streakFromDays([], today)).toEqual({ current: 0, best: 0 })
  })
})

describe('visibleStreak', () => {
  it('shows the stored streak on the day and the day after', () => {
    expect(visibleStreak({ current: 6, best: 9, lastDay: '2026-12-08' }, '2026-12-08')).toEqual({ current: 6, practisedToday: true })
    expect(visibleStreak({ current: 6, best: 9, lastDay: '2026-12-07' }, '2026-12-08')).toEqual({ current: 6, practisedToday: false })
  })
  it('drops to zero once a day is missed', () => {
    expect(visibleStreak({ current: 6, best: 9, lastDay: '2026-12-06' }, '2026-12-08').current).toBe(0)
    expect(visibleStreak({ current: 0, best: 0, lastDay: null }, '2026-12-08').current).toBe(0)
  })
})

describe('calendar helpers', () => {
  it('builds Monday-first weeks for December 2026 (1st is a Tuesday)', () => {
    const weeks = monthCalendar('2026-12-01', ['2026-12-03'], '2026-12-08')
    expect(weeks[0][0]).toMatchObject({ key: '2026-11-30', inMonth: false })
    expect(weeks[0][1]).toMatchObject({ key: '2026-12-01', day: 1, inMonth: true })
    const flat = weeks.flat()
    expect(flat.find((d) => d.key === '2026-12-03')?.practised).toBe(true)
    expect(flat.find((d) => d.key === '2026-12-08')?.isToday).toBe(true)
    expect(flat.find((d) => d.key === '2026-12-09')?.isFuture).toBe(true)
    expect(flat.filter((d) => d.inMonth)).toHaveLength(31)
    expect(weeks.every((w) => w.length === 7)).toBe(true)
  })
  it('lists the last 7 days ending today with weekday letters', () => {
    const w = lastSevenDays(['2026-12-08'], '2026-12-08')
    expect(w).toHaveLength(7)
    expect(w[6]).toMatchObject({ key: '2026-12-08', label: 'T', isToday: true, practised: true })
    expect(w[0].key).toBe('2026-12-02')
  })
})
