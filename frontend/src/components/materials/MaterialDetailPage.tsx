'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { CalendarDays, Download, FileText, GraduationCap } from 'lucide-react'
import { apiRequest, saveDownload } from '@/lib/api'
import type { ApiItem, Kelas, UploadMateri } from '@/lib/lms'
import { formatDate } from '@/lib/lms'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { FilePreview } from '@/components/ui/FileUploadField'
import { BackLink } from '@/components/ui/BackLink'
import { LoadingSkeleton, SkeletonBlock } from '@/components/ui/Skeleton'

type MaterialDetails = UploadMateri & { kelas?: Pick<Kelas, 'id' | 'nama'> | null }

export default function MaterialDetailPage({ materialId, role }: { materialId: number; role: 'guru' | 'siswa' }) {
  const [material, setMaterial] = useState<MaterialDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await apiRequest<ApiItem<MaterialDetails>>(`/uploads/${materialId}`)
      setMaterial(response.data)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Materi gagal dimuat.')
    } finally {
      setLoading(false)
    }
  }, [materialId])

  useEffect(() => { void load() }, [load])

  async function downloadAttachment() {
    if (!material?.file) return
    try {
      await saveDownload(`/uploads/${material.id}/download`, material.file.split('/').pop() || `materi-${material.id}`)
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : 'Lampiran gagal diunduh.')
    }
  }

  if (loading) return <div className="mx-auto max-w-4xl space-y-5">
    <LoadingSkeleton className="space-y-5" label="Memuat detail materi">
      <SkeletonBlock className="h-5 w-36" />
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><div className="flex items-start gap-4"><SkeletonBlock className="size-12 shrink-0 rounded-xl" /><div className="flex-1"><SkeletonBlock className="h-4 w-36" /><SkeletonBlock className="mt-3 h-7 w-2/3" /><SkeletonBlock className="mt-4 h-4 w-1/2" /></div></div></section>
      <section className="rounded-md border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-200 px-5 py-4"><SkeletonBlock className="h-5 w-32" /></div><div className="space-y-3 p-5"><SkeletonBlock className="h-4 w-full" /><SkeletonBlock className="h-4 w-full" /><SkeletonBlock className="h-4 w-5/6" /><SkeletonBlock className="h-4 w-2/3" /></div></section>
      <section className="rounded-md border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-200 px-5 py-4"><SkeletonBlock className="h-5 w-40" /><SkeletonBlock className="mt-2 h-4 w-56" /></div><div className="p-5"><SkeletonBlock className="h-16 w-full rounded-xl" /></div></section>
    </LoadingSkeleton>
  </div>

  if (!material) return <div className="mx-auto max-w-4xl space-y-4"><p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">{error ?? 'Materi tidak ditemukan atau kamu tidak memiliki akses.'}</p><div className="flex flex-wrap gap-2"><Button onClick={() => void load()} size="small" variant="secondary">Coba lagi</Button><BackLink href={`/${role}/materi`}>Kembali ke materi</BackLink></div></div>

  return <div className="mx-auto max-w-4xl space-y-5">
    <BackLink href={`/${role}/materi`}>Semua materi</BackLink>
    {error && <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
    <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex items-start gap-4"><span className="grid size-12 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-800"><FileText aria-hidden="true" className="size-6" /></span><div className="min-w-0"><p className="text-sm font-semibold text-teal-800">Materi pembelajaran</p><h1 className="mt-1 break-words text-2xl font-bold text-slate-900">{material.judul}</h1><div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-500"><span className="inline-flex items-center gap-1.5"><GraduationCap aria-hidden="true" className="size-4" />{material.kelas?.nama ?? 'Kelas'}</span><span className="inline-flex items-center gap-1.5"><CalendarDays aria-hidden="true" className="size-4" />{formatDate(material.created_at)}</span><span>Oleh {material.pengunggah?.nama ?? 'Guru'}</span></div></div></div>
    </header>

    {material.text && <Card title="Isi materi"><div className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700 sm:text-base">{material.text}</div></Card>}

    {material.file && <Card title="Lampiran materi" description="Pratinjau atau unduh file yang disertakan.">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4"><div className="flex min-w-0 items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-white text-teal-800"><FileText aria-hidden="true" className="size-5" /></span><div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-900">{material.file.split('/').pop() || material.judul}</p><p className="mt-1 text-xs text-slate-500">{material.mime_type ?? 'File lampiran'}{material.ukuran ? ` · ${(material.ukuran / (1024 * 1024)).toFixed(1)} MB` : ''}</p></div></div><div className="flex shrink-0 gap-2"><FilePreview fallbackName={material.file.split('/').pop() ?? undefined} name={material.file.split('/').pop() || material.judul} url={`/uploads/${material.id}/download`} /><Button onClick={() => void downloadAttachment()} size="small" variant="secondary"><Download aria-hidden="true" className="size-4" />Unduh</Button></div></div>
    </Card>}

    {!material.text && !material.file && <Card title="Materi kosong"><p className="text-sm text-slate-600">Belum ada isi atau lampiran untuk materi ini.</p></Card>}
  </div>
}
