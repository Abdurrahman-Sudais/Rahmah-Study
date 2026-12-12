// Reads the small set of markdown the study notes use. A general markdown library would get these notes wrong:
// Computer Studies has sums like =2+3*4 and codes like *737#, which must stay as typed.
export type Block =
  | { type: 'h2' | 'h3'; text: string }
  | { type: 'p'; text: string }
  | { type: 'callout'; text: string }
  | { type: 'code'; text: string }
  | { type: 'list'; ordered: boolean; start: number; items: { text: string; children: string[] }[] }
  | { type: 'table'; head: string[]; rows: string[][] }

export type Inline = string | { type: 'strong' | 'em' | 'u'; children: Inline[] }

const cells = (line: string) => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim())

export function parseNotes(source: string): Block[] {
  const lines = source.replace(/\r/g, '').split('\n')
  const out: Block[] = []
  let i = 0
  /** Takes lines while they match, so a block ends at the first line that isn't part of it. */
  const take = (ok: (l: string) => boolean) => {
    const got: string[] = []
    while (i < lines.length && ok(lines[i])) got.push(lines[i++])
    return got
  }
  const starts = (l: string) => /^(#{2,3} |```|\||> |- |\d+\. )/.test(l)

  while (i < lines.length) {
    const l = lines[i]
    if (!l.trim()) i++
    else if (/^#{2,3} /.test(l)) {
      out.push({ type: l.startsWith('###') ? 'h3' : 'h2', text: l.replace(/^#+ /, '') })
      i++
    } else if (l.startsWith('```')) {
      i++
      out.push({ type: 'code', text: take((x) => !x.startsWith('```')).join('\n') })
      i++
    } else if (l.startsWith('|')) {
      const [head, , ...rows] = take((x) => x.startsWith('|'))
      out.push({ type: 'table', head: cells(head), rows: rows.map(cells) })
    } else if (l.startsWith('> ')) {
      out.push({ type: 'callout', text: take((x) => x.startsWith('>')).map((x) => x.replace(/^> ?/, '')).join('\n') })
    } else if (/^(- |\d+\. )/.test(l)) {
      const ordered = !l.startsWith('- ')
      const item = ordered ? /^\d+\. / : /^- /
      const items: { text: string; children: string[] }[] = []
      for (const x of take((x) => item.test(x) || /^\s+- /.test(x))) {
        if (item.test(x)) items.push({ text: x.replace(item, ''), children: [] })
        else items[items.length - 1].children.push(x.replace(/^\s+- /, ''))
      }
      out.push({ type: 'list', ordered, start: ordered ? parseInt(l, 10) : 1, items })
    } else {
      const first = lines[i++]
      out.push({ type: 'p', text: [first, ...take((x) => Boolean(x.trim()) && !starts(x))].join('\n') })
    }
  }
  return out
}

// **bold** | letters marked inside a word, as in bl*oo*d | *italic*
const MARK = /\*\*(?=\S)(.+?)\*\*|(?<=\p{L}|\*)\*(\p{L}{1,3})\*|\*(\p{L}{1,3})\*(?=\p{L})|(?<![\p{L}\d)*])\*(?=\S)([^*\n]*[^\s*])\*(?![\p{L}\d(*])/u

export function parseInline(text: string): Inline[] {
  const m = MARK.exec(text)
  if (!m) return text ? [text] : []
  const letters = m[2] ?? m[3]
  const node: Inline =
    m[1] !== undefined ? { type: 'strong', children: parseInline(m[1]) } : letters ? { type: 'u', children: [letters] } : { type: 'em', children: [m[4]] }
  const before = text.slice(0, m.index)
  return [...(before ? [before] : []), node, ...parseInline(text.slice(m.index + m[0].length))]
}
