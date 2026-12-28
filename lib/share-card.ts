/** Where shared results send friends: Prep Room, the app anyone can sign up to (Rahmah's copy is personal). */
export const SHARE_HOST = 'exam-prep-room.vercel.app'

/** What goes on a shareable result card. Plain data so it can be drawn and tested without a browser. */
export interface ShareCardData {
  name: string
  /** "Biology", "JAMB mock", "English, Physics" */
  label: string
  correct: number
  total: number
  /** Score out of 400 for a full JAMB mock. */
  utme?: number | null
  /** Per-subject lines for a mixed test, already formatted. */
  parts?: { label: string; value: string }[]
  /** e.g. "28 December 2026" */
  date: string
}

export const pct = (d: Pick<ShareCardData, 'correct' | 'total'>) => (d.total ? Math.round((d.correct / d.total) * 100) : 0)

/** The message that goes with the picture, or on its own where pictures can't be shared. */
export function shareText(d: ShareCardData, appName: string, url: string): string {
  const score = d.utme != null ? `${d.utme}/400 in a JAMB mock` : `${pct(d)}% in ${d.label} (${d.correct}/${d.total})`
  return `I scored ${score} on ${appName}. Can you beat it? ${url}`
}

/** A file name like "prep-room-biology-82.png". */
export function shareFileName(d: ShareCardData, appName: string): string {
  const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return `${slug(appName)}-${slug(d.label)}-${d.utme ?? pct(d)}.png`
}
