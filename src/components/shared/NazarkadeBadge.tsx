import { useEffect, useRef, useState } from 'react'

// Nazarkade's review badge. Their embed.js only creates this iframe and resizes it via
// postMessage; it's done here directly so no third-party script needs a place in
// script-src (astro.config.mjs only allows the iframe through frame-src).
// Nazarkade serves the badge only to luxera.ir (by Referer); anywhere else, localhost
// included, it posts widget-unavailable and the About page drops the whole block.
// The iframe loads eagerly: LOAD_TIMEOUT starts at mount, so a lazy one that was still
// offscreen would time out and hide itself before it ever loaded.
const ORIGIN = 'https://widget.nazarkade.com'
const KEY = '55fc8c34b4e9b3dd935a33c68688e0d8'
const SRC = `${ORIGIN}/v2/embed.php?key=${KEY}&nk_widget_contract=6`
const LOAD_TIMEOUT = 12500

type State = 'loading' | 'ready' | 'failed'

export default function NazarkadeBadge({ onFail }: { onFail?: () => void }) {
  const frameRef = useRef<HTMLIFrameElement>(null)
  const [state, setState] = useState<State>('loading')
  const [height, setHeight] = useState(125)

  useEffect(() => {
    const timer = window.setTimeout(
      () => setState((s) => (s === 'loading' ? 'failed' : s)),
      LOAD_TIMEOUT,
    )
    const onMessage = (event: MessageEvent) => {
      const msg = event.data
      if (event.origin !== ORIGIN || event.source !== frameRef.current?.contentWindow || !msg)
        return
      if (msg.type === 'nazarkade:widget-ready') {
        window.clearTimeout(timer)
        setState('ready')
      }
      if (msg.type === 'nazarkade:widget-unavailable') setState('failed')
      if (msg.type === 'nazarkade:resize' && msg.height >= 80 && msg.height <= 1200)
        setHeight(msg.height)
    }
    window.addEventListener('message', onMessage)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('message', onMessage)
    }
  }, [])

  useEffect(() => {
    if (state === 'failed') onFail?.()
  }, [state, onFail])

  if (state === 'failed') return null

  return (
    <iframe
      ref={frameRef}
      src={SRC}
      title="نظرات مشتریان لوکسرا در نظرکده"
      width={110}
      height={height}
      scrolling="no"
      onError={() => setState('failed')}
      className="block border-0 overflow-hidden transition-opacity duration-300"
      style={{ width: 110, height, opacity: state === 'ready' ? 1 : 0 }}
    />
  )
}
