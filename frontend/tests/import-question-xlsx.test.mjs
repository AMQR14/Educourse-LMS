import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { deflateRawSync } from "node:zlib";
import { parseQuestionText, parseQuestionWorkbook, questionToCreateRequest } from "../src/lib/question-text-xlsx.ts";

function decodeXml(value) {
  return value.replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
}

class XmlElement {
  constructor(name, attributes = {}) { this.name = name; this.attributes = attributes; this.children = []; this.text = ""; }
  getAttribute(name) { return this.attributes[name] ?? null; }
  getElementsByTagName(name) {
    const result = [];
    const visit = (node) => node.children.forEach((child) => {
      if (child.name === name) result.push(child);
      visit(child);
    });
    visit(this);
    return result;
  }
  get textContent() { return this.text + this.children.map((child) => child.textContent).join(""); }
}

globalThis.DOMParser = class {
  parseFromString(source) {
    const document = new XmlElement("#document");
    const stack = [document];
    const tokens = source.match(/<\?[\s\S]*?\?>|<!--[\s\S]*?-->|<![^>]*>|<\/?[\w:.-]+(?:\s+[^<>]*?)?\/?>|[^<]+/g) ?? [];
    for (const token of tokens) {
      if (token.startsWith("<?") || token.startsWith("<!--") || token.startsWith("<!")) continue;
      if (token.startsWith("</")) { stack.pop(); continue; }
      if (!token.startsWith("<")) { stack.at(-1).text += decodeXml(token); continue; }
      const match = token.match(/^<([\w:.-]+)([\s\S]*?)\/?\s*>$/);
      if (!match) continue;
      const [, name, rawAttributes] = match;
      const attributes = Object.fromEntries([...rawAttributes.matchAll(/([^\s=]+)="([^"]*)"/g)].map((item) => [item[1], decodeXml(item[2])]));
      const element = new XmlElement(name, attributes);
      stack.at(-1).children.push(element);
      if (!token.endsWith("/>")) stack.push(element);
    }
    return { getElementsByTagName: (name) => document.getElementsByTagName(name) };
  }
};

function crc32(buffer) {
  let crc = -1;
  for (const byte of buffer) { crc ^= byte; for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (-(crc & 1) & 0xedb88320); }
  return (crc ^ -1) >>> 0;
}

function makeWorkbook(lines, dataSheetName = "Soal") {
  const escapeXml = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const rows = lines.map((line, index) => {
    if (line === "" || (Array.isArray(line) && line.every((value) => !value))) return `<row r="${index + 1}"/>`;
    const values = Array.isArray(line) ? line : [line];
    const cells = values.map((value, columnIndex) => value === undefined ? "" : `<c r="${String.fromCharCode(65 + columnIndex)}${index + 1}" t="inlineStr"><is><t>${escapeXml(String(value))}</t></is></c>`).join("");
    return `<row r="${index + 1}">${cells}</row>`;
  }).join("");
  const xmlSheetName = escapeXml(dataSheetName);
  const files = {
    "xl/workbook.xml": `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Petunjuk" sheetId="1" r:id="rId1"/><sheet name="${xmlSheetName}" sheetId="2" r:id="rId2"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="worksheets/sheet2.xml"/></Relationships>',
    "xl/worksheets/sheet1.xml": '<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>INSTRUKSI DIABAIKAN</t></is></c></row></sheetData></worksheet>',
    "xl/worksheets/sheet2.xml": `<worksheet><sheetData>${rows}</sheetData></worksheet>`,
  };
  const locals = [], centrals = [];
  let localOffset = 0;
  for (const [path, xml] of Object.entries(files)) {
    const name = Buffer.from(path), source = Buffer.from(xml), compressed = deflateRawSync(source), crc = crc32(source);
    const local = Buffer.alloc(30 + name.length + compressed.length);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(8, 8); local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compressed.length, 18); local.writeUInt32LE(source.length, 22); local.writeUInt16LE(name.length, 26);
    name.copy(local, 30); compressed.copy(local, 30 + name.length); locals.push(local);
    const central = Buffer.alloc(46 + name.length);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(8, 10);
    central.writeUInt32LE(crc, 16); central.writeUInt32LE(compressed.length, 20); central.writeUInt32LE(source.length, 24);
    central.writeUInt16LE(name.length, 28); central.writeUInt32LE(localOffset, 42); name.copy(central, 46); centrals.push(central);
    localOffset += local.length;
  }
  const centralSize = centrals.reduce((sum, item) => sum + item.length, 0);
  const end = Buffer.alloc(22), count = Object.keys(files).length; end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(count, 8); end.writeUInt16LE(count, 10);
  end.writeUInt32LE(centralSize, 12); end.writeUInt32LE(localOffset, 16);
  return Buffer.concat([...locals, ...centrals, end]);
}

test("membaca template tabel baru, memakai Data Soal dan mengabaikan Petunjuk", async () => {
  const bytes = await readFile(new URL("../public/Template_Import_Soal_Ujian_MYLMS.xlsx", import.meta.url));
  const file = { size: bytes.byteLength, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
  const questions = await parseQuestionWorkbook(file);
  assert.equal(questions.length, 2);
  assert.equal(questions[0].number, 1);
  assert.equal(questions[0].excelRow, 2);
  assert.equal(questions[0].soal, "Apa kepanjangan HTML?");
  assert.deepEqual(questions[0].options.map(({ label }) => label), ["A", "B", "C", "D"]);
  assert.equal(questions[0].key, "A");
  assert.equal(questions[1].jenis, "essay");
  assert.doesNotMatch(JSON.stringify(questions), /INSTRUKSI DIABAIKAN/);
});

test("membaca file template teks lama pada sheet Soal", async () => {
  const bytes = await readFile(new URL("../public/Template_Import_Soal_MYLMS_Format_Teks.xlsx", import.meta.url));
  const file = { size: bytes.byteLength, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
  const questions = await parseQuestionWorkbook(file);
  assert.equal(questions.length, 2);
  assert.equal(questions[0].soal, "Apa kepanjangan dari HTML?");
  assert.equal(questions[1].jenis, "essay");
});

test("header tabel dicari berdasarkan nama, tidak bergantung pada urutan kolom", async () => {
  const header = ["Poin", "Pilihan B", "Nomor", "Jenis", "Kunci Jawaban", "Pertanyaan", "Pilihan A", "Pilihan D", "Pilihan C", "Pilihan E (Opsional)"];
  const row = ["10", "Beta", "23", "PG", "E", "Pertanyaan <h1>panjang</h1>", "Alpha", "Delta", "Gamma", "Epsilon"];
  const essay = ["20", "", "24", "ESSAY", "", "Essay <p>teks</p>", "", "", "", ""];
  const bytes = makeWorkbook([header, row, essay, [], []], "Data Soal");
  const file = { size: bytes.length, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
  const questions = await parseQuestionWorkbook(file);
  assert.equal(questions.length, 2);
  assert.equal(questions[0].number, 23);
  assert.equal(questions[0].key, "E");
  assert.equal(questions[0].options.find((option) => option.label === "E").teks, "Epsilon");
  assert.equal(questions[1].jenis, "essay");
  assert.deepEqual(questions.map((question) => question.errors), [[], []]);
});

test("validasi tabel melaporkan nomor baris Excel untuk nomor, jenis, opsi, kunci, dan poin salah", async () => {
  const header = ["Nomor", "Jenis", "Pertanyaan", "Pilihan A", "Pilihan B", "Pilihan C", "Pilihan D", "Pilihan E (Opsional)", "Kunci Jawaban", "Poin"];
  const badRow = ["", "PG", "", "A", "B", "C", "", "", "Z", "1001"];
  const unknownType = ["7", "MC", "Tanya", "A", "B", "C", "D", "", "A", "2"];
  const bytes = makeWorkbook([header, badRow, unknownType], "Data Soal");
  const file = { size: bytes.length, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
  const [question] = await parseQuestionWorkbook(file);
  assert.equal(question.excelRow, 2);
  assert.ok(question.errors.some((error) => error.includes("Nomor soal wajib")));
  assert.ok(question.errors.some((error) => error.includes("Pertanyaan wajib")));
  assert.ok(question.errors.some((error) => error.includes("Pilihan D")));
  assert.ok(question.errors.some((error) => error.includes("Kunci jawaban Z")));
  assert.ok(question.errors.some((error) => error.includes("Poin harus")));
  assert.ok(question.errors.every((error) => error));
  const [, invalidKind] = await parseQuestionWorkbook(file);
  assert.ok(invalidKind.errors.some((error) => error.includes("Gunakan PG atau ESSAY")));
});

test("sheet Data Soal dengan header keliru ditolak dengan pesan yang jelas", async () => {
  const bytes = makeWorkbook([["Nomor", "Teks tidak cocok"]], "Data Soal");
  const file = { size: bytes.length, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
  await assert.rejects(parseQuestionWorkbook(file), /Header sheet "Data Soal" tidak ditemukan/);
});

test("essay menolak opsi dan kunci serta menampilkan baris Excel sumber", async () => {
  const header = ["Nomor", "Jenis", "Pertanyaan", "Pilihan A", "Pilihan B", "Pilihan C", "Pilihan D", "Pilihan E (Opsional)", "Kunci Jawaban", "Poin"];
  const essay = ["5", "ESSAY", "Jelaskan", "tidak boleh", "", "", "", "", "A", "0"];
  const bytes = makeWorkbook([header, essay], "Data Soal");
  const file = { size: bytes.length, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
  const [question] = await parseQuestionWorkbook(file);
  assert.equal(question.excelRow, 2);
  assert.ok(question.errors.includes("Kolom Pilihan A–E harus kosong untuk soal essay."));
  assert.ok(question.errors.includes("Kunci Jawaban harus kosong untuk soal essay."));
  assert.ok(question.errors.some((error) => error.includes("Poin harus")));
});

test("workbook tanpa sheet Data Soal atau Soal ditolak", async () => {
  const bytes = makeWorkbook([["Nomor", "Jenis", "Pertanyaan"]], "Input Soal");
  const file = { size: bytes.length, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
  await assert.rejects(parseQuestionWorkbook(file), /Sheet "Data Soal" tidak ditemukan/);
});

test("pilihan A–E, nomor tidak berurutan, baris kosong, dan pertanyaan multi-baris", () => {
  const questions = parseQuestionText([
    "", "  12. Apa arti HTML?", "Pertanyaan lanjutan", "A. Satu", "B. Dua", "C. Tiga", "D. Empat", "E. Lima", "Kunci: e", "Poin: 5", "", "", "3. Essay campuran", "Jenis: essay", "Poin: 7", "",
  ]);
  assert.equal(questions.length, 2);
  assert.equal(questions[0].number, 12);
  assert.equal(questions[0].soal, "Apa arti HTML?\nPertanyaan lanjutan");
  assert.equal(questions[0].options.length, 5);
  assert.equal(questions[0].key, "E");
  assert.equal(questions[1].jenis, "essay");
  assert.deepEqual(questions.map((item) => item.errors), [[], []]);
});

test("payload API pilihan ganda dan essay sesuai kontrak create question", () => {
  const [multiple, essay] = parseQuestionText([
    "8. Pilih jawaban benar", "A. salah", "B. benar", "C. salah", "D. salah", "Kunci: B", "Poin: 4", "",
    "2. Jelaskan", "Jenis: essay", "Poin: 8",
  ]);
  assert.deepEqual(questionToCreateRequest(multiple, 4), {
    soal: "Pilih jawaban benar", jenis: "pilihan_ganda", bobot: 4, urutan: 4,
    opsi: [
      { label: "A", teks: "salah", is_correct: false },
      { label: "B", teks: "benar", is_correct: true },
      { label: "C", teks: "salah", is_correct: false },
      { label: "D", teks: "salah", is_correct: false },
    ],
  });
  assert.deepEqual(questionToCreateRequest(essay, 5), { soal: "Jelaskan", jenis: "essay", bobot: 8, urutan: 5 });
});

test("membaca workbook ZIP/XML buatan dan mempertahankan tag HTML sebagai teks", async () => {
  const bytes = makeWorkbook(["1. Apa arti <h1>?", "Paragraf <p> dan wadah <div>.", "Jenis: ESSAY", "Poin: 10"]);
  const file = { size: bytes.length, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
  const [question] = await parseQuestionWorkbook(file);
  assert.equal(question.soal, "Apa arti <h1>?\nParagraf <p> dan wadah <div>.");
  assert.deepEqual(question.errors, []);
});

test("teks HTML tetap sebagai teks dan soal tidak lengkap/format salah ditandai", () => {
  const questions = parseQuestionText([
    "1. Jelaskan <h1> dan <p>.", "Elemen <div> untuk apa?", "Jenis: ESSAY", "Poin: 2", "",
    "9) Format ini salah", "Baris tidak dikenal: tetap dipertahankan", "",
    "4. Pilihan kurang", "A. Alpha", "B. Beta", "Kunci: Z", "",
  ]);
  assert.equal(questions[0].soal, "Jelaskan <h1> dan <p>.\nElemen <div> untuk apa?");
  assert.match(questions[1].soal, /Baris tidak dikenal/);
  assert.ok(questions[1].errors.some((error) => error.includes("Format soal tidak dikenali")));
  assert.ok(questions[1].errors.some((error) => error.includes("Penanda baris tidak dikenali")));
  assert.ok(questions[2].errors.some((error) => error.includes("Belum memiliki pilihan D")));
  assert.ok(questions[2].errors.some((error) => error.includes("Kunci jawaban Z")));
  assert.ok(questions[2].errors.some((error) => error.includes("Poin harus")));
});

test("file kosong ditolak dan 100 soal dapat dibaca sementara 101 melewati batas", () => {
  assert.throws(() => parseQuestionText(["", "  "]), /Sheet Soal kosong/);
  const lines = (count) => Array.from({ length: count }, (_, index) => `${index + 1}. Essay ${index + 1}`).flatMap((line) => [line, "Jenis: ESSAY", "Poin: 1", ""]);
  assert.equal(parseQuestionText(lines(100)).length, 100);
  assert.throws(() => parseQuestionText(lines(101)), /Maksimal 100 soal/);
});

test("file ZIP/XLSX rusak ditolak dengan error yang jelas", async () => {
  const bytes = Buffer.from("bukan file xlsx");
  const file = { size: bytes.length, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
  await assert.rejects(parseQuestionWorkbook(file), /Struktur file ZIP\/XLSX tidak valid/);
});
