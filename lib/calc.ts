/** The test calculator's arithmetic: + − × ÷, brackets, √, x², %. A small parser, so nothing is ever eval'd. */

export const OPS = ['+', '−', '×', '÷'] as const

class CalcError extends Error {}

/** Works out an expression typed on the calculator, e.g. "2×(3+4)²" or "√16+50%". Throws CalcError when it can't. */
function evaluate(src: string): number {
  let i = 0
  const peek = () => src[i]
  const eat = (c: string) => (src[i] === c ? (i++, true) : false)

  function number(): number {
    const m = /^\d*\.?\d+|^\d+\.?/.exec(src.slice(i))
    if (!m) throw new CalcError('Check the sum')
    i += m[0].length
    return parseFloat(m[0])
  }
  function primary(): number {
    if (eat('(')) {
      const v = expr()
      eat(')') // a missing closing bracket is forgiven, like on a pocket calculator
      return v
    }
    if (eat('√')) {
      const v = unary()
      if (v < 0) throw new CalcError('No square root of a negative')
      return Math.sqrt(v)
    }
    return number()
  }
  function postfix(): number {
    let v = primary()
    for (;;) {
      if (eat('²')) v = v * v
      else if (eat('%')) v = v / 100
      else return v
    }
  }
  function unary(): number {
    if (eat('−') || eat('-')) return -unary()
    if (eat('+')) return unary()
    return postfix()
  }
  function term(): number {
    let v = unary()
    for (;;) {
      if (eat('×') || eat('*')) v *= unary()
      else if (eat('÷') || eat('/')) {
        const d = unary()
        if (d === 0) throw new CalcError('Can’t divide by 0')
        v /= d
      } else if (peek() === '(' || peek() === '√') v *= unary() // 2(3) and 2√9 mean multiply
      else return v
    }
  }
  function expr(): number {
    let v = term()
    for (;;) {
      if (eat('+')) v += term()
      else if (eat('−') || eat('-')) v -= term()
      else return v
    }
  }

  const v = expr()
  if (i < src.length) throw new CalcError('Check the sum')
  if (!Number.isFinite(v)) throw new CalcError('Too big')
  return v
}

/** Up to 10 significant figures, no trailing zeros, a minus sign the calculator can read back. */
export function formatNumber(v: number): string {
  if (Object.is(v, -0)) v = 0
  const abs = Math.abs(v)
  const s = abs !== 0 && (abs >= 1e12 || abs < 1e-9) ? v.toExponential(6).replace(/\.?0+e/, 'e') : String(parseFloat(v.toPrecision(10)))
  return s.replace('-', '−')
}

export function calculate(src: string): { ok: true; value: string } | { ok: false; error: string } {
  if (!src.trim()) return { ok: true, value: '0' }
  try {
    return { ok: true, value: formatNumber(evaluate(src)) }
  } catch (e) {
    return { ok: false, error: e instanceof CalcError ? e.message : 'Check the sum' }
  }
}

export type CalcState = { expr: string; result: { value: string; error?: string } | null }

/** One key press. After "=", a number starts a fresh sum and an operator (or x², %) carries the answer on. */
export function calcStep(st: CalcState, key: string): CalcState {
  if (key === 'C') return { expr: '', result: null }
  if (key === '=') {
    if (!st.expr) return st
    const r = calculate(st.expr)
    return { expr: st.expr, result: r.ok ? { value: r.value } : { value: '', error: r.error } }
  }
  if (key === '⌫') return { expr: st.expr.slice(0, -1), result: null } // after "=", edits the sum just worked out
  const carry = st.result && !st.result.error && (OPS.includes(key as (typeof OPS)[number]) || key === 'x²' || key === '%')
  const base = st.result ? (carry ? st.result.value : '') : st.expr
  return { expr: base + (key === 'x²' ? '²' : key), result: null }
}
