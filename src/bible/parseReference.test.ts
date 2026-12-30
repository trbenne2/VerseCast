import { describe, expect, test } from 'vitest'
import { ALIASES } from './aliases'
import { normalizeBook } from './normalizeBook'
import { formatReference, parseReference } from './parseReference'

describe('normalizeBook', () => {
  const books = [...new Set(Object.values(ALIASES))]

  test('knows all 66 books by their full name', () => {
    expect(books).toHaveLength(66)
    expect(books.filter((book) => normalizeBook(book) !== book)).toEqual([])
  })

  test('resolves every alias to its own book', () => {
    const wrong = Object.keys(ALIASES).filter((alias) => normalizeBook(alias) !== ALIASES[alias])
    expect(wrong).toEqual([])
  })

  test.each([
    ['ps', 'Psalm'],
    ['1sam', '1 Samuel'],
    [' 1  Sam. ', '1 Samuel'],
    ['II Timothy', '2 Timothy'],
    ['First John', '1 John'],
    ['Isaiah', 'Isaiah'],
    ['Song of Songs', 'Song of Solomon'],
    ['Reve', 'Revelation'],
  ])('reads %j as %s', (input, book) => {
    expect(normalizeBook(input)).toBe(book)
  })

  test.each(['Jo', 'Ph', '1', '', '.', 'Hezekiah'])(
    'rejects unclear or unknown name %j',
    (input) => {
      expect(normalizeBook(input)).toBeNull()
    }
  )
})

describe('parseReference', () => {
  test.each([
    ['John 3:16', { book: 'John', chapter: '3', verse: '16' }],
    ['john 3:16', { book: 'John', chapter: '3', verse: '16' }],
    ['Ps 23:4', { book: 'Psalm', chapter: '23', verse: '4' }],
    ['  1   Sam 3:4 ', { book: '1 Samuel', chapter: '3', verse: '4' }],
  ])('parses %j', (input, ref) => {
    expect(parseReference(input)).toEqual(ref)
  })

  test.each(['John 1:1-5', 'jn 1:1 - 5', 'John 1:1\u20135', 'John 1:1\u20145'])(
    'parses range %j',
    (input) => {
      expect(parseReference(input)).toEqual({
        book: 'John',
        chapter: '1',
        verse: '1',
        lastVerse: '5',
      })
    }
  )

  test('treats a range of one verse as that verse', () => {
    expect(parseReference('John 1:5-5')).toEqual({ book: 'John', chapter: '1', verse: '5' })
  })

  test.each(['John 1:5-1', 'John 1:1-', 'John 1:50-2:3', 'John 1:1-2-3'])(
    'rejects range %j',
    (input) => {
      expect(parseReference(input)).toBeNull()
    }
  )

  test.each(['', 'John', 'John 3', '3:16', 'Hezekiah 3:16'])('rejects %j', (input) => {
    expect(parseReference(input)).toBeNull()
  })
})

test.each(['1 John 4:8', 'John 1:1-5'])('formatReference writes %j the way it is read', (name) => {
  expect(formatReference(parseReference(name)!)).toBe(name)
})
