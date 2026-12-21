'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Activity, BadgeCheck, Clock3, ClipboardCheck, Send } from 'lucide-react'
import { apiRequest } from '@/lib/api'
import { formatExamDate, type ApiItem, type ApiList, type HasilUjian, type Kelas, type SoalUjian, type Ujian } from '@/lib/lms'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { CardGridSkeleton } from '@/components/ui/Skeleton'
import { useConfirm } from '@/components/ui/ConfirmDialogProvider'
import Input from '@/components/ui/Input'
import Table, { type TableColumn } from '@/components/ui/Table'
import { BackButton } from '@/components/ui/BackLink'
import SelectField from '@/components/ui/SelectField'

type GradeValue = { skor: string; catatan: string }
type Props = { examId: number }
const messageOf = (error: unknown) => error instanceof Error ? error.message : 'Detail ujian gagal dimuat.'

export default function TeacherExamDetailPage({ examId }: Props) {
  const confirm = useConfirm()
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
  const [studentSearch, setStudentSearch] = useState('')
  const [studentSort, setStudentSort] = useState('name_asc')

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
  const visibleResults = useMemo(() => {
    const query = studentSearch.trim().toLocaleLowerCase('id-ID')
    const filtered = results.filter((result) => {
      const studentName = result.siswa?.nama ?? `Siswa #${result.user_id}`
      const studentNis = result.siswa?.nis ?? ''
      return `${studentName} ${studentNis}`.toLocaleLowerCase('id-ID').includes(query)
    })

    return filtered.sort((left, right) => {
      const leftName = left.siswa?.nama ?? `Siswa #${left.user_id}`
      const rightName = right.siswa?.nama ?? `Siswa #${right.user_id}`
      if (studentSort === 'name_desc') return rightName.localeCompare(leftName, 'id-ID')
      if (studentSort === 'score_desc') return right.skor - left.skor || leftName.localeCompare(rightName, 'id-ID')
      if (studentSort === 'score_asc') return left.skor - right.skor || leftName.localeCompare(rightName, 'id-ID')
      if (studentSort === 'grading') {
        const statusOrder = { menunggu_penilaian: 0, berlangsung: 1, selesai: 2 }
        return statusOrder[left.status] - statusOrder[right.status] || leftName.localeCompare(rightName, 'id-ID')
      }
      return leftName.localeCompare(rightName, 'id-ID')
    })
  }, [results, studentSearch, studentSort])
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
    if (!(await confirm({
      title: 'Mulai ujian?',
      message: `Ujian “${exam.judul}” akan dipublikasikan dan dapat dilihat siswa sesuai jadwal.`,
      confirmLabel: 'Mulai ujian',
    }))) return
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
    { key: 'rank', header: 'Peringkat', cell: (row) => <span className="font-semibold text-slate-900">#{ranks.get(row.id)}</span> },
    { key: 'student', header: 'Siswa', cell: (row) => row.siswa?.nama ?? `Siswa #${row.user_id}` },
    { key: 'nis', header: 'NIS', cell: (row) => row.siswa?.nis ?? '—' },
    { key: 'score', header: 'Nilai akhir', cell: (row) => <span className="font-semibold text-slate-900">{row.skor} <span className="font-normal text-slate-500">/ {row.skor_maks}</span></span> },
  ]

  if (loading) {
    return <div className="mx-auto max-w-5xl"><CardGridSkeleton count={2} label="Memuat detail ujian" className="grid gap-4 md:grid-cols-2" /></div>
  }

  if (!exam) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <p className="rounded-lg bg-red-50 p-4 text-sm text-red-800" role="alert">{error || 'Ujian tidak ditemukan.'}</p>
        <BackButton onClick={() => router.push('/guru/ujian')}>Kembali ke daftar ujian</BackButton>
      </div>
    )
  }

  const scoreSummary = [
    { label: 'Rata-rata nilai', value: finalScores.length ? (finalScores.reduce((sum, score) => sum + score, 0) / finalScores.length).toFixed(2) : '—' },
    { label: 'Nilai tertinggi', value: finalScores.length ? String(Math.max(...finalScores)) : '—' },
    { label: 'Nilai terendah', value: finalScores.length ? String(Math.min(...finalScores)) : '—' },
  ]
  const resultSummary = [
    { label: 'Sudah mulai', value: results.length, icon: Activity, tone: 'bg-sky-50 text-sky-700', accent: 'bg-sky-500' },
    { label: 'Belum mulai', value: notStarted ?? '—', icon: Clock3, tone: 'bg-slate-100 text-slate-600', accent: 'bg-slate-400' },
    { label: 'Sudah mengumpulkan', value: submitted.length, icon: Send, tone: 'bg-violet-50 text-violet-700', accent: 'bg-violet-500' },
    { label: 'Menunggu nilai esai', value: waiting.length, icon: ClipboardCheck, tone: 'bg-amber-50 text-amber-700', accent: 'bg-amber-500' },
    { label: 'Selesai dinilai', value: completed.length, icon: BadgeCheck, tone: 'bg-emerald-50 text-emerald-700', accent: 'bg-emerald-500' },
  ]

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm text-slate-500">{className}</p>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${exam.is_published ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-700'}`}>
              {exam.is_published ? 'Dipublikasikan' : 'Draft'}
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-slate-900">{exam.judul}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <BackButton onClick={() => router.push('/guru/ujian')}>Kembali</BackButton>
          <Button onClick={() => router.push(`/guru/ujian/${exam.id}/soal`)} variant="secondary">Kelola soal</Button>
          <Button disabled={results.length > 0} onClick={() => router.push(`/guru/ujian/${exam.id}/edit`)} variant="secondary">Edit ujian</Button>
          {!exam.is_published && <Button disabled={working} onClick={() => void publish()}>{working ? 'Memproses…' : 'Mulai ujian'}</Button>}
        </div>
      </header>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
      {notice && <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800" role="status">{notice}</p>}

      <Card title="Informasi ujian">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,1.15fr)]">
          <section className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="text-sm font-semibold text-slate-700">Deskripsi</h3>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{exam.text || 'Tidak ada deskripsi.'}</p>
          </section>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-4">
              <dt className="text-xs font-medium text-slate-500">Mulai</dt>
              <dd className="mt-2 text-sm font-semibold text-slate-900">{formatExamDate(exam.waktu_mulai)}</dd>
            </div>
            <div className="rounded-xl border border-slate-200 p-4">
              <dt className="text-xs font-medium text-slate-500">Selesai</dt>
              <dd className="mt-2 text-sm font-semibold text-slate-900">{formatExamDate(exam.waktu_selesai)}</dd>
            </div>
            <div className="rounded-xl border border-slate-200 p-4">
              <dt className="text-xs font-medium text-slate-500">Durasi</dt>
              <dd className="mt-2 text-sm font-semibold text-slate-900">{exam.durasi_menit ? `${exam.durasi_menit} menit` : 'Tanpa batas waktu'}</dd>
            </div>
            <div className="rounded-xl border border-slate-200 p-4">
              <dt className="text-xs font-medium text-slate-500">Jumlah soal</dt>
              <dd className="mt-2 text-sm font-semibold text-slate-900">{exam.soal?.length ?? 0}</dd>
            </div>
          </dl>
        </div>
      </Card>

      <Card title={`Ringkasan hasil · ${results.length} peserta`} description="Pantau partisipasi dan progres penilaian ujian.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {resultSummary.map((item) => (
            <article className="group rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md" key={item.label}>
              <div className="flex min-h-11 items-start justify-between gap-2">
                <p className="pt-1 text-sm font-medium leading-5 text-slate-600">{item.label}</p>
                <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${item.tone}`}><item.icon aria-hidden="true" className="size-[18px]" /></span>
              </div>
              <p className="mt-3 text-3xl font-bold leading-none tabular-nums tracking-tight text-slate-900">{item.value}</p>
            </article>
          ))}
        </div>
        <div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-3">
          {scoreSummary.map((item) => (
            <div key={item.label}>
              <p className="text-xs font-medium text-slate-500">{item.label}</p>
              <p className="mt-1 text-base font-semibold tabular-nums text-slate-900">{item.value}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card title="Peringkat peserta" description="Hasil yang sudah selesai dinilai, diurutkan berdasarkan nilai akhir.">
        {ranked.length > 0 ? (
          <Table caption="Peringkat hasil ujian" columns={rankColumns} getRowKey={(row) => row.id} rows={ranked} />
        ) : (
          <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-sm text-slate-600">
            {results.length === 0
              ? 'Peringkat akan muncul setelah siswa mengumpulkan ujian dan hasilnya dinilai.'
              : 'Belum ada hasil yang selesai dinilai. Peringkat akan tersedia setelah penilaian selesai.'}
          </p>
        )}
      </Card>

      <Card title="Jawaban peserta dan penilaian esai" description="Periksa jawaban dan selesaikan penilaian esai yang masih tertunda.">
        {results.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-600">Belum ada siswa yang memulai ujian.</p>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-[minmax(0,1fr)_15rem] sm:items-end sm:p-4">
              <Input id="exam-student-search" label="Cari siswa" onChange={(event) => setStudentSearch(event.target.value)} placeholder="Nama atau NIS" value={studentSearch} />
              <label className="block text-sm font-medium text-slate-800" htmlFor="exam-student-sort">Urutkan siswa
                <SelectField className="mt-1.5" id="exam-student-sort" onChange={setStudentSort} options={[{ value: 'name_asc', label: 'Nama: A–Z' }, { value: 'name_desc', label: 'Nama: Z–A' }, { value: 'score_desc', label: 'Nilai tertinggi' }, { value: 'score_asc', label: 'Nilai terendah' }, { value: 'grading', label: 'Perlu penilaian dulu' }]} value={studentSort} />
              </label>
              <p className="text-xs text-slate-500 sm:col-span-2">Menampilkan {visibleResults.length} dari {results.length} siswa</p>
            </div>
            {visibleResults.length === 0 ? <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-600">Tidak ada siswa yang cocok dengan pencarian tersebut.</p> : visibleResults.map((result) => {
              const isComplete = result.status === 'selesai'
              const statusLabel = isComplete
                ? 'Selesai dinilai'
                : result.status === 'menunggu_penilaian'
                  ? 'Menunggu penilaian esai'
                  : 'Sedang mengerjakan'

              return (
                <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm" key={result.id}>
                  <header className="flex flex-col gap-3 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="font-semibold text-slate-900">{result.siswa?.nama ?? `Siswa #${result.user_id}`}</h3>
                      {result.siswa?.nis && <p className="mt-1 text-xs text-slate-500">NIS {result.siswa.nis}</p>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${isComplete ? 'bg-emerald-100 text-emerald-800' : result.status === 'menunggu_penilaian' ? 'bg-amber-100 text-amber-800' : 'bg-sky-100 text-sky-800'}`}>
                        {statusLabel}
                      </span>
                      <span className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold tabular-nums text-slate-800">
                        {result.skor} <span className="font-normal text-slate-500">/ {result.skor_maks}</span>
                      </span>
                      {isComplete && <span className="text-xs font-medium text-slate-500">Peringkat #{ranks.get(result.id)}</span>}
                    </div>
                  </header>

                  {(result.jawaban ?? []).length === 0 ? (
                    <p className="p-4 text-sm text-slate-500">Belum ada jawaban untuk ditampilkan.</p>
                  ) : (
                    <div className="space-y-3 p-4">
                      {(result.jawaban ?? []).map((answer) => {
                        const question = exam.soal?.find((item) => item.id === answer.soal_id)
                        const option = question?.opsi.find((item) => item.id === answer.opsi_soal_id)
                        const key = `${result.id}-${answer.id}`
                        const grade = grades[key] ?? { skor: answer.skor === null ? '' : String(answer.skor), catatan: answer.catatan ?? '' }
                        const questionNumber = question?.urutan !== undefined ? question.urutan + 1 : answer.soal_id

                        return (
                          <section className="rounded-xl border border-slate-200 p-4" key={answer.id}>
                            <div className="flex items-start gap-3">
                              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-teal-50 text-sm font-bold text-teal-800">{questionNumber}</span>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{question?.jenis === 'pilihan_ganda' ? 'Pilihan ganda' : 'Esai'}</p>
                                <h4 className="mt-1 whitespace-pre-wrap font-medium leading-6 text-slate-900">{question?.soal ?? `Soal #${answer.soal_id}`}</h4>
                              </div>
                            </div>

                            {question?.jenis === 'pilihan_ganda' ? (
                              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 p-3">
                                <div>
                                  <p className="text-xs font-medium text-slate-500">Jawaban siswa</p>
                                  <p className="mt-1 text-sm text-slate-800">{option ? `${option.label}. ${option.teks}` : 'Belum dijawab'}</p>
                                </div>
                                {answer.is_benar !== null && (
                                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${answer.is_benar ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                                    {answer.is_benar ? 'Benar' : 'Salah'}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <div className="mt-4 space-y-4">
                                <div className="rounded-lg bg-slate-50 p-3">
                                  <p className="text-xs font-medium text-slate-500">Jawaban esai</p>
                                  <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-800">{answer.jawaban_essay || 'Tidak ada jawaban.'}</p>
                                </div>
                                {answer.skor === null ? (
                                  <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-4">
                                    <h5 className="text-sm font-semibold text-slate-900">Penilaian esai</h5>
                                    <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(8rem,0.6fr)_minmax(0,1.4fr)]">
                                      <Input id={`essay-score-${key}`} label={`Nilai (maks. ${question?.bobot ?? '—'})`} max={question?.bobot} min={0} onChange={(event) => setGrades((current) => ({ ...current, [key]: { ...grade, skor: event.target.value } }))} type="number" value={grade.skor} />
                                      <Input id={`essay-note-${key}`} label="Catatan untuk siswa" onChange={(event) => setGrades((current) => ({ ...current, [key]: { ...grade, catatan: event.target.value } }))} value={grade.catatan} />
                                    </div>
                                    <div className="mt-3 flex justify-end">
                                      <Button disabled={working || !grade.skor || Number(grade.skor) > (question?.bobot ?? 0)} onClick={() => void gradeEssay(result, answer.id, answer.soal_id)} size="small">Simpan penilaian</Button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3">
                                    <p className="text-xs font-medium text-emerald-800">Nilai esai: {answer.skor}</p>
                                    {answer.catatan && <p className="mt-1 text-sm text-slate-700">{answer.catatan}</p>}
                                  </div>
                                )}
                              </div>
                            )}
                          </section>
                        )
                      })}
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </Card>
    </div>
  )
}
