import { describe, expect, it } from 'vitest'
import { formatStudyTime, minutesByDay, relativeDay, studentStats, testLabel, subjectLabel, type AdminAttempt } from '@/lib/admin-stats'

const TODAY = '2026-12-09'
let n = 0
function attempt(day: string, time: string, correct: number, total: number, minutes: number, extra: Partial<AdminAttempt> = {}): AdminAttempt {
  // Times are Nigeria time (UTC+1).
  const iso = new Date(`${day}T${time}:00+01:00`).toISOString()
  return { id: `a${++n}`, user_id: 'u1', subject: 'biology', total, correct, duration_s: minutes * 60, time_limit_s: 1800, by_subject: { biology: { total, correct } }, started_at: iso, created_at: iso, ...extra }
}

describe('minutesByDay', () => {
  it('fills every day with zeros and sums minutes and tests per Nigeria day', () => {
    const rows = minutesByDay([attempt('2026-12-09', '08:00', 10, 20, 12), attempt('2026-12-09', '20:00', 15, 20, 18), attempt('2026-12-07', '10:00', 5, 20, 9)], TODAY, 4)
    expect(rows).toEqual([
      { day: '2026-12-06', minutes: 0, tests: 0 },
      { day: '2026-12-07', minutes: 9, tests: 1 },
      { day: '2026-12-08', minutes: 0, tests: 0 },
      { day: '2026-12-09', minutes: 30, tests: 2 },
    ])
  })

  it('counts a late-night test for the Nigeria day, not the UTC day', () => {
    // 00:30 on 9 Dec in Lagos is 23:30 on 8 Dec in UTC.
    const rows = minutesByDay([attempt('2026-12-09', '00:30', 1, 1, 5)], TODAY, 2)
    expect(rows.at(-1)).toEqual({ day: '2026-12-09', minutes: 5, tests: 1 })
  })

  it('ignores tests outside the window', () => {
    expect(minutesByDay([attempt('2026-11-01', '10:00', 1, 1, 5)], TODAY, 7).every((d) => d.tests === 0)).toBe(true)
  })
})

describe('studentStats', () => {
  it('is empty-safe', () => {
    const s = studentStats([], TODAY)
    expect(s.tests).toBe(0)
    expect(s.totalSeconds).toBe(0)
    expect(s.averagePercent).toBeNull()
    expect(s.bestPercent).toBeNull()
    expect(s.lastActive).toBeNull()
    expect(s.streak).toEqual({ current: 0, best: 0 })
    expect(s.daily).toHaveLength(14)
  })

  it('totals time, weights the average by questions, and finds best/last', () => {
    const a = [
      attempt('2026-12-01', '10:00', 10, 20, 20), // 50%, outside the 7-day week
      attempt('2026-12-08', '10:00', 36, 40, 30), // 90%
      attempt('2026-12-09', '10:00', 7, 20, 10), // 35%, latest
    ]
    const s = studentStats(a, TODAY)
    expect(s.tests).toBe(3)
    expect(s.totalSeconds).toBe(60 * 60)
    expect(s.weekSeconds).toBe(40 * 60)
    expect(s.weekTests).toBe(2)
    expect(s.averagePercent).toBe(66) // 53/80 = 66.25
    expect(s.bestPercent).toBe(90)
    expect(s.lastPercent).toBe(35)
    expect(s.lastActive).toBe(a[2].created_at)
    expect(s.daysActive).toBe(3)
    expect(s.streak).toEqual({ current: 2, best: 2 })
    expect(s.trend.map((t) => t.percent)).toEqual([50, 90, 35])
  })

  it('averages per subject across single-subject tests and UTME mixes, and names the weakest', () => {
    const s = studentStats(
      [
        attempt('2026-12-09', '09:00', 15, 20, 10),
        attempt('2026-12-09', '11:00', 16, 40, 30, {
          subject: 'mix',
          by_subject: { biology: { total: 10, correct: 9 }, physics: { total: 10, correct: 2 }, chemistry: { total: 10, correct: 3 }, english: { total: 10, correct: 4 } },
        }),
      ],
      TODAY,
    )
    expect(s.subjects.find((x) => x.subject === 'biology')).toEqual({ subject: 'biology', percent: 80, answered: 30 })
    expect(s.weakest).toBe('physics') // 20%
  })

  it('never counts negative durations', () => {
    expect(studentStats([attempt('2026-12-09', '09:00', 1, 1, -5)], TODAY).totalSeconds).toBe(0)
  })
})

describe('subjects across both apps', () => {
  it('labels any subject in the shared database, including ones this app lacks', () => {
    expect(subjectLabel('mathematics')).toBe('Mathematics')
    expect(subjectLabel('computer_studies')).toBe('Computer Studies')
    expect(subjectLabel('further_maths')).toBe('Further maths') // unknown: readable, no crash
  })

  it('names a test by its subjects', () => {
    expect(testLabel({ subject: 'mathematics' })).toBe('Mathematics')
    expect(testLabel({ subject: 'mix', by_subject: { english: {}, biology: {}, physics: {}, chemistry: {} } })).toBe('UTME mix')
    expect(testLabel({ subject: 'mix', by_subject: { physics: {}, mathematics: {} } })).toBe('Mathematics & Physics')
    expect(testLabel({ subject: 'mix', by_subject: null })).toBe('UTME mix')
  })

  it('averages Mathematics and counts single-subject tests saved without a breakdown', () => {
    const s = studentStats([attempt('2026-12-09', '09:00', 12, 20, 10, { subject: 'mathematics', by_subject: {} })], TODAY)
    expect(s.subjects).toEqual([{ subject: 'mathematics', percent: 60, answered: 20 }])
  })
})

describe('formatting', () => {
  it('formats study time', () => {
    expect(formatStudyTime(0)).toBe('0m')
    expect(formatStudyTime(59)).toBe('0m')
    expect(formatStudyTime(45 * 60)).toBe('45m')
    expect(formatStudyTime(2 * 3600 + 5 * 60 + 30)).toBe('2h 05m')
  })

  it('describes the last active day relative to today', () => {
    expect(relativeDay(null, TODAY)).toBe('Never')
    expect(relativeDay(new Date('2026-12-09T08:00:00+01:00').toISOString(), TODAY)).toBe('Today')
    expect(relativeDay(new Date('2026-12-08T08:00:00+01:00').toISOString(), TODAY)).toBe('Yesterday')
    expect(relativeDay(new Date('2026-12-05T08:00:00+01:00').toISOString(), TODAY)).toBe('4 days ago')
    expect(relativeDay(new Date('2026-11-20T08:00:00+01:00').toISOString(), TODAY)).toBe('20 Nov')
  })
})
