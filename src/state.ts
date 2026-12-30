export type Slide = { id: string; ref: string; text: string; version: string }
export type Settings = { dark: boolean; maxFontPx: number; padded: boolean; showRef: boolean }

export type State = {
  slides: Slide[]
  /** What the operator is looking at. */
  selectedId: string | null
  /** What the audience is looking at. A copy, so deleting a slide cannot blank the screen. */
  live: Slide | null
  /** Hides `live` without forgetting it. */
  blackout: boolean
  settings: Settings
}

export type Action =
  | { type: 'add'; slide: Slide }
  | { type: 'select'; id: string }
  | { type: 'remove'; id: string }
  | { type: 'goLive' }
  | { type: 'toggleBlackout' }
  | { type: 'settings'; patch: Partial<Settings> }

export const initialState: State = {
  slides: [],
  selectedId: null,
  live: null,
  blackout: false,
  settings: { dark: false, maxFontPx: 96, padded: true, showRef: true },
}

export function selectedSlide(state: State): Slide | null {
  return state.slides.find((s) => s.id === state.selectedId) ?? null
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
    case 'goLive': {
      const live = selectedSlide(state)
      return live ? { ...state, live, blackout: false } : state
    }
    case 'toggleBlackout':
      return { ...state, blackout: !state.blackout }
    case 'settings':
      return { ...state, settings: { ...state.settings, ...action.patch } }
  }
}

/** Reads saved state, falling back to a fresh start if it is missing or unreadable. */
export function parseState(json: string | null): State {
  try {
    const saved = JSON.parse(json ?? '')
    if (!Array.isArray(saved.slides)) return initialState
    return {
      ...initialState,
      ...saved,
      settings: { ...initialState.settings, ...saved.settings },
    }
  } catch {
    return initialState
  }
}
