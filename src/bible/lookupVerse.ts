import type { Ref } from './types'

export interface BibleSource {
  get(book: string, chapter: string, verse: string): string | null
}

/** The text of a verse or range, or null if its first or last verse does not exist. */
export function lookupVerse(source: BibleSource, ref: Ref): string | null {
  const { book, chapter, verse, lastVerse = verse } = ref
  if (!source.get(book, chapter, verse) || !source.get(book, chapter, lastVerse)) return null

  const texts: string[] = []
  for (let v = Number(verse); v <= Number(lastVerse); v++) {
    // Some versions leave verses out, such as Acts 8:37 in the BSB. Skip those, as in print.
    const text = source.get(book, chapter, String(v))
    if (text) texts.push(text)
  }
  return texts.join(' ')
}
