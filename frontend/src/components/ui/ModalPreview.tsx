'use client'

import { useState } from 'react'
import Button from './Button'
import Modal from './Modal'

// Demo lokal ini hanya membuka dialog untuk pratinjau; tidak menyimpan atau mengirim data.
export default function ModalPreview() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <Button onClick={() => setIsOpen(true)} size="small" variant="secondary">
        Lihat modal
      </Button>
      <Modal
        description="Contoh dialog sederhana untuk menampilkan informasi atau meminta konfirmasi."
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Pratinjau modal"
      >
        <p>Dialog ini hanya pratinjau komponen. Tidak ada data yang disimpan atau dikirim.</p>
      </Modal>
    </>
  )
}
