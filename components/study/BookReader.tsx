import Link from 'next/link'
import { ButtonLink } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'
import { SaveNotes } from '@/components/study/SaveNotes'
import { SavedLink } from '@/components/Offline'
import { NOVEL } from '@/components/study/StudyViews'
import { readMinutes } from '@/lib/notes'

export interface BookChapter {
  n: number
  title: string
  paragraphs: string[]
  words: number
}

export const READ_BASE = `${NOVEL.base}/read`
const row = 'flex items-center gap-4 rounded-md border border-border bg-surface p-4 transition hover:border-border-strong active:scale-[0.99]'

/** *italic* and **bold**, the only marks the book uses. */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g)
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('**') ? (
          <strong key={i}>{p.slice(2, -2)}</strong>
        ) : p.startsWith('*') && p.length > 2 ? (
          <em key={i}>{p.slice(1, -1)}</em>
        ) : (
          p
        ),
      )}
    </>
  )
}

/** Card on the novel page that opens the full text. */
export function ReadBookCard({ chapters }: { chapters: BookChapter[] }) {
  const words = chapters.reduce((n, c) => n + c.words, 0)
  return (
    <Link href={READ_BASE} className="flex items-center gap-4 rounded-md bg-primary p-4 text-on-primary transition active:scale-[0.99]">
      <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-surface text-primary" aria-hidden="true">
        <Icon name="book-open" size={20} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-body font-semibold">Read the book</span>
        <span className="text-small opacity-90">
          {chapters.length} chapters · about {Math.round(readMinutes(words) / 60)} hours
        </span>
      </span>
      <Icon name="chevron-right" size={20} className="shrink-0" />
    </Link>
  )
}

/** The book's contents page. */
export function BookContents({ chapters }: { chapters: BookChapter[] }) {
  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-5">
      <header className="flex flex-col gap-1">
        <Link href={NOVEL.base} className="-ml-1 inline-flex min-h-11 items-center gap-1 self-start text-label text-primary">
          <Icon name="chevron-left" size={18} /> Study guide
        </Link>
        <h1 className="text-h1">{NOVEL.title}</h1>
        <p className="text-body text-muted">
          by {NOVEL.author}. The full text of the JAMB 2027 reading book, chapter by chapter.
        </p>
      </header>
      <SaveNotes urls={[NOVEL.base, READ_BASE, ...chapters.map((c) => `${READ_BASE}/${c.n}`)]} />
      <ol className="flex flex-col gap-3">
        {chapters.map((c) => (
          <li key={c.n}>
            <SavedLink href={`${READ_BASE}/${c.n}`} className={row}>
              <span className="w-6 shrink-0 text-center text-h3 text-primary tabular" aria-hidden="true">
                {c.n}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-body font-semibold">{c.title}</span>
                <span className="text-caption text-muted">{readMinutes(c.words)} min read</span>
              </span>
              <Icon name="chevron-right" size={20} className="shrink-0 text-muted" />
            </SavedLink>
          </li>
        ))}
      </ol>
    </div>
  )
}

/** One chapter, set for comfortable reading on a phone. */
export function BookChapterView({ chapter, prev, next }: { chapter: BookChapter; prev?: BookChapter; next?: BookChapter }) {
  return (
    <div className="mx-auto flex max-w-[640px] flex-col gap-6">
      <header className="flex flex-col gap-2">
        <Link href={READ_BASE} className="-ml-1 inline-flex min-h-11 items-center gap-1 self-start text-label text-primary">
          <Icon name="chevron-left" size={18} /> Contents
        </Link>
        <p className="text-caption uppercase tracking-wide text-muted">Chapter {chapter.n}</p>
        <h1 className="text-h1">{chapter.title}</h1>
        <p className="text-caption text-muted">{readMinutes(chapter.words)} min read</p>
      </header>
      <article className="flex flex-col gap-4 font-serif text-[1.0625rem] leading-[1.75] text-ink">
        {chapter.paragraphs.map((p, i) =>
          p.trim() === '***' ? (
            <p key={i} aria-hidden="true" className="py-2 text-center tracking-[0.5em] text-muted">
              ***
            </p>
          ) : (
            <p key={i}>
              <Inline text={p} />
            </p>
          ),
        )}
      </article>
      <nav aria-label="Chapters" className="flex flex-col gap-3 border-t border-border pt-6">
        {next ? (
          <ButtonLink href={`${READ_BASE}/${next.n}`} variant="primary" className="min-h-14 w-full py-3 text-center">
            Chapter {next.n}: {next.title}
          </ButtonLink>
        ) : (
          <ButtonLink href={NOVEL.base} variant="primary" className="min-h-14 w-full py-3 text-center">
            The end. Back to the study guide
          </ButtonLink>
        )}
        {prev && (
          <ButtonLink href={`${READ_BASE}/${prev.n}`} variant="ghost" className="min-h-11 w-full py-2 text-center">
            Previous: {prev.title}
          </ButtonLink>
        )}
      </nav>
    </div>
  )
}
