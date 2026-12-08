'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { apiRequest } from '@/lib/api'
import { formatExamDate, type ApiItem, type ApiList, type HasilUjian, type Kelas, type SoalUjian, type Ujian } from '@/lib/lms'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import Input from '@/components/ui/Input'
import Table, { type TableColumn } from '@/components/ui/Table'

type GradeValue = { skor: string; catatan: string }
type Props = { examId: number }
const messageOf = (error: unknown) => error instanceof Error ? error.message : 'Detail ujian gagal dimuat.'

export default function TeacherExamDetailPage({ examId }: Props) {
  const router = useRouter()
  const [exam, setExam] = useState<Ujian | null>(null)
  const [className, setClassName] = useState('')
  const [members, setMembers] = useState<{ id: number; nama: string }[] | null>(null)
  const [results, setResults] = useState<HasilUjian[]>([])
  const [grades, setGrades] = useState<Record<string, GradeValue>>({})
  const [loading, setLoading] = useState(true)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const detail = await apiRequest<ApiItem<Ujian>>(`/ujian/${examId}`)
      const [classesResponse, resultsResponse, membersResponse] = await Promise.all([
        apiRequest<ApiList<Kelas>>('/kelas'),
        apiRequest<ApiList<HasilUjian>>(`/ujian/${examId}/hasil`),
        apiRequest<ApiList<{ id: number; nama: string }>>(`/kelas/${detail.data.kelas_id}/anggota`),
      ])
      setExam({ ...detail.data, soal: [...(detail.data.soal ?? [])].sort((a, b) => a.urutan - b.urutan) })
      setClassName(classesResponse.data.find((kelas) => kelas.id === detail.data.kelas_id)?.nama ?? 'Kelas')
      setResults(resultsResponse.data)
      setMembers(membersResponse.data)
    } catch (loadError) { setError(messageOf(loadError)) }
    finally { setLoading(false) }
  }, [examId])

  useEffect(() => { void load() }, [load])

  const completed = results.filter((result) => result.status === 'selesai')
  const waiting = results.filter((result) => result.status === 'menunggu_penilaian')
  const submitted = results.filter((result) => Boolean(result.selesai_at))
  const finalScores = completed.map((result) => result.skor).filter(Number.isFinite)
  const notStarted = members?.filter((member) => !results.some((result) => result.user_id === member.id)).length
  const ranked = useMemo(() => [...completed].sort((a, b) => b.skor - a.skor), [completed])
  const ranks = useMemo(() => {
    const lookup = new Map<number, number>()
    let priorScore: number | null = null
    let rank = 0
    ranked.forEach((result, index) => {
      if (priorScore !== result.skor) rank = index + 1
      priorScore = result.skor
      lookup.set(result.id, rank)
    })
    return lookup
  }, [ranked])

  async function publish() {
    if (!exam || working) return
    if (!(exam.soal?.length)) { setError('Tambahkan minimal satu soal sebelum mulai ujian.'); return }
    if (!window.confirm(`Mulai ujian “${exam.judul}”? Siswa dapat melihatnya sesuai jadwal.`)) return
    setWorking(true)
    setError('')
    try {
      await apiRequest<ApiItem<Ujian>>(`/ujian/${exam.id}`, {
        method: 'PUT',
        body: {
          judul: exam.judul, text: exam.text, waktu_mulai: exam.waktu_mulai, waktu_selesai: exam.waktu_selesai,
          durasi_menit: exam.durasi_menit, acak_soal: exam.acak_soal, tampilkan_hasil: exam.tampilkan_hasil, is_published: true,
        },
      })
      setNotice('Ujian berhasil dipublikasikan.')
      await load()
    } catch (publishError) { setError(messageOf(publishError)) }
    finally { setWorking(false) }
  }

  async function gradeEssay(result: HasilUjian, answerId: number, questionId: number) {
    if (!exam || working) return
    const key = `${result.id}-${answerId}`
    const value = grades[key] ?? { skor: '', catatan: '' }
    if (!value.skor || Number(value.skor) < 0) { setError('Masukkan nilai esai yang valid.'); return }
    setWorking(true)
    setError('')
    try {
      await apiRequest<ApiItem<HasilUjian>>(`/ujian/${exam.id}/hasil/${result.id}/soal/${questionId}/grade`, {
        method: 'PUT', body: { skor: Number(value.skor), catatan: value.catatan || null },
      })
      setNotice('Nilai esai berhasil disimpan.')
      await load()
    } catch (gradeError) { setError(messageOf(gradeError)) }
    finally { setWorking(false) }
  }

  const rankColumns: TableColumn<HasilUjian>[] = [
    { key: 'rank', header: 'Peringkat', cell: (row) => ranks.get(row.id) },
    { key: 'student', header: 'Siswa', cell: (row) => row.siswa?.nama ?? `Siswa #${row.user_id}` },
    { key: 'nis', header: 'NIS', cell: (row) => row.siswa?.nis ?? '—' },
    { key: 'score', header: 'Nilai', cell: (row) => `${row.skor}/${row.skor_maks}` },
  ]

  if (loading) return <div className="mx-auto max-w-5xl"><Card title="Memuat ujian"><p className="text-sm text-slate-500">Memuat detail ujian…</p></Card></div>
  if (!exam) return <div className="mx-auto max-w-5xl space-y-4"><p className="rounded-lg bg-red-50 p-4 text-sm text-red-800" role="alert">{error || 'Ujian tidak ditemukan.'}</p><Button onClick={() => router.push('/guru/ujian')} variant="secondary">Kembali ke daftar ujian</Button></div>

  return <div className="mx-auto max-w-5xl space-y-5">
    <header className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm text-slate-500">{className} · {exam.is_published ? 'Dipublikasikan' : 'Draft'}</p><h1 className="mt-1 text-2xl font-semibold text-slate-900">{exam.judul}</h1></div><div className="flex flex-wrap gap-2"><Button onClick={() => router.push('/guru/ujian')} variant="secondary">Kembali</Button><Button onClick={() => router.push(`/guru/ujian/${exam.id}/soal`)} variant="secondary">Kelola soal</Button><Button disabled={results.length > 0} onClick={() => router.push(`/guru/ujian/${exam.id}/edit`)} variant="secondary">Edit ujian</Button>{!exam.is_published && <Button disabled={working} onClick={() => void publish()}>{working ? 'Memproses…' : 'Mulai ujian'}</Button>}</div></header>
    {error && <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
    {notice && <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800" role="status">{notice}</p>}
    <Card title="Informasi ujian"><p className="whitespace-pre-wrap text-sm text-slate-600">{exam.text || 'Tidak ada deskripsi.'}</p><div className="mt-4 grid gap-3 text-sm sm:grid-cols-2"><p>Mulai: {formatExamDate(exam.waktu_mulai)}</p><p>Selesai: {formatExamDate(exam.waktu_selesai)}</p><p>Durasi: {exam.durasi_menit ? `${exam.durasi_menit} menit` : 'Tidak ditentukan'}</p><p>Jumlah soal: {exam.soal?.length ?? 0}</p></div></Card>
    <Card title={`Ringkasan hasil (${results.length} peserta)`}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"><div className="rounded-lg border p-3 text-sm"><p className="text-slate-500">Memulai</p><strong>{results.length}</strong></div><div className="rounded-lg border p-3 text-sm"><p className="text-slate-500">Belum mulai</p><strong>{notStarted ?? 'Data tidak tersedia'}</strong></div><div className="rounded-lg border p-3 text-sm"><p className="text-slate-500">Mengumpulkan</p><strong>{submitted.length}</strong></div><div className="rounded-lg border p-3 text-sm"><p className="text-slate-500">Menunggu nilai esai</p><strong>{waiting.length}</strong></div><div className="rounded-lg border p-3 text-sm"><p className="text-slate-500">Selesai dinilai</p><strong>{completed.length}</strong></div></div>
      <p className="mt-4 text-sm text-slate-600">Nilai akhir — rata-rata: {finalScores.length ? (finalScores.reduce((sum, score) => sum + score, 0) / finalScores.length).toFixed(2) : 'Belum ada'}; tertinggi: {finalScores.length ? Math.max(...finalScores) : '—'}; terendah: {finalScores.length ? Math.min(...finalScores) : '—'}.</p>
    </Card>
    <Card title="Peringkat peserta"><Table caption="Peringkat hasil ujian" columns={rankColumns} emptyMessage="Peringkat tersedia setelah hasil selesai dinilai." getRowKey={(row) => row.id} rows={ranked} /></Card>
    <Card title="Jawaban peserta dan penilaian esai" description="Jawaban hanya berasal dari hasil yang dapat diakses Guru melalui API.">
      {results.length === 0 ? <p className="text-sm text-slate-500">Belum ada siswa yang memulai ujian.</p> : <div className="space-y-4">{results.map((result) => <article className="rounded-lg border border-slate-200 p-4" key={result.id}><div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="font-semibold">{result.siswa?.nama ?? `Siswa #${result.user_id}`}</h2>{result.siswa?.nis && <p className="text-xs text-slate-500">NIS {result.siswa.nis}</p>}</div><p className="text-sm text-slate-600">{result.status} · Nilai {result.skor}/{result.skor_maks}{result.status === 'selesai' ? ` · Peringkat ${ranks.get(result.id)}` : ''}</p></div>
        {(result.jawaban ?? []).map((answer) => {
          const question = exam.soal?.find((item) => item.id === answer.soal_id)
          const option = question?.opsi.find((item) => item.id === answer.opsi_soal_id)
          const key = `${result.id}-${answer.id}`
          const grade = grades[key] ?? { skor: answer.skor === null ? '' : String(answer.skor), catatan: answer.catatan ?? '' }
          return <div className="mt-3 rounded-md bg-slate-50 p-3" key={answer.id}><p className="text-sm font-medium">{question?.urutan !== undefined ? `${question.urutan + 1}. ` : ''}{question?.soal ?? `Soal #${answer.soal_id}`}</p>
            {question?.jenis === 'pilihan_ganda' ? <p className="mt-1 text-sm">Jawaban: {option ? `${option.label}. ${option.teks}` : 'Belum dijawab'}{answer.is_benar === true ? ' · Benar' : answer.is_benar === false ? ' · Salah' : ''}</p> : <><p className="mt-1 whitespace-pre-wrap text-sm">{answer.jawaban_essay || 'Tidak ada jawaban.'}</p>{answer.skor === null ? <div className="mt-3 grid gap-2 sm:grid-cols-[8rem_1fr_auto]"><Input id={`essay-score-${key}`} label={`Nilai (maks. ${question?.bobot ?? '—'})`} max={question?.bobot} min={0} onChange={(event) => setGrades((current) => ({ ...current, [key]: { ...grade, skor: event.target.value } }))} type="number" value={grade.skor} /><Input id={`essay-note-${key}`} label="Catatan" onChange={(event) => setGrades((current) => ({ ...current, [key]: { ...grade, catatan: event.target.value } }))} value={grade.catatan} /><Button className="self-end" disabled={working || !grade.skor || Number(grade.skor) > (question?.bobot ?? 0)} onClick={() => void gradeEssay(result, answer.id, answer.soal_id)} size="small">Simpan nilai</Button></div> : <p className="mt-2 text-xs text-slate-600">Nilai esai: {answer.skor}{answer.catatan ? ` · ${answer.catatan}` : ''}</p>}</>}
          </div>
        })}</article>)}</div>}
    </Card>
  </div>
}
