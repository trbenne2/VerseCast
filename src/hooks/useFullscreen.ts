import { useCallback, useEffect, useRef, useState } from 'react'

export function useFullscreen() {
  const [isFullscreen, setIsFullscreen] = useState(false)
  const targetRef = useRef<HTMLDivElement | null>(null)
  const enter = useCallback(() => {
    if (targetRef.current && !document.fullscreenElement)
      targetRef.current.requestFullscreen?.().catch(() => {})
  }, [])
  const exit = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen?.()
  }, [])
  useEffect(() => {
    const h = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', h)
    return () => document.removeEventListener('fullscreenchange', h)
  }, [])
  return { targetRef, isFullscreen, enter, exit } as const
}
