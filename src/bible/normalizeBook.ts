import { ALIASES } from './aliases'

const DIGITS: Record<string, string> = {
  i: '1',
  first: '1',
  ii: '2',
  second: '2',
  iii: '3',
  third: '3',
}

// "1 Sam.", "1sam" and "I Sam" mean the same book: use digits and ignore case, spaces and dots.
const toKey = (name: string) =>
  name
    .trim()
    .toLowerCase()
    .replace(/^(i{1,3}|first|second|third)\s+/, (_, word: string) => DIGITS[word])
    .replace(/[\s.]/g, '')

const bookByKey = new Map<string, string>()
for (const [alias, book] of Object.entries(ALIASES)) {
  bookByKey.set(toKey(alias), book)
  bookByKey.set(toKey(book), book)
}

export function normalizeBook(input: string): string | null {
  const key = toKey(input)
  if (!key) return null

  const exact = bookByKey.get(key)
  if (exact) return exact

  // Accept a partial name only if it points to one book. A wrong verse on screen is worse than none.
  const matches = new Set([...bookByKey].filter(([k]) => k.startsWith(key)).map(([, book]) => book))
  return matches.size === 1 ? [...matches][0] : null
}
