'use client'

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import { CalendarDays, ChevronLeft, ChevronRight, Clock3 } from 'lucide-react'

type Props = { id: string; label: string; value: string; onChange: (value: string) => void; type?: 'date' | 'datetime-local'; required?: boolean; disabled?: boolean; hint?: string }
const pad = (value: number) => String(value).padStart(2, '0')
const dateValue = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
const parseDate = (value: string) => {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/)
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null
}

export default function DateTimePicker({ id, label, value, onChange, type = 'date', required = false, disabled = false, hint }: Props) {
  const selectedDate = parseDate(value)
  const [open, setOpen] = useState(false)
  const [month, setMonth] = useState(() => {
    const date = parseDate(value) ?? new Date()
    return new Date(date.getFullYear(), date.getMonth(), 1)
  })
  const rootRef = useRef<HTMLDivElement>(null)
  const popoverRef = useRef<HTMLElement>(null)
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null)
  const [popoverStyle, setPopoverStyle] = useState<React.CSSProperties>({})

  useLayoutEffect(() => {
    if (!open) return
    setPortalTarget(rootRef.current?.closest('dialog') ?? document.body)
  }, [open])
  
  useLayoutEffect(() => {
    if (!open || !portalTarget) return
  
    // Probe 0x0 untuk mengetahui origin sebenarnya dari position: fixed
    const probe = document.createElement('div')
    probe.style.cssText =
      'position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;visibility:hidden'
    portalTarget.appendChild(probe)
  
    const updatePosition = () => {
      const origin = probe.getBoundingClientRect()
      const width = Math.min(352, window.innerWidth - 24)
      setPopoverStyle({
        position: 'fixed',
        left: window.innerWidth / 2 - origin.left,
        top: window.innerHeight / 2 - origin.top,
        transform: 'translate(-50%, -50%)',
        width,
        maxHeight: 'calc(100dvh - 2rem)',
        overflowY: 'auto',
        zIndex: 10000,
      })
    }
  
    updatePosition()
    window.addEventListener('resize', updatePosition)
    document.addEventListener('scroll', updatePosition, true)
    return () => {
      window.removeEventListener('resize', updatePosition)
      document.removeEventListener('scroll', updatePosition, true)
      probe.remove()
    }
  }, [open, portalTarget])

  useEffect(() => {
    if (!open) return
    const scrollArea = rootRef.current?.closest('dialog')?.querySelector<HTMLElement>('.overflow-y-auto')
    if (!scrollArea) return
    const previousOverflow = scrollArea.style.overflowY
    scrollArea.style.overflowY = 'hidden'
    return () => { scrollArea.style.overflowY = previousOverflow }
  }, [open])

  useEffect(() => {
    if (!open) return
    const closeOutside = (event: PointerEvent) => {
      const target = event.target as Node
      if (!rootRef.current?.contains(target) && !popoverRef.current?.contains(target)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [open])
  const time = value.match(/T(\d{2}):(\d{2})/)?.slice(1) ?? ['09', '00']
  const cells = useMemo(() => {
    const firstDay = new Date(month.getFullYear(), month.getMonth(), 1)
    const start = new Date(month.getFullYear(), month.getMonth(), 1 - firstDay.getDay())
    const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
    const cellCount = Math.ceil((firstDay.getDay() + daysInMonth) / 7) * 7
    return Array.from({ length: cellCount }, (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index))
  }, [month])
  const displayValue = selectedDate
    ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(selectedDate) + (type === 'datetime-local' && value.includes('T') ? ` · ${time[0]}:${time[1]}` : '')
    : ''

  function chooseDate(date: Date) {
    const day = dateValue(date)
    setMonth(new Date(date.getFullYear(), date.getMonth(), 1))
    if (type === 'datetime-local') {
      onChange(`${day}T${value.match(/T(\d{2}:\d{2})/)?.[1] ?? '09:00'}`)
    } else {
      onChange(day)
    }
  }

  function updateTime(part: 0 | 1, raw: string) {
    if (!selectedDate) return
    const maximum = part === 0 ? 23 : 59
    const next = [...time]
    next[part] = pad(Math.min(maximum, Math.max(0, Number(raw) || 0)))
    onChange(`${dateValue(selectedDate)}T${next[0]}:${next[1]}`)
  }

  function closeOnBlur(event: FocusEvent<HTMLDivElement>) {
    const target = event.relatedTarget as Node | null
    if (!event.currentTarget.contains(target) && !popoverRef.current?.contains(target)) setOpen(false)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') setOpen(false)
  }

  return <div className="relative w-full" onBlur={closeOnBlur} onKeyDown={handleKeyDown} ref={rootRef}>
    <label className="mb-1.5 block text-sm font-medium text-slate-800" htmlFor={id}>{label}{required && <span className="ml-1 text-red-700">*</span>}</label>
    <button aria-expanded={open} aria-haspopup="dialog" aria-required={required} className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-slate-300 bg-white px-4 text-left text-sm text-slate-800 shadow-sm transition hover:border-teal-300 hover:bg-teal-50/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500" disabled={disabled} id={id} onClick={() => { setMonth(new Date((selectedDate ?? new Date()).getFullYear(), (selectedDate ?? new Date()).getMonth(), 1)); setOpen((current) => !current) }} type="button">
      <span className={displayValue ? 'truncate' : 'truncate text-slate-500'}>{displayValue || 'Pilih tanggal'}</span><CalendarDays aria-hidden="true" className="size-5 shrink-0 text-teal-700" />
    </button>
    {hint && <p className="mt-1.5 text-xs leading-5 text-slate-500">{hint}</p>}
    {open && portalTarget && createPortal(<section aria-label={`Pilih ${label.toLowerCase()}`} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xl ring-1 ring-slate-900/5" ref={popoverRef} role="dialog" style={popoverStyle}>
      <div className="flex items-center justify-between gap-3">
        <p className="font-bold text-slate-900">{new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(month)}</p>
        <div className="flex gap-1"><button aria-label="Bulan sebelumnya" className="grid size-9 place-items-center rounded-full text-slate-600 hover:bg-teal-50 hover:text-teal-800" onClick={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))} type="button"><ChevronLeft aria-hidden="true" className="size-5" /></button><button aria-label="Bulan berikutnya" className="grid size-9 place-items-center rounded-full text-slate-600 hover:bg-teal-50 hover:text-teal-800" onClick={() => setMonth((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))} type="button"><ChevronRight aria-hidden="true" className="size-5" /></button></div>
      </div>
      <div className="mt-2 grid grid-cols-7 text-center text-xs font-semibold uppercase text-slate-500">{['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((day) => <span className="py-2" key={day}>{day}</span>)}</div>
      <div className="grid grid-cols-7 gap-1">{cells.map((date) => {
        const sameDay = selectedDate?.getFullYear() === date.getFullYear() && selectedDate?.getMonth() === date.getMonth() && selectedDate?.getDate() === date.getDate()
        const inMonth = date.getMonth() === month.getMonth()
        const isToday = dateValue(date) === dateValue(new Date())
        return <button aria-pressed={sameDay} className={`grid aspect-square place-items-center rounded-full text-sm transition focus-visible:outline-2 focus-visible:outline-teal-700 ${sameDay ? 'bg-teal-700 font-bold text-white hover:bg-teal-800' : inMonth ? 'text-slate-800 hover:bg-teal-50 hover:text-teal-900' : 'text-slate-400 hover:bg-slate-50'} ${isToday && !sameDay ? 'ring-1 ring-inset ring-teal-300' : ''}`} key={dateValue(date)} onClick={() => chooseDate(date)} type="button">{date.getDate()}</button>
      })}</div>
      {type === 'datetime-local' && <div className="mt-4 flex items-end gap-3 border-t border-slate-100 pt-4">
        <div className="flex-1"><label className="mb-1 block text-xs font-semibold text-slate-600" htmlFor={`${id}-hour`}>Jam</label><div className="relative"><Clock3 aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-teal-700" /><input className="min-h-10 w-full rounded-lg border border-slate-300 bg-slate-50 pl-9 pr-3 text-sm tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20" disabled={!selectedDate} id={`${id}-hour`} max={23} min={0} onChange={(event) => updateTime(0, event.target.value)} type="number" value={time[0]} /></div></div>
        <span className="pb-2 font-bold text-slate-400">:</span>
        <div className="flex-1"><label className="mb-1 block text-xs font-semibold text-slate-600" htmlFor={`${id}-minute`}>Menit</label><input className="min-h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20" disabled={!selectedDate} id={`${id}-minute`} max={59} min={0} onChange={(event) => updateTime(1, event.target.value)} type="number" value={time[1]} /></div>
      </div>}
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3"><button className="rounded-full px-3 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50" onClick={() => chooseDate(new Date())} type="button">Hari ini</button><button className="rounded-full bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800" onClick={() => setOpen(false)} type="button">Selesai</button></div>
    </section>, portalTarget)}
  </div>
}
