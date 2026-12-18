'use client'

import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import Button from './Button'

type ModalProps = {
  isOpen: boolean
  onClose: () => void
  title: string
  description?: string
  children: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
}

const sizeClasses = {
  sm: 'max-w-sm',
  md: 'max-w-xl',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
}

// Dialog native mengelola fokus dan tombol Escape; props terkontrol menjaga status tetap pada parent.
export default function Modal({
  children,
  description,
  footer,
  isOpen,
  onClose,
  size = 'md',
  title,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descriptionId = useId()

  // Sinkronkan prop isOpen dengan API dialog browser tanpa membuat state kedua.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isOpen && !dialog.open) dialog.showModal()
    if (!isOpen && dialog.open) dialog.close()
  }, [isOpen])

  return (
    <dialog
      aria-describedby={description ? descriptionId : undefined}
      aria-labelledby={titleId}
      className={`fixed left-1/2 top-1/2 m-0 ${isOpen ? 'flex' : 'hidden'} max-h-[80vh] w-[calc(100%-1rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-visible rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/45 backdrop:backdrop-blur-[2px] sm:w-[calc(100%-2rem)] ${sizeClasses[size]}`}
      onCancel={(event) => {
        // Parent tetap menjadi sumber status; Escape meminta parent menutup dialog.
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        // Klik pada area backdrop menutup dialog; klik pada isi dialog tidak.
        if (event.target === event.currentTarget) onClose()
      }}
      ref={dialogRef}
    >
      <header className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 px-4 py-4 sm:px-6">
        <div className="min-w-0">
          <h2 className="text-lg font-bold leading-6 text-slate-900" id={titleId}>{title}</h2>
          {description && (
            <p className="mt-1.5 text-sm leading-5 text-slate-600" id={descriptionId}>
              {description}
            </p>
          )}
        </div>
        <Button aria-label="Tutup dialog" onClick={onClose} size="small" variant="quiet">
          <X aria-hidden="true" className="h-4 w-4" />
        </Button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 text-sm leading-6 text-slate-700 sm:px-6 sm:py-5">
        {children}
      </div>

      <footer className="flex shrink-0 flex-col gap-2 rounded-b-2xl border-t border-slate-200 bg-slate-50 px-4 py-3 sm:flex-row sm:justify-end sm:px-6 [&>button]:w-full sm:[&>button]:w-auto">
        {footer ?? <Button onClick={onClose} variant="secondary">Tutup</Button>}
      </footer>
    </dialog>
  )
}
