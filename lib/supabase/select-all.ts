// Supabase returns at most 1,000 rows per request, so a query over the whole question bank (about 3,000
// rows) must be read in pages, or it silently stops at 1,000. `page(from, to)` builds the query for one
// page; it must be ordered by a unique column (e.g. `.order('id')`) so pages don't overlap or skip.
const PAGE = 1000

type PageResult<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>

export async function selectAll<T>(page: (from: number, to: number) => PageResult<T>): Promise<{ data: T[]; error: { message: string } | null }> {
  const all: T[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1)
    if (error) return { data: all, error }
    all.push(...(data ?? []))
    if (!data || data.length < PAGE) return { data: all, error: null }
  }
}
