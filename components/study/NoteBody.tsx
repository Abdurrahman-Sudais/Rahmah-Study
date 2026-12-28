import { Fragment, type ReactNode } from 'react'
import { parseInline, type Block, type CalloutKind, type Inline } from '@/lib/note-markup'
import { MathText } from '@/components/MathText'
import { ZoomImage } from '@/components/ui/ZoomImage'

const inline = (nodes: Inline[]): ReactNode =>
  nodes.map((n, i) => {
    if (typeof n === 'string') return <Fragment key={i}>{n}</Fragment>
    const kids = inline(n.children)
    if (n.type === 'strong') return <strong key={i} className="font-semibold text-ink">{kids}</strong>
    // Oral English marks the letters a question is about, as in bl(oo)d.
    if (n.type === 'u') return <u key={i} className="font-semibold decoration-2 underline-offset-4">{kids}</u>
    return <em key={i}>{kids}</em>
  })
// Maths between \( \) or \[ \] is rendered by KaTeX; the words around it keep their bold and italic markup.
const Text = ({ children }: { children: string }) => <MathText text={children} renderText={(s) => inline(parseInline(s))} />

export const sectionId = (n: number) => `section-${n}`

/** Each kind of box has its own colour, so a tip never looks like a warning. */
const BOX: Record<CalloutKind, { box: string; label: string; fallback: string }> = {
  key: { box: 'border-rose bg-rose-tint', label: 'text-ink', fallback: 'Remember' },
  example: { box: 'border-primary/40 bg-mint', label: 'text-primary', fallback: 'Example' },
  tip: { box: 'border-tip/40 bg-tip-tint', label: 'text-tip', fallback: 'Exam tip' },
  warn: { box: 'border-wrong/40 bg-wrong-tint', label: 'text-wrong', fallback: 'Watch out' },
}

/** A topic's notes. Wide tables and code scroll inside their own box, never the whole page. */
export function NoteBody({ blocks }: { blocks: Block[] }) {
  let section = 0
  return (
    <div className="flex flex-col gap-4 text-body leading-7 [overflow-wrap:anywhere]">
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'h2':
            return (
              <h2 key={i} id={sectionId(++section)} className="mt-6 scroll-mt-24 border-t border-border pt-6 text-h2 first:mt-0 first:border-0 first:pt-0">
                <Text>{b.text}</Text>
              </h2>
            )
          case 'h3':
            return <h3 key={i} className="mt-3 text-h3 text-primary"><Text>{b.text}</Text></h3>
          case 'callout': {
            const k = BOX[b.kind]
            return (
              <aside key={i} className={`flex flex-col gap-1 rounded-md border-l-4 px-4 py-3 ${k.box}`}>
                <span className={`text-label ${k.label}`}>{b.label ?? k.fallback}</span>
                <p className="whitespace-pre-line"><Text>{b.text}</Text></p>
              </aside>
            )
          }
          case 'figure':
            return (
              <figure key={i} className="flex flex-col">
                <ZoomImage src={b.src} alt={b.caption || 'Diagram'} caption={b.caption ? <Text>{b.caption}</Text> : undefined} className="my-0" />
              </figure>
            )
          case 'code':
            return (
              <pre key={i} tabIndex={0} aria-label="Program" className="overflow-x-auto rounded-md border border-border bg-subtle p-4 font-mono text-small [overflow-wrap:normal]">
                {b.text}
              </pre>
            )
          case 'table':
            return (
              <div key={i} tabIndex={0} role="region" aria-label={`Table: ${b.head.join(', ')}`} className="overflow-x-auto rounded-md border border-border bg-surface">
                <table className="w-full border-collapse text-left text-small [overflow-wrap:normal]">
                  <thead className="bg-subtle">
                    <tr>{b.head.map((c, j) => <th key={j} scope="col" className="px-3 py-2 font-semibold"><Text>{c}</Text></th>)}</tr>
                  </thead>
                  <tbody>
                    {b.rows.map((r, j) => (
                      <tr key={j} className="border-t border-border align-top">
                        {r.map((c, k) => <td key={k} className={c.length > 14 ? 'min-w-36 px-3 py-2' : 'px-3 py-2'}><Text>{c}</Text></td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          case 'list': {
            const items = b.items.map((it, j) => (
              <li key={j} className="pl-1">
                <Text>{it.text}</Text>
                {it.children.length > 0 && (
                  <ul className="mt-2 flex list-[circle] flex-col gap-1 pl-5">
                    {it.children.map((c, k) => <li key={k}><Text>{c}</Text></li>)}
                  </ul>
                )}
              </li>
            ))
            return b.ordered ? (
              <ol key={i} start={b.start} className="flex list-decimal flex-col gap-2 pl-6 marker:font-semibold marker:text-primary">{items}</ol>
            ) : (
              <ul key={i} className="flex list-disc flex-col gap-2 pl-6 marker:text-primary">{items}</ul>
            )
          }
          default:
            return (
              <p key={i} className={b.text.startsWith('**Answer:**') ? 'whitespace-pre-line rounded-md bg-mint px-4 py-3' : 'whitespace-pre-line'}>
                <Text>{b.text}</Text>
              </p>
            )
        }
      })}
    </div>
  )
}
