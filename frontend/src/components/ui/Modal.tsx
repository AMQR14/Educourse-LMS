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
}

// Dialog native mengelola fokus dan tombol Escape; props terkontrol menjaga status tetap pada parent.
export default function Modal({
  children,
  description,
  footer,
  isOpen,
  onClose,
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
      className="m-auto max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] max-w-lg border border-slate-200 bg-white p-0 text-slate-900 backdrop:bg-slate-900/40"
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
      <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900" id={titleId}>{title}</h2>
          {description && (
            <p className="mt-1 text-sm leading-5 text-slate-600" id={descriptionId}>
              {description}
            </p>
          )}
        </div>
        <Button aria-label="Tutup dialog" onClick={onClose} size="small" variant="quiet">
          <X aria-hidden="true" className="h-4 w-4" />
        </Button>
      </div>

      <div className="max-h-[60vh] overflow-y-auto px-5 py-4 text-sm leading-6 text-slate-700">
        {children}
      </div>

      <footer className="flex flex-wrap justify-end gap-2 border-t border-slate-200 px-5 py-3">
        {footer ?? <Button onClick={onClose} variant="secondary">Tutup</Button>}
      </footer>
    </dialog>
  )
}
