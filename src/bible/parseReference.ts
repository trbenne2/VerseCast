import type { Ref } from './types'
import { normalizeBook } from './normalizeBook'

export function parseReference(input: string): Ref | null {
  const m = input.trim().match(/^(.*?)\s+(\d+):(\d+)$/)
  if (!m) return null
  const [, rawBook, chapter, verse] = m

  const book = normalizeBook(rawBook)
  return book ? { book, chapter, verse } : null
}
