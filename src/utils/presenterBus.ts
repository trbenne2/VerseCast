export const PRESENTER_CH = 'scripture-presenter'

export type PresenterMsg =
  | { type: 'INIT'; payload: { ready: boolean } }
  | { type: 'SET_PROGRAM'; payload: { verseRef: string; text: string; version: string } }
  | { type: 'BLACKOUT'; payload: { on: boolean } }
  | { type: 'THEME'; payload: { dark: boolean } }
  | { type: 'FONT'; payload: { px: number } }
  | { type: 'PADDING'; payload: { padded: boolean } }
  | { type: 'SHOW_REF'; payload: { show: boolean } }

export function makeBus() {
  return new BroadcastChannel(PRESENTER_CH) as BroadcastChannel & {
    postMessage: (msg: PresenterMsg) => void
  }
}
