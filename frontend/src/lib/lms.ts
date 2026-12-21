export type Kelas = {
  id: number
  nama: string
  guru_id: number | null
  kode: string
  status?: 'aktif' | 'draft'
  deskripsi: string | null
  guru?: { id: number; nama: string; profile_picture?: string | null } | null
  siswa_count?: number
  materials_count?: number
  tasks_count?: number
  exams_count?: number
  pending_submission_count?: number
  created_at?: string
  updated_at?: string
}

export type UserRecord = {
  id: number
  nama: string
  email: string
  nis: string | null
  nik: string | null
  role: 'admin' | 'guru' | 'siswa'
  profile_picture?: string | null
}

export type Paginated<T> = {
  message: string
  data: T[]
  meta: { current_page: number; last_page: number; per_page: number; total: number }
}

export type UploadMateri = {
  id: number
  user_id: number
  kelas_id: number
  judul: string
  text: string | null
  file: string | null
  mime_type: string | null
  ukuran: number | null
  pengunggah?: { id: number; nama: string }
  created_at: string
  updated_at: string
}

export type Tugas = {
  id: number
  user_id: number
  kelas_id: number
  judul: string
  text: string | null
  file: string | null
  tenggat: string | null
  nilai_maks: number
  created_at: string
  updated_at: string
  kelas?: Pick<Kelas, 'id' | 'nama' | 'guru_id'>
  pengumpulan?: Pengumpulan[]
  pengumpulan_count?: number
  pending_submission_count?: number
}

export type Pengumpulan = {
  id: number
  tugas_id: number
  user_id: number
  jawaban: string | null
  file: string | null
  terlambat: boolean
  submitted_at: string | null
  nilai: number | null
  catatan: string | null
  dinilai_at: string | null
  siswa?: Pick<UserRecord, 'id' | 'nama' | 'email' | 'nis'>
}

export type OpsiSoal = {
  id: number
  soal_id: number
  label: string
  teks: string
  is_correct?: boolean
}

export type SoalUjian = {
  id: number
  ujian_id: number
  soal: string
  jenis: 'pilihan_ganda' | 'essay'
  bobot: number
  urutan: number
  kunci_essay?: string | null
  opsi: OpsiSoal[]
}

export type Ujian = {
  id: number
  user_id: number
  kelas_id: number
  judul: string
  text: string | null
  waktu_mulai: string | null
  waktu_selesai: string | null
  durasi_menit: number | null
  acak_soal: boolean
  tampilkan_hasil: boolean
  is_published: boolean
  created_at: string
  updated_at: string
  soal?: SoalUjian[]
  hasil_saya?: Pick<HasilUjian, 'id' | 'ujian_id' | 'user_id' | 'mulai_at' | 'selesai_at' | 'skor' | 'skor_maks' | 'status'> | null
  hasil_disembunyikan?: boolean
}

export type JawabanUjian = {
  id: number
  hasil_ujian_id: number
  soal_id: number
  opsi_soal_id: number | null
  jawaban_essay: string | null
  is_benar: boolean | null
  skor: number | null
  catatan: string | null
  soal?: Pick<SoalUjian, 'id' | 'soal' | 'jenis' | 'bobot'>
}

export type HasilUjian = {
  id: number
  ujian_id: number
  user_id: number
  mulai_at: string
  selesai_at: string | null
  skor: number
  skor_maks: number
  status: 'berlangsung' | 'menunggu_penilaian' | 'selesai'
  siswa?: Pick<UserRecord, 'id' | 'nama' | 'email' | 'nis'>
  jawaban?: JawabanUjian[]
}

export type ApiList<T> = { message?: string; data: T[] }
export type ApiItem<T> = { message?: string; data: T }

export function formatDate(value: string | null | undefined): string {
  if (!value) return 'Tidak ditentukan'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

// datetime-local memberi waktu lokal tanpa zona; response API berzona harus
// diparse sebagai instant agar jadwal lokal dan pemeriksaan waktu server selaras.
export function parseLocalDateTime(value: string | null | undefined): Date | null {
  if (!value) return null
  if (/(?:Z|[+-]\d{2}:?\d{2})$/i.test(value)) {
    const zonedDate = new Date(value)
    return Number.isNaN(zonedDate.getTime()) ? null : zonedDate
  }
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,}))?)?/)
  if (!match) return null
  const [, year, month, day, hour, minute, second = '0', fraction = '0'] = match
  const milliseconds = Number(`0.${fraction}`) * 1000
  const date = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second), Math.floor(milliseconds))
  return Number.isNaN(date.getTime()) ? null : date
}

export function localDateTimeForApi(value: string | null | undefined): string | null {
  if (!value) return null
  const date = parseLocalDateTime(value)
  return date ? date.toISOString() : null
}

export function formatExamDate(value: string | null | undefined): string {
  if (!value) return 'Tidak ditentukan'
  const date = parseLocalDateTime(value)
  return date ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(date) : formatDate(value)
}
