'use client'

import { useState, type FormEvent } from 'react'
import { apiRequest, ApiError } from '@/lib/api'
import type { ApiItem, Kelas } from '@/lib/lms'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'

export default function StudentJoinClass() {
  const [isOpen, setIsOpen] = useState(false)
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function joinClass(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return
    const normalizedCode = code.trim().toUpperCase()
    if (!normalizedCode) {
      setError('Masukkan kode kelas dari Guru.')
      return
    }
    setLoading(true)
    setError(null)
    setNotice(null)
    try {
      const response = await apiRequest<ApiItem<Kelas>>('/kelas/join', {
        method: 'POST', body: { kode_kelas: normalizedCode },
      })
      setNotice(`Berhasil bergabung ke kelas ${response.data.nama}.`)
      setCode('')
      setIsOpen(false)
      window.dispatchEvent(new Event('mylms:classes-changed'))
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 404) setError('Kode kelas tidak ditemukan. Periksa kembali kode dari Guru.')
      else if (requestError instanceof ApiError && requestError.status === 422) setError(requestError.message || 'Kamu sudah bergabung di kelas ini.')
      else setError(requestError instanceof Error ? requestError.message : 'Belum berhasil bergabung ke kelas.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="flex flex-col items-end gap-2">
        {notice && <p aria-live="polite" className="text-right text-sm text-emerald-700">{notice}</p>}
        <Button onClick={() => { setError(null); setIsOpen(true) }} variant="secondary">Gabung Kelas</Button>
      </div>
      <Modal description="Masukkan kode kelas yang diberikan Guru." footer={(
        <><Button disabled={loading} onClick={() => setIsOpen(false)} variant="secondary">Batal</Button><Button disabled={loading} form="join-class-form" type="submit">{loading ? 'Mengirim…' : 'Gabung'}</Button></>
      )} isOpen={isOpen} onClose={() => setIsOpen(false)} size="sm" title="Gabung Kelas">
        <form className="space-y-4" id="join-class-form" onSubmit={joinClass}>
          <Input autoComplete="off" id="class-code" label="Kode kelas" onChange={(event) => setCode(event.target.value)} placeholder="Contoh: ABC123" required value={code} />
          {error && <p aria-live="polite" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
        </form>
      </Modal>
    </>
  )
}
