'use client'

import { useEffect, useRef, useState } from 'react'
import { Download, Eye, File, Image as ImageIcon, LoaderCircle, X } from 'lucide-react'
import { apiDownload, saveDownload } from '@/lib/api'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'

type FileUploadFieldProps = {
  id: string
  label: string
  file: File | null
  onChange: (file: File | null) => void
  accept?: string
  required?: boolean
  disabled?: boolean
  hint?: string
}

type FilePreviewProps = {
  name: string
  file?: File
  url?: string
  fallbackName?: string
  downloadLabel?: string
  onError?: (message: string) => void
}

function humanFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function FilePreview({ name, file, url, fallbackName, downloadLabel = 'Unduh file', onError }: FilePreviewProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [objectUrl, setObjectUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resolvedName, setResolvedName] = useState<string | null>(null)
  const [resolvedMime, setResolvedMime] = useState('')
  const objectUrlRef = useRef<string | null>(null)

  useEffect(() => () => {
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
  }, [])

  async function openPreview() {
    setIsOpen(true)
    setError(null)
    if (file) {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
      const nextUrl = URL.createObjectURL(file)
      objectUrlRef.current = nextUrl
      setObjectUrl(nextUrl)
      return
    }
    if (!url || objectUrl) return
    setLoading(true)
    try {
      const result = await apiDownload(url, fallbackName ?? name)
      const nextUrl = URL.createObjectURL(result.blob)
      objectUrlRef.current = nextUrl
      setObjectUrl(nextUrl)
      setResolvedName(result.filename)
      setResolvedMime(result.blob.type)
    } catch (previewError) {
      const message = previewError instanceof Error ? previewError.message : 'Pratinjau file gagal dimuat.'
      setError(message)
      onError?.(message)
    } finally {
      setLoading(false)
    }
  }

  async function downloadFile() {
    if (!url) return
    setDownloading(true)
    try {
      await saveDownload(url, fallbackName ?? name)
    } catch (downloadError) {
      const message = downloadError instanceof Error ? downloadError.message : 'File gagal diunduh.'
      setError(message)
      onError?.(message)
    } finally {
      setDownloading(false)
    }
  }

  const detectedMime = file?.type || resolvedMime
  const detectedExtension = (file?.name ?? resolvedName ?? name).split('.').pop()?.toLowerCase() ?? ''
  const isImage = detectedMime.startsWith('image/') || ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(detectedExtension)
  const isPdf = detectedMime === 'application/pdf' || detectedExtension === 'pdf'
  const isAudio = detectedMime.startsWith('audio/')
  const isVideo = detectedMime.startsWith('video/')
  const isText = detectedMime.startsWith('text/') || ['txt', 'csv', 'json', 'md'].includes(detectedExtension)
  const canDisplay = isImage || isPdf || isAudio || isVideo || isText

  return <>
    <Button onClick={() => void openPreview()} size="small" variant="secondary"><Eye aria-hidden="true" className="size-4" />Pratinjau</Button>
    <Modal description={name} footer={<Button onClick={() => setIsOpen(false)} variant="secondary">Tutup</Button>} isOpen={isOpen} onClose={() => setIsOpen(false)} title="Pratinjau file">
      {loading ? <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-600"><LoaderCircle aria-hidden="true" className="size-5 animate-spin" />Memuat pratinjau…</div> : error ? <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p> : objectUrl && canDisplay ? <div className="max-h-[65vh] overflow-auto rounded-xl bg-slate-100 p-2">
        {isImage && <img alt={`Pratinjau ${name}`} className="mx-auto max-h-[60vh] max-w-full rounded-lg object-contain" src={objectUrl} />}
        {isPdf && <iframe className="h-[60vh] w-full rounded-lg bg-white" src={objectUrl} title={`Pratinjau ${name}`} />}
        {isAudio && <audio className="w-full" controls src={objectUrl}>Browser tidak dapat memutar file ini.</audio>}
        {isVideo && <video className="mx-auto max-h-[60vh] max-w-full rounded-lg" controls src={objectUrl}>Browser tidak dapat memutar file ini.</video>}
        {isText && <iframe className="h-[60vh] w-full rounded-lg bg-white" src={objectUrl} title={`Pratinjau ${name}`} />}
      </div> : objectUrl ? <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center"><File aria-hidden="true" className="mx-auto size-10 text-slate-500" /><p className="mt-3 font-semibold text-slate-800">File siap dibuka</p><p className="mt-1 text-sm text-slate-600">Pratinjau visual tidak tersedia untuk format ini.</p></div> : null}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 p-3"><div className="flex min-w-0 items-center gap-2 text-sm text-slate-700">{isImage ? <ImageIcon aria-hidden="true" className="size-4 shrink-0" /> : <File aria-hidden="true" className="size-4 shrink-0" />}<span className="truncate">{resolvedName ?? name}</span>{file && <span className="shrink-0 text-xs text-slate-500">{humanFileSize(file.size)}</span>}</div>{url && <Button disabled={downloading} onClick={() => void downloadFile()} size="small" variant="secondary"><Download aria-hidden="true" className="size-4" />{downloading ? 'Mengunduh…' : downloadLabel}</Button>}</div>
    </Modal>
  </>
}

export default function FileUploadField({ id, label, file, onChange, accept, required = false, disabled = false, hint }: FileUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  function clearFile() {
    onChange(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  return <div className="space-y-2">
    <label className="block text-sm font-medium text-slate-800" htmlFor={id}>{label}{required && <span className="ml-1 text-red-700" aria-hidden="true">*</span>}</label>
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-300 bg-white p-3">
      <input accept={accept} aria-required={required} className="sr-only" disabled={disabled} id={id} onChange={(event) => onChange(event.target.files?.[0] ?? null)} ref={inputRef} type="file" />
      <Button disabled={disabled} onClick={() => inputRef.current?.click()} size="small" variant="secondary">Pilih file</Button>
      <span className="min-w-0 flex-1 truncate text-sm text-slate-600">{file?.name ?? 'Belum ada file dipilih'}</span>
      {file && <><FilePreview file={file} name={file.name} /><Button aria-label="Hapus file pilihan" disabled={disabled} onClick={clearFile} size="small" variant="quiet"><X aria-hidden="true" className="size-4" /></Button></>}
    </div>
    {hint && <p className="text-xs text-slate-500">{hint}</p>}
  </div>
}
