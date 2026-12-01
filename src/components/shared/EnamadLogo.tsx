import { useEffect, useRef, useState } from 'react'
import Icon from '../icons/Icon'

const SEAL_URL = 'https://trustseal.enamad.ir/?id=8956533&Code=ADDWPWeARqyb7WSJLDPnHwbjvP6Ioisl'

export default function EnamadLogo() {
  const imgRef = useRef<HTMLImageElement>(null)
  // eNamad's image server is often slow or unreachable; show a seal-shaped placeholder that
  // still links to the verification page instead of a broken-image icon.
  const [failed, setFailed] = useState(false)

  // An error before hydration never reaches React's onError.
  useEffect(() => {
    const img = imgRef.current
    if (img?.complete && img.naturalWidth === 0) setFailed(true)
  }, [])

  return (
    <a
      referrerPolicy="origin"
      target="_blank"
      href={SEAL_URL}
      aria-label="نماد اعتماد الکترونیکی لوکسرا"
    >
      {failed ? (
        <span className="grid place-items-center w-[55px] h-[55px] rounded-full border border-rule text-copper-dark">
          <Icon name="shield" size={24} />
        </span>
      ) : (
        <img
          ref={imgRef}
          referrerPolicy="origin"
          src="https://trustseal.enamad.ir/logo.aspx?id=8956533&Code=ADDWPWeARqyb7WSJLDPnHwbjvP6Ioisl"
          alt="نماد اعتماد الکترونیکی"
          width={55}
          height={55}
          loading="lazy"
          decoding="async"
          style={{ cursor: 'pointer' }}
          onError={() => setFailed(true)}
          {...{ code: 'ADDWPWeARqyb7WSJLDPnHwbjvP6Ioisl' }}
        />
      )}
    </a>
  )
}
