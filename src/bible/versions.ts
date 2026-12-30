import type { BibleSource } from './lookupVerse'
import { LocalBibleSource } from './sources/LocalBibleSource'

/** To add a version, list it here and add public/bibles/<id in lower case>.json. */
export const VERSIONS: Record<string, string> = {
  KJV: 'King James Version',
  BSB: 'Berean Standard Bible',
}

const sources = new Map<string, Promise<BibleSource>>()

/** Downloads a version once. A failed download is forgotten, so asking again retries it. */
export function loadVersion(id: string): Promise<BibleSource> {
  const known = sources.get(id)
  if (known) return known

  const source = download(id)
  source.catch(() => sources.delete(id))
  sources.set(id, source)
  return source
}

async function download(id: string): Promise<BibleSource> {
  const response = await fetch(`/bibles/${id.toLowerCase()}.json`)
  if (!response.ok) throw new Error(`Could not load ${id} (${response.status})`)
  return new LocalBibleSource(await response.json())
}
