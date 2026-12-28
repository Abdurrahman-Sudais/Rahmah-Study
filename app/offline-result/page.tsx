'use client'
import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { NavBar } from '@/components/NavBar'
import { TabBar } from '@/components/TabBar'
import { Icon } from '@/components/ui/Icon'
import { ResultsView } from '@/components/views/ResultsView'
import { ReviewRunner, type ReviewItem } from '@/components/test/ReviewRunner'
import { getResult, loadBank, resultAsAttempt, syncResults, type Bank, type LocalResult } from '@/lib/offline'
import { subjectsLabel } from '@/lib/types'

/**
 * Results (and review) for a test taken offline, read from this phone. Works with no internet, because it
 * never asks the server. Once the result has synced it links to the saved copy too.
 */
export default function OfflineResultPage() {
  return (
    <Suspense fallback={null}>
      <OfflineResult />
    </Suspense>
  )
}

function OfflineResult() {
  const params = useSearchParams()
  const id = params.get('id') ?? ''
  const review = params.get('review') === '1'
  const [r, setR] = useState<LocalResult | null | undefined>(undefined)
  // The saved bank (questions, answers, explanations), read from IndexedDB when the review is opened.
  const [bank, setBank] = useState<Bank | null | undefined>(undefined)
  useEffect(() => {
    if (review) loadBank().then(setBank)
  }, [review])

  useEffect(() => {
    setR(getResult(id))
    // Try to save it now; refresh the banner if it went through.
    syncResults().then(() => setR(getResult(id)))
    const again = () => syncResults().then(() => setR(getResult(id)))
    window.addEventListener('online', again)
    return () => window.removeEventListener('online', again)
  }, [id])

  if (r === undefined) return null
  if (r === null)
    return (
      <main id="main" className="mx-auto flex min-h-[60dvh] max-w-[420px] flex-col items-center justify-center gap-3 px-6 text-center">
        <h1 className="text-h2">Result not found</h1>
        <p className="text-body text-muted">This test result isn’t saved on this phone.</p>
        <Link href="/progress" className="inline-flex min-h-11 items-center px-3 text-label text-primary underline">
          See your progress
        </Link>
      </main>
    )

  const self = `/offline-result?id=${encodeURIComponent(r.localId)}`
  if (review) {
    if (bank === undefined) return null
    const byId = new Map((bank?.questions ?? []).map((q) => [q.id, q]))
    const items: ReviewItem[] = r.ids.flatMap((qid) => {
      const q = byId.get(qid)
      return q ? [{ id: q.id, subject: q.subject, source: q.source, question: q.question, options: q.options, answer: q.answer, chosen: r.answers[qid] ?? null, explanation: q.explanation, passage: q.passage }] : []
    })
    const when = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Lagos', day: 'numeric', month: 'short' }).format(new Date(r.createdAt))
    return <ReviewRunner attemptId={r.localId} label={subjectsLabel(r.subjects)} items={items} correct={r.correct} when={when} backHref={self} />
  }

  return (
    <>
      <NavBar name={r.name ?? ' '} />
      <main id="main" className="mx-auto flex w-full max-w-[1040px] flex-col gap-5 px-4 pb-28 pt-6 md:px-10 md:pb-16 md:pt-10">
        <SyncBanner r={r} />
        <ResultsView a={resultAsAttempt(r)} name={r.name ?? 'there'} personalBest={false} reviewHref={`${self}&review=1`} />
      </main>
      <TabBar />
    </>
  )
}

function SyncBanner({ r }: { r: LocalResult }) {
  if (r.attemptId)
    return (
      <p role="status" className="mx-auto flex w-full max-w-[640px] items-center gap-2 rounded-md bg-mint px-4 py-3 text-body text-ink">
        <Icon name="check" size={18} className="shrink-0 text-primary" /> Saved to your progress.
      </p>
    )
  if (r.syncError)
    return (
      <p role="alert" className="mx-auto w-full max-w-[640px] rounded-md border border-rose bg-rose-tint px-4 py-3 text-body text-ink">
        This test couldn’t be added to your progress ({r.syncError}). Your result is still here on this phone.
      </p>
    )
  return (
    <p role="status" className="mx-auto flex w-full max-w-[640px] items-start gap-2 rounded-md border border-border bg-surface px-4 py-3 text-body text-ink">
      <Icon name="wifi_off" size={18} className="mt-0.5 shrink-0 text-muted" />
      <span>Marked on this phone. It’ll be added to your progress and streak as soon as you’re back online.</span>
    </p>
  )
}
