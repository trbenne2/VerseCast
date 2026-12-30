import { useEffect, useReducer } from 'react'
import VerseInput from './components/VerseInput'
import SlideList from './components/SlideList'
import SlideView from './components/SlideView'
import { parseReference } from './bible/parseReference'
import { lookupVerse } from './bible/lookupVerse'
import { LocalBibleSource } from './bible/sources/LocalBibleSource'
import sample from './data/kjv-sample.json'
import { parseState, reducer, selectedSlide, type Settings } from './state'
import { publish } from './utils/presenterBus'
import { openPresenterPopup } from './utils/openPresenterPopup'

const STORAGE_KEY = 'versecast:v1'
const source = new LocalBibleSource(sample)

export default function App() {
  const [state, dispatch] = useReducer(reducer, null, () =>
    parseState(localStorage.getItem(STORAGE_KEY))
  )
  const { slides, selectedId, live, blackout, settings } = state
  const selected = selectedSlide(state)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Saving is best effort. A full disk must not take down a live controller.
    }
  }, [state])

  useEffect(() => publish({ live, blackout, settings }), [live, blackout, settings])

  const updateSettings = (patch: Partial<Settings>) => dispatch({ type: 'settings', patch })

  function addVerse(input: string) {
    const ref = parseReference(input)
    if (!ref) return alert('Enter a verse like: John 1:1')
    const text = lookupVerse(source, ref)
    if (!text) return alert('Verse not in sample')

    const slide = {
      id: crypto.randomUUID(),
      ref: `${ref.book} ${ref.chapter}:${ref.verse}`,
      text,
      version: 'KJV',
    }
    dispatch({ type: 'add', slide })
  }

  function goLive() {
    if (!openPresenterPopup()) {
      return alert('The presenter window was blocked. Allow popups for this site and try again.')
    }
    dispatch({ type: 'goLive' })
  }

  return (
    <div className="max-w-6xl mx-auto p-4 space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => updateSettings({ dark: !settings.dark })}
          className="px-3 py-2 rounded border"
        >
          {settings.dark ? 'Light' : 'Dark'}
        </button>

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

      <VerseInput onAdd={addVerse} />

      <div className="grid md:grid-cols-2 gap-4 items-start">
        <SlideList
          slides={slides}
          selectedId={selectedId}
          liveId={live?.id}
          blackout={blackout}
          onSelect={(id) => dispatch({ type: 'select', id })}
          onDelete={(id) => dispatch({ type: 'remove', id })}
        />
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
