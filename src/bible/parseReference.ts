import type { Ref, Bible } from './types'
import { normalizeBook } from './normalizeBook'
export function parseReference(input: string, bibleForBooks?: Bible): Ref | null {
  const trimmed = input.trim().replace(/\s+/g, ' ')
  const m = trimmed.match(/^(.*?)\s+(\d+):(\d+)$/)
  if (!m) return null
  const [, rawBook, chapter, verse] = m

  const book = bibleForBooks ? normalizeBook(rawBook) : rawBook
  if (!book) return null
  return { book, chapter, verse }
}
