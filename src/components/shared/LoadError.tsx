import type { FC } from 'react'

interface LoadErrorProps {
  onRetry: () => void
  /** What didn't load, e.g. «محصولات». */
  what?: string
  className?: string
}

/** A request failed: say so and offer a retry, so it never reads as an empty store. */
const LoadError: FC<LoadErrorProps> = ({ onRetry, what, className = '' }) => (
  <div className={`py-10 text-center flex flex-col items-center gap-3 ${className}`} role="alert">
    <p className="m-0 text-[14px] text-ink-2 leading-[1.8]">
      {what ? `${what} بارگذاری نشد.` : 'بارگذاری نشد.'} اتصال اینترنت را بررسی کنید و دوباره تلاش
      کنید.
    </p>
    <button
      type="button"
      onClick={onRetry}
      className="min-h-11 px-5 rounded-full border border-rule text-[13px] text-ink transition-colors duration-[var(--dur-fast)] hover:border-ink"
    >
      تلاش دوباره
    </button>
  </div>
)

export default LoadError
