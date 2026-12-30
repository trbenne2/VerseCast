export type Bible = Record<string, Record<string, Record<string, string>>>
/** One verse, or a range within a chapter when `lastVerse` is set. */
export type Ref = { book: string; chapter: string; verse: string; lastVerse?: string }
