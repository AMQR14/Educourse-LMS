import type { ReactNode } from 'react'
import RequireRole from '@/components/auth/RequireRole'
import { ConfirmDialogProvider } from '@/components/ui/ConfirmDialogProvider'

export default function StudentLayout({ children }: { children: ReactNode }) {
  return <ConfirmDialogProvider><RequireRole role="siswa">{children}</RequireRole></ConfirmDialogProvider>
}
