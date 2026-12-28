// Loads questions.json into the Supabase `questions` table. Safe to re-run (upserts by id).
// Usage: SUPABASE_SERVICE_ROLE_KEY=… NEXT_PUBLIC_SUPABASE_URL=… npm run seed   (or put them in .env.local)
import { readFileSync, existsSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'
import { parseSource } from '../lib/source.ts'

if (existsSync('.env.local')) process.loadEnvFile('.env.local')
const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (e.g. in .env.local).')
  process.exit(1)
}

type Raw = { id: string; source: string; question: string; options: Record<'A' | 'B' | 'C' | 'D', string>; answer: string }
// Every subject in the shared question bank (Rahmah's app doesn't show mathematics; Abdurraheem's does).
const SUBJECTS = ['biology', 'physics', 'chemistry', 'english', 'computer_studies', 'mathematics', 'economics', 'government', 'literature', 'commerce', 'accounting', 'geography', 'crs', 'irs', 'civic_education'] as const
const data = JSON.parse(readFileSync('questions.json', 'utf8')) as Record<string, Raw[]>

const rows: Record<string, unknown>[] = []
const problems: string[] = []
for (const subject of SUBJECTS) {
  for (const q of data[subject] ?? []) {
    const { exam, year } = parseSource(q.source)
    if ((!exam || !year) && q.source !== 'Practice') problems.push(`${q.id}: could not parse source "${q.source}"`)
    if (!['A', 'B', 'C', 'D'].includes(q.answer)) problems.push(`${q.id}: bad answer "${q.answer}"`)
    if (!['A', 'B', 'C', 'D'].every((k) => typeof q.options?.[k as 'A'] === 'string')) problems.push(`${q.id}: options must have A–D`)
    rows.push({ id: q.id, subject, source: q.source, exam, year, question: q.question, options: q.options, answer: q.answer })
  }
}
if (problems.length) {
  console.error('Fix these before seeding:\n' + problems.join('\n'))
  process.exit(1)
}

const supabase = createClient(url, key, { auth: { persistSession: false } })
for (let i = 0; i < rows.length; i += 200) {
  const { error } = await supabase.from('questions').upsert(rows.slice(i, i + 200), { onConflict: 'id' })
  if (error) {
    console.error('Seed failed:', error.message)
    process.exit(1)
  }
}
const counts = Object.fromEntries(SUBJECTS.map((s) => [s, rows.filter((r) => r.subject === s).length]))
console.log(`Seeded ${rows.length} questions`, counts)
