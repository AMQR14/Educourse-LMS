import type { ReactNode } from 'react'
import WorkspaceProviders from '@/components/auth/WorkspaceProviders'

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return <WorkspaceProviders>{children}</WorkspaceProviders>
}
