import { useState, useCallback, useEffect, useRef } from 'react'
import VerseInput from './components/VerseInput'
import SlideList from './components/SlideList'
import SlidePreview from './components/SlidePreview'
import Presenter from './components/Presenter'
import { parseReference } from './bible/parseReference'
import { lookupVerse } from './bible/lookupVerse'
import { LocalBibleSource } from './bible/sources/LocalBibleSource'
import sample from './data/kjv-sample.json'
import { makeBus } from './utils/presenterBus'
import { openPresenterPopup } from './utils/openPresenterPopup'

const source = new LocalBibleSource(sample as any)
export type Slide = { id: string; ref: string; text: string }

export default function App() {
  const [slides, setSlides] = useState<Slide[]>([])
  const [activeIdx, setActiveIdx] = useState(0)
  const [fontPx, setFontPx] = useState(64)
  const [showRef, setShowRef] = useState(true)
  const [padded, setPadded] = useState(true)
  const [dark, setDark] = useState(false)
  const active = slides[activeIdx]

  const addByRef = useCallback((input: string) => {
    const parsed = parseReference(input)
    if (!parsed) return alert('Enter a verse like: John 1:1')
    const text = lookupVerse(source as any, parsed)
    if (!text) return alert('Verse not in sample')

    const newSlide: Slide = {
      id: crypto.randomUUID(),
      ref: `${parsed.book} ${parsed.chapter}:${parsed.verse}`,
      text,
    }

    setSlides(prev => {
      const next = [...prev, newSlide]
      setActiveIdx(next.length - 1)
      return next
    })
  }, [])

  const busRef = useRef<BroadcastChannel | null>(null)
  const popupRef = useRef<Window | null>(null)
  const [presenterReady, setPresenterReady] = useState(false)
  const pendingMsgs = useRef<any[]>([])

  useEffect(() => {
    const bus = makeBus()
    busRef.current = bus

    const onMsg = (e: MessageEvent) => {
      if (e?.data?.type === 'INIT') {
        setPresenterReady(true)
        pendingMsgs.current.forEach(m => bus.postMessage(m))
        pendingMsgs.current = []
      }
    }
    bus.addEventListener('message', onMsg)

    return () => {
      bus.removeEventListener('message', onMsg)
      bus.close()
      busRef.current = null
    }
  }, [])

  function ensurePopup() {
    if (!popupRef.current || popupRef.current.closed) {
      setPresenterReady(false)
      popupRef.current = openPresenterPopup()
    }
  }

  function sendOrQueue(msg: any) {
    const bus = busRef.current
    if (!bus) return
    if (presenterReady) bus.postMessage(msg)
    else pendingMsgs.current.push(msg)
  }

  function pushProgram(refText: string, verseText: string, version = 'KJV') {
    ensurePopup()
    sendOrQueue({ type: 'THEME',    payload: { dark } })
    sendOrQueue({ type: 'FONT',     payload: { px: fontPx } })
    sendOrQueue({ type: 'PADDING',  payload: { padded } })
    sendOrQueue({ type: 'SHOW_REF', payload: { show: showRef } })
    sendOrQueue({ type: 'SET_PROGRAM', payload: { verseRef: refText, text: verseText, version } })
  }

  useEffect(() => { sendOrQueue({ type: 'THEME', payload: { dark } }) }, [dark])
  useEffect(() => { sendOrQueue({ type: 'FONT', payload: { px: fontPx } }) }, [fontPx])
  useEffect(() => { sendOrQueue({ type: 'PADDING', payload: { padded } }) }, [padded])
  useEffect(() => { sendOrQueue({ type: 'SHOW_REF', payload: { show: showRef } }) }, [showRef])

  return (
    <div className={dark ? 'dark' : ''}>
      <div className="max-w-6xl mx-auto p-4 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => setDark(d => !d)} className="px-3 py-2 rounded border">
            {dark ? 'Light' : 'Dark'}
          </button>

          <label className="flex items-center gap-2 text-sm">
            Font
            <input type="range" min={32} max={120} step={2} value={fontPx} onChange={e => setFontPx(parseInt(e.target.value))} />
            <span className="tabular-nums">{fontPx}px</span>
          </label>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={padded} onChange={e => setPadded(e.target.checked)} />
            Padding
          </label>

          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={showRef} onChange={e => setShowRef(e.target.checked)} />
            Show ref
          </label>

          <button
            onClick={() => {
              const s = slides[activeIdx]
              if (!s) return alert('Add at least one verse first.')
              pushProgram(s.ref, s.text, 'KJV')
            }}
            className="px-3 py-2 rounded bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
          >
            Present (Popup)
          </button>

        </div>

        <VerseInput onAdd={addByRef} />
        <div className="grid md:grid-cols-2 gap-4">
          <SlideList slides={slides} onDelete={id => setSlides(s => s.filter(x => x.id !== id))} />
          <SlidePreview text={active?.text} refText={active?.ref} fontPx={fontPx} showRef={showRef} padded={padded} dark={dark} />
        </div>

        <Presenter
          slides={slides}
          activeIdx={activeIdx}
          setActiveIdx={setActiveIdx}
          controls={{ fontPx, setFontPx, showRef, setShowRef, padded, setPadded, dark, setDark }}
        />
      </div>
    </div>
  )
}
