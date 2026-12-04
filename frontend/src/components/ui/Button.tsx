import type { ButtonHTMLAttributes } from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'quiet'
export type ButtonSize = 'small' | 'medium'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-blue-700 text-white hover:bg-blue-800 focus-visible:outline-blue-700',
  secondary: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 focus-visible:outline-blue-700',
  quiet: 'bg-transparent text-slate-600 hover:bg-slate-100 focus-visible:outline-blue-700',
}

const sizeClasses: Record<ButtonSize, string> = {
  small: 'min-h-9 rounded-md px-3 text-sm',
  medium: 'min-h-10 rounded-md px-4 text-sm',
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
