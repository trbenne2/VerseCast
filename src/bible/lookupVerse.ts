import type { Ref } from './types'
export interface BibleSource {
  get(book: string, chapter: string, verse: string): string | null
}
export function lookupVerse(source: BibleSource, ref: Ref): string | null {
  return source.get(ref.book, ref.chapter, ref.verse)
}
