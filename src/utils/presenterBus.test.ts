import { afterEach, expect, test, vi } from 'vitest'
import { initialState } from '../state'
import { onStep, publish, sendStep, subscribe, type Presentation } from './presenterBus'

const show = (text: string): Presentation => ({
  live: { id: '1', ref: 'John 1:1', text, version: 'KJV' },
  blackout: false,
  settings: initialState.settings,
})

const cleanups: (() => void)[] = []
afterEach(() => cleanups.splice(0).forEach((stop) => stop()))

test('an open popup receives changes', async () => {
  const onState = vi.fn()
  cleanups.push(subscribe(onState))
  cleanups.push(publish(show('first')))
  await vi.waitFor(() =>
    expect(onState).toHaveBeenLastCalledWith(expect.objectContaining(show('first')))
  )
})

test('a popup that loads late receives the current state', async () => {
  cleanups.push(publish(show('already live')))
  const onState = vi.fn()
  cleanups.push(subscribe(onState))
  await vi.waitFor(() =>
    expect(onState).toHaveBeenLastCalledWith(expect.objectContaining(show('already live')))
  )
})

test('a stopped controller no longer answers', async () => {
  publish(show('old'))()
  cleanups.push(publish(show('new')))
  const onState = vi.fn()
  cleanups.push(subscribe(onState))
  await vi.waitFor(() => expect(onState).toHaveBeenCalled())
  expect(onState).not.toHaveBeenCalledWith(expect.objectContaining(show('old')))
})

test('the popup can ask for the next or previous slide', async () => {
  const step = vi.fn()
  cleanups.push(onStep(step))
  sendStep(1)
  sendStep(-1)
  await vi.waitFor(() => expect(step.mock.calls).toEqual([[1], [-1]]))
})
