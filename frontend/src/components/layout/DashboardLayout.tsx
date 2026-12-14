import type { ReactNode } from 'react'
import Sidebar, { type SidebarItem } from './Sidebar'
import Topbar from './Topbar'
import Footer from './Footer'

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
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <Topbar title={pageTitle} />
        <main className="app-content flex-1">{children}</main>
        <Footer />
      </div>
    </div>
  )
}
