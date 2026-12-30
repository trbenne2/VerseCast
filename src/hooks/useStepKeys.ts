import { useEffect } from 'react'
import type { Step } from '../state'

// Most clickers send Page Up and Page Down.
const STEPS: Record<string, Step> = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }

/** Calls `onStep` when a next or previous key is pressed anywhere in the window. */
export function useStepKeys(onStep: (by: Step) => void) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const by = STEPS[e.key]
      if (!by || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return

      // While a verse is being typed, the arrows belong to the text cursor.
      const { target } = e
      if (target instanceof HTMLInputElement && target.type === 'text' && target.value) return

      // The font slider and version list also use these keys. Up and down still work for them.
      e.preventDefault()
      if (!e.repeat) onStep(by)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onStep])
}
