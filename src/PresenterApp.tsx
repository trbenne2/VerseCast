import { useEffect, useState } from 'react'
import SlideView from './components/SlideView'
import { useStepKeys } from './hooks/useStepKeys'
import { sendStep, subscribe, type Presentation } from './utils/presenterBus'

export default function PresenterApp() {
  const [presentation, setPresentation] = useState<Presentation | null>(null)
  useEffect(() => subscribe(setPresentation), [])
  useStepKeys(sendStep)

  // The page itself is black, so drawing nothing is a blackout.
  if (!presentation?.live || presentation.blackout) return null
  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <SlideView slide={presentation.live} settings={presentation.settings} />
    </div>
  )
}
