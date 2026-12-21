'use client'

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react'
import Link from 'next/link'
import { Camera, GraduationCap, Trash2 } from 'lucide-react'
import { apiRequest } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import { formatDate } from '@/lib/lms'
import ProfileAvatar from '@/components/auth/ProfileAvatar'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import { useConfirm } from '@/components/ui/ConfirmDialogProvider'
import { LoadingSkeleton, SkeletonBlock } from '@/components/ui/Skeleton'

type ProfileClass = {
  id: number
  nama: string
  kode: string
  siswa_count?: number
  guru?: { id: number; nama: string } | null
}

type ProfileData = {
  id: number
  nama: string
  email: string
  role: 'guru' | 'siswa'
  nis: string | null
  nik: string | null
  profile_picture: string | null
  created_at: string
  classes: ProfileClass[]
}

const MAX_SIZE_BYTES = 5 * 1024 * 1024
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

export default function ProfileWorkspace({ role }: { role: 'guru' | 'siswa' }) {
  const confirm = useConfirm()
  const { refreshSession } = useAuth()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [profile, setProfile] = useState<ProfileData | null>(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const loadProfile = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await apiRequest<{ data: ProfileData }>('/profile')
      setProfile(response.data)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Profil gagal dimuat.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadProfile()
  }, [loadProfile])

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || uploading) return

    setError(null)
    setNotice(null)

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Format foto harus JPG, PNG, atau WebP.')
      return
    }
    if (file.size > MAX_SIZE_BYTES) {
      setError('Ukuran foto maksimal 5 MB.')
      return
    }

    const formData = new FormData()
    formData.set('profile_picture', file)

    setUploading(true)
    try {
      const response = await apiRequest<{ message: string; data: { profile_picture: string | null } }>(
        '/profile/picture',
        { method: 'POST', body: formData },
      )
      setProfile((current) =>
        current ? { ...current, profile_picture: response.data.profile_picture } : current,
      )
      setNotice(response.message ?? 'Foto profil berhasil diperbarui.')
      await refreshSession()
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Foto profil gagal diperbarui.')
    } finally {
      setUploading(false)
    }
  }

  async function handleDeletePicture() {
    if (!profile?.profile_picture || uploading) return
    const ok = await confirm({
      title: 'Hapus foto profil?',
      message: 'Foto profil Anda akan dihapus dan kembali ke inisial nama.',
      confirmLabel: 'Hapus foto',
      tone: 'danger',
    })
    if (!ok) return

    setUploading(true)
    setError(null)
    setNotice(null)
    try {
      const response = await apiRequest<{ message: string }>('/profile/picture', {
        method: 'DELETE',
      })
      setProfile((current) => (current ? { ...current, profile_picture: null } : current))
      setNotice(response.message ?? 'Foto profil berhasil dihapus.')
      await refreshSession()
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Foto profil gagal dihapus.')
    } finally {
      setUploading(false)
    }
  }

  if (loading) {
    return (
      <LoadingSkeleton className="space-y-5" label="Memuat profil">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <SkeletonBlock className="size-24 rounded-full" />
            <div className="flex-1 space-y-3">
              <SkeletonBlock className="h-6 w-48" />
              <SkeletonBlock className="h-4 w-64" />
              <SkeletonBlock className="h-10 w-40 rounded-full" />
            </div>
          </div>
        </div>
      </LoadingSkeleton>
    )
  }

  if (!profile) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        <p role="alert">{error ?? 'Profil tidak tersedia.'}</p>
        <Button className="mt-3" onClick={() => void loadProfile()} size="small" variant="secondary">
          Coba lagi
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {error && (
        <p aria-live="polite" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p aria-live="polite" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          {notice}
        </p>
      )}

      <Card
        description="Hanya foto profil yang dapat diubah. Untuk perubahan data akun lainnya, hubungi Admin."
        title="Profil Pengguna"
      >
        <div className="flex flex-col gap-5 border-b border-slate-100 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <ProfileAvatar
              name={profile.nama}
              profilePicture={profile.profile_picture}
              size="lg"
            />
            <div className="min-w-0">
              <h2 className="truncate text-xl font-bold text-slate-900">{profile.nama}</h2>
              <p className="mt-0.5 truncate text-sm text-slate-600">{profile.email}</p>
              <span className={`mt-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${profile.role === 'guru' ? 'bg-violet-50 text-violet-800' : 'bg-teal-50 text-teal-800'}`}>
                {profile.role}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              id="profile-picture-input"
              onChange={handleFileChange}
              ref={fileInputRef}
              type="file"
            />
            <Button
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              size="small"
              variant="secondary"
            >
              <Camera aria-hidden="true" className="size-4" />
              {uploading ? 'Mengunggah…' : profile.profile_picture ? 'Ganti foto' : 'Unggah foto'}
            </Button>
            {profile.profile_picture && (
              <Button
                className="hover:bg-red-50 hover:text-red-700"
                disabled={uploading}
                onClick={() => void handleDeletePicture()}
                size="small"
                variant="quiet"
              >
                <Trash2 aria-hidden="true" className="size-4" />
                Hapus
              </Button>
            )}
          </div>
        </div>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg bg-slate-50 p-4">
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Nama Lengkap</dt>
            <dd className="mt-1 text-sm font-semibold text-slate-900">{profile.nama}</dd>
          </div>
          <div className="rounded-lg bg-slate-50 p-4">
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Email</dt>
            <dd className="mt-1 break-all text-sm font-semibold text-slate-900">{profile.email}</dd>
          </div>
          <div className="rounded-lg bg-slate-50 p-4">
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Peran</dt>
            <dd className="mt-1 text-sm font-semibold capitalize text-slate-900">{profile.role}</dd>
          </div>
          <div className="rounded-lg bg-slate-50 p-4">
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
              {profile.role === 'guru' ? 'NIK' : 'NIS'}
            </dt>
            <dd className="mt-1 text-sm font-semibold text-slate-900">
              {profile.role === 'guru' ? profile.nik || 'Belum diisi' : profile.nis || 'Belum diisi'}
            </dd>
          </div>
          <div className="rounded-lg bg-slate-50 p-4 sm:col-span-2">
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Terdaftar sejak</dt>
            <dd className="mt-1 text-sm font-semibold text-slate-900">{formatDate(profile.created_at)}</dd>
          </div>
        </dl>
      </Card>

      <Card
        description={
          role === 'guru'
            ? 'Daftar kelas aktif yang Anda ampu.'
            : 'Daftar kelas aktif yang sedang Anda ikuti.'
        }
        title={role === 'guru' ? 'Kelas yang Diampu' : 'Kelas yang Diikuti'}
      >
        {profile.classes.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500">
            Belum ada kelas aktif.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {profile.classes.map((kelas) => (
              <li key={kelas.id}>
                <Link
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4 transition hover:border-teal-300 hover:bg-teal-50/40"
                  href={`/${role}/kelas/${kelas.id}`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-teal-50 text-teal-700">
                      <GraduationCap aria-hidden="true" className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{kelas.nama}</p>
                      <p className="truncate text-xs text-slate-500">
                        {role === 'guru'
                          ? `${kelas.siswa_count ?? 0} siswa`
                          : `Guru: ${kelas.guru?.nama ?? 'Belum ditugaskan'}`}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-semibold text-slate-500">
                    {kelas.kode}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
