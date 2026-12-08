export type DayPart = 'morning' | 'afternoon' | 'evening' | 'night'

export function dayPart(hour: number): DayPart {
  if (hour >= 5 && hour < 12) return 'morning'
  if (hour >= 12 && hour < 17) return 'afternoon'
  if (hour >= 17 && hour < 22) return 'evening'
  return 'night'
}

export function greeting(hour: number, name = 'Rahmah'): { title: string; sub: string } {
  switch (dayPart(hour)) {
    case 'morning':
      return { title: `Good morning, ${name}\u00a0🌹`, sub: 'A fresh mind is a sharp mind. A few questions before the day gets busy?' }
    case 'afternoon':
      return { title: `Good afternoon, ${name}\u00a0🌹`, sub: 'Keep the momentum going. One short test makes a difference.' }
    case 'evening':
      return { title: `Good evening, ${name}\u00a0🌹`, sub: 'Small steps every evening add up. Ready for a few questions?' }
    default:
      return { title: `Studying late, ${name}?\u00a0🌙`, sub: 'Proud of you. Keep it short tonight, then rest well.' }
  }
}

export type ScoreBand = 'excellent' | 'good' | 'fair' | 'low' | 'start'

export function scoreBand(percent: number): ScoreBand {
  if (percent >= 85) return 'excellent'
  if (percent >= 70) return 'good'
  if (percent >= 50) return 'fair'
  if (percent >= 30) return 'low'
  return 'start'
}

export function resultMessage(percent: number, name = 'Rahmah'): { title: string; sub: string } {
  switch (scoreBand(percent)) {
    case 'excellent':
      return { title: `Brilliant, ${name}!`, sub: 'That’s exam-ready work. Keep this standard and the cut-off is yours.' }
    case 'good':
      return { title: `Well done, ${name}!`, sub: 'Strong score. Review the few you missed and they’ll stick.' }
    case 'fair':
      return { title: `Good effort, ${name}`, sub: 'You’re over halfway. Go through the wrong ones — that’s where the marks are.' }
    case 'low':
      return { title: `Keep pushing, ${name}`, sub: 'Every wrong answer you review now is one you’ll get right in the exam.' }
    default:
      return { title: `Every expert started here, ${name}`, sub: 'Don’t be discouraged. Review these answers, then try a shorter test.' }
  }
}

/** Whole days from today until the exam date (both 'YYYY-MM-DD'); negative once it has passed. */
export function daysUntil(examKey: string, todayKey: string): number {
  return Math.round((Date.parse(examKey + 'T00:00:00Z') - Date.parse(todayKey + 'T00:00:00Z')) / 86_400_000)
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h) return `${h}h ${m}m`
  return `${m}m ${String(sec).padStart(2, '0')}s`
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(sec).padStart(2, '0')
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}
