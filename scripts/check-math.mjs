// Checks every LaTeX expression in the question bank, explanations and notes: it must render with KaTeX,
// and \( \) / \[ \] must be balanced. Also flags HTML tags left in question text.
// Usage: node scripts/check-math.mjs [subject ...]     (default: mathematics physics)
import { readFileSync } from 'node:fs'
import katex from 'katex'

const subjects = process.argv.slice(2).length ? process.argv.slice(2) : ['mathematics', 'physics']
const problems = []
let count = 0
const MATH = /\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]/g

function check(where, text) {
  if (typeof text !== 'string') return
  const open = (text.match(/\\\(/g) || []).length, close = (text.match(/\\\)/g) || []).length
  const dopen = (text.match(/\\\[/g) || []).length, dclose = (text.match(/\\\]/g) || []).length
  if (open !== close || dopen !== dclose) problems.push(`${where}: unbalanced \\( \\) or \\[ \\]`)
  if (/<\/?(sup|sub|br|i|b|span)\b/i.test(text)) problems.push(`${where}: HTML tag left in text`)
  for (const m of text.matchAll(MATH)) {
    count++
    try {
      katex.renderToString(m[1] ?? m[2], { throwOnError: true, displayMode: m[2] !== undefined, strict: 'error' })
    } catch (e) {
      problems.push(`${where}: ${String(e.message).split('\n')[0]}  in  ${(m[1] ?? m[2]).slice(0, 80)}`)
    }
  }
}

const questions = JSON.parse(readFileSync('questions.json', 'utf8'))
for (const s of subjects) {
  for (const q of questions[s] ?? []) {
    check(`${q.id} question`, q.question)
    for (const [k, v] of Object.entries(q.options)) check(`${q.id} option ${k}`, v)
  }
  try {
    const ex = JSON.parse(readFileSync(`data/explanations/${s}.json`, 'utf8'))
    for (const [id, e] of Object.entries(ex)) for (const [k, v] of Object.entries(e)) check(`${id} explanation ${k}`, v)
  } catch {}
  try {
    const notes = JSON.parse(readFileSync(`data/notes/${s}.json`, 'utf8'))
    for (const t of notes) check(`notes ${s} ${t.order}`, t.content)
  } catch {}
}
console.log(`${count} expressions checked in ${subjects.join(', ')}`)
if (problems.length) {
  console.log(`PROBLEMS (${problems.length}):`)
  for (const p of problems.slice(0, 200)) console.log('  ' + p)
  process.exit(1)
}
console.log('All good')
