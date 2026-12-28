import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ReviewRunner, type ReviewItem } from '@/components/test/ReviewRunner'
import { requireUser } from '@/lib/data'
import { explanationsFor } from '@/lib/explanations'
import { passageOf } from '@/lib/passages'
import { createAdminClient } from '@/lib/supabase/admin'
import { attemptLabel, type Choice, type Subject, type TestSubject } from '@/lib/types'

export const metadata: Metadata = { title: 'Review answers' }

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { supabase } = await requireUser()
  // Both reads run as Rahmah, so RLS guarantees this attempt is hers.
  const [{ data: attempt }, { data: answers }] = await Promise.all([
    supabase.from('attempts').select('id, subject, by_subject, total, correct, created_at').eq('id', id).maybeSingle(),
    supabase.from('attempt_answers').select('question_id, position, chosen, is_correct').eq('attempt_id', id).order('position'),
  ])
  if (!attempt || !answers?.length) notFound()

  // The test is submitted, so it's now fine to send the answer key for these questions.
  const { data: qs } = await createAdminClient()
    .from('questions')
    .select('id, subject, source, question, options, answer')
    .in('id', answers.map((a) => a.question_id))
  const byId = new Map((qs ?? []).map((q) => [q.id as string, q]))
  const explained = await explanationsFor(byId.keys())
  const items: ReviewItem[] = answers
    .map((a): ReviewItem | null => {
      const q = byId.get(a.question_id)
      if (!q) return null
      return {
        id: q.id as string,
        subject: q.subject as Subject,
        source: q.source as string,
        question: q.question as string,
        options: q.options as Record<Choice, string>,
        answer: q.answer as Choice,
        chosen: (a.chosen as Choice | null) ?? null,
        explanation: explained[q.id as string],
        passage: passageOf(q.id as string),
      }
    })
    .filter((x): x is ReviewItem => x !== null)

  const when = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', day: 'numeric', month: 'short' }).format(new Date(attempt.created_at))
  return <ReviewRunner attemptId={attempt.id} label={attemptLabel({ subject: attempt.subject as TestSubject, by_subject: attempt.by_subject })} items={items} correct={attempt.correct} when={when} />
}
