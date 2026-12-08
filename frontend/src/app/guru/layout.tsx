import type { ReactNode } from 'react'
import RequireRole from '@/components/auth/RequireRole'

export default function TeacherLayout({ children }: { children: ReactNode }) {
  return <RequireRole role="guru">{children}</RequireRole>
}
