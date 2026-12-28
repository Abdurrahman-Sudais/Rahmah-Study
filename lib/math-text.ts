/**
 * Maths in questions, explanations and notes is written in LaTeX between \( \) (inline) or \[ \] (on its own line).
 * These delimiters never occur in ordinary text, so a $ price in Economics is never mistaken for maths.
 */
export type MathPart = { kind: 'text'; value: string } | { kind: 'math'; value: string; display: boolean }

const MATH = /\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]/g

export function splitMath(text: string): MathPart[] {
  const parts: MathPart[] = []
  let last = 0
  for (const m of text.matchAll(MATH)) {
    if (m.index > last) parts.push({ kind: 'text', value: text.slice(last, m.index) })
    parts.push(m[1] !== undefined ? { kind: 'math', value: m[1], display: false } : { kind: 'math', value: m[2], display: true })
    last = m.index + m[0].length
  }
  if (last < text.length) parts.push({ kind: 'text', value: text.slice(last) })
  return parts
}

export const hasMath = (text: string) => text.includes('\\(') || text.includes('\\[')
