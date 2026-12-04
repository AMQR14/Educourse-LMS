import type { InputHTMLAttributes } from 'react'

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & {
  id: string
  label: string
  hint?: string
  error?: string
  wrapperClassName?: string
}

// Input menghubungkan label dan pesan bantuan ke kolom supaya jelas bagi semua pengguna.
export default function Input({
  error,
  hint,
  id,
  label,
  className = '',
  wrapperClassName = '',
  ...inputProps
}: InputProps) {
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [hint && !error ? hintId : '', error ? errorId : ''].filter(Boolean).join(' ')

  return (
    <div className={`w-full ${wrapperClassName}`.trim()}>
      <label className="mb-1.5 block text-sm font-medium text-slate-800" htmlFor={id}>
        {label}
      </label>
      <input
        aria-describedby={describedBy || undefined}
        aria-invalid={error ? true : undefined}
        className={`block min-h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${className}`.trim()}
        id={id}
        {...inputProps}
      />
      {hint && !error && (
        <p className="mt-1.5 text-xs leading-5 text-slate-500" id={hintId}>
          {hint}
        </p>
      )}
      {error && (
        <p className="mt-1.5 text-xs leading-5 text-red-700" id={errorId}>
          {error}
        </p>
      )}
    </div>
  )
}
