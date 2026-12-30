import { lookupVerse, type BibleSource } from './bible/lookupVerse'
import { parseReference } from './bible/parseReference'

export type Slide = { id: string; ref: string; text: string; version: string }
export type Settings = {
  background: string
  textColor: string
  /** A key of `FONTS`. */
  font: string
  maxFontPx: number
  padded: boolean
  showRef: boolean
}

/** One slide forward or back. */
export type Step = 1 | -1

export type State = {
  slides: Slide[]
  /** What the operator is looking at. */
  selectedId: string | null
  /** What the audience is looking at. A copy, so deleting a slide cannot blank the screen. */
  live: Slide | null
  /** Hides `live` without forgetting it. */
  blackout: boolean
  /** The Bible version for the deck and for new slides. */
  version: string
  settings: Settings
}

export type Action =
  | { type: 'add'; slide: Slide }
  | { type: 'select'; id: string }
  | { type: 'remove'; id: string }
  | { type: 'move'; id: string; to: number }
  | { type: 'goLive' }
  | { type: 'step'; by: Step }
  | { type: 'toggleBlackout' }
  | { type: 'switchVersion'; version: string; source: BibleSource }
  | { type: 'settings'; patch: Partial<Settings> }

export const initialState: State = {
  slides: [],
  selectedId: null,
  live: null,
  blackout: false,
  version: 'KJV',
  settings: {
    background: '#ffffff',
    textColor: '#111111',
    font: 'Sans serif',
    maxFontPx: 96,
    padded: true,
    showRef: true,
  },
}

export function selectedSlide(state: State): Slide | null {
  return state.slides.find((s) => s.id === state.selectedId) ?? null
}

/** The same verse in another version, or the same slide if that version leaves the verse out. */
function inVersion(slide: Slide, version: string, source: BibleSource): Slide {
  const ref = parseReference(slide.ref)
  const text = ref && lookupVerse(source, ref)
  return text ? { ...slide, text, version } : slide
}

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'add':
      return {
        ...state,
        slides: [...state.slides, action.slide],
        selectedId: action.slide.id,
      }
    case 'select':
      return { ...state, selectedId: action.id }
    case 'remove': {
      const index = state.slides.findIndex((s) => s.id === action.id)
      const slides = state.slides.filter((s) => s.id !== action.id)
      if (state.selectedId !== action.id) return { ...state, slides }
      const neighbour = slides[index] ?? slides[index - 1]
      return { ...state, slides, selectedId: neighbour?.id ?? null }
    }
    case 'move': {
      const slide = state.slides.find((s) => s.id === action.id)
      if (!slide || !state.slides[action.to]) return state
      const slides = state.slides.filter((s) => s !== slide)
      slides.splice(action.to, 0, slide)
      return { ...state, slides }
    }
    case 'goLive': {
      const live = selectedSlide(state)
      return live ? { ...state, live, blackout: false } : state
    }
    case 'step': {
      const index = state.slides.findIndex((s) => s.id === state.live?.id)
      // If nothing in the deck is live yet, start with the selected slide.
      const live = index < 0 ? selectedSlide(state) : state.slides[index + action.by]
      return live ? { ...state, live, selectedId: live.id, blackout: false } : state
    }
    case 'toggleBlackout':
      return { ...state, blackout: !state.blackout }
    case 'switchVersion': {
      const { version, source } = action
      return {
        ...state,
        version,
        slides: state.slides.map((s) => inVersion(s, version, source)),
        live: state.live && inVersion(state.live, version, source),
      }
    }
    case 'settings':
      return { ...state, settings: { ...state.settings, ...action.patch } }
  }
}

/** Reads saved state, falling back to a fresh start if it is missing or unreadable. */
export function parseState(json: string | null): State {
  try {
    const saved = JSON.parse(json ?? '')
    if (!Array.isArray(saved.slides)) return initialState
    // Older saves had a dark switch instead of colors.
    const { dark, ...settings } = saved.settings ?? {}
    const darkColors = dark && { background: '#0a0a0a', textColor: '#fafafa' }
    return {
      ...initialState,
      ...saved,
      settings: { ...initialState.settings, ...darkColors, ...settings },
    }
  } catch {
    return initialState
  }
}
