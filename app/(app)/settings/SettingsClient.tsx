'use client'
import { useActionState, useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Toggle } from '@/components/ui/Toggle'
import { clearTest } from '@/lib/test-storage'
import { setOnLeaderboard } from '@/app/(app)/compete/actions'
import { SubjectPicker } from '@/components/subjects/SubjectPicker'
import type { Subject } from '@/lib/types'
import { resetProgress, saveJambDate, saveName, saveSubjects, saveTarget, setDarkMode, setPalette } from './actions'
import { PALETTES, isPalette, type PaletteId } from '@/lib/palette'

export function NameForm({ initial }: { initial: string }) {
  const [state, action, pending] = useActionState(saveName, null)
  return (
    <form action={action} className="flex flex-col gap-3">
      <label htmlFor="display-name" className="text-small text-muted">
        How the app greets you.
      </label>
      <div className="flex gap-3">
        <input
          id="display-name"
          name="display_name"
          defaultValue={initial}
          maxLength={40}
          required
          autoComplete="given-name"
          autoCapitalize="words"
          className="h-11 min-w-0 flex-1 rounded-md border border-border-strong bg-surface px-3 text-body text-ink"
        />
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? 'Saving…' : 'Save'}
        </Button>
      </div>
      <p role="status" className={state?.ok === false ? 'text-small text-wrong' : 'text-small text-primary'}>
        {state?.message}
      </p>
    </form>
  )
}

export function SubjectsForm({ initial }: { initial: Subject[] }) {
  const [state, action, pending] = useActionState(saveSubjects, null)
  return (
    <form action={action} className="flex flex-col gap-3">
      <p className="text-small text-muted">The subjects you’re writing. They show on Home.</p>
      <SubjectPicker initial={initial} />
      <Button type="submit" variant="primary" disabled={pending}>
        {pending ? 'Saving…' : 'Save subjects'}
      </Button>
      <p role="status" className={state?.ok === false ? 'text-small text-wrong' : 'text-small text-primary'}>
        {state?.message}
      </p>
    </form>
  )
}

export function JambDateForm({ initial }: { initial: string | null }) {
  const [state, action, pending] = useActionState(saveJambDate, null)
  return (
    <form action={action} className="flex flex-col gap-3">
      <label htmlFor="jamb-date" className="text-small text-muted">
        Used for your “Days to JAMB” countdown on Home.
      </label>
      <div className="flex gap-3">
        <input
          id="jamb-date"
          name="jamb_date"
          type="date"
          defaultValue={initial ?? ''}
          className="h-11 min-w-0 flex-1 rounded-md border border-border-strong bg-surface px-3 text-body text-ink"
        />
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? 'Saving…' : 'Save'}
        </Button>
      </div>
      <p role="status" className={state?.ok === false ? 'text-small text-wrong' : 'text-small text-primary'}>
        {state?.message}
      </p>
    </form>
  )
}

export function TargetForm({ score, course }: { score: number | null; course: string | null }) {
  const [state, action, pending] = useActionState(saveTarget, null)
  const field = 'h-11 min-w-0 rounded-md border border-border-strong bg-surface px-3 text-body text-ink'
  return (
    <form action={action} className="flex flex-col gap-3">
      <p className="text-small text-muted">The UTME score you’re aiming for. Home shows how your JAMB mocks compare.</p>
      <label htmlFor="target-score" className="flex flex-col gap-1 text-small font-semibold">
        Score out of 400
        <input id="target-score" name="target_score" type="number" inputMode="numeric" min={100} max={400} step={1} placeholder="e.g. 280" defaultValue={score ?? ''} className={field} />
      </label>
      <label htmlFor="target-course" className="flex flex-col gap-1 text-small font-semibold">
        Course (optional)
        <input id="target-course" name="target_course" type="text" maxLength={60} placeholder="e.g. Medicine and Surgery" defaultValue={course ?? ''} className={field} />
      </label>
      <Button type="submit" variant="primary" disabled={pending} className="self-start">
        {pending ? 'Saving…' : 'Save'}
      </Button>
      <p role="status" className={state?.ok === false ? 'text-small text-wrong' : 'text-small text-primary'}>
        {state?.message}
      </p>
    </form>
  )
}

/** Colour theme: swaps the app's colours straight away; the cookie keeps it for next time on this phone. */
export function PaletteRow() {
  const [current, setCurrent] = useState<PaletteId | null>(null)
  const [, start] = useTransition()
  useEffect(() => {
    // No choice saved yet: work out which set the app is showing from its main colour.
    const html = document.documentElement
    const set = html.dataset.palette
    if (isPalette(set)) return setCurrent(set)
    const primary = getComputedStyle(html).getPropertyValue('--color-primary').trim().toLowerCase()
    const dark = html.classList.contains('dark')
    setCurrent(primary === (dark ? '#3dbe7e' : '#0f7a4a') ? 'green' : 'navy')
  }, [])
  function pick(id: PaletteId) {
    setCurrent(id)
    document.documentElement.dataset.palette = id
    start(() => setPalette(id))
  }
  return (
    <div className="flex flex-1 flex-col gap-3">
      <span id="palette-title" className="text-body font-semibold">
        Colours
      </span>
      <div role="radiogroup" aria-labelledby="palette-title" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {PALETTES.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={current === p.id}
            onClick={() => pick(p.id)}
            className={`flex min-h-12 items-center gap-2 rounded-md border px-3 text-left text-small font-semibold transition-colors ${current === p.id ? 'border-primary bg-mint' : 'border-border hover:bg-subtle'}`}
          >
            <span className="flex shrink-0" aria-hidden="true">
              <span className="size-5 rounded-full border-2 border-surface" style={{ background: p.primary }} />
              <span className="-ml-2 size-5 rounded-full border-2 border-surface" style={{ background: p.accent }} />
            </span>
            {p.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function DarkModeRow({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial)
  const [, start] = useTransition()
  function change(v: boolean) {
    setOn(v)
    document.documentElement.classList.toggle('dark', v) // instant; the server action persists it
    start(() => setDarkMode(v))
  }
  return (
    <>
      <label htmlFor="dark-mode" className="flex flex-1 flex-col gap-1">
        <span id="dark-title" className="text-body font-semibold">
          Dark mode
        </span>
        <span className="text-small text-muted">Easier on the eyes for night study</span>
      </label>
      <Toggle id="dark-mode" checked={on} onChange={change} label="Dark mode" />
    </>
  )
}

export function ResetProgress({ name }: { name: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  const router = useRouter()
  const [pending, start] = useTransition()
  const [msg, setMsg] = useState('')
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className="flex min-h-14 w-full flex-col justify-center px-4 py-3 text-left transition-colors hover:bg-subtle">
        <span className="text-body font-semibold text-wrong">Reset progress</span>
        <span className="text-small text-muted">{msg || 'Deletes your tests, scores and streak. Your settings stay.'}</span>
      </button>
      <dialog ref={ref} aria-labelledby="reset-dlg-title" className="m-auto w-[calc(100%-32px)] max-w-[420px] rounded-md border border-border bg-surface p-0 text-ink backdrop:bg-black/50">
        <div className="flex flex-col gap-4 p-6">
          <h2 id="reset-dlg-title" className="text-h2">
            Reset all progress, {name}?
          </h2>
          <p className="text-body text-muted">Every test, score and your streak will be deleted. This can’t be undone.</p>
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <Button variant="secondary" size="lg" className="sm:flex-1" onClick={() => ref.current?.close()} autoFocus>
              Keep my progress
            </Button>
            <Button
              variant="danger"
              size="lg" className="sm:flex-1"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await resetProgress()
                  ref.current?.close()
                  if (r.ok) clearTest()
                  setMsg(r.ok ? 'Progress reset. A fresh start 🌱' : 'Couldn’t reset. Check your connection.')
                  router.refresh()
                })
              }
            >
              {pending ? 'Resetting…' : 'Yes, reset'}
            </Button>
          </div>
        </div>
      </dialog>
    </>
  )
}

/** A settings row that opens in place to edit, so nothing is open until she taps it. */
export function ExpandRow({ id, label, value, children }: { id: string; label: string; value: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // Links like /settings#target or /settings#jamb-date open the matching row.
    const want = decodeURIComponent(location.hash.slice(1))
    if (want === id || want.startsWith(`${id}-`)) {
      setOpen(true)
      requestAnimationFrame(() => box.current?.scrollIntoView({ block: 'center' }))
    }
  }, [id])
  return (
    <div ref={box}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-14 w-full items-center gap-3 px-4 text-left transition-colors hover:bg-subtle"
      >
        <span className="flex-1 text-body font-semibold">{label}</span>
        <span className="min-w-0 truncate text-body text-muted">{value}</span>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 text-muted transition-transform duration-200 ${open ? 'rotate-90' : ''}`}>
          <path d="m9 18 6-6-6-6" />
        </svg>
      </button>
      {open && (
        <div id={`${id}-panel`} className="px-4 pb-4">
          {children}
        </div>
      )}
    </div>
  )
}

export function LeaderboardRow({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial)
  const [, start] = useTransition()
  return (
    <>
      <label htmlFor="on-board" className="flex flex-1 flex-col gap-1">
        <span className="text-body font-semibold">Show me on the leaderboard</span>
        <span className="text-small text-muted">Others can see your name, photo and XP, and challenge you</span>
      </label>
      <Toggle
        id="on-board"
        checked={on}
        onChange={(v) => {
          setOn(v)
          start(() => setOnLeaderboard(v))
        }}
        label="Show me on the leaderboard"
      />
    </>
  )
}
