'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2, Clock3, Trophy } from 'lucide-react'
import { ApiError, apiRequest } from '@/lib/api'
import type { ApiItem, ApiList, HasilUjian, Kelas, OpsiSoal, SoalUjian, Ujian } from '@/lib/lms'
import { formatExamDate, parseLocalDateTime } from '@/lib/lms'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { CardGridSkeleton } from '@/components/ui/Skeleton'
import { useConfirm } from '@/components/ui/ConfirmDialogProvider'
import { BackButton } from '@/components/ui/BackLink'

type AttemptState = { hasil_id: number; mulai_at: string; batas_waktu: string | null }
type AnswerValue = { opsi_soal_id: string; jawaban_essay: string }
type Props = { examId: number }

const errorMessage = (error: unknown) => error instanceof Error ? error.message : 'Permintaan ujian gagal.'
const isAnswered = (question: SoalUjian, value?: AnswerValue) => question.jenis === 'pilihan_ganda' ? Boolean(value?.opsi_soal_id) : Boolean(value?.jawaban_essay.trim())

export default function StudentExamPage({ examId }: Props) {
  const confirm = useConfirm()
  const router = useRouter()
  const [exam, setExam] = useState<Ujian | null>(null)
  const [className, setClassName] = useState('')
  const [result, setResult] = useState<HasilUjian | null>(null)
  const [attempt, setAttempt] = useState<AttemptState | null>(null)
  const [answers, setAnswers] = useState<Record<number, AnswerValue>>({})
  const [saveStatus, setSaveStatus] = useState<Record<number, string>>({})
  const [activeIndex, setActiveIndex] = useState(0)
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [resultHidden, setResultHidden] = useState(false)
  const timers = useRef<Record<number, number>>({})
  const requests = useRef<Record<number, Promise<boolean> | undefined>>({})

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [detail, classes] = await Promise.all([
        apiRequest<ApiItem<Ujian>>(`/ujian/${examId}`),
        apiRequest<ApiList<Kelas>>('/kelas'),
      ])
      const sortedExam = { ...detail.data, soal: [...(detail.data.soal ?? [])].sort((a, b) => a.urutan - b.urutan) }
      setExam(sortedExam)
      setClassName(classes.data.find((kelas) => kelas.id === sortedExam.kelas_id)?.nama ?? 'Kelas')
      try {
        const ownResult = await apiRequest<ApiItem<HasilUjian | null>>(`/ujian/${examId}/hasil-saya`)
        setResult(ownResult.data)
        setResultHidden(false)
        const savedAnswers = ownResult.data?.jawaban ?? []
        setAnswers(Object.fromEntries(savedAnswers.map((answer) => [answer.soal_id, {
          opsi_soal_id: answer.opsi_soal_id?.toString() ?? '',
          jawaban_essay: answer.jawaban_essay ?? '',
        }])))
        setSaveStatus(Object.fromEntries(savedAnswers.map((answer) => [answer.soal_id, 'Tersimpan'])))
        if (ownResult.data?.status === 'berlangsung') {
          const resumed = await apiRequest<ApiItem<AttemptState>>(`/ujian/${examId}/start`, { method: 'POST' })
          setAttempt(resumed.data)
        }
      } catch (resultError) {
        if (!(resultError instanceof ApiError && resultError.status === 403)) throw resultError
        setResultHidden(true)
        setAttempt(null)
      }
    } catch (loadError) { setError(errorMessage(loadError)) }
    finally { setLoading(false) }
  }, [examId])

  useEffect(() => { void load() }, [load])
  useEffect(() => () => Object.values(timers.current).forEach((timer) => window.clearTimeout(timer)), [])

  useEffect(() => {
    if (!attempt?.batas_waktu) { setSecondsLeft(null); return }
    const update = () => {
      const deadline = parseLocalDateTime(attempt.batas_waktu)
      setSecondsLeft(deadline ? Math.max(0, Math.ceil((deadline.getTime() - Date.now()) / 1000)) : null)
    }
    update()
    const interval = window.setInterval(update, 1000)
    return () => window.clearInterval(interval)
  }, [attempt?.batas_waktu])

  const questions = exam?.soal ?? []
  const answeredCount = questions.filter((question) => isAnswered(question, answers[question.id])).length
  const unansweredCount = questions.length - answeredCount
  const canShowFinish = questions.length === 1 || unansweredCount === 0
  const currentQuestion = questions[Math.min(activeIndex, Math.max(questions.length - 1, 0))]
  const scorePercent = result && result.skor_maks > 0
    ? Math.max(0, Math.min(100, (result.skor / result.skor_maks) * 100))
    : 0

  async function startExam() {
    if (!exam || working) return
    setWorking(true)
    setError('')
    try {
      const response = await apiRequest<ApiItem<AttemptState>>(`/ujian/${exam.id}/start`, { method: 'POST' })
      setAttempt(response.data)
      setNotice('Ujian dimulai. Jawaban akan tersimpan otomatis.')
    } catch (startError) { setError(errorMessage(startError)) }
    finally { setWorking(false) }
  }

  async function saveAnswer(question: SoalUjian, value: AnswerValue): Promise<boolean> {
    if (!exam || !attempt) return false
    const previous = requests.current[question.id]
    if (previous) await previous.catch(() => false)
    const body = question.jenis === 'pilihan_ganda'
      ? { opsi_soal_id: Number(value.opsi_soal_id) }
      : { jawaban_essay: value.jawaban_essay }
    const request = (async () => {
      setSaveStatus((current) => ({ ...current, [question.id]: 'Menyimpan…' }))
      try {
        await apiRequest<ApiItem<unknown>>(`/ujian/${exam.id}/jawaban/${question.id}`, { method: 'PUT', body })
        setSaveStatus((current) => ({ ...current, [question.id]: 'Tersimpan' }))
        return true
      } catch (saveError) {
        setSaveStatus((current) => ({ ...current, [question.id]: 'Gagal disimpan' }))
        setError(errorMessage(saveError))
        return false
      }
    })()
    requests.current[question.id] = request
    try { return await request } finally { requests.current[question.id] = undefined }
  }

  function updateAnswer(question: SoalUjian, value: AnswerValue) {
    setAnswers((current) => ({ ...current, [question.id]: value }))
    setSaveStatus((current) => ({ ...current, [question.id]: 'Menunggu penyimpanan…' }))
    const previousTimer = timers.current[question.id]
    if (previousTimer) window.clearTimeout(previousTimer)
    timers.current[question.id] = window.setTimeout(() => {
      delete timers.current[question.id]
      void saveAnswer(question, value)
    }, 650)
  }

  async function finishExam() {
    if (!exam || !attempt || working) return
    if (!(await confirm({
      title: 'Kumpulkan ujian?',
      message: `${answeredCount} dari ${questions.length} soal sudah terjawab. Jawaban akan disimpan sebelum ujian dikumpulkan.`,
      confirmLabel: 'Kumpulkan ujian',
    }))) return
    setWorking(true)
    setError('')
    for (const question of questions) {
      const timer = timers.current[question.id]
      if (timer) window.clearTimeout(timer)
      delete timers.current[question.id]
      const value = answers[question.id]
      if (isAnswered(question, value) && !await saveAnswer(question, value)) {
        setWorking(false)
        return
      }
    }
    try {
      const response = await apiRequest<ApiItem<HasilUjian>>(`/ujian/${exam.id}/finish`, { method: 'POST' })
      setAttempt(null)
      setResult(response.data)
      setNotice(response.message ?? 'Ujian berhasil dikumpulkan.')
      try {
        const ownResult = await apiRequest<ApiItem<HasilUjian | null>>(`/ujian/${exam.id}/hasil-saya`)
        setResult(ownResult.data)
      } catch (resultError) {
        if (!(resultError instanceof ApiError && resultError.status === 403)) throw resultError
        setResultHidden(true)
      }
    } catch (finishError) { setError(errorMessage(finishError)) }
    finally { setWorking(false) }
  }

  if (loading) return <div className="mx-auto max-w-5xl"><CardGridSkeleton count={2} label="Memuat ujian" className="grid gap-4 md:grid-cols-2" /></div>
  if (error && !exam) return <div className="mx-auto max-w-5xl space-y-4"><p className="rounded-lg bg-red-50 p-4 text-sm text-red-800" role="alert">{error}</p><Button onClick={() => void load()} variant="secondary">Coba lagi</Button></div>
  if (!exam) return null

  return <div className="mx-auto max-w-6xl space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm text-slate-500">{className}</p><h1 className="mt-1 text-2xl font-semibold text-slate-900">{exam.judul}</h1></div><BackButton onClick={() => router.push('/siswa/ujian')}>Kembali ke daftar ujian</BackButton></div>
    {error && <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
    {notice && <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800" role="status">{notice}</p>}
    {!attempt && !result && !resultHidden && <Card title="Ringkasan ujian" description={exam.text || 'Tidak ada deskripsi tambahan.'}>
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600"><span>Durasi: {exam.durasi_menit ? `${exam.durasi_menit} menit` : 'Tanpa batas waktu'}</span><span>Mulai: {formatExamDate(exam.waktu_mulai)}</span><span>Selesai: {formatExamDate(exam.waktu_selesai)}</span><span>Jumlah soal: {questions.length}</span></div>
      <Button className="mt-5" disabled={working || !exam.is_published || questions.length === 0} onClick={() => void startExam()}>{working ? 'Memproses…' : 'Mulai ujian'}</Button>
    </Card>}
    {result && !attempt && <Card aria-label="Ringkasan hasil ujian" className="border-teal-100" title="Ujian selesai">
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_15rem] md:items-center">
        <div>
          <div className="flex items-start gap-4">
            <span className={`grid size-12 shrink-0 place-items-center rounded-full ${result.status === 'selesai' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
              {result.status === 'selesai' ? <CheckCircle2 aria-hidden="true" className="size-6" /> : <Clock3 aria-hidden="true" className="size-6" />}
            </span>
            <div>
              <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${result.status === 'selesai' ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>
                {result.status === 'menunggu_penilaian' ? 'Menunggu penilaian esai' : 'Selesai dinilai'}
              </span>
              <h2 className="mt-2 text-xl font-bold text-slate-900">
                {result.status === 'menunggu_penilaian' ? 'Jawabanmu sudah dikumpulkan' : 'Hasil ujian sudah tersedia'}
              </h2>
              <p className="mt-1 max-w-xl text-sm leading-6 text-slate-600">
                {result.status === 'menunggu_penilaian'
                  ? 'Guru sedang memeriksa jawaban esai. Nilai akhir akan tersedia setelah penilaian selesai.'
                  : 'Semua jawaban sudah diperiksa. Berikut ringkasan hasil ujianmu.'}
              </p>
              {result.selesai_at && <p className="mt-3 text-xs text-slate-500">Dikumpulkan {formatExamDate(result.selesai_at)}</p>}
            </div>
          </div>
          {!resultHidden && result.status === 'selesai' && (
            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                <span className="font-semibold text-slate-700">Nilai akhir</span>
                <span className="font-bold text-slate-900">{result.skor}/{result.skor_maks}</span>
              </div>
              <div aria-label={`${scorePercent.toFixed(0)} persen`} className="h-3 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuemax={100} aria-valuemin={0} aria-valuenow={Math.round(scorePercent)}>
                <div className="h-full rounded-full bg-teal-600 transition-all" style={{ width: `${scorePercent}%` }} />
              </div>
              <p className="mt-2 text-right text-xs text-slate-500">{scorePercent.toFixed(0)}% dari nilai maksimal</p>
            </div>
          )}
        </div>
        {!resultHidden && result.status === 'selesai' && (
          <div className="rounded-xl border border-teal-200 bg-gradient-to-br from-teal-50 to-white p-5 text-center">
            <span className="mx-auto grid size-11 place-items-center rounded-full bg-white text-amber-600 shadow-sm"><Trophy aria-hidden="true" className="size-5" /></span>
            <p className="mt-3 text-sm font-medium text-slate-600">Nilai akhir</p>
            <p className="text-4xl font-bold tracking-tight text-teal-800">{result.skor}</p>
            <p className="text-sm text-slate-500">dari {result.skor_maks} poin</p>
          </div>
        )}
      </div>
      {resultHidden && <p className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">Hasil belum dapat dilihat sesuai pengaturan Guru.</p>}
    </Card>}
    {resultHidden && !attempt && !result && <Card className="border-teal-100" title="Ujian selesai">
      <div className="flex items-start gap-4"><span className="grid size-12 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-700"><CheckCircle2 aria-hidden="true" className="size-6" /></span><div><h2 className="font-semibold text-slate-900">Jawaban berhasil dikumpulkan</h2><p className="mt-1 text-sm leading-6 text-slate-600">Hasil belum dapat dilihat sesuai pengaturan Guru. Periksa kembali nanti untuk melihat nilai dan umpan balik.</p></div></div>
    </Card>}
    {attempt && <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-950"><span>Mulai {formatExamDate(attempt.mulai_at)}{attempt.batas_waktu ? ` · Batas ${formatExamDate(attempt.batas_waktu)}` : ''}</span>{exam.durasi_menit !== null && secondsLeft !== null && <strong className="text-base tabular-nums">{Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}</strong>}</div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <section className="min-w-0 space-y-4">
          {currentQuestion ? <Card title={`Soal ${activeIndex + 1} dari ${questions.length}`} description={`${currentQuestion.jenis === 'pilihan_ganda' ? 'Pilihan ganda' : 'Esai'} · ${currentQuestion.bobot} poin`}>
            <p className="whitespace-pre-wrap text-base leading-7 text-slate-900">{currentQuestion.soal}</p>
            {currentQuestion.jenis === 'pilihan_ganda' ? <div className="mt-5 space-y-3">{currentQuestion.opsi.map((option: OpsiSoal) => <label className="flex min-h-12 cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 text-sm hover:bg-slate-50" key={option.id}><input checked={answers[currentQuestion.id]?.opsi_soal_id === String(option.id)} className="mt-1" disabled={working} name={`question-${currentQuestion.id}`} onChange={() => updateAnswer(currentQuestion, { opsi_soal_id: String(option.id), jawaban_essay: '' })} type="radio" /><span><strong className="mr-2">{option.label}.</strong>{option.teks}</span></label>)}</div> : <textarea className="mt-5 block min-h-56 w-full rounded-lg border border-slate-300 p-4 text-sm leading-6 disabled:bg-slate-50" disabled={working} onChange={(event) => updateAnswer(currentQuestion, { opsi_soal_id: '', jawaban_essay: event.target.value })} placeholder="Tulis jawaban esai" value={answers[currentQuestion.id]?.jawaban_essay ?? ''} />}
            <p aria-live="polite" className="mt-4 border-t pt-3 text-xs text-slate-600">Status jawaban: {saveStatus[currentQuestion.id] ?? 'Belum dijawab'}</p>
          </Card> : <Card title="Belum ada soal"><p className="text-sm text-slate-500">Ujian ini belum memiliki soal.</p></Card>}
          <div className="flex justify-between gap-3"><Button disabled={working || activeIndex === 0} onClick={() => setActiveIndex((index) => Math.max(0, index - 1))} variant="secondary">Kembali</Button><Button disabled={working || activeIndex >= questions.length - 1} onClick={() => setActiveIndex((index) => Math.min(questions.length - 1, index + 1))}>Selanjutnya</Button></div>
        </section>
        <aside className="space-y-4 lg:sticky lg:top-6">
          <Card title="Navigasi soal" description={`${answeredCount} dari ${questions.length} soal terjawab`}>
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-6 lg:grid-cols-4">{questions.map((question, index) => { const answered = isAnswered(question, answers[question.id]); return <button aria-current={index === activeIndex ? 'step' : undefined} aria-label={`Soal ${index + 1}${answered ? ', sudah dijawab' : ', belum dijawab'}`} className={`min-h-10 rounded-md border text-sm font-medium ${index === activeIndex ? 'border-blue-700 bg-blue-700 text-white' : answered ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`} key={question.id} onClick={() => setActiveIndex(index)} type="button">{index + 1}</button> })}</div>
            <div className="mt-4 space-y-2 border-t pt-4"><p className="text-xs text-slate-600">Terjawab: {answeredCount} · Belum dijawab: {unansweredCount}</p>{canShowFinish ? <Button className="w-full bg-blue-700 hover:bg-blue-800" disabled={working} onClick={() => void finishExam()}>{working ? 'Menyimpan dan mengumpulkan…' : 'Kumpulkan ujian'}</Button> : <p className="text-xs leading-5 text-slate-500">Jawab semua soal untuk menampilkan tombol kumpulkan.</p>}</div>
          </Card>
        </aside>
      </div>
    </>}
  </div>
}
