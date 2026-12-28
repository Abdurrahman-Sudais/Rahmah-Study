/**
 * Questions taken out of the bank (duplicates). Their database rows stay so old tests and challenges that used
 * them still open, but they are never picked for a new test, challenge or offline bank.
 */
export const RETIRED = new Set<string>([
  'math-191', // same as math-040
  'math-192', // same as math-043
  'math-195', // same as math-039
])

export const isLive = (id: string) => !RETIRED.has(id)
