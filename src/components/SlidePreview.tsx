export default function SlidePreview({
  text, refText, fontPx, showRef, padded, dark,
}: { text?: string; refText?: string; fontPx: number; showRef: boolean; padded: boolean; dark: boolean }) {
  if (!text) return <div className="border rounded p-6 opacity-70">Add a verse to see a preview.</div>
  return (
    <div className={`h-72 border rounded-2xl overflow-hidden ${dark ? 'bg-zinc-900 text-zinc-50' : 'bg-white text-zinc-900'}`}>
      <div className={`w-full h-full flex items-center justify-center ${padded ? 'p-10' : 'p-0'}`}>
        <div className="max-w-4xl text-center leading-tight" style={{ fontSize: fontPx }}>
          <p className="font-medium">{text}</p>
          {showRef && <p className="mt-6 opacity-70 text-base">{refText} · KJV</p>}
        </div>
      </div>
    </div>
  )
}
