import type { ReactNode } from 'react'
import RequireRole from '@/components/auth/RequireRole'
import { ConfirmDialogProvider } from '@/components/ui/ConfirmDialogProvider'

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <ConfirmDialogProvider><RequireRole role="admin">{children}</RequireRole></ConfirmDialogProvider>
}
