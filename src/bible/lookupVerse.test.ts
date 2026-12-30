import { expect, test } from 'vitest'
import { lookupVerse } from './lookupVerse'
import { LocalBibleSource } from './sources/LocalBibleSource'

const source = new LocalBibleSource({
  John: { 1: { 1: 'First.', 2: 'Second.', 3: 'Third.', 5: 'Fifth.' } },
})
const look = (verse: string, lastVerse?: string) =>
  lookupVerse(source, { book: 'John', chapter: '1', verse, lastVerse })

test('finds one verse', () => {
  expect(look('2')).toBe('Second.')
})

test('joins a range', () => {
  expect(look('1', '3')).toBe('First. Second. Third.')
})

test('skips a verse this version leaves out of the middle', () => {
  expect(look('3', '5')).toBe('Third. Fifth.')
})

test.each([
  ['the verse', '9', undefined],
  ['the first verse', '4', '5'],
  ['the last verse', '1', '4'],
  ['an absurdly large last verse', '1', '999999999999'],
])('finds nothing when %s does not exist', (_, verse, lastVerse) => {
  expect(look(verse, lastVerse)).toBeNull()
})
