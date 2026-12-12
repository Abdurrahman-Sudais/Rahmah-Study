// Splits a notes.json export into data/notes/<subject>.json, which the Study pages read.
// Run: node scripts/import-notes.mjs path/to/notes.json
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const file = process.argv[2]
if (!file) throw new Error('Usage: node scripts/import-notes.mjs path/to/notes.json')
const all = JSON.parse(readFileSync(file, 'utf8'))
const dir = new URL('../data/notes/', import.meta.url)
mkdirSync(dir, { recursive: true })
for (const [subject, { topics }] of Object.entries(all)) {
  const out = topics
    .sort((a, b) => a.order - b.order)
    // The page shows the title and summary itself, so the copies at the top of the text are dropped.
    .map(({ order, title, summary, content, words }) => ({ order, title, summary, words, content: content.replace(/^# .*\n+\*[^\n]*\*\n+/, '') }))
  writeFileSync(new URL(`${subject}.json`, dir), JSON.stringify(out, null, 1) + '\n')
  console.log(subject, out.length)
}
