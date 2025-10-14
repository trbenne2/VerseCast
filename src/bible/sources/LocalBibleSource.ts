import type { BibleSource } from '../lookupVerse'
import type { Bible } from '../types'

export class LocalBibleSource implements BibleSource {
  private bible: Bible

  constructor(bible: Bible) {
    this.bible = bible
  }

  get(book: string, chapter: string, verse: string) {
    return this.bible[book]?.[chapter]?.[verse] ?? null
  }
}
