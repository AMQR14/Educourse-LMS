import type { ButtonHTMLAttributes } from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger'
export type ButtonSize = 'small' | 'medium'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'rounded-full bg-blue-700 text-white hover:bg-blue-800 focus-visible:outline-blue-700',
  secondary: 'rounded-full border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 focus-visible:outline-blue-700',
  quiet: 'rounded-full bg-transparent text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 focus-visible:outline-blue-700',
  danger: 'rounded-full bg-red-700 text-white hover:bg-red-800 focus-visible:outline-red-700',
}

const sizeClasses: Record<ButtonSize, string> = {
  small: 'min-h-10 rounded-full px-3 text-sm',
  medium: 'min-h-11 rounded-full px-5 text-sm',
}

// Tombol memakai elemen HTML asli agar type, disabled, dan atribut aksesibilitas tetap tersedia.
export default function Button({
  children,
  className = '',
  size = 'medium',
  type = 'button',
  variant = 'primary',
  ...buttonProps
}: ButtonProps) {
  const classes = [
    'inline-flex shrink-0 items-center justify-center gap-2 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
    sizeClasses[size],
    variantClasses[variant],
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button className={classes} type={type} {...buttonProps}>
      {children}
    </button>
  )
}
