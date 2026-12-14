import type { Metadata } from 'next'
import { AuthProvider } from '@/lib/auth'
import { ConfirmDialogProvider } from '@/components/ui/ConfirmDialogProvider'
import './globals.css'

export const metadata: Metadata = {
  title: 'EduCourse',
  description: 'Portal pembelajaran EduCourse untuk siswa, guru, dan admin.',
  icons: { icon: '/frontend/public/logo-educourse.png' },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>
        <AuthProvider>
          <ConfirmDialogProvider>{children}</ConfirmDialogProvider>
        </AuthProvider>
      </body>
    </html>
  )
}
