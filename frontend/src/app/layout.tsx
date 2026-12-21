import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'EduCourse',
  description: 'Portal pembelajaran EduCourse untuk siswa, guru, dan admin.',
  icons: { icon: '/favicon.svg' },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  )
}
