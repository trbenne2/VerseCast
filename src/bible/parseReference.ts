import type { Ref } from './types'
import { normalizeBook } from './normalizeBook'

/** Reads "John 3:16" or "John 1:1-5". People paste longer dashes too, so those also work. */
export function parseReference(input: string): Ref | null {
  const m = input.trim().match(/^(.*?)\s+(\d+):(\d+)(?:\s*[-\u2013\u2014]\s*(\d+))?$/)
  if (!m) return null
  const [, rawBook, chapter, verse, lastVerse = verse] = m

  const book = normalizeBook(rawBook)
  if (!book || Number(lastVerse) < Number(verse)) return null
  return lastVerse === verse ? { book, chapter, verse } : { book, chapter, verse, lastVerse }
}

export function formatReference({ book, chapter, verse, lastVerse }: Ref): string {
  return `${book} ${chapter}:${verse}${lastVerse ? `-${lastVerse}` : ''}`
}
