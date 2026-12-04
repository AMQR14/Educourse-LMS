'use client'

import { useState, type FormEvent } from 'react'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Modal from '@/components/ui/Modal'

export default function StudentJoinClass() {
  const [isOpen, setIsOpen] = useState(false)

  // Form submit sengaja dihentikan karena validasi dan keanggotaan adalah kewenangan backend.
  function preventUnavailableSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
  }

  return (
    <>
      <Button onClick={() => setIsOpen(true)} variant="secondary">Gabung Kelas</Button>
      <Modal
        description="Masukkan kode dari Guru. Kode belum dapat divalidasi karena API belum tersambung."
        footer={(
          <>
            <Button onClick={() => setIsOpen(false)} variant="secondary">Batal</Button>
            <Button disabled form="join-class-form" title="Gabung tersedia setelah API backend terhubung" type="submit">
              Gabung
            </Button>
          </>
        )}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Gabung Kelas"
      >
        <form className="space-y-4" id="join-class-form" onSubmit={preventUnavailableSubmit}>
          <Input
            autoComplete="off"
            id="class-code"
            label="Kode kelas"
            placeholder="Masukkan kode dari Guru"
          />
          <p className="text-sm leading-5 text-slate-600">
            Setelah API tersedia, server akan memeriksa kode lalu menampilkan kelas dan Guru untuk dikonfirmasi.
          </p>
          <p className="text-sm text-slate-600">
            Gabung dinonaktifkan. Belum ada permintaan atau keanggotaan yang dikirim.
          </p>
        </form>
      </Modal>
    </>
  )
}
