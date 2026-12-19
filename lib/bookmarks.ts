/** A saved item: a question ('q:phy-012') or a notes page ('n:physics/3'). */
export const questionItem = (id: string) => `q:${id}`
export const noteItem = (subject: string, order: number) => `n:${subject}/${order}`
export const isBookmarkItem = (x: unknown): x is string => typeof x === 'string' && /^(q:[a-z]+-[0-9]+|n:[a-z_-]+\/[0-9]+)$/.test(x)
