"use client";

import { useRef, useState, type DragEvent } from "react";
import { apiRequest } from "@/lib/api";
import { parseQuestionWorkbook, questionToCreateRequest, type ImportedQuestion } from "@/lib/question-text-xlsx";
import type { ApiItem, SoalUjian } from "@/lib/lms";
import Button from "@/components/ui/Button";

const messageOf = (error: unknown) => error instanceof Error ? error.message : "File tidak dapat dibaca.";

export default function ImportQuestionsExcel({ examId, startOrder = 0, onImported, onCancel }: { examId: number; startOrder?: number; onImported: () => Promise<void>; onCancel: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<ImportedQuestion[]>([]);
  const [reading, setReading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState("");
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState("");
  const [orderOffset, setOrderOffset] = useState(startOrder);
  const saveLock = useRef(false);

  async function read(file?: File) {
    if (!file || saveLock.current) return;
    setFileName(file.name);
    setError(""); setReport(""); setItems([]);
    if (!file.name.toLowerCase().endsWith(".xlsx")) { setError("Pilih file dengan ekstensi .xlsx."); return; }
    if (file.size > 10 * 1024 * 1024) { setError("Ukuran file maksimal 10 MB."); return; }
    setReading(true);
    try { setItems(await parseQuestionWorkbook(file)); }
    catch (cause) { setError(messageOf(cause)); }
    finally { setReading(false); }
  }
  function downloadTemplate() {
    const anchor = document.createElement("a");
    anchor.href = "/Template_Import_Soal_Ujian_MYLMS.xlsx";
    anchor.download = "Template_Import_Soal_Ujian_MYLMS.xlsx";
    anchor.click();
  }
  function patch(id: string, update: Partial<ImportedQuestion>) { setItems((current) => current.map((item) => item.id === id ? { ...item, ...update, ...(update.soal !== undefined ? { errors: item.errors.filter((reason) => !reason.startsWith("Format soal tidak dikenali:") && !reason.startsWith("Format pilihan tidak dikenali:") && !reason.startsWith("Penanda baris tidak dikenali:")) } : {}), ...(update.jenis !== undefined ? { errors: item.errors.filter((reason) => !reason.startsWith("Jenis soal ")) } : {}), ...(update.number !== undefined ? { errors: item.errors.filter((reason) => !reason.startsWith("Nomor soal wajib")) } : {}) } : item)); }
  function patchOption(id: string, label: string, teks: string) { setItems((current) => current.map((item) => {
    if (item.id !== id) return item;
    const exists = item.options.some((option) => option.label === label);
    const options = (item.jenis === "essay" || label === "E") && !teks.trim()
      ? item.options.filter((option) => option.label !== label)
      : exists ? item.options.map((option) => option.label === label ? { ...option, teks } : option) : [...item.options, { label, teks }].sort((a, b) => a.label.localeCompare(b.label));
    return { ...item, options };
  })); }
  const invalid = items.flatMap((item) => {
    const errors = item.errors.filter((reason) => reason.startsWith("Format soal tidak dikenali:") || reason.startsWith("Format pilihan tidak dikenali:") || reason.startsWith("Penanda baris tidak dikenali:") || reason.startsWith("Jenis soal ") || reason.startsWith("Nomor soal wajib"));
    if (!Number.isInteger(item.number) || item.number < 1) errors.push("Nomor soal wajib berupa bilangan bulat positif.");
    if (!item.soal.trim()) errors.push("Pertanyaan wajib diisi.");
    if (!/^\d+$/.test(item.bobot) || Number(item.bobot) < 1 || Number(item.bobot) > 1000) errors.push("Poin harus berupa bilangan bulat 1–1000.");
    if (item.jenis === "pilihan_ganda") {
      for (const label of ["A", "B", "C", "D"]) if (!item.options.some((option) => option.label === label && option.teks.trim())) errors.push(`Belum memiliki pilihan ${label}.`);
      if (!item.key) errors.push("Belum memiliki kunci jawaban.");
      else if (!item.options.some((option) => option.label === item.key)) errors.push(`Kunci jawaban ${item.key} tidak sesuai dengan pilihan.`);
      for (const option of item.options) if (!option.teks.trim()) errors.push(`Pilihan ${option.label} kosong.`);
    } else if (item.options.length) errors.push("Soal essay tidak boleh memiliki pilihan jawaban.");
    return errors.map((reason) => `Baris Excel ${item.excelRow} (soal ${item.number}): ${reason}`);
  });
  async function save() {
    if (saveLock.current || saving || !items.length || invalid.length) return;
    saveLock.current = true;
    setSaving(true); setError(""); setReport("");
    let saved = 0;
    try {
      for (let index = 0; index < items.length; index++) {
        const item = items[index];
        try {
          const created = await apiRequest<ApiItem<SoalUjian>>(`/ujian/${examId}/soal`, {
            method: "POST",
            body: questionToCreateRequest(item, orderOffset + index),
          });
          if (!created?.data?.id) throw new Error("API belum memberi konfirmasi ID soal tersimpan.");
          saved++;
        } catch (cause) {
          const savedNumbers = items.slice(0, saved).map((question) => question.number);
          const notSentNumbers = items.slice(index + 1).map((question) => question.number);
          setReport(`${saved ? `Soal nomor ${savedNumbers.join(", ")} berhasil disimpan. ` : "Belum ada soal yang terkonfirmasi tersimpan. "}Pengiriman soal nomor ${item.number} gagal atau belum dapat dipastikan: ${messageOf(cause)}${notSentNumbers.length ? ` Soal nomor ${notSentNumbers.join(", ")} belum dikirim.` : ""} Soal yang terkonfirmasi berhasil sudah dikeluarkan dari daftar agar tidak terkirim ulang.`);
          setItems((current) => current.slice(saved));
          setOrderOffset((current) => current + saved);
          await onImported(); return;
        }
      }
      setReport(`Soal nomor ${items.map((item) => item.number).join(", ")} berhasil disimpan ke ujian.`);
      setItems([]);
      await onImported();
    } catch (cause) { setError(messageOf(cause)); }
    finally { saveLock.current = false; setSaving(false); }
  }
  function drop(event: DragEvent<HTMLDivElement>) { event.preventDefault(); setDragging(false); void read(event.dataTransfer.files[0]); }
  const multiple = items.filter((item) => item.jenis === "pilihan_ganda").length;
  const essay = items.length - multiple;
  const total = items.reduce((sum, item) => sum + (Number(item.bobot) || 0), 0);

  return <section className="space-y-5 rounded-xl border border-indigo-200 bg-white p-5 shadow-sm">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-semibold text-slate-900">Import soal dari Excel</h2><p className="mt-1 text-sm text-slate-600">Format tabel: sheet Data Soal. File format teks lama pada sheet Soal tetap didukung. Maksimal 10 MB dan 100 soal.</p></div><Button onClick={downloadTemplate} variant="secondary">Unduh template Excel</Button></div>
    <div onDragEnter={(event) => { event.preventDefault(); setDragging(true); }} onDragOver={(event) => event.preventDefault()} onDragLeave={() => setDragging(false)} onDrop={drop} className={`rounded-xl border-2 border-dashed p-7 text-center ${dragging ? "border-indigo-500 bg-indigo-50" : "border-slate-300 bg-slate-50"}`}>
      <p className="font-medium text-slate-800">Seret file .xlsx ke sini</p><p className="mt-1 text-sm text-slate-500">atau pilih dari perangkat Anda</p>
      <input accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="sr-only" disabled={reading || saving} onChange={(event) => void read(event.target.files?.[0])} ref={input} type="file" />
      <Button className="mt-4" disabled={reading || saving} onClick={() => input.current?.click()} variant="secondary">Pilih file</Button>
      {reading && <p aria-live="polite" className="mt-3 text-sm text-indigo-700">Membaca dan memvalidasi file…</p>}
      {fileName && <p className="mt-3 break-all text-sm text-slate-600">File: {fileName}</p>}
    </div>
    {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {report && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{report}</p>}
    {items.length > 0 && <>
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-700"><span>{items.length} soal terbaca</span><span className="text-emerald-700">{items.length - new Set(invalid.map((message) => message.match(/^Baris Excel (\d+)/)?.[1]).filter(Boolean)).size} valid</span><span className="text-red-700">{new Set(invalid.map((message) => message.match(/^Baris Excel (\d+)/)?.[1]).filter(Boolean)).size} tidak valid</span><span>{multiple} PG</span><span>{essay} essay</span><span>Total {total} poin</span></div>
      {invalid.length > 0 && <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950"><p className="font-semibold">Perbaiki validasi berikut sebelum import:</p><ul className="mt-1 list-inside list-disc">{invalid.map((message, index) => <li key={`${index}-${message}`}>{message}</li>)}</ul></div>}
      <fieldset className="min-w-0 space-y-4" disabled={saving}><ol className="space-y-4">{items.map((item) => {
        const itemErrors = invalid.filter((message) => message.startsWith(`Baris Excel ${item.excelRow} `));
        return <li className="rounded-xl border border-slate-200 p-4" key={item.id}>
          <div className="mb-3 flex items-start justify-between gap-3"><div><span className="text-sm font-semibold text-slate-500">Soal nomor {item.number} · baris Excel {item.excelRow} · </span><span className={`text-sm font-medium ${itemErrors.length ? "text-red-700" : "text-emerald-700"}`}>{itemErrors.length ? `${itemErrors.length} masalah` : "Valid"}</span></div><Button disabled={saving} onClick={() => setItems((current) => current.filter((entry) => entry.id !== item.id))} size="small" variant="quiet">Hapus soal</Button></div>
          <label className="block text-sm font-medium text-slate-700">Pertanyaan<textarea className="mt-1 min-h-20 w-full rounded-md border border-slate-300 p-3" onChange={(event) => patch(item.id, { soal: event.target.value })} value={item.soal} /></label>
          <div className="mt-3 grid gap-3 sm:grid-cols-4"><label className="text-sm font-medium text-slate-700">Nomor<input className="mt-1 block min-h-10 w-full rounded-md border border-slate-300 px-3" min="1" onChange={(event) => patch(item.id, { number: Number(event.target.value) })} step="1" type="number" value={item.number} /></label><label className="text-sm font-medium text-slate-700">Jenis<select className="mt-1 block min-h-10 w-full rounded-md border border-slate-300 px-3" onChange={(event) => patch(item.id, { jenis: event.target.value as ImportedQuestion["jenis"], options: [], key: "" })} value={item.jenis}><option value="pilihan_ganda">PG</option><option value="essay">ESSAY</option></select></label><label className="text-sm font-medium text-slate-700">Poin<input className="mt-1 block min-h-10 w-full rounded-md border border-slate-300 px-3" min="1" max="1000" onChange={(event) => patch(item.id, { bobot: event.target.value })} step="1" type="number" value={item.bobot} /></label>{item.jenis === "pilihan_ganda" && <label className="text-sm font-medium text-slate-700">Kunci jawaban<select className="mt-1 block min-h-10 w-full rounded-md border border-slate-300 px-3" onChange={(event) => patch(item.id, { key: event.target.value })} value={item.key}><option value="">Pilih kunci</option>{item.options.map((option) => <option key={option.label} value={option.label}>{option.label}</option>)}</select></label>}</div>
          {(item.jenis === "pilihan_ganda" || item.options.length > 0) && <div className="mt-3 grid gap-3 sm:grid-cols-2">{["A", "B", "C", "D", "E"].map((label) => { const option = item.options.find((entry) => entry.label === label); return <label className="text-sm font-medium text-slate-700" key={label}>Pilihan {label}{label === "E" && <span className="ml-1 font-normal text-slate-500">(opsional)</span>}<textarea className="mt-1 min-h-16 w-full rounded-md border border-slate-300 p-2" onChange={(event) => patchOption(item.id, label, event.target.value)} value={option?.teks ?? ""} placeholder={label === "E" ? "Opsional" : "Wajib diisi"} /></label>; })}</div>}
          {item.jenis === "essay" && item.key && <label className="mt-3 block text-sm font-medium text-slate-700">Kunci jawaban harus kosong untuk essay<input className="mt-1 block min-h-10 w-full rounded-md border border-slate-300 px-3" onChange={(event) => patch(item.id, { key: event.target.value })} value={item.key} /></label>}
          {itemErrors.length > 0 && <ul className="mt-3 list-inside list-disc text-sm text-red-700">{itemErrors.map((message) => <li key={message}>{message.replace(/^Baris Excel \d+ \(soal \d+\): /, "")}</li>)}</ul>}
        </li>;
      })}</ol></fieldset>
      <div className="flex flex-wrap justify-end gap-2"><Button disabled={saving} onClick={onCancel} variant="secondary">Batal</Button><Button disabled={saving || invalid.length > 0 || items.length === 0} onClick={() => void save()}>{saving ? "Menyimpan soal…" : `Import Semua Soal (${items.length})`}</Button></div>
      <p className="text-xs text-slate-500">Soal dikirim satu per satu ke API ujian yang tersedia. Jika API menolak satu soal, pengiriman berhenti dan hasil tersimpan dilaporkan.</p>
    </>}
    {!items.length && !reading && <Button onClick={onCancel} variant="quiet">Kembali</Button>}
  </section>;
}
