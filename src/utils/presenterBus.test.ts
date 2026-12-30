import { afterEach, expect, test, vi } from 'vitest'
import { initialState } from '../state'
import { publish, subscribe, type Presentation } from './presenterBus'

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
