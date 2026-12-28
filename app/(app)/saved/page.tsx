import type { Metadata } from 'next'
import Link from 'next/link'
import { BookmarkStar } from '@/components/BookmarkStar'
import { Card } from '@/components/ui/Card'
import { Icon } from '@/components/ui/Icon'
import { requireUser } from '@/lib/data'
import { explanationsFor } from '@/lib/explanations'
import { createAdminClient } from '@/lib/supabase/admin'
import { topicTitle } from '@/lib/topics'
import { CHOICES, isSubject, SUBJECT_LABEL, type Choice, type Subject } from '@/lib/types'
import { PassageBox } from '@/components/test/PassageBox'
import { gapNumber } from '@/lib/passage-order'
import { passageOf } from '@/lib/passages'
import { MathText } from '@/components/MathText'
import { QuestionImage } from '@/components/test/QuestionImage'

export const metadata: Metadata = { title: 'Saved' }
export const dynamic = 'force-dynamic'

/** Everything starred: notes pages to reread and questions to go over again before the exam. */
export default async function SavedPage() {
  const { supabase, uid } = await requireUser()
  const { data: rows } = await supabase.from('bookmarks').select('item, created_at').eq('user_id', uid).order('created_at', { ascending: false })
  const items = (rows ?? []).map((r) => r.item as string)
  const qIds = items.filter((i) => i.startsWith('q:')).map((i) => i.slice(2))
  const notes = items
    .filter((i) => i.startsWith('n:'))
    .map((i) => {
      const [subject, order] = i.slice(2).split('/')
      return isSubject(subject) ? { item: i, subject, order: Number(order), title: topicTitle(subject, Number(order)) ?? `Topic ${order}` } : null
    })
    .filter((n): n is { item: string; subject: Subject; order: number; title: string } => n !== null)

  const { data: qs } = qIds.length
    ? await createAdminClient().from('questions').select('id, subject, source, question, options, answer').in('id', qIds)
    : { data: [] }
  const byId = new Map((qs ?? []).map((q) => [q.id as string, q]))
  const explained = await explanationsFor(qIds)
  const questions = qIds.map((id) => byId.get(id)).filter(Boolean) as { id: string; subject: Subject; source: string; question: string; options: Record<Choice, string>; answer: Choice }[]

  return (
    <div className="mx-auto flex max-w-[680px] flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-h1">Saved</h1>
        <p className="text-body text-muted">Tap the star on a notes page or while reviewing a test to keep it here for revision.</p>
      </header>

      {items.length === 0 && (
        <Card className="flex flex-col items-start gap-3">
          <h2 className="text-h3">Nothing saved yet</h2>
          <p className="text-body text-muted">Look for the ☆ Save button on notes pages and on each question when you review a test.</p>
          <Link href="/study" className="text-label text-primary underline">
            Go to Study
          </Link>
        </Card>
      )}

      {notes.length > 0 && (
        <section className="flex flex-col gap-3" aria-labelledby="saved-notes">
          <h2 id="saved-notes" className="text-h3">
            Notes ({notes.length})
          </h2>
          <ul className="flex flex-col gap-2">
            {notes.map((n) => (
              <li key={n.item} className="flex items-center gap-2 rounded-md border border-border bg-surface pl-4">
                <Link href={`/study/${n.subject}/${n.order}`} className="flex min-h-14 min-w-0 flex-1 flex-col justify-center py-2">
                  <span className="text-caption text-muted">{SUBJECT_LABEL[n.subject]}</span>
                  <span className="text-body font-semibold">{n.title}</span>
                </Link>
                <BookmarkStar item={n.item} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {questions.length > 0 && (
        <section className="flex flex-col gap-3" aria-labelledby="saved-qs">
          <h2 id="saved-qs" className="text-h3">
            Questions ({questions.length})
          </h2>
          {questions.map((q) => (
            <article key={q.id} className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-caption text-muted">
                  {SUBJECT_LABEL[q.subject]} · {q.source}
                </span>
                <BookmarkStar item={`q:${q.id}`} />
              </div>
              {passageOf(q.id) && <PassageBox passage={passageOf(q.id)!} gap={gapNumber(q.question)} defaultOpen={false} />}
              <p className="whitespace-pre-line text-body"><MathText text={q.question} /></p>
              <QuestionImage id={q.id} />
              <ul className="flex flex-col gap-1">
                {CHOICES.map((c) => (
                  <li key={c} className={c === q.answer ? 'flex gap-2 rounded-sm bg-mint px-2 py-1 font-semibold text-ink' : 'flex gap-2 px-2 py-1 text-muted'}>
                    <span className="w-5 shrink-0">{c}.</span>
                    <span className="min-w-0"><MathText text={q.options[c]} /></span>
                    {c === q.answer && <Icon name="check" size={18} className="ml-auto shrink-0 text-primary" />}
                  </li>
                ))}
              </ul>
              {explained[q.id] && <p className="whitespace-pre-line text-small text-ink"><MathText text={explained[q.id].why} /></p>}
            </article>
          ))}
        </section>
      )}
    </div>
  )
}
