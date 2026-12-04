import type { ReactNode } from 'react'
import Sidebar, { type SidebarItem } from './Sidebar'
import Topbar from './Topbar'

type DashboardLayoutProps = {
  children: ReactNode
  navigationItems: SidebarItem[]
  pageTitle: string
}

// Layout menyatukan Sidebar, Topbar, dan area konten tanpa mengikat data pada role tertentu.
export default function DashboardLayout({ children, navigationItems, pageTitle }: DashboardLayoutProps) {
  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      <Sidebar items={navigationItems} />
      <div className="min-w-0 flex-1">
        <Topbar title={pageTitle} />
        <main className="px-5 py-6 sm:px-8 md:px-10 md:py-8">{children}</main>
      </div>
    </div>
  )
}
