/** A worked explanation as numbered steps: one per line, or one per sentence for maths and physics. */
export function whySteps(text: string, worked: boolean): string[] {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
  if (lines.length > 1) return lines
  if (!worked) return [text]
  // Maths between \( \) or \[ \] is never split: it is swapped for a marker first, then put back.
  const kept: string[] = []
  const masked = text.replace(/\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\]/g, (m) => `\u0000${kept.push(m) - 1}\u0000`)
  // Split after a full stop followed by a capital, a digit, a bracket or maths; keeps decimals like 0.5 together.
  return masked
    .split(/(?<=[.!?])\s+(?=[A-Z0-9(√∴\u0000])/)
    .map((l) => l.replace(/\u0000(\d+)\u0000/g, (_, n) => kept[Number(n)]).trim())
    .filter(Boolean)
}
