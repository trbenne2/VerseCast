import { afterEach, describe, expect, test, vi } from 'vitest'
import { ALIASES } from './aliases'
import type { Bible } from './types'
import { VERSIONS, loadVersion } from './versions'

const files = import.meta.glob<string>('/public/bibles/*.json', {
  query: '?raw',
  import: 'default',
  eager: true,
})
const read = (id: string): Bible => JSON.parse(files[`/public/bibles/${id.toLowerCase()}.json`])
const verses = (bible: Bible) =>
  Object.values(bible).flatMap((book) =>
    Object.values(book).flatMap((chapter) => Object.values(chapter))
  )

test('every version has a file, and every file has a version', () => {
  const expected = Object.keys(VERSIONS).map((id) => `/public/bibles/${id.toLowerCase()}.json`)
  expect(Object.keys(files).sort()).toEqual(expected.sort())
})

describe.each(Object.keys(VERSIONS))('%s text', (id) => {
  const bible = read(id)

  test('has the 66 books under the names the app uses', () => {
    expect(Object.keys(bible)).toEqual([...new Set(Object.values(ALIASES))])
  })

  test('has no empty verses, stray spaces or leftover markup', () => {
    const bad = verses(bible).filter((v) => !v || v !== v.trim() || /[#[\]¶|\\<>]|\s\s/.test(v))
    expect(bad).toEqual([])
  })

  test('starts psalms with the psalm, not its title', () => {
    // These three have a title such as "A Psalm of David" that sources often put in verse 1.
    for (const psalm of [3, 23, 51]) expect(bible.Psalm[psalm][1]).not.toMatch(/psalm/i)
  })
})

test('has the expected number of verses', () => {
  expect(verses(read('KJV'))).toHaveLength(31102)
  expect(verses(read('BSB'))).toHaveLength(31086)
})

test('has the right words for each version', () => {
  expect(read('KJV').John[3][16]).toContain('his only begotten Son')
  expect(read('BSB').John[3][16]).toContain('His one and only Son')
  expect(read('KJV').Acts[8][37]).toContain('If thou believest')
  expect(read('BSB').Acts[8][37]).toBeUndefined()
})

describe('loadVersion', () => {
  afterEach(() => vi.unstubAllGlobals())
  const reply = () => Response.json({ John: { 3: { 16: 'For God' } } })

  test('downloads a version only once', async () => {
    const fetch = vi.fn(async () => reply())
    vi.stubGlobal('fetch', fetch)
    const source = await loadVersion('ONCE')
    expect(source.get('John', '3', '16')).toBe('For God')
    expect(await loadVersion('ONCE')).toBe(source)
    expect(fetch).toHaveBeenCalledExactlyOnceWith('/bibles/once.json')
  })

  test('can be retried after a failure', async () => {
    const missing = async () => new Response('', { status: 404 })
    vi.stubGlobal(
      'fetch',
      vi.fn(missing).mockImplementationOnce(missing).mockResolvedValue(reply())
    )
    await expect(loadVersion('RETRY')).rejects.toThrow('RETRY')
    expect((await loadVersion('RETRY')).get('John', '3', '16')).toBe('For God')
  })
})
