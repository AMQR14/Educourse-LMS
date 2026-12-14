'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import Button from './Button'
import Modal from './Modal'

type ConfirmOptions = {
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'primary' | 'danger'
}

type ConfirmFunction = (options: ConfirmOptions) => Promise<boolean>

const ConfirmContext = createContext<ConfirmFunction | null>(null)

export function ConfirmDialogProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<ConfirmOptions | null>(null)
  const resolveRequest = useRef<((confirmed: boolean) => void) | null>(null)

  const confirm = useCallback<ConfirmFunction>((options) => new Promise((resolve) => {
    resolveRequest.current?.(false)
    resolveRequest.current = resolve
    setRequest(options)
  }), [])

  const finish = useCallback((confirmed: boolean) => {
    resolveRequest.current?.(confirmed)
    resolveRequest.current = null
    setRequest(null)
  }, [])

  useEffect(() => () => {
    resolveRequest.current?.(false)
    resolveRequest.current = null
  }, [])

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal
        footer={
          <>
            <Button onClick={() => finish(false)} variant="secondary">
              {request?.cancelLabel ?? 'Batal'}
            </Button>
            <Button onClick={() => finish(true)} variant={request?.tone === 'danger' ? 'danger' : 'primary'}>
              {request?.confirmLabel ?? 'Lanjutkan'}
            </Button>
          </>
        }
        isOpen={Boolean(request)}
        onClose={() => finish(false)}
        size="sm"
        title={request?.title ?? 'Konfirmasi'}
      >
        <p>{request?.message}</p>
      </Modal>
    </ConfirmContext.Provider>
  )
}

export function useConfirm(): ConfirmFunction {
  const confirm = useContext(ConfirmContext)
  if (!confirm) throw new Error('useConfirm must be used within ConfirmDialogProvider.')
  return confirm
}
