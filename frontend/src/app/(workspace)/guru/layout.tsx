import type { ReactNode } from 'react'
import RequireRole from '@/components/auth/RequireRole'
import { ConfirmDialogProvider } from '@/components/ui/ConfirmDialogProvider'

export default function TeacherLayout({ children }: { children: ReactNode }) {
  return <ConfirmDialogProvider><RequireRole role="guru">{children}</RequireRole></ConfirmDialogProvider>
}
