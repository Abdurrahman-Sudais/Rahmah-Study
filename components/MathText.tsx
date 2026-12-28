import katex from 'katex'
import { Fragment, type ReactNode } from 'react'
import { hasMath, splitMath } from '@/lib/math-text'

/** Renders one LaTeX expression. Bad LaTeX shows as red source instead of breaking the page. */
export function MathSpan({ tex, display = false }: { tex: string; display?: boolean }) {
  const html = katex.renderToString(tex, { displayMode: display, throwOnError: false, strict: false, output: 'htmlAndMathml' })
  return display ? (
    <span className="my-1 block overflow-x-auto overflow-y-hidden py-1" dangerouslySetInnerHTML={{ __html: html }} />
  ) : (
    <span dangerouslySetInnerHTML={{ __html: html }} />
  )
}

/**
 * Text that may contain maths between \( \) or \[ \]. Plain text passes straight through, so it is safe to use
 * for every subject. `renderText` lets the notes keep their own bold and italic markup around the maths.
 */
export function MathText({ text, renderText }: { text: string; renderText?: (s: string) => ReactNode }) {
  if (!hasMath(text)) return <>{renderText ? renderText(text) : text}</>
  return (
    <>
      {splitMath(text).map((p, i) =>
        p.kind === 'text' ? <Fragment key={i}>{renderText ? renderText(p.value) : p.value}</Fragment> : <MathSpan key={i} tex={p.value} display={p.display} />,
      )}
    </>
  )
}
