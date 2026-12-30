import { describe, expect, test } from 'vitest'
import { initialState, parseState, reducer, selectedSlide, type Action, type Slide } from './state'

const slide = (id: string): Slide => ({
  id,
  ref: `John 1:${id}`,
  text: `Verse ${id}`,
  version: 'KJV',
})
const run = (...actions: Action[]) => actions.reduce(reducer, initialState)
const add = (id: string): Action => ({ type: 'add', slide: slide(id) })

describe('deck', () => {
  test('adding selects the new slide', () => {
    const state = run(add('1'), add('2'))
    expect(state.slides).toEqual([slide('1'), slide('2')])
    expect(selectedSlide(state)).toEqual(slide('2'))
  })

  test('selecting changes only the selection', () => {
    const before = run(add('1'), add('2'))
    expect(reducer(before, { type: 'select', id: '1' })).toEqual({ ...before, selectedId: '1' })
  })

  test.each([
    ['the next slide after removing a middle one', '2', '2', '3'],
    ['the previous slide after removing the last one', '3', '3', '2'],
    ['the same slide after removing a different one', '1', '3', '1'],
  ])('selects %s', (_, selected, removed, expected) => {
    const state = run(
      add('1'),
      add('2'),
      add('3'),
      { type: 'select', id: selected },
      { type: 'remove', id: removed }
    )
    expect(state.slides).toHaveLength(2)
    expect(state.selectedId).toBe(expected)
  })

  test('removing the only slide leaves nothing selected', () => {
    const state = run(add('1'), { type: 'remove', id: '1' })
    expect(state.slides).toEqual([])
    expect(selectedSlide(state)).toBeNull()
  })
})

describe('live', () => {
  test('going live shows the selected slide', () => {
    expect(run(add('1'), { type: 'goLive' }).live).toEqual(slide('1'))
  })

  test('going live with nothing selected changes nothing', () => {
    expect(run({ type: 'goLive' })).toEqual(initialState)
  })

  test('editing the deck never changes what is live', () => {
    const state = run(
      add('1'),
      { type: 'goLive' },
      add('2'),
      { type: 'select', id: '1' },
      { type: 'remove', id: '1' }
    )
    expect(state.live).toEqual(slide('1'))
  })

  test('blackout hides the live slide without forgetting it', () => {
    const dark = run(add('1'), { type: 'goLive' }, { type: 'toggleBlackout' })
    expect(dark).toMatchObject({ blackout: true, live: slide('1') })
    expect(reducer(dark, { type: 'toggleBlackout' }).blackout).toBe(false)
  })

  test('going live lifts a blackout', () => {
    const state = run(add('1'), { type: 'toggleBlackout' }, { type: 'goLive' })
    expect(state).toMatchObject({ blackout: false, live: slide('1') })
  })
})

describe('stepping', () => {
  const next: Action = { type: 'step', by: 1 }
  const back: Action = { type: 'step', by: -1 }
  const deck = [add('1'), add('2'), add('3')]
  const liveOn = (id: string): Action[] => [...deck, { type: 'select', id }, { type: 'goLive' }]

  test.each([
    ['forward', '1', next, '2'],
    ['back', '3', back, '2'],
    ['nowhere past the end', '3', next, '3'],
    ['nowhere before the start', '1', back, '1'],
  ])('moves %s', (_, from, step, to) => {
    const state = run(...liveOn(from), step)
    expect(state.live).toEqual(slide(to))
    expect(state.selectedId).toBe(to)
  })

  test('follows what is live, not what is selected', () => {
    expect(run(...liveOn('1'), { type: 'select', id: '3' }, next).live).toEqual(slide('2'))
  })

  test('starts with the selected slide when nothing in the deck is live', () => {
    expect(run(...deck, { type: 'select', id: '2' }, next).live).toEqual(slide('2'))
    const deleted = run(...liveOn('1'), { type: 'remove', id: '1' }, next)
    expect(deleted.live).toEqual(slide('2'))
  })

  test('lifts a blackout', () => {
    expect(run(...liveOn('1'), { type: 'toggleBlackout' }, next)).toMatchObject({
      blackout: false,
      live: slide('2'),
    })
  })

  test('does nothing with an empty deck', () => {
    expect(run(next)).toEqual(initialState)
  })
})

describe('moving a slide', () => {
  const deck = run(add('1'), add('2'), add('3'), { type: 'select', id: '1' }, { type: 'goLive' })
  const move = (id: string, to: number) => reducer(deck, { type: 'move', id, to })

  test.each([
    ['down', '1', 2, ['2', '3', '1']],
    ['up', '3', 0, ['3', '1', '2']],
    ['one place', '2', 2, ['1', '3', '2']],
    ['to where it already is', '2', 1, ['1', '2', '3']],
    ['past the end', '3', 3, ['1', '2', '3']],
    ['before the start', '1', -1, ['1', '2', '3']],
    ['that is not in the deck', '9', 0, ['1', '2', '3']],
  ])('%s', (_, id, to, order) => {
    expect(move(id, to).slides.map((s) => s.id)).toEqual(order)
  })

  test('changes neither what is live nor what is selected', () => {
    expect(move('1', 2)).toMatchObject({ live: slide('1'), selectedId: '1' })
  })

  test('changes which slide comes next', () => {
    expect(reducer(move('3', 1), { type: 'step', by: 1 }).live).toEqual(slide('3'))
  })
})

test('changing one setting keeps the others', () => {
  const state = run({ type: 'settings', patch: { maxFontPx: 120 } })
  expect(state.settings).toEqual({ ...initialState.settings, maxFontPx: 120 })
})

describe('switching version', () => {
  const source = {
    get: (_: string, __: string, verse: string) => (verse === '2' ? null : 'Modern'),
  }
  const before = run(add('1'), add('2'), { type: 'select', id: '1' }, { type: 'goLive' })
  const after = reducer(before, { type: 'switchVersion', version: 'BSB', source })

  test('changes the deck and remembers the choice', () => {
    expect(after.version).toBe('BSB')
    expect(after.slides[0]).toEqual({ ...slide('1'), text: 'Modern', version: 'BSB' })
  })

  test('leaves a slide alone if the new version does not have that verse', () => {
    expect(after.slides[1]).toEqual(slide('2'))
  })

  test('changes what is live too', () => {
    expect(after.live).toEqual(after.slides[0])
  })

  test('changes a live slide that was deleted from the deck', () => {
    const deleted = reducer(before, { type: 'remove', id: '1' })
    const switched = reducer(deleted, { type: 'switchVersion', version: 'BSB', source })
    expect(switched.live).toEqual(after.live)
  })

  test('keeps a live verse on screen if the new version does not have it', () => {
    const live = run(add('2'), { type: 'goLive' })
    const switched = reducer(live, { type: 'switchVersion', version: 'BSB', source })
    expect(switched.live).toEqual(slide('2'))
  })

  test('puts nothing live and does not lift a blackout', () => {
    const idle = run(add('1'), { type: 'toggleBlackout' })
    const switched = reducer(idle, { type: 'switchVersion', version: 'BSB', source })
    expect(switched).toMatchObject({ live: null, blackout: true })
  })
})

describe('parseState', () => {
  test('restores what was saved', () => {
    const state = run(add('1'), { type: 'goLive' }, { type: 'toggleBlackout' })
    expect(parseState(JSON.stringify(state))).toEqual(state)
  })

  test('fills in settings that an older save did not have', () => {
    const saved = JSON.stringify({ slides: [], settings: { showRef: false } })
    expect(parseState(saved).settings).toEqual({ ...initialState.settings, showRef: false })
    expect(parseState(saved).version).toBe('KJV')
  })

  test('keeps the dark look of an older save', () => {
    const settings = (dark: boolean) =>
      parseState(JSON.stringify({ slides: [], settings: { dark } })).settings
    expect(settings(false)).toEqual(initialState.settings)
    expect(settings(true)).toEqual({
      ...initialState.settings,
      background: '#0a0a0a',
      textColor: '#fafafa',
    })
  })

  test.each([null, '', '{oops', 'null', '5', '{}'])('starts fresh from %j', (json) => {
    expect(parseState(json)).toEqual(initialState)
  })
})
