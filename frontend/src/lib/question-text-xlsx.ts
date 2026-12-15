export type ImportedOption = { label: string; teks: string };
export type ImportedQuestion = {
  id: string;
  number: number;
  excelRow: number;
  soal: string;
  jenis: 'pilihan_ganda' | 'essay';
  bobot: string;
  options: ImportedOption[];
  key: string;
  errors: string[];
};
export type QuestionCreateRequest = {
  soal: string;
  jenis: 'pilihan_ganda' | 'essay';
  bobot: number;
  urutan: number;
  opsi?: Array<ImportedOption & { is_correct: boolean }>;
};

export function questionToCreateRequest(question: ImportedQuestion, urutan: number): QuestionCreateRequest {
  const base = { soal: question.soal.trim(), jenis: question.jenis, bobot: Number(question.bobot), urutan };
  return question.jenis === 'essay'
    ? base
    : { ...base, opsi: question.options.map((option) => ({ ...option, is_correct: option.label === question.key })) };
}

const decoder = new TextDecoder();

async function inflateEntries(buffer: ArrayBuffer): Promise<Map<string, Uint8Array>> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  let end = -1;
  for (let i = Math.max(0, bytes.length - 65557); i <= bytes.length - 22; i++) if (view.getUint32(i, true) === 0x06054b50) end = i;
  if (end < 0) throw new Error('Struktur file ZIP/XLSX tidak valid.');
  const count = view.getUint16(end + 10, true);
  let cursor = view.getUint32(end + 16, true);
  const entries = new Map<string, Uint8Array>();
  const DS = DecompressionStream as unknown as new (format: string) => TransformStream<Uint8Array, Uint8Array>;
  for (let i = 0; i < count; i++) {
    const method = view.getUint16(cursor + 10, true), size = view.getUint32(cursor + 20, true);
    const nl = view.getUint16(cursor + 28, true), el = view.getUint16(cursor + 30, true), cl = view.getUint16(cursor + 32, true);
    const offset = view.getUint32(cursor + 42, true), name = decoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nl));
    const start = offset + 30 + view.getUint16(offset + 26, true) + view.getUint16(offset + 28, true);
    const data = bytes.slice(start, start + size);
    if (method === 0) entries.set(name, data);
    else if (method === 8) {
      const stream = new Blob([data]).stream().pipeThrough(new DS('deflate-raw'));
      entries.set(name, new Uint8Array(await new Response(stream).arrayBuffer()));
    } else throw new Error('Kompresi XLSX tidak didukung.');
    cursor += 46 + nl + el + cl;
  }
  return entries;
}

function xml(entries: Map<string, Uint8Array>, path: string): Document {
  const content = entries.get(path);
  if (!content) throw new Error(`Bagian XLSX ${path} tidak ditemukan.`);
  return new DOMParser().parseFromString(decoder.decode(content), 'application/xml');
}
function attr(element: Element, name: string): string { return element.getAttribute(name) ?? ''; }

type SheetRow = { excelRow: number; cells: Map<string, string> };
type ColumnKey = 'nomor' | 'jenis' | 'pertanyaan' | 'opsiA' | 'opsiB' | 'opsiC' | 'opsiD' | 'opsiE' | 'kunci' | 'poin';
const headerNames: Record<string, ColumnKey> = {
  nomor: 'nomor', jenis: 'jenis', pertanyaan: 'pertanyaan',
  'pilihan a': 'opsiA', 'pilihan b': 'opsiB', 'pilihan c': 'opsiC', 'pilihan d': 'opsiD',
  'kunci jawaban': 'kunci', poin: 'poin',
};
const headerLabels: Record<ColumnKey, string> = {
  nomor: 'Nomor', jenis: 'Jenis', pertanyaan: 'Pertanyaan',
  opsiA: 'Pilihan A', opsiB: 'Pilihan B', opsiC: 'Pilihan C', opsiD: 'Pilihan D', opsiE: 'Pilihan E',
  kunci: 'Kunci Jawaban', poin: 'Poin',
};
function columnKey(header: string): ColumnKey | undefined {
  const normalized = header.trim().toLocaleLowerCase().replace(/\s+/g, ' ');
  if (/^pilihan e(?:\s|\(|$)/.test(normalized)) return 'opsiE';
  return headerNames[normalized];
}
function columnName(reference: string): string { return reference.match(/^([A-Z]+)/i)?.[1].toUpperCase() ?? ''; }

function cellText(cell: Element, shared: string[]): string {
  const type = attr(cell, 't');
  if (type === 'inlineStr') return [...cell.getElementsByTagName('t')].map((node) => node.textContent ?? '').join('');
  const value = cell.getElementsByTagName('v')[0]?.textContent ?? '';
  if (type === 's') return shared[Number(value)] ?? '';
  if (type === 'str') return value;
  return value;
}

function worksheetRows(doc: Document, shared: string[]): SheetRow[] {
  const result: SheetRow[] = [];
  let lastRow = 0;
  for (const row of [...doc.getElementsByTagName('row')]) {
    const excelRow = Number(attr(row, 'r')) || lastRow + 1;
    lastRow = excelRow;
    const cells = new Map<string, string>();
    for (const cell of [...row.getElementsByTagName('c')]) {
      const column = columnName(attr(cell, 'r'));
      if (column) cells.set(column, cellText(cell, shared));
    }
    result.push({ excelRow, cells });
  }
  return result;
}

function parseTableRows(rows: SheetRow[]): ImportedQuestion[] {
  const required: ColumnKey[] = ['nomor', 'jenis', 'pertanyaan', 'opsiA', 'opsiB', 'opsiC', 'opsiD', 'kunci', 'poin'];
  let headerIndex = -1;
  let columns = new Map<ColumnKey, string>();
  for (let index = 0; index < rows.length; index++) {
    const found = new Map<ColumnKey, string>();
    for (const [column, value] of rows[index].cells) {
      const key = columnKey(value);
      if (key && !found.has(key)) found.set(key, column);
    }
    if (['nomor', 'jenis', 'pertanyaan'].every((key) => found.has(key as ColumnKey))) {
      headerIndex = index;
      columns = found;
      break;
    }
  }
  if (headerIndex < 0) throw new Error('Header sheet "Data Soal" tidak ditemukan. Pastikan header Nomor, Jenis, dan Pertanyaan tersedia.');
  const missing = required.filter((key) => !columns.has(key));
  if (missing.length) throw new Error(`Header sheet "Data Soal" belum lengkap: ${missing.map((key) => headerLabels[key]).join(', ')}.`);
  const value = (row: SheetRow, key: ColumnKey) => row.cells.get(columns.get(key) ?? '')?.trim() ?? '';
  const questions = rows.slice(headerIndex + 1).flatMap((row, index): ImportedQuestion[] => {
    const fields = [...row.cells.values()].map((item) => item.trim());
    if (fields.every((item) => !item)) return [];
    const errors: string[] = [];
    const rawNumber = value(row, 'nomor');
    const number = /^\d+$/.test(rawNumber) && Number(rawNumber) > 0 ? Number(rawNumber) : row.excelRow;
    if (!/^\d+$/.test(rawNumber) || Number(rawNumber) < 1) errors.push('Nomor soal wajib berupa bilangan bulat positif.');
    const rawKind = value(row, 'jenis').toLocaleUpperCase().replace(/[\s_-]+/g, ' ');
    const isEssay = rawKind === 'ESSAY';
    const isMultipleChoice = rawKind === 'PG' || rawKind === 'PILIHAN GANDA';
    const kind: ImportedQuestion['jenis'] = isEssay ? 'essay' : 'pilihan_ganda';
    if (!isEssay && !isMultipleChoice) errors.push(`Jenis soal "${value(row, 'jenis')}" tidak dikenali. Gunakan PG atau ESSAY.`);
    const soal = value(row, 'pertanyaan');
    if (!soal) errors.push('Pertanyaan wajib diisi.');
    const options: ImportedOption[] = (['A', 'B', 'C', 'D', 'E'] as const).flatMap((letter) => {
      const key = `opsi${letter}` as ColumnKey;
      const teks = value(row, key);
      return teks ? [{ label: letter, teks }] : [];
    });
    const key = value(row, 'kunci').toLocaleUpperCase();
    const score = value(row, 'poin');
    if (!/^\d+$/.test(score) || Number(score) < 1 || Number(score) > 1000) errors.push('Poin harus berupa bilangan bulat 1–1000.');
    if (isMultipleChoice) {
      for (const label of ['A', 'B', 'C', 'D']) if (!value(row, `opsi${label}` as ColumnKey)) errors.push(`Pilihan ${label} wajib diisi.`);
      if (!key) errors.push('Kunci jawaban wajib diisi.');
      else if (!['A', 'B', 'C', 'D', 'E'].includes(key) || !value(row, `opsi${key}` as ColumnKey)) errors.push(`Kunci jawaban ${key} tidak sesuai pilihan yang terisi.`);
    } else if (isEssay) {
      if (options.length) errors.push('Kolom Pilihan A–E harus kosong untuk soal essay.');
      if (key) errors.push('Kunci Jawaban harus kosong untuk soal essay.');
    }
    return [{ id: `excel-${row.excelRow}-${index}`, number, excelRow: row.excelRow, soal, jenis: kind, bobot: score, options, key, errors }];
  });
  if (!questions.length) throw new Error('Sheet "Data Soal" tidak berisi soal.');
  if (questions.length > 100) throw new Error('Maksimal 100 soal per file.');
  return questions;
}

export function parseQuestionText(lines: string[]): ImportedQuestion[] {
  const contentLines = [...lines];
  const nonEmptyIndexes = contentLines.map((line, index) => line.trim() ? index : -1).filter((index) => index >= 0);
  const firstText = nonEmptyIndexes[0];
  const secondText = nonEmptyIndexes[1];
  if (firstText !== undefined && secondText !== undefined &&
      /^FORMAT TEKS SOAL\b/i.test(contentLines[firstText].trim()) &&
      /^Tulis semua soal di kolom A\b/i.test(contentLines[secondText].trim())) {
    contentLines[firstText] = '';
    contentLines[secondText] = '';
  }
  const blocks: string[][] = [];
  const starts: number[] = [];
  let block: string[] = [];
  for (const [index, line] of contentLines.entries()) { if (line.trim()) { if (!block.length) starts.push(index + 1); block.push(line.trim()); } else if (block.length) { blocks.push(block); block = []; } }
  if (block.length) blocks.push(block);
  if (!blocks.length) throw new Error('Sheet Soal kosong atau kolom A tidak berisi soal.');
  const questions = blocks.map((rows, index): ImportedQuestion => {
    const errors: string[] = [];
    let number = index + 1, kind: ImportedQuestion['jenis'] = 'pilihan_ganda', score = '', key = '';
    const questionLines: string[] = [], options: ImportedOption[] = [];
    let currentOption: ImportedOption | undefined;
    const first = rows[0].match(/^(\d+)\s*\.\s*(.*)$/);
    if (first) { number = Number(first[1]); if (first[2]) questionLines.push(first[2]); }
    else { errors.push('Format soal tidak dikenali: baris pertama harus diawali nomor dan titik.'); questionLines.push(rows[0]); }
    for (const row of rows.slice(1)) {
      const option = row.match(/^([A-E])\s*\.\s*(.*)$/i);
      const meta = row.match(/^(Kunci|Poin|Jenis)\s*:\s*(.*)$/i);
      if (option) {
        currentOption = { label: option[1].toUpperCase(), teks: option[2] };
        options.push(currentOption);
      } else if (meta) {
        currentOption = undefined;
        const [, name, value] = meta;
        if (name.toLowerCase() === 'kunci') key = value.trim().toUpperCase();
        if (name.toLowerCase() === 'poin') score = value.trim();
        if (name.toLowerCase() === 'jenis') {
          if (/^essay$/i.test(value.trim())) kind = 'essay';
          else errors.push(`Jenis soal "${value}" tidak dikenal; gunakan ESSAY.`);
        }
      } else if (/^[A-Z]\s*\./i.test(row)) { errors.push(`Format pilihan tidak dikenali: "${row}".`); questionLines.push(row); currentOption = undefined; }
      else if (/^[^:]{1,40}:\s*/.test(row)) { errors.push(`Penanda baris tidak dikenali: "${row}".`); questionLines.push(row); currentOption = undefined; }
      else if (currentOption) currentOption.teks += `\n${row}`;
      else questionLines.push(row);
    }
    const soal = questionLines.join('\n').trim();
    if (!soal) errors.push('Pertanyaan wajib diisi.');
    if (!/^\d+$/.test(score) || Number(score) < 1 || Number(score) > 1000) errors.push('Poin harus berupa bilangan bulat 1–1000.');
    if (kind === 'pilihan_ganda') {
      for (const required of ['A', 'B', 'C', 'D']) if (!options.some((option) => option.label === required)) errors.push(`Belum memiliki pilihan ${required}.`);
      if (!key) errors.push('Belum memiliki kunci jawaban.');
      else if (!options.some((option) => option.label === key)) errors.push(`Kunci jawaban ${key} tidak sesuai dengan pilihan.`);
      for (const option of options) if (!option.teks.trim()) errors.push(`Pilihan ${option.label} kosong.`);
    } else if (options.length) errors.push('Soal essay tidak boleh memiliki pilihan jawaban.');
    return { id: `${index}-${number}`, number, excelRow: starts[index], soal, jenis: kind, bobot: score, options, key, errors };
  });
  if (questions.length > 100) throw new Error('Maksimal 100 soal.');
  return questions;
}

export async function parseQuestionWorkbook(file: File): Promise<ImportedQuestion[]> {
  if (file.size > 10 * 1024 * 1024) throw new Error('Ukuran file maksimal 10 MB.');
  const entries = await inflateEntries(await file.arrayBuffer());
  const workbook = xml(entries, 'xl/workbook.xml');
  const sheets = [...workbook.getElementsByTagName('sheet')];
  const sheet = sheets.find((item) => attr(item, 'name').trim().toLocaleLowerCase() === 'data soal')
    ?? sheets.find((item) => attr(item, 'name').trim().toLocaleLowerCase() === 'soal');
  if (!sheet) throw new Error('Sheet "Data Soal" tidak ditemukan (format tabel baru), atau sheet "Soal" untuk format teks lama.');
  const rels = xml(entries, 'xl/_rels/workbook.xml.rels');
  const relation = [...rels.getElementsByTagName('Relationship')].find((item) => attr(item, 'Id') === attr(sheet, 'r:id'));
  if (!relation) throw new Error('Referensi sheet Soal tidak valid.');
  const target = attr(relation, 'Target').replace(/^\//, '').replace(/^xl\//, '');
  const sheetPath = `xl/${target}`;
  const shared = entries.has('xl/sharedStrings.xml') ? [...xml(entries, 'xl/sharedStrings.xml').getElementsByTagName('si')].map((si) => [...si.getElementsByTagName('t')].map((t) => t.textContent ?? '').join('')) : [];
  const doc = xml(entries, sheetPath);
  if (attr(sheet, 'name').trim().toLocaleLowerCase() === 'data soal') return parseTableRows(worksheetRows(doc, shared));
  const lines: string[] = [];
  let previousRow = 0;
  for (const row of [...doc.getElementsByTagName('row')]) {
    const rowNumber = Number(attr(row, 'r'));
    if (rowNumber > previousRow + 1) for (let gap = previousRow + 1; gap < rowNumber; gap++) lines.push('');
    previousRow = rowNumber || previousRow + 1;
    const cell = [...row.getElementsByTagName('c')].find((item) => /^A\d+$/.test(attr(item, 'r')));
    if (!cell) { lines.push(''); continue; }
    lines.push(cellText(cell, shared));
  }
  return parseQuestionText(lines);
}

