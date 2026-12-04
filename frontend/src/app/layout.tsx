import type { Metadata } from 'next'
import './globals.css'

// Layout menjadi kerangka bersama halaman App Router, termasuk judul tab dan style global.
export const metadata: Metadata = {
  title: 'MYLMS — My Learning Management System',
  description: 'Platform pembelajaran MYLMS untuk siswa, guru, dan admin.',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  )
}
