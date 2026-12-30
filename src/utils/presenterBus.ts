import type { Settings, Slide, Step } from '../state'

const CHANNEL = 'scripture-presenter'

/** Everything the popup needs to draw the audience screen. */
export type Presentation = { live: Slide | null; blackout: boolean; settings: Settings }

type PresenterMsg =
  { type: 'INIT' } | ({ type: 'STATE' } & Presentation) | { type: 'STEP'; by: Step }

/** Controller side: sends now, and again whenever a popup loads. Returns a stop function. */
export function publish(presentation: Presentation): () => void {
  const bus = new BroadcastChannel(CHANNEL)
  const send = () => bus.postMessage({ type: 'STATE', ...presentation } satisfies PresenterMsg)
  bus.onmessage = (e: MessageEvent<PresenterMsg>) => {
    if (e.data.type === 'INIT') send()
  }
  send()
  return () => bus.close()
}

/** Popup side: asks for the current state, then follows changes. Returns a stop function. */
export function subscribe(onState: (presentation: Presentation) => void): () => void {
  const bus = new BroadcastChannel(CHANNEL)
  bus.onmessage = (e: MessageEvent<PresenterMsg>) => {
    if (e.data.type === 'STATE') onState(e.data)
  }
  bus.postMessage({ type: 'INIT' } satisfies PresenterMsg)
  return () => bus.close()
}

/** Popup side: asks the controller for the next or previous slide. */
export function sendStep(by: Step): void {
  const bus = new BroadcastChannel(CHANNEL)
  bus.postMessage({ type: 'STEP', by } satisfies PresenterMsg)
  bus.close()
}

/** Controller side: listens for steps from the popup. Returns a stop function. */
export function onStep(step: (by: Step) => void): () => void {
  const bus = new BroadcastChannel(CHANNEL)
  bus.onmessage = (e: MessageEvent<PresenterMsg>) => {
    if (e.data.type === 'STEP') step(e.data.by)
  }
  return () => bus.close()
}
