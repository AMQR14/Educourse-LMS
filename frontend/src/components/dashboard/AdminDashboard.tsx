'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Activity, ArrowRight, BookOpen, ClipboardCheck, FileQuestion, GraduationCap, UsersRound } from 'lucide-react'
import Card from '@/components/ui/Card'
import { apiRequest } from '@/lib/api'
import { formatDate } from '@/lib/lms'
import { LoadingSkeleton, SkeletonBlock } from '@/components/ui/Skeleton'

type ChartValue = { label: string; total: number }
type ActiveUser = { id: number; nama: string; email: string; role: string; last_activity_at: string }
type LoginEntry = { id: number; nama: string; email: string; role: string; logged_in_at: string }
type AdminAnalytics = {
  overview: {
    users: number
    active_users: number
    classes: number
    materials: number
    tasks: number
    exams: number
    submissions: number
    submissions_pending: number
  }
  users_by_role: ChartValue[]
  content_mix: ChartValue[]
  enrollments_by_class: ChartValue[]
  task_submissions: ChartValue[]
  exam_attempts: ChartValue[]
  login_trend: Array<{ date: string; total: number }>
  active_users: ActiveUser[]
  recent_logins: LoginEntry[]
}

const chartColors = ['var(--primary-deep)', 'var(--primary)', 'var(--accent)', 'var(--muted)']
const circumference = 2 * Math.PI * 38

function DonutChart({ items, title }: { items: ChartValue[]; title: string }) {
  const total = items.reduce((sum, item) => sum + item.total, 0)
  let offset = 0
  const segments = items.map((item, index) => {
    const length = total > 0 ? (item.total / total) * circumference : 0
    const segment = { ...item, color: chartColors[index % chartColors.length], length, offset }
    offset += length
    return segment
  })

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <div className="relative size-36 shrink-0">
        <svg aria-label={`${title}: ${total} total`} className="size-full -rotate-90" role="img" viewBox="0 0 100 100">
          <circle cx="50" cy="50" fill="none" r="38" stroke="#e2e8f0" strokeWidth="18" />
          {segments.map((segment) => segment.total > 0 && (
            <circle
              key={segment.label}
              cx="50"
              cy="50"
              fill="none"
              r="38"
              stroke={segment.color}
              strokeDasharray={`${segment.length} ${circumference - segment.length}`}
              strokeDashoffset={-segment.offset}
              strokeWidth="18"
            />
          ))}
        </svg>
        <div className="absolute inset-0 grid place-content-center text-center">
          <span className="text-2xl font-bold text-slate-900">{total}</span>
          <span className="text-xs text-slate-500">total</span>
        </div>
      </div>
      <ul className="grid w-full gap-2 text-sm">
        {segments.map((segment) => (
          <li className="flex items-center justify-between gap-3" key={segment.label}>
            <span className="flex min-w-0 items-center gap-2 text-slate-600">
              <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: segment.color }} />
              <span className="truncate">{segment.label}</span>
            </span>
            <span className="font-semibold tabular-nums text-slate-900">{segment.total}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function EnrollmentBars({ items }: { items: ChartValue[] }) {
  const maximum = Math.max(...items.map((item) => item.total), 1)

  if (items.length === 0) return <p className="py-8 text-center text-sm text-slate-500">Belum ada kelas.</p>

  return (
    <ul className="space-y-4">
      {items.map((item) => (
        <li key={item.label}>
          <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
            <span className="truncate font-medium text-slate-700">{item.label}</span>
            <span className="shrink-0 font-semibold tabular-nums text-slate-900">{item.total} siswa</span>
          </div>
          <div aria-label={`${item.label}: ${item.total} siswa`} className="h-2.5 overflow-hidden rounded-full bg-slate-100" role="img">
            <div className="h-full rounded-full bg-teal-600" style={{ width: `${(item.total / maximum) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

function LoginTrend({ items }: { items: AdminAnalytics['login_trend'] }) {
  const maximum = Math.max(...items.map((item) => item.total), 1)

  return (
    <div aria-label="Jumlah login sukses per hari selama tujuh hari terakhir" className="flex h-36 items-end justify-around gap-2 border-b border-slate-200 px-1" role="img">
      {items.map((item) => {
        const label = new Intl.DateTimeFormat('id-ID', { weekday: 'short' }).format(new Date(`${item.date}T12:00:00`))
        return (
          <div className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2" key={item.date} title={`${item.total} login`}>
            <span className="text-xs font-semibold tabular-nums text-slate-600">{item.total}</span>
            <div className="flex h-20 w-full items-end justify-center">
              <div className="w-full max-w-8 rounded-t-md bg-blue-600" style={{ height: `${Math.max((item.total / maximum) * 100, item.total > 0 ? 8 : 2)}%` }} />
            </div>
            <span className="text-[11px] text-slate-500">{label}</span>
          </div>
        )
      })}
    </div>
  )
}

function roleClass(role: string): string {
  if (role === 'admin') return 'bg-amber-50 text-amber-800'
  if (role === 'guru') return 'bg-violet-50 text-violet-800'
  return 'bg-teal-50 text-teal-800'
}

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await apiRequest<{ data: AdminAnalytics }>('/admin/analytics')
      setAnalytics(response.data)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Analitik admin gagal dimuat.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  if (loading) return (
    <LoadingSkeleton className="space-y-5" label="Memuat analitik admin">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" key={index}>
            <SkeletonBlock className="h-4 w-28" />
            <SkeletonBlock className="mt-5 h-9 w-20" />
            <SkeletonBlock className="mt-3 h-3 w-36" />
          </div>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" key={index}>
            <SkeletonBlock className="h-5 w-40" />
            <SkeletonBlock className="mt-5 h-36 w-full rounded-lg" />
            <SkeletonBlock className="mt-5 h-3 w-3/4" />
            <SkeletonBlock className="mt-2 h-3 w-1/2" />
          </div>
        ))}
      </div>
    </LoadingSkeleton>
  )
  if (error || !analytics) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        <p role="alert">{error ?? 'Analitik admin belum tersedia.'}</p>
        <button className="mt-2 font-semibold underline" onClick={() => void load()} type="button">Coba lagi</button>
      </div>
    )
  }

  const { overview } = analytics
  const stats = [
    { title: 'Pengguna', value: overview.users, icon: UsersRound, color: 'bg-blue-50 text-blue-700' },
    { title: 'Aktif 5 menit terakhir', value: overview.active_users, icon: Activity, color: 'bg-emerald-50 text-emerald-700' },
    { title: 'Kelas', value: overview.classes, icon: BookOpen, color: 'bg-violet-50 text-violet-700' },
    { title: 'Tugas menunggu nilai', value: overview.submissions_pending, icon: ClipboardCheck, color: 'bg-amber-50 text-amber-700' },
  ]

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" key={stat.title}>
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-slate-600">{stat.title}</p>
                <span className={`grid size-9 place-items-center rounded-lg ${stat.color}`}><Icon aria-hidden="true" className="size-5" /></span>
              </div>
              <p className="mt-3 text-3xl font-bold tabular-nums text-slate-900">{stat.value}</p>
            </article>
          )
        })}
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card description="Distribusi akun berdasarkan peran." title="Komposisi pengguna">
          <DonutChart items={analytics.users_by_role} title="Pengguna berdasarkan role" />
        </Card>
        <Card description="Jumlah konten pembelajaran aktif di sistem." title="Komposisi konten">
          <DonutChart items={analytics.content_mix} title="Konten pembelajaran" />
        </Card>
        <Card description="Jumlah siswa yang terdaftar per kelas, 8 kelas teratas." title="Keanggotaan kelas">
          <EnrollmentBars items={analytics.enrollments_by_class} />
        </Card>
        <Card description="Login berhasil dalam tujuh hari terakhir." title="Tren login">
          <LoginTrend items={analytics.login_trend} />
          <p className="mt-3 text-xs text-slate-500">Riwayat login dimulai sejak pencatatan diaktifkan.</p>
        </Card>
        <Card description={`${overview.submissions} pengumpulan tugas tercatat.`} title="Status penilaian tugas">
          <DonutChart items={analytics.task_submissions} title="Status pengumpulan tugas" />
        </Card>
        <Card description="Percobaan ujian menurut statusnya." title="Status percobaan ujian">
          <DonutChart items={analytics.exam_attempts} title="Status percobaan ujian" />
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card description="Permintaan API terautentikasi dalam lima menit terakhir." title="Pengguna aktif">
          {analytics.active_users.length === 0 ? <p className="py-6 text-center text-sm text-slate-500">Belum ada pengguna aktif.</p> : (
            <ul className="divide-y divide-slate-100">
              {analytics.active_users.map((user) => (
                <li className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0" key={user.id}>
                  <div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-900">{user.nama}</p><p className="truncate text-xs text-slate-500">{user.email}</p></div>
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${roleClass(user.role)}`}>{user.role}</span>
                    <span className="text-xs text-slate-500">{formatDate(user.last_activity_at)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card
          description="Delapan login berhasil terbaru."
          headerAction={<Link className="inline-flex items-center gap-1 text-sm font-semibold text-teal-800 hover:underline" href="/admin/aktivitas">Semua riwayat <ArrowRight aria-hidden="true" className="size-4" /></Link>}
          title="Login terbaru"
        >
          {analytics.recent_logins.length === 0 ? <p className="py-6 text-center text-sm text-slate-500">Belum ada riwayat login.</p> : (
            <ul className="divide-y divide-slate-100">
              {analytics.recent_logins.map((login) => (
                <li className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0" key={login.id}>
                  <div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-900">{login.nama}</p><p className="truncate text-xs text-slate-500">{login.email}</p></div>
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${roleClass(login.role)}`}>{login.role}</span>
                    <span className="text-xs text-slate-500">{formatDate(login.logged_in_at)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card description="Ringkasan materi dan ujian aktif." title="Konten pembelajaran">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-lg bg-slate-50 p-3"><BookOpen aria-hidden="true" className="size-5 text-teal-700" /><span className="text-sm text-slate-600">Materi <strong className="ml-1 text-slate-900">{overview.materials}</strong></span></div>
          <div className="flex items-center gap-3 rounded-lg bg-slate-50 p-3"><GraduationCap aria-hidden="true" className="size-5 text-violet-700" /><span className="text-sm text-slate-600">Tugas <strong className="ml-1 text-slate-900">{overview.tasks}</strong></span></div>
          <div className="flex items-center gap-3 rounded-lg bg-slate-50 p-3"><FileQuestion aria-hidden="true" className="size-5 text-blue-700" /><span className="text-sm text-slate-600">Ujian <strong className="ml-1 text-slate-900">{overview.exams}</strong></span></div>
        </div>
      </Card>
    </div>
  )
}
