import { useLayoutEffect, useRef } from 'react'
import { FONTS } from '../fonts'
import '../fonts.css'
import type { Settings, Slide } from '../state'
import { fitFontSize } from '../utils/fitFontSize'

const MIN_FONT_PX = 24

/**
 * Draws a slide on a fixed 1920x1080 canvas that the SVG scales to fill its parent, so the
 * preview and the popup always break lines in the same places.
 */
export default function SlideView({ slide, settings }: { slide: Slide; settings: Settings }) {
  const { background, textColor, font, maxFontPx, padded, showRef } = settings
  const contentRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    // Measure inside the padding: browsers do not count text sitting in padding as overflow.
    const content = contentRef.current!
    const fits = (px: number) => {
      content.style.fontSize = `${px}px`
      return (
        content.scrollHeight <= content.clientHeight && content.scrollWidth <= content.clientWidth
      )
    }
    const fit = () => {
      content.style.fontSize = `${fitFontSize(maxFontPx, MIN_FONT_PX, fits)}px`
    }
    fit()
    // A font that is still loading takes up different room once it arrives.
    document.fonts.addEventListener('loadingdone', fit)
    return () => document.fonts.removeEventListener('loadingdone', fit)
  }, [slide, font, maxFontPx, padded, showRef])

  return (
    <svg viewBox="0 0 1920 1080" style={{ display: 'block', width: '100%', height: '100%' }}>
      <foreignObject width="1920" height="1080">
        <div
          data-testid="slide"
          style={{
            boxSizing: 'border-box',
            width: 1920,
            height: 1080,
            padding: padded ? 144 : 36,
            background,
            color: textColor,
            fontFamily: FONTS[font],
            fontWeight: 600,
            lineHeight: 1.15,
            textAlign: 'center',
          }}
        >
          <div
            ref={contentRef}
            style={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              // "safe" keeps overflow at the bottom, where scrollHeight can see it.
              justifyContent: 'safe center',
            }}
          >
            <p style={{ margin: 0, textWrap: 'balance' }}>{slide.text}</p>
            {showRef && (
              <p style={{ margin: '0.5em 0 0', fontSize: 'max(0.45em, 28px)', opacity: 0.7 }}>
                {slide.ref} · {slide.version}
              </p>
            )}
          </div>
        </div>
      </foreignObject>
    </svg>
  )
}
