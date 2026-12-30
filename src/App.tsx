import { useCallback, useEffect, useReducer } from 'react'
import VerseInput from './components/VerseInput'
import SlideList from './components/SlideList'
import SlideView from './components/SlideView'
import { formatReference, parseReference } from './bible/parseReference'
import { lookupVerse, type BibleSource } from './bible/lookupVerse'
import { VERSIONS } from './bible/versions'
import { FONTS } from './fonts'
import { useStepKeys } from './hooks/useStepKeys'
import { useVersion } from './hooks/useVersion'
import { parseState, reducer, selectedSlide, type Settings } from './state'
import { onStep, publish } from './utils/presenterBus'
import { openPresenterPopup } from './utils/openPresenterPopup'

const STORAGE_KEY = 'versecast:v1'
// About 38px on a 1080p screen. Any longer and the text is too small to read from a distance.
const MAX_SLIDE_CHARS = 1500

export default function App() {
  const [state, dispatch] = useReducer(reducer, null, () =>
    parseState(localStorage.getItem(STORAGE_KEY))
  )
  const { slides, selectedId, live, blackout, settings } = state
  const selected = selectedSlide(state)

  const switchVersion = useCallback(
    (version: string, source: BibleSource) => dispatch({ type: 'switchVersion', version, source }),
    []
  )
  const bible = useVersion(state.version, switchVersion)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Saving is best effort. A full disk must not take down a live controller.
    }
  }, [state])

  useEffect(() => publish({ live, blackout, settings }), [live, blackout, settings])

  const updateSettings = (patch: Partial<Settings>) => dispatch({ type: 'settings', patch })

  function addVerse(input: string): string | null {
    const ref = parseReference(input)
    if (!ref) return 'Type a verse like John 3:16.'

    const name = formatReference(ref)
    const text = bible.source && lookupVerse(bible.source, ref)
    if (!text) return `${name} is not in the ${bible.version}.`
    if (text.length > MAX_SLIDE_CHARS) return `${name} is too long for one slide. Try fewer verses.`

    const slide = { id: crypto.randomUUID(), ref: name, text, version: bible.version }
    dispatch({ type: 'add', slide })
    return null
  }

  function showPopup(): boolean {
    const opened = openPresenterPopup()
    if (!opened) {
      alert('The presenter window was blocked. Allow popups for this site and try again.')
    }
    return opened
  }

  function goLive() {
    if (showPopup()) dispatch({ type: 'goLive' })
  }

  useStepKeys((by) => {
    if (slides.length > 0 && showPopup()) dispatch({ type: 'step', by })
  })
  // The popup has the keyboard after F11, so it passes its key presses on.
  useEffect(() => onStep((by) => dispatch({ type: 'step', by })), [])

  return (
    <div className="max-w-6xl mx-auto p-4 space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-sm">
          Max font
          <input
            type="range"
            min={48}
            max={180}
            step={2}
            value={settings.maxFontPx}
            onChange={(e) => updateSettings({ maxFontPx: e.target.valueAsNumber })}
          />
          <span className="tabular-nums">{settings.maxFontPx}px</span>
        </label>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={settings.padded}
            onChange={(e) => updateSettings({ padded: e.target.checked })}
          />
          Padding
        </label>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={settings.showRef}
            onChange={(e) => updateSettings({ showRef: e.target.checked })}
          />
          Show ref
        </label>

        <button
          onClick={goLive}
          disabled={!selected}
          className="px-3 py-2 rounded bg-zinc-900 text-white disabled:opacity-40"
        >
          Go live
        </button>

        <button
          onClick={() => dispatch({ type: 'toggleBlackout' })}
          aria-pressed={blackout}
          className={`px-3 py-2 rounded border ${blackout ? 'bg-red-600 text-white' : ''}`}
        >
          Blackout
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <label className="flex items-center gap-2">
          Version
          <select
            className="border rounded px-3 py-2"
            value={bible.version}
            onChange={(e) => bible.pick(e.target.value)}
          >
            {Object.entries(VERSIONS).map(([id, name]) => (
              <option key={id} value={id}>
                {name} ({id})
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2">
          Font
          <select
            className="border rounded px-3 py-2"
            value={settings.font}
            onChange={(e) => updateSettings({ font: e.target.value })}
          >
            {Object.keys(FONTS).map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2">
          Background
          <input
            type="color"
            value={settings.background}
            onChange={(e) => updateSettings({ background: e.target.value })}
          />
        </label>
        <label className="flex items-center gap-2">
          Text color
          <input
            type="color"
            value={settings.textColor}
            onChange={(e) => updateSettings({ textColor: e.target.value })}
          />
        </label>
        <button
          onClick={() =>
            updateSettings({ background: settings.textColor, textColor: settings.background })
          }
          className="px-3 py-2 rounded border"
        >
          Swap colors
        </button>
        {bible.failed && (
          <p role="alert" className="text-red-700">
            Could not load the {bible.version}.{' '}
            <button className="underline" onClick={() => bible.pick(bible.version)}>
              Try again
            </button>
          </p>
        )}
      </div>

      <VerseInput ready={bible.source !== null} onAdd={addVerse} />

      <div className="grid md:grid-cols-2 gap-4 items-start">
        <div className="space-y-2">
          <SlideList
            slides={slides}
            selectedId={selectedId}
            live={live}
            blackout={blackout}
            onSelect={(id) => dispatch({ type: 'select', id })}
            onDelete={(id) => dispatch({ type: 'remove', id })}
            onMove={(id, to) => dispatch({ type: 'move', id, to })}
          />
          {slides.length > 1 && (
            <p className="text-xs opacity-60">Press ← or → to change the live slide.</p>
          )}
        </div>
        {selected ? (
          <div className="aspect-video border rounded-2xl overflow-hidden">
            <SlideView slide={selected} settings={settings} />
          </div>
        ) : (
          <div className="border rounded p-6 opacity-70">Add a verse to see a preview.</div>
        )}
      </div>
    </div>
  )
}
