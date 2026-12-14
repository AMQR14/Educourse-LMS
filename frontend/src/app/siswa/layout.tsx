import type { ReactNode } from 'react'
import RequireRole from '@/components/auth/RequireRole'

export default function StudentLayout({ children }: { children: ReactNode }) {
  return <RequireRole role="siswa">{children}</RequireRole>
}
