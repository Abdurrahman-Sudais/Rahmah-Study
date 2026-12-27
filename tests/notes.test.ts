import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseInline, parseNotes, type Block, type Inline } from '@/lib/note-markup'
import { SUBJECTS } from '@/lib/types'

type Topic = { order: number; title: string; summary: string; words: number; content: string }
const notes = [...SUBJECTS, 'novel'].filter((s) => existsSync(`data/notes/${s}.json`)).map((s) => ({ s, topics: JSON.parse(readFileSync(`data/notes/${s}.json`, 'utf8')) as Topic[] }))
const all = notes.flatMap(({ s, topics }) => topics.map((t) => ({ id: `${s}/${t.order}`, ...t, blocks: parseNotes(t.content) })))
const plain = (n: Inline[]): string => n.map((x) => (typeof x === 'string' ? x : plain(x.children))).join('')
const texts = (b: Block): string[] =>
  b.type === 'table' ? [...b.head, ...b.rows.flat()] : b.type === 'list' ? b.items.flatMap((i) => [i.text, ...i.children]) : b.type === 'code' ? [] : b.type === 'figure' ? [b.caption] : [b.text]

describe('study notes', () => {
  it('cover every subject, numbered 1, 2, 3…', () => {
    for (const { s, topics } of notes) {
      expect(topics.length, s).toBeGreaterThan(0)
      expect(topics.map((t) => t.order), s).toEqual(topics.map((_, i) => i + 1))
    }
    for (const t of all) expect(t.title && t.summary && t.words > 0 && t.blocks[0].type === 'h2', t.id).toBeTruthy()
  })

  it('have tables whose rows all match their headings', () => {
    const bad = all.flatMap((t) => t.blocks.flatMap((b) => (b.type === 'table' ? b.rows.filter((r) => r.length !== b.head.length).map((r) => `${t.id}: ${r}`) : [])))
    expect(bad).toEqual([])
  })

  it('leave no stray markdown on screen (Computer Studies has real * signs)', () => {
    const left = all.flatMap((t) => t.blocks.flatMap(texts).map((x) => plain(parseInline(x))).filter((x) => /[*`]|^#+ /.test(x)).map((x) => `${t.id}: ${x}`))
    expect(left.filter((x) => !x.startsWith('computer_studies/'))).toEqual([])
    expect(left.filter((x) => /\*\*(?! )/.test(x))).toEqual([])
  })

  it('keep sums and codes exactly as typed', () => {
    for (const s of ['=2+3*4 gives 14, while =(2+3)*4 gives 20', '(e.g. *737#, *894#)', 'A + B * 2', 'a ** b', '4 * A * C']) expect(parseInline(s)).toEqual([s])
  })

  it('mark bold, italic and the letters picked out inside a word', () => {
    expect(parseInline('a **b *c* d** e')).toEqual(['a ', { type: 'strong', children: ['b ', { type: 'em', children: ['c'] }, ' d'] }, ' e'])
    expect(parseInline('bl*oo*d')).toEqual(['bl', { type: 'u', children: ['oo'] }, 'd'])
    expect(plain(parseInline('*a*bout, sof*a*, b*a*n*a*n*a*'))).toBe('about, sofa, banana')
  })

  it('only show diagrams that exist', () => {
    const missing = all.flatMap((t) => t.blocks.flatMap((b) => (b.type === 'figure' && !existsSync(`public${b.src}`) ? [`${t.id}: ${b.src}`] : [])))
    expect(missing).toEqual([])
  })

  it('read figures and the kind of each box', () => {
    expect(parseNotes('![The demand curve](/notes/economics/demand.svg)')).toEqual([{ type: 'figure', src: '/notes/economics/demand.svg', caption: 'The demand curve' }])
    expect(parseNotes('> **Exam tip:** Read the graph axes first.')).toEqual([{ type: 'callout', kind: 'tip', label: 'Exam tip', text: 'Read the graph axes first.' }])
    expect(parseNotes('> **Worked example:** 2 + 2 = 4')[0]).toMatchObject({ kind: 'example', label: 'Worked example' })
    expect(parseNotes('> **Common mistake:** x')[0]).toMatchObject({ kind: 'warn' })
    expect(parseNotes('> **Remember:** x')[0]).toMatchObject({ kind: 'key', label: 'Remember' })
    expect(parseNotes('> plain note')[0]).toMatchObject({ kind: 'key', label: null, text: 'plain note' })
  })

  it('keep every line of a numbered answer key in its box', () => {
    expect(parseNotes('**Answer:** 1. C, because x.\n2. B, because y.\n3. A')).toEqual([{ type: 'p', text: '**Answer:** 1. C, because x.\n2. B, because y.\n3. A' }])
  })

  it('keep list numbers that carry on after a table, and nested points', () => {
    expect(parseNotes('3. c\n4. d')).toEqual([{ type: 'list', ordered: true, start: 3, items: [{ text: 'c', children: [] }, { text: 'd', children: [] }] }])
    expect(parseNotes('- a\n  - b')).toEqual([{ type: 'list', ordered: false, start: 1, items: [{ text: 'a', children: ['b'] }] }])
  })
})
