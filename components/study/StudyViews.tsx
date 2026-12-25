import Link from 'next/link'
import { BookmarkStar } from '@/components/BookmarkStar'
import { noteItem } from '@/lib/bookmarks'
import { ButtonLink } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { NoteBody, sectionId } from '@/components/study/NoteBody'
import { SaveNotes } from '@/components/study/SaveNotes'
import { SavedLink } from '@/components/Offline'
import { parseNotes } from '@/lib/note-markup'
import { readMinutes, type NoteTopic } from '@/lib/notes'
import { SubjectBadge } from '@/components/ui/SubjectIcon'
import { SUBJECT_LABEL, SUBJECTS, type Subject } from '@/lib/types'

/** Where a set of notes lives and where its links go: a subject's notes, or the JAMB novel's study guide. */
export interface Shelf {
  base: string
  title: string
  practise: { href: string; label: string }
  /** Set for a subject's notes (pages there can be saved). */
  subject?: Subject
}
export const subjectShelf = (s: Subject): Shelf => ({
  base: `/study/${s}`,
  subject: s,
  title: `${SUBJECT_LABEL[s]} notes`,
  practise: { href: `/practice?subject=${s}`, label: `Practise ${SUBJECT_LABEL[s]}` },
})
export const NOVEL = {
  base: '/study/wounds-to-wings',
  title: 'Wounds to Wings',
  author: 'Samuel Adekoya',
  practise: { href: '/practice?subject=english', label: 'Practise English (includes novel questions)' },
} satisfies Shelf & { author: string }

const row = 'flex items-center gap-4 rounded-md border border-border bg-surface p-4 transition hover:border-border-strong active:scale-[0.99]'

function Back({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className="-ml-1 inline-flex min-h-11 items-center gap-1 self-start text-label text-primary">
      <Icon name="chevron-left" size={18} /> {children}
    </Link>
  )
}

/** Study: the JAMB novel first, then each subject. */
export function StudyHome({ topicCounts, novelTopics }: { topicCounts: Record<Subject, number>; novelTopics: number }) {
  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-5">
      <header className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-h1">Study notes</h1>
          <Link href="/saved" className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-md border border-border-strong px-3 text-label hover:bg-subtle">
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
              <path d="M12 2.8l2.83 5.74 6.33.92-4.58 4.46 1.08 6.3L12 17.25l-5.66 2.97 1.08-6.3L2.84 9.46l6.33-.92z" />
            </svg>
            Saved
          </Link>
        </div>
        <p className="text-body text-muted">No timer and no score. Pick a subject and read at your own pace.</p>
      </header>
      <Link href={NOVEL.base} className="flex items-center gap-4 rounded-md bg-primary p-4 text-on-primary transition active:scale-[0.99]">
        <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-surface text-primary" aria-hidden="true">
          <Icon name="book-open" size={20} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-caption uppercase opacity-80">JAMB 2027 novel</span>
          <span className="text-body font-semibold">{NOVEL.title}</span>
          <span className="text-small opacity-90">
            {NOVEL.author} · {novelTopics} study pages
          </span>
        </span>
        <Icon name="chevron-right" size={20} className="shrink-0" />
      </Link>
      <ul className="flex flex-col gap-3">
        {SUBJECTS.filter((s) => topicCounts[s] > 0).map((s) => (
          <li key={s}>
            <SavedLink href={`/study/${s}`} className={row}>
              <SubjectBadge subject={s} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-body font-semibold">{SUBJECT_LABEL[s]}</span>
                <span className="text-small text-muted">{topicCounts[s]} topics</span>
              </span>
              <Icon name="chevron-right" size={20} className="shrink-0 text-muted" />
            </SavedLink>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** A shelf's topics, in order. */
export function SubjectNotes({ shelf, topics, intro, lead }: { shelf: Shelf; topics: NoteTopic[]; intro?: string; lead?: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-5">
      <header className="flex flex-col gap-1">
        <Back href="/study">All subjects</Back>
        <h1 className="text-h1">{shelf.title}</h1>
        <p className="text-body text-muted">{intro ?? `${topics.length} topics`}</p>
      </header>
      {lead}
      <SaveNotes urls={['/study', shelf.base, ...topics.map((t) => `${shelf.base}/${t.order}`)]} />
      <ol className="flex flex-col gap-3">
        {topics.map((t) => (
          <li key={t.order}>
            <SavedLink href={`${shelf.base}/${t.order}`} className={row}>
              <span className="w-6 shrink-0 text-center text-h3 text-primary tabular" aria-hidden="true">{t.order}</span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-body font-semibold">{t.title}</span>
                <span className="text-small text-muted">{t.summary}</span>
                <span className="text-caption text-muted">{readMinutes(t.words)} min read</span>
              </span>
              <Icon name="chevron-right" size={20} className="shrink-0 text-muted" />
            </SavedLink>
          </li>
        ))}
      </ol>
    </div>
  )
}

/** One topic: contents, the notes, then on to the next topic or a practice test. */
export function TopicNotes({ shelf, topic, prev, next }: { shelf: Shelf; topic: NoteTopic; prev?: NoteTopic; next?: NoteTopic }) {
  const blocks = parseNotes(topic.content)
  const sections = blocks.flatMap((b) => (b.type === 'h2' ? [b.text.replace(/\*/g, '')] : []))
  return (
    <div className="mx-auto flex max-w-[680px] flex-col gap-6">
      <header className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <Back href={shelf.base}>{shelf.title}</Back>
          {shelf.subject && <BookmarkStar item={noteItem(shelf.subject, topic.order)} />}
        </div>
        <h1 className="text-h1">{topic.title}</h1>
        <p className="text-body text-muted">{topic.summary}</p>
        <p className="text-caption text-muted">{readMinutes(topic.words)} min read</p>
      </header>
      <details className="rounded-md border border-border bg-surface">
        <summary className="cursor-pointer px-4 py-3 text-label">In this topic</summary>
        <ul className="flex flex-col px-4 pb-3">
          {sections.map((s, i) => (
            <li key={i}>
              <a href={`#${sectionId(i + 1)}`} className="block py-2 text-body text-primary hover:underline">{s}</a>
            </li>
          ))}
        </ul>
      </details>
      <article>
        <NoteBody blocks={blocks} />
      </article>
      <nav aria-label="Next steps" className="flex flex-col gap-3 border-t border-border pt-6">
        {next && (
          <ButtonLink href={`${shelf.base}/${next.order}`} variant="primary" className="min-h-14 w-full py-3 text-center">
            Next: {next.title}
          </ButtonLink>
        )}
        <ButtonLink href={shelf.practise.href} variant="secondary" className="min-h-14 w-full py-3 text-center">
          {shelf.practise.label}
        </ButtonLink>
        {prev && (
          <ButtonLink href={`${shelf.base}/${prev.order}`} variant="ghost" className="min-h-11 w-full py-2 text-center">
            Previous: {prev.title}
          </ButtonLink>
        )}
      </nav>
    </div>
  )
}
