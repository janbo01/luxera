import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'

export type ButtonVariant = 'primary' | 'ghost' | 'link' | 'icon' | 'small'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  isLoading?: boolean
  children: ReactNode
}

const BASE =
  'inline-flex items-center gap-2.5 min-h-[48px] font-medium border rounded-full transition-all duration-[var(--dur-fast)] cursor-pointer [&>svg]:w-3.5 [&>svg]:h-3.5 [&>svg]:shrink-0 [&_.arr]:inline-block [&_.arr]:w-4 [&_.arr]:h-4 [&_.arr]:transition-transform [&:hover_.arr]:-translate-x-[3px] disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none'

export const BTN_CLS = `${BASE} px-6 py-3.5 text-[15px] border-ink bg-ink text-bg hover:bg-plum hover:border-plum hover:-translate-y-px`
export const BTN_GHOST_CLS = `${BASE} px-6 py-3.5 text-[15px] border-ink bg-transparent text-ink hover:bg-ink hover:text-bg hover:-translate-y-px`

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: BTN_CLS,
  ghost: BTN_GHOST_CLS,
  link: 'inline-flex items-center gap-2.5 pb-1 border-b border-ink bg-transparent text-ink text-[14px] rounded-none transition-all duration-[var(--dur-fast)] cursor-pointer hover:text-plum hover:border-plum disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none',
  icon: 'w-11 h-11 rounded-full grid place-items-center bg-bg-2 text-ink border-none transition-colors duration-[var(--dur-fast)] cursor-pointer hover:bg-plate shrink-0 disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none',
  small: `${BASE} px-[18px] py-2.5 text-[13px] border-ink bg-ink text-bg hover:bg-plum hover:border-plum hover:-translate-y-px`,
}

const Spinner = () => (
  <svg
    className="animate-spin w-3.5 h-3.5 shrink-0"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
    />
  </svg>
)

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { variant = 'primary', className = '', isLoading = false, disabled, children, ...rest },
    ref,
  ) => {
    const base = VARIANT_CLASS[variant]
    return (
      <button
        ref={ref}
        className={`${base}${className ? ` ${className}` : ''}`}
        disabled={disabled || isLoading}
        aria-busy={isLoading || undefined}
        {...rest}
      >
        {isLoading && <Spinner />}
        {children}
      </button>
    )
  },
)

Button.displayName = 'Button'
